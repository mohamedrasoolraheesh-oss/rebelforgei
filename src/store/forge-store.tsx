import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import {
  AGENTS,
  TOTAL_TASKS,
  timestamp,
  type AgentDef,
  type AgentKey,
  type AgentStatus,
  type FileKind,
} from "@/lib/forge-data";
import { contentFor } from "@/lib/file-content";
import { hasSavedAgentOutput } from "@/lib/project-recovery";
import { runAgentStep } from "@/lib/agents.functions";

export interface AgentState {
  key: AgentKey;
  status: AgentStatus;
  progress: number;
}

export interface LogLine {
  id: string;
  time: string;
  agent: string;
  message: string;
}

export interface GeneratedFile {
  id: string;
  name: string;
  path: string;
  kind: FileKind;
  content: string;
  createdAt: number;
}


export type ProjectStatus = "building" | "completed" | "interrupted";

export interface Project {
  id: string;
  name: string;
  prompt: string;
  stack: string;
  createdAt: number;
  status: ProjectStatus;
  files: number;
  creditsUsed: number;
}

export interface Deployment {
  id: string;
  projectId: string;
  projectName: string;
  environment: string;
  version: string;
  status: "live" | "rolled_back";
  createdAt: number;
}

export interface Settings {
  stack: string;
  concurrency: number;
  notify: boolean;
}

export type RunStatus = "idle" | "running" | "paused" | "completed";

export const STACK_OPTIONS = [
  "React + FastAPI + PostgreSQL",
  "Next.js + Node.js + MySQL",
  "React Native + Go + Redis",
];

export const CREDITS_PER_AGENT = 340;
export const CREDITS_PER_RUN = CREDITS_PER_AGENT * AGENTS.length;
export const CREDITS_LIMIT = 100_000;

type Result = { ok: true } | { ok: false; error: string };

interface ForgeState {
  hydrated: boolean;
  prompt: string;
  projectName: string;
  runStatus: RunStatus;
  agents: AgentState[];
  logs: LogLine[];
  files: GeneratedFile[];
  projects: Project[];
  deployments: Deployment[];
  credits: number;
  settings: Settings;
  saveSettings: (next: Settings) => Promise<Result>;
  start: (prompt: string) => Promise<Result>;
  togglePause: () => void;
  reset: () => Promise<void>;
  clearLogs: () => void;
  deleteProject: (id: string) => Promise<Result>;
  deploy: (projectId: string) => Promise<Result>;
  openProject: (projectId: string) => Promise<Result>;
  stats: { completed: number; running: number; pending: number; progress: number };
}

const DEFAULT_SETTINGS: Settings = {
  stack: STACK_OPTIONS[0]!,
  concurrency: 1,
  notify: true,
};

const initialAgents = (): AgentState[] =>
  AGENTS.map((a) => ({ key: a.key, status: "pending" as AgentStatus, progress: 0 }));

const ForgeContext = createContext<ForgeState | null>(null);

function uid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2, 10);
}

function projectNameFrom(prompt: string) {
  const words = prompt
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(
      (w) => w.length > 3 && !["build", "with", "using", "make", "that", "application"].includes(w),
    )
    .slice(0, 3);
  return words.length ? words.join("-") + "-app" : "new-project";
}

function isFileKind(value: string): value is FileKind {
  return ["Frontend", "Backend", "Database", "Docs", "Tests"].includes(value);
}

function toStatus(value: string): ProjectStatus {
  return value === "completed" || value === "interrupted" ? value : "building";
}

export function ForgeProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [projectName, setProjectName] = useState("");
  const [runStatus, setRunStatus] = useState<RunStatus>("idle");
  const [agents, setAgents] = useState<AgentState[]>(initialAgents);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [files, setFiles] = useState<GeneratedFile[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [credits, setCredits] = useState(CREDITS_LIMIT);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  const activeProjectId = useRef<string | null>(null);
  // The ticker's authoritative agent state: never re-derived from render, so
  // each log line and generated file is emitted exactly once.
  const agentsRef = useRef<AgentState[]>(initialAgents());
  // Prompt/name/stack the ticker generates file content from, kept in a ref so
  // the interval never closes over a stale render.
  const ctxRef = useRef({ projectName: "", prompt: "", stack: DEFAULT_SETTINGS.stack });
  // Agents whose AI generation request is currently in flight.
  const inflightRef = useRef<Set<AgentKey>>(new Set());
  const runStep = useServerFn(runAgentStep);



  // ---------------- initial load from the database ----------------
  useEffect(() => {
    let active = true;

    const load = async () => {
      const [profileRes, projectsRes, deploymentsRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("credits, stack, concurrency, notify")
          .eq("id", userId)
          .maybeSingle(),
        supabase
          .from("projects")
          .select("id, name, prompt, stack, status, files_count, credits_used, created_at")
          .order("created_at", { ascending: false }),
        supabase
          .from("deployments")
          .select("id, project_id, environment, version, status, created_at, projects(name)")
          .order("created_at", { ascending: false }),
      ]);

      if (!active) return;

      if (profileRes.data) {
        setCredits(profileRes.data.credits);
        setSettings({
          stack: STACK_OPTIONS.includes(profileRes.data.stack)
            ? profileRes.data.stack
            : DEFAULT_SETTINGS.stack,
          concurrency: Math.min(6, Math.max(1, profileRes.data.concurrency)),
          notify: profileRes.data.notify,
        });
      } else if (profileRes.error) {
        toast.error("Couldn't load your profile", { description: profileRes.error.message });
      }

      const rows = projectsRes.data ?? [];
      if (projectsRes.error) {
        toast.error("Couldn't load projects", { description: projectsRes.error.message });
      }

      // A run cannot keep ticking while the tab is closed: builds left in
      // progress are recorded as interrupted, then restored paused so the user
      // can resume or reset them deliberately.
      const stale = rows.filter((r) => r.status === "building");
      if (stale.length) {
        await supabase
          .from("projects")
          .update({ status: "interrupted" })
          .in(
            "id",
            stale.map((r) => r.id),
          );
      }

      const mapped: Project[] = rows.map((r) => ({
        id: r.id,
        name: r.name,
        prompt: r.prompt,
        stack: r.stack,
        createdAt: new Date(r.created_at).getTime(),
        status: stale.some((s) => s.id === r.id) ? "interrupted" : toStatus(r.status),
        files: r.files_count,
        creditsUsed: r.credits_used,
      }));
      if (!active) return;
      setProjects(mapped);

      setDeployments(
        (deploymentsRes.data ?? []).map((d) => ({
          id: d.id,
          projectId: d.project_id,
          projectName: d.projects?.name ?? "Unknown project",
          environment: d.environment,
          version: d.version,
          status: d.status === "rolled_back" ? "rolled_back" : "live",
          createdAt: new Date(d.created_at).getTime(),
        })),
      );

      // Restore the latest workspace after every refresh, not only while its
      // database status is still building. This keeps saved websites visible.
      const resume = stale[0] ?? rows[0] ?? null;
      if (resume) {
        const [logRes, fileRes] = await Promise.all([
          supabase
            .from("run_logs")
            .select("id, agent, message, created_at")
            .eq("project_id", resume.id)
            .order("created_at", { ascending: true }),
          supabase
            .from("project_files")
            .select("id, name, path, kind, content, created_at")
            .eq("project_id", resume.id)
            .order("created_at", { ascending: false }),
        ]);
        if (!active) return;

        const logRows = logRes.data ?? [];
        setLogs(
          logRows.map((l) => ({
            id: l.id,
            time: new Date(l.created_at).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            }),
            agent: l.agent,
            message: l.message,
          })),
        );
        setFiles(
          (fileRes.data ?? []).map((f) => ({
            id: f.id,
            name: f.name,
            path: f.path,
            kind: isFileKind(f.kind) ? f.kind : "Docs",
            content: f.content ?? "",
            createdAt: new Date(f.created_at).getTime(),
          })),
        );

        // Agents that already logged their completion message are done.
        const restored = AGENTS.map((def) => {
          const done = hasSavedAgentOutput({
            agentName: def.name,
            doneMessage: def.doneMessage,
            requiredFiles: def.files.map((file) => file.name),
            savedFileNames: (fileRes.data ?? []).map((file) => file.name),
            logs: logRows,
            projectStatus: resume.status,
          });
          return {
            key: def.key,
            status: (done ? "done" : "pending") as AgentStatus,
            progress: done ? 100 : 0,
          };
        });
        agentsRef.current = restored;
        setAgents(restored);
        activeProjectId.current = resume.id;
        setPrompt(resume.prompt);
        setProjectName(resume.name);
        ctxRef.current = { projectName: resume.name, prompt: resume.prompt, stack: resume.stack };
        setRunStatus(resume.status === "completed" ? "completed" : "paused");
      }

      setHydrated(true);
    };

    void load();
    return () => {
      active = false;
    };
  }, [userId]);

  // Every log line is appended locally and persisted with the run.
  const persistLog = useCallback(
    (agent: string, message: string) => {
      setLogs((prev) => [...prev.slice(-199), { id: uid(), time: timestamp(), agent, message }]);
      const projectId = activeProjectId.current;
      if (!projectId) return;
      void supabase
        .from("run_logs")
        .insert({ project_id: projectId, user_id: userId, agent, message })
        .then(({ error }) => {
          if (error) console.error("run_logs insert failed", error.message);
        });
    },
    [userId],
  );

  const start = useCallback<ForgeState["start"]>(
    async (nextPrompt) => {
      const text = nextPrompt.trim();
      if (text.length < 10) {
        return { ok: false, error: "Describe your project in at least 10 characters" };
      }
      if (text.length > 2000) {
        return { ok: false, error: "Keep the prompt under 2000 characters" };
      }
      if (runStatus === "running") {
        return { ok: false, error: "A build is already running — pause or reset it first" };
      }
      if (credits < CREDITS_PER_RUN) {
        return {
          ok: false,
          error: `Not enough credits: a run needs ${CREDITS_PER_RUN.toLocaleString()}`,
        };
      }

      const name = projectNameFrom(text);
      const { data, error } = await supabase
        .from("projects")
        .insert({
          user_id: userId,
          name,
          prompt: text,
          stack: settings.stack,
          status: "building",
        })
        .select("id, created_at")
        .single();

      if (error || !data) {
        return { ok: false, error: error?.message ?? "Could not create the project" };
      }

      activeProjectId.current = data.id;
      setPrompt(text);
      setProjectName(name);
      ctxRef.current = { projectName: name, prompt: text, stack: settings.stack };
      agentsRef.current = initialAgents();
      inflightRef.current.clear();
      setAgents(agentsRef.current);
      setFiles([]);
      setLogs([]);
      setProjects((prev) => [
        {
          id: data.id,
          name,
          prompt: text,
          stack: settings.stack,
          createdAt: new Date(data.created_at).getTime(),
          status: "building",
          files: 0,
          creditsUsed: 0,
        },
        ...prev,
      ]);
      persistLog("System", `Run started for ${name} · stack: ${settings.stack}`);
      setRunStatus("running");
      return { ok: true };
    },
    [credits, runStatus, settings.stack, userId, persistLog],
  );

  const togglePause = useCallback(() => {
    if (runStatus === "running") {
      setRunStatus("paused");
      return;
    }
    if (runStatus === "paused") {
      setRunStatus("running");
      const id = activeProjectId.current;
      if (id) {
        void supabase
          .from("projects")
          .update({ status: "building" })
          .eq("id", id)
          .then(({ error }) => {
            if (error) console.error("project resume update failed", error.message);
          });
        setProjects((prev) => prev.map((project) => (project.id === id ? { ...project, status: "building" } : project)));
      }
    }
  }, [runStatus]);

  const reset = useCallback(async () => {
    const id = activeProjectId.current;
    if (id) {
      const { error } = await supabase
        .from("projects")
        .update({ status: "interrupted" })
        .eq("id", id)
        .eq("status", "building");
      if (error) toast.error("Couldn't update the project", { description: error.message });
      setProjects((prev) =>
        prev.map((p) =>
          p.id === id && p.status === "building" ? { ...p, status: "interrupted" } : p,
        ),
      );
    }
    activeProjectId.current = null;
    setRunStatus("idle");
    inflightRef.current.clear();
    agentsRef.current = initialAgents();
    setAgents(agentsRef.current);
    setLogs([]);
    setFiles([]);
    setProjectName("");
    setPrompt("");
  }, []);

  const clearLogs = useCallback(() => setLogs([]), []);

  const deleteProject = useCallback<ForgeState["deleteProject"]>(async (id) => {
    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (error) return { ok: false, error: error.message };
    if (activeProjectId.current === id) {
      activeProjectId.current = null;
      setRunStatus("idle");
      setLogs([]);
      setFiles([]);
      agentsRef.current = initialAgents();
      setAgents(agentsRef.current);
    }
    setProjects((prev) => prev.filter((p) => p.id !== id));
    setDeployments((prev) => prev.filter((d) => d.projectId !== id));
    return { ok: true };
  }, []);

  const deploy = useCallback<ForgeState["deploy"]>(
    async (projectId) => {
      const project = projects.find((p) => p.id === projectId);
      if (!project) return { ok: false, error: "Project not found" };
      if (project.status !== "completed") {
        return { ok: false, error: "Only completed builds can be released" };
      }
      const existing = deployments.filter((d) => d.projectId === projectId).length;
      const version = `v1.${existing}.0`;
      const { data, error } = await supabase
        .from("deployments")
        .insert({ project_id: projectId, user_id: userId, version, environment: "production" })
        .select("id, created_at")
        .single();
      if (error || !data) return { ok: false, error: error?.message ?? "Release failed" };
      setDeployments((prev) => [
        {
          id: data.id,
          projectId,
          projectName: project.name,
          environment: "production",
          version,
          status: "live",
          createdAt: new Date(data.created_at).getTime(),
        },
        ...prev,
      ]);
      return { ok: true };
    },
    [projects, deployments, userId],
  );

  // Load a stored project's files and logs back into the workspace so its code
  // and preview can be inspected long after the run finished.
  const openProject = useCallback<ForgeState["openProject"]>(
    async (projectId) => {
      if (runStatus === "running") {
        return { ok: false, error: "Pause the running build before opening another project" };
      }
      const project = projects.find((p) => p.id === projectId);
      if (!project) return { ok: false, error: "Project not found" };

      const [logRes, fileRes] = await Promise.all([
        supabase
          .from("run_logs")
          .select("id, agent, message, created_at")
          .eq("project_id", projectId)
          .order("created_at", { ascending: true }),
        supabase
          .from("project_files")
          .select("id, name, path, kind, content, created_at")
          .eq("project_id", projectId)
          .order("created_at", { ascending: false }),
      ]);
      if (logRes.error) return { ok: false, error: logRes.error.message };
      if (fileRes.error) return { ok: false, error: fileRes.error.message };

      const logRows = logRes.data ?? [];
      setLogs(
        logRows.map((l) => ({
          id: l.id,
          time: new Date(l.created_at).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
          agent: l.agent,
          message: l.message,
        })),
      );
      setFiles(
        (fileRes.data ?? []).map((f) => ({
          id: f.id,
          name: f.name,
          path: f.path,
          kind: isFileKind(f.kind) ? f.kind : "Docs",
          content: f.content ?? "",
          createdAt: new Date(f.created_at).getTime(),
        })),
      );

      const restored = AGENTS.map((def) => {
        const done = hasSavedAgentOutput({
          agentName: def.name,
          doneMessage: def.doneMessage,
          requiredFiles: def.files.map((file) => file.name),
          savedFileNames: (fileRes.data ?? []).map((file) => file.name),
          logs: logRows,
          projectStatus: project.status,
        });
        return {
          key: def.key,
          status: (done ? "done" : "pending") as AgentStatus,
          progress: done ? 100 : 0,
        };
      });
      agentsRef.current = restored;
      inflightRef.current.clear();
      setAgents(restored);
      activeProjectId.current = projectId;
      setPrompt(project.prompt);
      setProjectName(project.name);
      ctxRef.current = {
        projectName: project.name,
        prompt: project.prompt,
        stack: project.stack,
      };
      setRunStatus(project.status === "completed" ? "completed" : "paused");
      return { ok: true };
    },
    [projects, runStatus],
  );

  const saveSettings = useCallback<ForgeState["saveSettings"]>(
    async (next) => {
      const clean: Settings = {
        stack: STACK_OPTIONS.includes(next.stack) ? next.stack : DEFAULT_SETTINGS.stack,
        concurrency: Math.min(6, Math.max(1, Math.round(next.concurrency))),
        notify: next.notify,
      };
      const { error } = await supabase
        .from("profiles")
        .update({ stack: clean.stack, concurrency: clean.concurrency, notify: clean.notify })
        .eq("id", userId);
      if (error) return { ok: false, error: error.message };
      setSettings(clean);
      return { ok: true };
    },
    [userId],
  );

  // ---------------- run ticker ----------------
  // Each agent advances locally until it is ready to produce output, then the
  // real AI backend does the work. Completion waits for the model's answer, so
  // the pipeline is driven by actual generation rather than a timer.
  const completeAgent = useCallback(
    (key: AgentKey) => {
      const next = agentsRef.current.map((a) =>
        a.key === key ? { ...a, status: "done" as AgentStatus, progress: 100 } : a,
      );
      agentsRef.current = next;
      setAgents(next);
      setCredits((c) => {
        const value = Math.max(0, c - CREDITS_PER_AGENT);
        void supabase
          .from("profiles")
          .update({ credits: value })
          .eq("id", userId)
          .then(({ error }) => {
            if (error) console.error("credits update failed", error.message);
          });
        return value;
      });
      const projectId = activeProjectId.current;
      if (projectId) {
        const doneCount = next.filter((a) => a.status === "done").length;
        void supabase
          .from("projects")
          .update({
            progress: Math.round((doneCount / next.length) * 100),
            credits_used: doneCount * CREDITS_PER_AGENT,
          })
          .eq("id", projectId)
          .then(({ error }) => {
          if (error) console.error("project update failed", error.message);
        });
      }
    },
    [userId],
  );

  const runAgentWork = useCallback(
    async (def: AgentDef) => {
      const projectId = activeProjectId.current;
      if (!projectId) return;
      let websiteGenerationFailed = false;
      try {
        const result = await runStep({ data: { projectId, agentKey: def.key } });
        if (result.files.length) {
          setFiles((prev) => [
            ...result.files.map((f) => ({
              id: f.id,
              name: f.name,
              path: f.path,
              kind: isFileKind(f.kind) ? f.kind : ("Docs" as FileKind),
              content: f.content,
              createdAt: new Date(f.createdAt).getTime(),
            })),
            ...prev,
          ]);
        }
        persistLog(def.name, result.summary || def.doneMessage);
      } catch (err) {
        const message = err instanceof Error ? err.message : "AI backend unavailable";
        if (def.key === "frontend") {
          websiteGenerationFailed = true;
          setRunStatus("paused");
          persistLog(def.name, `Website was not saved: ${message}`);
          void supabase
            .from("projects")
            .update({ status: "interrupted" })
            .eq("id", projectId)
            .then(({ error }) => {
              if (error) console.error("project interruption update failed", error.message);
            });
          setProjects((prev) => prev.map((project) => (project.id === projectId ? { ...project, status: "interrupted" } : project)));
          toast.error("Website was not saved", { description: message });
        } else {
          persistLog(def.name, `AI step failed (${message}) — wrote local draft instead`);
        }
        if (def.files.length && def.key !== "frontend") {
          const rows = def.files.map((f) => ({
            project_id: projectId,
            user_id: userId,
            name: f.name,
            path: f.path,
            kind: f.kind,
            content: contentFor(f.name, ctxRef.current),
          }));
          const { data, error } = await supabase
            .from("project_files")
            .insert(rows)
            .select("id, name, path, kind, content, created_at");
          if (error) console.error("project_files insert failed", error.message);
          setFiles((prev) => [
            ...(data ?? []).map((f) => ({
              id: f.id,
              name: f.name,
              path: f.path,
              kind: isFileKind(f.kind) ? f.kind : ("Docs" as FileKind),
              content: f.content ?? "",
              createdAt: new Date(f.created_at).getTime(),
            })),
            ...prev,
          ]);
        }
      } finally {
        inflightRef.current.delete(def.key);
        if (!websiteGenerationFailed) completeAgent(def.key);
      }
    },
    [completeAgent, persistLog, runStep, userId],
  );

  const concurrency = settings.concurrency;
  useEffect(() => {
    if (runStatus !== "running") return;
    const interval = window.setInterval(() => {
      const next = agentsRef.current.map((a) => ({ ...a }));
      // Fast mode: every agent works in parallel so AI calls overlap.
      const active = next.filter((a) => a.status !== "done");
      if (active.length === 0) return;

      for (const current of active) {
        const def = AGENTS.find((d) => d.key === current.key)!;
        if (current.status === "pending") {
          current.status = "running";
          persistLog(def.name, def.activity.replace("...", " started"));
        }
        if (current.progress < 90) {
          current.progress = Math.min(90, current.progress + 30 + Math.random() * 30);
        } else if (!inflightRef.current.has(def.key)) {
          // Ready to produce: hand the work to the AI backend and hold at 90%
          // until it answers, then completeAgent() finishes this agent.
          inflightRef.current.add(def.key);
          void runAgentWork(def);
        }
      }

      agentsRef.current = next;
      setAgents(next);
    }, 250);
    return () => window.clearInterval(interval);
  }, [runStatus, concurrency, persistLog, runAgentWork]);


  const allDone = agents.every((a) => a.status === "done");
  const notify = settings.notify;

  // ---------------- completion ----------------
  useEffect(() => {
    if (runStatus !== "running" || !allDone) return;
    setRunStatus("completed");
    persistLog("System", "Build finished — project ready for preview");
    const id = activeProjectId.current;
    if (id) {
      const creditsUsed = CREDITS_PER_RUN;
      void supabase
        .from("projects")
        .update({
          status: "completed",
          progress: 100,
          completed_at: new Date().toISOString(),
          credits_used: creditsUsed,
        })
        .eq("id", id)
        .then(({ error }) => {
          if (error) console.error("project update failed", error.message);
        });
      setProjects((prev) =>
        prev.map((p) => (p.id === id ? { ...p, status: "completed", creditsUsed } : p)),
      );
    }
    if (notify) {
      toast.success("Build finished", {
        description: `All ${AGENTS.length} agents reported done`,
      });
    }
  }, [runStatus, allDone, notify, persistLog]);

  // Keep the project's file count in sync with what the run produced.
  useEffect(() => {
    const id = activeProjectId.current;
    if (!id || !hydrated) return;
    setProjects((prev) =>
      prev.map((p) =>
        p.id === id && p.files !== files.length ? { ...p, files: files.length } : p,
      ),
    );
    void supabase
      .from("projects")
      .update({ files_count: files.length })
      .eq("id", id)
      .then(({ error }) => {
          if (error) console.error("project update failed", error.message);
        });
  }, [files.length, hydrated]);

  const stats = useMemo(() => {
    const done = agents.filter((a) => a.status === "done").length;
    const running = agents.filter((a) => a.status === "running").length;
    const perAgent = TOTAL_TASKS / agents.length;
    const completed = Math.round(done * perAgent);
    const inProgress = Math.min(TOTAL_TASKS - completed, Math.round(running * perAgent));
    return {
      completed,
      running: inProgress,
      pending: Math.max(0, TOTAL_TASKS - completed - inProgress),
      progress: Math.round((done / agents.length) * 100),
    };
  }, [agents]);

  const value = useMemo<ForgeState>(
    () => ({
      hydrated,
      prompt,
      projectName,
      runStatus,
      agents,
      logs,
      files,
      projects,
      deployments,
      credits,
      settings,
      saveSettings,
      start,
      togglePause,
      reset,
      clearLogs,
      deleteProject,
      deploy,
      openProject,
      stats,
    }),
    [
      hydrated,
      prompt,
      projectName,
      runStatus,
      agents,
      logs,
      files,
      projects,
      deployments,
      credits,
      settings,
      saveSettings,
      start,
      togglePause,
      reset,
      clearLogs,
      deleteProject,
      deploy,
      openProject,
      stats,
    ],
  );

  return <ForgeContext.Provider value={value}>{children}</ForgeContext.Provider>;
}

export function useForge() {
  const ctx = useContext(ForgeContext);
  if (!ctx) throw new Error("useForge must be used inside ForgeProvider");
  return ctx;
}

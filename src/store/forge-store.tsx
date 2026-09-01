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
import {
  AGENTS,
  TOTAL_TASKS,
  timestamp,
  type AgentKey,
  type AgentStatus,
  type FileKind,
} from "@/lib/forge-data";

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

interface ForgeState {
  hydrated: boolean;
  prompt: string;
  projectName: string;
  runStatus: RunStatus;
  agents: AgentState[];
  logs: LogLine[];
  files: GeneratedFile[];
  projects: Project[];
  credits: number;
  settings: Settings;
  saveSettings: (next: Settings) => void;
  start: (prompt: string) => { ok: true } | { ok: false; error: string };
  togglePause: () => void;
  reset: () => void;
  clearLogs: () => void;
  deleteProject: (id: string) => void;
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

const PROJECTS_KEY = "forgeai:projects:v2";
const SETTINGS_KEY = "forgeai:settings:v1";
const RUN_KEY = "forgeai:run:v1";

function uid() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2, 10);
}

function readJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or unavailable — in-memory state stays authoritative */
  }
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

interface RunSnapshot {
  prompt: string;
  projectName: string;
  runStatus: RunStatus;
  agents: AgentState[];
  logs: LogLine[];
  files: GeneratedFile[];
  credits: number;
  activeProjectId: string | null;
}

export function ForgeProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [projectName, setProjectName] = useState("");
  const [runStatus, setRunStatus] = useState<RunStatus>("idle");
  const [agents, setAgents] = useState<AgentState[]>(initialAgents);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [files, setFiles] = useState<GeneratedFile[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [credits, setCredits] = useState(CREDITS_LIMIT);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);

  const activeProjectId = useRef<string | null>(null);
  // The ticker's authoritative agent state: never re-derived from render, so
  // each log line and generated file is emitted exactly once.
  const agentsRef = useRef<AgentState[]>(initialAgents());

  // ---- hydrate once, before any persistence effect is allowed to write ----
  useEffect(() => {
    const storedProjects = readJson<Project[]>(PROJECTS_KEY);
    if (Array.isArray(storedProjects)) {
      setProjects(
        storedProjects.map((p) =>
          p.status === "building" ? { ...p, status: "interrupted" as ProjectStatus } : p,
        ),
      );
    }

    const storedSettings = readJson<Partial<Settings>>(SETTINGS_KEY);
    if (storedSettings) {
      setSettings({
        stack: STACK_OPTIONS.includes(storedSettings.stack ?? "")
          ? storedSettings.stack!
          : DEFAULT_SETTINGS.stack,
        concurrency: Math.min(6, Math.max(1, Number(storedSettings.concurrency) || 1)),
        notify: storedSettings.notify !== false,
      });
    }

    const run = readJson<RunSnapshot>(RUN_KEY);
    if (run && Array.isArray(run.agents) && run.agents.length === AGENTS.length) {
      setPrompt(run.prompt ?? "");
      setProjectName(run.projectName ?? "");
      agentsRef.current = run.agents;
      setAgents(run.agents);
      setLogs(Array.isArray(run.logs) ? run.logs : []);
      setFiles(Array.isArray(run.files) ? run.files : []);
      setCredits(typeof run.credits === "number" ? run.credits : CREDITS_LIMIT);
      activeProjectId.current = run.activeProjectId ?? null;
      // A run cannot keep ticking while the tab is closed — restore it paused
      // instead of pretending it progressed.
      setRunStatus(run.runStatus === "running" ? "paused" : (run.runStatus ?? "idle"));
    }

    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    writeJson(PROJECTS_KEY, projects);
  }, [projects, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    writeJson(SETTINGS_KEY, settings);
  }, [settings, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    writeJson(RUN_KEY, {
      prompt,
      projectName,
      runStatus,
      agents,
      logs,
      files,
      credits,
      activeProjectId: activeProjectId.current,
    } satisfies RunSnapshot);
  }, [hydrated, prompt, projectName, runStatus, agents, logs, files, credits]);

  const pushLog = useCallback((agent: string, message: string) => {
    setLogs((prev) => [...prev.slice(-199), { id: uid(), time: timestamp(), agent, message }]);
  }, []);

  const start = useCallback<ForgeState["start"]>(
    (nextPrompt) => {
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
      const id = uid();
      activeProjectId.current = id;
      setPrompt(text);
      setProjectName(name);
      agentsRef.current = initialAgents();
      setAgents(agentsRef.current);
      setFiles([]);
      setLogs([
        {
          id: uid(),
          time: timestamp(),
          agent: "System",
          message: `Run started for ${name} · stack: ${settings.stack}`,
        },
      ]);
      setRunStatus("running");
      setProjects((prev) => [
        {
          id,
          name,
          prompt: text,
          stack: settings.stack,
          createdAt: Date.now(),
          status: "building",
          files: 0,
        },
        ...prev,
      ]);
      return { ok: true };
    },
    [credits, runStatus, settings.stack],
  );

  const togglePause = useCallback(() => {
    setRunStatus((s) => (s === "running" ? "paused" : s === "paused" ? "running" : s));
  }, []);

  const reset = useCallback(() => {
    const id = activeProjectId.current;
    if (id) {
      setProjects((prev) =>
        prev.map((p) =>
          p.id === id && p.status === "building" ? { ...p, status: "interrupted" } : p,
        ),
      );
    }
    activeProjectId.current = null;
    setRunStatus("idle");
    agentsRef.current = initialAgents();
    setAgents(agentsRef.current);
    setLogs([]);
    setFiles([]);
    setProjectName("");
    setPrompt("");
  }, []);

  const clearLogs = useCallback(() => setLogs([]), []);

  const deleteProject = useCallback((id: string) => {
    if (activeProjectId.current === id) activeProjectId.current = null;
    setProjects((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const saveSettings = useCallback((next: Settings) => {
    setSettings({
      stack: STACK_OPTIONS.includes(next.stack) ? next.stack : DEFAULT_SETTINGS.stack,
      concurrency: Math.min(6, Math.max(1, Math.round(next.concurrency))),
      notify: next.notify,
    });
  }, []);

  // ---- run ticker ----
  const concurrency = settings.concurrency;
  useEffect(() => {
    if (runStatus !== "running") return;
    const interval = window.setInterval(() => {
      const next = agentsRef.current.map((a) => ({ ...a }));
      const active = next.filter((a) => a.status !== "done").slice(0, Math.max(1, concurrency));
      if (active.length === 0) return;

      for (const current of active) {
        const def = AGENTS.find((d) => d.key === current.key)!;
        const justStarted = current.status === "pending";
        if (justStarted) current.status = "running";
        current.progress = Math.min(100, current.progress + 12 + Math.random() * 22);
        const justFinished = current.progress >= 100;
        if (justFinished) {
          current.status = "done";
          current.progress = 100;
        }

        if (justStarted) pushLog(def.name, def.activity.replace("...", " started"));
        if (justFinished) {
          pushLog(def.name, def.doneMessage);
          if (def.files.length) {
            setFiles((prevFiles) => [
              ...def.files.map((f) => ({
                id: uid(),
                name: f.name,
                path: f.path,
                kind: f.kind,
                createdAt: Date.now(),
              })),
              ...prevFiles,
            ]);
          }
          setCredits((c) => Math.max(0, c - CREDITS_PER_AGENT));
        }
      }

      agentsRef.current = next;
      setAgents(next);
    }, 500);
    return () => window.clearInterval(interval);
  }, [runStatus, concurrency, pushLog]);

  const allDone = agents.every((a) => a.status === "done");
  const notify = settings.notify;

  useEffect(() => {
    if (runStatus !== "running" || !allDone) return;
    setRunStatus("completed");
    pushLog("System", "Build finished — project ready for preview");
    const id = activeProjectId.current;
    if (id) {
      setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, status: "completed" } : p)));
    }
    if (notify) toast.success("Build finished", { description: "All 12 agents reported done" });
  }, [runStatus, allDone, notify, pushLog]);

  useEffect(() => {
    const id = activeProjectId.current;
    if (!id) return;
    setProjects((prev) =>
      prev.map((p) =>
        p.id === id && p.files !== files.length ? { ...p, files: files.length } : p,
      ),
    );
  }, [files.length]);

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
      credits,
      settings,
      saveSettings,
      start,
      togglePause,
      reset,
      clearLogs,
      deleteProject,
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
      credits,
      settings,
      saveSettings,
      start,
      togglePause,
      reset,
      clearLogs,
      deleteProject,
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

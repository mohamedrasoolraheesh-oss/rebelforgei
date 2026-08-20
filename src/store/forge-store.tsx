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

export interface Project {
  id: string;
  name: string;
  prompt: string;
  createdAt: number;
  status: "building" | "completed";
  files: number;
}

type RunStatus = "idle" | "running" | "paused" | "completed";

interface ForgeState {
  prompt: string;
  setPrompt: (value: string) => void;
  projectName: string;
  runStatus: RunStatus;
  agents: AgentState[];
  logs: LogLine[];
  files: GeneratedFile[];
  projects: Project[];
  credits: number;
  start: (prompt: string) => void;
  togglePause: () => void;
  reset: () => void;
  clearLogs: () => void;
  deleteProject: (id: string) => void;
  stats: { completed: number; running: number; pending: number; progress: number };
}

const initialAgents = (): AgentState[] =>
  AGENTS.map((a) => ({ key: a.key, status: "pending", progress: 0 }));

const ForgeContext = createContext<ForgeState | null>(null);

const STORAGE_KEY = "forgeai:projects:v1";

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function projectNameFrom(prompt: string) {
  const words = prompt
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 3 && !["build", "with", "using", "make", "that", "application"].includes(w))
    .slice(0, 3);
  return words.length ? words.join("-") + "-app" : "new-project";
}

export function ForgeProvider({ children }: { children: ReactNode }) {
  const [prompt, setPrompt] = useState("");
  const [projectName, setProjectName] = useState("");
  const [runStatus, setRunStatus] = useState<RunStatus>("idle");
  const [agents, setAgents] = useState<AgentState[]>(initialAgents);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [files, setFiles] = useState<GeneratedFile[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [credits, setCredits] = useState(45230);
  const activeProjectId = useRef<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setProjects(JSON.parse(raw) as Project[]);
    } catch {
      /* ignore corrupt storage */
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch {
      /* ignore quota errors */
    }
  }, [projects]);

  const pushLog = useCallback((agent: string, message: string) => {
    setLogs((prev) => [...prev.slice(-120), { id: uid(), time: timestamp(), agent, message }]);
  }, []);

  const start = useCallback(
    (nextPrompt: string) => {
      const text = nextPrompt.trim();
      if (!text) return;
      const name = projectNameFrom(text);
      const id = uid();
      activeProjectId.current = id;
      setPrompt(text);
      setProjectName(name);
      agentsRef.current = initialAgents();
      setAgents(agentsRef.current);
      setFiles([]);
      setLogs([
        { id: uid(), time: timestamp(), agent: "System", message: `Run started for ${name}` },
      ]);
      setRunStatus("running");
      setProjects((prev) => [
        { id, name, prompt: text, createdAt: Date.now(), status: "building", files: 0 },
        ...prev,
      ]);
    },
    [],
  );

  const togglePause = useCallback(() => {
    setRunStatus((s) => (s === "running" ? "paused" : s === "paused" ? "running" : s));
  }, []);

  const reset = useCallback(() => {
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
    setProjects((prev) => prev.filter((p) => p.id !== id));
  }, []);

  // Simulation ticker — the authoritative run state lives in this ref (never
  // re-synced from render) so logs and files are emitted exactly once.
  const agentsRef = useRef<AgentState[]>(initialAgents());

  useEffect(() => {
    if (runStatus !== "running") return;
    const interval = window.setInterval(() => {
      const prev = agentsRef.current;
      const next = prev.map((a) => ({ ...a }));
      const current = next.find((a) => a.status !== "done");
      if (!current) return;
      const def = AGENTS.find((d) => d.key === current.key)!;
      const justStarted = current.status === "pending";
      if (justStarted) current.status = "running";
      current.progress = Math.min(100, current.progress + 12 + Math.random() * 22);
      const justFinished = current.progress >= 100;
      if (justFinished) {
        current.status = "done";
        current.progress = 100;
      }
      agentsRef.current = next;
      setAgents(next);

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
        setCredits((c) => Math.max(0, c - 340));
      }
    }, 500);
    return () => window.clearInterval(interval);
  }, [runStatus, pushLog]);

  const allDone = agents.every((a) => a.status === "done");

  useEffect(() => {
    if (runStatus === "running" && allDone) {
      setRunStatus("completed");
      pushLog("System", "Build finished — project ready for preview");
      const id = activeProjectId.current;
      if (id) {
        setProjects((prev) =>
          prev.map((p) => (p.id === id ? { ...p, status: "completed" as const } : p)),
        );
      }
    }
  }, [runStatus, allDone, pushLog]);

  useEffect(() => {
    const id = activeProjectId.current;
    if (!id) return;
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, files: files.length } : p)));
  }, [files.length]);

  const stats = useMemo(() => {
    const done = agents.filter((a) => a.status === "done").length;
    const running = agents.filter((a) => a.status === "running").length;
    const perAgent = TOTAL_TASKS / agents.length;
    const completed = Math.round(done * perAgent);
    const inProgress = running * 2;
    return {
      completed,
      running: inProgress,
      pending: Math.max(0, TOTAL_TASKS - completed - inProgress),
      progress: Math.round((done / agents.length) * 100),
    };
  }, [agents]);

  const value: ForgeState = {
    prompt,
    setPrompt,
    projectName,
    runStatus,
    agents,
    logs,
    files,
    projects,
    credits,
    start,
    togglePause,
    reset,
    clearLogs,
    deleteProject,
    stats,
  };

  return <ForgeContext.Provider value={value}>{children}</ForgeContext.Provider>;
}

export function useForge() {
  const ctx = useContext(ForgeContext);
  if (!ctx) throw new Error("useForge must be used inside ForgeProvider");
  return ctx;
}

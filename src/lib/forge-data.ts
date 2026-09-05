export type AgentStatus = "pending" | "running" | "done";

export type AgentKey =
  | "manager"
  | "planner"
  | "requirement"
  | "architecture"
  | "database"
  | "backend"
  | "frontend"
  | "testing"
  | "documentation"
  | "deployment"
  | "review"
  | "security";

export interface AgentDef {
  key: AgentKey;
  index: number;
  name: string;
  activity: string;
  doneMessage: string;
  tone: string;
  files: { name: string; path: string; kind: FileKind }[];
}

export type FileKind = "Frontend" | "Backend" | "Database" | "Docs" | "Tests";

export const FILE_KINDS: FileKind[] = ["Frontend", "Backend", "Database", "Docs", "Tests"];

export const AGENTS: AgentDef[] = [
  {
    key: "manager",
    index: 1,
    name: "Manager Agent",
    activity: "Analyzing prompt...",
    doneMessage: "Prompt analysis complete",
    tone: "oklch(0.56 0.21 285)",
    files: [],
  },
  {
    key: "planner",
    index: 2,
    name: "Planner Agent",
    activity: "Creating execution plan...",
    doneMessage: "Execution plan created with 24 tasks",
    tone: "oklch(0.6 0.18 250)",
    files: [{ name: "plan.md", path: "/docs", kind: "Docs" }],
  },
  {
    key: "requirement",
    index: 3,
    name: "Requirement Agent",
    activity: "Generating requirements...",
    doneMessage: "Requirements document generated",
    tone: "oklch(0.68 0.18 150)",
    files: [{ name: "requirements.md", path: "/docs", kind: "Docs" }],
  },
  {
    key: "architecture",
    index: 4,
    name: "Architecture Agent",
    activity: "Designing architecture...",
    doneMessage: "System architecture designed",
    tone: "oklch(0.75 0.16 62)",
    files: [{ name: "architecture.md", path: "/docs", kind: "Docs" }],
  },
  {
    key: "database",
    index: 5,
    name: "Database Agent",
    activity: "Designing database...",
    doneMessage: "Database schema created",
    tone: "oklch(0.79 0.16 82)",
    files: [{ name: "schema.sql", path: "/database", kind: "Database" }],
  },
  {
    key: "backend",
    index: 6,
    name: "Backend Agent",
    activity: "Building backend...",
    doneMessage: "API endpoints created (25/25)",
    tone: "oklch(0.65 0.2 20)",
    files: [
      { name: "main.py", path: "/backend/app", kind: "Backend" },
      { name: "requirements.txt", path: "/backend", kind: "Backend" },
    ],
  },
  {
    key: "frontend",
    index: 7,
    name: "Frontend Agent",
    activity: "Building frontend...",
    doneMessage: "Frontend screens implemented",
    tone: "oklch(0.6 0.21 300)",
    files: [
      { name: "index.html", path: "/frontend/public", kind: "Frontend" },
      { name: "route.tsx", path: "/frontend/app", kind: "Frontend" },
      { name: "package.json", path: "/frontend", kind: "Frontend" },
    ],

  },
  {
    key: "testing",
    index: 8,
    name: "Testing Agent",
    activity: "Writing tests...",
    doneMessage: "Test suite passing (48 tests)",
    tone: "oklch(0.72 0.13 200)",
    files: [{ name: "e2e.spec.ts", path: "/tests", kind: "Tests" }],
  },
  {
    key: "documentation",
    index: 9,
    name: "Documentation Agent",
    activity: "Generating docs...",
    doneMessage: "Documentation generated",
    tone: "oklch(0.79 0.16 82)",
    files: [{ name: "README.md", path: "/", kind: "Docs" }],
  },
  {
    key: "deployment",
    index: 10,
    name: "Deployment Agent",
    activity: "Preparing deployment...",
    doneMessage: "Deployment pipeline ready",
    tone: "oklch(0.6 0.18 250)",
    files: [{ name: "Dockerfile", path: "/", kind: "Backend" }],
  },
  {
    key: "review",
    index: 11,
    name: "Code Review Agent",
    activity: "Reviewing code...",
    doneMessage: "Code review passed with 3 suggestions",
    tone: "oklch(0.62 0.22 340)",
    files: [{ name: "review.md", path: "/docs", kind: "Docs" }],
  },
  {
    key: "security",
    index: 12,
    name: "Security Agent",
    activity: "Security scanning...",
    doneMessage: "Security scan clean — no vulnerabilities",
    tone: "oklch(0.79 0.16 82)",
    files: [{ name: "security-report.md", path: "/docs", kind: "Docs" }],
  },
];

export const TOTAL_TASKS = 24;

export const TEMPLATES = [
  {
    title: "Food delivery platform",
    prompt:
      "Build a food delivery application with customer, restaurant and delivery partner panels. Use Next.js, FastAPI and PostgreSQL.",
    stack: "Next.js · FastAPI · PostgreSQL",
  },
  {
    title: "SaaS analytics dashboard",
    prompt:
      "Build a multi-tenant SaaS analytics dashboard with billing, team roles and event tracking. Use React, Node.js and ClickHouse.",
    stack: "React · Node.js · ClickHouse",
  },
  {
    title: "Realtime chat app",
    prompt:
      "Build a realtime chat application with channels, presence, file sharing and push notifications. Use React Native and Go.",
    stack: "React Native · Go · Redis",
  },
  {
    title: "AI document search",
    prompt:
      "Build an AI document search product with PDF ingestion, embeddings, semantic search and cited answers. Use FastAPI and pgvector.",
    stack: "FastAPI · pgvector · React",
  },
];

export function timestamp(date = new Date()) {
  return date.toTimeString().slice(0, 8);
}

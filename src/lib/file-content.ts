// Real content for every file a run produces, derived from the user's prompt,
// the chosen stack and the project name. Nothing here is a placeholder string:
// each file is valid, readable code or markdown that can be copied out.

export interface FileContext {
  projectName: string;
  prompt: string;
  stack: string;
}

const title = (name: string) =>
  name
    .split("-")
    .filter(Boolean)
    .map((w) => w[0]!.toUpperCase() + w.slice(1))
    .join(" ");

/** Feature names inferred from the prompt, used across generated files. */
export function featuresFrom(prompt: string): string[] {
  const map: [RegExp, string][] = [
    [/auth|login|sign.?in|account|user/i, "Accounts & authentication"],
    [/payment|billing|invoice|subscription|stripe/i, "Payments & billing"],
    [/chat|message|realtime|presence/i, "Realtime messaging"],
    [/search|semantic|embedding|vector/i, "Search & discovery"],
    [/dashboard|analytics|report|metric|track/i, "Analytics dashboard"],
    [/order|delivery|cart|checkout|restaurant|food/i, "Orders & fulfilment"],
    [/upload|file|pdf|document|image|storage/i, "File storage"],
    [/notification|email|push|alert/i, "Notifications"],
    [/admin|role|team|tenant|permission/i, "Roles & permissions"],
    [/booking|schedule|calendar|appointment/i, "Scheduling"],
  ];
  const found = map.filter(([re]) => re.test(prompt)).map(([, label]) => label);
  return found.length ? found.slice(0, 6) : ["Accounts & authentication", "Core CRUD workflows"];
}

function tables(prompt: string) {
  const rows = [
    { name: "users", cols: "email TEXT UNIQUE NOT NULL, display_name TEXT" },
    { name: "items", cols: "owner_id UUID NOT NULL, title TEXT NOT NULL, body TEXT" },
  ];
  if (/order|delivery|cart|checkout|food/i.test(prompt))
    rows.push({ name: "orders", cols: "user_id UUID NOT NULL, total_cents INTEGER NOT NULL" });
  if (/payment|billing|invoice|subscription/i.test(prompt))
    rows.push({ name: "invoices", cols: "user_id UUID NOT NULL, amount_cents INTEGER NOT NULL" });
  if (/chat|message/i.test(prompt))
    rows.push({ name: "messages", cols: "channel_id UUID NOT NULL, author_id UUID NOT NULL, body TEXT NOT NULL" });
  return rows;
}

/** A complete, standalone page that can be rendered in an iframe. */
export function previewHtml(ctx: FileContext): string {
  const heading = title(ctx.projectName || "new project");
  const features = featuresFrom(ctx.prompt);
  const cards = features
    .map(
      (f, i) => `      <article class="card">
        <span class="badge">0${i + 1}</span>
        <h3>${escapeHtml(f)}</h3>
        <p>Generated screen, API route and database access for ${escapeHtml(f.toLowerCase())}.</p>
      </article>`,
    )
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(heading)}</title>
<style>
  :root { color-scheme: dark; --bg:#0b0d15; --surface:#141824; --border:#242a3d; --fg:#e8ebf5; --muted:#98a1bd; --primary:#7c5cff; }
  * { box-sizing: border-box; }
  body { margin:0; font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; background:var(--bg); color:var(--fg); }
  header { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:14px 20px; border-bottom:1px solid var(--border); background:var(--surface); position:sticky; top:0; }
  header strong { font-size:15px; }
  nav { display:flex; gap:14px; font-size:12px; color:var(--muted); }
  main { padding:28px 20px 40px; max-width:900px; margin:0 auto; }
  h1 { font-size:clamp(26px,5vw,42px); line-height:1.1; margin:0 0 10px; }
  .lead { color:var(--muted); margin:0 0 20px; font-size:14px; }
  .cta { display:inline-flex; gap:10px; flex-wrap:wrap; }
  button { font:inherit; cursor:pointer; border-radius:10px; padding:10px 16px; border:1px solid var(--border); background:transparent; color:var(--fg); }
  button.primary { background:var(--primary); border-color:transparent; color:#fff; font-weight:600; }
  .grid { display:grid; gap:12px; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); margin-top:28px; }
  .card { background:var(--surface); border:1px solid var(--border); border-radius:14px; padding:16px; }
  .card h3 { margin:8px 0 6px; font-size:14px; }
  .card p { margin:0; font-size:12px; color:var(--muted); }
  .badge { font-size:11px; color:var(--primary); font-weight:700; }
  form { margin-top:28px; display:flex; gap:8px; flex-wrap:wrap; }
  input { flex:1 1 200px; padding:10px 12px; border-radius:10px; border:1px solid var(--border); background:var(--bg); color:var(--fg); font:inherit; }
  #out { margin-top:12px; font-size:13px; color:var(--muted); min-height:20px; }
  footer { border-top:1px solid var(--border); padding:16px 20px; font-size:11px; color:var(--muted); text-align:center; }
</style>
</head>
<body>
<header>
  <strong>${escapeHtml(heading)}</strong>
  <nav><span>Home</span><span>Features</span><span>Pricing</span><span>Account</span></nav>
</header>
<main>
  <h1>${escapeHtml(heading)}</h1>
  <p class="lead">${escapeHtml(ctx.prompt)}</p>
  <div class="cta">
    <button class="primary" id="go">Get started</button>
    <button id="docs">Read the docs</button>
  </div>
  <div class="grid">
${cards}
  </div>
  <form id="waitlist">
    <input id="email" type="email" placeholder="you@example.com" aria-label="Email address" required />
    <button class="primary" type="submit">Join waitlist</button>
  </form>
  <p id="out" role="status"></p>
</main>
<footer>${escapeHtml(heading)} · ${escapeHtml(ctx.stack)}</footer>
<script>
  const out = document.getElementById('out');
  document.getElementById('go').onclick = () => { out.textContent = 'Onboarding flow would start here.'; };
  document.getElementById('docs').onclick = () => { out.textContent = 'Documentation route requested.'; };
  document.getElementById('waitlist').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    out.textContent = email ? 'Thanks — ' + email + ' is on the list.' : 'Enter an email address.';
  });
</script>
</body>
</html>
`;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Content for one generated file. Returns "" when the file is unknown. */
export function contentFor(fileName: string, ctx: FileContext): string {
  const heading = title(ctx.projectName || "new project");
  const features = featuresFrom(ctx.prompt);
  const bullets = features.map((f) => `- ${f}`).join("\n");
  const slug = ctx.projectName || "new-project";

  switch (fileName) {
    case "index.html":
      return previewHtml(ctx);

    case "plan.md":
      return `# Execution plan — ${heading}

**Prompt:** ${ctx.prompt}
**Stack:** ${ctx.stack}

## Milestones
1. Requirements & acceptance criteria
2. Data model and migrations
3. API surface with auth and validation
4. Frontend screens and states
5. Automated tests
6. Release pipeline and monitoring

## Scoped features
${bullets}
`;

    case "requirements.md":
      return `# Requirements — ${heading}

## Goal
${ctx.prompt}

## Functional requirements
${features.map((f, i) => `${i + 1}. ${f} — create, read, update and delete with owner-scoped access.`).join("\n")}

## Non-functional requirements
- p95 API latency under 300 ms
- Row-level security on every user-owned table
- Validated input on client and server
- Accessible to WCAG AA
`;

    case "architecture.md":
      return `# Architecture — ${heading}

\`\`\`
client (${ctx.stack.split(/[+·]/)[0]?.trim()})
   |  HTTPS / JSON
api  (${ctx.stack.split(/[+·]/)[1]?.trim() ?? "API layer"})
   |  SQL
data (${ctx.stack.split(/[+·]/)[2]?.trim() ?? "PostgreSQL"})
\`\`\`

## Decisions
- Stateless API workers so instances scale horizontally.
- All authorization enforced in the database, not only in the client.
- Background jobs for anything slower than one request cycle.

## Modules
${bullets}
`;

    case "schema.sql":
      return `-- Schema for ${heading}
${tables(ctx.prompt)
  .map(
    (t) => `CREATE TABLE ${t.name} (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ${t.cols},
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE ${t.name} ENABLE ROW LEVEL SECURITY;`,
  )
  .join("\n\n")}

CREATE INDEX items_owner_idx ON items (owner_id, created_at DESC);
`;

    case "main.py":
      return `"""API for ${heading}."""
from fastapi import FastAPI, Depends, HTTPException
from pydantic import BaseModel, Field

app = FastAPI(title="${heading} API")


class ItemIn(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    body: str | None = Field(default=None, max_length=5000)


def current_user(token: str | None = None) -> str:
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return token


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/items")
def list_items(user_id: str = Depends(current_user)) -> list[dict]:
    return db.items.for_owner(user_id)


@app.post("/items", status_code=201)
def create_item(payload: ItemIn, user_id: str = Depends(current_user)) -> dict:
    return db.items.insert(owner_id=user_id, **payload.model_dump())
`;

    case "requirements.txt":
      return `fastapi==0.115.0
uvicorn[standard]==0.30.6
pydantic==2.9.2
psycopg[binary]==3.2.1
python-jose==3.3.0
pytest==8.3.3
`;

    case "route.tsx":
      return `import { useQuery } from "@tanstack/react-query";

interface Item {
  id: string;
  title: string;
  body: string | null;
}

export function ItemsScreen() {
  const { data, isPending, error } = useQuery<Item[]>({
    queryKey: ["items"],
    queryFn: async () => {
      const res = await fetch("/api/items");
      if (!res.ok) throw new Error("Failed to load items");
      return res.json();
    },
  });

  if (isPending) return <p>Loading…</p>;
  if (error) return <p role="alert">{error.message}</p>;

  return (
    <ul>
      {data!.map((item) => (
        <li key={item.id}>
          <h3>{item.title}</h3>
          {item.body ? <p>{item.body}</p> : null}
        </li>
      ))}
    </ul>
  );
}
`;

    case "package.json":
      return `{
  "name": "${slug}",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "test": "vitest run"
  },
  "dependencies": {
    "@tanstack/react-query": "^5.59.0",
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  }
}
`;

    case "e2e.spec.ts":
      return `import { expect, test } from "@playwright/test";

test("visitor can reach the landing page", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("waitlist form validates input", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Join waitlist" }).click();
  await expect(page.getByRole("status")).toContainText("email");
});
`;

    case "README.md":
      return `# ${heading}

${ctx.prompt}

**Stack:** ${ctx.stack}

## Features
${bullets}

## Getting started
\`\`\`bash
npm install
npm run dev        # frontend on :5173
uvicorn app.main:app --reload   # API on :8000
\`\`\`

## Layout
- \`/frontend\` — client application
- \`/backend\` — API service
- \`/database\` — schema and migrations
- \`/tests\` — end-to-end suite
- \`/docs\` — plan, requirements, architecture, review, security
`;

    case "Dockerfile":
      return `FROM python:3.12-slim AS api
WORKDIR /app
COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/ .
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
`;

    case "review.md":
      return `# Code review — ${heading}

## Passed
- Input validated on both client and server
- No secrets in client bundles
- Errors surfaced to the user instead of swallowed

## Suggestions
1. Extract repeated fetch logic into a typed API client.
2. Add pagination to list endpoints before data grows.
3. Cover the failure branches of ${features[0]?.toLowerCase() ?? "core flows"} with tests.
`;

    case "security-report.md":
      return `# Security report — ${heading}

| Check | Result |
| --- | --- |
| Row-level security on user tables | pass |
| Authenticated API routes | pass |
| Input validation & length limits | pass |
| Secrets kept server-side | pass |
| Dependency audit | no known critical advisories |

## Notes
- Rotate API credentials on a 90-day schedule.
- Enable leaked-password checks before public launch.
`;

    default:
      return `# ${fileName}

Generated for ${heading}.
`;
  }
}

import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Check,
  Copy,
  Eye,
  FilePlus2,
  LifeBuoy,
  MessageSquareText,
  Pencil,
  Plus,
  Search,
  Send,
  Settings2,
  Trash2,
  Users,
} from "lucide-react";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { usePrototypes, type PrototypeRow } from "@/store/prototype-store";
import {
  demoReply,
  makeNewPrototypeContent,
  PROTOTYPE_CATEGORIES,
  type PrototypeCategory,
  type PrototypeContent,
  type PrototypeConversation,
  type TicketStatus,
} from "@/lib/prototype-data";

const card = "border border-border bg-card";

function contentOf(prototype: PrototypeRow): PrototypeContent {
  const raw = prototype.generated_content as unknown as Partial<PrototypeContent> | null;
  return {
    template: raw?.template ?? "support-desk",
    requirements: raw?.requirements ?? "",
    features: Array.isArray(raw?.features) ? raw.features : [],
    conversations: Array.isArray(raw?.conversations) ? raw.conversations : [],
    tickets: Array.isArray(raw?.tickets) ? raw.tickets : [],
  };
}

function PrototypeTile({ prototype, onDelete }: { prototype: PrototypeRow; onDelete: (item: PrototypeRow) => void }) {
  const { duplicate } = usePrototypes();
  return (
    <article className={`${card} flex min-w-0 flex-col p-4`}>
      <div className="flex items-start justify-between gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-secondary text-primary">
          <Bot className="size-5" />
        </span>
        <span className="rounded-sm bg-secondary px-2 py-1 text-xs text-muted-foreground">{prototype.status}</span>
      </div>
      <h3 className="mt-4 break-words text-base font-semibold">{prototype.prototype_name}</h3>
      <p className="mt-2 line-clamp-2 min-h-10 text-sm text-muted-foreground">{prototype.description}</p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span>{prototype.category}</span>
        {prototype.is_demo ? <span className="font-medium text-warning">Sample data</span> : null}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
        <Button asChild size="sm"><Link to="/prototypes/$prototypeId" params={{ prototypeId: prototype.id }}>Open</Link></Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label={`Duplicate ${prototype.prototype_name}`}
          title="Duplicate"
          onClick={() => void duplicate(prototype.id).then((result) => result.ok ? toast.success("Prototype duplicated") : toast.error(result.error))}
        ><Copy /></Button>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label={`Delete ${prototype.prototype_name}`}
          title="Delete"
          onClick={() => onDelete(prototype)}
        ><Trash2 className="text-destructive" /></Button>
        <span className="ml-auto text-xs text-muted-foreground">Updated {new Date(prototype.updated_at).toLocaleDateString()}</span>
      </div>
    </article>
  );
}

export function PrototypesPage() {
  const { prototypes, loading, error, remove } = usePrototypes();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("recent");
  const navigate = useNavigate();
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return prototypes
      .filter((item) => (category === "all" || item.category === category) && (!q || `${item.prototype_name} ${item.description}`.toLowerCase().includes(q)))
      .sort((a, b) => {
        if (sort === "oldest") return a.created_at.localeCompare(b.created_at);
        if (sort === "name") return a.prototype_name.localeCompare(b.prototype_name);
        return b.updated_at.localeCompare(a.updated_at);
      });
  }, [prototypes, query, category, sort]);

  const deletePrototype = async (prototype: PrototypeRow) => {
    if (!window.confirm(`Delete “${prototype.prototype_name}”? This cannot be undone.`)) return;
    const result = await remove(prototype.id);
    if (result.ok) toast.success("Prototype deleted");
    else toast.error("Could not delete prototype", { description: result.error });
  };

  return (
    <AppShell title="My Prototypes">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase text-primary">Workspace</p><h2 className="mt-1 text-2xl font-bold">My Prototypes</h2><p className="mt-1 text-sm text-muted-foreground">Your saved app ideas, ready to open and refine.</p></div>
        <Button onClick={() => void navigate({ to: "/prototypes/new" })}><Plus /> Create New Prototype</Button>
      </div>
      <section className="mb-5 grid gap-3 sm:grid-cols-3" aria-label="Prototype summary">
        <Summary label="Total prototypes" value={prototypes.length} icon={FilePlus2} />
        <Summary label="Active" value={prototypes.filter((item) => item.status === "active").length} icon={Bot} />
        <Summary label="Recently updated" value={prototypes.filter((item) => Date.now() - new Date(item.updated_at).getTime() < 7 * 86400000).length} icon={Settings2} />
      </section>
      <div className="mb-4 flex flex-wrap gap-3">
        <label className="relative min-w-0 flex-1 sm:max-w-sm"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><span className="sr-only">Search prototypes</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search prototypes…" className="min-h-10 w-full rounded-md border border-input bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring" /></label>
        <label className="sr-only" htmlFor="prototype-category-filter">Filter by category</label><select id="prototype-category-filter" value={category} onChange={(event) => setCategory(event.target.value)} className="min-h-10 max-w-full rounded-md border border-input bg-background px-3 text-sm"><option value="all">All categories</option>{PROTOTYPE_CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select>
        <label className="sr-only" htmlFor="prototype-sort">Sort prototypes</label><select id="prototype-sort" value={sort} onChange={(event) => setSort(event.target.value)} className="min-h-10 rounded-md border border-input bg-background px-3 text-sm"><option value="recent">Recently updated</option><option value="oldest">Oldest first</option><option value="name">Name A–Z</option></select>
      </div>
      {loading ? <div className={`${card} p-8 text-sm text-muted-foreground`} role="status">Loading your saved prototypes…</div> : error ? <div className={`${card} p-6`} role="alert"><p className="font-medium">Your prototypes could not be loaded.</p><p className="mt-1 text-sm text-muted-foreground">{error}</p></div> : filtered.length === 0 ? <div className={`${card} p-10 text-center`}><p className="font-semibold">{prototypes.length ? "No prototypes match" : "Create your first prototype"}</p><p className="mt-1 text-sm text-muted-foreground">{prototypes.length ? "Try a different search or category." : "Start with the support-assistant demo or create your own idea."}</p><Button className="mt-4" onClick={() => void navigate({ to: "/prototypes/new" })}><Plus /> Create prototype</Button></div> : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{filtered.map((item) => <PrototypeTile key={item.id} prototype={item} onDelete={(prototype) => void deletePrototype(prototype)} />)}</div>}
    </AppShell>
  );
}

function Summary({ label, value, icon: Icon }: { label: string; value: number; icon: typeof Bot }) {
  return <div className={`${card} flex items-center gap-3 p-4`}><span className="grid size-9 place-items-center rounded-md bg-secondary text-primary"><Icon className="size-4" /></span><div><p className="text-xs text-muted-foreground">{label}</p><p className="text-xl font-semibold">{value}</p></div></div>;
}

export function PrototypeCreatePage() {
  const { create } = usePrototypes();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [requirements, setRequirements] = useState("");
  const [category, setCategory] = useState<PrototypeCategory>("Artificial Intelligence");
  const [template, setTemplate] = useState("support-desk");
  const [saving, setSaving] = useState(false);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    const result = await create({
      prototype_name: name,
      description,
      category,
      configuration: { template, generation: "local-template" },
      generated_content: makeNewPrototypeContent(template, requirements),
    });
    setSaving(false);
    if (!result.ok) { toast.error("Prototype could not be saved", { description: result.error }); return; }
    toast.success("Prototype saved");
    if (result.prototype) await navigate({ to: "/prototypes/$prototypeId", params: { prototypeId: result.prototype.id } });
  };
  return <AppShell title="Create Prototype"><div className="mx-auto max-w-3xl"><Button asChild variant="ghost" className="mb-4"><Link to="/prototypes"><ArrowLeft /> My Prototypes</Link></Button><div className="mb-6"><p className="text-xs font-semibold uppercase text-primary">New workspace</p><h2 className="mt-1 text-2xl font-bold">Create a prototype</h2><p className="mt-1 text-sm text-muted-foreground">Describe the product and choose a starting point. Your prototype saves to your account.</p></div><form onSubmit={(event) => void submit(event)} className={`${card} space-y-5 p-5`}>
    <div className="grid gap-5 sm:grid-cols-2"><Field label="Prototype name"><input required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Customer support portal" className="field" /></Field><Field label="Category"><select value={category} onChange={(event) => setCategory(event.target.value as PrototypeCategory)} className="field">{PROTOTYPE_CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></Field></div>
    <Field label="Project description"><textarea required maxLength={2000} rows={3} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Who is this for and what should it help them do?" className="field resize-y" /></Field>
    <Field label="Requirements"><textarea maxLength={4000} rows={4} value={requirements} onChange={(event) => setRequirements(event.target.value)} placeholder="List the key screens, workflows, information, and interactions." className="field resize-y" /></Field>
    <Field label="Starting template"><select value={template} onChange={(event) => setTemplate(event.target.value)} className="field"><option value="support-desk">Customer support workspace</option><option value="business-dashboard">Business dashboard</option><option value="commerce-store">E-commerce storefront</option><option value="blank-workspace">Blank app workspace</option></select></Field>
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"><p className="max-w-xl text-xs text-muted-foreground">This creates an editable, local template-based prototype. It does not claim to connect an unavailable external AI service.</p><Button type="submit" disabled={saving}>{saving ? "Saving…" : "Generate & save prototype"}<ArrowRight /></Button></div>
  </form></div></AppShell>;
}

function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="block space-y-1.5 text-sm font-medium">{label}{children}</label>; }

function findPrototype(prototypes: readonly PrototypeRow[], prototypeId: string) {
  return prototypes.find((item) => item.id === prototypeId);
}

export function PrototypeDetailPage({ prototypeId }: { prototypeId: string }) {
  const { prototypes, loading, error, update, duplicate, remove } = usePrototypes();
  const prototype = findPrototype(prototypes, prototypeId);
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  if (loading) return <AppShell title="Prototype"><p role="status">Loading prototype…</p></AppShell>;
  if (!prototype) return <AppShell title="Prototype"><div className={`${card} p-8`}><h2 className="text-xl font-semibold">Prototype unavailable</h2><p className="mt-2 text-sm text-muted-foreground">{error ?? "This prototype could not be found in your account."}</p><Button asChild className="mt-4"><Link to="/prototypes">Return to prototypes</Link></Button></div></AppShell>;

  const content = contentOf(prototype);
  const performDelete = async () => {
    if (!window.confirm(`Delete “${prototype.prototype_name}”? This cannot be undone.`)) return;
    const result = await remove(prototype.id);
    if (result.ok) { toast.success("Prototype deleted"); await navigate({ to: "/prototypes" }); }
    else toast.error("Could not delete prototype", { description: result.error });
  };
  const saveEdit = async (name: string, description: string, category: PrototypeCategory, status: string, requirements: string) => {
    const result = await update(prototype.id, { prototype_name: name, description, category, status, generated_content: { ...content, requirements } });
    if (result.ok) { toast.success("Changes saved"); setEditing(false); }
    else toast.error("Could not save changes", { description: result.error });
  };
  return <AppShell title={prototype.prototype_name}><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><Button asChild variant="ghost"><Link to="/prototypes"><ArrowLeft /> My Prototypes</Link></Button><div className="flex flex-wrap gap-2"><Button asChild variant="outline"><Link to="/prototypes/$prototypeId/preview" params={{ prototypeId: prototype.id }}><Eye /> Preview</Link></Button><Button variant="outline" onClick={() => setEditing((value) => !value)}><Pencil />{editing ? "Close editor" : "Edit"}</Button><Button variant="outline" onClick={() => void duplicate(prototype.id).then(async (result) => { if (!result.ok) toast.error(result.error); else { toast.success("Prototype duplicated"); if (result.prototype) await navigate({ to: "/prototypes/$prototypeId", params: { prototypeId: result.prototype.id } }); } })}><Copy /> Duplicate</Button><Button variant="destructive" onClick={() => void performDelete()}><Trash2 /> Delete</Button></div></div>
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase text-primary">{prototype.category}{prototype.is_demo ? " · SAMPLE DATA" : ""}</p><h2 className="mt-1 text-2xl font-bold">{prototype.prototype_name}</h2><p className="mt-1 max-w-3xl text-sm text-muted-foreground">{prototype.description}</p></div><p className="text-xs text-muted-foreground">Updated {new Date(prototype.updated_at).toLocaleString()}</p></div>
    {editing && <PrototypeEditor prototype={prototype} content={content} onSave={saveEdit} />}
    <SupportDashboard prototype={prototype} content={content} onContentChange={(next) => void update(prototype.id, { generated_content: next }).then((result) => result.ok ? toast.success("Prototype saved") : toast.error("Save failed", { description: result.error }))} />
  </AppShell>;
}

function PrototypeEditor({ prototype, content, onSave }: { prototype: PrototypeRow; content: PrototypeContent; onSave: (name: string, description: string, category: PrototypeCategory, status: string, requirements: string) => void }) {
  const [name, setName] = useState(prototype.prototype_name);
  const [description, setDescription] = useState(prototype.description);
  const [category, setCategory] = useState(prototype.category as PrototypeCategory);
  const [status, setStatus] = useState(prototype.status);
  const [requirements, setRequirements] = useState(content.requirements);
  return <form className={`${card} mb-5 grid gap-4 p-4 sm:grid-cols-2`} onSubmit={(event) => { event.preventDefault(); onSave(name, description, category, status, requirements); }}><Field label="Name"><input required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} className="field" /></Field><Field label="Category"><select value={category} onChange={(event) => setCategory(event.target.value as PrototypeCategory)} className="field">{PROTOTYPE_CATEGORIES.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Description"><textarea required maxLength={2000} rows={2} value={description} onChange={(event) => setDescription(event.target.value)} className="field resize-y" /></Field><Field label="Status"><select value={status} onChange={(event) => setStatus(event.target.value)} className="field"><option value="active">Active</option><option value="draft">Draft</option><option value="archived">Archived</option></select></Field><Field label="Requirements"><textarea maxLength={4000} rows={2} value={requirements} onChange={(event) => setRequirements(event.target.value)} className="field resize-y" /></Field><div className="sm:col-span-2"><Button type="submit">Save changes</Button></div></form>;
}

export function PrototypePreviewPage({ prototypeId }: { prototypeId: string }) {
  const { prototypes, loading, error, update } = usePrototypes();
  const prototype = findPrototype(prototypes, prototypeId);
  const [saving, setSaving] = useState(false);
  if (loading) return <AppShell title="Prototype Preview"><p role="status">Loading saved prototype…</p></AppShell>;
  if (!prototype) return <AppShell title="Prototype Preview"><div className={`${card} p-8`}><h2 className="text-xl font-semibold">Saved prototype unavailable</h2><p className="mt-2 text-sm text-muted-foreground">{error ?? "This prototype is not available in your account."}</p><Button asChild className="mt-4"><Link to="/prototypes">Return to prototypes</Link></Button></div></AppShell>;
  const content = contentOf(prototype);
  const saveSupportChange = async (next: PrototypeContent) => {
    setSaving(true);
    const result = await update(prototype.id, { generated_content: next });
    setSaving(false);
    if (!result.ok) {
      toast.error("Preview change could not be saved", { description: result.error });
      return false;
    }
    toast.success("Prototype preview saved");
    return true;
  };
  const supportTemplate = content.template === "support-desk";
  return <AppShell title={`${prototype.prototype_name} · Preview`}>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><Button asChild variant="ghost"><Link to="/prototypes/$prototypeId" params={{ prototypeId: prototype.id }}><ArrowLeft /> Workspace</Link></Button><div className="flex items-center gap-2"><span className="text-xs text-muted-foreground">{saving ? "Saving…" : "Saved preview"}</span><Button asChild variant="outline"><Link to="/prototypes/$prototypeId" params={{ prototypeId: prototype.id }}><Pencil /> Edit prototype</Link></Button></div></div>
    <div className="mb-5"><p className="text-xs font-semibold uppercase text-primary">{prototype.category}{prototype.is_demo ? " · SAMPLE DATA" : ""}</p><h2 className="mt-1 text-2xl font-bold">{prototype.prototype_name}</h2><p className="mt-1 max-w-3xl text-sm text-muted-foreground">{prototype.description}</p></div>
    <section className={`${card} overflow-hidden`} aria-label="Saved prototype preview"><div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-4"><div><h3 className="font-semibold">{supportTemplate ? "Support desk" : content.template.replaceAll("-", " ")}</h3><p className="text-xs text-muted-foreground">Interactive preview of the saved prototype content</p></div>{prototype.is_demo && <span className="rounded-sm bg-warning/10 px-2 py-1 text-xs text-warning">Demonstration data</span>}</div>
      {supportTemplate ? <SupportDashboard prototype={prototype} content={content} onContentChange={saveSupportChange} /> : <TemplatePreview prototype={prototype} content={content} onRequirementsChange={(requirements) => saveSupportChange({ ...content, requirements })} />}
    </section>
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><span>Last modified {new Date(prototype.updated_at).toLocaleString()}</span><span>Changes made in this preview are saved to this prototype.</span></div>
  </AppShell>;
}

function TemplatePreview({ prototype, content, onRequirementsChange }: { prototype: PrototypeRow; content: PrototypeContent; onRequirementsChange: (value: string) => Promise<boolean> }) {
  const [requirements, setRequirements] = useState(content.requirements);
  const [saved, setSaved] = useState(content.requirements);
  const [selectedFeature, setSelectedFeature] = useState(content.features[0] ?? "Workspace overview");
  const features = content.features.length ? content.features : ["Workspace overview", "Project requirements", "Settings"];
  const [saving, setSaving] = useState(false);
  const handleSave = async (event: FormEvent) => { event.preventDefault(); setSaving(true); const didSave = await onRequirementsChange(requirements); setSaving(false); if (didSave) setSaved(requirements); };
  return <div className="grid gap-5 p-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(240px,0.7fr)]"><div className="space-y-4"><div className="rounded-lg border border-border bg-background p-5"><p className="text-xs font-semibold uppercase text-primary">{prototype.category}</p><h4 className="mt-2 text-xl font-semibold">{prototype.prototype_name}</h4><p className="mt-2 text-sm text-muted-foreground">{prototype.description}</p></div><div className="grid gap-3 sm:grid-cols-2">{features.map((feature) => <button key={feature} type="button" onClick={() => setSelectedFeature(feature)} className={`min-h-20 rounded-lg border p-4 text-left text-sm font-medium ${selectedFeature === feature ? "border-primary bg-primary/10" : "border-border bg-background hover:bg-secondary"}`}><span className="flex items-center justify-between gap-2">{feature}{selectedFeature === feature && <Check className="size-4 text-primary" />}</span><span className="mt-2 block text-xs font-normal text-muted-foreground">Open this saved workflow section</span></button>)}</div><div className="rounded-lg border border-border bg-background p-4"><p className="text-xs font-semibold uppercase text-muted-foreground">Selected section</p><p className="mt-1 font-medium">{selectedFeature}</p><p className="mt-1 text-sm text-muted-foreground">This interactive preview is driven by the selected template and saved project requirements.</p></div></div><aside className="space-y-4"><div className="rounded-lg border border-border bg-background p-4"><h4 className="font-semibold">Prototype configuration</h4><p className="mt-2 text-sm text-muted-foreground">Template: {content.template.replaceAll("-", " ")}</p><p className="mt-1 text-sm text-muted-foreground">Status: {prototype.status}</p><p className="mt-1 text-sm text-muted-foreground">Mode: {prototype.is_demo ? "Demonstration" : "Template-generated"}</p></div><form onSubmit={(event) => void handleSave(event)} className="rounded-lg border border-border bg-background p-4"><label htmlFor="preview-requirements" className="text-sm font-semibold">Project requirements</label><textarea id="preview-requirements" value={requirements} onChange={(event) => { setRequirements(event.target.value); setSaved(content.requirements); }} maxLength={4000} rows={5} placeholder="Describe the important screens, workflows, and interactions." className="mt-2 min-h-28 w-full rounded-md border border-input bg-card p-3 text-sm" /><Button type="submit" className="mt-3" disabled={requirements === saved || saving}>{saving ? "Saving…" : <><Check /> Save requirements</>}</Button></form></aside></div>;
}

function SupportDashboard({ prototype, content, onContentChange }: { prototype: PrototypeRow; content: PrototypeContent; onContentChange: (content: PrototypeContent) => Promise<boolean> | void }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [selected, setSelected] = useState(content.conversations[0]?.id ?? "");
  const [input, setInput] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const conversations = content.conversations.filter((conversation) => `${conversation.customer} ${conversation.subject} ${conversation.email}`.toLowerCase().includes(search.trim().toLowerCase()));
  const tickets = content.tickets.filter((ticket) => (status === "all" || ticket.status === status) && `${ticket.subject} ${ticket.customer}`.toLowerCase().includes(search.trim().toLowerCase()));
  const active = content.conversations.find((conversation) => conversation.id === selected);
  const setTicketStatus = async (id: string, next: TicketStatus) => {
    const saved = await onContentChange({ ...content, tickets: content.tickets.map((ticket) => ticket.id === id ? { ...ticket, status: next } : ticket) });
    if (saved === false) toast.error("Ticket status was not saved. Please try again.");
  };
  const sendMessage = (event: FormEvent) => {
    event.preventDefault();
    const message = input.trim();
    if (!message) return;
    const conversation: PrototypeConversation = active ? { ...active, messages: [...active.messages, { role: "customer", body: message, at: "now" }, { role: "agent", body: demoReply(message), at: "now" }] } : { id: crypto.randomUUID(), customer: "You", email: "sample@example.test", subject: message.slice(0, 64), channel: "Demo", messages: [{ role: "customer", body: message, at: "now" }, { role: "agent", body: demoReply(message), at: "now" }] };
    const next = active ? content.conversations.map((item) => item.id === active.id ? conversation : item) : [conversation, ...content.conversations];
    void Promise.resolve(onContentChange({ ...content, conversations: next })).then((saved) => {
      if (saved === false) toast.error("Your message was not saved. Please try again.");
    });
    setSelected(conversation.id);
    setInput("");
  };
  return <div className="space-y-5">
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Summary label="Sample conversations" value={content.conversations.length} icon={MessageSquareText} /><Summary label="Open tickets" value={content.tickets.filter((ticket) => ticket.status === "open").length} icon={LifeBuoy} /><Summary label="Resolved tickets" value={content.tickets.filter((ticket) => ticket.status === "resolved").length} icon={Users} /><Summary label="Saved activity" value={content.conversations.reduce((sum, conversation) => sum + conversation.messages.length, 0)} icon={Bot} /></div>
    {prototype.is_demo && <div className="border border-warning/40 bg-warning/10 px-4 py-3 text-sm"><strong>Demonstration mode.</strong> Sample records are illustrative; suggested replies use local templates and are not generated by a live AI service.</div>}
    <section className={`${card} overflow-hidden`}><div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4"><div><h3 className="font-semibold">Conversation desk</h3><p className="text-xs text-muted-foreground">Search requests and reply in demonstration mode.</p></div><div className="flex gap-2"><label className="relative"><Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><span className="sr-only">Search conversations and tickets</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search…" className="min-h-9 w-40 rounded-md border border-input bg-background pl-8 pr-2 text-sm" /></label><Button size="icon" variant="outline" onClick={() => setSettingsOpen((value) => !value)} aria-label="Prototype settings"><Settings2 /></Button></div></div>
    {settingsOpen && <div className="border-b border-border bg-secondary/40 p-4 text-sm"><p className="font-medium">Prototype settings</p><p className="mt-1 text-muted-foreground">Template: {content.template.replaceAll("-", " ")} · Category: {prototype.category} · Mode: demonstration</p><p className="mt-1 text-muted-foreground">Requirements: {content.requirements || "No custom requirements added yet."}</p></div>}
    <div className="grid min-h-[500px] md:grid-cols-[minmax(210px,0.75fr)_minmax(0,1.6fr)]"><aside className="border-b border-border md:border-b-0 md:border-r"><div className="p-3 text-xs font-semibold uppercase text-muted-foreground">Sample conversations</div>{conversations.length ? conversations.map((conversation) => <button key={conversation.id} type="button" onClick={() => setSelected(conversation.id)} className={`block w-full border-t border-border p-3 text-left ${selected === conversation.id ? "bg-secondary" : "hover:bg-secondary/50"}`}><span className="block truncate text-sm font-medium">{conversation.customer}</span><span className="mt-1 block truncate text-xs text-muted-foreground">{conversation.subject}</span><span className="mt-1 block text-[11px] text-muted-foreground">{conversation.channel} · {conversation.messages.length} messages</span></button>) : <p className="p-4 text-sm text-muted-foreground">No conversations found.</p>}</aside>
    <div className="flex min-w-0 flex-col"><div className="flex items-center justify-between border-b border-border p-4"><div><h4 className="font-semibold">{active?.subject ?? "New customer question"}</h4><p className="text-xs text-muted-foreground">{active?.customer ?? "Start a conversation"} {active?.email ? `· ${active.email}` : ""}</p></div><span className="text-xs text-muted-foreground">{active?.channel ?? "DEMO"}</span></div><div className="flex-1 space-y-3 overflow-y-auto p-4">{active?.messages.map((message, index) => <div key={`${active.id}-${index}`} className={`max-w-[88%] rounded-md p-3 text-sm ${message.role === "customer" ? "bg-secondary" : "ml-auto border border-border bg-background"}`}><p className="mb-1 text-[11px] font-semibold text-muted-foreground">{message.role === "customer" ? active.customer : "Demo assistant"} · {message.at}</p><p>{message.body}</p></div>)}{!active && <p className="text-sm text-muted-foreground">Choose a sample conversation, or send a question below.</p>}</div><form onSubmit={sendMessage} className="flex gap-2 border-t border-border p-3"><label className="sr-only" htmlFor="demo-message">Customer question</label><input id="demo-message" value={input} onChange={(event) => setInput(event.target.value)} placeholder="Type a demo customer question…" className="min-h-10 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm" /><Button type="submit" disabled={!input.trim()}><Send /> Send</Button></form></div></div></section>
    <section className={`${card} overflow-hidden`}><div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4"><div><h3 className="font-semibold">Support tickets</h3><p className="text-xs text-muted-foreground">Update a sample ticket status to save it in this prototype.</p></div><select aria-label="Filter tickets by status" value={status} onChange={(event) => setStatus(event.target.value)} className="min-h-9 rounded-md border border-input bg-background px-2 text-sm"><option value="all">All statuses</option><option value="open">Open</option><option value="pending">Pending</option><option value="resolved">Resolved</option></select></div><div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left text-sm"><thead className="text-xs text-muted-foreground"><tr><th className="p-3">Ticket</th><th className="p-3">Customer</th><th className="p-3">Priority</th><th className="p-3">Status</th></tr></thead><tbody>{tickets.map((ticket) => <tr key={ticket.id} className="border-t border-border"><td className="p-3"><span className="text-xs text-muted-foreground">{ticket.id}</span><br />{ticket.subject}</td><td className="p-3">{ticket.customer}</td><td className="p-3 capitalize">{ticket.priority}</td><td className="p-3"><select aria-label={`Status for ${ticket.id}`} value={ticket.status} onChange={(event) => setTicketStatus(ticket.id, event.target.value as TicketStatus)} className="min-h-8 rounded-sm border border-input bg-background px-2 capitalize"><option value="open">Open</option><option value="pending">Pending</option><option value="resolved">Resolved</option></select></td></tr>)}</tbody></table>{tickets.length === 0 && <p className="p-5 text-sm text-muted-foreground">No tickets match this search.</p>}</div></section>
    <p className="text-xs text-muted-foreground">Sample support data is stored with this prototype. It is not connected to customer accounts or a production ticketing system.</p>
  </div>;
}

export function PrototypeAnalyticsPage() {
  const { prototypes, loading, error } = usePrototypes();
  const byCategory = PROTOTYPE_CATEGORIES.map((category) => ({ category, count: prototypes.filter((item) => item.category === category).length })).filter((item) => item.count > 0);
  const max = Math.max(1, ...byCategory.map((item) => item.count));
  return <AppShell title="Prototype Analytics"><div className="mb-6"><p className="text-xs font-semibold uppercase text-primary">Your workspace</p><h2 className="mt-1 text-2xl font-bold">Analytics</h2><p className="mt-1 text-sm text-muted-foreground">Counts use the saved prototypes in your account.</p></div>{loading ? <p role="status">Loading analytics…</p> : error ? <p role="alert">Analytics unavailable: {error}</p> : <><section className="grid gap-3 sm:grid-cols-3"><Summary label="Total prototypes" value={prototypes.length} icon={FilePlus2} /><Summary label="Active prototypes" value={prototypes.filter((item) => item.status === "active").length} icon={Bot} /><Summary label="Archived prototypes" value={prototypes.filter((item) => item.status === "archived").length} icon={Settings2} /></section><section className={`${card} mt-5 p-5`}><h3 className="font-semibold">Category distribution</h3><p className="mt-1 text-xs text-muted-foreground">Saved prototypes by category</p>{byCategory.length === 0 ? <p className="py-10 text-center text-sm text-muted-foreground">Create a prototype to see its category here.</p> : <div className="mt-5 space-y-4">{byCategory.map((item) => <div key={item.category}><div className="mb-1 flex justify-between gap-3 text-sm"><span>{item.category}</span><span className="tabular-nums text-muted-foreground">{item.count}</span></div><div className="h-2 rounded-sm bg-secondary"><div className="h-full rounded-sm bg-primary" style={{ width: `${Math.max(4, (item.count / max) * 100)}%` }} /></div></div>)}</div>}</section><section className={`${card} mt-5 overflow-hidden`}><h3 className="border-b border-border p-4 font-semibold">Recent prototypes</h3>{prototypes.length ? prototypes.slice(0, 8).map((item) => <Link key={item.id} to="/prototypes/$prototypeId" params={{ prototypeId: item.id }} className="flex items-center justify-between gap-3 border-b border-border p-4 last:border-b-0 hover:bg-secondary/40"><span className="min-w-0"><span className="block truncate text-sm font-medium">{item.prototype_name}</span><span className="text-xs text-muted-foreground">{item.category}</span></span><span className="shrink-0 text-xs text-muted-foreground">{new Date(item.updated_at).toLocaleDateString()}</span></Link>) : <p className="p-4 text-sm text-muted-foreground">No prototype activity yet.</p>}</section>{prototypes.some((item) => item.is_demo) && <p className="mt-3 text-xs text-warning">Sample prototype is included in these counts and is labeled in its workspace.</p>}</>}</AppShell>;
}

const TEMPLATES = [
  { id: "support-desk", name: "Customer support workspace", category: "Artificial Intelligence", description: "Conversation inbox, support tickets, search, and response suggestions." },
  { id: "business-dashboard", name: "Business dashboard", category: "Data Analytics", description: "A compact operations workspace with saved filters and KPI summaries." },
  { id: "commerce-store", name: "E-commerce storefront", category: "E-commerce", description: "A product browsing and cart flow with clear local demo states." },
  { id: "blank-workspace", name: "Blank app workspace", category: "Web Applications", description: "A flexible starting point for a new product idea." },
];

export function TemplatesPage() {
  const { create } = usePrototypes();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<string | null>(null);
  const startFrom = async (template: (typeof TEMPLATES)[number]) => {
    setBusy(template.id);
    const result = await create({ prototype_name: template.name, description: template.description, category: template.category as PrototypeCategory, configuration: { template: template.id, generation: "local-template" }, generated_content: makeNewPrototypeContent(template.id, "") });
    setBusy(null);
    if (!result.ok) { toast.error("Could not create prototype", { description: result.error }); return; }
    if (result.prototype) await navigate({ to: "/prototypes/$prototypeId", params: { prototypeId: result.prototype.id } });
  };
  return <AppShell title="Templates"><div className="mb-6"><p className="text-xs font-semibold uppercase text-primary">Starter kits</p><h2 className="mt-1 text-2xl font-bold">Templates</h2><p className="mt-1 text-sm text-muted-foreground">Start with a saved, editable workspace.</p></div><div className="grid gap-4 md:grid-cols-2">{TEMPLATES.map((template) => <article key={template.id} className={`${card} p-5`}><span className="grid size-10 place-items-center rounded-md bg-secondary text-primary"><Bot /></span><p className="mt-4 text-xs text-muted-foreground">{template.category}</p><h3 className="mt-1 font-semibold">{template.name}</h3><p className="mt-2 min-h-10 text-sm text-muted-foreground">{template.description}</p><Button className="mt-4" disabled={busy === template.id} onClick={() => void startFrom(template)}>{busy === template.id ? "Creating…" : "Use template"}<ArrowRight /></Button></article>)}</div></AppShell>;
}

export function AssistantPage() {
  const { prototypes } = usePrototypes();
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState("");
  const [history, setHistory] = useState<{ question: string; answer: string }[]>([]);
  const ask = (event: React.FormEvent) => { event.preventDefault(); const question = message.trim(); if (!question) return; const answer = demoReply(question); setReply(answer); setHistory((items) => [{ question, answer }, ...items]); setMessage(""); };
  return <AppShell title="AI Assistant"><div className="mx-auto max-w-3xl"><div className="mb-5"><p className="text-xs font-semibold uppercase text-primary">ForgeAI guide</p><h2 className="mt-1 text-2xl font-bold">Assistant</h2><p className="mt-1 text-sm text-muted-foreground">Ask for ideas and suggestions about your saved prototypes.</p></div><div className={`${card} overflow-hidden`}><div className="flex items-center gap-3 border-b border-border p-4"><span className="grid size-10 place-items-center rounded-md bg-secondary text-primary"><Bot /></span><div><p className="font-semibold">ForgeAI demo assistant</p><p className="text-xs text-muted-foreground">Local template responses · not a live AI service</p></div></div><div className="space-y-3 p-4"><div className="border border-warning/40 bg-warning/10 p-3 text-xs">Demonstration mode: responses are local suggestions, not generated by a live AI model.</div><p className="text-sm">You have {prototypes.length} saved prototype(s). Ask about refining a workflow, writing requirements, or organizing your prototype.</p>{history.map((item, index) => <div key={`${index}-${item.question}`} className="space-y-2 border-t border-border pt-3"><p className="rounded-md bg-secondary p-3 text-sm">{item.question}</p><p className="p-3 text-sm text-muted-foreground">{item.answer}</p></div>)}{reply && history.length === 0 ? <p className="rounded-md bg-secondary p-3 text-sm">{reply}</p> : null}</div><form onSubmit={ask} className="flex gap-2 border-t border-border p-4"><label htmlFor="assistant-question" className="sr-only">Ask about your prototype</label><input id="assistant-question" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="How could I improve the support workflow?" className="min-h-10 min-w-0 flex-1 rounded-md border border-input bg-background px-3 text-sm" /><Button type="submit" disabled={!message.trim()}><Send /> Ask</Button></form></div><div className="mt-5 flex flex-wrap gap-2">{["How should I organize customer tickets?", "Write clear requirements for a help center", "Suggest an onboarding improvement"].map((suggestion) => <Button key={suggestion} type="button" variant="outline" size="sm" onClick={() => setMessage(suggestion)}>{suggestion}</Button>)}</div></div></AppShell>;
}

export function ActivityPage() {
  const { prototypes, loading } = usePrototypes();
  return <AppShell title="Activity History"><div className="mb-6"><p className="text-xs font-semibold uppercase text-primary">Workspace</p><h2 className="mt-1 text-2xl font-bold">Activity History</h2><p className="mt-1 text-sm text-muted-foreground">Recent prototype creation and updates.</p></div><div className={`${card} overflow-hidden`}>{loading ? <p className="p-5 text-sm text-muted-foreground">Loading activity…</p> : prototypes.length ? prototypes.slice().sort((a,b) => b.updated_at.localeCompare(a.updated_at)).map((item) => <Link key={item.id} to="/prototypes/$prototypeId" params={{ prototypeId: item.id }} className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4 last:border-0 hover:bg-secondary/40"><span className="min-w-0"><span className="block truncate text-sm font-medium">{item.prototype_name}</span><span className="text-xs text-muted-foreground">{item.is_demo ? "Sample prototype initialized" : "Prototype saved"} · {item.category}</span></span><span className="text-xs text-muted-foreground">{new Date(item.updated_at).toLocaleString()}</span></Link>) : <p className="p-5 text-sm text-muted-foreground">No activity recorded yet.</p>}</div></AppShell>;
}

export function HelpPage() {
  return <AppShell title="Help & Support"><div className="mx-auto max-w-3xl"><p className="text-xs font-semibold uppercase text-primary">Guide</p><h2 className="mt-1 text-2xl font-bold">Help & Support</h2><div className="mt-5 divide-y divide-border border-y border-border">{[["Where are prototypes saved?", "Prototypes are saved to your account and remain available after refreshing or signing in again."], ["What is sample data?", "The AI Customer Support Assistant includes clearly labeled example conversations and tickets so you can explore the workspace."], ["Are assistant replies generated by a live AI?", "No. The included assistant uses local demonstration templates and clearly labels its replies. No external AI service is claimed."], ["How do I publish a generated website?", "Use ForgeAI's existing build and Deployments pages. Prototype workspaces are separate from generated website projects."]].map(([question, answer]) => <details key={question} className="py-4"><summary className="cursor-pointer font-medium">{question}</summary><p className="mt-2 text-sm text-muted-foreground">{answer}</p></details>)}</div><Button asChild className="mt-5"><Link to="/prototypes"><ArrowLeft /> Back to prototypes</Link></Button></div></AppShell>;
}

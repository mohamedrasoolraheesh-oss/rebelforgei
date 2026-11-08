<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->
- Released sites are served from `/api/public/sites/$projectId` with a CSP `sandbox` header (opaque origin) and store visitor data in `site_records` via the service role only after checking the project has a live release — keeps generated code isolated from ForgeAI sessions.
- Keep AI gateway providers and per-request run-ID handling in server-only `*.server.ts` modules, because secrets and provider implementations must stay out of browser bundles.
- Keep saved prototypes in a dedicated owner-scoped table and module, separate from website-builder projects, so prototype CRUD does not alter the existing build/release contract.

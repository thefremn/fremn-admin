# FREMN Admin / CRM — Project Guide

Internal admin app for FREMN (fremn.com). A separate Next.js app that talks to the
same Supabase project as the public site. The team uses it to work through website
form submissions, demos, Solvia requests and blog posts. Invite-only: Supabase
email + password auth, no public signup (users are added in the Supabase dashboard).

Read `AGENTS.md`, `DESIGN.md` and `schema.md` before making changes. Where this file
and older notes disagree, the code and `DESIGN.md` win.

---

## Stack

- **Next.js 16** (App Router) + **React 19** + React Compiler (`babel-plugin-react-compiler`), TypeScript.
  This Next version has breaking changes vs. older training data — check
  `node_modules/next/dist/docs/` before using an API you're unsure of.
  Notably, request interception lives in `src/proxy.ts` (export `proxy`), not `middleware.ts`.
- **Tailwind CSS v4** (CSS-first config: tokens are in `src/app/globals.css` under `@theme inline`; there is no `tailwind.config.ts`).
- **shadcn/ui** built on `@base-ui/react` (`src/components/ui/`). Add components with `npx shadcn@latest add <name>`.
- **Supabase** via `@supabase/ssr` + `@supabase/supabase-js`.
- **zod** for validation (`src/lib/blog/validate.ts`). Note: it is only a transitive dependency — add it to `package.json` before relying on it elsewhere.
- **sonner** for toasts (`<Toaster />` in `src/app/layout.tsx`; call `toast()` / `toast.error()` from `sonner`).
- **lucide-react** for icons. No other icon or UI libraries.
- HTML sanitising: `isomorphic-dompurify` (`src/lib/blog/sanitize.ts`), `sanitize-html` (`src/lib/html/sanitize.ts`).

Commands: `npm run dev`, `npm run build`, `npm run lint`. There is no test suite; verify with build + lint + type-check.

Env (`.env.local`, git-ignored):
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

---

## Layout of the code (`src/`)

```
app/
  layout.tsx              fonts (Newsreader, Inter, DM Mono), AuthProvider, Toaster
  page.tsx                → /dashboard
  login/page.tsx          sign-in
  preview/[slug]/page.tsx blog post preview
  dashboard/
    layout.tsx            client auth guard + AppHeader; on /dashboard also CRMShell (tab track)
    page.tsx              the CRM: one page, areas chosen by ?tab= (lib/dashboard-tabs.ts)
                            overview (default) | form-submissions | demos-created | solvia-requests | blog-posts
    blog/                 list, new, [id] (uses BlogForm + BodyEditor)
    careers/new, careers/[id], testimonials/new, testimonials/[id]   standalone forms
    careers, leads, solvia, testimonials (index pages)  → redirect into /dashboard?tab=…
    demos/page.tsx
  actions/                server actions: blog.ts (save/publish/delete), crm.ts (setStatus, removeRecord)
  api/                    route handlers: blog, blog/[id], demos, requests, solvia-requests,
                          stats (tab counts), overview (Overview tab data),
                          export (CSV / XLSX of a table: date range + filters, or ?ids= for a selection)
components/
  AppHeader, CRMShell, TabTrack, DataTable, DetailPanel, BulkBar, BlogForm, BodyEditor, ConfirmModal
  overview/Overview.tsx   stat tiles, activity charts (14D / 12W / 6M), status pipeline bars, recent activity
  earnings-chart.tsx, number-roll.tsx, text-morph.tsx   Hairline UI (registry @hairline, MIT).
                          EarningsChart is the chart component for bar/time-series charts. Wrap it in
                          `<div className="chart-theme">` so its shadcn tokens map to FREMN colours.
  demos/                  demo-area table, detail panel, bulk bar, delete dialog, etc.
  ui/                     shadcn primitives + crm-button, status-tag, empty-state
  Sidebar, TopBar, StatCard, StatsBand   legacy — no longer imported anywhere
context/AuthContext.tsx   session, user, loading, signOut
lib/
  supabase.ts             browser client `supabase` (+ legacy `supabaseAdmin`, see below)
  supabase/server.ts      createAdminClient() — service role, `server-only`
  api-auth.ts             getApiUser() — cookie session check for route handlers
  db/                     data layer: blog.ts, demos.ts, requests.ts, statuses.ts, types.ts
  blog/                   validate.ts (zod schema, slug + read-time), sanitize.ts
proxy.ts                  redirects unauthenticated /dashboard/* → /login, and /login → /dashboard when signed in
```

### Data flow

- Reads and writes go through **server-side** code: `lib/db/*` functions called from
  server actions (`app/actions/*`) or route handlers (`app/api/*`), using
  `createAdminClient()` from `lib/supabase/server.ts`.
- Route handlers must check `getApiUser()` and return 401 when it's null.
- Server actions are callable by direct POST, so each one checks `getApiUser()` itself too.
- List tabs filter by `created_at` with a `DateRange` (`lib/date-range.ts`): the browser sends
  exact `from` / `to` instants (`rangeToQuery`), routes read them with `rangeFromSearchParams`.
- Bulk delete: `removeRecords` in `actions/crm.ts` (one `.in("id", …)` query). Export columns
  live in `lib/export/build.ts`; CSV cells are guarded against formula injection.
- Server actions validate input (zod for blog), enforce slug uniqueness and call `revalidatePath`.
- `lib/db/*` functions throw on Supabase errors; callers catch and surface them via toast.

### Known issue — client-side `supabaseAdmin`

`lib/supabase.ts` still exports `supabaseAdmin`, and some `"use client"` pages import it
directly: `dashboard/page.tsx`, `careers/new`, `careers/[id]`, `testimonials/new`,
`testimonials/[id]`. In the browser the service key is undefined, so this falls back
to the anon key and is subject to RLS. Don't add new uses. When touching these pages,
move their queries into a server action or route handler that uses `createAdminClient()`.

---

## Database

Full SQL, indexes and RLS policies are in `schema.md`. Row types are in `src/lib/db/types.ts`.

| Table             | Used for                          | Notes |
|-------------------|-----------------------------------|-------|
| `blog_posts`      | Blog                              | `published`, `published_at`, unique `slug` |
| `career_roles`    | Careers forms                     | `tags text[]`, `active`, `display_order` |
| `requests`        | Form submissions / pilot requests | `status`: new, contacted, in_progress, resolved, closed, spam |
| `solvia_requests` | Solvia requests                   | has `status` |
| `demo_leads`      | Demos created                     | status set in `lib/db/statuses.ts` |
| `testimonials`    | Testimonials forms                | `active` |

Don't recreate existing tables. Status values and labels live in `lib/db/statuses.ts`; keep them in sync with the DB check constraints.

The service role key bypasses RLS. Never expose it to the browser: only use it via
`createAdminClient()` in server-only code.

---

## Design

`DESIGN.md` is the source of truth. In short:

- A **light, monochrome editorial** workspace: white canvas, black/grey ink, hairline rules.
  The overall look is a slim near-black app header, a segmented tab track with a black
  active capsule, an Overview tab summarising every area, dense hairline tables, a slide-in detail panel and a sticky bottom bulk bar.
- **Fonts:** one family, Inter (variable, `font-sans`), for everything: headings, copy,
  labels, numbers (add `tabular-nums` where digits must line up). DM Mono (`font-code`) is
  only for code: the HTML body editor and the slug field. Don't add other families.
- **Form fields:** the base Input / Textarea / Select use the `.field` class (grey fill,
  visible border, blue focus ring; tokens `--color-field*`). Don't strip it with
  `border-0 bg-transparent` overrides.
- **Accent:** Fremn blue `#2563eb` (`accent` tokens) is used for primary actions,
  the active tab badge, the stats-band rule, the open-row bar, focus rings and links.
- **Status tones:** each status has a colour family (`src/lib/status-tone.ts`,
  `--tone-*` in `globals.css`). Use `StatusTag` and `StatusSelect` from `components/ui/`, and
  always show the label next to the colour.
- **Themes:** dark is the default (`next-themes`, `components/theme-provider.tsx`),
  with a Light / Dark / System switch (`ThemeSwitcher`) in the header and on the login page.
  Every token has a dark value under `.dark` in `globals.css`, so use tokens and avoid fixed
  colours or `dark:` variants. The header uses its own `header` tokens and stays near-black in both themes.
- Use the tokens from `globals.css` (`bg-canvas`, `text-ink-soft`, `border-hairline`,
  `bg-surface-track`, `text-accent`, …) rather than raw hex values.
- **Don't** use gradients, glows, glass, blurred blobs, emoji or decorative illustration.
  Don't use boxed or shadowed rows, rounded table rows, or colour as the only way to show status,
  and don't add hues beyond the accent and the status tones.

---

## Conventions

- Use shadcn/ui components. Don't hand-roll inputs, buttons, dialogs or toasts.
  Use `ConfirmModal` or `demos/DeleteDialog` for confirmations, never `alert()` or `confirm()`.
- No `any` types: use or extend the interfaces in `lib/db/types.ts`.
- Every Supabase call handles its error. Surface failures with `toast.error(...)`.
- Show a loading state for every async action and disable controls while it is pending.
- Sanitize `body_html` server-side before it is saved or rendered.
- Blog keyboard shortcuts: `/` search, `N` new, `Cmd/Ctrl+S` save, `Esc` close panel.
- Don't commit `.env*`, logs or machine-local settings.

---

## Deployment

Vercel. Set the three env vars in the project settings. Intended domain: cms.fremn.com or admin.fremn.com.

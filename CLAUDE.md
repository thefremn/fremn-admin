# FREMN CMS — Claude Code Build Instructions

You are building a complete internal Content Management System for FREMN (fremn.com).
This is a separate Next.js 15 App Router project that connects to the same Supabase
project as the main FREMN website.

Read this entire file before writing a single line of code.
Follow every instruction exactly. Do not skip sections.

---

## WHAT YOU ARE BUILDING

A dark-themed internal CMS dashboard at a separate URL (e.g. cms.fremn.com or
fremn-cms.vercel.app). The team uses it to manage all content on the main FREMN site.

### Sections to build:
1. Login page (Supabase Auth — email + password)
2. Dashboard home (stats overview)
3. Blog posts manager (list, create, edit, publish/unpublish, delete)
4. Career roles manager (list, create, edit, toggle active, delete)
5. Pilot requests viewer (read-only leads inbox)
6. Testimonials manager (list, create, edit, toggle active, delete)

---

## TECH STACK

### Styling: Tailwind CSS v4 + shadcn/ui
Use Tailwind utility classes as the primary styling method.
Use shadcn/ui components for all interactive UI elements (inputs, buttons, dialogs,
tables, badges, toggles, selects, toasts). Do NOT hand-roll these from scratch.

Install shadcn/ui components as needed via:
```bash
npx shadcn@latest add button input textarea select badge dialog switch table
  toast label separator card skeleton
```

For custom visuals (glow effects, ambient backgrounds, gradient text) that Tailwind
can't express cleanly, use a scoped `<style>` block or CSS variables in globals.css.

DO NOT use any other UI library (MUI, Chakra, Radix directly, etc.).
DO NOT write sprawling inline style objects — use Tailwind classes first.

---

## DESIGN SYSTEM

### Color Tokens (add to globals.css as CSS variables AND tailwind.config)
```css
:root {
  --bg:            #0B0E17;
  --surface:       rgba(26,31,43,0.6);
  --surface-hover: rgba(26,31,43,0.85);
  --border:        rgba(255,255,255,0.06);
  --border-hover:  rgba(30,107,255,0.25);
  --blue:          #1E6BFF;
  --blue-dark:     #0F52BA;
  --cyan:          #5BC0EB;
  --text-primary:  #F0F4FF;
  --text-muted:    #6B7A99;
  --danger:        #f87171;
  --success:       #4ade80;
  --warning:       #fbbf24;
}
```

Extend `tailwind.config.ts` to expose these as utilities:
```typescript
theme: {
  extend: {
    colors: {
      bg:      "var(--bg)",
      surface: "var(--surface)",
      blue:    "var(--blue)",
      "blue-dark": "var(--blue-dark)",
      cyan:    "var(--cyan)",
      primary: "var(--text-primary)",
      muted:   "var(--text-muted)",
      danger:  "var(--danger)",
      success: "var(--success)",
      warning: "var(--warning)",
    },
    fontFamily: {
      display: ["'Syne'", "sans-serif"],
      body:    ["'DM Sans'", "sans-serif"],
    },
  }
}
```

### Fonts
```
@import url('https://fonts.googleapis.com/css2?family=Syne:wght@600;700;800&family=DM+Sans:wght@300;400;500&display=swap');
```
- Headings / logo / stat numbers: `font-display`
- Body / labels / inputs:         `font-body`

### Visual Language

**Cards:** Use shadcn `<Card>` but override with:
```
bg-surface border border-[rgba(255,255,255,0.06)] rounded-2xl
```
Hover state on interactive cards: `hover:border-[rgba(30,107,255,0.25)] transition-colors`

**Inputs:** Use shadcn `<Input>` / `<Textarea>`. Override via globals.css:
```css
.fremn-input {
  background: rgba(10,10,10,0.6);
  border: 1px solid rgba(255,255,255,0.07);
  border-radius: 10px;
  color: var(--text-primary);
}
.fremn-input:focus {
  border-color: rgba(30,107,255,0.4);
  box-shadow: 0 0 0 3px rgba(30,107,255,0.1);
}
```
Apply the `fremn-input` class on top of shadcn input classes.

**Buttons:** Use shadcn `<Button>` with these variants:

| Variant       | Class override |
|---------------|----------------|
| Primary       | `bg-gradient-to-br from-blue to-blue-dark text-white rounded-xl` |
| Danger        | `bg-[rgba(248,113,113,0.1)] border border-[rgba(248,113,113,0.3)] text-danger` |
| Ghost         | `bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.07)] text-muted` |

**Badges:** Use shadcn `<Badge>`. Custom variant for status:
- Published/Active: `bg-[rgba(74,222,128,0.1)] text-success border border-[rgba(74,222,128,0.2)]`
- Draft/Inactive:   `bg-[rgba(107,122,153,0.1)] text-muted border border-[rgba(107,122,153,0.2)]`

**Tables:** Use shadcn `<Table>`. Override row hover:
```css
tbody tr:hover { background: rgba(255,255,255,0.02); }
```

**Toggle/Switch:** Use shadcn `<Switch>`. Override track color:
```css
[data-state=checked] { background-color: var(--success) !important; }
```

**Sidebar:**
```
fixed left-0 top-0 h-full w-[220px]
bg-[rgba(11,14,23,0.95)] border-r border-[rgba(255,255,255,0.05)]
flex flex-col backdrop-blur-xl
```

**Ambient glow** (add to every page behind content):
```css
.glow {
  position: fixed; top: -200px; left: 50%;
  transform: translateX(-50%);
  width: 800px; height: 500px; border-radius: 50%;
  background: radial-gradient(ellipse, rgba(30,107,255,0.06) 0%, transparent 65%);
  pointer-events: none; z-index: 0;
}
```

---

## PROJECT SETUP

### 1. Create the project
```bash
npx create-next-app@latest fremn-cms --typescript --app --tailwind --eslint
cd fremn-cms
```

### 2. Install Supabase
```bash
npm install @supabase/supabase-js @supabase/ssr
```

### 3. Install shadcn/ui
```bash
npx shadcn@latest init
```
When prompted:
- Style: Default
- Base color: Slate
- CSS variables: Yes

Then add all needed components:
```bash
npx shadcn@latest add button input textarea select badge dialog switch table
  toast label separator card skeleton dropdown-menu
```

### 4. Create .env.local
```
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
```

### 5. tsconfig.json — ensure path alias works
```json
"paths": { "@/*": ["./*"] }
```

---

## FILE STRUCTURE

Build exactly this structure:

```
fremn-cms/
├── app/
│   ├── globals.css
│   ├── layout.tsx
│   ├── page.tsx                        (redirects to /dashboard)
│   ├── login/
│   │   └── page.tsx
│   └── dashboard/
│       ├── layout.tsx                  (sidebar + auth guard)
│       ├── page.tsx                    (stats overview)
│       ├── blog/
│       │   ├── page.tsx                (blog list)
│       │   ├── new/page.tsx            (create post)
│       │   └── [id]/page.tsx           (edit post)
│       ├── careers/
│       │   ├── page.tsx                (roles list)
│       │   └── new/page.tsx            (create role)
│       ├── leads/
│       │   └── page.tsx                (pilot requests inbox)
│       └── testimonials/
│           ├── page.tsx                (testimonials list)
│           └── new/page.tsx            (create testimonial)
├── components/
│   ├── Sidebar.tsx
│   ├── TopBar.tsx
│   ├── StatCard.tsx
│   └── ConfirmModal.tsx               (wraps shadcn <Dialog>)
├── context/
│   └── AuthContext.tsx
├── lib/
│   └── supabase.ts
└── middleware.ts
```

---

## SUPABASE SETUP

### lib/supabase.ts
```typescript
import { createClient } from "@supabase/supabase-js";

const URL  = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const SVC  = process.env.SUPABASE_SERVICE_ROLE_KEY!;

// Browser client — used for auth
export const supabase = createClient(URL, ANON);

// Admin client — used for all DB operations (bypasses RLS)
export const supabaseAdmin = createClient(URL, SVC);
```

### middleware.ts (root of project)
Protect all /dashboard routes. Redirect unauthenticated users to /login.
Redirect authenticated users away from /login to /dashboard.
Use @supabase/ssr createServerClient with cookie handling.

### context/AuthContext.tsx
"use client" provider. Exposes: session, user, loading, signOut.
Use supabase.auth.getSession() on mount and onAuthStateChange to keep in sync.

---

## DATABASE TABLES

These tables already exist in Supabase. Do not recreate them.
Use these exact column names in all queries.

### blog_posts
```
id                bigint (PK, auto)
created_at        timestamptz
updated_at        timestamptz
slug              text (unique)
title             text
excerpt           text
body_html         text
tag               text (nullable)
read_time_minutes int (nullable)
author_name       text
author_bio        text (nullable)
published         boolean (default false)
published_at      timestamptz (nullable)
```

### career_roles
```
id            bigint (PK, auto)
created_at    timestamptz
updated_at    timestamptz
title         text
department    text
location      text
type          text
tags          text[]
email_subject text (nullable)
active        boolean (default true)
display_order int (default 0)
```

### pilot_requests
```
id              bigint (PK, auto)
created_at      timestamptz
clinic_name     text
contact_name    text
phone           text
email           text
specialty       text (nullable)
automation_note text (nullable)
```

### testimonials
```
id         bigint (PK, auto)
created_at timestamptz
name       text
role       text
location   text
specialty  text
quote      text
initials   text
color      text
active     boolean (default true)
```

---

## PAGE-BY-PAGE INSTRUCTIONS

---

### PAGE 1 — app/login/page.tsx

"use client". No sidebar. Full-page centered layout.

Use shadcn `<Card>`, `<Input>`, `<Button>`, `<Label>`.

UI:
- FREMN logo — `font-display text-3xl font-bold` with gradient:
  `bg-gradient-to-r from-blue to-cyan bg-clip-text text-transparent`
- "Content Management System" subtitle in `text-muted text-sm`
- "Sign in to continue" heading — `font-display text-xl text-primary`
- `<Label>` + `<Input className="fremn-input">` for email and password
- Password input: Enter key submits
- Error banner using shadcn destructive variant or a red-bordered div
- Submit `<Button>` with loading spinner (use a Loader2 icon from lucide-react,
  `animate-spin`, hidden unless loading)

Logic:
```typescript
const { error } = await supabase.auth.signInWithPassword({ email, password });
if (!error) router.push("/dashboard");
```

Background: `min-h-screen bg-bg flex items-center justify-center` + `.glow` div.

---

### PAGE 2 — app/dashboard/layout.tsx

"use client". Wraps all dashboard pages.

Auth guard: on mount, check session. If not authenticated, router.push("/login").
While checking: full-screen `bg-bg flex items-center justify-center` with
a shadcn `<Skeleton>` spinner or a Loader2 icon.

Layout:
```
flex h-screen bg-bg overflow-hidden
```
Left: `<Sidebar />` (fixed, 220px).
Right: `flex flex-col flex-1 overflow-hidden` → `<TopBar />` + `<main className="flex-1 overflow-y-auto p-8">`.

---

### COMPONENT — components/Sidebar.tsx

"use client". Fixed left column.

Logo at top:
```
font-display text-xl font-bold bg-gradient-to-r from-blue to-cyan bg-clip-text text-transparent
```

Nav links using Next.js `<Link>`. Use `usePathname()` for active detection.

Active link:
```
bg-[rgba(30,107,255,0.1)] border border-[rgba(30,107,255,0.2)] text-primary rounded-xl
```
Inactive link:
```
text-muted hover:text-primary hover:bg-[rgba(255,255,255,0.03)] rounded-xl transition-colors
```

Nav items:
```
/dashboard           → LayoutDashboard  "Overview"
/dashboard/blog      → FileText         "Blog Posts"
/dashboard/careers   → Briefcase        "Careers"
/dashboard/leads     → Inbox            "Pilot Requests"
/dashboard/testimonials → Quote         "Testimonials"
```

Use icons from `lucide-react` (size 16, `className="shrink-0"`).

Sign out button at bottom — use shadcn `<Button variant="ghost">` with LogOut icon.
Call signOut() from useAuth(), then router.push("/login").

---

### COMPONENT — components/TopBar.tsx

"use client". Top bar of the dashboard.

```
h-14 flex items-center justify-between px-8 border-b border-[rgba(255,255,255,0.05)]
bg-[rgba(11,14,23,0.8)] backdrop-blur-sm
```

Left: page title prop — `font-display text-lg font-semibold text-primary`
Right: user email from useAuth() — `text-sm text-muted`

---

### COMPONENT — components/StatCard.tsx

Use shadcn `<Card>` with class overrides.

Props: `label`, `value`, `sublabel?`, `color?`

```tsx
<Card className="bg-surface border-[rgba(255,255,255,0.06)] rounded-2xl p-6">
  <p className="text-xs text-muted uppercase tracking-widest font-body">{label}</p>
  <p className={`font-display text-4xl font-bold mt-2`} style={{ color: color ?? "var(--text-primary)" }}>
    {value}
  </p>
  {sublabel && <p className="text-xs text-muted mt-1">{sublabel}</p>}
</Card>
```

---

### COMPONENT — components/ConfirmModal.tsx

"use client". Wrap shadcn `<Dialog>` / `<AlertDialog>`.

Props: `open`, `title`, `message`, `onConfirm`, `onCancel`, `loading`

Use `<AlertDialog>` from shadcn for semantic correctness:
- Cancel → `<AlertDialogCancel>` (ghost style)
- Confirm → `<AlertDialogAction>` (danger style — red background)
- Spinner: Loader2 icon inside confirm button when loading=true

---

### PAGE 3 — app/dashboard/page.tsx (Overview)

Server component. Fetch counts from Supabase admin client.

Stats grid — `grid grid-cols-2 gap-4`:
- Total blog posts / published count
- Total career roles / active count
- Total pilot requests / this week's count
- Total testimonials / active count

Below grid — `grid grid-cols-2 gap-4 mt-6`:
- "Recent Leads" card — last 5 pilot_requests (clinic name + specialty + date)
- "Recent Posts" card — last 5 blog_posts (title + status badge + date)

Each panel uses shadcn `<Card>` with a section label in `font-display text-sm uppercase tracking-widest text-muted`.

---

### PAGE 4 — app/dashboard/blog/page.tsx (Blog List)

"use client". Fetch all blog_posts ordered by created_at desc.

Top bar row: `flex items-center justify-between mb-6`:
- `font-display text-2xl font-bold text-primary` heading
- `<Button>` linking to /dashboard/blog/new with a Plus icon

Use shadcn `<Table>`, `<TableHeader>`, `<TableBody>`, `<TableRow>`, `<TableHead>`, `<TableCell>`.

Columns: Title | Tag | Author | Status | Published At | Actions

**Status badge** (shadcn `<Badge>`):
- Published: `bg-[rgba(74,222,128,0.1)] text-success border-[rgba(74,222,128,0.2)]` + green dot
- Draft: `bg-[rgba(107,122,153,0.1)] text-muted border-[rgba(107,122,153,0.2)]` + muted dot

**Actions** per row (use shadcn `<Button size="sm">`):
- Edit → navigate to /dashboard/blog/[id]
- Publish / Unpublish → toggle published + published_at
- Delete → opens `<ConfirmModal>`

After any mutation, refetch the list.

---

### PAGE 5 — app/dashboard/blog/new/page.tsx (Create Post)

"use client". Use shadcn `<Label>`, `<Input>`, `<Textarea>`, `<Switch>`, `<Button>`.

Form fields:
- Title (Input, required)
- Slug (Input, required) — with a small ghost `<Button>` "Generate" beside it
- Excerpt (Textarea, required)
- Tag (Input, optional)
- Author Name (Input, required, default "Team FREMN")
- Author Bio (Input, optional)
- Read Time Minutes (Input type="number", optional)
- Body HTML (Textarea, `min-h-[320px] font-mono text-sm`, required)
  Label below: `"Write raw HTML — <h2>, <p>, <ul>, <li>, <blockquote>, <strong>"`
- Published (`<Switch>` + `<Label>` — if checked, set published_at=now())

Two buttons at bottom: "Save as Draft" (ghost) + "Publish Now" (primary gradient).

On success: toast + router.push("/dashboard/blog").

Slug generator:
```typescript
const generateSlug = (title: string) =>
  title.toLowerCase().trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
```

---

### PAGE 6 — app/dashboard/blog/[id]/page.tsx (Edit Post)

"use client". Same form as new post, pre-filled. Fetch post by id on mount.
On save: update row. If toggling to published and published_at is null, set now().
Show "Last saved at [time]" in `text-xs text-muted` after successful save.
Back link → /dashboard/blog using shadcn `<Button variant="ghost">` with ArrowLeft icon.

---

### PAGE 7 — app/dashboard/careers/page.tsx (Career Roles List)

"use client". Same table pattern as blog list.

Columns: Title | Department | Location | Type | Tags | Status | Order | Actions

**Tags column**: render each tag as a small `<Badge>` with
`bg-[rgba(91,192,235,0.1)] text-cyan border-[rgba(91,192,235,0.2)]`.

**Status**: shadcn `<Switch>` — clicking toggles `active` boolean inline.

**Order**: Up/Down `<Button size="icon" variant="ghost">` with ChevronUp/ChevronDown icons.

**Actions**: Edit (navigate to edit page) + Delete (ConfirmModal).

---

### PAGE 8 — app/dashboard/careers/new/page.tsx (Create Role)

"use client". Use shadcn form components.

Fields:
- Title (Input, required)
- Department (Input, required)
- Location (Input, required, default "Remote")
- Type (shadcn `<Select>`: Full-time | Part-time | Contract | Internship)
- Tags (Input — type comma-separated; render live as removable `<Badge>` pills below)
  Each pill has an × button. On submit, split to text[].
- Email Subject (Input, optional)
- Active (`<Switch>`, default true)
- Display Order (Input type="number", default 0)

On submit: insert into career_roles, redirect to /dashboard/careers.

---

### PAGE 9 — app/dashboard/leads/page.tsx (Pilot Requests)

"use client". Read-only.

Stats row at top using two inline stat pills (not full StatCards):
```
Total Leads: N   |   This Week: N
```
Styled as `inline-flex gap-2 items-center bg-surface border border-[...] rounded-xl px-4 py-2`.

Use shadcn `<Table>`. Columns: Clinic | Specialty | Contact | Phone | Email | Note | Date

Note column: truncate at 60 chars, `title` attribute for full text on hover.
Row click: expand inline (toggle a `expandedId` state) to show full automation_note
in a `bg-[rgba(30,107,255,0.04)] border-t border-[rgba(255,255,255,0.04)] p-4 text-sm text-muted` row.

Export CSV button (top right) — `<Button variant="ghost">` with Download icon.

CSV export:
```typescript
const exportCSV = (rows: PilotRequest[]) => {
  const headers = ["Clinic", "Specialty", "Contact", "Phone", "Email", "Note", "Date"];
  const csv = [
    headers.join(","),
    ...rows.map(r => [
      r.clinic_name, r.specialty ?? "", r.contact_name,
      r.phone, r.email, `"${(r.automation_note ?? "").replace(/"/g, "'")}"`,
      new Date(r.created_at).toLocaleDateString("en-IN")
    ].join(","))
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href = url; a.download = "fremn-leads.csv"; a.click();
  URL.revokeObjectURL(url);
};
```

---

### PAGE 10 — app/dashboard/testimonials/page.tsx (Testimonials List)

"use client". Same table pattern.

Columns: Name | Role | Specialty | Active | Actions

Active: shadcn `<Switch>` — toggles `active` boolean inline.

Actions: Edit (navigate to /dashboard/testimonials/[id]) + Delete (ConfirmModal).

---

### PAGE 11 — app/dashboard/testimonials/new/page.tsx (Create Testimonial)

"use client". Use shadcn form components.

Fields:
- Name (Input, required)
- Role (Input, required)
- Location (Input, required)
- Specialty (Input, required)
- Quote (Textarea, required)
- Initials (Input, required, maxLength=2)
  Ghost `<Button>` "Auto-generate" beside it:
  first letter of first word + first letter of last word of name.
- Color — three preset swatch buttons (`#1E6BFF`, `#5BC0EB`, `#0F52BA`)
  Each is a `w-8 h-8 rounded-full border-2` button; selected state gets
  `border-white ring-2 ring-white/30`, unselected gets `border-transparent opacity-60`.
  Also allow a free-text Input for custom hex.
- Active (`<Switch>`, default true)

On submit: insert, redirect to /dashboard/testimonials.

---

## TOAST NOTIFICATIONS

Use shadcn's built-in `useToast()` hook and `<Toaster>` component.
Add `<Toaster />` to app/layout.tsx.

Usage:
```typescript
const { toast } = useToast();
toast({ title: "Post published", variant: "default" });
toast({ title: "Error", description: err.message, variant: "destructive" });
```

Do NOT build a custom toast system.

---

## ERROR HANDLING

Every Supabase call: check `error` return or use try/catch.
On error: call `toast({ variant: "destructive", ... })`.
Loading states: set `disabled` on all `<Button>` and `<Input>` components while pending.
Loading indicator inside buttons: `<Loader2 className="animate-spin w-4 h-4 mr-2" />` from lucide-react.

---

## ICONS

Use `lucide-react` exclusively. Do NOT use inline SVG for icons.
Common icons used:
```
LayoutDashboard, FileText, Briefcase, Inbox, Quote,
Plus, Pencil, Trash2, Eye, EyeOff, LogOut, ArrowLeft,
ChevronUp, ChevronDown, Download, Loader2, Check, X
```

---

## SUPABASE AUTH SETUP (do this first)

Before running the app:
1. Supabase dashboard → Authentication → Users → Add user
2. Enter email (e.g. team@fremn.com) and a strong password
3. No public signup — this CMS is invite-only

---

## DEPLOYMENT

1. `vercel --prod` from the fremn-cms directory
2. Add all three env vars in Vercel → Project → Settings → Environment Variables
3. Set custom domain: cms.fremn.com or admin.fremn.com

---

## WHAT NOT TO DO

- Do NOT write inline style objects for things Tailwind can handle cleanly.
- Do NOT hand-roll form inputs, buttons, modals, or toasts — use shadcn components.
- Do NOT use any UI library other than shadcn/ui.
- Do NOT expose SUPABASE_SERVICE_ROLE_KEY to the browser. Server-side only.
- Do NOT use `any` TypeScript types — define proper interfaces for every table.
- Do NOT skip loading states.
- Do NOT use alert() or confirm() — use ConfirmModal (shadcn AlertDialog).
- Do NOT use Inter, Roboto, or system fonts. Use Syne + DM Sans as specified.
- Do NOT produce generic blue-on-white dashboard aesthetics. Honour the dark FREMN palette.

---

## START HERE

```bash
npx create-next-app@latest fremn-cms --typescript --app --tailwind --eslint
cd fremn-cms
npm install @supabase/supabase-js @supabase/ssr
npx shadcn@latest init
npx shadcn@latest add button input textarea select badge dialog alert-dialog
  switch table toast label separator card skeleton dropdown-menu
```

Create .env.local with the three environment variables.

Build order:
`tailwind.config.ts` → `globals.css` → `lib/supabase.ts` → `middleware.ts` →
`context/AuthContext.tsx` → `components/` → `app/login/` → `app/dashboard/`

Test login before building any dashboard page.
Build dashboard pages one at a time, testing each before moving on.
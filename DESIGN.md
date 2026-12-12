---
version: "DESIGN.md Pro"
name: Fremn CRM
basedOn: "Arc Analysis (getdesign.md)"
analyzedBy: getdesign.md
source: "https://getdesign.md/design-md/arc"
license: "getdesign.md License — https://getdesign.md/license"
# Third-party analysis, not affiliated with Arc. Keep the analyzedBy, source and license lines when copying or sharing this file.
description: "Design system for the Fremn internal CRM: a monochrome, editorial workspace with a serif summary band, a segmented switcher for form submissions, demos, Solvia requests and blog posts, hairline data tables, and a sticky action bar. No brand hue, no gradients, no decorative illustration."

colors:
  primary: "#0b0b0b"
  on-primary: "#ffffff"
  on-primary-muted: "#919191"
  button-smoke: "#282828"
  canvas: "#ffffff"
  surface-track: "#f7f7f7"
  surface-toggle: "#f4f4f4"
  hairline: "#e3e3e3"
  hairline-bar: "#e7e7e7"
  timeline-rail: "#e2e2e2"
  key-border: "#d2d2d2"
  ink: "#000000"
  ink-soft: "#262626"
  ink-muted: "#7f7f7f"
  ink-inactive: "#6f6f6f"
  ink-subtle: "#999999"
  ink-eyebrow: "#9f9f9f"
  accent: "#2563eb"
  on-accent: "#ffffff"

typography:
  display:
    fontFamily: Newsreader
    fontSize: 72px
    fontWeight: 600
    lineHeight: 80px
    letterSpacing: -3.6px
  heading-lg:
    fontFamily: Newsreader
    fontSize: 48px
    fontWeight: 600
    lineHeight: 54px
    letterSpacing: -2px
  heading-md:
    fontFamily: Newsreader
    fontSize: 32px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -1px
  lead:
    fontFamily: Inter
    fontSize: 22px
    fontWeight: 350
    lineHeight: 30px
    letterSpacing: -0.5px
  title:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 350
    lineHeight: 22px
    letterSpacing: -0.2px
  body:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 350
    lineHeight: 22px
    letterSpacing: -0.15px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 350
    lineHeight: 20px
    letterSpacing: -0.1px
  tab:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 350
    lineHeight: 20px
    letterSpacing: -0.1px
  button:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 350
    lineHeight: 18px
    letterSpacing: -0.1px
  button-pill:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0
  mono:
    fontFamily: DM Mono
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 1.2px
  mono-data:
    fontFamily: DM Mono
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0
  key:
    fontFamily: Inter
    fontSize: 11px
    fontWeight: 500
    lineHeight: 11px
    letterSpacing: -0.2px

rounded:
  none: 0px
  xs: 5px
  sm: 8px
  md: 10px
  xl: 20px
  pill: 60px
  full: 9999px

spacing:
  xxs: 4px
  xs: 8px
  sm: 16px
  md: 24px
  lg: 32px
  xl: 48px
  xxl: 64px
  section: 72px
  section-lg: 96px
  row: 56px

components:
  stats-band:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.display}"
    height: 300px
  stat-label:
    textColor: "{colors.on-primary-muted}"
    typography: "{typography.mono}"
  button-pill-dark:
    backgroundColor: "{colors.button-smoke}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button-pill}"
    rounded: "{rounded.pill}"
    padding: 12px 20px
    height: 40px
  button-outline:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: 0px 18px
    height: 40px
  button-ghost:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink-subtle}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    padding: 0px 18px
    height: 40px
  button-segment:
    textColor: "{colors.ink-inactive}"
    typography: "{typography.tab}"
    rounded: "{rounded.full}"
    padding: 7px 14px
    height: 34px
  button-segment-active:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.tab}"
    rounded: "{rounded.full}"
    padding: 7px 14px
    height: 34px
  count-badge:
    backgroundColor: "{colors.surface-toggle}"
    textColor: "{colors.ink-inactive}"
    typography: "{typography.mono-data}"
    rounded: "{rounded.full}"
    padding: 0px 7px
    height: 20px
  count-badge-active:
    backgroundColor: "{colors.button-smoke}"
    textColor: "{colors.on-primary}"
    typography: "{typography.mono-data}"
    rounded: "{rounded.full}"
    padding: 0px 7px
    height: 20px
  tab-track:
    backgroundColor: "{colors.surface-track}"
    rounded: "{rounded.full}"
    padding: 4px
    height: 42px
  search-field:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: 0px 0px 10px 0px
    height: 44px
  table-header:
    textColor: "{colors.ink-eyebrow}"
    typography: "{typography.mono}"
    padding: 0px 0px 10px 0px
  table-row:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    padding: 14px 0px
    height: 56px
  table-row-selected:
    backgroundColor: "{colors.surface-track}"
    textColor: "{colors.ink}"
  table-meta:
    textColor: "{colors.ink-muted}"
    typography: "{typography.body-sm}"
  status-tag:
    backgroundColor: "{colors.surface-toggle}"
    textColor: "{colors.ink-inactive}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.full}"
    padding: 2px 10px
    height: 22px
  status-tag-strong:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-sm}"
    rounded: "{rounded.full}"
    padding: 2px 10px
    height: 22px
  detail-panel:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.none}"
    width: 420px
    padding: 32px 28px
  section-header:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink-soft}"
    typography: "{typography.heading-lg}"
  activity-entry:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
    padding: 0px 0px 20px 24px
  activity-copy:
    textColor: "{colors.ink-muted}"
    typography: "{typography.body-sm}"
  activity-dot:
    backgroundColor: "{colors.timeline-rail}"
    rounded: "{rounded.full}"
    size: 9px
  activity-dot-active:
    backgroundColor: "{colors.ink}"
    rounded: "{rounded.full}"
    size: 9px
  key-chip:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.key}"
    rounded: "{rounded.xs}"
    padding: 0px 6px 2px 6px
    height: 22px
  bulk-bar:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    padding: 0px 24px
    height: 72px
  empty-state:
    textColor: "{colors.ink-muted}"
    typography: "{typography.lead}"
    padding: 96px 0px
---

## Overview

The Fremn CRM is the team's working room: form submissions from the website, demos created, Solvia requests from customers, and blog posts going out. It is used all day, so it should read as a quiet workspace, not a showcase.

The design borrows its manners from the Arc analysis: a black summary band at the top, a serif voice for the numbers and headings, a grotesque for everything you act on, hairline rules instead of boxed cards, and a single black capsule to mark the current selection. Everything is black, white and grey. The product's job is to make the next action obvious, so colour is never used to decorate.

At the top, a near-black band shows the day in four numbers. Below it, a sticky segmented switcher moves between the four work areas. Each area is a dense table with hairline rows, a narrow detail panel slides in on the right, and a bottom bar holds bulk actions.

**Key Characteristics:**
- Black summary band with serif figures, then a white workspace
- Segmented switcher with a black active capsule and count badges
- Hairline tables; no boxed cards, no shadows on rows
- One typeface: Inter for headings, figures, copy and labels (tabular figures for timestamps and IDs); DM Mono only inside code editors
- Monochrome surfaces; colour is reserved for the brand-blue accent and for status tones (always paired with a label)
- Sticky bottom bar for bulk actions with a soft upward shadow

## Colors

### Brand & Accent
- **Workspace Black** (`{colors.primary}`): summary band, active capsule, strong status tags
- **On Black** (`{colors.on-primary}`): figures and headings on the band
- **On Black Muted** (`{colors.on-primary-muted}`): the labels under each figure, white at 55% over black
- **Smoke** (`{colors.button-smoke}`): the "New record" pill and active count badge

### Surface
- **Canvas** (`{colors.canvas}`): the workspace, table rows, detail panel and bulk bar
- **Track** (`{colors.surface-track}`): the switcher track and selected table row
- **Toggle Surface** (`{colors.surface-toggle}`): inactive count badges and neutral status tags
- **Hairline** (`{colors.hairline}`): rule between table rows
- **Bar Hairline** (`{colors.hairline-bar}`): the bulk bar's top border
- **Timeline Rail** (`{colors.timeline-rail}`): activity line and past-event dots
- **Key Border** (`{colors.key-border}`): border and ledge of keyboard shortcut chips

### Text
- **Ink** (`{colors.ink}`): names, row values, labels on outline buttons
- **Ink Soft** (`{colors.ink-soft}`): every heading, black at 85%
- **Ink Muted** (`{colors.ink-muted}`): secondary row data (email, source, time), activity notes
- **Ink Inactive** (`{colors.ink-inactive}`): unselected segments and neutral tags, black at 55%
- **Ink Subtle** (`{colors.ink-subtle}`): ghost button labels, black at 40%
- **Ink Eyebrow** (`{colors.ink-eyebrow}`): column headers and mono labels

### Semantic
Status uses a fixed set of tones (`src/lib/status-tone.ts`, tokens `--tone-*` in `globals.css`). Each is a 50 tint with 700 text, a 1px ring and a dot, so text meets WCAG AA. Every tag and status dropdown shows its label, so state is still readable without colour.

| Tone | Meaning | Statuses |
|---|---|---|
| Blue | Fresh, needs a first look | new |
| Amber | Waiting on someone | contacted |
| Violet | Actively being worked | in_progress, demo_scheduled |
| Teal | Done, follow-up pending | demo_done |
| Green | Successful or live | resolved, converted, published |
| Grey | Closed or not live | closed, draft |
| Red | Dead end | spam, lost |

Use `<StatusTag status=… />` for read-only status and `<StatusSelect … />` for inline status dropdowns. Add new statuses to the map instead of styling them ad hoc.

**Accent placements** (Fremn blue `#2563eb`): primary actions (`CrmButton` `pill-dark`), the active tab's count badge, a 2px rule under the stats band, the leading bar on the open table row, focus rings, and the search underline while focused.

## Typography

### Font Family

> **Current:** the whole app uses Inter (variable) via `font-sans`; DM Mono (`font-code`) is limited to code editing. The Newsreader / DM Mono split described below is superseded.
Newsreader sets headings and summary figures at 600 with tight tracking. Inter sets all copy, table cells, tabs and buttons at 350. DM Mono is used only for uppercase column headers, timestamps and record IDs. Keyboard chips use the system UI face.

### Hierarchy

| Token | Size | Weight | Line Height | Letter Spacing | Use |
|---|---|---|---|---|---|
| `{typography.display}` | 72px | 600 | 80px | -3.6px | Summary figures in the band |
| `{typography.heading-lg}` | 48px | 600 | 54px | -2px | Section headers ("Form submissions") |
| `{typography.heading-md}` | 32px | 600 | 38px | -1px | Detail panel title, lead company name |
| `{typography.lead}` | 22px | 350 | 30px | -0.5px | Empty-state line, band subline |
| `{typography.title}` | 16px | 350 | 22px | -0.2px | Row names |
| `{typography.body}` | 15px | 350 | 22px | -0.15px | Row values, form copy |
| `{typography.body-sm}` | 14px | 350 | 20px | -0.1px | Secondary data, activity notes |
| `{typography.tab}` | 14px | 350 | 20px | -0.1px | Switcher and filters |
| `{typography.button}` | 14px | 350 | 18px | -0.1px | Outlined and ghost buttons |
| `{typography.button-pill}` | 14px | 400 | 20px | 0 | "New record" pill |
| `{typography.mono}` | 12px | 400 | 18px | 1.2px | Column headers, eyebrows |
| `{typography.mono-data}` | 13px | 400 | 18px | 0 | Timestamps, IDs, counts |
| `{typography.key}` | 11px | 500 | 11px | -0.2px | Shortcut chips |

### Principles
Serif for the numbers and names that matter, grotesque for everything you act on. Tracking is tight at display size and relaxes with each step down. Emphasis inside a row moves only from 350 to 400, never heavier.

### Note on Font Substitutes
The Arc analysis uses licensed faces. This system uses open alternatives: Newsreader at 600 for the serif, Inter at 350 for the grotesque, DM Mono for the mono. All three are available through Google Fonts and load with `next/font`.

## Layout

### Spacing System
- **Tokens**: `{spacing.xxs}` 4px · `{spacing.xs}` 8px · `{spacing.sm}` 16px · `{spacing.md}` 24px · `{spacing.lg}` 32px · `{spacing.xl}` 48px · `{spacing.xxl}` 64px · `{spacing.section}` 72px · `{spacing.section-lg}` 96px · `{spacing.row}` 56px.
- Work areas are denser than the Arc page. Table rows are 56px, sections open on 72px of white, and only the empty states use the larger 96px step.

### Grid & Container
A full-width workspace with 48px side margins at 1440px. Above the tables, the band spans the full width with its four figures in a four-column grid. The table fills the remaining width; the detail panel takes 420px on the right when a row is open. Intros cap at 640px. Long text in the detail panel stops at 560px.

### Whitespace Philosophy
White is for reading and scanning. Each row holds one record and one set of facts. Empty space separates work areas, never individual rows.

### Responsive Strategy

#### Breakpoints
| Name | Width | Key Changes |
|---|---|---|
| Desktop | ≥ 1100px | Band with four figures, table plus side panel |
| Laptop | 1000–1099px | Side panel overlays the table |
| Tablet | 800–999px | Band figures in two columns, table columns collapse to name, status, time |
| Mobile | 641–799px | Single column, switcher and bulk bar as a sticky stack |
| Small | ≤ 640px | Switcher scrolls sideways, bulk actions stack |

#### Touch Targets
Buttons are 40px tall on desktop and 44px on touch screens. Table rows are 56px. Switcher segments are 34px inside a 42px track, with a 44px hit area.

#### Collapsing Strategy
Tables keep the name column and the status column visible. Other columns move into the row's second line. The switcher track stays pinned 16px from the top and scrolls horizontally rather than wrapping.

#### Image Behavior
The CRM has no painted imagery. Company logos, when shown, sit in a 32px square with a 1px hairline frame and a grey initial fallback.

## Elevation & Depth

| Level | Treatment | Use |
|---|---|---|
| 0 | Flat fill | Table rows, detail panel, band |
| 1 | `rgba(0,0,0,0.06)` 0.5px ring | Switcher track and count badges at rest |
| 2 | Inset white highlight plus 2px `{colors.key-border}` ledge | Shortcut chips |
| 3 | `rgba(0,0,0,0.1) 0 8px 24px`, 16px backdrop blur | Switcher while stuck |
| 4 | `rgba(0,0,0,0.06) 0 -8px 28px` upward shadow | Bulk action bar |

### Decorative Depth
There is none. Depth comes from the black band against white and from the detail panel's hairline edge. No drop shadows on cards, no glows, no gradient overlays.

## Shapes

### Border Radius Scale

| Token | Value | Use |
|---|---|---|
| `{rounded.none}` | 0px | Table rows, detail panel, search underline |
| `{rounded.xs}` | 5px | Shortcut chips |
| `{rounded.sm}` | 8px | Large shortcut chip |
| `{rounded.md}` | 10px | Outlined and ghost buttons |
| `{rounded.xl}` | 20px | Modal and popover frames |
| `{rounded.pill}` | 60px | "New record" pill |
| `{rounded.full}` | 9999px | Switcher track, segments, status tags, activity dots |

## Components

### Summary Band

**`stats-band`**: the top band with four figures: "Form submissions", "Demos created", "Solvia requests", "Blog posts".
- Background `{colors.primary}`, figures in `{colors.on-primary}` at `{typography.display}`, height 300px.
- Each figure sits over a `{components.stat-label}` mono label and a one-line `{typography.lead}` note such as "3 since yesterday".
- The band carries no illustration, signature or texture.

**`button-pill-dark`**: "New record", the only dark button on the page.
- Background `{colors.button-smoke}`, text `{colors.on-primary}`, rounded `{rounded.pill}`, height 40px.

### Navigation

**`tab-track`**: the sticky work-area switcher with four segments: Form submissions, Demos created, Solvia requests, Blog posts.
- Background `{colors.surface-track}`, rounded `{rounded.full}`, padding 4px, height 42px.
- Pins 16px from the top and lifts with `{elevation level 3}` while stuck.

**`button-segment-active`**: the current work area.
- Background `{colors.primary}`, text `{colors.on-primary}`, with a `{components.count-badge-active}` showing the open count.

**`button-segment`**: an inactive work area with a `{components.count-badge}`.

### Tables

**`table-header`**: column names in mono uppercase ("NAME", "SOURCE", "RECEIVED", "STATUS"). Sortable columns show a single chevron in `{colors.ink-eyebrow}`.

**`table-row`**: one record per row, 56px tall, with a 1px `{colors.hairline}` bottom rule. The name is `{typography.title}` in `{colors.ink}`. Source, email and time are `{components.table-meta}`.

**`table-row-selected`**: the open row, filled `{colors.surface-track}`. No border.

**`status-tag`**: neutral state, such as "Contacted" or "Handled", in `{colors.surface-toggle}`.

**`status-tag-strong`**: the state that needs action, such as "New" or "Awaiting reply", in `{colors.primary}`. Only one strong tag per row.

**`search-field`**: a plain input with only a 1px `{colors.ink}` underline, no fill, no icon. Placeholder reads "Search name, email or clinic" in `{colors.ink-subtle}`.

### Detail Panel

**`detail-panel`**: opens on the right when a row is selected. Canvas background, 420px wide, 32px and 28px padding, no rounded corners, a 1px `{colors.hairline}` left edge.
- Title in `{typography.heading-md}` (the lead's name or the demo's clinic name).
- Fields as label-over-value pairs. Labels are `{components.table-meta}`, values in `{typography.body}`.
- Actions at the foot: `button-outline` for "Open record", `button-ghost` for "Dismiss".

**`activity-entry`**: one event in a record's history, such as "Form submitted" or "Demo booked". Date in `{typography.mono-data}` above the event copy.

**`activity-copy`**: the note under each event, in `{colors.ink-muted}`.

**`activity-dot`**: 9px marker of a past event. **`activity-dot-active`**: the latest event, filled black.

### Action Bar

**`bulk-bar`**: the bottom-pinned bar that appears when one or more rows are selected. Shows the count ("3 selected") left, and actions right.
- Background `{colors.canvas}`, 1px `{colors.hairline-bar}` top border, height 72px, padding 0px 24px.
- Right side: `button-ghost` for "Clear", `button-outline` for "Export CSV" and "Mark handled".

**`button-outline`**: the main non-dark action. Background `{colors.canvas}`, 1px `{colors.ink}` ring, rounded `{rounded.md}`, height 40px.

### Shortcuts

**`key-chip`**: keyboard hints shown beside actions, such as "N" for new record, "/" for search, "E" for mark handled. Used sparingly, at most one chip per action.

### Empty States

**`empty-state`**: centred in the table area, one line in `{typography.lead}`, one ghost link. Examples: "No form submissions yet. New ones appear here as they come in." and "No blog posts scheduled."

## Do's and Don'ts

### Do
- Set headings and summary figures in Newsreader at 600 with tight tracking, in `{colors.ink-soft}`.
- Keep table text in Inter at 350; use 400 only for inline emphasis.
- Show each record's source, time and status on one row, so the list can be scanned without opening it.
- Mark selection with the black capsule inside a pale `{rounded.full}` track, and the open row with `{colors.surface-track}`.
- Use plain words for status: "New", "Contacted", "Booked", "Handled", "Failed".
- Put timestamps and IDs in DM Mono so they line up in columns.
- Keep one primary action per screen, and place bulk actions in the bottom bar.

### Don't
- Don't introduce new hues. Colour comes only from the Fremn blue accent (in its listed placements) and the status tones.
- Don't use gradients, glows, glass panels, blurred blobs or animated backgrounds.
- Don't use emoji, sparkle icons, robot or "AI" badges, or chat-bubble illustrations as decoration.
- Don't box table rows or stack shadowed cards. Only the detail panel and popovers have edges.
- Don't fill the outlined action; it is white with a 1px black ring.
- Don't round table rows or the bulk bar.
- Don't bold whole rows or set sentences in the mono face.
- Don't use colour alone to show status.

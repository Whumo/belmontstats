# 02 — `/ask-sonner` Toast Audit & Anti-AI-Slop Quality Elevation Plan

## Part 1: Sonner Toast Architecture (`/ask-sonner`) — Implemented & Next Steps

### 1. What Was Implemented
Following Emil Kowalski's `/ask-sonner` architecture guidelines:
1. **Installed `sonner`** (`^2.0.8`) in `package.json`.
2. **Mounted a Single Root `<Toaster />` (`app/layout.tsx` + `components/app-toaster.tsx`)**:
   - Created a lightweight client component `components/app-toaster.tsx` that observes `document.documentElement.classList.contains("dark")` via `MutationObserver` and passes the resolved `theme` (`"light"` | `"dark"`) to `<Toaster />`.
   - Configured `position="bottom-right"`, `richColors`, `closeButton`, and `mobileOffset={16}` so toasts respect dark mode, stay off screen edges on phones, and never duplicate across page navigations.
3. **Wired `toast.success(...)` and `toast.error(...)` to Core Interactive Flows**:
   - **Admin Game Edit Panel (`app/admin/(protected)/games/game-edit-panel.tsx`)**: Fires `toast.success("Game details updated", { description })` when saving opponent/date/time/event/score changes, and `toast.error(...)` on validation or API errors.
   - **Admin PIN Management (`app/admin/(protected)/games/revoke-pin-button.tsx`, `revoke-only-button.tsx`)**: Fires `toast.success("New PIN generated")` when regenerating an access code, added a one-click **Copy** button next to newly generated PINs that triggers `toast.success("PIN copied to clipboard")`, and fires `toast.success("PIN revoked")` when revoking without reissue.
   - **Admin Game Creation & Deletion (`create-event-dialog.tsx`, `new-game-button.tsx`, `delete-game-button.tsx`)**: Fires `toast.success("Event created")` / `toast.success("Game created")` (plus one-click PIN copy with toast feedback) and `toast.success("Game deleted")` on soft-delete.
   - **Public Stat Entry (`app/entry/[gameId]/entry-form.tsx`)**: Fires `toast.success("Access code verified")` on PIN unlock, `toast.success("Box score submitted")` / `toast.success("Correction submitted")` (with contributor credit in `description`) when submitting stats across all sport shapes (`invasion`, `diamond`, `volleyball`, `tennis`, `trackAndField`, `swimming`, `diving`), and `toast.error(...)` on validation or network errors.

### 2. Recommended Next Steps with Sonner
- **Admin Sync Trigger (`app/admin/(protected)/sync/sync-trigger-button.tsx`)**: Replace the inline `<p role="status">` banner (which causes layout shift below the button) with `toast.promise(syncPromise, { loading: "Syncing...", success: (data) => \`Synced \${data.resultsUpdated} result(s)\`, error: (err) => err.message })`.
- **Admin Roster Management (`app/admin/(protected)/rosters/add-roster-entry-form.tsx`, `bulk-roster-form.tsx`, `roster-entry-panel.tsx`)**: Trigger `toast.success("Athlete added to roster")` on single add, `toast.success("Imported X athletes")` on bulk CSV paste, and `toast.success("Roster entry updated")` on jersey/grade edits.
- **Entry Form Draft Autosave & Clear (`invasion-entry-form.tsx`, `diamond-entry-form.tsx`, `volleyball-entry-form.tsx`, `tennis-entry-form.tsx`)**: Instead of a permanent blue layout banner (`Draft restored from local autosave`) and a blocking browser `window.confirm("Discard saved draft?")`, show a non-intrusive `toast("Draft restored from autosave", { action: { label: "Discard", onClick: () => clearDraft() } })`.
- **Native `<dialog>` Top-Layer Caveat**: When a toast fires *while* a native `<dialog>` is open via `.showModal()` (such as copying a PIN inside `CreateEventDialog`), the browser's `#top-layer` sits above `document.body` z-indexes. Either close the dialog on action or render a secondary `<Toaster id="dialog" />` inside open modal dialogs if in-dialog toasts are needed.

---

## Part 2: Making Belmont Stats Look Less "AI Sloppy" & More High-Craft for Its Purpose

### What the App Actually Is (Based on Our Architecture & Domain)
Belmont High School Varsity Athletics (`varsity-sports-hub`) is **not** a marketing SaaS product or an AI chatbot wrapper. It is a **community sports record book, live scoreboard, and athletic department utility** for Belmont Marauders players, parents in the bleachers, coaches, and student journalists. Its visual peers are **ESPN, Apple Sports, The Athletic, and MileSplit/Athletic.net** — products defined by **information density, instant scannability, typographic hierarchy, and school pride** (`#0a1f44` Navy, `#6b0f1a` Maroon, `#fbbf24` Amber, `Graduate` slab display, `IBM Plex Sans`, and `JetBrains Mono`).

Below is a concrete audit of the "AI slop" patterns currently in the codebase and the exact changes that will make the app feel unmistakably crafted for varsity sports:

### 1. `app/(public)/search/ai-overview-card.tsx` — Replace the "AI Sparkles Gradient Box" Cliché with a "Marauders Stat Desk" Editorial Note
- **What looks AI-sloppy right now**:
  - Lines 5 & 148–159: Uses `<Sparkles size={13} />`, a pill badge literally labeled `"AI Overview"`, and a pastel gradient container (`border-amber-200/70 bg-gradient-to-br from-amber-50/30 via-white to-rose-50/20`). This is the #1 visual tell of a generic 2024 LLM template.
- **How to make it authentic**:
  - Rebrand the card from `"AI Overview"` to **"Belmont Stat Desk"** or **"Marauders Record Book Summary"** with a crisp left accent border (`border-l-4 border-l-maroon border border-gray-200 bg-white dark:bg-surface-card`) instead of a pastel gradient wash.
  - Replace the `<Sparkles />` icon with an editorial or athletic icon (`ClipboardList`, `Trophy`, or the Belmont `Logo` mark).
  - Style inline code tokens (`renderInlineMarkdown` lines 35–40) as **stat pills** (`tabular-nums font-mono font-bold text-navy bg-gray-100`) so scores (`3-1`), times (`16:42.10`), and records (`12-2-1`) pop like ESPN stat callouts.

### 2. `app/(public)/page.tsx` & `components/motion-wrapper.tsx` — Stop Floating Every Page Section In on Scroll/Load
- **What looks AI-sloppy right now**:
  - In `app/(public)/page.tsx` (lines 138, 161, 167, 185, 205, 252), **every single section** on the home page is wrapped in `<MotionSection>` (`initial={{ opacity: 0, y: 16 }}`, `duration: 0.45`, staggered `delay: 0.1`, `0.15`, `0.2`, `0.25`), and every active team pill is wrapped in `<MotionDiv>` (`delay={0.02 * idx}`).
  - When a parent or student opens a sports scoreboard app to check a score, watching the entire page float upward over 700ms makes the app feel sluggish and template-generated.
- **How to make it authentic**:
  - **Scoreboards and schedules must render at 0ms opacity: 1.** Remove `<MotionSection>` and `<MotionDiv>` entrance animations from `app/(public)/page.tsx` and `app/(public)/search/ai-overview-card.tsx`.
  - Keep motion strictly purposeful: use fast (`150ms–200ms`) transitions for interactive states (carousel slide changes in `HeroSlideshow`, accordion expansion in stat entry forms, and tab switches).

### 3. `app/(public)/page.tsx`, `app/(public)/team/[teamId]/page.tsx`, & `app/(public)/box-score/[gameId]/page.tsx` — Break Up "Uniform White Rounded-2xl Card Soup"
- **What looks AI-sloppy right now**:
  - Almost every block across the entire app uses the exact same container class: `rounded-2xl border border-gray-100 bg-white p-6 shadow-sm`.
  - On `app/(public)/team/[teamId]/page.tsx` (line 193), the "Most recent result / next game" highlight banner is just a plain `rounded-2xl border border-gray-100 bg-white p-4 shadow-sm` with a single line of text — it has the exact same visual weight as the containers below it.
  - On `app/(public)/box-score/[gameId]/page.tsx` (lines 25–81), the game header is a generic white card (`rounded-2xl border border-gray-100 bg-white p-6 shadow-sm`) where a `final_score_only` game just prints `<p className="mt-4 text-3xl font-bold text-navy">{meta.teamScore} - {meta.opponentScore}</p>` instead of looking like an actual scoreboard.
- **How to make it authentic**:
  - **Box Score Matchup Scoreboard (`app/(public)/box-score/[gameId]/page.tsx`)**: Turn the top section into a true **Varsity Matchup Header** — show **Belmont** vs. **Opponent** in a horizontal split scoreboard with large `font-display tabular-nums` scores, a clear `W / L / FINAL` badge, date/venue metadata bar, and a subtle top border in Belmont Maroon (`border-t-4 border-t-maroon`).
  - **Team Highlight Strip (`app/(public)/team/[teamId]/page.tsx` line 193)**: Style the FR-001 "Latest Result / Next Up" bar as a high-contrast ticker strip (`bg-navy text-white` or `border-l-4 border-l-maroon bg-white px-5 py-3.5`) with an explicit `LAST RESULT` or `NEXT UP` mono eyebrow tag so it immediately anchors the page above the fold.
  - **Raw `camelCase` Column Headers in `BoxScoreTable` (`app/(public)/box-score/[gameId]/box-score-table.tsx` lines 29–33)**: Currently, flat box score tables render `{c}` directly in `<th className={TH}>{c}</th>`, which outputs raw database keys like `atBats`, `shotsOnGoal`, or `timeSeconds`! Map these through human-readable athletic abbreviations (`AB`, `R`, `H`, `RBI`, `BB`, `SO`, `G`, `A`, `SH`, `SV`, `TIME`) and right-align/center-align numeric columns with `tabular-nums`.

### 4. `app/globals.css` — Fix Fragile Dark Mode CSS Overrides & Enforce `tabular-nums`
- **What looks AI-sloppy right now**:
  - Lines 97–150 of `app/globals.css` globally hijack Tailwind utility classes in dark mode (`.dark .bg-white { background-color: var(--surface-card); }`, `.dark .text-navy { color: #f8fafc; }`, `.dark .bg-gray-100 { background-color: #162a4d; }`). Because this is a blunt global override, components that intentionally use `bg-white/10` or `bg-white` inside dark navy banners (`app/(public)/team/[teamId]/page.tsx`) or components that mix `slate-*` and `gray-*` classes (`invasion-entry-form.tsx` uses `border-slate-200`, which is *not* overridden in `globals.css`, while `border-gray-200` *is* overridden) end up with inconsistent dark-mode borders and surfaces.
  - Numbers in `font-display` (`Graduate`) and `font-sans` (`IBM Plex Sans`) don't automatically enforce `font-variant-numeric: tabular-nums`, causing scores and stat columns to jitter horizontally.
- **How to make it authentic**:
  - Add `.dark .border-slate-100, .dark .border-slate-200 { border-color: var(--border); }` and `.dark .bg-slate-50 { background-color: var(--surface); }` (or migrate components cleanly to semantic tokens `bg-surface-card`, `bg-surface-elevated`, `border-border`, `text-ink`, `text-ink-muted`) so the stat-entry accordions don't stay blindingly light-mode gray when dark mode is enabled.
  - Add `font-variant-numeric: tabular-nums;` globally to `.font-mono`, `.athletic-title`, `table td`, and score badges in `app/globals.css` so every score, time, record, and jersey number aligns with broadcast precision.

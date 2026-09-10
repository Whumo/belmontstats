# Design System: Varsity Sports Hub (Belmont)

Source of truth for every visual decision in this codebase. Forking this
project for a new school means changing the values here (and in
`config/school.config.ts`) — never the component code's structure.

Derived from a fuller-vision prototype built in Google AI Studio
(`github.com/hpapajani/Belmont-Stats-AI-Studio-Prototype`) — visual language
only. The prototype's broader functionality (auth/login, player claiming,
favorites, admin scraper/CSV/Sheets tooling) is explicitly **not** part of
this project's v1 scope; see `specs/001-varsity-sports-hub/spec.md`.

## Brand

- School: Belmont High School. Mascot: **Marauders**.
- Wordmark: small uppercase "MARAUDERS" label (amber `#fbbf24`, tracked wide)
  stacked above "BELMONT" (navy or white depending on background) + "STATS"
  (maroon), all uppercase, wide letter-spacing, Graduate font.
- Logo mark: circular navy badge, 4px maroon border, bold white "B" in
  JetBrains Mono, subtle maroon glow shadow. Used as the fallback whenever
  no photo/logo image is available — never a broken-image icon.

## Color

Light mode only for v1 (dark mode is a documented but deferred v2 token
set — see "Deferred" below).

| Token                   | Hex                           | Use                                                                                  |
| ----------------------- | ----------------------------- | ------------------------------------------------------------------------------------ |
| `--color-navy`          | `#0A1F44`                     | Primary brand color: header bg, primary headings, avatar borders                     |
| `--color-navy-light`    | `#162F5E`                     | Navy hover state                                                                     |
| `--color-maroon`        | `#6B0F1A`                     | Accent/action color: primary buttons, active states, stat emphasis, badges           |
| `--color-maroon-light`  | `#801625`                     | Maroon hover state                                                                   |
| `--color-amber`         | `#fbbf24`                     | Small accent labels only (mascot label, notification badges) — never a large surface |
| `--color-ink`           | `#1e293b`                     | Body text                                                                            |
| `--color-surface`       | `#ffffff`                     | Card/page backgrounds                                                                |
| `--color-surface-muted` | `#f8fafc`                     | Page background behind cards                                                         |
| `--color-border`        | `#e2e8f0` (gray-200)          | Card/input borders                                                                   |
| Boys accent             | `#3b82f6` text / `#eff6ff` bg | Sport-icon badge only, boys' teams                                                   |
| Girls accent            | `#ec4899` text / `#fdf2f8` bg | Sport-icon badge only, girls' teams                                                  |

Rule: navy and maroon are the only large-surface brand colors. Gender
colors are confined to the small icon-badge chip next to a team/sport
name — never a page background or a button.

## Typography

- **Display** (`font-display`): Graduate, Google Font. Every `h1`–`h6` and
  anything with `.athletic-title` (uppercase, `letter-spacing: -0.02em`).
  Used for page titles, section headers, sport names.
- **Body** (`font-sans`): IBM Plex Sans, weights 400/500/600/700. Everything
  else — paragraph text, form labels, nav links (uppercase+tracked, but
  still this family, not Graduate).
- **Mono** (`font-mono`): JetBrains Mono. Reserved for _numbers with
  meaning_: jersey numbers, stat lines, dates/timestamps, PIN/access-code
  display, sport-status pill text. This is what gives the site its
  "scoreboard" feel — don't use mono for prose.

## Spacing & Radius

- Buttons, inputs, small pills: `rounded-lg` (8px).
- Cards, photos, avatars: `rounded-2xl` (16px) as the default.
- Hero/major page-level containers only: `rounded-3xl` (24px).
- Circular avatars: `rounded-full`, `border-2 border-navy`.
- Standard card shell: white background, `rounded-2xl`, `border border-gray-100`,
  `shadow-sm`, `p-6`. This is the one visual container every page reuses —
  don't invent a second card style.

## Components

**Header/nav**: sticky, navy background, white text, 2px maroon bottom
border. Nav items uppercase, wide-tracked, Graduate font; active item gets a
maroon underline + maroon-light text; inactive items are light gray on navy.

**Buttons**:

- Primary (main CTA per screen — submit, ask, search): maroon background,
  white text, `rounded-lg`, uppercase tracked label, `shadow-md`.
- Secondary (navy actions — e.g. admin actions): navy background, white text.
- Ghost/outline (low-emphasis, e.g. "view source"): white background, navy
  text, gray-200 border.
- All buttons: minimum 44px touch target (mobile-first — this app gets used
  one-handed at a field by the stats crew).

**Cards**: the standard shell above. Section headers inside a card are
uppercase, wide-tracked, navy, with a small maroon icon prefix
(`<IconName size={18} className="text-maroon" />`).

**Badges/pills**: maroon background, white text, uppercase, `rounded-full`,
JetBrains Mono, small (used for game status — "STATS RECORDED", "STATS
PENDING" — and sport-shape labels).

**Tables**: live inside the standard card shell, compact `p-3` cells, navy
text with maroon for the emphasized number column (goals, hits, etc.),
horizontal-scroll wrapper on mobile (don't let a wide stat table break
layout).

**Inputs**: white or `gray-50` background, `gray-200` border,
`focus:border-maroon`, `rounded-lg`. Labels are body font, not display font.

**Avatars/photos**: `rounded-2xl` (or `rounded-full` for small avatars),
`border-2 border-navy`. **Missing-photo fallback is the flat gray
silhouette SVG, never a broken image or empty box** — this is a real
pattern from the prototype worth keeping even once real photos exist,
since not every athlete will have one.

**Icons**: `lucide-react`, 16–24px, generally paired with navy or maroon
text color depending on context (nav = white/gray on navy bg; card headers
= maroon; body content = navy).

## Photo mechanism (new, not in original v1 spec)

v1 has no photo-upload feature and isn't getting one now. Photos are
**static assets committed to the repo** (matching the prototype's own
`assets/sports_photos/<Sport>/...` convention), referenced by a new
optional field per sport in `config/school.config.ts` — an array of
hero-slideshow image paths. Real Belmont game photo files are being
provided and committed directly (not placeholders). A per-athlete
`photoUrl` on the `Athlete` entity is a possible future addition, out of
scope for this pass.

## Page-by-page application (v1 pages only)

- **Home** (`app/(public)/page.tsx`): hero card — headline in `.athletic-title`
  with one maroon word, primary CTA, photo slideshow (static assets) on the
  wide viewport, stacks to photo-first on mobile. Today's games below in the
  standard card grid.
- **Team page** (`.../team/[teamId]/page.tsx`): schedule + roster in two
  card sections; each game row uses the status pill; roster entries link to
  athlete pages with small circular avatars (silhouette fallback).
- **Box score** (`.../box-score/[gameId]/page.tsx`): standard card, stat
  table using the mono/maroon number treatment, share-card image and
  download link below.
- **Athlete profile** (`.../athlete/[athleteId]/page.tsx`): header card with
  large avatar, name in `.athletic-title`, "X of Y games recorded" in mono;
  one card per team/sport with its stat summary.
- **Search** (`.../search/page.tsx`): single centered input styled per the
  input spec above, primary maroon "Ask" button, answer renders in a card
  with the source link as a ghost-style link.
- **Entry form** (`app/entry/[gameId]/...`): PIN step uses a large, mobile-first
  input (this is used one-handed at a field — 44px+ targets are not
  optional here), stat fields grouped per athlete in cards.
- **Admin login** (`app/admin/login/page.tsx`): centered card, navy/maroon
  branding, no nav chrome.
- **Admin games** (`app/admin/(protected)/games/page.tsx`): status-grouped
  sections (reuse card-with-header pattern), revoke button uses the
  secondary (navy) button style since it's an admin action, not the primary
  CTA of the page.

## States & Accessibility

- **Empty states**: every "no games/no roster/no stats yet" message gets the
  silhouette-icon treatment, not just bare text — same visual family as the
  photo placeholder.
- **Error states**: existing `RenderError`-hides-itself and friendly
  `error.tsx` fallback behavior is unchanged by this design system — visual
  only, no behavior changes to the existing error handling.
- **Responsive**: mobile-first. Card grids collapse to single column below
  `md`. The entry form and admin games page are the two most likely to be
  used on a phone — verify touch targets there specifically.
- **Contrast**: navy-on-white and maroon-on-white both clear WCAG AA for
  body text; verify the boys/girls badge colors do too before reuse.

## Deferred (out of scope for v1, tracked in TODOS.md)

- Dark mode.
- Framer Motion / animated transitions (hero slideshow ships with a plain
  CSS crossfade for v1 instead).

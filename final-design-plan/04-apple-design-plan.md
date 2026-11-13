# 04 — `/apple-design` Fluid Interface, Materials & Optical Typography Plan

Grounded in Apple's *Designing Fluid Interfaces* and *The Details of UI Typography* (`C:\Users\papaj\.gemini\config\skills\apple-design\SKILL.md`), this plan brings physical continuity, translucent material hierarchy, and optical typography to the Belmont Marauders web app.

## 1. Optical Typography & Numeric Discipline (`app/globals.css`)
- **Size-Specific Tracking & Leading:**
  - Large display headings (`.athletic-title`, hero `h1`, team banner titles): tight leading (`line-height: 1.05`) and negative tracking (`letter-spacing: -0.02em`), with `font-optical-sizing: auto`.
  - Small uppercase kicking labels (`10px–12px` mono/display headers): positive tracking (`letter-spacing: 0.06em`) and heavier weight (`600–700`) for legibility over varied backgrounds.
  - Scoreboards, schedules, and stat tables: enforce `font-variant-numeric: tabular-nums` so columns of scores (`3-1`), times (`16:42.18`), and records (`12-2-1`) align cleanly.

## 2. Translucent Materials & Depth Hierarchy (`components/top-bar.tsx`, `app/(public)/team/[teamId]/page.tsx`)
- **Top Navigation Bar (`components/top-bar.tsx`):**
  - Use a true translucent material layer (`bg-navy/85 backdrop-blur-xl backdrop-saturate-180 border-b border-white/10`) so scrolling page content softly passes underneath without a harsh opaque block.
- **Team Header Record Pill (`app/(public)/team/[teamId]/page.tsx`):**
  - Upgrade the floating record badge over the team photography with vibrancy-tuned contrast (`bg-navy/55 backdrop-blur-md border border-white/20 shadow-lg`) so the `W-L-T` record remains crisp over any photo brightness.

## 3. Critically Damped Springs & Spatial Consistency (`components/hero-slideshow.tsx`, `app/(public)/search/*`)
- **Default UI Springs:**
  - Replace linear/generic tween curves in Framer Motion components with critically damped Apple-style springs (`{ type: "spring", bounce: 0, duration: 0.35 }`) so interruptions retarget smoothly from the live presentation value without velocity discontinuities.
- **Spatial Consistency:**
  - Ensure expandable sections (`ScheduleSection` on `/team/[teamId]`, chat bubbles on `/search`) enter and exit along the same vertical axis.

## 4. Accessibility & Reduced Motion / Transparency (`app/globals.css`)
- Honor `@media (prefers-reduced-motion: reduce)` by replacing positional slides/springs with fast `150ms` opacity crossfades.
- Honor `@media (prefers-reduced-transparency: reduce)` by raising translucent header/badge backgrounds to solid colors and disabling `backdrop-filter`.

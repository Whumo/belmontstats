# 03 — `/emil-design-eng` UI Polish & Micro-Interactions Plan

Grounded in Emil Kowalski's design engineering philosophy (`C:\Users\papaj\.gemini\config\skills\emil-design-eng\SKILL.md`), this plan targets the unseen details that compound into a cohesive, high-craft interface.

## Before / After Audit Table

| Surface / File | Before | After | Why |
| --- | --- | --- | --- |
| **Interactive Buttons (`app/globals.css`, `components/*`)** | No `:active` press feedback on primary/secondary buttons and chips | `active:scale-[0.97]` with `transition: transform 150ms cubic-bezier(0.23, 1, 0.32, 1)` | Buttons must feel responsive the instant the user presses them |
| **Broad CSS Transitions (`components/*`, `app/(public)/*`)** | `transition` (which defaults to `all`/broad properties at `150ms cubic-bezier(0.4, 0, 0.2, 1)`) | Explicit `transition-[transform,background-color,border-color,color,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]` | Avoid animating unintended layout properties; use strong custom `ease-out` |
| **Popover / Autocomplete Dropdown (`app/(public)/search/search-form.tsx`, `components/home-search-form.tsx`)** | Instant mount/unmount from center with no origin awareness | `origin-top` (`transform-origin: top`) entry from `scale(0.98)` + `opacity: 0` over `160ms ease-out` | Nothing in the real world appears from nothing; dropdowns must scale from their trigger edge |
| **High-Frequency Navigation Links (`components/top-bar.tsx`)** | Unscoped hover states | Gate hover scale/fill behind `@media (hover: hover) and (pointer: fine)` and keep keyboard focus instant | Prevent sticky hover states on touch devices and keep keyboard actions zero-latency |
| **Stagger Timing on Home Page (`app/(public)/page.tsx`)** | Long cumulative section delays (`0.1s`, `0.15s`, `0.2s`, `0.25s`) | Tightened `30ms–50ms` stagger capped at `150ms` total | Perceived performance: never make the user wait for decorative entrance motion |
| **Theme & State Swaps (`components/theme-toggle.tsx`)** | Hard icon swap | `scale(0.95)` + subtle `blur(2px)` crossfade (`180ms ease-out`) | Masks the overlap between outgoing and incoming icons |

# 05 — `/mobile-native` Hardware Ergonomics & Touch Optimization Plan

Grounded in the `/mobile-native` skill (`C:\Users\papaj\.gemini\config\skills\mobile-native\SKILL.md`), this plan eliminates every "website in a mobile browser" tell so Belmont Stats feels like an installed native sports app on iOS Safari and Android Chrome.

## Symptom-to-Fix Implementation Matrix

| Symptom / Tell | File | Exact Fix | Why |
| --- | --- | --- | --- |
| **1. Gray/blue flash on tap** | `app/globals.css` | `html { -webkit-tap-highlight-color: transparent; -webkit-text-size-adjust: 100%; }` | Removes browser tap flash so our custom `:active` states own press feedback |
| **2. iOS Safari zooms into inputs on focus** | `app/globals.css`, `app/(public)/search/search-form.tsx`, `components/home-search-form.tsx` | Enforce `font-size: 16px` (`text-base sm:text-sm`) on all `<input>`, `<select>`, and `<textarea>` under `@media (pointer: coarse)` without disabling pinch-to-zoom (`user-scalable` stays enabled) | iOS auto-zooms any input with `font-size < 16px` and never zooms back out |
| **3. 300ms tap delay & accidental label selection on long press** | `app/globals.css` | `button, a, [role="button"], select { touch-action: manipulation; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; }` | Fires taps immediately on touch release and prevents iOS text selection callouts on buttons/tabs |
| **4. Hover states stuck after tap on phones** | `app/globals.css` | Gate hover transforms and hover color lifts behind `@media (hover: hover) and (pointer: fine)` | Touch browsers emulate `:hover` on first tap and leave it stuck until the next tap |
| **5. Status bar & notch / safe-area mismatch** | `app/layout.tsx`, `app/globals.css` | Export Next.js `viewport` with `viewportFit: "cover"`, `interactiveWidget: "resizes-content"`, and dual `themeColor` (`#13294b` / `#090d16`), plus `env(safe-area-inset-*)` padding on the header and bottom container | Matches the mobile browser status bar to the Marauder Navy header and respects iPhone safe areas |
| **6. Horizontal swipe vs. vertical scroll conflict on Hero Carousel & Recent Results Strip** | `components/hero-slideshow.tsx`, `components/recent-results-strip.tsx` | Add `touch-action: pan-y` on horizontal swipe/carousel tracks and `scroll-snap-type: x mandatory` on horizontal strips | Prevents vertical page jitter when swiping through photos or recent scores |
| **7. Mobile keyboard return key labels** | `app/(public)/search/search-form.tsx`, `components/home-search-form.tsx` | Add `enterKeyHint="search"` / `enterKeyHint="send"` on search and chat inputs | Displays native "Search" / "Send" action key on iOS and Android keyboards |

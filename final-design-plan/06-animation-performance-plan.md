# 06 — `/animation-performance` 120Hz Frame-Budget Audit & Plan

Grounded in the `/animation-performance` skill (`C:\Users\papaj\.gemini\config\skills\animation-performance\SKILL.md`), this plan ensures every animation in the app stays inside the **8.3ms (120Hz) / 16.7ms (60Hz)** frame budget, especially on mobile devices and during route navigation.

## Phase 1: Inventory of Current Animations

| Element | File | Driver | Properties Animated | Plays During |
| --- | --- | --- | --- | --- |
| **AI Overview Skeleton Shimmer** | `app/(public)/search/ai-overview-skeleton.tsx` | Framer Motion (`motion.div`) | `transform: translateX(...)`, `opacity` | Network fetch / AI generation |
| **Offline Banner Expand/Collapse** | `app/(public)/search/search-form.tsx` | Framer Motion (`AnimatePresence`) | `height`, `opacity` | Network online/offline change |
| **Hero Photo Slideshow** | `components/hero-slideshow.tsx` | Framer Motion (`AnimatePresence`) | `opacity`, `scale` | Every 4.5s / user interaction |
| **Home Page Section Entrances** | `components/motion-wrapper.tsx` | Framer Motion (`motion.div`) | `opacity`, `y` | Initial page load & hydration |
| **Route Loading Skeletons** | `app/**/loading.tsx` | CSS `animate-pulse` | `opacity` | Route navigation (busy main thread) |
| **Interactive Cards & Buttons** | `app/(public)/**`, `components/**` | CSS `transition` | Implicit `all` (colors, borders, shadows, transforms) | Hover / press |

## Phase 2: Diagnosed Frame-Budget Risks & Planned Fixes

1. **`app/(public)/search/search-form.tsx` (Offline Banner): Layout-Triggering `height: "auto"` Animation**
   - **Cause:** Animating `height: 0` to `height: "auto"` triggers **Layout + Paint + Composite** on every frame, pushing the entire chat thread and input bar down 60–120 times per second.
   - **Before:** `initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}`
   - **After:** Animate composite-only properties (`initial={{ opacity: 0, transform: "translateY(-6px)" }} animate={{ opacity: 1, transform: "translateY(0px)" }}`).

2. **`components/motion-wrapper.tsx` & `app/(public)/search/*`: Main-Thread JS Motion During Hydration/Navigation**
   - **Cause:** Animating shorthand `y` on `motion.div` during initial route hydration competes with React hydration on the main thread.
   - **Before:** `initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}`
   - **After:** Use explicit hardware-accelerated `transform` strings (`transform: "translateY(8px)"` -> `transform: "translateY(0px)"`) or lightweight CSS `@starting-style` / transitions so initial page load animations run on the compositor thread even while JS hydrates.

3. **Broad `transition` / `hover:shadow-*` Repaints Across Cards (`app/(public)/page.tsx`, `app/(public)/teams/page.tsx`)**
   - **Cause:** Unscoped `transition` with `hover:shadow-sm` / `hover:shadow-md` repaints the card layer on every frame of hover.
   - **Before:** `transition hover:shadow-sm`
   - **After:** Restrict transitions to `transition-[transform,border-color,background-color,color,opacity] duration-150 ease-out` and avoid animating `box-shadow` on high-density lists.

4. **Hero Slideshow Layer Promotion (`components/hero-slideshow.tsx`)**
   - **Cause:** Large crossfading/scaling hero images can shift 1px on GPU layer handoff at transition start/end.
   - **Before:** No layer hint on the active slide wrapper.
   - **After:** Apply `will-change-transform` only on the active animating slide container and respect `useReducedMotion()`.

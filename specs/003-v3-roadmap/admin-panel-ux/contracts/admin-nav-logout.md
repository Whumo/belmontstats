# Contract: Admin Breadcrumb + Logout

## `logoutAction()` (NEW — `app/admin/logout/actions.ts`, Server Action)

```ts
"use server";
export async function logoutAction(): Promise<void>;
```

**Behavior**: calls the already-existing `destroyAdminSession()` (`lib/auth/admin-session.ts`, unmodified — the function exists today but nothing calls it yet), then `redirect("/admin/login")`. Mirrors `login/actions.ts`'s existing `"use server"` pattern exactly — no new session-handling logic, just wiring an existing function to a UI action.

## `AdminNav` (`components/admin-nav.tsx`) — MODIFIED

Gains a logout slot: a button (not a `Link`, since it triggers a Server Action) styled as a lower-emphasis, right-aligned, ghost/outline treatment — visually distinct from the existing section `Link`s per FR-010. Requires a real (small) API change to the component, since today's `AdminNav` renders one homogeneous link list with no slot for a trailing, differently-styled item (confirmed by inspection — its current props are just `{ links: AdminNavLink[] }`).

## `GET /api/admin/session-status` (NEW, public)

**Response** (200): `{ isAdmin: boolean }` — calls `hasValidAdminSession()` server-side inside the route handler (this is fine inside a route handler, unlike inside `SiteHeader` itself — route handlers don't participate in a page's static/dynamic rendering decision the way a component does).

## `SiteHeader` (`app/(public)/site-header.tsx`) — MODIFIED

Stays a static server component. Gains one new small client child component (e.g., `admin-link.tsx`) that, after mount, fetches `/api/admin/session-status` and conditionally renders the "Admin" link. Accepted trade-off (research.md #3): the link pops in after mount rather than being present in the initial HTML.

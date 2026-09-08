# Security Exceptions

Documents unmitigated dependency vulnerabilities per constitution
SEC-021/SEC-026. Reviewed on each `npm audit` run; re-evaluate whenever a
non-breaking fix becomes available.

## 2026-09-07 — esbuild (moderate) via drizzle-kit

- **Advisory**: [GHSA-67mh-4wv8-2f99](https://github.com/advisories/GHSA-67mh-4wv8-2f99) — esbuild's dev server accepts requests from any website and returns the response.
- **Path**: `drizzle-kit@0.31.10` → `@esbuild-kit/esm-loader` (deprecated, merged into `tsx`) → `@esbuild-kit/core-utils` → vulnerable `esbuild <=0.24.2`.
- **Risk assessment**: `drizzle-kit` is a local CLI tool run manually for schema migrations (`npm run db:push`) — it is never deployed, never runs as a network-exposed dev server, and this project doesn't invoke esbuild's `serve` mode at all. Practical exploitability here is effectively nil.
- **Fix status**: `npm audit fix --force` offers `drizzle-kit@0.18.1` — an actual downgrade, not a fix, because the vulnerable dependency is transitive and unrelated to drizzle-kit's own version. No non-breaking fix exists yet.
- **Mitigation timeline**: revisit when drizzle-kit ships a release that drops the deprecated `@esbuild-kit/*` packages in favor of `tsx` directly (already the stated upstream direction).

## 2026-09-07 — postcss (high) via Next.js

- **Advisories**: [GHSA-qx2v-qp2m-jg93](https://github.com/advisories/GHSA-qx2v-qp2m-jg93), [GHSA-6g55-p6wh-862q](https://github.com/advisories/GHSA-6g55-p6wh-862q), [GHSA-fxqj-rqcc-2cmp](https://github.com/advisories/GHSA-fxqj-rqcc-2cmp), [GHSA-r28c-9q8g-f849](https://github.com/advisories/GHSA-r28c-9q8g-f849) — XSS in stringified CSS output; arbitrary `.map` file disclosure via attacker-controlled `sourceMappingURL` in CSS comments.
- **Path**: `next@15.5.25` → vulnerable `postcss <=8.5.22`.
- **Risk assessment**: all four advisories require processing attacker-controlled CSS input (either as source or as a comment directive) through PostCSS. This project only ever builds its own authored CSS (`app/globals.css`) — there is no user-supplied or third-party CSS pipeline anywhere in the app. Not exploitable in this project's actual usage.
- **Fix status**: `npm audit fix --force` offers `next@16.3.4` — a major-version upgrade. `plan.md`'s Technical Context explicitly pins the approved stack to "Next.js 15" (Node.js 20+, App Router); jumping to Next 16 is an architecture-level decision outside this fix's scope and wasn't approved during planning. Deferred rather than applied unilaterally.
- **Mitigation timeline**: revisit at the next deliberate Next.js major-version upgrade (a planning-level decision, not a patch), or immediately if a non-breaking postcss patch lands on the 15.x line.

## Not a new exception, but relevant

Next.js itself is kept current on the approved 15.x line (`15.5.25`) specifically because of the August 2026 critical RCE disclosures (CVE-2026-75604, GHSA-2xp9-vwfh-vxw4) patched in `15.5.24+` — see `specs/001-varsity-sports-hub/tasks.md` T001's validation note. That upgrade was applied, not deferred, because a non-breaking patch existed on the already-approved major version.

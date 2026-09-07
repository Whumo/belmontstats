# SpecKit Constitution

**Version**: 1.7.0 | **Ratified**: 2026-03-12 | **Last Amended**: 2026-04-01

---

## Quick Reference — 10 Critical Rules

Rules marked with a Rule ID. These apply to every session, every task, without exception.

**SEC-001 — SQL Parameterization**
- DO: `db.query("SELECT * FROM users WHERE id = ?", [userId])`
- NOT: `db.query("SELECT * FROM users WHERE id = " + userId)`
- REASON: String interpolation in SQL enables injection attacks — a critical security violation.

**SEC-002 — Secrets Handling**
- DO: Store secrets in `.env` (gitignored), reference via environment variables, hash passwords with bcrypt/argon2.
- NOT: Store plaintext passwords, API keys, or tokens in code, config files, logs, or Docker images.
- REASON: Exposed secrets cause irreversible data breaches and require immediate incident response.

**SEC-003 — Auth on Every Route**
- DO: Apply authentication middleware to every protected route; add service-layer permission checks before mutations.
- NOT: Rely on route-level checks alone, or skip auth middleware on any protected endpoint.
- REASON: Missing auth verification allows unauthorized access — a critical security violation.

**PROC-001 — SpecKit Gate**
- DO: Complete and obtain approval for `spec.md`, `plan.md`, and `tasks.md` before writing any implementation code.
- NOT: Begin implementation without an approved spec, plan, and tasks even for "quick fixes" that introduce new behavior.
- REASON: Skipping the gate causes rework, missed security requirements, and misaligned implementations.

**ARCH-001 — Service-Layer Boundary**
- DO: Put all business logic in service functions; route handlers only parse input, call services, and return responses.
- NOT: Place business logic, data queries, or permission checks directly in route handlers.
- REASON: Mixing concerns makes logic untestable, non-reusable, and impossible to audit consistently.

**ARCH-002 — Audit Trail**
- DO: Log actor, action, resource, IP, and timestamp for every mutation; write audit entries as immutable records.
- NOT: Omit any of the five required fields, or allow any code path to delete or modify audit log entries.
- REASON: An incomplete or mutable audit trail is legally and operationally unreliable.

**DEPLOY-001 — Non-Root Containers**
- DO: Configure all production container images to run as a named non-root user.
- NOT: Run production containers as root or with an unspecified user that defaults to root.
- REASON: Root containers give any container breakout full host access — a critical security violation.

**DES-001 — YAGNI**
- DO: Build exactly what is required by the current approved spec.
- NOT: Add parameters, config options, extension points, or abstractions for hypothetical future use.
- REASON: Speculative code increases complexity, maintenance burden, and review surface without delivering value.

**TEST-001 — Test Every Bug Fix**
- DO: Write a regression test for every bug fix — the test must fail before the fix and pass after.
- NOT: Fix a bug without adding a test that would catch a regression.
- REASON: Untested bug fixes are guarantees of future re-introduction.

**QA-001 — Quality Gate**
- DO: Run all nine quality gate checks (linter, formatter, tests, server start, secrets scan, env check, error handling, SQL bindings, migrations) to a clean pass before every commit.
- NOT: Commit code that fails any of the nine checks.
- REASON: Broken quality gates compound — each violation makes the next one easier to miss.

---

## Table of Contents

0. [Quick Reference — 10 Critical Rules](#quick-reference--10-critical-rules)
1. [Core Principles](#core-principles)
2. [Security Policy](#security-policy)
3. [SpecKit Methodology](#speckit-methodology) — incl. [Human Review Gates](#human-review-gates)
4. [Architecture](#architecture)
5. [Logging](#logging)
6. [Design Principles](#design-principles)
7. [Testing](#testing)
8. [Code Quality](#code-quality) — incl. [Cognitive Complexity](#cognitive-complexity)
9. [Quality Gates](#quality-gates)
10. [Docker & Deployment](#docker--deployment)
11. [Governance](#governance) — incl. [Project Portability](#project-portability)

---

## Core Principles

This section defines the mandatory behavioral boundaries for all contributors.

### Three-Tier Boundary System

#### Always Do (safe actions, no approval needed)

- **PROC-002** Run the quality gate after every task.
- **PROC-003** Use parameterized queries for all database access.
- **PROC-004** Scope all data queries to the authenticated user's context.
- **PROC-005** Log every mutation to the audit trail.
- **PROC-006** Validate all user input at the service layer boundary.
- **PROC-007** Handle all errors explicitly — never swallow exceptions or panic on external data.
- **PROC-008** Keep secrets in `.env` (gitignored) and reference via environment variables.
- **PROC-009** Write unit tests for pure business logic.
- **PROC-010** Follow the SpecKit Methodology for all new features (specify → plan → implement).

#### Ask First (high-impact, needs human review)

- **PROC-011** Adding new database tables or columns.
- **PROC-012** Adding or modifying API endpoints.
- **PROC-013** Changing authentication or authorization logic.
- **PROC-014** Modifying the middleware stack order (security-critical).
- **PROC-015** Adding new dependencies.
- **PROC-016** Modifying Docker or deployment configuration.
- **PROC-017** Any change to this constitution file.

#### Never Do (hard stops)

*(Cross-references — full definitions in their respective sections below.)*

- **PROC-001** Begin implementation without an approved spec, plan, and tasks.
- **SEC-001** Use string interpolation in SQL queries.
- **SEC-002** Store plaintext passwords or API keys.
- **SEC-003** Skip auth verification on protected routes.
- **SEC-004** Log secrets (passwords, API keys, tokens).
- **SEC-005** Commit secrets to git.
- **SEC-006** Skip CSRF tokens on form submissions (if applicable).
- **SEC-007** Allow cross-tenant data access.
- **ARCH-001** Put business logic in route handlers.
- **DEPLOY-001** Deploy containers as root.
- **DEPLOY-002** Bake secrets into Docker images.

---

### AI Agent Operating Rules

AI agents modifying this repository MUST:

- **PROC-018** Understand and follow all parts of the constitution.
- **PROC-019** Follow the SpecKit workflow.
- **PROC-020** Avoid modifying files unrelated to the task.
- **PROC-021** Avoid introducing new dependencies without approval.
- **PROC-022** Avoid architectural changes without updating the spec.
- **PROC-023** Attempt to run Quality Gates when execution is available; if execution is unavailable, produce code that is expected to pass the Quality Gates.

---

## Security Policy

Security is non-negotiable.
Security considerations MUST be evaluated during specification and planning phases
rather than only after implementation.
Every engineer MUST treat the following rules as hard stops equivalent to the
"Never Do" list above.

Changes MUST:

- **SEC-008** Validate all inputs.
- **SEC-009** Protect secrets and credentials.
- **SEC-010** Follow least-privilege principles.
- **SEC-011** Avoid the execution of untrusted input as code.
- **SEC-012** Document risks when interacting with external systems.

The following are prohibited unless explicitly reviewed:

- **SEC-013** `eval` / `exec` with user-controlled data.
- **SEC-014** Subprocess or shell execution with untrusted input.
- **SEC-015** Dynamic SQL query construction.
- **SEC-016** Unsafe deserialization (pickle, unsafe YAML loaders).
- **SEC-017** Dynamic file paths without normalization.

**SEC-018** Any feature touching authentication, authorization, sensitive data,
network access, or external execution MUST record mitigation strategies.

Rationale: security debt compounds silently and is far more expensive
to remove after deployment.

### Third Party Software

- **SEC-019** All third-party software MUST be reviewed for known vulnerabilities.
- **SEC-020** Security patches MUST be applied unless they break functionality.
- **SEC-021** Any unmitigated vulnerability MUST be documented in
  [security-exceptions.md](security-exceptions.md) with justification.
- **SEC-022** Documented exceptions MUST be periodically re-evaluated.
- **SEC-023** Whenever possible, use the latest stable version.
- **SEC-024** Dependencies MUST be scanned for vulnerabilities using automated tooling
  (e.g. Dependabot, Snyk, OSV, pip-audit, npm audit).
- **SEC-025** Critical vulnerabilities block merge unless explicitly approved and documented.
- **SEC-026** Vulnerability exceptions require:
  - approval from the project owner
  - a documented risk assessment
  - a mitigation timeline

### Authentication & Secrets

**SEC-002 — Secrets Handling**
- DO: Use appropriate hashing (bcrypt, argon2) for passwords. Store all secrets in environment variables. List `.env` in `.gitignore`.
- NOT: Store plaintext passwords or secrets. Commit secrets to git. Bake secrets into Docker images or any build artifact.
- REASON: Exposed or plaintext secrets require immediate incident response and can cause irreversible data breaches.

- **SEC-027** API key verification MUST use constant-time comparison to prevent timing attacks.
- **SEC-028** Secrets MUST be rotated on any suspected exposure — treat exposure as an incident.

### Data & Query Safety

**SEC-001 — SQL Parameterization**
- DO: `db.query("SELECT * FROM users WHERE id = ?", [userId])`
- NOT: `db.query("SELECT * FROM users WHERE id = " + userId)`
- REASON: String interpolation in SQL enables injection attacks — a critical security violation.

- **SEC-004** NEVER log secrets, passwords, API keys, or authentication tokens.
- **SEC-007** Tenant/org isolation: every data query MUST be scoped to the authenticated user's context. Cross-tenant data access is a critical security violation.

### Authorization

**SEC-003 — Auth on Every Route**
- DO: Apply authentication middleware to every protected route. Add service-layer permission checks before performing mutations.
- NOT: Rely on route-level checks alone, or allow any protected route to bypass middleware auth verification.
- REASON: Missing auth verification allows unauthorized access — a critical security violation.

- **SEC-006** CSRF tokens are REQUIRED on ALL form submissions where applicable.

### Infrastructure

- **SEC-033** Dependency versions MUST be pinned. Any dependency update requires approval from the project owner.

Container and deployment hardening rules — see [Docker & Deployment](#docker--deployment) (DEPLOY-001–005).

### Incident Response

- **SEC-034** Any suspected secret exposure triggers an immediate rotation and incident review.
- **SEC-035** Security-related bugs are treated as P0 — they block all other work until resolved.
- **SEC-036** Security findings from code review MUST be addressed before merging.

---

## SpecKit Methodology

All feature work in this project MUST follow the SpecKit workflow in strict order.
Implementation MUST NOT begin until the specification and plan phases are complete
and approved. This is a non-negotiable process gate.

### Phase Order (MANDATORY)

1. **PROC-024 Specify** — Run `/speckit.specify` to produce `spec.md`.
   The spec captures user stories, acceptance criteria, and requirements. No planning
   or implementation may begin without an approved spec.
   - Define user scenarios
   - Define measurable outcomes
   - Identify constraints and assumptions
   - Identify security considerations

2. **PROC-025 Clarify** *(recommended)* — Run `/speckit.clarify` to surface gaps in the spec.
   Resolve ambiguities before designing the solution.

3. **PROC-026 Plan** — Run `/speckit.plan` to produce `plan.md`, `research.md`,
   `data-model.md`, `quickstart.md`, and `contracts/`.
   The plan defines architecture, data model, API contracts, and technical approach.
   Implementation MUST NOT begin without an approved plan.
   - Describe architecture and design
   - Identify risks and mitigations
   - Define validation strategy
   - Confirm constitution compliance

4. **PROC-027 Tasks** — Run `/speckit.tasks` to produce `tasks.md`.
   Tasks are derived from the spec and plan. They are ordered by priority and
   dependency so each user story can be implemented and tested independently.
   - Task phases are marked with [CODE] for AI work, and [HUMAN] for human work. 
   - Mixing of [CODE] and [HUMAN] tasks in the same phase is not allowed.  
   - Break work into independently valuable tasks
   - Include testing and validation tasks
   - Include security hardening when required
   - All phases need to state validation criteria, and if it is to be validated by AI or by Human.

5. **PROC-028 Implement** — Run `/speckit.implement` to execute tasks in `tasks.md`.
   Implementation MUST follow the task phases in sequential order exactly. No Deviations. 
   - No phases can start without the previous one being complete and validated.
   - Phases that require human validation force the coding to stop.
   - Human review gates cause coding to stop until approved by a human. 
   - Execute validation strategy
   - Update documentation as needed

6. **PROC-029 Verification**
   - Confirm behavior matches the specification
   - Confirm quality gates are satisfied

### Enforcement Rules

- **PROC-030** Feature branches MUST be opened through `./speckit.plan` and produce `spec.md`.
- **PROC-031** PRs MUST reference the spec and plan in their description.
- **PROC-032** If a requirement changes mid-implementation, the spec MUST be updated first,
  the plan reviewed for impact, and tasks revised — before resuming implementation.
- **PROC-033** Ad-hoc "quick fixes" that introduce new behaviour MUST still go through the
  specify → plan → implement flow, even if abbreviated.

### Rationale

Specifying and planning before implementing prevents rework, surfaces hidden
complexity early, ensures cross-cutting concerns (security, observability, testing)
are designed in rather than bolted on, and keeps the team aligned on what is being
built and why.

### Documentation and Specs Stay Current

- **PROC-034** Specifications, plans, task lists, and operational documentation MUST
  remain consistent with the implemented system.

- **PROC-035** If a change modifies workflows, security posture, configuration,
  interfaces, or validation procedures, the relevant documentation MUST
  be updated within the same unit of work.

Rationale: outdated documentation creates hidden defects and undermines
review quality.

### Human Review Gates

Human Review Gates are mandatory checkpoints embedded in `tasks.md` that pause
implementation and require explicit human confirmation before continuing.

- **PROC-036** `tasks.md` MUST include at least one Human Review Gate during the
  implementation phase.
- **PROC-037** Each gate MUST specify:
  - A verification checklist (what to inspect)
  - Commands to run (how to verify — e.g., `npm test`, `git diff HEAD~1`, manual steps)
  - What constitutes a blocker (what prevents moving forward)
- **PROC-038** Gates MUST be placed where the cost of reversibility is high — preferably
  between implementation phases. Multiple low-risk phases MAY share a single gate;
  a gate is not required between every phase.
- **PROC-039** Claude MUST NOT proceed past a Human Review Gate without explicit human
  confirmation. Output the gate checklist, execute any runnable verification commands,
  and then STOP. Do not continue until the human approves.
- **PROC-040** Each Human Review Gate MUST conclude with a git commit capturing all
  work completed up to that point before the human approves continuation.

Rationale: AI agents operate at high velocity. Human Review Gates create deliberate
pause points at decisions that are expensive to reverse — preventing silent divergence
from intent and ensuring the human remains the final authority on high-stakes transitions.

---

## Architecture

### Layering

**ARCH-001 — Service-Layer Boundary**
- DO: Put all business logic in service functions. Route handlers parse input, call services, and return responses. The data layer handles persistence only.
- NOT: Place business logic in route handlers or the data layer. Allow the data layer to import from the service or route layer.
- REASON: Mixing concerns makes logic untestable, non-reusable, and impossible to audit consistently.

- **ARCH-003** Services contain all business logic. They call the data layer; they do not call each other directly unless through a dedicated orchestration function.
- **ARCH-004** No layer may import from a layer above it.

### Audit Trail

**ARCH-002 — Audit Trail**
- DO: Log actor, action, resource, IP, and timestamp for every mutation. Write audit entries as immutable records.
- NOT: Omit any of the five required fields. Allow any code path to delete or modify audit log entries.
- REASON: An incomplete or mutable audit trail is legally and operationally unreliable.

### Transactions

- **ARCH-005** Related writes MUST happen in a single database transaction.
- **ARCH-006** Transactions MUST be as short as possible — no external calls (HTTP, file I/O) inside a transaction.

### API Design

- **ARCH-007** All public APIs MUST be versioned (e.g., `/v1/`).
- **ARCH-008** API responses MUST use consistent envelope formats for both success and error cases.
- **ARCH-009** Breaking API changes MUST increment the version; non-breaking additions do not require a new version.

### Async / Concurrency

- **ARCH-010** Prefer synchronous, sequential code by default.
- **ARCH-011** Use async or concurrent patterns only when there is a measurable IO-bound benefit.
- **ARCH-012** Shared mutable state MUST be protected by appropriate synchronization primitives.

---

## Logging

- **LOG-001** Application logs MUST use structured logging (e.g. JSON or key-value format).
- **LOG-002** Sensitive data MUST NOT appear in logs (secrets, passwords, tokens, PII).
- **LOG-003** Log levels MUST follow standard severity conventions:
  - `ERROR` — actionable failures requiring immediate attention
  - `WARN` — unexpected conditions that do not halt execution
  - `INFO` — normal operational events (startup, shutdown, significant state changes)
  - `DEBUG` — diagnostic detail, disabled in production by default
- **LOG-004** Logs MUST include a request or correlation identifier for end-to-end traceability.
- **LOG-005** Log volume MUST be kept proportional to operational need — avoid logging in tight loops or at DEBUG level in production.

---

## Design Principles

### Anti-Over-Engineering (Read This First)

Every code change must pass this filter. When in doubt, choose the simpler option.

- **DES-002** After writing code, review it against YAGNI + KISS + DRY. Remove anything that doesn't survive.
- **DES-003** Do not add error handling, fallbacks, or validation for scenarios that can't happen. Trust internal code and framework guarantees. Only validate at system boundaries (user input, external APIs). Internal code may assume validated inputs.
- **DES-004** Do not create helpers, utilities, or abstractions for one-time operations. Three similar lines of code is better than a premature abstraction.
- **DES-005** Do not add feature flags, backwards-compatibility shims, or configuration options unless explicitly requested.
- **DES-006** Do not add comments, docstrings, or type annotations to code you didn't change. Only add comments where the logic isn't self-evident.
- **DES-007** Do not refactor surrounding code when fixing a bug. Fix the bug, nothing more.
- **DES-008** If a function is only called once, it probably doesn't need to be extracted — unless it significantly improves readability.

### YAGNI (You Aren't Gonna Need It)

- **DES-001** Do not build for hypothetical future requirements. Build for what is needed now.
- **DES-009** No speculative generality: do not add parameters, config options, or extension points "just in case."
- **DES-010** No unused abstractions: if something exists without a current consumer, delete it.
- **DES-011** No premature optimization: profile before optimizing. Readable code first, fast code when measured.

### KISS (Keep It Simple, Stupid)

- **DES-012** Prefer the simplest solution that works. No premature abstractions.
- **DES-013** No dynamic dispatch / polymorphism unless there is a concrete second implementation.
- **DES-014** No generics/templates unless used with 2+ concrete types.
- **DES-015** One error type with appropriate conversions — no per-module error hierarchies.

### DRY (Don't Repeat Yourself)

- **DES-016** If the same logic exists in 3+ places, extract it. Two occurrences are fine — wait for the third.
- **DES-017** Shared logic lives in the service layer or a utils module, never duplicated across route handlers.
- **DES-018** DRY applies to knowledge, not just code. A business rule MUST have exactly one authoritative implementation.
- **DES-019** DRY does not override KISS. Do not create a complex abstraction just to avoid two similar lines.

### Single Responsibility

- **DES-020** Each function does one thing and does it completely.
- **DES-021** Each module owns one domain. Cross-domain logic lives in a dedicated orchestration function.
- **DES-022** Each file has a clear, singular purpose. If a file grows beyond ~300 lines, consider splitting by responsibility.
- **DES-023** Route handlers have exactly one job: parse input, call service, return response. No business logic.

### Parse, Don't Validate

- **DES-024** Convert unstructured input into typed data at the system boundary. Once parsed, the type guarantees validity.
- **DES-025** Use domain types for domain concepts (e.g. `UserId`, `Email`). The constructor validates; downstream code trusts the type.
- **DES-026** Make illegal states unrepresentable through your type system.

### Fail Fast

- **DES-027** Validate inputs and preconditions at the function entry point. Return errors immediately.
- **DES-028** Prefer returning errors over logging and continuing with default/fallback values. Silent fallbacks hide bugs.
- **DES-029** On startup: fail immediately if required env vars are missing, DB is unreachable, or config is invalid.

### Principle of Least Surprise

- **DES-030** Functions do what their name says, nothing more.
- **DES-031** API endpoints return standard HTTP status codes. No surprises.
- **DES-032** Side effects MUST be visible: if a function writes to the DB or calls an external service, its name or signature must make that obvious.

### Convention over Configuration

- **DES-033** Consistent file structure — follow the existing layout.
- **DES-034** Consistent naming conventions — follow language idioms.
- **DES-035** Consistent error handling — all errors flow through a single error type.
- **DES-036** New code follows patterns already established in the codebase.

---

## Testing

### When to Write Tests

- **TEST-001** Every bug fix gets a regression test that fails before the fix and passes after.
- **TEST-002** Every new service-layer function gets at least one unit test if it contains business logic.
- **TEST-003** Every new route/endpoint gets at least one integration test.
- **TEST-004** Pure business logic MUST have exhaustive unit tests covering edge cases.
- **TEST-005** Every behavior-changing feature MUST define how correctness will be verified before implementation begins.

Automated tests MUST cover:

- **TEST-006** Business logic.
- **TEST-007** Parsing and validation.
- **TEST-008** State transitions.
- **TEST-009** Regression cases.

### Unit Tests

- **TEST-010** Test pure functions in isolation — no database, no HTTP, no filesystem.
- **TEST-011** Name pattern: `test_<function>_<scenario>` (e.g. `test_calculate_fee_minimum_amount`).
- **TEST-012** Cover: happy path, boundary values, and error cases.

### Integration Tests

- **TEST-013** Use a real HTTP client against a test server instance.
- **TEST-014** Each test gets a fresh database — tests MUST NOT share state.
- **TEST-015** Test full request/response cycles: correct status codes, response bodies, headers, and DB side effects.

### What NOT to Test

- **TEST-016** Do not test library/framework internals.
- **TEST-017** Do not test trivial constructors unless they contain logic.
- **TEST-018** Do not write tests that just restate the implementation.

---

## Code Quality

- **QA-001** All nine quality gate checks MUST pass before every commit. (See [Before Every Commit](#before-every-commit).)
- **QA-002** Formatter MUST pass before every commit.
- **QA-003** All tests MUST pass before every commit.
- **QA-004** Every task MUST leave the project in a runnable state.
- **QA-005** No dead code accumulation — fix or remove immediately.

### Cognitive Complexity

Cognitive Complexity measures how difficult code is to understand. All functions MUST score <= 15 (Sonar scale). The rules below keep the score low by targeting the constructs that drive it highest.

- **CX-001** **Max nesting depth: 2.** If a control flow structure (`if`, `for`, `while`, `switch`, `catch`) is nested more than 2 levels deep, extract the inner block into a named function.
- **CX-002** **No `else` after `return`.** Replace `if (cond) { return x; } else { ... }` with a guard clause — drop the `else` entirely.
- **CX-003** **Guard clauses first.** Put precondition checks and early returns at the top of a function. Do not wrap the happy path in an `if`.
- **CX-004** **Flatten boolean chains.** When a single `if` condition has more than 2 `&&` or `||` operators, extract the boolean into a named variable or predicate function.
- **CX-005** **No nested loops with logic inside.** If a loop body contains another loop or a conditional, extract the inner loop into a named function.
- **CX-006** **One branching structure per function.** A function MUST NOT contain both a `switch` and additional `if` branches, or two separate `if-else` chains.
- **CX-007** **Ternaries for simple assignments only.** Never nest a ternary inside another ternary. Never use a ternary as a function argument when the condition has side effects.
- **CX-008** **Recursive functions must be simple.** A recursive function MUST NOT contain loops or more than one `if`. Extract complex logic before the recursive call.
- **CX-009** **20-line soft limit.** Functions exceeding 20 lines are a warning sign for accumulated complexity. Review for split opportunities before adding more logic.

---

## Quality Gates

### Code Review Policy

- **QA-006** Every PR requires at least one approving reviewer.
- **QA-007** Security-sensitive changes require two reviewers.
- **QA-008** Authors MUST NOT approve their own PRs.
- **QA-009** The project owner may override review requirements in exceptional circumstances; the override MUST be documented in the PR description with justification.

### Branching Model

- **QA-010** `main` is always deployable.
- **QA-011** Features use short-lived branches.
- **QA-012** PRs merge into `main`.
- **QA-013** Hotfixes branch from `main` and merge back.

### Before Every Commit

**QA-001 — Quality Gate**
- DO: Run all nine checks below to a clean pass before every commit.
- NOT: Commit code that fails any of the checks below.
- REASON: Broken quality gates compound — each violation makes the next one easier to miss.

1. **QA-014** Linter passes with zero warnings.
2. **QA-002** Formatter passes.
3. **QA-003** All tests pass.
4. **QA-015** Server starts without errors.
5. **QA-016** No secrets in staged files.
6. **QA-017** `.env` is not staged.
7. **QA-018** No unsafe error handling on user input.
8. **QA-019** All new SQL uses parameterized bindings.
9. **QA-020** Database migrations compile and apply successfully.

### Before Merging

- **QA-021** The feature MUST have an approved specification.
- **QA-022** The implementation plan MUST pass the Constitution Check.
- **QA-023** Verification strategy MUST exist and be executed.
- **QA-024** Security considerations MUST be documented when applicable.
- **QA-025** Secrets MUST NOT be committed.
- **QA-026** Documentation MUST reflect the implemented behavior.

---

## Docker & Deployment (if applicable)

**DEPLOY-001 — Non-Root Containers**
- DO: Configure all production container images to run as a named non-root user.
- NOT: Run production containers as root or with an unspecified user that defaults to root.
- REASON: Root containers give any container breakout full host access — a critical security violation.

- **DEPLOY-002** No secrets baked into Docker images.
- **DEPLOY-003** Production containers MUST NOT expose interactive shells.
- **DEPLOY-004** Operational tooling MAY provide controlled ephemeral debug shells for incident response.
- **DEPLOY-005** Read-only filesystem in production (only data directories writable).

---

## Governance

This constitution supersedes all other development guidelines and practices within this
project. In any conflict between this document and a PR description, README, or inline
comment, the constitution wins.

### Amendment Procedure

Only a Human may approve an amendment.

6. **GOV-001** Upon merge, update `LAST_AMENDED_DATE` and `CONSTITUTION_VERSION` in the same commit per the Versioning Policy below.

### Versioning Policy

- **GOV-002** **MAJOR** (X.0.0): Backward-incompatible change — a core principle is removed, renamed in a breaking way, or its meaning fundamentally reversed.
- **GOV-003** **MINOR** (1.X.0): A new principle, section, or materially expanded guidance is added without breaking existing rules.
- **GOV-004** **PATCH** (1.1.X): Clarifications, wording improvements, typo fixes, or non-semantic refinements that do not change intent.


### Project Portability

This constitution is self-contained and portable. Carrying `.specify/memory/constitution.md`
to a new project is sufficient to initialize SpecKit governance for that project.

- **GOV-015** This constitution MUST be placed at `.specify/memory/constitution.md` in any
  project it governs. That path is the single canonical read target for all SpecKit commands.
- **GOV-016** When this constitution is introduced to a new project, Claude MUST verify that
  the following command files each contain a `## Constitution Load (MANDATORY)` section:
  - `.claude/commands/speckit.implement.md`
  - `.claude/commands/speckit.specify.md`
  - `.claude/commands/speckit.tasks.md`
  If the section is missing from any file, Claude MUST add it before proceeding with any
  feature work. Required preamble:
  ```
  ## Constitution Load (MANDATORY)
  Before proceeding, read `.specify/memory/constitution.md` in full.
  Every rule in that document is mandatory for this session.
  Do not begin until you have loaded it.
  ```
- **GOV-017** When introducing this constitution to a new project, Claude MUST also verify
  that `.specify/templates/agent-file-template.md` contains a `## Constitution` section
  immediately after `## Commands`. If missing, Claude MUST add:
  ```
  ## Constitution
  Before every task, read `.specify/memory/constitution.md` in full. Every rule is mandatory.
  Constitution path: `.specify/memory/constitution.md`
  ```
- **GOV-018** The portability check (GOV-016 + GOV-017) MUST run as the first action
  whenever `/speckit.constitution` is invoked on a project where the constitution does not
  yet exist at `.specify/memory/constitution.md`.

Rationale: A constitution that requires manual follow-up to take effect is not portable.
These rules make the constitution self-bootstrapping — carrying the file is the entire
migration.

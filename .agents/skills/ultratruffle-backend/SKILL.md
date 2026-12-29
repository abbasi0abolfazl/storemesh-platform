---
name: ultratruffle-backend
description: "Implement, debug, or review server-side domain logic, API endpoints, authentication/authorization, concurrency, idempotency, background jobs, and persistence boundaries across UltratruffleCO projects. Pair with ultratruffle-core and ultratruffle-quality; coordinate with ultratruffle-data-contracts for schema or API changes."
---
# UltratruffleCO Backend Engineering

## Required context
Apply `ultratruffle-core`. Read the project's architecture, domain rules, API specifications, auth/permission model, database/repository layer, and existing test suites. Identify invariants, actors, state transitions, and failure modes; never infer unresolved business rules.

## Workflow and constraints
1. **Reproduce Before Fixing:** Reproduce bugs at the smallest real boundary (domain unit, HTTP handler, or persistence layer). Trace request parsing, input validation, auth/permissions, business logic, transaction/persistence, and response mapping.
2. **Server Authority & Security:** Keep the backend authoritative for validation, business calculations, state transitions, and access control. Never trust client-supplied roles, prices, totals, or ownership IDs. Keep secrets in environment configuration, never in code or logs.
3. **Data Integrity & Idempotency:** Preserve transactional atomicity, rollback behavior, concurrency safety, and mutation idempotency where applicable so retries cannot duplicate side effects. Preserve append-only audit logs or financial/inventory history; never mutate immutable records.
4. **Minimal Coherent Change:** Follow the repository's language and framework conventions (e.g., Node.js/TypeScript, Python/FastAPI, etc.). Avoid unrequested architectural rewrites, new dependencies, or weakening existing validation/security checks to pass tests.
5. **Regression Testing:** Add focused tests covering happy paths, invalid inputs, unauthorized/cross-scope access, boundary conditions, and error/rollback paths. Run real backend suites against an isolated test database/environment; never touch production data. If the required database or service is unavailable, report partial results honestly and mark full acceptance as `BLOCKED`.

## Output / acceptance
Return root cause or design rationale, affected endpoints/services and invariants, contract or persistence impact, exact test commands with pass/fail/skip/blocked counts, and residual risks. Distinguish unit test evidence from real database/HTTP integration evidence.

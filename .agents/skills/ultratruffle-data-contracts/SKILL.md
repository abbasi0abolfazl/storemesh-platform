---
name: ultratruffle-data-contracts
description: "Design, modify, or review API contracts, OpenAPI/JSON schemas, database schemas, migrations, repository mappings, and backward compatibility across UltratruffleCO projects. Pair with ultratruffle-core and ultratruffle-quality; coordinate with frontend and backend as needed."
---
# UltratruffleCO Data & API Contracts

## Required context
Apply `ultratruffle-core`. Inspect the repository's authoritative API definitions (OpenAPI, GraphQL, TypeScript/Pydantic schemas), database models, migration history, repository mappings, and all active producers/consumers before making any change.

## Workflow and constraints
1. **Contract-First Alignment:** For any endpoint or payload change, update the authoritative API contract first. Keep route paths, status codes, request/response shapes, error formats, and permission expectations synchronized across backend and frontend consumers.
2. **Compatibility Discipline:** Preserve backward compatibility by default. Any breaking API or schema change requires explicit Tech Lead approval and a documented transition plan. Never invent undocumented fields or business semantics.
3. **Safe Migration Hygiene:** Allocate the next sequential migration according to project conventions. Never edit or rewrite already-applied migration files to hide drift; create a new reviewed migration instead. Preserve constraints, foreign keys, uniqueness invariants, and append-only audit trails.
4. **Isolated Validation:** Validate fresh schema setup, idempotent reruns, upgrade from baseline, and rollback/recovery using isolated synthetic data. Never run migrations against live or production databases without explicit authorization and a verified backup/recovery plan.
5. **Verification:** Run contract tests, schema validators, and real database persistence/reload tests. Missing database execution must be reported as `BLOCKED` or `SKIPPED`, never `PASS`.

## Output / acceptance
Return exact API/schema diff, list of affected producers and consumers, migration and compatibility notes, rollback/recovery considerations, exact validation commands with counts, and any remaining compatibility risks.

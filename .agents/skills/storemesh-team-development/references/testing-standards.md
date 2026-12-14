# Testing and evidence standards

- Use Node.js 22 and the exact package manager/version declared by the manifest, lockfile and CI. Do not mix npm/pnpm lockfiles or upgrade tooling as incidental cleanup.
- Frontend: frozen-lockfile install, TypeScript, all three independent builds, unit/behavior tests, module-boundary guard, real browser smoke and relevant screen/workflow checks.
- Contracts: OpenAPI tests and route parity for Site/Cloud as required.
- Backend: PostgreSQL 17 real integration tests, migrations, auth/authorization, idempotency, transaction/rollback, audit/outbox and backup/restore where affected.
- E2E: fresh synthetic records; verify the same entity across Terminal, Web and PDA. Do not infer workflow completion from direct API calls when UI behavior is in scope.
- Offline PDA: create an operation through the UI while offline, verify queue identity/scope, switch accounts, reconnect and verify replay exactly once; direct IndexedDB insertion is not proof of the UI flow.
- Hardware: explicitly label simulated scanner/scale inputs; do not claim physical device acceptance without actual hardware.
- Report command, candidate SHA/fingerprint, pass/fail/skip/cancel counts, environment, evidence path and unrun checks. Never claim a test passed unless executed on that candidate.
- `git diff --check` is required. UI parity requires actual visual/workflow review, not only hashes/build/HTTP status.

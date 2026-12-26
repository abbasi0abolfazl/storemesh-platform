# Contributing

Read the [project baseline](docs/project-baseline.md), relevant [requirements](docs/anbarsys-spec.md), later [UI/backend decisions](docs/ui-backend-change-control.md), domain rules and applicable fix request before starting. Preserve the approved UI and keep work focused. UI stabilization precedes integration.

## Branches and review

Repository branch flow uses two long-lived branches — `team/development` (team integration and testing) and `main` (production/stable) — with short-lived task branches:

1. Start from the latest fetched `origin/team/development` and create a focused branch for each contributor or feature/fix: `feat/<name>-<task>`, `fix/<name>-<task>`, `docs/<name>-<task>`, or `test/<name>-<task>`.
2. Follow the 7-step UltratruffleCO workflow in [docs/onboarding/](docs/onboarding/README.md) and the six skills under [`.agents/skills/`](.agents/skills/ultratruffle-core/SKILL.md) (`ultratruffle-core` plus the applicable capability skills, and `ultratruffle-quality` in a Fresh Review Session before submitting).
3. Coordinate ownership and acceptance criteria in an issue or agreed task. Open a Pull Request from your branch into `team/development` with the 10-point delivery report (describing behavior, scope, evidence, documentation, and known limitations), and obtain an appropriate peer review, involving Abolfazl for architecture and integration and management for business decisions.
4. Once reviewed, merged, and tested on `team/development`, verified changes are promoted to `main` (production) via an owner-approved release Pull Request (`team/development` -> `main`). Do not push directly or force push to `team/development` or `main`.

Proposed repository policy: protect `main` and `team/development` with required pull requests, reviews and relevant passing checks, and restrict direct and force pushes. This is a proposed setting; its actual enforcement has not been verified.

Use Conventional Commits (for example `docs: clarify release criteria` or `fix: validate device identity`). Breaking contract changes require a migration note and coordinated version update. Resolve conflicts against current `team/development` without discarding either side's approved decisions; consult the owners when requirements conflict, then rerun affected checks and request renewed review as appropriate. Never invent business decisions to resolve a conflict. AI agents are strictly prohibited from running `git commit`, `git push`, `git merge`, `git reset --hard`, `git clean -fd`, `git push --force`, `git rebase`, or deployments automatically without explicit authorization.

## Testing and documentation

Follow [AGENTS.md](AGENTS.md) and any nested instructions. Backend changes require the site-server and Cloud suites against real PostgreSQL 17 with `DATABASE_URL` and zero skips. Contract changes require `packages/contracts` tests and route parity; endpoint changes start with the corresponding OpenAPI contract. Client changes require `node --test` and checks for escaping/XSS, hardcoded `127.0.0.1`, and RTL support. Run other focused tests and end-to-end or hardware validation when applicable. Report commands, actual pass/fail/skip results and any unavailable environment; never report unrun checks as passing.

For prototype changes, verify frozen-lockfile dependency installation, production build, localhost-only startup, browser smoke tests of Web, Terminal and PDA, and visual and workflow regressions against the applicable approved references. Record actual results and distinguish simulated browser-local data from operational data; see [prototype validation](docs/project-baseline.md#prototype-validation).

Update requirements or decision records, contracts, migration/deployment guidance and user-facing documentation as applicable. Preserve earlier decisions, record approval and provenance, and flag unresolved questions. Do not commit secrets, local databases or private data.

## Definition of Done and acceptance

A change is done when acceptance criteria and applicable approved requirements are met, security, data integrity and API compatibility are reviewed, required checks pass, documentation is current, and a reviewer accepts the pull request. Record blockers and incomplete validation explicitly. The [baseline](docs/project-baseline.md) defines separate Stable Development Baseline and Production Release acceptance criteria. Production also requires the applicable [Go/No-Go checklist](docs/roadmap.md); prototype approval and historical test reports do not substitute for release evidence. Coordinate release approval with the responsible technical and product owners.

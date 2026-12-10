# Contributing

Read the [project baseline](docs/project-baseline.md), relevant [requirements](docs/anbarsys-spec.md), later [UI/backend decisions](docs/ui-backend-change-control.md), domain rules and applicable fix request before starting. Preserve the approved UI and keep work focused. UI stabilization precedes integration.

## Branches and review

Ordinary team members work only on `team/development`. Follow the [onboarding guide](docs/instructure.md) and coordinate file ownership. Do not create remote branches, force push, or push or merge to `main`. Abolfazl may create authorized infrastructure and integration branches. Owner-approved integration into `main` uses a reviewed pull request. Rules must be verified on GitHub; documentation alone does not enforce them.

Use Conventional Commits. Review changes and synchronize safely before a normal push. Escalate conflicts to Abolfazl; do not discard either side or invent business decisions. Agents require explicit authorization for commits, pushes, merges and deployments.

## Testing and documentation

Follow [AGENTS.md](AGENTS.md) and any nested instructions. Backend changes require the site-server and Cloud suites against real PostgreSQL 17 with `DATABASE_URL` and zero skips. Contract changes require `packages/contracts` tests and route parity; endpoint changes start with the corresponding OpenAPI contract. Client changes require `node --test` and checks for escaping/XSS, hardcoded `127.0.0.1`, and RTL support. Run other focused tests and end-to-end or hardware validation when applicable. Report commands, actual pass/fail/skip results and any unavailable environment; never report unrun checks as passing.

For prototype changes, verify frozen-lockfile dependency installation, production build, localhost-only startup, browser smoke tests of Web, Terminal and PDA, and visual and workflow regressions against the applicable approved references. Record actual results and distinguish simulated browser-local data from operational data; see [prototype validation](docs/project-baseline.md#prototype-validation).

Update requirements or decision records, contracts, migration/deployment guidance and user-facing documentation as applicable. Preserve earlier decisions, record approval and provenance, and flag unresolved questions. Do not commit secrets, local databases or private data.

## Definition of Done and acceptance

A change is done when acceptance criteria and applicable approved requirements are met, security, data integrity and API compatibility are reviewed, required checks pass, documentation is current, and a reviewer accepts the pull request. Record blockers and incomplete validation explicitly. The [baseline](docs/project-baseline.md) defines separate Stable Development Baseline and Production Release acceptance criteria. Production also requires the applicable [Go/No-Go checklist](docs/roadmap.md); prototype approval and historical test reports do not substitute for release evidence. Coordinate release approval with the responsible technical and product owners.

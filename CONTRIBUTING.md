# Contributing

Read the [project baseline](docs/project-baseline.md), relevant [requirements](docs/anbarsys-spec.md), later [UI/backend decisions](docs/ui-backend-change-control.md), domain rules and applicable fix request before starting. Preserve the approved UI and keep work focused. Under DEC-MVP-001, the [active pilot roadmap](docs/roadmap.md) controls integration-first sequencing; preserve approved UI workflows and verify real API behavior. Full Production acceptance remains separate.

## Branches and review

Repository branch flow uses two long-lived branches — `team/development` (team integration and testing) and `main` (production/stable) — with short-lived task branches (see [DEC-GIT-003](docs/desicion.md#dec-git-003--feature-branches-to-teamdevelopment-and-release-to-main)):

1. Start from the latest fetched `origin/team/development` and create a focused branch for each contributor or feature/fix: `feat/<name>-<task>`, `fix/<name>-<task>`, `docs/<name>-<task>`, or `test/<name>-<task>`.
2. Follow the 7-step UltratruffleCO workflow in [docs/onboarding/](docs/onboarding/README.md) and the six skills under [`.agents/skills/`](.agents/skills/ultratruffle-core/SKILL.md) (`ultratruffle-core` plus the applicable capability skills, and `ultratruffle-quality` in a Fresh Review Session before submitting).
3. Open a Pull Request from your branch into `team/development` with the 10-point delivery report (describing behavior, scope, evidence, documentation, and known limitations). Once reviewed, merged, and tested on `team/development`, tested changes are promoted to `main` (production) via an owner-approved release Pull Request (`team/development` -> `main`).
4. Do not push directly or force push to `team/development` or `main`. Verify actual GitHub protections; documentation alone does not enforce them.

Use Conventional Commits (for example `feat(terminal): add scale retry feedback` or `fix(site-server): enforce idempotency payload check`). Synchronize against `origin/team/development` safely before updating a PR. Escalate conflicts to Abolfazl; do not discard either side or invent business decisions. AI agents are strictly prohibited from running `git commit`, `git push`, `git merge`, `git reset --hard`, `git clean -fd`, `git push --force`, `git rebase`, or deployments automatically without explicit authorization.

## Testing and documentation

Follow [AGENTS.md](AGENTS.md) and any nested instructions. Backend changes require the site-server and Cloud suites against real PostgreSQL 17 with `DATABASE_URL` and zero skips. Contract changes require `packages/contracts` tests and route parity; endpoint changes start with the corresponding OpenAPI contract. Client changes require `node --test` and checks for escaping/XSS, hardcoded `127.0.0.1`, and RTL support. Run other focused tests and end-to-end or hardware validation when applicable. Report commands, actual pass/fail/skip results and any unavailable environment; never report unrun checks as passing.

For prototype changes, verify frozen-lockfile dependency installation, production build, localhost-only startup, browser smoke tests of Web, Terminal and PDA, and visual and workflow regressions against the applicable approved references. Record actual results and distinguish simulated browser-local data from operational data; see [prototype validation](docs/project-baseline.md#prototype-validation).

For Figma or official React UI changes, follow the [UI parity gate](docs/ui-backend-change-control.md#current-ui-parity-gate). A design-only change may remain pending, but cannot be accepted as complete or released. Review the exact approved reference, affected surfaces and real browser/API evidence, then run `python3 scripts/check-ui-parity.py` from the repository root. Never update fingerprints merely to clear CI.

Update requirements or decision records, contracts, migration/deployment guidance and user-facing documentation as applicable. Preserve earlier decisions, record approval and provenance, and flag unresolved questions. Do not commit secrets, local databases or private data.

For all future UI work, the approved Figma design is authoritative and `apps/react-clients` is the only maintained executable Frontend, with `apps/site-server` as the active Backend. No separate preview/demo/prototype runtime or duplicate UI implementation. Owner review and QA run the actual product in an isolated synthetic environment. Preserve the Figma snapshot as reference/history. Review actual architecture and visual/workflow parity and tests in the same change set under DEC-UI-001.

## Definition of Done and acceptance

A change is done when acceptance criteria and applicable approved requirements are met, security, data integrity and API compatibility are reviewed, required checks pass, documentation is current, and a reviewer accepts the pull request. Record blockers and incomplete validation explicitly. The [baseline](docs/project-baseline.md) defines separate Stable Development Baseline and Production Release acceptance criteria. Production also requires the applicable [Go/No-Go checklist](docs/roadmap.md); prototype approval and historical test reports do not substitute for release evidence. Coordinate release approval with the responsible technical and product owners.

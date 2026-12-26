# StoreMesh Platform

StoreMesh is a multi-site warehouse, cold-chain and production traceability platform for food processing operations in Iran, Dubai and Rome. Each site is intended to operate locally, with events synchronized to a central Cloud service. See the [architecture](docs/architecture.md) and [project baseline](docs/project-baseline.md).

The original approved visual reference is `apps/figma-make-ui` at commit `9abc305ed808e31a928cf35f313ebcb53d19004b`; the approved modular UI reference is commit `e4b36181e794adb3c26f1628a4bd81d62c6438f1` on `integration/ui-backend`, distinct from this `main`-based checkout. Its UI tree is `d8327197924153b61aca5df4271826e833336c54`. It is an interactive prototype using browser-local data and simulated devices. Visual and workflow approval does not establish operational backend or hardware integration. The current [pilot roadmap](docs/roadmap.md) prioritizes selective integration and a limited operational user evaluation. Further UI development takes place in source code; preserve approved workflows and validate real backend integration.

## Repository structure

- `apps/react-clients/`: canonical TStock Frontend (independent Web/Terminal/PDA services; design migration in progress).
- `apps/figma-make-ui/`: pinned Figma design reference/history, not an official executable product or separate preview.
- `apps/web/`: management and operational web console.
- `apps/terminal/`: fixed factory-floor terminal and hardware drivers.
- `apps/pda/`: industrial handheld PWA with an offline queue.
- `apps/site-server/`: site domain, authentication, audit, outbox and storage.
- `apps/cloud/`: cross-site event aggregation and reporting.
- `packages/contracts/`: OpenAPI contracts and route-parity checks.
- `infrastructure/`: deployment, monitoring and backup material.
- `e2e/`: operational end-to-end tests; `docs/`: requirements, decisions and reviews.

The intended architecture connects the official clients to a local site server and storage, then sends committed events through an outbox to Cloud. See [domain rules](docs/domain-rules.md) for data and hardware constraints.

## Single product architecture

Figma Make is the primary approved design/workflow authority. DEC-UI-001 requires one maintained Frontend in `apps/react-clients` and one active Backend in `apps/site-server` with PostgreSQL 17. Web, Terminal and PDA have their own direct entry, build and service structure within the same maintained frontend source. They communicate with the shared Site API; no Hub or mandatory gateway page. There is no separate preview/demo/prototype runtime. Development, testing and owner evaluation run the actual product with isolated synthetic data.

The pinned Figma export and classic clients are retained for design reference/history and compatibility regression, not alternative product interfaces. Cloud remains disabled in the pilot. Complete the migration and [UI parity gate](docs/ui-backend-change-control.md#current-ui-parity-gate) before acceptance; the current candidate remains BLOCKED.

The old root scripts/start-all.sh and scripts/seed-data.sh refer to obsolete paths; use the official local workflow below.

## Documentation and workflow

Start with the [documentation index](docs/README.md), [team onboarding & prompt templates](docs/onboarding/README.md), [UltratruffleCO team skills](.agents/skills/ultratruffle-core/SKILL.md), [approved requirements](docs/anbarsys-spec.md), [UI/backend decisions](docs/ui-backend-change-control.md), and [baseline](docs/project-baseline.md). Historical audits and test counts are not current release evidence.

Contributors and features branch from `team/development` (`feat/...`, `fix/...`, `docs/...`, `test/...`), complete a Fresh Double-Check review (`ultratruffle-quality`), and open a Pull Request into `team/development` for review, merge, and integration testing. Verified and approved changes on `team/development` are then promoted to `main` (production) via a release PR. See [onboarding guide](docs/instructure.md), [CONTRIBUTING](CONTRIBUTING.md), and [agent instructions](AGENTS.md), including nested instructions. No direct or force pushes to `team/development` or `main`. The [baseline](docs/project-baseline.md) defines separate Stable Development Baseline and Production Release criteria; the project is not yet asserted operationally ready.

## Official local product — development and controlled evaluation

- **Candidate Identity:** `integration/mvp-consolidation` at `fdb580365248b2ecc2bd154394a4bd0bb6cdd35b` with uncommitted local consolidation changes.
- **Startup** (Node.js 22, pnpm, Docker Compose; install frontend dependencies with `cd apps/react-clients && pnpm install --frozen-lockfile`, then return to the repository root):
  1. `node scripts/dev.mjs setup && node scripts/dev.mjs start && node scripts/dev.mjs seed` (starts PostgreSQL 17 + Site Server on `127.0.0.1:3000`; admin credentials are generated in `infrastructure/local/.env.local`).
  2. `node launcher.mjs` starts the three direct frontend services against the already-running Site API. Start only one with `node launcher.mjs --client=web`, `--client=terminal`, or `--client=pda`. The launcher never starts a duplicate backend.
- **Direct service entry points** (local defaults):
  - Web (1280×800): `http://127.0.0.1:8080/`
  - Terminal (800×480): `http://127.0.0.1:8081/`
  - PDA (390×844): `http://127.0.0.1:8082/`
- `SITE_PORT` (or `STOREMESH_API_PORT`), `WEB_PORT`, `TERMINAL_PORT`, and `PDA_PORT` configure the services. Each frontend proxies its own `/api/` to the same Site API. Existing browser identity/queue state remains scoped to its original origin; do not discard or silently migrate pending operations from the old Hub origin.

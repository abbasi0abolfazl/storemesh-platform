# StoreMesh Platform

StoreMesh is a multi-site warehouse, cold-chain and production traceability platform for food processing operations in Iran, Dubai and Rome. Each site is intended to operate locally, with events synchronized to a central Cloud service. See the [architecture](docs/architecture.md) and [project baseline](docs/project-baseline.md).

The original approved visual reference is `apps/figma-make-ui` at commit `9abc305ed808e31a928cf35f313ebcb53d19004b`; the approved modular UI reference is commit `e4b36181e794adb3c26f1628a4bd81d62c6438f1` on `integration/ui-backend`, distinct from this `main`-based checkout. Its UI tree is `d8327197924153b61aca5df4271826e833336c54`. It is an interactive prototype using browser-local data and simulated devices. Visual and workflow approval does not establish operational backend or hardware integration. UI stabilization comes first; further UI development takes place in source code.

## Repository structure

- `apps/figma-make-ui/`: React/Vite UI prototype.
- `apps/web/`: management and operational web console.
- `apps/terminal/`: fixed factory-floor terminal and hardware drivers.
- `apps/pda/`: industrial handheld PWA with an offline queue.
- `apps/site-server/`: site domain, authentication, audit, outbox and storage.
- `apps/cloud/`: cross-site event aggregation and reporting.
- `packages/contracts/`: OpenAPI contracts and route-parity checks.
- `infrastructure/`: deployment, monitoring and backup material.
- `e2e/`: operational end-to-end tests; `docs/`: requirements, decisions and reviews.

The intended architecture connects the official clients to a local site server and storage, then sends committed events through an outbox to Cloud. See [domain rules](docs/domain-rules.md) for data and hardware constraints.

## Local prototype

The prototype uses Node.js 22 and npm, with `package-lock.json` as its dependency lockfile. From this checkout:

```bash
cd apps/figma-make-ui
npm ci --include=optional
npm run build
npm run dev -- --host 127.0.0.1 --port 8443
```

The explicit host binds Vite to localhost only, at `http://127.0.0.1:8443` by default. Smoke-test the Web, Terminal and PDA prototype views in a browser and check visual and workflow regressions against the applicable approved reference. Record actual results and distinguish browser-local simulated data and equipment from server-validated operational data. This is a development prototype, not a production deployment. See the [project baseline](docs/project-baseline.md) for validation criteria and known build warnings. Component-specific information is available in [site server](apps/site-server/README.md), [Cloud](apps/cloud/README.md), [Web](apps/web/README.md), [Terminal](apps/terminal/README.md), and [PDA](apps/pda/README.md).

The legacy root `scripts/start-all.sh` and `scripts/seed-data.sh` currently refer through their underlying scripts to absent `workspace/storemesh-*` paths. The [deployment guide](docs/deployment-guide.md) and Docker setup need current-tree verification before use; they are not a validated turnkey setup.

## Documentation and workflow

Start with the [documentation index](docs/README.md), [team onboarding & prompt templates](docs/onboarding/README.md), [UltratruffleCO team skills](.agents/skills/ultratruffle-core/SKILL.md), [approved requirements](docs/anbarsys-spec.md), [UI/backend decisions](docs/ui-backend-change-control.md), and [baseline](docs/project-baseline.md). Historical audits and test counts are not current release evidence.

Contributors and features branch from the latest `team/development` (`feat/...`, `fix/...`, `docs/...`, `test/...`), complete a Fresh Double-Check review (`ultratruffle-quality`), and open a Pull Request into `team/development` for review, merge, and integration testing. Verified and approved changes on `team/development` are promoted to `main` (production) via a release Pull Request. Follow [CONTRIBUTING](CONTRIBUTING.md) and applicable [agent instructions](AGENTS.md), including nested instructions. No direct or force pushes to `team/development` or `main`. The [baseline](docs/project-baseline.md) defines separate Stable Development Baseline and Production Release criteria; the project is not yet asserted operationally ready.

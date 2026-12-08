# StoreMesh Platform (Monorepo)

StoreMesh is a multi-site warehouse, cold-chain, and production traceability platform for food processing operations (**Iran**, **Dubai**, **Rome**).

> **Branch (`feat/react-production-ui`):** 1:1 Figma React Production UI (`apps/react-clients/`) + 12 operational features + session auto-resume + stage-aware Terminal Back navigation.

## Monorepo Structure

- `apps/react-clients/`: **Production React + TypeScript + Tailwind UI** (`web`, `terminal`, `pda` targets) with 1:1 Figma Make visual parity wired to live Site Server APIs
- `apps/site-server/`: Transactional site server (domain rules, auth, audit, outbox, PostgreSQL & JSON repositories)
- `apps/cloud/`: Cross-site event aggregator and reporting service
- `apps/web/`: Classic management and operational web console (RTL)
- `apps/terminal/`: Classic factory floor terminal UI + TCP scale/printer drivers
- `apps/pda/`: Classic offline-capable PWA for Android industrial PDAs
- `packages/ui-core/`: Shared modular UI helpers (`http`, `format`, `nav`, `dialog`, `widgets`, `workflows`, etc.)
- `apps/figma-make-ui/`: Interactive 13-station UI/UX prototype (React + Tailwind + Vite)
- `packages/contracts/`: OpenAPI 3.1 contracts (`storemesh.yaml`, `storemesh-cloud.yaml`) and route parity tests
- `infrastructure/`: Docker Compose topology, Prometheus monitoring, and automated backup scripts
- `e2e/`: End-to-end operational acceptance tests
- `docs/`: Architecture specs, Fix Requests, audit reports, and operational guides

## Prerequisites

- **Local Run:** Node.js `>= 20` (and `npm`)
- **Production / Staging Run:** Docker Engine / Docker Desktop with Docker Compose

## Quick Start (Local — Windows / macOS / Linux, no Docker needed)

1. Clone this branch:
   ```bash
   git clone -b feat/react-production-ui https://github.com/mhmdhossein315/storemesh-platform.git
   cd storemesh-platform
   ```
2. Seed operational data into `data/` (choose one):
   - **Clean operational baseline** (master data, containers, scales, zero stale batches):
     ```bash
     node seed-clean-base.mjs
     ```
   - **Full sample operational dataset**:
     ```bash
     node seed-all-data.mjs
     ```
3. Start all services (automatically installs missing dependencies and builds `apps/react-clients/dist/{web,terminal,pda}` on first run):
   ```bash
   node launcher.mjs
   ```
   *(To serve the classic UI instead of the React build, run `USE_CLASSIC_UI=true node launcher.mjs`.)*

### Manual React Build & Verification
```bash
cd apps/react-clients
npm ci
npm run typecheck
npm run build:all
npm test
```

### Service URLs
- **Web Management Console:** `http://localhost:8080`
- **Station Terminal UI:** `http://localhost:8081`
- **PDA Handheld PWA:** `http://localhost:8082`
- **Iran Site API Health:** `http://localhost:3000/health`
- **Cloud Aggregator API Health:** `http://localhost:4000/health`
- *(Optional)* **Figma Make Prototype:** `http://localhost:8443` (enabled if `cd apps/figma-make-ui && npm install` is run first)

### Demo Login Credentials
- **Admin (Web Console):** username `admin` / password `storemesh-demo`
- **Operator (Terminal & PDA):** username `operator` / password `operator-demo`

## Quick Start (Docker Compose + PostgreSQL 17)

```bash
cd infrastructure
cp .env.example .env
# Edit .env and replace all "replace-*" placeholder secrets with strong values
docker compose --env-file .env up -d --build
docker compose ps
```
> `web`, `terminal-ui`, and `pda-ui` containers automatically build the React production bundles via `apps/react-clients/Dockerfile`.

## Documentation

- [Changes, Modularization & React UI Report (Persian)](./docs/changes-report.md)
- [Architecture & Storage Overview](./docs/architecture.md)
- [Domain Rules & Hardware Gates](./docs/domain-rules.md)
- [Deployment & Local Run Guide](./docs/deployment-guide.md)
- [Technical Audit Report (2026-11-26)](./docs/technical-audit-2026-11-26.md)
- [Prioritized Roadmap & Go/No-Go Checklist](./docs/roadmap.md)
- [Engineering & Agent Rules](./AGENTS.md)
- [UI/Backend Change Control](./docs/ui-backend-change-control.md)

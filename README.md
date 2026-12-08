# StoreMesh Platform (Monorepo)

StoreMesh is a multi-site warehouse, cold-chain, and production traceability platform for food processing operations (**Iran**, **Dubai**, **Rome**).

## Monorepo Structure

- `apps/site-server/`: Transactional site server (domain rules, auth, audit, outbox, PostgreSQL & JSON repositories)
- `apps/cloud/`: Cross-site event aggregator and reporting service
- `apps/web/`: Management and operational web console (RTL)
- `apps/terminal/`: Factory floor terminal UI + TCP scale/printer drivers
- `apps/pda/`: Installable offline-capable PWA for Android industrial PDAs
- `apps/figma-make-ui/`: Interactive 13-station UI/UX prototype (React + Tailwind + Vite)
- `packages/contracts/`: OpenAPI 3.1 contracts (`storemesh.yaml`, `storemesh-cloud.yaml`) and route parity tests
- `infrastructure/`: Docker Compose topology, Prometheus monitoring, and automated backup scripts
- `e2e/`: End-to-end operational acceptance tests
- `docs/`: Architecture specs, Fix Requests, audit reports, and operational guides

## Documentation

- [Architecture & Storage Overview](./docs/architecture.md)
- [Domain Rules & Hardware Gates](./docs/domain-rules.md)
- [Deployment & Local Run Guide](./docs/deployment-guide.md)
- [Technical Audit Report (2026-11-26)](./docs/technical-audit-2026-11-26.md)
- [Prioritized Roadmap & Go/No-Go Checklist](./docs/roadmap.md)
- [Engineering & Agent Rules](./AGENTS.md)
- [UI/Backend Change Control](./docs/ui-backend-change-control.md)

## Quick Start (Local Without Docker)

```bash
./scripts/seed-data.sh
./scripts/start-all.sh
./scripts/verify-stack.sh
```

- **Web Console:** `http://localhost:8080`
- **Terminal UI:** `http://localhost:8081`
- **PDA PWA:** `http://localhost:8082`
- **Figma Make Prototype:** `http://localhost:8443`
- **Site API Health:** `http://localhost:3000/health`
- **Cloud API Health:** `http://localhost:4000/health`


### React integration candidate (not production-ready)

The optional React clients are under `apps/react-clients`. Use Node 22, then run `npm ci --include=optional`, `npm run typecheck`, `npm run build:all`, and `npm test` in that directory. The Vite development proxy uses `SITE_API_PROXY` (default `http://localhost:3000`); production clients use same-origin `/api/`, `/health`, and `/ready`.

Compose keeps the classic clients as the default. The `react` profile builds the three candidate clients on ports 8180–8182. Explicitly set `REACT_SITE_API_UPSTREAM` to exactly `iran-site:3000`, `dubai-site:3000`, or `rome-site:3000`; an empty or other value prevents the React container from starting. Configure the registered device code on each installation through `VITE_DEVICE_ID` at build time or the `storemesh_device_id` browser setting. The device must be active and have an assigned station for the selected site. The profile, proxy, authentication, offline queue and migration paths have not yet passed end-to-end validation and are not approved for operational use. See `docs/integration/verification.md`.

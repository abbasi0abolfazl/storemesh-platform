# StoreMesh architecture boundaries

- `apps/react-clients/src/web`: Web navigation, management pages and web-specific layout.
- `apps/react-clients/src/terminal`: Terminal stations, industrial layout, scanner/scale and station-specific workflows.
- `apps/react-clients/src/pda`: PDA navigation, mobile layout and offline queue/device scope.
- `apps/react-clients/src/shared`: only presentation primitives and genuinely shared components; no app-specific imports.
- `apps/react-clients/src/core`: API client, auth/session primitives and cross-app infrastructure; no imports from Web/Terminal/PDA.
- `packages/contracts`: shared HTTP/OpenAPI contracts.
- `apps/site-server`: one active Site Backend with internal domain modules; PostgreSQL persistence and transaction boundaries remain authoritative.

No app imports another app's private implementation. Shared modules must not import app code. Do not create micro-frontends or microservices for the MVP. Share only stable behavior with real consumers; similar-looking screens may have different workflows and should remain app-owned. Preserve idempotency, auth, device identity, audit/outbox, transactions, rollback and data ownership.

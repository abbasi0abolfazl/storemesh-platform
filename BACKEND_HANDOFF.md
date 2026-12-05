# Backend Handoff — for the frontend team

Scope: backend only (`apps/site-server`, `apps/cloud`, `packages/contracts`,
backend services in `infrastructure/docker-compose.yml`). No frontend code
(`apps/web`, `apps/terminal`, `apps/pda`, `apps/figma-make-ui`) was changed.
The frontend team wires their side against this note + the OpenAPI contracts.

## Base URLs (Docker Compose / local)

| Service | URL | Notes |
|---|---|---|
| IRAN site-server | `http://localhost:3000` | default site |
| DUBAI site-server | `http://localhost:3001` | same API, `SITE_CODE=DUBAI` |
| ROME site-server | `http://localhost:3002` | same API, `SITE_CODE=ROME` |
| Cloud aggregator | `http://localhost:4000` | reporting only, see below |

Each site is independent: a token issued by one site is rejected by another
(`BR-SITE-001`). Point the client at ONE site base URL per deployment.

## Health (no auth)

- `GET /health` → `{status:"ok", site}` — site-server and cloud
- `GET /ready` → `{status:"ready", site}` or `503 {status:"not_ready"}`
- `GET /metrics` → Prometheus text (site-server only)

## CORS

The site-server no longer sends `Access-Control-Allow-Origin: *`.
It reflects the request `Origin` only if it is in `CORS_ALLOWED_ORIGINS`
(comma-separated env). Default allowlist:

```
http://localhost:8080, http://localhost:8081, http://localhost:8082,
http://127.0.0.1:8080, http://127.0.0.1:8081, http://127.0.0.1:8082
```

Allowed methods: `GET, POST, PATCH, DELETE, OPTIONS`.
Allowed headers: `Content-Type, Idempotency-Key, Authorization, X-Request-Id`.
For any other origin (production HTTPS host, reverse-proxy port), the
deployment must set `CORS_ALLOWED_ORIGINS` on the site service — tell the
backend owner the exact origin(s) you ship from.

## Auth flow

1. `POST /api/auth/login` — body `{username, password, deviceId?}`
   → `200 {success:true, data:{token}}` or `401 {success:false, errorCode:"INVALID_CREDENTIALS"}`
2. `POST /api/auth/login-badge` — body `{badgeCode, pin, deviceId?}` → same shape.
   Badge+PIN now has the same lockout as password login: 5 failed attempts
   lock the account for 15 minutes.
3. Send the JWT on every other request: `Authorization: Bearer <token>`.
   Tokens are HS256, site-scoped, and expire after 8 hours. A malformed token
   now returns `401` (previously it could produce a `500`).
4. `POST /api/auth/password/change` `{currentPassword, newPassword}` (min 8 chars)
5. `POST /api/auth/sessions/:jti/revoke` — logout / revoke own session.

First admin is bootstrapped from env: `BOOTSTRAP_ADMIN_USER` (default `admin`)
+ `BOOTSTRAP_ADMIN_PASSWORD` (required in production). Demo accounts
(`admin`/`storemesh-demo`, `operator`/`operator-demo`) exist only outside
production and can be disabled with `ALLOW_DEMO_CREDENTIALS=false`.

## Request rules the client must follow

- **Mutations require an `Idempotency-Key` header** (unique per operation,
  max 128 chars). Retries with the same key are safe.
- Request bodies are capped at 2 MiB → `413 PAYLOAD_TOO_LARGE`.
- Success envelope: `{success:true, data:…}` for mutations, `{items:[…]}` for
  most list GETs. Error envelope: `{success:false, errorCode, message}`.
- Full, authoritative route list: `packages/contracts/openapi/storemesh.yaml`
  (site, ~162 routes) and `storemesh-cloud.yaml` (cloud, 8 routes). Contract
  parity is enforced by `packages/contracts` tests. Note: this repo state has
  **no `packages/site-api` / `packages/site-client`** — build the client from
  the OpenAPI contract; there is no published SDK package to import yet.

Main read endpoints (all need `inventory:read`, i.e. any operator role):
`GET /api/inventory`, `/api/containers`, `/api/packages`, `/api/cycles`,
`/api/shipments`, `/api/customers`, `/api/sales-orders`, `/api/tasks`,
`/api/deliveries`, `/api/consumables`, `/api/devices`, `/api/sessions`,
`/api/print-jobs`, `/api/reports/operations`, `/api/reports/sorting-loss`,
`/api/trace/search?code=…`, plus master data under `/api/master-data/…`.

## Cloud (not a browser API)

- Sites push events: `POST /api/events` with `X-Site-Code`, `X-Site-Key`
  (+ optional `X-Site-Key-Id: previous` during key rotation).
- Reporting reads need header `X-Cloud-Report-Key: <CLOUD_REPORT_KEY>`:
  `GET /api/summary`, `GET /api/events`, `GET /api/events/:id`,
  `GET /api/object-history/:entityType/:entityId`,
  `GET /api/events/export?format=csv|ndjson` (CSV cells are now
  formula-injection neutralised). Cloud request bodies are capped at 2 MiB.

## Required env vars (Compose, see `infrastructure/docker-compose.yml`)

`POSTGRES_PASSWORD`, `IRAN_AUTH_SECRET`, `DUBAI_AUTH_SECRET`,
`ROME_AUTH_SECRET`, `IRAN_SITE_KEY`, `DUBAI_SITE_KEY`, `ROME_SITE_KEY`,
`TRANSFER_MANIFEST_KEY` (≥32 chars), `CLOUD_REPORT_KEY`,
`BOOTSTRAP_ADMIN_PASSWORD`; optional: `BOOTSTRAP_ADMIN_USER`,
`CORS_ALLOWED_ORIGINS`, `TRUST_PROXY`, `DATA_FILE` (JSON-repo dev mode
instead of `DATABASE_URL`).

## What changed on the backend in this pass

- Compose build paths fixed to the real monorepo paths (`../apps/site-server`,
  `../apps/cloud`, and — compose-correctness only — `../apps/web|terminal|pda`);
  added the missing `cloud-backup` service for `cloud-db`.
- Site-server CORS allowlist (above) + `PATCH` added to allowed methods.
- Malformed-JWT `500` fixed; badge-login lockout added.
- Cloud: 2 MiB body cap; CSV formula-injection fix (`FR-121`).
- Root CI (`.github/workflows/ci.yml`) now exists and runs contracts,
  site-server and cloud tests against PostgreSQL 17, plus `docker compose config`.

## Not done / still open (backend)

- Execution verification is still pending: tests, server boot and
  `docker compose config` were **not run** in this pass (see the fix report);
  CI above is the place they will run first.
- IP rate-limiting on the login endpoints (audit P1) — only the account
  lockout was added; put rate limits at the reverse proxy or a follow-up.
- Duplicate migration numbers `053`–`056` and the `PostgresRepository` /
  `JsonRepository` field gaps from the audit (P1) are untouched.
- Cloud has no `/metrics` endpoint yet; Prometheus still scrapes sites only.

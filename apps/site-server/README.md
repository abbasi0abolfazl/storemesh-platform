# StoreMesh Site Server

Transactional backend deployed independently at every StoreMesh site.

Version 1 uses a modular monolith with a relational database, ACID transactions, idempotency keys, row-level locking, optimistic concurrency, audit records, and a transactional outbox.

Initial modules: identity, configuration, receiving, inventory, batches, production, quality, packaging, shipping, printing, tasks, sessions, audit, and outbox.

## Environment variables

- `ALLOW_DEMO_CREDENTIALS`: set to `false` to disable development demo accounts.
- `BOOTSTRAP_ADMIN_USER` / `BOOTSTRAP_ADMIN_PASSWORD`: required bootstrap credentials when demo accounts are disabled.
- `TRUST_PROXY`: defaults to `false`. Set to `true` only when the site server is behind a trusted reverse proxy that overwrites `X-Forwarded-For`; when disabled, audit IP addresses always come from the direct socket peer.
- `CORS_ALLOWED_ORIGINS`: comma-separated browser origins reflected in `Access-Control-Allow-Origin`. Defaults to the local client ports `http://localhost:8080`, `:8081`, `:8082` (and the `127.0.0.1` equivalents). Set this to the real client origins in production; `*` is never emitted.
- `AUTH_SECRET` / `AUTH_REQUIRED`: in production `AUTH_REQUIRED=true` is mandatory and `AUTH_SECRET` must be a non-default secret (see `authRequiredFromEnvironment`).

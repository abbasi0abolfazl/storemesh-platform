# Local single-site development

This environment is for synthetic local development only. It runs one Site Server and PostgreSQL 17 in Compose; it does not start Cloud or connect the prototype to the API. Existing authentication and RBAC remain enabled. The pre-existing multi-site Compose file is unchanged.

Prerequisites: Docker Engine and Compose, permission to use Docker without sudo, Node.js 22, pnpm and access to the required container images. Run from the repository root:

```bash
node scripts/dev.mjs setup
node scripts/dev.mjs start
node scripts/dev.mjs seed
```

`start` is the primary startup command after initial setup. Setup creates `infrastructure/local/.env.local` with unique generated development secrets, file mode 600. It never replaces an existing configuration; retain a secure copy with the database volume. The generated administrator username and password are in this ignored file. They bootstrap a new database; editing them later does not reset an existing user. Never commit or share the file. `STOREMESH_API_PORT` and `STOREMESH_SITE_CODE` can be set before first startup. Do not reuse production credentials.

The API is at `http://127.0.0.1:3000` by default. Frontends run independently on the host and should use that base URL or their own development proxy; authentication is required. Existing default CORS origins are localhost ports 8080–8082. This does not claim integration of any frontend.

```bash
node scripts/dev.mjs status
node scripts/dev.mjs logs
node scripts/dev.mjs restart
node scripts/dev.mjs stop
node scripts/dev.mjs test
bash scripts/validate-phase2.sh
```

Seed uses existing Backend reference data, registers one synthetic receiving scale and creates an initial basket only when no containers exist. Repeating it preserves existing records and credentials. It does not simulate physical hardware or establish a production workflow. The test command runs the isolated Phase 1 operational and regression suites. The Phase 2 command also creates its own isolated Compose project and retains its resources and logs under a unique `/tmp/storemesh-p2-*` directory.

The database is stored in the Compose named volume `storemesh-local_db_data`; stopping or restarting preserves it. PostgreSQL is not published to the host. If startup fails, inspect `node scripts/dev.mjs logs`; a failed migration prevents Site readiness. If the private configuration is lost while the volume exists, setup refuses to create replacement credentials: recover the original configuration rather than deleting the volume. There is no implicit reset or volume deletion. The legacy root launcher and legacy seed refer to obsolete paths and are not used by this workflow.

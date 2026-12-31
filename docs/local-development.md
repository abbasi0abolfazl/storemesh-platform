# Local single-site development

This environment is for synthetic local development only. It runs one Site Server and PostgreSQL 17 in Compose; it does not start Cloud; the single official React Frontend connects to this Site Backend for development, testing and evaluation with isolated synthetic data. No separate preview runtime is required or permitted in the target product. Existing authentication and RBAC remain enabled. The pre-existing multi-site Compose file is unchanged.

Prerequisites: Docker Engine and Compose, permission to use Docker without sudo, Node.js 22, pnpm and access to the required container images. Run from the repository root:

```bash
node scripts/dev.mjs setup
node scripts/dev.mjs start
node scripts/dev.mjs seed
```

`start` is the primary startup command after initial setup. Setup creates `infrastructure/local/.env.local` with unique generated development secrets, file mode 600. It never replaces an existing configuration; retain a secure copy with the database volume. The generated administrator username and password are in this ignored file. They bootstrap a new database; editing them later does not reset an existing user. Never commit or share the file. `STOREMESH_API_PORT` and `STOREMESH_SITE_CODE` can be set before first startup. Do not reuse production credentials.

The API is at `http://127.0.0.1:3000` by default. For quick isolated local agent/review runs (strictly non-production, using a temporary `DATA_FILE` outside the repository so the Compose volume is untouched), agents follow the local convention `BOOTSTRAP_ADMIN_USER=admin` and `BOOTSTRAP_ADMIN_PASSWORD=demo` (never permitted in staging or production). To launch the three independently structured operational React services (Web, Terminal, PDA), each with its own same-origin `/api/` proxy to the shared Site API:

```bash
node launcher.mjs
```

- **Direct device URLs:** Web `http://localhost:8080/`, Terminal `http://localhost:8081/`, PDA `http://localhost:8082/`
- `launcher.mjs` requires the existing ready Site Server on `SITE_PORT` (or `STOREMESH_API_PORT`, default 3000) and starts no Backend or Cloud process. Use `--client=web|terminal|pda` to run a single frontend; the default runs all three. No Hub or preview runtime. Browser state is origin-scoped; preserve any pending queues at the old origin before switching.

```bash
node scripts/dev.mjs status
node scripts/dev.mjs logs
node scripts/dev.mjs restart
node scripts/dev.mjs stop
node scripts/dev.mjs test
bash scripts/validate-phase2.sh
```

Seed uses existing Backend reference data, registers one synthetic receiving scale and creates an initial basket only when no containers exist. Repeating it preserves existing records and credentials. It does not simulate physical hardware or establish a production workflow. The test command runs the isolated Phase 1 operational and regression suites. The Phase 2 command also creates its own isolated Compose project and retains its resources and logs under a unique `/tmp/storemesh-p2-*` directory.

The database is stored in the Compose named volume `storemesh-local_db_data`; stopping or restarting preserves it. PostgreSQL is not published to the host. If startup fails, inspect `node scripts/dev.mjs logs`; a failed migration prevents Site readiness. If the private configuration is lost while the volume exists, setup refuses to create replacement credentials: recover the original configuration rather than deleting the volume. There is no implicit reset or volume deletion. The old scripts/start-all.sh and scripts/seed-data.sh refer to obsolete paths and are not used by this workflow. The official launcher is launcher.mjs.

## Database lifecycle

With the local Compose services running, inspect identity, PostgreSQL version, size and full-filename migration status, or apply pending migrations using the existing runner:

```bash
node scripts/dev.mjs db-status
node scripts/dev.mjs migration-status
node scripts/dev.mjs migrate
node scripts/dev.mjs backup
node scripts/dev.mjs backup-verify /absolute/path/to/backup.dump
node scripts/dev.mjs restore /absolute/path/to/backup.dump
```

Backups default to `~/.local/share/storemesh/backups` (override `STOREMESH_BACKUP_DIR` with an absolute path outside the repository). Each has a private metadata sidecar and SHA-256 checksum. Protect both files as sensitive; the checksum detects accidental changes but does not authenticate their origin. No automatic retention deletion is performed. Restore creates a uniquely named database in the same local PostgreSQL instance and does not overwrite the source; it is retained for review. The command checks archive and migration state; `scripts/validate-phase3.sh` additionally checks operational data and an isolated authenticated Site read. The restored database is logically isolated, not a separate PostgreSQL server.

There is no destructive reset command. In-place recovery or deletion of an existing volume requires separate authorization and an independently verified backup. New migrations must have a unique number above 080, preserve historical files, and use the existing full-filename tracking and contract-first rules. Historical checksum tracking is not available. These tools are for local development and are not a production disaster-recovery procedure.

Only restore backups from a trusted source: a logical PostgreSQL archive can contain SQL executed during restoration. SHA-256 integrity verification is not a signature and does not establish trust.

Phase 3 was accepted by the owner for local single-site development only. The validation evidence and remaining limits are recorded in [status](status.md); this acceptance does not authorize Phase 4 or production recovery.

# Step 4 Design Spec: Exceptional Batch Overrides & UI Modularization (Phases 2–3)

**Branch:** `feat/ui-modularization`  
**Date:** 2026-12-07  
**Status:** Approved via `/grill-me`

## 1. Goals
1. **Exceptional Manual Overrides (`تغییر دستی مبدا / مسیر / مقصد در شرایط استثنایی`)**:
   - Allow authorized users to override a batch's **origin** (`supplier`, `rootBatchCode`, `originNote`), **route / workflow stage** (`targetStatus`, `targetZone`), and/or **destination** (`destination`) before packaging (`CONSUMED`/`PACKAGED` excluded).
   - Provide full **Admin/Manager configurability** in `EXCEPTIONAL_OVERRIDES` configuration scope:
     - `allowedRoles`: roles allowed to submit/execute exceptional overrides (default `['ADMIN', 'MANAGER', 'SUPERVISOR']`).
     - `requireTwoStepApproval`: toggle two-step approval (`PENDING -> APPROVED` via `/api/overrides/:id/resolve`) vs immediate execution (default `false`).
     - `approvalRoles`: roles permitted to approve/reject two-step override requests (default `['ADMIN', 'MANAGER']`).
     - `requireReason`: toggle mandatory vs optional text reason (default `false`).
     - `raiseExceptionAlert`: toggle whether an operational exception (`EXCEPTIONAL_BATCH_OVERRIDE`, `nonBlocking: true`) is created (default `false`).
     - `includeInAlertReport`: toggle whether the event appears in the special Exceptional Overrides Alert Report feed (default `true`; immutable `audit_events` entry is always persisted per system audit invariants).
   - Introduce built-in `SUPERVISOR` role in `BUILTIN_ROLES` so shift supervisors have out-of-the-box permissions without requiring custom role creation first.

2. **UI Modularization Phases 2–3 (`packages/ui-core`, `apps/web`, `apps/terminal`)**:
   - Replace every native blocking browser `prompt()` and `confirm()` call across `apps/web/app.js` and `apps/terminal/terminal-ui.js` with an accessible RTL `<dialog>` modal helper (`packages/ui-core/dialog.js`).
   - Add a reusable searchable entity picker (`packages/ui-core/entity-select.js`) to filter long dropdown lists (`suppliers`, `batches`, `zones`, etc.) in both Web and Terminal.
   - Add shared operational helpers (`packages/ui-core/operations.js`) for exceptional override payloads, role policy evaluation, scanner normalization, post-confirm edits, and QC/reprint preparation.
   - Sync shared modules via `scripts/sync-ui-core.mjs` without altering existing Nginx `Dockerfile`s or modifying `apps/pda`.

## 2. Backend & Database Changes
- **OpenAPI (`packages/contracts/openapi/storemesh.yaml`):**
  - `POST /api/batches/{batchId}/exceptional-override`
  - `GET /api/reports/exceptional-overrides`
- **Migration (`apps/site-server/migrations/083_step4_exceptional_overrides_and_supervisor.sql`):**
  - `batches`: `exceptional_overrides jsonb NOT NULL DEFAULT '[]'::jsonb`, `origin_override jsonb`.
  - `manager_overrides`: `payload jsonb`, `requested_roles jsonb NOT NULL DEFAULT '[]'::jsonb`, `include_in_alert_report boolean NOT NULL DEFAULT true`, `raise_exception_alert boolean NOT NULL DEFAULT false`.
- **Persistence (`apps/site-server/src/postgres-repository.js`):**
  - Map the new columns in `load()` and `save()` identically to JSON repository state.

## 3. Verification Criteria
- `packages/contracts`: `route-parity.mjs` passes with zero missing/unmatched routes.
- `packages/ui-core`: all unit tests pass (`dialog.js`, `entity-select.js`, `operations.js`, existing helpers).
- `node scripts/sync-ui-core.mjs --check`: reports synced.
- `apps/site-server`: full non-PG suite passes with 0 failures (`pgOnly` clearly reported if `DATABASE_URL` is unset).
- `apps/web` & `apps/terminal`: zero remaining `prompt(` / `confirm(` calls in production JS files, all active tests pass.

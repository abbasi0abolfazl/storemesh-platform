# Step 4 Implementation Plan: Exceptional Overrides & UI Modularization Phases 2–3

1. **Contracts & Migration**
   - Add `POST /api/batches/{batchId}/exceptional-override` and `GET /api/reports/exceptional-overrides` to `packages/contracts/openapi/storemesh.yaml`.
   - Create `apps/site-server/migrations/083_step4_exceptional_overrides_and_supervisor.sql`.
   - Verify `node scripts/route-parity.mjs` fails before route implementation (TDD baseline).

2. **Backend Domain, Auth, Persistence & HTTP Routes**
   - Add `SUPERVISOR` to `BUILTIN_ROLES` in `apps/site-server/src/auth.js`.
   - Add `EXCEPTIONAL_OVERRIDES` to `CONFIGURATION_SCOPES` and `CONFIGURATION_SCHEMAS` in `apps/site-server/src/domain.js`.
   - Implement `exceptionalOverridePolicy()`, `applyExceptionalBatchOverride()`, `applyExceptionalOverrideEffect()`, `listExceptionalOverrides()`, and hook `resolveOverride()` when approving `EXCEPTIONAL_BATCH_OVERRIDE` pending requests.
   - Update `PostgresRepository.load()` and `save()` in `apps/site-server/src/postgres-repository.js` for Step 4 columns.
   - Wire `POST /api/batches/:id/exceptional-override` (enforcing configured `allowedRoles` / `ADMIN` + session/audit context) and `GET /api/reports/exceptional-overrides` in `apps/site-server/src/server.js`.
   - Write comprehensive tests in `apps/site-server/test/step4-exceptional-overrides.test.js`.

3. **Shared `packages/ui-core` Modules**
   - Create `packages/ui-core/dialog.js` (`openConfirmDialog`, `openPromptDialog`, `openFormDialog`, `openNoticeDialog`).
   - Create `packages/ui-core/entity-select.js` (`enhanceEntitySelect`, `filterSelectOptions`).
   - Create `packages/ui-core/operations.js` (shared override stage/destination catalogs, policy role check, post-confirm & override payload builders, reprint/QC helpers).
   - Add clean RTL modal and entity-select filter styles to `packages/ui-core/tokens.css`.
   - Register new sync pairs in `scripts/sync-ui-core.mjs` and run `node scripts/sync-ui-core.mjs`.
   - Extend `packages/ui-core/test/ui-core.test.js` with tests for dialog, entity-select, and operations.

4. **Web & Terminal UI Integration**
   - Update `apps/web/app.js`: replace all native `prompt()`/`confirm()` with `ui-core-dialog.js`, add `enhanceEntitySelect`, add Exceptional Batch Override modal & trigger button, add Manager/Admin `EXCEPTIONAL_OVERRIDES` policy form & alert report view.
   - Update `apps/web/test/ui-contract.test.js` and `apps/web/test/label-designer-device-routing-ui.test.js` for modal usage, plus add `apps/web/test/step4-ui-modularization.test.js`.
   - Update `apps/terminal/terminal-ui.js` and `apps/terminal/src/browser-runtime.js` (and `index.html` if needed): replace native `prompt()` calls with `src/ui-core-dialog.js`, enable `SUPERVISOR` role and Exceptional Override action, attach `src/ui-core-select.js` to catalog/supplier selects.
   - Add `apps/terminal/test/step4-terminal-modal-override.test.js`.

5. **Verification & Commit**
   - Run `packages/ui-core`, `packages/contracts`, `apps/site-server`, `apps/web`, `apps/terminal` test suites and `sync-ui-core.mjs --check`.
   - Commit clean atomic Step 4 commit on `feat/ui-modularization`.

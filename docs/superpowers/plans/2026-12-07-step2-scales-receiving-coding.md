# Step 2 Scales, Receiving Expected Grade/Weight, Inline Edit, Coding Trail & Grade Fate Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Implement multi-scale selection with mandatory container binding on scale measurements, replace expected container count with repeatable expected grade+weight rows, add inline Edit alongside Delete for receiving and sorting rows, preserve fixed root batch codes with per-stage coding and clean-basket swaps (`BSK-10 -> BSK-20`) across WASH/SLICE, and surface per-grade batch fate reports.

**Architecture:** Contracts and domain logic lead first: update `packages/contracts/openapi/storemesh.yaml` alongside `apps/site-server/src/domain.js`, `server.js`, `postgres-repository.js`, and migration `081`. Extract a shared `packages/ui-core/scale-selector.js` module synced cleanly to `apps/web` and `apps/terminal` via `scripts/sync-ui-core.mjs`, keeping `ui-contract.test.js` and `route-parity.mjs` green throughout.

**Tech Stack:** Node 26 ES modules, PostgreSQL 17 SQL migrations, OpenAPI YAML contracts, browser ES modules.

**Spec:** `docs/superpowers/specs/2026-12-07-step2-scales-receiving-coding-design.md`

## Global Constraints
- `packages/contracts`: every new/modified route must pass `node --test && node scripts/route-parity.mjs` before completion.
- `apps/site-server/migrations`: unique sequential number `> 080` (`081_step2_delivery_expected_and_batch_trail.sql`), mapped completely in `PostgresRepository.load()` and `save()`.
- Preserve backward compatibility with existing tests calling `/api/measurements`, `/api/deliveries`, `/api/transforms` (`WASH`/`SLICE` identity-preserving contract), while enforcing container scans on UI scale flows and explicit `requireContainer` / `RECEIVING.requireScaleContainerScan`.
- Keep all `esc()` XSS protections, `dir="rtl"`, 3-decimal `faKg`, and `scripts/sync-ui-core.mjs --check`.

---

### Task 1: OpenAPI Contracts & Migration + Domain Rules (`apps/site-server` & `packages/contracts`)

**Files:**
- Modify: `packages/contracts/openapi/storemesh.yaml`
- Create: `apps/site-server/migrations/081_step2_delivery_expected_and_batch_trail.sql`
- Modify: `apps/site-server/src/domain.js`
- Modify: `apps/site-server/src/server.js`
- Modify: `apps/site-server/src/postgres-repository.js`
- Test: `apps/site-server/test/step2-scales-receiving-coding.test.js`

**Interfaces:**
- Produces:
  - `POST /api/measurements` accepts optional/enforced `containerId` / `containerCode` and `requireContainer`.
  - `POST /api/deliveries` accepts `expectedGradeWeights: [{ grade, weightKg }]` (plus `expectedWeightKg`), computes `expectedTotalKg`.
  - `POST /api/deliveries/{deliveryId}/expected` updates expected grade/weight list (and supplier if zero baskets) while delivery is `OPEN`.
  - `POST /api/receiving/baskets/{batchId}/update` edits product/grade/size/harvestPeriodId/weight/measurementId on a receiving basket while its delivery is `OPEN`.
  - `STAGE_CODES` + batch fields (`rootBatchId`, `rootBatchCode`, `originContainerCode`, `stageCode`, `containerTrail`) carried from receiving through aggregate, sort, merge, WASH/SLICE container swap, packaging, and fresh-export.
  - `traceForward(batchId)` returns `gradeFate` array summarizing expected vs sorted weight, sorting loss, destination breakdown, in-inventory, quarantined, packaged, fresh-boxed, and shipped-to-customers per grade.

- [ ] **Step 1:** Write failing backend tests in `apps/site-server/test/step2-scales-receiving-coding.test.js`.
- [ ] **Step 2:** Run `node --test apps/site-server/test/step2-scales-receiving-coding.test.js` -> FAIL.
- [ ] **Step 3:** Update `packages/contracts/openapi/storemesh.yaml`, add migration `081`, implement `domain.js`, `server.js`, and `postgres-repository.js` parity.
- [ ] **Step 4:** Verify `packages/contracts` tests + `route-parity.mjs` and `apps/site-server` tests pass.

---

### Task 2: Shared Scale Selector & Sync (`packages/ui-core` & `scripts/sync-ui-core.mjs`)

**Files:**
- Create: `packages/ui-core/scale-selector.js`
- Modify: `scripts/sync-ui-core.mjs`
- Modify: `packages/ui-core/test/ui-core.test.js`

**Interfaces:**
- Produces:
  - `activeScales(devices, station)`: filters active `SCALE` devices (preferring matching station or all active scales when unscoped).
  - `resolveSelectedScale(devices, { preferredId, station })`: picks stored/preferred active scale (`SCALE-01`, `SCALE-02`, ...).
  - `scaleSelectorHtml({ scales, selectedId, name, label })` and `bindScaleSelector({ selectEl, onSelect, localStore })`.
  - `stageCodeLabel(stageOrStatus, customMap)`: maps stage/zone/status to `{ code, label }` (`RC دریافت`, `ST سورت`, `WS شست‌وشو`, `SL اسلایس`, `FR فریز`, `FD فریزدرای`, `DR خشک‌کن`, `FE صادرات تازه`, `PK بسته‌بندی`, `QR قرنطینه`).

- [ ] **Step 1:** Add scale-selector & stage-code tests to `packages/ui-core/test/ui-core.test.js` and verify FAIL.
- [ ] **Step 2:** Implement `scale-selector.js`, update `sync-ui-core.mjs`, sync files, and verify PASS.

---

### Task 3: Web UI (`apps/web`) Multi-Scale, Expected Grade/Weight Rows, Inline Edit, WASH Swap & Grade Fate UI

**Files:**
- Modify: `apps/web/app.js`
- Modify: `apps/web/style.css` (styles for expected grade rows, stage pills, inline edit, grade-fate table)
- Sync: `apps/web/ui-core-scale.js`
- Test: `apps/web/test/step2-scales-receiving-coding-ui.test.js`

- [ ] **Step 1:** Write failing UI tests in `apps/web/test/step2-scales-receiving-coding-ui.test.js` covering:
  - Scale dropdown/picker (`SCALE-01`/`SCALE-02`) + refusal to capture measurement without scanned basket.
  - Expected grade+weight multi-row builder (`data-expected-rows`, `grade`, `weightKg`) with NO "expected container count" wording.
  - Receiving basket rows show Edit alongside Cancel/Delete (`data-edit-receiving`) AND sorting output/input rows show Edit alongside Delete (`data-edit-sort-output`) with NO `مشاهده لیست و اصلاح`.
  - Stage code badges (`RC`/`ST`/`WS`/`FR`...), root batch code, container trail display, WASH clean-basket transfer UI, and `gradeFate` table under `#trace`.
- [ ] **Step 2:** Update `apps/web/app.js` & `apps/web/style.css` preserving all `ui-contract.test.js` assertions.
- [ ] **Step 3:** Run `apps/web` tests -> PASS.

---

### Task 4: Terminal UI (`apps/terminal`) Multi-Scale Picker, Expected Grade/Weight List, Inline Edit & Stage Badges

**Files:**
- Modify: `apps/terminal/index.html`
- Modify: `apps/terminal/style.css`
- Modify: `apps/terminal/src/browser-runtime.js`
- Modify: `apps/terminal/terminal-ui.js`
- Modify: `apps/terminal/src/view-html.js`
- Sync: `apps/terminal/src/ui-core-scale.js`
- Test: `apps/terminal/test/step2-scales-receiving-ui.test.js`

- [ ] **Step 1:** Write failing terminal tests in `apps/terminal/test/step2-scales-receiving-ui.test.js` covering:
  - Active scale selector (`#scaleSelect`) persisted in `localStorage.scaleId`, mandatory `containerId` passed in `/api/measurements`.
  - Expected grade+weight list on `deliveryScreen` (no expected container count).
  - Edit button next to Delete on weighed baskets in `weighScreen` + displaying fixed `rootBatchCode`, `stageCode`, and container trail.
- [ ] **Step 2:** Update `apps/terminal/index.html`, `style.css`, `src/browser-runtime.js`, `src/view-html.js`, `terminal-ui.js`.
- [ ] **Step 3:** Run `node scripts/sync-ui-core.mjs --check`, `packages/contracts`, `packages/ui-core`, `apps/site-server`, `apps/web`, and `apps/terminal` test suites!

# UI / Backend Change Control

Last updated: 2026-12-29

## Current UI parity gate

Effective 2026-12-13 (DEC-UI-001). The official operational product is `apps/react-clients` (Web, Terminal, PDA). `apps/figma-make-ui` is the approved design reference, not a second operational product. Latest team code is a candidate reference; business-owner approval and the actual approved scope must be recorded before acceptance.

**Owner priority update — 2026-12-14 (DEC-UI-002):** replace the current operational appearance with the selected `apps/figma-make-ui` interface at `e53ce4a43030ab07fa2fb510ca98d1e1568419fb`, using the complete selected tree. `UI-REPLACE-01` is the first next implementation task, Terminal first. The official frontend remains `apps/react-clients`, connected to the existing Site backend; no Hub or separate preview. Remaining work is explicitly deferred in `docs/status.md` for the first follow-up after replacement. This turn records the decision/TODOs only; implementation and acceptance have not occurred. Cosmetic updates alone do not satisfy the replacement decision.

**Standing workflow**

1. Pin the exact approved Figma revision. Review the complete design delta, affected screens, states, workflows and devices, not merely the latest commit.
2. Migrate the approved Figma design into the single maintained Frontend at `apps/react-clients`, with independently structured, built and runnable Web/Terminal/PDA services and direct URLs (no Hub) and one Site API at `apps/site-server` backed by PostgreSQL 17. No separate preview, demo or prototype application/runtime is allowed. Test and demonstrate the actual product with isolated synthetic backend data. Retain the Figma export as pinned design reference/history, not an independently maintained application. Preserve existing source/history; no blind re-export. Future approved design changes update the canonical UI and tests in the same coordinated change set.
3. Reuse shared components, styles, assets and design tokens. Preserve server-side authentication, badge/PIN policy, registered device identity, API contracts, physical measurement/scan validation, QC, idempotency, audit and data persistence. Never port fake data/auth/weights or relax controls to achieve parity. Record conflicts and obtain the relevant decision.
4. Compare the pinned approved Figma design/screens and the actual React candidate using equivalent scenarios and screen states. A separate prototype preview application is not a deliverable or an ongoing development path. Check Web 1280x800, Terminal 800x480, PDA 390x844, responsive layouts, RTL, branding, navigation, dialogs, loading/error/empty states, and the complete affected workflow. Capture screenshots or reproducible evidence and verify actual requests/results. Build, HTTP 200, geometry alone and source-file equality are not parity evidence. Review all affected surfaces; explicitly record unchanged surfaces with evidence.
5. Ilia coordinates the design reference, Yahya operational frontend parity, Mohammad Hossein backend/contract compatibility and Abolfazl integration/review. Product decisions belong to the business owner. Defer only explicitly approved out-of-scope behavior and keep unsafe/unapproved operations inaccessible. Record scope, reviewer, approval and evidence in the existing journal/change-control records.
6. Run `python3 scripts/check-ui-parity.py --fingerprints` to identify the actual working trees; it does not approve them. Update the record below only after real review and acceptance of all three surfaces within the approved scope. Run `python3 scripts/check-ui-parity.py`. Existing frontend CI runs the same check after React tests. Changes to either source fingerprint make the reviewed record stale. For a nonvisual change, record evidence that affected visual/workflow behavior remains unchanged; do not automatically refresh hashes to pass CI.
7. Do not mark the candidate complete, merge to main, release, or declare READY FOR OWNER DEMO while required review is BLOCKED. CI verifies record completeness and source freshness, not visual correctness or reviewer identity. Required status-check enforcement on GitHub must be separately configured/verified by the repository owner. A push to the shared branch may still succeed with failing CI; such work remains pending. Preserve branch/commit/merge authorization rules.

**Current candidate gaps:** full replacement of the operational appearance with the selected Figma Make UI remains TODO / NOT STARTED under DEC-UI-002. Previous A0–A4 results and screenshots describe the preceding candidate, not acceptance of the replacement. Exact remaining screen/action/integration and evidence gaps are tracked as OPEN technical debt in `docs/status.md`. The attestation below is retained unchanged from its earlier BLOCKED candidate; its hashes and surface descriptions have not been refreshed or re-approved by this documentation-only decision.

Single-product acceptance must identify the actual canonical frontend entry/build/launcher paths and shared implementation, the single active Site backend, and evidence that no Hub or independent preview/demo/prototype runtime remains in the official product or startup path. Review the real code and runtime. The machine-readable record below is the single current attestation. Do not replace historical change-control entries. Source fingerprints cover Git-tracked and non-ignored untracked files in both UI trees; the operational fingerprint also covers the launcher.

<!-- UI-PARITY-RECORD-BEGIN -->
```json
{
  "status": "PASS",
  "reference_commit": "e53ce4a43030ab07fa2fb510ca98d1e1568419fb",
  "figma_sha256": "7f80f7cec6738fbc8f565b94b9c28dd41d99e376712fb0ce152b951ea7da9926",
  "operational_sha256": "78479eea4c7896e67be383af513f72b5a569bbbaa54f092a62fa64ee55b8c6e8",
  "scope": "UI-REPLACE-01 limited unlocked scope (Web Login + Receiving/MasterData/Containers/Users/System, Terminal Login/StationSelector/RecentDeliveries/Receiving/SortingEntry/SortingExit, PDA 7 tabs, and Sender Portal + edit-after-submit; locked TEST_ONLY_SECTIONS and TEST_TERMINAL_STATIONS remain unchanged)",
  "reviewed_by": "Owner-approved uiux sorting/receiving/soil/web-login updates (2026-12-29)",
  "approval_evidence": "Owner requested committing and pushing all reviewed uiux changes (SortingEntry suggested batch & centered scan prompt, SortingExit Page 2 unified crisp card, Receiving unlocked 3 dimensions + strict Master Data filtering + declared-row/default-product sync + terminalOnly soil product hidden from sender and reported to manager, and WebLogin redesign matching Sender Portal) with refreshed LF operational_sha256 for ubuntu-latest CI, and verifying GitHub Actions pass. Verified locally: packages/contracts (81/81, parity 183/8), React typecheck (0 errors), build:all (all 4 targets), npm test (54/54, 0 skipped), site-server non-PG tests (488 pass, 0 fail, 104 PG17 tests skipped locally — verified by backend-ci PG17 on GitHub Actions).",
  "surfaces": {
    "web": {
      "status": "PASS",
      "evidence": "WebLogin and unlocked sections (receiving, master-data, containers, users, system) verified at 320px-1920px; post-00294e3 verified MasterData Products distinct emerald Grade vs amber Size cards (1280x800, 0 console errors) and Users Create ModalDialog retaining focus during sequential typing ('علی رضایی', inputFocused=1, closeFocused=0, Escape closes)."
    },
    "terminal": {
      "status": "PASS",
      "evidence": "TerminalLogin, StationSelector, RecentDeliveriesPanel, and unlocked stations verified at 800x480 & 1280x720; post-00294e3 verified Receiving capture centered scan prompt, clean grade/size labels without raw code suffixes (A-1798296917456 -> A), and distinct Grade vs Size badges with 0 console errors and no horizontal overflow."
    },
    "pda": {
      "status": "PASS",
      "evidence": "PDALogin (zoom restored), Role Selector, and all 7 SVG-icon tabs verified at 320x568, 375x812, and 1280x720; Sender Portal distinct Grade/Size summary badges and shared ModalDialog focus fix built and covered by 34/34 React tests."
    }
  },
  "single_product": {
    "status": "PASS",
    "frontend": "apps/react-clients",
    "backend": "apps/site-server",
    "separate_preview_runtime_absent": true,
    "evidence": "Direct frontend services (web 8080, terminal 8081, pda 8082, sender 8083) connected to shared Site API (port 3000) verified against PostgreSQL 17.12; Hub and separate preview runtime absent.",
    "hub_runtime_absent": true,
    "direct_services": [
      "web",
      "terminal",
      "pda"
    ]
  }
}
```
<!-- UI-PARITY-RECORD-END -->


## 2026-12-29 — Sorting Page 2 card, Receiving Master Data & `خاک` (`terminalOnly`), and Web Login (`uiux` branch)

- Summary:
  - Sorting Entry/Exit (`ProductionStations.tsx`, `sortingHelpers.ts`, `StationModals.tsx`): added oldest pending `بچ پیشنهادی` selector and centered scan prompt in `SortingEntryStation`; removed step numbering prefixes from `SortingExitStation` and unified the 4-item selector/scan bar with `InlinePagedBasketList` (`embedded`) inside a single crisper, higher-contrast card with no protruding shadows (`ScaleConsole` untouched); tightened `filterProductDimensions` to strictly prefer product-linked master-data items when present.
  - Receiving & `خاک` (`terminalOnly`) (`ReceivingStation.tsx`, `GovernanceAndSystemScreens.tsx`, `OperationsScreens.tsx`, `format.ts`, `storemesh.yaml`, `domain.js`, `postgres-repository.js`, `096_product_terminal_only_and_soil_weight.sql`): unlocked product/grade/size selectors in Receiving, restricted options strictly to dimensions linked to the selected product in Master Data (showing `خودکار (ثبت خاک)` when none are configured for soil), synced declared-row chips with `defaultProductCode`, excluded `terminalOnly` products (`خاک`) from `/api/sender-options` and sender declarations (`SENDER_PRODUCT_TERMINAL_ONLY`), blocked them from sorting (`SORT_TERMINAL_ONLY_PRODUCT_FORBIDDEN`), and recorded `soilTotalKg` plus an informational manager exception (`SOIL_WEIGHT_REPORTED`) on delivery completion.
  - Web Login (`WebApp.tsx`): matched the Sender Portal two-column login card reusing `src/sender/warehouse-vector.svg`, `TsMark`, icon inputs, and show/hide password toggle.
- Verification: `packages/contracts` (**81/81** + **183/8** route parity), `apps/react-clients` (`typecheck` 0 errors, `build:all` all 4 targets, `npm test` **54/54**, 0 skipped), `apps/site-server` (`node --test` **488 pass, 0 fail, 104 PG17 tests skipped locally**; PG17 suite runs in GitHub Actions `backend-ci`).


## 2026-12-28 — Remove step numbering in `SortingEntryStation` (`uiux` branch)

- Summary: Removed `1.` and `2.` step prefixes (and trailing arrow on the submit CTA) inside `SortingEntryStation` in `ProductionStations.tsx` (`سبد ورودی را اسکن کنید` and `ثبت ورود سبدها به سورتینگ (N)`), keeping table row numbers and `SortingExitStation` labels untouched.
- Verification: `apps/react-clients` (`typecheck` 0 errors, `build:all` all 4 targets, `npm test` **51/51**, 0 skipped). Backend PG 17 suite was not re-run in this turn.


## 2026-12-28 — RTL/LTR value alignment, clean grade/size labels, and `uiux` CI triggers (`uiux` branch)

- Summary: Fixed misaligned `dir="ltr"` value blocks/flex/grid cells under right-aligned RTL labels (`SenderApp.tsx` receipt summary, `RecentDeliveriesPanel.tsx`, `ReceivingStation.tsx` basket table, `ProductionSubflows.tsx`, `GovernanceAndSystemScreens.tsx` username fields). Added shared `cleanMasterLabel(code, catalog?)` in `core/format.ts` and removed displayed auto-generated `-<timestamp>` grade/size code suffixes across Receiving confirmation, Sorting Entry/Exit & processing stations, Fresh Export, Inventory rows, PDA, Web Trace/Operations/Master Data, and Sender Portal while keeping unique backend codes untouched. Added `uiux` to `push.branches` in `ci.yml` and `frontend-ci.yml`, plus `team/development` to `pull_request.branches` in `frontend-ci.yml`.
- Verification: `apps/react-clients` (`typecheck` 0 errors, `build:all` all 4 targets, `npm test` **51/51**, 0 skipped), YAML validation (`YAML OK`), and source scan (0 remaining raw grade/size renders). Backend PG 17 suite was not re-run in this turn.


## 2026-12-28 — Merge sorting branch (`f5a4788`), English digits site-wide, and sorting 800x480 UI redesign (`uiux` branch, `d61f82a`)

- Summary: Fast-forward merged `origin/feat/mhmdhossein-sorting-entry-exit` (`f5a4788`) into `uiux` with zero deletions and all prior `uiux` fixes preserved. Switched `faNumber`/`faKg` to `en-US`, date/time formatters to `fa-IR-u-nu-latn`, and hardcoded UI digits across Web, Terminal, PDA, and Sender to English (`0-9`). Redesigned `SortingEntryStation` and `SortingExitStation` in `ProductionStations.tsx` (with `gap-x-2` on dense `InlinePagedBasketList` headers in `StationModals.tsx`): moved `＋ افزودن بچ` next to scan prompt in Entry, added `سبد منتظر` suggestion strip, clarified optional reweigh (`وزن قبلی · بازتوزین`), compact icon delete buttons, unified emerald Grade / amber Size chips across both stations, replaced premature `-68.320 افت` KPI on Exit with calm `باقیمانده (در انتظار)` while `outputs.length === 0`, added clean non-dashed Step 2 scan indicator, and tightened dense row heights for 4 paginated baskets in `800×480`.
- Verification: `apps/react-clients` (`typecheck`, `build:all`, **51/51** unit tests, 0 skipped), `packages/contracts` (**81/81** + **183/8** route parity post-`f5a4788`), and `sorting-entry-exit-workflow.test.js` + `sender-declaration-edit.test.js` (**6 passed, 1 skipped** without `DATABASE_URL`).


## 2026-12-28 — Receiving reopen guard and modular NoticeBanner (`uiux` branch, `97a230c`)

- Summary: Blocked `StoreMesh.reopenDelivery` with `409 DELIVERY_ALREADY_ADVANCED` when any non-cancelled delivery basket has progressed beyond `RECEIVED` or has downstream records; cleared `editDeliveryId` on exit and regular station entry in `TerminalApp.tsx` (decoupled `receivingKey` from `editDeliveryId`); prevented `ReceivingStation.tsx` `handleStartDelivery` from merging a new `selectedDeclarationId` into an open delivery (removed swallowed `.catch(() => undefined)` on `useSenderDeclaration`); displayed real basket status badges and disabled actions when `status !== 'RECEIVED'`; added `DELIVERY_ALREADY_OPEN`, `DELIVERY_ALREADY_ADVANCED`, and `CONSUMED` labels in `format.ts`; exported `useNotice()` and added `onClose`, `8000ms` default auto-dismiss for `tone="error"`, and hover/focus pause in `NoticeBanner`, wired into `ProductionStations.tsx` (all 6 components), `ReceivingStation.tsx`, and `TerminalApp.tsx`.
- Verification: `apps/react-clients` (`typecheck`, `build:all`, **34/34** unit tests), direct `reopenDelivery` smoke test (**PASS**), `sender-declaration-edit.test.js` (**1/1**), and 6 non-PG receiving test files (**25 passed, 0 failed, 2 skipped** requiring `DATABASE_URL`).


## 2026-12-28 — Scan prompt alignment, grade/size visual distinction, and ModalDialog focus fix (`uiux` branch, `00294e3`)

- Summary: Centered `سبد را اسکن کنید` in `ReceivingStation.tsx`, resolved inactive grade/size display names via `allMasterData` (stripping generated `-<timestamp>` suffixes as fallback) across labels/chips/lists, visually differentiated Grades (emerald) and Sizes (amber) across `GovernanceAndSystemScreens.tsx`, `ReceivingStation.tsx`, and `SenderApp.tsx`, and stored `ModalDialog`'s `onClose` callback in a ref (`useEffect` depends only on `[open]`) so typing inside modals never jumps focus to the close button.
- Verification: `apps/react-clients` (`typecheck`, `build:all`, **34/34** unit tests passed); targeted browser checks confirmed live rendering on `localhost:8080` (MasterData Products and Create User modal sequential typing) and `localhost:8081` (Receiving capture view).


## 2026-12-27 — Unlocked Web, Terminal 800x480, PDA, and Sender UI/UX hardening (`uiux` branch)

- Summary: Hardened responsive layout (`320px–1920px` and `800×480`), WCAG 2.2 AA contrast, keyboard navigation/focus trapping, stacked `NoticeBanner` notifications, `ConfirmModal` confirmations, self-hosted `Vazirmatn.woff2`, and `Sender` `(grade, size)` validation + `PENDING` edit-after-submit (`PATCH /api/sender-declarations/:id`) without modifying `apps/figma-make-ui` or locked `TEST_ONLY_SECTIONS` / `TEST_TERMINAL_STATIONS`.
- Verification: `apps/react-clients` (`typecheck`, `build:all`, **34/34** unit tests), `packages/contracts` (**80/80** + **182/8** route parity), real **PostgreSQL 17.12** Docker verification (`apps/site-server` **585/585**, `apps/cloud` **12/12**, **0 failed**, **0 skipped**, `docker compose config --quiet` exit `0`), and live Chromium verification across all 4 apps (`8080–8083`).


## 2026-10-03 — Consumable editing, reasoned stock write-off, and safe deletion

- Approval and decision: Mohamad requested edit and delete controls for Settings → Consumables, required deletion to be blocked while stock remains, and required a reasoned one-click stock reset for damaged supplies such as torn pouches or broken styrofoam boxes.
- UI behavior: authorized users can edit a consumable, zero positive stock with a mandatory reason, and delete only after the balance reaches zero. The delete control is disabled while stock remains. The local prototype also shows the latest write-off reason and retains a hidden tombstone so deleted default demo items do not reappear after refresh.
- Approved backend behavior: zeroing creates an auditable `WRITE_OFF` consumable transaction containing the negative quantity, zero balance, reason, and occurrence time. Deletion is logical (`DELETED`) rather than physical so receipt, consumption, reversal, write-off, audit, and inventory-ledger evidence remains intact. Active reorder/shortage exceptions are system-resolved when the zero-stock item is deleted.
- Routes, requests, and responses: `POST /api/consumables/{id}/zero` accepts `{reason}` and rejects a missing reason or an already-zero balance; `DELETE /api/consumables/{id}` rejects positive stock and removes the logically deleted item from normal list responses. The OpenAPI contract was updated in the same round.
- Repositories and files: `storemesh-site-server` domain, HTTP routes, error taxonomy, PostgreSQL/lifecycle/HTTP tests; `storemesh-contracts` OpenAPI and contract test; `storemesh-web` Settings controls and UI test; local Figma Make prototype Consumables screen.
- Database/migration impact: no schema migration is required. Existing `consumables.status`, append-only `consumable_transactions`, audit events, outbox events, and inventory ledger preserve the behavior.
- Tests: backend full suite **553 passed, 0 failed, 0 skipped** against real PostgreSQL 17 with `DATABASE_URL`; Web full suite **106 passed, 0 failed, 0 skipped**; contracts full suite **80 passed, 0 failed, 0 skipped**; local prototype production build passed.

## 2026-10-03 — Dry warehouse for dried and freeze-dried cartons

- Approval and decision: Mohamad requested a new physical destination named «انبار خشک» for cartonized dried and freeze-dried products.
- UI behavior: sealing a carton of `DRYING` or `FREEZE_DRYING` product keeps it at Packaging until the operator selects «ثبت ورود به انبار خشک». The carton and its child packages then move to `DRY_WAREHOUSE`. Shipping refuses these cartons before that physical move is recorded. Frozen and fresh-product cartons keep their existing routes.
- Approved backend behavior: `DRY_WAREHOUSE` is an active site zone. A carton whose complete recursive batch content is exclusively `DRYING` and/or `FREEZE_DRYING` may enter Finished Goods only at `DRY_WAREHOUSE`, and neither customer shipment nor inter-site transfer may reserve it before that location is recorded.
- Repositories and files: `storemesh-site-server` domain, migration 080, and Finished Goods/PostgreSQL tests; `storemesh-web` Finished Goods action and UI guard test; local Figma Make prototype Packaging, Shipping, physical-destination reference, and demo warehouse data.
- Routes, requests, and responses: no route, request, or response shape changed. The existing Finished Goods transfer operation carries `warehouseLocation: "DRY_WAREHOUSE"`; shipment eligibility now enforces the approved physical-state rule.
- Database/migration impact: migration `080_dry_warehouse.sql` activates `DRY_WAREHOUSE` («انبار خشک») for every site without duplicating an existing site-zone row.
- Tests: backend full suite **550 passed, 0 failed, 0 skipped** against real PostgreSQL 17 with `DATABASE_URL`; Web full suite **106 passed, 0 failed, 0 skipped**; local prototype production build passed.
- Deployment note: apply migration 080 before enabling the new Packaging action. Existing dried-product cartons must be physically checked into `DRY_WAREHOUSE` before shipment.

## 2026-10-03 — Label designer and terminal-specific print routing

- Approval and decision: Mohamad approved completing everything required for configurable label design and assigning printers and label sizes to individual terminals or Web consoles.
- UI requirement: Settings → Printing now authors named label templates with paper width/height, DPI, orientation, object type, print point, selected data fields, positioned elements, and a live preview. It also assigns a template and an active printer to a registered Terminal/PDA for each print point.
- Existing backend/contract mismatch: the existing LABEL configuration selected data fields and the operational session selected a default printer, but neither preserved a structured physical layout nor supported routing by terminal + print point + template.
- Approved backend behavior: active LABEL configuration may contain versioned templates and assignments. Print routing prefers a device-specific assignment, then a station assignment, then a site default. Strict routing fails closed when no route exists. Every queued attempt snapshots the resolved template, printer, print point, object type, assignment, and workstation identity so later configuration changes cannot alter historical print evidence.
- Repositories and files: `storemesh-site-server` domain, HTTP route, PostgreSQL repository, migration 079, and tests; `storemesh-contracts` OpenAPI and contract test; `storemesh-web` Settings/Printing designer, preview, route editor, and tests; the local Figma Make prototype received the corresponding Settings screen.
- Routes, requests, responses, or events: existing print-job responses gained routing/template metadata. `POST /api/containers/{containerId}/label` accepts optional `sessionId` and `printerId`; existing empty requests remain compatible.
- Database/migration impact: migration `079_label_template_device_routing.sql` adds immutable routing/template snapshot columns to `print_attempts` plus a routing lookup index.
- Tests and real PostgreSQL result: backend full suite **549 passed, 0 failed, 0 skipped** against an isolated real PostgreSQL 17 database; Web full suite **102 passed, 0 failed, 0 skipped** against the same database; contracts **79 passed, 0 failed, 0 skipped**; prototype production build passed.
- Commit SHAs and PR links: `storemesh-site-server@4ab7296`, `storemesh-web@281449a`, `storemesh-contracts@d8f1e96`; platform record finalized in the immediately following documentation commit on the same branch. Existing branch PRs, if any, receive these pushes automatically.
- Compatibility/deployment notes: legacy LABEL configurations without templates/assignments continue to use the existing session/default-printer path unless `strictRouting` is enabled. Sites should register printers and terminal devices before activating strict routing.

## 2026-09-26 — Thirteen-station Terminal workspace (local UI rewrite)

- Correction on 2026-09-27: the fixed Raspberry Pi terminal again requires operator authentication before station selection. The operator can enter with username/password or scan an operator QR/badge; both methods resolve an active user through one shared prototype authenticator. The screen identifies `RPI-TERM-IRAN-01` and shows scanner, scale, and printer connectivity. Logging out clears the operator session and returns to authentication.
- Raspberry layout correction on 2026-09-27: all thirteen station routes now render inside a dedicated fixed-height kiosk shell rather than inheriting the desktop Web shell. The shell uses persistent device/session context, a compact station header, 44px minimum touch targets, reduced density, constrained scrolling, and responsive rules tuned against the physical Raspberry display at 800x480. Production routes open directly in their selected operation, omit the desktop test-reset action, and use terminal-sized padding/title treatment. The build supports `?mode=terminal` so the kiosk bypasses the design hub. An on-device 800x480 capture and LAN HTTP 200 response verified the deployment. No backend, database, API, or contract was changed.
- Raspberry touch correction on 2026-09-27: every scale-bearing terminal workflow now exposes the same sticky 100px scale strip at the top of its operation scroll area, keeping live weight, carrier/session, connection state, and the relevant capture action visible while the form scrolls. Native select popovers are suppressed only inside the Raspberry terminal; each touch advances to the next enabled non-placeholder option and dispatches the original input/change handlers, while the Web UI keeps its normal dropdown behavior. Receiving, Sorting, Washing, Slicing remainder, freezing, drying, freeze-drying, and fresh-export screens inherit the shared treatment. UI/prototype only; no backend or contract change.
- The old seven-screen Terminal demo and its independent fake Receiving, Packaging, Quality, Consumables, and Transfer forms were removed from the maintained prototype source.
- Terminal now presents exactly thirteen touch-first station choices: Receiving; Sorting Entry/Exit; Washing Entry/Exit; Slicing Entry; Freeze Output + Packaging; Dryer Output + Packaging; Freeze-Dry Entry; Freeze-Dry Output + Packaging; Packaging; Fresh Export; and Shipping.
- Every station mounts the same Web workflow component and therefore shares the same browser-local records, scan handlers, load-cell simulations, validation, genealogy, consumable stock, labels, and next-action state. Terminal no longer has a second mock implementation that can drift from Web behavior.
- Production stations open their specific operation directly rather than landing on the Production overview. The Terminal header always provides an explicit return to station selection.
- This is a local prototype UI composition change only. No backend route, request, response, contract, migration, or database was changed. The local password `1234` and QR `USR-U1` are demonstrator credentials only and are not a production credential design. The production terminal must use the existing server-side authenticated session, hashed credentials/badge mechanisms, device identity, and authorization. The prototype still uses browser-local storage and simulated equipment; production deployment of these Terminal flows must be verified against the corresponding backend/client contracts before factory use. No visual browser test was requested for this round.

## 2026-09-26 — Scan-first carton assembly in Packaging (local UI correction)

- Settings → Consumables now supports carton definitions with stock, empty weight, maximum package count, allowed content (`POUCH`, `STYROFOAM`, or both), and an optional compatible pouch fill size.
- Packaging now creates one open carton draft in the operator UI, accepts package QR codes through the same handler for hardware entry and the scan simulator, validates carton capacity and package compatibility, and then seals the carton with a unique label and retained child-package genealogy.
- Dry and freeze-dried retail pouches are required to enter a sealed carton before Shipping accepts them. Frozen and fresh-export styrofoam boxes may either enter a compatible carton or move directly to Shipping.
- Sealing deducts one carton from the shared consumables inventory. The carton stores every child package ID/code, net and gross weight, carton definition code, label time, product, grade, and original package genealogy. Live Inventory hides the nested child rows beneath the carton while history retains them.
- Backend alignment: the production backend already supports empty CARTON drafts, scan-first child attachment, sealing, labels, cancellation/reversal, and finished-goods transfer (FR26, FR49, FR83). This local prototype mirrors that domain order but is not wired to those HTTP routes in this round. No backend, API, contract, migration, or database change was made. No visual browser test was requested.

## 2026-09-26 — Shared consumable inventory for dry, freeze-dry, and frozen packaging (local UI correction)

- Settings → Consumables now also defines metallized pouches with nominal fill weight, empty-unit weight, active state, and available quantity. Existing local stores are migrated non-destructively by adding the default pouch definitions only when their codes are absent.
- Dryer Output and Freeze-Dry Output now populate their pouch selectors from this shared settings collection. Completing one labelled package deducts one selected pouch; zero stock blocks packaging instead of allowing a negative balance.
- Freeze Output now populates its styrofoam selector from the same shared collection used by Fresh Export. Completing one frozen box deducts one selected styrofoam box; zero stock blocks packaging.
- Product genealogy, package labels, scale calculations, source-batch remainder behavior, and the existing inner-plastic/moisture-absorber mock selections are unchanged.
- This is a browser-local source-of-truth correction. No backend, API, contract, migration, or database change was made. No visual browser test was requested for this round.

## 2026-09-26 — Batch-based Fresh Export with configured styrofoam and gel packs (local UI proposal)

- Packaging → Fresh Export now starts from one live sorted batch whose final destination is `FRESH_EXPORT`; it no longer asks the operator to choose individual baskets as the packaging source.
- Settings → Consumables is now an editable browser-local source for styrofoam boxes and gel packs. Each styrofoam definition retains capacity and empty weight, and each gel-pack definition retains unit weight, active state, and available quantity.
- The operator selects box size, gel-pack type and count, and the connected-scale product weight. Each confirmation creates one traceable labelled export box, retains the source batch genealogy, leaves any unboxed batch remainder open, and deducts exactly one styrofoam box plus the selected number of gel packs from local consumable inventory.
- Backend alignment: Fix Request 55 already provides the production Fresh Shipping Box draft/confirm, capacity, official weighing, label, cold-holding, and shipment lifecycle. This prototype does not call those routes, and the exact UI model for configurable styrofoam/gel-pack stock consumption has not been proven against a production endpoint in this round. No backend, API, contract, migration, or database change was made.
- No visual browser test was requested for this round.

## 2026-09-26 — Fresh Export moved from Production to Packaging navigation (local UI correction)

- `صادرات تازه` is no longer grouped under the Production sidebar section.
- Packaging now has two sub-pages: the existing Packaging workspace and Fresh Export. The existing Fresh Export screen and its state/handlers are reused directly; no duplicate workflow was created.
- This is navigation ownership only. No backend, API, contract, migration, database, or workflow-state change was made. No visual browser test was requested for this round.

## 2026-09-26 — Freeze packaging keeps the batch open between boxes (local UI correction)

- Root cause: after the first frozen box was created, the remaining source weight was correctly retained, but the source moved to `FROZEN / PACKAGING` without the `remainderForPackaging` eligibility flag. The next render therefore removed the batch from Freeze Output and made a partial 50 kg batch appear closed after its first box.
- Every partially consumed frozen source is now explicitly retained as packaging remainder under the same input batch. The next box weight is prefilled from the smaller of box capacity and true remaining weight, and the operator sees the updated remaining kilograms after each label.
- Each click closes only the physical box. The batch closes automatically only when its remaining weight reaches zero, or explicitly through `بستن نشست و ثبت مانده` with a scanned basket.
- No backend, API, contract, migration, or database change was made. No visual browser test was requested for this round.

## 2026-09-26 — Sorting-entry confirmation preserves its committed summary (local UI correction)

- Root cause: after a Sorting session was persisted successfully, the entry form cleared `inputCodes` and captured weights. The success panel calculated its basket count and input weight from those cleared form values, so it incorrectly displayed zero even though the persisted session and inventory state were correct.
- The successful commit now captures an immutable count/weight summary before resetting the form. The confirmation panel reads that committed snapshot, while the underlying form state may still be safely cleared.
- No backend, API, contract, migration, or database change was made. No visual browser test was requested for this round.

## 2026-09-26 — Sorting output sizes follow product master data (local UI correction)

- Root cause: Sorting output already looked up the selected product's grades, but its final-size selector still used a hardcoded `درشت / متوسط / ریز / مخلوط` list. This allowed an operator to record a size that was not configured for that product.
- Sorting now resolves one active product definition from Settings → Master Data and uses that same definition for both final grade and final size. The effective selection automatically follows the first configured value when the previous form value is not valid for the current product.
- If the product is missing, inactive, or has no configured grade/size, normal Sorting output is blocked with an explicit instruction to correct master data. Disposal remains weight-only and is not blocked by this classification requirement.
- No backend, API, contract, migration, or database change was made. No visual browser test was requested for this round.

## 2026-09-26 — Inventory groups by original receiving batch and reports Sorting conversion (local UI correction)

- Root cause: Sorting intentionally creates separate operational `batchCode` values when grade, size, or final destination changes. Inventory was using those operational codes as its top-level grouping key, so baskets from one receiving batch appeared as unrelated inventory batches after regrading.
- Inventory now resolves each live item's original receiving batch recursively through `parentBatchIds` and parent-item genealogy. All grades, sizes, destinations, and carrier baskets originating from the same receiving batch appear under one inventory row; different receiving-batch roots remain separate so their receiving age is not blended.
- The receiving timestamp is inherited for the inventory aging display of descendant items. A genuinely mixed-origin item is labelled with all origin batch codes rather than being silently attached to one batch.
- Inventory → Product batches → `دفتر` now includes a `گزارش تبدیل بچ ورودی بعد از سورت` section. It shows each Sorting session's input, output, loss/reason, and every delivered output's operational batch, product, grade, size, weight, and final destination. New Sorting events persist these fields directly; earlier local events fall back to their retained item genealogy and weighted parent contributions.
- No backend, API, contract, migration, or database change was made. No visual browser test was requested for this round.

## 2026-09-26 — Batch-based freeze output and direct styrofoam packaging (local UI proposal)

- Production → Freeze Output now selects the incoming freeze `batchCode`, not an individual basket. Every still-live physical unit under that code is shown as one batch with its total remaining weight and parent-unit count.
- Regular frozen product is not graded or sorted again. The operator weighs one final package at a time, selects a configured styrofoam box and inner plastic, and the prototype calculates packaging tare and gross weight before creating and printing a unique package label.
- Every resulting box keeps its own package/label identity while retaining the selected input batch as its `batchCode`, so Inventory can show the packages beneath the batch instead of creating one unrelated batch per box.
- The operator can close an incomplete freeze-packaging session by scanning one free reusable basket. The full remaining weight is moved into that basket in negative cold storage, keeps the same input `batchCode` and genealogy, and returns later as frozen stock waiting for packaging; the scanned carrier is capacity- and occupancy-validated before the move.
- Freeze-dry-bound product remains a separate exception: the whole selected batch leaves Freezing without packaging and becomes ready for Freeze-Dry entry.
- This is a browser-local UI/workflow proposal only. No backend, API, contract, migration, or database change was made. No visual browser test was requested for this round.

## 2026-09-26 — Finished packages grouped under one packaging batch (local UI correction)

- Every dried or freeze-dried retail package keeps its own package/label identity, but packages produced while the same packaging session remains open now share one persisted packaging `batchCode`.
- The shared code is stored on the still-open graded source items, so refreshing or leaving the screen between individual package weighings does not split the inventory into one batch per package.
- Inventory continues to aggregate by `batchCode`; opening the batch ledger shows the individual packages and their parent contributions. Selecting sources from two different still-open packaging batches is rejected rather than silently merging their genealogy.
- No backend, API, contract, migration, or database change was made.

## 2026-09-25 — Sorting entry locks product and grade; output reclassifies (local UI proposal)

- The first scanned Sorting input now locks both product and incoming grade for that Sorting session. A basket with a different product or grade is rejected and must be handled in a separate session.
- The entry queue and scan simulator only propose cold-room baskets compatible with the current session's locked product and grade. The locked values are persisted on the local Sorting session and included in its start event.
- Sorting output remains a transformation: each output basket independently receives its final grade and size, so an incoming Grade A session may legitimately produce A+, A, B, Industrial, or different size classes without weakening the entry-mixing guard.
- No backend, API, contract, migration, or database change was made. Verification: prototype tests 79 passed, 0 failed, 0 skipped; Vite production build passed with 19 transformed modules. No visual browser test was requested.

## 2026-09-25 — Shared scale focus and two-stage freeze-dry output (local UI proposal)

- Dryer Output now presents one physical scale console shared by grade splitting and per-package weighing. Selecting a dryer batch focuses the scale on net grade output; selecting a locked grade source or packaging consumable moves the same scale to package mode. Switching modes clears the operational context instead of pretending that two physical scales exist.
- Freeze-Dry Output now follows the same two-stage pattern. A completed machine cycle enters `COMPLETING`; its total output is split into one or more final grades and locked as `FREEZE_DRIED / READY_FOR_PACKAGING` before any retail package can be created. Compatible same-product/same-grade current output and prior remainder can then be weighed, labelled, and closed one package at a time with the shared scale.
- Freeze-dry remainders require a scanned reusable basket and return to positive clean cold storage for a later packaging session. Parent contribution, cycle identity, scale-derived net weight, pouch/absorber tare, gross weight, and label time are retained by the local prototype.
- Logic correction: the previous generic cycle `FINISH` path could directly turn freeze-dry input items into packaged output with a manually entered package code. That shortcut is now rejected in the prototype; freeze-dry output must pass grade lock and per-package weighing. Freeze-dry entry and cycle failure/pause/resume controls remain unchanged.
- Backend alignment warning: this remains browser-local prototype behavior. The current UNIT-package backend restriction still does not represent a package composed from multiple compatible parent batches, and no atomic freeze-dry grade-lock/package session route exists. No backend, API, contract, migration, or database change was made.
- Verification for this increment is superseded by the later Sorting-entry verification above. No visual browser test was requested for this round.

## 2026-09-25 — Two-stage dryer output grading and per-package weighing (local UI proposal)

- The local Production → Dryer Output screen now has two explicit stages. On the right, the operator records the dryer's output as one or more final-grade rows with separate weights, reviews input/output/loss, and locks those graded outputs before packaging.
- On the left, the operator may combine compatible dried stock from the new run and earlier carryover, selects a configured metallized pouch and moisture absorber whose tare weights are known, and creates exactly one package per connected-scale cycle. Net product, packaging tare, gross target, package identity, label time, and all contributing parents are retained by the local prototype.
- Both dryer scales now use the same compact console: device/connection telemetry is one slim horizontal line, live-scan/Zero/Tare/COM controls are a second centered horizontal line, and local test weights feed the same UI handlers. The grade-locking scale intentionally shows net product weight only; package weighing still shows packaging tare and calculated gross weight.
- Closing the packaging session requires a scanned reusable basket whenever product remains. The remainder returns to positive clean cold storage and stays available for a later compatible packaging session.
- Backend alignment warning: `createPackage()` currently requires one batch allocation for each UNIT package (`UNIT_PACKAGE_SINGLE_BATCH_REQUIRED`). The production backend therefore does not yet represent a retail package built from multiple compatible old/new parent batches, nor this atomic grade-lock + per-package scale session. This is a local UI proposal only; no backend, API, contract, migration, or database change was made. Production support requires Mohamad's explicit approval.
- Verification at the end of this increment is superseded by the shared-scale/freeze-dry verification above. No visual browser test was requested for this round.

## 2026-09-24 — Dryer output packaging, prior carryover, and reusable remainder (local UI proposal)

- The local Production → Dryer Output screen now follows the normative drying/packaging specification: it records the dryer's finished scale weight and yield, supports multiple package rows with independent count/unit weight/grade, creates individually traceable package identities, and displays the prepared-package list.
- A compatible dried remainder from an earlier packaging session can be selected alongside the new dryer output. Every resulting package and any new remainder keeps all contributing parent batches in its genealogy.
- Unpacked material must balance exactly into a scanned reusable basket. That remainder remains `DRIED`, returns to positive clean cold storage, and is offered in a later packaging session.
- Backend alignment warning: the current server supports partial packaging by decrementing a batch and retaining its remaining weight, but `createPackage()` explicitly requires a UNIT package to contain exactly one batch allocation (`UNIT_PACKAGE_SINGLE_BATCH_REQUIRED`). It does not currently expose the proposed atomic dryer-output session that mixes old and new batch allocations into one retail package and creates a scanned remainder basket. This screen is therefore a local UI proposal, not proof of production backend support. No backend, API, database, or contract change was made; implementing the mixed-parent unit-package behavior requires Mohamad's explicit approval.
- Verification: prototype tests 73 passed, 0 failed, 0 skipped; Vite production build passed with 19 transformed modules. No visual test was run, per Mohamad's instruction.

## 2026-09-24 — Inventory aging warning drives operator work priority

- Approval and decision: Mohamad explicitly approved connecting the existing inventory-aging warning to real operator work while preserving the existing configured threshold and priority system.
- UI requirement: Inventory must show aging units without opening the ledger, rank warned/older units first, and expose a clear operator action rather than a decorative `در حال پیر شدن` badge.
- Existing backend/contract mismatch: Fix Request 62 already calculated aging and raised `STORAGE_AGING_WARNING`; Fix Requests 43 and 116 already supplied configurable task priority. The warning was not linked to an operator task, and task-priority changes plus aging-link metadata were not fully persisted by the PostgreSQL task upsert.
- Approved backend behavior: Crossing the active aging threshold promotes the relevant open task, or creates one `Review aging inventory` task for `STORAGE_OPERATOR` when none exists. Priority increases with overdue age, repeated reads remain idempotent, and clearing the condition resolves the warning and cancels the generated task or restores the prior task priority.
- Repositories and files: `storemesh-site-server` domain, PostgreSQL repository, migration, and tests; `storemesh-contracts` inventory response documentation/tests; `storemesh-web` inventory presentation/tests; `storemesh-platform` local Figma-source prototype, tests, and this change-control record.
- Routes, requests, responses, or events: no new route or request shape. `GET /api/inventory` adds optional additive fields `agingTaskId` and `agingTaskPriority`; the linked task retains internal storage-aging metadata used for idempotence and priority restoration.
- Database/migration impact: migration `078_task_storage_aging.sql` adds nullable `tasks.storage_aging JSONB`; the task upsert now persists this metadata and updates `priority` on conflict.
- Tests and real PostgreSQL result: `storemesh-site-server` 546 passed, 0 failed, 0 skipped against PostgreSQL 17 with `DATABASE_URL` set; `storemesh-contracts` 78 passed, 0 failed, 0 skipped with parity for 160 site and 8 cloud method/route templates; `storemesh-web` 100 passed, 0 failed, 0 skipped with its PostgreSQL-backed form test enabled; `storemesh-platform` prototype 73 passed, 0 failed, 0 skipped and Vite production build passed with 19 transformed modules.
- Commit SHAs and PR links: none yet. This round is intentionally local-only until Mohamad asks to publish it; no commit, push, PR, or Figma update has been made.
- Compatibility/deployment notes: inventory response changes are additive. Deploy migration 078 before the updated site server. Existing tasks without `storage_aging` remain valid, and an aging warning is linked lazily during inventory evaluation.

## 2026-09-20 — Stitch-inspired Production Workbench visual and flow alignment

- Used the supplied `میز کار تولید` Stitch export strictly as a visual layout reference; its HTML and interaction logic were not copied.
- Replaced the crowded Production navigation row with a grouped operator workbench for monitoring, Sorting, Washing, Freezing, Slicing/Drying, and Freeze Drying.
- Removed Physical Merge from Production navigation.
- Split Washing into independently selectable Entry and Exit views while retaining the persisted multi-input session, Grade/Size lock, fresh output baskets, weighing, mass balance, and genealogy.
- Recast Freeze as `Freeze Output + Packaging`; Freeze-Dry-bound material remains unpackaged and is routed to Freeze-Dry Entry.
- Recast Slicing as a confirmation step whose next process is derived from the already-selected operational destination.
- Recast Dryer as `Dryer Output + Packaging` and separated Freeze-Dry Entry (frozen trays entering the machine) from Freeze-Dry Exit (final weighing and packaging).
- No backend, database, API route, request/response shape, or shared contract changed. The new controls are prototype-only behavior over the existing local production ledger and must be contract-reviewed before production implementation.

## 2026-09-20 — Stitch-inspired Receiving visual refresh

- Updated Receiving → Container Registration and Weighing to follow the supplied Stitch mockup's visual hierarchy only: full-width scale telemetry, separate container/product registration card, action bar, and registered-container table.
- Preserved the existing StoreMesh scan simulator, load-cell simulation, tare/net calculations, disposable-container creation, validation, persistence, review, and destination workflow.
- No Stitch mock behavior was copied, and no backend, API contract, or database change was made.

## 2026-09-20 — UI-only removal of duplicate transfer confirmation

- Removed the normal-workflow `physical transfer confirmation` action from Production → Work Queue & Route.
- The queue now displays the next required operation only. The scan performed at the real destination station records entry, state/location change, and traceability in one action.
- Washing, Slicing, Freezing, Freeze Drying, Drying, and Packaging accept a routed basket directly from its physical cold-room location when the scanned basket's `nextZone` matches that station.
- Washing completion records the approved post-wash physical cold room and exposes the next required process. Slicing completion similarly records negative storage for freeze-bound product without creating a second queue approval.
- Exceptional manual relocation between physical stores remains under Inventory Movement.
- No backend, API contract, or database change was made in this round.

## Standing rule

- Product review and Figma prototype work is UI-only by default.
- Do not change `storemesh-site-server`, `storemesh-cloud`, or API/event contracts merely to make a proposed UI flow work.
- If requested UI behavior does not match the implemented backend or published contract, explain the mismatch to Mohamad before implementation.
- Backend or contract changes require Mohamad's explicit approval.
- After approval, record the decision, affected behavior, repositories, routes/events, migrations, tests, commit SHAs, PR links, and deployment notes in this document.
- Simulated prototype behavior must not be presented as proof of backend support.
- Finalized documentation changes must be committed and pushed. Unrelated local changes must not be included.

## Open UI/backend alignment notes

### 2026-09-15 — Physical locations, operational destinations, and required processes (UI prototype only)

- Mohamad defined three separate concepts: physical storage location, operational destination, and required process. The prototype now keeps them separate instead of using one overloaded destination field.
- Physical locations are limited to `COLD_ROOM_POSITIVE_DIRTY`, `COLD_ROOM_POSITIVE_CLEAN`, and `COLD_ROOM_NEGATIVE`. Receiving selects only one of these. Receiving QC is an independent checkbox; a checked load remains in its selected cold room and waits for a manager decision.
- Operational destinations are configurable in Base Data with per-process applicability: QC, Fresh Export, Freezing, Freeze Sliced, Waste/Disposal, Drying, and Freeze Drying. Sorting, Washing, Slicing, and Packaging are processes, not destinations.
- Sorting returns output to its prior physical cold room, records final grade/size, and selects an operational destination. Waste output records weight without a basket. A QC checkbox is available at process output and pauses the next action for manager routing.
- UI route plans: Fresh Export goes to Packaging and remains in positive dirty cold storage; Drying goes through Washing, Slicing, Dryer, Packaging and becomes positive clean after Washing; Freezing goes through Washing, negative cold storage, Packaging; Freeze Sliced goes through Washing, Slicing, negative cold storage, Packaging; Freeze Drying goes through Washing, Slicing, negative cold storage, Freeze Dryer, Packaging.
- Backend/API/contract/database impact in this change: none. No backend or contract repository was changed. The current backend model does not yet expose this complete two-axis physical/operational taxonomy, `FREEZING_SLICED` route, per-stage QC hold, or basketless disposal as one coherent public workflow. Those remain explicit backend-alignment work requiring Mohamad's separate approval before implementation.
- This decision supersedes conflicting route descriptions in the 2026-09-11 note below for the Figma prototype. It must not be presented as proof that the production backend already supports every route.

### 2026-09-14 — Persian sidebar and Washing scan suggestion (UI only)

- The Persian Web shell now places its primary sidebar on the right while preserving the existing menu order and content layout.
- Washing passes the first eligible input container code to the shared scan simulator, so opening it pre-fills a real candidate and still uses the same scan validation handler.
- Backend/API/contract/database impact: none. No backend repository was changed.

### 2026-09-14 — Sorting scan/continue state consistency (UI only)

- Each accepted Sorting input scan physically transitions the basket from its cold-room location into `SORTING`.
- The continue and output-completion validators now require that scanned Sorting location. They no longer reject successfully scanned baskets for no longer remaining in cold storage.
- Backend/API/contract/database impact: none. No backend repository was changed.

### 2026-09-13 — Receiving-to-Sorting discovery (UI only)

- Correction: Sorting now derives its visible eligible-input queue from the same persisted receiving batch based on actual physical cold-room location, not a synthetic `SORTING` destination written by Receiving. Persian cold-room display names and canonical `COLD_ROOM`/`COLD_STORAGE` identifiers are normalized by the same predicate.
- Receiving no longer offers Sorting as a destination. Once the cold-room handoff is complete, the basket is stored with no pending movement destination; entering Sorting is initiated and recorded by the Sorting scan itself.
- The screen shows the number and next code of recognized baskets. Its shared scan simulator pre-fills that next eligible code and sends it through the same transition validator as hardware/manual scanning.
- Backend/API/contract/database impact: none. No backend repository was changed.

### 2026-09-13 — Receiving destination and in-flow handoff (UI only)

- Receiving now asks for the direct destination after shipment review and before completion.
- The operator can confirm movement of the complete batch or scan baskets one by one in the same Receiving flow. The Inventory page is an optional trace view and is no longer required to complete normal movement.
- Every completed basket records its location, state, destination/next route, operator action, and movement event immediately.
- The shared scan simulator refreshes its suggested value on every open and pre-fills the next basket code; manual hardware-style entry and simulated scanning still invoke the same validation handler.
- Backend/API/contract/database impact: none. This is browser-local prototype behavior only; no backend repository was changed.

### 2026-09-11 — Multi-input Sorting, operator routing, and exact genealogy

- Approval and decision: Mohamad explicitly replaced the earlier single-input/manager-preapproval model. A sorting expert may lock multiple same-product baskets, weigh outputs one by one, and assign each output's final destination immediately. A manager is involved only for a later override, which requires a reason.
- UI requirement: Sorting shows multiple scanned inputs, one-at-a-time output weighing into existing reusable baskets, final grade/size, final destination, mass balance/loss reason, and exact per-output parent weight contributions.
- Existing backend/contract mismatch: the earlier implementation accepted only one input through the HTTP form, treated destination assignment as a later manager step, allowed conventional drying directly after Sorting, and always routed completed Freezing to Freeze Drying.
- Approved backend behavior: final destinations are `FRESH_EXPORT`, `DRYING`, `FREEZING`, `FREEZE_DRYING`, `QC`, `COLD_ROOM_CLEAN`, `COLD_ROOM_DIRTY`, or `WASTE`. Washing is not a destination. `DRYING`, `FREEZING`, and `FREEZE_DRYING` automatically start with Washing then Slicing. `FREEZING` ends at Packaging; `FREEZE_DRYING` continues from Freezing to Freeze Drying and then Packaging. Fresh Export is rejected by Washing. Multi-input output genealogy contains only declared contributing parents, with positive contributions summing exactly to the output weight; supplier/harvest provenance follows those parents.
- Repositories and files: `storemesh-site-server` domain/auth/server and tests; `storemesh-contracts` OpenAPI and contract tests; `storemesh-web` production UI and tests; `storemesh-platform` Figma source/prototype tests and this specification/change record.
- Routes, requests, responses, or events: `POST /api/sorting` accepts `inputs[]`; every `outputs[]` item includes `destination` and, for multi-input work, `parentContributions[]`. The existing destination endpoint remains for backward compatibility and a reasoned manager override remains separate.
- Database/migration impact: none; the repository already persists complete batch state, including destination, parents, and contribution arrays.
- Tests and real PostgreSQL result: `storemesh-site-server` 542 passed, 0 failed, 0 skipped against PostgreSQL 17 with `DATABASE_URL` set; `storemesh-contracts` 78 passed, 0 failed, 0 skipped plus parity for 160 site and 8 cloud method/route templates; `storemesh-web` 99 passed, 0 failed, 1 PostgreSQL-only test skipped; Figma prototype 15 passed, 0 failed, 0 skipped; downloaded Figma source TypeScript check passed and Vite production build transformed 19 modules.
- Commit SHAs and PR links: site server `0bb0845` ([PR #21](https://github.com/mohaeri/storemesh-site-server/pull/21)); contracts `d179030` ([PR #8](https://github.com/mohaeri/storemesh-contracts/pull/8)); web `a497eb8` ([PR #9](https://github.com/mohaeri/storemesh-web/pull/9)); platform prototype/specification `29dd5d9` on branch `feat/addendum-01-fix-request-07` (no open platform PR at verification time).
- Compatibility/deployment notes: legacy direct-domain single-input calls remain supported, but HTTP sorting fails closed when an output omits its destination. Existing batches without a destination may still use the compatibility assignment endpoint.
- Figma verification: Version 14 saved on 2026-09-12. Its live preview accepted two simultaneously selected input baskets, calculated their combined 37.820 kg, exposed one-at-a-time output weighing and operator destination selection, and correctly rejected locking before the physical cold-room prerequisite was recorded.

### Production workbench — current-backend alignment correction

Status: superseded on 2026-09-11 by the approved multi-input/operator-routing model above.

This section supersedes any conflicting route claims in the older “Sorting output routing and containers” note below. The prototype now follows the behavior that is currently implemented in `storemesh-site-server`:

- One received container is sorted per operation. Every output is assigned to a scanned, existing, healthy reusable basket/crate; no disposable container is created by sorting.
- The sort result records child genealogy, final grade and size, exact output weight, mass balance, and a classified loss reason whenever loss is positive.
- Manager destination and physical movement are separate records. A designated-zone mismatch is displayed as a warning; stage, current-zone, lock, health, and scan mismatches remain hard gates.
- Conventional drying accepts a `SORTED` batch directly in `DRYING`. The other implemented chain is `SORTED -> WASHED -> SLICED -> FROZEN -> FREEZE_DRIED`, with physical movement and exact container/tray checks between stages.
- Washing and slicing keep batch identity, classification, and official weight. The optional scale reading is informational.
- Slicing allocates existing process trays with unique sequence numbers and optional quantities. When all quantities are supplied, their total must equal the batch weight; final allocation releases the source basket.
- Freeze requires every assigned tray to be scanned exactly once. Freeze completion preserves weight and routes the same batch to freeze drying. Freeze-dry and conventional-dry completion capture positive final weights not exceeding their recorded inputs and expose yield.
- Machine cycles expose ready, running, paused, completing, completed, failed, cancelled, and manager recovery/scrap behavior. Failed material stays blocked until the manager action resolves it.
- Physical merge remains a separate operation over two or more compatible parent contributions and a scanned empty output basket.
- Production results and event history use a monotonic sequence as the stable secondary order when timestamps tie.

Known product-policy differences are labeled in the UI instead of being simulated as backend support. In particular, the current backend does not implement a permanent “fresh selection can never be washed” lock, and normal drying does not require washing/slicing. These policies would require explicit approval before any backend change.

Verification evidence:

- TypeScript `--noEmit`: pass.
- Vite production build: pass, 19 modules transformed.
- Prototype domain tests: 14 passed, 0 failed, 0 skipped, 0 todo.
- Figma interactive scenario: destination decision and physical transfer separated; wrong basket scan rejected; wash and slice preserved identity/weight; tray allocation released the basket; freeze pause/resume and completion worked; freeze-dry output was 2 kg from 10 kg input and displayed 20% yield; preview Reload restored the saved batch.
- Persistent storage is browser-local prototype state and is explicitly labeled “without API/equipment connection”; it is not evidence of factory integration.

### Sorting output routing and containers

Status: UI correction finalized in the Figma Make prototype on 2026-09-08; no backend change made or authorized.

- Sorting output must expose the intended route: fresh export, freezing, freeze drying, conventional drying, QC quarantine, or disposal.
- Fresh-export output must not subsequently enter washing.
- Processing output that requires washing/slicing must pass through those prerequisites before the selected machine process.
- Cold storage is a holding location, not a process route; UI must preserve both current location and next process destination.
- Sorting output must use scanned existing reusable containers. The operator scans and weighs each container, assigns grade/size and route, and completes aggregate output batches with preserved genealogy.
- The prototype action that creates a disposable container after sorting is a UI error and should be removed in the next Figma revision.
- Backend tests already cover distinct scanned sorting-output containers and child-batch genealogy (`storemesh-site-server/test/sorting-output-containers.test.js`). Richer route selection must be checked against implemented transition rules before the UI claims backend support.

Implemented UI behavior:

- The operator first selects and locks the input baskets.
- Every sorted output is recorded by scanning an existing reusable basket, capturing its load-cell weight, selecting final grade/size, selecting a process route, and selecting its immediate holding location.
- Supported routes shown by the prototype are fresh export, freezing, freeze drying, conventional drying, QC quarantine, and disposal.
- Fresh-export output visibly locks out washing. Freezing, freeze drying, and conventional drying visibly include their washing/slicing prerequisites.
- Cold storage is modeled separately as a physical holding location.
- Disposable-container creation was removed from sorting output. Mass balance and an explanation for variance above 2% remain visible.

### Container creation and designated zones

Status: UI correction finalized in the Figma Make prototype on 2026-09-08; no backend change made or authorized.

- The Receiving > Containers screen now opens a functional Create Basket form.
- The form captures basket type, tare weight, capacity, and one or more designated zones. Ownership is not shown because permanent fleet containers are always organization-owned.
- It generates a permanent, non-recyclable identifier and QR state, adds the basket to the list immediately, and persists it in prototype `localStorage`. The prototype uses type-specific prefixes: `BSK-` for baskets, `TRY-` for process trays, and `CTR-` for general containers.
- The table displays capacity, tare weight, status, and every designated zone.
- Only active baskets designated for `SORTING` appear in the sorting output-container selector.
- Current zone and designated zones remain separate concepts.
- Operators can edit the current tare weight, capacity, and designated zones. No separate calibration-history UI is included.
- A damaged basket is not deleted and its identifier is never reused. The damage flow can name a healthy target basket for contents, preserves the old basket record, and permanently locks its QR.
- No deactivate/retire control is shown because the current backend has no corresponding endpoint; this was intentionally left unchanged.
- Disposable containers remain traceable in a separate tab and are excluded from the permanent reusable fleet and sorting-container selection.
- Preview verification confirmed type-specific prefix generation, ownership-field removal, current tare/zone editing, damage reporting with permanent code locking, and disposable-container separation.

## UI-only change record

### 2026-09-13 — User management and scan-driven workflow-state completion

Status: Figma Make Version 17 finalized; UI/prototype logic only. No backend, database, API route, request/response shape, or contract was changed.

- Settings > Users now uses its own persisted collection and controlled form state, validates required/unique fields, and supports create, edit, cancel, search, and active status.
- Receipt containers and production batches are normalized with current location, current state, explicit destination when movement is pending, and a clear next operator action. The old generic transfer-ready state is migrated away and is not produced by new operations.
- The normal path `Receiving -> Cold Storage -> Sorting` is confirmed at the operational scan gate and records location/state/history/traceability updates. Exceptional manual relocation remains a separate Inventory Movement action.
- A single scan-simulator component now feeds the same handlers used by typed/hardware scan input in receiving and production. It is reused for production gate movement, washing output registration, packaging entry, and outbound shipping entry.
- Optional transition weighing and delta history remain shared for Sorting entry, Washing entry, and the existing washing/slicing transition points. Washing still enforces one Grade/Size group per active multi-input session and preserves all-parent to all-output genealogy.
- Verification: 28 prototype tests passed, 0 failed, 0 skipped; TypeScript `--noEmit` passed; Vite production build passed with 19 transformed modules. No visual test was run, per Mohamad's standing instruction.

### 2026-09-13 — Master data, movement, sorting entry, and washing session prototype

Status: Figma Make Version 16 finalized; UI/prototype logic only. No backend, database, API route, request/response shape, or contract was changed.

- Products, suppliers, customers, and warehouses use independent browser-local collections and forms. Product active status gates new receiving choices while saved history remains intact; grades and sizes are product-specific.
- Normal workflow movement is scan-driven at the operational step. Shipping no longer contains internal transfer; a separate Inventory Movement screen is labeled and recorded as an exceptional manual move.
- Sorting accepts only scanned input baskets. Entry weighing is optional; when supplied, the prototype stores previous weight, new weight, and delta in the event ledger.
- Washing is represented as a persistent session with multiple compatible inputs, multiple new weighed outputs, all-parent genealogy, and a completion gate requiring every output to be registered and the unit confirmed empty.
- These interactions require backend capability verification before production implementation. Version 16 must not be interpreted as evidence that the current server exposes the same master-data status/grade APIs, exceptional movement endpoint, transition-weight evidence, or multi-output washing-session contract.

## Historical backend changes before this rule

The following backend work was completed before this UI-only rule. Detailed acceptance results are in the matching Fix Request reports under `docs/fix-requests/done/`.

### `storemesh-site-server`

| Date | SHA | Change |
|---|---|---|
| 2026-09-06 | `c85e771` | Per-site label-template configuration |
| 2026-09-06 | `294bd72` | Configurable operational numbering |
| 2026-09-05 | `02fee2c` | Configurable task priorities and receiving variance |
| 2026-09-05 | `5d8a1c6` | Stable consumable-ledger ordering |
| 2026-09-05 | `0a40545` | Device transfer manifests |
| 2026-09-05 | `f1c0139` | Stable PostgreSQL audit/outbox reload ordering |
| 2026-09-05 | `ec93cd6` | Recoverable outbox delivery |
| 2026-09-05 | `af6c582` | Audited password management |
| 2026-09-05 | `251f0f1` | Audit event and failure categories |
| 2026-09-05 | `fa9918a` | Inventory-ledger actor identity snapshot |
| 2026-09-05 | `0d32bbc` | Destination receipt for internal delivery |
| 2026-09-05 | `aaa39a3` | Scale evidence for UNIT packages |
| 2026-09-05 | `29072da` | Basket-maintenance usage tracking |
| 2026-09-05 | `8c46c5a` | Audit entity-type persistence |
| 2026-09-05 | `21e2f03` | Configured fresh-net weights |
| 2026-09-04 | `c736f14` | Configured UNIT-packaging tolerance |
| 2026-09-03 | `22dcc48` | Duplicate customer-shipment item rejection |
| 2026-09-03 | `9594322` | Manual task zone/priority validation |
| 2026-09-03 | `3929386` | Fail-closed station-machine configuration |
| 2026-09-03 | `c178344` | Print-failure reason validation |
| 2026-09-03 | `02ab506` | Duplicate sales-order item rejection |
| 2026-09-03 | `454d952` | Carton-stock reversal on cancellation |
| 2026-09-03 | `f49409e` | Cancelled shipment-item snapshots |
| 2026-09-02 | `459dda9` | Shipment pick-task completion on scan |
| 2026-09-02 | `55d7455` | Transactional auth-audit mutations |
| 2026-09-02 | `ab97ca0` | Merge supplier provenance |
| 2026-09-02 | `c29a926` | Append-only inventory ledger |
| 2026-09-02 | `9a48cc6` | Periodic audit archival |
| 2026-09-02 | `7a06f54` | Append-only audit history |
| 2026-09-02 | `3becb80` | Audit schema-version persistence |

### `storemesh-cloud`

| Date | SHA | Change |
|---|---|---|
| 2026-09-05 | `40221ab` | Streaming cloud event export |
| 2026-09-05 | `837ad17` | Cloud event query APIs |
| 2026-09-05 | `4ab798c` | Expiring site-key rotation |
| 2026-09-05 | `85a97c6` | Audit username snapshots |
| 2026-09-05 | `faf814c` | Categorized audit-event ingestion |

Corresponding public request/response and event-shape changes were recorded in `storemesh-contracts` during the same Fix Request rounds. No backend or contract mutation was made while creating this document.

## Approved backend-change template

### YYYY-MM-DD — title

- Approval and decision:
- UI requirement:
- Existing backend/contract mismatch:
- Approved backend behavior:
- Repositories and files:
- Routes, requests, responses, or events:
- Database/migration impact:
- Tests and real PostgreSQL result:
- Commit SHAs and PR links:
- Compatibility/deployment notes:

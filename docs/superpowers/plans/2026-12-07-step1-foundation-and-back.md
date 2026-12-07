# Step 1 Foundation & System-Wide Back Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build shared zero-dependency UI core modules (`packages/ui-core`), keep synced copies in `apps/web` and `apps/terminal/src` without touching Dockerfiles, fix the Web `#quality`/`#packaging`/CSS/scanner bugs, unify the Terminal launcher shell with logout, and add system-wide Back navigation preserving open sessions and drafts.

**Architecture:** `packages/ui-core/` is the single source of truth for escaping/formatting (`format.js`), HTTP/UUID/API resolution (`http.js`), navigation history & draft preservation (`nav-history.js`), leak-free scanner capture (`scanner-capture.js`), unified terminal shell (`terminal-shell.js`), and shared CSS design tokens (`tokens.css`). A sync script copies JS modules into `apps/web/` (flat root `*.js` matching `apps/web/Dockerfile`) and `apps/terminal/src/` (matching `apps/terminal/Dockerfile`), plus updates marked CSS token sections, guarded by an automated sync parity test.

**Tech Stack:** Native ES Modules (Node 26 / Browser), CSS custom properties, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-07-step1-foundation-and-back-design.md`

## Global Constraints
- Do NOT modify `apps/web/Dockerfile`, `apps/terminal/Dockerfile`, or `infrastructure/docker-compose.yml`.
- All user-rendered API values MUST go through `esc()` (XSS safe); keep `dir="rtl"` and zero hardcoded `127.0.0.1` URLs where dynamic origin applies.
- Keep `apps/web/test/ui-contract.test.js`, `apps/web/test/docker-assets.test.js`, `apps/terminal/test/scale-controls.test.js`, `apps/terminal/test/packaging-ui.test.js`, `apps/terminal/test/quality-ui.test.js`, `apps/terminal/test/internal-transfer-ui.test.js`, `apps/terminal/test/docker-assets.test.js` passing.
- Plain HTTP without `crypto.randomUUID` must continue working (`browserUuid` fallback).

## Review Focus
- `faKg(0.255)` MUST render ۳ decimal places (`۰/۲۵۵`) instead of rounding to `۰/۲۶`; `0` and `null`/`undefined` render `۰` without `NaN`.
- `bindScannerInputs(root)` called repeatedly across `render()` MUST abort prior `keydown` listeners on the same `root` so scans never fire N times.
- Visiting Web `#quality` (with quarantined batches present) and `#packaging` MUST NOT throw `state.user` or `units` ReferenceError/TypeError.
- Pressing Terminal `بازگشت` from `weighScreen` MUST return to `deliveryScreen` while preserving `delivery` and entered basket state, and offer empty-delivery cancellation if `baskets.length === 0`.
- Switching between Terminal modules (`packaging`, `quality`, `transfer`, `consumables`) MUST cleanly remove prior dynamic screens and expose both `بازگشت` and `خروج`.

---

### Task 1: Shared UI Core Modules + Sync Script & Parity Tests

**Files:**
- Create: `packages/ui-core/format.js`
- Create: `packages/ui-core/http.js`
- Create: `packages/ui-core/nav-history.js`
- Create: `packages/ui-core/scanner-capture.js`
- Create: `packages/ui-core/terminal-shell.js`
- Create: `packages/ui-core/tokens.css`
- Create: `scripts/sync-ui-core.mjs`
- Test: `packages/ui-core/test/ui-core.test.js`

**Interfaces:**
- Produces:
  - `format.js`: `esc(v, fallback = '')`, `faKg(n)`, `dtTehran(v)`, `decodeJwtClaims(token)`, `ROLE_LABELS_FA`, `roleLabel(code)`
  - `http.js`: `resolveApiBase(opts)`, `browserUuid(cryptoImpl)`, `apiRequest(opts)`
  - `nav-history.js`: `createNavigationHistory({ initialKey, maxDepth })` with `{ current(), canGoBack(), peekPrevious(), push(key), replace(key), back(), saveDraft(key, data), getDraft(key), clearDraft(key), reset(key) }`
  - `scanner-capture.js`: `createScannerCapture()`, `bindScannerInputs(root)` with `.destroy()` & automatic prior-controller cleanup per `root`
  - `terminal-shell.js`: `createTerminalShell({ doc, onBack, onLogout })`
  - `scripts/sync-ui-core.mjs`: syncs JS & CSS blocks into `apps/web` and `apps/terminal` (`--check` exits non-zero on drift)

- [ ] **Step 1: Write failing tests in `packages/ui-core/test/ui-core.test.js`** covering `esc`, `faKg(0.255)`, `dtTehran`, `ROLE_LABELS_FA`, `createNavigationHistory` + draft preservation, `bindScannerInputs` listener de-duplication, `createTerminalShell` back/module cleanup, and sync parity check.
- [ ] **Step 2: Run `node --test packages/ui-core/test/ui-core.test.js`** -> FAIL (files missing).
- [ ] **Step 3: Implement `packages/ui-core/*.js`, `tokens.css`, and `scripts/sync-ui-core.mjs`.**
- [ ] **Step 4: Run `node scripts/sync-ui-core.mjs` and `node --test packages/ui-core/test/ui-core.test.js`** -> PASS.

---

### Task 2: Apps/Web Bugfixes, Shared Core Wiring & System-Wide Back Navigation

**Files:**
- Modify: `apps/web/app.js` (wire `ui-core-format.js`, `ui-core-http.js`, `ui-core-nav.js`; fix `state.user.roles` & `units` crashes; Tehran time; 3-decimal weights; localized role header; Back button + draft persistence)
- Modify: `apps/web/style.css` (sync shared tokens block + `.status.warning`, `.ghost`, `.secondary`, `.danger`, `.error-note`, `.form-error`, `.back-btn`)
- Sync: `apps/web/ui-core-format.js`, `apps/web/ui-core-http.js`, `apps/web/ui-core-nav.js`, `apps/web/scanner-capture.js`
- Test: `apps/web/test/step1-modular-back-ui.test.js`

- [ ] **Step 1: Write failing tests in `apps/web/test/step1-modular-back-ui.test.js`** verifying:
  - `#quality` and `#packaging` contain no `state.user` or undefined `units` references and render cleanly in simulated state with quarantined batches & units.
  - `fa` uses 3 decimal places (`0.255`), `dt` uses `Asia/Tehran`.
  - Web header renders a Back control wired to navigation history and preserves form drafts across route switches.
  - `apps/web/Dockerfile` globs still cover every JS file (`ui-core-*.js`, `scanner-capture.js`).
- [ ] **Step 2: Run `node --test apps/web/test/step1-modular-back-ui.test.js`** -> FAIL.
- [ ] **Step 3: Update `apps/web/app.js` and sync tokens/modules into `apps/web`.**
- [ ] **Step 4: Run `node --test apps/web/test/step1-modular-back-ui.test.js` and `apps/web/test/ui-contract.test.js` and `apps/web/test/docker-assets.test.js`** -> PASS.

---

### Task 3: Apps/Terminal Unified Shell, Layout Fix, Logout & System-Wide Back Button

**Files:**
- Modify: `apps/terminal/index.html` (add top-level Back button in workflow/nav bar + Logout button in `.devices`)
- Modify: `apps/terminal/style.css` (sync tokens block, fix `.workflow--hidden` / module grid row behavior so no 40px squeeze occurs, style `.back-btn`, `#logout`, launcher bar)
- Modify: `apps/terminal/terminal-ui.js` (wire `ui-core` + Back navigation across `role <-> delivery <-> weigh <-> complete` preserving open delivery & drafts + cancel-empty-delivery option on Back; wire `#logout`)
- Modify: `apps/terminal/packaging-ui.js`, `apps/terminal/quality-ui.js`, `apps/terminal/transfer-ui.js`, `apps/terminal/consumables-ui.js` (use shared `TerminalShell` launcher registration instead of duplicated ad-hoc DOM injection, add module Back support, reuse shared runtime base)
- Modify: `apps/terminal/src/view-html.js` (re-export `esc`, `roleLabel`, `ROLE_LABELS_FA` from `./ui-core-format.js`)
- Sync: `apps/terminal/src/ui-core-*.js`, `apps/terminal/src/terminal-shell.js`, `apps/terminal/scanner-capture.js`
- Test: `apps/terminal/test/step1-shell-back-ui.test.js`

- [ ] **Step 1: Write failing tests in `apps/terminal/test/step1-shell-back-ui.test.js`** verifying:
  - Back button navigation (`weigh -> delivery -> role`) preserves open delivery & draft form fields.
  - All 4 modules (`packaging`, `quality`, `transfer`, `consumables`) mount cleanly through `createTerminalShell` without duplicate leftover screens and preserve existing test hooks.
  - Logout button revokes session token and resets runtime state.
- [ ] **Step 2: Run `node --test apps/terminal/test/step1-shell-back-ui.test.js`** -> FAIL.
- [ ] **Step 3: Implement Terminal HTML/CSS/JS updates.**
- [ ] **Step 4: Run `node scripts/sync-ui-core.mjs --check`, `packages/ui-core`, `apps/web`, and `apps/terminal` test suites** -> verify results accurately.

# Journal

Append new dated entries; do not rewrite historical evidence.

## 2026-12-10 — onboarding preparation

- Local cached `origin/main`, `origin/team/development` and documentation worktree start at `85e0236305870320e71a9decc60b54c658f4803e`, the supplied Stable baseline and PR #3 merge commit. The user reports the team branch was created at this commit; creation time and live remote state are not independently verified.
- Local `integration/ui-backend` is `e4b36181e794adb3c26f1628a4bd81d62c6438f1`. The integration PR was not merged. Existing dirty worktrees were preserved.
- Governance and CI preparation is local and pending approval and publication. GitHub CLI authentication was invalid and network access failed; live rules, access, actions and remote heads could not be verified. No access settings or invitations were changed.
- Test evidence and remaining limitations must be appended after execution; no historical tests are inferred here.
- Local validation: Node 22.23.5 `npm ci --include=optional` and `npm run build` succeeded; build reported Vite config compatibility and >500 kB chunk warnings. `npm audit --audit-level=high` failed because the registry was unreachable; audit result is unknown. `git diff --check` passed. No browser or GitHub Actions validation was run.

## 2026-12-10 — live access verification

- GitHub reported `main` and `team/development` at `85e0236305870320e71a9decc60b54c658f4803e`, owner admin, two existing Write collaborators and one pending Write invitation. No invitation or role was changed. PR #2 remains open.
- Four active repository rulesets were created and read back: non-team branches, shared branch, main quality gate and all tags. Effective rules were queried for main, team/development, integration/ui-backend, feat/figma-ui-baseline and future/example. No non-admin push test was performed. Main requires one independent approval and the `figma-ui` GitHub Actions check; reviewer availability for a particular PR must be confirmed.
- Repository Actions defaults to read permissions; no repository secrets, environments or repository-level self-hosted runners were listed. This is not a guarantee about external credentials or all possible workflows. Existing settings were exported outside the repository to a private temporary directory.
- Local validation: Node 22.23.5 `npm ci --include=optional`, `npm audit --audit-level=high` (zero vulnerabilities) and `npm run build` succeeded; Vite reported config compatibility and bundle-size warnings. YAML parsed, Skill metadata validation and Python syntax passed. Isolated preflight tests passed for wrong branch/missing documents, preserved dirty work, and untrusted origin. Browser tests and non-admin enforcement tests were not run.

## 2026-12-10 — INT-02 category 1: receiving prototype port (local, uncommitted)

- Scope: selective port of the previously developed receiving behavior from the preserved personal repository (`kmhmdaylya-debug/StoreMesh`, main `be0a881`) into `apps/figma-make-ui` on `team/development` at `56ae143`. No cherry-pick or tree copy; changes were re-implemented against the modular baseline (`src/shared/` kept intact). The old checkout is preserved untouched.
- Changes: hardware-scanner auto-registration in receiving capture and dispatch (web and terminal), explicit duplicate-scan errors (capture and delivery), removal of the receiving scan simulators and the manual add button, expected grade/weight rows in delivery setup, single-use container dialog with integer 10-kg tare stepper starting at 0, real QR (new dependency `qrcode-generator`), print label, completed-delivery screen with full summary (supplier, totals, per-basket codes and net weights) and an edit action that reopens the same batch without duplicating the recent-deliveries record, back button on the dispatch scanning view, and the terminal-mode dispatch back fix.
- Validation: preflight READY with live remote verification before editing (HEAD and live `team/development` both `56ae14381f228c387095fbe17a50f238606b8f1e`). `npm ci --include=optional` and `npm run build` succeeded. Browser validation at 800x480 (headless Chromium, local Vite): login, expected-rows UI, scan hint, duplicate error, dialog stepper, batch completion, done screen at fit scale 1.0, edit-and-redeliver with the same batch id and a single recent-deliveries entry. `npm audit --audit-level=high` could not complete because the audit endpoint returned an error in this environment; result unknown. No commit or push was performed.

## 2026-12-10 — INT-02 category 4: terminal login, station icons, fit origin (local, uncommitted)

- Scope: selective port from the preserved personal repository into `apps/figma-make-ui` on `team/development`. Preflight before editing: live remote verified unchanged at `56ae14381f228c387095fbe17a50f238606b8f1e`; the only blocker was the preserved uncommitted category 1 work, which was kept intact.
- Changes: terminal login is password-free — a scan view (hardware card/QR burst auto-login) and an accounts view (tap an account name to log in); the username/password form, QR text input, scan simulator button, device box and demo hint were removed from the terminal login. Added exported `listPrototypeTerminalUsers` helper in `WebApp.tsx`. Station selector now shows the 13 Icons8 Color station icons (assets copied into `src/terminal/station-icons/`, with the Icons8 attribution line) instead of number chips; personal QR login cards copied into `src/terminal/qr-cards/`. The temporary test lock from the personal prototype was intentionally NOT ported: all 13 stations remain enabled. Fit fix: `.terminal-fit-canvas` transform-origin changed from top right to top left so the 800x480 canvas no longer anchors off-screen.
- Validation: `npm run build` succeeded. Browser validation at 800x480 (headless Chromium, local Vite): login shows no password field, no inputs, no device box and no demo hint; a USR-U2 scanner burst logged in as the QC user; the selector renders 13 icons with attribution and all stations enabled; account-tap login works; the receiving station opens. `git diff --check` clean. No commit or push was performed.

## 2026-12-10 — INT-02 category 2: sorting entry/exit port (local, uncommitted)

- Scope: selective port from the preserved personal repository into `apps/figma-make-ui` on `team/development`. Preflight before editing: live remote verified unchanged at `56ae14381f228c387095fbe17a50f238606b8f1e`; the preserved uncommitted work from categories 1 and 4 was kept intact. The production-ledger helpers used by sorting are identical in both codebases, and every external reference of the ported component was verified to exist in the team code (including the shared modules) before the component was replaced.
- Changes: `SortingScreen` replaced with the reviewed implementation — sorting entry is hardware-scan only (manual scan field, add button and scan simulator removed; lock action «ثبت ورود و قفل نشست سورتینگ»; duplicate scan alert; live load-cell reading used for entry weights). Sorting exit follows the reference layout: balance bar, per-batch flow where each output is tied to its input batch (`sourceCode`) and focus advances after each output, unknown output baskets auto-register, classified Persian loss-reason codes shown only when there is loss, three tabs (input batch / add output / outputs) for the 800x480 terminal, and the matching terminal CSS grid rules were added to `TerminalApp.tsx`. `useRef` added to the WebApp React import.
- Validation: `npm run build` succeeded; `git diff --check` clean. Browser validation at 800x480 (headless Chromium, local Vite): entry scans with duplicate alert at fit scale 1.0, session lock, exit editor auto-filled by a hardware scan, output committed with its source-batch label, submit action present on the outputs tab; fit scales 0.937-1.0 across exit tabs. No commit or push was performed.

## 2026-12-10 — INT-02 category 3: washing entry/exit port (local, uncommitted)

- Scope: selective port from the preserved personal repository into `apps/figma-make-ui` on `team/development`. Preflight before editing: live remote verified unchanged at `56ae14381f228c387095fbe17a50f238606b8f1e`; the preserved uncommitted work from categories 1, 4 and 2 was kept intact. The ported component's external references were verified to exist in the team code before replacement; its props signature is identical in both codebases.
- Changes: `WashingSessionScreen` replaced with the reviewed implementation — wash entry is hardware-scan only with distinct scan errors (unknown code, carrier without an active batch, consumed sorting-input basket, empty basket), baskets managed in the paged list modal, session tab with lock and real QR label printing (`#wash-label-print` portal and print CSS added); wash exit scans auto-register unknown baskets with distinct errors, outputs are committed per locked session with a cross-session duplicate guard, outputs managed in the list modal, and completion requires the classified loss reason when there is loss plus the empty-unit confirmation. The `.pw-wash-box` terminal padding rule was added to `TerminalApp.tsx`.
- Validation: `npm run build` succeeded; `git diff --check` clean. Full-chain browser validation at 800x480 (headless Chromium, local Vite): sorting entry lock, sorting exit with four outputs on a washing route, exit submit, wash entry with the distinct no-batch error and an accepted sorting-output basket (fit 0.942), session lock, wash exit output commit, and washing completion with the empty-unit confirmation. No commit or push was performed.

## 2026-12-10 — INT-02 category 5: settings QR codes and container types (local, uncommitted)

- Scope: selective port from the preserved personal repository into `apps/figma-make-ui` on `team/development`. Preflight before editing: live remote verified unchanged at `56ae14381f228c387095fbe17a50f238606b8f1e`; the preserved uncommitted work from categories 1, 4, 2 and 3 was kept intact. External references of both ported components were verified against the team code before replacement.
- Changes: `ContainersWorkspaceScreen` and `ContainersScreen` replaced with the reviewed implementations — real QR codes for every container (card thumbnails, large QR modal, create-success QR; payload is exactly the container code), the editable single-use container-type list in Settings (`storemesh.prototype.container-types` with `readPrototypeContainerTypes`/`writePrototypeContainerTypes` helpers), and form selects sourced from that list. `ReceivingScreen` now reads the managed type list for the single-use dialog and re-renders on `storemesh-data`/`storage` events, so Settings changes reach receiving live in the same browser.
- Validation: `npm run build` succeeded; `git diff --check` clean. Browser validation (local Vite, web app): Settings containers show 20 QR thumbnails and the types manager; the QR modal opens with the accuracy note; a QR decoded from the rendered screenshot reads exactly `CTR-001`; a type added in Settings appears in the receiving single-use dialog options without reload. No commit or push was performed.

## 2026-12-10 — INT-02 category 6: official client UI/UX fixes (local, uncommitted)

- Scope: the audit phase 0-5 changes to the official clients (`apps/web`, `apps/pda`, `apps/terminal`) from the preserved personal repository. Comparison first: `git diff f6c220a..HEAD` for these paths on `team/development` is empty — the team branch has not modified the official clients since the shared ancestor `f6c220a`, so the team files are identical to the ancestor and the personal-repository versions were transferred file-by-file (28 files: web app.js/index.html/style.css, PDA app.js/index.html/style.css, terminal index.html/style.css, the Vazirmatn font files for all three clients, three adjusted web/terminal test files, and the new `apps/web/test/error-helpers.test.js`). No other client file was touched.
- Content: the error-helper layer (`friendlyError`, `showFormError`, `confirmAction`, `errorHints`) with its regression test, field-level and structured error presentation, the phase-5 visual specification (48px minimum buttons, 14-18px body text, spacing and radii), self-hosted Vazirmatn fonts, and the responsive passes for web and terminal.
- Validation on this checkout: web suite 109 tests, 108 pass, 0 fail, 1 skipped; PDA suite 14/14 pass; terminal suite 30/30 pass excluding `plain-http-browser.test.js`, which is environment-bound and was not run (it times out in this environment, as in the personal repository). These counts match the personal repository's recorded results. `git diff --check` clean; the temporary site-server lockfile produced while installing test dependencies was removed. No commit or push was performed.
- With this entry, all six categories of the migration plan are ported locally on `team/development`. Remaining: owner review (INT-02 acceptance) and explicit publication approval.

## 2026-12-10 — INT-02 migration published

- With the user's explicit approval, the six ported categories were committed and pushed to `team/development`: `7be255b` (prototype flows: receiving, terminal login and icons, sorting, washing, settings) and `6a00eb4` (official web/PDA/terminal UI/UX fixes and the INT-02 records). Before pushing, the live remote was re-verified unchanged at `56ae14381f228c387095fbe17a50f238606b8f1e` (ahead 0 / behind 0); after pushing, `ls-remote` confirmed the branch at the new HEAD. Working tree clean. Remaining: owner review and acceptance of INT-02.

## 2026-12-10 — TStock rebrand of the prototype terminal login

- At the user's direction, after their approval of the final mockup, the prototype terminal login was rebranded from StoreMesh to TStock. The login side panel now shows the user-supplied warehouse vector (converted from their EPS to a transparent lossless WebP, 2020x1640, about 150 KB, recoloured to the existing theme palette) at the top; at the bottom centre, the TS monogram tile sits left of the "TStock" wordmark with the "ULTRAFLE WAREHOUSE" tagline beneath it, above «ورود اپراتور». The "FIXED RASPBERRY PI TERMINAL" kicker, the old "SM" badge, and the descriptive paragraph were removed. The terminal header uses the TS monogram and "TStock" in both the login and workspace states. Theme colours and all login behaviour (hardware-scan and account-tap sign-in) are unchanged.
- Validation: production build passed; a browser check at 800x480 confirmed the login fits with no scroll overflow, the artwork loads and blends into the panel, scan sign-in (USR-U2) works, and all 13 stations render. No new decision was recorded in `docs/desicion.md`.

## 2026-12-10 — TS monogram fix and web test lock

- At the user's request: (1) The TS monogram drawn for the TStock rebrand rendered distorted at small sizes (the S stem collapsed into a blob with a stray counter). It was redrawn as a T bar over a stroked S ribbon and now reads clearly in both the login panel tile and the terminal header tile. (2) The web console test lock was enabled in the team prototype: `TEST_ONLY_SECTIONS = ["config", "receiving"]` in `WebApp.tsx` — only Receiving and Settings are enabled in the web sidebar, all other sections are disabled, and in-page navigation shortcuts are guarded by `isScreenAllowedInTestMode`, mirroring the earlier personal-repository behaviour. Terminal stations are unchanged (all 13 enabled). Set the constant to `null` to lift the lock.
- Validation: production build passed; browser checks at 800x480 confirmed the fixed monogram in both tiles and the sidebar state (Receiving and Settings enabled, the other seven sections disabled).

## 2026-12-10 — Terminal test lock and receiving setup rearrangement

- At the user's request: (1) The terminal test lock was enabled: `TEST_ONLY_STATIONS = ["receiving"]` in `TerminalApp.tsx` — only the Receiving station is enabled in the station selector; the other 12 are disabled. Set to `null` to lift it. (2) In the receiving setup, the «+ افزودن گرید مورد انتظار» button moved out of the expected-grade box into the bottom actions row at the right, with «شروع ثبت ظروف» at the left (space-between row). (3) Recent deliveries left the receiving setup: the terminal station selector now has a separate «تحویل‌های اخیر» card directly after Receiving, opening a dedicated panel (same table, fed from `storemesh.prototype.recent-receipts` with the same seed fallback as the receiving screen). The old fixed-overlay toggle and the CSS rule hiding the inline card were removed. In the web console the recent-deliveries card remains under the receiving setup as before, since the web console has no station selector.
- Validation: production build passed; browser checks at 800x480 confirmed only Receiving and Recent Deliveries are enabled in the selector (Recent Deliveries second), the panel lists the deliveries and returns via «انتخاب ایستگاه دیگر», the setup actions sit at the right/left edges as requested, no recent card remains inside the terminal receiving setup, and the receiving fit scale is back to 0.809 (from 0.465 when the table was stacked inside the setup).

## 2026-12-10 — Recent Deliveries card order correction

- Correction to the previous entry, per the user's clarification: in the terminal station selector, «تحویل‌های اخیر» is the FIRST card and «دریافت» comes after it (not the other way around). Verified in the browser at 800x480: order is Recent Deliveries (enabled), Receiving (enabled), then the 12 locked stations.

## 2026-12-10 — No inline basket list in the terminal receiving capture

- At the user's request, the inline «ظروف ثبت‌شده در این محموله» table no longer renders under the terminal receiving capture/review stages; in the terminal the registered baskets are viewed and edited only through the «مشاهده لیست و اصلاح» modal, as before. The web console keeps its inline table (it has no such modal button). Validation: production build passed; at 800x480 two hardware scans (CTR-001, CTR-002) registered, no inline list appeared under the capture card, and the modal listed both baskets.

## 2026-12-10 — Capture actions: colour swap and «ثبت» rename

- At the user's request, in the receiving capture actions the colours of the two primary buttons were swapped: «ظرف یکبار مصرف» now uses the dark green (#0e3d2e) and the review button uses the brighter green (#176b50); the review button was also renamed from «بازبینی محموله» to «ثبت». The change is in the shared ReceivingScreen, so it applies to both terminal and web. Note: the inline basket list the user flagged on the review stage was already removed by the previous commit (e60a974) — verified again on this build: the review stage shows no inline list.
- Validation: production build passed; browser check confirmed the swapped colours, the new «ثبت» label, and that «ثبت» still navigates to the review/dispatch stage.

## 2026-12-10 — Single-use button restyled as outline

- At the user's request, the «ظرف یکبار مصرف» button in the receiving capture actions now uses the same outline style as the «افزودن گرید مورد انتظار» button: white background, 1px green (#176b50) border, green bold text. Verified by computed style in the browser (bg white, text and border #176b50) at 800x480; production build passed.

## 2026-12-10 — Paged list modal fits the 800x480 terminal again

- At the user's report, the receiving basket list modal («مشاهده لیست و اصلاح») overflowed the 800x480 screen: its rows were 69px tall (the terminal's global 44px button min-height inflates the delete buttons) and the pagination buttons sat below the viewport (y=482), so baskets past the first page were unreachable — the Pi has no scroll. Fix: the shared ProtoPagedModal list container is tagged `proto-paged-list` and the modal card `proto-modal-card`; terminal CSS compacts list-row buttons (30px), tightens the modal card padding and title, and the receiving rows use py-2. Rows are now 47px and the pager sits fully on screen (bottom edge 477 of 480). The washing entry list modal was spot-checked through the full sorting-to-washing chain and its pager was already visible (y=382); no change needed there.
- Validation: production build passed; browser checks at 800x480 confirmed page 1 shows 4 baskets with a visible pager, and page 2 («صفحه 2 از 2») lists the remaining baskets.

## 2026-12-12 — Exact user TS logo artwork on the terminal

- The user supplied their own TS logo as an Illustrator EPS and asked for exactly that artwork. The file contains two filled paths: a gold rounded square and the dark-green TS mark. Both paths were extracted verbatim from the EPS artwork section (no redraw) and the CMYK fills converted to RGB (gold #c2aa3f, mark #0e321e). `TsMark` now renders this artwork full-bleed; the login panel and header tiles no longer add their own background or corner radius, since the artwork carries both.
- Validation: production build passed; the 800x480 login screenshot shows the exact logo on the panel tile and the header tile.

## 2026-12-12 — Exact user warehouse scene on the terminal login

- The user supplied their own converted EPS of the warehouse scene and asked for exactly that artwork in place of the earlier recolored crop. All 1972 filled paths were extracted verbatim from the EPS artwork section (CMYK fills converted to RGB, 6 colors), rendered at 2020px wide on transparency, and saved as a lossless WebP replacing `warehouse-scene.webp` (2020x1764, ~174KB). No recoloring or cropping was applied by the agent.
- Validation: production build passed; the 800x480 login screenshot shows the exact scene on the intro panel with the TStock lockup and operator-login heading unchanged and no scroll.

## 2026-12-12 — Warehouse scene walls in brand gold

- At the user's instruction, the scene's main yellow (#bbb717, used for walls, boxes and the forklift across 107 paths) was replaced with the brand gold #c6a45c. All other artwork colors are unchanged from the user's EPS. The asset was re-rendered as a lossless transparent WebP (2020x1764, ~174KB).
- Validation: production build passed; the 800x480 login screenshot shows the scene in brand gold above the TStock lockup, no scroll.

## 2026-12-12 — User SVG scene, full-bleed on the login panel

- The user supplied their own SVG export of the warehouse scene (Illustrator, viewBox 399.62x348.14; walls in logo gold #c2aa3f, ground/roof planes in panel green #0f382f) and asked for it with fitted corners. The SVG is now the scene asset (`warehouse-scene.svg`, replacing the rendered WebP) and the login intro image is full-bleed: it spans the panel width flush with the top and side edges, so the artwork's green planes blend into the panel.
- Validation: production build passed; the 800x480 login screenshot shows the scene edge-to-edge on the panel with the TStock lockup and operator-login heading unchanged and no scroll.

## 2026-12-12 — EPS scene artwork restored at user request

- The user re-sent the converted EPS and chose to restore that artwork over the SVG export. The scene asset now holds the verbatim EPS extraction (1972 paths, original palette with yellow-olive walls #bbb717); the full-bleed fitted-corner placement on the login panel is unchanged.
- Validation: production build passed; the 800x480 login screenshot shows the EPS scene edge-to-edge on the panel, no scroll.

## 2026-12-12 — Login scene placement matched to user reference

- The user supplied a reference image of the login panel and asked for the scene placement to match it: enlarged, anchored toward the top-right, roof bleeding off the panel's top edge and the right wall flush with the panel's right edge, forklift fully visible, clear space above the brand lockup. The intro section is now relative with overflow hidden; the scene image is absolutely positioned at 106% panel width, offset -7% top and -11% right; the brand block renders above it.
- Validation: production build passed; the 800x480 login screenshot matches the reference placement with no overlap and no scroll.

## 2026-12-12 — Login scene smaller, logo palette

- At the user's request the login scene is slightly smaller (101% panel width, offsets -5% top / -8% right) and recolored to the logo palette using the mapping from the user's own SVG export: walls #bbb717 -> logo gold #c2aa3f, dark green #0e321e -> panel green #0f382f, amber #ffb915 -> #ffbe2e, cream #fff2c9 -> #ffeecc, near-blacks -> #16110d. Geometry unchanged.
- Validation: production build passed; the 800x480 login screenshot shows the smaller scene in logo colors with clear space above the brand lockup, no scroll.

## 2026-12-12 — Login scene smaller again

- At the user's request the login scene was reduced further (94% panel width, offsets -3% top / -4% right) so the whole artwork, including the boxes by the dock doors, sits inside the panel with margins.
- Validation: production build passed; the 800x480 login screenshot shows the full scene inside the panel, no scroll.


## 2026-12-12 — Login scene edge alignment, dock occlusion and smaller size (local)

- At the user's request, aligned the artwork roof and right wall to the login panel edges, then reduced its width to 94% while retaining that alignment. Both dock cargo groups are clipped to their respective door openings so the wall covers their right-hand edges, matching the supplied reference. Existing SVG paths and colours are preserved.
- Validation: Node.js 22.24.0; npm ci --include=optional passed after stopping Vite to release its Windows native-module lock; npm run build passed; npm audit --audit-level=high found 0 vulnerabilities; git diff --check passed. Browser check at 800x480 confirms the scene placement, dock occlusion and no page overflow; screenshot: outputs/terminal-login-aligned.png in the parent chat workspace. LAN URL responds HTTP 200.
- TypeScript check (node node_modules/typescript/bin/tsc --noEmit): failed with 2 existing errors in unchanged WebApp.tsx, at lines 1654 (null versus any[]) and 3615 (unsupported onSimulate prop). No application error was observed; browser logs included an unrelated chrome-extension content-script error. Graphify executable/graph are unavailable. No new business decision; no commit or push.

- Publication follow-up: user explicitly authorized commit/push on 2026-12-12 after the build results and the two existing TypeScript errors were reported. Live remote verified unchanged at 9d766b0 before publication; only these four task files are included.

## 2026-12-12 — Receiving scan hint centered

- At the user's request, the dashed hardware-scanner hint in receiving capture is now centered in the card (shared terminal/web markup; the basket counter badge is pinned to the left edge). Removed the terminal CSS that forced the hint into a two-column grid with wide padding, which had pushed it off-center.
- Validation: production build passed; git diff --check passed; browser check at 800x480 measures hint center = card center = 400px, counter badge still visible.

## 2026-12-12 — Sorting entry station opened for testing

- At the user's request, the terminal test lock now enables Receiving and Sorting Entry (`TEST_ONLY_STATIONS = ["receiving", "sorting-entry"]`); the other 11 stations remain disabled. Web test lock unchanged (Receiving + Settings).
- Validation: production build passed; git diff --check passed; browser check at 800x480 confirms only Recent Deliveries, Receiving and Sorting Entry are enabled and the sorting-entry screen opens.

## 2026-12-12 — Sorting exit station opened for testing

- At the user's request, the terminal test lock now also enables Sorting Exit (`TEST_ONLY_STATIONS = ["receiving", "sorting-entry", "sorting-exit"]`); the other 10 stations remain disabled. Web test lock unchanged.
- Validation: production build passed; git diff --check passed; browser check at 800x480 confirms Recent Deliveries, Receiving, Sorting Entry and Sorting Exit are enabled and the sorting-exit screen opens (shows the no-active-session state until a sorting session is locked).

## 2026-12-12 — Container create form initial type from managed list

- Fixed a mismatch in both container create forms (Settings workspace and lifecycle screen): the initial type was hardcoded to «سبد پلاستیکی», which may not exist in the managed container-types list, so the select displayed the first listed type while the form would save the hardcoded one. The initial type now comes from the first entry of the managed list.
- Validation: production build passed; git diff --check passed; browser check with only «کارتن تامین کننده» in the list confirms the select value matches and a created container is stored with that type (BSK-0001).

## 2026-12-12 — Main container type fixed to plastic basket

- At the user's request, the permanent-container create forms (Settings workspace and lifecycle screen) no longer read their type options from the single-use container-types list. The main container type is «سبد پلاستیکی»; the managed single-use list now feeds only the receiving single-use dialog, and its section description says so. Editing an existing container with another type still shows that type.
- Validation: production build passed; git diff --check passed; browser check with only «کارتن تامین کننده» in the single-use list confirms the create select shows «سبد پلاستیکی» and a created container is stored with that type (BSK-0001).

## 2026-12-12 — Web production section opened for sorting only

- At the user's request, the web test lock now also enables the Production section (`TEST_ONLY_SECTIONS = ["config", "receiving", "production"]`), mirroring the terminal sorting unlock. Inside the web production desk only Sorting Entry and Sorting Exit are open: the other operation cards are disabled and tab switching to them is guarded. Terminal lock unchanged.
- Validation: production build passed; git diff --check passed; browser check confirms Production is enabled in the sidebar, only the queue overview and the two sorting cards are enabled, and the sorting-entry screen opens in web.

## 2026-12-12 — Web console responsive with slide-in sidebar

- At the user's request, the whole web console is now responsive for phone use. At widths up to 820px the sidebar becomes a slide-in drawer from the right with a hamburger button in the top bar, backdrop, close button and auto-close on navigation; content grids collapse to two/one columns, arbitrary-column grids stack, flex rows wrap, inputs use 16px text with 44px touch targets, tables scroll horizontally and headings shrink. Desktop layout is unchanged.
- Validation: production build passed; git diff --check passed; browser checks at 390x844 confirm the drawer opens/closes, navigation closes it, and receiving/production/containers have zero horizontal overflow; at 1440px the sidebar is static 220px and the menu button is hidden.

## 2026-12-12 — Phone text-overlap audit and container card fix

- Audited every reachable web screen at 390x844 for overlapping text, scrolling each page through its content. One real overlap found: container cards in Settings had a fixed-height (h-8) type/zones line that wrapped over the capacity and tare text on narrow cards. Changed to min-height with relaxed leading. Also gave the settings sub-navigation a stacking context so content scrolls cleanly beneath it, and capped modal width/height on phone.
- Validation: production build passed; git diff --check passed; overlap audit now reports OK on dashboard, receiving, production, sorting entry/exit, settings and all nine settings sub-screens.

## 2026-12-12 — Operator QR card on user creation

- At the user's request, creating a user in Settings now immediately shows their operator login card: a real QR encoding `USR-<id>`, name, role, username and code, with a print button that prints only the card (dedicated print portal/CSS). Each user row also has a «QR ورود» action to re-show/reprint the card. New user IDs are now sequential (U4, U5, ...) instead of timestamps, so card codes stay short; terminal QR authentication already accepts the `USR-` payload.
- Validation: production build passed; git diff --check passed; browser check creates a user and confirms the card modal, print button, print portal and `USR-U4` QR payload.

## 2026-12-12 — Operator QR card restyled after user reference

- At the user's request with a reference image, the operator QR card now matches it: dark-green header with «کارت ورود اپراتور» and gold "StoreMesh Terminal", large dark-green QR, bold name, role, and a mint pill with username and `USR-<id>`, inside a rounded green-bordered card. The same card renders in the modal and in the print portal, so the printed card matches the preview.
- Validation: production build passed; git diff --check passed; browser screenshot of Ali Rezaei's card (USR-U1) matches the reference layout.

## 2026-12-12 — Operator card print colours

- The user reported the printed operator card lost its green header and pill because browsers drop background graphics by default, leaving the white title invisible. Added `print-color-adjust: exact` to the card print portal so backgrounds always print.
- Validation: rendered a print PDF with background graphics disabled; header, gold subtitle, QR, name, role and pill all print correctly. git diff --check passed.

## 2026-12-12 — Hub canvas page responsive

- At the user's request, the prototype hub (Complete UX Inventory) page is now responsive: header stacks with wrapping tags on phone, hero type scales down, the three entry cards stack full-width on phone and return to three columns from tablet up, and the footer stacks. Desktop layout unchanged.
- Validation: production build passed; git diff --check passed; browser checks at 390x844, 820x1180 and 1440x900 show zero horizontal overflow.

## 2026-12-12 — INT-01 combined backend, contracts, and modular React clients (combined commit on team/development, push pending)

- Scope: per maintainer direction to combine backend/contracts and the modular React clients into a single commit on `team/development` at `7f9bac20eb8bd6f5e81edb85b31e307691ae8b7f` (leaving classic `apps/web`, `apps/terminal`, `apps/pda`, `apps/figma-make-ui`, and `infrastructure/docker-compose.yml` untouched at `7f9bac2`, and keeping old checkouts untouched).
- Backend & contracts: ported `packages/contracts/openapi/storemesh.yaml` and `event-sequence-contract.test.mjs`; `apps/site-server/src/{auth.js,domain.js,postgres-repository.js,server.js}`; migrations `081_step2_delivery_expected_and_batch_trail.sql`, `082_step3_post_confirm_edit_and_critical_shortage.sql`, `083_step4_exceptional_overrides_and_supervisor.sql`; and site-server test suites (`session-resume-activity`, `step2-*`, `step3-*`, `step4-*`, plus contract-aligned assertions). Runtime dependencies installed locally via `npm install --no-package-lock` without tracking lockfiles in `site-server` or `cloud`.
- Modular React clients (`apps/react-clients`) + extracted Figma molecules (real server APIs, zero `localStorage` mocks or `TEST_ONLY_*` locks):
  - Shared molecules: `src/shared/BrandMark.tsx` (`TsMark`), `src/shared/QrCode.tsx` (`qrcode-generator` SVG `QrCodeImage`, `OperatorQrCard`, `OperatorQrPrintPortal`, `SingleUseQrPrintPortal`, `ContainerQrModal`), `src/shared/InventoryComponents.tsx` (`InventoryKindBadge`, `InventoryBatchRow`, `InventoryBatchDetails`, `computeAgingDays`), upgraded `UIPrimitives.tsx` (`QrReadyCard` real QR + compact modal/paged-list classes), and `src/styles/index.css` (print portals + responsive `.web-sidebar` drawer CSS).
  - Terminal (`src/terminal/`): `TerminalLogin.tsx` (TStock branding + `warehouse-scene.svg` + hardware scanner burst preserving server badge+PIN auth), `StationSelector.tsx` (13 Icons8 station PNGs + «تحویل‌های اخیر» tile, all 13 stations enabled, fluid `sm:auto-rows-fr` grid), `RecentDeliveriesPanel.tsx` (live `api.deliveries()`), `TerminalTouchShell.tsx` (fluid `clamp()` viewport tokens + universal `TerminalAutoFit` across any screen size such as `800×400`, `800×480`, `1000×500`, `cycleTerminalSelect`, `RaspberryTerminalStyles`), `TerminalApp.tsx` (stage-aware `→ بازگشت`, `TsMark` header, station-scoped session synchronization), `ReceivingStation.tsx` (`-10/+10` weight steppers, real `SINGLE_USE` container + 2-column landscape QR creation/print modal, and terminal `PagedModal`), and portal auto-fit `ModalDialog` / `ContainerQrModal` in `UIPrimitives.tsx` / `QrCode.tsx` + station-scoped `auth.tsx` / `scale.tsx` fixing `MEASUREMENT_SCALE_STATION_MISMATCH`.
  - Web (`src/web/`): responsive slide-in `.web-sidebar` drawer in `WebApp.tsx`, `InventoryBatchRow` in `OperationsScreens.tsx`, 3-tab + 4-KPI + QR modal + multi-zone edit in `WebContainersScreen`, and printable `OperatorQrCard` (`issueBadge` + `QR ورود`) in `WebUsersScreen`.
- Validation (Node v26.13.0, npm 11.20.0, Docker `postgres:17-alpine` ephemereal container removed after run):
  - `apps/react-clients`: `tsc --noEmit` (0 errors), `npm run build:all` (`terminal`, `web`, `pda` built), `npm test` (24/24 pass, 0 fail, 0 skipped), `npm audit --audit-level=high` (0 vulnerabilities).
  - `packages/contracts`: `npm test` (80/80 pass + OpenAPI/server parity for 169 server / 8 cloud routes).
  - Real PostgreSQL 17 (`DATABASE_URL`, `--test-concurrency=1`, migrations `001`–`083`): `apps/site-server` **566/566** pass, `apps/cloud` **12/12** pass, untouched `apps/web` **109/109** pass (0 fail, 0 skipped).
  - Untouched classic `apps/terminal`: **31/31** pass; `apps/pda`: **14/14** pass (0 fail, 0 skipped).
  - `git diff --check` clean; `preflight.py --verify-remote` confirmed `origin/team/development` unchanged at `7f9bac20eb8bd6f5e81edb85b31e307691ae8b7f` (`ahead: 0, behind: 0`).
- Status: combined local commit created on `team/development` (push pending explicit user approval); no new decision required in `docs/desicion.md`.

## 2026-12-12 — INT-01 detailed work report (modularization, features, responsive sizing, and debugs)

- Full work report added in `docs/int-01-work-report-2026-12-12.md` covering all four areas of work delivered on `team/development`:
  - **Modularization (`apps/react-clients`):** separation of `src/core/` (`api.ts`, `auth.tsx`, `scale.tsx`, `scanner.ts`, `format.ts`, `env.ts`), `src/shared/` molecules (`BrandMark`, `QrCode`, `InventoryComponents`, `ScaleConsole`, `ScannerInput`, `ProductionSubflows`, `UIPrimitives`), modular `src/terminal/` stations + touch shell, 21-screen `src/web/`, and 7-tab `src/pda/` with multi-target Vite build and Dockerfile, leaving classic clients untouched at `7f9bac2`.
  - **Operational features:** migrations `081`–`083`, `SUPERVISOR` role, exceptional overrides (`POST /api/batches/{batchId}/exceptional-override`), `/api/reports/supplier-fulfillment` and `/api/reports/exceptional-overrides`, `SINGLE_USE` real QR creation/printing/label-queuing, printable `OperatorQrCard`, Web container KPIs/multi-zone edit + aging batch rows, stage-aware `→ بازگشت` navigation, live `RecentDeliveriesPanel`, priority QR scan bar, and unlocking all 13 terminal stations without `localStorage` mocks.
  - **Fine-grained UI/UX & universal screen sizing:** fluid `clamp(...dvh / ...vw)` viewport tokens and `100dvh` terminal shell, universal `TerminalAutoFit` across login and all 13 stations (supporting `800×400`, `800×480`, `1000×500`, `1280×720`, and desktop), full-height `5×3` station grid (`sm:auto-rows-fr`), permanent 4-column `TerminalSharedScaleBar`, portal + `ResizeObserver` auto-fit `ModalDialog` / `ContainerQrModal`, 2-column landscape Single-Use QR modal, `+10/-10` touch steppers, `cycleTerminalSelect`, and responsive Web sidebar drawer.
  - **Resolved debugs:** `401` expired JWT handling, `409 Session is not active` on `RESUME` (`lastActivityAt = updatedAt` + `session-resume-activity.test.js`), `MEASUREMENT_SCALE_STATION_MISMATCH` (`activeStation` / `'RECEIVING'` session scoping), `TASK_SESSION_ROLE_REQUIRED` default role fallback, `800×400` scale-bar overflow & RTL `transform-origin`, modal portal/scroll fixes, `SINGLE_USE` basket selection + inline terminal `NoticeBanner`, and checkbox/close-button `min-height` exclusions.

## 2026-12-13 — Test locks narrowed again

- At the user's request, all sections were locked again except receiving, settings and recent deliveries: terminal `TEST_ONLY_STATIONS` back to `["receiving"]` (recent deliveries card stays enabled), web `TEST_ONLY_SECTIONS` back to `["config", "receiving"]` (production/sorting closed again). Synced first with the new remote commit 13f63c5 (fast-forward, preflight READY).
- Validation: production build passed; git diff --check passed; browser check at 800x480 shows only recent deliveries and receiving enabled among terminal cards, and web sidebar shows only receiving and settings enabled.

## 2026-12-13 — Cold-room-on confirmation before receiving completion

- At the user's request (marked spot in their screenshot), the receiving dispatch card now has a «سردخانه روشن است» checkbox under the transfer-mode buttons. The completion button («انتقال و تکمیل کل بچ» / «شروع اسکن در سردخانه») stays disabled until both a destination is chosen and the box is ticked; the tick resets with each new receiving. Shared component, so terminal and web behave the same.
- Validation: production build passed; git diff --check passed; browser flow (supplier, scan CTR-001, review, destination) confirms the button is disabled before ticking and enabled after.

## 2026-12-13 — Cold-room checkbox moved to bottom action row

- At the user's correction, the «سردخانه روشن است» checkbox moved from under the transfer-mode buttons into the bottom action row, at its left end beside the completion button. Gating behaviour unchanged.
- Validation: production build passed; git diff --check passed; browser flow confirms disabled before tick, enabled after, with the checkbox in the bottom row.

## 2026-12-13 — Cold-room checkbox to the right, apart from buttons

- At the user's correction, the «سردخانه روشن است» checkbox now sits alone at the right end of the bottom action row, separated from the back/completion buttons on the left. Gating unchanged; build and browser flow re-verified.

## 2026-12-13 — Trash icon for expected-grade row removal

- At the user's request, the «حذف» text button on expected grade/weight rows in receiving setup is now a small red trash-can SVG icon (with aria-label/title for accessibility). Behaviour unchanged, including dimming when only one row remains.
- Validation: production build passed; git diff --check passed; browser screenshot confirms the icon in place.

## 2026-12-13 — Red trash icon for every delete button

- At the user's request, every «حذف» text button in the prototype is now a small red trash-can icon: a shared `TrashIcon` component in `src/shared/PrototypeUI.tsx`, used in receiving (expected-grade rows, basket lists and modal), sorting entry/exit rows, washing list modals, grade-split and entry-basket rows, container-type chips (previously ×), consumables and label templates. Buttons keep aria-label/title «حذف». No «حذف» text buttons remain in the prototype source.
- Validation: production build passed; git diff --check passed; source sweep confirms zero remaining delete-text buttons; browser check confirms the icon renders.

## 2026-12-13 — Phone layout: single-column cards, Hub in menu, trash visibility

- At the user's requests: on phone (≤820px) every web card/grid is now single-column full-width (stepper controls keep their 48px/1fr/48px shape); the floating «بازگشت به Hub» pill no longer overlays phone content — it moved into the slide-in menu (desktop keeps the pill); the closed drawer no longer intercepts touches (`pointer-events:none` until open), which together with removing the overlay pill fixes unresponsive bottom buttons on phone. The expected-grade trash icon now renders only when there are two or more rows.
- Validation: production build passed; git diff --check passed; phone browser check (390x844): exit pill hidden, Hub button present in menu, receiving form single-column with zero horizontal overflow, add-grade tap works (rows 1→2, trash icons appear only from two rows).

## 2026-12-13 — TStock name and exact TS logo everywhere

- At the user's instruction («هرجایی هم که لوگو و اسم اومده بنویس TStock و این لوگو», with their exact TS logo EPS), the TStock rebrand now covers the whole prototype and official web/PDA clients: hub header and all three entry cards, web sidebar tile, settings «TSTOCK / IRAN» eyebrows and system descriptions, operator QR card (logo added to its header, «TStock Terminal»), PDA login/role screens and footer, official web title/login eyebrow/sidebar logo (exact TS artwork inline)/breadcrumbs/cloud heading, and official PDA title. The shared `TsMark` component moved to `src/shared/PrototypeUI.tsx` so every surface renders the identical artwork; brand colours unchanged. The standalone terminal (apps/terminal) was not touched, per the user's earlier full-revert instruction. Internal identifiers (localStorage keys, code comments) keep their names.
- Validation: production build passed; git diff --check passed; source sweep shows no remaining visible StoreMesh/SM branding outside the standalone terminal and one code comment; hub screenshot confirms logo and TSTOCK naming.

## 2026-12-13 — User cards like container cards

- At the user's request, the users list is now cards like the container cards (status badge, QR thumbnail that opens the operator card, name, role · username, last login) instead of a table, with «ویرایش» (outline) and «QR ورود» (solid) as real buttons. Single-column on phone, four across on desktop.
- Validation: production build passed; git diff --check passed; phone and desktop screenshots confirm layout with zero horizontal overflow.

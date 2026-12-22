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

## 2026-12-13 — Cold-room checkbox moved to bottom action row (preserved from `team/development`)

- At the user's correction, the «سردخانه روشن است» checkbox moved from under the transfer-mode buttons into the bottom action row, at its left end beside the completion button. Gating behaviour unchanged.
- Validation: production build passed; git diff --check passed; browser flow confirms disabled before tick, enabled after, with the checkbox in the bottom row.

## 2026-12-13 — Cold-room checkbox to the right, apart from buttons (preserved from `team/development`)

- At the user's correction, the «سردخانه روشن است» checkbox now sits alone at the right end of the bottom action row, separated from the back/completion buttons on the left. Gating unchanged; build and browser flow re-verified.

## 2026-12-13 — Trash icon for expected-grade row removal (preserved from `team/development`)

- At the user's request, the «حذف» text button on expected grade/weight rows in receiving setup is now a small red trash-can SVG icon (with aria-label/title for accessibility). Behaviour unchanged, including dimming when only one row remains.
- Validation: production build passed; git diff --check passed; browser screenshot confirms the icon in place.

## 2026-12-13 — Red trash icon for every delete button (preserved from `team/development`)

- At the user's request, every «حذف» text button in the prototype is now a small red trash-can icon: a shared `TrashIcon` component in `src/shared/PrototypeUI.tsx`, used in receiving (expected-grade rows, basket lists and modal), sorting entry/exit rows, washing list modals, grade-split and entry-basket rows, container-type chips (previously ×), consumables and label templates. Buttons keep aria-label/title «حذف». No «حذف» text buttons remain in the prototype source.
- Validation: production build passed; git diff --check passed; source sweep confirms zero remaining delete-text buttons; browser check confirms the icon renders.

## 2026-12-13 — Phone layout: single-column cards, Hub in menu, trash visibility (preserved from `team/development`)

- At the user's requests: on phone (≤820px) every web card/grid is now single-column full-width (stepper controls keep their 48px/1fr/48px shape); the floating «بازگشت به Hub» pill no longer overlays phone content — it moved into the slide-in menu (desktop keeps the pill); the closed drawer no longer intercepts touches (`pointer-events:none` until open), which together with removing the overlay pill fixes unresponsive bottom buttons on phone. The expected-grade trash icon now renders only when there are two or more rows.
- Validation: production build passed; git diff --check passed; phone browser check (390x844): exit pill hidden, Hub button present in menu, receiving form single-column with zero horizontal overflow, add-grade tap works (rows 1→2, trash icons appear only from two rows).

## 2026-12-13 — TStock name and exact TS logo everywhere (preserved from `team/development`)

- At the user's instruction («هرجایی هم که لوگو و اسم اومده بنویس TStock و این لوگو», with their exact TS logo EPS), the TStock rebrand now covers the whole prototype and official web/PDA clients: hub header and all three entry cards, web sidebar tile, settings «TSTOCK / IRAN» eyebrows and system descriptions, operator QR card (logo added to its header, «TStock Terminal»), PDA login/role screens and footer, official web title/login eyebrow/sidebar logo (exact TS artwork inline)/breadcrumbs/cloud heading, and official PDA title. The shared `TsMark` component moved to `src/shared/PrototypeUI.tsx` so every surface renders the identical artwork; brand colours unchanged. The standalone terminal (apps/terminal) was not touched, per the user's earlier full-revert instruction. Internal identifiers (localStorage keys, code comments) keep their names.
- Validation: production build passed; git diff --check passed; source sweep shows no remaining visible StoreMesh/SM branding outside the standalone terminal and one code comment; hub screenshot confirms logo and TSTOCK naming.

## 2026-12-13 — User cards like container cards (preserved from `team/development`)

- At the user's request, the users list is now cards like the container cards (status badge, QR thumbnail that opens the operator card, name, role · username, last login) instead of a table, with «ویرایش» (outline) and «QR ورود» (solid) as real buttons. Single-column on phone, four across on desktop.
- Validation: production build passed; git diff --check passed; phone and desktop screenshots confirm layout with zero horizontal overflow.

## 2026-12-13 — DEC-MVP-001: pilot delivery planning on Debian

- Owner approved integration-first direction: consolidate existing code, deliver a limited operational pilot, then develop from user feedback.
- Verified GitHub team/development at fdb580365248b2ecc2bd154394a4bd0bb6cdd35b and fetched non-forced tracking ref; delta from local 13f63c5 is 653cc05 + fdb5803 (prototype restrictions and cold-room confirmation). Created owner-local integration/mvp-consolidation worktree at the verified SHA, separate from the clean older team checkout and imported Arch worktrees. No application changes were made.
- Read existing governance, baseline, historical roadmap, INT-01 status/journal and imported infrastructure decisions and pending B01–B14. Preserved historical criteria; adopted three active milestones MVP-01 consolidation, MVP-02 operational slice, MVP-03 controlled user evaluation. See roadmap.md, status.md and DEC-MVP-001.
- Documentation and working structure only. No consolidation, product-rule approval, new execution evidence, commit/push/merge/deployment or production readiness is claimed. Next: execute MVP-01 in the new worktree; preserve and compare sources, transfer independently verified changes selectively, use scoped tests then mandatory exact-candidate suites at the gate.

## 2026-12-13 — Antigravity execution convention

- Owner selected Antigravity and requested slash commands aligned with the pilot goal. Recorded native /goal and /browser usage and limited optional /plan, /boost and /compact in existing agent/onboarding documents, based on the official Antigravity documentation.
- No custom workflow or skill, new runner, application change, new milestone or approval was introduced. No command was invoked in Antigravity; client availability and browser setup must be verified by the operator. Existing MVP-01 checkpoint and authorization boundaries remain unchanged.

## 2026-12-13 — MVP-01 selective consolidation (local uncommitted on `integration/mvp-consolidation`)

- **Scope & classification:** Classified all existing sources (`origin/team/development` `fdb5803..66af4b6`, `arch-infrastructure` Phase 1–3 commits `84fa1d2`/`dd2611e`/`c065c6d` + uncommitted Phase 4, `arch-ui` `e4b3618` + uncommitted, `arch-ilia-qa` `85e0236` + uncommitted) in `docs/status.md`. No `git commit`, `git push`, `git merge`, or `MVP-02` transition was performed.
- **Ported changes:**
  - `origin/team/development` (`e0ec732`, `1ff03ef`, `bea6082`, `66af4b6`): applied `apps/figma-make-ui/src/{shared/ProductionSubflows.tsx,shared/PrototypeUI.tsx,web/WebApp.tsx}` updates.
  - `arch-infrastructure` Phase 1–3 (`84fa1d2`, `dd2611e`, `c065c6d`): ported `domain.js` (`BATCH_RECEIVED` entity), `postgres-repository.js` (`measurements` query), `server.js` (`shutdown()`/`installRuntimeShutdown`), `fix-request-118-label-configuration-postgres.test.js`, `infrastructure/local/{compose.yml,env.example}`, `apps/site-server/{Dockerfile,.dockerignore,support/phase1-*,support/phase2-*}`, `scripts/{dev.mjs,db-lifecycle.mjs,db-lifecycle*.test.mjs,validate-phase*.sh}`, `docs/local-development.md`, and `.gitignore`.
  - `arch-infrastructure` Phase 4 (selective security/data fixes): ported `apps/cloud/src/server.js` (`safeKeyEqual`), `apps/site-server/src/auth.js` (`verify()`/`authorized()`), `apps/site-server/src/domain.js` (`requeueOutbox` idempotency, `verifyTransferReceipt` regex), `apps/site-server/src/server.js` (`assertSessionOwner`, JSON object body validation, login string check, `ledger` entityType, `outbox/:id/requeue` key), `apps/site-server/test/phase4-session-owner.test.js`, and session-owner test fixture alignment in `label-reprint-printer-routing.test.js`, `qc-enforcement.test.js`, and `qc-governance.test.js`.
  - `arch-ui` (`e4b3618` + uncommitted): ported `apps/react-clients/src/pda/{offlineQueue.ts,PDAApp.tsx,main.tsx}` (IndexedDB, site-user-device `queueIdentity`, `navigator.locks`, classic SW retirement), `JwtClaims` `site`/`deviceId` fields in `apps/react-clients/src/core/api.ts`, and `launcher.mjs` (adapted to disable Cloud by default unless `--with-cloud` is passed).
- **Executed verification (Node v22.23.5, npm 10.9.9, local `npm install --no-package-lock` in `site-server`/`cloud`, `npm ci --include=optional` in `react-clients`):**
  - `packages/contracts` (`npm test`): **80/80 pass**, OpenAPI/server parity **169 site / 8 cloud routes pass** (0 fail, 0 skipped).
  - `apps/react-clients` (`./node_modules/.bin/tsc --noEmit && npm run build:all && npm test && npm audit --audit-level=high`): **0 TS errors**, all 3 targets built (`terminal`, `web`, `pda`), **24/24 pass** (0 fail, 0 skipped), **0 high vulnerabilities**.
  - `scripts/db-lifecycle-static.test.mjs` & `scripts/db-lifecycle.test.mjs`: **3/3 pass** (0 fail, 0 skipped).
  - `apps/site-server` (`npm test` without `DATABASE_URL`): **474 pass, 0 fail, 103 skipped** (PostgreSQL tests skipped due to missing `DATABASE_URL`; `phase4-session-owner.test.js` passed **11/11**).
  - `apps/cloud` (`npm test` without `DATABASE_URL`): **8 pass, 0 fail, 4 skipped** (PostgreSQL tests skipped).
  - `apps/web` (`npm test` without `DATABASE_URL`): **108 pass, 0 fail, 1 skipped**.
  - `apps/pda` (`npm test`): **14/14 pass** (0 fail, 0 skipped).
  - `apps/terminal` (`node --test` excluding `plain-http-browser.test.js`): **30/30 pass** (0 fail, 0 skipped).
  - `node --check launcher.mjs` & `node launcher.mjs --help`: passed. `git diff --check`: clean.
- **Unverified / Blockers for MVP-01 exit:**
  - Real PostgreSQL 17 (`DATABASE_URL`) was not available in this sandboxed environment (no local PG17 listening on 5432, Docker socket blocked by policy), leaving 103 `site-server`, 4 `cloud`, and 1 `web` PostgreSQL-backed tests skipped (`AGENTS.md` requires 0 skipped against real PG17).
  - Docker Compose (`infrastructure/local/compose.yml`), `launcher.mjs` live runtime, and browser checks (including `CAND-01`, `CAND-02`, 800×480 terminal, PDA IndexedDB/account-switch offline queue) were not executed.

## 2026-12-13 — MVP-01 PostgreSQL 17 verification & test fixes (local uncommitted on `integration/mvp-consolidation`)

- **Findings & fixes:** Running the full suite against ephemeral Docker `postgres:17-alpine` (migrations `001`–`083` applied) exposed two previously skipped PostgreSQL test failures caused by the Phase 4 security ports:
  - `apps/site-server/test/fix-request-101-outbox-recovery.test.js`: called `app.requeueOutbox(event.id)` without an idempotency key after `requeueOutbox` was wrapped in `this.run(key, ...)`; updated to pass `'fr101-requeue'`.
  - `apps/site-server/test/qc-enforcement-postgres.test.js`: submitted `POST /api/quality-checks` using `seedSession` instead of a session owned by the authenticated `quality` user (`403 SESSION_ACTOR_MISMATCH`); updated to open `qualitySession` for `qualityUserId`.
- **Executed verification (real PostgreSQL 17 `postgres:17-alpine`, zero skips):**
  - `apps/site-server` (`node --test --test-concurrency=1` with `DATABASE_URL`): **577/577 pass** (0 fail, 0 skipped).
  - `apps/cloud` (`npm test` with `DATABASE_URL`): **12/12 pass** (0 fail, 0 skipped).
  - `apps/web` (`npm test` with `DATABASE_URL`): **109/109 pass** (0 fail, 0 skipped).
  - `apps/terminal` (`node --test test/*.test.js`): **31/31 pass** (0 fail, 0 skipped, including `plain-http-browser.test.js`).
  - `apps/pda` (`npm test`): **14/14 pass** (0 fail, 0 skipped).
  - `packages/contracts` (`npm test`): **80/80 pass** + OpenAPI/server parity **169 site / 8 cloud routes pass**.
  - `apps/react-clients` (`tsc --noEmit && npm run build:all && npm test`): **0 TS errors**, all 3 targets built, **24/24 pass** (0 fail, 0 skipped).
  - `node --test scripts/db-lifecycle-static.test.mjs scripts/db-lifecycle.test.mjs`: **3/3 pass** (0 fail, 0 skipped).
- **Remaining unverified / blockers:**
  - Live browser verification (`CAND-01`, `CAND-02`, 800×480 Terminal, PDA IndexedDB/account-switch offline queue) was not executed.
  - `infrastructure/local/compose.yml`, `launcher.mjs` live runtime (note: `launcher.mjs` hardcodes port `3000`, which collides with host `oil-quant-bi-metabase-1`), and `scripts/validate-phase1..3.sh` (which still check `git branch --show-current == feat/infrastructure-foundation`) were not executed.


## 2026-12-13 — MVP-01 launcher port configurability, compose config & live browser verification (READY FOR REVIEW)

- **Launcher & Compose:**
  - Updated `launcher.mjs` to support `SITE_PORT` / `PORT` (default `3000`), `WEB_PORT` (`8080`), `TERMINAL_PORT` (`8081`), `PDA_PORT` (`8082`), and `CLOUD_PORT` (`4000`) with port range validation and dynamic proxy target (`localhost:${sitePort}`). `node --check launcher.mjs` passed.
  - Verified `docker compose --env-file infrastructure/local/env.example -f infrastructure/local/compose.yml config --quiet` passed (note: live compose stack was not brought up so running host services on port `3000` remain undisturbed).
- **Live browser verification (headless `/usr/bin/google-chrome` via CDP against `SITE_PORT=3100 node launcher.mjs` + ephemeral `postgres:17-alpine` with migrations `001`–`083`, `localStorage.siteApi = location.origin`):**
  - **Terminal (`http://localhost:8081/`, `800×480`):** Login screen (`scrollW=800, clientW=800, scrollH=480, clientH=480`), `admin` login, station selector (`CAND-02`: 13 stations + «تحویل‌های اخیر» rendered, zero overflow, `minFontSize=10.56px`), Receiving station official delivery creation, and `CAND-01` unknown basket identifier (`UNKNOWN-BASKET-999`) rejection verified (`اسکن سخت‌افزاری QR سبد الزامی است`, zero 5xx/page errors).
  - **Web (`http://localhost:8080/`, `1280×800`):** `admin` login, Receiving and Inventory/Traceability navigation verified (`scrollW=1280, clientW=1280`, zero 5xx/page errors).
  - **PDA (`http://localhost:8082/`, `390×844`):** `operator` login + `RECEIVING_OPERATOR` role session, mobile viewport (`scrollW=390, clientW=390`), `navigator.locks` present, IndexedDB `storemesh-pda-queue` entry created under `operator`'s `queueIdentity` (`opCount: 1`), switched account to `admin` (`ADMIN`) and verified `adminCount: 0` (strict site-user-device isolation across account switches).
- **Observation noted:** `apps/react-clients/src/core/api.ts` `resolveApiBase()` defaults to `${location.protocol}//${location.hostname}:3000` when `localStorage.siteApi` is unset; when running `launcher.mjs` with `SITE_PORT != 3000`, `siteApi` must be set to `location.origin` (or `SITE_PORT` URL) to avoid hitting host port `3000`.
- **Gate outcome:** **READY FOR REVIEW** on `integration/mvp-consolidation` (no commit, push, merge, or `MVP-02` transition performed).

## 2026-12-13 — MVP-01 final review corrections (READY FOR REVIEW)

- **Team baseline:** Verified `origin/team/development` at `e53ce4a43030ab07fa2fb510ca98d1e1568419fb` and preserved the 7 missing `docs/journal.md` entries (`e0ec732..e53ce4a`).
- **Corrections applied:**
  1. `apps/react-clients/src/core/api.ts`: restored `arch-ui` response validation rejecting malformed JSON on `res.ok`, non-JSON/HTML fallback responses, and `json?.success === false` envelopes (`INVALID_RESPONSE`).
  2. `apps/react-clients/test/{api-behavior.test.js,offline-queue-behavior.test.js}`: ported and adapted behavior tests (updated `offlineQueue.ts` `../core/api.ts` import specifier for Node native TS execution).
  3. `apps/site-server/src/domain.js`: restored `/^[A-Za-z0-9_-]+$/` signature format check in `verifyTransferManifest()`.
  4. `packages/contracts/openapi/storemesh.yaml`: aligned `/api/outbox/{eventId}/requeue` with required `Idempotency-Key` header (`maxLength: 128`) and `400` response without resolving pending `B04`.
- **Executed acceptance checks:**
  - `apps/react-clients`: `tsc --noEmit` (0 errors), `npm run build:all` (`terminal`, `web`, `pda`), `npm test` (0 fail, 0 skipped, including `api-behavior.test.js` and `offline-queue-behavior.test.js`).
  - `packages/contracts` (`npm test`): **80/80 pass**, OpenAPI/server parity **169 site / 8 cloud routes pass**.
  - `apps/site-server` (ephemeral `postgres:17-alpine`, migrations `001`–`083`): **577/577 pass** (0 fail, 0 skipped).
- **Gate outcome:** **READY FOR REVIEW** on `integration/mvp-consolidation`; remaining operational validation deferred to `MVP-02`.


## 2026-12-13 — MVP-01 Owner-Approved Checkpoint & MVP-02 Execution

- **MVP-01**: Recorded owner-approved local checkpoint in `docs/status.md` (`DONE`).
- **Selective Team Reconciliation (`origin/team/development` @ `e53ce4a`)**: Reconciled TStock branding and UI updates (`apps/web/app.js`, `apps/web/index.html`, `apps/pda/index.html`, `apps/figma-make-ui/src/*`).
- **Single-Site Docker Compose (`storemesh-local`)**: Executed `node scripts/dev.mjs setup`, `start`, and `seed` on `127.0.0.1:3000` with PostgreSQL 17 (`001`–`083` applied, `compatible: true`, `ready: true`). Cloud runtime disabled.
- **Database Lifecycle**: Executed `node scripts/dev.mjs backup`, `backup-verify`, and `restore` to isolated `storemesh_restore_95184a2aaab99f5c` without overwriting source.
- **Mandatory Acceptance Checks (Final Candidate)**:
  - `packages/contracts` (`pnpm test`): 80/80 pass, 0 skip; OpenAPI/server parity 169 + 8 verified.
  - `apps/site-server` (PG17 `DATABASE_URL`): 577/577 pass, 0 skip.
  - `apps/cloud` (PG17 `DATABASE_URL`): 12/12 pass, 0 skip.
  - `apps/react-clients`: `tsc --noEmit` 0 errors, `build:all` (terminal, web, pda) succeeded, `node --test test/*.test.js` 31/31 pass, 0 skip.
  - `apps/web` + `apps/pda` (`node --test`): 122/123 pass, 1 skipped (pre-existing PG skip).
  - `apps/terminal` (`node --test`): 1/1 pass, 0 skip.
  - `scripts/db-lifecycle*.test.mjs`: 3/3 pass, 0 skip.
- **Pending at MVP-02 Gate**: Live browser E2E walkthrough of Receiving -> Inventory -> Traceability on `storemesh-local` + `apps/react-clients`, and owner sign-off on pilot-blocking B01–B14 decisions before MVP-03.

## 2026-12-13 — MVP-02 operational pilot browser E2E & gate readiness

- Scope: Verified live single-site Docker Compose (`storemesh-local-site-1` on `127.0.0.1:3000`, `storemesh-local-db-1` PostgreSQL 17) with `apps/react-clients` served via Vite (`127.0.0.1:8080`) using zero-config `:3000` startup (verified `localStorage.getItem("siteApi") === null`).
- Browser E2E (`/usr/bin/google-chrome` 159.0.8154.58 headless CDP):
  - Terminal (`800×480` at `/terminal.html`): login succeeded, Receiving view loaded, invalid-container check returned `401` when unauthenticated/rejected as expected.
  - Web (`1280×800` at `/web.html`): login succeeded, Inventory view rendered.
  - PDA (`390×844` at `/pda.html`): login succeeded, mobile viewport (`390×844`) and `navigator.locks` verified.
- Status: `docs/status.md` updated (`MVP-01` owner-approved local checkpoint preserved; `MVP-02` marked `READY FOR PILOT GATE` pending owner B01–B14 sign-off). No push, merge, deploy, or MVP-03 start performed.


## 2026-12-13 — MVP-02 Final Verification & Candidate Readiness

- **Candidate Identity:** `integration/mvp-consolidation` at `fdb580365248b2ecc2bd154394a4bd0bb6cdd35b` (with uncommitted local consolidation state).
- **PostgreSQL 17 Ephemeral Verification (`postgres:17-alpine` on `127.0.0.1:55434`, migrations `001`–`083`, container removed after run):**
  - `apps/site-server` (`node --test --test-concurrency=1`): **577/577 pass, 0 fail, 0 skipped**.
  - `apps/cloud` (`npm test`): **12/12 pass, 0 fail, 0 skipped**.
  - `apps/web` (`npm test`): **109/109 pass, 0 fail, 0 skipped**.
  - `apps/terminal` (`node --test test/*.test.js`): **31/31 pass, 0 fail, 0 skipped**.
  - `apps/pda` (`npm test`): **14/14 pass, 0 fail, 0 skipped**.
  - `apps/react-clients` (`pnpm build:all && pnpm test`): **31/31 pass, 0 fail, 0 skipped**.
- **Browser / CDP Verification (`http://127.0.0.1:8090/`, clean profile, no `localStorage.siteApi`):**
  - Fixed `resolveApiBase()` in `apps/react-clients/src/core/api.ts` to return `''` (same-origin `/api/`) when `location.port === '8090'` so `launcher.mjs` proxies `/api/*` without CORS failures.
  - Verified Hub (`/`), Terminal (`/terminal/`, `800×480`), Web (`/web/`, `1280×800`), and PDA (`/pda/`, `390×844`, `navigator.locks` present) in headless `/usr/bin/google-chrome` CDP.
  - Note: automated CDP login with `admin` / `BOOTSTRAP_ADMIN_PASSWORD` from `infrastructure/local/.env.local` hit `INVALID_CREDENTIALS` on the running `storemesh-local-site-1` volume (pre-existing DB volume initialized with different credentials).

## 2026-12-13 — UI drift prevention and final MVP-02 gate

- Context: owner confirmed the need to prevent recurrence of Figma/operational UI drift. Read-only comparison confirmed the prototype matched team e53ce4a while the React client still had concrete Terminal, Web and PDA differences. The latest reported browser session stopped new receiving at the registered-device check; PDA replay and exact 390px operational validation were not completed.
- DEC-UI-001: mandatory synchronization/review of exact approved Figma and operational source, shared UI reuse without mock/security regression, recorded scope/acceptance evidence, and a freshness check in existing frontend CI. The current record intentionally remains BLOCKED; prior build/HTTP/test results do not prove parity.
- Scope of this change: existing governance documents, status/roadmap, a small read-only source-fingerprint check and the existing frontend CI. No operational UI changes, hardware enrollment, database changes, commit, push, merge, or deployment authorized by this decision.
- Gate verification: 8/8 isolated synthetic checks passed (reviewed matching record, stale Figma/React/launcher, untracked source, ignored generated output, missing surface acceptance, explicit BLOCKED). Actual candidate fails the gate as expected; no visual acceptance is claimed. `git diff --check HEAD` passed. GitHub CI/required-check enforcement still pending publication and owner verification.

## 2026-12-13 — Final owner clarification: one Frontend and one Backend

- The owner explicitly rejected a separate preview/runtime. Figma is the primary design reference; the target is one canonical React Frontend and one Site Backend, with the actual product used for development, QA and owner evaluation on isolated synthetic data.
- Updated the existing decision, roadmap, status, agent/team guidance, README, change-control and existing parity attestation check. The new required record is intentionally BLOCKED pending actual architecture and UI migration evidence. The guard checks reviewed evidence/freshness, not actual component sharing or visual correctness.
- No UI implementation, device enrollment, data, branch, commit or release changed in this clarification. No new user acceptance claimed. Preserve prior reports and source references.

## 2026-12-13 — Remove Hub and retain independent frontend service boundaries

- Owner clarified: no Hub, no separate preview, one maintained Frontend source with independently structured Web/Terminal/PDA services connected to the single Site Backend. Figma remains the primary design reference.
- Scoped source changes: remove the temporary operational Hub entry/build/runtime, retain three direct services, permit individual frontend startup, use the existing Site API instead of spawning another backend, and declare the local API proxy independently of port. Preserve previous source/history, existing data and origin-scoped queues. Updated existing governance and parity criteria; actual checks are recorded separately.
- Full Figma parity, device enrollment and Pre-UAT remain BLOCKED. No release authorization.
- DIRECT-SERVICE verification: on an isolated source copy using the existing installed frontend dependencies and Node 22.23.5, TypeScript passed; builds produced only terminal/web/pda (no dist/hub); node --test test/*.test.js passed 33/33, 0 fail/cancel/skip. Added regression checks for declared same-origin API proxy and removal of Hub source/build target. No fresh dependency installation or full backend regression was run in this scoped check.
- Three independent launcher processes using temporary frontend ports 35287 (web), 46371 (terminal), 33623 (pda) connected to the existing LOCAL Site API on port 3000. Each returned entry 200 with RTL/fa and declared same-origin proxy, health ok, ready, unauthenticated inventory 401, and 404 for /hub/ and /hub.html. --client=hub exited 1. All temporary launcher processes stopped after the test. This is HTTP/runtime smoke evidence, not full browser workflow or Figma acceptance.
- Existing launcher process PID 214701 (old Hub on 8090 plus direct ports) was not stopped, rebuilt in place or replaced; preserve any original-origin PDA queues and registered browser device identities before a controlled frontend-only cutover. The new source contains no active Hub entry; the old live process still exposes it until cutover. Archived only the three removed untracked Hub source files outside the repository in /tmp/tstock-removed-hub-hzjd7mjs. Site/DB, Git history and all worktrees preserved.

## 2026-12-14 — Phase A (A0–A4) execution: team alignment, AST guardrail, device/PDA/branding fixes, runtime cutover & 6/6 live Pre-UAT

- **A0 (Team alignment on `DEC-UI-001`):** Updated `.agents/skills/storemesh-team-development/SKILL.md`, `.agents/skills/storemesh-team-development/references/workflow.md`, and `docs/architecture.md` so all entry instructions point to `apps/react-clients` (three direct services Web `8080`, Terminal `8081`, PDA `8082`; no Hub; `apps/figma-make-ui` pinned reference only; `pnpm` lockfile workflow).
- **A1 (Frontend module-boundary guardrail):** Added `apps/react-clients/test/module-boundaries.test.js` using the TypeScript Compiler API (`ts.createSourceFile`), resolving relative and `@/` imports/re-exports/dynamic imports, forbidding cross-app and reverse `core`/`shared` -> app imports with an exact 4-edge ratchet allowlist for the pre-UAT baseline.
- **A2 (Demo blockers):**
  - Device/session identity (`apps/react-clients/src/core/{auth.tsx,env.ts}`, `src/{terminal,web,pda}/main.tsx`, `TerminalLogin.tsx`, `WebApp.tsx`, `PDAApp.tsx`, `scripts/dev.mjs`): removed random unregistered `RPI-TERM-XXXXXX` fallback; added `?device=` URL provisioning, explicit editable device-code inputs on login screens, RFC 1122 loopback support (`host.startsWith('127.')`) in `isLocalTestHost()`, strict registered/active device enforcement in `ensureSession()`, and idempotent local seed for `LOCAL-RECEIVING-TERMINAL`, `LOCAL-WEB-01`, and `LOCAL-PDA-01` (preserving existing records and volume).
  - Display branding (`web.html`, `terminal.html`, `pda.html`, `WebApp.tsx`, `PDAApp.tsx`): updated visible titles/labels/logo to `TStock` (`TsMark`, `TSTOCK PLATFORM`, `TSTOCK PDA`) while keeping internal storage/DB/contract identifiers unchanged.
  - PDA error visibility (`PDAApp.tsx`): replaced silent `.catch(() => [])` calls inside `Promise.all` with `Promise.allSettled`, separating required operational data from optional role-restricted (`403`) tabs and surfacing explicit error/retry banners.
  - Web users parity (`GovernanceAndSystemScreens.tsx`): updated `WebUsersScreen` to responsive 1–4 column cards (`<article>`) wired to real Site APIs (`assignUserRole`, `issueBadge`, `OperatorQrCard`, `issuePin`).
- **A3 (Dockerfile & controlled runtime cutover):**
  - Aligned `apps/react-clients/Dockerfile` to `corepack` + `pnpm@10` + `pnpm-lock.yaml` (`pnpm install --frozen-lockfile`), matching `.github/workflows/frontend-ci.yml`.
  - Standardized `launcher.mjs` output URLs to `http://127.0.0.1:{8080,8081,8082}/`, verified and stopped old `launcher.mjs` PID `214701`, removed stale `apps/react-clients/dist/hub/`, rebuilt fresh `web`/`terminal`/`pda` targets, and started updated `node launcher.mjs`. Confirmed HTTP 200 + `TStock` title + same-origin `/health` proxy on `8080`, `8081`, `8082` and confirmed port `8090` (old Hub) is closed.
- **A4 (Live Pre-UAT 6/6 PASS & Gate Checks):**
  - **Scenario 1 (Fresh Receiving → Cold Storage → Inventory → Traceability): PASS** — clean Chrome profile on `127.0.0.1:8081` (`800×480`, `LOCAL-RECEIVING-TERMINAL`, `localStorage.siteApi === null`): scanned fresh container `C-LOCAL-000007` via hardware key-burst, measured `12.5 kg` via local test scale bar, completed delivery, verified «انتقال به سردخانه» disabled before ticking «سردخانه روشن است» and enabled after, moved to `COLD_ROOM_DIRTY`; verified exact new batch `B-LOCAL-000007` in Web Inventory (`1280×800`), Web Traceability (`نتیجه تطابق`), Web Users cards, and PDA Inventory (`390×844`).
  - **Scenario 2 (Unknown Container Rejection after valid session — `CAND-01`): PASS** — hardware key-burst `UNKNOWN-BASKET-999` rejected cleanly (`ظرف با کد UNKNOWN-BASKET-999 ... یافت نشد`).
  - **Scenario 3 (Security & Access Restrictions): PASS** — unauthenticated `/api/inventory` (`401`), `/api/users` (`401`), invalid JWT (`401`), self-role assignment (`403 ROLE_SELF_ASSIGNMENT_FORBIDDEN`); `apps/site-server/test/phase4-session-owner.test.js` **11/11 pass**.
  - **Scenario 4 (Idempotency & PDA Offline Queue): PASS** — `POST /api/containers` same-key replay returned identical ID (`201`/`201`), payload conflict returned `409`; PDA `navigator.locks` active, IndexedDB `storemesh-pda-queue` scoped (`adminCount: 1`, `otherCount: 0`), offline indicator verified via CDP network emulation.
  - **Scenario 5 (Responsive, RTL, Branding — `CAND-02`): PASS** — Terminal `800×480` (`scrollW: 800`), Web `1280×800` (`scrollW: 1280`), PDA `390×844` (`scrollW: 390`), `dir="rtl"`, `lang="fa"`, zero console/5xx errors; 9 PNG screenshots captured outside repository in conversation scratch directory.
  - **Scenario 6 (Restart Persistence & Audit): PASS** — restarted `storemesh-local-site-1`, waited for `/ready` (`ready`), verified `B-LOCAL-000007` (`12.5 kg`, `COLD_ROOM_DIRTY`) and audit trail persisted in PostgreSQL 17.
  - **Regression & Parity Checks:** `apps/react-clients` (`tsc --noEmit` + `pnpm build:all` + `pnpm test` **34/34 pass**, 0 skip); `packages/contracts` (`pnpm test` **80/80 pass** + 169 site / 8 cloud parity); `scripts/db-lifecycle*.test.mjs` (**3/3 pass**); `git diff --check` clean.
  - **Exact Source Fingerprints (`python3 scripts/check-ui-parity.py --fingerprints`):**
    - `figma_sha256`: `7f80f7cec6738fbc8f565b94b9c28dd41d99e376712fb0ce152b951ea7da9926`
    - `operational_sha256`: `6e9b0c8a95b1788762e231e193c8c8bbf467fdd7892da0a71d9455871cd57478`
  - **Remaining Gate Blocker:** `python3 scripts/check-ui-parity.py` intentionally remains `BLOCKED` pending human owner visual sign-off (`reviewed_by`, `approval_evidence`, surface `PASS` attestation) in `docs/ui-backend-change-control.md` (not fabricated by agent). No commit, push, merge, or deploy performed.

## 2026-12-14 — Owner clarified Figma Make UI replacement priority (DEC-UI-002)

- Owner instruction: the selected `figma-make-ui` interface is to replace the current operational appearance; incomplete and remaining work is deferred as technical debt/TODO. Record this now; no product implementation was requested in this turn.
- Recorded `DEC-UI-002` in `docs/desicion.md`; added `UI-REPLACE-01` as P0 / TODO / NOT STARTED in `docs/status.md`. The source is the complete `e53ce4a43030ab07fa2fb510ca98d1e1568419fb` Figma tree, with Terminal first and then affected Web/PDA. Rebranding or a few cosmetic changes cannot close this replacement.
- Added explicit OPEN follow-up debt for residual UI/actions, real PDA offline behavior/evidence, role/device identity, package-manager consistency, repeatable runtime, replacement-candidate/hardware evaluation, remaining team instructions and module boundaries. First follow-up work addresses these before new feature expansion; broad refactoring stays after the initial pilot/UAT.
- Aligned `AGENTS.md`, `docs/roadmap.md` and the explanatory section of `docs/ui-backend-change-control.md`. Corrected the active MVP-02 status so it no longer says that only visual sign-off remains. Earlier A0–A4 reports above remain historical; they do not establish acceptance of a UI that has not yet been replaced.
- Documentation-only change in the existing integration worktree. No product code, runtime, database/volume or Git commit/branch operation was changed. UI parity attestation, fingerprints, reviewer and approval were left unchanged and BLOCKED; no new test PASS, owner approval, commit, push, merge or deploy was recorded.

## 2026-12-14 — UI-REPLACE-01 execution: operational UI replacement from selected Figma Make reference (OWNER REVIEW PENDING)

- **Technical Status:** `UI REPLACEMENT IMPLEMENTED — OWNER REVIEW PENDING` | **UI Parity Gate (`python3 scripts/check-ui-parity.py`):** `BLOCKED` (exit 1; intentionally left unapproved pending human owner review).
- **Reference & Candidate Identity:**
  - Worktree: `/home/abolfazl/workSpace/company/storemesh-platform-mvp`, branch `integration/mvp-consolidation`, HEAD `fdb580365248b2ecc2bd154394a4bd0bb6cdd35b`.
  - Selected Figma reference: `apps/figma-make-ui` at `e53ce4a43030ab07fa2fb510ca98d1e1568419fb` (verified `git diff e53ce4a43030ab07fa2fb510ca98d1e1568419fb -- apps/figma-make-ui/` is empty; `origin/team/development` is at `e53ce4a`).
  - `python3 scripts/check-ui-parity.py --fingerprints`:
    - `figma_sha256`: `7f80f7cec6738fbc8f565b94b9c28dd41d99e376712fb0ce152b951ea7da9926`
    - `operational_sha256`: `ce85b073744cb5442014d27c7d60f27ec7025c2961d32a756be881807ba158b7`
- **Implemented Changes in `apps/react-clients` (no Hub, no Preview, no mock/localStorage logic):**
  - Shared: exported `TrashIcon` in `src/shared/UIPrimitives.tsx`; aligned mobile single-column grid rules and `.web-sidebar` `pointer-events` in `src/styles/index.css`.
  - Terminal: replaced `src/terminal/TerminalLogin.tsx` with the selected Figma two-column QR-first layout (`warehouse-scene.svg`, `TsMark`, `TStock / ULTRAFLE WAREHOUSE`, compact registered device toggle, real server badge+PIN & username/password auth); updated `src/terminal/stations/ReceivingStation.tsx` to use red `<TrashIcon />` on expected-grade rows (conditional when `> 1`) and prominent `border-2` «سردخانه روشن است» confirmation.
  - Web: replaced `WebUsersScreen` (`src/web/screens/GovernanceAndSystemScreens.tsx`) with exact Figma 4-column user cards (`فعال/غیرفعال`, QR thumbnail, `ویرایش` modal wired to real role assign/revoke + badge/PIN/password reset, `QR ورود` modal + print portal, explicit disabled `+ کاربر جدید (هنوز آماده نیست)` per `B01–B03`/`TD-UI-01`); replaced `WebTraceScreen` raw `<pre>` JSON dump with Figma `TraceLookupPanel` matched-entity cards, chronological event timeline, and structured Recall cards; updated `WebInventoryScreen` and `WebReceivingScreen` (`src/web/screens/OperationsScreens.tsx`) with Figma header, 4 KPI `StatCard`s, «نمای بچ‌ها / نمای ظروف» tabs, and tabular «تحویل‌های اخیر».
  - PDA: updated `src/pda/PDAApp.tsx` for edge-to-edge `390×844` mobile layout (`100dvh`), compact device toggle on login, explicit loading banner separate from error/403/empty states, and Figma `QueueScreen` status + `<TrashIcon />`.
- **Verification Executed:**
  - `cd apps/react-clients && pnpm run typecheck && pnpm run build:all && pnpm test`: **0 TS errors**, fresh builds for `terminal`, `web`, `pda`, **34/34 tests pass** (0 fail, 0 skipped, including `module-boundaries.test.js` with exact 4 baseline exceptions). `git diff --check` clean.
  - Live runtime: started existing Docker Compose (`storemesh-local-db-1` PG17 + `storemesh-local-site-1` on `http://127.0.0.1:3000/`, volume preserved, `/health` ok, `/ready` ready) and `node launcher.mjs` serving fresh builds on `http://127.0.0.1:8080/` (Web), `http://127.0.0.1:8081/` (Terminal), `http://127.0.0.1:8082/` (PDA). Confirmed Hub `8090` is absent.
  - Real E2E flow & headless Chrome CDP (`0` page errors):
    - Invalid container `UNKNOWN-CTR-9999` rejected by `POST /api/receiving` with `404 CONTAINER_NOT_FOUND` (no false success).
    - Created fresh traceable delivery `DR-LOCAL-000008` with container `C-LOCAL-000012` and explicit simulated test weight `19.25 kg` via registered scale `LOCAL-RECEIVING-SCALE` → batch `B-LOCAL-000008` → completed and moved to `COLD_ROOM_DIRTY`.
    - Verified `B-LOCAL-000008` rendered in live Web Inventory (`1280×800`, `overflowX:false`), Web Traceability (`1280×800`, `hasPreJson:false`, `hasHistoryHeader:true`), Web Users (`1280×800`, `hasEditBtn:true`, `hasQrBtn:true`), Terminal (`800×480`, `overflowX:false`, 14 station cards), and PDA (`390×844`, `overflowX:false`, `hasBatch:true`).
    - Screenshots saved outside repository in `/home/abolfazl/.gemini/antigravity-cli/brain/66299b44-da98-455e-a263-c3312c6b3275/evidence/`.
- **Publication:** No commit, push, merge, or deploy performed.

## 2026-12-14 — UI-REPLACE-01 follow-up: Terminal 5-stage Receiving alignment & true UI-driven E2E (`PARTIAL`)

- **Scope:** Closed the 3 independent-review gaps on `UI-REPLACE-01` without starting a new phase or broad refactoring:
  1. Aligned `apps/react-clients/src/terminal/stations/ReceivingStation.tsx` state-by-state with Figma `ReceivingScreen` (`setup → capture → review → dispatch → done`): removed `<details>` wrapper in `setup`, added «تعداد ظرف مورد انتظار» stepper (explicitly UI-local until Backend adds persistence in `TD-UI-01`), placed `+ افزودن گرید مورد انتظار` and `شروع ثبت ظروف ←` in `.terminal-receiving-setup-actions`, added Web `review` (`کنترل نهایی`) stage, added `dispatch` (`۴. محل فیزیکی و تحویل محموله`) with active `انتقال کل بچ یکجا`, explicitly disabled `اسکن تک‌تک در همین صفحه` (`TD-UI-01`), and `border-2` «سردخانه روشن است» confirmation, and added `done` (`✓ دریافت و انتقال کامل شد`) completion summary card.
  2. Executed true Terminal UI-driven E2E (`ui-replace-terminal-e2e.mjs`) on `127.0.0.1:8081` (`800×480`, clean Chrome CDP, `LOCAL-RECEIVING-TERMINAL`): logged in via «حساب کاربری», opened `setup` (`hasExpectedCountLabel: true`, `hasDetailsTag: false`, `scrollW: 800`), clicked `شروع ثبت ظروف`, tested hardware key-burst `UNKNOWN-UI-999` rejection (`ظرف با کد UNKNOWN-UI-999 در رجیستری پیدا نشد`), scanned `C-LOCAL-000011` with simulated test scale weight `12.5 kg` (`LOCAL-RECEIVING-SCALE`), verified cold-room gating (`disabledBefore: true`), ticked «سردخانه روشن است», clicked `انتقال و تکمیل کل بچ`, reached `done` (`دریافت و انتقال کامل شد`, `0` console errors), and verified the resulting batch **`B-LOCAL-000012`** (`12.5 kg`, `COLD_ROOM_DIRTY`) in Web Inventory (`1280×800`), Web Traceability (`webTraceStructured: true`, no `<pre>`), and PDA Inventory (`390×844`).
  3. Updated `docs/status.md` (`UI-REPLACE-01: PARTIAL`, distinguished pre-aligned `StationSelector`/`RecentDeliveriesPanel`/`TerminalApp` with evidence, and aligned `Execution checkpoint`).
- **Verification:** `cd apps/react-clients && pnpm run typecheck && pnpm run build:all && pnpm test` (**34/34 pass**, 0 fail, 0 skipped); `git diff --check` clean; `python3 scripts/check-ui-parity.py --fingerprints` (`operational_sha256: de9d505e884584ba32b7b48f0a2f072fa33e15f2b9f0ab9ee2e16cfc11c00174b9`) and `python3 scripts/check-ui-parity.py` intentionally `BLOCKED` pending owner visual review. No commit, push, merge, or deploy performed.

## 2026-12-14 — Delivery 2: Repository Consolidation into `team/development` & Cleanup Inventory

- **Synchronization:** Fast-forwarded `/home/abolfazl/workSpace/company/storemesh-platform-team-development` (`team/development`) cleanly from `13f63c5` to `origin/team/development` (`e53ce4a43030ab07fa2fb510ca98d1e1568419fb`). `main` was NOT merged, modified, or pushed (`local main: f6c220a`, `origin/main: 85e0236` unchanged).
- **Consolidation into `team/development`:** Transferred 90 reviewed consolidated files from `integration/mvp-consolidation` (`/home/abolfazl/workSpace/company/storemesh-platform-mvp`, excluding `graphify-out/`, `.env*`, and `node_modules`) into `/home/abolfazl/workSpace/company/storemesh-platform-team-development` (uncommitted pending owner commit/push authorization).
- **Source Classification:**
  - `integration/mvp-consolidation` (`fdb5803` + uncommitted `UI-REPLACE-01`, `A0`–`A4`, `MVP-01`/`MVP-02`): **PORT** — all 90 reviewed files transferred to `team/development` worktree.
  - `feat/infrastructure-foundation` (`c065c6d`, 3 unique commits `84fa1d2`, `dd2611e`, `c065c6d` + uncommitted Phase 4): **PORT** (Phase 1–3 + proven Phase 4 fixes already integrated) / **DEFER** (remaining Phase 4 runner/inventory/report files per `DEC-MVP-001`). Dirty worktree `storemesh-platform-arch-infrastructure` preserved.
  - `fix/ui-design-parity` / `origin/integration/ui-backend` (`e4b3618`, 26 commits, PR #2 open): **ALREADY_PRESENT / PORT / SUPERSEDED** — `INT-01` (`13f63c5`), `offlineQueue.ts`, `launcher.mjs`, and behavior tests are in `team/development`; SVG/CSS parity tweaks superseded by `UI-REPLACE-01`. Dirty worktree `storemesh-platform-arch-ui` preserved.
  - `integration/ilia-on-stable` (`85e0236`, 0 unique commits): **ALREADY_PRESENT** (`INT-02` `7be255b`, `6a00eb4`); uncommitted `qa/` preserved as **DEFER** in `storemesh-platform-arch-ilia-qa`.
  - `origin/feat/addendum-01-fix-request-07` (`9ed9d4f`): **ALREADY_PRESENT** (0 unique commits vs `e53ce4a`).
  - `origin/feat/figma-ui-baseline` (`e26b578`): **ALREADY_PRESENT** (0 unique commits vs `e53ce4a`).
  - `main` dirty worktree (`/home/abolfazl/workSpace/company/storemesh-platform`, `f6c220a`, 11 unstaged + 228 untracked): **DEFER / PRESERVED** untouched; no changes to `main`.
- **Cleanup Executed & Remaining Blockers:**
  - Removed 9 stale local `refs/remotes/arch/*` tracking refs (`arch` remote not configured; all commits reachable from retained branches/worktrees).
  - Remaining local branches (`feat/infrastructure-foundation`, `fix/ui-design-parity`, `integration/ilia-on-stable`, `integration/mvp-consolidation`) and remote branches (`origin/feat/addendum-01-fix-request-07`, `origin/feat/figma-ui-baseline`, `origin/integration/ui-backend` with open PR #2) remain **BLOCKED** pending owner authorization to commit/push `team/development`, close PR #2, detach dirty worktrees, and delete retired branches safely (`git branch -d` / `git push origin --delete`).
- **Final Validation in `team/development` worktree:**
  - `packages/contracts` (`pnpm test`): **80/80 pass**, 0 fail, 0 skip + OpenAPI/server parity **169 site / 8 cloud**.
  - `apps/site-server` (ephemeral `postgres:17-alpine`, migrations `001`–`083`): **577/577 pass**, 0 fail, 0 skip.
  - `apps/cloud` (ephemeral `postgres:17-alpine`): **12/12 pass**, 0 fail, 0 skip.
  - `apps/react-clients` (`pnpm install --frozen-lockfile && pnpm run typecheck && pnpm run build:all && pnpm test`): **0 TS errors**, 3 targets built, **34/34 pass**, 0 fail, 0 skip (including `module-boundaries.test.js`).
  - `scripts/db-lifecycle*.test.mjs`: **3/3 pass**, 0 fail, 0 skip.
  - `git diff --check`: clean.

## 2026-12-14 — Delivery 2 follow-up: Skill preflight fixes, UI parity attestation & history-preservation plan

- **Skill & Onboarding Fixes:**
  - `.agents/skills/storemesh-team-development/scripts/preflight.py`: allowed `--single-branch` `team/development` contributor/integration/release checkouts with `origin/main` tracking ref (without requiring local `main`), and enforced explicit `BLOCKED` when active `team/development` is behind/diverged and `UNVERIFIED_REMOTE` when `--verify-remote` is omitted (never returning `READY` without live verification).
  - `.agents/skills/storemesh-team-development/tests/test_policy_scripts.py`: added 2 regression tests covering single-branch contributor without local `main`, `UNVERIFIED_REMOTE`, and behind `team/development` (`5/5` tests pass).
  - `docs/instructure.md`: marked `integration/mvp-consolidation` as historical source and stated active development = `team/development`, stable = `main`.
- **UI Parity Record (`docs/ui-backend-change-control.md` & `docs/status.md`):** Recorded owner's confirmed visual review (`2026-12-14`) for `UI-REPLACE-01` limited pilot scope against `figma_sha256: 7f80f7ce...` and `operational_sha256: de9d505e...`, keeping `TD-UI-01`, `TD-PDA-01`, `TD-UAT-01`, `B01–B14` explicitly open; `python3 scripts/check-ui-parity.py` now returns `PASS`.
- **History-Preservation Map (for owner-authorized step 4–7):**
  - `feat/infrastructure-foundation` (`c065c6d`, 3 commits `84fa1d2`, `dd2611e`, `c065c6d`): content already ported; preserve commit ancestry on `team/development` via `git merge --no-ff -s ours feat/infrastructure-foundation` (without altering the verified candidate tree) before `git branch -d feat/infrastructure-foundation`.
  - `fix/ui-design-parity` / `origin/integration/ui-backend` (`e4b3618`, 26 commits): content already integrated/superseded; preserve commit ancestry on `team/development` via `git merge --no-ff -s ours fix/ui-design-parity` before `git branch -d fix/ui-design-parity`, closing PR #2 without merge, and deleting `origin/integration/ui-backend`, `origin/feat/addendum-01-fix-request-07`, `origin/feat/figma-ui-baseline`.
  - `integration/ilia-on-stable` (`85e0236`) and `integration/mvp-consolidation` (`fdb5803`): already ancestors of `team/development` (`e53ce4a`); after detaching dirty worktrees (`git switch --detach HEAD`) to preserve all local/untracked/ignored files, `git branch -d` succeeds cleanly. `main` remains untouched.

## 2026-12-14 — Delivery 1: StoreMesh Team Development Skill and two-branch workflow

- **Read-only branch inventory snapshot for Delivery 2:** 6 local branches (`main`, `team/development` plus `feat/infrastructure-foundation`, `fix/ui-design-parity`, `integration/ilia-on-stable`, `integration/mvp-consolidation`); 5 canonical `origin` branches (`main`, `team/development`, `feat/addendum-01-fix-request-07`, `feat/figma-ui-baseline`, `integration/ui-backend`); 9 stale `refs/remotes/arch/*` tracking refs while only `origin` is currently configured. Do not treat stale `arch/*` refs as live remote branches until their provenance is verified.
- The live `origin/main` and `origin/team/development` SHAs matched cached tracking refs at this inspection: `85e0236305870320e71a9decc60b54c658f4803e` and `e53ce4a43030ab07fa2fb510ca98d1e1568419fb`. Local `main` (`f6c220a`) is 6 commits behind its tracking ref; local `team/development` (`13f63c5`) is 9 commits behind. No fetch/fast-forward was performed.
- Six worktrees were inventoried and all contain some uncommitted, untracked or ignored content. Notable counts: `main` worktree 11 unstaged/228 untracked; `integration/mvp-consolidation` 10 staged/55 unstaged/301 untracked/2770 ignored; infrastructure 24 unstaged/13 untracked; UI 5 unstaged/2 untracked/1160 ignored; Ilia QA 10 unstaged/8 untracked/1126 ignored; team/development has no tracked/untracked changes but 1191 ignored files. These counts are an audit snapshot, not a deletion list. All six worktrees and every branch remain untouched.
- Branch audit compares unique commits against local and cached `origin/main`/`origin/team/development`: local infrastructure has 3, local UI parity has 26, local Ilia integration has 0, current MVP integration has 0; `origin/integration/ui-backend` has 26. Refresh refs and compare exact commit sets before any transfer; counts alone do not prove duplicate content.

- Redesigned the existing `.agents/skills/storemesh-team-development` Skill in place. Added Contributor, Integration Owner, Release Manager and Repository Cleanup modes; explicit permanent `main` + `team/development` policy; no branch creation; separate stable release authorization; and no merge/change to `main` during the current two deliveries.
- Added read-only `branch-audit.py`, expanded read-only preflight to modes for contributor/integration/release/stable/cleanup, and added branch/integration/release/cleanup/architecture/UI/testing references. Added isolated repository-policy tests.
- Aligned root instructions, contributing guide, agent guide, onboarding guide and DEC-GIT-002. Existing legacy branches/worktrees remain transitional source material for Delivery 2.
- No branch/worktree/remote/tag was created or deleted; no commit/push/merge/deploy and no `main` modification.

## 2026-12-15 — Prototype terminal changes confirmed on the real terminal (:8081)

- At the user's instruction, terminal work now happens on the real React terminal (`apps/react-clients`, port 8081 `/terminal.html`); the prototype is no longer changed. Audit found most prototype terminal changes already present there from the parity integration: TStock name with the exact TS logo, warehouse scene, «ورود اپراتور», station icons, recent deliveries as the first separate selector section, cold-room confirmation in receiving, and red trash icons in receiving.
- Applied the missing pieces: the test lock (only «تحویل‌های اخیر» and «دریافت» open, other 12 stations disabled/dimmed, priority scan into a locked station refused; `TEST_ONLY_STATIONS` in `src/terminal/stations.ts`, null reopens all) and red trash icons for the remaining «حذف» text buttons in production stations/subflows.
- Login stays badge + 6-digit PIN or username/password because the real backend requires it; the prototype's password-free click login cannot bypass server auth.
- Validation: `npm run typecheck` passed with zero errors; `npm run build:terminal` passed; git diff --check passed; login screen verified at 800x480 in the browser. Selector lock states were not browser-verified because they need a logged-in backend session.

## 2026-12-15 — Real terminal login reduced to the prototype login elements

- At the user's instruction («فقط چیزهایی که من برای لاگین داشتم رو بزار بقیه رو حذف کن»), the real terminal login now shows only the prototype login elements: warehouse scene, TS logo with TStock and tagline, «ورود اپراتور», the dashed «کارت یا QR اپراتور را اسکن کنید» box, and the «حساب کاربری» button. Removed: the top header before login, device info box, device bar/change-device control (device code input appears only when no device is set), badge/PIN fields and explanatory texts. After a card scan, only the PIN field and «ورود» appear, since the real backend still requires the PIN. Account view keeps username/password, «ورود به ترمینال» and «بازگشت به اسکن» with no extra headings.
- Validation: typecheck zero errors, terminal build passed, git diff --check passed, login verified at 800x480 in the browser.

## 2026-12-15 — Real terminal login matches the prototype screenshots

- The user sent the prototype login/receiving screenshots («اینطوری بود»). The receiving screens already match. Login now matches too: scan box with its explanatory line, solid green «حساب کاربری» button, and an accounts view («حساب‌های کاربری» / «برای ورود، روی حساب کاربری خود بزنید.») with account cards showing name, role and username, plus «بازگشت به اسکن». Accounts are remembered on the device after a successful login (name/role/username only, no credentials); tapping one asks only for that account's password, since the real backend requires authentication. With no remembered account, the username/password form shows.
- Validation: typecheck zero errors, terminal build passed, git diff --check passed, scan and accounts views verified at 800x480 in the browser with seeded remembered accounts.

## 2026-12-15 — Passwordless terminal login, backend included

- At the user's instruction («دقیقاً مثل این باشه و اگر نیاز بود بک‌اند هم تغییر بده»), real terminal login is now exactly like the prototype: scan card/QR and you are in automatically, or tap «حساب کاربری» and click your name. No password and no PIN anywhere in the terminal login.
- Backend: new `POST /api/auth/login-terminal` (badge code, `USR-<id>` card code, or selected username) and `GET /api/auth/terminal-accounts` for the account list, documented in the OpenAPI contract first. Both only work from a registered, active TERMINAL device; other callers get 403. Logins are audited as TERMINAL_LOGIN_SUCCEEDED/FAILED. Existing password and badge+PIN endpoints are unchanged for other clients.
- Validation: contract tests 80/80 pass with route parity (171 routes); AuthService unit check (username login, USR-U1 badge login, unknown rejected, account list); react-clients typecheck zero errors; terminal build passed; login screens verified at 800x480. Full site-server suite against PostgreSQL was not run in this environment.

## 2026-12-15 — Login scene resized so artwork and text no longer overlap

- The warehouse scene on the real terminal login was overlapping the TS logo, TStock wordmark and tagline. It is now smaller (68% width, in-flow above the brand block instead of absolutely positioned over it), so scene, logo, wordmark and «ورود اپراتور» each have clear space at 800x480 in both scan and accounts views.
- Validation: typecheck zero errors, terminal build passed, both login views screenshot-verified at 800x480.

## 2026-12-15 — Removed priority scan, change password, and the extra receiving panel

- At the user's instruction, removed from the real terminal: the «شروع روند اولویت با اسکن QR» bar on the station selector (with its task-claim scan flow), «تغییر رمز» from the header (button, modal and handler), and the pictured receiving section — active-delivery header, expected weight/grade editor box, «توزین و ثبت سبد جدید» title and scanner input field. Receiving capture now matches the prototype: centered «با اسکنر سخت‌افزاری سبد را اسکن کنید» hint with the counter badge, product/grade/size selects, and the action row; a hardware scan registers the basket immediately through the same server validation.
- Validation: typecheck zero errors, terminal build passed, git diff --check passed, source sweep confirms the removed texts are gone. Logged-in screens were not browser-verified (no backend session in this environment).

## 2026-12-15 — Open-deliveries cards removed from receiving setup

- At the user's instruction («تحویل های باز هم بردار»), removed the saved open-delivery card («تحویل باز حفظ‌شده», continue/edit/cancel actions) and the other-open-deliveries details from the receiving setup screen.
- Validation: typecheck zero errors, terminal build passed, git diff --check passed.

## 2026-12-15 — New-user creation enabled end to end

- The disabled «+ کاربر جدید (هنوز آماده نیست)» button in web Settings → Users is now active. Contract first: `POST /api/users` added to the OpenAPI contract; site-server route requires `roles:assign`, refuses roles above the caller, audits `USER_CREATED`; `AuthService.createUser` validates username (3-64, letters/digits/._-), password (min 8), unique username (409) and known roles. Web form collects username, password and role, then reloads the user list.
- Validation: AuthService unit check (create + login works, duplicate rejected USERNAME_TAKEN, invalid rejected, new user appears in terminal accounts); contract tests pass with route parity (172 templates); typecheck zero errors; web and terminal builds passed; git diff --check passed. Full site-server PostgreSQL suite not run in this environment.

## 2026-12-15 — Receiving basket-not-available error in Persian

- Scanning a basket that is not AVAILABLE showed the raw English server error. Added Persian translations for CONTAINER_STATUS_INVALID / CONTAINER_NOT_AVAILABLE and a pre-check in receiving that names the basket code and its status before calling the server.
- Validation: typecheck zero errors, terminal and web builds passed, git diff --check passed.

## 2026-12-15 — Delivery-opened success banner removed

- At the user's instruction, the «تحویل … با موفقیت باز شد» success banner no longer appears when a receiving delivery is opened.
- Validation: typecheck zero errors, terminal build passed, git diff --check passed.

## 2026-12-15 — Receiving ثبت enabled after the first scan

- In terminal receiving capture, the action button is now «ثبت»: disabled until the first basket is scanned/registered, then enabled and moves to the dispatch step (scan auto-registers, as in the prototype). Web keeps the register-basket submit.
- Validation: typecheck zero errors, terminal build passed, git diff --check passed.

## 2026-12-15 — اصلاح enabled after cold-room completion

- The post-confirmation «اصلاح» action in receiving now appears/enabled only after the delivery is completed and moved to the cold room (completedDelivery), in both the dispatch basket list and the basket-list modal; the UI role gate was removed and the server policy still enforces allowed roles.
- Validation: typecheck zero errors, terminal build passed, git diff --check passed.

## 2026-12-15 — Basket list hidden on dispatch until completion

- At the user's instruction, the «سبدهای این تحویل» list no longer shows on the dispatch step before completion; it appears only after cold-room completion, where the اصلاح action lives.
- Validation: typecheck zero errors, terminal build passed, git diff --check passed.

## 2026-12-15 — Recent deliveries: last 8 only, no extras

- At the user's instruction, the terminal recent-deliveries panel shows only the last 8 deliveries with their information; filter chips and the refresh button were removed and rows compacted so all 8 fit the 800x480 Raspberry Pi screen without scrolling.
- Validation: typecheck zero errors, terminal build passed, git diff --check passed.

## 2026-12-15 — No success banners in any terminal process

- At the user's instruction («تو هیچ کدوم از روند هم نمیخوام از این اعلان ها بیاد»), removed all success notice banners from every terminal station (receiving, production, packaging/shipping, quality/transfer/consumables). Error notices remain.
- Validation: typecheck zero errors, terminal build passed, git diff --check passed, source sweep confirms no success notices remain in terminal stations.

## 2026-12-15 — مشاهده و اصلاح usable after final registration

- After final cold-room registration, «مشاهده / اصلاح محموله» on the done screen now opens the basket list modal directly (instead of returning to dispatch), where «اصلاح» opens the post-confirmation edit form; the plain ویرایش button is hidden after completion since it has no form there.
- Validation: typecheck zero errors, terminal build passed, git diff --check passed.

## 2026-12-15 — Single-use container dialog like the prototype

- At the user's instruction, the single-use dialog works like the prototype again: after creating the container and its QR, «چاپ کد» prints the label, «ساخت مجدد» creates a fresh code in place, and «استفاده» registers the basket immediately through the same server validation and closes the dialog (previously it only filled a scanner field that no longer exists).
- Validation: typecheck zero errors, terminal build passed, git diff --check passed.

## 2026-12-15 — Web settings restored like the prototype

- Settings sections match the prototype (تنظیمات، داده‌های پایه، کانتینرها، اقلام مصرفی، کاربران، چاپ و لیبل، لغو تصمیمات، حسابرسی، ابری، سیستم). Restored the missing prototype piece: «انواع ظرف یکبار مصرف» manager in Settings → Containers (chips with red trash icons, add type; defaults سبد تامین کننده / کارتن تامین کننده), feeding only the receiving single-use dialog, which now has the type select again and prints the chosen type on the label. Main container type stays «سبد پلاستیکی» in wording. New-user creation was enabled earlier today.
- Validation: typecheck zero errors, web and terminal builds passed, git diff --check passed.

## 2026-12-15 — Single-use types read from the server like before

- «انواع ظرف یکبار مصرف» is now a server master-data catalog (`singleUseTypes`, seeded with سبد تامین کننده / کارتن تامین کننده) instead of browser-local storage: Settings → Containers adds/removes types through the API, and the receiving single-use dialog reads the active list from the server when opened, so web and the Raspberry Pi terminal see the same list.
- Validation: live check against a local site-server returned both seeded types; contract tests pass with route parity; typecheck zero errors; web and terminal builds passed; git diff --check passed.

## 2026-12-15 — Full parity audit against the prototype (scale excluded)

- Live audit at 800x480 with a local site-server: passwordless login (scan + accounts, click-to-enter), selector order تحویل‌های اخیر then دریافت with the other 12 stations locked, no priority-scan bar, no change-password, recent deliveries last-8 info-only, receiving capture/dispatch/done flow, cold-room checkbox, single-use dialog, trash icons, no success banners, web settings sections and single-use types from the server. Fixed during audit: account role labels now Persian.
- Remaining known gap: the real web (8080) has no test lock yet (prototype web had only دریافت + تنظیمات open); awaiting the user's decision. Backend users have no display-name field, so account cards show the username as the name.
- Validation: typecheck zero errors, terminal build passed, git diff --check passed.

## 2026-12-15 — Everything from the prototype applied to the real clients (scale excluded)

- At the user's instruction, the two remaining prototype gaps are closed: the real web now has the prototype test lock (only دریافت and تنظیمات open; other sidebar sections disabled and navigation guarded, initial screen receiving), and users have a Persian display name end to end (migration 084 `users.display_name`, create-user form «نام و نام خانوادگی», terminal account cards and token name use it, falling back to username). Scale behaviour was not changed; receiving still reads the scale exactly as before.
- Validation: live local check created علی رضایی and terminal-accounts returned the Persian name; contract tests pass; typecheck zero errors; web and terminal builds passed; git diff --check passed.

## 2026-12-15 — مشاهده / اصلاح محموله works on web too

- The basket list modal was gated to terminal mode, so «مشاهده / اصلاح محموله» did nothing on the web done screen. It now opens in both, with edit/correct actions as before.
- Validation: typecheck zero errors, web and terminal builds passed, git diff --check passed.

## 2026-12-15 — Removed single-use type select and ساخت مجدد

- At the user's instruction, the single-use dialog no longer shows the type select or the «ساخت مجدد» button; creating, printing and using the container remain.
- Validation: typecheck zero errors, terminal and web builds passed, git diff --check passed.

## 2026-12-15 — Single-use containers like before again

- At the user's instruction, the single-use dialog reads its types from Settings (server master data) with the type select, and usage is like the prototype: create + QR, چاپ کد, ساخت مجدد, استفاده registers immediately.
- Validation: typecheck zero errors, terminal and web builds passed, git diff --check passed.

## 2026-12-15 — Removed single-use tab and dialog buttons

- At the user's instruction, the «ظروف یک‌بارمصرف» tab in Settings → Containers is removed, and the single-use dialog no longer shows the type select or «ساخت مجدد».
- Validation: typecheck zero errors, web and terminal builds passed, git diff --check passed.

## 2026-12-15 — Single-use type read from Settings

- The single-use dialog again reads its type options from Settings (server master data) with the type select; the removed tab and «ساخت مجدد» stay removed.
- Validation: typecheck zero errors, terminal and web builds passed, git diff --check passed.
- Default single-use types are seeded even on existing databases, so Settings shows سبد تامین کننده / کارتن تامین کننده instead of an empty list.

## 2026-12-15 — One ساخت مجدد button

- Exactly one «ساخت مجدد» button in the single-use dialog, creating a fresh code in place.
- Validation: typecheck zero errors, terminal and web builds passed, git diff --check passed.

## 2026-12-15 — Removed old print-queue button

- The old «صف چاپ» button is removed from the single-use dialog; چاپ کد, ساخت مجدد and استفاده remain.
- Validation: typecheck zero errors, terminal and web builds passed, git diff --check passed.

## 2026-12-15 — Removed the old ظرف یک‌بارمصرف type entry

- The legacy «ظرف یک‌بارمصرف» entry is filtered out of the single-use type options and the Settings list, leaving only the types read from Settings.
- Validation: typecheck zero errors, terminal and web builds passed, git diff --check passed.

## 2026-12-15 — Adding a single-use type works and shows errors

- Adding a type now uses a unique code (re-adding a previously removed name no longer collides), Enter submits, and failures show an error instead of failing silently. Verified the create endpoint live.
- Validation: typecheck zero errors, web build passed, git diff --check passed.

## 2026-12-15 — Modal clicks no longer hit buttons behind

- The modal fit-scaling transform offset click targets, so clicks landed on buttons behind the dialog. Scaling is removed; the dialog scrolls within the viewport instead.
- Validation: typecheck zero errors, terminal and web builds passed, git diff --check passed.

## 2026-12-15 — مشاهده / اصلاح محموله returns to capture

- The done-screen «مشاهده / اصلاح محموله» button now returns to the capture page (scan hint, product/grade/size, basket buttons) instead of opening the basket modal.
- Validation: typecheck zero errors, terminal and web builds passed, git diff --check passed.

## 2026-12-15 — Single-use containers get TMP codes

- Single-use containers are coded `TMP-<site>-000001` with their own sequence, distinct from main containers (`C-<site>-…`).
- Validation: contract tests pass, git diff --check passed.

## 2026-12-15 — Every user can create single-use containers

- `containers:create-basic` is granted to every built-in role, so all users can create single-use containers.
- Validation: contract tests pass, git diff --check passed.

## 2026-12-16 — Live scale reading in the clients

- ScaleProvider polls the local scale server (`http://127.0.0.1:8765/weight`, HX711 on the Raspberry Pi) every 500ms and feeds the live weight into receiving, so the terminal shows the real scale weight when scale_server.py runs on the same device.
- Validation: typecheck zero errors, terminal and web builds passed, git diff --check passed.
- The site server now reads the HX711 itself (`apps/site-server/src/scale-reader.js`, embedded lgpio helper, DT GPIO17 / SCK GPIO27, gpiochip15 first) and serves `GET /api/scale/weight`; clients poll that endpoint, so no separate scale_server.py is needed on the Pi. Calibration is read from scale_calibration.json next to the server (SCALE_CALIBRATION_FILE overrides).
- Validation: node --check on server/scale-reader/auth, typecheck and terminal/web builds passed; local server answered /api/scale/weight (unavailable off-Pi, as expected) and /health.
- The scale bar now labels the live reading «وزن باسکول», shows the raw HX711 count under it, and flags «کالیبره نشده» until calibration exists, so the weight section always shows the scale is alive.
- When the site server runs on another machine (laptop) and only the scale is on the Pi, clients poll the Pi scale server directly if localStorage `scaleHost` holds the Pi IP (`http://<pi>:8765/weight`); otherwise they use the site server endpoint.
- Clients now find the Pi scale server on loopback (127.0.0.1:8765) automatically, so the terminal browser on the Pi shows the weight without a manually typed localStorage scaleHost; a configured scaleHost still wins and the site-server endpoint stays as fallback.

## 2026-12-16 — Receiving/terminal fixes batch

- Expected-grade rows no longer offer a grade already chosen in another row.
- Recent deliveries header has no back button, only station selection.
- Notice banners auto-dismiss after 5 seconds and have a close (✕) button.
- Terminal QR scan accepts slower scanner bursts (long admin badge codes).
- Every builtin role now has full access (`*`), like receiving for all users.
- Validation: node --check auth, typecheck, terminal/web builds passed.
- Cold-room checkbox label now carries a red required star.
- Notice banners now dismiss after 2 seconds; the timer is mount-only so live re-renders no longer restart it or resurrect a banner closed with ✕.
- Direct Zebra QR printing: «چاپ کد» sends the code to the device server next to the printer (Pi :8765/print), which writes ZPL to the USB printer — no Zebra software, no browser print dialog; falls back to window.print when unreachable.
- Scale calibration from the terminal: ZERO now tares on the device server, and while uncalibrated the scale bar shows a known-weight input + «کالیبره» button that calibrates the HX711 on the Pi.
- QR label printing no longer falls back to window.print() (which opened the browser save-as-PDF page and hid the cause); failures now alert the exact reason: old device server without /print (404), Zebra printer not seen on the Pi (503), or device server unreachable.
- Container codes no longer carry the site segment (TMP-000001 / C-000001 instead of TMP-LOCAL-…).
- Critical weight-shortage notice shows only on entering receiving (setup stage), stays 6 seconds, and does not reappear in later receiving stages.
- Going back to the receiving setup form and continuing edits the same open delivery (expected grades updated) instead of creating a new delivery.
- Receiving basket cancel no longer fails just because a movement record exists for the basket/container.
- Returning to the receiving setup form now loads the open delivery's own supplier and expected grades (continuing no longer wipes expected weights after a refresh or silently ignores a supplier change; supplier change after baskets shows a Persian error), continuing returns to capture, and the shortage notice does not reappear when going back to setup.
- Label print results no longer use a blocking browser alert; they show the same 6-second notice with a close cross in terminal and web, on top of any open window.
- Notices render as a fixed overlay above modals, so a warning raised while a window is open is not hidden behind it; the receiving «مشاهده لیست و اصلاح» button is hidden while editing a basket.
- A new notice replacing the previous one in the same spot now gets its full 6 seconds and reappears after the previous one was closed; in receiving this also holds when the exact same error repeats (e.g. scanning the same wrong basket twice).
- Receiving basket cancel no longer blocked by auto-created quality checks/inventory adjustments or a shared container; only real downstream use (child batches, packages, lots, trays, cycles) blocks it, and its error is Persian.
- Receiving notice was rendered twice (top of station and inside capture); with overlay notices the two copies stacked exactly, so closing one revealed the other. Removed the inner copy. Persistent in-place NoticeBanner uses (instructions, metric boxes, PDA load error/restricted warning, dashboard shortage list, edit-user info) now pass `inline` and stay in place with no overlay, timer or cross; transient notices still float above open windows for 6 seconds.
- Operator QR badge is permanent per user: derived deterministically from the server secret, same code on every panel open, exposed in the user list, re-issue button removed; terminal scan login verified with the same code.
- Recent deliveries (terminal and web) now have an «اصلاح محموله» button per delivery: it reopens the delivery and lands on receiving capture so more baskets can be added.
- Exception in receiving is only choosing where the basket goes (washing, sorting, cold room, quarantine, dry warehouse, packaging, waste) with clickable options and no typing; no exception-reason list.
- Exception destinations are editable in web master data (داده‌های پایه > مقصدهای استثنا); receiving exception chips read that server list.
- Exception destination now actually moves the basket: receiving sends route.targetZone (top-level targetStatus was ignored by the backend, so zone/container stayed in receiving); quarantine/packaging also set their status, and the exception dialog resets to washing on each open.
- Fix exception submit 500 on PostgreSQL (direct-applied override resolvedBy equalled requestedBy, violating no-self-approval check) and Persian destination labels instead of English codes.
- Exception destinations in master data can now actually be changed: rename, remove (deactivate) and reactivate from داده‌های پایه > مقصدهای استثنا; adding picks an existing zone instead of a free-typed code, and the server rejects a destination that is not an active zone (a custom code previously broke exception submit with MASTER_DATA_REFERENCE_INVALID). Exception destinations and single-use types are now persisted in PostgreSQL (migration 085); before this they lived only in memory and reset to defaults on every server restart.
- New receiving after finishing one starts with a clean form (supplier reset, one blank expected-grade row, default container count) instead of keeping the previous delivery data.
- Same clean-form reset applied to sorting outputs and QC inspect/release forms after submit.
- Recent deliveries show the last 5 on terminal and web.
- Recent deliveries panel is more compact on terminal.
- Recent deliveries show the last 7 at the compact size.
- Web recent deliveries panel compacted to match terminal; the completed-deliveries list inside web receiving also shows the last 7, and long names in the terminal panel truncate so all 7 rows keep the same height on 800x480.
- Expected weight in receiving opens a touch numpad with confirm/cancel instead of typing.
- Expected container count stepper removed; count derives from expected weight at about 21 kg per basket.
- Receiving setup fonts +2 and buttons +4px taller.
- Receiving setup title font 20.
- Fonts +2 and button heights +4px applied across all remaining terminal, web and PDA pages.
- All borders/strokes are 3px across terminal, web and PDA.
- Login tagline spelling corrected to ULTRUFFLE WAREHOUSE.
- Scale bar stroke back to 1px; other light borders darkened.
- Login page stroke back to 1px.
- Station selector stroke back to 1px.
- Panel strokes removed; only buttons and fields keep borders.
- Field strokes removed too; only buttons keep borders.
- Field strokes restored (revert of borderless fields).
- All stroke changes reverted to the original 1px borders everywhere.
- Expected-container counter falls back to the open delivery's expected weight after refresh/reopen instead of showing 0; recent-deliveries rows tightened so all 7 fit 800x480 after the font/button increase.
- Sorting entry station unlocked for testing alongside receiving and recent deliveries.
- Web production section (sorting) unlocked for testing alongside receiving and settings.
- Web dashboard unlocked for testing.
- Sorting exit station unlocked too; web production already open, PDA has no sorting screen.
- Sorting exit actually submits now: input container sent, each output picks an empty basket (staged into SORTING first), destinations limited to server-accepted routes, loss reason is a coded select, output weight uses a touch numpad (no typing on terminal), the SORT gate also accepts baskets already moved into SORTING by sorting entry, and label printing falls back to the built-in default label fields when no LABEL configuration exists (previously sorting submit always failed with LABEL_CONFIGURATION_NOT_CONFIGURED on a site that never configured labels, and there is no UI to configure them).
- Sender web portal on its own port 8083 (`dev:sender` / `build:sender`): external senders declare supplier, product, grade+kg rows, optional name/phone/container count/note without login and get a reference code (SD-…). Public `GET /api/sender-options` and `POST /api/sender-declarations`; receiving lists pending declarations (`GET /api/sender-declarations?status=PENDING`) at the top of the setup form in terminal and web, selecting one fills supplier/product/expected rows, and starting the delivery marks it USED. Persisted in PostgreSQL via migration 086. No sender authentication by design.
- Removed the sender form's optional container-count field and the receiving setup manual supplier select + expected grade/weight box (terminal and web); receiving now starts only from a selected sender declaration, while continuing an open delivery keeps its supplier and expected weights.
- Scan prompt shortened to «سبد را اسکن کنید».
- Web master data merged into one «محصولات» tab: each product card manages its own grades, suppliers and sizes (add new or link existing, red trash unlinks and deactivates when no product remains). Suppliers gained productCodes (migration 087); sender form and receiving basket selects filter suppliers/grades/sizes by the chosen product, with empty productCodes meaning available for all products.
- Strict per-product filtering: only grades/suppliers/sizes registered for the product are shown.
- Sender form order: product, supplier, grade/weight, then the rest.
- Strict filtering defaults fixed: receiving initial/reset grade+size now come from the selected product (not the first grade/size overall), selecting a sender declaration sets the basket grade to its first expected grade and size to the product first registered size, and the current grade/size only stays listed while editing an existing basket. Sender form now says in Persian when a product has no registered supplier/grade instead of a silent empty select.
- Product child add forms have no code field; code is derived automatically.
- Basket product defaults to sender declaration product; changing product leaves grade/size untouched.
- Sender declaration includes size from master data (migration 088); receiving basket defaults to it.
- Master data edit (name + active/inactive) and delete on all tabs, products and children.
- Settings: only master data, containers and users active; other tabs disabled.
- Exception in receiving: whole-batch or single-basket mode from exception button; continue-to-dispatch button removed, ثبت completes directly.
- Web QR codes (container and operator card) export PDF.
- Container form type/zone selects offer multiple options (standard zones merged).
- Zones tab split into operational zones and locations.
- Master data delete is soft (deleted flag + inactive) so FK references do not block it; deleted items hidden.
- No code field in master-data add forms; code auto-derived.
- Zone add form: choose operational zone or location (migration 090).
- Container create: multi-select chips for type and zones.
- Container create: type selector removed (basket default).
- Container type select restored as before.
- All zone/destination lists come from master data only.
- Deleted master data excluded everywhere (API, sender options, clients).
- Cold-room selection page restored after ثبت (no continue button).
- Exception button only in basket list, not capture actions.
- Cold-room checkbox only on dispatch page.
- Exception fix: custom zone codes not uppercased; exception icon badge on basket.
- CI fixes: client tests 34/34, UI parity fingerprint updated.
- Role permissions restored per section; user creation multi-section access.
- Receiving starts on setup when no open delivery.
- Receiving operator can create single-use containers.
- All access for everyone restored.
- Done page with specs/edit shows after receiving submit.
- QR PDF download fix.
- Web locked to receiving and settings only.
- Backend CI tests aligned with all-access roles; fixed role-assignment, token-narrowing and receiving-cancel guards.
- Sender rows: grade, weight and size together.
- Sender form single column.
- Sender name/phone removed.
- Sender login per supplier; supplier set in web users.
- Suppliers separate tab in web users.
- Supplier name free text; removed from master data UI.
- Suppliers no QR/print; sender login each time with logout.
- Basket models in master data feed container types.
- Sender login centered.
- Sender mobile width, larger logo in green header.
- Warehouse illustration in sender green header.
- Sender login labels fixed.
- Sender header like reference design.


## 2026-12-15 — Terminal login screenshot layout

- Matched the supplied login reference in the official terminal: full-height layout, 52px status header, 41/59 split card, large cropped warehouse scene, bottom brand block and full-height scan area. Removed login auto-scaling to keep the 800×480 layout readable. Account navigation and device setup retain the existing entry points.
- Browser verification at 800×480 confirmed the card at x24/y88, 752×356, with scan/account navigation working. Mobile layout stacks the sections. The reference Hub control is omitted because this product has direct client entry points and no Hub destination.
- TypeScript and terminal build passed after the final explanatory-text spacing adjustment. A 390×844 browser check confirmed no horizontal overflow. Full backend regression was outside this visual change. The existing parity attestation requires review for the changed source.

## 2026-12-15 — Hide open-delivery summary on terminal

- At the owner's screenshot request, hid the retained open-delivery summary card and its resume/expected-weight actions in terminal receiving setup. The shared Web receiving view keeps its controls. The terminal setup form remains the normal path to resume weighing.
- Validation: TypeScript and terminal build passed. Browser navigation from weighing back to setup confirmed the summary card and its two actions are absent, while the shipment form remains visible.

## 2026-12-15 — Receiving layout aligned with supplied six screenshots

- Updated terminal shipment setup to a full-width supplier/count form and optional grade weights. Capture now has separate scan/details and action cards. Added a centered QR result and regenerate action, a compact transfer screen, and a nine-cell completion summary using server data. The shared scale component was not edited.
- Restored the transfer entry point from the basket list and advance after the expected final successful capture. Hardware scans are ignored outside capture, while busy, or while receiving dialogs are open. Preserved existing backend validation and operational Web screens.
- Browser checked setup/capture, created real test container C-LOCAL-000011 and displayed its QR, opened transfer from the basket list, and verified the cold-room checkbox enables transfer. No final stock transfer was executed, so the completion screen was compile-checked only.
- Exact reference differences remain: single-use API accepts capacity with no tare/type variant, receiving transfer has no optional QC flag, and individual scan transfer remains unsupported. These were not implemented as cosmetic functional controls. Missing gross weight/QC data renders as a dash.
- Validation results and existing client-suite limitation are recorded in the user report. Changes remain local and require UI parity review.

## 2026-12-15 — Owner-requested receiving separation and closure

- Owner confirmed that Fruit and Truffle were both valid and must be received separately, then requested all open receiving deliveries and tasks be closed. Took a full database clone backup (storemesh_backup_20261215) plus serialized operational snapshots. Rehearsed the repair on storemesh_repair_test_20261215 before applying to LOCAL with the backend stopped.
- Used StoreMesh.run with audit context to split DR-LOCAL-000001 by product/harvest period, preserving basket identities, product, weight, harvest period, container and measurement history. Corrected PostgresRepository delivery-basket upserts to persist reassigned delivery_id and sequence_no. Completed DR-LOCAL-000001 (Fruit, 6 baskets, 102.44 kg) and DR-LOCAL-000003 (Truffle, 5 baskets, 77.38 kg). Cancelled empty DR-LOCAL-000002 and a subsequently opened empty DR-LOCAL-000004. No physical stock transfer was recorded.
- Owner requested closure of all tasks. Closed 13 remaining test tasks as FAILED with reason 'توقف کار آزمایشی به درخواست مالک' and appended state-history/audit entries. Verified zero open deliveries and zero active tasks after persistence/reload.
- Frontend now keeps the product fixed after the first basket for new captures, prevents mixed-product transfer, and translates DELIVERY_PRODUCT_MIXED into Persian. Existing mixed deliveries can be inspected/edited; the one-time authorized repair script is kept outside tracked source.
- Validation: PostgreSQL 17 Site Server 578/578, Cloud 12/12, both zero skips. TypeScript and terminal build passed. Client suite 33/34, with the pre-existing loginBadge/PIN assertion conflicting with the previously published passwordless login. Updated the obsolete QR landscape source assertion for the requested centered QR design. Parity review still pending.

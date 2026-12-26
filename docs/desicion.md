# Decision record

## DEC-GOV-001 — shared team branch

- Date: 2026-12-10; owner: Abolfazl; status: approved policy; rulesets active, non-admin enforcement test pending.
- Context: non-technical collaborators use coding agents and need a shared baseline while the owner controls integration and release.
- Decision: ordinary team members and agents use only `team/development`; no new branches except a local tracking branch for the existing remote branch. Abolfazl may create authorized infrastructure and integration branches. `main` remains the stable default branch. Agents need explicit authorization for commit, push, merge and deployment.
- Rationale: simplify collaboration while limiting changes outside the shared branch.
- Consequences: coordinate shared files, fast-forward pushes and conflicts; GitHub rules and individual access must be verified before access. Earlier instructions in CONTRIBUTING and README to create feature branches are superseded for ordinary team members; historical branches remain preserved.

## DEC-GOV-002 — development priority

- Date: 2026-12-10; owner: Abolfazl; status: approved direction.
- Context: distribute the baseline without treating prototype acceptance as production readiness.
- Decision: (1) distribute Stable baseline, (2) complete onboarding and access controls, (3) prepare infrastructure independently, (4) continue UI and backend development in parallel, (5) integrate after readiness and acceptance.
- Rationale: protect existing work while unblocking coordinated development.
- Consequences: deferred integration and infrastructure work remain in [status](status.md); production release requires separate acceptance. Historical UI-first integration sequencing is superseded where it conflicts with this priority; approved requirements and UI stabilization before final integration remain applicable.

## DEC-MVP-001 — First operational pilot and integration-first delivery

- Date: 2026-12-13; owner: Abolfazl; approved direction in the owner's conversation: consolidate existing work, deliver a limited operational version to users first, then develop from feedback. The [active roadmap](roadmap.md) defines the execution scope and separate pilot gates.
- Supersedes only the sequencing in DEC-GOV-002 and earlier UI-first/infrastructure phase order where it blocks consolidation for this pilot. DEC-GOV-001, approved product requirements, security/data integrity, full applicable regression requirements and Production acceptance remain in force. Phase 4's full gate remains NO-GO; no Phase 5 or Production approval is implied.
- Owner-controlled local integration worktree on Debian: integration/mvp-consolidation at fdb580365248b2ecc2bd154394a4bd0bb6cdd35b. Ordinary contributors continue on team/development. Preserve Arch source worktrees and snapshots; no automatic merge, rebase or replacement of team work. No commit/push/merge/deployment authority inferred.
- Target is single-site Docker-first hybrid, real Site API/PostgreSQL 17 and React clients, Receiving through Inventory/Traceability, with restricted test accounts and synthetic data; Cloud runtime remains disabled. Exact exposed operations, cold-room/quality policies, test users and access environment require verification/approval before delivery. No new business rule is approved by this planning decision.
- Product-source precedence carried forward from the owner instruction recorded in the infrastructure decision register: explicit business-owner decision > approved Prototype > approved specification > contract > implementation. Prototype simulation is not an authorization to bypass security, hardware validation, persistence or traceability. Keep B01–B14 pending; resolve only pilot dependencies before pilot, keep others deferred.

## DEC-UI-001 — Prevent Figma / operational UI drift

- Date: 2026-12-13; owner: Abolfazl; approved engineering direction in the owner's conversation: synchronize the latest approved Figma design with the operational UI and prevent recurrence of design/implementation drift.
- Decision: one coordinated change, exact reference and operational source fingerprints, actual visual/workflow comparison of affected Hub/Web/Terminal/PDA, recorded reviewer acceptance, and the mandatory [UI parity gate](ui-backend-change-control.md#current-ui-parity-gate) in existing frontend CI. Design-only work remains pending until synchronized or explicitly deferred outside the approved accessible scope.
- Consequence: current MVP-02 returns to BLOCKED for final UI parity and remaining Pre-UAT. Preserve real backend/security/device validation and all prior work. This is not approval of unresolved product rules, new features, publication, a GitHub protection change, or Production. Existing DEC-MVP-001 and branch authority remain unchanged.

- Final owner clarification (2026-12-13): one Frontend and one Backend; no separate preview/demo/prototype application or preview runtime. Figma is the primary approved design and workflow authority, not a second application. Complete the migration during MVP-02 into the single maintained Frontend at `apps/react-clients` (Hub, Web, Terminal, PDA) and the existing Site API at `apps/site-server` with PostgreSQL 17. One official frontend origin serves all device entry paths; separate device layouts/build targets may remain internal to that frontend. Use the actual product in an isolated synthetic test environment for development, evaluation and owner review. No mock operational data/authentication or preview-only frontend.
- Keep `apps/figma-make-ui` at the pinned design reference (starting reference e53ce4a43030ab07fa2fb510ca98d1e1568419fb), and preserve legacy clients and Cloud code/history as reference, compatibility or deferred work. They must not be a second official product runtime or parallel UI development track. Future approved Figma changes are applied directly to the single Frontend with corresponding tests; do not overwrite integrated operational code with a new export. This supersedes long-term synchronization of two applications and any proposal for a separate preview mode. All security, business-rule, evidence and publication boundaries remain unchanged.

- Final owner refinement (2026-12-13): remove the Hub entirely from the official product. Keep one maintained frontend source with three independently structured/buildable/runnable services (Web, Terminal, PDA), each with its own direct URL and device-specific entry/layout, sharing core/UI code and communicating with the one active Site Backend via its API/contracts. No mandatory gateway page, no separate preview runtime, no separate copy of the domain/data per client. Existing Compose owns Site Server and PostgreSQL; the frontend launcher manages only the selected frontend services. This supersedes the earlier requirement for a Hub or one frontend origin. Keep pinned Figma/legacy/Cloud source history; no new backend microservice split is authorized.

## DEC-UI-002 — Replace the operational interface with the selected Figma Make UI

- Date: 2026-12-14. Source: explicit clarification by Abolfazl in chat: «میخواهم figma-make-ui جایگزین ظاهر عملیاتی کنونی بشه ... هر چیزی که میمونه یا ناقص هستش میره برای بعد ... به عنوان بدهی فنی و TODO ثبت کن».
- Decision: the UI in `apps/figma-make-ui` at `e53ce4a43030ab07fa2fb510ca98d1e1568419fb` is the selected interface to operationalize and replace the current operational appearance. Use the complete selected tree, including earlier Terminal/shared changes; the last commit alone is not the migration scope. The existing operational appearance is not the design baseline. Rebranding, recoloring or porting a few controls does not complete this replacement.
- Highest next implementation priority: `UI-REPLACE-01` in `docs/status.md`. Start with Terminal, then the affected Web and PDA surfaces. Reuse the selected layouts, components, assets and visible interaction structure in the one maintained frontend, `apps/react-clients`, with independently structured/buildable/runnable Web, Terminal and PDA entries. No Hub and no parallel preview or operational copy of Figma Make.
- Preserve the real integration already achieved: `apps/site-server`, PostgreSQL, API contracts, authentication, registered devices, station/session ownership and existing data protections. Adapt the selected UI to these services; fake data, fake success and prototype authentication are not implementation of this decision. Do not infer new business rules from an export.
- Incomplete screens, actions, integrations and remaining technical work go into the explicit debt/TODO register in `docs/status.md`, with a source/target, observable completion criterion and responsible role. They are the first follow-up backlog after replacement, ahead of new feature expansion. Broad frontend/backend refactoring stays after the initial pilot/UAT; minimum extraction needed to wire the new UI is part of replacement.
- A deferred item is not implemented or accepted. Keep unavailable actions clear in the operational UI. Record the actual migrated scope and its remaining gaps; do not turn historical tests or a new fingerprint into acceptance of a replaced candidate. Owner review and actual evidence still determine the UI parity result.
- Authorization in this clarification: record the decision, priority and TODOs only. Product code and runtime execution are not started by this documentation change. Commit, push, merge and deploy are not authorized.
- This decision supersedes conflicting descriptions of the next implementation priority or of preserving the old operational appearance. DEC-UI-001's single frontend/three direct services/one backend architecture, removal of Hub, existing business decisions B01–B14 and historical evidence remain in place.

## DEC-GIT-002 — permanent two-branch repository policy

- Date: 2026-12-14; owner: Abolfazl; status: approved direction.
- Context: the repository accumulated temporary integration, infrastructure and fix branches while team members and coding agents need one shared development baseline and one stable release baseline.
- Decision: the permanent repository must contain exactly two branches: `main` (stable) and `team/development` (all team development and integration). Contributors and agents work only on the existing `team/development`; no feature/fix/integration/infrastructure/personal branches are created. `main` changes only through a separately owner-authorized release PR. Existing legacy branches/worktrees are transitional source material until all unique commits and local changes are reviewed and safely transferred. The current Skill redesign and repository consolidation/cleanup deliveries must leave `main` unchanged and must not merge to it.
- Supersedes: the branch-creation exception for owner-controlled integration/infrastructure branches in DEC-GOV-001, for future permanent workflow. Existing branches are not deleted by this decision; deletion requires exact inventory, transfer proof, recoverability and explicit owner approval.
- Consequences: one shared development lane requires bounded tasks, file ownership, coordinated sequential pushes, integration review, and read-only branch/worktree inventory. GitHub protections must be separately verified; documentation/Skill is not enforcement.

## DEC-GIT-003 — feature branches to team/development and release to main

- Date: 2026-12-26; owner: Abolfazl; status: approved policy.
- Context: the team adopted the company-wide UltratruffleCO 6-skill engineering suite (`ultratruffle-core`, `ultratruffle-frontend`, `ultratruffle-backend`, `ultratruffle-data-contracts`, `ultratruffle-infrastructure`, `ultratruffle-quality`) and onboarding workflow (`docs/onboarding/`), and requires isolated branches per contributor or feature before integration and testing.
- Decision:
  1. `team/development` (integration and testing) and `main` (production/stable) remain the two permanent repository branches.
  2. Every contributor or feature creates a short-lived branch from latest `origin/team/development` (`feat/<name>-<task>`, `fix/<name>-<task>`, `docs/<name>-<task>`, `test/<name>-<task>`).
  3. After bounded implementation and a mandatory Fresh Review Session (`ultratruffle-quality`), changes are submitted via Pull Request to `team/development`, where they are reviewed, merged, and tested.
  4. Verified and approved changes on `team/development` are promoted to `main` (production) exclusively via an owner-approved release Pull Request (`team/development` -> `main`).
  5. Direct pushes and force pushes to `team/development` and `main` are prohibited; AI agents remain strictly prohibited from executing `git commit`, `git push`, `git merge`, `git reset --hard`, `git clean -fd`, `git push --force`, `git rebase`, or deployments without explicit authorization.
- Supersedes: the "no feature/fix branches; work directly on `team/development`" restriction in DEC-GOV-001 and DEC-GIT-002, and replaces the monolithic `storemesh-team-development` skill with the six `.agents/skills/ultratruffle-*` skills. Historical records remain preserved.
- Consequences: parallel work stays isolated on short-lived task branches while `team/development` acts as the integration and test gate ahead of production (`main`). Actual GitHub branch protections and CI checks should be verified separately.

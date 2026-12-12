# Open task register

Statuses are open unless explicitly stated. Acceptance requires recorded evidence; priorities are planning priorities.

| ID | Priority | Status | Owner | Acceptance criteria |
| --- | --- | --- | --- | --- |
| GOV-01 | P0 | In progress: publication and CI pending | Abolfazl | Publish docs and CI, verify Actions, confirm accounts before invitations and test enforcement with a non-admin identity. |
| INF-01 | P1 | Open | Abolfazl | Prepare infrastructure independently with reviewed plan; no implementation in onboarding. |
| INF-02 | P1 | Open | Abolfazl | Resolve legacy launcher and workspace paths and verify documented startup. |
| INF-03 | P1 | Open | Abolfazl | Validate Docker Compose configuration and actual services. |
| INF-04 | P1 | Open | Mohammad Hossein | Validate PostgreSQL 17 migrations, backup and restore with evidence. |
| API-01 | P1 | Open | Mohammad Hossein | Align API contracts and route parity; pass required tests. |
| SEC-01 | P1 | Open | Mohammad Hossein | Validate authentication and authorization against approved requirements. |
| SEC-02 | P1 | Open | Abolfazl | Establish secrets management and access review without exposing values. |
| OPS-01 | P2 | Open | Abolfazl | Define and validate monitoring and observability. |
| INT-01 | P1 | Ready for review (single combined local commit on team/development, push pending; full report in `docs/int-01-work-report-2026-12-12.md`): backend (`apps/site-server/src/*`), migrations `081`–`083`, `packages/contracts`, and modular `apps/react-clients` (extracted Figma molecules wired to real APIs, station-scoped sessions, universal viewport-adaptive terminal and auto-fit modals; classic `web`/`terminal`/`pda` untouched at `7f9bac2`) validated on real PostgreSQL 17 (`DATABASE_URL`) with zero skips (`site-server`: 566/566, `cloud`: 12/12, `web`: 109/109, `terminal`: 31/31, `pda`: 14/14, `contracts`: 80/80 + 169/8 route parity, `react-clients`: typecheck + `build:all` + 24/24 + `npm audit` 0 high vulnerabilities) | Mohammad Hossein | Review and authorize push of combined commit to `team/development`. |
| INT-02 | P1 | In progress (local, uncommitted): categories 1 (receiving), 4 (password-free terminal login, station icons, 800x480 fit origin) 2 (sorting entry/exit), 3 (washing entry/exit) 5 (settings: real container QR codes, editable container types, live receiving wiring) and 6 (official web/PDA/terminal UI/UX fixes) ported and validated 2026-12-10; all six migration categories were ported and, with the user's explicit approval, published on 2026-12-10 in commits `7be255b` and `6a00eb4`; pending owner review and acceptance; integration pending owner review | Ilia | Review Ilia UI changes against approved reference and acceptance before integration. |
| INT-03 | P1 | Deferred | Abolfazl | Integrate UI/backend only after readiness, approved rules and acceptance. |
| UI-01 | P2 | Open | Yahya | Resolve Vite config compatibility and bundle-size warnings; measure build. |
| DEC-01 | P1 | Open | Abolfazl / management | Resolve Persian RTL versus English specification discrepancy without silently changing requirements. |
| CAND-01 | P1 | Candidate defect, not verified on Stable | Mohammad Hossein | Investigate reported acceptance of unknown basket identifier in candidate integration; reproduce and validate correction. |
| CAND-02 | P2 | Candidate defect, not verified on Stable | Ilia | Investigate reported reduced terminal readability at 800×480 in candidate; validate on target. |
| CAND-03 | P2 | Candidate coverage gap, not verified on Stable | Yahya | Complete applicable Playwright coverage and record results. |
| CAND-04 | P2 | Candidate evidence gap | Abolfazl | Identify and execute two previously unexecuted tests; record results. |


## Local UI validation — 2026-12-12

- Terminal login artwork: user-requested edge alignment, dock cargo occlusion and smaller size implemented locally on team/development; ready for visual review. Build, dependency audit and 800x480 browser layout check passed. TypeScript remains blocked by 2 errors in unchanged WebApp.tsx; see the journal entry. Publication authorized by the user on 2026-12-12; no new decision.

# Open task register

**Phase 1: پذیرفته‌شده توسط مالک، فقط برای توسعه محلی تک‌سایتی.** شواهد در `/tmp/storemesh-operational-20261210204435-66141` ثبت شده‌اند. این نتیجه پذیرش production، ادغام قابلیت‌های معوق یا مجوز شروع Phase 2 نیست؛ تصمیم‌های سردخانه و QC و سایر موارد باز حفظ می‌شوند.

2026-12-11: corrected Phase 1 stabilization candidate passed the isolated operational runner and all mandatory suites with zero failures, cancellations and skips; evidence `/tmp/storemesh-operational-20261210204435-66141`. Technical recommendation: GO for the approved development stabilization scope, subject to owner acceptance; Phase 2 remains NO-GO without separate authorization. Deferred integration and product decisions remain open.

Phase 1 scope is now **Backend Foundation and Stabilization**, approved by the user under DEC-INF-003. Feature transfer is deferred; acceptance remains pending all requested validation. Phase 2 remains NO-GO.

Latest retained foundation evidence confirms contracts 80/80, Site 553/553, Cloud 12/12, all zero failures/skips, and 162/8 parity. A new isolated operational runner and container-mutation rollback test are prepared but unexecuted; they cover only part of the remaining acceptance scope. SIGTERM, real schema upgrade, Receiving without Cloud, operational restore and Site restart remain pending. Phase 1 acceptance and Phase 2 are NO-GO.

Update: host evidence `/tmp/storemesh-operational-20261210185737-45222/rollback.log` confirms the container creation rollback/retry test passed 1/1, zero failures/skips; its P0001 error was intentionally injected. Receiving rollback and the other operational scenarios remain open.

Operational runner now also executes mandatory regression suites with explicit exit/count checks, but prints remaining unimplemented scenarios and exits 2. Updated runner has not been executed. Full one-command acceptance remains unavailable.

An actual Site child-process Receiving HTTP regression is prepared and wired into the runner, but was not executed: approval review for the real PostgreSQL run failed with HTTP 404. It does not cover all mandatory scenarios. Syntax and diff checks passed; Phase 1 and Phase 2 remain NO-GO.

Additional Receiving rollback, deterministic database-lock SIGTERM and operational restore comparison implementations are prepared but NOT_EXECUTED. A supported historical schema boundary has not been established. Full QC coverage and complete one-command acceptance remain NOT_IMPLEMENTED. Phase 1 and Phase 2 remain NO-GO.

Owner clarified the development-only upgrade scope. Runner now includes a reconstructed schema-079-to-080 development scenario, existing QC enforcement test and unconsumed measurement recovery test; each is NOT_EXECUTED against PostgreSQL. One host entry point is prepared but not end-to-end verified. Phase 1 and Phase 2 remain NO-GO pending actual evidence and corrections.

Current static checks and non-Docker contracts passed; the entry point has not been run on this candidate. Evidence for QC, measurement recovery, in-flight shutdown, development upgrade and operational restore remains pending; no runtime defect has yet been confirmed or corrected.

Host runner `bash scripts/validate-phase1-foundation.sh` is prepared but not executed. It is partial: graceful in-flight shutdown, Site restart, older-schema upgrade, operational backup/restore and end-to-end Receiving/Inventory without Cloud remain pending. See journal for actual evidence and limits.

The host reported a failed marker run; the runner now separates committed setup from rollback, verifies both rows explicitly, checks TCP readiness and pipefail, and refuses to overwrite an existing evidence directory. Corrected host execution remains pending; marker checks cover database behavior only.

Two subsequent host runs failed Site (450 pass, 103 fail, 0 skip) because requests targeted old host ports after container restart; retained containers map to different ports and their PostgreSQL was running. Runner now refreshes DATABASE_URL and checks host connectivity, identity and a run-specific marker with the project's pg driver before suites. Corrected execution is pending; prior failures are not application-test passes.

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
| INT-01 | P1 | Open | Mohammad Hossein | Review and selectively integrate applicable Hossein changes with evidence. |
| INT-02 | P1 | Deferred | Ilia | Review Ilia UI changes against approved reference and acceptance before integration. |
| INT-03 | P1 | Deferred | Abolfazl | Integrate UI/backend only after readiness, approved rules and acceptance. |
| UI-01 | P2 | Open | Yahya | Resolve Vite config compatibility and bundle-size warnings; measure build. |
| DEC-01 | P1 | Open | Abolfazl / management | Resolve Persian RTL versus English specification discrepancy without silently changing requirements. |
| CAND-01 | P1 | Candidate defect, not verified on Stable | Mohammad Hossein | Investigate reported acceptance of unknown basket identifier in candidate integration; reproduce and validate correction. |
| CAND-02 | P2 | Candidate defect, not verified on Stable | Ilia | Investigate reported reduced terminal readability at 800×480 in candidate; validate on target. |
| CAND-03 | P2 | Candidate coverage gap, not verified on Stable | Yahya | Complete applicable Playwright coverage and record results. |
| CAND-04 | P2 | Candidate evidence gap | Abolfazl | Identify and execute two previously unexecuted tests; record results. |

## Phase 0 / Phase 1 — 2026-12-10

Phase 1A is BLOCKED in the agent sandbox: Docker socket access and GitHub network access fail despite the user's separate successful host verification. PostgreSQL baseline suites have not run; Phase 1B application integration is blocked pending recorded host results. Contract tests passed 52/52 with zero skips, parity 162 Site and 8 Cloud. See the Phase 1A journal entry; INF-P1-08 remains unresolved.

Update: host evidence now confirms fresh migrations through 080 and baseline suites on PostgreSQL 17.12: Site 553/553 and Cloud 12/12, both zero skips; host contract 80/80, zero skips. Integration is not yet complete and post-change PostgreSQL validation remains unavailable within the sandbox. Investigate the three ended-pool persistence errors printed during the passing Site suite. Other Phase 1 acceptance checks remain open; see journal.

Phase 1B investigation: a deterministic mock reproduces the ended-pool queue race; the label configuration PostgreSQL test is a strong candidate, but individual host messages are not yet attributed. Targeted real-PostgreSQL reproduction and migration tracking query are pending on the host. Affected integration remains blocked; no candidate has been transferred.

Update: host isolated the three warnings to the label configuration test and verified all six historical migration tracking rows. The test now flushes before reload/close and asserts persisted exception; the corrected version and required full PostgreSQL suites remain pending host execution. No backend capability has been transferred.

Further update: host validated the corrected targeted test (1/1) and full PostgreSQL suites (Site 553/553, Cloud 12/12), all zero skips, with no ended-pool messages. Separate agent PTY still cannot access Docker socket or the localhost test port. No backend capability has been transferred; remaining Phase 1 work is open.

Session candidate: the resume timeout defect is reproduced, but a complete change must address current non-idempotent HTTP transitions and terminal callers that send no key; changing those clients conflicts with the protected UI scope. Selection and integration remain blocked pending a compatible contract-first approach and coordination. See journal.

Host confirms the new disposable PostgreSQL container answers SQL as version 17.12 and maps port 127.0.0.1:32768. Its fresh migrations and further candidate validations remain pending.

First Backend increment: NO-GO. Session resume requires coordinated idempotency-compatible terminal changes; candidate 081 measurement binding and receiving edit behavior lack sufficiently specific approved rules. Runtime shutdown drain is unverified and is a separate risk from the fixed test teardown. Owner decision required on measurement binding and proposed stabilization-only Phase 1 scope; product decision on cold-storage/QC remains open. See journal.

INF-01 در جدول تاریخی با DEC-INF-001 به P0 زیرساخت ارتقا می‌یابد؛ سایر ردیف‌ها و تاریخچه حذف نشده‌اند. نتیجه فاز صفر: GO مشروط برای شروع Phase 1؛ اجرای پایگاه واقعی و پذیرش عملیاتی هنوز تأیید نشده است.

| شناسه | اولویت | وضعیت | وابستگی و معیار پذیرش |
| --- | --- | --- | --- |
| INF-P1-01 | P0 | باز | دسترسی ایمن Docker/PostgreSQL 17 و شبکه رجیستری؛ پایگاه توسعه پایدار و پایگاه تست مستقل؛ هیچ حذف volume موجود. |
| INF-P1-02 | P0 | باز | Compose تک‌سایت localhost، health/readiness، migration و restart؛ Cloud خاموش و Outbox پایدار؛ حفظ Compose و CI موجود Cloud. |
| INF-P1-03 | P0 | باز | اجرای کامل Site و Cloud بر PostgreSQL 17 واقعی، صفر skip، قرارداد و parity؛ ثبت commit و نتایج. |
| INF-P1-04 | P0 | باز | سناریوهای Receiving/Inventory و rollback، duplicate، restart، audit/outbox با کاربران ساختگی و مجوز واقعی مطابق journal. |
| INF-P1-05 | P1 | باز | بررسی گروه‌های ADAPT با قرارداد، مشخصات، migration و تست؛ بدون ادغام دسته‌جمعی. |
| INF-P1-06 | P1 | باز | اصلاح و آزمون launcher/seed بدون تخریب داده؛ restore واقعی در پایگاه disposable. |
| INF-P1-07 | P1 | باز | تأیید live شاخه‌ها، PR #2 و CI و شاخه‌های جدید با دسترسی معتبر؛ حفظ کار سایر worktreeها. |
| INF-P1-08 | P1 | باز | تعیین مرجع قطعی اختلاف مقصد سردخانه و وضعیت QC بین prototype و backend با مالک محصول؛ بدون فرض قاعده. |

## Phase 2 — local infrastructure (2026-12-11)

Phase 2 implementation is authorized; owner acceptance and Phase 3 are not authorized. The single-site Compose runtime, local setup/launcher, synthetic seed and isolated validation are implemented. An end-to-end Docker run at `/tmp/storemesh-p2-20261210205926-91066` passed startup, Receiving, PostgreSQL persistence, restart, recovery after database outage and independent Phase 1 suites; the test-isolation comparison was subsequently strengthened and requires the final rerun recorded in the journal. Deferred backend features, cold-storage/QC decisions, UI integration and production deployment remain unchanged.

### Phase 2 final technical validation

The final implementation candidate passed the complete isolated Docker runner `/tmp/storemesh-p2-20261210210512-129782` (exit 0), including authenticated role denial on the Compose service, Receiving, restart, failure/recovery, repeat setup/seed, migration 080 and data isolation. Nested Phase 1 evidence is `/tmp/storemesh-operational-20261210210601-136333`: contracts 80, Site 553 and Cloud 12 passed with zero failures, cancellations or skips; five operational cases passed individually. Technical recommendation: GO for Phase 2 local-development scope, subject to owner acceptance. Phase 3 is NO-GO without separate authorization. `graphify update .` could not run because graphify is not installed; no graphify graph was present.

### Owner acceptance — Phase 2

The owner accepted Phase 2 for local single-site development only, based on `/tmp/storemesh-p2-20261210210512-129782` and `/tmp/storemesh-operational-20261210210601-136333`. The prior statements that owner acceptance was pending are historical. Phase 3 remains unauthorized; production readiness, Cloud runtime, final UI integration, deferred Backend changes and outstanding cold-storage/QC decisions remain outside the acceptance.

## Phase 3 database lifecycle — in progress

The owner authorized local database lifecycle implementation. Database inspection, migration, backup verification and isolated-database restore commands and a consolidated validation entry point are prepared. Real Docker execution of the Phase 3 runner remains pending: automatic approval review returned HTTP 404 before execution. Do not treat preparation or prior Phase 2 results as Phase 3 validation. Phase 3 acceptance and Phase 4 are NO-GO pending actual evidence. No destructive reset is implemented; product decisions and deferred work remain open.

Static follow-up: a mock regression exposed a CLI dispatch error, which was corrected; sandbox child-process creation then returned `EPERM`, so that regression and all real PostgreSQL scenarios remain unverified. Run `bash scripts/validate-phase3.sh` on the authorized host. GO is not established by syntax checks.

The pure migration-state checks passed 2/2, zero skips; real lifecycle and process-dependent validation remain pending.

### Phase 3 targeted recovery — current result

The complete corrected candidate passed `/tmp/storemesh-phase3-20261212045258-1787758` with exit 0. Contracts 80/80, Site 553/553 and Cloud 12/12 passed without failures, cancellations or skips; lifecycle static and subprocess tests passed 2/2 and 1/1. Operational backup and isolated restore, authenticated restored Site read, migration and preservation checks passed. INT and TERM were separately verified as interrupted exits 130 and 143. The previous NOT_EXECUTED and NO-GO entries above are historical. Technical recommendation: GO for Phase 3 local-development scope subject to owner acceptance; Phase 4 is not authorized. Production recovery, deferred features and unresolved product decisions remain out of scope.

Latest final candidate and live-output validation: `/tmp/storemesh-phase3-20261212045645-1828705`, exit 0; nested regression evidence `/tmp/storemesh-operational-20261212045735-1838700`. GO recommendation remains limited to Phase 3 local development and awaits owner acceptance; Phase 4 is not authorized.

### Owner acceptance — Phase 3

The owner accepted Phase 3 for local single-site development only based on `/tmp/storemesh-phase3-20261212045645-1828705` and `/tmp/storemesh-operational-20261212045735-1838700`. Earlier pending-acceptance entries are historical. Phase 4 remains unauthorized; production disaster recovery, in-place restore, destructive reset, Cloud and multi-site runtime, final UI integration and deferred Backend capabilities remain outside acceptance. Cold-storage and QC product decisions remain unresolved.

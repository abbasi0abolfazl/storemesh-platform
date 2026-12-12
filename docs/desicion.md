# Decision record

## DEC-INF-004 — Owner acceptance of Phase 1 local development scope

- Date: 2026-12-11; owner: Abolfazl; status: accepted by owner for local development only.
- The owner accepts the single-site Backend Foundation and Stabilization candidate on the basis of `/tmp/storemesh-operational-20261210204435-66141`, including the recorded zero-failure, zero-cancellation and zero-skip suites and operational scenarios. The candidate is identified in the journal by baseline and fingerprints.
- This acceptance does not approve Phase 2, production readiness, deployment, formal production upgrade support, Cloud runtime activation, UI integration or transfer of deferred capabilities. Cold-storage and QC product decisions and other open work remain open. The user separately authorized one local checkpoint commit; no push or merge is authorized.

## DEC-INF-003 — Phase 1 Backend Foundation and Stabilization

- 2026-12-10; owner: Abolfazl; approved by user. Phase 1 acceptance scope is revised to stabilize the existing single-site Backend foundation, without transferring new Backend features. This authorizes implementation and validation, not acceptance of Phase 1 or Phase 2.
- Preserve existing persistence test correction, Phase 0 evidence and classifications. Defer `f8ad532`, `cabb411`, migrations 081–083 and unresolved cold-storage/QC decisions. A known defect that blocks the existing Receiving workflow must not be ignored.
- Required evidence includes graceful shutdown, transactional rollback, fresh and supported upgrade, persistence after database and server restart, backup/restore, Receiving/Inventory, security, audit/outbox, no-Cloud operation and full zero-skip mandatory suites. Unexecuted checks remain pending.

- Latest retained foundation run confirms contracts 80/80, Site 553/553, Cloud 12/12 with zero failures/skips; this is not operational acceptance. The additional container-mutation rollback scenario and remaining operational scenarios remain pending execution. Phase 2 is NO-GO.

- Subsequent host evidence confirms the container-mutation rollback/retry scenario passed 1/1, zero failures/skips. It does not replace Receiving rollback or the remaining operational scenarios; Phase 1 acceptance remains pending.

- A new real-process Receiving HTTP test is prepared but unexecuted; automatic approval review failed during its PostgreSQL execution. Its presence does not satisfy acceptance. Phase 1 and Phase 2 remain NO-GO pending actual evidence and the other operational scenarios.

- Receiving rollback, in-flight shutdown and operational restore test implementations remain unexecuted and cannot establish acceptance. A supported older-schema boundary remains unidentified; do not infer support merely from migration numbering.

- Owner clarified historical upgrade acceptance: a reproducible development upgrade from an evidence-backed historical schema revision through 080 with representative data is sufficient; it does not establish formal production upgrade support. QC validation is restricted to existing approved Backend behavior.

- 2026-12-11 technical recommendation: GO for the approved Phase 1 development stabilization scope, based on corrected candidate evidence `/tmp/storemesh-operational-20261210204435-66141`; owner acceptance has not been granted. No Phase 2 authorization or production upgrade claim follows. Deferred feature and product decisions remain open.

## Phase 1A gate observation — 2026-12-10

Baseline validation is BLOCKED in the agent sandbox until isolated PostgreSQL 17 Site and Cloud results are available; host access reported by the user does not itself establish test results. No Phase 1B transfer is authorized before that gate passes. DEC-INF-002 and the Phase 0 integration matrix remain in force.

Subsequent host results establish the baseline Site and Cloud test-suite gate on PostgreSQL 17.12, with zero skips; they do not establish later integration acceptance. Candidate transfers remain subject to requirements and post-change validation, including investigation of Site persistence error logs. Phase 2 is not authorized.

Phase 1B investigation: defer candidate transfer until the three ended-pool warnings are attributed and resolved. The candidate session fix also needs an explicit compatibility analysis of the existing non-idempotent transition path. Historical migration names remain unchanged; full-filename tracking and fresh application are evidenced, tracking rows and upgrade scenarios are pending.

Subsequent host reproduction isolated the warnings to the label configuration test; a test-lifecycle repair is prepared and awaits real PostgreSQL verification. Six historical tracking rows were confirmed. Upgrade validation and the integration decision remain open.

Host verification subsequently passed the corrected targeted test and full Site and Cloud PostgreSQL suites with no ended-pool messages and zero skips. This accepts the test-lifecycle correction only; capability selection and remaining Phase 1 validations are still open.

The session-resume upstream change is not transferred as a standalone increment: existing transition idempotency and terminal compatibility must be resolved together. Other candidate decisions and product-rule deferrals remain unchanged; Phase 2 remains NO-GO.

First Backend increment assessment: NO-GO pending a coherent approved feature and validation; no feature was transferred. Owner may choose to approve a stabilization-only Phase 1 scope, but that scope change has not been approved. Runtime shutdown verification and product decisions remain open.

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

## DEC-INF-001 — تصمیم معماری Phase 0

- تاریخ: 2026-12-10؛ صاحب تصمیم: Abolfazl؛ وضعیت: مصوب کاربر برای این ارزیابی.
- اولویت زیرساخت و محیط توسعه محلی؛ Docker-first ترکیبی؛ تنها یک Site؛ PostgreSQL 17؛ پایگاه توسعه پایدار و پایگاه آزمون جدا و دورریختنی؛ احراز هویت و RBAC موجود با کاربران آزمایشی ساختگی؛ توسعه contract-first؛ ادغام انتخابی تغییرات تأییدشده محمدحسین؛ پذیرش با vertical slice واقعی Receiving و Inventory؛ اجرا به صورت افزایشی با دروازه GO/NO-GO هر فاز.
- Cloud، شبیه‌سازی چند سایت، staging، انتشار production و اتصال نهایی UI خارج از محدوده جاری هستند. معماری و قراردادهای Cloud و Outbox و همگام‌سازی و CI مربوط حفظ می‌شوند؛ Cloud وابستگی runtime توسعه محلی نیست.
- این تصمیم ترتیب UI-first یا اولویت INF-01 در سوابق را در صورت تعارض برای مسیر زیرساخت جایگزین می‌کند؛ توسعه UI تیم مستقل و سابقه بدون حذف حفظ می‌شود. DEC-GOV-001 برای اعضای عادی برقرار است؛ این بررسی مالک‌مجاز در شاخه موجود زیرساخت است.

## DEC-INF-002 — دروازه ورود به Phase 1

- تاریخ: 2026-12-10؛ نتیجه: **GO مشروط برای شروع پیاده‌سازی Phase 1، نه تأیید آمادگی عملیاتی یا پذیرش vertical slice**. شرط پذیرش فاز: رفع دسترسی محیط آزمون ایزوله PostgreSQL 17، اجرای کامل Site و Cloud با صفر skip، اثبات سناریوهای کسب‌وکار و استقلال از Cloud، و بازبینی تغییرات انتخابی قبل از انتقال. اطلاعات remote و PR باید جداگانه با دسترسی معتبر تأیید شوند.

## DEC-INF-005 — Phase 2 local infrastructure authorization

- 2026-12-11; owner: Abolfazl; approved for implementation, not acceptance. Develop a single-site Compose environment with PostgreSQL 17 persistent local storage, Site Server, independent test resources and no Cloud runtime dependency. Preserve Phase 1 and defer the existing feature and product decisions.
- Technical acceptance requires actual Compose runtime evidence and the mandatory PostgreSQL regression suites; implementation and configuration checks alone do not constitute GO. Production and Phase 3 remain outside the authorization.

- 2026-12-11 technical recommendation for DEC-INF-005: GO for the requested local-development implementation, based on `/tmp/storemesh-p2-20261210210512-129782` and nested evidence `/tmp/storemesh-operational-20261210210601-136333`. Owner acceptance remains separate. This does not authorize Phase 3 or production use; existing deferred capabilities and product decisions remain deferred.

## DEC-INF-006 — Owner acceptance of Phase 2 local development

- 2026-12-11; owner: Abolfazl; status: accepted for local single-site development only. The accepted candidate and its PostgreSQL, Compose and regression evidence are recorded in `/tmp/storemesh-p2-20261210210512-129782` and `/tmp/storemesh-operational-20261210210601-136333`.
- Acceptance does not cover production readiness, deployment, formal production upgrades, Cloud runtime, multi-site operation, final UI integration or deferred features (`f8ad532`, `cabb411`, migrations 081–083 and related changes). The cold-storage and QC product decisions remain unresolved. It does not authorize Phase 3.
- The owner separately authorized one local checkpoint commit; no push, merge or deployment is authorized.

## DEC-INF-007 — Phase 3 database lifecycle authorization

- 2026-12-11; owner authorized implementation for local single-site development, not Phase 3 acceptance or Phase 4. Reuse PostgreSQL and existing migration/backup infrastructure; preserve persistent data, historical migrations and deferred feature and product decisions.
- Backups are sensitive, local and never automatically deleted. Restore targets a newly created isolated database; no destructive reset or in-place restore is authorized. This is not a production disaster-recovery or production upgrade claim.

- 2026-12-12 technical recommendation under DEC-INF-007: GO for local development based on `/tmp/storemesh-phase3-20261212045258-1787758`. Owner acceptance remains separate; no Phase 4 or production disaster-recovery authorization follows. Cold-storage and QC decisions and deferred changes remain open.

- The latest candidate validation supersedes the earlier technical run: `/tmp/storemesh-phase3-20261212045645-1828705` (exit 0). Owner acceptance remains outstanding.

## DEC-INF-008 — Owner acceptance of Phase 3 local development

- 2026-12-12; owner: Abolfazl; accepted for local single-site development only, based on `/tmp/storemesh-phase3-20261212045645-1828705` and `/tmp/storemesh-operational-20261212045735-1838700`.
- Backups and isolated database restore do not establish production disaster-recovery readiness or formal production upgrade support. In-place restore, destructive reset, production deployment, Cloud or multi-site runtime, final UI integration, Phase 4 and deferred features remain outside this acceptance. Cold-storage and QC decisions remain unresolved.
- The owner separately authorized one local checkpoint commit; no push, merge or deployment is authorized.

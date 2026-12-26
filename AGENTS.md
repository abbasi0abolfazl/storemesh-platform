# Engineering & Agent Rules (StoreMesh Monorepo)

## ۱. قوانین طلایی قرارداد و تغییرناپذیری

1. **تطابق قراردادها (`packages/contracts`):**
   - پیش از تغییر یا افزودن هر Endpoint در `apps/site-server` یا `apps/cloud`، ابتدا `packages/contracts/openapi/storemesh.yaml` (یا `storemesh-cloud.yaml`) را به‌روزرسانی کنید و مطمئن شوید دستور زیر پاس می‌شود:
     ```bash
     cd packages/contracts && pnpm test
     ```
2. **تغییرناپذیری رویدادها (`Audit & Outbox`):**
   - هیچ `UPDATE` یا `DELETE` مستقیم روی `audit_events` و `event_history_archive` مجاز نیست (تریگر `enforce_append_only_history` مانع آن می‌شود).
   - هر عملیات تغییردهنده وضعیت باید با `Idempotency-Key` (حداکثر ۱۲۸ کاراکتر) از طریق `StoreMesh.run()` اجرا شود.
3. **جلوگیری از انتقال Mock به Production:**
   - منطق شبیه‌ساز `localStorage` در `apps/figma-make-ui/` هرگز نباید به کلاینت‌های رسمی (`apps/web`, `apps/terminal`, `apps/pda`) یا سرور کپی شود. تمام وزن‌ها، اسکن‌ها و اعتبارسنجی‌ها باید از سمت سرور و کنترلرهای سخت‌افزاری تأیید شوند.
4. **هم‌ترازی `PostgresRepository` با `JsonRepository`:**
   - هر فیلد جدیدی که به `this.state` در `apps/site-server/src/domain.js` اضافه می‌شود، باید هم در Migration جدید PostgreSQL و هم در متدهای `load()`/`save()` فایل `postgres-repository.js` نگاشت شود.

---

## ۲. قوانین امنیتی و پایگاه داده

1. **محیط Production (`NODE_ENV=production`):**
   - `AUTH_REQUIRED=true` اجباری است.
   - استفاده از مقادیر پیش‌فرض برای `AUTH_SECRET`، `BOOTSTRAP_ADMIN_PASSWORD`، `SITE_SYNC_KEY`، `TRANSFER_MANIFEST_KEY` (حداقل ۳۲ کاراکتر) و `CLOUD_REPORT_KEY` ممنوع است.
2. **محرمانگی `.env` و داده‌ها:**
   - فایل‌های `.env`، دیتابیس‌های `data/*.json` و کلیدهای SSH/SSL هرگز نباید در Git کامیت شوند.
3. **شماره‌گذاری Migrationها:**
   - هر Migration جدید در `apps/site-server/migrations/` باید شماره ترتیبی **یکتا** و بزرگ‌تر از `080` داشته باشد.

---

## ۳. معیار پذیرش کد و تست (Definition of Done)

- برای تغییرات Backend: پاس شدن ۱۰۰٪ تست‌های `apps/site-server` و `apps/cloud` علیه **PostgreSQL 17 واقعی** (`DATABASE_URL`) با **صفر تست Skip‌شده**.
- برای تغییرات Contracts: پاس شدن تست‌های `packages/contracts` و `route-parity.mjs`.
- برای تغییرات کلاینت (`web`, `terminal`, `pda`): اجرای `node --test` و بررسی عدم وجود خطای XSS (استفاده از `esc()`)، نبود URL هاردکدشده `127.0.0.1` و پشتیبانی از `dir="rtl"`.

---

## ۴. graphify

This project has a knowledge graph at `graphify-out/` with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- For codebase questions, first run `graphify query "<question>"` when `graphify-out/graph.json` exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts.
- Dirty `graphify-out/` files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify.
- If `graphify-out/wiki/index.md` exists, use it for broad navigation instead of raw source browsing.
- Read `graphify-out/GRAPH_REPORT.md` only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).

---

## ۵. خط مبنای پروژه و همکاری

- پیش از پیاده‌سازی، [خط مبنا](docs/project-baseline.md)، بخش‌های مرتبط [مشخصات کامل](docs/anbarsys-spec.md) شامل Addendum 01، تصمیم‌های بعدی در [کنترل تغییر](docs/ui-backend-change-control.md)، قواعد دامنه و درخواست اصلاح مرتبط را بخوانید.
- مراجع تأییدشده `apps/figma-make-ui` شامل مرجع بصری `9abc305ed808e31a928cf35f313ebcb53d19004b` و رابط ماژولار `e4b36181e794adb3c26f1628a4bd81d62c6438f1` در `integration/ui-backend` هستند؛ مرجع ماژولار با checkout مبتنی بر `main` فعلی متفاوت است. ظاهر و جریان‌های تأییدشده را با اصلاحات جزئی حفظ کنید؛ توسعه آینده در کد منبع است و تثبیت UI پیش از اتصال Backend انجام می‌شود.
- معماری و قواعد کسب‌وکار، امنیت، یکپارچگی داده و قراردادهای API را رعایت کنید. تغییرات نامرتبط انجام ندهید. داده و سخت‌افزار شبیه‌سازی‌شده نمونه اولیه را از داده و تأیید عملیاتی متمایز نگه دارید.
- هیچ تست اجرا نشده‌ای را موفق گزارش نکنید؛ فرمان، نتیجه واقعی، تعداد skip و محدودیت‌های محیط را صریح بنویسید. ابهام نیازمندی، تعارض تصمیم‌ها و موانع را گزارش کنید و درباره قواعد کسب‌وکار حدس نزنید.
- راهنمای [مشارکت](CONTRIBUTING.md) و فایل‌های `AGENTS.md` تو در تو در محدوده تغییر را رعایت کنید. از تغییر یا حذف دستورهای موجود بدون دلیل و هماهنگی خودداری کنید.

- برای نمونه اولیه، نصب تکرارپذیر با lockfile، build تولیدی، اجرای محدود به localhost، آزمون مرورگری Web و Terminal و PDA و بازبینی تغییرات بصری و جریان‌ها را طبق [خط مبنا](docs/project-baseline.md#prototype-validation) بررسی و نتیجه واقعی را ثبت کنید. معیار خط مبنای توسعه با معیار انتشار عملیاتی متفاوت است.

---

## ۶. همکاری تیمی و گردش‌کار استاندارد UltratruffleCO

سیاست شاخه‌بندی مخزن بر پایه دو شاخه پایدار **`team/development`** (شاخه یکپارچه‌سازی و تست تیمی) و **`main`** (شاخه پایدار Production) است:

1. **شاخه‌بندی تسک‌ها و قابلیت‌ها:**
   - هر عضو تیم یا هر قابلیت، پیش از شروع کار از آخرین `origin/team/development` یک شاخه کوتاه‌عمر اختصاصی می‌سازد (`feat/<name>-<task>`، `fix/<name>-<task>`، `docs/<name>-<task>` یا `test/<name>-<task>`).
   - تغییرات پس از تکمیل، تست و عبور از **چک مجدد در چت جدید (`Fresh Review Session`)** از طریق Pull Request به `team/development` ارسال می‌شوند تا در آنجا Review، Merge و تست یکپارچه شوند.
   - انتقال تغییرات تست‌شده از `team/development` به `main` (Production) تنها از طریق **Release Pull Request** تاییدشده توسط مالک/Tech Lead انجام می‌شود.
   - Push مستقیم و Force Push به `team/development` و `main` ممنوع است.

2. **بسته ۶ Skill استاندارد تیمی (`.agents/skills/`):**
   - پیش از هر کار، [ultratruffle-core](.agents/skills/ultratruffle-core/SKILL.md) را به‌عنوان هسته مشترک اعمال کنید و فقط Skillهای تخصصی متناسب با سطح تغییر تسک را فعال نمایید:
     - [ultratruffle-frontend](.agents/skills/ultratruffle-frontend/SKILL.md)
     - [ultratruffle-backend](.agents/skills/ultratruffle-backend/SKILL.md)
     - [ultratruffle-data-contracts](.agents/skills/ultratruffle-data-contracts/SKILL.md)
     - [ultratruffle-infrastructure](.agents/skills/ultratruffle-infrastructure/SKILL.md)
     - [ultratruffle-quality](.agents/skills/ultratruffle-quality/SKILL.md) (اجباری در Fresh Review Session)
   - همچنین راهنمای آنبوردینگ، ۶ قالب پرامپت استاندارد و پروتکل بهداشت کانتکست (قانون ۳ خطا و Fresh Double-Check) را در [بسته آنبوردینگ](docs/onboarding/README.md) بخوانید.

3. **مرز مجوز ایجنت هوش مصنوعی:**
   - ایجنت در هیچ حالتی مجاز نیست بدون درخواست و تایید صریح، دستورهای `git commit`، `git push`، `git merge`، `git reset --hard`، `git clean -fd`، `git push --force`، `git rebase` یا استقرار را اجرا کند. این دستورها جایگزین کنترل دسترسی GitHub نیستند.

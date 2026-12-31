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
   - منطق شبیه‌ساز `localStorage` در `apps/figma-make-ui/` هرگز نباید به کلاینت رسمی `apps/react-clients`، کلاینت‌های قدیمی (`apps/web`, `apps/terminal`, `apps/pda`) یا سرور کپی شود. تمام وزن‌ها، اسکن‌ها و اعتبارسنجی‌ها باید از سمت سرور و کنترلرهای سخت‌افزاری تأیید شوند.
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
- مراجع تأییدشده `apps/figma-make-ui` شامل مرجع بصری `9abc305ed808e31a928cf35f313ebcb53d19004b` و رابط ماژولار `e4b36181e794adb3c26f1628a4bd81d62c6438f1` در `integration/ui-backend` هستند؛ مرجع ماژولار با checkout مبتنی بر `main` فعلی متفاوت است. ظاهر و جریان‌های تأییدشده را حفظ کنید؛ توسعه آینده در کد منبع است. طبق DEC-MVP-001 و [نقشه راه فعال](docs/roadmap.md)، تجمیع انتخابی و تحویل پایلوت محدود اولویت دارد؛ اعتبارسنجی رابط و Backend واقعی هم‌زمان در گردش انتخاب‌شده انجام می‌شود.
- معماری و قواعد کسب‌وکار، امنیت، یکپارچگی داده و قراردادهای API را رعایت کنید. تغییرات نامرتبط انجام ندهید. داده و سخت‌افزار شبیه‌سازی‌شده نمونه اولیه را از داده و تأیید عملیاتی متمایز نگه دارید.
- هیچ تست اجرا نشده‌ای را موفق گزارش نکنید؛ فرمان، نتیجه واقعی، تعداد skip و محدودیت‌های محیط را صریح بنویسید. ابهام نیازمندی، تعارض تصمیم‌ها و موانع را گزارش کنید و درباره قواعد کسب‌وکار حدس نزنید.
- راهنمای [مشارکت](CONTRIBUTING.md) و فایل‌های `AGENTS.md` تو در تو در محدوده تغییر را رعایت کنید. از تغییر یا حذف دستورهای موجود بدون دلیل و هماهنگی خودداری کنید.

- برای نمونه اولیه، نصب تکرارپذیر با lockfile، build تولیدی، اجرای محدود به localhost، آزمون مرورگری Web و Terminal و PDA و بازبینی تغییرات بصری و جریان‌ها را طبق [خط مبنا](docs/project-baseline.md#prototype-validation) بررسی و نتیجه واقعی را ثبت کنید. معیار خط مبنای توسعه با معیار انتشار عملیاتی متفاوت است.

- **گیت دائمی UI Parity (DEC-UI-001):** هر تغییر طراحی یا رابط عملیاتی طبق [کنترل تغییر](docs/ui-backend-change-control.md#current-ui-parity-gate) بررسی شود. تطابق فایل‌های Git، Build و HTTP 200 جای بازبینی بصری و گردش واقعی نیست. `python3 scripts/check-ui-parity.py` باید روی candidate پذیرفته‌شده موفق باشد. تغییر Figma بدون همگام‌سازی یا تعویق صریح مورد تأیید مالک خارج از محدوده، تکمیل‌شده محسوب نمی‌شود. به‌روزرسانی اثرانگشت بدون بازبینی واقعی ممنوع است. Mock و تضعیف Auth/Device/API/QC ممنوع است.

- **معماری نهایی مصوب DEC-UI-001:** فقط یک Frontend در `apps/react-clients` و یک Backend فعال در `apps/site-server` با PostgreSQL 17؛ بدون برنامه، mode، ورودی یا runtime مستقل Preview/Demo/Prototype. Web، Terminal و PDA سه سرویس رابط مستقل با entry/build/اجرای مستقیم خود در یک سورس رسمی‌اند؛ Hub و درگاه انتخاب کلاینت وجود ندارد. هر سرویس از طریق API و قراردادهای مشترک به Site Backend متصل است. Launcher صرفاً Frontend را اجرا می‌کند و Compose مالک Backend/DB است. Figma مرجع اصلی طراحی و گردش است، export آن فقط snapshot مرجع است و دستورهای قدیمی داخل آن صرفاً سابقه‌اند. همه تغییرات طراحی مستقیماً در Frontend رسمی و تست‌های آن اعمال شوند. بررسی طراحی و تست مالک روی همان برنامه واقعی با داده آزمایشی مستقل انجام شود. کلاینت کلاسیک و Cloud به‌عنوان مسیر رسمی دوم اجرا نشوند؛ کد و تاریخچه حذف نشوند. اثبات معماری واحد و تطابق واقعی شرط خروج MVP-02 است.

## ۶. همکاری تیمی

اعضای تیم و عامل‌ها فقط روی شاخه موجود `team/development` توسعه می‌دهند؛ `main` فقط Stable است. سیاست دائمی مخزن دقیقاً دو شاخه `main` و `team/development` است. هیچ شاخه Feature/Fix/Integration/Infrastructure تازه‌ای ایجاد نشود. شاخه‌ها و Worktreeهای قدیمی فقط تا پایان انتقال کنترل‌شده، منابع موقت و فقط‌خواندنی‌اند. ابوالفضل مالک Integration، Release و Cleanup است؛ این نقش مجوز حذف یا انتشار خودکار نیست. [Skill تیم](.agents/skills/storemesh-team-development/SKILL.md) و [راهنمای عامل](docs/agent.md) را بخوانید.

برای شروع کار عادی تیم، از [$storemesh-team-development](.agents/skills/storemesh-team-development/SKILL.md) و بررسی فقط‌خواندنی آن استفاده کنید. این Skill جایگزین کنترل دسترسی GitHub نیست.

## ۷. اولویت تحویل نسخه آزمایشی (DEC-MVP-001)

- **اولویت جاری مالک (DEC-UI-002، 2026-12-14):** اولین اقدام اجرایی بعدی `UI-REPLACE-01` است: رابط منتخب `apps/figma-make-ui` در `e53ce4a43030ab07fa2fb510ca98d1e1568419fb` جایگزین ظاهر عملیاتی فعلی در `apps/react-clients` شود؛ ترمینال اول، سپس Web/PDA مرتبط. تغییر رنگ، برند یا چند کنترل به‌تنهایی اجرای این تصمیم نیست. Backend و اتصال واقعی حفظ شوند؛ Hub/Preview برنگردد. موارد ناقص در بدهی/TODOهای [status](docs/status.md) ثبت و در اولین نوبت پس از جایگزینی پیگیری شوند؛ بازآرایی گسترده پس از اولین پایلوت/UAT. دستور این نوبت صرفاً ثبت تصمیم و TODO است و اجرای محصول را آغاز نمی‌کند. [DEC-UI-002](docs/desicion.md) بر ترتیب اجرای متعارض در دستورهای قدیمی‌تر مقدم است.
- هدف فعال: یکپارچه‌سازی کدهای موجود، نسخه عملیاتی محدود Receiving/Inventory/Traceability و ارزیابی کاربر در محیط آزمایشی کنترل‌شده. نقشه راه و گیت آن در [roadmap](docs/roadmap.md)، توقف‌گاه در [status](docs/status.md) است. تصمیم‌های باز را حدس نزنید؛ محدوده قابل دسترسی را ایمن نگه دارید. معیارهای فنی و Production فوق، Phase 4 و سیاست شاخه تیمی کاهش نمی‌یابند.
- شاخه `integration/mvp-consolidation` و سایر شاخه‌های قدیمی فقط منابع انتقال در دوره گذارند؛ شاخه جدید نسازید. انتقال کارها به `team/development` فقط با بررسی diff/commit و حفظ Worktree انجام شود. سیاست نهایی دو شاخه است؛ در دو تحویل فعلی هیچ Merge/Push/تغییری روی `main` مجاز نیست. تمام Branch Cleanup به مجوز صریح مالک برای فهرست دقیق شاخه‌ها نیاز دارد. تست هدفمند و ثبت شواهد الزامی است.

---

## ۸. قرارداد اجرای لوکال برای عامل‌ها (Local Dev Agent Convention)

- برای **اجرای محلی ایزوله** توسط عامل‌های کدنویسی و بررسی سریع لوکال (صرفاً در محیط غیرتولیدی `NODE_ENV !== 'production'` با داده ساختگی جدا از دیتابیس واقعی و Volumeهای پایدار):
  - **نام کاربری استاندارد لوکال:** `admin` (`BOOTSTRAP_ADMIN_USER=admin`)
  - **رمز عبور استاندارد لوکال:** `demo` (`BOOTSTRAP_ADMIN_PASSWORD=demo`)
- این اعتبارنامه **صرفاً** قرارداد محیط توسعه/بررسی محلی ایزوله است و استفاده از آن در محیط `production` یا `staging` طبق بخش ۲ اکیداً ممنوع است.
- برای اجرای محلی بدون دست‌کاری Volume دیتابیس، `apps/site-server` را با `DATA_FILE` خارج از مخزن Git و مقادیر `BOOTSTRAP_ADMIN_USER=admin` و `BOOTSTRAP_ADMIN_PASSWORD=demo` بالا بیاورید و سپس `node launcher.mjs` را اجرا کنید.

# هندبوک آنبوردینگ و روش کاری تیمی در StoreMesh (استاندارد UltratruffleCO)

به تیم فنی **UltratruffleCO** و مخزن **StoreMesh Platform** خوش آمدید. این سند، نقشه راه ورود شما به تیم، نحوه کار با ابزارهای هوش مصنوعی، چرخه استاندارد اجرای تسک‌ها، استفاده از ۶ Skill رسمی تیم و قوانین شاخه‌بندی Git (`feature branch -> team/development -> main`) را مشخص می‌کند.

---

## ۱. فلسفه کاری ما در توسعه مبتنی بر هوش مصنوعی

در تیم ما از ابزارهای مدرن کدنویسی هوش مصنوعی مانند **Codex**، **Cursor**، **Claude Code** و **Antigravity** برای سرعت بالا و کیفیت پایدار استفاده می‌کنیم. اما یک اصل کلیدی وجود دارد:

> [!IMPORTANT] مسئولیت با انسان است، نه مدل هوش مصنوعی
> هوش مصنوعی کد را تولید می‌کند، اما **شما مسئول درستی، محدوده تغییرات (Scope)، سلامت تست‌ها و عدم آسیب به بخش‌های دیگر پروژه هستید**. تحویل کدی که خودتان آن را تست نکرده‌اید یا بررسی نکرده‌اید، خلاف استاندارد تیم است.

---

## ۲. مسیر دو مرحله‌ای آنبوردینگ (از روز اول تا مخزن StoreMesh)

### مرحله اول: هفته اول — پروژه ارزیابی ایزوله (Sandbox)

در هفته اول روی یک پروژه تمرینی ایزوله کار می‌کنید تا چهار مهارت کلیدی سنجیده و تمرین شوند:
1. تبدیل نیازمندی کسب‌وکار به پرامپت شفاف و ساختاریافته
2. کار با ایجنت‌های هوش مصنوعی بدون افتادن در حلقه خطا
3. درک جریان شاخه کاری، محدوده فایل‌های مجاز (`Allowed Scope`) و ارسال Pull Request برای بازبینی
4. اجرای چک مجدد در چت تمیز (`Fresh Review Session`) و ارائه گزارش ۱۰ بخشی با شواهد واقعی

### مرحله دوم: از هفته دوم به بعد — ورود به مخزن StoreMesh

پس از تایید پایان هفته اول:
- **روز اول:** دریافت دسترسی GitHub به `storemesh-platform`، راه‌اندازی محیط محلی طبق [راهنمای محیط محلی](../local-development.md) و مطالعه کامل [AGENTS.md](../../AGENTS.md)، [CONTRIBUTING.md](../../CONTRIBUTING.md)، [خط مبنا](../project-baseline.md) و [معماری](../architecture.md).
- **روز دوم و سوم:** دریافت اولین تسک محدود (`Bounded Task`)، ساخت شاخه کوتاه‌عمر از `team/development` و پیاده‌سازی در محدوده `Allowed Scope`.
- **روز چهارم و پنجم:** اجرای چک مجدد در چت جدید، ارائه گزارش ۱۰ بخشی و باز کردن Pull Request به مقصد `team/development` برای Code Review و تست.

---

## ۳. چرخه ۷ مرحله‌ای اجرای استاندارد هر تسک

هر تسکی که به شما سپرده می‌شود باید دقیقاً از این ۷ مرحله عبور کند:

```mermaid
flowchart TD
    S1["۱. تعریف تسک و مرزها (Task Definition)"] --> S2["۲. انتخاب Skillهای فنی مرتبط"]
    S2 --> S3["۳. بررسی پیش از تغییر (Read-Only Preflight)"]
    S3 --> S4["۴. پیاده‌سازی محدود روی شاخه اختصاصی"]
    S4 --> S5["۵. چک مجدد در چت جدید (Fresh Double-Check)"]
    S5 --> S6["۶. گزارش نهایی ۱۰ بخشی (Final Report)"]
    S6 --> S7["۷. PR به team/development، تست یکپارچه و سپس main"]
```

### شرح کوتاه هر مرحله

1. **تعریف تسک (Task Definition):** پیش از باز کردن چت کدنویسی، مطمئن شوید این موارد روشن هستند: نام پروژه، شرح وظیفه، هدف (Objective)، محدوده فایل‌های مجاز (`Allowed Scope`)، معیارهای پذیرش (`Acceptance Criteria`)، محدودیت‌ها (`Constraints`) و مراجع. در **پروژه Sandbox هفته اول**، ابهام‌های عمومی دامنه را با کمک AI مدل‌سازی کنید؛ اما در **مخزن واقعی StoreMesh**، هرگز قوانین کسب‌وکار، مجوزها یا قراردادهای API را حدس نزنید و از Tech Lead استعلام کنید.
2. **انتخاب Skillهای فنی:** همیشه `ultratruffle-core` را فعال کنید و فقط Skillهای تخصصی مرتبط با سطح تغییر تسک را به آن اضافه کنید (جدول بخش ۴).
3. **بررسی پیش از تغییر (Preflight):** پیش از هر ویرایش، از ایجنت بخواهید `AGENTS.md`، `CONTRIBUTING.md`، شاخه فعال، `git status --short` و فایل‌های مرتبط را به صورت فقط‌خواندنی بررسی و گزارش دهد.
4. **پیاده‌سازی محدود (Implementation):** روی شاخه کوتاه‌عمر اختصاصی تسک (ساخته‌شده از آخرین `team/development`) کوچک‌ترین تغییر منسجم را در محدوده `Allowed Scope` انجام دهید. از اجزای موجود استفاده مجدد کنید، پکیج اضافه نصب نکنید و تغییرات نامرتبط ندهید.
5. **چک مجدد در چت جدید (Double-Check):** پس از اتمام پیاده‌سازی، یک چت کاملاً جدید باز کنید و طبق [پروتکل چک مجدد](03_context_hygiene_and_double_check_protocol.md) با نقش `ultratruffle-quality` تمام فایل‌های تغییریافته، فایل‌های جدید (`Untracked`)، تست‌ها و معیارهای پذیرش را راستی‌آزمایی کنید.
6. **گزارش نهایی (Final Report):** خروجی کار را در قالب ۱۰ بخشی استاندارد از ایجنت بگیرید و وضعیت را صریحاً `READY FOR REVIEW` یا `BLOCKED` اعلام کنید.
7. **تحویل، ادغام و مسیر Production:** ایجنت حق `commit`، `push`، `merge` یا استقرار خودکار ندارد. پس از `PASS` شدن چک مجدد و تایید شما، تغییرات محدوده مجاز را روی شاخه اختصاصی تسک ثبت و ارسال کرده و Pull Request به مقصد `team/development` باز کنید. پس از Review، Merge و پاس شدن تست‌های یکپارچه روی `team/development`، نسخه آماده از `team/development` با Release PR تاییدشده به `main` (Production) منتقل می‌شود.

---

## ۴. معماری ۶ Skill تیمی (`ultratruffle-team-skills`)

دانش فنی پروژه در پوشه `.agents/skills/` به یک هسته مشترک و پنج مهارت تخصصی تقسیم شده است. انتخاب Skill همیشه **بر اساس نیاز فنی تسک** انجام می‌شود:

| Skill | مسیر در مخزن | محدوده تخصصی | چه زمانی فعال شود؟ |
| :--- | :--- | :--- | :--- |
| `ultratruffle-core` | [SKILL.md](../../.agents/skills/ultratruffle-core/SKILL.md) | قوانین مخزن، Preflight، سیاست Git، قانون ۳ خطا، مرز مجوز و گزارش ۱۰ بخشی | **همیشه در تمام تسک‌ها** |
| `ultratruffle-frontend` | [SKILL.md](../../.agents/skills/ultratruffle-frontend/SKILL.md) | رابط کاربری (Web/Terminal/PDA)، RTL، حالت‌های صفحه، اتصال به API و تست مرورگر | تسک‌های UI، فرم، صفحه یا رفتار مرورگر |
| `ultratruffle-backend` | [SKILL.md](../../.agents/skills/ultratruffle-backend/SKILL.md) | منطق سرور (`site-server` / `cloud`)، احراز هویت، مجوزها، Idempotency و تراکنش | تسک‌های منطق کسب‌وکار یا Endpoint سرور |
| `ultratruffle-data-contracts` | [SKILL.md](../../.agents/skills/ultratruffle-data-contracts/SKILL.md) | قراردادهای OpenAPI (`packages/contracts`)، اسکیما، Migration و هم‌ترازی Repositoryها | زمانی که ساختار داده یا ورودی/خروجی API تغییر می‌کند |
| `ultratruffle-infrastructure` | [SKILL.md](../../.agents/skills/ultratruffle-infrastructure/SKILL.md) | Docker/Compose، متغیرهای محیطی، CI/CD، سلامت سرویس و آماده‌سازی کنترل‌شده ریلیز | تسک‌های بیلد، تنظیمات محیط اجرا، CI یا ریلیز |
| `ultratruffle-quality` | [SKILL.md](../../.agents/skills/ultratruffle-quality/SKILL.md) | چک مجدد در چت تمیز (`Fresh Review`)، ممیزی `git diff` + فایل‌های `Untracked` و رای مستقل | **در مرحله چک مجدد و تایید نهایی همه تسک‌ها** |

### مثال ترکیب Skillها در StoreMesh

- اصلاح یک صفحه یا کامپوننت در کلاینت وب/ترمینال/PDA: `ultratruffle-core` + `ultratruffle-frontend` + `ultratruffle-quality`
- رفع یک باگ در منطق `site-server` یا `cloud`: `ultratruffle-core` + `ultratruffle-backend` + `ultratruffle-quality`
- افزودن یک فیلد جدید از Migration و OpenAPI تا صفحه کاربری: `ultratruffle-core` + `ultratruffle-data-contracts` + `ultratruffle-backend` + `ultratruffle-frontend` + `ultratruffle-quality`
- بررسی کد و تایید پذیرش: `ultratruffle-core` + `ultratruffle-quality`

---

## ۵. سیاست Git، شاخه‌بندی و مسیر تا Production (`main`)

سیاست Git مخزن `storemesh-platform` بر پایه **شاخه‌های کوتاه‌عمر روی پایه `team/development`** و **انتقال کنترل‌شده از `team/development` به `main`** است:

### دو شاخه اصلی مخزن

1. **`team/development` (شاخه یکپارچه‌سازی و تست تیمی):**
   - مبدا ساخت تمام شاخه‌های جدید است.
   - تمام PRهای قابلیت‌ها، رفع باگ‌ها و مستندات پس از بررسی و پاس شدن تست‌های اولیه در این شاخه Merge می‌شوند.
   - تست‌های یکپارچه، آزمایشگاهی و بررسی تیمی روی `team/development` انجام می‌شود.
2. **`main` (شاخه پایدار / Production):**
   - صرفاً نماینده نسخه پایدار و آماده Production است.
   - هیچ کس مستقیم روی `main` کد نمی‌نویسد، Push نمی‌کند و PR قابلیت‌های فردی را مستقیم به `main` باز نمی‌کند.
   - ورود تغییرات به `main` تنها پس از تایید و تست کامل در `team/development` و از طریق **Release Pull Request** تاییدشده (`team/development` -> `main`) با مجوز مالک/Tech Lead انجام می‌شود.

### الگوی نام‌گذاری شاخه‌های کوتاه‌عمر

هر فرد یا هر قابلیت، شاخه اختصاصی خود را از آخرین `origin/team/development` می‌سازد:
- `feat/<your-name>-<short-task>` یا `feat/<feature-slug>` برای قابلیت جدید
- `fix/<your-name>-<short-task>` یا `fix/<issue-slug>` برای رفع اشکال
- `docs/<your-name>-<short-task>` برای مستندات
- `test/<your-name>-<short-task>` برای آزمون‌ها

### قوانین غیرقابل نقض مدیریت تغییرات

> [!CAUTION] خط قرمزهای مدیریت مخزن
> 1. **منع اقدام خودسرانه ایجنت روی تاریخچه مخزن:** ایجنت در هیچ حالتی مجاز نیست بدون درخواست صریح شما `git commit`، `git push`، `git merge`، `git reset --hard`، `git clean -fd`، `git push --force`، `git rebase` یا استقرار انجام دهد.
> 2. **ممنوعیت Push مستقیم به `team/development` و `main`:** هر تغییر باید از مسیر شاخه اختصاصی و Pull Request عبور کند.
> 3. **شرط پیش از PR:** هیچ ثبت یا ارسال نهایی پیش از عبور موفق از مرحله **چک مجدد در چت جدید (`Fresh Review Session`)** مجاز نیست.
> 4. **همگام‌سازی بدون تخریب:** پیش از باز کردن PR، شاخه خود را با آخرین `origin/team/development` همگام و تست‌ها را دوباره اجرا کنید؛ در صورت Merge Conflict روی فایل‌های مشترک با صاحب تغییر و Tech Lead هماهنگ شوید.
> 5. **سبک پیام Commit:** از Conventional Commits استفاده کنید؛ مانند `feat(terminal): add scale retry banner` یا `fix(site-server): enforce idempotency payload check`.

---

## ۶. آیین‌های روزانه و قانون ۳۰ دقیقه گیرکردن

### استندآپ کوتاه روزانه (حداکثر ۱۵ دقیقه)

هر روز آماده پاسخ به ۳ سوال کوتاه و عینی باشید:
1. از دیروز تا الان چه چیزی **تست‌شده و قابل نمایش** آماده شده است؟
2. دقیقاً روی کدام خطا یا ابهام گیر کرده‌اید؟
3. تسک امروز، شاخه کاری و محدوده فایل‌های مجاز شما چیست؟

### قانون ۳۰ دقیقه گیرکردن (30-Minute Unstick Rule)

اگر روی یک باگ، خطای محیط یا ابهام نیازمندی بیش از **۳۰ دقیقه** بدون پیشرفت واقعی ماندید (یا ۳ بار پیاپی خطای یکسان گرفتید):
- ادامه دادن آزمون و خطای بی‌هدف با هوش مصنوعی ممنوع است.
- کار را متوقف کنید، پروتکل سند [03_context_hygiene_and_double_check_protocol.md](03_context_hygiene_and_double_check_protocol.md) را اجرا کنید و با یک گزارش ۵ خطی (هدف، شاخه/فایل، خطای دقیق و تلاش‌های قبلی) از Tech Lead کمک بخواهید.

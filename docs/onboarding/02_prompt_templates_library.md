# کتابخانه ۶ قالب پرامپت استاندارد (Copy-Paste Prompts)

این سند شامل ۶ قالب پرامپت عملیاتی برای کار با ابزارهای هوش مصنوعی (**Codex**، **Cursor**، **Claude Code** و **Antigravity**) در مخزن **StoreMesh Platform** است. در هر مرحله از تسک، فقط قالب مرتبط را کپی کنید و بخش‌های داخل کروشه `[...]` را دقیق پر کنید.

> [!IMPORTANT] قانون پر کردن قالب‌ها
> هیچ فیلدی را خالی یا مبهم رها نکنید. هرچه بخش‌های **Allowed Scope**، **Acceptance Criteria** و **Constraints** دقیق‌تر باشند، احتمال خطا و آلودگی کانتکست به شکل چشمگیری کمتر می‌شود.

---

## راهنمای سریع: چه زمانی از کدام قالب استفاده کنیم؟

| شماره | نام قالب | زمان استفاده | چت جدید لازم است؟ |
| :--- | :--- | :--- | :--- |
| ۱ | شروع و اجرای تسک استاندارد | آغاز هر تسک تعریف‌شده جدید | بله (چت تمیز) |
| ۲ | بررسی پیش از تغییر (Preflight) | وقتی هنوز کد را نمی‌شناسید یا قبل از تغییر حساس | بله یا ابتدای تسک |
| ۳ | دیباگ و بازتولید خطا | مواجهه با باگ، خطای بیلد یا رفتار اشتباه | در صورت شلوغی چت، بله |
| ۴ | چک مجدد در چت تمیز (Double-Check) | **اجباری** پیش از ارسال PR به `team/development` | **حتماً یک چت کاملاً جدید** |
| ۵ | ریست و انتقال خلاصه کانتکست | هنگام بروز قانون ۳ خطا، طولانی شدن چت یا تغییر موضوع | استخراج در چت قدیم، اجرا در چت جدید |
| ۶ | گزارش نهایی تحویل (Final Report) | پس از سبز شدن چک مجدد برای تحویل PR و گزارش به Tech Lead | در پایان چت چک مجدد |

---

## قالب ۱: شروع و اجرای تسک استاندارد (Standard Task Execution)

این قالب، استاندارد رسمی برای آغاز هر تسک فنی در StoreMesh است. پیش از ارسال، بخش `Task Definition` و `Skill Selection` را تکمیل کنید.

```markdown
# UltratruffleCO / StoreMesh — Standard Task Execution

## 1. Task Definition
- **Project:** storemesh-platform
- **Task:** [شرح دقیق و کوتاه وظیفه]
- **Objective:** [هدف نهایی و خروجی ملموس مورد انتظار]
- **Target Branch:** [نام شاخه کوتاه‌عمر، مثلاً feat/ali-scale-retry از پایه team/development]
- **Allowed Scope (Files/Dirs):** [فقط پوشه‌ها یا فایل‌های مجاز برای تغییر؛ مثلاً apps/site-server/src/...]
- **Acceptance Criteria:**
  1. [معیار قابل تست ۱]
  2. [معیار قابل تست ۲]
- **Constraints (Out of Scope):**
  - [مواردی که نباید دستکاری شوند، مثلاً عدم تغییر اسکیمای دیتابیس یا پکیج‌ها]
- **References:** [لینک Issue، سند معماری، docs/project-baseline.md، فایل OpenAPI یا طرح Figma]

## 2. Skill Selection
از Skill پایه `.agents/skills/ultratruffle-core/SKILL.md` (`$ultratruffle-core`) به عنوان چارچوب اصلی استفاده کن و بر اساس نیاز فنی تسک، فقط Skillهای مرتبط زیر را از `.agents/skills/` بخوان و فعال کن:
- [فقط موارد مرتبط از میان: `ultratruffle-frontend` / `ultratruffle-backend` / `ultratruffle-data-contracts` / `ultratruffle-infrastructure` / `ultratruffle-quality`]

انتخاب Skill فقط بر اساس نیاز فنی تسک است.

## 3. Preflight (پیش از هر تغییر)
- فایل‌های `AGENTS.md`، `CONTRIBUTING.md`، `docs/project-baseline.md` و مستندات مرتبط را بخوان.
- وضعیت فعلی مخزن، شاخه فعال، `git status --short` و تغییرات موجود را به صورت فقط‌خواندنی بررسی کن.
- معماری فعلی و محدوده فایل‌های مجاز (`Allowed Scope`) را تحلیل کن.
- اگر تعارض، تغییرات نیمه‌تمام متعلق به دیگران یا ابهام کسب‌وکار وجود دارد، قبل از هر تغییری توقف کن و گزارش بده.

## 4. Implementation
- از آخرین `origin/team/development` شاخه کوتاه‌عمر متناسب (`feat/...`, `fix/...`, `docs/...`, `test/...`) بساز (یا روی شاخه اختصاصی همین تسک کار کن)؛ هرگز مستقیم به `team/development` یا `main` تغییر نده و Push نکن.
- تغییرات را ۱۰۰ درصد محدود به `Allowed Scope` نگه دار.
- از اجزا و الگوهای موجود پروژه استفاده مجدد کن و از تغییر غیرضروری معماری یا نصب وابستگی جدید پرهیز کن.
- درباره نیازمندی نامشخص کسب‌وکار یا قرارداد API تصمیم خودسرانه نگیر.

## 5. Validation
- بررسی‌ها، بیلد و تست‌های استاندارد تعریف‌شده در `AGENTS.md` و `CONTRIBUTING.md` را به‌صورت کامل توسط خودت اجرا کن.
- هیچ تست اجرا نشده‌ای را موفق گزارش نکن؛ نتایج واقعی (`pass / fail / skip / blocked`) را ثبت کن.

## 6. Authorization
- در هیچ حالتی بدون مجوز صریح، `git commit`، `git push`، `git merge`، `git reset --hard`، `git clean -fd`، `git push --force`، `git rebase` یا استقرار انجام نده و هیچ تغییری روی `main` یا `team/development` ثبت نکن.
- پس از تکمیل پیاده‌سازی و ارائه گزارش اولیه، متوقف شو تا ابتدا مرحله چک مجدد در چت جدید (`Fresh Review Session`) انجام شود؛ تسک دیگری را خودکار شروع نکن.
```

### جدول عمومی انتخاب Skill بر اساس نوع تسک

| نوع تسک | ترکیب Skill پیشنهادی |
| :--- | :--- |
| تغییر رابط کاربری (Web / Terminal / PDA / Figma) | `ultratruffle-core` + `ultratruffle-frontend` + `ultratruffle-quality` |
| رفع باگ منطق سرور (`site-server` / `cloud`) | `ultratruffle-core` + `ultratruffle-backend` + `ultratruffle-quality` |
| تغییر قرارداد OpenAPI یا Migration دیتابیس | `ultratruffle-core` + `ultratruffle-data-contracts` + `ultratruffle-backend` + `ultratruffle-quality` |
| تسک تمام‌پشته (Full Stack) | `ultratruffle-core` + `ultratruffle-data-contracts` + `ultratruffle-backend` + `ultratruffle-frontend` + `ultratruffle-quality` |
| تنظیمات اجرا، Docker، Compose یا CI | `ultratruffle-core` + `ultratruffle-infrastructure` + `ultratruffle-quality` |
| بررسی کد، ممیزی یا آماده‌سازی Release PR | `ultratruffle-core` + `ultratruffle-quality` (+ `ultratruffle-infrastructure` برای Release) |

---

## قالب ۲: بررسی پیش از تغییر (Read-Only Preflight & Plan)

هر زمان با بخش جدیدی از کد روبه‌رو هستید یا مطمئن نیستید کدام فایل‌ها باید تغییر کنند، پیش از کدنویسی این پرامپت را اجرا کنید تا مدل فقط بخواند و هیچ فایلی را تغییر ندهد.

```markdown
# Read-Only Preflight & Implementation Plan

این مرحله کاملاً **Read-Only** است؛ هیچ فایلی را ویرایش، ایجاد یا حذف نکن و هیچ تغییر Git انجام نده.

- **Project / Repo:** storemesh-platform
- **Task Goal:** [هدف تسک]
- **Suspected Area:** [پوشه یا بخش احتمالی]

کارهای زیر را انجام بده و گزارش کوتاه بده:
1. `AGENTS.md`، `CONTRIBUTING.md`، شاخه فعال و `git status --short` را بررسی کن.
2. فایل‌های مرتبط با این تسک را پیدا کن و مسیر دقیق آن‌ها را فهرست کن.
3. توضیح بده منطق فعلی سیستم چگونه کار می‌کند و کدام بخش‌ها ممکن است تحت تاثیر قرار بگیرند.
4. یک برنامه تغییر کوچک (Bounded Plan) پیشنهاد بده و صریحاً مشخص کن چه فایل‌هایی باید تغییر کنند و چه فایل‌هایی نباید دستکاری شوند.
5. اگر ابهام یا ریسکی وجود دارد، قبل از شروع پیاده‌سازی فهرست کن.
```

---

## قالب ۳: دیباگ و بازتولید خطا (Bug Reproduction & Bounded Fix)

وقتی با خطا مواجه می‌شوید، به جای فرستادن پیام مبهم «کار نمی‌کند»، از این قالب استفاده کنید تا مدل مجبور به ریشه‌یابی واقعی شود و کدهای دیگر را خراب نکند.

```markdown
# Bug Reproduction & Bounded Fix

- **Project:** storemesh-platform
- **Expected Behavior (رفتار مورد انتظار):** [دقیقاً چه اتفاقی باید بیفتد؟]
- **Actual Behavior (رفتار فعلی):** [الان دقیقاً چه اتفاقی می‌افتد؟]
- **Steps to Reproduce (مراحل بازتولید):**
  1. [گام ۱]
  2. [گام ۲]
- **Exact Error / Log (متن کامل خطا):**
  [کپی دقیق متن خطا از صفحه برنامه، ترمینال یا کنسول مرورگر]
- **Allowed Scope:** [فقط فایل‌هایی که مجاز به اصلاح هستند]

قوانین سخت‌گیرانه (Negative Constraints):
1. ابتدا علت ریشه‌ای (Root Cause) را با اشاره به فایل و خط دقیق توضیح بده؛ قبل از تشخیص ریشه، تغییر حدسی نده.
2. هیچ پکیج جدیدی نصب نکن و ساختار فایل‌ها یا توابع نامرتبط را بازنویسی نکن.
3. تست‌ها یا بررسی‌های امنیتی موجود را برای سبز شدن تست ضعیف یا حذف نکن.
4. کوچک‌ترین اصلاح ممکن را انجام بده و تست/بررسی بازتولید خطا را مجدداً اجرا کن تا رفع خطا با شاهد واقعی اثبات شود.
5. بدون مجوز، `commit` یا `push` انجام نده.
```

---

## قالب ۴: چک مجدد و ممیزی در چت تمیز (Fresh Review Session / Double-Check)

> [!CAUTION] قانون اجباری
> این قالب **حتماً باید در یک چت کاملاً جدید (New Chat)** اجرا شود، نه در چتی که کد را نوشته‌اید.

```markdown
# Fresh Independent Double-Check (Review Session)

تو یک بازبین مستقل (Independent Quality Reviewer) با Skillهای `.agents/skills/ultratruffle-core/SKILL.md` و `.agents/skills/ultratruffle-quality/SKILL.md` هستی و در نوشتن این تغییرات نقشی نداشته‌ای.
هیچ فایلی را خودسرانه اصلاح نکن؛ فقط ممیزی کن و شواهد واقعی گزارش بده.

- **Project:** storemesh-platform
- **Task & Objective:** [شرح تسک و هدف]
- **Allowed Scope:** [فهرست دقیق فایل‌ها/پوشه‌های مجاز]
- **Acceptance Criteria:**
  1. [معیار ۱]
  2. [معیار ۲]

بررسی‌های زیر را به ترتیب اجرا کن:
1. خروجی `git status --short`، `git diff`، `git diff --cached` و `git diff --check` را بررسی کن و محتوای کامل تمام فایل‌های جدید (`Untracked`) داخل `Allowed Scope` را نیز مستقیماً از دیسک بخوان و خط‌به‌خط ممیزی کن.
2. کنترل Scope: آیا هیچ تغییری یا فایل جدیدی خارج از `Allowed Scope` یا تغییر تصادفی روی فایل‌های نامرتبط وجود دارد؟
3. کنترل Acceptance Criteria: برای هر معیار پذیرش، بر اساس کد واقعی و تست، وضعیت `PASS`، `FAIL` یا `UNVERIFIED` را با دلیل دقیق بنویس.
4. کنترل کیفیت و امنیت: آیا کد اضافه، لاگ دیباگ جامانده (`console.log` / `print`)، کلید حساس، هندل‌نشدن حالت خطا یا نقض قواعد `AGENTS.md` (از جمله XSS، OpenAPI، Idempotency و عدم انتقال Mock) وجود دارد؟
5. اجرای واقعی چک‌ها: بررسی‌های استاندارد کیفیت، بیلد و تست پروژه را مستقیماً توسط خودت اجرا کن و آمار واقعی (`pass / fail / skip / blocked`) را بنویس. هیچ تست اجرا نشده‌ای را موفق گزارش نکن.
6. در پایان، رای دقیق بده: `PASS — READY FOR REPORT` یا `FAIL — NEEDS FIX` همراه با لیست دقیق موارد نیازمند اصلاح.
```

---

## قالب ۵: ریست و انتقال خلاصه هنگام آلودگی کانتکست (Context Reset & Handoff)

وقتی کانتکست چت آلوده شد (قانون ۳ خطا، طولانی شدن چت یا سرگردانی مدل)، این فرایند دو مرحله‌ای را انجام دهید:

### گام ۵-الف: استخراج خلاصه تمیز (در انتهای چت آلوده، پیش از بستن آن)

```markdown
# Context Handoff Extraction (Read-Only)

کدنویسی در این چت متوقف است. هیچ فایلی را تغییر نده.
فقط یک خلاصه فشرده، عینی و بدون تاریخچه خطاهای تکراری برای انتقال به یک چت جدید بنویس که دقیقاً شامل ۵ بخش زیر باشد:
1. هدف تسک و معیارهای پذیرش
2. فایل‌های مهمی که تا الان شناسایی شده‌اند (با مسیر دقیق)
3. چه بخش‌هایی واقعاً درست کار می‌کنند (فقط با شاهد)
4. مشکل یا مانع دقیق فعلی در ۳ خط
5. کدام راه‌حل‌ها امتحان شدند و شکست خوردند (تا در چت جدید دوباره تکرار نشوند)
```

### گام ۵-ب: شروع دوباره در چت کاملاً جدید (پس از بستن چت قبلی)

```markdown
# Clean Restart After Context Reset

این یک چت جدید و تمیز است. بر اساس خلاصه معتبر زیر کار را از نقطه امن ادامه می‌دهیم:

- **Task & Objective:** [هدف تسک]
- **Allowed Scope:** [فایل‌های مجاز]
- **Verified Facts (حقایق تاییدشده):**
  [کپی بخش ۲ و ۳ از خلاصه بالا]
- **Exact Current Problem (مشکل دقیق فعلی):**
  [کپی بخش ۴ از خلاصه بالا]
- **Failed Approaches — DO NOT REPEAT (راه‌حل‌های شکست‌خورده که نباید تکرار شوند):**
  [کپی بخش ۵ از خلاصه بالا]

قوانین شروع دوباره:
1. ابتدا فایل‌های داخل `Allowed Scope` را از روی دیسک دوباره بخوان (به حافظه یا حدس تکیه نکن).
2. یک رویکرد ساده و متفاوت با تلاش‌های شکست‌خورده پیشنهاد بده و با کمترین تغییر پیاده‌سازی کن.
3. از تغییر فایل‌های خارج از Scope، نصب پکیج اضافه و انجام Commit/Push خودداری کن.
```

---

## قالب ۶: گزارش نهایی تحویل به Tech Lead و متن Pull Request (10-Point Final Report)

پس از اینکه «قالب ۴ (چک مجدد در چت جدید)» وضعیت `PASS` داد، از مدل بخواهید گزارش نهایی تحویل را دقیقاً در این ساختار تولید کند و سپس آن را برای Tech Lead ارسال و در توضیحات PR به مقصد `team/development` درج کنید:

```markdown
# Final Delivery Report Generation

بر اساس نتایج واقعی چک مجدد و وضعیت فعلی مخزن، گزارش نهایی تحویل تسک را دقیقاً با ۱۰ بخش زیر و بدون هیچ ادعای تاییدنشده آماده کن:

1. **Executive Summary:** خلاصه ۲ تا ۳ خطی از کار انجام‌شده
2. **Selected Skills:** فهرست Skillهایی که در این تسک استفاده شدند (از `.agents/skills/ultratruffle-*`)
3. **Implemented Changes:** فهرست تغییرات منطقی انجام‌شده
4. **Changed Files:** مسیر دقیق تمام فایل‌های تغییریافته یا اضافه‌شده (از `git status --short`)
5. **Test Results:** بررسی‌ها و تست‌های اجراشده توسط ایجنت + آمار واقعی (`pass / fail / skip / blocked`) و محدودیت محیط
6. **Acceptance Criteria Status:** جدول وضعیت تک‌تک معیارهای پذیرش (`PASS / FAIL / UNVERIFIED`)
7. **Double-Check Verification:** تایید انجام ممیزی در چت تمیز (Fresh Review Session) و نتیجه آن
8. **Risks and Blockers:** ریسک‌های باقی‌مانده یا موارد وابسته به بخش‌های دیگر
9. **Git Status & PR Target:** شاخه فعلی (شاخه کوتاه‌عمر روی پایه `team/development`)، وضعیت فایل‌ها، تایید عدم Commit/Push خودکار توسط ایجنت، و آمادگی برای ارسال PR به `team/development` (جهت Merge و تست پیش از انتقال به `main`)
10. **Final Verdict:** فقط یکی از دو حالت `READY FOR REVIEW` یا `BLOCKED` (با ذکر دلیل در صورت Blocked)
```

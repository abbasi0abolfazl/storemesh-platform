# راهنمای شروع همکاری

مخزن: https://github.com/abbasi0abolfazl/storemesh-platform

سیاست شاخه‌بندی مخزن بر پایه دو شاخه پایدار **`team/development`** (توسعه، یکپارچه‌سازی و تست) و **`main`** (نسخه پایدار Production) است ([DEC-GIT-003](desicion.md#dec-git-003--feature-branches-to-teamdevelopment-and-release-to-main)):
- هر عضو تیم یا هر قابلیت، پیش از شروع کار از آخرین `origin/team/development` یک شاخه کوتاه‌عمر می‌سازد (`feat/<name>-<task>`، `fix/<name>-<task>`، `docs/<name>-<task>` یا `test/<name>-<task>`).
- پس از پیاده‌سازی در محدوده `Allowed Scope` و عبور از **چک مجدد در چت جدید (`Fresh Review Session`)**، شاخه از طریق Pull Request به `team/development` ارسال می‌شود تا در آنجا Review، Merge و تست شود.
- پس از تست و تایید کامل روی `team/development`، تغییرات آماده از طریق **Release Pull Request** تاییدشده به `main` (Production) منتقل می‌شوند.
- ایلیا مسئول طراحی، یحیی پیاده‌سازی Frontend، محمدحسین Backend/Contracts و ابوالفضل معماری، Integration، Release و مدیریت مخزن است.

پیش از شروع هر تسک، [بسته آنبوردینگ UltratruffleCO](onboarding/README.md) (هندبوک گردش‌کار ۷ مرحله‌ای، ۶ قالب پرامپت و پروتکل بهداشت کانتکست / Fresh Double-Check) و ۶ Skill موجود در [`.agents/skills/`](../.agents/skills/ultratruffle-core/SKILL.md) را مطالعه کنید.

## دریافت و اجرا

پس از فعال شدن دسترسی توسط ابوالفضل، در پوشه‌ای جدا مخزن را دریافت و شاخه کاری خود را از `team/development` بسازید:

```bash
git clone --branch team/development https://github.com/abbasi0abolfazl/storemesh-platform.git
cd storemesh-platform
git fetch origin team/development main
git pull --ff-only origin team/development
git switch -c feat/<your-name>-<short-task> origin/team/development
git status --short --branch
node --version
cd apps/react-clients
pnpm install --frozen-lockfile
cd ../..
node scripts/dev.mjs setup
node scripts/dev.mjs start
node scripts/dev.mjs seed
node launcher.mjs
```

Node.js 22، pnpm و Docker Compose لازم‌اند. برای محیط تک‌سایت و حفظ Volume، [راهنمای محلی](local-development.md) را بخوانید. ورودی‌های مستقیم Web روی localhost:8080، Terminal روی localhost:8081 و PDA روی localhost:8082 هستند؛ Hub حذف می‌شود. هر سرویس ساختار و build/اجرای مستقل دارد و از همان سورس Frontend و Site Backend واقعی با داده آزمایشی استفاده می‌کند. برای اجرای فقط یک سرویس از node launcher.mjs --client=web (یا terminal/pda) استفاده کنید. Figma مرجع اصلی طراحی است؛ export آن فقط مرجع و تاریخچه است. هیچ Preview/Demo مستقل توسعه یا اجرا نمی‌شود. Build از apps/react-clients با pnpm run build:all انجام می‌شود. هیچ داده مشتری وارد محیط آزمایش نشود؛ آزمون‌ها مطابق [مشارکت](../CONTRIBUTING.md) و [خط مبنا](project-baseline.md).

## روند همکاری و تحویل Pull Request

هر تسک جدید از آخرین `origin/team/development` روی یک شاخه کوتاه‌عمر اختصاصی شروع می‌شود. پیش از باز کردن PR:
1. چرخه ۷ مرحله‌ای و ۶ قالب پرامپت در [کتابخانه پرامپت‌ها](onboarding/02_prompt_templates_library.md) را دنبال کنید.
2. حتماً مرحله **چک مجدد در چت جدید (`Fresh Review Session`)** را با `$ultratruffle-core` و `$ultratruffle-quality` اجرا کنید تا `git diff`، فایل‌های `Untracked` و تست‌ها مستقل راستی‌آزمایی شوند.
3. گزارش ۱۰ بخشی نهایی را آماده کنید، روی شاخه اختصاصی خودتان Commit/Push بزنید و Pull Request به مقصد `team/development` باز کنید:

```bash
git add <reviewed-files>
git diff --cached
git commit -m "type(scope): concise description"
git push -u origin feat/<your-name>-<short-task>
```

هرگز به `team/development` یا `main` مستقیم Push یا Force Push نکنید. در صورت بروز Merge Conflict با صاحب تغییر و ابوالفضل هماهنگ شوید و از `reset --hard` یا بازنویسی کار دیگران پرهیز کنید. ایجنت هوش مصنوعی بدون اجازه صریح شما حق اجرای `commit`، `push`، `merge` یا استقرار ندارد.

## حفظ کار قبلی

مخزن و شاخه‌های قبلی را دست‌نخورده نگه دارید و clone جدا بسازید. diff واقعی کار قبلی را با ابوالفضل بررسی و فقط تغییرات مشخص و تأییدشده را انتخابی منتقل کنید؛ کل مخزن را کپی نکنید. پیش از تغییر فایل مشترک با مسئول آن هماهنگ کنید و هیچ تغییر دیگران را بازنویسی نکنید.

## قالب شروع تسک و Skillهای تیمی

برای شروع هر تسک، از **قالب ۱** در [کتابخانه پرامپت‌ها](onboarding/02_prompt_templates_library.md) استفاده کنید که ساختار `$ultratruffle-core` و Skillهای تخصصی `.agents/skills/ultratruffle-*` را فعال می‌کند:
- `$ultratruffle-core` (همیشه)
- `$ultratruffle-frontend` / `$ultratruffle-backend` / `$ultratruffle-data-contracts` / `$ultratruffle-infrastructure` (بر اساس نیاز تسک)
- `$ultratruffle-quality` (اجباری در Fresh Review Session)

این Skillها جایگزین کنترل دسترسی GitHub و بررسی انسانی نیستند.

## اولویت فعال — 2026-12-13

[نقشه راه پایلوت](roadmap.md) و DEC-MVP-001 را بخوانید. قاعده دائمی DEC-UI-001 و [گیت تطابق رابط](ui-backend-change-control.md#current-ui-parity-gate) برای همه اعضا الزامی است: ایلیا مرجع و تغییرات طراحی را مشخص می‌کند؛ یحیی تغییرات رابط رسمی React را تطبیق می‌دهد؛ محمدحسین سازگاری قرارداد و منطق واقعی را بررسی می‌کند؛ ابوالفضل تطابق و شواهد را پیش از پذیرش بازبینی می‌کند. هیچ تغییر Figma صرفاً با Build یا Commit موفق، تحویل عملیاتی محسوب نمی‌شود. پیش از اعلام تکمیل، `python3 scripts/check-ui-parity.py` را از ریشه مخزن اجرا کنید. کارهای جدید روی شاخه‌های کوتاه‌عمر از `team/development` پیاده‌سازی و پس از Merge و تست در `team/development` و تایید مالک، از طریق Release PR به `main` (Production) منتقل می‌شوند. کارهای خارج از محدوده پایلوت به Backlog پس از بازخورد منتقل شوند و تغییر فایل مشترک با مسئول آن هماهنگ شود. این دستور، مجوز Commit/Push/Merge/Deploy یا تغییر قواعد کسب‌وکار نیست.

**قاعده مشترک UI:** ایلیا طراحی مصوب را مشخص می‌کند و ایلیا/یحیی تغییر UI را مستقیماً در `apps/react-clients` با هماهنگی محمدحسین انجام می‌دهند. یک Frontend و یک Backend، بدون پیش‌نمایش مستقل. تغییر طراحی همراه پیاده‌سازی و آزمون همان تغییر است.

## اجرای Antigravity

برای مسیر یکپارچه‌سازی مالک، در محیط مجاز MVP روی Debian فرمان native زیر را در کادر گفت‌وگوی Antigravity وارد کنید (نه در shell):

```text
/goal Complete MVP-02 single Frontend/Backend migration, Figma parity and Pre-UAT under DEC-UI-001, docs/roadmap.md and docs/status.md. No separate preview runtime. Reuse existing code/evidence; return READY FOR OWNER DEMO only after actual gates pass, or BLOCKED with the exact remaining blocker. No commit, push, merge or deployment without approval.
```

برای آزمون رابط candidate در حال اجرا، /browser را با گردش مشخص و معیار پایان استفاده کنید. /plan فقط در صورت ابهام واقعی و /boost فقط برای نقص دشوار بازتولیدشده (در صورت پشتیبانی نسخه)؛ از برنامه‌ریزی و عامل‌های موازی غیرضروری پرهیز کنید. دستورهای فوق سیاست شاخه اعضای عادی را تغییر نمی‌دهند. [مرجع رسمی](https://antigravity.google/docs/slash-commands/).

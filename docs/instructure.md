# راهنمای شروع همکاری

مخزن: https://github.com/abbasi0abolfazl/storemesh-platform

سیاست دائمی مخزن دقیقاً دو شاخه است: `main` برای نسخه Stable و `team/development` برای تمام توسعه و یکپارچه‌سازی. اعضا و عامل‌ها فقط روی شاخه موجود `team/development` کار می‌کنند؛ هیچ شاخه Feature/Fix/Integration/Infrastructure تازه‌ای نسازید. شاخه‌های قدیمی فقط تا پایان انتقال کنترل‌شده منابع گذار هستند. `main` در دو تحویل جاری بدون تغییر و بدون Merge باقی می‌ماند. ایلیا مسئول طراحی، یحیی پیاده‌سازی Frontend، محمدحسین Backend/Contracts و ابوالفضل معماری، Integration، Release و Repository Cleanup است. جزئیات در [Skill تیم](../.agents/skills/storemesh-team-development/SKILL.md) آمده است.

## دریافت و اجرا

پس از فعال شدن دسترسی و قواعد توسط ابوالفضل، در پوشه‌ای جدا از کار قبلی اجرا کنید:

```bash
git clone --single-branch --branch team/development https://github.com/abbasi0abolfazl/storemesh-platform.git
cd storemesh-platform
git status --short --branch
git fetch --no-tags origin refs/heads/main:refs/remotes/origin/main
python3 .agents/skills/storemesh-team-development/scripts/preflight.py --mode contributor --verify-remote
# If preflight confirms a clean, strictly-behind team/development checkout:
git pull --ff-only origin team/development
python3 .agents/skills/storemesh-team-development/scripts/preflight.py --mode contributor --verify-remote
node --version
cd apps/react-clients
pnpm install --frozen-lockfile
cd ../..
node scripts/dev.mjs setup
node scripts/dev.mjs start
node scripts/dev.mjs seed
node launcher.mjs
```

Node.js 22، pnpm و Docker Compose لازم‌اند. برای محیط تک‌سایت و حفظ Volume، [راهنمای محلی](local-development.md) را بخوانید. ورودی‌های مستقیم Web روی localhost:8080، Terminal روی localhost:8081 و PDA روی localhost:8082 هستند؛ Hub حذف می‌شود. هر سرویس ساختار و build/اجرای مستقل دارد و از همان سورس Frontend و Site Backend واقعی با داده آزمایشی استفاده می‌کند. برای اجرای فقط یک سرویس از node launcher.mjs --client=web (یا terminal/pda) استفاده کنید. Figma مرجع اصلی طراحی است؛ export آن فقط مرجع و تاریخچه است. هیچ Preview/Demo مستقل توسعه یا اجرا نمی‌شود. Build از apps/react-clients با pnpm run build:all انجام می‌شود. هیچ داده مشتری وارد محیط آزمایش نشود؛ آزمون‌ها مطابق [مشارکت](../CONTRIBUTING.md) و [خط مبنا](project-baseline.md). این مسیر پس از انتشار مجاز candidate جدید مبنای onboarding تیم است.

## روند همکاری

در محیط جدید، فقط شاخه موجود `team/development` را clone کنید و ref پایدار `main` را نیز برای preflight به‌صورت tracking دریافت کنید. پیش از هر Pull، Skill و preflight با `--verify-remote` را اجرا کنید؛ فقط اگر Working Tree تمیز و شاخه صرفاً عقب‌مانده بود fast-forward مجاز است. در checkout موجود یا Worktree دارای تغییر قبلی، هیچ Pull/Switch/Overwrite خودکار انجام ندهید. هماهنگی فایل‌های مشترک با ابوالفضل الزامی است. Commit/Push فقط با مجوز صریح و روی `team/development` مجاز است؛ به `main` مستقیم push نکنید.

```bash
git add <reviewed-files>
git diff --cached
git commit -m "نوع: شرح تغییر"
git push origin team/development
```

اگر push رد شد یا pull به تعارض رسید، force push، reset، stash خودکار یا بازنویسی انجام ندهید. خروجی و تغییرات را حفظ کرده و با ابوالفضل هماهنگ کنید. عامل بدون اجازه صریح شما commit یا push نمی‌کند. به `main` مستقیم push نکنید.

## حفظ کار قبلی

مخزن و شاخه‌های قبلی را دست‌نخورده نگه دارید و clone جدا بسازید. diff واقعی کار قبلی را با ابوالفضل بررسی و فقط تغییرات مشخص و تأییدشده را انتخابی منتقل کنید؛ کل مخزن را کپی نکنید. پیش از تغییر فایل مشترک با مسئول آن هماهنگ کنید و هیچ تغییر دیگران را بازنویسی نکنید.

## متن اولیه برای عامل کدنویسی

> ابتدا AGENTS.md، docs/agent.md، docs/instructure.md، docs/status.md، docs/desicion.md و خط مبنا و دستورهای تو در تو را بخوان. مسیر، شاخه و git status و diff را بررسی و تمام تغییرات موجود را حفظ کن. فقط در team/development و محدوده توافق‌شده کار کن؛ شاخه جدید نساز، مگر tracking محلی همین شاخه موجود در صورت نیاز. هیچ stash، reset، overwrite یا انتقال خودکار کار قبلی انجام نده. پیش از همگام‌سازی ایمنی آن را بررسی کن و تعارض را به ابوالفضل ارجاع بده. تغییرات را بازبینی و آزمون‌های لازم و محدودیت‌ها را گزارش کن. بدون اجازه صریح من commit، push، merge یا deploy نکن.

## Skill تیم

در عامل پشتیبان Skill، `$storemesh-team-development` را فراخوانی کنید. دستورها و بررسی فقط‌خواندنی در [راهنمای Skill](../.agents/skills/storemesh-team-development/SKILL.md) آمده است. Skill جایگزین کنترل دسترسی GitHub نیست.

## اولویت فعال — 2026-12-13

[نقشه راه پایلوت](roadmap.md) و DEC-MVP-001 را بخوانید. قاعده دائمی DEC-UI-001 و [گیت تطابق رابط](ui-backend-change-control.md#current-ui-parity-gate) برای همه اعضا الزامی است: ایلیا مرجع و تغییرات طراحی را مشخص می‌کند؛ یحیی تغییرات رابط رسمی React را تطبیق می‌دهد؛ محمدحسین سازگاری قرارداد و منطق واقعی را بررسی می‌کند؛ ابوالفضل تطابق و شواهد را پیش از پذیرش بازبینی می‌کند. هیچ تغییر Figma صرفاً با Build یا Commit موفق، تحویل عملیاتی محسوب نمی‌شود. پیش از اعلام تکمیل، `python3 scripts/check-ui-parity.py` را از ریشه مخزن اجرا کنید. محل توسعه و یکپارچه‌سازی فعال تیم صرفاً `team/development` است و `main` برای نسخه Stable دست‌نخورده می‌ماند (شاخه تاریخی `integration/mvp-consolidation` صرفاً منبع انتقال قبلی بوده و برای اعضای عادی مجاز نیست). کارهای خارج از محدوده پایلوت به Backlog پس از بازخورد منتقل شوند و تغییر فایل مشترک با مسئول آن هماهنگ شود. این دستور، مجوز Commit/Push/Merge/Deploy یا تغییر قواعد کسب‌وکار نیست.

**قاعده مشترک UI:** ایلیا طراحی مصوب را مشخص می‌کند و ایلیا/یحیی تغییر UI را مستقیماً در `apps/react-clients` با هماهنگی محمدحسین انجام می‌دهند. یک Frontend و یک Backend، بدون پیش‌نمایش مستقل. تغییر طراحی همراه پیاده‌سازی و آزمون همان تغییر است. این سیاست در candidate فعال است و هنوز روی شاخه تیم منتشر نشده است.

## اجرای Antigravity

برای مسیر یکپارچه‌سازی مالک، در محیط مجاز MVP روی Debian فرمان native زیر را در کادر گفت‌وگوی Antigravity وارد کنید (نه در shell):

```text
/goal Complete MVP-02 single Frontend/Backend migration, Figma parity and Pre-UAT under DEC-UI-001, docs/roadmap.md and docs/status.md. No separate preview runtime. Reuse existing code/evidence; return READY FOR OWNER DEMO only after actual gates pass, or BLOCKED with the exact remaining blocker. No commit, push, merge or deployment without approval.
```

برای آزمون رابط candidate در حال اجرا، /browser را با گردش مشخص و معیار پایان استفاده کنید. /plan فقط در صورت ابهام واقعی و /boost فقط برای نقص دشوار بازتولیدشده (در صورت پشتیبانی نسخه)؛ از برنامه‌ریزی و عامل‌های موازی غیرضروری پرهیز کنید. دستورهای فوق سیاست شاخه اعضای عادی را تغییر نمی‌دهند. [مرجع رسمی](https://antigravity.google/docs/slash-commands/).

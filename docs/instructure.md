# راهنمای شروع همکاری

مخزن: https://github.com/abbasi0abolfazl/storemesh-platform

شاخه مجاز اعضای تیم: `team/development`. ایلیا مسئول UI/UX، یحیی frontend، محمدحسین backend و modularization و ابوالفضل مسئول معماری، زیرساخت، یکپارچه‌سازی، مدیریت مخزن و تأیید نهایی است. ساخت شاخه جدید برای اعضای عادی و عامل‌هایشان مجاز نیست؛ تنها ساخت شاخه محلی tracking برای شاخه موجود تیم در صورت نیاز مجاز است. ابوالفضل شاخه‌های زیرساخت و یکپارچه‌سازی مجاز را مدیریت می‌کند.

## دریافت و اجرا

پس از فعال شدن دسترسی و قواعد توسط ابوالفضل، در پوشه‌ای جدا از کار قبلی اجرا کنید:

```bash
git clone --single-branch --branch team/development https://github.com/abbasi0abolfazl/storemesh-platform.git
cd storemesh-platform
git status --short --branch
git pull --ff-only
cd apps/figma-make-ui
node --version
npm ci --include=optional
npm run dev -- --host 127.0.0.1 --port 8443
```

Node.js 22 و npm لازم است. نشانی محلی نمایش داده‌شده در ترمینال را باز کنید. داده‌های نمونه و سخت‌افزار شبیه‌سازی‌شده عملیاتی نیستند. ریشه پروژه شامل `apps/` برای رابط‌ها و سرورها، `packages/contracts/` برای قراردادها، `infrastructure/` برای پیکربندی و `docs/` برای مستندات است. برای build از `npm run build` در همان پوشه استفاده کنید. آزمون‌های متناسب با تغییر و معیارهای PostgreSQL، قرارداد، امنیت و مرورگر در [مشارکت](../CONTRIBUTING.md) و [خط مبنا](project-baseline.md) آمده‌اند.

## روند همکاری

در ابزار کدنویسی مسیر clone جدید و شاخه `team/development` را انتخاب کنید. پیش از شروع، وضعیت و تغییرات موجود را بررسی کنید؛ تنها اگر کار محلی مانع نیست `git pull --ff-only` اجرا کنید. محدوده و فایل‌های مشترک را با ابوالفضل هماهنگ کنید. پس از کار، `git status` و `git diff` را بررسی و آزمون‌های مربوط را اجرا کنید. پس از تأیید خودتان:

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

## مسیر زیرساخت محلی — Phase 0

مسیر مالک‌مجاز فعلی worktree `storemesh-infrastructure` و شاخه موجود `feat/infrastructure-foundation` است. اجرای محلی تک‌سایتی Docker-first با PostgreSQL 17 و پایگاه آزمون مجزا هدف Phase 1 است، نه دستوری که اکنون تأیید شده باشد. launcher و seed فعلی مسیرهای قدیمی `workspace/` دارند؛ تا رفع و آزمون از آنها برای راه‌اندازی این monorepo استفاده نشود. Cloud در runtime محلی الزامی نیست و آزمون‌ها و قراردادهای آن حفظ می‌شوند. جزئیات و موانع در [journal](journal.md#2026-12-10--phase-0-infrastructure-discovery) است.

### وضعیت پس از Phase 1

مالک پایه Backend تک‌سایتی را برای توسعه محلی پذیرفته است. اعتبارسنجی با PostgreSQL 17 و پایگاه‌های ایزوله انجام شده؛ این پذیرش دستور استفاده از launcher یا seed قدیمی، تأیید production یا مجوز شروع Phase 2 نیست. شواهد و موارد باز در [وضعیت](status.md) و [journal](journal.md) حفظ شده‌اند.

## Phase 2 — محیط توسعه محلی

مالک اجرای Phase 2 را مجاز کرده است. راهنمای محیط تک‌سایتی Docker، تنظیمات محلی و محدودیت پذیرش را در [توسعه محلی](local-development.md) ببینید. وضعیت آزمون واقعی در [status](status.md) ثبت می‌شود؛ وجود راهنما به معنی پذیرش Phase 2 یا اتصال عملیاتی UI نیست.

مالک Phase 2 را فقط برای توسعه محلی تک‌سایتی پذیرفته است. دستورهای آزموده‌شده در [راهنمای توسعه محلی](local-development.md) آمده‌اند؛ این پذیرش مجوز شروع Phase 3، استقرار production یا اتصال نهایی UI نیست.

## Phase 3 — چرخه عمر پایگاه داده

دستورهای بررسی، migration و پشتیبان و بازیابی ایزوله در [راهنمای توسعه محلی](local-development.md#database-lifecycle) ثبت شده‌اند. نتیجه آزمون واقعی و پذیرش مستقل در [وضعیت](status.md) آمده است. بازیابی روی پایگاه موجود یا حذف volume مجاز نشده است.

مالک Phase 3 را فقط برای توسعه محلی تک‌سایتی پذیرفته است. استفاده از دستورهای چرخه عمر تابع [راهنما](local-development.md#database-lifecycle) است؛ بازیابی درجا، حذف volume، آمادگی production و شروع Phase 4 با این پذیرش مجاز نشده‌اند.

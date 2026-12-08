# راهنمای بازبینی تیمی StoreMesh

این شاخه برای بازبینی است و برای عملیات یا production تأیید نشده است. انتشار شاخه و باز بودن PR را پیش از استفاده در GitHub بررسی کنید؛ وجود این فایل به معنی انتشار یا قبولی آزمون‌ها نیست.

## دریافت و محیط

```bash
git clone https://github.com/abbasi0abolfazl/storemesh-platform.git
cd storemesh-platform
git fetch origin integration/ui-backend
git switch -c integration/ui-backend --track origin/integration/ui-backend
```

Node 22، npm، pnpm و برای آزمون پایگاه و Compose، Docker با PostgreSQL 17 لازم است. از پایگاه و کلیدهای disposable استفاده کنید. از ریشه مخزن:

```bash
(cd apps/site-server && pnpm install --frozen-lockfile)
(cd apps/cloud && pnpm install --frozen-lockfile)
(cd apps/react-clients && npm ci --include=optional)
```

## اجرای محلی برای بررسی

در ترمینال‌های جداگانه، پس از نصب وابستگی‌ها، Site API و Cloud را با داده آزمایشی اجرا کنید:

```bash
(cd apps/site-server && SITE_CODE=IRAN PORT=3000 npm start)
(cd apps/cloud && PORT=4000 npm start)
```

بدون `DATABASE_URL`، Site API به طور پیش‌فرض فقط حافظه دارد؛ `DATA_FILE` می‌تواند مسیر فایل JSON محلی مشخص کند. برای PostgreSQL آزمایشی، `DATABASE_URL` را برای Site تنظیم و ابتدا `npm run migrate` را از `apps/site-server` اجرا کنید. `CLOUD_URL` و `SITE_SYNC_KEY` تنظیمات publisher سایت هستند؛ گزارش cloud به احراز هویت `CLOUD_REPORT_KEY` نیاز دارد. مقادیر واقعی را در Git یا مرورگر عمومی قرار ندهید. تنظیمات production و محدودیت‌های آن در `infrastructure/.env.example` و راهنمای استقرار آمده‌اند.

کلاینت React هر کدام در ترمینال جداگانه اجرا می‌شود؛ `SITE_API_PROXY` به طور پیش‌فرض `http://localhost:3000` است:

```bash
(cd apps/react-clients && npm run dev:web)
(cd apps/react-clients && npm run dev:terminal)
(cd apps/react-clients && npm run dev:pda)
```

نشانی‌های Vite به ترتیب `http://localhost:8080/web.html`، `http://localhost:8081/terminal.html` و `http://localhost:8082/pda.html` هستند. این پورت‌ها با کلاینت‌های کلاسیک و `launcher.mjs` مشترک‌اند؛ هم‌زمان روی همان پورت اجرا نشوند. `http://localhost:3000/health` و `http://localhost:4000/health` سلامت Site و Cloud را نشان می‌دهند. نشست عملیاتی React به دستگاه فعال و دارای ایستگاه ثبت‌شده نیاز دارد؛ کد دستگاه با `VITE_DEVICE_ID` یا تنظیم محلی `storemesh_device_id` تعیین می‌شود. کلاینت کلاسیک fallback و `apps/figma-make-ui` صرفاً نمونه اختیاری است.

Compose کلاسیک را به طور پیش‌فرض تعریف می‌کند. profile اختیاری `react`، سه رابط را روی پورت‌های 8180، 8181 و 8182 می‌سازد. در `infrastructure/.env` مقادیر لازم را از نمونه تنظیم کنید و `REACT_SITE_API_UPSTREAM` را به یکی از `iran-site:3000`، `dubai-site:3000` یا `rome-site:3000` اختصاص دهید. سپس در محیط disposable:

```bash
cd infrastructure
docker compose --profile react config --quiet
docker compose --profile react up --build
```

ساخت image و routing عملیاتی هنوز تأیید نشده‌اند. برای آزمون PostgreSQL ایزوله از ریشه، `./scripts/integration/verify-postgres-host.sh` را روی میزبان دارای Docker اجرا کنید. این اسکریپت داده موقت خودش را پاک می‌کند؛ fixture و restore آن هنوز روی میزبان تأیید نشده‌اند.

## آزمون‌ها

```bash
(cd apps/react-clients && npm run typecheck && npm run build:all && npm test)
node scripts/sync-ui-core.mjs --check
node --test packages/ui-core/test/*.test.js
(cd packages/contracts && pnpm test)
(cd apps/site-server && npm test)
(cd apps/cloud && pnpm test)
git diff --check
```

برای آزمون backend و cloud علیه PostgreSQL، `DATABASE_URL` باید فقط به پایگاه disposable اشاره کند و migrationها پیش از تست اعمال شوند. آزمون‌های مشروط به PostgreSQL بدون آن skip می‌شوند. جزئیات نتایج و محدودیت محیط در `phase4-runtime.md` و `verification.md` است؛ build و تست ایستا، تأیید مرورگر، سخت‌افزار یا persistence نیست.

## بازبینی و همکاری

- Backend و پایگاه: بررسی migrationهای 081–083، upgrade و restore، تراکنش، audit/outbox، idempotency و مالکیت session.
- Web، Terminal و PDA: بررسی مسیرهای عملیاتی و تطابق API، نقش و device، و رفتار خطا؛ بررسی واقعی scanner، scale و printer جداگانه انجام شود.
- آفلاین و امنیت: تست IndexedDB در مرورگر، تغییر کاربر/سایت/دستگاه، logout، retry با پاسخ ازدست‌رفته و عدم تکرار اثر در PostgreSQL.
- استقرار و cloud: build Alpine، proxy و routing هر سایت، مجوز گزارش، sync، سلامت و حجم‌های پایدار را در Compose ایزوله بررسی کنید.
- طراحی: فونت‌های محلی و آیکون‌ها و بهبودهای باقی‌مانده Ilia پس از بررسی مجوز و حفظ رفتار عملیاتی انتخاب شوند.

برای هر اصلاح، از `integration/ui-backend` یک شاخه مستقل بسازید و PR آن را به همین شاخه هدف بگیرید. نتیجه تست‌ها، موارد skip و محدودیت‌ها را در PR ثبت کنید. `main` هدف انتشار این مرحله نیست. بررسی visibility و دسترسی مخزن پیش از اشتراک‌گذاری با تیم لازم است.

## ساختار شاخه‌ها و مسئولیت‌های پیشنهادی

مخزن canonical، `https://github.com/abbasi0abolfazl/storemesh-platform`، منبع مشترک تیم است. `main` شاخه پایدار انتشار و `integration/ui-backend` شاخه مشترک توسعه و ادغام است. برای قابلیت‌های جدید از `feat/*`، برای رفع خطا از `fix/*` و برای آماده‌سازی انتشار از `release/*` استفاده شود. شاخه‌های کاری از `integration/ui-backend` منشعب و با PR به همان شاخه بازگردانده شوند. مخزن‌های مکمل Ilia و Mohammad Hossein منابع تاریخی‌اند. آدرس شاخه منتشرشده و PR draft باید پس از ایجاد و تأیید در GitHub ثبت شوند؛ وضعیت و دسترسی آنها در این نسخه هنوز تأیید نشده است.

تقسیم کار زیر پیشنهادی است و به معنای نقش سازمانی یا دسترسی تأییدشده نیست:

- ابوالفضل: معماری، یکپارچه‌سازی، زیرساخت، Docker، CI/CD و هماهنگی فنی.
- ایلیا: UI/UX، RTL، تایپوگرافی، طراحی ایستگاه‌ها، هماهنگی بصری و کاربردپذیری frontend.
- محمدحسین: یکپارچه‌سازی React، backend، قراردادهای API، PostgreSQL، منطق کسب‌وکار و جریان‌های عملیاتی.

پیش از شروع همکاری، مالک مخزن باید دسترسی هر عضو و امکان خواندن و ارسال PR یا push به شاخه کاری را در GitHub تأیید کند. هیچ مجوز یا دعوتی توسط این راهنما ایجاد نمی‌شود.

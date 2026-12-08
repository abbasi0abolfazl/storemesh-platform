# اعتبارسنجی مرحله چهارم

## اثر انگشت و محیط

`HEAD` برابر `f6c220a1778a4b2e6455f7be0fbc12c8f4d06621` و merge باز است. SHA-256 خروجی `git diff --binary HEAD -- . ':!docs/integration'` در زمان آزمون `c77779d0c89c69a3fec1c9ff2c56a48496829ea94e259476d50152027642a842` بود. این اثر انگشت patch نسبت به HEAD است و مستندات integration را عمداً کنار می‌گذارد؛ SHA یک commit نیست. Node 22.23.5 استفاده شد. هیچ commit یا deployment انجام نشد.

## PostgreSQL و fixture ارتقا

`/tmp/storemesh-postgres-verification.log` فقط خطای `permission denied while trying to connect to the docker API at unix:///var/run/docker.sock` دارد؛ هیچ migration در آن لاگ اجرا نشده است. همین خطا در sandbox تکرار شد. فایل `scripts/integration/upgrade-fixture.sql` رکوردهای مصنوعی site، master data، container، delivery، batch، delivery basket، measurement، inventory ledger و audit را به schema تا 080 اضافه می‌کند. اسکریپت میزبان پیش و پس از 081–083 مقادیر مهم را مقایسه می‌کند و اجرای مجدد، constraint، failure rollback و dump/restore را نیز هدف می‌گیرد. `bash -n scripts/integration/verify-postgres-host.sh` با exit 0 انجام شد، ولی SQL و اسکریپت روی PostgreSQL اجرا نشده و باید صحت آن‌ها در میزبان بررسی شود.

برای اجرا از ریشه `storemesh-main` روی میزبان دارای Docker و وابستگی‌های نصب‌شده:

```bash
set -o pipefail
./scripts/integration/verify-postgres-host.sh 2>&1 | tee /tmp/storemesh-phase4-postgres-host.log
```

اسکریپت container نام‌تصادفی، پورت loopback تصادفی و پایگاه‌های disposable می‌سازد و در پایان فقط منابع موقت خود را پاک می‌کند. از داده production استفاده نکنید. اگر اجرا شکست خورد، خروجی و exit code را برای ریشه‌یابی حفظ کنید.

## آزمون‌های sandbox روی درخت فعلی

- React: `npm run typecheck`, `npm run build:all` و اجرای مستقیم چهار فایل `test/*.test.js` exit 0؛ پنجره مرورگر و سرور واقعی بررسی نشدند.
- قراردادها: اجرای مستقیم ۵۲ فایل تست exit 0 و `node scripts/route-parity.mjs` exit 0؛ ۱۶۹ مسیر سایت و ۸ مسیر cloud.
- backend: اجرای مستقیم ۱۵۳ فایل بدون `DATABASE_URL` و بدون `NODE_TEST_CONTEXT`، exit 1؛ ۳۰۸ تست موفق، ۱۵۶ ناموفق، ۱۰۳ ردشده. ۱۱۲ شکست به پیکربندی LABEL مربوط است؛ تابع fallback صریحاً `NODE_TEST_CONTEXT` را چک می‌کند و همان رفتار در baseline نیز وجود دارد. اجرای مستقیم فایل‌ها عین `node --test` نیست.
- backend با `NODE_TEST_CONTEXT=1`، برای بازسازی context مورد انتظار runner در اجرای مستقیم: exit 1؛ ۴۱۹ موفق، ۴۵ ناموفق، ۱۰۳ ردشده. هر ۴۵ شکست `listen EPERM` بودند. لاگ‌های فایل‌ها در `/tmp/storemesh-phase4-context.mDJVcT/` هستند. این تغییر محیط، آزمون PostgreSQL یا HTTP را موفق نمی‌کند.
- cloud بدون پایگاه: اجرای مستقیم هفت فایل exit 1؛ ۷ موفق، یک شکست `listen EPERM` و ۴ ردشده، لاگ‌ها در `/tmp/storemesh-phase4-cloud.CskQbH/`.
- `git diff --cached --check` و `bash -n scripts/integration/verify-postgres-host.sh` exit 0. `docker info` exit 1 با permission denied. قالب Compose در مرحله قبل اعتبار ساختاری گرفته، نه آزمون image یا routing.

## کارهای تأییدنشده

Playwright، مرورگر واقعی، durability IndexedDB، سایت و کاربر در مرورگر، پاسخ ازدست‌رفته پس از commit PostgreSQL، idempotency اتمی، image Alpine، Nginx، site isolation، RBAC، session ownership و انتقال event به cloud در runtime اجرا نشده‌اند. بسته Playwright پروژه نصب نیست و sandbox مانع listen و Docker است. آزمون سخت‌افزار، فونت‌ها و آیکون‌های Ilia و مجوزشان نیز کامل نشده است. مجاز نیستیم این موارد را PASS بنامیم. merge باز نگه داشته شد.

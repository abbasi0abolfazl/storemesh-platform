# اعتبارسنجی مقدماتی

محیط: Node v20.20.2، npm 12.2.0 (هشدار ناسازگاری نسخه). مبنا: f6c220a؛ منبع: c385ecb. PostgreSQL و اتصال Docker daemon در دسترس نبودند.

- PASS: `cd packages/contracts && node --test`، ۵۲ فایل تست، بدون شکست؛ `node scripts/route-parity.mjs`، ۱۶۹ مسیر سایت و ۸ مسیر cloud.
- PASS: `node scripts/sync-ui-core.mjs --check` از ریشه.
- FAIL: `node packages/ui-core/test/ui-core.test.js`: ۱۲ موفق و یک شکست در assertion خروجی sync؛ خود دستور sync موفق است.
- FAIL: چهار تست انتخابی site-server: یکی موفق، سه مورد به علت نبود بسته `pg` اجرا نشدند.
- UNAVAILABLE: `npm ci --offline` برای React و site-server به علت نبود بسته‌های vite و pg-protocol در cache. build، typecheck و تست کامل اجرا نشدند.
- UNAVAILABLE: migration روی PostgreSQL 17، ارتقای داده قبلی، Compose، مرورگر، سخت‌افزار و آزمون سرتاسری.
- NOT_RUN: بازگردانی backup، آزمون امنیتی کامل و ارزیابی آسیب‌پذیری وابستگی‌ها.

برای ارتقا و rollback باید ابتدا backup سازگار PostgreSQL گرفته و restore روی پایگاه disposable بررسی شود؛ هیچ migration روی داده واقعی اجرا نشده است. تصمیم بازبینی و تولید: NO-GO تا رفع موارد بحرانی و تکمیل آزمون‌ها.

## ادامه مرحله دوم

- محیط اجرای فعلی پس از انتخاب مسیر nvm: Node 22.23.5 و npm 10.9.9؛ pnpm 12.23.0. Docker client قابل اجرا است، ولی `docker info` روی socket با `permission denied` شکست می‌خورد. sandbox اتصال و listen محلی را با `EPERM` محدود می‌کند. مجوز خروج از sandbox در سیاست محیط قابل درخواست نیست.
- PASS: `cd apps/react-clients && npm run typecheck && npm run build:all`، هر سه هدف؛ اجرای مستقیم سه فایل `test/*.test.js`، ۱۶ تست موفق (۱۴ تست موجود و ۲ تست رفتاری API). آزمون‌های موجود عمدتاً ایستا هستند.
- PASS: `node packages/ui-core/test/ui-core.test.js`: ۱۳ مورد؛ `node scripts/sync-ui-core.mjs --check`. تست دیگر subprocess نمی‌سازد و تابع واقعی بررسی را مستقیم فراخوانی می‌کند.
- PASS: `node apps/terminal/test/badge-pin.test.js`، یک تست؛ `node apps/web/test/ui-contract.test.js`، ۵۲ تست. قراردادها و route parity مجدداً بررسی شدند: ۱۶۹ مسیر سایت و ۸ مسیر cloud.
- PASS: `docker compose --profile react config --quiet` با مقادیر آزمایشی محیطی؛ این فقط اعتبار syntax است و به معنای build یا اجرای کانتینر نیست.
- FAIL/UNAVAILABLE: اجرای مستقیم فایل‌های backend بدون `DATABASE_URL` در ۶۷ فایل شکست گزارش کرد؛ بخشی از HTTPها به `listen EPERM` وابسته‌اند و شکست‌های دامنه مستقل نیز نیازمند بررسی هستند. fixture برچسب در تست‌های step2 و step3 اصلاح شد؛ هر کدام سه تست دامنه موفق و یک تست HTTP با `EPERM` دارند. تست cloud گزارش دسترسی نیز با `listen EPERM` شکست خورد. اجرای معمول `node --test` در این sandbox به subprocess محدودشده متکی است؛ خروجی تست‌های مستقل مبنای گزارش است.
- NOT_RUN: PostgreSQL 17، migration تازه و ارتقا، آزمون restore، image build Alpine، اجرای Nginx، مرورگر و آزمون قطع اتصال، idempotency اتمی سرور، سخت‌افزار و سناریوی مشترک سه کلاینت. هیچ داده تولیدی استفاده نشد.
- صف جدید در IndexedDB قبل از ارسال ثبت و به مبدأ، کاربر و دستگاه محدود می‌شود و replay با Web Locks مرتب است؛ صحت رفتاری، همزمانی، خرابی ذخیره و تأیید سرور هنوز آزمون نشده‌اند. صف قدیمی sessionStorage به علت نداشتن هویت، خودکار منتقل نمی‌شود و هشدار داده می‌شود. خروج تلاش best-effort برای ابطال server-side دارد؛ در صورت قطع ارتباط ابطال تأیید نشده است.
- `integration/ui-backend` هنوز merge باز دارد؛ تا رفع موانع و گذر آزمون‌ها نباید commit ادغام تکمیل یا استقرار انجام شود. تصمیم بازبینی نهایی و تولید: NO-GO.

## مرحله سوم

شواهد میزبان، تفکیک شکست‌ها، اصلاحات و برنامه تست میزبان در `phase3-stabilization.md` آمده‌اند. تست QC جدید و پنج تست صف با دوگانه ذخیره‌سازی در Node 22 موفق بودند؛ این‌ها اثبات رفتار PostgreSQL یا مرورگر نیستند. `scripts/integration/verify-postgres-host.sh` فقط از نظر syntax بررسی شده و اجرای واقعی آن در sandbox مسدود است.

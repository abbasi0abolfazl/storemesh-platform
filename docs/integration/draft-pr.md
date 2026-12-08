# StoreMesh Full-Stack Integration — Team Review

**Draft: team review only; not production-ready.**

این شاخه React Web، Terminal و PDA را در `apps/react-clients` کنار Site API و PostgreSQL موجود قرار می‌دهد؛ کلاینت‌های کلاسیک حفظ شده‌اند و Figma نمونه اختیاری است. API، قرارداد و مهاجرت‌های 081–083 برای وزن مورد انتظار، ردیابی سبد و بچ، اصلاح بعد از تأیید، کسری و override گسترش یافته‌اند. منبع پایه `f6c220a1778a4b2e6455f7be0fbc12c8f4d06621`، شاخه React مخزن Mohammad Hossein برابر `c385ecbfffe1da8dd1cc09a8c16eb545ba29d9b6` و نقطه مشترک modularization برابر `1ce9790e0d19198df89b850be19bf34fae80191f` است؛ تغییرات منتخب Ilia از `f125acf2533df38b1ffe41f75fa2343b8edc8fc1` اقتباس شده‌اند.

تغییرات شامل دستگاه ثبت‌شده برای session، رد پاسخ نامعتبر API، صف IndexedDB با scope سایت/کاربر/دستگاه و کلید پایدار، proxy هم‌مبدأ، profile اختیاری React، CI فرانت‌اند و رفع replay قرنطینه QC است. این‌ها به معنی اثبات کامل امنیت، عدم تکرار در PostgreSQL یا دوام آفلاین نیستند.

**اعتبارسنجی:** typecheck و build سه کلاینت، تست‌های مستقیم React و UI-core، بررسی sync، تست‌های قرارداد و route parity و اعتبار ساختاری Compose در محیط موجود موفق بودند. PostgreSQL، ارتقا، browser E2E، Docker image و routing، hardware، cloud sync و بازیابی آزمون نشده‌اند. backend و cloud در sandbox محدودیت `listen EPERM` دارند؛ آزمون‌های PostgreSQL بدون پایگاه skip شدند. شواهد و شمارش‌ها در `docs/integration/phase4-runtime.md` و `verification.md` آمده‌اند.

**موانع:** پوشش workflow و role، مالکیت session و دستگاه، صف آفلاین در مرورگر واقعی و replay اتمی، routing و site isolation، مهاجرت و restore، cloud reporting و همگام‌سازی و ابزارهای سخت‌افزاری نیاز به بررسی و آزمون دارند. فونت، آیکون و برخی اصلاحات UI/UX Ilia هنوز یکپارچه نشده‌اند. پروفایل Compose و کلاینت‌ها نباید برای production استفاده شوند.

بازبینان مسئول بررسی دامنه و migration، امنیت و RBAC، برابری عملکردی سه رابط، رفتار آفلاین و آزمون مرورگر، و Compose/سایت/cloud و سخت‌افزار هستند. راهنمای همکاری و فرمان‌ها در `docs/integration/TEAM-REVIEW.md` است. این PR نباید تا رفع موانع ادغام یا مستقر شود.

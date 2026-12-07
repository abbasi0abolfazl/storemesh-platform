# گام ۱: لایه پایه مشترک، رفع خطاهای زمان اجرا، پوسته یکپارچه ترمینال و دکمه بازگشت سراسری

**شاخه:** `feat/ui-modularization`  
**مخزن:** `d:\AI\Projects\anbar\storemesh-platform`  
**وضعیت:** تأییدشده توسط کاربر

---

## ۱. هدف گام ۱

ایجاد زیرساخت کد ماژولار و مشترک برای `apps/web` و `apps/terminal` (بدون تغییر دادن `Dockerfile`ها و `docker-compose.yml`)، رفع خطاهای بحرانی زمان اجرا در صفحات `#quality` و `#packaging` وب، اصلاح نشت رویداد اسکنر و ناهماهنگی کلاس‌های CSS، یکپارچه‌سازی راه‌انداز ماژول‌های ترمینال همراه با دکمه خروج اپراتور، و افزودن **دکمه بازگشت (Back)** در کل سیستم (وب و ترمینال) با حفظ اطلاعات نشست و فرم‌های در حال ورود.

---

## ۲. تصمیم‌های تأییدشده با کاربر

1. **معماری اشتراک‌گذاری کد (روش ۱):**
   - منبع واحد حقیقت در `packages/ui-core/` قرار می‌گیرد (`format.js`, `http.js`, `nav-history.js`, `scanner-capture.js`, `terminal-shell.js`, `tokens.css`).
   - اسکریپت `scripts/sync-ui-core.mjs` + تست خودکار مطمئن می‌شوند فایل‌های هم‌تراز در ریشه `apps/web/` (مطابق الگوی `COPY index.html style.css *.js` در `apps/web/Dockerfile`) و در `apps/terminal/src/` (مطابق `COPY src/` در `apps/terminal/Dockerfile`) همیشه عیناً برابر باشند.
   - هیچ تغییری در `Dockerfile`ها و `infrastructure/docker-compose.yml` داده نمی‌شود تا با تنظیمات مسئول فنی تداخلی پیش نیاید.

2. **رفتار دکمه «بازگشت» (حالت A):**
   - **در پنل وب:** تاریخچه مسیرهای دیده‌شده با `createNavigationHistory()` ثبت می‌شود. دکمه `← بازگشت` در نوار بالا به مسیر قبلی برمی‌گردد و مقادیر تایپ‌شده/انتخاب‌شده فرم‌های همان نشست را حفظ می‌کند تا با جابه‌جایی اشتباه، اطلاعات از دست نرود.
   - **در ترمینال:** نوار عملیات دارای دکمه واضح `→ بازگشت` در همه مراحل (`delivery` ← `role`، `weigh` ← `delivery`، `complete` ← `weigh`) و در همه ماژول‌های جانبی (`packaging`, `quality`, `transfer`, `consumables`) است. هنگام برگشت از `weigh` به `delivery`، تحویل باز و سبدهای ثبت‌شده و پیش‌نویس فرم حفظ می‌شوند؛ و اگر هنوز سبدی ثبت نشده باشد، اپراتور در صفحه `delivery` دکمه «لغو تحویل باز و تغییر تأمین‌کننده» دارد.

---

## ۳. محدوده و فایل‌ها

- **جدید:** `packages/ui-core/` (`format.js`, `http.js`, `nav-history.js`, `scanner-capture.js`, `terminal-shell.js`, `tokens.css`, `test/ui-core.test.js`) و `scripts/sync-ui-core.mjs`
- **به‌روزرسانی `apps/web/`:** فایل‌های همگام‌سازی‌شده `ui-core-*.js`, `scanner-capture.js`, `style.css` (توکن‌ها + کلاس‌های `.warning`, `.ghost`, `.secondary`, `.danger`, `.error-note`, `.form-error`, `.back-btn`), `app.js` (رفع کرش `state.user` و `units`، دقت ۳ اعشار وزن، ساعت تهران، ترجمه نقش کاربر در هدر، دکمه بازگشت با حفظ پیش‌نویس فرم).
- **به‌روزرسانی `apps/terminal/`:** فایل‌های همگام‌سازی‌شده در `src/` (`ui-core-*.js`, `terminal-shell.js`), `scanner-capture.js`, `style.css` (رفع شکست Grid و استایل دکمه بازگشت/خروج/راه‌انداز)، `index.html`, `terminal-ui.js`, `packaging-ui.js`, `quality-ui.js`, `transfer-ui.js`, `consumables-ui.js`, `src/view-html.js`.
- **خارج از محدوده گام ۱:** تغییرات `apps/pda`، تغییرات منطق باسکول چندگانه/کدگذاری/لیست وزن مورد انتظار (گام ۲)، ویرایش پس از تأیید و QC سبدبه‌سبد (گام ۳)، اصلاح مسیر استثنایی (گام ۴).

# طراحی کلاینت‌های رسمی React 19 + TypeScript (انتقال ظاهر `figma-make-ui` روی بک‌اند واقعی)

**تاریخ:** 2026-12-08  
**شاخه:** `feat/react-production-ui` (منشعب از `feat/ui-modularization` در کامیت `1ce9790`، بر پایه `origin/main` `f6c220a`)  
**مسیر ایزوله:** `D:\Projects\storemesh-platform-react`

---

## ۱. هدف و اصول کلیدی

1. **ایزوله‌سازی کامل:** تمام تغییرات از طریق `git worktree` در `D:\Projects\storemesh-platform-react` انجام می‌شود تا مخازن `D:\AI\Projects\anbar` و `D:\AI\Projects\anbar\storemesh-platform` دست‌نخورده باقی بمانند.
2. **حذف کامل `localStorage` mock (`AGENTS.md` Rule 3):** هیچ داده فیک یا شبیه‌ساز `storemesh.prototype.*` در کلاینت‌های رسمی وجود ندارد. تمام داده‌ها، وزن‌ها، اسکن‌ها، احراز هویت و اعتبارسنجی‌ها مستقیماً از `apps/site-server` (`:3000`) و `apps/cloud` (`:4000`) دریافت و ثبت می‌شوند.
3. **رعایت قراردادها و امنیت:**
   - تمام درخواست‌های تغییردهنده وضعیت (`POST`, `PATCH`, `DELETE`) با هدر `Idempotency-Key` (UUID) ارسال می‌شوند.
   - بدون URL هاردکدشده `127.0.0.1` (تشخیص پویای میزبان یا تنظیم `siteApi` / `cloudApi`).
   - پشتیبانی کامل از `dir="rtl"` و `lang="fa"` و جلوگیری از XSS.
   - توزین رسمی در `POST /api/measurements` پیش از عملیات دریافت، بسته‌بندی (`UNIT`) و تخلیه چرخه‌های غیرفریز.
4. **ساختار ماژولار چندهدفه (`apps/react-clients/`):**
   - پکیج React 19 + TypeScript + Tailwind v4 + Vite 8 با لایه مشترک `src/core/` و کامپوننت‌های مشترک `src/shared/`
   - تولید ۳ بیلد استاتیک مجزا:
     - `dist/terminal` (پورت `:8081`)
     - `dist/web` (پورت `:8080`)
     - `dist/pda` (پورت `:8082`)

---

## ۲. فازبندی اجرا

- **فاز ۱:** ایجاد worktree، زیرساخت مشترک `src/core/` و `src/shared/`، و پیاده‌سازی کامل **ترمینال ایستگاهی (`TerminalApp` - `:8081`)** متصل به APIهای واقعی + اتصال `launcher.mjs` + تست‌ها و بیلد.
- **فاز ۲:** پیاده‌سازی **پنل مدیریت وب (`WebApp` - `:8080`)** در ۲۱ صفحه ماژولار متصل به `site-server` و `cloud` + دکمه بازگشت سراسری و حفظ پیش‌نویس فرم.
- **فاز ۳:** پیاده‌سازی **اپلیکیشن موبایل (`PDAApp` - `:8082`)**، به‌روزرسانی `Dockerfile`های Nginx (multi-stage build) و تست‌های نهایی یکپارچه.

# گزارش جامع تغییرات، ماژولارسازی و نسخه React UI (StoreMesh)

این سند خلاصه کامل تغییراتی است که نسبت به شاخه پایه (`main` در کامیت `f6c220a`) روی این مخزن انجام شده است.

---

## ۱. نقشه شاخه‌ها در مخزن

| شاخه | توضیح | وضعیت |
|---|---|---|
| `main` | نسخه پایه اصلی (Upstream Baseline) | دست‌نخورده |
| `feat/ui-modularization` | نسخه ماژولارشده با UI کلاسیک (`packages/ui-core`) + ۱۲ فیچر عملیاتی + فیکس سشن | فعال و آماده اجرا |
| `feat/react-production-ui` | تمام قابلیت‌های `feat/ui-modularization` + **UI تولیدی React/TypeScript منطبق با فیگما** در `apps/react-clients/` + فیکس سشن + دکمه بازگشت مرحله‌ای | فعال (شاخه فعلی) |

---

## ۲. خلاصه ۱۲ فیچر عملیاتی اضافه‌شده (بک‌اند، قراردادها و دیتابیس)

این فیچرها در `apps/site-server/`، قراردادهای `packages/contracts/openapi/storemesh.yaml` و مایگریشن‌های SQL (`081`–`083`) پیاده‌سازی شده‌اند:

1. **پشتیبانی چندباسکوله هم‌زمان (`scaleId`):** اتصال به چند باسکول فعال و ثبت شناسه باسکول روی اندازه‌گیری‌ها و `containerId` (کامیت `f8ad532`).
2. **ردیف‌های داینامیک وزن و گرید مورد انتظار در تحویل (`expectedGradeWeights`):** تعریف چند گرید و وزن مورد انتظار در شروع تحویل (کامیت `f8ad532`, مایگریشن `081`).
3. **ویرایش خطی سبدها و کانتینر اصلی ثابت (`rootBatchCode` / `stageCode`):** ویرایش سبد پیش از تأیید، ثبت `containerTrail` و حفظ کد ریشه و مرحله روی بچ‌ها (کامیت‌های `f8ad532` و `4006a47`, مایگریشن `081`).
4. **بخش‌بندی گرید و جابه‌جایی شستشو (`WASH` swap):** مدیریت سرنوشت گریدها و قوانین مرحله شستشو (کامیت `f8ad532`).
5. **دریافت تک‌سبدی (`per-basket`), سیاست ویرایش پس از تأیید (`postConfirmEdit`) و گزارش تحقق تأمین‌کننده:** ویرایش با دلیل و حسابرسی + مسیر `/api/reports/supplier-fulfillment` (کامیت `4006a47`, مایگریشن `082`).
6. **هشدار کمبود وزن بحرانی (Critical Shortage Alerts):** ثبت و نمایش هشدار اختلاف وزن تحویلی با وزن مورد انتظار (کامیت `4006a47`, مایگریشن `082`).
7. **بازنویسی استثنایی بچ و سیاست قابل تنظیم سرپرست (`SUPERVISOR`):** ثبت `exceptionalOverrides` روی بچ با دلیل اجباری و گزارش `/api/reports/exceptional-overrides` (کامیت `bb9816b`, مایگریشن `083`).
8. **پنجره‌های مودال و انتخابگر جستجوپذیر (`ui-core-dialog`, `ui-core-select`):** حذف دیالوگ‌های بومی مرورگر (`alert`/`confirm`/`prompt`) و افزودن جستجوی زنده در انتخابگرها (کامیت `bb9816b`).
9. **نوار سخت‌افزار زنده و اتصال کامل `PDA` به `ui-core`:** نمایش وضعیت اسکنر، باسکول و چاپگر و یکپارچه‌سازی عملیات PDA (کامیت‌های `f43805b` و `24f0116`).
10. **شروع روند اولویت با اسکن و حفظ کد سبد در بازگشت (`priority scan` & `restoreLastScan`):** شروع فوری کار اولویت‌دار با اسکن کد و حفظ اسکن معتبر هنگام بازگشت به مرحله قبل (کامیت `ae485eb`).
11. **رفع باگ `nonBlocking` و تمدید فعالیت سشن هنگام `RESUME`:** رعایت پرچم `nonBlocking` در `assertShipmentItemEligible` (`f0a87d9`) و به‌روزرسانی `lastActivityAt` در `domain.js` هنگام ازسرگیری سشن (`a66c64e`).
12. **خودکارسازی اجرا روی سیستم همکاران (`launcher.mjs`, `seed-clean-base.mjs`):** پشتیبانی از پورت‌های جایگزین ویندوز، CORS داینامیک، نصب خودکار وابستگی‌های بک‌اند و بیلد خودکار `apps/react-clients` در اولین اجرا (`30211ed`, `c823042`, `44922a6`).

### مایگریشن‌های جدید PostgreSQL (بزرگ‌تر از `080`)
- `apps/site-server/migrations/081_step2_delivery_expected_and_batch_trail.sql`
- `apps/site-server/migrations/082_step3_post_confirm_edit_and_critical_shortage.sql`
- `apps/site-server/migrations/083_step4_exceptional_overrides_and_supervisor.sql`

---

## ۳. ماژولارسازی (قبل و بعد)

### لایه کلاسیک (`packages/ui-core/`)
- **قبل (`main`):** منطق‌های `HTTP`، فرمت اعداد/تاریخ، تاریخچه ناوبری، فیلتر اسکنر، دیالوگ‌ها و ویجت‌ها به‌صورت پراکنده در فایل‌های تک‌فایلی `apps/web/app.js`، `apps/terminal/terminal-ui.js` و `apps/pda/app.js` قرار داشتند.
- **بعد (`feat/ui-modularization`):** استخراج ۱۴ فایل ماژولار در `packages/ui-core/` (`http.js`, `format.js`, `nav-history.js`, `terminal-shell.js`, `dialog.js`, `entity-select.js`, `dynamic-rows.js`, `scale-selector.js`, `scanner-capture.js`, `operations.js`, `workflows.js`, `widgets.js`, `tokens.css`) همراه با اسکریپت همگام‌سازی `scripts/sync-ui-core.mjs` و پاک‌سازی فایل‌های تکراری در `apps/figma-make-ui/`.

### لایه تولیدی React (`apps/react-clients/` در شاخه فعلی)
ساختار ماژولار React + TypeScript + Tailwind v4 با بیلد سه‌گانه مستقل (`terminal`, `web`, `pda`) و اتصال ۱۰۰٪ به API واقعی سرور (بدون `localStorage` شبیه‌ساز):

- **`src/core/`:** هسته مشترک شامل `api.ts` (کلاینت API با `Idempotency-Key`)، `auth.tsx` (مدیریت توکن JWT، خروج خودکار در `401` و ازسرگیری خودکار سشن `SUSPENDED`)، `scale.tsx`، `scanner.ts`، `format.ts` و `env.ts`.
- **`src/shared/`:** کامپوننت‌های مشترک UI (`UIPrimitives.tsx`, `ScaleConsole.tsx`, `ScannerInput.tsx`, `ProductionSubflows.tsx`).
- **`src/terminal/`:** پوسته ترمینال (`TerminalApp.tsx`, `TerminalLogin.tsx`, `StationSelector.tsx`) و ایستگاه‌های ماژولار (`ReceivingStation.tsx`, `ProductionStations.tsx`, `PackagingShippingStations.tsx`, `QualityTransferConsumablesStations.tsx`).
  - **تطابق ۱:۱ با ۱۳ ایستگاه فیگما (`01 دریافت` تا `13 ارسال`):** حذف زیرتیترها و کاشی‌های اضافی از کارت‌های ایستگاه (`3eecc6c`).
  - **دکمه `→ بازگشت` مرحله‌ای (`5425a13`):** بازگشت به مرحله عملیاتی قبلی (بستن مودال ← بستن ویرایشگر ← بازگشت از نمای تکمیل به مرحله ۱ با حفظ محموله باز ← انتخاب ایستگاه) بدون `history.back()`.
- **`src/web/`:** پنل مدیریت وب شامل ۲۱ صفحه در ماژول‌های `DashboardScreen.tsx`، `OperationsScreens.tsx`، `QualityAndResourcesScreens.tsx` و `GovernanceAndSystemScreens.tsx`.
- **`src/pda/`:** کلاینت هندهلد `PDAApp.tsx` با ۷ تب عملیاتی و صف آفلاین `offlineQueue.ts` + PWA Manifest.
- **استقرار کانتینری:** افزودن `apps/react-clients/Dockerfile` (multi-stage با `BUILD_TARGET`) و `nginx.conf` و اتصال سرویس‌های `web`، `terminal-ui` و `pda-ui` در `infrastructure/docker-compose.yml`.

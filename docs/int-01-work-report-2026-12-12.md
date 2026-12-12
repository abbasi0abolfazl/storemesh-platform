# گزارش جامع کارهای انجام‌شده (INT-01) — StoreMesh

این گزارش مستندسازی کامل کارهای انجام‌شده در بخش **ماژولارسازی**، **فیچرهای عملیاتی**، **بهینه‌سازی‌های ریز UI/UX و تطبیق سایز صفحه‌نمایش**، و **دیباگ‌ها و رفع باگ‌ها** روی شاخه `team/development` (بر پایه `7f9bac2`) است.

---

## ۱. معماری و ماژولارسازی (`apps/react-clients`)

تمامی کلاینت‌های جدید در `apps/react-clients` با ساختار ماژولار، تفکیک مسئولیت‌ها و اتصال مستقیم به APIهای واقعی `apps/site-server` پیاده‌سازی شدند (بدون هیچ‌گونه شبیه‌ساز `localStorage` یا قفل `TEST_ONLY_*`):

- **لایه هسته (`src/core/`):**
  - `api.ts`: کلاینت HTTP یکپارچه با الزام `Idempotency-Key` روی متدهای تغییردهنده وضعیت، پشتیبانی از مسیرهای واقعی سرور (`/api/auth/password/change`, `receiveConsumable` با `{ quantity, source }`, گزارش‌های جدید و عملیات تحویل/تولید).
  - `auth.tsx`: مدیریت JWT، خروج خودکار در انقضا یا `401`، مدیریت نشست (`ensureSession`)، ازسرگیری نشست معلق (`SUSPENDED`)، نگهداری `activeStation` / `setActiveStation` و نقش پیش‌فرض (`selectedRole`).
  - `scale.tsx`: مدیریت اتصال زنده باسکول (`ScaleProvider`, `useLiveScale`) و همگام‌سازی خودکار با ایستگاه فعال.
  - `scanner.ts`: دریافت ورودی اسکنر سخت‌افزاری (کیبورد burst) و تزریق کنترل‌شده به فیلدهای اسکن (`useScannerField`).
  - `format.ts` و `env.ts`: ترجمه خطاهای عملیاتی سرور به فارسی، فرمت وزن/تاریخ تهران و تشخیص میزبان تست محلی.
- **مولکول‌های مشترک UI (`src/shared/`):**
  - `BrandMark.tsx`: نشان تجاری `TsMark`.
  - `QrCode.tsx`: تولید QR واقعی SVG با `qrcode-generator` شامل `QrCodeImage`، `OperatorQrCard`، `OperatorQrPrintPortal`، `SingleUseQrPrintPortal` و `ContainerQrModal`.
  - `InventoryComponents.tsx`: کامپوننت‌های `InventoryKindBadge`، `InventoryBatchRow`، `InventoryBatchDetails` و محاسبه سن بچ (`computeAgingDays`).
  - `ScaleConsole.tsx`: نوار باسکول مشترک ترمینال (`TerminalSharedScaleBar`) و بنر باسکول خطوط تولید (`ProductionScaleBanner`).
  - `ScannerInput.tsx` و `ProductionSubflows.tsx`: ورودی اسکنر و زیرجریان‌های مشترک خطوط تولید.
  - `UIPrimitives.tsx`: `ModalDialog` (پورتال‌دار و مجهز به Auto-Fit خودکار)، `PagedModal`، `QrReadyCard`، `NoticeBanner`، `ActionButton`، `Card` و `StatCard`.
- **کلاینت ترمینال (`src/terminal/`):**
  - `TerminalApp.tsx`: پوسته اصلی ترمینال با ناوبری مرحله‌ای (`→ بازگشت`)، هدر `TsMark` و همگام‌سازی ایستگاه فعال با باسکول و نشست.
  - `TerminalLogin.tsx`: صفحه ورود اپراتور با برندینگ `TStock`، تصویر `warehouse-scene.svg` و پشتیبانی همزمان از ورود رمز عبور و کارت QR پرسنلی + PIN.
  - `StationSelector.tsx`: گرید انتخاب ایستگاه شامل **۱۳ ایستگاه دقیق فیگما** (`01 دریافت` تا `13 ارسال` با آیکون‌های PNG اختصاصی در `station-icons/`)، کاشی «تحویل‌های اخیر» و نوار «شروع روند اولویت با اسکن QR».
  - `RecentDeliveriesPanel.tsx`: صفحه مجزای تحویل‌های اخیر متصل به `api.deliveries()` با فیلتر وضعیت و اسکرول داخلی ردیف‌ها.
  - `TerminalTouchShell.tsx`: متغیرهای سیال صفحه‌نمایش، `TerminalAutoFit` و `cycleTerminalSelect`.
  - ایستگاه‌های تفکیک‌شده (`src/terminal/stations/`): `ReceivingStation.tsx`، `ProductionStations.tsx`، `PackagingShippingStations.tsx` و `QualityTransferConsumablesStations.tsx`.
- **کلاینت وب (`src/web/`):**
  - `WebApp.tsx` و `webNav.ts`: ناوبری ۲۱ صفحه‌ای با منوی کشویی واکنش‌گرا در موبایل (`.web-sidebar`, `.web-menu-btn`, `.web-backdrop`).
  - صفحات تفکیک‌شده (`src/web/screens/`): `DashboardScreen.tsx`، `OperationsScreens.tsx`، `QualityAndResourcesScreens.tsx` و `GovernanceAndSystemScreens.tsx`.
- **کلاینت PDA (`src/pda/`):**
  - `PDAApp.tsx` (۷ تب عملیاتی) و `offlineQueue.ts` (صف آفلاین).
- **استایل، بیلد و استقرار:**
  - `src/styles/index.css` (قوانین چاپ دقیق `#user-qr-print` و `#single-use-print` با `print-color-adjust: exact` و رسپانسیو وب)، `scripts/build-target.mjs`، `Dockerfile` چندمرحله‌ای (`BUILD_TARGET`)، `nginx.conf` و `.gitignore`.
- **حفظ نسخه مرجع:** کلاینت‌های کلاسیک (`apps/web`, `apps/terminal`, `apps/pda`)، `apps/figma-make-ui` و `infrastructure/docker-compose.yml` بدون تغییر روی `7f9bac2` حفظ شدند.

---

## ۲. فیچرهای عملیاتی پیاده‌سازی‌شده (بک‌اند، قراردادها، مایگریشن‌ها و کلاینت‌ها)

- **مایگریشن `081` (`081_step2_delivery_expected_and_batch_trail.sql`):**
  - افزودن `expected_grade_weights` و `expected_total_kg` به `deliveries` برای ثبت وزن/گرید مورد انتظار.
  - افزودن زنجیره ردیابی `root_batch_id`، `root_batch_code`، `origin_container_code`، `stage_code`، `sorted_weight_kg` و `container_trail` به `batches`.
  - افزودن `container_id` و `container_code` به `measurements`.
- **مایگریشن `082` (`082_step3_post_confirm_edit_and_critical_shortage.sql`):**
  - ثبت `root_batch_id` و `root_batch_code` روی `deliveries`.
  - پیاده‌سازی ویرایش سبد پس از تأیید (`post_confirm_edit_count`, `post_confirm_edited_at`, `last_edit_reason`, `last_observed_weight_kg`).
  - پشتیبانی از هشدارهای غیرمسدودکننده کسری وزن بحرانی (`non_blocking`, `shortage_details`) روی `operational_exceptions`.
- **مایگریشن `083` (`083_step4_exceptional_overrides_and_supervisor.sql`) و نقش `SUPERVISOR` (`apps/site-server/src/auth.js`):**
  - افزودن نقش `SUPERVISOR` با دسترسی‌های عملیاتی و تأیید استثناء.
  - پیاده‌سازی تصمیم‌های استثنایی تغییر مبدا، مسیر و مقصد بچ (`POST /api/batches/{batchId}/exceptional-override`) با امکان تأیید دو مرحله‌ای و فلگ‌های گزارش هشدار (`exceptional_overrides`, `origin_override`, `payload`, `requested_roles`, `include_in_alert_report`, `raise_exception_alert`).
- **گزارش‌های جدید در قرارداد OpenAPI (`packages/contracts/openapi/storemesh.yaml`) و سرور:**
  - `GET /api/reports/supplier-fulfillment`: کارنامه تطابق تأمین‌کننده (مقایسه وزن مورد انتظار و وزن دریافتی/سورت‌شده).
  - `GET /api/reports/exceptional-overrides`: گزارش و فید هشدار تصمیم‌های استثنایی.
- **ساخت ظرف یک‌بارمصرف (`SINGLE_USE`) و چاپ QR در دریافت:**
  - ثبت ظرف یک‌بارمصرف با شناسه یکتای سرور، نمایش QR واقعی، چاپ مستقیم لیبل (`SingleUseQrPrintPortal`)، ارسال به صف چاپ سرور (`requestContainerLabel`) و تزریق مستقیم کد در فرم اسکن.
- **کارت QR ورود اپراتور در وب و ترمینال:**
  - صدور `badgeCode` و نمایش `OperatorQrCard` با چاپ رنگی دقیق در بخش کاربران وب و ورود با اسکنر سخت‌افزاری + PIN شش‌رقمی در `TerminalLogin.tsx`.
- **مدیریت کانتینرها و موجودی در وب:**
  - صفحه کانتینرها با ۳ تب، ۴ کارت KPI، مودال QR سبد (`ContainerQrModal`) و ویرایش چندزون؛ نمایش سن و ردیابی بچ‌ها در موجودی (`InventoryBatchRow`).
- **دکمه `→ بازگشت` مرحله‌ای در ترمینال (`TerminalApp.tsx` / `ReceivingStation.tsx`):**
  - بازگشت به مرحله عملیاتی قبلی (بستن مودال، بستن ویرایش خطی، بازگشت از نمای تکمیل به مرحله توزین با حفظ محموله باز، و بازگشت به لیست ایستگاه‌ها) بدون تکیه بر تاریخچه مرورگر.

---

## ۳. تغییرات ریز UI/UX و سیستم تطبیق سایز صفحه‌نمایش

- **سیستم تطبیق‌پذیر سراسری ترمینال (`TerminalTouchShell.tsx` و `TerminalApp.tsx`):**
  - جایگزینی شرط‌های محدود یک رزولوشن خاص با متغیرهای سیال CSS مبتنی بر `clamp(...dvh / ...vw)` شامل `--term-header-h`، `--term-pad-x`، `--term-pad-y`، `--term-gap`، `--term-control-h`، `--term-font` و `--term-modal-pad` و ارتفاع `100dvh` روی پوسته ترمینال؛ در نتیجه تمام ابعاد (`800×400`، `800×480`، `1000×500`، `1280×720` و دسکتاپ) به‌صورت خودکار تنظیم می‌شوند.
  - ارتقای `TerminalAutoFit` برای پوشش عمومی فرم ورود و تمام ۱۳ ایستگاه با محاسبه همزمان ارتفاع/عرض و جلوگیری از ایجاد فضای خالی اضافه هنگام کوچک‌نمایی (`sizerRef`).
- **چیدمان تمام‌صفحه انتخابگر ایستگاه و جدول تحویل‌ها:**
  - شبکه `5×3` ایستگاه‌ها با `sm:auto-rows-fr` در `StationSelector.tsx` برای پر کردن کامل ارتفاع موجود بدون اسکرول در نمایشگرهای افقی.
  - پین شدن هدر، فیلترها و سرستون در `RecentDeliveriesPanel.tsx` و اسکرول داخلی صرفاً روی ردیف‌ها.
- **فشرده‌سازی و خوانایی نوار باسکول (`ScaleConsole.tsx`):**
  - قفل شدن چیدمان ۴ستونه افقی دائم (`terminal-shared-scale-grid`) با کنترل‌های فشرده و فونت سیال وزن تا روی ارتفاع `400px` فضای فرم زیرین حفظ شود.
- **پورتال و Auto-Fit خودکار تمام مودال‌ها (`UIPrimitives.tsx` و `QrCode.tsx`):**
  - رندر `ModalDialog` از طریق `createPortal` مستقیم روی `.raspberry-terminal` و مقیاس‌دهی خودکار با `ResizeObserver` و `MutationObserver` هنگام کوتاه بودن ارتفاع صفحه تا دکمه‌های عملیاتی مودال‌ها بدون نیاز به اسکرول دیده شوند.
- **بهینه‌سازی مودال ظرف یک‌بارمصرف (`ReceivingStation.tsx`):**
  - تبدیل نمایش QR ساخته شده به چیدمان دوستونه افقی (`sm:grid-cols-[auto_1fr]`) تا QR در یک سمت و شناسه ظرف به‌همراه دکمه‌های «چاپ کد»، «صف چاپ» و «استفاده در فرم» در سمت دیگر، در ارتفاع `400px` بدون هیچ اسکرولی در دسترس باشند.
- **کنترل‌های لمسی و موبایل:**
  - دکمه‌های لمسی `+10/-10` وزن مورد انتظار در دریافت، چرخش لمسی `<select>` (`cycleTerminalSelect`) و منوی کشویی موبایل در وب (`max-width: 820px`).

---

## ۴. دیباگ‌ها و باگ‌های برطرف‌شده

1. **رفع خطای `401 Authentication required` و توکن منقضی (`auth.tsx`):** پاک‌سازی نشست و خروج خودکار هنگام دریافت `401` یا انقضای JWT ذخیره‌شده در `sessionStorage`.
2. **رفع خطای `409 Session is not active` پس از `RESUME` (`domain.js` و `auth.tsx`):** به‌روزرسانی `s.lastActivityAt = s.updatedAt` هنگام `RESUME` در سرور، ازسرگیری خودکار نشست معلق در کلاینت و افزودن تست رگرسیون `session-resume-activity.test.js`.
3. **رفع خطای `MEASUREMENT_SCALE_STATION_MISMATCH` و کار نکردن دکمه «ثبت سبد» (`auth.tsx`, `scale.tsx`, `TerminalApp.tsx`, `ReceivingStation.tsx`):** افزودن `activeStation`/`setActiveStation` به نشست، همگام‌سازی خودکار با ایستگاه انتخاب‌شده در ترمینال و ساخت نشست باسکول/تحویل با `station: 'RECEIVING'`.
4. **رفع خطای `TASK_SESSION_ROLE_REQUIRED` روی سرویس‌های وظایف (`auth.tsx`):** مقداردهی خودکار `selectedRole` از `claims.roles[0]` هنگام ساخت نشست در صورت انتخاب نشدن نقش صریح.
5. **رفع اشغال کل صفحه `800×400` توسط نوار باسکول (`ScaleConsole.tsx`, `TerminalTouchShell.tsx`):** حذف `min-height` عمومی از کنترل‌های نوار باسکول، ثابت‌کردن چیدمان ۴ستونه افقی و اصلاح `transform-origin: top right` برای جهت راست‌به‌چپ.
6. **رفع اسکرول اجباری مودال QR و گیر افتادن مودال داخل کانتینر `transform`-شده (`UIPrimitives.tsx`, `ReceivingStation.tsx`):** انتقال مودال به `createPortal` خارج از `.terminal-fit-canvas`، افزودن Auto-Fit به `ModalDialog` و طراحی دوستونه افقی مودال ظرف یک‌بارمصرف.
7. **رفع عدم انتخاب ظرف `SINGLE_USE` و نبود بازخورد خطای خطی در دریافت (`ReceivingStation.tsx`):** افزودن `SINGLE_USE` به لیست `availableReceivingBaskets` و نمایش مستقیم `NoticeBanner` بالای دکمه ثبت سبد در حالت ترمینال.
8. **رفع دفرمه شدن چک‌باکس‌ها و دکمه بستن مودال در ترمینال (`TerminalTouchShell.tsx`):** مستثنا کردن `input[type="checkbox"]`، `input[type="radio"]` و `.proto-modal-close` از `min-height` لمسی دکمه‌ها.
9. **تطابق دقیق با ۱۳ ایستگاه فیگما (`StationSelector.tsx` و ایستگاه‌ها):** حذف زیرتیترهای اضافه و کارت‌های نامربوط از فهرست ایستگاه‌های ترمینال.

---

## ۵. خلاصه راستی‌آزمایی و تست‌ها (بدون خطا و بدون Skip)

- **کلاینت‌های ماژولار React (`apps/react-clients`):** `tsc --noEmit` (۰ خطا)، `npm run build:all` (`terminal`, `web`, `pda`)، `npm test` (**۲۴/۲۴** پاس)، `npm audit --audit-level=high` (**۰** آسیب‌پذیری).
- **قراردادها (`packages/contracts`):** **۸۰/۸۰** تست پاس + بررسی تطابق مسیرهای OpenAPI (`169` مسیر سرور / `8` مسیر کلاد).
- **بک‌اند و پایگاه داده واقعی PostgreSQL 17 (`DATABASE_URL`، مایگریشن‌های `001`–`083`):** `apps/site-server` (**۵۶۶/۵۶۶** پاس)، `apps/cloud` (**۱۲/۱۲** پاس).
- **کلاینت‌های کلاسیک دست‌نخورده:** `apps/web` (**۱۰۹/۱۰۹**)، `apps/terminal` (**۳۱/۳۱**)، `apps/pda` (**۱۴/۱۴**).

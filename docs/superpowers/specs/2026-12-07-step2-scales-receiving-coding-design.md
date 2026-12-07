# گام ۲: تفکیک باسکول‌ها + سریال اجباری سبد، لیست وزن/گرید مورد انتظار، ویرایش کنار حذف و منطق کدگذاری و سرنوشت گریدها

**شاخه:** `feat/ui-modularization`  
**مخزن:** `d:\AI\Projects\anbar\storemesh-platform`  
**وضعیت:** طراحی تأییدشده با `/grill-me`

---

## ۱. دامنه و تصمیم‌های تأییدشده

### الف) تفکیک باسکول‌های چندگانه و سریال اجباری سبد هنگام توزین
- ماژول مشترک جدید `packages/ui-core/scale-selector.js` (همگام‌سازی‌شده در `apps/web` و `apps/terminal/src`):
  - خواندن لیست ترازوهای فعال (`type === 'SCALE' && status === 'ACTIVE'`) از رجیستری دستگاه‌ها (`SCALE-01`, `SCALE-02`, `SCALE-03`, ...).
  - نمایش انتخاب‌گر باسکول در صفحه دریافت وب و ایستگاه توزین ترمینال، و ذخیره انتخاب اپراتور در `localStorage.scaleId`.
  - مسدود کردن ثبت وزن تا زمانی که سریال/کد سبد (`containerId` / `containerCode`) اسکن نشده باشد.
- سمت سرور (`apps/site-server/src/domain.js`):
  - `captureMeasurement`: فیلدهای `containerId` / `containerCode` و `requireContainer` را می‌پذیرد، روی رکورد `measurement` (`containerId`, `containerCode`) ذخیره می‌کند، و وقتی `requireContainer === true` یا تنظیم فعال `RECEIVING.requireScaleContainerScan === true` باشد بدون سبد خطای `400 MEASUREMENT_CONTAINER_REQUIRED` می‌دهد.
  - `receive`: اگر `measurement.containerId` ثبت شده باشد، تطابق دقیق آن با `container.id` دریافت را کنترل می‌کند (`409 MEASUREMENT_CONTAINER_MISMATCH`).

### ب) لیست چندردیفه «گرید + وزن مورد انتظار» به‌جای «تعداد ظروف در انتظار»
- شروع تحویل (`POST /api/deliveries` + فرم‌های شروع تحویل در وب و ترمینال):
  - فیلدهای قدیمی تعداد ظرف یا وزن تکی با آرایه ساختاریافته `expectedGradeWeights: [{ grade, weightKg }]` (اختیاری در تماس‌های قدیمی برای حفظ سازگاری قراردادها) جایگزین می‌شود.
  - محاسبه خودکار `expectedTotalKg` در سرور و امکان اصلاح لیست مورد انتظار پیش از بسته شدن تحویل (`POST /api/deliveries/:deliveryId/expected`).
  - در UI وب و ترمینال: جدول/ردیف‌های تکرارشونده با انتخاب **گرید** + **وزن مورد انتظار (kg)** + دکمه **＋ افزودن ردیف گرید** + حذف ردیف، بدون وجود «تعداد ظرف مورد انتظار».

### ج) دکمه «ویرایش» کنار «حذف» روی سبدهای دریافت و سورتینگ (بدون مودال اضافه)
- در سرور (`POST /api/receiving/baskets/:batchId/update`): امکان ویرایش محصول، گرید، اندازه، دوره برداشت یا جایگزینی وزن با measurement جدید روی سبد ثبت‌شده پیش از `completeDelivery`.
- در UI دریافت (وب و ترمینال): هر سبد ثبت‌شده کنار دکمه حذف/لغو، دکمه مستقیم **ویرایش** دارد.
- در صفحه سورتینگ وب (`#production`): ردیف‌های ورودی و خروجی سورتینگ کنار دکمه حذف، دکمه **ویرایش** دارند (برای تغییر سریع/تنظیم گرید، اندازه، وزن، مقصد یا ویرایش قفل‌گشایی ردیف) بدون هیچ مودال یا دکمه `مشاهده لیست و اصلاح`.

### د) منطق کدگذاری ثابت بچ + کد مرحله‌ای و تعویض سبد (`BSK-10 ← BSK-20`) + گزارش سرنوشت هر گرید
- **ریشه ثابت بچ (`rootBatchId`, `rootBatchCode`) و کد مرحله (`stageCode`):**
  - کد بچ اولیه (`B-SITE-000001` یا پیکربندی `NUMBERING`) به‌عنوان `rootBatchCode` ثابت در کل زنجیره (`DELIVERY_AGGREGATE`, `GRADE_SPLIT`, `MERGE`, `TRANSFORM`, `PACKAGING`, `FRESH_EXPORT`) به ارث برده می‌شود.
  - نگاشت کد مرحله: `RECEIVING: 'RC'`, `SORTING: 'ST'`, `WASHING: 'WS'`, `SLICING: 'SL'`, `FREEZING: 'FR'`, `FREEZE_DRYING: 'FD'`, `DRYING: 'DR'`, `FRESH_EXPORT: 'FE'`, `PACKAGING: 'PK'`, `QUARANTINE: 'QR'`.
  - هر سبد فیزیکی کد دائمی خودش را حفظ می‌کند (مثلاً `BSK-010`, `BSK-020`) و بچ همیشه `originContainerCode` و `containerTrail` (سیر تغییر سبد و وزن و مرحله) را نگه می‌دارد.
- **تعویض سبد تمیز در شست‌وشو و اسلایس (`WASH` / `SLICE` در `/api/transforms`):**
  - همچنان بدون ایجاد بچ جدید (`identity-preserving`) است تا قرارداد OpenAPI حفظ شود؛ اما اگر `containerId` متفاوت و متعلق به یک سبد/ظرف خالی و آماده باشد، سرور سبد قبلی را آزاد (`AVAILABLE`)، سبد جدید را پر (`IN_USE` / وضعیت مرحله جدید + `hasWashedHistory = true` در شست‌وشو) می‌کند و انتقال را در `containerTrail` و `inventoryMovements` ثبت می‌کند.
  - در UI وب (`#production` فرم `transform`)، انتخاب/اسکن سبد تمیز مقصد با گزینه تعویض سبد فعال می‌شود.
- **گزارش سرنوشت هر گرید از هر بچ (`gradeFate` در `/api/trace/:batchId/forward` و نمایش جدول سرنوشت گریدها در `#trace` و `#receiving`/`#production`):**
  - مقایسه وزن مورد انتظار هر گرید (در تحویل) با وزن واقعی بعد از سورتینگ، تفکیک مسیر مقصد (`FRESH_EXPORT`, `DRYING`, `FREEZING`, `FREEZE_DRYING`), وزن مانده در انبار/تولید، قرنطینه، بسته‌بندی، صادرات تازه و ارسال به مشتریان.

---

## ۲. مهاجرت PostgreSQL و هم‌ترازی قراردادها
- ایجاد مهاجرت `081_step2_delivery_expected_and_batch_trail.sql`:
  - ستون `expected_grade_weights jsonb DEFAULT '[]'` و `expected_total_kg numeric(14,3)` روی `deliveries`
  - ستون‌های `root_batch_id uuid`, `root_batch_code text`, `origin_container_code text`, `container_trail jsonb DEFAULT '[]'`, `stage_code text` روی `batches`
  - ستون‌های `container_id uuid`, `container_code text` روی `measurements`
- نگاشت کامل در `PostgresRepository.load()` و `save()` و به‌روزرسانی `packages/contracts/openapi/storemesh.yaml` + اجرای `route-parity.mjs`.

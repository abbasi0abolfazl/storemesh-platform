# طراحی گام ۳ — استقلال سبدها، ویرایش پس از تأیید، هشدار کمبود بحرانی و کارنامه فروشنده

**تاریخ:** ۱۴۰۵/۰۹/۱۶ (2026-12-07)
**شاخه گیت:** `feat/ui-modularization`
**دامنه:** `packages/contracts`, `apps/site-server`, `apps/web`, `apps/terminal`

---

## ۱. خلاصه تصمیم‌های توافق‌شده با کاربر

پس از گفت‌وگوی ۴ مرحله‌ای (`/grill-me`) موارد زیر قطعی شدند:

1. **استقلال تک‌تک سبدها پس از تأیید تحویل (بدون گیت QC اجباری پیش از سورتینگ):**
   - تأیید کیفیت و گریدبندی نهایی در مرحله **سورتینگ** انجام می‌شود و نیازی به قفل کردن سبدها با چک‌لیست اجباری کنترل کیفیت قبل از سورتینگ نیست.
   - اما در لحظه `completeDelivery`، سبدهای وزن‌شده دیگر در یک بچ `UNSORTED/MIXED` ادغام و `CONSUMED` نمی‌شوند؛ هر سبد با **گرید، اندازه، وزن و سبد فیزیکی مستقل خودش** (`status: 'RECEIVED'`) و یک `rootBatchCode` / `rootBatchId` مشترک باقی می‌ماند.
   - اگر جایی کنترل کیفیت (یا قرنطینه) روی یک سبد ثبت شود، فقط همان سبد قرنطینه می‌شود نه کل تحویل.

2. **ویرایش وزن و گرید پس از تأیید دریافت تا قبل از سورتینگ:**
   - در **تنظیمات مدیر** (`RECEIVING` config) موارد زیر تعریف می‌شود:
     - `postConfirmEditAllowedRoles`: نقش‌های مجاز برای ویرایش سبد تأییدشده تا قبل از سورتینگ (به‌صورت پیش‌فرض برای **کارگر / اپراتور دریافت** نیز فعال است: `['RECEIVING_OPERATOR', 'STORAGE_OPERATOR', 'SUPERVISOR', 'MANAGER', 'ADMIN']`).
     - `requirePostConfirmEditReason`: بولی برای **اجباری یا اختیاری بودن نوشتن دلیل اصلاح** (به‌صورت پیش‌فرض اختیاری `false` و توسط مدیر قابل تغییر به اجباری `true`).
   - تا وقتی سبد وارد سورتینگ نشده (`status === 'RECEIVED'` و بدون فرزند سورت‌شده/چرخه/بسته‌بندی)، کاربر مجاز می‌تواند گرید، اندازه، محصول یا وزن سبد را ویرایش کند (با باسکول یا اصلاح مستقیم) و تمام تغییرات با قبل/بعد در `Audit` ثبت می‌شود.

3. **هشدار «کمبود بحرانی وزن» بین مراحل (`CRITICAL_WEIGHT_SHORTAGE`):**
   - آستانه درصدی افت غیرعادی وزن (`criticalShortageDropPercent`) و گزینه `blockOnCriticalShortage` (پیش‌فرض `false`) در تنظیمات مدیر (`YIELD_THRESHOLDS`) قرار می‌گیرد.
   - در مراحل دریافت (مقایسه با وزن موردانتظار)، سورتینگ (نسبت افت کل)، شست‌وشو/اسلایس (خوانش کنترلی) و پایان چرخه خشک/فریزدرای، اگر افت وزن از آستانه گذشت:
     - یک استثنای `CRITICAL` با `nonBlocking = !blockOnCriticalShortage` برای سرکارگر و مدیر ثبت می‌شود.
     - **به‌صورت پیش‌فرض خط تولید متوقف نمی‌شود**؛ فقط اگر مدیر `blockOnCriticalShortage: true` را فعال کرده باشد، ادامه کار روی همان بچ متوقف و نیازمند رفع توسط سرپرست می‌شود.

4. **کارنامه و فیدبک تطابق فروشنده بعد از سورتینگ:**
   - دو سطح مقایسه روی هر تحویل و به‌صورت تجمیعی برای هر تأمین‌کننده محاسبه و در جزئیات تحویل و گزارش‌های مدیر نمایش داده می‌شود:
     - **قبل از شست‌وشو (دریافت):** مقایسه وزن موردانتظار کل با وزن واقعی تحویل‌شده (و درصد تحقق).
     - **بعد از سورتینگ (تفکیک گریدها):** مقایسه وزن موردانتظار هر گرید با وزن خروجی واقعی آن گرید بعد از سورتینگ به همراه اختلاف (kg) و درصد انحراف.

---

## ۲. تغییرات قرارداد و دیتابیس

- **OpenAPI (`packages/contracts/openapi/storemesh.yaml`):**
  - `POST /api/receiving/baskets/{batchId}/post-confirm-edit`
  - `GET /api/deliveries/{deliveryId}/fulfillment`
  - `GET /api/reports/supplier-fulfillment`
- **Migration `082_step3_post_confirm_edit_and_critical_shortage.sql`:**
  - `deliveries`: `root_batch_id uuid`, `root_batch_code text`
  - `batches`: `post_confirm_edit_count integer NOT NULL DEFAULT 0`, `post_confirm_edited_at timestamptz`, `last_edit_reason text`, `last_observed_weight_kg numeric(12,3)`
  - `operational_exceptions`: `non_blocking boolean NOT NULL DEFAULT false`, `shortage_details jsonb`
- **هم‌ترازی `PostgresRepository`:** افزودن ستون‌های بالا به `load()` و `save()`.

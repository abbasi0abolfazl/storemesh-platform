# گزارش تجمیعی PR #6 — پیاده‌سازی ورود و خروج سورتینگ (`SortingEntryStation` و `SortingExitStation`)

- **Pull Request:** [abbasi0abolfazl/storemesh-platform#6](https://github.com/abbasi0abolfazl/storemesh-platform/pull/6)
- **برنچ مبدأ:** `feat/mhmdhossein-sorting-entry-exit`
- **برنچ مقصد:** `team/development` (`6accb14`)
- **آخرین همگام‌سازی UI/UX:** `origin/uiux` (`200d9d6`)
- **آخرین کامیت کد پیش از این گزارش:** `1488086`

---

## ۱. خلاصه اجرایی

پیاده‌سازی کامل ماژول **ورود به سورتینگ (`SortingEntryStation`)** و **خروج از سورتینگ (`SortingExitStation`)** در کلاینت رسمی ترمینال (`apps/react-clients`)، بک‌اند (`apps/site-server`)، مایگریشن PostgreSQL 17 (`095`) و قرارداد OpenAPI (`packages/contracts`)، به‌همراه بازطراحی کامل جریان کار `800×480`، نمایش سایز سبدها در ورود و خروج سورتینگ، ادغام دو مرحله تأیید نهایی خروج از سورتینگ و همگام‌سازی کامل با آخرین کامیت `origin/uiux` (`200d9d6`).

### تاریخچه کامیت‌های PR
- `590107e` — پیاده‌سازی اولیه ورود و خروج سورتینگ (قرارداد، مایگریشن `095`، بک‌اند و فرانت‌اند)
- `a30bdcf` — پیش‌نویس ورود سورتینگ، شماره ردیف و نرمال‌سازی اسکنر فارسی
- `1364466` — ادغام اولیه با `origin/uiux` (`7700f8e`) و حل ۲ کانفلیکت (`ProductionSubflows.tsx` و `ProductionStations.tsx`)
- `824e8e0` — بازگرداندن قفل هم‌زمانی سشن در `domain.js` و اصلاح مدیریت سشن روی یک دستگاه در `auth.tsx`
- `3086255` — رفع تمامی یافته‌های دابل‌چک مستقل (`C1`، `H1–H3`، `M1–M2`، `L1–L2`)
- `c893fd7` — رفع باگ پرش فوکوس در `ModalDialog` هنگام تایپ در مودال‌های فرم‌دار
- `f5a21f9` — بازطراحی جریان خروج از سورتینگ برای `800×480`، افزودن نمایش سایز در ورود/خروج سورتینگ، اسکن مستقیم به لیست خروجی، ادغام تأیید نهایی در صفحه ۳ و استخراج مودال‌های مشترک (`StationModals.tsx`)
- `1488086` — ادغام کامل با آخرین کامیت `origin/uiux` (`200d9d6`، شامل ۴ کامیت جدید `00294e3`، `b671cd4`، `97a230c`، `200d9d6`) و رفع تمیز ۲ کانفلیکت (`UIPrimitives.tsx` و `ProductionStations.tsx`)
- این کامیت — ثبت گزارش تجمیعی PR #6 در `docs/pr-6-sorting-report.md`

---

## ۲. پاسخ به ۴ مورد بررسی پیش از Merge (تا کامیت `3086255`)

1. **بازگرداندن قفل سشن و محافظت هم‌زمانی (`824e8e0`, `3086255`):**
   - در `apps/site-server/src/domain.js`: خط پاک‌کننده `activeSessionId = null` در `sortBatch` حذف شد؛ بررسی `CONTAINER_ASSIGNED_TO_ACTIVE_SESSION` و انتساب `container.activeSessionId = session.id` در `enterSorting` بازگردانده شد.
   - در `moveDeliveryContainers`: آزادسازی قفل دریافت پس از انتقال تحویل تکمیل‌شده به سردخانه (هم‌راستا با `completeDelivery`) حفظ شد و پیش از هرگونه تغییر، بررسی‌های `DELIVERY_ALREADY_MOVED` (`409`)، `CONTAINER_LOCKED` و `CONTAINER_ASSIGNED_TO_ACTIVE_SESSION` اضافه شدند.
   - ریشه خطای سشن روی یک دستگاه در `apps/react-clients/src/core/auth.tsx` حل شد: نگهداری `sessionId` در `sessionStorage`، بستن سشن قبلی همان دستگاه/اپراتور هنگام تغییر ایستگاه (با محافظت از تحویل‌های `OPEN` دریافت)، و بستن سشن فعال پیش از `revoke` در `logout` (همراه با `Idempotency-Key` و fallback به `GET /api/sessions`).
2. **تطابق گزارش PR با کامیت `3086255` و یافته‌های دابل‌چک مستقل:**
   - **C1:** افزودن `preserveCase: true` در `scanner.ts` و استفاده در `TerminalLogin.tsx` و `PDAApp.tsx` برای حفظ حساسیت به حروف در QR بج‌های `SMB-...`.
   - **H3:** تگ کردن `capturedWeights` با `sessionId` در پیش‌نویس ورود سورتینگ و بازنشانی خودکار در تغییر سشن + ترجمه فارسی `MEASUREMENT_SESSION_MISMATCH` و `DELIVERY_ALREADY_MOVED`.
   - **M1:** حذف اختلاف مرزی `0.001 kg` در `SortingExitStation` و تطابق کامل با `lossKg > 0` و `overWeightKg > 0` سرور.
   - **L1/L2:** افزودن `claims.deviceId` به deps در `auth.tsx` و یکدست‌سازی هدر ریسپانسیو و کنتراست مودال‌ها در `ProductionStations.tsx`.
3. **همگام‌سازی کامل با `origin/uiux`:**
   - همگام‌سازی اول با `7700f8e` در `1364466` و همگام‌سازی جدید با `200d9d6` در `1488086` انجام شد.
   - نتیجه `git merge-tree --write-tree origin/team/development HEAD` → **EXIT 0 / صفر کانفلیکت**.
4. **اجرا نشدن `frontend-ci` روی PR:**
   - در `.github/workflows/frontend-ci.yml` تریگر `pull_request` فقط برای `branches: [main]` تعریف شده و برای `team/development` فعال نیست. تغییر workflow خارج از اسکوپ این PR نگه داشته شد و تمام دستورات معادل `frontend-ci` به‌صورت محلی اجرا و پاس شدند.

- **نتیجه دابل‌چک مستقل (`ultratruffle-quality`) روی `3086255`:** **`PASS — READY FOR REPORT`** (تمامی ۸ یافته `C1`، `H1–H3`، `M1–M2`، `L1–L2` بسته شده‌اند؛ تنها یک پیشنهاد غیرمسدودکننده Low درباره خالص‌سازی updater برای cleanup بعدی ثبت شده است).

---

## ۳. خلاصه کامنت‌های قبلی PR #6

### کامنت `#8119844460` (`2026-12-27T12:03:18Z` — `mhmdhossein315`)
> همه ۴ ایراد برطرف شد، با `origin/uiux` همگام شد، روی `3086255` دابل‌چک مستقل شد و توضیحات PR آپدیت شد.

### کامنت `#8120148437` (`2026-12-27T12:19:32Z` — `mhmdhossein315`) — اصلاح تکمیلی `c893fd7`
- **موضوع:** رفع باگ پرش فوکوس در مودال‌های تنظیمات (کاربران / تأمین‌کننده‌ها).
- **علت ریشه‌ای:** در `apps/react-clients/src/shared/UIPrimitives.tsx` (`ModalDialog`)، `useEffect` فوکوس‌تِرَپ به `[open, onClose]` وابسته بود؛ چون والدها `onClose` را inline پاس می‌دهند، با تایپ هر حرف داخل فیلدهای مودال، اثر دوباره اجرا می‌شد و فوکوس را به دکمه بستن (`×`) منتقل می‌کرد.
- **اصلاح:**
  - نگهداری `onClose` در `onCloseRef` و محدود کردن dependency به `[open]`.
  - لغو `requestAnimationFrame` در cleanup و تنظیم فوکوس اولیه فقط در صورت نبود فوکوس داخل مودال.
  - افزودن تست رگرسیون در `apps/react-clients/test/sorting-stations.test.js`.
- **نتیجه بررسی روی `c893fd7`:** `typecheck` EXIT 0، `build:all` EXIT 0، `npm test`: `46 pass / 0 fail / 0 skip`.

---

## ۴. تغییرات جدید (`f5a21f9` و `1488086`)

### الف) کامیت `f5a21f9` — بازطراحی ورود/خروج سورتینگ برای `800×480` و پشتیبانی نمایش سایز

#### ۱. UI / طراحی بصری و چیدمان `800×480`
- **خروج از سورتینگ (`SortingExitStation` در `apps/react-clients/src/terminal/stations/ProductionStations.tsx`):**
  - پس‌زمینه تخت `#f2f6f4` و حذف کامل نوار مرحله‌نما (`stepper` / `role="tablist"`).
  - **صفحه ۱ (`انتخاب بچ`):** ستون `محصول / گرید / سایز`، ستون عملیات با عرض ثابت (`222px`)، کارت ماژولار `بچ منتخب` با نوار کناری سبز و لیست `density="v5-batch"` با ۴ ردیف بدون اسکرول.
  - **صفحه ۲ (`توزین و ثبت خروجی`):**
    - ۳ کارت KPI تک‌خطی با ارتفاع فشرده: `ورودی بچ`، `خروجی ثبت‌شده` و کارت یکپارچه `میزان اختلاف` (نشانگر `افت` / `تراز` / `اضافه‌وزن` با رنگ متناسب).
    - کارت فشرده `بچ ورودی` (`h-[34px]`) با دکمه‌های مستقل `لیست سبدهای بچ` و `تغییر بچ`.
    - ۳ کارت انتخابگر لمسی مستقل (`گرید خروجی`، `سایز خروجی`، `مقصد نهایی`) با آیکون SVG `14×14` هم‌تراز.
    - حذف کادر خط‌چین اسکن سبد و حذف نوار سبز موقت (`draftContainer`)؛ نمایش مستقیم لیست ۴ ردیفه `سبدهای خروجی ثبت‌شده` با `density="dense"` و `showChromeWhenEmpty`.
  - **صفحه ۳ (تأیید نهایی ادغام‌شده):**
    - ترکیب KPIها + نوار **`تفکیک گرید و سایز`** + جدول ۴ ردیفه `سبدهای خروجی ثبت‌شده` + ردیف پایین شامل کارت کهربایی ← سبز **`علت افت وزن`** (`h-[48px]` با آیکون SVG `14×14`) و دکمه مستقیم `تأیید و ثبت نهایی خروج از سورتینگ`.
  - **صفحه ۴ (موفقیت):** طراحی هم‌سبک دریافت (`خروج از سورتینگ کامل شد`، دایره تیک، گرید خلاصه و چیپ سبدها).
- **ورود به سورتینگ (`SortingEntryStation` در `ProductionStations.tsx`):**
  - لیست خطی ۴ ردیفه `سبدهای ورودی سورتینگ`.
  - بازطراحی `StationFinalConfirmModal` با پیام هشدار زرد وسط‌چین زیر هدر، ۳ کارت آمار کلی و کارت‌های خوانای **`تفکیک گریدها`** (بر اساس گرید + سایز).
- **قواعد CSS محدودشده در `apps/react-clients/src/terminal/TerminalTouchShell.tsx`:**
  - افزودن کلاس‌های محدودشده `.proto-paged-list-dense`، `.proto-paged-list-v5`، `.proto-paged-list-v5-batch` و `.terminal-sorting-exit-v5 button` بدون تغییر استایل سایر ایستگاه‌ها.

#### ۲. UX / جریان کار و تعامل لمسی
- **عدم پیش‌انتخاب بچ در صفحه ۱ خروج از سورتینگ:** ابتدا هیچ بچی انتخاب نشده و دکمه ادامه غیرفعال است؛ امکان انتخاب/لغو انتخاب (`انتخاب` ↔ `✓ انتخاب شد`).
- **اسکن مستقیم به لیست خروجی (`addOutputByScannedCode`):** اسکن QR سبد خالی مستقیماً وزن باسکول را ثبت کرده و سبد را به لیست `سبدهای خروجی ثبت‌شده` اضافه می‌کند (حذف مرحله دوپله‌ای نوار سبز).
- **حذف تأیید نهایی تکراری:** ادغام مودال تأیید نهایی در صفحه ۳ تا اپراتور یک‌بار لیست، تفکیک گرید/سایز و علت افت وزن را بررسی و مستقیم ثبت کند.
- **ماژول مشترک مودال‌ها (`apps/react-clients/src/shared/StationModals.tsx` — فایل جدید):**
  - `StationBatchPickerModal`، `StationBasketListModal`، `TouchOptionPickerModal` (انتخابگر لمسی گرید، سایز، مقصد و علت افت وزن)، `StationFinalConfirmModal` و `InlinePagedBasketList` (با `density` و `showChromeWhenEmpty`).
- **بهبود بازگشت مرحله‌ای و انتخابگرهای لمسی (`TerminalApp.tsx`، `TerminalTouchShell.tsx`، `UIPrimitives.tsx`):**
  - اتصال `onRegisterStepBack` برای `SortingEntryStation` و `SortingExitStation`.
  - شنونده `pointerdown`/`click` روی `document` و mount شدن `openTouchSelectPicker` روی `document.body` با محافظ در برابر ghost-click.
  - افزودن prop `compact` به `ModalDialog` و پشتیبانی صفحه‌بندی بالا/پایین (`paginationPlacement`، `topStart`، `topEnd`، `topContent`، `footerContent`) به `PagedModal`.

#### ۳. منطق دامنه، Helperها و پشتیبانی سایز (`apps/react-clients/src/terminal/stations/sortingHelpers.ts`)
- افزودن فیلد `sizes?: string[]` به `SortingBatchGroup` و جمع‌آوری سایزهای یکتا در `groupBasketsByBatch`.
- افزودن helperهای خالص `paginateItems`، `summarizeBasketsByGrade`، `summarizeBasketsByGradeAndSize` و `resolveSortingEntryConfirmWeightState`.
- نمایش سایز سبدها در انتخابگر بچ، لیست سبدهای ورودی، خلاصه گرید/سایز و مودال تأیید نهایی ورود به سورتینگ، و صفحات ۱، ۲ و ۳ خروج از سورتینگ.

#### ۴. Backend و Contracts در کامیت `f5a21f9`
- **صفر تغییر** در `apps/site-server` و `packages/contracts`.

#### ۵. تست‌ها (`apps/react-clients/test/sorting-stations.test.js`)
- افزودن و به‌روزرسانی تست‌های واحد و قراردادی برای `paginateItems`، `summarizeBasketsByGrade`، `summarizeBasketsByGradeAndSize`، `groupBasketsByBatch` با `sizes`، `resolveSortingEntryConfirmWeightState`، `StationModals`، نبود کادر خط‌چین اسکن، جریان بدون stepper خروج از سورتینگ، `ModalDialog` `onCloseRef` و محافظ ghost-click در `TerminalTouchShell`.

---

### ب) کامیت `1488086` — ادغام با آخرین `origin/uiux` (`200d9d6`)

- **۴ کامیت دریافتی از ایلیا:**
  - `00294e3`: مرکزسازی اعلان اسکن، شفاف‌سازی برچسب گرید/سایز و رفع پرش فوکوس مودال (`SenderApp.tsx`، `UIPrimitives.tsx`، `ReceivingStation.tsx`، `GovernanceAndSystemScreens.tsx`)
  - `b671cd4`: به‌روزرسانی هش parity برای `00294e3`
  - `97a230c`: مسدودسازی بازگشایی تحویل‌های پیشرفته (`DELIVERY_ALREADY_ADVANCED` در `apps/site-server/src/domain.js`) و ماژولارسازی `NoticeBanner` و `useNotice` (`format.ts`، `UIPrimitives.tsx`، `TerminalApp.tsx`، `ProductionStations.tsx`، `ReceivingStation.tsx`)
  - `200d9d6`: به‌روزرسانی هش parity برای `97a230c`
- **رفع ۲ کانفلیکت Merge:**
  - `apps/react-clients/src/shared/UIPrimitives.tsx`: تنها اختلاف نام متغیر `rafId` / `raf` بود؛ `useNotice` و `NoticeBanner` جدید ایلیا در کنار `compact` و `paginationPlacement` حفظ شد.
  - `apps/react-clients/src/terminal/stations/ProductionStations.tsx`: importهای `StationModals` در کنار `useNotice` حفظ شدند؛ طراحی جدید `SortingEntryStation` و `SortingExitStation` حفظ و هر دو ایستگاه به `NoticeBanner` جدید (`key={notice.id} onClose={clearNotice}`) ارتقا یافتند.

---

## ۵. فهرست دقیق فایل‌های تغییریافته

- **نسبت به `origin/uiux` (`200d9d6`) — ۲۳ فایل (`16 M` + `7 A`):**
  - `M` `packages/contracts/openapi/storemesh.yaml`
  - `A` `packages/contracts/test/sorting-entry-exit-contract.test.mjs`
  - `A` `apps/site-server/migrations/095_sorting_loss_reason_other.sql`
  - `M` `apps/site-server/src/domain.js`
  - `M` `apps/site-server/src/server.js`
  - `A` `apps/site-server/test/sorting-entry-exit-workflow.test.js`
  - `M` `apps/react-clients/src/core/api.ts`
  - `M` `apps/react-clients/src/core/auth.tsx`
  - `M` `apps/react-clients/src/core/format.ts`
  - `M` `apps/react-clients/src/core/scanner.ts`
  - `M` `apps/react-clients/src/pda/PDAApp.tsx`
  - `M` `apps/react-clients/src/shared/ProductionSubflows.tsx`
  - `M` `apps/react-clients/src/shared/ScannerInput.tsx`
  - `A` `apps/react-clients/src/shared/StationModals.tsx`
  - `M` `apps/react-clients/src/shared/UIPrimitives.tsx`
  - `M` `apps/react-clients/src/terminal/TerminalApp.tsx`
  - `M` `apps/react-clients/src/terminal/TerminalLogin.tsx`
  - `M` `apps/react-clients/src/terminal/TerminalTouchShell.tsx`
  - `M` `apps/react-clients/src/terminal/stations/ProductionStations.tsx`
  - `M` `apps/react-clients/src/terminal/stations/ReceivingStation.tsx`
  - `A` `apps/react-clients/src/terminal/stations/sortingHelpers.ts`
  - `A` `apps/react-clients/test/sorting-stations.test.js`
  - `A` `docs/pr-6-sorting-report.md`
- **نسبت به `origin/team/development` (`6accb14`):** جمعاً **۴۱ فایل** (شامل فایل‌های ادغام‌شده از `origin/uiux`).

---

## ۶. نتایج راستی‌آزمایی روی `1488086`

| بررسی | دستور | نتیجه واقعی |
| :--- | :--- | :--- |
| Contracts | `node --test test/*.mjs test/*.js` | `81 pass / 0 fail / 0 skip` |
| Route Parity | `node scripts/route-parity.mjs` (در `packages/contracts`) | PASS (`183` site / `8` cloud) |
| Frontend Typecheck | `node .\node_modules\typescript\bin\tsc --noEmit` | `EXIT 0` (`0 errors`) |
| Frontend Build | `node scripts\build-target.mjs all` | PASS (`terminal-DCPzySJT.js`, `terminal-CyAN95mT.css`, `web-CIIElzWq.js`, `pda-BprSQWB8.js`, `sender-PnrOejFQ.js`) |
| Frontend Tests | `node --test test\*.test.js` | `51 pass / 0 fail / 0 skip` |
| Backend (`site-server`, لوکال بدون `DATABASE_URL`) | `node --test test\*.test.js` | `487 pass / 0 fail / 104 skipped` (تست‌های PostgreSQL 17 واقعی در این محیط اجرا نشده‌اند) |
| Merge-tree vs `origin/team/development` | `git merge-tree --write-tree origin/team/development HEAD` | `EXIT 0` (صفر کانفلیکت) |
| UI Parity Gate | `docs/ui-backend-change-control.md` | بدون دستکاری هش (در انتظار بازبینی/تأیید نهایی مالک) |

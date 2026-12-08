# برنامه پیاده‌سازی گام ۳

**هدف:** پیاده‌سازی استقلال سبدها بعد از تکمیل تحویل، ویرایش پس از تأیید قابل تنظیم توسط مدیر، هشدار کمبود بحرانی غیرمسدودکننده/مسدودکننده و کارنامه تطابق فروشنده در قرارداد، سرور، دیتابیس، وب و ترمینال.

## وظیفه ۱: به‌روزرسانی قرارداد OpenAPI (`packages/contracts`)
- افزودن Endpointهای `/api/receiving/baskets/{batchId}/post-confirm-edit`، `/api/deliveries/{deliveryId}/fulfillment` و `/api/reports/supplier-fulfillment` به `storemesh.yaml`.
- اجرای تست‌های `route-parity.mjs` و قراردادهای مربوط.

## وظیفه ۲: Migration `082` و هم‌ترازی `PostgresRepository`
- ایجاد `apps/site-server/migrations/082_step3_post_confirm_edit_and_critical_shortage.sql`.
- نگاشت فیلدهای جدید در `PostgresRepository.load()` و `PostgresRepository.save()`.

## وظیفه ۳: منطق دامنه و API در `apps/site-server` (TDD)
- نوشتن تست‌های گام ۳ در `apps/site-server/test/step3-receiving-shortage-fulfillment.test.js` (حالت Red).
- اصلاح `receive()` و `completeDelivery()` برای حفظ هویت تک‌تک سبدها با `rootBatchId` / `rootBatchCode` مشترک و به‌روزرسانی تست‌های قدیمی `UNSORTED/CONSUMED` به قرارداد جدید.
- توسعه `CONFIGURATION_SCHEMAS.RECEIVING` و `CONFIGURATION_SCHEMAS.YIELD_THRESHOLDS`.
- پیاده‌سازی `editConfirmedReceivingBasket()` و روت `/api/receiving/baskets/:id/post-confirm-edit`.
- پیاده‌سازی `evaluateCriticalWeightShortage()` و پشتیبانی از `nonBlocking` در `raiseExceptionRecord()` و `assertBatchUsable()`.
- پیاده‌سازی `deliveryFulfillment()` و `supplierFulfillmentReport()`.
- اجرای تمام تست‌های سرور و تأیید عبور کامل تست‌ها.

## وظیفه ۴: رابط کاربری وب و ترمینال (`apps/web`, `apps/terminal`)
- افزودن جدول سبدهای تأییدشده قابل ویرایش تا قبل از سورتینگ، فرم تنظیمات نقش‌ها/الزام دلیل/آستانه کمبود بحرانی در `config` و کارت کارنامه تطابق فروشنده در `apps/web`.
- به‌روزرسانی صفحه تکمیل و لیست سبدهای قابل ویرایش در `apps/terminal` همراه با نمایش هشدار کمبود بحرانی و احترام به تنظیمات مدیر.
- افزودن/به‌روزرسانی تست‌های `apps/web` و `apps/terminal` و اجرای کامل همه مجموعه‌تست‌ها.

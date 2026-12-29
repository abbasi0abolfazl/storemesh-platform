export const ROLE_LABELS_FA: Record<string, string> = {
  ADMIN: 'مدیر سامانه',
  MANAGER: 'مدیر عملیات',
  SUPERVISOR: 'سرپرست شیفت',
  RECEIVING_OPERATOR: 'دریافت',
  SORTING_OPERATOR: 'تفکیک',
  WASHING_OPERATOR: 'شست‌وشو',
  SLICING_OPERATOR: 'اسلایس',
  FREEZING_OPERATOR: 'انجماد',
  DRYING_OPERATOR: 'خشک‌کردن',
  FREEZE_DRY_OPERATOR: 'فریزدرای',
  PACKAGING_OPERATOR: 'بسته‌بندی',
  FRESH_EXPORT_OPERATOR: 'صادرات تازه',
  SHIPPING_OPERATOR: 'ارسال',
  QUALITY_OPERATOR: 'کنترل کیفیت',
  STORAGE_OPERATOR: 'انبار',
  VIEWER: 'مشاهده‌گر',
};

export function roleLabel(code: string | undefined | null): string {
  if (!code) return '—';
  return ROLE_LABELS_FA[code] ?? String(code);
}

export function faNumber(value: unknown, maxDigits = 3): string {
  const numeric = Number(value) || 0;
  const safe = Object.is(numeric, -0) ? 0 : numeric;
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDigits,
  }).format(safe);
}

export function faKg(value: unknown): string {
  return faNumber(value, 3);
}

/** Displays master-data label without auto-generated `-<timestamp>` code suffixes. */
export function cleanMasterLabel(
  code: string | undefined | null,
  catalog?: Array<{ code?: string; name?: string }>,
): string {
  if (!code) return '';
  const raw = String(code);
  const found = catalog?.find((item) => item.code === raw);
  return found?.name || raw.replace(/-\d{10,}$/, '');
}

export function dtTehran(value: string | number | Date | undefined | null): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat('fa-IR-u-nu-latn', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Asia/Tehran',
  }).format(parsed);
}

export const OPERATIONAL_ERROR_MESSAGES: Record<string, string> = {
  DELIVERY_PRODUCT_MIXED: 'سبدهای این تحویل محصول یا دوره برداشت متفاوت دارند. ابتدا آن‌ها را در تحویل‌های جداگانه ثبت کنید.',
  PACKAGE_NOT_READY_TO_SHIP: 'کارتن آماده ارسال نیست',
  FRESH_SHIPPING_BOX_NOT_READY: 'جعبه Fresh آماده ارسال نیست',
  SHIPMENT_QC_APPROVAL_REQUIRED: 'QC قلم تأیید نشده است',
  BATCH_QC_REJECTED: 'آخرین نتیجه QC رد شده است',
  SHIPMENT_LABEL_NOT_PRINTED: 'لیبل معتبر چاپ نشده است',
  SHIPMENT_ITEM_LOCKED: 'قلم قفل است',
  SHIPMENT_BLOCKING_EXCEPTION: 'استثنای عملیاتی مانع ارسال است',
  SHIPMENT_SCAN_INCOMPLETE: 'همه اقلام مورد انتظار هنوز اسکن نشده‌اند',
  SHIPMENT_ITEM_UNEXPECTED: 'این قلم در محموله انتظار نمی‌رود',
  SHIPMENT_ITEM_DUPLICATE: 'این قلم قبلاً اسکن شده است',
  SHIPMENT_VEHICLE_REQUIRED: 'شناسه خودرو الزامی است',
  CONSUMABLE_STOCK_INSUFFICIENT: 'موجودی قلم مصرفی کافی نیست',
  SCAN_VERIFICATION_REQUIRED: 'اسکن سخت‌افزاری معتبر الزامی است',
  MEASUREMENT_REQUIRED: 'ثبت وزن رسمی از باسکول متصل الزامی است',
  MEASUREMENT_SCALE_STATION_MISMATCH: 'باسکول انتخاب‌شده به ایستگاه دیگری اختصاص دارد',
  MEASUREMENT_SCALE_INVALID: 'ترازوی فعال معتبر در سیستم یافت نشد',
  TASK_SESSION_ROLE_REQUIRED: 'نقش عملیاتی نشست مشخص نشده است',
  CONTAINER_NOT_FOUND: 'ظرف اسکن‌شده در رجیستری یافت نشد',
  CONTAINER_LOCKED: 'این ظرف قفل است و قابل استفاده نیست',
  CONTAINER_ALREADY_IN_USE: 'این ظرف هم‌اکنون در حال استفاده است',
  CONTAINER_NOT_AVAILABLE: 'این سبد خالی و آزاد نیست؛ قبلاً در یک تحویل ثبت شده است. سبد خالی دیگری اسکن کنید.',
  CONTAINER_STATUS_INVALID: 'این سبد آزاد نیست (وضعیت آن «در دسترس» نیست)؛ احتمالاً قبلاً ثبت شده یا در مرحله دیگری است. سبد خالی دیگری اسکن کنید.',
  RECEIVING_CANCEL_NOT_ELIGIBLE: 'این سبد دیگر قابل لغو نیست؛ در مرحلهٔ بعدی استفاده شده است.',
  LABEL_CONFIGURATION_NOT_CONFIGURED: 'تنظیمات لیبل فعال نیست؛ اول در تنظیمات آن را فعال کنید.',
  CONTAINER_SCAN_REQUIRED: 'سبد ورودی سورتینگ مشخص نیست؛ اول سبد را از «ورود به سورتینگ» وارد کنید.',
  CONTAINER_STAGE_INVALID: 'این سبد در مرحلهٔ درستی برای این عملیات نیست.',
  CONTAINER_ASSIGNED_TO_ACTIVE_SESSION: 'این سبد در نشست دیگری قفل است؛ با همان کاربر و دستگاه ادامه دهید.',
  SORT_OUTPUT_CONTAINER_SCAN_REQUIRED: 'برای هر خروجی سورتینگ یک سبد خالی انتخاب کنید.',
  SORT_OUTPUT_CONTAINER_DUPLICATE: 'هر خروجی باید سبد خالی جدا داشته باشد.',
  SORT_OUTPUT_CONTAINER_NOT_AVAILABLE: 'سبد خروجی انتخاب‌شده خالی و آزاد نیست؛ سبد دیگری انتخاب کنید.',
  SORTING_DESTINATION_REQUIRED: 'مقصد خروجی سورتینگ معتبر نیست.',
  SORT_LOSS_REASON_REQUIRED: 'چون افت وزن هست، علت افت را انتخاب کنید.',
  SORT_LOSS_REASON_INVALID: 'علت افت انتخاب‌شده معتبر نیست.',
  SORT_ENTRY_ALREADY_IN_SORTING: 'این سبد قبلاً وارد سورتینگ شده است.',
  SORT_ENTRY_DELIVERY_NOT_COMPLETED: 'تحویل این سبد هنوز تکمیل نشده است؛ ابتدا دریافت را نهایی کنید.',
  SORT_ENTRY_GRADE_MISMATCH: 'گرید سبدهای انتخاب‌شده متفاوت است؛ برای ترکیب گریدها گزینه «ورودی درهم / میکس گرید» را فعال کنید.',
  SORT_ENTRY_REQUIRED: 'این سبد هنوز وارد سورتینگ نشده است؛ ابتدا آن را در «ورود به سورتینگ» ثبت کنید.',
  SORT_INPUT_PRODUCT_MISMATCH: 'محصول تمام سبدهای سورتینگ باید یکسان باشد.',
  SORT_INPUT_DUPLICATE: 'هر سبد و بچ فقط یک بار قابل ثبت است.',
  SORT_OUTPUT_CONTAINER_INPUT_CONFLICT: 'سبد ورودی نمی‌تواند هم‌زمان به‌عنوان سبد خروجی استفاده شود.',
  MEASUREMENT_CONTAINER_MISMATCH: 'ظرف اسکن‌شده با ظرف ثبت‌شده روی باسکول مطابقت ندارد.',
  MEASUREMENT_SESSION_MISMATCH: 'اندازه‌گیری ترازو متعلق به نشست قبلی است؛ لطفاً وزن‌کشی را دوباره انجام دهید.',
  DELIVERY_ALREADY_MOVED: 'سبدهای این تحویل قبلاً به سردخانه منتقل شده‌اند.',
  SORT_WEIGHT_INVALID: 'مجموع وزن خروجی‌ها از وزن ورودی بیشتر است.',
  CONTAINER_CAPACITY_EXCEEDED: 'وزن خروجی از ظرفیت سبد انتخاب‌شده بیشتر است.',
  EXCEPTION_DESTINATION_ZONE_INVALID: 'مقصد استثنا باید یکی از زون‌های موجود باشد؛ اول آن را در تب «زون‌ها» بسازید.',
  EXCEPTION_DESTINATION_MISMATCH: 'این سبد نشان استثنا دارد و فقط در مقصد ثبت‌شده قابل اسکن است.',
  DELIVERY_CONTAINER_DESTINATION_CONFLICT: 'سبدهای داخل یک ظرف مقصدهای استثنای متفاوت دارند.',
  SENDER_DECLARATION_ROWS_INVALID: 'دست‌کم یک گرید با وزن وارد کنید.',
  SENDER_DECLARATION_GRADE_DUPLICATE: 'هر گرید فقط یک بار می‌تواند ثبت شود.',
  SENDER_DECLARATION_ALREADY_USED: 'این ارسال قبلاً در دریافت استفاده شده است.',
  SENDER_DECLARATION_NOT_FOUND: 'ارسال ثبت‌شده پیدا نشد.',
  SENDER_PRODUCT_TERMINAL_ONLY: 'این محصول فقط در ترمینال دریافت ثبت می‌شود و در پرتال ارسال‌کننده قابل ثبت نیست.',
  SORT_TERMINAL_ONLY_PRODUCT_FORBIDDEN: 'سبدهای محصولِ مخصوص ترمینال (مانند خاک) وارد خط سورتینگ نمی‌شوند.',
  DELIVERY_HAS_BASKETS: 'این تحویل سبد ثبت‌شده دارد؛ تأمین‌کننده دیگر قابل تغییر نیست',
  DELIVERY_ALREADY_OPEN: 'یک تحویل باز در این نشست فعال است؛ ابتدا آن را تکمیل یا لغو کنید.',
  DELIVERY_ALREADY_ADVANCED: 'این تحویل قابل بازگشایی نیست؛ سبدهای آن وارد سورتینگ یا مراحل بعدی شده‌اند.',
  INVALID_CREDENTIALS: 'نام کاربری یا رمز عبور نادرست است',
  CREDENTIALS_REQUIRED: 'اطلاعات ورود الزامی است',
};

export function translateOperationalError(error: unknown, customMap: Record<string, string> = {}): string {
  const err = error as { code?: string; errorCode?: string; message?: string } | null | undefined;
  const code = err?.code || err?.errorCode || '';
  if (code && customMap[code]) return customMap[code];
  if (code && OPERATIONAL_ERROR_MESSAGES[code]) return OPERATIONAL_ERROR_MESSAGES[code];
  return err?.message || code || 'خطای عملیاتی';
}

export const STAGE_LABELS: Record<string, { code: string; label: string }> = {
  RECEIVING: { code: 'RC', label: 'دریافت' },
  SORTING: { code: 'ST', label: 'سورت' },
  WASHING: { code: 'WS', label: 'شست‌وشو' },
  SLICING: { code: 'SL', label: 'اسلایس' },
  FREEZING: { code: 'FR', label: 'انجماد' },
  FREEZE_DRYING: { code: 'FD', label: 'فریزدرای' },
  DRYING: { code: 'DR', label: 'خشک‌کن' },
  FRESH_EXPORT: { code: 'FE', label: 'صادرات تازه' },
  PACKAGING: { code: 'PK', label: 'بسته‌بندی' },
  SHIPPING: { code: 'SH', label: 'ارسال' },
  QUARANTINE: { code: 'QR', label: 'قرنطینه' },
};

export const STATUS_LABELS_FA: Record<string, string> = {
  OPEN: 'باز',
  ACTIVE: 'فعال',
  INACTIVE: 'غیرفعال',
  COMPLETED: 'تکمیل‌شده',
  CANCELLED: 'لغوشده',
  CONSUMED: 'مصرف‌شده',
  RECEIVED: 'دریافت‌شده',
  STORED: 'انبارشده',
  SORTED: 'سورت‌شده',
  WASHED: 'شسته‌شده',
  SLICED: 'اسلایس‌شده',
  FROZEN: 'منجمدشده',
  DRIED: 'خشک‌شده',
  FREEZE_DRIED: 'فریزدرای‌شده',
  READY_FOR_PACKAGING: 'آماده بسته‌بندی',
  QUARANTINED: 'قرنطینه',
  APPROVED: 'تأییدشده',
  REJECTED: 'ردشده',
  PACKING: 'در حال بسته‌بندی',
  PACKED: 'بسته‌بندی‌شده',
  SEALED: 'پلمب‌شده',
  READY: 'آماده ارسال',
  SHIPPED: 'ارسال‌شده',
  DRAFT: 'پیش‌نویس',
  RUNNING: 'در حال اجرا',
  PAUSED: 'متوقف',
  FAILED: 'ناموفق',
  IN_PROGRESS: 'در حال انجام',
  ASSIGNED: 'تخصیص‌یافته',
  BLOCKED: 'مسدود',
  AWAITING_GATE_SCAN: 'در انتظار اسکن ورود',
};

export function statusLabel(value: string | undefined | null): string {
  if (!value) return '—';
  return STATUS_LABELS_FA[value] ?? String(value);
}

export const EXCEPTION_TYPE_LABELS_FA: Record<string, string> = {
  SOIL_WEIGHT_REPORTED: 'گزارش وزن خاک برای مدیر',
  CRITICAL_WEIGHT_SHORTAGE: 'افت بحرانی وزن',
  WEIGHT_ANOMALY: 'اختلاف وزن دریافت',
  RECEIVING_OUTSIDE_HOURS: 'دریافت خارج از ساعت کاری',
  BASKET_MAINTENANCE_DUE: 'نیاز به سرویس سبد',
  DUPLICATE_DELIVERY_SUSPECTED: 'احتمال تحویل تکراری',
  CAPACITY_EXCEEDED: 'تجاوز از ظرفیت ظرف',
  FIFO_DEVIATION: 'خروج خارج از ترتیب FIFO',
};

export function exceptionTypeLabel(type: string | undefined | null): string {
  if (!type) return '—';
  return EXCEPTION_TYPE_LABELS_FA[type] ?? String(type);
}

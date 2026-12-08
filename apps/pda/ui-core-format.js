export const ROLE_LABELS_FA = {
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
};

export function roleLabel(code) {
  return ROLE_LABELS_FA[code] ?? String(code ?? '—');
}

export function esc(value, fallback = '') {
  const raw = value === null || value === undefined ? fallback : value;
  return String(raw).replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);
}

export function faNumber(value, maxDigits = 3) {
  const numeric = Number(value) || 0;
  const safe = Object.is(numeric, -0) ? 0 : numeric;
  return new Intl.NumberFormat('fa-IR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDigits,
  }).format(safe);
}

export function faKg(value) {
  return faNumber(value, 3);
}

export function dtTehran(value) {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat('fa-IR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Asia/Tehran',
  }).format(parsed);
}

export function decodeJwtClaims(token) {
  try {
    const part = String(token || '').split('.')[1];
    if (!part) return {};
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4));
    return JSON.parse(atob(base64 + pad));
  } catch {
    return {};
  }
}

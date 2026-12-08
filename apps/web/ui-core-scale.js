export const STAGE_LABELS = {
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

const STATUS_TO_STAGE = {
  RECEIVED: 'RECEIVING',
  SORTED: 'SORTING',
  WASHED: 'WASHING',
  SLICED: 'SLICING',
  FROZEN: 'FREEZING',
  FREEZE_DRIED: 'FREEZE_DRYING',
  DRIED: 'DRYING',
  READY_FOR_PACKAGING: 'PACKAGING',
  QUARANTINED: 'QUARANTINE',
};

export function stageBadgeInfo(item = {}) {
  const explicitCode = item.stageCode;
  const stageKey = STATUS_TO_STAGE[item.status] || item.zone || 'RECEIVING';
  const entry = STAGE_LABELS[stageKey];
  if (explicitCode) {
    const matched = Object.values(STAGE_LABELS).find((x) => x.code === explicitCode);
    return { code: explicitCode, label: matched?.label || stageKey };
  }
  return entry || { code: 'RC', label: String(stageKey) };
}

export function activeScales(devices = [], station = '') {
  const scales = (devices || []).filter((x) => x.type === 'SCALE' && x.status === 'ACTIVE');
  if (!station) return scales;
  const matched = scales.filter((x) => !x.assignedStation || x.assignedStation === station);
  return matched.length ? matched : scales;
}

export function resolveSelectedScale(devices = [], { preferredId = '', station = '' } = {}) {
  const list = activeScales(devices, station);
  if (!list.length) return null;
  if (preferredId) {
    const found = list.find((x) => x.id === preferredId || x.code === preferredId);
    if (found) return found;
  }
  return list[0];
}

const escapeScale = (value) =>
  String(value ?? '').replace(/[&<>"']/g, (ch) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])
  );

export function scaleSelectOptionsHtml(
  devices = [],
  { station = '', preferredId = '', useCodeAsValue = false, emptyLabel = 'باسکول فعالی ثبت نشده' } = {}
) {
  const scales = activeScales(devices, station);
  const selected = resolveSelectedScale(devices, { preferredId, station });
  if (!scales.length) {
    return `<option value="">${escapeScale(emptyLabel)}</option>`;
  }
  return scales
    .map((s) => {
      const value = useCodeAsValue ? s.code : s.id;
      const isSelected = selected && selected.id === s.id ? ' selected' : '';
      return `<option value="${escapeScale(value)}"${isSelected}>${escapeScale(s.code)} · ${escapeScale(s.assignedStation || 'عمومی')}</option>`;
    })
    .join('');
}

export async function captureScaleMeasurement({
  post,
  devices = [],
  sessionId,
  purpose,
  rawReadingKg,
  batchId = null,
  preferredScaleId = '',
  scaleId = '',
  station = '',
  containerId = '',
  containerCode = '',
  requireContainer = false,
} = {}) {
  const scale = resolveSelectedScale(devices, {
    preferredId: scaleId || preferredScaleId,
    station,
  });
  if (!scale) {
    throw Error('ترازوی فعال در رجیستری دستگاه‌ها تعریف نشده است');
  }
  return post('/api/measurements', {
    sessionId,
    scaleId: scale.id,
    purpose,
    rawReadingKg: Number(rawReadingKg),
    ...(batchId ? { batchId } : {}),
    ...(containerId ? { containerId } : {}),
    ...(containerCode ? { containerCode } : {}),
    ...(requireContainer ? { requireContainer: true } : {}),
  });
}

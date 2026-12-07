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

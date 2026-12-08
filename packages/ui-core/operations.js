export const EXCEPTIONAL_ROUTE_STATUSES = [
  { value: 'RECEIVED', label: 'دریافت‌شده (RECEIVED)' },
  { value: 'SORTED', label: 'تفکیک‌شده (SORTED)' },
  { value: 'WASHED', label: 'شست‌وشوشده (WASHED)' },
  { value: 'SLICED', label: 'اسلایس‌شده (SLICED)' },
  { value: 'FROZEN', label: 'منجمدشده (FROZEN)' },
  { value: 'FREEZE_DRIED', label: 'فریزدرای‌شده (FREEZE_DRIED)' },
  { value: 'DRIED', label: 'خشک‌شده (DRIED)' },
  { value: 'READY_FOR_PACKAGING', label: 'آماده بسته‌بندی (READY_FOR_PACKAGING)' },
  { value: 'QUARANTINED', label: 'قرنطینه (QUARANTINED)' },
];

export const EXCEPTIONAL_DESTINATIONS = [
  { value: 'FRESH_EXPORT', label: 'صادرات تازه (FRESH_EXPORT)' },
  { value: 'DRYING', label: 'خشک‌کن (DRYING)' },
  { value: 'FREEZING', label: 'تونل انجماد (FREEZING)' },
  { value: 'FREEZE_DRYING', label: 'فریزدرای (FREEZE_DRYING)' },
  { value: 'QC', label: 'کنترل کیفیت (QC)' },
  { value: 'COLD_ROOM_CLEAN', label: 'سردخانه تمیز (COLD_ROOM_CLEAN)' },
  { value: 'COLD_ROOM_DIRTY', label: 'سردخانه خام (COLD_ROOM_DIRTY)' },
  { value: 'WASTE', label: 'ضایعات (WASTE)' },
];

export function exceptionalPolicyFromConfigs(configurations = []) {
  const active = (configurations || []).find((x) => x.scope === 'EXCEPTIONAL_OVERRIDES' && x.status === 'ACTIVE')?.values || {};
  return {
    allowedRoles: Array.isArray(active.allowedRoles) && active.allowedRoles.length ? active.allowedRoles : ['ADMIN', 'MANAGER', 'SUPERVISOR'],
    requireTwoStepApproval: active.requireTwoStepApproval === true,
    approvalRoles: Array.isArray(active.approvalRoles) && active.approvalRoles.length ? active.approvalRoles : ['ADMIN', 'MANAGER'],
    requireReason: active.requireReason === true,
    raiseExceptionAlert: active.raiseExceptionAlert === true,
    includeInAlertReport: active.includeInAlertReport !== false,
  };
}

export function roleCanExceptionalOverride(policy, roles = []) {
  const userRoles = Array.isArray(roles) ? roles : [];
  if (userRoles.includes('ADMIN')) return true;
  const allowed = policy?.allowedRoles || ['ADMIN', 'MANAGER', 'SUPERVISOR'];
  return userRoles.some((r) => allowed.includes(r));
}

export function buildExceptionalOverridePayload(values = {}) {
  const payload = {};
  const supplier = String(values.supplier ?? '').trim();
  const rootBatchCode = String(values.rootBatchCode ?? '').trim();
  const originNote = String(values.originNote ?? '').trim();
  if (supplier || rootBatchCode || originNote) {
    payload.origin = {
      ...(supplier ? { supplier } : {}),
      ...(rootBatchCode ? { rootBatchCode } : {}),
      ...(originNote ? { originNote } : {}),
    };
  }
  const targetStatus = String(values.targetStatus ?? '').trim();
  const targetZone = String(values.targetZone ?? '').trim();
  if (targetStatus || targetZone) {
    payload.route = {
      ...(targetStatus ? { targetStatus } : {}),
      ...(targetZone ? { targetZone } : {}),
    };
  }
  const destination = String(values.destination ?? '').trim();
  if (destination) payload.destination = destination;
  if (values.reason !== undefined) payload.reason = String(values.reason ?? '').trim();
  return payload;
}

export function buildPostConfirmBasketEditPayload({ item = {}, grade = '', weightKg, reason = '', scaleId = '' } = {}) {
  const nextWeight = Number(weightKg);
  return {
    product: item.product,
    grade: String(grade ?? '').trim() || item.grade,
    size: item.size,
    weightKg: nextWeight,
    reweigh: nextWeight !== Number(item.weightKg),
    containerId: item.containerId,
    reason: String(reason ?? '').trim(),
    ...(scaleId ? { scaleId } : {}),
  };
}

export function normalizeReprintPayload({ objectType, objectId, labelId, reasonCode, printerId, sessionId } = {}) {
  return {
    ...(labelId ? { labelId } : { objectType, objectId }),
    reasonCode: String(reasonCode ?? '').trim().toUpperCase(),
    ...(printerId ? { printerId } : {}),
    ...(sessionId ? { sessionId } : {}),
  };
}

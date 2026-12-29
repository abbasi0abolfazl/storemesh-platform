export interface SortingBatchGroup {
  groupKey: string;
  code: string;
  product: string;
  grades: string[];
  sizes?: string[];
  baskets: any[];
  totalWeightKg: number;
}

export type SortingEntryWeightState = 'PENDING' | 'CAPTURED' | 'PREVIOUS';

export interface SortingEntryCapturedWeight {
  netWeightKg: number;
  grossWeightKg: number;
  measurementId: string;
  sessionId?: string;
}

export interface SortingEntryDraft {
  stagedIds: string[];
  weightStates: Record<string, SortingEntryWeightState>;
  capturedWeights: Record<string, SortingEntryCapturedWeight>;
  allowMixedGrades: boolean;
  lastScannedCode: string;
}

export const EMPTY_SORTING_ENTRY_DRAFT: SortingEntryDraft = {
  stagedIds: [],
  weightStates: {},
  capturedWeights: {},
  allowMixedGrades: false,
  lastScannedCode: '',
};

export function buildSortingEntryDraftKey(scope?: { site?: string | null; userId?: string | null }): string {
  const site = String(scope?.site || 'default').trim() || 'default';
  const userId = String(scope?.userId || 'default').trim() || 'default';
  return `storemesh.sorting-entry.draft.v1:${site}:${userId}`;
}

function defaultDraftStorage(): Storage | null {
  try {
    return typeof sessionStorage !== 'undefined' ? sessionStorage : null;
  } catch {
    return null;
  }
}

export function readSortingEntryDraft(key: string, storage?: Pick<Storage, 'getItem'> | null): SortingEntryDraft {
  const store = storage ?? defaultDraftStorage();
  if (!store || !key) return { ...EMPTY_SORTING_ENTRY_DRAFT, stagedIds: [], weightStates: {}, capturedWeights: {} };
  try {
    const raw = store.getItem(key);
    if (!raw) return { ...EMPTY_SORTING_ENTRY_DRAFT, stagedIds: [], weightStates: {}, capturedWeights: {} };
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ...EMPTY_SORTING_ENTRY_DRAFT, stagedIds: [], weightStates: {}, capturedWeights: {} };
    }
    const stagedIds: string[] = Array.isArray(parsed.stagedIds)
      ? Array.from(
          new Set<string>(
            (parsed.stagedIds as unknown[]).filter(
              (id): id is string => typeof id === 'string' && id.trim().length > 0,
            ),
          ),
        )
      : [];
    const weightStates: Record<string, SortingEntryWeightState> = {};
    if (parsed.weightStates && typeof parsed.weightStates === 'object' && !Array.isArray(parsed.weightStates)) {
      for (const [id, st] of Object.entries(parsed.weightStates)) {
        if (st === 'PENDING' || st === 'CAPTURED' || st === 'PREVIOUS') {
          weightStates[id] = st;
        }
      }
    }
    const capturedWeights: Record<string, SortingEntryCapturedWeight> = {};
    if (parsed.capturedWeights && typeof parsed.capturedWeights === 'object' && !Array.isArray(parsed.capturedWeights)) {
      for (const [id, val] of Object.entries(parsed.capturedWeights)) {
        const entry = val as any;
        if (
          entry &&
          typeof entry === 'object' &&
          Number.isFinite(Number(entry.netWeightKg)) &&
          Number.isFinite(Number(entry.grossWeightKg)) &&
          typeof entry.measurementId === 'string' &&
          entry.measurementId.trim().length > 0
        ) {
          capturedWeights[id] = {
            netWeightKg: Number(entry.netWeightKg),
            grossWeightKg: Number(entry.grossWeightKg),
            measurementId: entry.measurementId,
            ...(typeof entry.sessionId === 'string' && entry.sessionId.trim().length > 0
              ? { sessionId: entry.sessionId.trim() }
              : {}),
          };
        }
      }
    }
    return {
      stagedIds,
      weightStates,
      capturedWeights,
      allowMixedGrades: Boolean(parsed.allowMixedGrades),
      lastScannedCode: typeof parsed.lastScannedCode === 'string' ? parsed.lastScannedCode : '',
    };
  } catch {
    return { ...EMPTY_SORTING_ENTRY_DRAFT, stagedIds: [], weightStates: {}, capturedWeights: {} };
  }
}

export function writeSortingEntryDraft(
  key: string,
  draft: SortingEntryDraft,
  storage?: Pick<Storage, 'setItem' | 'removeItem'> | null,
): void {
  const store = storage ?? defaultDraftStorage();
  if (!store || !key) return;
  try {
    if (!draft.stagedIds.length && !draft.allowMixedGrades) {
      store.removeItem(key);
      return;
    }
    store.setItem(key, JSON.stringify(draft));
  } catch {
    // ignore storage errors
  }
}

export function clearSortingEntryDraft(key: string, storage?: Pick<Storage, 'removeItem'> | null): void {
  const store = storage ?? defaultDraftStorage();
  if (!store || !key) return;
  try {
    store.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

export function pruneSortingEntryDraft(draft: SortingEntryDraft, eligibleIds: Set<string>): SortingEntryDraft {
  const stagedIds = draft.stagedIds.filter((id) => eligibleIds.has(id));
  const stagedSet = new Set(stagedIds);
  const weightStates: Record<string, SortingEntryWeightState> = {};
  for (const [id, st] of Object.entries(draft.weightStates)) {
    if (stagedSet.has(id)) weightStates[id] = st;
  }
  const capturedWeights: Record<string, SortingEntryCapturedWeight> = {};
  for (const [id, val] of Object.entries(draft.capturedWeights)) {
    if (stagedSet.has(id)) capturedWeights[id] = val;
  }
  return {
    stagedIds,
    weightStates,
    capturedWeights,
    allowMixedGrades: draft.allowMixedGrades,
    lastScannedCode: stagedIds.length ? draft.lastScannedCode : '',
  };
}

export function isMixedGradeCode(grade: string | undefined | null): boolean {
  const raw = String(grade ?? '').trim();
  if (!raw) return false;
  return ['UNSORTED', 'MIXED', 'درهم', 'میکس'].includes(raw.toUpperCase()) || ['درهم', 'میکس'].includes(raw);
}

export function computeNetWeightKg(grossKg: number, tareKg?: number | null, singleUse?: boolean): number {
  const gross = Number(grossKg) || 0;
  if (!(gross > 0)) return 0;
  const tare = singleUse ? 0 : Math.max(0, Number(tareKg) || 0);
  return Math.max(0, Number((gross - tare).toFixed(3)));
}

export function resolveContainerCode(basket: any, containers: any[]): string {
  return containers.find((c) => c.id === basket.containerId)?.code || basket.containerCode || basket.code || '';
}

export function groupBasketsByBatch(baskets: any[]): SortingBatchGroup[] {
  const map = new Map<string, SortingBatchGroup>();
  for (const b of baskets) {
    const batchAnchor = b.rootBatchId || b.rootBatchCode || b.deliveryId || b.id;
    const product = String(b.product || '');
    const groupKey = `${batchAnchor}::${product}`;
    const existing = map.get(groupKey);
    if (existing) {
      existing.baskets.push(b);
      existing.totalWeightKg = Number((existing.totalWeightKg + (Number(b.weightKg) || 0)).toFixed(3));
      if (b.grade && !existing.grades.includes(b.grade)) existing.grades.push(b.grade);
      if (b.size) {
        if (!existing.sizes) existing.sizes = [];
        if (!existing.sizes.includes(b.size)) existing.sizes.push(b.size);
      }
    } else {
      map.set(groupKey, {
        groupKey,
        code: b.rootBatchCode || b.code || String(batchAnchor).slice(0, 8),
        product,
        grades: b.grade ? [b.grade] : [],
        sizes: b.size ? [b.size] : [],
        baskets: [b],
        totalWeightKg: Number((Number(b.weightKg) || 0).toFixed(3)),
      });
    }
  }
  return [...map.values()];
}

export interface PendingBatchSuggestion {
  group: SortingBatchGroup;
  remainingBaskets: any[];
  totalWeightKg: number;
  grades: string[];
  sizes: string[];
}

function basketAgeMs(basket: any): number {
  const raw = basket?.receivedAt || basket?.storedAt || basket?.createdAt || '';
  const parsed = raw ? Date.parse(raw) : NaN;
  return Number.isFinite(parsed) ? parsed : Number.MAX_SAFE_INTEGER;
}

/** Selects the oldest pending batch group that still has baskets not yet staged. */
export function pickOldestPendingBatchGroup(
  groups: SortingBatchGroup[],
  stagedIds: string[],
): PendingBatchSuggestion | null {
  const stagedSet = new Set(stagedIds);
  let best: PendingBatchSuggestion | null = null;
  let bestAgeMs = Number.MAX_SAFE_INTEGER;

  for (const group of groups) {
    const remaining = group.baskets.filter((b) => !stagedSet.has(b.id));
    if (!remaining.length) continue;
    const oldestBasketMs = Math.min(...remaining.map(basketAgeMs));
    if (!best || oldestBasketMs < bestAgeMs) {
      bestAgeMs = oldestBasketMs;
      const totalWeightKg = Number(
        remaining.reduce((sum, b) => sum + (Number(b.weightKg) || 0), 0).toFixed(3),
      );
      const grades = [...new Set(remaining.map((b) => b.grade).filter(Boolean))];
      const sizes = [...new Set(remaining.map((b) => b.size).filter(Boolean))];
      best = { group, remainingBaskets: remaining, totalWeightKg, grades, sizes };
    }
  }
  return best;
}

export function validateSortingEntryAddition({
  candidate,
  stagedItems,
  allowMixedGrades,
}: {
  candidate: any;
  stagedItems: any[];
  allowMixedGrades: boolean;
}): { ok: true } | { ok: false; tone: 'warn' | 'error'; message: string } {
  if (stagedItems.some((item) => item.id === candidate.id)) {
    return { ok: false, tone: 'warn', message: `سبد ${candidate.containerCode || candidate.code} قبلاً به لیست اضافه شده است.` };
  }
  if (!stagedItems.length) return { ok: true };
  const baseProduct = stagedItems[0].product;
  if (candidate.product !== baseProduct) {
    return {
      ok: false,
      tone: 'error',
      message: `محصول متفاوت مجاز نیست: سبدهای انتخاب‌شده برای «${baseProduct}» هستند و این سبد «${candidate.product}» است.`,
    };
  }
  if (!allowMixedGrades) {
    const combinedGrades = [...new Set([...stagedItems.map((i) => i.grade), candidate.grade].filter(Boolean))];
    if (combinedGrades.length > 1 && !combinedGrades.some(isMixedGradeCode)) {
      return {
        ok: false,
        tone: 'error',
        message: `گرید متفاوت (${candidate.grade}) مجاز نیست. برای بار مخلوط گزینه «ورودی درهم / میکس گرید» را فعال کنید.`,
      };
    }
  }
  return { ok: true };
}

export function filterProductDimensions(items: any[], productCode: string): any[] {
  const active = (items || []).filter(
    (item) => item.status !== 'INACTIVE' && !item.deleted,
  );
  if (!productCode) return active;
  const scoped = active.filter(
    (item) => Array.isArray(item.productCodes) && item.productCodes.includes(productCode),
  );
  if (scoped.length > 0) return scoped;
  return active.filter(
    (item) => !Array.isArray(item.productCodes) || item.productCodes.length === 0,
  );
}

/**
 * Deterministic FIFO genealogy allocation across multiple input baskets
 * so every multi-input output satisfies exact sum(inputWeightKg) === output.weightKg.
 */
export function allocateParentContributions(
  inputBaskets: Array<{ id: string; weightKg: number }>,
  outputs: Array<{ weightKg: number }>,
): Array<Array<{ batchId: string; inputWeightKg: number }>> {
  const remaining = inputBaskets.map((b) => ({
    id: b.id,
    left: Math.round((Number(b.weightKg) || 0) * 1000),
  }));

  return outputs.map((out) => {
    let need = Math.round((Number(out.weightKg) || 0) * 1000);
    const parts: Array<{ batchId: string; inputWeightKg: number }> = [];
    for (const parent of remaining) {
      if (need <= 0) break;
      if (parent.left <= 0) continue;
      const take = Math.min(parent.left, need);
      parent.left -= take;
      need -= take;
      parts.push({ batchId: parent.id, inputWeightKg: Number((take / 1000).toFixed(3)) });
    }
    return parts;
  });
}

export function paginateItems<T>(
  items: T[],
  page: number,
  pageSize = 4,
): { pageItems: T[]; safePage: number; totalPages: number; startIndex: number } {
  const safeSize = Math.max(1, Math.floor(pageSize));
  const totalPages = Math.max(1, Math.ceil(items.length / safeSize));
  const safePage = Math.min(Math.max(0, Math.floor(page)), totalPages - 1);
  const startIndex = safePage * safeSize;
  const pageItems = items.slice(startIndex, startIndex + safeSize);
  return { pageItems, safePage, totalPages, startIndex };
}

export function summarizeBasketsByGrade<T>(
  items: T[],
  getGrade: (item: T) => string,
  getWeightKg: (item: T) => number,
): Array<{ grade: string; count: number; totalWeightKg: number }> {
  const map = new Map<string, { grade: string; count: number; totalWeightKg: number }>();
  for (const item of items) {
    const grade = String(getGrade(item) ?? '').trim() || '—';
    const weight = Number(getWeightKg(item)) || 0;
    const existing = map.get(grade);
    if (existing) {
      existing.count += 1;
      existing.totalWeightKg = Number((existing.totalWeightKg + weight).toFixed(3));
    } else {
      map.set(grade, {
        grade,
        count: 1,
        totalWeightKg: Number(weight.toFixed(3)),
      });
    }
  }
  return [...map.values()];
}

export function summarizeBasketsByGradeAndSize<T>(
  items: T[],
  getGrade: (item: T) => string,
  getSize: (item: T) => string,
  getWeightKg: (item: T) => number,
): Array<{ grade: string; size: string; count: number; totalWeightKg: number }> {
  const map = new Map<string, { grade: string; size: string; count: number; totalWeightKg: number }>();
  for (const item of items) {
    const grade = String(getGrade(item) ?? '').trim() || '—';
    const size = String(getSize(item) ?? '').trim();
    const key = `${grade}::${size}`;
    const weight = Number(getWeightKg(item)) || 0;
    const existing = map.get(key);
    if (existing) {
      existing.count += 1;
      existing.totalWeightKg = Number((existing.totalWeightKg + weight).toFixed(3));
    } else {
      map.set(key, {
        grade,
        size,
        count: 1,
        totalWeightKg: Number(weight.toFixed(3)),
      });
    }
  }
  return [...map.values()];
}

export function resolveSortingEntryConfirmWeightState(
  captured?: SortingEntryCapturedWeight | null,
): 'CAPTURED' | 'PREVIOUS' {
  return captured ? 'CAPTURED' : 'PREVIOUS';
}

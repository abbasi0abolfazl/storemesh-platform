export interface SortingBatchGroup {
  groupKey: string;
  code: string;
  product: string;
  grades: string[];
  baskets: any[];
  totalWeightKg: number;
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
    } else {
      map.set(groupKey, {
        groupKey,
        code: b.rootBatchCode || b.code || String(batchAnchor).slice(0, 8),
        product,
        grades: b.grade ? [b.grade] : [],
        baskets: [b],
        totalWeightKg: Number((Number(b.weightKg) || 0).toFixed(3)),
      });
    }
  }
  return [...map.values()];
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
      message: `محصول متفاوت مجاز نیست: نشست برای «${baseProduct}» قفل شده است و این سبد «${candidate.product}» است.`,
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
  return (items || []).filter(
    (item) =>
      item.status !== 'INACTIVE' &&
      !item.deleted &&
      (!Array.isArray(item.productCodes) || item.productCodes.length === 0 || item.productCodes.includes(productCode)),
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

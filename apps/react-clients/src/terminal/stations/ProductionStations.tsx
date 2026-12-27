import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../core/auth';
import { isLocalTestHost } from '../../core/env';
import { faKg, faNumber, statusLabel, translateOperationalError } from '../../core/format';
import {
  allocateParentContributions,
  buildSortingEntryDraftKey,
  clearSortingEntryDraft,
  computeNetWeightKg,
  filterProductDimensions,
  groupBasketsByBatch,
  isMixedGradeCode,
  pruneSortingEntryDraft,
  readSortingEntryDraft,
  resolveContainerCode,
  validateSortingEntryAddition,
  writeSortingEntryDraft,
  type SortingBatchGroup,
  type SortingEntryCapturedWeight,
  type SortingEntryWeightState,
} from './sortingHelpers';
import { useLiveScale } from '../../core/scale';
import { normalizeScannedCode, readScannerKeyChar, useScannerField } from '../../core/scanner';
import {
  CloseSessionRemainderCard,
  EntryBasketWeighRow,
  GradeSplitRowsCard,
  PackageWeightMetricsRow,
  PreparedPackagesTable,
} from '../../shared/ProductionSubflows';
import { ProductionScaleBanner } from '../../shared/ScaleConsole';
import { ScannerInput } from '../../shared/ScannerInput';
import { ActionButton, Card, EmptyState, ModalDialog, NoticeBanner, TrashIcon } from '../../shared/UIPrimitives';

const ZONE_LABELS: Record<string, string> = {
  WASHING: 'شست‌وشو',
  SLICING: 'اسلایس',
  FREEZING: 'فریز',
  FREEZING_SLICED: 'فریز اسلایس',
  DRYING: 'خشک‌کردن',
  FREEZE_DRYING: 'فریز درای',
  FRESH_EXPORT: 'صادرات تازه',
  PACKAGING: 'بسته‌بندی',
  QC: 'کنترل کیفیت',
  WASTE: 'ضایعات',
  COLD_ROOM_DIRTY: 'سردخانه مثبت کثیف',
  COLD_ROOM_CLEAN: 'سردخانه مثبت تمیز',
  COLD_ROOM_NEGATIVE: 'سردخانه منفی',
};

function zoneLabel(code: string) {
  return ZONE_LABELS[code] || code || '—';
}

/* ─── 02. ورود به سورتینگ ─── */
interface EntryConfirmation {
  count: number;
  product: string;
  totalWeightKg: number;
  grades: string[];
  allowMixedGrades: boolean;
  at: string;
}

export function SortingEntryStation() {
  const { api, claims, sessionId: activeSessionId, ensureSession } = useAuth();
  const { weightKg, selectedScale, captureMeasurement } = useLiveScale();
  const draftKey = useMemo(
    () => buildSortingEntryDraftKey({ site: claims.site, userId: claims.sub || claims.username }),
    [claims.site, claims.sub, claims.username],
  );
  const initialDraft = useMemo(() => readSortingEntryDraft(draftKey), []);
  const [activeDraftKey, setActiveDraftKey] = useState(draftKey);
  const [inventory, setInventory] = useState<any[]>([]);
  const [containers, setContainers] = useState<any[]>([]);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [inventoryLoaded, setInventoryLoaded] = useState(false);
  const [stagedIds, setStagedIds] = useState<string[]>(() => initialDraft.stagedIds);
  const [weightStates, setWeightStates] = useState<Record<string, SortingEntryWeightState>>(
    () => initialDraft.weightStates,
  );
  const [capturedWeights, setCapturedWeights] = useState<Record<string, SortingEntryCapturedWeight>>(
    () => initialDraft.capturedWeights,
  );
  const [allowMixedGrades, setAllowMixedGrades] = useState(() => initialDraft.allowMixedGrades);
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [activeBatchGroupKey, setActiveBatchGroupKey] = useState('');
  const [modalSelectedIds, setModalSelectedIds] = useState<string[]>([]);
  const [confirmation, setConfirmation] = useState<EntryConfirmation | null>(null);
  const [lastScannedCode, setLastScannedCode] = useState(() => initialDraft.lastScannedCode);
  const [weighingBusyId, setWeighingBusyId] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'warn' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    const [inv, cont, del] = await Promise.all([api.inventory(), api.containers(), api.deliveries()]);
    setInventory(inv.filter((b: any) => !['CANCELLED', 'CONSUMED', 'SCRAPPED', 'SHIPPED'].includes(b.status)));
    setContainers(cont);
    setDeliveries(del);
    setInventoryLoaded(true);
  }, [api]);

  useEffect(() => {
    load().catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }));
  }, [load]);

  useEffect(() => {
    if (activeDraftKey === draftKey) return;
    const saved = readSortingEntryDraft(draftKey);
    setStagedIds(saved.stagedIds);
    setWeightStates(saved.weightStates);
    setCapturedWeights(saved.capturedWeights);
    setAllowMixedGrades(saved.allowMixedGrades);
    setLastScannedCode(saved.lastScannedCode);
    setActiveDraftKey(draftKey);
  }, [draftKey, activeDraftKey]);

  useEffect(() => {
    if (!activeSessionId) return;
    setCapturedWeights((prev) => {
      const staleIds = Object.keys(prev).filter(
        (id) => !prev[id]?.sessionId || prev[id].sessionId !== activeSessionId,
      );
      if (!staleIds.length) return prev;
      const next = { ...prev };
      for (const id of staleIds) delete next[id];
      setWeightStates((prevWs) => {
        const nextWs = { ...prevWs };
        for (const id of staleIds) {
          if (nextWs[id] === 'CAPTURED') nextWs[id] = 'PREVIOUS';
        }
        return nextWs;
      });
      return next;
    });
  }, [activeSessionId]);

  useEffect(() => {
    if (activeDraftKey !== draftKey) return;
    writeSortingEntryDraft(draftKey, {
      stagedIds,
      weightStates,
      capturedWeights,
      allowMixedGrades,
      lastScannedCode,
    });
  }, [draftKey, activeDraftKey, stagedIds, weightStates, capturedWeights, allowMixedGrades, lastScannedCode]);

  const openDeliveryIds = useMemo(
    () => new Set(deliveries.filter((d: any) => d.status === 'OPEN').map((d: any) => d.id)),
    [deliveries],
  );

  const getExceptionTarget = useCallback(
    (b: any) =>
      b.exceptionalOverrides?.findLast((item: any) => item.after?.zone && item.after.zone !== item.before?.zone)?.after
        ?.zone || null,
    [],
  );

  const findContainer = useCallback(
    (b: any) => containers.find((c) => c.id === b.containerId) || null,
    [containers],
  );

  const findContainerCode = useCallback(
    (b: any) => resolveContainerCode(b, containers),
    [containers],
  );

  const eligible = useMemo(
    () =>
      inventory.filter((b) => {
        if (b.status !== 'RECEIVED' || !b.containerId) return false;
        if (b.deliveryId && openDeliveryIds.has(b.deliveryId)) return false;
        const cont = containers.find((c) => c.id === b.containerId);
        if (!cont || cont.locked) return false;
        const zone = String(cont.zone || b.zone || '');
        if (zone === 'SORTING' || zone === 'RECEIVING') return false;
        const exceptionTarget = getExceptionTarget(b);
        return ['COLD_ROOM_DIRTY', 'COLD_ROOM_CLEAN'].includes(zone) || exceptionTarget === 'SORTING';
      }),
    [inventory, containers, openDeliveryIds, getExceptionTarget],
  );

  const stagedItems = useMemo(
    () => stagedIds.map((id) => eligible.find((b) => b.id === id)).filter(Boolean),
    [stagedIds, eligible],
  );

  useEffect(() => {
    if (!inventoryLoaded || activeDraftKey !== draftKey) return;
    const eligibleIds = new Set(eligible.map((b) => b.id));
    const pruned = pruneSortingEntryDraft(
      { stagedIds, weightStates, capturedWeights, allowMixedGrades, lastScannedCode },
      eligibleIds,
    );
    const idsChanged =
      pruned.stagedIds.length !== stagedIds.length ||
      pruned.stagedIds.some((id, idx) => id !== stagedIds[idx]);
    const weightKeysChanged = Object.keys(pruned.weightStates).length !== Object.keys(weightStates).length;
    const capturedKeysChanged = Object.keys(pruned.capturedWeights).length !== Object.keys(capturedWeights).length;
    if (idsChanged || weightKeysChanged || capturedKeysChanged || pruned.lastScannedCode !== lastScannedCode) {
      setStagedIds(pruned.stagedIds);
      setWeightStates(pruned.weightStates);
      setCapturedWeights(pruned.capturedWeights);
      setLastScannedCode(pruned.lastScannedCode);
    }
  }, [inventoryLoaded, activeDraftKey, draftKey, eligible, stagedIds, weightStates, capturedWeights, allowMixedGrades, lastScannedCode]);

  const entryBatchGroups = useMemo<SortingBatchGroup[]>(
    () => groupBasketsByBatch(eligible),
    [eligible],
  );

  const activeBatchGroup = useMemo(
    () => entryBatchGroups.find((g) => g.groupKey === activeBatchGroupKey) || null,
    [entryBatchGroups, activeBatchGroupKey],
  );

  const stageItemsWithPendingFlip = useCallback((idsToAdd: string[]) => {
    if (!idsToAdd.length) return;
    setStagedIds((prev) => {
      const unique = idsToAdd.filter((id) => !prev.includes(id));
      return unique.length ? [...prev, ...unique] : prev;
    });
    setWeightStates((prev) => {
      const next: Record<string, SortingEntryWeightState> = {};
      for (const [id, st] of Object.entries(prev)) {
        next[id] = st === 'PENDING' ? 'PREVIOUS' : st;
      }
      idsToAdd.forEach((id, idx) => {
        if (!next[id]) {
          next[id] = idx === idsToAdd.length - 1 ? 'PENDING' : 'PREVIOUS';
        }
      });
      return next;
    });
    setConfirmation(null);
  }, []);

  const addBasketByCode = useCallback(
    (rawCode: string) => {
      const code = normalizeScannedCode(rawCode);
      if (!code) return;
      const matchesCode = (b: any) =>
        String(findContainerCode(b)).toUpperCase() === code || String(b.code || '').toUpperCase() === code;

      const match = eligible.find(matchesCode);
      if (!match) {
        const raw = inventory.find(matchesCode);
        if (!raw) {
          setNotice({ tone: 'error', text: `سبد یا بچ ${code} در موجودی یافت نشد.` });
        } else {
          const cont = findContainer(raw);
          const zone = String(cont?.zone || raw.zone || '');
          const exTarget = getExceptionTarget(raw);
          if (zone === 'SORTING') {
            setNotice({ tone: 'warn', text: `سبد ${code} قبلاً وارد سورتینگ شده است.` });
          } else if (raw.deliveryId && openDeliveryIds.has(raw.deliveryId)) {
            setNotice({ tone: 'error', text: `تحویل سبد ${code} هنوز تکمیل نشده است؛ ابتدا دریافت را نهایی کنید.` });
          } else if (zone === 'RECEIVING') {
            setNotice({ tone: 'error', text: `سبد ${code} هنوز در چرخه دریافت است و مجاز به ورود به سورتینگ نیست.` });
          } else if (exTarget && exTarget !== 'SORTING') {
            setNotice({
              tone: 'error',
              text: `این سبد نشان استثنا دارد و فقط در مقصد ${zoneLabel(exTarget)} قابل اسکن است.`,
            });
          } else if (cont?.locked) {
            setNotice({ tone: 'error', text: `سبد ${code} قفل است و قابل ورود به سورتینگ نیست.` });
          } else if (raw.status !== 'RECEIVED') {
            setNotice({
              tone: 'error',
              text: `سبد ${code} در وضعیت «${statusLabel(raw.status)}» است و مجاز به ورود به سورتینگ نیست.`,
            });
          } else {
            setNotice({ tone: 'error', text: `سبد ${code} در زون ${zoneLabel(zone)} مجاز به ورود به سورتینگ نیست.` });
          }
        }
        return;
      }

      const check = validateSortingEntryAddition({
        candidate: { ...match, containerCode: findContainerCode(match) },
        stagedItems,
        allowMixedGrades,
      });
      if (!check.ok) {
        setNotice({ tone: check.tone, text: check.message });
        return;
      }
      stageItemsWithPendingFlip([match.id]);
      setLastScannedCode(code);
      setNotice(null);
    },
    [
      eligible,
      inventory,
      stagedItems,
      allowMixedGrades,
      findContainer,
      findContainerCode,
      getExceptionTarget,
      openDeliveryIds,
      stageItemsWithPendingFlip,
    ],
  );

  useEffect(() => {
    if (batchModalOpen || busy) return;
    let buffer = '';
    let lastAt = 0;
    let startedAt = 0;
    const interKeyMs = isLocalTestHost() ? 600 : 120;
    const burstWindowMs = isLocalTestHost() ? 5000 : 1200;
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      const now = performance.now();
      if (event.key === 'Enter') {
        if (buffer.length >= 4 && now - startedAt < burstWindowMs) {
          event.preventDefault();
          const code = buffer.trim();
          buffer = '';
          addBasketByCode(code);
        }
        buffer = '';
        return;
      }
      const ch = readScannerKeyChar(event);
      if (!ch) return;
      if (now - lastAt > interKeyMs) {
        buffer = '';
        startedAt = now;
      }
      buffer += ch;
      lastAt = now;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [batchModalOpen, busy, addBasketByCode]);

  const handleWeighToggle = async (b: any) => {
    const currentState = weightStates[b.id] || 'PREVIOUS';
    if (currentState === 'CAPTURED') {
      setCapturedWeights((prev) => {
        const next = { ...prev };
        delete next[b.id];
        return next;
      });
      setWeightStates((prev) => ({ ...prev, [b.id]: 'PREVIOUS' }));
      setNotice({ tone: 'info', text: `وزن قبلی سبد ${findContainerCode(b)} دوباره انتخاب شد.` });
      return;
    }

    const cont = findContainer(b);
    const gross = Number(weightKg) || 0;
    if (!(gross > 0)) {
      setNotice({ tone: 'warn', text: 'ابتدا سبد را روی باسکول بگذارید تا وزن جدید خوانده شود.' });
      return;
    }
    const net = computeNetWeightKg(gross, cont?.tareWeightKg, cont?.singleUse);
    if (!(net > 0)) {
      setNotice({ tone: 'error', text: 'وزن خالص بعد از کسر وزن ظرف خالی باید بیشتر از صفر باشد.' });
      return;
    }
    if (cont?.capacityKg && net > Number(cont.capacityKg)) {
      setNotice({ tone: 'error', text: `وزن خالص (${faKg(net)} kg) از ظرفیت سبد (${faKg(cont.capacityKg)} kg) بیشتر است.` });
      return;
    }
    if (!selectedScale) {
      setNotice({ tone: 'error', text: 'ترازوی فعال در رجیستری دستگاه‌ها تعریف نشده است.' });
      return;
    }

    setWeighingBusyId(b.id);
    setNotice(null);
    try {
      const m = await captureMeasurement({
        purpose: 'SORTING_ENTRY',
        rawReadingKg: gross,
        containerId: b.containerId,
        batchId: b.id,
      });
      setCapturedWeights((prev) => ({
        ...prev,
        [b.id]: {
          netWeightKg: net,
          grossWeightKg: gross,
          measurementId: m.id,
          sessionId: (m as { sessionId?: string }).sessionId || activeSessionId || undefined,
        },
      }));
      setWeightStates((prev) => ({ ...prev, [b.id]: 'CAPTURED' }));
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setWeighingBusyId('');
    }
  };

  const removeStagedBasket = (id: string) => {
    const nextStagedIds = stagedIds.filter((item) => item !== id);
    const nextWeightStates = { ...weightStates };
    delete nextWeightStates[id];
    const nextCapturedWeights = { ...capturedWeights };
    delete nextCapturedWeights[id];
    const nextLastScannedCode = nextStagedIds.length ? lastScannedCode : '';
    setStagedIds(nextStagedIds);
    setWeightStates(nextWeightStates);
    setCapturedWeights(nextCapturedWeights);
    if (!nextStagedIds.length) setLastScannedCode('');
    writeSortingEntryDraft(draftKey, {
      stagedIds: nextStagedIds,
      weightStates: nextWeightStates,
      capturedWeights: nextCapturedWeights,
      allowMixedGrades,
      lastScannedCode: nextLastScannedCode,
    });
  };

  const openBatchModal = () => {
    setActiveBatchGroupKey('');
    setModalSelectedIds([]);
    setBatchModalOpen(true);
  };

  const confirmModalBatchSelection = () => {
    if (!activeBatchGroup || !modalSelectedIds.length) return;
    const candidates = activeBatchGroup.baskets.filter(
      (b) => modalSelectedIds.includes(b.id) && !stagedIds.includes(b.id),
    );
    const virtualStaged = [...stagedItems];
    const accepted: string[] = [];
    for (const c of candidates) {
      const check = validateSortingEntryAddition({
        candidate: { ...c, containerCode: findContainerCode(c) },
        stagedItems: virtualStaged,
        allowMixedGrades,
      });
      if (!check.ok) {
        setNotice({ tone: check.tone, text: check.message });
        return;
      }
      virtualStaged.push(c);
      accepted.push(c.id);
    }
    stageItemsWithPendingFlip(accepted);
    setBatchModalOpen(false);
    setActiveBatchGroupKey('');
    setModalSelectedIds([]);
    setNotice(null);
  };

  const totalInputKg = stagedItems.reduce((sum, b) => {
    return sum + Number(capturedWeights[b.id]?.netWeightKg ?? b.weightKg ?? 0);
  }, 0);

  const lockedProduct = stagedItems[0]?.product || '';
  const stagedGrades = useMemo(
    () => [...new Set(stagedItems.map((b) => b.grade).filter(Boolean))],
    [stagedItems],
  );
  const autoMixedActive = stagedGrades.some(isMixedGradeCode);

  const lockEntry = async () => {
    if (!stagedItems.length) return;
    setBusy(true);
    setNotice(null);
    try {
      const sessionId = await ensureSession(undefined, 'SORTING');
      const staleIds = stagedItems
        .filter((b) => {
          const cap = capturedWeights[b.id];
          return Boolean(cap && (!cap.sessionId || cap.sessionId !== sessionId));
        })
        .map((b) => b.id);
      if (staleIds.length) {
        setCapturedWeights((prev) => {
          const next = { ...prev };
          for (const id of staleIds) delete next[id];
          return next;
        });
        setWeightStates((prev) => {
          const next = { ...prev };
          for (const id of staleIds) next[id] = 'PREVIOUS';
          return next;
        });
        setNotice({
          tone: 'warn',
          text: 'وزن ثبت‌شده برای برخی سبدها مربوط به نشست قبلی بود و بازنشانی شد. لطفاً وزن‌کشی را دوباره انجام دهید یا با وزن قبلی ثبت کنید.',
        });
        return;
      }
      const res = await api.enterSorting({
        sessionId,
        allowMixedGrades: allowMixedGrades || autoMixedActive,
        items: stagedItems.map((b) => ({
          containerId: b.containerId,
          batchId: b.id,
          ...(capturedWeights[b.id]?.measurementId ? { measurementId: capturedWeights[b.id].measurementId } : {}),
        })),
      });
      setConfirmation({
        count: res?.enteredCount ?? stagedItems.length,
        product: res?.product ?? lockedProduct,
        totalWeightKg: Number(res?.totalWeightKg ?? totalInputKg),
        grades: res?.grades ?? stagedGrades,
        allowMixedGrades: Boolean(res?.allowMixedGrades ?? allowMixedGrades),
        at: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
      });
      clearSortingEntryDraft(draftKey);
      setStagedIds([]);
      setWeightStates({});
      setCapturedWeights({});
      setAllowMixedGrades(false);
      setLastScannedCode('');
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const modalSelectableIds = activeBatchGroup
    ? activeBatchGroup.baskets.filter((b) => !stagedIds.includes(b.id)).map((b) => b.id)
    : [];
  const allModalSelected =
    modalSelectableIds.length > 0 && modalSelectableIds.every((id) => modalSelectedIds.includes(id));

  return (
    <div className="mx-auto max-w-[1180px] space-y-2.5 p-2.5 sm:space-y-4 sm:p-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}

      {confirmation && (
        <div className="rounded-xl border border-[#72d9ad] bg-[#ebfff6] p-4 text-[#0e6242] shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <b className="text-[16px]">✓ ورود سبدها به سورتینگ با موفقیت ثبت شد</b>
              <p className="mt-1 text-[13px] text-[#176b50]">
                {faNumber(confirmation.count)} سبد · محصول {confirmation.product} · گرید{' '}
                {confirmation.grades.join('، ')} · ساعت {confirmation.at}
              </p>
            </div>
            <div className="rounded-lg bg-white px-3 py-1.5 font-mono text-[16px] font-extrabold text-[#176b50] tabular-nums" dir="ltr">
              {confirmation.totalWeightKg.toFixed(3)} kg
            </div>
          </div>
        </div>
      )}

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[18px] font-extrabold text-[#18302a]">اسکن سبدهای ورودی سورتینگ</h3>
          <label className="flex cursor-pointer items-center gap-2 rounded-full border border-[#cbd9d3] bg-[#f8fbf9] px-3 py-1.5 text-[13px] font-bold text-[#174237]">
            <input
              type="checkbox"
              checked={allowMixedGrades || autoMixedActive}
              disabled={autoMixedActive}
              onChange={(e) => setAllowMixedGrades(e.target.checked)}
              className="h-4 w-4 accent-[#176b50]"
            />
            <span>ورودی درهم / میکس گرید</span>
          </label>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-start gap-2.5">
          <span className="text-[14px] font-bold text-[#3a554c]">اسکن QR سبد ورودی</span>
          <span className="rounded-full bg-[#fff0d9] px-2.5 py-1 text-[12px] font-bold text-[#bc6c16]">
            در انتظار اسکن سخت‌افزاری
          </span>
          {lastScannedCode && (
            <span className="rounded-full bg-[#e2f5ec] px-2.5 py-1 font-mono text-[12px] font-extrabold text-[#148057]">
              ✓ {lastScannedCode}
            </span>
          )}
          <ActionButton secondary disabled={!entryBatchGroups.length} onClick={openBatchModal}>
            افزودن بچ ({faNumber(entryBatchGroups.length)})
          </ActionButton>
        </div>

        <div className="mt-3 overflow-hidden rounded-xl border border-[#d8e4df] bg-white">
          {stagedItems.length === 0 ? (
            <EmptyState>هنوز سبدی برای ورود به سورتینگ اسکن نشده است.</EmptyState>
          ) : (
            <>
              <div className="hidden sm:grid sm:grid-cols-[40px_1.05fr_1.15fr_1.2fr_1.1fr_auto] items-center gap-2.5 border-b border-[#d8e4df] bg-[#eef4f1] px-3.5 py-2 text-[11px] font-extrabold text-[#435b52]">
                <span className="text-center">#</span>
                <span>کد سبد</span>
                <span className="text-center">محصول / گرید</span>
                <span className="text-center">وضعیت وزن</span>
                <span>آخرین وزن</span>
                <span className="text-center">حذف</span>
              </div>
              {stagedItems.map((b, index) => {
                const cCode = findContainerCode(b);
                const captured = capturedWeights[b.id];
                const wState = captured ? 'CAPTURED' : weightStates[b.id] || 'PREVIOUS';
                return (
                  <EntryBasketWeighRow
                    key={b.id}
                    rowNumber={index + 1}
                    code={cCode}
                    weightState={wState}
                    lastWeightKg={Number(captured?.netWeightKg ?? b.weightKg ?? 0)}
                    subtitleLabel="محصول / گرید"
                    subtitleValue={`${b.product} / ${b.grade}`}
                    isActive={weighingBusyId === b.id || wState === 'PENDING'}
                    onSelect={() => {
                      if (weighingBusyId) return;
                      void handleWeighToggle(b);
                    }}
                    onRemove={() => removeStagedBasket(b.id)}
                    disableRemove={busy}
                  />
                );
              })}
            </>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between rounded-xl bg-[#eaf6f0] p-3 text-[14px]">
          <span>
            {faNumber(stagedItems.length)} سبد آماده ورود به سورتینگ
            {lockedProduct && <> · محصول <b>{lockedProduct}</b></>}
          </span>
          <b className="font-mono tabular-nums" dir="ltr">مجموع {totalInputKg.toFixed(3)} kg</b>
        </div>

        <div className="mt-3">
          <ActionButton disabled={busy || Boolean(weighingBusyId) || !stagedItems.length} fullWidth onClick={lockEntry}>
            {busy ? 'در حال ثبت...' : 'ثبت ورود سبدها به سورتینگ'}
          </ActionButton>
        </div>
      </Card>

      <ModalDialog
        open={batchModalOpen}
        title={activeBatchGroup ? `انتخاب سبدهای بچ ${activeBatchGroup.code}` : 'افزودن بچ به ورود سورتینگ'}
        onClose={() => {
          setBatchModalOpen(false);
          setActiveBatchGroupKey('');
          setModalSelectedIds([]);
        }}
      >
        {!activeBatchGroup ? (
          <div className="max-h-[300px] space-y-2 overflow-y-auto" dir="rtl">
            {entryBatchGroups.length === 0 ? (
              <EmptyState>بچ واجد شرایطی در سردخانه موجود نیست.</EmptyState>
            ) : (
              entryBatchGroups.map((g) => (
                <button
                  key={g.groupKey}
                  type="button"
                  onClick={() => {
                    setActiveBatchGroupKey(g.groupKey);
                    setModalSelectedIds([]);
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-[#d5e2dc] bg-[#fbfdfc] p-3 text-right hover:bg-[#edf7f3]"
                >
                  <div>
                    <b className="font-mono text-[14px] text-[#17342d]">{g.code}</b>
                    <div className="mt-0.5 text-[12px] text-[#567168]">
                      محصول {g.product} · گرید {g.grades.join('، ')} · {faNumber(g.baskets.length)} سبد
                    </div>
                  </div>
                  <b className="font-mono text-[14px] text-[#176b50]">{g.totalWeightKg.toFixed(3)} kg</b>
                </button>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-3" dir="rtl">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveBatchGroupKey('');
                  setModalSelectedIds([]);
                }}
                className="rounded-lg border border-[#cbd9d3] bg-white px-3 py-1.5 text-[13px] font-bold text-[#174237]"
              >
                → بازگشت به لیست بچ‌ها
              </button>
              <button
                type="button"
                disabled={!modalSelectableIds.length}
                onClick={() => setModalSelectedIds(allModalSelected ? [] : modalSelectableIds)}
                className="rounded-lg border border-[#78a99a] bg-[#eff8f5] px-3 py-1.5 text-[13px] font-bold text-[#176b50] disabled:opacity-40"
              >
                {allModalSelected ? 'لغو انتخاب همه' : 'انتخاب همه'}
              </button>
            </div>
            <div className="max-h-[220px] space-y-1.5 overflow-y-auto">
              {activeBatchGroup.baskets.map((b) => {
                const alreadyStaged = stagedIds.includes(b.id);
                const checked = modalSelectedIds.includes(b.id);
                const cont = findContainer(b);
                return (
                  <label
                    key={b.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 text-[13px] ${
                      alreadyStaged
                        ? 'cursor-not-allowed border-[#e1eae6] bg-[#f4f6f5] text-[#83948e]'
                        : checked
                          ? 'cursor-pointer border-[#176b50] bg-[#ebfff6]'
                          : 'cursor-pointer border-[#d8e4df] bg-white'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        disabled={alreadyStaged}
                        checked={alreadyStaged || checked}
                        onChange={(e) => {
                          setModalSelectedIds((prev) =>
                            e.target.checked ? [...prev, b.id] : prev.filter((id) => id !== b.id),
                          );
                        }}
                        className="h-4 w-4 accent-[#176b50]"
                      />
                      <span className="font-mono font-bold">{findContainerCode(b)}</span>
                      <span className="text-[12px]">
                        گرید {b.grade} · سایز {b.size} · {zoneLabel(cont?.zone || b.zone)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {alreadyStaged && (
                        <span className="rounded-full bg-[#dce6e1] px-2 py-0.5 text-[11px] font-bold">در لیست</span>
                      )}
                      <b className="font-mono">{faKg(b.weightKg)} kg</b>
                    </div>
                  </label>
                );
              })}
            </div>
            <ActionButton
              fullWidth
              disabled={!modalSelectedIds.length}
              onClick={confirmModalBatchSelection}
            >
              افزودن {faNumber(modalSelectedIds.length)} سبد به لیست
            </ActionButton>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}

/* ─── 03. خروج از سورتینگ ─── */
const SORTING_DESTINATIONS: Array<[string, string]> = [
  ['FRESH_EXPORT', 'صادرات تازه'],
  ['DRYING', 'خشک‌کردن'],
  ['FREEZING', 'فریز'],
  ['FREEZE_DRYING', 'فریز درای'],
  ['QC', 'کنترل کیفیت'],
  ['COLD_ROOM_CLEAN', 'سردخانه تمیز'],
  ['COLD_ROOM_DIRTY', 'سردخانه کثیف'],
  ['WASTE', 'ضایعات'],
];
const SORT_LOSS_REASONS: Array<[string, string]> = [
  ['WASTE', 'ضایعات'],
  ['DAMAGE', 'آسیب‌دیدگی'],
  ['MOISTURE_LOSS', 'افت رطوبت'],
  ['RESIDUAL_MATERIAL', 'باقی‌مانده مواد'],
  ['MEASUREMENT_VARIANCE', 'اختلاف اندازه‌گیری'],
  ['OTHER', 'سایر'],
];

interface RecordedSortOutput {
  id: number;
  containerId: string;
  containerCode: string;
  grade: string;
  size: string;
  destination: string;
  weightKg: number;
  grossWeightKg: number;
  tareWeightKg: number;
  measurementId: string;
}

interface ExitConfirmation {
  batchCode: string;
  outputCount: number;
  outputTotalKg: number;
  lossKg: number;
  lossReason: string | null;
  at: string;
}

export function SortingExitStation() {
  const { api, ensureSession } = useAuth();
  const { weightKg, selectedScale, captureMeasurement } = useLiveScale();
  const [inventory, setInventory] = useState<any[]>([]);
  const [containers, setContainers] = useState<any[]>([]);
  const [grades, setGrades] = useState<any[]>([]);
  const [sizes, setSizes] = useState<any[]>([]);
  const [selectedGroupKey, setSelectedGroupKey] = useState('');
  const [exitBatchModalOpen, setExitBatchModalOpen] = useState(false);
  const [activeExitModalBatchKey, setActiveExitModalBatchKey] = useState('');
  const [exitBasketsModalOpen, setExitBasketsModalOpen] = useState(false);
  const [outputs, setOutputs] = useState<RecordedSortOutput[]>([]);
  const [draftContainerId, setDraftContainerId] = useState('');
  const [draftGrade, setDraftGrade] = useState('');
  const [draftSize, setDraftSize] = useState('');
  const [draftDestination, setDraftDestination] = useState('FRESH_EXPORT');
  const [lossReason, setLossReason] = useState('');
  const [confirmation, setConfirmation] = useState<ExitConfirmation | null>(null);
  const [addingOutput, setAddingOutput] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'warn' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [inv, cont, gr, sz] = await Promise.all([
        api.inventory(),
        api.containers(),
        api.masterData('grades'),
        api.masterData('sizes'),
      ]);
      const eligible = inv.filter((b: any) => {
        if (b.status !== 'RECEIVED' || !b.containerId || b.zone !== 'SORTING') return false;
        const c = cont.find((x: any) => x.id === b.containerId);
        return !c || c.zone === 'SORTING';
      });
      setInventory(eligible);
      setContainers(cont);
      setGrades(gr);
      setSizes(sz);
      const groups = groupBasketsByBatch(eligible);
      setSelectedGroupKey((prev) => (groups.some((g) => g.groupKey === prev) ? prev : groups[0]?.groupKey || ''));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    load().catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }));
  }, [load]);

  const batchGroups = useMemo<SortingBatchGroup[]>(() => groupBasketsByBatch(inventory), [inventory]);
  const selectedGroup = useMemo(
    () => batchGroups.find((g) => g.groupKey === selectedGroupKey) || null,
    [batchGroups, selectedGroupKey],
  );
  const activeExitModalBatch = useMemo(
    () => batchGroups.find((g) => g.groupKey === activeExitModalBatchKey) || null,
    [batchGroups, activeExitModalBatchKey],
  );

  const productGrades = useMemo(
    () => filterProductDimensions(grades, selectedGroup?.product || ''),
    [grades, selectedGroup?.product],
  );
  const productSizes = useMemo(
    () => filterProductDimensions(sizes, selectedGroup?.product || ''),
    [sizes, selectedGroup?.product],
  );

  useEffect(() => {
    setDraftGrade((prev) => (productGrades.some((g: any) => g.code === prev) ? prev : productGrades[0]?.code || ''));
  }, [productGrades]);
  useEffect(() => {
    setDraftSize((prev) => (productSizes.some((s: any) => s.code === prev) ? prev : productSizes[0]?.code || ''));
  }, [productSizes]);

  const inputWeightKg = Number(selectedGroup?.totalWeightKg || 0);
  const outputTotalKg = Number(outputs.reduce((sum, o) => sum + Number(o.weightKg || 0), 0).toFixed(3));
  const overWeightKg = Number(Math.max(0, outputTotalKg - inputWeightKg).toFixed(3));
  const lossKg = Number(Math.max(0, inputWeightKg - outputTotalKg).toFixed(3));

  const inputContainerIds = useMemo(
    () => new Set((selectedGroup?.baskets || []).map((b: any) => b.containerId)),
    [selectedGroup],
  );

  const emptyContainers = useMemo(
    () =>
      containers.filter(
        (c) =>
          ['BASKET', 'CRATE'].includes(c.type) &&
          c.status === 'AVAILABLE' &&
          !c.locked &&
          !(c.batchIds?.length) &&
          !inputContainerIds.has(c.id) &&
          !outputs.some((o) => o.containerId === c.id),
      ),
    [containers, inputContainerIds, outputs],
  );

  const draftContainer = useMemo(
    () => emptyContainers.find((c) => c.id === draftContainerId) || null,
    [emptyContainers, draftContainerId],
  );

  const liveGrossKg = Number(weightKg) || 0;
  const draftTareKg = Number(draftContainer?.tareWeightKg || 0);
  const liveNetKg = draftContainer ? computeNetWeightKg(liveGrossKg, draftTareKg, draftContainer.singleUse) : 0;
  const draftCapacityExceeded = Boolean(
    draftContainer && liveNetKg > 0 && liveNetKg > Number(draftContainer.capacityKg || Infinity),
  );
  const draftOverBatchWeight = Boolean(
    liveNetKg > 0 && Number((outputTotalKg + liveNetKg - inputWeightKg).toFixed(3)) > 0,
  );

  const selectOutputContainerByCode = useCallback(
    (rawCode: string) => {
      const code = normalizeScannedCode(rawCode);
      if (!code) return;
      const match = emptyContainers.find((c) => String(c.code || '').toUpperCase() === code);
      if (!match) {
        const anyMatch = containers.find((c) => String(c.code || '').toUpperCase() === code);
        if (!anyMatch) {
          setNotice({ tone: 'error', text: `سبد خروجی ${code} در رجیستری یافت نشد.` });
        } else if (inputContainerIds.has(anyMatch.id)) {
          setNotice({ tone: 'error', text: `سبد ورودی ${code} نمی‌تواند به‌عنوان سبد خروجی استفاده شود.` });
        } else if (outputs.some((o) => o.containerId === anyMatch.id)) {
          setNotice({ tone: 'warn', text: `سبد ${code} قبلاً در لیست خروجی ثبت شده است.` });
        } else {
          setNotice({ tone: 'error', text: `سبد ${code} خالی و آزاد نیست.` });
        }
        return;
      }
      setDraftContainerId(match.id);
      setNotice(null);
    },
    [emptyContainers, containers, inputContainerIds, outputs],
  );

  useEffect(() => {
    if (!selectedGroup || exitBatchModalOpen || exitBasketsModalOpen || busy || addingOutput) return;
    let buffer = '';
    let lastAt = 0;
    let startedAt = 0;
    const interKeyMs = isLocalTestHost() ? 600 : 120;
    const burstWindowMs = isLocalTestHost() ? 5000 : 1200;
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      const now = performance.now();
      if (event.key === 'Enter') {
        if (buffer.length >= 4 && now - startedAt < burstWindowMs) {
          event.preventDefault();
          const code = buffer.trim();
          buffer = '';
          selectOutputContainerByCode(code);
        }
        buffer = '';
        return;
      }
      const ch = readScannerKeyChar(event);
      if (!ch) return;
      if (now - lastAt > interKeyMs) {
        buffer = '';
        startedAt = now;
      }
      buffer += ch;
      lastAt = now;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedGroup, exitBatchModalOpen, exitBasketsModalOpen, busy, addingOutput, selectOutputContainerByCode]);

  const addRecordedOutput = async () => {
    if (!selectedGroup) return;
    if (!draftContainer) {
      setNotice({ tone: 'error', text: 'ابتدا QR یک سبد خالی خروجی را اسکن کنید.' });
      return;
    }
    if (!draftGrade || !draftSize || !draftDestination) {
      setNotice({ tone: 'error', text: 'گرید، سایز و مقصد نهایی خروجی را انتخاب کنید.' });
      return;
    }
    if (!(liveGrossKg > 0) || !(liveNetKg > 0)) {
      setNotice({ tone: 'error', text: 'وزن خالص خوانده‌شده از باسکول باید بیشتر از صفر باشد.' });
      return;
    }
    if (draftCapacityExceeded) {
      setNotice({
        tone: 'error',
        text: `وزن خالص (${faKg(liveNetKg)} kg) از ظرفیت سبد (${faKg(draftContainer.capacityKg)} kg) بیشتر است.`,
      });
      return;
    }
    if (draftOverBatchWeight) {
      setNotice({
        tone: 'error',
        text: `افزایش وزن غیرمجاز: با افزودن ${faKg(liveNetKg)} kg مجموع خروجی از وزن ورودی بچ (${faKg(inputWeightKg)} kg) بیشتر می‌شود.`,
      });
      return;
    }
    if (!selectedScale) {
      setNotice({ tone: 'error', text: 'ترازوی فعال در رجیستری دستگاه‌ها تعریف نشده است.' });
      return;
    }

    setAddingOutput(true);
    setNotice(null);
    try {
      const m = await captureMeasurement({
        purpose: 'SORTING_OUTPUT',
        rawReadingKg: liveGrossKg,
        containerId: draftContainer.id,
      });
      setOutputs((prev) => [
        ...prev,
        {
          id: Date.now(),
          containerId: draftContainer.id,
          containerCode: draftContainer.code,
          grade: draftGrade,
          size: draftSize,
          destination: draftDestination,
          weightKg: liveNetKg,
          grossWeightKg: liveGrossKg,
          tareWeightKg: draftTareKg,
          measurementId: m.id,
        },
      ]);
      setDraftContainerId('');
      setConfirmation(null);
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setAddingOutput(false);
    }
  };

  const canSubmit =
    Boolean(selectedGroup) &&
    outputs.length > 0 &&
    overWeightKg <= 0 &&
    !(lossKg > 0 && !lossReason) &&
    !busy &&
    !addingOutput;

  const submitSort = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroup || !outputs.length) return;
    if (overWeightKg > 0) {
      setNotice({ tone: 'error', text: 'مجموع وزن خروجی‌ها از وزن ورودی بچ بیشتر است.' });
      return;
    }
    if (lossKg > 0 && !lossReason) {
      setNotice({ tone: 'error', text: 'چون افت وزن هست، علت افت را انتخاب کنید.' });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const sessionId = await ensureSession(undefined, 'SORTING');
      for (const o of outputs) {
        const target = containers.find((c) => c.id === o.containerId);
        if (target && target.zone !== 'SORTING') {
          await api.moveContainer(target.id, {
            zone: 'SORTING',
            destinationZoneCode: 'SORTING',
            scannedContainerId: target.id,
            sessionId,
          });
        }
      }
      const contributions =
        selectedGroup.baskets.length > 1
          ? allocateParentContributions(
              selectedGroup.baskets.map((b: any) => ({ id: b.id, weightKg: Number(b.weightKg || 0) })),
              outputs.map((o) => ({ weightKg: o.weightKg })),
            )
          : null;
      await api.sortBatch({
        sessionId,
        requireSortingEntry: true,
        inputs: selectedGroup.baskets.map((b: any) => ({
          batchId: b.id,
          containerId: b.containerId,
        })),
        outputs: outputs.map((o, idx) => ({
          grade: o.grade,
          size: o.size,
          weightKg: o.weightKg,
          destination: o.destination,
          containerId: o.containerId,
          measurementId: o.measurementId,
          ...(contributions ? { parentContributions: contributions[idx] } : {}),
        })),
        ...(lossKg > 0 ? { lossReason } : {}),
      });
      setConfirmation({
        batchCode: selectedGroup.code,
        outputCount: outputs.length,
        outputTotalKg,
        lossKg,
        lossReason: lossKg > 0 ? lossReason : null,
        at: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
      });
      setOutputs([]);
      setDraftContainerId('');
      setLossReason('');
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
      load().catch(() => {});
    } finally {
      setBusy(false);
    }
  };

  const lossReasonLabel = (code: string | null) =>
    SORT_LOSS_REASONS.find(([v]) => v === code)?.[1] || code || '';
  const destinationLabel = (code: string) =>
    SORTING_DESTINATIONS.find(([v]) => v === code)?.[1] || zoneLabel(code);
  const gradeLabel = (code: string) =>
    grades.find((g: any) => g.code === code)?.name || code;
  const sizeLabel = (code: string) =>
    sizes.find((s: any) => s.code === code)?.name || code;

  return (
    <div className="mx-auto max-w-[1180px] space-y-4 p-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}

      {confirmation && (
        <div className="rounded-xl border border-[#72d9ad] bg-[#ebfff6] p-4 text-[#14573f] shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <b className="text-[16px]">✓ خروج از سورتینگ برای بچ {confirmation.batchCode} ثبت شد</b>
              <p className="mt-1 text-[13px] text-[#176b50]">
                {faNumber(confirmation.outputCount)} سبد خروجی · ساعت {confirmation.at}
                {confirmation.lossKg > 0 && (
                  <> · افت: {confirmation.lossKg.toFixed(3)} kg ({lossReasonLabel(confirmation.lossReason)})</>
                )}
              </p>
            </div>
            <div className="rounded-lg bg-white px-3 py-1.5 font-mono text-[16px] font-extrabold text-[#176b50]">
              {confirmation.outputTotalKg.toFixed(3)} kg
            </div>
          </div>
        </div>
      )}

      <Card className="p-4">
        <h3 className="text-[18px] font-extrabold text-[#18302a]">ثبت خروج از سورتینگ و تعیین مقصد</h3>
        <div
          className={`terminal-sorting-balance my-2.5 grid grid-cols-3 gap-2 rounded-xl border px-4 py-2 text-[14px] ${
            overWeightKg > 0
              ? 'border-[#e08b8b] bg-[#fbeaea] text-[#a52f2f]'
              : 'border-[#d8e4df] bg-[#f8fbf9] text-[#18302a]'
          }`}
        >
          <span>ورودی: <b className="font-mono tabular-nums" dir="ltr">{inputWeightKg.toFixed(3)} kg</b></span>
          <span>
            خروجی ثبت‌شده:{' '}
            <b className={`font-mono tabular-nums ${overWeightKg > 0 ? 'text-[#a62b2b]' : 'text-[#176b50]'}`} dir="ltr">
              {outputTotalKg.toFixed(3)} kg
            </b>
          </span>
          <span>
            {overWeightKg > 0 ? (
              <b className="text-[#a62b2b]">افزایش وزن غیرمجاز (<span className="font-mono tabular-nums" dir="ltr">+{overWeightKg.toFixed(3)} kg</span>)</b>
            ) : (
              <>افت: <b className="font-mono tabular-nums text-[#8a4b08]" dir="ltr">{lossKg.toFixed(3)} kg</b></>
            )}
          </span>
        </div>

        {loading && !batchGroups.length ? (
          <div aria-busy="true" className="rounded-xl border border-[#d8e4df] bg-[#f8fbf9] px-4 py-6 text-center text-[14px] font-bold text-[#4d5f58]">
            در حال دریافت موجودی سورتینگ...
          </div>
        ) : !batchGroups.length ? (
          <EmptyState>ورود به سورتینگ ثبت نشده است؛ اول از «ورود به سورتینگ» سبدها را وارد کنید.</EmptyState>
        ) : (
          <form onSubmit={submitSort} className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveExitModalBatchKey('');
                  setExitBatchModalOpen(true);
                }}
                className="flex min-h-[44px] flex-1 items-center justify-between gap-2 rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3.5 py-2 text-right hover:bg-[#edf7f3]"
              >
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[12px] font-bold text-[#567168]">بچ ورودی:</span>
                  <b className="font-mono text-[14px] text-[#17342d]">{selectedGroup?.code || 'انتخاب بچ'}</b>
                  {selectedGroup && <span className="text-[13px] text-[#425b52]">· {selectedGroup.product}</span>}
                </span>
                {selectedGroup && (
                  <span className="font-mono text-[13px] font-bold text-[#176b50]">
                    {faNumber(selectedGroup.baskets.length)} سبد · {faKg(selectedGroup.totalWeightKg)} kg
                  </span>
                )}
              </button>
              <ActionButton
                secondary
                disabled={!selectedGroup}
                onClick={() => setExitBasketsModalOpen(true)}
              >
                لیست سبدهای بچ ({faNumber(selectedGroup?.baskets.length || 0)})
              </ActionButton>
            </div>

            <div className="space-y-2.5 rounded-xl border border-[#dce6e1] bg-[#f8fbf9] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[14px] font-extrabold text-[#174237]">اسکن QR سبد خالی خروجی</span>
                  {draftContainer ? (
                    <span className="rounded-full border border-[#72d9ad] bg-[#ebfff6] px-2.5 py-1 text-[12px] font-bold text-[#14573f]">
                      ✓ سبد <b className="font-mono">{draftContainer.code}</b> · ظرفیت {faKg(draftContainer.capacityKg)} kg · ظرف خالی {faKg(draftTareKg)} kg
                    </span>
                  ) : (
                    <span className="rounded-full bg-[#fff0d9] px-2.5 py-1 text-[12px] font-bold text-[#bc6c16]">
                      در انتظار اسکن سخت‌افزاری
                    </span>
                  )}
                </div>
                {draftContainer && (
                  <button
                    type="button"
                    onClick={() => setDraftContainerId('')}
                    className="text-[12px] font-bold text-[#b84242]"
                  >
                    تغییر سبد
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                <label className="text-[12px] font-bold text-[#425b52]">
                  گرید خروجی
                  <select
                    aria-label="گرید خروجی"
                    value={draftGrade}
                    onChange={(e) => setDraftGrade(e.target.value)}
                    className="mt-1 h-11 w-full rounded-lg border border-[#cbd9d3] bg-white px-2 text-[14px]"
                  >
                    {productGrades.map((g: any) => (
                      <option key={g.code} value={g.code}>{g.name || g.code}</option>
                    ))}
                  </select>
                </label>
                <label className="text-[12px] font-bold text-[#425b52]">
                  سایز خروجی
                  <select
                    aria-label="سایز خروجی"
                    value={draftSize}
                    onChange={(e) => setDraftSize(e.target.value)}
                    className="mt-1 h-11 w-full rounded-lg border border-[#cbd9d3] bg-white px-2 text-[14px]"
                  >
                    {productSizes.map((s: any) => (
                      <option key={s.code} value={s.code}>{s.name || s.code}</option>
                    ))}
                  </select>
                </label>
                <label className="text-[12px] font-bold text-[#425b52]">
                  مقصد نهایی
                  <select
                    aria-label="مقصد نهایی"
                    value={draftDestination}
                    onChange={(e) => setDraftDestination(e.target.value)}
                    className="mt-1 h-11 w-full rounded-lg border border-[#cbd9d3] bg-white px-2 text-[14px]"
                  >
                    {SORTING_DESTINATIONS.map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div
                className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-[13px] ${
                  draftCapacityExceeded || draftOverBatchWeight
                    ? 'border-[#e08b8b] bg-[#fbeaea] text-[#a52f2f]'
                    : 'border-[#cde3da] bg-white text-[#17342d]'
                }`}
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span>ناخالص باسکول: <b className="font-mono">{liveGrossKg.toFixed(3)} kg</b></span>
                  <span>کسر ظرف: <b className="font-mono">{draftTareKg.toFixed(3)} kg</b></span>
                  <span>خالص ثبتی: <b className="font-mono text-[15px] text-[#176b50]">{liveNetKg.toFixed(3)} kg</b></span>
                </div>
                {draftCapacityExceeded && <b>بیشتر از ظرفیت سبد!</b>}
                {!draftCapacityExceeded && draftOverBatchWeight && <b>بیشتر از وزن ورودی بچ!</b>}
              </div>

              <ActionButton
                secondary
                fullWidth
                disabled={
                  addingOutput ||
                  !draftContainer ||
                  !(liveNetKg > 0) ||
                  draftCapacityExceeded ||
                  draftOverBatchWeight
                }
                onClick={() => void addRecordedOutput()}
              >
                {addingOutput ? 'در حال ثبت وزن...' : '＋ افزودن به لیست خروجی'}
              </ActionButton>
            </div>

            <div className="space-y-2">
              <div className="text-[14px] font-extrabold text-[#174237]">
                لیست خروجی‌های ثبت‌شده ({faNumber(outputs.length)})
              </div>
              {outputs.length === 0 ? (
                <EmptyState>هنوز سبد خروجی اضافه نشده است.</EmptyState>
              ) : (
                <div className="overflow-hidden rounded-xl border border-[#d8e4df] bg-white">
                  {outputs.map((row) => (
                    <div
                      key={row.id}
                      className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e6eeea] px-3 py-2.5 text-[13px] last:border-b-0"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <b className="font-mono text-[#17342d]">{row.containerCode}</b>
                        <span className="rounded-md bg-[#edf7f3] px-2 py-0.5 text-[12px] font-bold text-[#176b50]">
                          {gradeLabel(row.grade)} / {sizeLabel(row.size)}
                        </span>
                        <span className="rounded-md bg-[#f1f5f3] px-2 py-0.5 text-[12px] font-bold text-[#425b52]">
                          {destinationLabel(row.destination)}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <b className="font-mono text-[#176b50]">{row.weightKg.toFixed(3)} kg</b>
                        <button
                          type="button"
                          aria-label={`حذف خروجی ${row.containerCode}`}
                          onClick={() => setOutputs((prev) => prev.filter((r) => r.id !== row.id))}
                          className="rounded-lg border border-[#efc4c4] bg-white px-2.5 py-1 text-[#b84242] hover:bg-[#fbeaea]"
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {outputs.length > 0 && lossKg > 0 && (
              <label className="block text-[14px] font-bold text-[#425b52]">
                علت افت سورتینگ ({lossKg.toFixed(3)} kg)
                <select
                  value={lossReason}
                  onChange={(e) => setLossReason(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[14px]"
                >
                  <option value="">انتخاب علت افت</option>
                  {SORT_LOSS_REASONS.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
            )}

            <ActionButton type="submit" disabled={!canSubmit} fullWidth>
              {busy ? 'در حال ثبت...' : 'ثبت خروجی سورتینگ'}
            </ActionButton>
          </form>
        )}
      </Card>

      <ModalDialog
        open={exitBatchModalOpen}
        title={activeExitModalBatch ? `سبدهای بچ ${activeExitModalBatch.code}` : 'انتخاب بچ ورودی سورتینگ'}
        onClose={() => {
          setExitBatchModalOpen(false);
          setActiveExitModalBatchKey('');
        }}
      >
        {!activeExitModalBatch ? (
          <div className="max-h-[300px] space-y-2 overflow-y-auto" dir="rtl">
            {batchGroups.length === 0 ? (
              <EmptyState>بچی در سورتینگ موجود نیست.</EmptyState>
            ) : (
              batchGroups.map((g) => {
                const isActive = g.groupKey === selectedGroupKey;
                return (
                  <button
                    key={g.groupKey}
                    type="button"
                    onClick={() => setActiveExitModalBatchKey(g.groupKey)}
                    className={`flex w-full items-center justify-between rounded-xl border p-3 text-right hover:bg-[#edf7f3] ${
                      isActive ? 'border-[#176b50] bg-[#ebfff6]' : 'border-[#d5e2dc] bg-[#fbfdfc]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <b className="font-mono text-[14px] text-[#17342d]">{g.code}</b>
                        {isActive && (
                          <span className="rounded-full bg-[#176b50] px-2 py-0.5 text-[11px] font-bold text-white">فعال</span>
                        )}
                      </div>
                      <div className="mt-0.5 text-[12px] text-[#567168]">
                        محصول {g.product} · گرید {g.grades.join('، ')} · {faNumber(g.baskets.length)} سبد
                      </div>
                    </div>
                    <b className="font-mono text-[14px] text-[#176b50]">{g.totalWeightKg.toFixed(3)} kg</b>
                  </button>
                );
              })
            )}
          </div>
        ) : (
          <div className="space-y-3" dir="rtl">
            <button
              type="button"
              onClick={() => setActiveExitModalBatchKey('')}
              className="rounded-lg border border-[#cbd9d3] bg-white px-3 py-1.5 text-[13px] font-bold text-[#174237]"
            >
              → بازگشت به لیست بچ‌ها
            </button>
            <div className="max-h-[220px] space-y-1.5 overflow-y-auto">
              {activeExitModalBatch.baskets.map((b: any) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#d8e4df] bg-white p-2.5 text-[13px]"
                >
                  <div className="flex items-center gap-2">
                    <b className="font-mono text-[#17342d]" dir="ltr">{resolveContainerCode(b, containers)}</b>
                    <span className="text-[12px] text-[#4e6059]">
                      گرید {gradeLabel(b.grade)} · سایز {sizeLabel(b.size)}
                    </span>
                  </div>
                  <b className="font-mono text-[#176b50] tabular-nums" dir="ltr">{faKg(b.weightKg)} kg</b>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#eaf6f0] px-3 py-2 text-[13px]">
              <span>{faNumber(activeExitModalBatch.baskets.length)} سبد در بچ</span>
              <b className="font-mono text-[#176b50] tabular-nums" dir="ltr">{activeExitModalBatch.totalWeightKg.toFixed(3)} kg</b>
            </div>
            <ActionButton
              fullWidth
              onClick={() => {
                if (activeExitModalBatch.groupKey !== selectedGroupKey) {
                  setSelectedGroupKey(activeExitModalBatch.groupKey);
                  setOutputs([]);
                  setDraftContainerId('');
                  setLossReason('');
                  setNotice(null);
                }
                setExitBatchModalOpen(false);
                setActiveExitModalBatchKey('');
              }}
            >
              انتخاب این بچ
            </ActionButton>
          </div>
        )}
      </ModalDialog>

      <ModalDialog
        open={exitBasketsModalOpen}
        title={`سبدهای بچ ${selectedGroup?.code || ''}`}
        onClose={() => setExitBasketsModalOpen(false)}
      >
        <div className="space-y-3" dir="rtl">
          <div className="max-h-[260px] space-y-1.5 overflow-y-auto">
            {(selectedGroup?.baskets || []).map((b: any) => (
              <div
                key={b.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#d8e4df] bg-white p-2.5 text-[13px]"
              >
                <div className="flex items-center gap-2">
                  <b className="font-mono text-[#17342d]" dir="ltr">{resolveContainerCode(b, containers)}</b>
                  <span className="text-[12px] text-[#4e6059]">
                    گرید {gradeLabel(b.grade)} · سایز {sizeLabel(b.size)}
                  </span>
                </div>
                <b className="font-mono text-[#176b50] tabular-nums" dir="ltr">{faKg(b.weightKg)} kg</b>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between rounded-xl bg-[#eaf6f0] px-3 py-2 text-[13px]">
            <span>جمع کل ({faNumber(selectedGroup?.baskets.length || 0)} سبد)</span>
            <b className="font-mono text-[#176b50] tabular-nums" dir="ltr">{Number(selectedGroup?.totalWeightKg || 0).toFixed(3)} kg</b>
          </div>
        </div>
      </ModalDialog>
    </div>
  );
}

/* ─── 04. ورود به شست‌وشو ─── */
export function WashEntryStation() {
  const { api, ensureSession } = useAuth();
  const { weightKg } = useLiveScale();
  const scanner = useScannerField('');
  const [inventory, setInventory] = useState<any[]>([]);
  const [containers, setContainers] = useState<any[]>([]);
  const [stagedIds, setStagedIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'warn' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    const [inv, cont] = await Promise.all([api.inventory(), api.containers()]);
    setInventory(inv.filter((b: any) => !['CANCELLED', 'CONSUMED', 'SCRAPPED', 'SHIPPED'].includes(b.status)));
    setContainers(cont);
  }, [api]);

  useEffect(() => {
    load().catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }));
  }, [load]);

  const findContainerCode = (b: any) => containers.find((c) => c.id === b.containerId)?.code || b.containerCode || b.code;

  const stagedItems = stagedIds.map((id) => inventory.find((b) => b.id === id)).filter(Boolean);
  const totalKg = stagedItems.reduce((sum, b) => sum + Number(b.weightKg || 0), 0);

  const addBasket = () => {
    const code = scanner.value.trim().toUpperCase();
    if (!code) return;
    const match = inventory.find((b) => String(findContainerCode(b)).toUpperCase() === code || String(b.code).toUpperCase() === code);
    if (!match) {
      setNotice({ tone: 'error', text: `سبد یا بچ ${code} یافت نشد.` });
      return;
    }
    if (!stagedIds.includes(match.id)) setStagedIds((p) => [...p, match.id]);
    scanner.clear(true);
    setNotice(null);
  };

  const lockWashEntry = async () => {
    if (!stagedItems.length) return;
    setBusy(true);
    setNotice(null);
    try {
      const sessionId = await ensureSession();
      for (const b of stagedItems) {
        if (b.containerId) {
          await api.moveContainer(b.containerId, {
            zone: 'WASHING',
            destinationZoneCode: 'WASHING',
            scannedContainerId: b.containerId,
            sessionId,
          });
        }
      }
      setStagedIds([]);
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1180px] space-y-4 p-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      <Card className="p-5">
        <h3 className="text-[18px] font-extrabold text-[#18302a]">اسکن سبدهای ورودی شست‌وشو</h3>
        <NoticeBanner inline>
          مواد داخل واحد شست‌وشو با هم مخلوط می‌شوند؛ بنابراین محصول، گرید و مقصد نهایی تمام ورودی‌های یک نشست باید یکسان باشد.
        </NoticeBanner>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <ScannerInput
              label="اسکن QR ورود شست‌وشو"
              scanner={scanner}
              placeholder="اسکن QR سبد ورودی یا ورود دستی"
              devSuggestedCode={inventory[0] ? findContainerCode(inventory[0]) : undefined}
            />
          </div>
          <ActionButton disabled={!scanner.value.trim()} onClick={addBasket}>افزودن سبد</ActionButton>
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border border-[#d8e4df] bg-white">
          {stagedItems.length === 0 ? (
            <EmptyState>هنوز سبدی وارد نشست شست‌وشو نشده است.</EmptyState>
          ) : (
            stagedItems.map((item) => (
              <EntryBasketWeighRow
                key={item.id}
                code={findContainerCode(item)}
                weightState="PREVIOUS"
                lastWeightKg={Number(item.weightKg || 0)}
                subtitleLabel="مقصد نهایی"
                subtitleValue={zoneLabel(item.destination || 'WASHING')}
                onSelect={() => undefined}
                onRemove={() => setStagedIds((prev) => prev.filter((id) => id !== item.id))}
              />
            ))
          )}
        </div>

        <div className="mt-4 flex items-center justify-between rounded-xl bg-[#eaf6f0] p-3 text-[14px]">
          <span>{stagedItems.length} سبد آماده شست‌وشو (وزن باسکول: {faKg(weightKg)} kg)</span>
          <b>مجموع {totalKg.toFixed(3)} kg</b>
        </div>
        <div className="mt-4">
          <ActionButton disabled={busy || !stagedItems.length} fullWidth onClick={lockWashEntry}>
            {busy ? 'در حال ثبت...' : 'قفل نشست و آماده‌سازی برای شست‌وشو'}
          </ActionButton>
        </div>
      </Card>
    </div>
  );
}

/* ─── 05. خروج از شست‌وشو ─── */
export function WashExitStation() {
  const { api, ensureSession } = useAuth();
  const { weightKg, captureMeasurement } = useLiveScale();
  const [inventory, setInventory] = useState<any[]>([]);
  const [batchId, setBatchId] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'warn' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    const inv = await api.inventory();
    const list = inv.filter((b: any) => !['CANCELLED', 'CONSUMED', 'SCRAPPED', 'SHIPPED'].includes(b.status));
    setInventory(list);
    if (!batchId && list[0]?.id) setBatchId(list[0].id);
  }, [api, batchId]);

  useEffect(() => {
    load().catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }));
  }, [load]);

  const submitWashExit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchId) return;
    setBusy(true);
    setNotice(null);
    try {
      const sessionId = await ensureSession();
      const m = await captureMeasurement({
        purpose: 'WASH_OBSERVATION',
        rawReadingKg: weightKg,
        batchId,
      });
      await api.transformBatch({ process: 'WASH', batchId, sessionId, measurementId: m.id });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1000px] space-y-4 p-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      <Card className="p-5">
        <h3 className="text-[18px] font-extrabold text-[#18302a]">ثبت خروج از شست‌وشو</h3>
        <form onSubmit={submitWashExit} className="mt-4 space-y-4">
          <label className="block text-[14px] font-bold text-[#425b52]">
            بچ در مرحله شست‌وشو
            <select
              value={batchId}
              onChange={(e) => setBatchId(e.target.value)}
              className="mt-1 h-12 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[15px]"
            >
              {inventory.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} · {b.product} · {statusLabel(b.status)} · {faKg(b.weightKg)} kg
                </option>
              ))}
            </select>
          </label>
          <ActionButton type="submit" disabled={busy || !batchId} fullWidth>
            {busy ? 'در حال ثبت...' : `توزین خروجی شست‌وشو (${faKg(weightKg)} kg) و ثبت پایان`}
          </ActionButton>
        </form>
      </Card>
    </div>
  );
}

/* ─── 06. ورود به اسلایس (+ گروه‌های سینی و مانده‌بار برگشتی به سردخانه) ─── */
export function SliceStation() {
  const { api, ensureSession } = useAuth();
  const { weightKg, captureMeasurement } = useLiveScale();
  const [inventory, setInventory] = useState<any[]>([]);
  const [batchId, setBatchId] = useState('');
  const [trayGroups, setTrayGroups] = useState([{ id: 1, count: '1', unitWeightKg: '' }]);
  const remainderScanner = useScannerField('');
  const [remainderZone, setRemainderZone] = useState('COLD_ROOM_CLEAN');
  const [diffReason, setDiffReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'warn' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    const inv = await api.inventory();
    const list = inv.filter((b: any) => !['CANCELLED', 'CONSUMED', 'SCRAPPED', 'SHIPPED'].includes(b.status));
    setInventory(list);
    if (!batchId && list[0]?.id) setBatchId(list[0].id);
  }, [api, batchId]);

  useEffect(() => {
    load().catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }));
  }, [load]);

  const selectedBatch = inventory.find((b) => b.id === batchId);
  const inputTotal = Number(selectedBatch?.weightKg || 0);
  const trayTotal = trayGroups.reduce((s, r) => s + (Number(r.count) || 0) * (Number(r.unitWeightKg) || 0), 0);
  const delta = trayTotal - inputTotal;

  const completeSlicing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchId) return;
    setBusy(true);
    setNotice(null);
    try {
      const sessionId = await ensureSession();
      const m = await captureMeasurement({
        purpose: 'SLICE_OBSERVATION',
        rawReadingKg: trayTotal > 0 ? trayTotal : weightKg,
        batchId,
      });
      await api.transformBatch({ process: 'SLICE', batchId, sessionId, measurementId: m.id });
      const totalTrays = trayGroups.reduce((s, r) => s + Math.max(0, Number(r.count) || 0), 0);
      if (totalTrays > 0) {
        await api.allocateToTray(batchId, {
          sessionId,
          trayCode: `TRY-${String(Date.now()).slice(-4)}`,
          trayCount: totalTrays,
          ...(diffReason.trim() ? { differenceReason: diffReason.trim() } : {}),
        }).catch(() => undefined);
      }
      if (remainderScanner.value.trim()) {
        await api.moveContainer(remainderScanner.value.trim(), {
          zone: remainderZone,
          destinationZoneCode: remainderZone,
          scannedContainerId: remainderScanner.value.trim(),
          sessionId,
        }).catch(() => undefined);
      }
      remainderScanner.clear(true);
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-[1220px] gap-4 p-4 lg:grid-cols-[1.1fr_.9fr]" dir="rtl">
      <Card className="space-y-3 p-5">
        <h2 className="text-[18px] font-extrabold text-[#18302a]">ثبت ورود سبدها به اسلایس</h2>
        <NoticeBanner inline>
          سبدهای هم‌محصول، هم‌گرید و هم‌مقصد را انتخاب کنید. سینی‌ها شناسه و QR جداگانه ندارند؛ فقط تعداد و وزن هر سینی ثبت می‌شود.
        </NoticeBanner>
        <label className="block text-[14px] font-bold text-[#425b52]">
          بچ ورودی اسلایس
          <select
            value={batchId}
            onChange={(e) => setBatchId(e.target.value)}
            className="mt-1 h-12 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[15px]"
          >
            {inventory.map((b) => (
              <option key={b.id} value={b.id}>
                {b.code} · {b.product} / {b.grade} · {faKg(b.weightKg)} kg
              </option>
            ))}
          </select>
        </label>
        {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      </Card>

      <Card className="p-5">
        <form onSubmit={completeSlicing} className="space-y-3">
          <h2 className="text-[18px] font-extrabold text-[#18302a]">ثبت گروه‌های سینی</h2>
          <div className="overflow-hidden rounded-xl border border-[#d8e4df]">
            <div className="grid grid-cols-[.4fr_1fr_1fr_1fr_.4fr] gap-2 bg-[#eef4f1] p-2.5 text-[13px] font-extrabold">
              <span>#</span>
              <span>تعداد سینی</span>
              <span>وزن هر سینی</span>
              <span>جمع ردیف</span>
              <span />
            </div>
            {trayGroups.map((row, idx) => (
              <div key={row.id} className="grid grid-cols-[.4fr_1fr_1fr_1fr_.4fr] items-center gap-2 border-t border-[#e1eae6] p-2 text-[14px]">
                <b>{idx + 1}</b>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={row.count}
                  onChange={(e) => setTrayGroups((p) => p.map((r) => (r.id === row.id ? { ...r, count: e.target.value } : r)))}
                  className="h-10 rounded-lg border border-[#cbd9d3] px-2"
                  dir="ltr"
                />
                <input
                  type="number"
                  min="0.001"
                  step="0.001"
                  placeholder="kg"
                  value={row.unitWeightKg}
                  onChange={(e) => setTrayGroups((p) => p.map((r) => (r.id === row.id ? { ...r, unitWeightKg: e.target.value } : r)))}
                  className="h-10 rounded-lg border border-[#cbd9d3] px-2"
                  dir="ltr"
                />
                <b>{((Number(row.count) || 0) * (Number(row.unitWeightKg) || 0)).toFixed(3)} kg</b>
                <button
                  type="button"
                  disabled={trayGroups.length === 1}
                  onClick={() => setTrayGroups((p) => p.filter((r) => r.id !== row.id))}
                  className="text-[#c23d3d] disabled:opacity-30"
                >
                  <TrashIcon />
                </button>
              </div>
            ))}
          </div>
          <ActionButton secondary onClick={() => setTrayGroups((p) => [...p, { id: Date.now(), count: '1', unitWeightKg: '' }])}>
            ＋ افزودن ردیف با وزن متفاوت
          </ActionButton>

          <div className="rounded-xl border border-[#d8e4df] bg-[#fafcfb] p-3">
            <h4 className="text-[15px] font-bold text-[#18302a]">مانده‌بار برگشتی به سردخانه (اختیاری)</h4>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <ScannerInput label="QR سبد مانده اسلایس" scanner={remainderScanner} placeholder="CTR-..." />
              <label className="text-[13px] font-bold text-[#425b52]">
                سردخانه مقصد
                <select
                  value={remainderZone}
                  onChange={(e) => setRemainderZone(e.target.value)}
                  className="mt-1 h-11 w-full rounded-lg border border-[#cbd9d3] bg-white px-2 text-[14px]"
                >
                  <option value="COLD_ROOM_CLEAN">سردخانه مثبت تمیز</option>
                  <option value="COLD_ROOM_DIRTY">سردخانه مثبت کثیف</option>
                </select>
              </label>
            </div>
          </div>

          <NoticeBanner inline>
            وزن ورودی: <b>{inputTotal.toFixed(3)} kg</b> · سینی‌ها: <b>{trayTotal.toFixed(3)} kg</b> · اختلاف: <b>{delta.toFixed(3)} kg</b>
          </NoticeBanner>
          {Math.abs(delta) > 0.001 && (
            <input
              value={diffReason}
              onChange={(e) => setDiffReason(e.target.value)}
              placeholder="علت اختلاف وزن"
              className="h-11 w-full rounded-lg border border-[#cbd9d3] px-3 text-[14px]"
            />
          )}
          <ActionButton type="submit" disabled={busy || !batchId} fullWidth>
            {busy ? 'در حال ثبت...' : 'ثبت پایان اسلایس، سینی‌ها و مانده‌بار'}
          </ActionButton>
        </form>
      </Card>
    </div>
  );
}

/* ─── چرخه + بسته‌بندی مشترک برای ایستگاه‌های ۰۷، ۰۸، ۰۹، ۱۰ ─── */
function CycleAndPackagingStation({
  cycleType,
  title,
  mode,
}: {
  cycleType: 'FREEZE' | 'DRY' | 'FREEZE_DRY';
  title: string;
  mode: 'ENTRY' | 'OUTPUT';
}) {
  const { api, ensureSession } = useAuth();
  const { weightKg, setWeightKg, captureMeasurement } = useLiveScale();
  const [cycles, setCycles] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [consumables, setConsumables] = useState<any[]>([]);
  const [packages, setPackages] = useState<any[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [selectedEntryIds, setSelectedEntryIds] = useState<string[]>([]);
  const [machineId, setMachineId] = useState(`${cycleType}-01`);
  const [gradeRows, setGradeRows] = useState([{ id: 1, grade: 'A', weightKg: '' }]);
  const [pkgWeightKg, setPkgWeightKg] = useState('0.5');
  const [remainderCode, setRemainderCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'warn' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    const [cy, inv, cons, pkgs] = await Promise.all([
      api.cycles(),
      api.inventory(),
      api.consumables().catch(() => []),
      api.packages().catch(() => []),
    ]);
    setCycles(cy.filter((c: any) => c.type === cycleType));
    const eligible = inv.filter((b: any) => !['CANCELLED', 'CONSUMED', 'SCRAPPED', 'SHIPPED'].includes(b.status));
    setInventory(eligible);
    setConsumables(cons);
    setPackages(pkgs);
    if (!selectedBatchId && eligible[0]?.id) setSelectedBatchId(eligible[0].id);
  }, [api, cycleType, selectedBatchId]);

  useEffect(() => {
    load().catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }));
  }, [load]);

  const selectedBatch = inventory.find((b) => b.id === selectedBatchId);
  const totalGradedKg = gradeRows.reduce((s, r) => s + (Number(r.weightKg) || 0), 0);
  const inputWeightKg = Number(selectedBatch?.weightKg || 0);
  const processLossKg = Math.max(0, inputWeightKg - totalGradedKg);

  const handleCreateEntryCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    const ids = selectedEntryIds.length ? selectedEntryIds : selectedBatchId ? [selectedBatchId] : [];
    if (!ids.length) return;
    setBusy(true);
    setNotice(null);
    try {
      const sessionId = await ensureSession();
      await api.createCycle({ type: cycleType, machineId, batchIds: ids, sessionId });
      setSelectedEntryIds([]);
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleTransition = async (cycle: any, action: string) => {
    setBusy(true);
    setNotice(null);
    try {
      const sessionId = await ensureSession();
      let payload: any = { sessionId };
      if (action === 'FINISH' && cycleType !== 'FREEZE') {
        const m = await captureMeasurement({
          purpose: 'PRODUCTION_UNLOAD',
          rawReadingKg: totalGradedKg > 0 ? totalGradedKg : weightKg,
        });
        payload = { ...payload, measurementId: m.id };
      }
      await api.transitionCycle(cycle.id, action, payload);
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handlePackageUnit = async () => {
    if (!selectedBatchId) return;
    setBusy(true);
    setNotice(null);
    try {
      const sessionId = await ensureSession();
      const m = await captureMeasurement({
        purpose: 'PACKAGE_UNIT',
        rawReadingKg: Number(pkgWeightKg) || weightKg,
        batchId: selectedBatchId,
      });
      await api.createPackage({
        level: 'UNIT',
        type: consumables[0]?.code || 'POUCH',
        sessionId,
        measurementId: m.id,
        items: [{ batchId: selectedBatchId, weightKg: m.weightKg }],
      });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleCloseRemainder = async () => {
    if (!remainderCode.trim()) return;
    setBusy(true);
    setNotice(null);
    try {
      const sessionId = await ensureSession();
      const targetZone = cycleType === 'FREEZE' ? 'COLD_ROOM_NEGATIVE' : 'COLD_ROOM_CLEAN';
      await api.moveContainer(remainderCode.trim(), {
        zone: targetZone,
        destinationZoneCode: targetZone,
        scannedContainerId: remainderCode.trim(),
        sessionId,
      });
      setRemainderCode('');
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  if (mode === 'ENTRY') {
    const selectedTotal = inventory
      .filter((b) => selectedEntryIds.includes(b.id))
      .reduce((s, b) => s + Number(b.weightKg || 0), 0);
    return (
      <div className="mx-auto max-w-[1100px] space-y-4 p-4" dir="rtl">
        {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
        <Card className="space-y-4 p-5">
          <h2 className="text-[19px] font-extrabold text-[#18302a]">{title}</h2>
          <NoticeBanner inline>
            فقط سینی‌های محصولی که ابتدا منجمد شده و مقصد نهایی آن فریزدرای است وارد دستگاه می‌شوند.
          </NoticeBanner>
          <form onSubmit={handleCreateEntryCycle} className="space-y-3">
            <label className="block text-[14px] font-bold text-[#425b52]">
              تجهیز
              <input
                value={machineId}
                onChange={(e) => setMachineId(e.target.value)}
                dir="ltr"
                className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 font-mono text-[15px]"
              />
            </label>
            <div className="max-h-60 overflow-auto rounded-xl border border-[#d8e4df] bg-white">
              {inventory.length === 0 ? (
                <EmptyState>بچ آماده برای ورود به دستگاه فریزدرای وجود ندارد.</EmptyState>
              ) : (
                inventory.map((b) => (
                  <label key={b.id} className="flex items-center gap-3 border-b border-[#e2eae7] p-3 text-[14px]">
                    <input
                      type="checkbox"
                      checked={selectedEntryIds.includes(b.id)}
                      onChange={(e) =>
                        setSelectedEntryIds((p) => (e.target.checked ? [...p, b.id] : p.filter((x) => x !== b.id)))
                      }
                    />
                    <b className="font-mono">{b.code}</b>
                    <span>{b.product} / {b.grade}</span>
                    <b className="mr-auto font-mono">{faKg(b.weightKg)} kg</b>
                  </label>
                ))
              )}
            </div>
            <NoticeBanner inline>
              بچ‌های انتخابی: <b>{selectedEntryIds.length}</b> · وزن کل محاسبه‌شده: <b>{selectedTotal.toFixed(3)} kg</b>
            </NoticeBanner>
            <ActionButton type="submit" disabled={busy || !selectedEntryIds.length} fullWidth>
              {busy ? 'در حال ثبت...' : 'ثبت ورود و ایجاد چرخه'}
            </ActionButton>
          </form>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1260px] space-y-4 p-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      <Card className="p-5">
        <h2 className="text-[19px] font-extrabold text-[#18302a]">{title}</h2>
        <ProductionScaleBanner
          title={`باسکول مشترک · ${title}`}
          mode="EXIT"
          code={selectedBatch?.code}
          net={Number(pkgWeightKg) || weightKg}
          onSetWeight={(w) => {
            setWeightKg(w);
            setPkgWeightKg(String(w));
          }}
          testWeights={cycleType === 'FREEZE' ? [2.5, 5, 10] : [0.1, 0.25, 0.5]}
        />

        <div className="grid gap-4 lg:grid-cols-2">
          <section className="space-y-3 rounded-2xl border border-[#d8e4df] bg-white p-4">
            <h3 className="text-[17px] font-extrabold text-[#18302a]">۱. تفکیک و پایان چرخه</h3>
            <label className="block text-[14px] font-bold text-[#425b52]">
              بچ خروجی
              <select
                value={selectedBatchId}
                onChange={(e) => setSelectedBatchId(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[14px]"
              >
                {inventory.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} · {b.product} / {b.grade} · {faKg(b.weightKg)} kg
                  </option>
                ))}
              </select>
            </label>

            {cycleType !== 'FREEZE' && (
              <GradeSplitRowsCard
                rows={gradeRows}
                inputWeightKg={inputWeightKg}
                totalGradedKg={totalGradedKg}
                processLossKg={processLossKg}
                onUpdate={(id, field, val) => setGradeRows((p) => p.map((r) => (r.id === id ? { ...r, [field]: val } : r)))}
                onRemove={(id) => setGradeRows((p) => (p.length > 1 ? p.filter((r) => r.id !== id) : p))}
                onAdd={() => setGradeRows((p) => [...p, { id: Date.now(), grade: 'A', weightKg: '' }])}
              />
            )}

            {cycles.length > 0 && (
              <div className="space-y-2 border-t border-[#edf2ef] pt-3">
                <b className="text-[14px]">چرخه‌های فعال دستگاه ({cycles.length})</b>
                {cycles.slice(0, 4).map((cy) => (
                  <div key={cy.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce6e1] p-2.5 text-[14px]">
                    <span><b className="font-mono">{cy.code || cy.id}</b> · {statusLabel(cy.status)}</span>
                    <div className="flex gap-1.5">
                      {cy.status === 'CREATED' && (
                        <ActionButton secondary disabled={busy} onClick={() => handleTransition(cy, 'START')}>شروع</ActionButton>
                      )}
                      {['RUNNING', 'IN_PROGRESS'].includes(cy.status) && (
                        <ActionButton disabled={busy} onClick={() => handleTransition(cy, 'FINISH')}>پایان چرخه</ActionButton>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3 rounded-2xl border border-[#d8e4df] bg-white p-4">
            <h3 className="text-[17px] font-extrabold text-[#18302a]">۲. توزین و بسته‌بندی تک‌به‌تک</h3>
            <label className="block text-[14px] font-bold text-[#425b52]">
              وزن بسته (kg)
              <input
                type="number"
                step="0.001"
                min="0.001"
                value={pkgWeightKg}
                onChange={(e) => setPkgWeightKg(e.target.value)}
                dir="ltr"
                className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] px-3 font-mono text-[15px]"
              />
            </label>
            <PackageWeightMetricsRow
              cards={[
                { label: 'وزن خالص آنلاین', value: `${Number(pkgWeightKg || 0).toFixed(3)} kg` },
                { label: 'بچ انتخابی', value: selectedBatch?.code || '—' },
                { label: 'وزن موجود بچ', value: `${inputWeightKg.toFixed(3)} kg` },
              ]}
            />
            <ActionButton disabled={busy || !selectedBatchId} fullWidth onClick={handlePackageUnit}>
              ثبت این بسته، چاپ برچسب و بستن
            </ActionButton>

            <CloseSessionRemainderCard
              description="اگر محصول باقی ماند، QR سبد آزاد را اسکن کنید تا مانده به سردخانه برگردد."
              remainderCode={remainderCode}
              onRemainderChange={setRemainderCode}
              disabled={busy || !remainderCode.trim()}
              onCloseSession={handleCloseRemainder}
            />
          </section>
        </div>

        <PreparedPackagesTable
          title="بسته‌های آماده‌شده اخیر"
          headers={['شناسه', 'نوع', 'وزن', 'وضعیت']}
          rows={packages.slice(-5).reverse().map((p) => ({
            key: p.id,
            cells: [
              <b key="c" className="font-mono">{p.code}</b>,
              p.type || p.level,
              <b key="w">{faKg(p.weightKg ?? p.netWeightKg ?? 0)} kg</b>,
              statusLabel(p.status),
            ],
          }))}
        />
      </Card>
    </div>
  );
}

export function FreezeOutputStation() {
  return <CycleAndPackagingStation cycleType="FREEZE" title="خروج از فریز و بسته‌بندی" mode="OUTPUT" />;
}

export function DryerOutputStation() {
  return <CycleAndPackagingStation cycleType="DRY" title="خروج از خشک‌کن و بسته‌بندی" mode="OUTPUT" />;
}

export function FreezeDryEntryStation() {
  return <CycleAndPackagingStation cycleType="FREEZE_DRY" title="ثبت ورود سینی‌ها به دستگاه فریزدرای" mode="ENTRY" />;
}

export function FreezeDryOutputStation() {
  return <CycleAndPackagingStation cycleType="FREEZE_DRY" title="خروج از فریزدرای و بسته‌بندی" mode="OUTPUT" />;
}

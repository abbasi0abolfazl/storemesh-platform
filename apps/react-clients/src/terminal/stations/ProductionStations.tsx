import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../core/auth';
import { isLocalTestHost } from '../../core/env';
import { cleanMasterLabel, faKg, faNumber, statusLabel, translateOperationalError } from '../../core/format';
import {
  allocateParentContributions,
  buildSortingEntryDraftKey,
  clearSortingEntryDraft,
  computeNetWeightKg,
  filterProductDimensions,
  groupBasketsByBatch,
  isMixedGradeCode,
  pickOldestPendingBatchGroup,
  pruneSortingEntryDraft,
  readSortingEntryDraft,
  resolveContainerCode,
  resolveSortingEntryConfirmWeightState,
  summarizeBasketsByGrade,
  summarizeBasketsByGradeAndSize,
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
import {
  InlinePagedBasketList,
  StationBasketListModal,
  StationBatchPickerModal,
  StationFinalConfirmModal,
  TouchOptionPickerModal,
} from '../../shared/StationModals';
import { ActionButton, Card, EditIcon, EmptyState, ModalDialog, NoticeBanner, TrashIcon, useNotice } from '../../shared/UIPrimitives';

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

export function SortingEntryStation({
  onRegisterStepBack,
}: {
  onRegisterStepBack?: (handler: (() => boolean) | null) => void;
} = {}) {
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
  const [products, setProducts] = useState<any[]>([]);
  const [grades, setGrades] = useState<any[]>([]);
  const [sizes, setSizes] = useState<any[]>([]);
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
  const [batchModalInitialKey, setBatchModalInitialKey] = useState('');
  const [batchListPage, setBatchListPage] = useState(0);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [confirmation, setConfirmation] = useState<EntryConfirmation | null>(null);
  const [lastScannedCode, setLastScannedCode] = useState(() => initialDraft.lastScannedCode);
  const [weighingBusyId, setWeighingBusyId] = useState('');
  const [busy, setBusy] = useState(false);
  const { notice, setNotice, clearNotice } = useNotice();

  const load = useCallback(async () => {
    const [inv, cont, del, prod, gr, sz] = await Promise.all([
      api.inventory(),
      api.containers(),
      api.deliveries(),
      api.masterData('products').catch(() => []),
      api.masterData('grades').catch(() => []),
      api.masterData('sizes').catch(() => []),
    ]);
    setInventory(inv.filter((b: any) => !['CANCELLED', 'CONSUMED', 'SCRAPPED', 'SHIPPED'].includes(b.status)));
    setContainers(cont);
    setDeliveries(del);
    setProducts(prod);
    setGrades(gr);
    setSizes(sz);
    setInventoryLoaded(true);
  }, [api]);

  const productLabel = useCallback(
    (code: string) => cleanMasterLabel(code, products),
    [products],
  );
  const gradeLabel = useCallback(
    (code: string) => cleanMasterLabel(code, grades),
    [grades],
  );
  const sizeLabel = useCallback(
    (code: string) => cleanMasterLabel(code, sizes),
    [sizes],
  );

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
        if (b.status !== 'RECEIVED' || !b.containerId || b.isTerminalOnly) return false;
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
    if (confirmModalOpen && stagedItems.length === 0 && !busy) setConfirmModalOpen(false);
  }, [confirmModalOpen, stagedItems.length, busy]);

  useEffect(() => {
    if (!onRegisterStepBack) return;
    onRegisterStepBack(() => {
      if (confirmModalOpen) {
        if (!busy) setConfirmModalOpen(false);
        return true;
      }
      if (batchModalOpen) {
        setBatchModalOpen(false);
        return true;
      }
      return false;
    });
    return () => onRegisterStepBack(null);
  }, [onRegisterStepBack, confirmModalOpen, batchModalOpen, busy]);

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
    if (batchModalOpen || confirmModalOpen || busy) return;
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
  }, [batchModalOpen, confirmModalOpen, busy, addBasketByCode]);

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

  const handleConfirmBatchSelection = (groupKey: string, selectedIds: string[]) => {
    const group = entryBatchGroups.find((g) => g.groupKey === groupKey);
    if (!group || !selectedIds.length) return;
    const candidates = group.baskets.filter(
      (b) => selectedIds.includes(b.id) && !stagedIds.includes(b.id),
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
  const entryGradeSummary = useMemo(
    () =>
      summarizeBasketsByGradeAndSize(
        stagedItems,
        (b) => b.grade,
        (b) => b.size,
        (b) => Number(capturedWeights[b.id]?.netWeightKg ?? b.weightKg ?? 0),
      ).map((g) => ({
        ...g,
        gradeLabel: g.size ? `گرید ${gradeLabel(g.grade)} · سایز ${sizeLabel(g.size)}` : `گرید ${gradeLabel(g.grade)}`,
      })),
    [stagedItems, capturedWeights, gradeLabel, sizeLabel],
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
        setConfirmModalOpen(false);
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
        at: new Date().toLocaleTimeString('fa-IR-u-nu-latn', { hour: '2-digit', minute: '2-digit' }),
      });
      clearSortingEntryDraft(draftKey);
      setConfirmModalOpen(false);
      setStagedIds([]);
      setWeightStates({});
      setCapturedWeights({});
      setAllowMixedGrades(false);
      setLastScannedCode('');
      await load();
    } catch (err) {
      setConfirmModalOpen(false);
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const entryWeightBadge = (wState: SortingEntryWeightState) => {
    if (wState === 'CAPTURED') {
      return { text: '✓ وزن جدید ثبت شد', cls: 'border-[#72d9ad] bg-[#ebfff6] text-[#0e6242]' };
    }
    if (wState === 'PENDING') {
      return { text: 'وزن قبلی · بازتوزین', cls: 'border-[#e4c67b] bg-[#fffcf4] text-[#8a4b08]' };
    }
    return { text: 'وزن قبلی · بازتوزین', cls: 'border-[#cfd9d5] bg-[#f8fbf9] text-[#425b52]' };
  };

  const suggestedBatch = useMemo(
    () => pickOldestPendingBatchGroup(entryBatchGroups, stagedIds),
    [entryBatchGroups, stagedIds],
  );
  const batchListPageSize = 3;
  const batchListTotalPages = Math.max(1, Math.ceil(entryBatchGroups.length / batchListPageSize));
  const safeBatchListPage = Math.min(Math.max(0, batchListPage), batchListTotalPages - 1);
  const pagedEntryBatches = entryBatchGroups.slice(
    safeBatchListPage * batchListPageSize,
    (safeBatchListPage + 1) * batchListPageSize,
  );
  const stagedListGrid = '38px 116px 1.35fr 148px 118px 50px';
  const confirmListGrid = '48px 1fr 1.55fr 1.1fr 1.05fr';

  return (
    <div className="mx-auto max-w-[1280px] space-y-2.5 p-2 sm:p-3" dir="rtl">
      {notice && <NoticeBanner key={notice.id} tone={notice.tone} onClose={clearNotice}>{notice.text}</NoticeBanner>}

      {confirmation && (
        <div className="rounded-2xl border-2 border-[#72d9ad] bg-[#ebfff6] px-4 py-3.5 text-[#0e6242] shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <b className="text-[18px]">✓ ورود سبدها به سورتینگ با موفقیت ثبت شد</b>
              <p className="mt-1 text-[15px] font-bold text-[#176b50]">
                {faNumber(confirmation.count)} سبد · محصول {productLabel(confirmation.product)} · گرید{' '}
                {confirmation.grades.map((g) => gradeLabel(g)).join('، ')} · ساعت {confirmation.at}
              </p>
            </div>
            <div className="rounded-xl bg-white px-4 py-2 font-mono text-[22px] font-extrabold text-[#176b50] tabular-nums" dir="ltr">
              {confirmation.totalWeightKg.toFixed(3)} kg
            </div>
          </div>
        </div>
      )}

      <div className="grid min-h-[calc(100dvh-165px)] grid-cols-1 gap-3 lg:grid-cols-[minmax(310px,0.9fr)_minmax(0,1.6fr)] lg:items-stretch">
        {/* Right column in RTL: Direct selectable batch cards (no Add Batch button) */}
        <Card className="flex min-h-0 flex-col gap-3 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e6eeea] pb-2.5">
            <h3 className="text-[17px] font-extrabold text-[#17342d]">
              بچ‌های آماده ورود ({faNumber(entryBatchGroups.length)})
            </h3>
            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#cbd9d3] bg-[#f8fbf9] px-3 py-1.5 text-[13px] font-bold text-[#174237]">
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

          {entryBatchGroups.length === 0 ? (
            <EmptyState>بچ واجد شرایطی در سردخانه موجود نیست.</EmptyState>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col justify-between gap-2.5">
              <div className="space-y-2.5">
                {pagedEntryBatches.map((group) => {
                const isSuggested = suggestedBatch?.group.groupKey === group.groupKey;
                const remainingCount = group.baskets.filter((b) => !stagedIds.includes(b.id)).length;
                const allStaged = remainingCount === 0;
                return (
                  <button
                    key={group.groupKey}
                    type="button"
                    onClick={() => {
                      setBatchModalInitialKey(group.groupKey);
                      setBatchModalOpen(true);
                    }}
                    className={`flex w-full flex-col gap-2 rounded-2xl border-2 p-3.5 text-right transition ${
                      isSuggested
                        ? 'border-[#176b50] bg-[#eff8f5] shadow-sm hover:bg-[#e5f5ee]'
                        : allStaged
                          ? 'border-[#cfe1d9] bg-[#f4f7f5] opacity-75 hover:opacity-100'
                          : 'border-[#dce6e1] bg-white hover:border-[#78a99a] hover:bg-[#f7fcf9]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {isSuggested && (
                            <span className="rounded-md bg-[#176b50] px-2 py-0.5 text-[12px] font-extrabold text-white">
                              بچ پیشنهادی
                            </span>
                          )}
                          <b className="font-mono text-[16px] font-extrabold text-[#124536]" dir="ltr">
                            {group.code}
                          </b>
                        </div>
                        <div className="text-[14px] font-bold text-[#425b52]">
                          {productLabel(group.product)} · {faNumber(group.baskets.length)} سبد
                          {remainingCount !== group.baskets.length && (
                            <span className="mr-1 text-[#0e6242]">({faNumber(remainingCount)} باقی‌مانده)</span>
                          )}
                        </div>
                      </div>
                      <b className="shrink-0 font-mono text-[26px] font-extrabold leading-none tabular-nums text-[#0e6242]" dir="ltr">
                        {group.totalWeightKg.toFixed(3)} kg
                      </b>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {group.grades.map((gCode) => (
                        <span key={gCode} className="rounded-lg bg-[#dff3e9] px-2 py-0.5 text-[13px] font-bold text-[#0e6242]">
                          گرید {gradeLabel(gCode)}
                        </span>
                      ))}
                      {(group.sizes || []).map((sCode) => (
                        <span key={sCode} className="rounded-lg bg-[#fff1cf] px-2 py-0.5 text-[13px] font-bold text-[#8a4b08]">
                          سایز {sizeLabel(sCode)}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
              </div>
              {batchListTotalPages > 1 && (
                <div className="flex items-center justify-between gap-2 border-t border-[#e6eeea] pt-2.5">
                  <button
                    type="button"
                    disabled={safeBatchListPage === 0}
                    onClick={() => setBatchListPage((p) => Math.max(0, p - 1))}
                    className="min-h-[44px] rounded-xl border border-[#176b50] bg-white px-3.5 text-[14px] font-bold text-[#176b50] disabled:opacity-35"
                  >
                    → قبلی
                  </button>
                  <b className="text-[14px] tabular-nums text-[#17342d]">
                    صفحه {faNumber(safeBatchListPage + 1)} از {faNumber(batchListTotalPages)}
                  </b>
                  <button
                    type="button"
                    disabled={safeBatchListPage >= batchListTotalPages - 1}
                    onClick={() => setBatchListPage((p) => Math.min(batchListTotalPages - 1, p + 1))}
                    className="min-h-[44px] rounded-xl border border-[#176b50] bg-white px-3.5 text-[14px] font-bold text-[#176b50] disabled:opacity-35"
                  >
                    بعدی ←
                  </button>
                </div>
              )}
            </div>
          )}
        </Card>

        {/* Left column in RTL: Scan banner + larger staged basket list + submit */}
        <Card className="flex min-h-0 flex-col justify-between gap-3 p-3.5">
          <div className="relative flex min-h-[54px] items-center justify-center px-4">
            <span className="whitespace-nowrap rounded-2xl border-2 border-dashed border-[#29a574] bg-[#f4faf7] px-7 py-2.5 text-center text-[18px] font-extrabold text-[#18302a]">
              سبد ورودی را اسکن کنید
            </span>
            {lastScannedCode && (
              <span className="absolute left-0 rounded-full bg-[#e2f5ec] px-3 py-1 font-mono text-[14px] font-extrabold text-[#0e6242]" dir="ltr">
                ✓ {lastScannedCode}
              </span>
            )}
          </div>

          <div className="min-h-0 flex-1">
            <InlinePagedBasketList
              title="سبدهای ورودی سورتینگ"
              subtitle={`(${faNumber(stagedItems.length)} سبد · ${totalInputKg.toFixed(3)} kg · آخرین 4 سبد در صفحه اول)`}
              items={stagedItems}
              pageSize={4}
              newestFirst
              headerCols={['#', 'کد سبد', 'محصول / گرید / سایز', 'بازتوزین (اختیاری)', 'وزن ثبتی', 'حذف']}
              gridTemplate={stagedListGrid}
              emptyText="هنوز سبدی برای ورود به سورتینگ اسکن نشده است."
              renderRow={(b, absIdx) => {
                const cCode = findContainerCode(b);
                const captured = capturedWeights[b.id];
                const wState: SortingEntryWeightState = captured ? 'CAPTURED' : weightStates[b.id] || 'PREVIOUS';
                const badge = entryWeightBadge(wState);
                const weightVal = Number(captured?.netWeightKg ?? b.weightKg ?? 0);
                return (
                  <React.Fragment key={b.id}>
                    <div className="space-y-2 border-t border-[#edf2ef] p-3 text-[14px] sm:hidden">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-[#edf2ef] px-2 py-0.5 text-[13px] font-bold tabular-nums">
                            {faNumber(absIdx + 1)}
                          </span>
                          <b className="font-mono text-[16px] font-extrabold text-[#17342d]" dir="ltr">{cCode}</b>
                        </div>
                        <b className="font-mono text-[19px] font-extrabold tabular-nums text-[#176b50]" dir="ltr">{weightVal.toFixed(3)} kg</b>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[13px]">
                        <span className="font-bold text-[#425b52]">{productLabel(b.product)}</span>
                        <span className="rounded bg-[#dff3e9] px-2 py-0.5 text-[12px] font-bold text-[#0e6242]">گرید {gradeLabel(b.grade)}</span>
                        {b.size && (
                          <span className="rounded bg-[#fff1cf] px-2 py-0.5 text-[12px] font-bold text-[#8a4b08]">سایز {sizeLabel(b.size)}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={Boolean(weighingBusyId)}
                          onClick={() => void handleWeighToggle(b)}
                          className={`min-h-[44px] flex-1 rounded-xl border px-3 text-[13px] font-bold ${badge.cls}`}
                        >
                          {badge.text}
                        </button>
                        <button
                          type="button"
                          aria-label={`حذف سبد ${cCode}`}
                          disabled={busy}
                          onClick={() => removeStagedBasket(b.id)}
                          className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl border border-[#efc4c4] bg-white text-[#a62b2b]"
                        >
                          <TrashIcon size={18} />
                        </button>
                      </div>
                    </div>
                    <div
                      className="hidden min-h-[60px] items-center gap-x-2 border-t border-[#edf2ef] px-3 py-2 text-[14px] sm:grid"
                      style={{ gridTemplateColumns: stagedListGrid }}
                    >
                      <span className="text-center text-[15px] tabular-nums font-bold text-[#4d5f58]">{faNumber(absIdx + 1)}</span>
                      <b className="truncate text-center font-mono text-[15px] font-extrabold text-[#17342d]" dir="ltr">{cCode}</b>
                      <span
                        className="flex min-w-0 items-center justify-center gap-1.5 overflow-hidden text-[13px] font-bold"
                        title={`${productLabel(b.product)} · گرید ${gradeLabel(b.grade)}${b.size ? ` · سایز ${sizeLabel(b.size)}` : ''}`}
                      >
                        <span className="truncate text-[#425b52]">{productLabel(b.product)}</span>
                        <span className="shrink-0 rounded bg-[#dff3e9] px-2 py-0.5 text-[12px] font-bold text-[#0e6242]">گرید {gradeLabel(b.grade)}</span>
                        {b.size && (
                          <span className="shrink-0 rounded bg-[#fff1cf] px-2 py-0.5 text-[12px] font-bold text-[#8a4b08]">سایز {sizeLabel(b.size)}</span>
                        )}
                      </span>
                      <button
                        type="button"
                        disabled={Boolean(weighingBusyId)}
                        onClick={() => void handleWeighToggle(b)}
                        className={`min-h-[40px] w-full max-w-[146px] justify-self-center whitespace-nowrap rounded-xl border px-2 text-[12px] font-bold ${badge.cls}`}
                      >
                        {badge.text}
                      </button>
                      <b className="truncate text-center font-mono text-[18px] font-extrabold tabular-nums text-[#176b50]" dir="ltr">{weightVal.toFixed(3)} kg</b>
                      <div className="flex justify-center">
                        <button
                          type="button"
                          aria-label={`حذف سبد ${cCode}`}
                          disabled={busy}
                          onClick={() => removeStagedBasket(b.id)}
                          className="inline-flex h-[40px] w-[42px] items-center justify-center rounded-xl border border-[#efc4c4] bg-white text-[#a62b2b] hover:bg-[#fbeaea]"
                        >
                          <TrashIcon size={17} />
                        </button>
                      </div>
                    </div>
                  </React.Fragment>
                );
              }}
            />
          </div>

          <ActionButton
            disabled={busy || Boolean(weighingBusyId) || !stagedItems.length}
            fullWidth
            className="min-h-[54px] py-2 text-[16px] font-extrabold"
            onClick={() => setConfirmModalOpen(true)}
          >
            {busy ? 'در حال ثبت...' : `ثبت ورود سبدها به سورتینگ (${faNumber(stagedItems.length)})`}
          </ActionButton>
        </Card>
      </div>

      <StationBatchPickerModal
        open={batchModalOpen}
        onClose={() => {
          setBatchModalOpen(false);
          setBatchModalInitialKey('');
        }}
        title="انتخاب سبدهای بچ"
        batchDetailTitlePrefix="انتخاب سبدهای بچ"
        batches={entryBatchGroups}
        mode="select-baskets"
        initialGroupKey={batchModalInitialKey}
        alreadyStagedIds={stagedIds}
        resolveBasketCode={findContainerCode}
        resolveProductLabel={productLabel}
        resolveGradeLabel={gradeLabel}
        resolveSizeLabel={sizeLabel}
        resolveZoneLabel={(b) => zoneLabel(findContainer(b)?.zone || b.zone)}
        emptyText="بچ واجد شرایطی در سردخانه موجود نیست."
        onConfirmBaskets={handleConfirmBatchSelection}
      />

      <StationFinalConfirmModal
        open={confirmModalOpen}
        onClose={() => setConfirmModalOpen(false)}
        size="lg"
        title="تأیید نهایی ورود به سورتینگ"
        subtitle="لطفاً لیست سبدها و تفکیک گرید و سایز را بررسی و تأیید نهایی کنید."
        summaryMetrics={[
          { label: 'تعداد سبد کل', value: `${faNumber(stagedItems.length)} سبد` },
          { label: 'وزن کل محموله', value: `${totalInputKg.toFixed(3)} kg`, tone: 'good' },
          { label: 'تعداد گرید کل', value: `${faNumber(entryGradeSummary.length)} گرید` },
        ]}
        gradeSummary={entryGradeSummary}
        warningText={
          allowMixedGrades || autoMixedActive
            ? 'این ورودی شامل گریدهای مخلوط (درهم / میکس) است.'
            : undefined
        }
        baskets={stagedItems}
        headerCols={['#', 'کد سبد', 'محصول / گرید / سایز', 'وضعیت وزن', 'وزن خالص']}
        gridTemplate={confirmListGrid}
        confirmLabel="تأیید و ثبت نهایی ورود به سورتینگ"
        busy={busy}
        onConfirm={lockEntry}
        renderBasketRow={(b, absIdx) => {
          const cCode = findContainerCode(b);
          const captured = capturedWeights[b.id];
          const wState = resolveSortingEntryConfirmWeightState(captured);
          const badge = entryWeightBadge(wState);
          const weightVal = Number(captured?.netWeightKg ?? b.weightKg ?? 0);
          return (
            <React.Fragment key={b.id}>
              <div className="space-y-1.5 border-t border-[#edf2ef] p-3.5 text-[14px] sm:hidden">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-[#edf2ef] px-2.5 py-0.5 text-[13px] font-bold tabular-nums">
                      {faNumber(absIdx + 1)}
                    </span>
                    <b className="font-mono text-[16px] font-extrabold text-[#17342d]" dir="ltr">{cCode}</b>
                  </div>
                  <b className="font-mono text-[19px] font-extrabold tabular-nums text-[#176b50]" dir="ltr">{weightVal.toFixed(3)} kg</b>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-1 text-[13px] text-[#425b52]">
                  <span>{productLabel(b.product)} · گرید {gradeLabel(b.grade)}{b.size ? ` · سایز ${sizeLabel(b.size)}` : ''}</span>
                  <span className={`rounded-full border px-2.5 py-0.5 text-[12px] font-bold ${badge.cls}`}>{badge.text}</span>
                </div>
              </div>
              <div
                className="hidden items-center gap-2 border-t border-[#edf2ef] px-4 py-3 text-[15px] sm:grid"
                style={{ gridTemplateColumns: confirmListGrid }}
              >
                <span className="text-center text-[15px] tabular-nums font-bold text-[#4d5f58]">{faNumber(absIdx + 1)}</span>
                <b className="justify-self-center text-center font-mono text-[16px] font-extrabold text-[#17342d]" dir="ltr">{cCode}</b>
                <span
                  className="truncate text-center text-[15px] font-bold text-[#425b52]"
                  title={`${productLabel(b.product)} · گرید ${gradeLabel(b.grade)}${b.size ? ` · سایز ${sizeLabel(b.size)}` : ''}`}
                >
                  {productLabel(b.product)} · گرید {gradeLabel(b.grade)}{b.size ? ` · سایز ${sizeLabel(b.size)}` : ''}
                </span>
                <span className={`justify-self-center whitespace-nowrap rounded-full border px-3 py-1 text-[13px] font-bold ${badge.cls}`}>
                  {badge.text}
                </span>
                <b className="justify-self-center text-center font-mono text-[19px] font-extrabold tabular-nums text-[#176b50]" dir="ltr">{weightVal.toFixed(3)} kg</b>
              </div>
            </React.Fragment>
          );
        }}
      />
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
  sessionId?: string;
}

interface ExitConfirmation {
  batchCode: string;
  productLabel: string;
  inputWeightKg: number;
  outputCount: number;
  outputTotalKg: number;
  lossKg: number;
  lossReason: string | null;
  at: string;
  baskets: Array<{ containerCode: string; gradeLabel: string; weightKg: number }>;
}

export function SortingExitStation({
  onRegisterStepBack,
}: {
  onRegisterStepBack?: (handler: (() => boolean) | null) => void;
} = {}) {
  const { api, sessionId: activeSessionId, ensureSession } = useAuth();
  const { weightKg, selectedScale, setActiveCode, captureMeasurement } = useLiveScale();
  const [inventory, setInventory] = useState<any[]>([]);
  const [containers, setContainers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [grades, setGrades] = useState<any[]>([]);
  const [sizes, setSizes] = useState<any[]>([]);
  const [selectedGroupKey, setSelectedGroupKey] = useState('');
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [activePicker, setActivePicker] = useState<null | 'grade' | 'size' | 'destination' | 'lossReason'>(null);
  const [inspectBasketsGroupKey, setInspectBasketsGroupKey] = useState('');
  const [exitBatchModalOpen, setExitBatchModalOpen] = useState(false);
  const [exitBasketsModalOpen, setExitBasketsModalOpen] = useState(false);
  const [outputs, setOutputs] = useState<RecordedSortOutput[]>([]);
  const [editingOutputId, setEditingOutputId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [lastScanFlash, setLastScanFlash] = useState<{ code: string; weightKg: number } | null>(null);
  const [draftGrade, setDraftGrade] = useState('');
  const [draftSize, setDraftSize] = useState('');
  const [draftDestination, setDraftDestination] = useState('FRESH_EXPORT');
  const [lossReason, setLossReason] = useState('');
  const [confirmation, setConfirmation] = useState<ExitConfirmation | null>(null);
  const [addingOutput, setAddingOutput] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const { notice, setNotice, clearNotice } = useNotice();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [inv, cont, prod, gr, sz] = await Promise.all([
        api.inventory(),
        api.containers(),
        api.masterData('products').catch(() => []),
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
      setProducts(prod);
      setGrades(gr);
      setSizes(sz);
      const groups = groupBasketsByBatch(eligible);
      setSelectedGroupKey((prev) => (groups.some((g) => g.groupKey === prev) ? prev : ''));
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
  const inspectedGroup = useMemo(
    () => batchGroups.find((g) => g.groupKey === (inspectBasketsGroupKey || selectedGroupKey)) || selectedGroup,
    [batchGroups, inspectBasketsGroupKey, selectedGroupKey, selectedGroup],
  );

  const selectBatchGroup = useCallback(
    (groupKey: string, advanceToStep2 = false, allowToggleOff = false) => {
      if (allowToggleOff && groupKey === selectedGroupKey) {
        setSelectedGroupKey('');
        setOutputs([]);
        setActiveCode('');
        setLossReason('');
        setNotice(null);
        return;
      }
      if (groupKey !== selectedGroupKey) {
        setSelectedGroupKey(groupKey);
        setOutputs([]);
        setActiveCode('');
        setLossReason('');
        setNotice(null);
      }
      if (advanceToStep2) setStep(2);
    },
    [selectedGroupKey, setActiveCode],
  );

  useEffect(() => {
    if (step !== 2) {
      setConfirmDeleteId(null);
      setEditingOutputId(null);
    }
  }, [step]);

  useEffect(() => {
    if (step !== 1 && step !== 4 && !selectedGroup) setStep(1);
  }, [step, selectedGroup]);

  useEffect(() => {
    if (step === 3 && outputs.length === 0) setStep(2);
  }, [step, outputs.length]);

  useEffect(() => {
    if (step === 4 && !confirmation) setStep(1);
  }, [step, confirmation]);

  useEffect(() => {
    if (!lastScanFlash) return;
    const t = setTimeout(() => setLastScanFlash(null), 1800);
    return () => clearTimeout(t);
  }, [lastScanFlash]);

  useEffect(() => {
    if (!onRegisterStepBack) return;
    onRegisterStepBack(() => {
      if (editingOutputId !== null) {
        setEditingOutputId(null);
        return true;
      }
      if (activePicker) {
        setActivePicker(null);
        return true;
      }
      if (exitBasketsModalOpen) {
        setExitBasketsModalOpen(false);
        setInspectBasketsGroupKey('');
        return true;
      }
      if (exitBatchModalOpen) {
        setExitBatchModalOpen(false);
        return true;
      }
      if (step === 4) {
        setConfirmation(null);
        setStep(1);
        return true;
      }
      if (step === 3) {
        setStep(2);
        return true;
      }
      if (step === 2) {
        setStep(1);
        return true;
      }
      return false;
    });
    return () => onRegisterStepBack(null);
  }, [onRegisterStepBack, editingOutputId, activePicker, exitBasketsModalOpen, exitBatchModalOpen, step]);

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

  useEffect(() => {
    return () => setActiveCode('');
  }, [setActiveCode]);

  const addOutputByScannedCode = useCallback(
    async (rawCode: string) => {
      if (!selectedGroup || addingOutput || busy) return;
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
        } else if (!['BASKET', 'CRATE'].includes(anyMatch.type)) {
          setNotice({ tone: 'error', text: `ظرف ${code} از نوع سبد/جعبه نیست؛ ظرف یک‌بارمصرف یا سینی برای خروج سورتینگ مجاز نیست.` });
        } else if (anyMatch.locked) {
          setNotice({ tone: 'error', text: `سبد ${code} قفل است و قابل استفاده نیست.` });
        } else {
          setNotice({ tone: 'error', text: `سبد ${code} خالی و آزاد نیست.` });
        }
        return;
      }
      if (!draftGrade || !draftSize || !draftDestination) {
        setNotice({ tone: 'error', text: 'گرید، سایز و مقصد نهایی خروجی را انتخاب کنید.' });
        return;
      }
      if (!selectedScale) {
        setNotice({ tone: 'error', text: 'ترازوی فعال در رجیستری دستگاه‌ها تعریف نشده است.' });
        return;
      }
      const liveGrossKg = Number(weightKg) || 0;
      const tareKg = Number(match.tareWeightKg || 0);
      const netKg = computeNetWeightKg(liveGrossKg, tareKg, match.singleUse);
      if (!(liveGrossKg > 0) || !(netKg > 0)) {
        setNotice({
          tone: 'error',
          text: 'ابتدا سبد پر را روی باسکول بگذارید (وزن خالص خوانده‌شده باید بیشتر از صفر باشد) و سپس QR سبد را اسکن کنید.',
        });
        return;
      }
      if (match.capacityKg && netKg > Number(match.capacityKg)) {
        setNotice({
          tone: 'error',
          text: `وزن خالص (${faKg(netKg)} kg) از ظرفیت سبد (${faKg(match.capacityKg)} kg) بیشتر است.`,
        });
        return;
      }
      if (Number((outputTotalKg + netKg - inputWeightKg).toFixed(3)) > 0) {
        setNotice({
          tone: 'error',
          text: `افزایش وزن غیرمجاز: با افزودن ${faKg(netKg)} kg مجموع خروجی از وزن ورودی بچ (${faKg(inputWeightKg)} kg) بیشتر می‌شود.`,
        });
        return;
      }

      setAddingOutput(true);
      setNotice(null);
      try {
        const m = await captureMeasurement({
          purpose: 'SORTING_OUTPUT',
          rawReadingKg: liveGrossKg,
          containerId: match.id,
        });
        setActiveCode(match.code);
        setOutputs((prev) => [
          ...prev,
          {
            id: Date.now(),
            containerId: match.id,
            containerCode: match.code,
            grade: draftGrade,
            size: draftSize,
            destination: draftDestination,
            weightKg: netKg,
            grossWeightKg: liveGrossKg,
            tareWeightKg: tareKg,
            measurementId: m.id,
            sessionId: (m as { sessionId?: string }).sessionId || activeSessionId || undefined,
          },
        ]);
        setConfirmDeleteId(null);
        setLastScanFlash({ code: match.code, weightKg: netKg });
        setConfirmation(null);
      } catch (err) {
        setNotice({ tone: 'error', text: translateOperationalError(err) });
      } finally {
        setAddingOutput(false);
      }
    },
    [
      selectedGroup,
      addingOutput,
      busy,
      emptyContainers,
      containers,
      inputContainerIds,
      outputs,
      draftGrade,
      draftSize,
      draftDestination,
      selectedScale,
      weightKg,
      outputTotalKg,
      inputWeightKg,
      captureMeasurement,
      setActiveCode,
      activeSessionId,
    ],
  );

  useEffect(() => {
    if (step !== 2 || !selectedGroup || activePicker || editingOutputId !== null || exitBatchModalOpen || exitBasketsModalOpen || busy || addingOutput) return;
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
          void addOutputByScannedCode(code);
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
  }, [step, selectedGroup, activePicker, exitBatchModalOpen, exitBasketsModalOpen, busy, addingOutput, addOutputByScannedCode]);

  const canSubmit =
    Boolean(selectedGroup) &&
    outputs.length > 0 &&
    overWeightKg <= 0 &&
    !(lossKg > 0 && !lossReason) &&
    !busy &&
    !addingOutput;

  const executeSortSubmit = async () => {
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
      const staleOutputs = outputs.filter((o) => !o.sessionId || o.sessionId !== sessionId);
      if (staleOutputs.length) {
        setOutputs((prev) => prev.filter((o) => o.sessionId && o.sessionId === sessionId));
        setNotice({
          tone: 'warn',
          text: 'وزن ثبت‌شده برای برخی سبدهای خروجی مربوط به نشست قبلی بود و حذف شد. لطفاً آن سبدها را دوباره وزن‌کشی کنید.',
        });
        return;
      }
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
        productLabel: productLabel(selectedGroup.product),
        inputWeightKg,
        outputCount: outputs.length,
        outputTotalKg,
        lossKg,
        lossReason: lossKg > 0 ? lossReason : null,
        at: new Date().toLocaleTimeString('fa-IR-u-nu-latn', { hour: '2-digit', minute: '2-digit' }),
        baskets: outputs.map((o) => ({
          containerCode: o.containerCode,
          gradeLabel: gradeLabel(o.grade),
          weightKg: o.weightKg,
        })),
      });
      setOutputs([]);
      setActiveCode('');
      setLossReason('');
      setSelectedGroupKey('');
      setStep(4);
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
  const productLabel = useCallback(
    (code: string) => cleanMasterLabel(code, products),
    [products],
  );
  const gradeLabel = useCallback(
    (code: string) => cleanMasterLabel(code, grades),
    [grades],
  );
  const sizeLabel = useCallback(
    (code: string) => cleanMasterLabel(code, sizes),
    [sizes],
  );

  const outputGradeSummary = useMemo(
    () =>
      summarizeBasketsByGradeAndSize(
        outputs,
        (o) => o.grade,
        (o) => o.size,
        (o) => o.weightKg,
      ).map((g) => ({
        ...g,
        gradeLabel: g.size ? `${gradeLabel(g.grade)} · سایز ${sizeLabel(g.size)}` : gradeLabel(g.grade),
      })),
    [outputs, gradeLabel, sizeLabel],
  );

  const batchSelectGrid = '36px 1fr 1.35fr 0.85fr 222px';
  const outputListGrid = '32px 116px 1.35fr 1fr 90px 76px';
  const newestOutputId = outputs.length > 0 ? outputs[outputs.length - 1].id : null;
  const editingOutput = editingOutputId !== null ? outputs.find((r) => r.id === editingOutputId) || null : null;

  const destChipCls = (dest: string) => {
    if (dest === 'WASTE') return 'bg-[#fdecec] text-[#a62b2b] border border-[#f4c6c6]';
    if (dest === 'QC') return 'bg-[#fff1cf] text-[#8a4b08] border border-[#efd395]';
    return 'bg-[#eef3f1] text-[#385047]';
  };

  const renderChevronIcon = (className: string) => (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );

  const formatSignedKg = (val: number) => {
    if (Math.abs(val) < 0.0005) return '0.000 kg';
    return `${val > 0 ? '+' : '-'}${Math.abs(val).toFixed(3)} kg`;
  };

  const renderBalanceCards = (compact = false) => {
    const diffKg = Number((outputTotalKg - inputWeightKg).toFixed(3));
    const isOver = overWeightKg > 0;
    const isLoss = lossKg > 0 && !isOver;
    const diffCardCls = isOver
      ? 'border-[#e08b8b] border-t-[#c92a2a] bg-[#fef2f2]'
      : isLoss
        ? 'border-[#e8cc84] border-t-[#d98a18] bg-[#fffdf7]'
        : 'border-[#a7d8c0] border-t-[#176b50] bg-[#f4fcf8]';
    const diffValCls = isOver ? 'text-[#b42318]' : isLoss ? 'text-[#9a5409]' : 'text-[#0e6242]';
    const diffBadge = isOver ? (
      <span className="rounded-full bg-[#fde0e0] px-1.5 py-0.5 text-[12px] font-extrabold leading-none text-[#b42318]">
        اضافه‌وزن
      </span>
    ) : isLoss ? (
      <span className="rounded-full bg-[#faeccb] px-1.5 py-0.5 text-[12px] font-bold leading-none text-[#8a4b08]">
        افت
      </span>
    ) : (
      <span className="rounded-full bg-[#d3f2e3] px-1.5 py-0.5 text-[12px] font-bold leading-none text-[#0e6242]">
        تراز
      </span>
    );

    if (compact) {
      const showWaiting = outputs.length === 0 && !isOver;
      const compactDiffCard = isOver
        ? 'border-[#e8c6c6] border-t-[#dfa0a0] bg-[#fdf7f7]'
        : isLoss
          ? 'border-[#eee5d3] border-t-[#e9cf9c] bg-[#fdfbf6]'
          : 'border-[#ddeae4] border-t-[#a9d5c2] bg-[#f8fbf9]';
      const compactDiffLabel = isOver ? 'text-[#a35b5b]' : isLoss ? 'text-[#a78044]' : 'text-[#548371]';
      const compactDiffVal = isOver ? 'text-[#a84444]' : isLoss ? 'text-[#ad7d35]' : 'text-[#3d8469]';
      return (
        <div className="terminal-sorting-balance grid grid-cols-3 gap-1.5">
          <div className="flex h-[28px] items-center justify-between gap-1 rounded-lg border border-[#e3e8e6] border-t-2 border-t-[#becac5] bg-[#fafbfa] px-2.5">
            <span className="text-[11px] font-bold text-[#6b7b75]">ورودی بچ</span>
            <b className="font-mono text-[12px] font-extrabold text-[#475d56] tabular-nums" dir="ltr">
              {inputWeightKg.toFixed(3)} kg
            </b>
          </div>
          <div className="flex h-[28px] items-center justify-between gap-1 rounded-lg border border-[#ddeae4] border-t-2 border-t-[#a9d5c2] bg-[#f8fbf9] px-2.5">
            <span className="text-[11px] font-bold text-[#548371]">خروجی ثبت‌شده</span>
            <b className="font-mono text-[12px] font-extrabold text-[#3d8469] tabular-nums" dir="ltr">
              {outputTotalKg.toFixed(3)} kg
            </b>
          </div>
          {showWaiting ? (
            <div className="flex h-[28px] items-center justify-between gap-1 rounded-lg border border-[#e3e8e6] border-t-2 border-t-[#becac5] bg-[#fafbfa] px-2.5 transition">
              <div className="flex min-w-0 items-center gap-1">
                <span className="truncate text-[11px] font-bold text-[#6b7b75]">باقیمانده</span>
                <span className="rounded-full bg-[#eef2f0] px-1.5 py-0.5 text-[10px] font-bold leading-none text-[#5d6f68]">
                  در انتظار
                </span>
              </div>
              <b className="whitespace-nowrap font-mono text-[12px] font-extrabold text-[#475d56] tabular-nums" dir="ltr">
                {inputWeightKg.toFixed(3)} kg
              </b>
            </div>
          ) : (
            <div className={`flex h-[28px] items-center justify-between gap-1 rounded-lg border border-t-2 px-2.5 transition ${compactDiffCard}`}>
              <div className="flex min-w-0 items-center gap-1">
                <span className={`truncate text-[11px] font-bold ${compactDiffLabel}`}>میزان اختلاف</span>
                {diffBadge}
              </div>
              <b className={`whitespace-nowrap font-mono text-[12px] font-extrabold tabular-nums ${compactDiffVal}`} dir="ltr">
                {formatSignedKg(diffKg)}
              </b>
            </div>
          )}
        </div>
      );
    }

    return (
      <div className="terminal-sorting-balance grid grid-cols-3 gap-2">
        <div className="rounded-xl border border-[#d1e0da] border-t-[3px] border-t-[#174237] bg-white px-3 py-1.5 text-center shadow-sm">
          <div className="text-[12px] font-bold text-[#4e6059]">وزن ورودی بچ</div>
          <b className="block font-mono text-[18px] font-extrabold leading-tight text-[#17342d] tabular-nums" dir="ltr">
            {inputWeightKg.toFixed(3)} kg
          </b>
        </div>
        <div className="rounded-xl border border-[#c0dfd0] border-t-[3px] border-t-[#176b50] bg-white px-3 py-1.5 text-center shadow-sm">
          <div className="text-[12px] font-bold text-[#2b5e4c]">خروجی ثبت‌شده</div>
          <b className="block font-mono text-[18px] font-extrabold leading-tight text-[#176b50] tabular-nums" dir="ltr">
            {outputTotalKg.toFixed(3)} kg
          </b>
        </div>
        <div className={`rounded-xl border border-t-[3px] px-3 py-1.5 text-center shadow-sm transition ${diffCardCls}`}>
          <div className="flex items-center justify-center gap-1.5">
            <span className={`text-[12px] font-bold ${diffValCls}`}>میزان اختلاف</span>
            {diffBadge}
          </div>
          <b className={`block font-mono text-[18px] font-extrabold leading-tight tabular-nums ${diffValCls}`} dir="ltr">
            {formatSignedKg(diffKg)}
          </b>
        </div>
      </div>
    );
  };

  const renderBatchInfoCard = (group: SortingBatchGroup, badgeLabel: string, compact = false) => (
    <div
      className={`flex min-w-0 flex-1 items-center gap-2 rounded-lg border ${
        compact
          ? 'h-[28px] border-[#e1e7e4] border-r-2 border-r-[#b0d4c5] bg-[#fafbfa] px-2.5'
          : 'rounded-xl border-[#cfe0d9] border-r-[4px] border-r-[#176b50] bg-white px-3 py-1.5 shadow-sm'
      }`}
    >
      <span
        className={`shrink-0 rounded-full px-2 py-0.5 font-extrabold leading-none ${
          compact
            ? 'border border-[#d7e9e0] bg-[#eaf4ef] text-[10px] text-[#427d66]'
            : 'rounded-lg bg-[#0f382f] text-[12px] text-[#f2d06b]'
        }`}
      >
        {badgeLabel}
      </span>
      <b
        className={`shrink-0 font-mono font-extrabold ${
          compact ? 'text-[12px] text-[#3d544d]' : 'text-[15px] text-[#17342d]'
        }`}
        dir="ltr"
      >
        {group.code}
      </b>
      <span
        className={`shrink-0 rounded-md px-2 py-0.5 font-bold leading-none ${
          compact ? 'bg-[#eaf5ef] text-[11px] text-[#3f7a62]' : 'bg-[#e8f5ee] text-[12px] text-[#176b50]'
        }`}
      >
        {productLabel(group.product)}
      </span>
      <span className={`truncate font-bold ${compact ? 'text-[11px] text-[#6c7d77]' : 'text-[12px] text-[#4e6059]'}`}>
        {faNumber(group.baskets.length)} سبد ·{' '}
        <span className={`font-mono tabular-nums ${compact ? 'text-[#427d66]' : 'text-[#176b50]'}`} dir="ltr">
          {group.totalWeightKg.toFixed(3)} kg
        </span>
      </span>
    </div>
  );

  const renderOutputRow = (row: RecordedSortOutput, absIdx: number, dense: boolean) => {
    const isNewest = newestOutputId === row.id;
    const armedForDelete = confirmDeleteId === row.id;
    const removeRow = () => {
      setOutputs((prev) => prev.filter((r) => r.id !== row.id));
      setConfirmDeleteId(null);
      if (editingOutputId === row.id) setEditingOutputId(null);
    };
    return (
      <React.Fragment key={row.id}>
        <div
          className={`space-y-2 border-t border-[#edf2ef] text-[13px] sm:hidden ${
            dense ? 'p-2' : 'p-3'
          } ${isNewest ? 'bg-[#f2fbf6]' : 'bg-white'}`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-md bg-[#edf2ef] px-2 py-0.5 text-[12px] font-bold tabular-nums">
                {faNumber(absIdx + 1)}
              </span>
              <b className="font-mono text-[#17342d]" dir="ltr">{row.containerCode}</b>
              {isNewest && (
                <span className="rounded-full bg-[#176b50] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                  جدید
                </span>
              )}
            </div>
            <b className="font-mono text-[#176b50] tabular-nums" dir="ltr">{row.weightKg.toFixed(3)} kg</b>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#425b52]">
            <span className="flex flex-wrap items-center gap-1.5">
              <span className="rounded bg-[#dff3e9] px-1.5 py-0.5 text-[11px] font-bold text-[#0e6242]">گرید {gradeLabel(row.grade)}</span>
              {row.size && <span className="rounded bg-[#fff1cf] px-1.5 py-0.5 text-[11px] font-bold text-[#8a4b08]">سایز {sizeLabel(row.size)}</span>}
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${destChipCls(row.destination)}`}>
                {destinationLabel(row.destination)}
              </span>
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label={`ویرایش خروجی ${row.containerCode}`}
                onClick={() => {
                  setConfirmDeleteId(null);
                  setEditingOutputId(row.id);
                }}
                className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-lg border border-[#cbd9d3] bg-white text-[#174237]"
              >
                <EditIcon size={14} />
              </button>
              {armedForDelete ? (
                <button
                  type="button"
                  onClick={removeRow}
                  className="inline-flex min-h-[32px] items-center justify-center rounded-lg border border-[#9b2222] bg-[#b62d2d] px-2.5 text-[11px] font-extrabold text-white"
                >
                  تأیید حذف
                </button>
              ) : (
                <button
                  type="button"
                  aria-label={`حذف خروجی ${row.containerCode}`}
                  onClick={() => setConfirmDeleteId(row.id)}
                  className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-lg border border-[#efc4c4] bg-white text-[#a62b2b]"
                >
                  <TrashIcon size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
        <div
          className={`hidden items-center gap-x-2 border-t border-[#edf2ef] px-2.5 sm:grid ${
            dense ? 'h-[35px] text-[12px]' : 'py-1.5 text-[13px]'
          } ${isNewest ? 'bg-[#f2fbf6]' : 'bg-white'}`}
          style={{ gridTemplateColumns: outputListGrid }}
        >
          <span className="text-center font-bold text-[#4d5f58] tabular-nums">{faNumber(absIdx + 1)}</span>
          <div className="flex min-w-0 items-center justify-center gap-1" dir="ltr">
            <b className="truncate font-mono text-[#17342d]">{row.containerCode}</b>
            {isNewest && (
              <span className="shrink-0 rounded-full bg-[#176b50] px-1.5 py-0.5 text-[9.5px] font-extrabold leading-none text-white">
                جدید
              </span>
            )}
          </div>
          <span className="flex min-w-0 items-center justify-center gap-1 overflow-hidden font-bold">
            <span className="shrink-0 rounded bg-[#dff3e9] px-1.5 py-0.5 text-[11px] text-[#0e6242]">گرید {gradeLabel(row.grade)}</span>
            {row.size && <span className="shrink-0 rounded bg-[#fff1cf] px-1.5 py-0.5 text-[11px] text-[#8a4b08]">سایز {sizeLabel(row.size)}</span>}
          </span>
          <span className={`justify-self-center truncate rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${destChipCls(row.destination)}`}>
            {destinationLabel(row.destination)}
          </span>
          <b className="truncate text-center font-mono font-extrabold text-[#176b50] tabular-nums" dir="ltr">
            {row.weightKg.toFixed(3)} kg
          </b>
          <div className="flex items-center justify-center gap-1">
            <button
              type="button"
              title="ویرایش گرید/سایز/مقصد"
              aria-label={`ویرایش خروجی ${row.containerCode}`}
              onClick={() => {
                setConfirmDeleteId(null);
                setEditingOutputId(row.id);
              }}
              className={
                dense
                  ? 'inline-flex h-[25px] w-[26px] items-center justify-center rounded-md border border-[#cbd9d3] bg-white text-[#174237] hover:bg-[#eef6f2]'
                  : 'inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#cbd9d3] bg-white text-[#174237] hover:bg-[#eef6f2]'
              }
            >
              <EditIcon size={13} />
            </button>
            {armedForDelete ? (
              <button
                type="button"
                onClick={removeRow}
                className={
                  dense
                    ? 'inline-flex h-[25px] items-center justify-center rounded-md border border-[#9b2222] bg-[#b62d2d] px-1.5 text-[10px] font-extrabold text-white'
                    : 'inline-flex h-7 items-center justify-center rounded-md border border-[#9b2222] bg-[#b62d2d] px-2 text-[11px] font-extrabold text-white'
                }
              >
                تأیید
              </button>
            ) : (
              <button
                type="button"
                title="حذف"
                aria-label={`حذف خروجی ${row.containerCode}`}
                onClick={() => setConfirmDeleteId(row.id)}
                className={
                  dense
                    ? 'inline-flex h-[25px] w-[26px] items-center justify-center rounded-md border border-[#efc4c4] bg-white text-[#a62b2b] hover:bg-[#fef2f2]'
                    : 'inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#efc4c4] bg-white text-[#a62b2b] hover:bg-[#fef2f2]'
                }
              >
                <TrashIcon size={13} />
              </button>
            )}
          </div>
        </div>
      </React.Fragment>
    );
  };

  const selectedGradeLabel = draftGrade ? gradeLabel(draftGrade) : 'انتخاب گرید';
  const selectedSizeLabel = draftSize ? sizeLabel(draftSize) : 'انتخاب سایز';
  const selectedDestLabel = destinationLabel(draftDestination) || 'انتخاب مقصد';
  const selectedLossLabel = lossReason ? lossReasonLabel(lossReason) : '';
  const lossNeedsAmber = !selectedLossLabel;

  const pickerConfig =
    activePicker === 'grade'
      ? {
          title: 'انتخاب گرید خروجی',
          options: productGrades.map((g: any) => ({ value: g.code, label: g.name || cleanMasterLabel(g.code) })),
          selectedValue: draftGrade,
          onSelect: (val: string) => setDraftGrade(val),
        }
      : activePicker === 'size'
        ? {
            title: 'انتخاب سایز خروجی',
            options: productSizes.map((s: any) => ({ value: s.code, label: s.name || cleanMasterLabel(s.code) })),
            selectedValue: draftSize,
            onSelect: (val: string) => setDraftSize(val),
          }
        : activePicker === 'destination'
          ? {
              title: 'انتخاب مقصد نهایی',
              options: SORTING_DESTINATIONS.map(([value, label]) => ({ value, label })),
              selectedValue: draftDestination,
              onSelect: (val: string) => setDraftDestination(val),
            }
          : activePicker === 'lossReason'
            ? {
                title: 'انتخاب علت افت وزن',
                options: SORT_LOSS_REASONS.map(([value, label]) => ({ value, label })),
                selectedValue: lossReason,
                onSelect: (val: string) => setLossReason(val),
              }
            : null;

  return (
    <div className="terminal-sorting-exit-v5 mx-auto max-w-[1180px] space-y-2 p-2" dir="rtl">
      {notice && <NoticeBanner key={notice.id} tone={notice.tone} onClose={clearNotice}>{notice.text}</NoticeBanner>}

      {step === 4 && confirmation ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-[#d1e0da] bg-white p-3.5 shadow-sm">
          <div className="flex items-center justify-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#176b50] text-[22px] font-bold text-white shadow-sm">
              ✓
            </div>
            <div className="text-right">
              <h2 className="text-[19px] font-extrabold leading-tight text-[#18302a]">
                خروج از سورتینگ کامل شد
              </h2>
              <p className="mt-0.5 text-[12px] text-[#4e6059]">
                {confirmation.productLabel} · خروجی سبدها در سیستم ثبت و بچ ورودی بسته شد.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-[12px] sm:grid-cols-3">
            <div className="rounded-xl bg-[#f1f6f3] px-3 py-2 text-center">
              <span className="text-[#4e6059]">کد بچ ورودی: </span>
              <b className="font-mono text-[#18302a]" dir="ltr">{confirmation.batchCode}</b>
            </div>
            <div className="rounded-xl bg-[#f1f6f3] px-3 py-2 text-center">
              <span className="text-[#4e6059]">تعداد سبد خروجی: </span>
              <b className="text-[#18302a]">{faNumber(confirmation.outputCount)} سبد</b>
            </div>
            <div className="rounded-xl bg-[#f1f6f3] px-3 py-2 text-center">
              <span className="text-[#4e6059]">زمان ثبت: </span>
              <b className="text-[#18302a]">{confirmation.at}</b>
            </div>
            <div className="rounded-xl bg-[#f1f6f3] px-3 py-2 text-center">
              <span className="text-[#4e6059]">وزن ورودی: </span>
              <b className="font-mono text-[#18302a] tabular-nums" dir="ltr">{confirmation.inputWeightKg.toFixed(3)} kg</b>
            </div>
            <div className="rounded-xl bg-[#f1f6f3] px-3 py-2 text-center">
              <span className="text-[#4e6059]">وزن خروجی ثبت‌شده: </span>
              <b className="font-mono text-[#176b50] tabular-nums" dir="ltr">{confirmation.outputTotalKg.toFixed(3)} kg</b>
            </div>
            <div className="rounded-xl bg-[#f1f6f3] px-3 py-2 text-center">
              <span className="text-[#4e6059]">اختلاف / علت افت: </span>
              {confirmation.lossKg > 0 ? (
                <b className="text-[#9a5409]">
                  <span className="font-mono tabular-nums" dir="ltr">-{confirmation.lossKg.toFixed(3)} kg</span>
                  {confirmation.lossReason ? ` · ${lossReasonLabel(confirmation.lossReason)}` : ''}
                </b>
              ) : (
                <b className="text-[#0e6242]">
                  <span className="font-mono tabular-nums" dir="ltr">0.000 kg</span> · تراز دقیق
                </b>
              )}
            </div>
          </div>

          {confirmation.baskets.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-right">
              <span className="py-0.5 text-[12px] font-extrabold text-[#4e6059]">سبدهای خروجی:</span>
              {confirmation.baskets.slice(0, 6).map((b, idx) => (
                <span
                  key={`${b.containerCode}-${idx}`}
                  className="rounded-full border border-[#d4e6de] bg-[#eef5f1] px-2.5 py-0.5 text-[12px] text-[#17342d]"
                >
                  <b className="font-mono" dir="ltr">{b.containerCode}</b> · {b.gradeLabel} ·{' '}
                  <span className="font-mono font-bold text-[#176b50] tabular-nums" dir="ltr">{b.weightKg.toFixed(3)} kg</span>
                </span>
              ))}
              {confirmation.baskets.length > 6 && (
                <span className="rounded-full bg-[#dcebe4] px-2.5 py-0.5 text-[12px] font-extrabold text-[#174237]">
                  +{faNumber(confirmation.baskets.length - 6)} سبد دیگر
                </span>
              )}
            </div>
          )}

          <div className="flex justify-center pt-1">
            <ActionButton
              onClick={() => {
                setConfirmation(null);
                setStep(1);
              }}
              className="h-10 min-h-[40px] px-7 text-[13px]"
            >
              خروج بچ جدید از سورتینگ
            </ActionButton>
          </div>
        </div>
      ) : loading && !batchGroups.length ? (
        <div aria-busy="true" className="rounded-xl border border-[#d8e4df] bg-white px-4 py-6 text-center text-[14px] font-bold text-[#4d5f58] shadow-sm">
          در حال دریافت موجودی سورتینگ...
        </div>
      ) : !batchGroups.length ? (
        <EmptyState>ورود به سورتینگ ثبت نشده است؛ اول از «ورود به سورتینگ» سبدها را وارد کنید.</EmptyState>
      ) : step === 1 ? (
        <div className="space-y-2.5">
          <InlinePagedBasketList
            title="انتخاب بچ ورودی سورتینگ"
            subtitle={`(${faNumber(batchGroups.length)} بچ آماده)`}
            items={batchGroups}
            pageSize={4}
            newestFirst={false}
            density="v5-batch"
            headerCols={['#', 'کد بچ', 'محصول / گرید / سایز', 'سبد / وزن', 'عملیات']}
            gridTemplate={batchSelectGrid}
            emptyText="بچی در سورتینگ موجود نیست."
            renderRow={(g, absIdx) => {
              const isSelected = g.groupKey === selectedGroupKey;
              const gradesText = g.grades.map((code) => gradeLabel(code)).join('، ');
              const sizesText = (g.sizes || []).map((code) => sizeLabel(code)).filter(Boolean).join('، ');
              const detailText = `${productLabel(g.product)} · ${gradesText || '—'}${sizesText ? ` · سایز ${sizesText}` : ''}`;
              return (
                <React.Fragment key={g.groupKey}>
                  <div className={`space-y-2 border-t border-[#edf2ef] p-3 text-[13px] sm:hidden ${isSelected ? 'bg-[#e9f7f0]' : 'bg-white'}`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-[#edf2ef] px-2 py-0.5 text-[12px] font-bold tabular-nums">
                          {faNumber(absIdx + 1)}
                        </span>
                        <b className="font-mono text-[#17342d]" dir="ltr">{g.code}</b>
                      </div>
                      <b className="font-mono text-[#176b50] tabular-nums" dir="ltr">{g.totalWeightKg.toFixed(3)} kg</b>
                    </div>
                    <div className="text-[12px] text-[#425b52]">
                      {detailText} · {faNumber(g.baskets.length)} سبد
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setInspectBasketsGroupKey(g.groupKey);
                          setExitBasketsModalOpen(true);
                        }}
                        className="min-h-[36px] flex-1 rounded-lg border border-[#cbd9d3] bg-white px-2.5 text-[12px] font-bold text-[#174237]"
                      >
                        مشاهده سبدها
                      </button>
                      <button
                        type="button"
                        onClick={() => selectBatchGroup(g.groupKey, false, true)}
                        className={`min-h-[36px] flex-1 rounded-lg border px-2.5 text-[12px] font-bold ${
                          isSelected
                            ? 'border-[#176b50] bg-[#176b50] text-white'
                            : 'border-[#176b50] bg-white text-[#176b50]'
                        }`}
                      >
                        {isSelected ? '✓ انتخاب شد' : 'انتخاب'}
                      </button>
                    </div>
                  </div>
                  <div
                    className={`hidden items-center border-t border-[#edf2ef] px-2.5 py-1.5 text-[12px] sm:grid ${
                      isSelected ? 'bg-[#e9f7f0]' : 'bg-white'
                    }`}
                    style={{ gridTemplateColumns: batchSelectGrid }}
                  >
                    <span className="text-center font-bold text-[#4d5f58] tabular-nums">{faNumber(absIdx + 1)}</span>
                    <b className="justify-self-center text-center font-mono text-[13px] font-extrabold text-[#17342d]" dir="ltr">
                      {g.code}
                    </b>
                    <span className="truncate text-center font-semibold text-[#425b52]" title={detailText}>
                      {detailText}
                    </span>
                    <div className="flex flex-col items-center leading-tight">
                      <span className="text-[12px] text-[#4e6059]">{faNumber(g.baskets.length)} سبد</span>
                      <b className="font-mono text-[12px] font-extrabold text-[#176b50] tabular-nums" dir="ltr">
                        {g.totalWeightKg.toFixed(3)} kg
                      </b>
                    </div>
                    <div className="flex items-center justify-center gap-1.5 px-1">
                      <button
                        type="button"
                        onClick={() => {
                          setInspectBasketsGroupKey(g.groupKey);
                          setExitBasketsModalOpen(true);
                        }}
                        className="!min-h-[32px] h-8 w-[104px] shrink-0 whitespace-nowrap rounded-lg border border-[#cbd9d3] bg-white px-2 text-[12px] font-bold text-[#174237] hover:bg-[#f4f8f6]"
                      >
                        مشاهده سبدها
                      </button>
                      <button
                        type="button"
                        onClick={() => selectBatchGroup(g.groupKey, false, true)}
                        className={`!min-h-[32px] h-8 w-[96px] shrink-0 whitespace-nowrap rounded-lg border px-2 text-[12px] font-extrabold transition ${
                          isSelected
                            ? 'border-[#176b50] bg-[#176b50] text-white'
                            : 'border-[#176b50] bg-white text-[#176b50] hover:bg-[#eff8f5]'
                        }`}
                      >
                        {isSelected ? '✓ انتخاب شد' : 'انتخاب'}
                      </button>
                    </div>
                  </div>
                </React.Fragment>
              );
            }}
          />

          <div className="flex items-stretch gap-2">
            {selectedGroup ? (
              renderBatchInfoCard(selectedGroup, 'بچ منتخب')
            ) : (
              <div className="flex min-h-[44px] flex-1 items-center rounded-xl border border-dashed border-[#c7dcd3] bg-white px-3 text-[12px] font-bold text-[#5d736b] shadow-sm">
                هیچ بچی انتخاب نشده است — یکی از ردیف‌های بالا را انتخاب کنید.
              </div>
            )}
            <button
              type="button"
              disabled={!selectedGroup}
              onClick={() => setStep(2)}
              className="h-[44px] shrink-0 rounded-xl bg-[#176b50] px-5 text-[13px] font-extrabold text-white shadow-sm transition hover:bg-[#125640] disabled:cursor-not-allowed disabled:opacity-40"
            >
              ادامه و توزین خروجی ←
            </button>
          </div>
        </div>
      ) : step === 2 && selectedGroup ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-col gap-1 rounded-xl border border-[#dce2df] bg-[#f2f4f3] p-1 sm:p-1.5">
            {renderBalanceCards(true)}

            <div className="flex flex-wrap items-stretch gap-1.5 sm:flex-nowrap">
              {renderBatchInfoCard(selectedGroup, 'بچ ورودی', true)}
              <button
                type="button"
                onClick={() => {
                  setInspectBasketsGroupKey(selectedGroupKey);
                  setExitBasketsModalOpen(true);
                }}
                className="h-[28px] shrink-0 rounded-lg border border-[#dfe5e2] bg-[#fafbfa] px-2.5 text-[11px] font-extrabold text-[#556a62] hover:bg-white"
              >
                لیست سبدهای بچ ({faNumber(selectedGroup.baskets.length)})
              </button>
              <button
                type="button"
                onClick={() => setExitBatchModalOpen(true)}
                className="h-[28px] shrink-0 rounded-lg border border-[#d7e7df] bg-[#f3f9f6] px-2.5 text-[11px] font-extrabold text-[#427f67] hover:bg-[#e7f5ee]"
              >
                تغییر بچ
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-[#8fb2a4] bg-white shadow-sm">
            <div className="grid grid-cols-2 gap-1.5 border-b border-[#b2ccc1] bg-[#eef4f1] p-2 sm:grid-cols-[0.75fr_0.75fr_1.15fr_1.45fr]">
              <button
                type="button"
                aria-label="گرید خروجی"
                onClick={() => setActivePicker('grade')}
                className={`flex min-w-0 w-full flex-col items-start justify-center rounded-lg border-2 px-2.5 py-1 text-right transition ${
                  !draftGrade
                    ? 'border-[#d45757] bg-[#feeaea]'
                    : 'border-[#338f6b] bg-[#d8f1e4] hover:border-[#176b50] hover:bg-[#c5e9d6]'
                }`}
              >
                <span className="inline-flex items-center gap-1 text-[11px] font-bold leading-tight text-[#0d3c2d]">
                  <span>گرید خروجی</span>
                  <span className="rounded bg-[#176b50] px-1.5 py-px text-[10px] font-extrabold text-white">کیفیت</span>
                </span>
                <span className={`mt-0.5 flex w-full items-center justify-between gap-1 text-[13px] font-extrabold ${!draftGrade ? 'text-[#a32828]' : 'text-[#0a2b20]'}`}>
                  <span className="truncate">{selectedGradeLabel}</span>
                  {renderChevronIcon('text-[#0f5a40]')}
                </span>
              </button>
              <button
                type="button"
                aria-label="سایز خروجی"
                onClick={() => setActivePicker('size')}
                className={`flex min-w-0 w-full flex-col items-start justify-center rounded-lg border-2 px-2.5 py-1 text-right transition ${
                  !draftSize
                    ? 'border-[#d45757] bg-[#feeaea]'
                    : 'border-[#c48621] bg-[#fcedc4] hover:border-[#8a4b08] hover:bg-[#fae2a0]'
                }`}
              >
                <span className="inline-flex items-center gap-1 text-[11px] font-bold leading-tight text-[#522c03]">
                  <span>سایز خروجی</span>
                  <span className="rounded bg-[#a6600b] px-1.5 py-px text-[10px] font-extrabold text-white">ابعاد</span>
                </span>
                <span className={`mt-0.5 flex w-full items-center justify-between gap-1 text-[13px] font-extrabold ${!draftSize ? 'text-[#a32828]' : 'text-[#3c2002]'}`}>
                  <span className="truncate">{selectedSizeLabel}</span>
                  {renderChevronIcon('text-[#7d4306]')}
                </span>
              </button>
              <button
                type="button"
                aria-label="مقصد نهایی"
                onClick={() => setActivePicker('destination')}
                className="flex min-w-0 w-full flex-col items-start justify-center rounded-lg border-2 border-[#5b8274] bg-white px-2.5 py-1 text-right transition hover:border-[#176b50] hover:bg-[#e6f3ec]"
              >
                <span className="text-[11px] font-bold leading-tight text-[#25443a]">مقصد نهایی</span>
                <span className="mt-0.5 flex w-full items-center justify-between gap-1 text-[13px] font-extrabold text-[#0c2c22]">
                  <span className="truncate">{selectedDestLabel}</span>
                  {renderChevronIcon('text-[#176b50]')}
                </span>
              </button>
              <div
                className={`flex min-w-0 select-none items-center justify-center gap-2 rounded-lg border-2 px-2.5 py-1 text-center text-[12px] font-extrabold leading-tight transition ${
                  lastScanFlash
                    ? 'border-solid border-[#146c4e] bg-[#cbeee0] text-[#093627]'
                    : !draftGrade || !draftSize || !draftDestination
                      ? 'border-dashed border-[#c27e13] bg-[#fff0c7] text-[#613404]'
                      : 'border-dashed border-[#1f8a62] bg-[#def4e9] text-[#0c3c2c]'
                }`}
              >
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                    lastScanFlash
                      ? 'bg-[#0f5e42]'
                      : !draftGrade || !draftSize || !draftDestination
                        ? 'bg-[#b8710c]'
                        : 'animate-pulse bg-[#117e54]'
                  }`}
                />
                <span className="truncate">
                  {lastScanFlash
                    ? `✓ ${lastScanFlash.code} با وزن ${lastScanFlash.weightKg.toFixed(3)} kg ثبت شد`
                    : !draftGrade || !draftSize || !draftDestination
                      ? 'ابتدا گرید، سایز و مقصد را انتخاب کنید'
                      : 'آماده اسکن سبد روی باسکول'}
                </span>
              </div>
            </div>

            <InlinePagedBasketList
              title="سبدهای خروجی ثبت‌شده"
              subtitle={`(${faNumber(outputs.length)} سبد)`}
              items={outputs}
              pageSize={4}
              newestFirst
              density="dense"
              showChromeWhenEmpty
              embedded
              headerCols={['#', 'کد سبد', 'گرید / سایز', 'مقصد نهایی', 'وزن خالص', 'عملیات']}
              gridTemplate={outputListGrid}
              emptyText="هنوز سبد خروجی ثبت نشده است — سبد را روی باسکول بگذارید و QR آن را اسکن کنید."
              renderRow={(row, absIdx) => renderOutputRow(row, absIdx, true)}
            />
          </div>

          <button
            type="button"
            disabled={outputs.length === 0 || addingOutput}
            onClick={() => {
              setConfirmDeleteId(null);
              setStep(3);
            }}
            className="h-[36px] w-full rounded-xl bg-[#176b50] text-[13px] font-extrabold text-white shadow-sm transition hover:bg-[#125640] disabled:cursor-not-allowed disabled:bg-[#719e8e] disabled:text-white disabled:opacity-100"
          >
            {addingOutput
              ? 'در حال ثبت سبد اسکن‌شده...'
              : outputs.length === 0
                ? 'برای ادامه، حداقل 1 سبد خروجی اسکن کنید'
                : `ادامه و تأیید نهایی خروج (${faNumber(outputs.length)} سبد · ${outputTotalKg.toFixed(3)} kg) ←`}
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          {renderBalanceCards(true)}

          {outputGradeSummary.length > 0 && (
            <div
              className="rounded-xl border border-[#cfe1d9] bg-[#f4faf7] px-2.5 py-1"
              aria-label="تفکیک گرید و سایز"
            >
              <div className={`grid gap-1.5 ${outputGradeSummary.length <= 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
                {outputGradeSummary.map((g) => (
                  <div
                    key={g.gradeLabel}
                    className="flex items-center justify-between gap-1.5 rounded-lg border border-[#b9d9cc] bg-white px-2.5 py-1"
                  >
                    <div className="min-w-0">
                      <b className="block truncate text-[12px] font-extrabold leading-tight text-[#17342d]">
                        {g.gradeLabel}
                      </b>
                      <span className="text-[11px] font-bold text-[#4e6059]">
                        {faNumber(g.count)} سبد
                      </span>
                    </div>
                    <b
                      className="shrink-0 rounded-md bg-[#0f382f] px-1.5 py-0.5 font-mono text-[12px] font-extrabold text-[#62e5ad] tabular-nums"
                      dir="ltr"
                    >
                      {g.totalWeightKg.toFixed(3)}
                    </b>
                  </div>
                ))}
              </div>
            </div>
          )}

          <InlinePagedBasketList
            title="سبدهای خروجی ثبت‌شده"
            subtitle={`(${faNumber(outputs.length)} سبد)`}
            items={outputs}
            pageSize={4}
            newestFirst
            density="dense"
            headerCols={['#', 'کد سبد', 'گرید / سایز', 'مقصد نهایی', 'وزن خالص', 'عملیات']}
            gridTemplate={outputListGrid}
            emptyText="هنوز سبد خروجی اضافه نشده است."
            renderRow={(row, absIdx) => renderOutputRow(row, absIdx, true)}
          />

          {overWeightKg > 0 && (
            <div className="rounded-xl border border-[#e08b8b] bg-[#fef2f2] px-3 py-1.5 text-center text-[12px] font-extrabold text-[#b42318]">
              مجموع وزن خروجی‌ها از وزن ورودی بچ بیشتر است؛ یک سبد را حذف یا اصلاح کنید.
            </div>
          )}

          {outputs.length > 0 && lossKg > 0 ? (
            <div className="grid grid-cols-1 items-stretch gap-2 sm:grid-cols-[1.15fr_0.78fr_1.25fr]">
              <button
                type="button"
                aria-label="علت افت سورتینگ"
                onClick={() => setActivePicker('lossReason')}
                className={`flex h-[48px] w-full flex-col items-start justify-center rounded-xl border border-r-[4px] bg-white px-3 py-1 text-right shadow-sm transition hover:border-[#176b50] hover:bg-[#f7fbf9] ${
                  lossNeedsAmber ? 'border-[#d8c7a3] border-r-[#d98a18]' : 'border-[#cbd9d3] border-r-[#176b50]'
                }`}
              >
                <span className="flex w-full items-center justify-between gap-2 text-[12px] font-bold leading-tight text-[#526a61]">
                  <span>علت افت وزن</span>
                  <span
                    className={`font-mono text-[12px] font-bold tabular-nums ${lossNeedsAmber ? 'text-[#9a5409]' : 'text-[#176b50]'}`}
                    dir="ltr"
                  >
                    {lossKg.toFixed(3)} kg
                  </span>
                </span>
                <span
                  className={`mt-0.5 flex w-full items-center justify-between gap-1 text-[13px] font-extrabold ${
                    lossNeedsAmber ? 'text-[#8a4b08]' : 'text-[#17342d]'
                  }`}
                >
                  <span className="truncate">{selectedLossLabel || 'انتخاب علت افت'}</span>
                  {renderChevronIcon(lossNeedsAmber ? 'text-[#d98a18]' : 'text-[#176b50]')}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="h-[48px] rounded-xl border border-[#cbd9d3] bg-white px-2 text-[13px] font-bold text-[#174237] shadow-sm transition hover:bg-[#f4f8f6]"
              >
                → بازگشت به توزین
              </button>
              <button
                type="button"
                disabled={!canSubmit}
                onClick={() => void executeSortSubmit()}
                className="h-[48px] rounded-xl bg-[#176b50] px-3 text-[13px] font-extrabold text-white shadow-sm transition hover:bg-[#125640] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {busy ? 'در حال ثبت...' : 'تأیید و ثبت نهایی خروج از سورتینگ'}
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="h-10 flex-1 rounded-xl border border-[#cbd9d3] bg-white text-[13px] font-bold text-[#174237] shadow-sm transition hover:bg-[#f4f8f6]"
              >
                → بازگشت به توزین
              </button>
              <button
                type="button"
                disabled={!canSubmit}
                onClick={() => void executeSortSubmit()}
                className="h-10 flex-[1.6] rounded-xl bg-[#176b50] text-[13px] font-extrabold text-white shadow-sm transition hover:bg-[#125640] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {busy ? 'در حال ثبت...' : 'تأیید و ثبت نهایی خروج از سورتینگ'}
              </button>
            </div>
          )}
        </div>
      )}

      {pickerConfig && (
        <TouchOptionPickerModal
          open={Boolean(activePicker)}
          onClose={() => setActivePicker(null)}
          title={pickerConfig.title}
          options={pickerConfig.options}
          selectedValue={pickerConfig.selectedValue}
          onSelect={pickerConfig.onSelect}
        />
      )}

      {editingOutput && (
        <ModalDialog
          open={Boolean(editingOutput)}
          title={`ویرایش سبد ${editingOutput.containerCode}`}
          subtitle={`وزن ثبت‌شده (${editingOutput.weightKg.toFixed(3)} kg) بدون نیاز به وزن‌کشی مجدد حفظ می‌شود`}
          onClose={() => setEditingOutputId(null)}
          maxWidthClass="max-w-[540px]"
        >
          <div className="space-y-3" dir="rtl">
            <div>
              <span className="mb-1 block text-[12px] font-bold text-[#124536]">گرید خروجی</span>
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                {productGrades.map((g: any) => {
                  const active = editingOutput.grade === g.code;
                  return (
                    <button
                      key={g.code}
                      type="button"
                      onClick={() =>
                        setOutputs((prev) =>
                          prev.map((r) => (r.id === editingOutput.id ? { ...r, grade: g.code } : r)),
                        )
                      }
                      className={`h-9 rounded-lg border px-2 text-[12px] font-extrabold transition ${
                        active
                          ? 'border-[#176b50] bg-[#176b50] text-white'
                          : 'border-[#cbd9d3] bg-[#f8fbf9] text-[#17342d] hover:bg-[#eef6f2]'
                      }`}
                    >
                      {g.name || cleanMasterLabel(g.code)}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <span className="mb-1 block text-[12px] font-bold text-[#6e3d06]">سایز خروجی</span>
              <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
                {productSizes.map((s: any) => {
                  const active = editingOutput.size === s.code;
                  return (
                    <button
                      key={s.code}
                      type="button"
                      onClick={() =>
                        setOutputs((prev) =>
                          prev.map((r) => (r.id === editingOutput.id ? { ...r, size: s.code } : r)),
                        )
                      }
                      className={`h-9 rounded-lg border px-2 text-[12px] font-extrabold transition ${
                        active
                          ? 'border-[#8a4b08] bg-[#8a4b08] text-white'
                          : 'border-[#e4d5ad] bg-[#fffcf4] text-[#6e3d06] hover:bg-[#fff6de]'
                      }`}
                    >
                      {s.name || cleanMasterLabel(s.code)}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <span className="mb-1 block text-[12px] font-bold text-[#4e6059]">مقصد نهایی</span>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {SORTING_DESTINATIONS.map(([val, label]) => {
                  const active = editingOutput.destination === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() =>
                        setOutputs((prev) =>
                          prev.map((r) => (r.id === editingOutput.id ? { ...r, destination: val } : r)),
                        )
                      }
                      className={`h-9 rounded-lg border px-2 text-[11px] font-extrabold transition ${
                        active
                          ? 'border-[#176b50] bg-[#176b50] text-white'
                          : 'border-[#cbd9d3] bg-white text-[#17342d] hover:bg-[#f4f8f6]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
            <ActionButton fullWidth className="h-10" onClick={() => setEditingOutputId(null)}>
              تأیید و بستن
            </ActionButton>
          </div>
        </ModalDialog>
      )}

      <StationBatchPickerModal
        open={exitBatchModalOpen}
        onClose={() => setExitBatchModalOpen(false)}
        title="انتخاب بچ ورودی سورتینگ"
        batchDetailTitlePrefix="سبدهای بچ"
        batches={batchGroups}
        mode="select-batch"
        activeGroupKey={selectedGroupKey}
        resolveBasketCode={(b) => resolveContainerCode(b, containers)}
        resolveProductLabel={productLabel}
        resolveGradeLabel={gradeLabel}
        resolveSizeLabel={sizeLabel}
        emptyText="بچی در سورتینگ موجود نیست."
        onConfirmBatch={(groupKey) => {
          selectBatchGroup(groupKey, false);
          setExitBatchModalOpen(false);
        }}
      />

      <StationBasketListModal
        open={exitBasketsModalOpen}
        onClose={() => {
          setExitBasketsModalOpen(false);
          setInspectBasketsGroupKey('');
        }}
        title={`سبدهای بچ ${inspectedGroup?.code || ''}`}
        subtitle={`${faNumber(inspectedGroup?.baskets.length || 0)} سبد · ${Number(inspectedGroup?.totalWeightKg || 0).toFixed(3)} kg`}
        items={inspectedGroup?.baskets || []}
        headerCols={['#', 'کد سبد', 'گرید / سایز', 'وزن خالص']}
        gridTemplate="48px 1.1fr 1.4fr .95fr"
        emptyText="سبدی در این بچ موجود نیست."
        footerContent={
          <div className="flex items-center justify-between rounded-xl bg-[#eaf6f0] px-3 py-1.5 text-[13px]">
            <span>جمع کل ({faNumber(inspectedGroup?.baskets.length || 0)} سبد)</span>
            <b className="font-mono text-[#176b50] tabular-nums" dir="ltr">
              {Number(inspectedGroup?.totalWeightKg || 0).toFixed(3)} kg
            </b>
          </div>
        }
        renderRow={(b: any, absIdx) => (
          <React.Fragment key={b.id}>
            <div className="flex items-center justify-between gap-2 border-t border-[#edf2ef] p-3 text-[13px] sm:hidden">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-[#edf2ef] px-2 py-0.5 text-[12px] font-bold tabular-nums">
                  {faNumber(absIdx + 1)}
                </span>
                <div>
                  <b className="font-mono text-[#17342d]" dir="ltr">{resolveContainerCode(b, containers)}</b>
                  <div className="text-[12px] text-[#4e6059]">
                    گرید {gradeLabel(b.grade)} · سایز {sizeLabel(b.size)}
                  </div>
                </div>
              </div>
              <b className="font-mono text-[#176b50] tabular-nums" dir="ltr">{faKg(b.weightKg)} kg</b>
            </div>
            <div
              className="hidden items-center gap-2 border-t border-[#edf2ef] px-4 py-1.5 text-[14px] sm:grid"
              style={{ gridTemplateColumns: '48px 1.1fr 1.4fr .95fr' }}
            >
              <span className="text-center tabular-nums font-bold text-[#4d5f58]">{faNumber(absIdx + 1)}</span>
              <b className="justify-self-center text-center font-mono text-[14px] text-[#17342d]" dir="ltr">{resolveContainerCode(b, containers)}</b>
              <span className="text-center text-[13px] text-[#4e6059]">
                گرید {gradeLabel(b.grade)} · سایز {sizeLabel(b.size)}
              </span>
              <b className="justify-self-center text-center font-mono text-[14px] text-[#176b50] tabular-nums" dir="ltr">{faKg(b.weightKg)} kg</b>
            </div>
          </React.Fragment>
        )}
      />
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
  const { notice, setNotice, clearNotice } = useNotice();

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
      {notice && <NoticeBanner key={notice.id} tone={notice.tone} onClose={clearNotice}>{notice.text}</NoticeBanner>}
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
  const { notice, setNotice, clearNotice } = useNotice();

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
      {notice && <NoticeBanner key={notice.id} tone={notice.tone} onClose={clearNotice}>{notice.text}</NoticeBanner>}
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
  const { notice, setNotice, clearNotice } = useNotice();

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
                {b.code} · {cleanMasterLabel(b.product)} / {cleanMasterLabel(b.grade)} · {faKg(b.weightKg)} kg
              </option>
            ))}
          </select>
        </label>
        {notice && <NoticeBanner key={notice.id} tone={notice.tone} onClose={clearNotice}>{notice.text}</NoticeBanner>}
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
  const { notice, setNotice, clearNotice } = useNotice();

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
        {notice && <NoticeBanner key={notice.id} tone={notice.tone} onClose={clearNotice}>{notice.text}</NoticeBanner>}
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
                    <span>{cleanMasterLabel(b.product)} / {cleanMasterLabel(b.grade)}</span>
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
      {notice && <NoticeBanner key={notice.id} tone={notice.tone} onClose={clearNotice}>{notice.text}</NoticeBanner>}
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
            <h3 className="text-[17px] font-extrabold text-[#18302a]">1. تفکیک و پایان چرخه</h3>
            <label className="block text-[14px] font-bold text-[#425b52]">
              بچ خروجی
              <select
                value={selectedBatchId}
                onChange={(e) => setSelectedBatchId(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[14px]"
              >
                {inventory.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.code} · {cleanMasterLabel(b.product)} / {cleanMasterLabel(b.grade)} · {faKg(b.weightKg)} kg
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
            <h3 className="text-[17px] font-extrabold text-[#18302a]">2. توزین و بسته‌بندی تک‌به‌تک</h3>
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

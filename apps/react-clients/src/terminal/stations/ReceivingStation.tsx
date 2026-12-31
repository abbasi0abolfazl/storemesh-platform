import { printQrLabel } from '../../core/print';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../core/auth';
import { cleanMasterLabel, dtTehran, faKg, statusLabel, translateOperationalError } from '../../core/format';
import { useLiveScale } from '../../core/scale';
import { readScannerKeyChar, useScannerField } from '../../core/scanner';
import { readSingleUseTypes } from '../../core/singleUseTypes';
import { QrCodeImage, SingleUseQrPrintPortal } from '../../shared/QrCode';
import { ScannerInput } from '../../shared/ScannerInput';
import { ActionButton, Card, ConfirmModal, EmptyState, ModalDialog, NoticeBanner, PagedModal, StatusBadge } from '../../shared/UIPrimitives';

interface ExpectedRow {
  id: number;
  grade: string;
  expectedKg: string;
  size?: string;
}

export function ReceivingStation({
  initialScanCode = '',
  terminalMode = false,
  embedded = false,
  initialDeliveryId = '',
  onRegisterStepBack,
  onEditDeliveryHandled,
}: {
  initialScanCode?: string;
  terminalMode?: boolean;
  embedded?: boolean;
  initialDeliveryId?: string;
  onRegisterStepBack?: (handler: (() => boolean) | null) => void;
  onEditDeliveryHandled?: () => void;
}) {
  const { api, claims, sessionId, ensureSession } = useAuth();
  const { weightKg, setActiveCode, captureMeasurement, refreshDevices } = useLiveScale();
  const scanner = useScannerField(initialScanCode);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  // Each notice gets a fresh id so repeating the exact same error (e.g.
  // scanning the same wrong basket twice) remounts the banner and shows
  // for a full 6 seconds instead of inheriting the previous timer or
  // staying closed after the cross was tapped.
  const [notice, setNoticeState] = useState<{ id: number; tone: 'info' | 'warn' | 'error' | 'success'; text: string } | null>(null);
  const noticeSeq = useRef(0);
  const initialDeliveryHandledRef = useRef(false);
  const setNotice = (next: { tone: 'info' | 'warn' | 'error' | 'success'; text: string } | null) =>
    setNoticeState(next ? { ...next, id: ++noticeSeq.current } : null);

  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [grades, setGrades] = useState<any[]>([]);
  const [allGrades, setAllGrades] = useState<any[]>([]);
  const [sizes, setSizes] = useState<any[]>([]);
  const [allSizes, setAllSizes] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [containers, setContainers] = useState<any[]>([]);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [exceptions, setExceptions] = useState<any[]>([]);
  const [configs, setConfigs] = useState<any[]>([]);
  const [senderDeclarations, setSenderDeclarations] = useState<any[]>([]);
  const [selectedDeclarationId, setSelectedDeclarationId] = useState('');
  const [declaredProductCode, setDeclaredProductCode] = useState('');

  // Step 1: Delivery form & 5-stage Figma flow (setup -> capture -> review -> dispatch -> done)
  const [stage, setStage] = useState<'setup' | 'capture' | 'review' | 'dispatch' | 'done'>('setup');
  const [shortageSeen, setShortageSeen] = useState(false);
  const [supplierCode, setSupplierCode] = useState('');
  const [expectedRows, setExpectedRows] = useState<ExpectedRow[]>([{ id: 1, grade: '', expectedKg: '' }]);
  const [activeDeliveryId, setActiveDeliveryId] = useState<string>('');
  const [completedDeliveryId, setCompletedDeliveryId] = useState<string>('');
  const [fulfillment, setFulfillment] = useState<any>(null);
  const [coldDestination, setColdDestination] = useState('COLD_ROOM_DIRTY');
  const [coldRoomOn, setColdRoomOn] = useState(false);
  const [moveMode, setMoveMode] = useState<'batch' | 'scan'>('batch');

  // Inline expected-weights editor for open delivery
  const [editingExpected, setEditingExpected] = useState(false);
  const [openExpectedRows, setOpenExpectedRows] = useState<ExpectedRow[]>([]);

  // Step 2: Basket form
  const [product, setProduct] = useState('');
  const [grade, setGrade] = useState('');
  const [size, setSize] = useState('');
  const [editingBasketId, setEditingBasketId] = useState<string>('');
  const [postConfirmBasket, setPostConfirmBasket] = useState<any>(null);
  const [postConfirmReason, setPostConfirmReason] = useState('');
  const [postConfirmReweigh, setPostConfirmReweigh] = useState(true);
  const [postConfirmManualKg, setPostConfirmManualKg] = useState('');
  const [overrideBasket, setOverrideBasket] = useState<any>(null);
  const [overrideDest, setOverrideDest] = useState('');
  const [exceptionScope, setExceptionScope] = useState<'single' | 'delivery'>('single');
  const [exceptionDestinations, setExceptionDestinations] = useState<Array<[string, string]>>([]);
  const [exceptionReason, setExceptionReason] = useState('');
  const [exceptionResult, setExceptionResult] = useState<{ count: number; destination: string; pending: boolean } | null>(null);
  const [exceptionError, setExceptionError] = useState('');
  const [exceptionReturnToList, setExceptionReturnToList] = useState(false);
  const [viewingDeliveryStep, setViewingDeliveryStep] = useState(false);
  const [pendingCancelBasketId, setPendingCancelBasketId] = useState<string | null>(null);

  // Touch-friendly terminal basket paged modal & single-use container creation
  const [showBasketList, setShowBasketList] = useState(false);
  const [basketPage, setBasketPage] = useState(0);
  const [captureBasketPage, setCaptureBasketPage] = useState(0);
  const [singleUseOpen, setSingleUseOpen] = useState(false);
  const [singleUseCapacityKg, setSingleUseCapacityKg] = useState(25);
  const [singleUseType, setSingleUseType] = useState(() => readSingleUseTypes()[0] || '');
  const [singleUseTypeOptions, setSingleUseTypeOptions] = useState<string[]>(() => readSingleUseTypes());
  const [createdSingleUse, setCreatedSingleUse] = useState<any>(null);
  const [allowOverExpected, setAllowOverExpected] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const currentSessionId = await ensureSession(undefined, 'RECEIVING').catch(() => sessionId || '');
      const [sup, prod, grAll, szAll, zn, cont, deliv, inv, exc, cfg, declarations] = await Promise.all([
        api.masterData('suppliers'),
        api.masterData('products'),
        api.allMasterData ? api.allMasterData('grades') : api.masterData('grades'),
        api.allMasterData ? api.allMasterData('sizes') : api.masterData('sizes'),
        api.masterData('zones'),
        api.containers(),
        api.deliveries(),
        api.inventory(),
        api.exceptions().catch(() => []),
        api.configurations().catch(() => []),
        api.senderDeclarations('PENDING').catch(() => []),
      ]);
      const gr = grAll.filter((x: any) => x.status === 'ACTIVE' && !x.deleted);
      const sz = szAll.filter((x: any) => x.status === 'ACTIVE' && !x.deleted);
      const activeProducts = prod.filter((x: any) => x.status === 'ACTIVE' && !x.deleted);
      setSuppliers(sup);
      setProducts(activeProducts);
      setAllGrades(grAll);
      setGrades(gr);
      setAllSizes(szAll);
      setSizes(sz);
      setZones(zn);
      setContainers(cont);
      setDeliveries(deliv);
      setInventory(inv);
      setExceptions(exc);
      setConfigs(cfg);
      setSenderDeclarations(declarations);

      const firstProductCode = activeProducts[0]?.code || '';
      const resolvedProductCode = activeProducts.some((p: any) => p.code === product) ? product : firstProductCode;
      setProduct((prev) => (prev && activeProducts.some((p: any) => p.code === prev) ? prev : firstProductCode));
      // Strictly read dimensions registered for the selected product in master data.
      setGrade((prev) => prev || gr.find((g: any) => g.productCodes?.includes(resolvedProductCode))?.code || '');
      setSize((prev) => prev || sz.find((s: any) => s.productCodes?.includes(resolvedProductCode))?.code || '');
      if (gr[0]?.code) {
        setExpectedRows((prev) =>
          prev.map((row, idx) => (idx === 0 && !row.grade ? { ...row, grade: gr[0].code } : row)),
        );
      }
      if (zn.length) {
        const coldOnly = zn.filter(
          (z: any) => z.code !== 'RECEIVING' && (String(z.code || '').startsWith('COLD_ROOM') || /cold|سردخانه/i.test(`${z.code || ''} ${z.name || ''}`)),
        );
        const candidates = coldOnly.length ? coldOnly : zn.filter((z: any) => z.code !== 'RECEIVING');
        setColdDestination((prev) => {
          if (prev && candidates.some((z: any) => z.code === prev)) return prev;
          return (
            candidates.find((z: any) => z.code === 'COLD_ROOM_DIRTY')?.code ||
            candidates[0]?.code ||
            'COLD_ROOM_DIRTY'
          );
        });
      }

      // «اصلاح محموله» from recent deliveries: reopen that delivery (if
      // completed) and land on capture so more baskets can be added.
      if (initialDeliveryId && !initialDeliveryHandledRef.current) {
        initialDeliveryHandledRef.current = true;
        onEditDeliveryHandled?.();
        const target = deliv.find((d: any) => d.id === initialDeliveryId);
        if (target && target.status !== 'CANCELLED') {
          if (target.status === 'COMPLETED') {
            await api.reopenDelivery(target.id, { sessionId: currentSessionId });
            reopenedDeliveryRef.current = { id: target.id, sessionId: currentSessionId };
            setDeliveries(await api.deliveries());
          }
          setActiveDeliveryId(target.id);
          setCompletedDeliveryId('');
          setViewingDeliveryStep(false);
          setStage('capture');
          await refreshDevices();
          return;
        }
      }
      const myOpen = currentSessionId
        ? deliv.find((d: any) => d.status === 'OPEN' && d.sessionId === currentSessionId)
        : null;
      setActiveDeliveryId((prev) => {
        if (prev && deliv.some((d: any) => d.id === prev && d.status === 'OPEN' && (d.sessionId === currentSessionId || prev === initialDeliveryId))) {
          return prev;
        }
        return myOpen?.id || '';
      });
      if (myOpen) {
        setStage((prev) => (prev === 'setup' ? 'capture' : prev));
      } else if (!initialDeliveryId) {
        setStage((prev) => (prev === 'done' || prev === 'dispatch' ? prev : 'setup'));
      }
      await refreshDevices();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setLoading(false);
    }
  }, [api, ensureSession, refreshDevices, sessionId, initialDeliveryId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!overrideBasket) return;
    api.masterData('exceptionDestinations').then((items: any[]) => {
      const options = items.filter((x: any) => x.status === 'ACTIVE').map((x: any) => [x.code, x.name || x.code] as [string, string]);
      setExceptionDestinations(options);
      setOverrideDest((prev) => options.some(([code]) => code === prev) ? prev : options[0]?.[0] || '');
    }).catch(() => {
      setExceptionDestinations([]);
      setOverrideDest('');
    });
  }, [overrideBasket, api]);


  // Shortage notice shows once on entering receiving; leaving the setup
  // stage marks it seen so returning to setup does not show it again.
  useEffect(() => {
    if (stage !== 'setup') setShortageSeen(true);
  }, [stage]);

  useEffect(() => {
    setActiveCode(scanner.value.trim());
  }, [scanner.value, setActiveCode]);

  const myOpenDelivery = useMemo(
    () => (sessionId ? deliveries.find((d) => d.status === 'OPEN' && d.sessionId === sessionId) || null : null),
    [deliveries, sessionId],
  );

  const otherOpenDeliveries = useMemo(
    () => deliveries.filter((d) => d.status === 'OPEN' && (!sessionId || d.sessionId !== sessionId)),
    [deliveries, sessionId],
  );

  const completedDeliveries = useMemo(
    () =>
      deliveries
        .filter((d) => d.status === 'COMPLETED')
        .sort((a, b) => String(b.completedAt || b.startedAt || '').localeCompare(String(a.completedAt || a.startedAt || ''))),
    [deliveries],
  );

  const activeDelivery = useMemo(
    () => deliveries.find((d) => d.id === activeDeliveryId && d.status === 'OPEN') || myOpenDelivery || null,
    [deliveries, activeDeliveryId, myOpenDelivery],
  );

  // Returning to the setup form must show the open delivery's own supplier
  // and expected grades; the form state otherwise holds defaults (first
  // supplier, blank rows) and continuing would silently wipe the expected
  // weights and ignore a supplier change.
  const syncSetupFromDelivery = (delivery: any) => {
    if (!delivery) return;
    if (delivery.supplierCode) setSupplierCode(delivery.supplierCode);
    const existing = Array.isArray(delivery.expectedGradeWeights) ? delivery.expectedGradeWeights : [];
    setExpectedRows(
      existing.length > 0
        ? existing.map((item: any, idx: number) => ({
            id: Date.now() + idx,
            grade: item.grade || grades[0]?.code || '',
            expectedKg: String(item.weightKg ?? ''),
            size: item.size || '',
          }))
        : [{ id: 1, grade: grades[0]?.code || '', expectedKg: '', size: '' }],
    );
  };

  const completedDelivery = useMemo(
    () => (completedDeliveryId ? deliveries.find((d) => d.id === completedDeliveryId && d.status === 'COMPLETED') || null : null),
    [deliveries, completedDeliveryId],
  );

  const currentShownDelivery = completedDelivery || activeDelivery;

  const deliveryBaskets = useMemo(() => {
    if (!currentShownDelivery) return [];
    const ids = new Set((currentShownDelivery.baskets || []).map((b: any) => b.batchId || b.id));
    return inventory.filter(
      (item) => item.status !== 'CANCELLED' && (item.deliveryId === currentShownDelivery.id || ids.has(item.id)),
    );
  }, [currentShownDelivery, inventory]);

  useEffect(() => {
    const maxPage = Math.max(0, Math.ceil(deliveryBaskets.length / 4) - 1);
    if (basketPage > maxPage) setBasketPage(maxPage);
    if (showBasketList && deliveryBaskets.length === 0) setShowBasketList(false);
  }, [deliveryBaskets.length, basketPage, showBasketList]);

  const isTerminalOnlyProduct = useCallback(
    (item: any) => Boolean(item?.terminalOnly) || String(item?.name || '').trim() === 'خاک',
    [],
  );

  const isTerminalOnlyBasket = useCallback(
    (basket: any) => Boolean(basket?.isTerminalOnly) || isTerminalOnlyProduct(products.find((p) => p.code === basket?.product)),
    [products, isTerminalOnlyProduct],
  );

  const selectedProductObj = useMemo(
    () => products.find((p) => p.code === product) || null,
    [products, product],
  );
  const selectedIsTerminalOnly = isTerminalOnlyProduct(selectedProductObj);

  const soilTotalKg = useMemo(
    () => Number(deliveryBaskets.filter((b) => isTerminalOnlyBasket(b)).reduce((sum, b) => sum + Number(b.weightKg || 0), 0).toFixed(3)),
    [deliveryBaskets, isTerminalOnlyBasket],
  );

  const coldRoomZones = useMemo(() => {
    const active = zones.filter((z: any) => z.code !== 'RECEIVING' && (!z.status || z.status === 'ACTIVE'));
    const coldOnly = active.filter(
      (z: any) => String(z.code || '').startsWith('COLD_ROOM') || /cold|سردخانه/i.test(`${z.code || ''} ${z.name || ''}`),
    );
    return coldOnly.length ? coldOnly : active;
  }, [zones]);

  useEffect(() => { setCaptureBasketPage(0); }, [deliveryBaskets.length]);
  const newestFirstBaskets = useMemo(() => [...deliveryBaskets].reverse(), [deliveryBaskets]);

  const renderEditIcon = () => (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
  const renderExceptionIcon = () => (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
  const renderCancelIcon = () => (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );

  useEffect(() => {
    if (!onRegisterStepBack) return;
    onRegisterStepBack(() => {
      if (singleUseOpen) {
        setSingleUseOpen(false);
        return true;
      }
      if (showBasketList) {
        setShowBasketList(false);
        return true;
      }
      if (postConfirmBasket) {
        setPostConfirmBasket(null);
        return true;
      }
      if (overrideBasket) {
        setOverrideBasket(null);
        setExceptionReason('');
        if (exceptionReturnToList) setShowBasketList(true);
        setExceptionReturnToList(false);
        return true;
      }
      if (editingExpected) {
        setEditingExpected(false);
        return true;
      }
      if (editingBasketId) {
        setEditingBasketId('');
        return true;
      }
      if (completedDelivery) {
        resetReceivingFlow();
        return true;
      }
      if (stage === 'dispatch') {
        setStage(terminalMode ? 'capture' : 'review');
        return true;
      }
      if (stage === 'review') {
        setStage('capture');
        return true;
      }
      if (activeDelivery && activeDelivery.status === 'OPEN' && !viewingDeliveryStep) {
        syncSetupFromDelivery(activeDelivery);
        setViewingDeliveryStep(true);
        setStage('setup');
        return true;
      }
      return false;
    });
    return () => onRegisterStepBack(null);
  }, [
    onRegisterStepBack,
    singleUseOpen,
    showBasketList,
    postConfirmBasket,
    overrideBasket,
    exceptionReturnToList,
    editingExpected,
    editingBasketId,
    completedDelivery,
    activeDelivery,
    viewingDeliveryStep,
    stage,
    terminalMode,
  ]);

  // Ensure reaching the "done" summary screen never leaves the current delivery OPEN
  // unless the operator explicitly clicks "مشاهده / اصلاح محموله".
  const closingDoneRef = useRef<string>('');
  // «اصلاح» alone must not reopen a completed delivery: if the operator
  // leaves without changing any basket, restore it to COMPLETED.
  const reopenedDeliveryRef = useRef<{ id: string; sessionId: string } | null>(null);
  useEffect(() => () => {
    const reopened = reopenedDeliveryRef.current;
    if (reopened) void api.restoreDeliveryIfUnchanged(reopened.id, { sessionId: reopened.sessionId }).catch(() => {});
  }, [api]);
  useEffect(() => {
    if (stage !== 'done') {
      closingDoneRef.current = '';
      return;
    }
    if (!activeDelivery || activeDelivery.status !== 'OPEN' || busy) return;
    if (closingDoneRef.current === activeDelivery.id) return;
    closingDoneRef.current = activeDelivery.id;
    let cancelled = false;
    (async () => {
      try {
        const sid = await ensureSession(undefined, 'RECEIVING');
        await api.completeDelivery(activeDelivery.id, { sessionId: sid });
        if (cancelled) return;
        setActiveDeliveryId('');
        setCompletedDeliveryId(activeDelivery.id);
        await loadAll();
      } catch (err) {
        if (!cancelled) {
          closingDoneRef.current = '';
          setNotice({ tone: 'error', text: translateOperationalError(err) });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [stage, activeDelivery, busy]);

  const availableReceivingBaskets = useMemo(
    () =>
      containers.filter(
        (c) =>
          ['BASKET', 'CRATE', 'SINGLE_USE'].includes(c.type) &&
          c.zone === 'RECEIVING' &&
          c.status === 'AVAILABLE' &&
          !(c.batchIds?.length),
      ),
    [containers],
  );

  const shortageAlerts = useMemo(
    () => exceptions.filter((x) => x.type === 'CRITICAL_WEIGHT_SHORTAGE' && ['OPEN', 'ASSIGNED', 'IN_PROGRESS'].includes(x.status)),
    [exceptions],
  );

  const expectedTotalKg = useMemo(
    () => expectedRows.reduce((acc, row) => acc + (Number(row.expectedKg) > 0 ? Number(row.expectedKg) : 0), 0),
    [expectedRows],
  );
  // Expected containers derive from expected weight: about 21 kg per basket.
  // After a refresh or «اصلاح محموله» the setup form rows are blank, so fall
  // back to the open delivery's own expected weight instead of showing 0.
  const activeExpectedTotalKg =
    Number(activeDelivery?.expectedTotalKg) > 0
      ? Number(activeDelivery.expectedTotalKg)
      : (Array.isArray(activeDelivery?.expectedGradeWeights) ? activeDelivery.expectedGradeWeights : []).reduce(
          (acc: number, item: any) => acc + (Number(item?.weightKg) > 0 ? Number(item.weightKg) : 0),
          0,
        );
  const effectiveExpectedTotalKg = expectedTotalKg > 0 ? expectedTotalKg : activeExpectedTotalKg;
  const expectedContainerCount =
    effectiveExpectedTotalKg > 0 ? Math.max(1, Math.ceil(effectiveExpectedTotalKg / 21)) : 0;

  useEffect(() => {
    setAllowOverExpected(false);
  }, [grade, size, activeDeliveryId]);

  const activeBaskets = useMemo(
    () => deliveryBaskets.filter((b) => b.status !== 'CANCELLED'),
    [deliveryBaskets],
  );

  const totalReceivedDeliveryKg = useMemo(
    () => Number(activeBaskets.reduce((sum, b) => sum + Number(b.weightKg || 0), 0).toFixed(3)),
    [activeBaskets],
  );

  const declaredPairProgress = useMemo(() => {
    const rawPairs: Array<{ grade: string; size: string; weightKg: number }> = (
      Array.isArray(activeDelivery?.expectedGradeWeights) && activeDelivery.expectedGradeWeights.length
        ? activeDelivery.expectedGradeWeights
        : expectedRows
            .filter((r) => r.grade && Number(r.expectedKg) > 0)
            .map((r) => ({ grade: r.grade, size: r.size || '', weightKg: Number(r.expectedKg) }))
    )
      .filter((x: any) => x?.grade)
      .map((x: any) => ({ grade: String(x.grade), size: String(x.size || ''), weightKg: Number(x.weightKg || 0) }));

    return rawPairs.map((pair) => {
      const receivedKg = Number(
        activeBaskets
          .filter((b) => !isTerminalOnlyBasket(b) && b.grade === pair.grade && (!pair.size || b.size === pair.size))
          .reduce((sum, b) => sum + Number(b.weightKg || 0), 0)
          .toFixed(3),
      );
      const remainingKg = Number(Math.max(0, pair.weightKg - receivedKg).toFixed(3));
      const completed = pair.weightKg > 0 && receivedKg >= pair.weightKg;
      return { ...pair, receivedKg, remainingKg, completed };
    });
  }, [activeDelivery?.expectedGradeWeights, expectedRows, activeBaskets, isTerminalOnlyBasket]);

  const defaultProductCode = useMemo(() => {
    if (declaredProductCode && products.some((p) => p.code === declaredProductCode)) {
      return declaredProductCode;
    }
    const firstRegularBasket = activeBaskets.find((b) => !isTerminalOnlyBasket(b));
    if (firstRegularBasket?.product && products.some((p) => p.code === firstRegularBasket.product)) {
      return firstRegularBasket.product;
    }
    const inferredProducts = new Set<string>();
    for (const pair of declaredPairProgress) {
      const gObj = grades.find((g: any) => g.code === pair.grade);
      for (const pc of gObj?.productCodes ?? []) {
        if (products.some((p) => p.code === pc)) inferredProducts.add(pc);
      }
      if (pair.size) {
        const sObj = sizes.find((s: any) => s.code === pair.size);
        for (const pc of sObj?.productCodes ?? []) {
          if (products.some((p) => p.code === pc)) inferredProducts.add(pc);
        }
      }
    }
    return inferredProducts.size === 1 ? [...inferredProducts][0] : '';
  }, [declaredProductCode, products, activeBaskets, isTerminalOnlyBasket, declaredPairProgress, grades, sizes]);

  const isDeclaredProductSelected = Boolean(
    !selectedIsTerminalOnly && (!defaultProductCode || product === defaultProductCode),
  );

  const currentDeclaredPair = useMemo(
    () => (isDeclaredProductSelected ? declaredPairProgress.find((p) => p.grade === grade && (!p.size || p.size === size)) || null : null),
    [isDeclaredProductSelected, declaredPairProgress, grade, size],
  );
  const nextIncompletePair = useMemo(
    () => declaredPairProgress.find((p) => !p.completed && !(p.grade === grade && (!p.size || p.size === size))) || null,
    [declaredPairProgress, grade, size],
  );
  const rowBlockedByCompletion = Boolean(!editingBasketId && isDeclaredProductSelected && currentDeclaredPair?.completed && !allowOverExpected);

  const handleProductChange = useCallback(
    (nextCode: string) => {
      setProduct(nextCode);
      const nextProd = products.find((p) => p.code === nextCode);
      const nextIsSoil = isTerminalOnlyProduct(nextProd);
      const matchingGrades = grades.filter((g: any) => Array.isArray(g.productCodes) && g.productCodes.includes(nextCode));
      const matchingSizes = sizes.filter((s: any) => Array.isArray(s.productCodes) && s.productCodes.includes(nextCode));

      if (!nextIsSoil && defaultProductCode && nextCode === defaultProductCode && declaredPairProgress.length > 0) {
        const alreadyMatches = declaredPairProgress.find(
          (p) => p.grade === grade && (!p.size || p.size === size),
        );
        const fallbackPair =
          alreadyMatches ||
          declaredPairProgress.find((p) => !p.completed) ||
          declaredPairProgress[0];
        if (fallbackPair) {
          setGrade(fallbackPair.grade);
          if (fallbackPair.size) {
            setSize(fallbackPair.size);
          } else if (!matchingSizes.some((s: any) => s.code === size)) {
            setSize(matchingSizes[0]?.code || '');
          }
          return;
        }
      }

      if (matchingGrades.length === 0) {
        setGrade('');
      } else if (!matchingGrades.some((g: any) => g.code === grade)) {
        setGrade(matchingGrades[0]?.code || '');
      }
      if (matchingSizes.length === 0) {
        setSize('');
      } else if (!matchingSizes.some((s: any) => s.code === size)) {
        setSize(matchingSizes[0]?.code || '');
      }
    },
    [products, grades, sizes, grade, size, isTerminalOnlyProduct, defaultProductCode, declaredPairProgress],
  );

  const openExpectedTotalKg = useMemo(
    () => openExpectedRows.reduce((acc, row) => acc + (Number(row.expectedKg) > 0 ? Number(row.expectedKg) : 0), 0),
    [openExpectedRows],
  );

  const gradeName = useCallback(
    (code: string) => {
      if (!code) return '';
      return cleanMasterLabel(code, allGrades.length ? allGrades : grades);
    },
    [allGrades, grades],
  );
  const sizeName = useCallback(
    (code: string) => {
      if (!code) return '';
      return cleanMasterLabel(code, allSizes.length ? allSizes : sizes);
    },
    [allSizes, sizes],
  );

  const gradeSelectOptions = useMemo(() => {
    const active = grades.filter((g: any) => Array.isArray(g.productCodes) && g.productCodes.includes(product));
    if (active.length === 0) {
      if (selectedIsTerminalOnly) return [{ code: '', name: 'خودکار (ثبت خاک)' }];
      if (grade && (editingBasketId || (isDeclaredProductSelected && declaredPairProgress.some((p) => p.grade === grade)))) {
        const inactiveMatch = allGrades.find((g: any) => g.code === grade);
        return [inactiveMatch || { code: grade, name: gradeName(grade) }];
      }
      return [{ code: '', name: 'گریدی ثبت نشده' }];
    }
    if (
      grade &&
      !active.some((g: any) => g.code === grade) &&
      (editingBasketId || (isDeclaredProductSelected && declaredPairProgress.some((p) => p.grade === grade)))
    ) {
      const inactiveMatch = allGrades.find((g: any) => g.code === grade);
      return [...active, inactiveMatch || { code: grade, name: gradeName(grade) }];
    }
    return active;
  }, [grades, allGrades, product, grade, gradeName, selectedIsTerminalOnly, editingBasketId, isDeclaredProductSelected, declaredPairProgress]);

  const sizeSelectOptions = useMemo(() => {
    const active = sizes.filter((s: any) => Array.isArray(s.productCodes) && s.productCodes.includes(product));
    if (active.length === 0) {
      if (selectedIsTerminalOnly) return [{ code: '', name: 'خودکار (ثبت خاک)' }];
      if (size && (editingBasketId || (isDeclaredProductSelected && declaredPairProgress.some((p) => p.size === size)))) {
        const inactiveMatch = allSizes.find((s: any) => s.code === size);
        return [inactiveMatch || { code: size, name: sizeName(size) }];
      }
      return [{ code: '', name: 'اندازه‌ای ثبت نشده' }];
    }
    if (
      size &&
      !active.some((s: any) => s.code === size) &&
      (editingBasketId || (isDeclaredProductSelected && declaredPairProgress.some((p) => p.size === size)))
    ) {
      const inactiveMatch = allSizes.find((s: any) => s.code === size);
      return [...active, inactiveMatch || { code: size, name: sizeName(size) }];
    }
    return active;
  }, [sizes, allSizes, product, size, sizeName, selectedIsTerminalOnly, editingBasketId, isDeclaredProductSelected, declaredPairProgress]);

  const receivingPolicy = useMemo(() => {
    const cfg = configs.find((c) => c.scope === 'RECEIVING' && c.status === 'ACTIVE')?.values || {};
    const allowedRoles: string[] = Array.isArray(cfg.postConfirmEditAllowedRoles) && cfg.postConfirmEditAllowedRoles.length
      ? cfg.postConfirmEditAllowedRoles
      : ['RECEIVING_OPERATOR', 'STORAGE_OPERATOR', 'SUPERVISOR', 'MANAGER', 'ADMIN'];
    const roles = claims.roles || [];
    const canPostEdit = roles.includes('ADMIN') || roles.some((r) => allowedRoles.includes(r));
    return { canPostEdit, requireReason: cfg.requirePostConfirmEditReason === true };
  }, [claims.roles, configs]);

  const openInlineExpectedEditor = () => {
    const existing = Array.isArray(activeDelivery?.expectedGradeWeights) ? activeDelivery.expectedGradeWeights : [];
    if (existing.length > 0) {
      setOpenExpectedRows(
        existing.map((item: any, idx: number) => ({
          id: Date.now() + idx,
          grade: item.grade || grades[0]?.code || '',
          expectedKg: String(item.weightKg ?? ''),
        })),
      );
    } else {
      setOpenExpectedRows([{ id: Date.now(), grade: grades[0]?.code || '', expectedKg: '' }]);
    }
    setEditingExpected(true);
  };

  const handleSaveOpenExpected = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDelivery) return;
    setBusy(true);
    setNotice(null);
    try {
      const sid = await ensureSession(undefined, 'RECEIVING');
      const validExpected = openExpectedRows
        .filter((r) => r.grade && Number(r.expectedKg) > 0)
        .map((r) => ({ grade: r.grade, weightKg: Number(r.expectedKg), ...(r.size ? { size: r.size } : {}) }));
      await api.updateDeliveryExpected(activeDelivery.id, {
        sessionId: sid,
        expectedGradeWeights: validExpected,
      });
      setEditingExpected(false);
      await loadAll();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const applySenderDeclaration = (declaration: any) => {
    setSelectedDeclarationId(declaration.id);
    if (suppliers.some((x) => x.code === declaration.supplierCode)) setSupplierCode(declaration.supplierCode);
    if (declaration.productCode) {
      setDeclaredProductCode(declaration.productCode);
      setProduct(declaration.productCode);
    }
    const rows = (declaration.expectedGradeWeights ?? [])
      .filter((x: any) => x.grade && Number(x.weightKg) > 0)
      .map((x: any, i: number) => ({ id: Date.now() + i, grade: x.grade, expectedKg: String(x.weightKg), size: x.size || '' }));
    if (rows.length) setExpectedRows(rows);
    // Baskets start from the declaration itself: its first expected grade and size
    // (or first size registered for its product if none was attached per row).
    if (rows[0]?.grade) setGrade(rows[0].grade);
    setSize(
      rows[0]?.size ||
        declaration.sizeCode ||
        sizes.find((s: any) => s.productCodes?.includes(declaration.productCode))?.code ||
        '',
    );
  };

  // One click on a shipment card enters it directly (no separate start step).
  const startFromDeclaration = async (declaration: any) => {
    if (busy) return;
    applySenderDeclaration(declaration);
    const hasOpenDelivery = Boolean(activeDelivery && activeDelivery.status === 'OPEN');
    if (hasOpenDelivery && activeDelivery) {
      setNotice({
        tone: 'warn',
        text: `یک تحویل باز (${activeDelivery.code}) در این نشست فعال است؛ ابتدا آن را تکمیل یا لغو کنید تا ارسال جدید به آن متصل نشود.`,
      });
      return;
    }
    if (!declaration.supplierCode) {
      setNotice({ tone: 'warn', text: 'ابتدا ارسال ثبت‌شده از ارسال‌کننده را انتخاب کنید.' });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const sid = await ensureSession(undefined, 'RECEIVING');
      const validExpected = (declaration.expectedGradeWeights ?? [])
        .filter((x: any) => x.grade && Number(x.weightKg) > 0)
        .map((x: any) => ({ grade: x.grade, weightKg: Number(x.weightKg), ...(x.size ? { size: x.size } : {}) }));
      const created = await api.startDelivery({
        supplierCode: declaration.supplierCode,
        sessionId: sid,
        ...(validExpected.length ? { expectedGradeWeights: validExpected } : {}),
      });
      await api.useSenderDeclaration(declaration.id, created.id);
      setSelectedDeclarationId('');
      setCompletedDeliveryId('');
      setFulfillment(null);
      setViewingDeliveryStep(false);
      setActiveDeliveryId(created.id);
      setStage('capture');
      await loadAll();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleStartDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    const hasOpenDelivery = Boolean(activeDelivery && activeDelivery.status === 'OPEN');
    const effectiveSupplierCode = supplierCode || activeDelivery?.supplierCode || '';
    if (!hasOpenDelivery && (!selectedDeclarationId || !effectiveSupplierCode)) {
      setNotice({ tone: 'warn', text: 'ابتدا ارسال ثبت‌شده از ارسال‌کننده را انتخاب کنید.' });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const sid = await ensureSession(undefined, 'RECEIVING');
      const rowExpected = expectedRows
        .filter((r) => r.grade && Number(r.expectedKg) > 0)
        .map((r) => ({ grade: r.grade, weightKg: Number(r.expectedKg), ...(r.size ? { size: r.size } : {}) }));
      // Continuing an open delivery without picking a declaration must keep
      // its own expected weights even if the internal rows were reset.
      const validExpected =
        hasOpenDelivery && !selectedDeclarationId && !rowExpected.length
          ? (Array.isArray(activeDelivery?.expectedGradeWeights) ? activeDelivery.expectedGradeWeights : [])
          : rowExpected;
      // Returning to the setup form edits the same open delivery instead
      // of creating a new one.
      if (hasOpenDelivery && activeDelivery) {
        if (selectedDeclarationId) {
          setNotice({
            tone: 'warn',
            text: `یک تحویل باز (${activeDelivery.code}) در این نشست فعال است؛ ابتدا آن را تکمیل یا لغو کنید تا ارسال جدید به آن متصل نشود.`,
          });
          return;
        }
        await api.updateDeliveryExpected(activeDelivery.id, {
          sessionId: sid,
          supplierCode: effectiveSupplierCode,
          expectedGradeWeights: validExpected,
        });
        setViewingDeliveryStep(false);
        setStage('capture');
        await loadAll();
        return;
      }
      const created = await api.startDelivery({
        supplierCode: effectiveSupplierCode,
        sessionId: sid,
        ...(validExpected.length ? { expectedGradeWeights: validExpected } : {}),
      });
      if (selectedDeclarationId) {
        await api.useSenderDeclaration(selectedDeclarationId, created.id);
      }
      setSelectedDeclarationId('');
      setCompletedDeliveryId('');
      setFulfillment(null);
      setViewingDeliveryStep(false);
      setActiveDeliveryId(created.id);
      setStage('capture');
      await loadAll();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleCancelOpenDelivery = async () => {
    if (!activeDelivery) return;
    setBusy(true);
    setNotice(null);
    try {
      const sid = await ensureSession(undefined, 'RECEIVING');
      await api.cancelDelivery(activeDelivery.id, { sessionId: sid, reason: 'لغو پیش از ثبت سبد برای اصلاح تأمین‌کننده' });
      setActiveDeliveryId('');
      setViewingDeliveryStep(false);
      setEditingExpected(false);
      setNotice({ tone: 'info', text: 'تحویل باز لغو شد.' });
      await loadAll();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleReceiveOrUpdateBasket = async (e?: React.FormEvent, scannedCode?: string) => {
    e?.preventDefault();
    if (!activeDelivery) {
      setNotice({ tone: 'warn', text: 'ابتدا یک تحویل باز داشته باشید.' });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const sid = await ensureSession(undefined, 'RECEIVING');
      if (editingBasketId) {
        let measurementId: string | undefined;
        let containerId: string | undefined;
        if (scanner.value.trim()) {
          if (!scanner.scanVerified) throw new Error('اسکن سخت‌افزاری ظرف الزامی است');
          const found = containers.find((c) => c.code === scanner.value.trim());
          if (!found) throw new Error('سبد اسکن‌شده در سیستم یافت نشد');
          containerId = found.id;
        }
        if (weightKg > 0) {
          const m = await captureMeasurement({
            purpose: 'RECEIVING',
            rawReadingKg: weightKg,
            batchId: editingBasketId,
            containerId,
            containerCode: scanner.value.trim() || undefined,
            requireContainer: Boolean(containerId),
          });
          measurementId = m.id;
        }
        await api.updateReceivingBasket(editingBasketId, {
          sessionId: sid,
          product,
          grade,
          size,
          ...(containerId ? { containerId } : {}),
          ...(measurementId ? { measurementId } : {}),
        });
        setEditingBasketId('');
        scanner.clear(true);
      } else {
        if (rowBlockedByCompletion) {
          if (nextIncompletePair) {
            const nextG = gradeName(nextIncompletePair.grade);
            const nextS = nextIncompletePair.size ? sizeName(nextIncompletePair.size) : '';
            throw new Error(
              `وزن اعلام‌شده این ردیف کامل شده است؛ به ردیف بعدی (${nextG}${nextS ? ` · ${nextS}` : ''}) بروید یا «ثبت مازاد وزن» را بزنید.`,
            );
          }
          throw new Error('وزن اعلام‌شده همه ردیف‌ها کامل شده است؛ دکمه «ثبت» را بزنید یا «ثبت مازاد وزن» را فعال کنید.');
        }
        if (!scannedCode && (!scanner.scanVerified || !scanner.value.trim())) {
          throw new Error('اسکن سخت‌افزاری QR سبد الزامی است');
        }
        const container = containers.find((c) => c.code === (scannedCode || scanner.value.trim()));
        if (!container) {
          throw new Error(`ظرف با کد ${scannedCode || scanner.value.trim()} در رجیستری پیدا نشد`);
        }
        if (container.status !== 'AVAILABLE' || (container.batchIds?.length ?? 0) > 0) {
          throw new Error(
            `سبد ${container.code} آزاد نیست (وضعیت: ${container.status})؛ قبلاً ثبت شده یا در مرحله دیگری است. سبد خالی دیگری اسکن کنید.`,
          );
        }
        const measurement = await captureMeasurement({
          purpose: 'RECEIVING',
          rawReadingKg: weightKg,
          containerId: container.id,
          containerCode: container.code,
          requireContainer: true,
        });
        const receivedBatch = await api.receiveBasket({
          deliveryId: activeDelivery.id,
          supplier: activeDelivery.supplierCode,
          containerId: container.id,
          measurementId: measurement.id,
          sessionId: sid,
          product,
          grade,
          size,
        });
        scanner.clear(true);
        const addedKg = Number(receivedBatch?.weightKg ?? measurement?.weightKg ?? weightKg ?? 0);
        if (!selectedIsTerminalOnly && declaredPairProgress.length > 0) {
          const afterProgress = declaredPairProgress.map((p) => {
            const matches = p.grade === grade && (!p.size || p.size === size);
            const nextReceived = Number((p.receivedKg + (matches ? addedKg : 0)).toFixed(3));
            return { ...p, receivedKg: nextReceived, completed: p.weightKg > 0 && nextReceived >= p.weightKg };
          });
          const allDone = afterProgress.every((p) => p.completed);
          const updatedCurrent = afterProgress.find((p) => p.grade === grade && (!p.size || p.size === size));
          const nextRow = afterProgress.find((p) => !p.completed);
          if (terminalMode && allDone) {
            setStage('dispatch');
          } else if (updatedCurrent?.completed && nextRow) {
            setGrade(nextRow.grade);
            if (nextRow.size) setSize(nextRow.size);
            setAllowOverExpected(false);
            const curG = gradeName(grade);
            const curS = size ? sizeName(size) : '';
            const nxtG = gradeName(nextRow.grade);
            const nxtS = nextRow.size ? sizeName(nextRow.size) : '';
            setNotice({
              tone: 'success',
              text: `وزن ردیف ${curG}${curS ? ` · ${curS}` : ''} تکمیل شد؛ انتخابگر به ${nxtG}${nxtS ? ` · ${nxtS}` : ''} رفت.`,
            });
          } else if (allDone) {
            setNotice({ tone: 'success', text: 'وزن اعلام‌شده همه ردیف‌ها تکمیل شد.' });
          }
        } else if (!selectedIsTerminalOnly && terminalMode && deliveryBaskets.length + 1 >= expectedContainerCount) {
          setStage('dispatch');
        }
      }
      await loadAll();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  // Hardware scan registers the basket immediately, like the prototype.
  const scanSubmitRef = useRef(handleReceiveOrUpdateBasket);
  scanSubmitRef.current = handleReceiveOrUpdateBasket;

  useEffect(() => {
    if (!terminalMode || !activeDelivery || editingBasketId || busy || singleUseOpen || showBasketList || stage !== 'capture' || viewingDeliveryStep) return;
    let buffer = '';
    let lastAt = 0;
    let startedAt = 0;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      const now = performance.now();
      if (event.key === 'Enter') {
        if (buffer.length >= 4 && now - startedAt < 700) {
          event.preventDefault();
          const code = buffer.trim();
          scanner.applyHardwareScan(code);
          void scanSubmitRef.current(undefined, code);
        }
        buffer = '';
        return;
      }
      const ch = readScannerKeyChar(event);
      if (!ch) return;
      if (now - lastAt > 60) { buffer = ''; startedAt = now; }
      buffer += ch;
      lastAt = now;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [terminalMode, activeDelivery, editingBasketId, busy, singleUseOpen, showBasketList, stage, viewingDeliveryStep, scanner]);

  const handleCompleteAndMoveToCold = async () => {
    const target = activeDelivery?.status === 'OPEN' ? activeDelivery : (completedDelivery || activeDelivery);
    if (!target || !coldDestination || !coldRoomOn) return;
    setBusy(true);
    setNotice(null);
    try {
      const sid = await ensureSession(undefined, 'RECEIVING');
      let targetId = target.id;
      if (target.status === 'OPEN') {
        await api.completeDelivery(targetId, { sessionId: sid });
      }
      await api.moveDeliveryToColdStorage(targetId, {
        sessionId: sid,
        destination: coldDestination,
        zone: coldDestination,
      });
      const score = await api.deliveryFulfillment(targetId).catch(() => null);
      setFulfillment(score);
      setEditingExpected(false);
      setActiveDeliveryId('');
      setCompletedDeliveryId(targetId);
      setColdRoomOn(false);
      setStage('done');
      await loadAll();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const resetReceivingFlow = () => {
    setCompletedDeliveryId('');
    setActiveDeliveryId('');
    setFulfillment(null);
    setColdRoomOn(false);
    setMoveMode('batch');
    setViewingDeliveryStep(false);
    // A finished delivery must not leak its form into the next one:
    // supplier cleared (next delivery comes from a sender declaration), one blank expected-grade row.
    setSupplierCode('');
    setExpectedRows([{ id: 1, grade: grades[0]?.code || '', expectedKg: '' }]);
    setShortageSeen(false);
    setSelectedDeclarationId('');
    setDeclaredProductCode('');
    const firstProductCode = products[0]?.code || '';
    setProduct(firstProductCode);
    setGrade(grades.find((g: any) => g.productCodes?.includes(firstProductCode))?.code || '');
    setSize(sizes.find((s: any) => s.productCodes?.includes(firstProductCode))?.code || '');
    setEditingBasketId('');
    setStage('setup');
  };

  const handleCompleteDelivery = async () => {
    if (!activeDelivery) return;
    setBusy(true);
    setNotice(null);
    try {
      const sid = await ensureSession(undefined, 'RECEIVING');
      const targetId = activeDelivery.id;
      const targetCode = activeDelivery.code;
      await api.completeDelivery(targetId, { sessionId: sid });
      const score = await api.deliveryFulfillment(targetId).catch(() => null);
      setFulfillment(score);
      setEditingExpected(false);
      setActiveDeliveryId('');
      setCompletedDeliveryId(targetId);
      setStage('dispatch');
      await loadAll();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleMoveToCold = async (deliveryTarget: any) => {
    if (!deliveryTarget) return;
    setBusy(true);
    setNotice(null);
    try {
      const sid = await ensureSession(undefined, 'RECEIVING');
      if (deliveryTarget.status === 'OPEN') {
        await api.completeDelivery(deliveryTarget.id, { sessionId: sid });
      }
      await api.moveDeliveryToColdStorage(deliveryTarget.id, {
        sessionId: sid,
        destination: coldDestination,
        zone: coldDestination,
      });
      setActiveDeliveryId('');
      setCompletedDeliveryId(deliveryTarget.id);
      setColdRoomOn(false);
      setStage('done');
      await loadAll();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleCancelBasket = async (batchId: string) => {
    setBusy(true);
    setNotice(null);
    try {
      const sid = await ensureSession(undefined, 'RECEIVING');
      await api.cancelReceivingBasket(batchId, { sessionId: sid, reason: 'لغو در ایستگاه دریافت' });
      if (editingBasketId === batchId) setEditingBasketId('');
      setNotice({ tone: 'info', text: 'سبد لغو شد و از لیست حذف گردید.' });
      await loadAll();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handlePostConfirmSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postConfirmBasket) return;
    setBusy(true);
    setNotice(null);
    try {
      const sid = await ensureSession(undefined, 'RECEIVING');
      let measurementId: string | undefined;
      if (postConfirmReweigh && weightKg > 0) {
        const m = await captureMeasurement({
          purpose: 'RECEIVING',
          rawReadingKg: weightKg,
          batchId: postConfirmBasket.id,
          containerId: postConfirmBasket.containerId,
          requireContainer: Boolean(postConfirmBasket.containerId),
        });
        measurementId = m.id;
      }
      await api.postConfirmEditBasket(postConfirmBasket.id, {
        sessionId: sid,
        product,
        grade,
        size,
        reason: postConfirmReason,
        ...(measurementId ? { measurementId } : Number(postConfirmManualKg) > 0 ? { weightKg: Number(postConfirmManualKg) } : {}),
      });
      if (completedDelivery) {
        const refreshedScore = await api.deliveryFulfillment(completedDelivery.id).catch(() => null);
        if (refreshedScore) setFulfillment(refreshedScore);
      }
      setPostConfirmBasket(null);
      setPostConfirmReason('');
      await loadAll();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleExceptionalOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideBasket || !overrideDest) return;
    setBusy(true);
    setNotice(null);
    setExceptionError('');
    let appliedCount = 0;
    try {
      const sid = await ensureSession(undefined, 'RECEIVING');
      const selectedLabel = exceptionDestinations.find(([code]) => code === overrideDest)?.[1] || overrideDest;
      const reason = `استثنا به ${selectedLabel}${exceptionReason.trim() ? `: ${exceptionReason.trim()}` : ''}`;
      const targets = exceptionScope === 'delivery'
        ? deliveryBaskets.filter((basket: any) => basket.status !== 'CANCELLED')
        : [overrideBasket];
      let pendingApproval = false;
      for (const basket of targets) {
        const result = await api.applyExceptionalBatchOverride(basket.id, {
          sessionId: sid,
          route: {
            targetZone: overrideDest,
            ...(overrideDest === 'QUARANTINE' ? { targetStatus: 'QUARANTINED' } : {}),
            ...(overrideDest === 'PACKAGING' ? { targetStatus: 'READY_FOR_PACKAGING' } : {}),
          },
          reason,
        });
        pendingApproval ||= result?.mode === 'PENDING_APPROVAL';
        appliedCount++;
      }
      await loadAll();
      setExceptionResult({ count: appliedCount, destination: selectedLabel, pending: pendingApproval });
    } catch (err) {
      await loadAll().catch(() => {});
      setExceptionError(`${appliedCount ? `${faKg(appliedCount)} سبد ثبت شد؛ بقیه ثبت نشدند. ` : ''}${translateOperationalError(err)}`);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateSingleUse = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const activeZones = zones.filter((z: any) => !z.status || z.status === 'ACTIVE');
      const targetZone =
        activeZones.find((z: any) => z.code === 'RECEIVING')?.code ||
        activeZones.find((z: any) => /receiv|دریافت/i.test(`${z.code} ${z.name}`))?.code ||
        activeZones[0]?.code ||
        'RECEIVING';
      const created = await api.createContainer({
        type: 'SINGLE_USE',
        capacityKg: Math.max(1, Number(singleUseCapacityKg || 25)),
        zone: targetZone,
        designatedZones: [targetZone],
      });
      setCreatedSingleUse(created);
      await loadAll();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleInspectCompleted = async (deliveryRecord: any) => {
    setCompletedDeliveryId(deliveryRecord.id);
    setNotice(null);
    const score = await api.deliveryFulfillment(deliveryRecord.id).catch(() => null);
    setFulfillment(score);
  };

  if (loading) {
    return <div className="p-8 text-center text-[15px] text-[#4d5f58]">در حال بارگذاری داده‌های دریافت از سرور...</div>;
  }

  return (
    <div className={terminalMode ? 'terminal-receiving mx-auto max-w-[1280px] space-y-4 p-4' : embedded ? 'space-y-4 p-3 sm:p-4' : 'mx-auto max-w-[1280px] space-y-4 p-4'} dir="rtl">
      {notice && <NoticeBanner key={notice.id} tone={notice.tone} onClose={() => setNotice(null)}>{notice.text}</NoticeBanner>}

      {shortageAlerts.length > 0 && stage === 'setup' && !shortageSeen && (
        <NoticeBanner tone="warn" durationMs={6000}>
          <b>هشدار کمبود بحرانی وزن ({shortageAlerts.length} مورد):</b>{' '}
          {shortageAlerts.map((a) => `${a.productionArea || a.entityType}: ${a.note || ''}`).join(' | ')}
        </NoticeBanner>
      )}

      {completedDelivery && (stage === 'done' || completedDelivery.coldStorageMovedAt) ? (
        <Card className={terminalMode ? 'terminal-receiving-done p-4' : 'p-6'}>
          <div className={terminalMode ? 'flex items-center justify-center gap-3' : 'text-center'}>
            <div className={`${terminalMode ? 'h-12 w-11 text-[24px]' : 'mx-auto mb-3 h-[60px] w-14 text-[30px]'} flex shrink-0 items-center justify-center rounded-full bg-[#176b50] text-white`}>
              ✓
            </div>
            <div className={terminalMode ? 'text-right' : 'text-center'}>
              <h2 className={`font-extrabold text-[#18302a] ${terminalMode ? 'text-[20px]' : 'text-[24px]'}`}>
                دریافت و انتقال کامل شد
              </h2>
              {!terminalMode && (
                <p className="mt-1 text-[14px] text-[#4e6059]">
                  محموله {completedDelivery.code} به مقصد «{zones.find((z) => z.code === (completedDelivery.coldStorageZone || coldDestination))?.name || completedDelivery.coldStorageZone || coldDestination}» تحویل و در سیستم ثبت شد.
                </p>
              )}
            </div>
          </div>

          {terminalMode ? (
            <div className="my-4 space-y-3">
              <div className={`grid gap-3 ${soilTotalKg > 0 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'}`}>
                <div className="rounded-2xl border-2 border-[#176b50] bg-[#e4f4ec] px-4 py-3 text-center">
                  <small className="block text-[13px] font-bold text-[#1f4d3d]">حجم کلی دریافت‌شده</small>
                  <b className="mt-1 block font-mono text-[32px] font-extrabold leading-tight text-[#176b50]" dir="ltr">
                    {faKg(deliveryBaskets.reduce((sum, b) => sum + Number(b.weightKg || 0), 0))} kg
                  </b>
                </div>
                <div className="rounded-2xl border-2 border-[#b7d6c9] bg-[#f4faf7] px-4 py-3 text-center">
                  <small className="block text-[13px] font-bold text-[#3a554c]">تعداد کل ثبت‌ها (ظروف)</small>
                  <b className="mt-1 block font-mono text-[32px] font-extrabold leading-tight text-[#17342d]">
                    {faKg(deliveryBaskets.length)} ظرف
                  </b>
                </div>
                {soilTotalKg > 0 && (
                  <div className="rounded-2xl border-2 border-[#e4c57e] bg-[#fff8e6] px-4 py-3 text-center">
                    <small className="block text-[13px] font-bold text-[#7c4d08]">وزن خاک (ارسال به مدیر)</small>
                    <b className="mt-1 block font-mono text-[32px] font-extrabold leading-tight text-[#8a4b08]" dir="ltr">
                      {faKg(soilTotalKg)} kg
                    </b>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2 text-[13px] sm:grid-cols-3">
                {[
                  ['روش انتقال', 'کل بچ یکجا'],
                  ['موقعیت فعلی', zones.find((z) => z.code === (completedDelivery.coldStorageZone || coldDestination))?.name || completedDelivery.coldStorageZone || coldDestination],
                  ['تأمین‌کننده', completedDelivery.supplierName || completedDelivery.supplierCode],
                  ['زمان ثبت', dtTehran(completedDelivery.completedAt || completedDelivery.startedAt)],
                  ['محصول', [...new Set(deliveryBaskets.map((b) => [cleanMasterLabel(b.product, products), gradeName(b.grade), sizeName(b.size)].filter(Boolean).join(' · ')))].join('، ') || '—'],
                  ['مجموع ناخالص (kg)', deliveryBaskets.every((b) => b.grossWeightKg != null) ? faKg(deliveryBaskets.reduce((sum, b) => sum + Number(b.grossWeightKg), 0)) : '—'],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-[#f1f6f3] px-3 py-2 text-center">
                    <span className="text-[#4e6059]">{label}: </span>
                    <b className="text-[#18302a]">{value}</b>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
          <div className={`grid grid-cols-3 gap-2 ${terminalMode ? 'my-3' : 'my-5'}`}>
            <div className="rounded-xl bg-[#f1f6f3] p-2.5 text-center">
              <small className="block text-[12px] text-[#4e6059]">تعداد ظروف</small>
              <b className="text-[15px] text-[#18302a]">{faKg(deliveryBaskets.length)}</b>
            </div>
            <div className="rounded-xl bg-[#f1f6f3] p-2.5 text-center">
              <small className="block text-[12px] text-[#4e6059]">روش انتقال</small>
              <b className="text-[15px] text-[#18302a]">کل بچ یکجا</b>
            </div>
            <div className="rounded-xl bg-[#f1f6f3] p-2.5 text-center">
              <small className="block text-[12px] text-[#4e6059]">موقعیت فعلی</small>
              <b className="text-[15px] text-[#176b50]">
                {zones.find((z) => z.code === (completedDelivery.coldStorageZone || coldDestination))?.name || completedDelivery.coldStorageZone || coldDestination}
              </b>
            </div>
          </div>

          <div className="mb-4 grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-xl border border-[#e2eae6] bg-white p-3 text-right text-[14px]">
            <div><small className="text-[#4e6059]">تأمین‌کننده: </small><b>{completedDelivery.supplierName || completedDelivery.supplierCode}</b></div>
            <div><small className="text-[#4e6059]">کد تحویل: </small><b className="font-mono">{completedDelivery.code}</b></div>
            <div><small className="text-[#4e6059]">دریافت نهایی: </small><b className="font-mono text-[#176b50]">{faKg(completedDelivery.receivedTotalKg)} kg</b></div>
            {Number(completedDelivery.soilTotalKg || soilTotalKg) > 0 && (
              <div><small className="text-[#4e6059]">وزن خاک (ارسال‌شده برای مدیر): </small><b className="font-mono text-[#8a4b08]">{faKg(completedDelivery.soilTotalKg ?? soilTotalKg)} kg</b></div>
            )}
            <div><small className="text-[#4e6059]">زمان ثبت: </small><b>{dtTehran(completedDelivery.completedAt || completedDelivery.startedAt)}</b></div>
          </div>

            </>
          )}

          {deliveryBaskets.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-1.5 text-right">
              <span className="py-1 text-[13px] font-bold text-[#4e6059]">سبدها:</span>
              {deliveryBaskets.map((b) => {
                const containerCode = containers.find((c) => c.id === b.containerId)?.code || b.containerCode || b.code;
                return (
                  <span key={b.id} className={`rounded-full px-2.5 py-1 text-[12px] ${b.exceptionalOverrides?.length ? 'bg-[#fff3d6] text-[#8a4b08]' : 'bg-[#eef5f1]'}`}>
                    <b className="font-mono">{containerCode}{b.exceptionalOverrides?.length ? <span aria-hidden="true"> 🔸</span> : null}</b> · {faKg(b.weightKg)} kg
                    {b.exceptionalOverrides?.length ? ` · استثنا: ${zones.find((zone) => zone.code === b.exceptionalOverrides.at(-1)?.after?.zone)?.name || b.exceptionalOverrides.at(-1)?.after?.zone || 'مقصد ثبت‌شده'}` : ''}
                  </span>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-2">
            <ActionButton
              secondary
              onClick={async () => {
                try {
                  const sid = await ensureSession(undefined, 'RECEIVING');
                  await api.reopenDelivery(completedDelivery.id, { sessionId: sid });
                  reopenedDeliveryRef.current = { id: completedDelivery.id, sessionId: sid };
                  setActiveDeliveryId(completedDelivery.id);
                  setCompletedDeliveryId('');
                  setStage('capture');
                  await loadAll();
                } catch (err) {
                  setNotice({ tone: 'error', text: translateOperationalError(err) });
                }
              }}
            >
              مشاهده / اصلاح محموله
            </ActionButton>
            <ActionButton onClick={resetReceivingFlow}>
              دریافت محموله جدید
            </ActionButton>
          </div>
        </Card>
      ) : stage === 'dispatch' && (activeDelivery || completedDelivery) ? (
        <div className={terminalMode ? 'terminal-receiving-dispatch grid gap-4 lg:grid-cols-[1.25fr_0.95fr]' : ''}>
          <Card className={terminalMode ? 'p-5' : 'p-5'}>
            <div>
              <h3 className="text-[22px] font-extrabold text-[#18302a]">محل فیزیکی و تحویل محموله</h3>
              <p className="mt-1 text-[14px] font-bold text-[#4e6059]">
                <span className="font-mono" dir="ltr">{(completedDelivery || activeDelivery)?.code}</span>
                {' · '}
                {(completedDelivery || activeDelivery)?.supplierName || (completedDelivery || activeDelivery)?.supplierCode}
              </p>
            </div>

            <label className="mt-5 block text-[14px] font-extrabold text-[#3a554c]">
              محل فیزیکی نگهداری (فقط سردخانه)
              <select
                value={coldDestination}
                onChange={(e) => setColdDestination(e.target.value)}
                className="mt-1.5 h-14 w-full rounded-xl border-2 border-[#b7d6c9] bg-white px-3.5 text-[16px] font-bold text-[#18302a] outline-none focus:border-[#176b50]"
              >
                {coldRoomZones.map((z) => (
                  <option key={z.code} value={z.code}>{z.name || z.code}</option>
                ))}
                {!coldRoomZones.length && <option value="COLD_ROOM_DIRTY">سردخانه مثبت کثیف</option>}
              </select>
            </label>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMoveMode('batch')}
                className={`min-h-[68px] rounded-xl border-2 p-4 text-right transition ${moveMode === 'batch' ? 'border-[#176b50] bg-[#eaf6f0]' : 'border-[#d8e4df] bg-white'}`}
              >
                <b className="block text-[15px] text-[#18302a]">انتقال کل بچ یکجا</b>
                <small className="text-[13px] text-[#4e6059]">ثبت قطعی در سردخانه مقصد</small>
              </button>
              <button
                type="button"
                disabled
                title="انتقال تک‌تک سبدها هنوز به API سردخانه متصل نشده است"
                className="min-h-[68px] cursor-not-allowed rounded-xl border-2 border-[#e3ece8] bg-[#f8fbf9] p-4 text-right opacity-75"
              >
                <b className="block text-[15px] text-[#4d5f58]">اسکن تک‌تک در همین صفحه</b>
                <small className="text-[13px] text-[#4d5f58]">به API سردخانه متصل نیست</small>
              </button>
            </div>

            {soilTotalKg > 0 && (
              <div className="mt-4">
                <NoticeBanner tone="warn">
                  وزن خاک ثبت‌شده در این محموله ({faKg(soilTotalKg)} kg) با تکمیل محموله به‌صورت گزارش برای مدیر ارسال می‌شود.
                </NoticeBanner>
              </div>
            )}

            <div className="mt-5 flex flex-col gap-3">
              <label
                className={`flex min-h-[56px] cursor-pointer items-center gap-3 rounded-xl border-2 px-4 text-[16px] ${
                  coldRoomOn ? 'border-[#176b50] bg-[#eaf6f0] text-[#174237]' : 'border-[#d8e4df] bg-[#f8fbfa] text-[#4e6059]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={coldRoomOn}
                  onChange={(e) => setColdRoomOn(e.target.checked)}
                  className="h-6 w-6 accent-[#176b50]"
                />
                <b>سردخانه روشن است <span className="text-[#b42318]">*</span></b>
              </label>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (activeDelivery && activeDelivery.status === 'OPEN') {
                      setStage(terminalMode ? 'capture' : 'review');
                    } else {
                      setStage('done');
                    }
                  }}
                  className="min-h-[56px] rounded-xl border-2 border-[#cbd9d3] bg-white px-6 text-[16px] font-extrabold text-[#425b52] hover:bg-[#f4f8f6]"
                >
                  بازگشت
                </button>
                <button
                  type="button"
                  disabled={busy || !coldDestination || !coldRoomOn}
                  onClick={handleCompleteAndMoveToCold}
                  className="min-h-[56px] flex-1 rounded-xl bg-[#176b50] px-7 text-[17px] font-extrabold text-white shadow-sm transition hover:bg-[#125640] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {busy ? 'در حال انتقال...' : 'تأیید و انتقال کل بچ'}
                </button>
              </div>
            </div>
          </Card>

          <Card className={`p-5 ${terminalMode ? '' : 'mt-4'}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e6eeea] pb-3">
              <div className="rounded-xl bg-[#e4f4ec] px-4 py-2 text-[20px] font-extrabold text-[#176b50]">
                {faKg(deliveryBaskets.length)} ظرف آماده تحویل
              </div>
              <b className="font-mono text-[22px] font-extrabold text-[#17342d]" dir="ltr">
                {faKg(deliveryBaskets.reduce((sum, b) => sum + Number(b.weightKg || 0), 0))} kg
              </b>
            </div>
            <div className="mt-3 max-h-[340px] space-y-2 overflow-y-auto">
              {newestFirstBaskets.map((b) => {
                const containerCode = containers.find((c) => c.id === b.containerId)?.code || b.containerCode || '—';
                return (
                  <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce6e1] bg-[#fbfdfc] px-3 py-2.5">
                    <div className="min-w-0">
                      <b className="block font-mono text-[15px] font-extrabold text-[#17342d]" dir="ltr">
                        {containerCode}
                        {b.exceptionalOverrides?.length ? <span aria-hidden="true" title="استثنا" className="mr-1">🔸</span> : null}
                      </b>
                      <small className="text-[12px] font-bold text-[#4e6059]">
                        {products.find((p) => p.code === b.product)?.name || b.product}
                        {isTerminalOnlyBasket(b)
                          ? ' · خاک'
                          : ` · گرید ${gradeName(b.grade)}${b.size ? ` · اندازه ${sizeName(b.size)}` : ''}`}
                      </small>
                    </div>
                    <b className="font-mono text-[17px] font-extrabold text-[#176b50]" dir="ltr">
                      {faKg(b.weightKg)} kg
                    </b>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      ) : stage === 'setup' || !activeDelivery || activeDelivery.status !== 'OPEN' || viewingDeliveryStep ? (
        <div className="space-y-4">
          <Card className={`terminal-receiving-setup-card ${terminalMode ? 'p-3' : 'p-5'}`}>
            <h2 className="font-extrabold text-[#18302a]" style={{ fontSize: 20 }}>مشخصات محموله</h2>
            {!terminalMode && (
              <p className="mt-1 text-[14px] text-[#4e6059]">
                ارسال ثبت‌شده از ارسال‌کننده را انتخاب کنید؛ سپس ظروف را یکی‌یکی اسکن و توزین کنید.
              </p>
            )}

            {activeDelivery && activeDelivery.status === 'OPEN' && (
              <button
                type="button"
                onClick={() => {
                  syncSetupFromDelivery(activeDelivery);
                  setViewingDeliveryStep(false);
                  setStage('capture');
                }}
                className="mt-3 block w-full cursor-pointer rounded-xl border-2 border-[#176b50] bg-[#e4f4ec] p-3 text-right transition hover:bg-[#d8efe2] active:scale-[0.99]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <b className="text-[16px] font-extrabold text-[#17342d]">
                    {activeDelivery.supplierName || suppliers.find((x: any) => x.code === activeDelivery.supplierCode)?.name || activeDelivery.supplierCode}
                  </b>
                  <span className="rounded-md bg-[#176b50] px-2.5 py-1 text-[12px] font-extrabold text-white">محموله باز است — همین را ادامه دهید</span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[12px] font-bold text-[#425b52]">
                  <span className="font-mono" dir="ltr">{activeDelivery.code}</span>
                  {(Array.isArray(activeDelivery.expectedGradeWeights) ? activeDelivery.expectedGradeWeights : []).map((g: any, i: number) => (
                    <span key={i} className="rounded bg-white px-1.5 py-0.5 font-extrabold text-[#176b50]">
                      گرید {gradeName(g.grade)}{g.size ? ` · اندازه ${sizeName(g.size)}` : ''} · {faKg(g.weightKg)} kg
                    </span>
                  ))}
                  <span>دریافت‌شده تا حالا: {faKg(deliveryBaskets.length)} ظرف · {faKg(totalReceivedDeliveryKg)} kg</span>
                </div>
                <div className="mt-2 text-left text-[14px] font-extrabold text-[#176b50]">ورود به محموله ←</div>
              </button>
            )}

            {senderDeclarations.length === 0 && !activeDelivery && (
              <p className={`${terminalMode ? 'mt-2' : 'mt-4'} text-[13px] text-[#4e6059]`}>
                ارسال ثبت‌شده‌ای در انتظار نیست؛ ابتدا ارسال‌کننده باید بار را در بخش ارسال ثبت کند.
              </p>
            )}
            {senderDeclarations.length > 0 && (
              <div className={terminalMode ? 'mt-1.5' : 'mt-4'}>
                <div className="flex items-center justify-between gap-2">
                  <b className="text-[13px] font-extrabold text-[#17342d]">
                    ارسال‌های ثبت‌شده ({senderDeclarations.length.toLocaleString('en-US')})
                  </b>
                  <span className="text-[12px] font-bold text-[#176b50]">یک محموله را انتخاب کنید</span>
                </div>
                <div className={`mt-1.5 grid gap-3 ${terminalMode ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
                  {senderDeclarations.slice(0, 6).map((d) => {
                    const isSelected = selectedDeclarationId === d.id;
                    const gradeItems = Array.isArray(d.expectedGradeWeights) ? d.expectedGradeWeights : [];
                    const rowChips = gradeItems
                      .filter((g: any) => g.grade)
                      .map((g: any) => {
                        const gName = gradeName(g.grade);
                        const sCode = g.size || d.sizeCode;
                        const sName = sCode ? sizeName(sCode) : '';
                        return `گرید ${gName}${sName ? ` · اندازه ${sName}` : ''} · ${faKg(g.weightKg)} kg`;
                      });
                    const timeLabel = d.createdAt
                      ? new Date(d.createdAt).toLocaleTimeString('fa-IR-u-nu-latn', { hour: '2-digit', minute: '2-digit' })
                      : '';
                    return (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => void startFromDeclaration(d)}
                        aria-pressed={isSelected}
                        className={`group flex cursor-pointer flex-col justify-between gap-2.5 rounded-2xl border-2 border-r-[6px] p-4 text-right transition-all active:scale-[0.98] ${
                          isSelected
                            ? 'border-[#176b50] border-r-[#0f382f] bg-[#e4f4ec] shadow-[0_4px_12px_rgba(23,107,80,0.18)] ring-2 ring-[#176b50]/20'
                            : 'border-[#c5dad2] border-r-[#176b50] bg-white shadow-[0_2px_8px_rgba(15,56,47,0.08)] hover:border-[#176b50] hover:bg-[#f6fbf8]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="truncate text-[24px] font-extrabold leading-tight text-[#17342d]">
                            {d.supplierName || d.supplierCode}
                          </span>
                          <span className="shrink-0 rounded-xl bg-[#0f382f] px-3 py-1.5 font-mono text-[28px] font-extrabold leading-none text-[#f2d06b]" dir="ltr">
                            {faKg(d.expectedTotalKg)} kg
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-[14px] font-bold text-[#425b52]">
                          <span className="text-[15px]">{d.productName || d.productCode}</span>
                          {rowChips.slice(0, 4).map((chip: string, chipIdx: number) => (
                            <span key={chipIdx} className="rounded-lg bg-[#eef5f2] px-2 py-1 font-extrabold text-[#176b50]">
                              {chip}
                            </span>
                          ))}
                          {rowChips.length > 4 && (
                            <span className="rounded bg-[#e4efe9] px-1.5 py-0.5 text-[#3b574e]">
                              +{faKg(rowChips.length - 4)}
                            </span>
                          )}
                        </div>

                        {d.senderName && (
                          <div className="text-[15px] font-bold text-[#425b52]">فرستنده: {d.senderName}</div>
                        )}

                        <div className="flex items-center justify-between gap-1 border-t border-[#e1ece7] pt-1">
                          <span className="truncate font-mono text-[13px] font-bold text-[#5c726b]" dir="ltr">
                            {d.code}{timeLabel ? ` · ${timeLabel}` : ''}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeDelivery && activeDelivery.status === 'OPEN' && (
              <form onSubmit={handleStartDelivery} className={terminalMode ? 'mt-2 space-y-2' : 'mt-4 space-y-4'}>
                <div className={`terminal-receiving-setup-actions flex justify-end gap-3 ${terminalMode ? 'mt-2' : 'mt-4'}`}>
                  <button
                    type="submit"
                    disabled={busy}
                    className="h-12 rounded-lg bg-[#176b50] px-6 text-[14px] font-bold text-white disabled:opacity-40"
                  >
                    {busy ? 'در حال ثبت...' : 'ادامه ثبت ظروف ←'}
                  </button>
                </div>
              </form>
            )}
          </Card>

          {!terminalMode && completedDeliveries.length > 0 && (
            <Card className="p-4">
              <h3 className="text-[16px] font-extrabold text-[#17342d]">تحویل‌های تکمیل‌شده اخیر</h3>
              <div className="mt-2.5 space-y-2">
                {completedDeliveries.slice(0, 7).map((d) => (
                  <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-2.5 text-[14px]">
                    <div>
                      <b className="font-mono text-[#17342d]">{d.code}</b>
                      <span className="mx-2 text-[#4e6059]">{d.supplierName || d.supplierCode}</span>
                      <span className="font-mono text-[#176b50]">{faKg(d.receivedTotalKg)} kg</span>
                      {d.coldStorageMovedAt && <span className="mr-2 text-[13px] text-[#0e6242]">✓ سردخانه</span>}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleInspectCompleted(d)}
                      className="rounded-lg border border-[#cbd8d2] bg-white px-2.5 py-1 text-[13px] font-bold text-[#174237] hover:bg-[#f4f8f6]"
                    >
                      مشاهده / اصلاح پس از تأیید / انتقال سردخانه
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          )}

        </div>
      ) : terminalMode ? (
        <div className="terminal-receiving-capture grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(290px,0.95fr)] lg:items-stretch">
          {/* Right column in RTL: Top card (product/grade/size + actions) & Bottom card (live newest-first basket list) */}
          <div className="flex min-w-0 flex-col gap-4">
            <Card className="terminal-receiving-capture-shell">
              <form onSubmit={handleReceiveOrUpdateBasket} className="space-y-4">
                <div className="terminal-receiving-dimensions grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label htmlFor="rcv-product" className="text-[13px] font-bold text-[#425b52]">
                    محصول
                    <select
                      id="rcv-product"
                      aria-label="محصول"
                      value={product}
                      onChange={(e) => handleProductChange(e.target.value)}
                      className="mt-1 h-12 min-h-[48px] w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-2.5 text-[14px] font-bold"
                    >
                      {products.map((p) => (
                        <option key={p.code} value={p.code}>{p.name || p.code}</option>
                      ))}
                    </select>
                  </label>
                  <label htmlFor="rcv-grade" className="text-[13px] font-bold text-[#425b52]">
                    <span className="inline-flex items-center gap-1.5">
                      <span>گرید اولیه</span>
                      <span className="rounded bg-[#dff3e9] px-1.5 py-0.5 text-[10px] font-extrabold text-[#0e6242]">کیفیت</span>
                    </span>
                    <select
                      id="rcv-grade"
                      aria-label="گرید اولیه"
                      value={grade}
                      onChange={(e) => setGrade(e.target.value)}
                      className="mt-1 h-12 min-h-[48px] w-full rounded-xl border border-[#b7dcd0] bg-[#fbfdfc] px-2.5 text-[14px] font-bold"
                    >
                      {gradeSelectOptions.map((g) => (
                        <option key={g.code} value={g.code}>{g.name || gradeName(g.code)}</option>
                      ))}
                    </select>
                  </label>
                  <label htmlFor="rcv-size" className="text-[13px] font-bold text-[#425b52]">
                    <span className="inline-flex items-center gap-1.5">
                      <span>اندازه اولیه</span>
                      <span className="rounded bg-[#fff1cf] px-1.5 py-0.5 text-[10px] font-extrabold text-[#8a4b08]">ابعاد</span>
                    </span>
                    <select
                      id="rcv-size"
                      aria-label="اندازه اولیه"
                      value={size}
                      onChange={(e) => setSize(e.target.value)}
                      className="mt-1 h-12 min-h-[48px] w-full rounded-xl border border-[#e4d5ad] bg-[#fffcf8] px-2.5 text-[14px] font-bold"
                    >
                      {sizeSelectOptions.map((s) => (
                        <option key={s.code} value={s.code}>{s.name || sizeName(s.code)}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="terminal-receiving-capture-actions flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    disabled={busy || rowBlockedByCompletion}
                    onClick={async () => {
                      setCreatedSingleUse(null);
                      setSingleUseCapacityKg(25);
                      setSingleUseOpen(true);
                      const items = await api.masterData('singleUseTypes').catch(() => []);
                      const names = items.filter((x: any) => x.status === 'ACTIVE' && x.name !== 'ظرف یک‌بارمصرف' && x.name !== 'ظرف یکبار مصرف').map((x: any) => x.name);
                      if (names.length) {
                        setSingleUseTypeOptions(names);
                        setSingleUseType((prev) => (names.includes(prev) ? prev : names[0]));
                      }
                    }}
                    className="h-12 min-h-[48px] rounded-xl border border-[#176b50] bg-white px-4 text-[14px] font-bold text-[#176b50] hover:bg-[#eff8f5] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    ظرف یک‌بارمصرف
                  </button>
                  <div className="terminal-receiving-submit min-w-[180px] flex-1">
                    {!editingBasketId ? (
                      <ActionButton
                        type="button"
                        disabled={busy || deliveryBaskets.length === 0}
                        fullWidth
                        className="min-h-[48px]"
                        onClick={() => setStage('dispatch')}
                      >
                        ثبت
                      </ActionButton>
                    ) : (
                      <ActionButton type="submit" disabled={busy} fullWidth className="min-h-[48px]">
                        {busy ? 'در حال ارسال به سرور...' : 'ذخیره'}
                      </ActionButton>
                    )}
                  </div>
                </div>
              </form>
            </Card>

            <Card className="flex min-h-0 flex-1 flex-col p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-[16px] font-extrabold text-[#17342d]">
                  سبدهای ثبت‌شده ({faKg(newestFirstBaskets.length)})
                </h3>
                <span className="text-[12px] font-bold text-[#5c726b]">
                  آخرین ثبت در بالای لیست
                </span>
              </div>
              {newestFirstBaskets.length === 0 ? (
                <EmptyState>هنوز سبدی برای این تحویل ثبت نشده است.</EmptyState>
              ) : (
                <div className="flex-1 space-y-2">
                  {newestFirstBaskets.slice(captureBasketPage * 4, captureBasketPage * 4 + 4).map((b, pageIdx) => {
                    const idx = captureBasketPage * 4 + pageIdx;
                    const containerCode = containers.find((c) => c.id === b.containerId)?.code || b.containerCode || '—';
                    const productLabel = products.find((p) => p.code === b.product)?.name || b.product;
                    const gradeLabel = gradeName(b.grade);
                    const sizeLabel = sizeName(b.size);
                    const canModify = b.status === 'RECEIVED';
                    const lockedTitle = 'این سبد وارد مراحل بعدی شده و از دریافت قابل تغییر نیست';
                    const isEditingThis = editingBasketId === b.id;
                    return (
                      <div
                        key={b.id}
                        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3 ${
                          isEditingThis
                            ? 'border-[#176b50] bg-[#eff8f5]'
                            : idx === 0
                              ? 'border-[#9fd5bc] bg-[#f6fcf9]'
                              : 'border-[#dce6e1] bg-[#fbfdfc]'
                        }`}
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-[#edf2ef] px-2 py-0.5 text-[12px] font-extrabold tabular-nums text-[#17342d]">
                              {newestFirstBaskets.length - idx}
                            </span>
                            <b className="font-mono text-[16px] font-extrabold text-[#17342d]" dir="ltr">
                              {containerCode}
                            </b>
                            {!canModify && <StatusBadge text={statusLabel(b.status)} tone="warn" />}
                            {b.exceptionalOverrides?.length ? (
                              <span
                                title={b.exceptionalOverrides.at(-1)?.reason || 'استثنا'}
                                className="rounded-full bg-[#fff3d6] px-2 py-0.5 text-[12px] font-bold text-[#8a4b08]"
                              >
                                استثنا · {exceptionDestinations.find(([code]) => code === b.exceptionalOverrides.at(-1)?.after?.zone)?.[1] || b.exceptionalOverrides.at(-1)?.after?.zone || 'مقصد ثبت‌شده'}
                              </span>
                            ) : null}
                          </div>
                          <div className="text-[13px] font-medium text-[#4e6059]">
                            {productLabel} ·{' '}
                            {isTerminalOnlyBasket(b)
                              ? <span className="font-bold text-[#8a4b08]">ثبت خاک (ارسال به مدیر)</span>
                              : <><span className="font-bold text-[#0e6242]">گرید {gradeLabel}</span>{sizeLabel ? <> · <span className="font-bold text-[#8a4b08]">اندازه {sizeLabel}</span></> : ''}</>}
                            {' '}· <span className="font-mono text-[12px]" dir="ltr">{dtTehran(b.createdAt)}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <b className="font-mono text-[18px] font-extrabold tabular-nums text-[#176b50]" dir="ltr">
                            {faKg(b.weightKg)} kg
                          </b>
                          <div className="flex items-center gap-1.5">
                            {!completedDelivery ? (
                              <button
                                type="button"
                                disabled={!canModify}
                                title={!canModify ? lockedTitle : 'ویرایش'}
                                aria-label="ویرایش"
                                onClick={() => {
                                  setEditingBasketId(b.id);
                                  setProduct(b.product || product);
                                  setGrade(b.grade || grade);
                                  setSize(b.size || size);
                                }}
                                className="flex h-12 w-12 min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#cbd8d2] bg-white text-[#174237] hover:bg-[#eff8f5] disabled:cursor-not-allowed disabled:opacity-45"
                              >
                                {renderEditIcon()}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={!canModify}
                                title={!canModify ? lockedTitle : 'اصلاح'}
                                aria-label="اصلاح"
                                onClick={() => {
                                  setPostConfirmBasket(b);
                                  setProduct(b.product || product);
                                  setGrade(b.grade || grade);
                                  setSize(b.size || size);
                                  setPostConfirmManualKg(String(b.weightKg || ''));
                                }}
                                className="flex h-12 w-12 min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#cbd8d2] bg-white text-[#176b50] hover:bg-[#eff8f5] disabled:cursor-not-allowed disabled:opacity-45"
                              >
                                {renderEditIcon()}
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={!canModify}
                              title={!canModify ? lockedTitle : 'استثنا'}
                              aria-label="استثنا"
                              onClick={() => {
                                setExceptionReturnToList(false);
                                setExceptionReason('');
                                setExceptionScope('single');
                                setOverrideBasket(b);
                              }}
                              className="flex h-12 w-12 min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#e6d1a5] bg-[#fffaf0] text-[#8a5d0c] hover:bg-[#fff3d6] disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              {renderExceptionIcon()}
                            </button>
                            <button
                              type="button"
                              disabled={!canModify}
                              title={!canModify ? lockedTitle : 'لغو'}
                              aria-label="لغو"
                              onClick={() => setPendingCancelBasketId(b.id)}
                              className="flex h-12 w-12 min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#efc4c4] bg-white text-[#a62b2b] hover:bg-[#fff1f1] disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              {renderCancelIcon()}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {newestFirstBaskets.length > 4 && (
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        disabled={captureBasketPage === 0}
                        onClick={() => setCaptureBasketPage((v) => Math.max(0, v - 1))}
                        className="h-12 min-h-[48px] rounded-xl border border-[#cbd8d2] bg-white px-4 text-[14px] font-bold text-[#174237] disabled:opacity-40"
                      >
                        → قبلی
                      </button>
                      <span className="text-[13px] font-extrabold text-[#425b52]">
                        صفحه {faKg(captureBasketPage + 1)} از {faKg(Math.ceil(newestFirstBaskets.length / 4))}
                      </span>
                      <button
                        type="button"
                        disabled={captureBasketPage >= Math.ceil(newestFirstBaskets.length / 4) - 1}
                        onClick={() => setCaptureBasketPage((v) => v + 1)}
                        className="h-12 min-h-[48px] rounded-xl border border-[#cbd8d2] bg-white px-4 text-[14px] font-bold text-[#174237] disabled:opacity-40"
                      >
                        بعدی ←
                      </button>
                    </div>
                  )}
                </div>
              )}
            </Card>
          </div>

          {/* Left column in RTL: Full-height scan card with HUGE overall total & square declared rows */}
          <Card className="terminal-receiving-scan-card flex h-full flex-col justify-between gap-4 p-4">
            <div className="space-y-4">
              <div className="relative flex min-h-[44px] items-center justify-center px-12 sm:px-0">
                <span className="rounded-xl border-2 border-dashed border-[#29a574] bg-[#f4faf7] px-5 py-2 text-[15px] font-extrabold text-[#18302a]">
                  سبد را اسکن کنید
                </span>
                <span className="absolute left-0 rounded-full bg-[#dff3e9] px-3 py-1 text-[13px] font-extrabold tabular-nums text-[#0e6242]">
                  {faKg(deliveryBaskets.length + 1)}{expectedContainerCount > 0 ? ` / ${faKg(expectedContainerCount)}` : ''}
                </span>
              </div>

              <div className="rounded-2xl border-2 border-[#b7dcd0] bg-[#f4faf7] px-4 py-4 text-center">
                <div className="text-[13px] font-bold text-[#425b52]">حجم دریافتی نسبت به کل اعلام‌شده</div>
                <div className="mt-1 font-mono text-[34px] font-extrabold leading-tight tabular-nums text-[#176b50]" dir="ltr">
                  {faKg(totalReceivedDeliveryKg)}{effectiveExpectedTotalKg > 0 ? ` / ${faKg(effectiveExpectedTotalKg)}` : ''} kg
                </div>
              </div>

              {declaredPairProgress.length > 0 && (
                <div className="space-y-2.5">
                  <div className="text-[13px] font-bold text-[#5c726b]">وضعیت ردیف‌های اعلام‌شده:</div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {declaredPairProgress.map((pair, pairIdx) => {
                      const gLabel = gradeName(pair.grade);
                      const sLabel = pair.size ? sizeName(pair.size) : '';
                      const isActive = isDeclaredProductSelected && grade === pair.grade && (!pair.size || size === pair.size);
                      return (
                        <div
                          key={`${pair.grade}-${pair.size}-${pairIdx}`}
                          className={`flex aspect-square max-h-[168px] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 p-3 text-center ${
                            isActive
                              ? pair.completed
                                ? 'border-[#146e48] bg-[#146e48] text-white'
                                : 'border-[#176b50] bg-[#176b50] text-white'
                              : pair.completed
                                ? 'border-[#9fd5bc] bg-[#e5f6ee] text-[#146e48]'
                                : 'border-[#c8dad3] bg-[#f4faf7] text-[#174237]'
                          }`}
                        >
                          <span className="text-[18px] font-extrabold leading-snug">
                            {pair.completed ? '✓ ' : ''}گرید {gLabel}
                            {sLabel ? <><br />اندازه {sLabel}</> : null}
                          </span>
                          <span className="font-mono text-[20px] font-extrabold leading-none tabular-nums" dir="ltr">
                            {faKg(pair.receivedKg)} / {faKg(pair.weightKg)} kg
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {currentDeclaredPair?.completed && !editingBasketId && (
              <div className="space-y-2.5 rounded-2xl border-2 border-[#ebd39c] bg-[#fff8e7] p-3 text-[14px] font-bold text-[#8a5d0c]">
                <div>
                  وزن اعلام‌شده این ردیف تکمیل شده است ({faKg(currentDeclaredPair.receivedKg)} از {faKg(currentDeclaredPair.weightKg)} kg).
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {nextIncompletePair && (
                    <button
                      type="button"
                      onClick={() => {
                        setGrade(nextIncompletePair.grade);
                        if (nextIncompletePair.size) setSize(nextIncompletePair.size);
                      }}
                      className="min-h-[48px] flex-1 rounded-xl bg-[#176b50] px-4 text-[14px] font-bold text-white"
                    >
                      رفتن به ردیف بعدی ←
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setAllowOverExpected((v) => !v)}
                    className={`min-h-[48px] flex-1 rounded-xl border-2 px-4 text-[14px] font-bold ${
                      allowOverExpected
                        ? 'border-[#176b50] bg-[#e5f6ee] text-[#146e48]'
                        : 'border-[#d6b772] bg-white text-[#8a5d0c]'
                    }`}
                  >
                    {allowOverExpected ? '✓ ثبت مازاد فعال است' : 'ثبت مازاد وزن'}
                  </button>
                </div>
              </div>
            )}
          </Card>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1.05fr_1fr]">
          <Card className="p-5">
            <form onSubmit={handleReceiveOrUpdateBasket} className="mt-4 space-y-3">
              <div className="space-y-3">
              <div className="relative flex min-h-[42px] items-center justify-center px-12 sm:px-0">
                <span className="rounded-xl border-2 border-dashed border-[#29a574] bg-[#f4faf7] px-5 py-2 text-[15px] font-extrabold text-[#18302a]">
                  سبد را اسکن کنید
                </span>
                <span className="absolute left-0 rounded-full bg-[#dff3e9] px-3 py-1 text-[13px] font-bold text-[#0e6242]">
                  {faKg(deliveryBaskets.length + 1)}{expectedContainerCount > 0 ? ` / ${faKg(expectedContainerCount)}` : ''}
                </span>
              </div>

              {declaredPairProgress.length > 0 && (
                <div className="mt-2.5 space-y-2 border-t border-[#e6eeea] pt-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#5c726b]">وضعیت ردیف‌های اعلام‌شده:</span>
                    <span className="font-mono text-[11px] font-bold text-[#176b50]" dir="ltr">
                      {faKg(totalReceivedDeliveryKg)} / {faKg(effectiveExpectedTotalKg)} kg
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3">
                    {declaredPairProgress.map((pair, pairIdx) => {
                      const gLabel = gradeName(pair.grade);
                      const sLabel = pair.size ? sizeName(pair.size) : '';
                      const isActive = isDeclaredProductSelected && grade === pair.grade && (!pair.size || size === pair.size);
                      return (
                        <div
                          key={`${pair.grade}-${pair.size}-${pairIdx}`}
                          className={`flex aspect-square max-h-[180px] w-full flex-col items-center justify-center gap-1.5 rounded-2xl border-2 p-3 text-center ${
                            isActive
                              ? pair.completed
                                ? 'border-[#146e48] bg-[#146e48] text-white'
                                : 'border-[#176b50] bg-[#176b50] text-white'
                              : pair.completed
                                ? 'border-[#9fd5bc] bg-[#e5f6ee] text-[#146e48]'
                                : 'border-[#c8dad3] bg-[#f4faf7] text-[#174237]'
                          }`}
                        >
                          <span className="text-[16px] font-extrabold">
                            {pair.completed ? '✓ ' : ''}گرید {gLabel}{sLabel ? ` · اندازه ${sLabel}` : ''}
                          </span>
                          <span className="font-mono text-[22px] font-extrabold leading-none tabular-nums" dir="ltr">
                            {faKg(pair.receivedKg)} / {faKg(pair.weightKg)} kg
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  {currentDeclaredPair?.completed && !editingBasketId && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#ebd39c] bg-[#fff8e7] px-2.5 py-1.5 text-[12px] font-bold text-[#8a5d0c]">
                      <span>
                        وزن اعلام‌شده این ردیف تکمیل شده است ({faKg(currentDeclaredPair.receivedKg)} از {faKg(currentDeclaredPair.weightKg)} kg).
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {nextIncompletePair && (
                          <button
                            type="button"
                            onClick={() => {
                              setGrade(nextIncompletePair.grade);
                              if (nextIncompletePair.size) setSize(nextIncompletePair.size);
                            }}
                            className="!min-h-[28px] rounded-lg bg-[#176b50] px-2.5 py-0.5 text-[11px] font-bold text-white"
                          >
                            رفتن به ردیف بعدی ←
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setAllowOverExpected((v) => !v)}
                          className={`!min-h-[28px] rounded-lg border px-2.5 py-0.5 text-[11px] font-bold ${
                            allowOverExpected
                              ? 'border-[#176b50] bg-[#e5f6ee] text-[#146e48]'
                              : 'border-[#d6b772] bg-white text-[#8a5d0c]'
                          }`}
                        >
                          {allowOverExpected ? '✓ ثبت مازاد فعال است' : 'ثبت مازاد وزن'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <label htmlFor="rcv-product" className="text-[13px] font-bold text-[#425b52]">
                  محصول
                  <select
                    id="rcv-product"
                    aria-label="محصول"
                    value={product}
                    onChange={(e) => handleProductChange(e.target.value)}
                    className="mt-1 h-12 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-2.5 text-[14px]"
                  >
                    {products.map((p) => (
                      <option key={p.code} value={p.code}>{p.name || p.code}</option>
                    ))}
                  </select>
                </label>
                <label htmlFor="rcv-grade" className="text-[13px] font-bold text-[#425b52]">
                  <span className="inline-flex items-center gap-1.5">
                    <span>گرید</span>
                    <span className="rounded bg-[#dff3e9] px-1.5 py-0.5 text-[10px] font-extrabold text-[#0e6242]">کیفیت</span>
                  </span>
                  <select
                    id="rcv-grade"
                    aria-label="گرید"
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="mt-1 h-12 w-full rounded-xl border border-[#b7dcd0] bg-[#fbfdfc] px-2.5 text-[14px]"
                  >
                    {gradeSelectOptions.map((g) => (
                      <option key={g.code} value={g.code}>{g.name || gradeName(g.code)}</option>
                    ))}
                  </select>
                </label>
                <label htmlFor="rcv-size" className="text-[13px] font-bold text-[#425b52]">
                  <span className="inline-flex items-center gap-1.5">
                    <span>اندازه</span>
                    <span className="rounded bg-[#fff1cf] px-1.5 py-0.5 text-[10px] font-extrabold text-[#8a4b08]">ابعاد</span>
                  </span>
                  <select
                    id="rcv-size"
                    aria-label="اندازه"
                    value={size}
                    onChange={(e) => setSize(e.target.value)}
                    className="mt-1 h-12 w-full rounded-xl border border-[#e4d5ad] bg-[#fffcf8] px-2.5 text-[14px]"
                  >
                    {sizeSelectOptions.map((s) => (
                      <option key={s.code} value={s.code}>{s.name || sizeName(s.code)}</option>
                    ))}
                  </select>
                </label>
              </div>

              </div>
              <div className="terminal-receiving-capture-actions flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={busy || rowBlockedByCompletion}
                  onClick={async () => {
                    setCreatedSingleUse(null);
                    setSingleUseCapacityKg(25);
                    setSingleUseOpen(true);
                    const items = await api.masterData('singleUseTypes').catch(() => []);
                    const names = items.filter((x: any) => x.status === 'ACTIVE' && x.name !== 'ظرف یک‌بارمصرف' && x.name !== 'ظرف یکبار مصرف').map((x: any) => x.name);
                    if (names.length) {
                      setSingleUseTypeOptions(names);
                      setSingleUseType((prev) => (names.includes(prev) ? prev : names[0]));
                    }
                  }}
                  className="h-12 rounded-xl border border-[#176b50] bg-white px-4 text-[14px] font-bold text-[#176b50] hover:bg-[#eff8f5] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ظرف یک‌بارمصرف
                </button>
                <div className="min-w-[180px] flex-1">
                  <ActionButton type="submit" disabled={busy} fullWidth>
                    {busy
                      ? 'در حال ارسال به سرور...'
                      : editingBasketId
                        ? 'ذخیره'
                        : `ثبت سبد با وزن باسکول (${faKg(weightKg)} kg) ←`}
                  </ActionButton>
                </div>
              </div>
            </form>
          </Card>

          {!terminalMode && stage === 'review' && (
            <div className="col-span-full flex flex-wrap items-center gap-3 rounded-xl border border-[#ead995] bg-[#fff8e3] p-4">
              <div className="ml-auto">
                <h4 className="text-[15px] font-bold text-[#18302a]">کنترل نهایی</h4>
                <p className="text-[13px] text-[#6e654a]">
                  {expectedContainerCount === 0
                    ? 'وزن مورد انتظار برای این محموله ثبت نشده است.'
                    : deliveryBaskets.length < expectedContainerCount
                      ? `تعداد ثبت‌شده (${faKg(deliveryBaskets.length)}) کمتر از انتظار (${faKg(expectedContainerCount)}) است؛ برای ادامه می‌توانید برگردید یا اختلاف را آگاهانه ثبت کنید.`
                      : 'تعداد ظروف با انتظار محموله مطابقت دارد.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStage('capture')}
                className="h-11 rounded-lg border border-[#d8e4df] bg-white px-4 text-[13px] font-bold text-[#425b52]"
              >
                افزودن/اصلاح ظروف
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setStage('dispatch')}
                className="h-11 rounded-lg bg-[#176b50] px-5 text-[13px] font-bold text-white disabled:opacity-40"
              >
                ثبت نهایی
              </button>
            </div>
          )}

          {!terminalMode && (
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[17px] font-extrabold text-[#17342d]">
                سبدهای ثبت‌شده ({faKg(deliveryBaskets.length)})
              </h3>
              <button
                type="button"
                onClick={async () => {
                  const score = await api.deliveryFulfillment(activeDelivery.id).catch(() => null);
                  setFulfillment(score);
                }}
                className="rounded-lg border border-[#cbd8d2] px-3 py-1 text-[13px] font-bold text-[#174237] hover:bg-[#f4f8f6]"
              >
                کارنامه تطابق فروشنده
              </button>
            </div>

            {deliveryBaskets.length === 0 ? (
              <EmptyState>هنوز سبدی برای این تحویل توزین نشده است.</EmptyState>
            ) : (
              <div className="max-h-[380px] space-y-2 overflow-auto">
                {deliveryBaskets.map((b) => {
                  const containerCode = containers.find((c) => c.id === b.containerId)?.code || b.containerCode || '—';
                  const canModify = b.status === 'RECEIVED';
                  const lockedTitle = 'این سبد وارد مراحل بعدی شده و از دریافت قابل تغییر نیست';
                  return (
                    <div key={b.id} className="rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <b className="font-mono text-[15px] text-[#17342d]">{b.rootBatchCode || b.code}{b.exceptionalOverrides?.length ? <span aria-hidden="true" title="استثنا" className="mr-1">🔸</span> : null}</b>
                          <span className="mx-2 text-[13px] text-[#4e6059]">ظرف: {containerCode}</span>
                          <StatusBadge text={statusLabel(b.status)} tone={b.status === 'CANCELLED' ? 'bad' : canModify ? 'good' : 'warn'} />
                          {b.exceptionalOverrides?.length ? <span title={b.exceptionalOverrides.at(-1)?.reason || 'استثنا'} className="mr-1 rounded-full bg-[#fff3d6] px-1.5 py-0.5 text-[12px] font-bold text-[#8a4b08]">استثنا · {exceptionDestinations.find(([code]) => code === b.exceptionalOverrides.at(-1)?.after?.zone)?.[1] || b.exceptionalOverrides.at(-1)?.after?.zone || "مقصد ثبت‌شده"}</span> : null}
                        </div>
                        <b className="font-mono text-[16px] text-[#176b50]">{faKg(b.weightKg)} kg</b>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[13px] text-[#4e6059]">
                        <span>
                          {products.find((p) => p.code === b.product)?.name || b.product} ·{' '}
                          {isTerminalOnlyBasket(b)
                            ? <span className="font-bold text-[#8a4b08]">ثبت خاک (ارسال به مدیر)</span>
                            : <><span className="font-bold text-[#0e6242]">گرید {gradeName(b.grade)}</span>{b.size ? <> · <span className="font-bold text-[#8a4b08]">اندازه {sizeName(b.size)}</span></> : ''}</>}
                          {' '}· {dtTehran(b.createdAt)}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            disabled={!canModify}
                            title={!canModify ? lockedTitle : undefined}
                            onClick={() => {
                              setEditingBasketId(b.id);
                              setProduct(b.product || product);
                              setGrade(b.grade || grade);
                              setSize(b.size || size);
                            }}
                            className="rounded border border-[#cbd8d2] bg-white px-2 py-1 text-[13px] font-bold text-[#174237] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            ویرایش
                          </button>
                          {completedDelivery && (
                            <button
                              type="button"
                              disabled={!canModify}
                              title={!canModify ? lockedTitle : undefined}
                              onClick={() => {
                                setPostConfirmBasket(b);
                                setProduct(b.product || product);
                                setGrade(b.grade || grade);
                                setSize(b.size || size);
                                setPostConfirmManualKg(String(b.weightKg || ''));
                              }}
                              className="rounded border border-[#cbd8d2] bg-white px-2 py-1 text-[13px] font-bold text-[#176b50] disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              اصلاح
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={!canModify}
                            title={!canModify ? lockedTitle : undefined}
                            onClick={() => { setExceptionReturnToList(false); setExceptionReason(''); setExceptionScope('single'); setOverrideBasket(b); }}
                            className="rounded border border-[#e6d1a5] bg-[#fffaf0] px-2 py-1 text-[13px] font-bold text-[#8a5d0c] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            تصمیم استثنایی
                          </button>
                          <button
                            type="button"
                            disabled={!canModify}
                            title={!canModify ? lockedTitle : undefined}
                            onClick={() => setPendingCancelBasketId(b.id)}
                            className="rounded border border-[#efc4c4] bg-white px-2 py-1 text-[13px] font-bold text-[#a62b2b] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            لغو
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {fulfillment && (
              <div className="mt-4 rounded-xl border border-[#c8e1d7] bg-[#eff8f5] p-3 text-[14px]">
                <b>کارنامه تطابق:</b> دریافت {faKg(fulfillment.receivedTotalKg)} kg
                {fulfillment.expectedTotalKg != null && ` از ${faKg(fulfillment.expectedTotalKg)} kg (${fulfillment.receivingFulfillmentPercent ?? '—'}%)`}
              </div>
            )}
          </Card>
          )}
        </div>
      )}

      <ModalDialog
        open={Boolean(postConfirmBasket)}
        title={`ویرایش سبد تأییدشده ${postConfirmBasket?.code || ''}`}
        onClose={() => setPostConfirmBasket(null)}
      >
        <form onSubmit={handlePostConfirmSubmit} className="space-y-3">
          <label className="flex items-center gap-2 text-[14px] font-bold text-[#17342d]">
            <input
              type="checkbox"
              checked={postConfirmReweigh}
              onChange={(e) => setPostConfirmReweigh(e.target.checked)}
            />
            توزین مجدد از باسکول آنلاین ({faKg(weightKg)} kg)
          </label>
          {!postConfirmReweigh && (
            <label className="block text-[14px] font-bold text-[#425b52]">
              وزن اصلاحی (kg)
              <input
                type="number"
                step="0.001"
                min="0.001"
                value={postConfirmManualKg}
                onChange={(e) => setPostConfirmManualKg(e.target.value)}
                className="mt-1 h-11 w-full rounded-lg border border-[#cbd9d3] px-3"
                dir="ltr"
              />
            </label>
          )}
          <label className="block text-[14px] font-bold text-[#425b52]">
            دلیل اصلاح ({receivingPolicy.requireReason ? 'الزامی' : 'اختیاری'})
            <input
              value={postConfirmReason}
              onChange={(e) => setPostConfirmReason(e.target.value)}
              required={receivingPolicy.requireReason}
              className="mt-1 h-11 w-full rounded-lg border border-[#cbd9d3] px-3"
            />
          </label>
          <ActionButton type="submit" disabled={busy} fullWidth>
            ثبت اصلاح پس از تأیید
          </ActionButton>
        </form>
      </ModalDialog>

      <ModalDialog
        open={Boolean(overrideBasket)}
        title={exceptionResult ? 'نتیجهٔ ثبت استثنا' : 'ثبت نشان استثنا'}
        onClose={() => { setOverrideBasket(null); setExceptionReason(''); setExceptionResult(null); setExceptionError(''); if (exceptionReturnToList) setShowBasketList(true); setExceptionReturnToList(false); }}
      >
        {exceptionResult ? (
          <div className="space-y-4 text-center">
            <div className={`rounded-xl border p-5 ${exceptionResult.pending ? 'border-[#ead995] bg-[#fff8e3]' : 'border-[#b9dfca] bg-[#eaf6f0]'}`}>
              <div className="text-4xl" aria-hidden="true">{exceptionResult.pending ? '◷' : '✓'}</div>
              <b className="mt-2 block text-[19px] text-[#17342d]">{exceptionResult.pending ? 'درخواست استثنا ثبت شد و منتظر تأیید است' : 'استثنا با موفقیت ثبت شد 🔸'}</b>
              <p className="mt-2 text-[14px] text-[#425b52]">{faKg(exceptionResult.count)} سبد · مقصد: {exceptionResult.destination}</p>
              <p className="mt-1 text-[13px] text-[#5c726b]">{exceptionResult.pending ? 'نشان 🔸 پس از تأیید روی سبدها ظاهر می‌شود.' : 'نشان 🔸 کنار کد سبدهای استثناگرفته دیده می‌شود.'}</p>
            </div>
            <ActionButton type="button" fullWidth onClick={() => { setOverrideBasket(null); setExceptionResult(null); setExceptionReason(''); if (exceptionReturnToList) setShowBasketList(true); setExceptionReturnToList(false); }}>مشاهدهٔ سبدها</ActionButton>
          </div>
        ) : (
        <form onSubmit={handleExceptionalOverride} className="space-y-4">
          {exceptionError && <NoticeBanner tone="error">{exceptionError}</NoticeBanner>}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setExceptionScope('delivery')} className={`h-12 rounded-xl border-2 font-bold ${exceptionScope === 'delivery' ? 'border-[#176b50] bg-[#eaf6f0]' : 'border-[#cbd9d3] bg-white'}`}>کل بچ</button>
            <button type="button" onClick={() => setExceptionScope('single')} className={`h-12 rounded-xl border-2 font-bold ${exceptionScope === 'single' ? 'border-[#176b50] bg-[#eaf6f0]' : 'border-[#cbd9d3] bg-white'}`}>تک‌تک سبدها</button>
          </div>
          <p className="text-[14px] text-[#425b52]">{exceptionScope === 'delivery' ? 'همهٔ سبدهای این تحویل به مقصد انتخاب‌شده می‌روند و نشان استثنا می‌گیرند.' : 'فقط همین سبد به مقصد انتخاب‌شده می‌رود و نشان استثنا می‌گیرد.'}</p>
          <div>
            <b className="mb-2 block text-[14px] text-[#425b52]">بخش استثنا</b>
            <div className="flex flex-wrap gap-2">
              {exceptionDestinations.map(([value, label]) => (
                <button key={value} type="button" onClick={() => setOverrideDest(value)} className={`h-12 rounded-xl border px-4 text-[15px] font-bold ${overrideDest === value ? 'border-[#176b50] bg-[#176b50] text-white' : 'border-[#cbd9d3] bg-white text-[#425b52]'}`}>
                  {label}
                </button>
              ))}
            </div>
          </div>
          <label className="block text-[14px] font-bold text-[#425b52]">
            دلیل استثنا
            <input value={exceptionReason} onChange={(e) => setExceptionReason(e.target.value)} className="mt-1 h-12 w-full rounded-xl border border-[#cbd9d3] bg-white px-3 text-[14px]" />
          </label>
          <ActionButton type="submit" disabled={busy || !overrideDest} fullWidth>
            ثبت استثنا
          </ActionButton>
        </form>
        )}
      </ModalDialog>

      <PagedModal
        open={showBasketList}
        title="سبدهای ثبت‌شده · مشاهده و اصلاح"
        subtitle={`${faKg(newestFirstBaskets.length)} سبد`}
        page={basketPage}
        pageSize={4}
        totalCount={newestFirstBaskets.length}
        onPageChange={setBasketPage}
        onClose={() => setShowBasketList(false)}
        headerCols={['#', 'کد سبد', 'محصول / گرید', 'وزن خالص', 'عملیات']}
        gridTemplate=".35fr 1.1fr 1.25fr .85fr 1.45fr"
      >
        {newestFirstBaskets.slice(basketPage * 4, (basketPage + 1) * 4).map((b, idx) => {
          const containerCode = containers.find((c) => c.id === b.containerId)?.code || b.containerCode || '—';
          const productLabel = products.find((p) => p.code === b.product)?.name || b.product;
          const gradeLabel = gradeName(b.grade);
          const sizeLabel = sizeName(b.size);
          const canModify = b.status === 'RECEIVED';
          const lockedTitle = 'این سبد وارد مراحل بعدی شده و از دریافت قابل تغییر نیست';
          return (
            <React.Fragment key={b.id}>
              <div className="space-y-2 border-t border-[#edf2ef] p-3 text-[13px] sm:hidden">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-[#edf2ef] px-2 py-0.5 text-[12px] font-extrabold tabular-nums">{newestFirstBaskets.length - (basketPage * 4 + idx)}</span>
                    <b className="font-mono text-[16px] font-extrabold break-all text-[#17342d]" dir="ltr">{containerCode}</b>
                    {!canModify && <StatusBadge text={statusLabel(b.status)} tone="warn" />}
                  </div>
                  <b className="font-mono text-[17px] font-extrabold tabular-nums text-[#176b50]" dir="ltr">{faKg(b.weightKg)} kg</b>
                </div>
                <div className="text-[12px] text-[#425b52] break-words">
                  {productLabel} · {isTerminalOnlyBasket(b)
                    ? <span className="font-bold text-[#8a4b08]">ثبت خاک (ارسال به مدیر)</span>
                    : <><span className="font-bold text-[#0e6242]">گرید {gradeLabel}</span>{sizeLabel ? <> · <span className="font-bold text-[#8a4b08]">اندازه {sizeLabel}</span></> : ''}</>}
                  {b.exceptionalOverrides?.length ? (
                    <span className="mr-1 inline-block rounded-full bg-[#fff3d6] px-1.5 py-0.5 text-[12px] font-bold text-[#8a4b08]">
                      استثنا · {exceptionDestinations.find(([code]) => code === b.exceptionalOverrides.at(-1)?.after?.zone)?.[1] || b.exceptionalOverrides.at(-1)?.after?.zone || 'مقصد ثبت‌شده'}
                    </span>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  {!completedDelivery ? (
                    <button
                      type="button"
                      disabled={!canModify}
                      title={!canModify ? lockedTitle : 'ویرایش'}
                      aria-label="ویرایش"
                      onClick={() => {
                        setEditingBasketId(b.id);
                        setProduct(b.product || product);
                        setGrade(b.grade || grade);
                        setSize(b.size || size);
                        setShowBasketList(false);
                      }}
                      className="flex h-12 min-h-[48px] flex-1 items-center justify-center rounded-xl border border-[#cbd8d2] bg-white text-[#174237] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {renderEditIcon()}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canModify}
                      title={!canModify ? lockedTitle : 'اصلاح'}
                      aria-label="اصلاح"
                      onClick={() => {
                        setPostConfirmBasket(b);
                        setProduct(b.product || product);
                        setGrade(b.grade || grade);
                        setSize(b.size || size);
                        setPostConfirmManualKg(String(b.weightKg || ''));
                        setShowBasketList(false);
                      }}
                      className="flex h-12 min-h-[48px] flex-1 items-center justify-center rounded-xl border border-[#cbd8d2] bg-white text-[#176b50] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {renderEditIcon()}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!canModify}
                    title={!canModify ? lockedTitle : 'استثنا'}
                    aria-label="استثنا"
                    onClick={() => {
                      setExceptionReturnToList(true);
                      setExceptionReason('');
                      setExceptionScope('single');
                      setOverrideBasket(b);
                      setShowBasketList(false);
                    }}
                    className="flex h-12 min-h-[48px] flex-1 items-center justify-center rounded-xl border border-[#e6d1a5] bg-[#fffaf0] text-[#8a5d0c] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {renderExceptionIcon()}
                  </button>
                  <button
                    type="button"
                    disabled={!canModify}
                    title={!canModify ? lockedTitle : 'لغو'}
                    aria-label="لغو"
                    onClick={() => setPendingCancelBasketId(b.id)}
                    className="flex h-12 min-h-[48px] flex-1 items-center justify-center rounded-xl border border-[#efc4c4] bg-white text-[#a62b2b] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {renderCancelIcon()}
                  </button>
                </div>
              </div>
              <div
                className="hidden items-center border-t border-[#edf2ef] px-4 py-2.5 text-[13px] sm:grid"
                style={{ gridTemplateColumns: '.35fr 1.1fr 1.25fr .85fr 1.45fr' }}
              >
                <span className="font-bold tabular-nums">{newestFirstBaskets.length - (basketPage * 4 + idx)}</span>
                <b className="text-right font-mono text-[15px] font-extrabold break-all text-[#17342d]" dir="ltr">{containerCode}{b.exceptionalOverrides?.length ? <span aria-label="استثنا" title="استثنا" className="mr-1 inline-block h-2 w-2 rounded-full bg-[#b45309]" /> : null}</b>
                <span className="break-words">{productLabel} · {isTerminalOnlyBasket(b)
                  ? <span className="font-bold text-[#8a4b08]">ثبت خاک (ارسال به مدیر)</span>
                  : <><span className="font-bold text-[#0e6242]">گرید {gradeLabel}</span>{sizeLabel ? <> · <span className="font-bold text-[#8a4b08]">اندازه {sizeLabel}</span></> : ''}</>}
                  {!canModify ? <span className="mr-1 inline-block"><StatusBadge text={statusLabel(b.status)} tone="warn" /></span> : null}{b.exceptionalOverrides?.length ? <span title={b.exceptionalOverrides.at(-1)?.reason || 'استثنا'} className="mr-1 inline-block rounded-full bg-[#fff3d6] px-1.5 py-0.5 text-[12px] font-bold text-[#8a4b08]">استثنا · {exceptionDestinations.find(([code]) => code === b.exceptionalOverrides.at(-1)?.after?.zone)?.[1] || b.exceptionalOverrides.at(-1)?.after?.zone || "مقصد ثبت‌شده"}</span> : null}</span>
                <b className="text-right font-mono text-[16px] font-extrabold tabular-nums text-[#176b50]" dir="ltr">{faKg(b.weightKg)} kg</b>
                <div className="flex items-center gap-1.5">
                  {!completedDelivery && (
                  <button
                    type="button"
                    disabled={!canModify}
                    title={!canModify ? lockedTitle : 'ویرایش'}
                    aria-label="ویرایش"
                    onClick={() => {
                      setEditingBasketId(b.id);
                      setProduct(b.product || product);
                      setGrade(b.grade || grade);
                      setSize(b.size || size);
                      setShowBasketList(false);
                    }}
                    className="flex h-12 w-12 min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#cbd8d2] bg-white text-[#174237] hover:bg-[#eff8f5] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {renderEditIcon()}
                  </button>
                  )}
                  {completedDelivery && (
                    <button
                      type="button"
                      disabled={!canModify}
                      title={!canModify ? lockedTitle : 'اصلاح'}
                      aria-label="اصلاح"
                      onClick={() => {
                        setPostConfirmBasket(b);
                        setProduct(b.product || product);
                        setGrade(b.grade || grade);
                        setSize(b.size || size);
                        setPostConfirmManualKg(String(b.weightKg || ''));
                        setShowBasketList(false);
                      }}
                      className="flex h-12 w-12 min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#cbd8d2] bg-white text-[#176b50] hover:bg-[#eff8f5] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {renderEditIcon()}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={!canModify}
                    title={!canModify ? lockedTitle : 'استثنا'}
                    aria-label="استثنا"
                    onClick={() => {
                      setExceptionReturnToList(true);
                      setExceptionReason('');
                      setExceptionScope('single'); setOverrideBasket(b);
                      setShowBasketList(false);
                    }}
                    className="flex h-12 w-12 min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#e6d1a5] bg-[#fffaf0] text-[#8a5d0c] hover:bg-[#fff3d6] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {renderExceptionIcon()}
                  </button>
                  <button
                    type="button"
                    disabled={!canModify}
                    title={!canModify ? lockedTitle : 'لغو'}
                    aria-label="لغو"
                    onClick={() => setPendingCancelBasketId(b.id)}
                    className="flex h-12 w-12 min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#efc4c4] bg-white text-[#a62b2b] hover:bg-[#fff1f1] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {renderCancelIcon()}
                  </button>
                </div>
              </div>
            </React.Fragment>
          );
        })}
      </PagedModal>

      <ModalDialog
        open={singleUseOpen}
        title="ساخت ظرف یک‌بارمصرف و چاپ QR"
        onClose={() => {
          setSingleUseOpen(false);
          setCreatedSingleUse(null);
        }}
        maxWidthClass="max-w-[440px]"
      >
        {!createdSingleUse ? (
          <div className="space-y-3">
            <div className="block text-[14px] font-bold text-[#425b52]">
              نوع ظرف یک‌بارمصرف
              <button
                type="button"
                aria-label="تغییر نوع ظرف یک‌بارمصرف"
                disabled={singleUseTypeOptions.length < 2}
                onClick={() => setSingleUseType((current) => {
                  const index = singleUseTypeOptions.indexOf(current);
                  return singleUseTypeOptions[(index + 1) % singleUseTypeOptions.length];
                })}
                className="mt-1.5 flex h-12 w-full items-center rounded-lg border border-[#d9e3de] bg-white px-3 text-right text-[14px] text-[#18302a] disabled:cursor-default"
              >
                {singleUseType || singleUseTypeOptions[0] || 'نوعی ثبت نشده است'}
              </button>
            </div>
            <label className="block text-[14px] font-bold text-[#425b52]">
              ظرفیت مجاز (kg)
              <div className="mt-1.5 grid h-12 grid-cols-[48px_1fr_48px] overflow-hidden rounded-lg border border-[#d9e3de] bg-white">
                <button
                  type="button"
                  aria-label="کاهش ظرفیت ظرف یک‌بارمصرف"
                  onClick={() => setSingleUseCapacityKg((v) => Math.max(5, v - 5))}
                  className="border-l border-[#d9e3de] text-[24px] font-bold text-[#176b50]"
                >
                  −
                </button>
                <b className="grid place-items-center font-mono text-[18px] text-[#18302a]">{singleUseCapacityKg}</b>
                <button
                  type="button"
                  aria-label="افزایش ظرفیت ظرف یک‌بارمصرف"
                  onClick={() => setSingleUseCapacityKg((v) => v + 5)}
                  className="border-r border-[#d9e3de] text-[22px] font-bold text-[#176b50]"
                >
                  ＋
                </button>
              </div>
            </label>
            <div className="rounded-lg bg-[#fff8e3] p-2.5 text-[13px] text-[#765b15]">
              برای ظرف یک‌بارمصرف در سرور شناسه یکتا ساخته می‌شود و QR آن برای چاپ و اسکن آماده می‌گردد.
            </div>
            <ActionButton fullWidth disabled={busy} onClick={handleCreateSingleUse}>
              {busy ? 'در حال ثبت...' : 'ایجاد شناسه و چاپ QR'}
            </ActionButton>
          </div>
        ) : (
          <div className="receiving-single-use-result space-y-4">
            <div className="rounded-t-xl border border-b-0 border-[#b9ddce] bg-[#edf8f3] pt-3 flex justify-center">
              <div className="border-4 border-[#18302a] bg-white p-1.5">
                <QrCodeImage value={createdSingleUse.code} size={112} />
              </div>
            </div>
            <div className="flex flex-col justify-between gap-3">
              <div className="-mt-4 rounded-b-xl border border-t-0 border-[#b9ddce] bg-[#edf8f3] p-3 text-center">
                <small className="block text-[13px] text-[#4d6b60]">شناسه ظرف در سرور ثبت شد</small>
                <b className="my-1 block font-mono text-[22px] text-[#133a31]" dir="ltr">
                  {createdSingleUse.code}
                </b>
                <span className="mt-1 inline-block rounded-full bg-[#d9f3e7] px-3 py-1 text-[12px] font-bold text-[#176b50]">
                  ✓ QR آماده چاپ و اسکن
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => printQrLabel(createdSingleUse.code, singleUseType || createdSingleUse.typeName || '')}
                  className="flex-1 rounded-lg border border-[#cbd8d2] bg-white py-2 text-[13px] font-bold text-[#174237]"
                >
                  چاپ لیبل
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCreateSingleUse}
                  className="flex-1 rounded-lg border border-[#cbd8d2] bg-white py-2 text-[13px] font-bold text-[#174237] disabled:opacity-50"
                >
                  ساخت مجدد
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    await handleReceiveOrUpdateBasket(undefined, createdSingleUse.code);
                    setSingleUseOpen(false);
                    setCreatedSingleUse(null);
                  }}
                  className="flex-[1.5] rounded-lg bg-[#176b50] py-2 text-[14px] font-bold text-white disabled:opacity-50"
                >
                  استفاده
                </button>
              </div>
            </div>
          </div>
        )}
      </ModalDialog>

      <ConfirmModal
        open={Boolean(pendingCancelBasketId)}
        title="تأیید لغو سبد"
        message="آیا مطمئن هستید که این سبد لغو و از فهرست تحویل حذف شود؟"
        confirmLabel="لغو سبد"
        busy={busy}
        onCancel={() => setPendingCancelBasketId(null)}
        onConfirm={async () => {
          if (!pendingCancelBasketId) return;
          const id = pendingCancelBasketId;
          setPendingCancelBasketId(null);
          await handleCancelBasket(id);
        }}
      />

      {createdSingleUse?.code && (
        <SingleUseQrPrintPortal
          code={createdSingleUse.code}
          containerLabel={singleUseType || 'ظرف یک‌بارمصرف'}
          tareLabel={`ظرفیت: ${createdSingleUse.capacityKg} kg`}
        />
      )}
    </div>
  );
}

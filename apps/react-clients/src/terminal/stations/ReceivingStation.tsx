import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../core/auth';
import { dtTehran, faKg, statusLabel, translateOperationalError } from '../../core/format';
import { useLiveScale } from '../../core/scale';
import { useScannerField } from '../../core/scanner';
import { QrCodeImage, SingleUseQrPrintPortal } from '../../shared/QrCode';
import { ScannerInput } from '../../shared/ScannerInput';
import { ActionButton, Card, EmptyState, ModalDialog, NoticeBanner, PagedModal, StatusBadge, TrashIcon } from '../../shared/UIPrimitives';

interface ExpectedRow {
  id: number;
  grade: string;
  expectedKg: string;
}

export function ReceivingStation({
  initialScanCode = '',
  terminalMode = false,
  onRegisterStepBack,
}: {
  initialScanCode?: string;
  terminalMode?: boolean;
  onRegisterStepBack?: (handler: (() => boolean) | null) => void;
}) {
  const { api, claims, sessionId, ensureSession } = useAuth();
  const { weightKg, setActiveCode, captureMeasurement, refreshDevices } = useLiveScale();
  const scanner = useScannerField(initialScanCode);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'warn' | 'error' | 'success'; text: string } | null>(null);

  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [grades, setGrades] = useState<any[]>([]);
  const [sizes, setSizes] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [containers, setContainers] = useState<any[]>([]);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [exceptions, setExceptions] = useState<any[]>([]);
  const [configs, setConfigs] = useState<any[]>([]);

  // Step 1: Delivery form & 5-stage Figma flow (setup -> capture -> review -> dispatch -> done)
  const [stage, setStage] = useState<'setup' | 'capture' | 'review' | 'dispatch' | 'done'>('setup');
  const [supplierCode, setSupplierCode] = useState('');
  const [expectedContainerCount, setExpectedContainerCount] = useState(10);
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
  const [overrideStatus, setOverrideStatus] = useState('QUARANTINED');
  const [overrideDest, setOverrideDest] = useState('');
  const [overrideReason, setOverrideReason] = useState('');
  const [viewingDeliveryStep, setViewingDeliveryStep] = useState(false);

  // Touch-friendly terminal basket paged modal & single-use container creation
  const [showBasketList, setShowBasketList] = useState(false);
  const [basketPage, setBasketPage] = useState(0);
  const [singleUseOpen, setSingleUseOpen] = useState(false);
  const [singleUseCapacityKg, setSingleUseCapacityKg] = useState(25);
  const [createdSingleUse, setCreatedSingleUse] = useState<any>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const currentSessionId = await ensureSession(undefined, 'RECEIVING').catch(() => sessionId || '');
      const [sup, prod, gr, sz, zn, cont, deliv, inv, exc, cfg] = await Promise.all([
        api.masterData('suppliers'),
        api.masterData('products'),
        api.masterData('grades'),
        api.masterData('sizes'),
        api.masterData('zones'),
        api.containers(),
        api.deliveries(),
        api.inventory(),
        api.exceptions().catch(() => []),
        api.configurations().catch(() => []),
      ]);
      setSuppliers(sup);
      setProducts(prod);
      setGrades(gr);
      setSizes(sz);
      setZones(zn);
      setContainers(cont);
      setDeliveries(deliv);
      setInventory(inv);
      setExceptions(exc);
      setConfigs(cfg);

      setSupplierCode((prev) => prev || sup[0]?.code || '');
      setProduct((prev) => prev || prod[0]?.code || '');
      setGrade((prev) => prev || gr[0]?.code || '');
      setSize((prev) => prev || sz[0]?.code || '');
      if (gr[0]?.code) {
        setExpectedRows((prev) =>
          prev.map((row, idx) => (idx === 0 && !row.grade ? { ...row, grade: gr[0].code } : row)),
        );
      }
      if (zn.length) {
        setColdDestination((prev) => {
          if (prev && zn.some((z: any) => z.code === prev)) return prev;
          return (
            zn.find((z: any) => z.code === 'COLD_ROOM_DIRTY')?.code ||
            zn.find((z: any) => z.code !== 'RECEIVING')?.code ||
            'COLD_ROOM_DIRTY'
          );
        });
      }

      const myOpen = currentSessionId
        ? deliv.find((d: any) => d.status === 'OPEN' && d.sessionId === currentSessionId)
        : null;
      setActiveDeliveryId((prev) => {
        if (prev && deliv.some((d: any) => d.id === prev && d.status === 'OPEN' && d.sessionId === currentSessionId)) {
          return prev;
        }
        return myOpen?.id || '';
      });
      if (myOpen) {
        setStage((prev) => (prev === 'setup' ? 'capture' : prev));
      }
      await refreshDevices();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setLoading(false);
    }
  }, [api, ensureSession, refreshDevices, sessionId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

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

  const completedDelivery = useMemo(
    () => (completedDeliveryId ? deliveries.find((d) => d.id === completedDeliveryId && d.status === 'COMPLETED') || null : null),
    [deliveries, completedDeliveryId],
  );

  const currentShownDelivery = completedDelivery || activeDelivery;

  const deliveryBaskets = useMemo(() => {
    if (!currentShownDelivery) return [];
    const ids = new Set((currentShownDelivery.baskets || []).map((b: any) => b.batchId || b.id));
    return inventory.filter((item) => item.deliveryId === currentShownDelivery.id || ids.has(item.id));
  }, [currentShownDelivery, inventory]);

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
        setCompletedDeliveryId('');
        setFulfillment(null);
        setStage('setup');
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
    editingExpected,
    editingBasketId,
    completedDelivery,
    activeDelivery,
    viewingDeliveryStep,
    stage,
    terminalMode,
  ]);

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

  const openExpectedTotalKg = useMemo(
    () => openExpectedRows.reduce((acc, row) => acc + (Number(row.expectedKg) > 0 ? Number(row.expectedKg) : 0), 0),
    [openExpectedRows],
  );

  const gradeName = useCallback(
    (code: string) => grades.find((g) => g.code === code)?.name || code,
    [grades],
  );

  const receivingPolicy = useMemo(() => {
    const cfg = configs.find((c) => c.scope === 'RECEIVING' && c.status === 'ACTIVE')?.values || {};
    const allowedRoles: string[] = Array.isArray(cfg.postConfirmEditAllowedRoles) && cfg.postConfirmEditAllowedRoles.length
      ? cfg.postConfirmEditAllowedRoles
      : ['RECEIVING_OPERATOR', 'STORAGE_OPERATOR', 'SUPERVISOR', 'MANAGER', 'ADMIN'];
    const roles = claims.roles || [];
    const canPostEdit = roles.includes('ADMIN') || roles.some((r) => allowedRoles.includes(r));
    return { canPostEdit, requireReason: cfg.requirePostConfirmEditReason === true };
  }, [claims.roles, configs]);

  const addExpectedRow = () => {
    setExpectedRows((prev) => [...prev, { id: Date.now() + prev.length, grade: grades[0]?.code || '', expectedKg: '' }]);
  };

  const updateExpectedRow = (id: number, field: 'grade' | 'expectedKg', val: string) => {
    setExpectedRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: val } : r)));
  };

  const removeExpectedRow = (id: number) => {
    setExpectedRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
  };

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
        .map((r) => ({ grade: r.grade, weightKg: Number(r.expectedKg) }));
      await api.updateDeliveryExpected(activeDelivery.id, {
        sessionId: sid,
        expectedGradeWeights: validExpected,
      });
      setEditingExpected(false);
      setNotice({
        tone: 'success',
        text: validExpected.length
          ? 'وزن و گرید مورد انتظار تحویل با موفقیت به‌روزرسانی شد.'
          : 'وزن و گرید مورد انتظار تحویل پاک شد.',
      });
      await loadAll();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleStartDelivery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierCode) {
      setNotice({ tone: 'warn', text: 'ابتدا تأمین‌کننده را انتخاب کنید.' });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const sid = await ensureSession(undefined, 'RECEIVING');
      const validExpected = expectedRows
        .filter((r) => r.grade && Number(r.expectedKg) > 0)
        .map((r) => ({ grade: r.grade, weightKg: Number(r.expectedKg) }));
      const created = await api.startDelivery({
        supplierCode,
        sessionId: sid,
        ...(validExpected.length ? { expectedGradeWeights: validExpected } : {}),
      });
      setCompletedDeliveryId('');
      setFulfillment(null);
      setViewingDeliveryStep(false);
      setActiveDeliveryId(created.id);
      setStage('capture');
      setNotice({ tone: 'success', text: `تحویل ${created.code} با موفقیت باز شد.` });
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

  const handleReceiveOrUpdateBasket = async (e: React.FormEvent) => {
    e.preventDefault();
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
        setNotice({ tone: 'success', text: 'سبد با موفقیت ویرایش شد.' });
      } else {
        if (!scanner.scanVerified || !scanner.value.trim()) {
          throw new Error('اسکن سخت‌افزاری QR سبد الزامی است');
        }
        const container = containers.find((c) => c.code === scanner.value.trim());
        if (!container) {
          throw new Error(`ظرف با کد ${scanner.value.trim()} در رجیستری پیدا نشد`);
        }
        const measurement = await captureMeasurement({
          purpose: 'RECEIVING',
          rawReadingKg: weightKg,
          containerId: container.id,
          containerCode: container.code,
          requireContainer: true,
        });
        await api.receiveBasket({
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
        setNotice({ tone: 'success', text: `سبد ${container.code} با وزن ${faKg(measurement.weightKg)} kg ثبت شد.` });
      }
      await loadAll();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteAndMoveToCold = async () => {
    const target = completedDelivery || activeDelivery;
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
      setNotice({ tone: 'success', text: `دریافت و انتقال به ${coldDestination} تکمیل شد.` });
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
      setNotice({ tone: 'success', text: `تحویل ${targetCode} تکمیل شد.` });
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
      await api.moveDeliveryToColdStorage(deliveryTarget.id, {
        sessionId: sid,
        destination: coldDestination,
        zone: coldDestination,
      });
      setColdRoomOn(false);
      setStage('done');
      setNotice({ tone: 'success', text: `ظرف‌های تحویل به ${coldDestination} منتقل شدند.` });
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
      setNotice({ tone: 'info', text: 'سبد لغو شد.' });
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
      setNotice({ tone: 'success', text: 'اصلاح پس از تأیید ثبت شد.' });
      await loadAll();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleExceptionalOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!overrideBasket) return;
    setBusy(true);
    setNotice(null);
    try {
      const sid = await ensureSession(undefined, 'RECEIVING');
      await api.applyExceptionalBatchOverride(overrideBasket.id, {
        sessionId: sid,
        targetStatus: overrideStatus,
        ...(overrideDest ? { destination: overrideDest } : {}),
        reason: overrideReason,
      });
      setOverrideBasket(null);
      setOverrideReason('');
      setNotice({ tone: 'success', text: 'تصمیم استثنایی روی بچ اعمال شد.' });
      await loadAll();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleCreateSingleUse = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const created = await api.createContainer({
        type: 'SINGLE_USE',
        capacityKg: Math.max(1, Number(singleUseCapacityKg || 25)),
        zone: 'RECEIVING',
        designatedZones: ['RECEIVING'],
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
    return <div className="p-8 text-center text-[13px] text-[#718079]">در حال بارگذاری داده‌های دریافت از سرور...</div>;
  }

  return (
    <div className={terminalMode ? 'mx-auto max-w-[1280px] space-y-2 p-2' : 'mx-auto max-w-[1280px] space-y-4 p-4'} dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}

      {shortageAlerts.length > 0 && (
        <NoticeBanner tone="warn">
          <b>هشدار کمبود بحرانی وزن ({shortageAlerts.length} مورد):</b>{' '}
          {shortageAlerts.map((a) => `${a.productionArea || a.entityType}: ${a.note || ''}`).join(' | ')}
        </NoticeBanner>
      )}

      {completedDelivery && (stage === 'done' || completedDelivery.coldStorageMovedAt) ? (
        <Card className={terminalMode ? 'p-3' : 'p-6'}>
          <div className={terminalMode ? 'flex items-center justify-center gap-3' : 'text-center'}>
            <div className={`${terminalMode ? 'h-11 w-11 text-[22px]' : 'mx-auto mb-3 h-14 w-14 text-[28px]'} flex shrink-0 items-center justify-center rounded-full bg-[#176b50] text-white`}>
              ✓
            </div>
            <div className={terminalMode ? 'text-right' : 'text-center'}>
              <h2 className={`font-extrabold text-[#18302a] ${terminalMode ? 'text-[18px]' : 'text-[22px]'}`}>
                دریافت و انتقال کامل شد
              </h2>
              {!terminalMode && (
                <p className="mt-1 text-[12px] text-[#718079]">
                  محموله {completedDelivery.code} به مقصد «{zones.find((z) => z.code === (completedDelivery.coldStorageZone || coldDestination))?.name || completedDelivery.coldStorageZone || coldDestination}» تحویل و در سیستم ثبت شد.
                </p>
              )}
            </div>
          </div>

          <div className={`grid grid-cols-3 gap-2 ${terminalMode ? 'my-3' : 'my-5'}`}>
            <div className="rounded-xl bg-[#f1f6f3] p-2.5 text-center">
              <small className="block text-[10px] text-[#718079]">تعداد ظروف</small>
              <b className="text-[13px] text-[#18302a]">{faKg(deliveryBaskets.length)}</b>
            </div>
            <div className="rounded-xl bg-[#f1f6f3] p-2.5 text-center">
              <small className="block text-[10px] text-[#718079]">روش انتقال</small>
              <b className="text-[13px] text-[#18302a]">کل بچ یکجا</b>
            </div>
            <div className="rounded-xl bg-[#f1f6f3] p-2.5 text-center">
              <small className="block text-[10px] text-[#718079]">موقعیت فعلی</small>
              <b className="text-[13px] text-[#176b50]">
                {zones.find((z) => z.code === (completedDelivery.coldStorageZone || coldDestination))?.name || completedDelivery.coldStorageZone || coldDestination}
              </b>
            </div>
          </div>

          <div className="mb-4 grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-xl border border-[#e2eae6] bg-white p-3 text-right text-[12px]">
            <div><small className="text-[#718079]">تأمین‌کننده: </small><b>{completedDelivery.supplierName || completedDelivery.supplierCode}</b></div>
            <div><small className="text-[#718079]">کد تحویل: </small><b className="font-mono">{completedDelivery.code}</b></div>
            <div><small className="text-[#718079]">دریافت نهایی: </small><b className="font-mono text-[#176b50]">{faKg(completedDelivery.receivedTotalKg)} kg</b></div>
            <div><small className="text-[#718079]">زمان ثبت: </small><b>{dtTehran(completedDelivery.completedAt || completedDelivery.startedAt)}</b></div>
          </div>

          {deliveryBaskets.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-1.5 text-right">
              <span className="py-1 text-[11px] font-bold text-[#718079]">سبدها:</span>
              {deliveryBaskets.map((b) => {
                const containerCode = containers.find((c) => c.id === b.containerId)?.code || b.containerCode || b.code;
                return (
                  <span key={b.id} className="rounded-full bg-[#eef5f1] px-2.5 py-1 text-[10px]">
                    <b className="font-mono">{containerCode}</b> · {faKg(b.weightKg)} kg
                  </span>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-2">
            <ActionButton secondary onClick={() => setStage('dispatch')}>
              مشاهده / اصلاح محموله
            </ActionButton>
            <ActionButton onClick={resetReceivingFlow}>
              دریافت محموله جدید
            </ActionButton>
          </div>
        </Card>
      ) : stage === 'dispatch' && (activeDelivery || completedDelivery) ? (
        <Card className={terminalMode ? 'p-4' : 'p-5'}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-[16px] font-extrabold text-[#18302a]">۴. محل فیزیکی و تحویل محموله</h3>
              <p className="mt-0.5 text-[11px] text-[#718079]">
                {(completedDelivery || activeDelivery)?.code} · {(completedDelivery || activeDelivery)?.supplierName || (completedDelivery || activeDelivery)?.supplierCode}
              </p>
            </div>
            <StatusBadge text={`${faKg(deliveryBaskets.length)} ظرف آماده تحویل`} tone="good" />
          </div>

          <label className="mt-4 block text-[11px] font-bold text-[#3a554c]">
            محل فیزیکی نگهداری
            <select
              value={coldDestination}
              onChange={(e) => setColdDestination(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-[#d9e3de] bg-white px-3 text-[12px] text-[#18302a] outline-none focus:border-[#176b50]"
            >
              {zones.filter((z) => z.code !== 'RECEIVING').map((z) => (
                <option key={z.code} value={z.code}>{z.name || z.code}</option>
              ))}
              {!zones.length && <option value="COLD_ROOM_DIRTY">سردخانه مثبت کثیف</option>}
            </select>
          </label>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setMoveMode('batch')}
              className={`rounded-xl border-2 p-3.5 text-right ${moveMode === 'batch' ? 'border-[#176b50] bg-[#eaf6f0]' : 'border-[#d8e4df] bg-white'}`}
            >
              <b className="block text-[12px] text-[#18302a]">انتقال کل بچ یکجا</b>
              <small className="text-[10px] text-[#5c726b]">ثبت قطعی در سردخانه مقصد</small>
            </button>
            <button
              type="button"
              disabled
              title="انتقال تک‌تک سبدها هنوز به API سردخانه متصل نشده است (TD-UI-01)"
              className="cursor-not-allowed rounded-xl border-2 border-[#e3ece8] bg-[#f8fbf9] p-3.5 text-right opacity-60"
            >
              <b className="block text-[12px] text-[#5c726b]">اسکن تک‌تک در همین صفحه</b>
              <small className="text-[10px] text-[#87968f]">هنوز آماده نیست (خارج از API فعلی)</small>
            </button>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <label
              className={`flex h-11 cursor-pointer items-center gap-2 rounded-lg border-2 px-4 text-[12px] ${
                coldRoomOn ? 'border-[#176b50] bg-[#eaf6f0] text-[#174237]' : 'border-[#d8e4df] bg-[#f8fbfa] text-[#5c726b]'
              }`}
            >
              <input
                type="checkbox"
                checked={coldRoomOn}
                onChange={(e) => setColdRoomOn(e.target.checked)}
                className="h-5 w-5 accent-[#176b50]"
              />
              <b>سردخانه روشن است</b>
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  if (activeDelivery && activeDelivery.status === 'OPEN') {
                    setStage(terminalMode ? 'capture' : 'review');
                  } else {
                    setStage('done');
                  }
                }}
                className="h-11 rounded-lg border border-[#d8e4df] bg-white px-4 text-[11px] font-bold text-[#425b52]"
              >
                بازگشت
              </button>
              <ActionButton disabled={busy || !coldDestination || !coldRoomOn} onClick={handleCompleteAndMoveToCold}>
                {busy ? 'در حال انتقال...' : 'انتقال و تکمیل کل بچ'}
              </ActionButton>
            </div>
          </div>

          {deliveryBaskets.length > 0 && (
            <div className="mt-4 space-y-2 border-t border-[#edf2ef] pt-3">
              <h4 className="text-[12px] font-extrabold text-[#17342d]">سبدهای این تحویل ({faKg(deliveryBaskets.length)})</h4>
              {deliveryBaskets.map((b) => {
                const containerCode = containers.find((c) => c.id === b.containerId)?.code || b.containerCode || '—';
                return (
                  <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce6e1] bg-[#fbfdfc] px-3 py-2 text-[11px]">
                    <div>
                      <b className="font-mono text-[#17342d]">{b.rootBatchCode || b.code}</b>
                      <span className="mx-2 text-[#718079]">ظرف: {containerCode}</span>
                      <StatusBadge text={statusLabel(b.status)} tone={b.status === 'CANCELLED' ? 'bad' : 'good'} />
                    </div>
                    <div className="flex items-center gap-2">
                      <b className="font-mono text-[#176b50]">{faKg(b.weightKg)} kg</b>
                      {receivingPolicy.canPostEdit && completedDelivery && (
                        <button
                          type="button"
                          onClick={() => {
                            setPostConfirmBasket(b);
                            setProduct(b.product || product);
                            setGrade(b.grade || grade);
                            setSize(b.size || size);
                            setPostConfirmManualKg(String(b.weightKg || ''));
                          }}
                          className="rounded border border-[#cbd8d2] bg-white px-2 py-0.5 text-[10px] font-bold text-[#176b50]"
                        >
                          ویرایش پس از تأیید
                        </button>
                      )}
                      {completedDelivery && (
                        <button
                          type="button"
                          onClick={() => setOverrideBasket(b)}
                          className="rounded border border-[#e6d1a5] bg-[#fffaf0] px-2 py-0.5 text-[10px] font-bold text-[#8a5d0c]"
                        >
                          تصمیم استثنایی
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      ) : stage === 'setup' || !activeDelivery || activeDelivery.status !== 'OPEN' || viewingDeliveryStep ? (
        <div className="space-y-4">
          {viewingDeliveryStep && activeDelivery && activeDelivery.status === 'OPEN' && (
            <Card className="border-[#b8d8cc] bg-[#f4fbf7] p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold text-[#148057]">تحویل باز حفظ‌شده (مرحله ۱ از ۲)</span>
                  <h2 className="text-[16px] font-extrabold text-[#17342d]">
                    {activeDelivery.code} · {activeDelivery.supplierName || activeDelivery.supplierCode}
                  </h2>
                  <p className="mt-1 text-[12px] text-[#5c726b]">
                    سبدهای ثبت‌شده: <b className="font-mono text-[#17342d]">{faKg(deliveryBaskets.length)}</b>
                    {' · '}مجموع مورد انتظار: <b className="font-mono text-[#17342d]">{faKg(activeDelivery.expectedTotalKg || 0)} kg</b>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <ActionButton onClick={() => setViewingDeliveryStep(false)}>
                    ادامه توزین این تحویل
                  </ActionButton>
                  <ActionButton
                    secondary
                    onClick={() => {
                      setViewingDeliveryStep(false);
                      openInlineExpectedEditor();
                    }}
                  >
                    ویرایش وزن/گرید مورد انتظار
                  </ActionButton>
                  {deliveryBaskets.length === 0 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleCancelOpenDelivery}
                      className="h-10 rounded-xl border border-[#efc4c4] bg-white px-3.5 text-[12px] font-bold text-[#b84242] hover:bg-[#fff5f5] disabled:opacity-50"
                    >
                      لغو تحویل باز و تغییر تأمین‌کننده
                    </button>
                  )}
                </div>
              </div>
            </Card>
          )}
          <Card className={`terminal-receiving-setup-card ${terminalMode ? 'p-3' : 'p-5'}`}>
            <h2 className="text-[14px] font-extrabold text-[#18302a]">مشخصات محموله</h2>
            {!terminalMode && (
              <p className="mt-1 text-[12px] text-[#718079]">
                تأمین‌کننده و تعداد ظرف مورد انتظار را ثبت کنید؛ سپس ظروف را یکی‌یکی اسکن و توزین کنید.
              </p>
            )}

            <form onSubmit={handleStartDelivery} className={terminalMode ? 'mt-2 space-y-2.5' : 'mt-4 space-y-4'}>
              <div className="terminal-receiving-setup-grid grid grid-cols-2 gap-3">
                <label className="text-[11px] font-bold text-[#435a52]">
                  تأمین‌کننده
                  <select
                    value={supplierCode}
                    onChange={(e) => setSupplierCode(e.target.value)}
                    required
                    className="mt-1 h-11 w-full rounded-lg border border-[#d9e3de] bg-white px-3 text-[12px] text-[#18302a] outline-none focus:border-[#176b50]"
                  >
                    {suppliers.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-[11px] font-bold text-[#435a52]">
                  تعداد ظرف مورد انتظار
                  <div className="mt-1 grid h-11 grid-cols-[48px_1fr_48px] overflow-hidden rounded-lg border border-[#d9e3de] bg-white">
                    <button
                      type="button"
                      aria-label="کاهش تعداد ظرف"
                      onClick={() => setExpectedContainerCount((v) => Math.max(1, v - 1))}
                      className="border-l border-[#d9e3de] text-[24px] font-bold text-[#176b50]"
                    >
                      −
                    </button>
                    <b className="grid place-items-center text-[16px] text-[#18302a]">{faKg(expectedContainerCount)}</b>
                    <button
                      type="button"
                      aria-label="افزایش تعداد ظرف"
                      onClick={() => setExpectedContainerCount((v) => v + 1)}
                      className="border-r border-[#d9e3de] text-[22px] font-bold text-[#176b50]"
                    >
                      ＋
                    </button>
                  </div>
                </label>
              </div>

              <div className="terminal-receiving-expected-box rounded-xl border border-[#e3ece8] bg-[#fbfdfc] p-3">
                <div className="mb-2 flex items-center justify-between">
                  <b className="text-[11px] font-bold text-[#435a52]">وزن و گرید مورد انتظار (اختیاری)</b>
                  <span className="text-[11px] text-[#718079]">
                    مجموع: <b className="font-mono text-[#18302a]">{faKg(expectedTotalKg)}</b> kg
                  </span>
                </div>
                <div className="space-y-2">
                  {expectedRows.map((row, idx) => (
                    <div key={row.id} className="grid grid-cols-[1fr_1.3fr_auto] items-end gap-2">
                      <label className="text-[11px] font-bold text-[#435a52]">
                        گرید
                        <select
                          aria-label={`گرید مورد انتظار ${idx + 1}`}
                          value={row.grade}
                          onChange={(e) => updateExpectedRow(row.id, 'grade', e.target.value)}
                          className="mt-1 h-11 w-full rounded-lg border border-[#d9e3de] bg-white px-2.5 text-[12px]"
                        >
                          <option value="">انتخاب گرید</option>
                          {grades.map((g) => (
                            <option key={g.code} value={g.code}>{g.name || g.code}</option>
                          ))}
                        </select>
                      </label>
                      <label className="text-[11px] font-bold text-[#435a52]">
                        وزن مورد انتظار (kg)
                        <div className="mt-1 grid h-11 grid-cols-[48px_1fr_48px] overflow-hidden rounded-lg border border-[#d9e3de] bg-white">
                          <button
                            type="button"
                            aria-label={`کاهش وزن مورد انتظار ${idx + 1}`}
                            onClick={() =>
                              updateExpectedRow(
                                row.id,
                                'expectedKg',
                                String(Math.max(0, Math.round((Number(row.expectedKg || 0) - 10) * 1000) / 1000) || ''),
                              )
                            }
                            className="border-l border-[#d9e3de] text-[24px] font-bold text-[#176b50]"
                          >
                            −
                          </button>
                          <input
                            type="number"
                            min="0.001"
                            step="0.001"
                            placeholder="0"
                            value={row.expectedKg}
                            onChange={(e) => updateExpectedRow(row.id, 'expectedKg', e.target.value)}
                            className="h-full w-full px-2 text-center font-mono text-[14px] font-bold text-[#18302a] outline-none"
                            dir="ltr"
                          />
                          <button
                            type="button"
                            aria-label={`افزایش وزن مورد انتظار ${idx + 1}`}
                            onClick={() =>
                              updateExpectedRow(
                                row.id,
                                'expectedKg',
                                String(Math.round((Number(row.expectedKg || 0) + 10) * 1000) / 1000),
                              )
                            }
                            className="border-r border-[#d9e3de] text-[22px] font-bold text-[#176b50]"
                          >
                            ＋
                          </button>
                        </div>
                      </label>
                      {expectedRows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeExpectedRow(row.id)}
                          aria-label="حذف ردیف گرید مورد انتظار"
                          title="حذف"
                          className="grid h-11 w-9 place-items-center text-[#b84242] hover:text-[#8f2d2d]"
                        >
                          <TrashIcon size={17} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="terminal-receiving-setup-actions mt-4 flex justify-between gap-3">
                <button
                  type="button"
                  onClick={addExpectedRow}
                  className="h-11 rounded-lg border border-[#176b50] bg-white px-5 text-[12px] font-bold text-[#176b50]"
                >
                  + افزودن گرید مورد انتظار
                </button>
                <button
                  type="submit"
                  disabled={busy || !supplierCode}
                  className="h-11 rounded-lg bg-[#176b50] px-6 text-[12px] font-bold text-white disabled:opacity-40"
                >
                  {busy ? 'در حال ثبت...' : 'شروع ثبت ظروف ←'}
                </button>
              </div>
            </form>
          </Card>

          {!terminalMode && completedDeliveries.length > 0 && (
            <Card className="p-4">
              <h3 className="text-[14px] font-extrabold text-[#17342d]">تحویل‌های تکمیل‌شده اخیر</h3>
              <div className="mt-2.5 space-y-2">
                {completedDeliveries.slice(0, 5).map((d) => (
                  <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-2.5 text-[12px]">
                    <div>
                      <b className="font-mono text-[#17342d]">{d.code}</b>
                      <span className="mx-2 text-[#5c726b]">{d.supplierName || d.supplierCode}</span>
                      <span className="font-mono text-[#176b50]">{faKg(d.receivedTotalKg)} kg</span>
                      {d.coldStorageMovedAt && <span className="mr-2 text-[11px] text-[#148057]">✓ سردخانه</span>}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleInspectCompleted(d)}
                      className="rounded-lg border border-[#cbd8d2] bg-white px-2.5 py-1 text-[11px] font-bold text-[#174237] hover:bg-[#f4f8f6]"
                    >
                      مشاهده / اصلاح پس از تأیید / انتقال سردخانه
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {otherOpenDeliveries.length > 0 && (
            <details className="rounded-xl border border-[#e6d1a5] bg-[#fffaf0] p-3.5 text-[12px] text-[#7a5410]">
              <summary className="cursor-pointer font-bold">
                سایر تحویل‌های باز در سشن‌های دیگر ({faKg(otherOpenDeliveries.length)} مورد)
              </summary>
              <p className="mt-1.5 text-[11px]">
                این تحویل‌ها متعلق به سشن‌های قبلی یا دیگر اپراتورها هستند و مانع شروع تحویل جدید در سشن فعلی شما نمی‌شوند.
              </p>
              <div className="mt-2 space-y-1.5">
                {otherOpenDeliveries.map((d) => (
                  <div key={d.id} className="flex flex-wrap items-center justify-between rounded-lg border border-[#eddcb8] bg-white px-3 py-1.5 text-[11px]">
                    <span><b className="font-mono">{d.code}</b> · {d.supplierName || d.supplierCode}</span>
                    <span>سبدها: {faKg((d.baskets || []).length)} · {dtTehran(d.startedAt)}</span>
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>
      ) : (
        <div className={terminalMode ? 'space-y-2' : 'grid gap-4 lg:grid-cols-[1.05fr_1fr]'}>
          <Card className={terminalMode ? 'p-3' : 'p-5'}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#edf2ef] pb-3">
              <div>
                <span className="text-[11px] font-bold text-[#176b50]">تحویل باز فعال</span>
                <h2 className="text-[18px] font-extrabold text-[#17342d]">
                  {activeDelivery.code} · {activeDelivery.supplierName || activeDelivery.supplierCode}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {deliveryBaskets.length === 0 && (
                  <ActionButton danger disabled={busy} onClick={handleCancelOpenDelivery}>
                    لغو تحویل باز
                  </ActionButton>
                )}
                <StatusBadge text={`${faKg(deliveryBaskets.length + 1)} / ${faKg(expectedContainerCount)}`} tone="good" />
                <ActionButton
                  secondary
                  disabled={busy || deliveryBaskets.length === 0}
                  onClick={() => setStage(terminalMode ? 'dispatch' : 'review')}
                >
                  ثبت ({faKg(deliveryBaskets.length)} سبد)
                </ActionButton>
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-[#dce6e1] bg-[#f8fbf9] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-[12px] font-bold text-[#174237]">
                  وزن و گرید مورد انتظار:
                  {activeDelivery.expectedTotalKg != null ? (
                    <span className="mr-1.5 font-mono text-[#176b50]">{faKg(activeDelivery.expectedTotalKg)} kg</span>
                  ) : (
                    <span className="mr-1.5 font-normal text-[#718079]">ثبت نشده</span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => (editingExpected ? setEditingExpected(false) : openInlineExpectedEditor())}
                  className="rounded-lg border border-[#cbd8d2] bg-white px-2.5 py-1 text-[11px] font-bold text-[#174237] hover:bg-[#eff8f5]"
                >
                  {editingExpected ? 'بستن ویرایش' : 'ویرایش وزن/گرید مورد انتظار'}
                </button>
              </div>

              {!editingExpected && Array.isArray(activeDelivery.expectedGradeWeights) && activeDelivery.expectedGradeWeights.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {activeDelivery.expectedGradeWeights.map((item: any, idx: number) => (
                    <span
                      key={`${item.grade}-${idx}`}
                      className="rounded-lg border border-[#c8e1d7] bg-white px-2.5 py-1 text-[11px] font-bold text-[#17342d]"
                    >
                      {gradeName(item.grade)}: <span className="font-mono text-[#176b50]">{faKg(item.weightKg)} kg</span>
                    </span>
                  ))}
                </div>
              )}

              {editingExpected && (
                <form onSubmit={handleSaveOpenExpected} className="mt-3 space-y-2 border-t border-[#dce6e1] pt-3">
                  <div className="text-[11px] font-bold text-[#5c726b]">
                    مجموع فعلی: <span className="font-mono text-[#176b50]">{faKg(openExpectedTotalKg)} kg</span>
                  </div>
                  {openExpectedRows.map((row, idx) => (
                    <div key={row.id} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
                      <select
                        aria-label={`گرید مورد انتظار باز ${idx + 1}`}
                        value={row.grade}
                        onChange={(e) =>
                          setOpenExpectedRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, grade: e.target.value } : r)))
                        }
                        className="h-9 rounded-lg border border-[#cbd9d3] bg-white px-2 text-[12px]"
                      >
                        <option value="">انتخاب گرید</option>
                        {grades.map((g) => (
                          <option key={g.code} value={g.code}>{g.name || g.code}</option>
                        ))}
                      </select>
                      <div className="grid h-9 grid-cols-[36px_1fr_36px] overflow-hidden rounded-lg border border-[#cbd9d3] bg-white">
                        <button
                          type="button"
                          aria-label={`کاهش وزن مورد انتظار باز ${idx + 1}`}
                          onClick={() =>
                            setOpenExpectedRows((prev) =>
                              prev.map((r) =>
                                r.id === row.id
                                  ? {
                                      ...r,
                                      expectedKg: String(
                                        Math.max(0, Math.round((Number(r.expectedKg || 0) - 10) * 1000) / 1000) || '',
                                      ),
                                    }
                                  : r,
                              ),
                            )
                          }
                          className="border-l border-[#cbd9d3] text-[16px] font-bold text-[#176b50]"
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min="0.001"
                          step="0.001"
                          placeholder="وزن (kg)"
                          value={row.expectedKg}
                          onChange={(e) =>
                            setOpenExpectedRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, expectedKg: e.target.value } : r)))
                          }
                          className="h-full w-full px-2 text-center text-[12px] outline-none"
                          dir="ltr"
                        />
                        <button
                          type="button"
                          aria-label={`افزایش وزن مورد انتظار باز ${idx + 1}`}
                          onClick={() =>
                            setOpenExpectedRows((prev) =>
                              prev.map((r) =>
                                r.id === row.id
                                  ? {
                                      ...r,
                                      expectedKg: String(Math.round((Number(r.expectedKg || 0) + 10) * 1000) / 1000),
                                    }
                                  : r,
                              ),
                            )
                          }
                          className="border-r border-[#cbd9d3] text-[16px] font-bold text-[#176b50]"
                        >
                          ＋
                        </button>
                      </div>
                      {openExpectedRows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setOpenExpectedRows((prev) => prev.filter((r) => r.id !== row.id))}
                          aria-label="حذف ردیف گرید مورد انتظار"
                          title="حذف"
                          className="grid h-9 w-9 place-items-center text-[#b84242] hover:text-[#8f2d2d]"
                        >
                          <TrashIcon size={17} />
                        </button>
                      )}
                    </div>
                  ))}
                  <div className="flex flex-wrap items-center gap-2">
                    <ActionButton
                      secondary
                      onClick={() =>
                        setOpenExpectedRows((prev) => [
                          ...prev,
                          { id: Date.now() + prev.length, grade: grades[0]?.code || '', expectedKg: '' },
                        ])
                      }
                    >
                      ＋ افزودن ردیف
                    </ActionButton>
                    <ActionButton type="submit" disabled={busy}>
                      {busy ? 'در حال ذخیره...' : 'ذخیره وزن مورد انتظار'}
                    </ActionButton>
                  </div>
                </form>
              )}
            </div>

            <form onSubmit={handleReceiveOrUpdateBasket} className="mt-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[14px] font-bold text-[#17342d]">
                  {editingBasketId ? 'ویرایش سبد انتخاب‌شده' : 'توزین و ثبت سبد جدید'}
                </h3>
                {editingBasketId && (
                  <button
                    type="button"
                    onClick={() => { setEditingBasketId(''); scanner.clear(true); }}
                    className="text-[12px] font-bold text-[#b84242]"
                  >
                    انصراف از ویرایش
                  </button>
                )}
              </div>

              <div>
                <ScannerInput
                  label="اسکن سخت‌افزاری QR سبد"
                  scanner={scanner}
                  required={!editingBasketId}
                  devSuggestedCode={availableReceivingBaskets[0]?.code}
                />
                <p className="mt-1 text-[11px] text-[#718079]">
                  سبدهای خالی آماده در ایستگاه دریافت: <b>{faKg(availableReceivingBaskets.length)}</b> عدد
                  {availableReceivingBaskets.length > 0 &&
                    ` (${availableReceivingBaskets.slice(0, 3).map((c) => c.code).join('، ')})`}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <label className="text-[11px] font-bold text-[#425b52]">
                  محصول
                  <select
                    value={product}
                    onChange={(e) => setProduct(e.target.value)}
                    className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-2.5 text-[12px]"
                  >
                    {products.map((p) => (
                      <option key={p.code} value={p.code}>{p.name || p.code}</option>
                    ))}
                  </select>
                </label>
                <label className="text-[11px] font-bold text-[#425b52]">
                  گرید
                  <select
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-2.5 text-[12px]"
                  >
                    {grades.map((g) => (
                      <option key={g.code} value={g.code}>{g.name || g.code}</option>
                    ))}
                  </select>
                </label>
                <label className="text-[11px] font-bold text-[#425b52]">
                  اندازه
                  <select
                    value={size}
                    onChange={(e) => setSize(e.target.value)}
                    className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-2.5 text-[12px]"
                  >
                    {sizes.map((s) => (
                      <option key={s.code} value={s.code}>{s.name || s.code}</option>
                    ))}
                  </select>
                </label>
              </div>

              {terminalMode && notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}

              <div className="terminal-receiving-capture-actions flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setCreatedSingleUse(null);
                    setSingleUseCapacityKg(25);
                    setSingleUseOpen(true);
                  }}
                  className="h-11 rounded-xl border border-[#176b50] bg-white px-4 text-[12px] font-bold text-[#176b50] hover:bg-[#eff8f5]"
                >
                  ظرف یک‌بارمصرف
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setViewingDeliveryStep(true);
                    setStage('setup');
                  }}
                  className="h-11 rounded-xl border border-[#dce5e0] bg-white px-4 text-[12px] font-bold text-[#425b52]"
                >
                  بازگشت
                </button>
                {terminalMode && (
                  <button
                    type="button"
                    disabled={deliveryBaskets.length === 0}
                    onClick={() => {
                      setBasketPage(0);
                      setShowBasketList(true);
                    }}
                    className="h-11 rounded-xl border border-[#176b50] bg-white px-4 text-[12px] font-bold text-[#176b50] disabled:opacity-40"
                  >
                    مشاهده لیست و اصلاح ({faKg(deliveryBaskets.length)})
                  </button>
                )}
                <div className="min-w-[180px] flex-1">
                  <ActionButton type="submit" disabled={busy} fullWidth>
                    {busy
                      ? 'در حال ارسال به سرور...'
                      : editingBasketId
                        ? 'ذخیره ویرایش سبد ✓'
                        : `ثبت سبد با وزن باسکول (${faKg(weightKg)} kg) ←`}
                  </ActionButton>
                </div>
              </div>
            </form>
          </Card>

          {!terminalMode && stage === 'review' && (
            <div className="col-span-full flex flex-wrap items-center gap-3 rounded-xl border border-[#ead995] bg-[#fff8e3] p-4">
              <div className="ml-auto">
                <h4 className="text-[13px] font-bold text-[#18302a]">کنترل نهایی</h4>
                <p className="text-[11px] text-[#6e654a]">
                  {deliveryBaskets.length < expectedContainerCount
                    ? `تعداد ثبت‌شده (${faKg(deliveryBaskets.length)}) کمتر از انتظار (${faKg(expectedContainerCount)}) است؛ برای ادامه می‌توانید برگردید یا اختلاف را آگاهانه ثبت کنید.`
                    : 'تعداد ظروف با انتظار محموله مطابقت دارد.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStage('capture')}
                className="h-10 rounded-lg border border-[#d8e4df] bg-white px-4 text-[11px] font-bold text-[#425b52]"
              >
                افزودن/اصلاح ظروف
              </button>
              <button
                type="button"
                onClick={() => setStage('dispatch')}
                className="h-10 rounded-lg bg-[#176b50] px-5 text-[11px] font-bold text-white"
              >
                تأیید دریافت و انتخاب مقصد ←
              </button>
            </div>
          )}

          {!terminalMode && (
          <Card className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-[15px] font-extrabold text-[#17342d]">
                سبدهای ثبت‌شده ({faKg(deliveryBaskets.length)})
              </h3>
              <button
                type="button"
                onClick={async () => {
                  const score = await api.deliveryFulfillment(activeDelivery.id).catch(() => null);
                  setFulfillment(score);
                }}
                className="rounded-lg border border-[#cbd8d2] px-3 py-1 text-[11px] font-bold text-[#174237] hover:bg-[#f4f8f6]"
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
                  return (
                    <div key={b.id} className="rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <b className="font-mono text-[13px] text-[#17342d]">{b.rootBatchCode || b.code}</b>
                          <span className="mx-2 text-[11px] text-[#718079]">ظرف: {containerCode}</span>
                          <StatusBadge text={statusLabel(b.status)} tone={b.status === 'CANCELLED' ? 'bad' : 'good'} />
                        </div>
                        <b className="font-mono text-[14px] text-[#176b50]">{faKg(b.weightKg)} kg</b>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5c726b]">
                        <span>{b.product} · گرید {b.grade} · {b.size} · {dtTehran(b.createdAt)}</span>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBasketId(b.id);
                              setProduct(b.product || product);
                              setGrade(b.grade || grade);
                              setSize(b.size || size);
                            }}
                            className="rounded border border-[#cbd8d2] bg-white px-2 py-1 text-[11px] font-bold text-[#174237]"
                          >
                            ویرایش
                          </button>
                          {receivingPolicy.canPostEdit && (
                            <button
                              type="button"
                              onClick={() => {
                                setPostConfirmBasket(b);
                                setProduct(b.product || product);
                                setGrade(b.grade || grade);
                                setSize(b.size || size);
                                setPostConfirmManualKg(String(b.weightKg || ''));
                              }}
                              className="rounded border border-[#cbd8d2] bg-white px-2 py-1 text-[11px] font-bold text-[#176b50]"
                            >
                              ویرایش پس از تأیید
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setOverrideBasket(b)}
                            className="rounded border border-[#e6d1a5] bg-[#fffaf0] px-2 py-1 text-[11px] font-bold text-[#8a5d0c]"
                          >
                            تصمیم استثنایی
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCancelBasket(b.id)}
                            className="rounded border border-[#efc4c4] bg-white px-2 py-1 text-[11px] font-bold text-[#b84242]"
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
              <div className="mt-4 rounded-xl border border-[#c8e1d7] bg-[#eff8f5] p-3 text-[12px]">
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
          <label className="flex items-center gap-2 text-[12px] font-bold text-[#17342d]">
            <input
              type="checkbox"
              checked={postConfirmReweigh}
              onChange={(e) => setPostConfirmReweigh(e.target.checked)}
            />
            توزین مجدد از باسکول آنلاین ({faKg(weightKg)} kg)
          </label>
          {!postConfirmReweigh && (
            <label className="block text-[12px] font-bold text-[#425b52]">
              وزن اصلاحی (kg)
              <input
                type="number"
                step="0.001"
                min="0.001"
                value={postConfirmManualKg}
                onChange={(e) => setPostConfirmManualKg(e.target.value)}
                className="mt-1 h-10 w-full rounded-lg border border-[#cbd9d3] px-3"
                dir="ltr"
              />
            </label>
          )}
          <label className="block text-[12px] font-bold text-[#425b52]">
            دلیل اصلاح ({receivingPolicy.requireReason ? 'الزامی' : 'اختیاری'})
            <input
              value={postConfirmReason}
              onChange={(e) => setPostConfirmReason(e.target.value)}
              required={receivingPolicy.requireReason}
              className="mt-1 h-10 w-full rounded-lg border border-[#cbd9d3] px-3"
            />
          </label>
          <ActionButton type="submit" disabled={busy} fullWidth>
            ثبت اصلاح پس از تأیید
          </ActionButton>
        </form>
      </ModalDialog>

      <ModalDialog
        open={Boolean(overrideBasket)}
        title={`تصمیم استثنایی برای بچ ${overrideBasket?.code || ''}`}
        onClose={() => setOverrideBasket(null)}
      >
        <form onSubmit={handleExceptionalOverride} className="space-y-3">
          <label className="block text-[12px] font-bold text-[#425b52]">
            وضعیت هدف
            <select
              value={overrideStatus}
              onChange={(e) => setOverrideStatus(e.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-[#cbd9d3] px-3"
            >
              <option value="QUARANTINED">QUARANTINED (قرنطینه)</option>
              <option value="STORED">STORED (انبارشده)</option>
              <option value="READY_FOR_PACKAGING">READY_FOR_PACKAGING</option>
              <option value="SCRAPPED">SCRAPPED (امحاء)</option>
            </select>
          </label>
          <label className="block text-[12px] font-bold text-[#425b52]">
            مقصد جدید (اختیاری)
            <input
              value={overrideDest}
              onChange={(e) => setOverrideDest(e.target.value)}
              placeholder="مثال: COLD_ROOM_POSITIVE_CLEAN"
              dir="ltr"
              className="mt-1 h-10 w-full rounded-lg border border-[#cbd9d3] px-3"
            />
          </label>
          <label className="block text-[12px] font-bold text-[#425b52]">
            دلیل الزامی سرپرست
            <input
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              required
              className="mt-1 h-10 w-full rounded-lg border border-[#cbd9d3] px-3"
            />
          </label>
          <ActionButton type="submit" disabled={busy} fullWidth>
            ثبت تصمیم استثنایی
          </ActionButton>
        </form>
      </ModalDialog>

      <PagedModal
        open={Boolean(terminalMode && showBasketList)}
        title="سبدهای ثبت‌شده · مشاهده و اصلاح"
        subtitle={`${faKg(deliveryBaskets.length)} سبد`}
        page={basketPage}
        pageSize={4}
        totalCount={deliveryBaskets.length}
        onPageChange={setBasketPage}
        onClose={() => setShowBasketList(false)}
        headerCols={['#', 'کد سبد', 'محصول / گرید', 'وزن خالص', 'عملیات']}
        gridTemplate=".35fr 1.1fr 1.2fr .8fr 1.55fr"
      >
        {deliveryBaskets.slice(basketPage * 4, (basketPage + 1) * 4).map((b, idx) => {
          const containerCode = containers.find((c) => c.id === b.containerId)?.code || b.containerCode || '—';
          return (
            <div
              key={b.id}
              className="grid items-center border-t border-[#edf2ef] px-4 py-2 text-[11px]"
              style={{ gridTemplateColumns: '.35fr 1.1fr 1.2fr .8fr 1.55fr' }}
            >
              <span>{basketPage * 4 + idx + 1}</span>
              <b className="font-mono">{containerCode}</b>
              <span>{b.product} · {b.grade} · {b.size}</span>
              <b className="font-mono text-[#176b50]">{faKg(b.weightKg)} kg</b>
              <div className="flex flex-wrap gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingBasketId(b.id);
                    setProduct(b.product || product);
                    setGrade(b.grade || grade);
                    setSize(b.size || size);
                    setShowBasketList(false);
                  }}
                  className="rounded border border-[#cbd8d2] bg-white px-2 text-[10px] font-bold text-[#174237]"
                >
                  ویرایش
                </button>
                {receivingPolicy.canPostEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      setPostConfirmBasket(b);
                      setProduct(b.product || product);
                      setGrade(b.grade || grade);
                      setSize(b.size || size);
                      setPostConfirmManualKg(String(b.weightKg || ''));
                      setShowBasketList(false);
                    }}
                    className="rounded border border-[#cbd8d2] bg-white px-2 text-[10px] font-bold text-[#176b50]"
                  >
                    اصلاح
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setOverrideBasket(b);
                    setShowBasketList(false);
                  }}
                  className="rounded border border-[#e6d1a5] bg-[#fffaf0] px-2 text-[10px] font-bold text-[#8a5d0c]"
                >
                  استثناء
                </button>
                <button
                  type="button"
                  onClick={() => handleCancelBasket(b.id)}
                  className="rounded border border-[#efc4c4] bg-white px-2 text-[10px] font-bold text-[#b84242]"
                >
                  لغو
                </button>
              </div>
            </div>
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
        maxWidthClass={createdSingleUse ? 'max-w-[580px]' : 'max-w-[440px]'}
      >
        {!createdSingleUse ? (
          <div className="space-y-3">
            <label className="block text-[12px] font-bold text-[#425b52]">
              ظرفیت مجاز ظرف یک‌بارمصرف (kg)
              <div className="mt-1.5 grid h-11 grid-cols-[48px_1fr_48px] overflow-hidden rounded-lg border border-[#d9e3de] bg-white">
                <button
                  type="button"
                  aria-label="کاهش ظرفیت ظرف یک‌بارمصرف"
                  onClick={() => setSingleUseCapacityKg((v) => Math.max(5, v - 5))}
                  className="border-l border-[#d9e3de] text-[22px] font-bold text-[#176b50]"
                >
                  −
                </button>
                <b className="grid place-items-center font-mono text-[16px] text-[#18302a]">{singleUseCapacityKg}</b>
                <button
                  type="button"
                  aria-label="افزایش ظرفیت ظرف یک‌بارمصرف"
                  onClick={() => setSingleUseCapacityKg((v) => v + 5)}
                  className="border-r border-[#d9e3de] text-[20px] font-bold text-[#176b50]"
                >
                  ＋
                </button>
              </div>
            </label>
            <div className="rounded-lg bg-[#fff8e3] p-2.5 text-[11px] text-[#765b15]">
              برای ظرف یک‌بارمصرف در سرور شناسه یکتا ساخته می‌شود و QR آن برای چاپ و اسکن آماده می‌گردد.
            </div>
            <ActionButton fullWidth disabled={busy} onClick={handleCreateSingleUse}>
              {busy ? 'در حال ثبت...' : 'ایجاد ظرف یک‌بارمصرف و QR'}
            </ActionButton>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[auto_1fr]">
            <div className="mx-auto w-fit rounded-xl border border-[#b9ddce] bg-[#edf8f3] p-2.5">
              <div className="border-4 border-[#18302a] bg-white p-1.5">
                <QrCodeImage value={createdSingleUse.code} size={112} />
              </div>
            </div>
            <div className="flex flex-col justify-between gap-3">
              <div className="rounded-xl border border-[#b9ddce] bg-[#edf8f3] p-3 text-center sm:text-right">
                <small className="block text-[11px] text-[#4d6b60]">شناسه ظرف در سرور ثبت شد</small>
                <b className="my-1 block font-mono text-[20px] text-[#133a31]" dir="ltr">
                  {createdSingleUse.code}
                </b>
                <span className="mt-1 inline-block rounded-full bg-[#d9f3e7] px-3 py-1 text-[10px] font-bold text-[#176b50]">
                  ✓ QR آماده چاپ و اسکن
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 rounded-lg border border-[#cbd8d2] bg-white py-2 text-[11px] font-bold text-[#174237]"
                >
                  چاپ کد
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const sid = await ensureSession(undefined, 'RECEIVING');
                      await api.requestContainerLabel(createdSingleUse.id, { sessionId: sid });
                      setNotice({ tone: 'success', text: `لیبل ${createdSingleUse.code} به صف چاپ ارسال شد.` });
                    } catch (err) {
                      setNotice({ tone: 'error', text: translateOperationalError(err) });
                    }
                  }}
                  className="flex-1 rounded-lg border border-[#cbd8d2] bg-white py-2 text-[11px] font-bold text-[#174237]"
                >
                  صف چاپ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    scanner.applyHardwareScan(createdSingleUse.code);
                    setSingleUseOpen(false);
                  }}
                  className="flex-[1.5] rounded-lg bg-[#176b50] py-2 text-[12px] font-bold text-white"
                >
                  استفاده در فرم
                </button>
              </div>
            </div>
          </div>
        )}
      </ModalDialog>

      {createdSingleUse?.code && (
        <SingleUseQrPrintPortal
          code={createdSingleUse.code}
          containerLabel="ظرف یک‌بارمصرف"
          tareLabel={`ظرفیت: ${createdSingleUse.capacityKg} kg`}
        />
      )}
    </div>
  );
}

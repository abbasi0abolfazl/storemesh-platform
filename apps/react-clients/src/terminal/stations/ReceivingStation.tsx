import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../core/auth';
import { dtTehran, faKg, statusLabel, translateOperationalError } from '../../core/format';
import { useLiveScale } from '../../core/scale';
import { useScannerField } from '../../core/scanner';
import { ScannerInput } from '../../shared/ScannerInput';
import { ActionButton, Card, EmptyState, ModalDialog, NoticeBanner, StatusBadge } from '../../shared/UIPrimitives';

interface ExpectedRow {
  id: number;
  grade: string;
  expectedKg: string;
}

export function ReceivingStation({ initialScanCode = '' }: { initialScanCode?: string }) {
  const { api, claims, ensureSession } = useAuth();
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

  // Step 1: Delivery form
  const [supplierCode, setSupplierCode] = useState('');
  const [expectedRows, setExpectedRows] = useState<ExpectedRow[]>([{ id: 1, grade: '', expectedKg: '' }]);
  const [activeDeliveryId, setActiveDeliveryId] = useState<string>('');
  const [fulfillment, setFulfillment] = useState<any>(null);
  const [coldDestination, setColdDestination] = useState('COLD_ROOM_POSITIVE_DIRTY');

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

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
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

      if (!supplierCode && sup[0]?.code) setSupplierCode(sup[0].code);
      if (!product && prod[0]?.code) setProduct(prod[0].code);
      if (!grade && gr[0]?.code) setGrade(gr[0].code);
      if (!size && sz[0]?.code) setSize(sz[0].code);

      const openDel = deliv.find((d: any) => d.status === 'OPEN');
      if (openDel && !activeDeliveryId) {
        setActiveDeliveryId(openDel.id);
      }
      await refreshDevices();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setLoading(false);
    }
  }, [api, activeDeliveryId, grade, product, refreshDevices, size, supplierCode]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    setActiveCode(scanner.value.trim());
  }, [scanner.value, setActiveCode]);

  const activeDelivery = useMemo(
    () => deliveries.find((d) => d.id === activeDeliveryId) || deliveries.find((d) => d.status === 'OPEN') || null,
    [deliveries, activeDeliveryId],
  );

  const deliveryBaskets = useMemo(() => {
    if (!activeDelivery) return [];
    const ids = new Set((activeDelivery.baskets || []).map((b: any) => b.batchId || b.id));
    return inventory.filter((item) => item.deliveryId === activeDelivery.id || ids.has(item.id));
  }, [activeDelivery, inventory]);

  const shortageAlerts = useMemo(
    () => exceptions.filter((x) => x.type === 'CRITICAL_WEIGHT_SHORTAGE' && ['OPEN', 'ASSIGNED', 'IN_PROGRESS'].includes(x.status)),
    [exceptions],
  );

  const expectedTotalKg = useMemo(
    () => expectedRows.reduce((acc, row) => acc + (Number(row.expectedKg) > 0 ? Number(row.expectedKg) : 0), 0),
    [expectedRows],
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
    setExpectedRows((prev) => [...prev, { id: Date.now(), grade: grades[0]?.code || '', expectedKg: '' }]);
  };

  const updateExpectedRow = (id: number, field: 'grade' | 'expectedKg', val: string) => {
    setExpectedRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: val } : r)));
  };

  const removeExpectedRow = (id: number) => {
    setExpectedRows((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev));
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
      const sessionId = await ensureSession();
      const validExpected = expectedRows
        .filter((r) => r.grade && Number(r.expectedKg) > 0)
        .map((r) => ({ grade: r.grade, weightKg: Number(r.expectedKg) }));
      const created = await api.startDelivery({
        supplierCode,
        sessionId,
        ...(validExpected.length ? { expectedGradeWeights: validExpected } : {}),
      });
      setActiveDeliveryId(created.id);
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
      const sessionId = await ensureSession();
      await api.cancelDelivery(activeDelivery.id, { sessionId, reason: 'لغو پیش از ثبت سبد برای اصلاح تأمین‌کننده' });
      setActiveDeliveryId('');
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
      const sessionId = await ensureSession();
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
          sessionId,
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
          sessionId,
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

  const handleCompleteDelivery = async () => {
    if (!activeDelivery) return;
    setBusy(true);
    setNotice(null);
    try {
      const sessionId = await ensureSession();
      await api.completeDelivery(activeDelivery.id, { sessionId });
      const score = await api.deliveryFulfillment(activeDelivery.id).catch(() => null);
      setFulfillment(score);
      setNotice({ tone: 'success', text: `تحویل ${activeDelivery.code} تکمیل شد.` });
      await loadAll();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleMoveToCold = async () => {
    if (!activeDelivery) return;
    setBusy(true);
    setNotice(null);
    try {
      const sessionId = await ensureSession();
      await api.moveDeliveryToColdStorage(activeDelivery.id, {
        sessionId,
        destination: coldDestination,
        zone: coldDestination,
      });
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
      const sessionId = await ensureSession();
      await api.cancelReceivingBasket(batchId, { sessionId, reason: 'لغو در ایستگاه دریافت' });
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
      const sessionId = await ensureSession();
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
        sessionId,
        product,
        grade,
        size,
        reason: postConfirmReason,
        ...(measurementId ? { measurementId } : Number(postConfirmManualKg) > 0 ? { weightKg: Number(postConfirmManualKg) } : {}),
      });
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
      const sessionId = await ensureSession();
      await api.applyExceptionalBatchOverride(overrideBasket.id, {
        sessionId,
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

  if (loading) {
    return <div className="p-8 text-center text-[13px] text-[#718079]">در حال بارگذاری داده‌های دریافت از سرور...</div>;
  }

  return (
    <div className="mx-auto max-w-[1280px] space-y-4 p-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}

      {shortageAlerts.length > 0 && (
        <NoticeBanner tone="warn">
          <b>هشدار کمبود بحرانی وزن ({shortageAlerts.length} مورد):</b>{' '}
          {shortageAlerts.map((a) => `${a.productionArea || a.entityType}: ${a.note || ''}`).join(' | ')}
        </NoticeBanner>
      )}

      {!activeDelivery || activeDelivery.status !== 'OPEN' ? (
        <Card className="p-5">
          <h2 className="text-[18px] font-extrabold text-[#17342d]">۱. شروع تحویل جدید</h2>
          <p className="mt-1 text-[12px] text-[#718079]">
            تأمین‌کننده را از داده‌های مرجع فعال انتخاب کرده و وزن/گرید مورد انتظار را ثبت کنید.
          </p>

          <form onSubmit={handleStartDelivery} className="mt-4 space-y-4">
            <label className="block text-[12px] font-bold text-[#3a554c]">
              تأمین‌کننده
              <select
                value={supplierCode}
                onChange={(e) => setSupplierCode(e.target.value)}
                required
                className="mt-1.5 h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[13px]"
              >
                {suppliers.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name} ({s.code})
                  </option>
                ))}
              </select>
            </label>

            <details open className="rounded-xl border border-[#dce6e1] bg-[#f8fbf9] p-3.5">
              <summary className="cursor-pointer text-[13px] font-bold text-[#174237]">
                ＋ وزن و گرید مورد انتظار (اختیاری) — مجموع: {faKg(expectedTotalKg)} kg
              </summary>
              <div className="mt-3 space-y-2">
                {expectedRows.map((row, idx) => (
                  <div key={row.id} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
                    <select
                      aria-label={`گرید مورد انتظار ${idx + 1}`}
                      value={row.grade}
                      onChange={(e) => updateExpectedRow(row.id, 'grade', e.target.value)}
                      className="h-10 rounded-lg border border-[#cbd9d3] bg-white px-2.5 text-[12px]"
                    >
                      <option value="">انتخاب گرید</option>
                      {grades.map((g) => (
                        <option key={g.code} value={g.code}>{g.name || g.code}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="0.001"
                      step="0.001"
                      placeholder="وزن مورد انتظار (kg)"
                      value={row.expectedKg}
                      onChange={(e) => updateExpectedRow(row.id, 'expectedKg', e.target.value)}
                      className="h-10 rounded-lg border border-[#cbd9d3] bg-white px-3 text-[12px]"
                      dir="ltr"
                    />
                    <button
                      type="button"
                      disabled={expectedRows.length === 1}
                      onClick={() => removeExpectedRow(row.id)}
                      className="h-10 rounded-lg border border-[#efc4c4] bg-white px-3 text-[12px] font-bold text-[#b84242] disabled:opacity-40"
                    >
                      حذف
                    </button>
                  </div>
                ))}
                <ActionButton secondary onClick={addExpectedRow}>
                  ＋ افزودن گرید مورد انتظار
                </ActionButton>
              </div>
            </details>

            <ActionButton type="submit" disabled={busy} fullWidth>
              {busy ? 'در حال ثبت...' : 'شروع تحویل رسمی'}
            </ActionButton>
          </form>
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[1.05fr_1fr]">
          <Card className="p-5">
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
                <ActionButton secondary disabled={busy || deliveryBaskets.length === 0} onClick={handleCompleteDelivery}>
                  پایان تحویل ({faKg(deliveryBaskets.length)} سبد)
                </ActionButton>
              </div>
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

              <ScannerInput
                label="اسکن سخت‌افزاری QR سبد"
                scanner={scanner}
                required={!editingBasketId}
                devSuggestedCode={containers[0]?.code}
              />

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

              <ActionButton type="submit" disabled={busy} fullWidth>
                {busy
                  ? 'در حال ارسال به سرور...'
                  : editingBasketId
                    ? 'ذخیره ویرایش سبد ✓'
                    : `ثبت سبد با وزن باسکول (${faKg(weightKg)} kg) ←`}
              </ActionButton>
            </form>

            {deliveryBaskets.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#edf2ef] pt-3">
                <select
                  value={coldDestination}
                  onChange={(e) => setColdDestination(e.target.value)}
                  className="h-10 flex-1 rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[12px]"
                >
                  {zones.filter((z) => z.code !== 'RECEIVING').map((z) => (
                    <option key={z.code} value={z.code}>{z.name || z.code}</option>
                  ))}
                  {!zones.length && <option value="COLD_ROOM_POSITIVE_DIRTY">سردخانه مثبت کثیف</option>}
                </select>
                <ActionButton secondary disabled={busy} onClick={handleMoveToCold}>
                  انتقال به سردخانه
                </ActionButton>
              </div>
            )}
          </Card>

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
    </div>
  );
}

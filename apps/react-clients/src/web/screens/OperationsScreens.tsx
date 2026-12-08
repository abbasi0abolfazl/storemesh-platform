import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../core/auth';
import { dtTehran, faKg, statusLabel, translateOperationalError } from '../../core/format';
import { TerminalSharedScaleBar } from '../../shared/ScaleConsole';
import { ActionButton, Card, EmptyState, ModalDialog, NoticeBanner, StatusBadge } from '../../shared/UIPrimitives';
import { FreshExportStation, PackagingStation } from '../../terminal/stations/PackagingShippingStations';
import { CyclesStation, ProcessingStation, SortingStation } from '../../terminal/stations/ProductionStations';
import { ReceivingStation } from '../../terminal/stations/ReceivingStation';

export function WebReceivingScreen() {
  const { api } = useAuth();
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'OPEN' | 'COMPLETED' | 'CANCELLED'>('ALL');
  const [showStation, setShowStation] = useState(false);
  const [scorecard, setScorecard] = useState<any>(null);
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      setDeliveries(await api.deliveries());
    } catch (err) {
      setNotice(translateOperationalError(err));
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () => (filter === 'ALL' ? deliveries : deliveries.filter((d) => d.status === filter)),
    [deliveries, filter],
  );

  return (
    <div className="space-y-4" dir="rtl">
      {notice && <NoticeBanner tone="error">{notice}</NoticeBanner>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(['ALL', 'OPEN', 'COMPLETED', 'CANCELLED'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-full px-3 py-1.5 text-[12px] font-bold ${
                filter === f ? 'bg-[#176b50] text-white' : 'bg-[#e8efec] text-[#425b52]'
              }`}
            >
              {f === 'ALL' ? 'همه' : statusLabel(f)}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <ActionButton secondary onClick={load}>↻ بروزرسانی</ActionButton>
          <ActionButton onClick={() => setShowStation((v) => !v)}>
            {showStation ? 'بستن ایستگاه دریافت' : '＋ عملیات دریافت و توزین'}
          </ActionButton>
        </div>
      </div>

      {showStation && (
        <Card className="overflow-hidden">
          <TerminalSharedScaleBar stationLabel="دریافت (وب)" />
          <ReceivingStation />
        </Card>
      )}

      <Card className="p-5">
        <h2 className="mb-3 text-[16px] font-extrabold text-[#17342d]">لیست تحویل‌های ورودی ({faKg(filtered.length)})</h2>
        {filtered.length === 0 ? (
          <EmptyState>تحویلی با این فیلتر یافت نشد.</EmptyState>
        ) : (
          <div className="space-y-2">
            {filtered.map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-3 text-[12px]">
                <div>
                  <b className="font-mono text-[#17342d]">{d.code}</b>
                  <span className="mx-2 text-[#5c726b]">{d.supplierCode}</span>
                  <StatusBadge text={statusLabel(d.status)} tone={d.status === 'COMPLETED' ? 'good' : d.status === 'OPEN' ? 'warn' : 'bad'} />
                  <div className="mt-1 text-[11px] text-[#718079]">
                    سبدها: {faKg((d.baskets || []).length)} · دریافت: <b className="font-mono">{faKg(d.receivedTotalKg ?? 0)} kg</b>
                    {d.expectedTotalKg != null && ` / انتظار: ${faKg(d.expectedTotalKg)} kg`} · {dtTehran(d.startedAt)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => setScorecard(await api.deliveryFulfillment(d.id).catch(() => null))}
                  className="rounded-lg border border-[#cbd8d2] bg-white px-3 py-1.5 text-[11px] font-bold text-[#174237] hover:bg-[#eff8f5]"
                >
                  کارنامه تطابق
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <ModalDialog open={Boolean(scorecard)} title="کارنامه تطابق تحویل" onClose={() => setScorecard(null)}>
        {scorecard && (
          <div className="space-y-2 text-[13px]">
            <div>دریافت‌شده: <b className="font-mono">{faKg(scorecard.receivedTotalKg)} kg</b></div>
            {scorecard.expectedTotalKg != null && (
              <div>مورد انتظار: <b className="font-mono">{faKg(scorecard.expectedTotalKg)} kg</b> ({scorecard.receivingFulfillmentPercent ?? '—'}%)</div>
            )}
          </div>
        )}
      </ModalDialog>
    </div>
  );
}

export function WebInventoryScreen() {
  const { api } = useAuth();
  const [inventory, setInventory] = useState<any[]>([]);
  const [adjustments, setAdjustments] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [zoneFilter, setZoneFilter] = useState('');
  const [search, setSearch] = useState('');
  const [adjBatchId, setAdjBatchId] = useState('');
  const [adjType, setAdjType] = useState('COUNT_CORRECTION');
  const [adjDelta, setAdjDelta] = useState('');
  const [adjReason, setAdjReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const [inv, adj, zn] = await Promise.all([
        api.inventory(),
        api.inventoryAdjustments().catch(() => []),
        api.masterData('zones'),
      ]);
      setInventory(inv);
      setAdjustments(adj);
      setZones(zn);
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventory.filter((b) => {
      if (zoneFilter && b.zone !== zoneFilter) return false;
      if (!q) return true;
      return [b.code, b.rootBatchCode, b.product, b.grade, b.zone, b.supplier].some((v) =>
        String(v || '').toLowerCase().includes(q),
      );
    });
  }, [inventory, zoneFilter, search]);

  const handleRequestAdj = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjBatchId || !adjReason.trim()) return;
    setBusy(true);
    setNotice(null);
    try {
      await api.requestInventoryAdjustment({
        batchId: adjBatchId,
        adjustmentType: adjType,
        deltaKg: Number(adjDelta || 0),
        reason: adjReason,
      });
      setAdjDelta('');
      setAdjReason('');
      setNotice({ tone: 'success', text: 'درخواست تعدیل موجودی ثبت شد.' });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      <Card className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[16px] font-extrabold text-[#17342d]">موجودی زنده بچ‌ها ({faKg(filtered.length)})</h2>
          <div className="flex flex-wrap gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجوی کد، محصول یا گرید..."
              className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px]"
            />
            <select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              className="h-10 rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[12px]"
            >
              <option value="">همه زون‌ها</option>
              {zones.map((z) => <option key={z.code} value={z.code}>{z.name || z.code}</option>)}
            </select>
            <ActionButton secondary onClick={load}>↻</ActionButton>
          </div>
        </div>
        {filtered.length === 0 ? (
          <EmptyState>موجودی با این شرایط یافت نشد.</EmptyState>
        ) : (
          <div className="max-h-[380px] space-y-2 overflow-auto">
            {filtered.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-3 text-[12px]">
                <div>
                  <b className="font-mono text-[#17342d]">{b.rootBatchCode || b.code}</b>
                  <span className="mx-2 text-[#5c726b]">{b.product} · گرید {b.grade} · {b.size}</span>
                  <StatusBadge text={statusLabel(b.status)} tone={b.status === 'QUARANTINED' ? 'bad' : 'good'} />
                  <div className="mt-1 text-[11px] text-[#718079]">زون: {b.zone} · تأمین‌کننده: {b.supplier || '—'}</div>
                </div>
                <div className="flex items-center gap-2">
                  <b className="font-mono text-[14px] text-[#176b50]">{faKg(b.weightKg)} kg</b>
                  <button
                    type="button"
                    onClick={() => setAdjBatchId(b.id)}
                    className="rounded border border-[#cbd8d2] bg-white px-2.5 py-1 text-[11px] font-bold text-[#174237]"
                  >
                    تعدیل
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-3 text-[15px] font-extrabold text-[#17342d]">درخواست تعدیل موجودی</h3>
          <form onSubmit={handleRequestAdj} className="space-y-3">
            <select
              value={adjBatchId}
              onChange={(e) => setAdjBatchId(e.target.value)}
              required
              className="h-10 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[12px]"
            >
              <option value="">انتخاب بچ...</option>
              {inventory.map((b) => (
                <option key={b.id} value={b.id}>{b.code} ({b.product} · {faKg(b.weightKg)} kg)</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select value={adjType} onChange={(e) => setAdjType(e.target.value)} className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px]">
                <option value="COUNT_CORRECTION">اصلاح شمارش</option>
                <option value="SPOILAGE">ضایعات</option>
                <option value="LOCATION_CORRECTION">اصلاح مکان</option>
              </select>
              <input
                type="number"
                step="0.001"
                value={adjDelta}
                onChange={(e) => setAdjDelta(e.target.value)}
                placeholder="تغییر وزن (kg)"
                dir="ltr"
                className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px]"
              />
            </div>
            <input
              value={adjReason}
              onChange={(e) => setAdjReason(e.target.value)}
              required
              placeholder="دلیل تعدیل"
              className="h-10 w-full rounded-xl border border-[#cbd9d3] px-3 text-[12px]"
            />
            <ActionButton type="submit" disabled={busy} fullWidth>ثبت درخواست تعدیل</ActionButton>
          </form>
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 text-[15px] font-extrabold text-[#17342d]">درخواست‌های تعدیل ({faKg(adjustments.length)})</h3>
          {adjustments.length === 0 ? (
            <EmptyState>درخواستی ثبت نشده است.</EmptyState>
          ) : (
            <div className="max-h-[260px] space-y-2 overflow-auto">
              {adjustments.map((a) => (
                <div key={a.id} className="rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-3 text-[12px]">
                  <div className="flex items-center justify-between">
                    <b>{a.adjustmentType} · <span className="font-mono">{faKg(a.deltaKg)} kg</span></b>
                    <StatusBadge text={statusLabel(a.status)} tone={a.status === 'APPROVED' ? 'good' : a.status === 'REJECTED' ? 'bad' : 'warn'} />
                  </div>
                  <p className="mt-1 text-[11px] text-[#5c726b]">{a.reason}</p>
                  {a.status === 'PENDING' && (
                    <div className="mt-2 flex gap-2">
                      <ActionButton onClick={async () => { await api.approveInventoryAdjustment(a.id); await load(); }}>تأیید</ActionButton>
                      <ActionButton danger onClick={async () => { await api.rejectInventoryAdjustment(a.id, 'رد توسط مدیر'); await load(); }}>رد</ActionButton>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

export function WebInventoryMovementScreen() {
  const { api, ensureSession } = useAuth();
  const [containers, setContainers] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [containerId, setContainerId] = useState('');
  const [targetZone, setTargetZone] = useState('');
  const [reason, setReason] = useState('');
  const [emEntityId, setEmEntityId] = useState('');
  const [emZone, setEmZone] = useState('');
  const [emReason, setEmReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    const [cont, inv, zn] = await Promise.all([api.containers(), api.inventory(), api.masterData('zones')]);
    setContainers(cont);
    setInventory(inv);
    setZones(zn);
    setContainerId((prev) => prev || cont[0]?.id || '');
    setTargetZone((prev) => prev || zn[0]?.code || '');
    setEmEntityId((prev) => prev || inv[0]?.id || '');
    setEmZone((prev) => prev || zn[0]?.code || '');
  }, [api]);

  useEffect(() => {
    load().catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }));
  }, [load]);

  const handleMove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!containerId || !targetZone) return;
    setBusy(true);
    setNotice(null);
    try {
      const sessionId = await ensureSession();
      await api.moveContainer(containerId, {
        zone: targetZone,
        destinationZoneCode: targetZone,
        scannedContainerId: containerId,
        sessionId,
        reason,
      });
      setReason('');
      setNotice({ tone: 'success', text: 'ظرف با موفقیت منتقل شد.' });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleEmergency = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emEntityId || !emZone || !emReason.trim()) return;
    setBusy(true);
    setNotice(null);
    try {
      const sessionId = await ensureSession();
      await api.emergencyRelocate('BATCH', emEntityId, { zone: emZone, destination: emZone, reason: emReason, sessionId });
      setEmReason('');
      setNotice({ tone: 'success', text: 'انتقال اضطراری با ثبت ممیزی انجام شد.' });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2" dir="rtl">
      {notice && <div className="lg:col-span-2"><NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner></div>}
      <Card className="p-5">
        <h2 className="mb-3 text-[16px] font-extrabold text-[#17342d]">انتقال ظرف بین زون‌ها</h2>
        <form onSubmit={handleMove} className="space-y-3">
          <select value={containerId} onChange={(e) => setContainerId(e.target.value)} className="h-11 w-full rounded-xl border border-[#cbd9d3] px-3 text-[12px]">
            {containers.map((c) => <option key={c.id} value={c.id}>{c.code} · {c.zone} ({statusLabel(c.status)})</option>)}
          </select>
          <select value={targetZone} onChange={(e) => setTargetZone(e.target.value)} className="h-11 w-full rounded-xl border border-[#cbd9d3] px-3 text-[12px]">
            {zones.map((z) => <option key={z.code} value={z.code}>{z.name || z.code}</option>)}
          </select>
          <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="علت انتقال" className="h-11 w-full rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
          <ActionButton type="submit" disabled={busy} fullWidth>ثبت انتقال ظرف</ActionButton>
        </form>
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 text-[16px] font-extrabold text-[#b84242]">جابجایی استثنایی / اضطراری</h2>
        <form onSubmit={handleEmergency} className="space-y-3">
          <select value={emEntityId} onChange={(e) => setEmEntityId(e.target.value)} className="h-11 w-full rounded-xl border border-[#cbd9d3] px-3 text-[12px]">
            {inventory.map((b) => <option key={b.id} value={b.id}>{b.code} · {b.zone} · {faKg(b.weightKg)} kg</option>)}
          </select>
          <select value={emZone} onChange={(e) => setEmZone(e.target.value)} className="h-11 w-full rounded-xl border border-[#cbd9d3] px-3 text-[12px]">
            {zones.map((z) => <option key={z.code} value={z.code}>{z.name || z.code}</option>)}
          </select>
          <input value={emReason} onChange={(e) => setEmReason(e.target.value)} required placeholder="دلیل الزامی جابجایی اضطراری" className="h-11 w-full rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
          <ActionButton danger type="submit" disabled={busy} fullWidth>اجرای جابجایی اضطراری</ActionButton>
        </form>
      </Card>
    </div>
  );
}

export function WebProductionScreen() {
  const [tab, setTab] = useState<'SORTING' | 'WASH' | 'SLICE' | 'FREEZE' | 'DRY' | 'FREEZE_DRY'>('SORTING');
  const tabs: Array<{ id: typeof tab; label: string }> = [
    { id: 'SORTING', label: 'سورتینگ' },
    { id: 'WASH', label: 'شستشو' },
    { id: 'SLICE', label: 'اسلایس' },
    { id: 'FREEZE', label: 'فریز' },
    { id: 'DRY', label: 'خشک‌کن' },
    { id: 'FREEZE_DRY', label: 'فریزدرای' },
  ];
  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-[12px] font-bold ${tab === t.id ? 'bg-[#176b50] text-white' : 'border border-[#cbd8d2] bg-white text-[#174237]'}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <Card className="overflow-hidden">
        <TerminalSharedScaleBar stationLabel="خط تولید (وب)" />
        {tab === 'SORTING' && <SortingStation />}
        {(tab === 'WASH' || tab === 'SLICE') && <ProcessingStation process={tab} />}
        {(tab === 'FREEZE' || tab === 'DRY' || tab === 'FREEZE_DRY') && <CyclesStation cycleType={tab} />}
      </Card>
    </div>
  );
}

export function WebPackagingScreen() {
  return (
    <Card className="overflow-hidden" dir="rtl">
      <TerminalSharedScaleBar stationLabel="بسته‌بندی (وب)" />
      <PackagingStation />
    </Card>
  );
}

export function WebFreshExportScreen() {
  return (
    <Card className="overflow-hidden" dir="rtl">
      <TerminalSharedScaleBar stationLabel="صادرات تازه (وب)" />
      <FreshExportStation />
    </Card>
  );
}

export function WebShipmentsScreen() {
  const { api, ensureSession } = useAuth();
  const [shipments, setShipments] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [salesOrders, setSalesOrders] = useState<any[]>([]);
  const [custCode, setCustCode] = useState('');
  const [custName, setCustName] = useState('');
  const [orderCustId, setOrderCustId] = useState('');
  const [orderRef, setOrderRef] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const [sh, cu, so] = await Promise.all([api.shipments(), api.customers(), api.salesOrders().catch(() => [])]);
      setShipments(sh);
      setCustomers(cu);
      setSalesOrders(so);
      setOrderCustId((prev) => prev || cu[0]?.id || '');
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.createCustomer({ code: custCode, name: custName });
      setCustCode('');
      setCustName('');
      setNotice({ tone: 'success', text: 'مشتری جدید ثبت شد.' });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderCustId) return;
    setBusy(true);
    try {
      await api.createSalesOrder({ customerId: orderCustId, reference: orderRef || undefined });
      setOrderRef('');
      setNotice({ tone: 'success', text: 'سفارش فروش ثبت شد.' });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleTransition = async (id: string, action: string) => {
    setBusy(true);
    try {
      const sessionId = await ensureSession();
      await api.transitionShipment(id, action, { sessionId });
      setNotice({ tone: 'success', text: `وضعیت ارسال به ${action} تغییر یافت.` });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-3 text-[15px] font-extrabold text-[#17342d]">ثبت مشتری جدید ({faKg(customers.length)})</h3>
          <form onSubmit={handleCreateCustomer} className="flex flex-wrap gap-2">
            <input value={custCode} onChange={(e) => setCustCode(e.target.value)} required placeholder="کد مشتری" dir="ltr" className="h-10 flex-1 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
            <input value={custName} onChange={(e) => setCustName(e.target.value)} required placeholder="نام مشتری" className="h-10 flex-1 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
            <ActionButton type="submit" disabled={busy}>ثبت مشتری</ActionButton>
          </form>
        </Card>
        <Card className="p-5">
          <h3 className="mb-3 text-[15px] font-extrabold text-[#17342d]">ثبت سفارش فروش ({faKg(salesOrders.length)})</h3>
          <form onSubmit={handleCreateOrder} className="flex flex-wrap gap-2">
            <select value={orderCustId} onChange={(e) => setOrderCustId(e.target.value)} className="h-10 flex-1 rounded-xl border border-[#cbd9d3] px-3 text-[12px]">
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name || c.code}</option>)}
            </select>
            <input value={orderRef} onChange={(e) => setOrderRef(e.target.value)} placeholder="شماره مرجع (اختیاری)" className="h-10 flex-1 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
            <ActionButton type="submit" disabled={busy}>ثبت سفارش</ActionButton>
          </form>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="mb-3 text-[16px] font-extrabold text-[#17342d]">محموله‌های ارسال ({faKg(shipments.length)})</h2>
        {shipments.length === 0 ? (
          <EmptyState>ارسالی ثبت نشده است.</EmptyState>
        ) : (
          <div className="space-y-2">
            {shipments.map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-3 text-[12px]">
                <div>
                  <b className="font-mono">{s.code}</b>
                  <span className="mx-2 text-[#5c726b]">{s.destination || '—'}</span>
                  <StatusBadge text={statusLabel(s.status)} tone={s.status === 'SHIPPED' ? 'good' : 'neutral'} />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {s.status === 'DRAFT' && <ActionButton secondary onClick={() => handleTransition(s.id, 'START_PICKING')}>شروع جمع‌آوری</ActionButton>}
                  {s.status === 'PICKING' && <ActionButton secondary onClick={() => handleTransition(s.id, 'READY')}>آماده بارگیری</ActionButton>}
                  {s.status === 'READY' && <ActionButton secondary onClick={() => handleTransition(s.id, 'LOAD')}>بارگیری</ActionButton>}
                  {s.status === 'LOADED' && <ActionButton onClick={() => handleTransition(s.id, 'SHIP')}>ارسال نهایی</ActionButton>}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../core/auth';
import { cleanMasterLabel, dtTehran, faKg, statusLabel, translateOperationalError } from '../../core/format';
import { TerminalSharedScaleBar } from '../../shared/ScaleConsole';
import { InventoryBatchRow } from '../../shared/InventoryComponents';
import { ActionButton, Card, EmptyState, ModalDialog, NoticeBanner, RefreshIcon, StatCard, StatusBadge, TableHeader, TableRow } from '../../shared/UIPrimitives';
import { FreshExportStation, PackagingStation, ShippingStation } from '../../terminal/stations/PackagingShippingStations';
import {
  DryerOutputStation,
  FreezeDryEntryStation,
  FreezeDryOutputStation,
  FreezeOutputStation,
  SliceStation,
  SortingEntryStation,
  SortingExitStation,
  WashEntryStation,
  WashExitStation,
} from '../../terminal/stations/ProductionStations';
import { ReceivingStation } from '../../terminal/stations/ReceivingStation';

export function WebReceivingScreen() {
  const { api } = useAuth();
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'OPEN' | 'COMPLETED' | 'CANCELLED'>('ALL');
  const [showStation, setShowStation] = useState(true);
  const [scorecard, setScorecard] = useState<any>(null);
  const [notice, setNotice] = useState('');
  const [editDeliveryId, setEditDeliveryId] = useState('');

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
    () => (filter === 'ALL' ? deliveries : deliveries.filter((d) => d.status === filter)).slice(0, 7),
    [deliveries, filter],
  );

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[22px] font-bold text-[#18302a]">عملیات دریافت و توزین</h2>
          <p className="text-[14px] text-[#4d5f58]">تعریف محموله ورودی، ثبت و توزین ظروف و تحویل به سردخانه</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge text="سایت ایران" tone="good" />
          <ActionButton secondary onClick={load}><RefreshIcon size={15} className="ml-1.5" />بروزرسانی</ActionButton>
          <ActionButton onClick={() => setShowStation((v) => !v)}>
            {showStation ? 'مخفی کردن ایستگاه دریافت' : '＋ عملیات دریافت و توزین'}
          </ActionButton>
        </div>
      </div>

      {notice && <NoticeBanner tone="error">{notice}</NoticeBanner>}

      {showStation && (
        <Card className="overflow-hidden">
          <TerminalSharedScaleBar stationLabel="دریافت (وب)" />
          <ReceivingStation key={editDeliveryId || 'receiving'} initialDeliveryId={editDeliveryId} embedded />
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#edf2ef] px-4 py-2">
          <div className="flex items-center gap-2">
            <span className="grid h-6 w-6 place-items-center rounded-full bg-[#e1f2eb] text-[#176b50]">↟</span>
            <h3 className="text-[16px] font-bold text-[#18302a]">تحویل‌های اخیر ({faKg(filtered.length)})</h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['ALL', 'OPEN', 'COMPLETED', 'CANCELLED'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`rounded-full px-3 py-1 text-[13px] font-bold ${
                  filter === f ? 'bg-[#176b50] text-white' : 'bg-[#e8efec] text-[#425b52]'
                }`}
              >
                {f === 'ALL' ? 'همه' : statusLabel(f)}
              </button>
            ))}
          </div>
        </div>
        {filtered.length === 0 ? (
          <div className="p-5">
            <EmptyState>تحویلی با این فیلتر یافت نشد.</EmptyState>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <div className="min-w-[680px]">
              <div className="web-keep-cols grid grid-cols-[1fr_1fr_1.1fr_.55fr_.75fr_.8fr_.85fr] gap-3 bg-[#fbfdfc] px-4 py-1.5 text-[12px] font-bold text-[#4d5f58]">
                <span>کد</span>
                <span>بچ تجمیعی</span>
                <span>تأمین‌کننده</span>
                <span>سبدها</span>
                <span>وزن</span>
                <span>وضعیت</span>
                <span>عملیات</span>
              </div>
              {filtered.map((d) => (
                <div
                  key={d.id}
                  className="web-keep-cols grid grid-cols-[1fr_1fr_1.1fr_.55fr_.75fr_.8fr_.85fr] items-center gap-3 border-t border-[#e8efeb] px-4 py-1.5 text-[13px]"
                >
                <div>
                  <b className="block font-mono text-[#17342d]">{d.code}</b>
                  <small className="text-[12px] text-[#4e6059]">{dtTehran(d.startedAt)}</small>
                </div>
                <b className="font-mono text-[#365c4f]">{d.batchCode || d.rootBatchCode || '—'}</b>
                <span>{d.supplierName || d.supplierCode || '—'}</span>
                <b className="font-mono">{faKg((d.baskets || []).length)}</b>
                <div>
                  <b className="font-mono">{faKg(d.receivedTotalKg ?? 0)} kg</b>
                  {Number(d.soilTotalKg || 0) > 0 && (
                    <small className="block text-[11px] font-bold text-[#8a4b08]">
                      خاک: {faKg(d.soilTotalKg)} kg
                    </small>
                  )}
                </div>
                <div>
                  <StatusBadge
                    text={statusLabel(d.status)}
                    tone={d.status === 'COMPLETED' ? 'good' : d.status === 'OPEN' ? 'warn' : 'bad'}
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {d.status !== 'CANCELLED' && (
                    <button
                      type="button"
                      onClick={() => { setEditDeliveryId(d.id); setShowStation(true); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                      className="rounded-lg bg-[#176b50] px-2.5 py-1.5 text-[13px] font-bold text-white hover:bg-[#14573f]"
                    >
                      اصلاح محموله
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={async () => setScorecard(await api.deliveryFulfillment(d.id).catch(() => null))}
                    className="rounded-lg border border-[#cbd8d2] bg-white px-2.5 py-1.5 text-[13px] font-bold text-[#174237] hover:bg-[#eff8f5]"
                  >
                    کارنامه تطابق
                  </button>
                </div>
              </div>
            ))}
            </div>
          </div>
        )}
      </Card>

      <ModalDialog open={Boolean(scorecard)} title="کارنامه تطابق تحویل" onClose={() => setScorecard(null)}>
        {scorecard && (
          <div className="space-y-2 text-[15px]">
            <div>دریافت‌شده: <b className="font-mono">{faKg(scorecard.receivedTotalKg)} kg</b></div>
            {Number(scorecard.soilTotalKg || 0) > 0 && (
              <div>وزن خاک (گزارش‌شده برای مدیر): <b className="font-mono text-[#8a4b08]">{faKg(scorecard.soilTotalKg)} kg</b></div>
            )}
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
  const [containers, setContainers] = useState<any[]>([]);
  const [adjustments, setAdjustments] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [zoneFilter, setZoneFilter] = useState('');
  const [viewMode, setViewMode] = useState<'batches' | 'containers'>('batches');
  const [quickFilter, setQuickFilter] = useState<'ALL' | 'COLD' | 'SORTING' | 'QUARANTINED'>('ALL');
  const [search, setSearch] = useState('');
  const [adjBatchId, setAdjBatchId] = useState('');
  const [adjType, setAdjType] = useState('COUNT_CORRECTION');
  const [adjDelta, setAdjDelta] = useState('');
  const [adjReason, setAdjReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const [inv, cont, adj, zn] = await Promise.all([
        api.inventory(),
        api.containers().catch(() => []),
        api.inventoryAdjustments().catch(() => []),
        api.masterData('zones'),
      ]);
      setInventory(inv);
      setContainers(cont);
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
      if (quickFilter === 'COLD' && !String(b.zone || '').toUpperCase().includes('COLD')) return false;
      if (quickFilter === 'SORTING' && !String(b.zone || '').toUpperCase().includes('SORT')) return false;
      if (quickFilter === 'QUARANTINED' && b.status !== 'QUARANTINED') return false;
      if (!q) return true;
      return [b.code, b.rootBatchCode, b.product, b.grade, b.zone, b.supplier].some((v) =>
        String(v || '').toLowerCase().includes(q),
      );
    });
  }, [inventory, zoneFilter, quickFilter, search]);

  const containerCodeById = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of containers) {
      if (c.id && c.code) map.set(c.id, c.code);
    }
    return map;
  }, [containers]);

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

  const totalNetKg = useMemo(
    () => inventory.reduce((sum, b) => sum + Number(b.weightKg || 0), 0),
    [inventory],
  );
  const quarantinedCount = useMemo(
    () => inventory.filter((b) => b.status === 'QUARANTINED' || b.agingWarning).length,
    [inventory],
  );
  const filteredContainers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return containers.filter((c) => {
      if (zoneFilter && c.zone !== zoneFilter && c.currentZone !== zoneFilter) return false;
      if (!q) return true;
      return [c.code, c.type, c.status, c.zone, c.currentZone].some((v) =>
        String(v || '').toLowerCase().includes(q),
      );
    });
  }, [containers, zoneFilter, search]);

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-[24px] font-bold text-[#18302a]">موجودی و رهگیری</h2>
          <p className="text-[15px] text-[#718079]">نمای سلسله‌مراتبی بچ، ظروف و وضعیت نگهداری در سردخانه</p>
        </div>
        <StatusBadge text="داده زنده سرور" tone="good" />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="بچ فعال" value={faKg(inventory.length)} />
        <StatCard label="ظروف ثبت‌شده" value={faKg(containers.length)} />
        <StatCard label="وزن خالص کل" value={`${faKg(totalNetKg)} kg`} />
        <StatCard label="قرنطینه / هشدار" value={faKg(quarantinedCount)} />
      </div>

      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      <Card className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('batches')}
              className={`h-10 rounded-lg px-4 text-[14px] font-bold ${
                viewMode === 'batches' ? 'bg-[#176b50] text-white' : 'bg-[#edf2ef] text-[#425b52]'
              }`}
            >
              نمای بچ‌ها ({faKg(filtered.length)})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('containers')}
              className={`h-10 rounded-lg px-4 text-[14px] font-bold ${
                viewMode === 'containers' ? 'bg-[#176b50] text-white' : 'bg-[#edf2ef] text-[#425b52]'
              }`}
            >
              نمای ظروف ({faKg(filteredContainers.length)})
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجوی بچ، QR، محصول یا گرید..."
              className="h-11 rounded-xl border border-[#cbd9d3] px-3 text-[14px]"
            />
            <select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value)}
              className="h-11 rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[14px]"
            >
              <option value="">همه زون‌ها</option>
              {zones.map((z) => <option key={z.code} value={z.code}>{z.name || z.code}</option>)}
            </select>
            <ActionButton secondary onClick={load}>↻</ActionButton>
          </div>
        </div>
        {viewMode === 'batches' && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {([
              ['ALL', 'همه'],
              ['COLD', 'سردخانه'],
              ['SORTING', 'سورتینگ'],
              ['QUARANTINED', 'قرنطینه'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setQuickFilter(key)}
                className={`rounded-full px-3 py-1 text-[13px] font-bold ${
                  quickFilter === key ? 'bg-[#176b50] text-white' : 'bg-[#e8efec] text-[#425b52]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        {viewMode === 'batches' ? (
          filtered.length === 0 ? (
            <EmptyState>موجودی با این شرایط یافت نشد.</EmptyState>
          ) : (
            <div className="max-h-[420px] space-y-2 overflow-auto">
              {filtered.map((b) => (
                <InventoryBatchRow
                  key={b.id}
                  batch={b}
                  containerCode={b.containerCode || (b.containerId ? containerCodeById.get(b.containerId) : undefined)}
                  onRequestAdjust={setAdjBatchId}
                />
              ))}
            </div>
          )
        ) : filteredContainers.length === 0 ? (
          <EmptyState>ظرفی با این شرایط یافت نشد.</EmptyState>
        ) : (
          <div className="max-h-[420px] overflow-auto">
            <div className="min-w-[640px]">
              <div className="web-keep-cols grid grid-cols-[1fr_1fr_.8fr_.8fr_1fr_.8fr] gap-2 bg-[#f7faf8] px-3 py-2 text-[13px] font-bold text-[#718079]">
                <span>کد ظرف</span>
                <span>نوع</span>
                <span>وزن خالی</span>
                <span>ظرفیت</span>
                <span>موقعیت</span>
                <span>وضعیت</span>
              </div>
              {filteredContainers.map((c) => (
                <div key={c.id || c.code} className="web-keep-cols grid grid-cols-[1fr_1fr_.8fr_.8fr_1fr_.8fr] items-center gap-2 border-t border-[#edf2ef] px-3 py-2.5 text-[14px]">
                <b className="font-mono text-[#17342d]">{c.code}</b>
                <span>{c.type || 'سبد'}</span>
                <span className="font-mono">{c.tareKg != null ? `${faKg(c.tareKg)} kg` : '—'}</span>
                <span className="font-mono">{c.capacityKg != null ? `${faKg(c.capacityKg)} kg` : '—'}</span>
                <span>{c.zone || c.currentZone || '—'}</span>
                <StatusBadge
                  text={statusLabel(c.status || 'ACTIVE')}
                  tone={c.status === 'DAMAGED' || c.status === 'RETIRED' ? 'bad' : 'good'}
                />
              </div>
            ))}
            </div>
          </div>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-3 text-[17px] font-extrabold text-[#17342d]">درخواست تعدیل موجودی</h3>
          <form onSubmit={handleRequestAdj} className="space-y-3">
            <select
              value={adjBatchId}
              onChange={(e) => setAdjBatchId(e.target.value)}
              required
              className="h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[14px]"
            >
              <option value="">انتخاب بچ...</option>
              {inventory.map((b) => (
                <option key={b.id} value={b.id}>{b.code} ({b.product} · {faKg(b.weightKg)} kg)</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <select value={adjType} onChange={(e) => setAdjType(e.target.value)} className="h-11 rounded-xl border border-[#cbd9d3] px-3 text-[14px]">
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
                className="h-11 rounded-xl border border-[#cbd9d3] px-3 text-[14px]"
              />
            </div>
            <input
              value={adjReason}
              onChange={(e) => setAdjReason(e.target.value)}
              required
              placeholder="دلیل تعدیل"
              className="h-11 w-full rounded-xl border border-[#cbd9d3] px-3 text-[14px]"
            />
            <ActionButton type="submit" disabled={busy} fullWidth>ثبت درخواست تعدیل</ActionButton>
          </form>
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 text-[17px] font-extrabold text-[#17342d]">درخواست‌های تعدیل ({faKg(adjustments.length)})</h3>
          {adjustments.length === 0 ? (
            <EmptyState>درخواستی ثبت نشده است.</EmptyState>
          ) : (
            <div className="max-h-[260px] space-y-2 overflow-auto">
              {adjustments.map((a) => (
                <div key={a.id} className="rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-3 text-[14px]">
                  <div className="flex items-center justify-between">
                    <b>{a.adjustmentType} · <span className="font-mono">{faKg(a.deltaKg)} kg</span></b>
                    <StatusBadge text={statusLabel(a.status)} tone={a.status === 'APPROVED' ? 'good' : a.status === 'REJECTED' ? 'bad' : 'warn'} />
                  </div>
                  <p className="mt-1 text-[13px] text-[#5c726b]">{a.reason}</p>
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
        <h2 className="mb-3 text-[18px] font-extrabold text-[#17342d]">انتقال ظرف بین زون‌ها</h2>
        <form onSubmit={handleMove} className="space-y-3">
          <select value={containerId} onChange={(e) => setContainerId(e.target.value)} className="h-12 w-full rounded-xl border border-[#cbd9d3] px-3 text-[14px]">
            {containers.map((c) => <option key={c.id} value={c.id}>{c.code} · {c.zone} ({statusLabel(c.status)})</option>)}
          </select>
          <select value={targetZone} onChange={(e) => setTargetZone(e.target.value)} className="h-12 w-full rounded-xl border border-[#cbd9d3] px-3 text-[14px]">
            {zones.map((z) => <option key={z.code} value={z.code}>{z.name || z.code}</option>)}
          </select>
          <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="علت انتقال" className="h-12 w-full rounded-xl border border-[#cbd9d3] px-3 text-[14px]" />
          <ActionButton type="submit" disabled={busy} fullWidth>ثبت انتقال ظرف</ActionButton>
        </form>
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 text-[18px] font-extrabold text-[#b84242]">جابجایی استثنایی / اضطراری</h2>
        <form onSubmit={handleEmergency} className="space-y-3">
          <select value={emEntityId} onChange={(e) => setEmEntityId(e.target.value)} className="h-12 w-full rounded-xl border border-[#cbd9d3] px-3 text-[14px]">
            {inventory.map((b) => <option key={b.id} value={b.id}>{b.code} · {b.zone} · {faKg(b.weightKg)} kg</option>)}
          </select>
          <select value={emZone} onChange={(e) => setEmZone(e.target.value)} className="h-12 w-full rounded-xl border border-[#cbd9d3] px-3 text-[14px]">
            {zones.map((z) => <option key={z.code} value={z.code}>{z.name || z.code}</option>)}
          </select>
          <input value={emReason} onChange={(e) => setEmReason(e.target.value)} required placeholder="دلیل الزامی جابجایی اضطراری" className="h-12 w-full rounded-xl border border-[#cbd9d3] px-3 text-[14px]" />
          <ActionButton danger type="submit" disabled={busy} fullWidth>اجرای جابجایی اضطراری</ActionButton>
        </form>
      </Card>
    </div>
  );
}

type ProductionTabId =
  | 'overview'
  | 'sorting-entry'
  | 'sorting-exit'
  | 'wash-entry'
  | 'wash-exit'
  | 'slice'
  | 'FREEZE'
  | 'DRY'
  | 'FREEZE_DRY_ENTRY'
  | 'FREEZE_DRY_EXIT'
  | 'results';

export function WebProductionScreen() {
  const { api } = useAuth();
  const [tab, setTab] = useState<ProductionTabId>('overview');
  const [inventory, setInventory] = useState<any[]>([]);
  const [cycles, setCycles] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([api.inventory().catch(() => []), api.cycles().catch(() => [])]).then(([inv, cy]) => {
      setInventory(inv);
      setCycles(cy);
    });
  }, [api, tab]);

  const tabs: Array<[ProductionTabId, string]> = [
    ['overview', 'صف کار و مسیر'],
    ['sorting-entry', 'ورود به سورتینگ'],
    ['sorting-exit', 'خروج از سورتینگ'],
    ['wash-entry', 'ورود به شست‌وشو'],
    ['wash-exit', 'خروج از شست‌وشو'],
    ['slice', 'ثبت اسلایس'],
    ['FREEZE', 'خروج فریز و بسته‌بندی'],
    ['DRY', 'خروج خشک‌کن و بسته‌بندی'],
    ['FREEZE_DRY_ENTRY', 'ورود به فریزدرای'],
    ['FREEZE_DRY_EXIT', 'خروج فریزدرای و بسته‌بندی'],
    ['results', 'نتایج و رویدادها'],
  ];

  const liveBatches = inventory.filter((b) => !['CANCELLED', 'CONSUMED', 'SCRAPPED', 'SHIPPED'].includes(b.status));
  const activeCycles = cycles.filter((c) => ['CREATED', 'RUNNING', 'IN_PROGRESS', 'PAUSED', 'COMPLETING'].includes(c.status));

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-[24px] font-bold text-[#18302a]">تولید</h2>
          <p className="text-[15px] text-[#718079]">عملیات خط تولید، شست‌وشو، اسلایس و چرخه‌های دستگاه</p>
        </div>
        <StatusBadge text="سایت ایران" tone="good" />
      </div>

      <div className="flex flex-wrap gap-1.5">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`rounded-full px-3.5 py-1.5 text-[14px] font-bold transition-colors ${
              tab === id ? 'bg-[#176b50] text-white' : 'bg-[#e8efec] text-[#718079] hover:bg-[#d0e0da]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-5">
          {[
            { title: 'عملیات نظارتی', hint: 'نظارت بر صف و نتیجه فرایندها', items: [['overview', 'صف کار و مسیر', '↯'], ['results', 'نتایج و رویدادها', '▣']] },
            { title: 'عملیات سورتینگ', hint: 'ورودی و خروجی در دو ایستگاه مستقل', items: [['sorting-entry', 'ورود به سورتینگ', '⇥'], ['sorting-exit', 'خروج از سورتینگ', '⇤']] },
            { title: 'عملیات شست‌وشو', hint: 'ورودی و خروجی در دو ایستگاه مستقل', items: [['wash-entry', 'ورود به شست‌وشو', '⇥'], ['wash-exit', 'خروج از شست‌وشو', '⇤']] },
            { title: 'عملیات فریزینگ', hint: 'ثبت خروج، وزن و بسته‌بندی', items: [['FREEZE', 'ثبت خروج از فریز و بسته‌بندی', '❄']] },
            { title: 'عملیات اسلایس و خشک‌کن', hint: 'تأیید اسلایس و ثبت محصول خشک‌شده', items: [['slice', 'ثبت ورود به اسلایس', '▦'], ['DRY', 'ثبت خروج از خشک‌کن و بسته‌بندی', '♨']] },
            { title: 'عملیات فریزدرای', hint: 'ورود سینی از فریزر و خروج محصول نهایی', items: [['FREEZE_DRY_ENTRY', 'ثبت ورود به فریزدرای', '✣'], ['FREEZE_DRY_EXIT', 'ثبت خروج از فریزدرای و بسته‌بندی', '⇥']] },
          ].map((group) => (
            <section key={group.title}>
              <div className="mb-2.5 flex items-center gap-3">
                <b className="whitespace-nowrap text-[15px] text-[#18302a]">● {group.title}</b>
                <span className="h-px flex-1 bg-[#d8e4df]" />
                <small className="text-[13px] text-[#718079]">{group.hint}</small>
              </div>
              <div className={`grid gap-4 ${group.items.length > 1 ? 'sm:grid-cols-2' : 'grid-cols-1'}`}>
                {group.items.map(([id, label, icon]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id as ProductionTabId)}
                    className="cursor-pointer rounded-2xl border border-[#d8e4df] bg-white p-4 shadow-sm transition hover:border-[#176b50]"
                  >
                    <span
                      className={`block rounded-xl px-4 py-3 text-[16px] font-extrabold text-white ${
                        id === 'overview' ? 'bg-[#17332d]' : 'bg-[#115d49]'
                      }`}
                    >
                      {icon}　{label}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ))}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <StatCard label="بچ جاری" value={faKg(liveBatches.length)} />
            <StatCard label="مجموع وزن جاری" value={`${faKg(liveBatches.reduce((s, b) => s + Number(b.weightKg || 0), 0))} kg`} />
            <StatCard label="چرخه فعال ماشین" value={faKg(activeCycles.length)} />
          </div>
        </div>
      )}

      {tab === 'results' && (
        <Card className="overflow-hidden">
          <div className="border-b border-[#edf2ef] p-4">
            <h3 className="text-[17px] font-bold text-[#18302a]">وضعیت زنده بچ‌های خط تولید ({faKg(liveBatches.length)})</h3>
          </div>
          {liveBatches.length === 0 ? (
            <div className="p-6 text-center text-[14px] text-[#718079]">بچی در خط تولید ثبت نشده است.</div>
          ) : (
            <div>
              <TableHeader cols={['وضعیت', 'زون', 'وزن', 'محصول / گرید', 'کد بچ']} />
              {liveBatches.slice(0, 20).map((b) => (
                <TableRow
                  key={b.id}
                  cells={[
                    statusLabel(b.status),
                    b.zone || '—',
                    `${faKg(b.weightKg)} kg`,
                    `${cleanMasterLabel(b.product)} / ${cleanMasterLabel(b.grade)}`,
                    <b key="c" className="font-mono">{b.code}</b>,
                  ]}
                  badge={{ text: statusLabel(b.status), color: '#176b50', bg: '#e1f2eb' }}
                />
              ))}
            </div>
          )}
        </Card>
      )}

      {tab !== 'overview' && tab !== 'results' && (
        <Card className="overflow-hidden">
          <TerminalSharedScaleBar stationLabel="خط تولید (وب)" />
          {tab === 'sorting-entry' && <SortingEntryStation />}
          {tab === 'sorting-exit' && <SortingExitStation />}
          {tab === 'wash-entry' && <WashEntryStation />}
          {tab === 'wash-exit' && <WashExitStation />}
          {tab === 'slice' && <SliceStation />}
          {tab === 'FREEZE' && <FreezeOutputStation />}
          {tab === 'DRY' && <DryerOutputStation />}
          {tab === 'FREEZE_DRY_ENTRY' && <FreezeDryEntryStation />}
          {tab === 'FREEZE_DRY_EXIT' && <FreezeDryOutputStation />}
        </Card>
      )}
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
  const { api } = useAuth();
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
      const [cu, so] = await Promise.all([api.customers(), api.salesOrders().catch(() => [])]);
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

  return (
    <div className="space-y-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      <ShippingStation />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-3 text-[17px] font-extrabold text-[#18302a]">ثبت مشتری جدید ({faKg(customers.length)})</h3>
          <form onSubmit={handleCreateCustomer} className="flex flex-wrap gap-2">
            <input value={custCode} onChange={(e) => setCustCode(e.target.value)} required placeholder="کد مشتری" dir="ltr" className="h-11 flex-1 rounded-xl border border-[#cbd9d3] px-3 text-[14px]" />
            <input value={custName} onChange={(e) => setCustName(e.target.value)} required placeholder="نام مشتری" className="h-11 flex-1 rounded-xl border border-[#cbd9d3] px-3 text-[14px]" />
            <ActionButton type="submit" disabled={busy}>ثبت مشتری</ActionButton>
          </form>
        </Card>
        <Card className="p-5">
          <h3 className="mb-3 text-[17px] font-extrabold text-[#18302a]">ثبت سفارش فروش ({faKg(salesOrders.length)})</h3>
          <form onSubmit={handleCreateOrder} className="flex flex-wrap gap-2">
            <select value={orderCustId} onChange={(e) => setOrderCustId(e.target.value)} className="h-11 flex-1 rounded-xl border border-[#cbd9d3] px-3 text-[14px]">
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name || c.code}</option>)}
            </select>
            <input value={orderRef} onChange={(e) => setOrderRef(e.target.value)} placeholder="شماره مرجع (اختیاری)" className="h-11 flex-1 rounded-xl border border-[#cbd9d3] px-3 text-[14px]" />
            <ActionButton type="submit" disabled={busy}>ثبت سفارش</ActionButton>
          </form>
        </Card>
      </div>
    </div>
  );
}

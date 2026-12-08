import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../core/auth';
import { faKg, statusLabel, translateOperationalError } from '../../core/format';
import { useLiveScale } from '../../core/scale';
import { useScannerField } from '../../core/scanner';
import { ScannerInput } from '../../shared/ScannerInput';
import { ActionButton, Card, EmptyState, NoticeBanner, StatusBadge } from '../../shared/UIPrimitives';

export function PackagingStation() {
  const { api, ensureSession } = useAuth();
  const { weightKg, captureMeasurement } = useLiveScale();
  const batchScanner = useScannerField('');
  const unitScanner = useScannerField('');
  const labelScanner = useScannerField('');

  const [packageTypes, setPackageTypes] = useState<any[]>([]);
  const [packages, setPackages] = useState<any[]>([]);
  const [failedJobs, setFailedJobs] = useState<any[]>([]);
  const [selectedType, setSelectedType] = useState('');
  const [selectedCartonId, setSelectedCartonId] = useState('');
  const [selectedJobId, setSelectedJobId] = useState('');
  const [retryReason, setRetryReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'warn' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    const [types, pkgs, jobs] = await Promise.all([
      api.masterData('packageTypes'),
      api.packages(),
      api.printJobs().catch(() => []),
    ]);
    setPackageTypes(types);
    setPackages(pkgs);
    const failed = jobs.filter((j: any) => j.status === 'FAILED' && j.entityType === 'PACKAGE');
    setFailedJobs(failed);
    if (!selectedType && types[0]?.code) setSelectedType(types[0].code);
    const cartons = pkgs.filter((p: any) => p.level === 'CARTON' && ['DRAFT', 'PACKING'].includes(p.status));
    if (!selectedCartonId && cartons[0]?.id) setSelectedCartonId(cartons[0].id);
    if (!selectedJobId && failed[0]?.id) setSelectedJobId(failed[0].id);
  }, [api, selectedCartonId, selectedJobId, selectedType]);

  useEffect(() => {
    load().catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }));
  }, [load]);

  const runAction = async (fn: () => Promise<void>, okText: string) => {
    setBusy(true);
    setNotice(null);
    try {
      await fn();
      await load();
      setNotice({ tone: 'success', text: okText });
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1200px] space-y-4 p-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-3 p-5">
          <h3 className="text-[16px] font-extrabold text-[#17342d]">۱. آماده‌سازی بچ و ساخت UNIT</h3>
          <ScannerInput label="اسکن Batch آماده بسته‌بندی" scanner={batchScanner} />
          <div className="flex gap-2">
            <ActionButton
              secondary
              disabled={busy}
              onClick={() =>
                runAction(async () => {
                  if (!batchScanner.scanVerified || !batchScanner.value.trim()) throw new Error('اسکن سخت‌افزاری Batch الزامی است');
                  const sessionId = await ensureSession();
                  const m = await captureMeasurement({ purpose: 'PACKAGING_CHECKPOINT', rawReadingKg: weightKg, batchId: batchScanner.value.trim() });
                  await api.weighForPackaging({ batchCode: batchScanner.value.trim(), sessionId, measurementId: m.id });
                }, 'Batch با Measurement رسمی آماده شد')
              }
            >
              توزین آماده‌سازی ({faKg(weightKg)} kg)
            </ActionButton>
          </div>

          <label className="block text-[12px] font-bold text-[#425b52]">
            نوع بسته (Package Type)
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[13px]"
            >
              {packageTypes.map((t) => <option key={t.code} value={t.code}>{t.name || t.code}</option>)}
            </select>
          </label>
          <ActionButton
            disabled={busy}
            fullWidth
            onClick={() =>
              runAction(async () => {
                if (!batchScanner.scanVerified || !batchScanner.value.trim()) throw new Error('اسکن سخت‌افزاری Batch الزامی است');
                const sessionId = await ensureSession();
                const m = await captureMeasurement({ purpose: 'PACKAGE_UNIT', rawReadingKg: weightKg, batchId: batchScanner.value.trim() });
                await api.createPackage({
                  level: 'UNIT',
                  type: selectedType,
                  sessionId,
                  measurementId: m.id,
                  items: [{ batchId: batchScanner.value.trim(), weightKg: m.weightKg }],
                });
              }, 'UNIT با وزن رسمی ساخته شد')
            }
          >
            توزین و ساخت UNIT جدید
          </ActionButton>
        </Card>

        <Card className="space-y-3 p-5">
          <h3 className="text-[16px] font-extrabold text-[#17342d]">۲. مونتاژ کارتن و چاپ مجدد</h3>
          <ActionButton
            secondary
            disabled={busy}
            onClick={() =>
              runAction(async () => {
                const sessionId = await ensureSession();
                await api.createPackage({ level: 'CARTON', type: selectedType, sessionId, items: [] });
              }, 'کارتن خالی ایجاد شد')
            }
          >
            ＋ ایجاد Carton خالی
          </ActionButton>

          <label className="block text-[12px] font-bold text-[#425b52]">
            انتخاب Carton فعال
            <select
              value={selectedCartonId}
              onChange={(e) => setSelectedCartonId(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[13px]"
            >
              {packages.filter((p) => p.level === 'CARTON' && ['DRAFT', 'PACKING'].includes(p.status)).map((c) => (
                <option key={c.id} value={c.id}>{c.code} ({statusLabel(c.status)})</option>
              ))}
            </select>
          </label>
          <ScannerInput label="اسکن UNIT برای افزودن به Carton" scanner={unitScanner} />
          <ActionButton
            disabled={busy || !selectedCartonId}
            fullWidth
            onClick={() =>
              runAction(async () => {
                if (!unitScanner.scanVerified || !unitScanner.value.trim()) throw new Error('اسکن سخت‌افزاری UNIT الزامی است');
                const sessionId = await ensureSession();
                await api.scanPackageItem(selectedCartonId, { code: unitScanner.value.trim(), sessionId });
                unitScanner.clear(true);
              }, 'UNIT اسکن‌شده به Carton اضافه شد')
            }
          >
            افزودن UNIT به کارتن
          </ActionButton>

          {failedJobs.length > 0 && (
            <div className="space-y-2 border-t border-[#edf2ef] pt-3">
              <b className="text-[12px] text-[#b84242]">تکرار چاپ ناموفق ({failedJobs.length})</b>
              <select
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#cbd9d3] px-2 text-[12px]"
              >
                {failedJobs.map((j) => <option key={j.id} value={j.id}>{j.label} · {j.lastError}</option>)}
              </select>
              <ScannerInput label="اسکن لیبل موجود" scanner={labelScanner} />
              <input
                value={retryReason}
                onChange={(e) => setRetryReason(e.target.value)}
                placeholder="علت چاپ مجدد"
                className="h-10 w-full rounded-xl border border-[#cbd9d3] px-3 text-[12px]"
              />
              <ActionButton
                danger
                disabled={busy || !selectedJobId}
                onClick={() =>
                  runAction(async () => {
                    if (!labelScanner.scanVerified || !labelScanner.value.trim()) throw new Error('اسکن لیبل موجود الزامی است');
                    const sessionId = await ensureSession();
                    await api.retryPrintJob(selectedJobId, {
                      verifiedScan: labelScanner.value.trim(),
                      sessionId,
                      reason: retryReason || 'چاپ مجدد ترمینال',
                    });
                  }, 'چاپ ناموفق دوباره در صف قرار گرفت')
                }
              >
                تکرار چاپ
              </ActionButton>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

export function FreshExportStation() {
  const { api, ensureSession } = useAuth();
  const { weightKg } = useLiveScale();
  const [inventory, setInventory] = useState<any[]>([]);
  const [boxes, setBoxes] = useState<any[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'warn' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    const [inv, bx] = await Promise.all([api.inventory(), api.freshShippingBoxes()]);
    setInventory(inv.filter((b: any) => !['CANCELLED', 'SCRAPPED'].includes(b.status)));
    setBoxes(bx);
    if (!selectedBatchId && inv[0]?.id) setSelectedBatchId(inv[0].id);
  }, [api, selectedBatchId]);

  useEffect(() => {
    load().catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }));
  }, [load]);

  const handleCreateDraft = async () => {
    if (!selectedBatchId) return;
    setBusy(true);
    setNotice(null);
    try {
      const sessionId = await ensureSession();
      const lot = await api.createFreshNetLot({ batchId: selectedBatchId, sessionId, weightKg: weightKg || 1 });
      await api.draftFreshBox({ netLotId: lot.id, sessionId });
      setNotice({ tone: 'success', text: 'پیش‌نویس جعبه صادرات تازه ثبت شد.' });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1100px] space-y-4 p-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      <Card className="space-y-4 p-5">
        <h2 className="text-[18px] font-extrabold text-[#17342d]">صادرات تازه (Fresh Export)</h2>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex-1 text-[12px] font-bold text-[#425b52]">
            بچ تازه
            <select
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[13px]"
            >
              {inventory.map((b) => <option key={b.id} value={b.id}>{b.code} · {b.product} · {faKg(b.weightKg)} kg</option>)}
            </select>
          </label>
          <ActionButton disabled={busy || !selectedBatchId} onClick={handleCreateDraft}>
            ایجاد Net Lot و پیش‌نویس جعبه
          </ActionButton>
        </div>
        {boxes.length === 0 ? (
          <EmptyState>جعبه صادرات تازه‌ای ثبت نشده است.</EmptyState>
        ) : (
          <div className="space-y-2">
            {boxes.slice(0, 10).map((box) => (
              <div key={box.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce6e1] p-3">
                <div>
                  <b className="font-mono text-[13px]">{box.code || box.id}</b>{' '}
                  <StatusBadge text={statusLabel(box.status)} />
                </div>
                <div className="flex gap-2">
                  {box.status === 'DRAFT' && (
                    <ActionButton
                      onClick={async () => {
                        const sessionId = await ensureSession();
                        await api.confirmFreshBox(box.id, { sessionId });
                        await load();
                      }}
                    >
                      تأیید جعبه
                    </ActionButton>
                  )}
                  <ActionButton
                    secondary
                    onClick={async () => {
                      const sessionId = await ensureSession();
                      await api.moveFreshBoxColdHolding(box.id, { sessionId });
                      await load();
                    }}
                  >
                    انتقال به سردخانه نگهداری
                  </ActionButton>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export function ShippingStation() {
  const { api, ensureSession } = useAuth();
  const cartonScanner = useScannerField('');
  const [shipments, setShipments] = useState<any[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'warn' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    const list = await api.shipments();
    setShipments(list);
    if (!selectedId && list[0]?.id) setSelectedId(list[0].id);
  }, [api, selectedId]);

  useEffect(() => {
    load().catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }));
  }, [load]);

  const handleScanCarton = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    setBusy(true);
    setNotice(null);
    try {
      if (!cartonScanner.scanVerified || !cartonScanner.value.trim()) throw new Error('اسکن سخت‌افزاری کارتن الزامی است');
      const sessionId = await ensureSession();
      await api.scanShipmentCarton(selectedId, { code: cartonScanner.value.trim(), sessionId });
      cartonScanner.clear(true);
      setNotice({ tone: 'success', text: 'کارتن در محموله اسکن شد.' });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1100px] space-y-4 p-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      <Card className="space-y-4 p-5">
        <h2 className="text-[18px] font-extrabold text-[#17342d]">ایستگاه ارسال محموله</h2>
        <label className="block text-[12px] font-bold text-[#425b52]">
          انتخاب محموله خروجی
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[13px]"
          >
            {shipments.map((s) => <option key={s.id} value={s.id}>{s.code || s.id} · {statusLabel(s.status)}</option>)}
          </select>
        </label>
        <form onSubmit={handleScanCarton} className="space-y-3">
          <ScannerInput label="اسکن کارتن برای بارگیری" scanner={cartonScanner} required />
          <div className="flex flex-wrap gap-2">
            <ActionButton type="submit" disabled={busy || !selectedId}>ثبت اسکن کارتن</ActionButton>
            {selectedId && (
              <>
                <ActionButton secondary disabled={busy} onClick={() => api.transitionShipment(selectedId, 'ready').then(load).catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }))}>آماده ارسال</ActionButton>
                <ActionButton secondary disabled={busy} onClick={() => api.transitionShipment(selectedId, 'load').then(load).catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }))}>بارگیری</ActionButton>
                <ActionButton disabled={busy} onClick={() => api.transitionShipment(selectedId, 'ship').then(load).catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }))}>ارسال نهایی</ActionButton>
              </>
            )}
          </div>
        </form>
      </Card>
    </div>
  );
}

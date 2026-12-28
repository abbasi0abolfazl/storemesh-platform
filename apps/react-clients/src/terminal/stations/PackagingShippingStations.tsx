import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../core/auth';
import { cleanMasterLabel, faKg, statusLabel, translateOperationalError } from '../../core/format';
import { useLiveScale } from '../../core/scale';
import { useScannerField } from '../../core/scanner';
import { ScannerInput } from '../../shared/ScannerInput';
import {
  ActionButton,
  Card,
  EmptyState,
  NoticeBanner,
  StatCard,
  StatusBadge,
  TableHeader,
  TableRow,
} from '../../shared/UIPrimitives';

/* ─── 11. بسته‌بندی ─── */
export function PackagingStation({ terminalMode = false }: { terminalMode?: boolean } = {}) {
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
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const units = packages.filter((p) => p.level === 'UNIT');
  const cartons = packages.filter((p) => p.level === 'CARTON');
  const openCartons = cartons.filter((p) => ['DRAFT', 'PACKING'].includes(p.status));
  const readyCartons = cartons.filter((p) => !['DRAFT', 'PACKING', 'CANCELLED'].includes(p.status));

  return (
    <div className={`flex-1 overflow-auto bg-[#f4f7f5] ${terminalMode ? 'p-2.5' : 'p-5'}`} dir="rtl">
      {!terminalMode && (
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h2 className="text-[24px] font-bold text-[#18302a]">بسته‌بندی</h2>
            <p className="text-[15px] text-[#718079]">ساخت کارتن مادر با اسکن بسته‌ها و برچسب رهگیری</p>
          </div>
          <StatusBadge text="سایت ایران" tone="good" />
        </div>
      )}

      {terminalMode ? (
        <div className="mb-2.5 flex flex-wrap items-center gap-2">
          <span className="rounded-lg border border-[#d8e4df] bg-white px-2.5 py-1 text-[12px] font-bold text-[#18302a]">
            بسته UNIT: <b className="text-[#176b50]">{faKg(units.length)}</b>
          </span>
          <span className="rounded-lg border border-[#d8e4df] bg-white px-2.5 py-1 text-[12px] font-bold text-[#18302a]">
            کارتن باز: <b className="text-[#176b50]">{faKg(openCartons.length)}</b>
          </span>
          <span className="rounded-lg border border-[#d8e4df] bg-white px-2.5 py-1 text-[12px] font-bold text-[#18302a]">
            آماده ارسال: <b className="text-[#148057]">{faKg(readyCartons.length)}</b>
          </span>
        </div>
      ) : (
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="بسته‌های UNIT ثبت‌شده" value={faKg(units.length)} />
          <StatCard label="کارتن‌های باز" value={faKg(openCartons.length)} />
          <StatCard label="انواع بسته‌بندی فعال" value={faKg(packageTypes.length)} />
          <StatCard label="کارتن آماده ارسال" value={faKg(readyCartons.length)} />
        </div>
      )}

      {notice && <div className="mb-3"><NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner></div>}

      {!terminalMode && (
        <div className="mb-4 rounded-xl bg-[#fff8e3] p-3 text-[14px] text-[#765b15]">
          بسته‌های خشک و فریزدرای باید پیش از ارسال داخل کارتن قرار گیرند. کارتن‌کردن یونولیت محصول فریز یا صادرات تازه اختیاری است.
        </div>
      )}

      <div className={`grid gap-3 ${terminalMode ? 'md:grid-cols-2' : 'lg:grid-cols-2'}`}>
        <Card className="space-y-3 p-4">
          <h4 className="text-[17px] font-bold text-[#18302a]">آماده‌سازی بچ و کارتن جاری</h4>
          <ScannerInput label="اسکن Batch آماده بسته‌بندی" scanner={batchScanner} />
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

          <label className="block text-[13px] font-bold text-[#425b52]">
            نوع بسته (Package Type)
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="mt-1 h-12 w-full rounded-lg border border-[#cbd9d3] bg-white px-3 text-[14px]"
            >
              {packageTypes.map((t) => <option key={t.code} value={t.code}>{t.name || t.code}</option>)}
            </select>
          </label>

          <div className="flex flex-wrap gap-2">
            <ActionButton
              disabled={busy}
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
              ＋ ایجاد کارتن خالی
            </ActionButton>
          </div>

          <div className="border-t border-[#edf2ef] pt-3 space-y-2">
            <label className="block text-[13px] font-bold text-[#425b52]">
              انتخاب Carton فعال
              <select
                value={selectedCartonId}
                onChange={(e) => setSelectedCartonId(e.target.value)}
                className="mt-1 h-12 w-full rounded-lg border border-[#cbd9d3] bg-white px-3 text-[14px]"
              >
                {openCartons.map((c) => (
                  <option key={c.id} value={c.id}>{c.code} ({statusLabel(c.status)})</option>
                ))}
              </select>
            </label>
            <ScannerInput label="QR بسته را برای افزودن به کارتن اسکن کنید" scanner={unitScanner} />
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
          </div>

          {failedJobs.length > 0 && (
            <div className="space-y-2 border-t border-[#edf2ef] pt-3">
              <b className="text-[14px] text-[#b84242]">تکرار چاپ ناموفق ({failedJobs.length})</b>
              <select
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                className="h-11 w-full rounded-xl border border-[#cbd9d3] px-2 text-[14px]"
              >
                {failedJobs.map((j) => <option key={j.id} value={j.id}>{j.label} · {j.lastError}</option>)}
              </select>
              <ScannerInput label="اسکن لیبل موجود" scanner={labelScanner} />
              <input
                value={retryReason}
                onChange={(e) => setRetryReason(e.target.value)}
                placeholder="علت چاپ مجدد"
                className="h-11 w-full rounded-xl border border-[#cbd9d3] px-3 text-[14px]"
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

        <Card>
          <div className="border-b border-[#edf2ef] p-3">
            <h4 className="text-[15px] font-bold text-[#18302a]">کارتن‌ها و بسته‌های آماده ارسال</h4>
          </div>
          {packages.length === 0 ? (
            <div className="p-6 text-center text-[14px] text-[#718079]">هنوز کارتن نهایی ساخته نشده است.</div>
          ) : (
            <div>
              <TableHeader cols={['وضعیت', 'وزن', 'سطح', 'نوع', 'کد']} />
              {packages.slice(-10).reverse().map((p) => (
                <TableRow
                  key={p.id}
                  cells={[
                    statusLabel(p.status),
                    `${faKg(p.weightKg ?? p.netWeightKg ?? 0)} kg`,
                    p.level,
                    p.type || '—',
                    <b key="c" className="font-mono">{p.code}</b>,
                  ]}
                  badge={{
                    text: statusLabel(p.status),
                    color: p.status === 'READY' || p.status === 'SEALED' ? '#16825b' : '#9a6420',
                    bg: p.status === 'READY' || p.status === 'SEALED' ? '#dff3e9' : '#fff0dc',
                  }}
                />
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

/* ─── 12. صادرات تازه ─── */
export function FreshExportStation({ terminalMode = false }: { terminalMode?: boolean } = {}) {
  const { api, ensureSession } = useAuth();
  const { weightKg } = useLiveScale();
  const [inventory, setInventory] = useState<any[]>([]);
  const [boxes, setBoxes] = useState<any[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'warn' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    const [inv, bx] = await Promise.all([api.inventory(), api.freshShippingBoxes()]);
    const eligible = inv.filter((b: any) => !['CANCELLED', 'SCRAPPED'].includes(b.status));
    setInventory(eligible);
    setBoxes(bx);
    if (!selectedBatchId && eligible[0]?.id) setSelectedBatchId(eligible[0].id);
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
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const totalEligibleKg = inventory.reduce((s, b) => s + Number(b.weightKg || 0), 0);

  return (
    <div className={`flex-1 overflow-auto bg-[#f4f7f5] ${terminalMode ? 'p-2.5' : 'p-5'}`} dir="rtl">
      {!terminalMode && (
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h2 className="text-[24px] font-bold text-[#18302a]">صادرات تازه</h2>
            <p className="text-[15px] text-[#718079]">بسته‌بندی بچ‌محور با یونولیت، ژل‌پک و برچسب مستقل هر جعبه</p>
          </div>
          <StatusBadge text="سایت ایران" tone="good" />
        </div>
      )}

      {terminalMode ? (
        <div className="mb-2.5 flex flex-wrap items-center gap-2">
          <span className="rounded-lg border border-[#d8e4df] bg-white px-2.5 py-1 text-[12px] font-bold text-[#18302a]">
            بچ آماده: <b className="text-[#176b50]">{faKg(inventory.length)}</b>
          </span>
          <span className="rounded-lg border border-[#d8e4df] bg-white px-2.5 py-1 text-[12px] font-bold text-[#18302a]">
            جعبه آماده‌شده: <b className="text-[#176b50]">{faKg(boxes.length)}</b>
          </span>
          <span className="rounded-lg border border-[#d8e4df] bg-white px-2.5 py-1 text-[12px] font-bold text-[#18302a]">
            وزن آماده: <b className="font-mono text-[#148057]" dir="ltr">{totalEligibleKg.toFixed(3)} kg</b>
          </span>
        </div>
      ) : (
        <div className="mb-4 grid grid-cols-3 gap-3">
          <StatCard label="بچ آماده بسته‌بندی" value={faKg(inventory.length)} />
          <StatCard label="جعبه آماده‌شده" value={faKg(boxes.length)} />
          <StatCard label="وزن آماده" value={`${totalEligibleKg.toFixed(3)} kg`} />
        </div>
      )}

      {notice && <div className="mb-3"><NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner></div>}

      <div className={`grid items-start gap-3 ${terminalMode ? 'md:grid-cols-2' : 'lg:grid-cols-2'}`}>
        <Card className="space-y-3 p-4">
          <h3 className="text-[18px] font-bold text-[#18302a]">ساخت جعبه صادرات تازه</h3>
          <label className="block text-[13px] font-bold text-[#425b52]">
            بچ آماده
            <select
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              className="mt-1 h-12 w-full rounded-lg border border-[#cbd9d3] bg-white px-3 text-[14px]"
            >
              {inventory.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} · {cleanMasterLabel(b.product)} / {cleanMasterLabel(b.grade)} · {faKg(b.weightKg)} kg
                </option>
              ))}
            </select>
          </label>
          <ActionButton disabled={busy || !selectedBatchId} fullWidth onClick={handleCreateDraft}>
            ایجاد Net Lot و پیش‌نویس جعبه ({faKg(weightKg || 1)} kg)
          </ActionButton>
        </Card>

        <Card>
          <div className="border-b border-[#edf2ef] p-4">
            <h3 className="text-[17px] font-bold text-[#18302a]">جعبه‌های آماده صادرات تازه</h3>
          </div>
          {boxes.length === 0 ? (
            <div className="p-6 text-center text-[14px] text-[#718079]">هنوز جعبه‌ای ساخته نشده است.</div>
          ) : (
            <div className="divide-y divide-[#edf2ef]">
              {boxes.slice(0, 10).map((box) => (
                <div key={box.id} className="flex flex-wrap items-center justify-between gap-2 p-3 text-[14px]">
                  <div>
                    <b className="font-mono text-[#18302a]">{box.code || box.id}</b>{' '}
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
                      سردخانه نگهداری
                    </ActionButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

/* ─── 13. ارسال ─── */
export function ShippingStation({ terminalMode = false }: { terminalMode?: boolean } = {}) {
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
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const readyCount = shipments.filter((s) => s.status === 'READY' || s.status === 'CREATED').length;
  const loadingCount = shipments.filter((s) => s.status === 'LOADING').length;
  const shippedCount = shipments.filter((s) => s.status === 'SHIPPED' || s.status === 'DELIVERED').length;
  const returnedCount = shipments.filter((s) => s.status === 'RETURNED' || s.status === 'CANCELLED').length;

  return (
    <div className={`flex-1 overflow-auto bg-[#f4f7f5] ${terminalMode ? 'p-2' : 'p-5'}`} dir="rtl">
      {!terminalMode && (
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h2 className="text-[24px] font-bold text-[#18302a]">ارسال‌ها</h2>
            <p className="text-[15px] text-[#718079]">مدیریت محموله‌های خروجی</p>
          </div>
          <StatusBadge text="سایت ایران" tone="good" />
        </div>
      )}

      {terminalMode ? (
        <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
          <span className="rounded-lg border border-[#d8e4df] bg-white px-2.5 py-1 text-[12px] font-bold text-[#18302a]">
            آماده ارسال: <b className="text-[#176b50]">{faKg(readyCount)}</b>
          </span>
          <span className="rounded-lg border border-[#d8e4df] bg-white px-2.5 py-1 text-[12px] font-bold text-[#18302a]">
            در حال ارسال: <b className="text-[#bc6c16]">{faKg(loadingCount)}</b>
          </span>
          <span className="rounded-lg border border-[#d8e4df] bg-white px-2.5 py-1 text-[12px] font-bold text-[#18302a]">
            تحویل‌شده: <b className="text-[#148057]">{faKg(shippedCount)}</b>
          </span>
          <span className="rounded-lg border border-[#d8e4df] bg-white px-2.5 py-1 text-[12px] font-bold text-[#18302a]">
            برگشتی/لغو: <b className="text-[#c14242]">{faKg(returnedCount)}</b>
          </span>
        </div>
      ) : (
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="آماده ارسال" value={faKg(readyCount)} />
          <StatCard label="در حال ارسال" value={faKg(loadingCount)} />
          <StatCard label="تحویل داده شده" value={faKg(shippedCount)} />
          <StatCard label="برگشتی / لغو" value={faKg(returnedCount)} />
        </div>
      )}

      {notice && <div className="mb-3"><NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner></div>}

      <div className={terminalMode ? 'grid items-start gap-3 md:grid-cols-2' : ''}>
        <Card className={terminalMode ? 'space-y-2.5 p-3' : 'mb-4 space-y-3 p-4'}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <b className="text-[15px] text-[#18302a]">اسکن خروج واقعی</b>
              {!terminalMode && (
                <p className="text-[13px] text-[#718079]">این بخش فقط ارسال بیرونی است؛ جابه‌جایی داخلی از مسیر عملیات انجام می‌شود.</p>
              )}
            </div>
          </div>
          <label className="block text-[13px] font-bold text-[#425b52]">
            انتخاب محموله خروجی
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="mt-1 h-11 w-full rounded-lg border border-[#cbd9d3] bg-white px-3 text-[14px]"
            >
              {shipments.map((s) => <option key={s.id} value={s.id}>{s.code || s.id} · {statusLabel(s.status)}</option>)}
            </select>
          </label>
          <form onSubmit={handleScanCarton} className="space-y-2.5">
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

        <Card className="overflow-hidden">
          <div className="border-b border-[#edf2ef] p-3">
            <h4 className="text-[16px] font-bold text-[#18302a]">محموله‌های خروجی ({faKg(shipments.length)})</h4>
          </div>
          {shipments.length === 0 ? (
            <div className="p-6 text-center text-[14px] text-[#718079]">محموله خروجی ثبت نشده است.</div>
          ) : (
            <div className={terminalMode ? 'max-h-[210px] overflow-y-auto' : 'overflow-x-auto'}>
              <div className={terminalMode ? '' : 'min-w-[560px]'}>
                <TableHeader cols={['وضعیت', 'مقصد / مشتری', 'تعداد کارتن', 'کد محموله']} />
                {shipments.map((s) => (
                  <TableRow
                    key={s.id}
                    cells={[
                      statusLabel(s.status),
                      s.customerName || s.destination || '—',
                      faKg((s.cartons || s.items || []).length),
                      <b key="id" className="font-mono">{s.code || s.id}</b>,
                    ]}
                    badge={{
                      text: statusLabel(s.status),
                      color: s.status === 'SHIPPED' ? '#16825b' : '#9a6420',
                      bg: s.status === 'SHIPPED' ? '#dff3e9' : '#fff0dc',
                    }}
                  />
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../core/auth';
import { faKg, statusLabel, translateOperationalError } from '../../core/format';
import { useLiveScale } from '../../core/scale';
import { useScannerField } from '../../core/scanner';
import {
  CloseSessionRemainderCard,
  EntryBasketWeighRow,
  GradeSplitRowsCard,
  PackageWeightMetricsRow,
  PreparedPackagesTable,
} from '../../shared/ProductionSubflows';
import { ProductionScaleBanner } from '../../shared/ScaleConsole';
import { ScannerInput } from '../../shared/ScannerInput';
import { ActionButton, Card, EmptyState, NoticeBanner, TrashIcon } from '../../shared/UIPrimitives';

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
export function SortingEntryStation() {
  const { api, ensureSession } = useAuth();
  const { weightKg } = useLiveScale();
  const scanner = useScannerField('');
  const [inventory, setInventory] = useState<any[]>([]);
  const [containers, setContainers] = useState<any[]>([]);
  const [stagedIds, setStagedIds] = useState<string[]>([]);
  const [weighingCode, setWeighingCode] = useState('');
  const [entryWeights, setEntryWeights] = useState<Record<string, number>>({});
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

  const eligible = useMemo(
    () =>
      inventory.filter((b) =>
        ['RECEIVED', 'STORED'].includes(b.status) || String(b.zone || '').includes('COLD_ROOM'),
      ),
    [inventory],
  );

  const findContainerCode = useCallback(
    (b: any) => containers.find((c) => c.id === b.containerId)?.code || b.containerCode || b.code,
    [containers],
  );

  const stagedItems = useMemo(
    () => stagedIds.map((id) => eligible.find((b) => b.id === id)).filter(Boolean),
    [stagedIds, eligible],
  );

  const addBasket = (rawCode?: string) => {
    const code = (rawCode ?? scanner.value).trim().toUpperCase();
    if (!code) return;
    const match = eligible.find((b) => {
      const cCode = String(findContainerCode(b)).toUpperCase();
      return cCode === code || String(b.code || '').toUpperCase() === code;
    });
    if (!match) {
      setNotice({ tone: 'error', text: `سبد یا بچ ${code} در موجودی قابل ورود به سورتینگ یافت نشد.` });
      return;
    }
    if (stagedIds.includes(match.id)) {
      setNotice({ tone: 'warn', text: `سبد ${code} قبلاً به لیست اضافه شده است.` });
      return;
    }
    setStagedIds((prev) => [...prev, match.id]);
    scanner.clear(true);
    setNotice(null);
  };

  const totalInputKg = stagedItems.reduce((sum, b) => {
    const cCode = findContainerCode(b);
    return sum + Number(entryWeights[cCode] ?? b.weightKg ?? 0);
  }, 0);

  const lockEntry = async () => {
    if (!stagedItems.length) return;
    setBusy(true);
    setNotice(null);
    try {
      const sessionId = await ensureSession();
      for (const b of stagedItems) {
        if (b.containerId) {
          await api.moveContainer(b.containerId, {
            zone: 'SORTING',
            destinationZoneCode: 'SORTING',
            scannedContainerId: b.containerId,
            sessionId,
          });
        }
      }
      setNotice({
        tone: 'success',
        text: `ورود ${stagedItems.length} سبد با وزن کل ${totalInputKg.toFixed(3)} کیلوگرم به سورتینگ ثبت و قفل شد.`,
      });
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
        <h3 className="text-[16px] font-extrabold text-[#18302a]">اسکن سبدهای ورودی سورتینگ</h3>
        <NoticeBanner>
          سبدهای سردخانه یا دریافت را اسکن کنید. در صورت نیاز با کلیک روی وضعیت وزن هر سبد، وزن جدید باسکول ({faKg(weightKg)} kg) را ثبت کنید.
        </NoticeBanner>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <ScannerInput
              label="اسکن QR سبد ورودی"
              scanner={scanner}
              placeholder="مثال: CTR-001"
              devSuggestedCode={eligible[0] ? findContainerCode(eligible[0]) : undefined}
            />
          </div>
          <ActionButton disabled={!scanner.value.trim()} onClick={() => addBasket()}>
            افزودن سبد
          </ActionButton>
        </div>

        <div className="mt-4 overflow-hidden rounded-xl border border-[#d8e4df] bg-white">
          {stagedItems.length === 0 ? (
            <EmptyState>هنوز سبدی برای ورود به سورتینگ اسکن نشده است.</EmptyState>
          ) : (
            stagedItems.map((b) => {
              const cCode = findContainerCode(b);
              const captured = entryWeights[cCode] !== undefined;
              return (
                <EntryBasketWeighRow
                  key={b.id}
                  code={cCode}
                  weightState={captured ? 'CAPTURED' : weighingCode === cCode ? 'PENDING' : 'PREVIOUS'}
                  lastWeightKg={Number(entryWeights[cCode] ?? b.weightKg ?? 0)}
                  subtitleLabel="محصول / گرید"
                  subtitleValue={`${b.product} / ${b.grade}`}
                  isActive={weighingCode === cCode}
                  onSelect={() => {
                    setWeighingCode(cCode);
                    if (weightKg > 0) {
                      setEntryWeights((prev) => ({ ...prev, [cCode]: weightKg }));
                    }
                  }}
                  onRemove={() => setStagedIds((prev) => prev.filter((id) => id !== b.id))}
                />
              );
            })
          )}
        </div>

        <div className="mt-4 flex items-center justify-between rounded-xl bg-[#eaf6f0] p-3 text-[12px]">
          <span>{stagedItems.length} سبد آماده ورود به سورتینگ</span>
          <b>مجموع {totalInputKg.toFixed(3)} kg</b>
        </div>

        <div className="mt-4">
          <ActionButton disabled={busy || !stagedItems.length} fullWidth onClick={lockEntry}>
            {busy ? 'در حال ثبت...' : 'ثبت ورود و قفل نشست سورتینگ'}
          </ActionButton>
        </div>
      </Card>
    </div>
  );
}

/* ─── 03. خروج از سورتینگ ─── */
export function SortingExitStation() {
  const { api, ensureSession } = useAuth();
  const [inventory, setInventory] = useState<any[]>([]);
  const [grades, setGrades] = useState<any[]>([]);
  const [sizes, setSizes] = useState<any[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [outputs, setOutputs] = useState([{ id: 1, grade: 'A', size: 'درشت', weightKg: '', destination: 'WASHING' }]);
  const [lossReason, setLossReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'warn' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    const [inv, gr, sz] = await Promise.all([
      api.inventory(),
      api.masterData('grades'),
      api.masterData('sizes'),
    ]);
    const eligible = inv.filter((b: any) => ['RECEIVED', 'STORED', 'IN_PROCESS'].includes(b.status) && b.stage !== 'SORTED');
    setInventory(eligible);
    setGrades(gr);
    setSizes(sz);
    if (!selectedBatchId && eligible[0]?.id) setSelectedBatchId(eligible[0].id);
  }, [api, selectedBatchId]);

  useEffect(() => {
    load().catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }));
  }, [load]);

  const inputBatch = inventory.find((b) => b.id === selectedBatchId);
  const inputWeightKg = Number(inputBatch?.weightKg || 0);
  const outputTotalKg = outputs.reduce((sum, o) => sum + (Number(o.weightKg) > 0 ? Number(o.weightKg) : 0), 0);
  const lossKg = Math.max(0, inputWeightKg - outputTotalKg);

  const submitSort = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatchId) return;
    setBusy(true);
    setNotice(null);
    try {
      const sessionId = await ensureSession();
      const validOutputs = outputs
        .filter((o) => Number(o.weightKg) > 0 && o.destination)
        .map((o) => ({
          grade: o.grade,
          size: o.size,
          weightKg: Number(o.weightKg),
          destination: o.destination,
        }));
      if (!validOutputs.length) throw new Error('حداقل یک خروجی معتبر با وزن و مقصد وارد کنید.');
      await api.sortBatch({
        sessionId,
        batchId: selectedBatchId,
        inputBatches: [{ batchId: selectedBatchId, weightKg: inputWeightKg }],
        outputs: validOutputs,
        ...(lossReason.trim() ? { lossReason: lossReason.trim() } : {}),
      });
      setNotice({ tone: 'success', text: 'خروج سورتینگ و مقصد خروجی‌ها با موفقیت ثبت شد.' });
      setLossReason('');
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
        <h3 className="text-[16px] font-extrabold text-[#18302a]">ثبت خروج از سورتینگ و تعیین مقصد</h3>
        <div className="terminal-sorting-balance my-3 grid grid-cols-3 gap-2 rounded-xl border border-[#d8e4df] bg-[#f8fbf9] px-4 py-2.5 text-[12px]">
          <span>ورودی: <b>{inputWeightKg.toFixed(3)} kg</b></span>
          <span>خروجی ثبت‌شده: <b className="text-[#176b50]">{outputTotalKg.toFixed(3)} kg</b></span>
          <span>افت: <b className="text-[#bc6c16]">{lossKg.toFixed(3)} kg</b></span>
        </div>

        <form onSubmit={submitSort} className="space-y-4">
          <label className="block text-[12px] font-bold text-[#425b52]">
            بچ ورودی سورتینگ
            <select
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[13px]"
            >
              {inventory.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} · {b.product} · گرید {b.grade} · {faKg(b.weightKg)} kg ({zoneLabel(b.zone)})
                </option>
              ))}
            </select>
          </label>

          <div className="space-y-2">
            {outputs.map((row, i) => (
              <div key={row.id} className="grid grid-cols-2 gap-2 rounded-xl border border-[#dce6e1] bg-[#f8fbf9] p-3 sm:grid-cols-5">
                <select
                  aria-label={`گرید خروجی ${i + 1}`}
                  value={row.grade}
                  onChange={(e) => setOutputs((prev) => prev.map((r) => (r.id === row.id ? { ...r, grade: e.target.value } : r)))}
                  className="h-10 rounded-lg border border-[#cbd9d3] bg-white px-2 text-[12px]"
                >
                  {grades.map((g) => <option key={g.code} value={g.code}>{g.name || g.code}</option>)}
                </select>
                <select
                  aria-label={`اندازه خروجی ${i + 1}`}
                  value={row.size}
                  onChange={(e) => setOutputs((prev) => prev.map((r) => (r.id === row.id ? { ...r, size: e.target.value } : r)))}
                  className="h-10 rounded-lg border border-[#cbd9d3] bg-white px-2 text-[12px]"
                >
                  {sizes.map((s) => <option key={s.code} value={s.code}>{s.name || s.code}</option>)}
                </select>
                <input
                  type="number"
                  step="0.001"
                  min="0.001"
                  placeholder="وزن (kg)"
                  value={row.weightKg}
                  onChange={(e) => setOutputs((prev) => prev.map((r) => (r.id === row.id ? { ...r, weightKg: e.target.value } : r)))}
                  className="h-10 rounded-lg border border-[#cbd9d3] bg-white px-2 text-[12px]"
                  dir="ltr"
                />
                <select
                  aria-label={`مقصد خروجی ${i + 1}`}
                  value={row.destination}
                  onChange={(e) => setOutputs((prev) => prev.map((r) => (r.id === row.id ? { ...r, destination: e.target.value } : r)))}
                  className="h-10 rounded-lg border border-[#cbd9d3] bg-white px-2 text-[12px]"
                >
                  <option value="WASHING">شست‌وشو</option>
                  <option value="FRESH_EXPORT">صادرات تازه</option>
                  <option value="FREEZING">فریز</option>
                  <option value="DRYING">خشک‌کردن</option>
                  <option value="FREEZE_DRYING">فریز درای</option>
                  <option value="QC">کنترل کیفیت</option>
                  <option value="WASTE">ضایعات</option>
                </select>
                <button
                  type="button"
                  disabled={outputs.length === 1}
                  onClick={() => setOutputs((prev) => prev.filter((r) => r.id !== row.id))}
                  className="h-10 rounded-lg border border-[#efc4c4] bg-white text-[12px] font-bold text-[#b84242] disabled:opacity-40"
                >
                  <TrashIcon />
                </button>
              </div>
            ))}
            <ActionButton
              secondary
              onClick={() => setOutputs((prev) => [...prev, { id: Date.now(), grade: grades[0]?.code || 'A', size: sizes[0]?.code || 'درشت', weightKg: '', destination: 'WASHING' }])}
            >
              ＋ افزودن خروجی سورت
            </ActionButton>
          </div>

          {lossKg > 0.001 && (
            <label className="block text-[12px] font-bold text-[#425b52]">
              علت افت سورتینگ (اختیاری)
              <input
                value={lossReason}
                onChange={(e) => setLossReason(e.target.value)}
                placeholder="مثال: ضایعات برگ و رطوبت"
                className="mt-1 h-10 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[12px]"
              />
            </label>
          )}

          <ActionButton type="submit" disabled={busy || !selectedBatchId} fullWidth>
            {busy ? 'در حال ثبت...' : 'ثبت خروجی سورتینگ'}
          </ActionButton>
        </form>
      </Card>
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
      setNotice({ tone: 'success', text: `ورود ${stagedItems.length} سبد به شست‌وشو قفل شد.` });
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
        <h3 className="text-[16px] font-extrabold text-[#18302a]">اسکن سبدهای ورودی شست‌وشو</h3>
        <NoticeBanner>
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

        <div className="mt-4 flex items-center justify-between rounded-xl bg-[#eaf6f0] p-3 text-[12px]">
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
      setNotice({ tone: 'success', text: `خروج شست‌وشو با وزن ${faKg(m.weightKg)} kg ثبت شد.` });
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
        <h3 className="text-[16px] font-extrabold text-[#18302a]">ثبت خروج از شست‌وشو</h3>
        <form onSubmit={submitWashExit} className="mt-4 space-y-4">
          <label className="block text-[12px] font-bold text-[#425b52]">
            بچ در مرحله شست‌وشو
            <select
              value={batchId}
              onChange={(e) => setBatchId(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[13px]"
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
      setNotice({ tone: 'success', text: `ورود و سینی‌های اسلایس (${faKg(m.weightKg)} kg) ثبت شد.` });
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
        <h2 className="text-[16px] font-extrabold text-[#18302a]">ثبت ورود سبدها به اسلایس</h2>
        <NoticeBanner>
          سبدهای هم‌محصول، هم‌گرید و هم‌مقصد را انتخاب کنید. سینی‌ها شناسه و QR جداگانه ندارند؛ فقط تعداد و وزن هر سینی ثبت می‌شود.
        </NoticeBanner>
        <label className="block text-[12px] font-bold text-[#425b52]">
          بچ ورودی اسلایس
          <select
            value={batchId}
            onChange={(e) => setBatchId(e.target.value)}
            className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[13px]"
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
          <h2 className="text-[16px] font-extrabold text-[#18302a]">ثبت گروه‌های سینی</h2>
          <div className="overflow-hidden rounded-xl border border-[#d8e4df]">
            <div className="grid grid-cols-[.4fr_1fr_1fr_1fr_.4fr] gap-2 bg-[#eef4f1] p-2.5 text-[11px] font-extrabold">
              <span>#</span>
              <span>تعداد سینی</span>
              <span>وزن هر سینی</span>
              <span>جمع ردیف</span>
              <span />
            </div>
            {trayGroups.map((row, idx) => (
              <div key={row.id} className="grid grid-cols-[.4fr_1fr_1fr_1fr_.4fr] items-center gap-2 border-t border-[#e1eae6] p-2 text-[12px]">
                <b>{idx + 1}</b>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={row.count}
                  onChange={(e) => setTrayGroups((p) => p.map((r) => (r.id === row.id ? { ...r, count: e.target.value } : r)))}
                  className="h-9 rounded-lg border border-[#cbd9d3] px-2"
                  dir="ltr"
                />
                <input
                  type="number"
                  min="0.001"
                  step="0.001"
                  placeholder="kg"
                  value={row.unitWeightKg}
                  onChange={(e) => setTrayGroups((p) => p.map((r) => (r.id === row.id ? { ...r, unitWeightKg: e.target.value } : r)))}
                  className="h-9 rounded-lg border border-[#cbd9d3] px-2"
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
            <h4 className="text-[13px] font-bold text-[#18302a]">مانده‌بار برگشتی به سردخانه (اختیاری)</h4>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              <ScannerInput label="QR سبد مانده اسلایس" scanner={remainderScanner} placeholder="CTR-..." />
              <label className="text-[11px] font-bold text-[#425b52]">
                سردخانه مقصد
                <select
                  value={remainderZone}
                  onChange={(e) => setRemainderZone(e.target.value)}
                  className="mt-1 h-10 w-full rounded-lg border border-[#cbd9d3] bg-white px-2 text-[12px]"
                >
                  <option value="COLD_ROOM_CLEAN">سردخانه مثبت تمیز</option>
                  <option value="COLD_ROOM_DIRTY">سردخانه مثبت کثیف</option>
                </select>
              </label>
            </div>
          </div>

          <NoticeBanner>
            وزن ورودی: <b>{inputTotal.toFixed(3)} kg</b> · سینی‌ها: <b>{trayTotal.toFixed(3)} kg</b> · اختلاف: <b>{delta.toFixed(3)} kg</b>
          </NoticeBanner>
          {Math.abs(delta) > 0.001 && (
            <input
              value={diffReason}
              onChange={(e) => setDiffReason(e.target.value)}
              placeholder="علت اختلاف وزن"
              className="h-10 w-full rounded-lg border border-[#cbd9d3] px-3 text-[12px]"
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
      setNotice({ tone: 'success', text: 'ورود و چرخه دستگاه ثبت شد.' });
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
      setNotice({ tone: 'success', text: `عملیات ${action} روی چرخه ${cycle.code || cycle.id} انجام شد.` });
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
      setNotice({ tone: 'success', text: `بسته به وزن ${faKg(m.weightKg)} kg ساخته شد.` });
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
      setNotice({ tone: 'success', text: `مانده در سبد ${remainderCode} به ${zoneLabel(targetZone)} منتقل شد.` });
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
          <h2 className="text-[17px] font-extrabold text-[#18302a]">{title}</h2>
          <NoticeBanner>
            فقط سینی‌های محصولی که ابتدا منجمد شده و مقصد نهایی آن فریزدرای است وارد دستگاه می‌شوند.
          </NoticeBanner>
          <form onSubmit={handleCreateEntryCycle} className="space-y-3">
            <label className="block text-[12px] font-bold text-[#425b52]">
              تجهیز
              <input
                value={machineId}
                onChange={(e) => setMachineId(e.target.value)}
                dir="ltr"
                className="mt-1 h-10 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 font-mono text-[13px]"
              />
            </label>
            <div className="max-h-60 overflow-auto rounded-xl border border-[#d8e4df] bg-white">
              {inventory.length === 0 ? (
                <EmptyState>بچ آماده برای ورود به دستگاه فریزدرای وجود ندارد.</EmptyState>
              ) : (
                inventory.map((b) => (
                  <label key={b.id} className="flex items-center gap-3 border-b border-[#e2eae7] p-3 text-[12px]">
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
            <NoticeBanner>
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
        <h2 className="text-[17px] font-extrabold text-[#18302a]">{title}</h2>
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
            <h3 className="text-[15px] font-extrabold text-[#18302a]">۱. تفکیک و پایان چرخه</h3>
            <label className="block text-[12px] font-bold text-[#425b52]">
              بچ خروجی
              <select
                value={selectedBatchId}
                onChange={(e) => setSelectedBatchId(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[12px]"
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
                <b className="text-[12px]">چرخه‌های فعال دستگاه ({cycles.length})</b>
                {cycles.slice(0, 4).map((cy) => (
                  <div key={cy.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce6e1] p-2.5 text-[12px]">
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
            <h3 className="text-[15px] font-extrabold text-[#18302a]">۲. توزین و بسته‌بندی تک‌به‌تک</h3>
            <label className="block text-[12px] font-bold text-[#425b52]">
              وزن بسته (kg)
              <input
                type="number"
                step="0.001"
                min="0.001"
                value={pkgWeightKg}
                onChange={(e) => setPkgWeightKg(e.target.value)}
                dir="ltr"
                className="mt-1 h-10 w-full rounded-xl border border-[#cbd9d3] px-3 font-mono text-[13px]"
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

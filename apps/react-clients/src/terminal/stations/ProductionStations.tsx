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
    const exceptionTarget = match.exceptionalOverrides?.findLast((item: any) => item.after?.zone && item.after.zone !== item.before?.zone)?.after.zone;
    if (exceptionTarget && exceptionTarget !== 'SORTING') {
      setNotice({ tone: 'error', text: `این سبد نشان استثنا دارد و فقط در مقصد ${zoneLabel(exceptionTarget)} قابل اسکن است.` });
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
      setStagedIds([]);
      setNotice({ tone: 'success', text: 'ورود به سورتینگ با موفقیت ثبت شد.' });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1180px] space-y-2.5 p-2.5 sm:space-y-4 sm:p-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      <Card className="p-3.5 sm:p-5">
        <h3 className="text-[18px] font-extrabold text-[#18302a]">اسکن سبدهای ورودی سورتینگ</h3>
        <NoticeBanner inline>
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

        <div className="mt-4 flex items-center justify-between rounded-xl bg-[#eaf6f0] p-3 text-[14px]">
          <span>{stagedItems.length} سبد آماده ورود به سورتینگ</span>
          <b className="font-mono tabular-nums" dir="ltr">مجموع {totalInputKg.toFixed(3)} kg</b>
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
];

export function SortingExitStation() {
  const { api, ensureSession } = useAuth();
  const [inventory, setInventory] = useState<any[]>([]);
  const [containers, setContainers] = useState<any[]>([]);
  const [grades, setGrades] = useState<any[]>([]);
  const [sizes, setSizes] = useState<any[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [outputs, setOutputs] = useState([{ id: 1, containerId: '', grade: '', size: '', weightKg: '', destination: 'FRESH_EXPORT' }]);
  const [lossReason, setLossReason] = useState('');
  const [weightNumpad, setWeightNumpad] = useState<{ rowId: number; value: string } | null>(null);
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
      const eligible = inv.filter(
        (b: any) =>
          b.status === 'RECEIVED' &&
          b.containerId &&
          ['SORTING', 'COLD_ROOM_CLEAN', 'COLD_ROOM_DIRTY'].includes(String(b.zone || '')),
      );
      setInventory(eligible);
      setContainers(cont);
      setGrades(gr);
      setSizes(sz);
      setSelectedBatchId((prev) => (eligible.some((b: any) => b.id === prev) ? prev : eligible[0]?.id || ''));
      setOutputs((prev) =>
        prev.map((row) => ({
          ...row,
          grade: gr.some((g: any) => g.code === row.grade) ? row.grade : gr[0]?.code || '',
          size: sz.some((x: any) => x.code === row.size) ? row.size : sz[0]?.code || '',
        })),
      );
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    load().catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }));
  }, [load]);

  const inputBatch = inventory.find((b) => b.id === selectedBatchId);
  const inputWeightKg = Number(inputBatch?.weightKg || 0);
  const outputTotalKg = outputs.reduce((sum, o) => sum + (Number(o.weightKg) > 0 ? Number(o.weightKg) : 0), 0);
  const lossKg = Math.max(0, inputWeightKg - outputTotalKg);
  const emptyContainers = containers.filter(
    (c) =>
      ['BASKET', 'CRATE'].includes(c.type) &&
      c.status === 'AVAILABLE' &&
      !(c.batchIds?.length) &&
      c.id !== inputBatch?.containerId,
  );

  const submitSort = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputBatch) return;
    const validOutputs = outputs.filter((o) => Number(o.weightKg) > 0);
    if (!validOutputs.length) {
      setNotice({ tone: 'error', text: 'حداقل یک خروجی با وزن وارد کنید.' });
      return;
    }
    if (validOutputs.some((o) => !o.containerId)) {
      setNotice({ tone: 'error', text: 'برای هر خروجی یک سبد خالی انتخاب کنید.' });
      return;
    }
    if (new Set(validOutputs.map((o) => o.containerId)).size !== validOutputs.length) {
      setNotice({ tone: 'error', text: 'هر خروجی باید سبد خالی جدا داشته باشد.' });
      return;
    }
    if (outputTotalKg > inputWeightKg + 0.001) {
      setNotice({ tone: 'error', text: 'مجموع وزن خروجی‌ها از وزن ورودی بیشتر است.' });
      return;
    }
    if (lossKg > 0.001 && !lossReason) {
      setNotice({ tone: 'error', text: 'چون افت وزن هست، علت افت را انتخاب کنید.' });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const sessionId = await ensureSession();
      // Empty output baskets must be staged in SORTING before the server
      // accepts them; move the chosen ones there first.
      for (const o of validOutputs) {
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
      await api.sortBatch({
        sessionId,
        batchId: inputBatch.id,
        containerId: inputBatch.containerId,
        outputs: validOutputs.map((o) => ({
          grade: o.grade,
          size: o.size,
          weightKg: Number(o.weightKg),
          destination: o.destination,
          containerId: o.containerId,
        })),
        ...(lossKg > 0.001 ? { lossReason } : {}),
      });
      setLossReason('');
      setOutputs([{ id: Date.now(), containerId: '', grade: grades[0]?.code || '', size: sizes[0]?.code || '', weightKg: '', destination: 'FRESH_EXPORT' }]);
      setSelectedBatchId('');
      setNotice({ tone: 'success', text: 'خروج از سورتینگ با موفقیت ثبت شد.' });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
      load().catch(() => {});
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1180px] space-y-4 p-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      <Card className="p-5">
        <h3 className="text-[18px] font-extrabold text-[#18302a]">ثبت خروج از سورتینگ و تعیین مقصد</h3>
        <div className="terminal-sorting-balance my-3 grid grid-cols-3 gap-2 rounded-xl border border-[#d8e4df] bg-[#f8fbf9] px-4 py-2.5 text-[14px]">
          <span>ورودی: <b className="font-mono tabular-nums" dir="ltr">{inputWeightKg.toFixed(3)} kg</b></span>
          <span>خروجی ثبت‌شده: <b className="font-mono tabular-nums text-[#176b50]" dir="ltr">{outputTotalKg.toFixed(3)} kg</b></span>
          <span>افت: <b className="font-mono tabular-nums text-[#8a4b08]" dir="ltr">{lossKg.toFixed(3)} kg</b></span>
        </div>

        {loading && !inventory.length ? (
          <div aria-busy="true" className="rounded-xl border border-[#d8e4df] bg-[#f8fbf9] px-4 py-6 text-center text-[14px] font-bold text-[#4d5f58]">
            در حال دریافت موجودی سورتینگ...
          </div>
        ) : !inventory.length ? (
          <EmptyState>سبدی برای خروج از سورتینگ نیست؛ اول از «ورود به سورتینگ» سبد را وارد کنید.</EmptyState>
        ) : (
        <form onSubmit={submitSort} className="space-y-4">
          <label className="block text-[14px] font-bold text-[#425b52]">
            بچ ورودی سورتینگ
            <select
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              className="mt-1 h-12 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[15px]"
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
              <div key={row.id} className="grid grid-cols-2 gap-2 rounded-xl border border-[#dce6e1] bg-[#f8fbf9] p-3 sm:grid-cols-3">
                <select
                  aria-label={`سبد خالی خروجی ${i + 1}`}
                  value={row.containerId}
                  onChange={(e) => setOutputs((prev) => prev.map((r) => (r.id === row.id ? { ...r, containerId: e.target.value } : r)))}
                  className="h-11 rounded-lg border border-[#cbd9d3] bg-white px-2 text-[14px]"
                >
                  <option value="">سبد خالی را انتخاب کنید</option>
                  {emptyContainers
                    .filter((c) => c.id === row.containerId || !outputs.some((o) => o.id !== row.id && o.containerId === c.id))
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} · ظرفیت {faKg(c.capacityKg)} kg
                      </option>
                    ))}
                </select>
                <select
                  aria-label={`گرید خروجی ${i + 1}`}
                  value={row.grade}
                  onChange={(e) => setOutputs((prev) => prev.map((r) => (r.id === row.id ? { ...r, grade: e.target.value } : r)))}
                  className="h-11 rounded-lg border border-[#cbd9d3] bg-white px-2 text-[14px]"
                >
                  {grades.map((g) => <option key={g.code} value={g.code}>{g.name || g.code}</option>)}
                </select>
                <select
                  aria-label={`اندازه خروجی ${i + 1}`}
                  value={row.size}
                  onChange={(e) => setOutputs((prev) => prev.map((r) => (r.id === row.id ? { ...r, size: e.target.value } : r)))}
                  className="h-11 rounded-lg border border-[#cbd9d3] bg-white px-2 text-[14px]"
                >
                  {sizes.map((x) => <option key={x.code} value={x.code}>{x.name || x.code}</option>)}
                </select>
                <button
                  type="button"
                  aria-label={`وزن خروجی ${i + 1}`}
                  onClick={() => setWeightNumpad({ rowId: row.id, value: row.weightKg || '' })}
                  className="h-11 rounded-lg border border-[#cbd9d3] bg-white px-2 text-[14px] font-bold text-[#17342d]"
                >
                  {Number(row.weightKg) > 0 ? `${faKg(row.weightKg)} kg` : 'وزن خروجی (kg)'}
                </button>
                <select
                  aria-label={`مقصد خروجی ${i + 1}`}
                  value={row.destination}
                  onChange={(e) => setOutputs((prev) => prev.map((r) => (r.id === row.id ? { ...r, destination: e.target.value } : r)))}
                  className="h-11 rounded-lg border border-[#cbd9d3] bg-white px-2 text-[14px]"
                >
                  {SORTING_DESTINATIONS.map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
                <button
                  type="button"
                  aria-label={`حذف ردیف خروجی ${i + 1}`}
                  disabled={outputs.length === 1}
                  onClick={() => setOutputs((prev) => prev.filter((r) => r.id !== row.id))}
                  className="inline-flex h-11 min-w-[44px] items-center justify-center rounded-lg border border-[#efc4c4] bg-white text-[14px] font-bold text-[#a62b2b] disabled:opacity-40"
                >
                  <TrashIcon />
                </button>
              </div>
            ))}
            <ActionButton
              secondary
              onClick={() => setOutputs((prev) => [...prev, { id: Date.now(), containerId: '', grade: grades[0]?.code || '', size: sizes[0]?.code || '', weightKg: '', destination: 'FRESH_EXPORT' }])}
            >
              ＋ افزودن خروجی سورت
            </ActionButton>
          </div>

          {lossKg > 0.001 && (
            <label className="block text-[14px] font-bold text-[#425b52]">
              علت افت سورتینگ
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

          <ActionButton type="submit" disabled={busy || !selectedBatchId} fullWidth>
            {busy ? 'در حال ثبت...' : 'ثبت خروجی سورتینگ'}
          </ActionButton>
        </form>
        )}
      </Card>

      <ModalDialog
        open={Boolean(weightNumpad)}
        title="وزن خروجی سورتینگ (kg)"
        onClose={() => setWeightNumpad(null)}
      >
        <div className="space-y-3" dir="ltr">
          <div className="rounded-xl border border-[#d9e3de] bg-[#fbfdfc] px-4 py-3 text-center font-mono text-[30px] font-extrabold text-[#17342d]">
            {weightNumpad?.value || '0'}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', '⌫'].map((key) => (
              <button
                key={key}
                type="button"
                aria-label={key === '⌫' ? 'پاک کردن' : key}
                onClick={() =>
                  setWeightNumpad((prev) => {
                    if (!prev) return prev;
                    if (key === '⌫') return { ...prev, value: prev.value.slice(0, -1) };
                    if (key === '.' && prev.value.includes('.')) return prev;
                    const next = (prev.value === '0' && key !== '.' ? '' : prev.value) + key;
                    return { ...prev, value: next.slice(0, 10) };
                  })
                }
                className="h-[60px] rounded-xl border border-[#d9e3de] bg-white font-mono text-[24px] font-bold text-[#17342d] active:bg-[#e1f2eb]"
              >
                {key}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2" dir="rtl">
            <button
              type="button"
              onClick={() => setWeightNumpad(null)}
              className="h-[52px] rounded-xl border border-[#cbd9d3] bg-white text-[16px] font-bold text-[#425b52]"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={() => {
                if (weightNumpad) {
                  const value = weightNumpad.value.replace(/\.$/, '');
                  setOutputs((prev) =>
                    prev.map((r) => (r.id === weightNumpad.rowId ? { ...r, weightKg: Number(value) > 0 ? value : '' } : r)),
                  );
                }
                setWeightNumpad(null);
              }}
              className="h-[52px] rounded-xl bg-[#176b50] text-[16px] font-bold text-white"
            >
              تأیید
            </button>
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

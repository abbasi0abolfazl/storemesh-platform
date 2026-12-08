import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../core/auth';
import { faKg, statusLabel, translateOperationalError } from '../../core/format';
import { useLiveScale } from '../../core/scale';
import { ActionButton, Card, EmptyState, NoticeBanner, StatusBadge } from '../../shared/UIPrimitives';

export function SortingStation() {
  const { api, ensureSession } = useAuth();
  const [inventory, setInventory] = useState<any[]>([]);
  const [grades, setGrades] = useState<any[]>([]);
  const [sizes, setSizes] = useState<any[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [outputs, setOutputs] = useState([{ id: 1, grade: 'A', size: 'درشت', weightKg: '', destination: 'WASHING' }]);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'warn' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    const [inv, gr, sz] = await Promise.all([
      api.inventory(),
      api.masterData('grades'),
      api.masterData('sizes'),
    ]);
    const eligible = inv.filter((b: any) => ['RECEIVED', 'STORED'].includes(b.status));
    setInventory(eligible);
    setGrades(gr);
    setSizes(sz);
    if (!selectedBatchId && eligible[0]?.id) setSelectedBatchId(eligible[0].id);
  }, [api, selectedBatchId]);

  useEffect(() => {
    load().catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }));
  }, [load]);

  const submitSort = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatchId) return;
    setBusy(true);
    setNotice(null);
    try {
      const sessionId = await ensureSession();
      const inputBatch = inventory.find((b) => b.id === selectedBatchId);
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
        inputBatches: [{ batchId: selectedBatchId, weightKg: Number(inputBatch?.weightKg || 0) }],
        outputs: validOutputs,
      });
      setNotice({ tone: 'success', text: 'عملیات سورتینگ و تخصیص مقصد با موفقیت ثبت شد.' });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1160px] space-y-4 p-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      <Card className="p-5">
        <h2 className="text-[18px] font-extrabold text-[#17342d]">سورتینگ و تفکیک گرید</h2>
        <form onSubmit={submitSort} className="mt-4 space-y-4">
          <label className="block text-[12px] font-bold text-[#425b52]">
            بچ ورودی از سردخانه/دریافت
            <select
              value={selectedBatchId}
              onChange={(e) => setSelectedBatchId(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[13px]"
            >
              {inventory.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.code} · {b.product} · گرید {b.grade} · {faKg(b.weightKg)} kg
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
                  حذف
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

          <ActionButton type="submit" disabled={busy || !selectedBatchId} fullWidth>
            {busy ? 'در حال ثبت...' : 'ثبت نتیجه سورتینگ'}
          </ActionButton>
        </form>
      </Card>
    </div>
  );
}

export function ProcessingStation({ process }: { process: 'WASH' | 'SLICE' }) {
  const { api, ensureSession } = useAuth();
  const { weightKg, captureMeasurement } = useLiveScale();
  const [inventory, setInventory] = useState<any[]>([]);
  const [batchId, setBatchId] = useState('');
  const [trayCode, setTrayCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'warn' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    const inv = await api.inventory();
    const list = inv.filter((b: any) => !['CANCELLED', 'SCRAPPED', 'SHIPPED'].includes(b.status));
    setInventory(list);
    if (!batchId && list[0]?.id) setBatchId(list[0].id);
  }, [api, batchId]);

  useEffect(() => {
    load().catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }));
  }, [load]);

  const submitTransform = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchId) return;
    setBusy(true);
    setNotice(null);
    try {
      const sessionId = await ensureSession();
      const m = await captureMeasurement({
        purpose: process === 'WASH' ? 'WASH_OBSERVATION' : 'SLICE_OBSERVATION',
        rawReadingKg: weightKg,
        batchId,
      });
      await api.transformBatch({
        process,
        batchId,
        sessionId,
        measurementId: m.id,
      });
      if (process === 'SLICE' && trayCode.trim()) {
        await api.allocateToTray(batchId, { sessionId, trayCode: trayCode.trim() });
      }
      setNotice({ tone: 'success', text: `فرآیند ${process === 'WASH' ? 'شست‌وشو' : 'اسلایس'} با وزن ${faKg(m.weightKg)} kg ثبت شد.` });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[920px] space-y-4 p-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      <Card className="p-5">
        <h2 className="text-[18px] font-extrabold text-[#17342d]">
          {process === 'WASH' ? 'ایستگاه شست‌وشو (WASH)' : 'ایستگاه اسلایس و تخصیص سینی (SLICE)'}
        </h2>
        <form onSubmit={submitTransform} className="mt-4 space-y-4">
          <label className="block text-[12px] font-bold text-[#425b52]">
            انتخاب بچ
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
          {process === 'SLICE' && (
            <label className="block text-[12px] font-bold text-[#425b52]">
              کد سینی (اختیاری)
              <input
                value={trayCode}
                onChange={(e) => setTrayCode(e.target.value)}
                placeholder="مثال: TRAY-01"
                dir="ltr"
                className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 font-mono text-[13px]"
              />
            </label>
          )}
          <ActionButton type="submit" disabled={busy || !batchId} fullWidth>
            {busy ? 'در حال ثبت...' : `توزین باسکول (${faKg(weightKg)} kg) و ثبت ${process === 'WASH' ? 'شست‌وشو' : 'اسلایس'}`}
          </ActionButton>
        </form>
      </Card>
    </div>
  );
}

export function CyclesStation({ cycleType }: { cycleType: 'FREEZE' | 'DRY' | 'FREEZE_DRY' }) {
  const { api, ensureSession } = useAuth();
  const { weightKg, captureMeasurement } = useLiveScale();
  const [cycles, setCycles] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [machineId, setMachineId] = useState(`${cycleType}-01`);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'warn' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    const [cy, inv] = await Promise.all([api.cycles(), api.inventory()]);
    setCycles(cy.filter((c: any) => c.type === cycleType));
    const eligible = inv.filter((b: any) => !['CANCELLED', 'SCRAPPED', 'SHIPPED'].includes(b.status));
    setInventory(eligible);
    if (!selectedBatchId && eligible[0]?.id) setSelectedBatchId(eligible[0].id);
  }, [api, cycleType, selectedBatchId]);

  useEffect(() => {
    load().catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }));
  }, [load]);

  const handleCreateCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBatchId) return;
    setBusy(true);
    setNotice(null);
    try {
      const sessionId = await ensureSession();
      await api.createCycle({
        type: cycleType,
        machineId,
        batchIds: [selectedBatchId],
        sessionId,
      });
      setNotice({ tone: 'success', text: 'چرخه جدید ایجاد شد.' });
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
        const measurementIds: Record<string, string> = {};
        for (const bid of cycle.batchIds || []) {
          const m = await captureMeasurement({
            purpose: 'PRODUCTION_UNLOAD',
            rawReadingKg: weightKg,
            batchId: bid,
          });
          measurementIds[bid] = m.id;
        }
        payload = { sessionId, measurementIds };
      }
      await api.transitionCycle(cycle.id, action, payload);
      setNotice({ tone: 'success', text: `عملیات ${action} روی چرخه ثبت شد.` });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const titles = { FREEZE: 'چرخه انجماد', DRY: 'چرخه خشک‌کن', FREEZE_DRY: 'چرخه فریزدرای' };

  return (
    <div className="mx-auto max-w-[1160px] space-y-4 p-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-[18px] font-extrabold text-[#17342d]">شروع {titles[cycleType]}</h2>
          <form onSubmit={handleCreateCycle} className="mt-4 space-y-3">
            <label className="block text-[12px] font-bold text-[#425b52]">
              شناسه دستگاه
              <input
                value={machineId}
                onChange={(e) => setMachineId(e.target.value)}
                dir="ltr"
                className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] px-3 font-mono text-[13px]"
              />
            </label>
            <label className="block text-[12px] font-bold text-[#425b52]">
              بچ ورودی
              <select
                value={selectedBatchId}
                onChange={(e) => setSelectedBatchId(e.target.value)}
                className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[13px]"
              >
                {inventory.map((b) => (
                  <option key={b.id} value={b.id}>{b.code} · {b.product} · {faKg(b.weightKg)} kg</option>
                ))}
              </select>
            </label>
            <ActionButton type="submit" disabled={busy || !selectedBatchId} fullWidth>
              ایجاد چرخه جدید
            </ActionButton>
          </form>
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 text-[16px] font-extrabold text-[#17342d]">چرخه‌های فعال ({cycles.length})</h3>
          {cycles.length === 0 ? (
            <EmptyState>چرخه‌ای ثبت نشده است.</EmptyState>
          ) : (
            <div className="max-h-[380px] space-y-2.5 overflow-auto">
              {cycles.map((c) => (
                <div key={c.id} className="rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <b className="font-mono text-[13px]">{c.code || c.id} · {c.machineId}</b>
                    <StatusBadge text={statusLabel(c.status)} tone={c.status === 'FAILED' ? 'bad' : 'good'} />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {['DRAFT', 'CREATED'].includes(c.status) && (
                      <ActionButton onClick={() => handleTransition(c, 'START')}>شروع</ActionButton>
                    )}
                    {c.status === 'RUNNING' && (
                      <>
                        <ActionButton secondary onClick={() => handleTransition(c, 'PAUSE')}>توقف</ActionButton>
                        <ActionButton onClick={() => handleTransition(c, 'FINISH')}>
                          تخلیه و پایان {cycleType !== 'FREEZE' ? `(${faKg(weightKg)} kg)` : ''}
                        </ActionButton>
                      </>
                    )}
                    {c.status === 'PAUSED' && (
                      <ActionButton onClick={() => handleTransition(c, 'RESUME')}>ادامه</ActionButton>
                    )}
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

import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../core/auth';
import { dtTehran, faKg, statusLabel, translateOperationalError } from '../../core/format';
import { ActionButton, Card, EmptyState, ModalDialog, NoticeBanner, StatusBadge } from '../../shared/UIPrimitives';
import { QualityStation } from '../../terminal/stations/QualityTransferConsumablesStations';

export function WebQualityScreen() {
  const { api } = useAuth();
  const [checklists, setChecklists] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [product, setProduct] = useState('');
  const [stage, setStage] = useState('RECEIVING');
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    const [chk, prod] = await Promise.all([api.qcChecklists(), api.masterData('products')]);
    setChecklists(chk);
    setProducts(prod);
    setProduct((prev) => prev || prod[0]?.code || '');
  }, [api]);

  useEffect(() => {
    load().catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }));
  }, [load]);

  const handleCreateChecklist = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await api.createQcChecklist({
        code,
        name,
        product,
        stage,
        items: [{ code: 'CHK_ITEM_1', prompt: prompt || 'تأیید کیفیت ظاهری و سلامت', required: true }],
      });
      setCode('');
      setName('');
      setPrompt('');
      setNotice({ tone: 'success', text: 'چک‌لیست کنترل کیفیت ایجاد شد.' });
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
      <QualityStation />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-3 text-[15px] font-extrabold text-[#17342d]">ایجاد چک‌لیست جدید QC</h3>
          <form onSubmit={handleCreateChecklist} className="space-y-2.5">
            <input value={code} onChange={(e) => setCode(e.target.value)} required placeholder="کد چک‌لیست (مثلاً QC-APPLE-IN)" dir="ltr" className="h-10 w-full rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
            <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="عنوان چک‌لیست" className="h-10 w-full rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
            <div className="grid grid-cols-2 gap-2">
              <select value={product} onChange={(e) => setProduct(e.target.value)} className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px]">
                {products.map((p) => <option key={p.code} value={p.code}>{p.name || p.code}</option>)}
              </select>
              <select value={stage} onChange={(e) => setStage(e.target.value)} className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px]">
                {['RECEIVING', 'SORTING', 'WASHING', 'SLICING', 'FREEZING', 'DRYING', 'PACKAGING'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <input value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="متن معیار بازرسی" className="h-10 w-full rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
            <ActionButton type="submit" disabled={busy} fullWidth>ثبت چک‌لیست</ActionButton>
          </form>
        </Card>
        <Card className="p-5">
          <h3 className="mb-3 text-[15px] font-extrabold text-[#17342d]">چک‌لیست‌های فعال ({faKg(checklists.length)})</h3>
          {checklists.length === 0 ? (
            <EmptyState>چک‌لیستی ثبت نشده است.</EmptyState>
          ) : (
            <div className="space-y-2">
              {checklists.map((c) => (
                <div key={c.id} className="rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-3 text-[12px]">
                  <b className="font-mono">{c.code}</b> · {c.name}
                  <div className="mt-1 text-[11px] text-[#718079]">محصول: {c.product} · مرحله: {c.stage}</div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

export function WebContainersScreen() {
  const { api, ensureSession } = useAuth();
  const [containers, setContainers] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [zoneFilter, setZoneFilter] = useState('');
  const [type, setType] = useState('BASKET');
  const [capacityKg, setCapacityKg] = useState('25');
  const [tareWeightKg, setTareWeightKg] = useState('1.28');
  const [zone, setZone] = useState('RECEIVING');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    const [cont, zn] = await Promise.all([api.containers(), api.masterData('zones')]);
    setContainers(cont);
    setZones(zn);
  }, [api]);

  useEffect(() => {
    load().catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }));
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      await api.createContainer({
        type,
        capacityKg: Number(capacityKg),
        tareWeightKg: type === 'SINGLE_USE' ? undefined : Number(tareWeightKg),
        zone,
        designatedZones: [zone],
      });
      setNotice({ tone: 'success', text: 'ظرف جدید در رجیستری ثبت شد.' });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const filtered = zoneFilter ? containers.filter((c) => c.zone === zoneFilter) : containers;

  return (
    <div className="space-y-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      <Card className="p-5">
        <h2 className="mb-3 text-[16px] font-extrabold text-[#17342d]">تعریف کانتینر / ظرف جدید</h2>
        <form onSubmit={handleCreate} className="grid gap-2 sm:grid-cols-5">
          <select value={type} onChange={(e) => setType(e.target.value)} className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px]">
            <option value="BASKET">BASKET (سبد)</option>
            <option value="CRATE">CRATE (جعبه)</option>
            <option value="TRAY">TRAY (سینی)</option>
            <option value="SINGLE_USE">SINGLE_USE (یک‌بارمصرف)</option>
          </select>
          <input type="number" step="0.1" value={capacityKg} onChange={(e) => setCapacityKg(e.target.value)} placeholder="ظرفیت (kg)" dir="ltr" className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
          <input type="number" step="0.01" value={tareWeightKg} onChange={(e) => setTareWeightKg(e.target.value)} disabled={type === 'SINGLE_USE'} placeholder="تار (kg)" dir="ltr" className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px] disabled:opacity-40" />
          <select value={zone} onChange={(e) => setZone(e.target.value)} className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px]">
            {zones.map((z) => <option key={z.code} value={z.code}>{z.name || z.code}</option>)}
          </select>
          <ActionButton type="submit" disabled={busy}>＋ ایجاد ظرف</ActionButton>
        </form>
      </Card>

      <Card className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[16px] font-extrabold text-[#17342d]">رجیستری کانتینرها ({faKg(filtered.length)})</h2>
          <select value={zoneFilter} onChange={(e) => setZoneFilter(e.target.value)} className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px]">
            <option value="">همه زون‌ها</option>
            {zones.map((z) => <option key={z.code} value={z.code}>{z.name || z.code}</option>)}
          </select>
        </div>
        <div className="max-h-[380px] space-y-2 overflow-auto">
          {filtered.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-3 text-[12px]">
              <div>
                <b className="font-mono">{c.code}</b> · {c.type} · زون {c.zone}
                <StatusBadge text={statusLabel(c.status)} tone={c.status === 'AVAILABLE' ? 'good' : 'neutral'} />
                <div className="mt-1 text-[11px] text-[#718079]">ظرفیت: {faKg(c.capacityKg)} kg · تار: {c.tareWeightKg != null ? `${faKg(c.tareWeightKg)} kg` : 'ندارد'}</div>
              </div>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    const sessionId = await ensureSession();
                    await api.requestContainerLabel(c.id, { sessionId });
                    setNotice({ tone: 'success', text: `لیبل برای ${c.code} صف شد.` });
                  }}
                  className="rounded border border-[#cbd8d2] bg-white px-2.5 py-1 text-[11px] font-bold text-[#174237]"
                >
                  درخواست لیبل
                </button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function WebConsumablesScreen() {
  const { api } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('عدد');
  const [threshold, setThreshold] = useState('100');
  const [rcvId, setRcvId] = useState('');
  const [rcvQty, setRcvQty] = useState('');
  const [rcvSource, setRcvSource] = useState('');
  const [txModal, setTxModal] = useState<{ item: any; rows: any[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    const list = await api.consumables();
    setItems(list);
    setRcvId((prev) => prev || list[0]?.id || '');
  }, [api]);

  useEffect(() => {
    load().catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }));
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.createConsumable({ code, name, unit, reorderThreshold: Number(threshold || 0) });
      setCode('');
      setName('');
      setNotice({ tone: 'success', text: 'قلم مصرفی جدید ایجاد شد.' });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleReceive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rcvId) return;
    setBusy(true);
    try {
      await api.receiveConsumable(rcvId, { quantity: Number(rcvQty), source: rcvSource.trim() || 'انبار مرکزی' });
      setRcvQty('');
      setRcvSource('');
      setNotice({ tone: 'success', text: 'موجودی قلم مصرفی افزایش یافت.' });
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
          <h3 className="mb-3 text-[15px] font-extrabold text-[#17342d]">تعریف قلم مصرفی</h3>
          <form onSubmit={handleCreate} className="grid gap-2 sm:grid-cols-2">
            <input value={code} onChange={(e) => setCode(e.target.value)} required placeholder="کد (مثلاً BOX-2KG)" dir="ltr" className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
            <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="نام قلم" className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
            <input value={unit} onChange={(e) => setUnit(e.target.value)} required placeholder="واحد" className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
            <input type="number" value={threshold} onChange={(e) => setThreshold(e.target.value)} placeholder="حد سفارش مجدد" dir="ltr" className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
            <div className="sm:col-span-2"><ActionButton type="submit" disabled={busy} fullWidth>ثبت قلم مصرفی</ActionButton></div>
          </form>
        </Card>
        <Card className="p-5">
          <h3 className="mb-3 text-[15px] font-extrabold text-[#17342d]">ورود موجودی مصرفی</h3>
          <form onSubmit={handleReceive} className="space-y-2.5">
            <select value={rcvId} onChange={(e) => setRcvId(e.target.value)} className="h-10 w-full rounded-xl border border-[#cbd9d3] px-3 text-[12px]">
              {items.map((x) => <option key={x.id} value={x.id}>{x.name} ({faKg(x.quantity ?? 0)} {x.unit})</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input type="number" min="1" required value={rcvQty} onChange={(e) => setRcvQty(e.target.value)} placeholder="تعداد ورودی" dir="ltr" className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
              <input value={rcvSource} onChange={(e) => setRcvSource(e.target.value)} required placeholder="تأمین‌کننده / منبع" className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
            </div>
            <ActionButton type="submit" disabled={busy} fullWidth>ثبت رسید مصرفی</ActionButton>
          </form>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="mb-3 text-[16px] font-extrabold text-[#17342d]">موجودی اقلام مصرفی ({faKg(items.length)})</h2>
        <div className="space-y-2">
          {items.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-3 text-[12px]">
              <div>
                <b className="font-mono">{item.code}</b> · {item.name}
                <StatusBadge text={item.status} tone={item.status === 'ACTIVE' ? 'good' : 'neutral'} />
                <div className="mt-1 text-[11px] text-[#718079]">
                  موجودی: <b className="font-mono text-[#176b50]">{faKg(item.quantity ?? 0)} {item.unit}</b> · حداقل: {faKg(item.reorderThreshold ?? 0)}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={async () => setTxModal({ item, rows: await api.consumableTransactions(item.id) })}
                  className="rounded border border-[#cbd8d2] bg-white px-2.5 py-1 text-[11px] font-bold text-[#174237]"
                >
                  تراکنش‌ها
                </button>
                {item.status === 'ACTIVE' ? (
                  <button type="button" onClick={async () => { await api.deactivateConsumable(item.id, 'توقف'); await load(); }} className="rounded border border-[#efc4c4] bg-white px-2.5 py-1 text-[11px] font-bold text-[#b84242]">غیرفعال</button>
                ) : (
                  <button type="button" onClick={async () => { await api.activateConsumable(item.id); await load(); }} className="rounded border border-[#c8e1d7] bg-white px-2.5 py-1 text-[11px] font-bold text-[#176b50]">فعال</button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <ModalDialog open={Boolean(txModal)} title={`گردش ${txModal?.item?.name || ''}`} onClose={() => setTxModal(null)}>
        {txModal && (
          <div className="max-h-[300px] space-y-2 overflow-auto text-[12px]">
            {txModal.rows.length === 0 ? <EmptyState>تراکنشی ثبت نشده است.</EmptyState> : txModal.rows.map((r, i) => (
              <div key={r.id || i} className="flex justify-between rounded-lg border border-[#edf2ef] p-2">
                <span>{r.type} · {r.source || ''}</span>
                <span className="font-mono">{faKg(r.quantity)} ({dtTehran(r.occurredAt || r.receivedAt)})</span>
              </div>
            ))}
          </div>
        )}
      </ModalDialog>
    </div>
  );
}

export function WebTasksScreen() {
  const { api, ensureSession } = useAuth();
  const [tasks, setTasks] = useState<any[]>([]);
  const [title, setTitle] = useState('');
  const [zone, setZone] = useState('RECEIVING');
  const [priority, setPriority] = useState('70');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      setTasks(await api.allTasks());
    } catch (err) {
      setNotice(translateOperationalError(err));
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createTask({ title, zone, priority: Number(priority || 50) });
      setTitle('');
      await load();
    } catch (err) {
      setNotice(translateOperationalError(err));
    }
  };

  return (
    <div className="space-y-4" dir="rtl">
      {notice && <NoticeBanner tone="error">{notice}</NoticeBanner>}
      <Card className="p-5">
        <h3 className="mb-3 text-[15px] font-extrabold text-[#17342d]">تعریف وظیفه عملیاتی جدید</h3>
        <form onSubmit={handleCreate} className="flex flex-wrap gap-2">
          <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="عنوان وظیفه" className="h-10 flex-1 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
          <input value={zone} onChange={(e) => setZone(e.target.value)} placeholder="زون" dir="ltr" className="h-10 w-40 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
          <input type="number" value={priority} onChange={(e) => setPriority(e.target.value)} placeholder="اولویت" dir="ltr" className="h-10 w-24 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
          <ActionButton type="submit">＋ ایجاد کار</ActionButton>
        </form>
      </Card>
      <Card className="p-5">
        <h2 className="mb-3 text-[16px] font-extrabold text-[#17342d]">صف وظایف ({faKg(tasks.length)})</h2>
        <div className="space-y-2">
          {tasks.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-3 text-[12px]">
              <div>
                <b>{t.title}</b> · زون {t.zone}
                <StatusBadge text={statusLabel(t.status)} tone={t.status === 'COMPLETED' ? 'good' : 'warn'} />
              </div>
              <div className="flex gap-1.5">
                {t.status === 'OPEN' && (
                  <ActionButton secondary onClick={async () => { const s = await ensureSession(); await api.claimTask(t.id, s); await load(); }}>شروع کار</ActionButton>
                )}
                {t.status === 'IN_PROGRESS' && (
                  <ActionButton onClick={async () => { await api.transitionTask(t.id, 'complete'); await load(); }}>تکمیل</ActionButton>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function WebPrintingScreen() {
  const { api, ensureSession } = useAuth();
  const [jobs, setJobs] = useState<any[]>([]);
  const [objectType, setObjectType] = useState('CONTAINER');
  const [objectId, setObjectId] = useState('');
  const [reason, setReason] = useState('');
  const [notice, setNotice] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      setJobs(await api.printJobs());
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  const handleReprint = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const sessionId = await ensureSession();
      await api.reprintLabel({ objectType, objectId, reason, sessionId });
      setObjectId('');
      setReason('');
      setNotice({ tone: 'success', text: 'درخواست چاپ مجدد ثبت شد.' });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    }
  };

  return (
    <div className="space-y-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      <Card className="p-5">
        <h3 className="mb-3 text-[15px] font-extrabold text-[#17342d]">چاپ مجدد برچسب</h3>
        <form onSubmit={handleReprint} className="flex flex-wrap gap-2">
          <select value={objectType} onChange={(e) => setObjectType(e.target.value)} className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px]">
            <option value="CONTAINER">CONTAINER</option>
            <option value="PACKAGE">PACKAGE</option>
            <option value="BATCH">BATCH</option>
          </select>
          <input value={objectId} onChange={(e) => setObjectId(e.target.value)} required placeholder="شناسه (UUID)" dir="ltr" className="h-10 flex-1 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
          <input value={reason} onChange={(e) => setReason(e.target.value)} required placeholder="علت چاپ مجدد" className="h-10 flex-1 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
          <ActionButton type="submit">ارسال به صف چاپ</ActionButton>
        </form>
      </Card>
      <Card className="p-5">
        <h2 className="mb-3 text-[16px] font-extrabold text-[#17342d]">صف چاپ لیبل ({faKg(jobs.length)})</h2>
        {jobs.length === 0 ? (
          <EmptyState>کار چاپی در صف نیست.</EmptyState>
        ) : (
          <div className="space-y-2">
            {jobs.map((j) => (
              <div key={j.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-3 text-[12px]">
                <div>
                  <b className="font-mono">{j.code || j.entityId}</b> · {j.entityType}
                  <StatusBadge text={statusLabel(j.status)} tone={j.status === 'COMPLETED' ? 'good' : j.status === 'FAILED' ? 'bad' : 'warn'} />
                </div>
                <div className="flex gap-1.5">
                  {j.status === 'PENDING' && (
                    <ActionButton secondary onClick={async () => { const s = await ensureSession(); await api.printJobAction(j.id, 'claim', { sessionId: s }); await load(); }}>دریافت</ActionButton>
                  )}
                  {j.status === 'CLAIMED' && (
                    <ActionButton onClick={async () => { const s = await ensureSession(); await api.printJobAction(j.id, 'complete', { sessionId: s }); await load(); }}>چاپ شد</ActionButton>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

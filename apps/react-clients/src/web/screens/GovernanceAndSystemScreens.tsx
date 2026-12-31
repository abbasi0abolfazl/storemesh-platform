import React, { useCallback, useEffect, useState } from 'react';
import { createCloudApi, resolveApiBase, resolveCloudBase } from '../../core/api';
import { useAuth } from '../../core/auth';
import { isLocalTestHost } from '../../core/env';
import { cleanMasterLabel, dtTehran, exceptionTypeLabel, faKg, roleLabel, statusLabel, translateOperationalError } from '../../core/format';
import { downloadQrPdf, OperatorQrCard, QrCodeImage } from '../../shared/QrCode';
import { ActionButton, Card, ConfirmModal, EmptyState, ModalDialog, NoticeBanner, StatusBadge, TrashIcon } from '../../shared/UIPrimitives';

export function WebTraceScreen() {
  const { api } = useAuth();
  const [code, setCode] = useState('');
  const [result, setResult] = useState<any>(null);
  const [batchDetail, setBatchDetail] = useState<any>(null);
  const [recall, setRecall] = useState<any>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    setNotice('');
    setBatchDetail(null);
    setRecall(null);
    try {
      const found = await api.traceSearch(code.trim());
      setResult(found);
      const firstBatchId = found?.batchIds?.[0] || (found?.matchedObject?.type === 'BATCH' ? found.matchedObject.id : null);
      if (firstBatchId) {
        const [detail, rec] = await Promise.all([
          api.traceBatch(firstBatchId).catch(() => null),
          api.traceRecall(firstBatchId).catch(() => null),
        ]);
        setBatchDetail(detail);
        setRecall(rec);
      }
    } catch (err) {
      setNotice(translateOperationalError(err));
      setResult(null);
    } finally {
      setBusy(false);
    }
  };

  const matched = result?.matchedObject;
  const rawEvents: any[] = [
    ...(Array.isArray(batchDetail?.events) ? batchDetail.events : []),
    ...(Array.isArray(batchDetail?.auditEvents) ? batchDetail.auditEvents : []),
    ...(Array.isArray(batchDetail?.history) ? batchDetail.history : []),
    ...(Array.isArray(recall?.events) ? recall.events : []),
  ];
  const timelineEvents = rawEvents.filter(
    (ev, idx, arr) => arr.findIndex((x) => (x.id && ev.id ? x.id === ev.id : x === ev)) === idx,
  );
  const relatedBatches: any[] = Array.isArray(recall?.batches)
    ? recall.batches
    : Array.isArray(batchDetail?.batches)
      ? batchDetail.batches
      : [];
  const relatedContainers: any[] = Array.isArray(recall?.containers)
    ? recall.containers
    : Array.isArray(batchDetail?.containers)
      ? batchDetail.containers
      : [];
  const relatedPackages: any[] = Array.isArray(recall?.packages)
    ? recall.packages
    : Array.isArray(batchDetail?.packages)
      ? batchDetail.packages
      : [];
  const relatedShipments: any[] = Array.isArray(recall?.shipments)
    ? recall.shipments
    : Array.isArray(batchDetail?.shipments)
      ? batchDetail.shipments
      : [];

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="text-[24px] font-bold text-[#18302a]">رهگیری</h2>
          <p className="text-[15px] text-[#718079]">ردیابی کامل جریان محصول، ظروف، بچ‌ها و تاریخچه رویدادها</p>
        </div>
        <StatusBadge text="سایت ایران" tone="good" />
      </div>

      {notice && <NoticeBanner tone="error">{notice}</NoticeBanner>}

      <Card className="p-4">
        <h4 className="mb-3 text-[15px] font-bold text-[#18302a]">جستجوی رهگیری</h4>
        <form onSubmit={handleSearch} className="flex flex-wrap gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            placeholder="اسکن QR یا ورود شناسه بچ، ظرف، بسته، تحویل یا محموله..."
            dir="rtl"
            className="h-12 flex-1 rounded-lg border border-[#cbd8d2] bg-[#fbfdfc] px-3 text-[15px] outline-none focus:border-[#176b50]"
          />
          <ActionButton type="submit" disabled={busy}>
            {busy ? 'در حال جستجو...' : 'جستجو'}
          </ActionButton>
        </form>
      </Card>

      {!result && !notice && (
        <Card className="p-8 text-center text-[15px] text-[#718079]">
          کد بچ، سبد، تحویل یا محموله را وارد کنید تا تاریخچه و زنجیره ردیابی آن از سرور نمایش داده شود.
        </Card>
      )}

      {matched && (
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#edf2ef] px-4 py-3">
            <div>
              <h4 className="text-[16px] font-bold text-[#18302a]">
                تطابق رهگیری: <span className="font-mono text-[#176b50]">{matched.code || matched.id}</span>
              </h4>
              <p className="text-[13px] text-[#718079]">
                نوع موجودیت: <b>{matched.type || 'OBJECT'}</b>
                {Array.isArray(result?.batchIds) && result.batchIds.length > 0 && (
                  <> · تعداد بچ مرتبط: <b>{faKg(result.batchIds.length)}</b></>
                )}
              </p>
            </div>
            {matched.status && (
              <StatusBadge
                text={statusLabel(matched.status)}
                tone={matched.status === 'QUARANTINED' || matched.status === 'CANCELLED' ? 'bad' : 'good'}
              />
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 p-4 text-[14px] sm:grid-cols-4">
            <div className="rounded-xl bg-[#f4f7f5] p-3">
              <div className="text-[12px] text-[#718079]">کد / شناسه</div>
              <b className="mt-0.5 block font-mono text-[#18302a]">{matched.code || matched.id}</b>
            </div>
            <div className="rounded-xl bg-[#f4f7f5] p-3">
              <div className="text-[12px] text-[#718079]">محصول / گرید</div>
              <b className="mt-0.5 block text-[#18302a]">
                {matched.product || batchDetail?.batch?.product || '—'}
                {(matched.grade || batchDetail?.batch?.grade) ? ` · گرید ${cleanMasterLabel(matched.grade || batchDetail?.batch?.grade)}` : ''}
              </b>
            </div>
            <div className="rounded-xl bg-[#f4f7f5] p-3">
              <div className="text-[12px] text-[#718079]">وزن / مقدار</div>
              <b className="mt-0.5 block font-mono text-[#176b50]">
                {matched.weightKg != null
                  ? `${faKg(matched.weightKg)} kg`
                  : batchDetail?.batch?.weightKg != null
                    ? `${faKg(batchDetail.batch.weightKg)} kg`
                    : '—'}
              </b>
            </div>
            <div className="rounded-xl bg-[#f4f7f5] p-3">
              <div className="text-[12px] text-[#718079]">موقعیت فعلی</div>
              <b className="mt-0.5 block text-[#18302a]">
                {matched.zone || matched.location || batchDetail?.batch?.zone || '—'}
              </b>
            </div>
          </div>
        </Card>
      )}

      {result && (
        <Card className="overflow-hidden">
          <div className="border-b border-[#edf2ef] px-4 py-3">
            <h4 className="text-[15px] font-bold text-[#18302a]">
              تاریخچه محموله {matched?.code || code}
            </h4>
          </div>
          <div className="space-y-3 p-4">
            {timelineEvents.length > 0 ? (
              timelineEvents.map((ev, i) => (
                <div key={ev.id || i} className="flex items-center gap-3 border-b border-[#f0f4f2] pb-2.5 last:border-b-0 last:pb-0">
                  <div className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#176b50]" />
                  <span className="w-32 shrink-0 text-[13px] text-[#718079]">
                    {dtTehran(ev.occurredAt || ev.createdAt || ev.timestamp)}
                  </span>
                  <span className="flex-1 text-[14px] font-medium text-[#18302a]">
                    {ev.eventType || ev.type || ev.action || 'رویداد سیستمی'}
                    {ev.zone ? ` · ${ev.zone}` : ''}
                    {ev.actor || ev.operatorId ? ` (${ev.actor || ev.operatorId})` : ''}
                  </span>
                  <StatusBadge text={statusLabel(ev.status || ev.outcome || 'COMPLETED')} tone="good" />
                </div>
              ))
            ) : (
              <div className="flex items-center gap-3 text-[14px] text-[#5c726b]">
                <div className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#176b50]" />
                <span>
                  رکورد رهگیری ثبت شده است
                  {batchDetail?.batch?.createdAt ? ` · زمان ایجاد: ${dtTehran(batchDetail.batch.createdAt)}` : ''}
                  {batchDetail?.batch?.supplierCode ? ` · تأمین‌کننده: ${batchDetail.batch.supplierCode}` : ''}
                </span>
              </div>
            )}
          </div>
        </Card>
      )}

      {(relatedBatches.length > 0 || relatedContainers.length > 0 || relatedPackages.length > 0 || relatedShipments.length > 0) && (
        <Card className="p-4">
          <h4 className="mb-3 text-[16px] font-bold text-[#18302a]">تحلیل فراخوان و اقلام وابسته (Recall)</h4>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#e3ece8] bg-[#fbfdfc] p-3">
              <div className="text-[13px] font-bold text-[#718079]">بچ‌های مرتبط ({faKg(relatedBatches.length)})</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {relatedBatches.length === 0 ? (
                  <span className="text-[13px] text-[#8a9a93]">—</span>
                ) : (
                  relatedBatches.map((b: any, i: number) => (
                    <span key={b.id || i} className="rounded-md bg-[#e2f5ec] px-2 py-0.5 font-mono text-[13px] font-bold text-[#148057]">
                      {b.code || b.id}
                    </span>
                  ))
                )}
              </div>
            </div>
            <div className="rounded-xl border border-[#e3ece8] bg-[#fbfdfc] p-3">
              <div className="text-[13px] font-bold text-[#718079]">ظروف مرتبط ({faKg(relatedContainers.length)})</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {relatedContainers.length === 0 ? (
                  <span className="text-[13px] text-[#8a9a93]">—</span>
                ) : (
                  relatedContainers.map((c: any, i: number) => (
                    <span key={c.id || i} className="rounded-md bg-[#edf3f0] px-2 py-0.5 font-mono text-[13px] font-bold text-[#17342d]">
                      {c.code || c.id}
                    </span>
                  ))
                )}
              </div>
            </div>
            <div className="rounded-xl border border-[#e3ece8] bg-[#fbfdfc] p-3">
              <div className="text-[13px] font-bold text-[#718079]">بسته‌ها ({faKg(relatedPackages.length)})</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {relatedPackages.length === 0 ? (
                  <span className="text-[13px] text-[#8a9a93]">—</span>
                ) : (
                  relatedPackages.map((p: any, i: number) => (
                    <span key={p.id || i} className="rounded-md bg-[#fff0d9] px-2 py-0.5 font-mono text-[13px] font-bold text-[#bc6c16]">
                      {p.code || p.id}
                    </span>
                  ))
                )}
              </div>
            </div>
            <div className="rounded-xl border border-[#e3ece8] bg-[#fbfdfc] p-3">
              <div className="text-[13px] font-bold text-[#718079]">محموله‌های ارسال ({faKg(relatedShipments.length)})</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {relatedShipments.length === 0 ? (
                  <span className="text-[13px] text-[#8a9a93]">—</span>
                ) : (
                  relatedShipments.map((s: any, i: number) => (
                    <span key={s.id || i} className="rounded-md bg-[#fbe8e8] px-2 py-0.5 font-mono text-[13px] font-bold text-[#b43b3b]">
                      {s.code || s.id}
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

export function WebConfigScreen() {
  const { api } = useAuth();
  const [configs, setConfigs] = useState<any[]>([]);
  const [scope, setScope] = useState('RECEIVING');
  const [valuesJson, setValuesJson] = useState('{"weightVarianceLimit": 0.05}');
  const [notice, setNotice] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    setConfigs(await api.configurations());
  }, [api]);

  useEffect(() => {
    load().catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }));
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const parsed = JSON.parse(valuesJson);
      await api.createConfiguration({ scope, values: parsed });
      setNotice({ tone: 'success', text: 'پیش‌نویس پیکربندی ثبت شد.' });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    }
  };

  return (
    <div className="space-y-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      <Card className="p-5">
        <h3 className="mb-3 text-[17px] font-extrabold text-[#17342d]">ایجاد نسخه پیش‌نویس تنظیمات</h3>
        <form onSubmit={handleCreate} className="space-y-2.5">
          <select value={scope} onChange={(e) => setScope(e.target.value)} className="h-11 w-full rounded-xl border border-[#cbd9d3] px-3 text-[14px]">
            {['RECEIVING', 'PRODUCTION', 'YIELD_THRESHOLDS', 'SYSTEM_TIMEOUTS', 'WAREHOUSE_MOVEMENT', 'BASKET_MAINTENANCE'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <textarea
            value={valuesJson}
            onChange={(e) => setValuesJson(e.target.value)}
            rows={3}
            dir="ltr"
            className="w-full rounded-xl border border-[#cbd9d3] p-3 font-mono text-[14px]"
          />
          <ActionButton type="submit">ایجاد پیش‌نویس</ActionButton>
        </form>
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 text-[18px] font-extrabold text-[#17342d]">نسخه‌های پیکربندی ({faKg(configs.length)})</h2>
        <div className="space-y-2">
          {configs.map((c) => (
            <div key={c.id} className="rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-3 text-[14px]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <b className="font-mono">{c.scope}</b> · نسخه {c.version}
                  <StatusBadge text={statusLabel(c.status)} tone={c.status === 'ACTIVE' ? 'good' : 'warn'} />
                </div>
                <div className="flex gap-1.5">
                  {c.status === 'DRAFT' && (
                    <ActionButton secondary onClick={async () => { await api.transitionConfiguration(c.id, 'approve'); await load(); }}>تأیید</ActionButton>
                  )}
                  {c.status === 'APPROVED' && (
                    <ActionButton onClick={async () => { await api.transitionConfiguration(c.id, 'activate'); await load(); }}>فعال‌سازی</ActionButton>
                  )}
                </div>
              </div>
              <pre className="mt-2 overflow-auto rounded bg-white p-2 font-mono text-[13px]" dir="ltr">
                {JSON.stringify(c.values, null, 2)}
              </pre>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

type MasterType = 'products' | 'zones' | 'packageTypes' | 'containerTypes' | 'exceptionDestinations';
type ProductChildType = 'grades' | 'suppliers' | 'sizes';

const PRODUCT_CHILD_SECTIONS: Array<{ type: ProductChildType; label: string; singular: string }> = [
  { type: 'grades', label: 'گریدها', singular: 'گرید' },
  { type: 'sizes', label: 'اندازه‌ها', singular: 'اندازه' },
];

export function WebMasterDataScreen({ onCreateBasket }: { onCreateBasket?: () => void } = {}) {
  const { api } = useAuth();
  const [tab, setTab] = useState<MasterType | 'harvestPeriods'>('products');
  const [items, setItems] = useState<any[]>([]);
  const [catalogs, setCatalogs] = useState<Record<'products' | ProductChildType, any[]>>({
    products: [], grades: [], suppliers: [], sizes: [],
  });
  const [drafts, setDrafts] = useState<Record<string, { code: string; name: string }>>({});
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState(`${new Date().getFullYear()}-01-01`);
  const [endDate, setEndDate] = useState(`${new Date().getFullYear()}-12-31`);
  const [zones, setZones] = useState<any[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editStatus, setEditStatus] = useState('ACTIVE');
  const [zoneKind, setZoneKind] = useState('OPERATIONAL');
  const [terminalOnly, setTerminalOnly] = useState(false);
  const [editTerminalOnly, setEditTerminalOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<{ type: string; item: any } | null>(null);
  const [pendingUnlink, setPendingUnlink] = useState<{ product: any; type: ProductChildType; item: any; singular: string } | null>(null);
  const [notice, setNotice] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === 'products') {
        const [products, grades, suppliers, sizes] = await Promise.all([
          api.allMasterData('products'), api.allMasterData('grades'),
          api.allMasterData('suppliers'), api.allMasterData('sizes'),
        ]);
        setCatalogs({ products: products.filter((x: any) => !x.deleted), grades: grades.filter((x: any) => !x.deleted), suppliers: suppliers.filter((x: any) => !x.deleted), sizes: sizes.filter((x: any) => !x.deleted) });
        setItems(products);
      } else if (tab === 'harvestPeriods') setItems((await api.harvestPeriods()).filter((x: any) => !x.deleted));
      else setItems((await api.allMasterData(tab)).filter((x: any) => !x.deleted));
      if (tab === 'exceptionDestinations') setZones(await api.allMasterData('zones'));
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setLoading(false);
    }
  }, [api, tab]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      // No code field anywhere: code is derived from the name automatically.
      const trimmed = name.trim();
      const autoCode = tab === 'containerTypes' && !code
        ? `BASKET_${Date.now()}`
        : (tab === 'exceptionDestinations' || tab === 'containerTypes') && code
        ? code
        : /^[A-Za-z0-9][A-Za-z0-9 ._-]*$/.test(trimmed)
          ? trimmed.toUpperCase().replace(/[ .]+/g, '_')
          : `${tab.slice(0, 3).toUpperCase()}-${Date.now()}`;
      if (tab === 'harvestPeriods') {
        await api.createHarvestPeriod({ code: autoCode, label: name, startDate, endDate });
      } else {
        await api.createMasterData(tab, {
          code: autoCode,
          name,
          status: 'ACTIVE',
          ...(tab === 'zones' ? { kind: zoneKind } : {}),
          ...(tab === 'products' ? { terminalOnly: terminalOnly || trimmed === 'خاک' } : {}),
        });
      }
      setCode('');
      setName('');
      setTerminalOnly(false);
      setNotice({ tone: 'success', text: tab === 'products' ? 'محصول جدید ثبت شد؛ حالا گرید، تأمین‌کننده و اندازه‌هایش را داخل کارت خودش بزنید.' : 'رکورد جدید ثبت شد.' });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const updateDestination = async (item: any, payload: any, successText: string) => {
    try {
      await api.updateMasterData('exceptionDestinations', item.id, payload);
      setEditingId(null);
      setNotice({ tone: 'success', text: successText });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    }
  };

  // Per-product children: grades / suppliers / sizes linked via productCodes.
  const draftKey = (productCode: string, type: ProductChildType) => `${productCode}:${type}`;
  const addChild = async (product: any, type: ProductChildType, singular: string) => {
    const draft = drafts[draftKey(product.code, type)] || { code: '', name: '' };
    if (!draft.name.trim()) return;
    // No code field: the name itself is the code when it is Latin, otherwise
    // a unique generated code is used.
    const name = draft.name.trim();
    let code = /^[A-Za-z0-9][A-Za-z0-9 ._-]*$/.test(name) ? name : `${type.slice(0, 3).toUpperCase()}-${Date.now()}`;
    if (catalogs[type].some((x) => x.code === code)) code = `${code}-${Date.now()}`;
    try {
      await api.createMasterData(type, {
        code, name, status: 'ACTIVE', productCodes: [product.code],
      });
      setDrafts((prev) => ({ ...prev, [draftKey(product.code, type)]: { code: '', name: '' } }));
      setNotice({ tone: 'success', text: `${singular} برای محصول ${product.name || product.code} ثبت شد.` });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    }
  };

  const unlinkChild = (product: any, type: ProductChildType, item: any, singular: string) => {
    setPendingUnlink({ product, type, item, singular });
  };
  const executeUnlinkChild = async () => {
    if (!pendingUnlink) return;
    const { product, type, item, singular } = pendingUnlink;
    const remaining = (item.productCodes || []).filter((c: string) => c !== product.code);
    setBusy(true);
    try {
      await api.updateMasterData(type, item.id, {
        productCodes: remaining,
        // No product left: deactivate so it disappears everywhere instead of
        // becoming available for all products again.
        ...(remaining.length ? {} : { status: 'INACTIVE' }),
      });
      setPendingUnlink(null);
      setNotice({ tone: 'success', text: remaining.length
        ? `${singular} ${item.name || item.code} از محصول ${product.name || product.code} جدا شد.`
        : `${singular} ${item.name || item.code} حذف شد.` });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };


  const startEdit = (key: string, item: any) => {
    setEditingId(key);
    setEditName(item.name || item.label || '');
    setEditStatus(item.status || 'ACTIVE');
    setEditTerminalOnly(Boolean(item.terminalOnly) || String(item.name || '').trim() === 'خاک');
  };
  const saveEdit = async (type: string, item: any) => {
    try {
      if (type === 'harvestPeriods') await api.updateHarvestPeriod(item.id, { label: editName.trim(), status: editStatus });
      else await api.updateMasterData(type as any, item.id, {
        name: editName.trim(),
        status: editStatus,
        ...(type === 'products' ? { terminalOnly: editTerminalOnly } : {}),
      });
      setEditingId(null);
      setNotice({ tone: 'success', text: 'ویرایش ذخیره شد.' });
      await load();
    } catch (err) { setNotice({ tone: 'error', text: translateOperationalError(err) }); }
  };
  const deleteItem = (type: string, item: any) => {
    setPendingDelete({ type, item });
  };
  const executeDeleteItem = async () => {
    if (!pendingDelete) return;
    setBusy(true);
    try {
      if (pendingDelete.type === 'harvestPeriods') await api.deleteHarvestPeriod(pendingDelete.item.id);
      else await api.deleteMasterData(pendingDelete.type as any, pendingDelete.item.id);
      setPendingDelete(null);
      setNotice({ tone: 'success', text: 'حذف شد.' });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };
  const editControls = (type: string, item: any, allowDelete = true) => editingId === `${type}:${item.id}` ? (
    <div className="flex w-full flex-wrap items-center gap-1.5">
      <input value={editName} onChange={(e) => setEditName(e.target.value)} aria-label="نام" className="h-10 min-w-[110px] flex-1 rounded-lg border border-[#cbd9d3] bg-white px-2 text-[14px]" />
      <select value={editStatus} onChange={(e) => setEditStatus(e.target.value)} aria-label="وضعیت" className="h-10 rounded-lg border border-[#cbd9d3] bg-white px-2 text-[14px]">
        <option value="ACTIVE">فعال</option>
        <option value="INACTIVE">غیرفعال</option>
      </select>
      {type === 'products' && (
        <label className="flex h-10 items-center gap-1.5 rounded-lg border border-[#cbd9d3] bg-white px-2.5 text-[13px] font-bold text-[#17342d]">
          <input type="checkbox" checked={editTerminalOnly} onChange={(e) => setEditTerminalOnly(e.target.checked)} />
          فقط ترمینال
        </label>
      )}
      <button type="button" disabled={busy || !editName.trim()} onClick={() => saveEdit(type, item)} className="h-10 rounded-lg bg-[#176b50] px-3 font-bold text-white disabled:opacity-50">ذخیره</button>
      <button type="button" onClick={() => setEditingId(null)} className="h-10 rounded-lg border border-[#cbd9d3] bg-white px-3 font-bold">انصراف</button>
    </div>
  ) : (
    <>
      <button type="button" disabled={busy} onClick={() => startEdit(`${type}:${item.id}`, item)} className="h-10 rounded-lg border border-[#cbd9d3] bg-white px-3 font-bold disabled:opacity-50">ویرایش</button>
      {allowDelete && (
        <button type="button" disabled={busy} aria-label={`حذف ${item.name || item.label || item.code}`} title="حذف" onClick={() => deleteItem(type, item)} className={type === 'containerTypes' ? 'flex h-10 items-center gap-1 rounded-lg border border-[#f1c9c5] px-3 font-bold text-[#c0392b] disabled:opacity-50' : 'grid h-10 w-9 place-items-center text-[#c0392b] disabled:opacity-50'}><TrashIcon size={15} />{type === 'containerTypes' && 'حذف'}</button>
      )}
    </>
  );

  const availableZones = zones.filter(
    (z) => z.status === 'ACTIVE' && !items.some((x) => x.code === z.code),
  );
  const availableContainerTypes = [
    { code: 'BASKET', name: 'سبد' },
    { code: 'CRATE', name: 'جعبه' },
    { code: 'TRAY', name: 'سینی' },
    { code: 'SINGLE_USE', name: 'یک‌بارمصرف' },
  ].filter((candidate) => !items.some((item) => item.code === candidate.code));

  const tabs: Array<{ id: MasterType | 'harvestPeriods'; label: string }> = [
    { id: 'products', label: 'محصولات' },
    { id: 'zones', label: 'زون‌ها' },
    { id: 'packageTypes', label: 'بسته‌ها' },
    { id: 'containerTypes', label: 'نوع سبدها و ظروف' },
    { id: 'exceptionDestinations', label: 'مقصدهای استثنا' },
    { id: 'harvestPeriods', label: 'فصل برداشت' },
  ];

  return (
    <div className="space-y-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      {loading && <div aria-busy="true" className="rounded-xl border border-[#d8e4df] bg-[#f8fbf9] px-4 py-2.5 text-[13px] font-bold text-[#4d5f58]">در حال بارگذاری داده‌های پایه...</div>}
      <div className="flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => { setTab(t.id); setCode(''); setName(''); }}
            className={`rounded-full px-3 py-1.5 text-[14px] font-bold ${
              tab === t.id ? 'bg-[#176b50] text-white' : 'bg-[#e8efec] text-[#425b52]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'containerTypes' && <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-[#4d5f58]">برای افزودن مدل سبد، نام آن را در فرم زیر وارد کنید. «ساخت سبد جدید» یک سبد فیزیکی از مدل‌های ثبت‌شده می‌سازد.</p>
        <button type="button" onClick={onCreateBasket} className="h-11 rounded-xl bg-[#176b50] px-4 font-bold text-white">＋ ساخت سبد جدید</button>
      </div>}
      <ConfirmModal
        open={Boolean(pendingDelete)}
        title="تأیید حذف"
        message={`آیا «${pendingDelete?.item?.name || pendingDelete?.item?.label || pendingDelete?.item?.code || ''}» حذف شود؟`}
        confirmLabel="حذف"
        busy={busy}
        onCancel={() => setPendingDelete(null)}
        onConfirm={executeDeleteItem}
      />
      <ConfirmModal
        open={Boolean(pendingUnlink)}
        title="تأیید حذف از محصول"
        message={`آیا ${pendingUnlink?.singular || ''} «${pendingUnlink?.item?.name || pendingUnlink?.item?.code || ''}» از محصول ${pendingUnlink?.product?.name || pendingUnlink?.product?.code || ''} جدا شود؟`}
        confirmLabel="حذف"
        busy={busy}
        onCancel={() => setPendingUnlink(null)}
        onConfirm={executeUnlinkChild}
      />
      <Card className="p-5">
        <h2 className="mb-3 text-[17px] font-extrabold text-[#17342d]">{tab === 'products' ? 'افزودن محصول جدید' : tab === 'containerTypes' ? 'افزودن مدل سبد' : 'افزودن مورد جدید'}</h2>
        {tab === 'products' && (
          <p className="mb-3 text-[14px] text-[#4d5f58]">گرید، تأمین‌کننده و اندازهٔ هر محصول داخل کارت همان محصول زده می‌شود.</p>
        )}
        <form onSubmit={handleCreate} className="flex flex-wrap gap-2">
          {tab === 'exceptionDestinations' ? (
            <select aria-label="انتخاب زون مقصد" value={code} onChange={(e) => setCode(e.target.value)} required className="h-11 rounded-xl border border-[#cbd9d3] bg-white px-3 text-[14px]">
              <option value="">انتخاب زون مقصد</option>
              {availableZones.map((z) => (
                <option key={z.id} value={z.code}>{z.name && z.name !== z.code ? `${z.name} (${z.code})` : z.code}</option>
              ))}
            </select>
          ) : null}
          {tab === 'containerTypes' && availableContainerTypes.length > 0 && (
            <select value={code} onChange={(e) => { const selected = availableContainerTypes.find((item) => item.code === e.target.value); setCode(e.target.value); setName(selected?.name || ''); }} aria-label="نوع حذف‌شده" className="h-11 rounded-xl border border-[#cbd9d3] bg-white px-3 text-[14px]">
              <option value="">مدل سبد جدید</option>
              {availableContainerTypes.map((item) => <option key={item.code} value={item.code}>{item.name} ({item.code})</option>)}
            </select>
          )}
          {tab === 'zones' && (
            <select value={zoneKind} onChange={(e) => setZoneKind(e.target.value)} aria-label="نوع" className="h-11 rounded-xl border border-[#cbd9d3] bg-white px-3 text-[14px]">
              <option value="OPERATIONAL">زون عملیاتی</option>
              <option value="LOCATION">لوکیشن</option>
            </select>
          )}
          <input aria-label="نام یا عنوان مورد جدید" value={name} onChange={(e) => setName(e.target.value)} required placeholder="نام / عنوان" className="h-11 min-w-[180px] flex-1 rounded-xl border border-[#cbd9d3] px-3 text-[14px]" />
          {tab === 'products' && (
            <label className="flex h-11 items-center gap-2 rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-[13px] font-bold text-[#17342d]">
              <input
                type="checkbox"
                checked={terminalOnly || name.trim() === 'خاک'}
                disabled={name.trim() === 'خاک'}
                onChange={(e) => setTerminalOnly(e.target.checked)}
              />
              فقط در ترمینال (عدم نمایش در ارسال‌کننده)
            </label>
          )}
          {tab === 'harvestPeriods' && (
            <>
              <input type="date" aria-label="تاریخ شروع فصل برداشت" value={startDate} onChange={(e) => setStartDate(e.target.value)} dir="ltr" className="h-11 rounded-xl border border-[#cbd9d3] px-3 text-[14px]" />
              <input type="date" aria-label="تاریخ پایان فصل برداشت" value={endDate} onChange={(e) => setEndDate(e.target.value)} dir="ltr" className="h-11 rounded-xl border border-[#cbd9d3] px-3 text-[14px]" />
            </>
          )}
          <ActionButton type="submit">＋ ثبت</ActionButton>
        </form>
      </Card>

      {tab === 'products' ? (
        <div className="space-y-4">
          {catalogs.products.map((product) => (
            <Card key={product.id} className="p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[17px] font-extrabold text-[#17342d]">
                  {product.name || product.code} <span className="font-mono text-[13px] font-bold text-[#4d5f58]" dir="ltr">({product.code})</span>
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  {editControls('products', product)}
                  {(product.terminalOnly || String(product.name || '').trim() === 'خاک') && (
                    <StatusBadge text="فقط ترمینال" tone="warn" />
                  )}
                  <StatusBadge text={statusLabel(product.status)} tone={product.status === 'ACTIVE' ? 'good' : 'neutral'} />
                </div>
              </div>
              <div className="grid gap-3 lg:grid-cols-2">
                {PRODUCT_CHILD_SECTIONS.map(({ type, label, singular }) => {
                  const linked = catalogs[type].filter(
                    (x) => x.status === 'ACTIVE' && (x.productCodes || []).includes(product.code),
                  );
                  const draft = drafts[draftKey(product.code, type)] || { code: '', name: '' };
                  const isSize = type === 'sizes';
                  const theme = isSize
                    ? {
                        section: 'border-[#e4d5ad] bg-[#fffcf4]',
                        title: 'text-[#6e3d06]',
                        pill: 'bg-[#fff1cf] text-[#8a4b08]',
                        hint: 'ابعاد / سایز',
                        row: 'border border-[#eee2c4] bg-white',
                        btn: 'bg-[#8a4b08] hover:bg-[#733e06]',
                      }
                    : {
                        section: 'border-[#b7dcd0] bg-[#f4faf7]',
                        title: 'text-[#124536]',
                        pill: 'bg-[#dff3e9] text-[#0e6242]',
                        hint: 'کیفیت محصول',
                        row: 'border border-[#dceee7] bg-white',
                        btn: 'bg-[#176b50] hover:bg-[#125640]',
                      };
                  return (
                    <section key={type} className={`rounded-xl border p-3.5 ${theme.section}`}>
                      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <h4 className={`text-[15px] font-extrabold ${theme.title}`}>{label}</h4>
                          <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${theme.pill}`}>{theme.hint}</span>
                        </div>
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${theme.pill}`}>
                          {linked.length.toLocaleString('en-US')} مورد
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {linked.map((item) => {
                          const displayName = item.name || cleanMasterLabel(item.code);
                          return (
                          <div key={item.id} className={`flex flex-wrap items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[14px] ${theme.row}`}>
                            <div className="flex min-w-0 items-center gap-2 break-all">
                              <span className={`shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-extrabold ${theme.pill}`}>
                                {singular}
                              </span>
                              <b className="text-[#17342d]">{displayName}</b>
                            </div>
                            <div className={`flex max-w-full flex-wrap items-center gap-1.5 ${editingId === `${type}:${item.id}` ? 'w-full' : ''}`}>
                              {editControls(type, item, false)}
                              {editingId !== `${type}:${item.id}` && (
                                <button
                                  type="button"
                                  aria-label={`حذف ${singular} ${displayName} از ${product.name || product.code}`}
                                  title="جدا کردن از این محصول"
                                  onClick={() => unlinkChild(product, type, item, singular)}
                                  className="grid h-10 w-9 shrink-0 place-items-center text-[#c0392b]"
                                >
                                  <TrashIcon size={15} />
                                </button>
                              )}
                            </div>
                          </div>
                          );
                        })}
                        {linked.length === 0 && (
                          <p className="text-[13px] text-[#4d5f58]">{singular}ی برای این محصول ثبت نشده است.</p>
                        )}
                      </div>
                      <form
                        className="mt-2.5 flex flex-wrap gap-1.5"
                        onSubmit={(e) => { e.preventDefault(); addChild(product, type, singular); }}
                      >
                        <input
                          value={draft.name}
                          onChange={(e) => setDrafts((prev) => ({ ...prev, [draftKey(product.code, type)]: { ...draft, name: e.target.value } }))}
                          placeholder={`نام ${singular}`}
                          aria-label={`نام ${singular} جدید برای ${product.name || product.code}`}
                          className="h-10 min-w-[110px] flex-1 rounded-lg border border-[#cbd9d3] bg-white px-2.5 text-[14px]"
                        />
                        <button type="submit" disabled={!draft.name.trim()} className={`h-10 rounded-lg px-3.5 text-[14px] font-bold text-white disabled:opacity-40 ${theme.btn}`}>
                          ＋ افزودن {singular}
                        </button>
                      </form>
                    </section>
                  );
                })}
              </div>
            </Card>
          ))}
          {catalogs.products.length === 0 && (
            <Card className="p-5 text-[14px] text-[#4e6059]">هنوز محصولی ثبت نشده است؛ اول محصول را از بالا اضافه کنید.</Card>
          )}
        </div>
      ) : (
      <Card className="p-5">
        <div className="space-y-2">
          {(tab === 'zones'
            ? [
                { title: 'زون‌های عملیاتی', list: items.filter((x) => x.kind ? x.kind === 'OPERATIONAL' : ['RECEIVING', 'SORTING', 'WASHING', 'SLICING', 'PROCESSING', 'PACKAGING', 'QC'].includes(x.code)) },
                { title: 'لوکیشن‌ها', list: items.filter((x) => x.kind ? x.kind === 'LOCATION' : !['RECEIVING', 'SORTING', 'WASHING', 'SLICING', 'PROCESSING', 'PACKAGING', 'QC'].includes(x.code)) },
              ]
            : [{ title: '', list: items }]
          ).map((group) => (
            <div key={group.title || 'all'} className="space-y-2">
              {group.title && <h4 className="pt-2 text-[15px] font-extrabold text-[#17342d]">{group.title}</h4>}
              {group.list.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce6e1] bg-[#fbfdfc] px-3 py-2 text-[14px]">
              <div>
                <b className="font-mono">{item.code}</b> · {item.name || item.label}
              </div>
              <div className="flex items-center gap-2">
                {editControls(tab, item)}
                <StatusBadge text={statusLabel(item.status)} tone={item.status === 'ACTIVE' ? 'good' : 'neutral'} />
              </div>
            </div>
              ))}
            </div>
          ))}
        </div>
      </Card>
      )}
    </div>
  );
}

const SENDER_ORIGINS = [
  { code: 'TH', name: 'تهران' },
  { code: 'AL', name: 'البرز' },
  { code: 'MZ', name: 'مازندران' },
  { code: 'GL', name: 'گیلان' },
  { code: 'GS', name: 'گلستان' },
  { code: 'SM', name: 'سمنان' },
  { code: 'KR', name: 'خراسان رضوی' },
  { code: 'KN', name: 'خراسان شمالی' },
  { code: 'KJ', name: 'خراسان جنوبی' },
  { code: 'QM', name: 'قم' },
  { code: 'QZ', name: 'قزوین' },
  { code: 'MK', name: 'مرکزی' },
  { code: 'ES', name: 'اصفهان' },
  { code: 'YZ', name: 'یزد' },
  { code: 'KM', name: 'کرمان' },
  { code: 'FR', name: 'فارس' },
  { code: 'BS', name: 'بوشهر' },
  { code: 'HR', name: 'هرمزگان' },
  { code: 'SB', name: 'سیستان و بلوچستان' },
  { code: 'KH', name: 'خوزستان' },
  { code: 'LR', name: 'لرستان' },
  { code: 'IL', name: 'ایلام' },
  { code: 'KS', name: 'کرمانشاه' },
  { code: 'KD', name: 'کردستان' },
  { code: 'HM', name: 'همدان' },
  { code: 'ZN', name: 'زنجان' },
  { code: 'AR', name: 'اردبیل' },
  { code: 'AS', name: 'آذربایجان شرقی' },
  { code: 'AG', name: 'آذربایجان غربی' },
  { code: 'CH', name: 'چهارمحال و بختیاری' },
  { code: 'KB', name: 'کهگیلویه و بویراحمد' },
];

export function WebUsersScreen() {
  const { api } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [selectedRole, setSelectedRole] = useState('');
  const [search, setSearch] = useState('');
  const [issuedBadges, setIssuedBadges] = useState<Record<string, string>>({});
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [editDisplayName, setEditDisplayName] = useState('');
  const [editSupplier, setEditSupplier] = useState('');
  const [editStatus, setEditStatus] = useState<'ACTIVE' | 'DISABLED'>('ACTIVE');
  const [resetPwd, setResetPwd] = useState('');
  const [qrUser, setQrUser] = useState<{ user: any; badgeCode: string } | null>(null);
  const [credentialBanner, setCredentialBanner] = useState('');
  const [notice, setNotice] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [newUsername, setNewUsername] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRoles, setNewRoles] = useState<string[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [newSupplier, setNewSupplier] = useState('');
  const [newOrigin, setNewOrigin] = useState('');
  const [editOrigin, setEditOrigin] = useState('');
  const [usersTab, setUsersTab] = useState<'users' | 'suppliers'>('users');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [u, r, sup] = await Promise.all([api.users(), api.roles(), api.masterData('suppliers').catch(() => [])]);
      setSuppliers(sup);
      setUsers(u);
      setRoles(r);
      setSelectedRole((prev) => prev || r[0]?.code || '');
      setEditingUser((prev: any) => (prev ? u.find((x: any) => x.id === prev.id) || null : null));
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  const filteredUsers = users.filter((u) => (usersTab === 'suppliers' ? Boolean(u.supplierCode) : !u.supplierCode)).filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [u.username, u.name, ...(u.roles || [])].some((v) => String(v || '').toLowerCase().includes(q));
  });

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNotice(null);
    try {
      const created = await api.createUser({
        username: newUsername.trim(),
        password: newPassword,
        roles: newRoles,
        supplierCode: newSupplier || undefined,
        originCode: usersTab === 'suppliers' ? (newOrigin || undefined) : undefined,
        displayName: newDisplayName.trim() || undefined,
      });
      setCreateOpen(false);
      setNewUsername('');
      setNewDisplayName('');
      setNewPassword('');
      setNotice({ tone: 'success', text: `کاربر ${created?.username || newUsername.trim()} ساخته شد.` });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  const handleIssueAndShowQr = async (u: any) => {
    setBusy(true);
    try {
      const res = await api.issueBadge(u.id);
      const code = res.badgeCode || '';
      if (code) {
        setIssuedBadges((prev) => ({ ...prev, [u.id]: code }));
        setQrUser({ user: u, badgeCode: code });
      }
      setCredentialBanner(`کد کارت ${u.username}: ${code || JSON.stringify(res)}`);
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4" dir="rtl">
      <div>
        <h2 className="mb-1 text-[22px] font-bold text-[#18302a]">کاربران</h2>
        <p className="text-[14px] text-[#4d5f58]">مدیریت کاربران، نقش‌ها و کارت QR ورود اپراتور</p>
      </div>

      <div className="flex gap-2">
        <button type="button" onClick={() => setUsersTab('users')} className={`h-11 rounded-lg px-5 text-[14px] font-bold ${usersTab === 'users' ? 'bg-[#176b50] text-white' : 'border border-[#cbd9d3] bg-white text-[#18302a]'}`}>کاربران</button>
        <button type="button" onClick={() => setUsersTab('suppliers')} className={`h-11 rounded-lg px-5 text-[14px] font-bold ${usersTab === 'suppliers' ? 'bg-[#176b50] text-white' : 'border border-[#cbd9d3] bg-white text-[#18302a]'}`}>تأمین‌کنندگان</button>
      </div>
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      {loading && !users.length && (
        <div aria-busy="true" className="rounded-xl border border-[#d8e4df] bg-[#f8fbf9] px-4 py-2.5 text-[13px] font-bold text-[#4d5f58]">
          در حال دریافت فهرست کاربران...
        </div>
      )}
      {credentialBanner && <NoticeBanner tone="success" inline>{credentialBanner}</NoticeBanner>}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <input
          aria-label="جستجوی کاربر"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="جستجو..."
          dir="rtl"
          className="h-11 w-full max-w-[260px] rounded-lg border border-[#d8e4df] bg-white px-3 text-[14px] focus:border-[#176b50]"
        />
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="min-h-[44px] rounded-lg bg-[#176b50] px-4 py-2 text-[14px] font-bold text-white hover:bg-[#14573f]"
        >
          {usersTab === 'suppliers' ? '+ تأمین‌کننده جدید' : '+ کاربر جدید'}
        </button>
      </div>

      {filteredUsers.length === 0 ? (
        <div className="rounded-2xl border border-[#d8e4df] bg-white p-10 text-center text-[#4d5f58]">
          کاربری یافت نشد.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredUsers.map((u) => {
            const knownBadge = issuedBadges[u.id] || u.badgeCode || '';
            const isActive = u.status ? u.status === 'ACTIVE' : u.active !== false;
            const roleText = (u.roles || []).map((r: string) => roleLabel(r)).join('، ') || 'بدون نقش';
            return (
              <article key={u.id} className="flex flex-col justify-between rounded-2xl border border-[#d8e4df] bg-white p-4 shadow-sm">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-[13px] font-bold ${
                        isActive ? 'bg-[#dff3e9] text-[#0e6242]' : 'bg-[#e8efec] text-[#4d5f58]'
                      }`}
                    >
                      {isActive ? 'فعال' : 'غیرفعال'}
                    </span>
                    {usersTab === 'users' && (<button
                      type="button"
                      aria-label={`مشاهده QR ورود ${u.name || u.username}`}
                      onClick={() => setQrUser({ user: u, badgeCode: knownBadge })}
                      title="مشاهده QR ورود"
                      className="grid h-[46px] w-[46px] place-items-center rounded-md border border-[#d8e4df] bg-white p-1 hover:border-[#176b50]"
                    >
                      {knownBadge ? (
                        <QrCodeImage value={knownBadge} size={36} />
                      ) : (
                        <span className="text-[14px] font-bold text-[#176b50]">⌗ QR</span>
                      )}
                    </button>)}
                  </div>

                  <b className="mt-4 block text-[18px] text-[#18302a]">{u.name || u.username}</b>
                  <small className="mt-1 block text-[14px] text-[#4d5f58]">
                    {roleText} · <span className="font-mono" dir="ltr">{u.username}</span>
                  </small>
                  <small className="mt-1 block text-[13px] text-[#4d5f58]">
                    آخرین بروزرسانی: {u.updatedAt ? dtTehran(u.updatedAt) : 'ثبت‌نشده'}
                  </small>
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingUser(u);
                      setEditDisplayName(u.displayName || u.name || '');
                      setEditSupplier(u.supplierCode || '');
                      setEditOrigin(suppliers.find((x: any) => x.code === u.supplierCode || x.name === u.supplierCode)?.region || '');
                      setEditStatus(u.status === 'DISABLED' ? 'DISABLED' : 'ACTIVE');
                      setResetPwd('');
                    }}
                    className="min-h-[40px] flex-1 rounded-lg border border-[#176b50] bg-white px-3 py-1.5 text-[14px] font-bold text-[#176b50] hover:bg-[#f4faf7]"
                  >
                    ویرایش
                  </button>
                  {usersTab === 'users' && (<button
                    type="button"
                    onClick={() => setQrUser({ user: u, badgeCode: knownBadge })}
                    className="min-h-[40px] flex-1 rounded-lg bg-[#176b50] px-3 py-1.5 text-[14px] font-bold text-white hover:bg-[#14573f]"
                  >
                    QR ورود
                  </button>)}
                  {usersTab === 'users' && knownBadge && (
                    <button
                      type="button"
                      onClick={() => downloadQrPdf(knownBadge, u.username, { kind: 'user', label: u.username })}
                      className="min-h-[40px] flex-1 rounded-lg border border-[#176b50] bg-white px-3 py-1.5 text-[14px] font-bold text-[#176b50]"
                    >
                      چاپ PDF
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ModalDialog open={createOpen} title="کاربر جدید" onClose={() => setCreateOpen(false)} maxWidthClass="max-w-[420px]">
        <form onSubmit={handleCreateUser} className="space-y-3 text-[14px]">
          <label className="block font-bold text-[#425b52]">
            نام و نام خانوادگی
            <input
              value={newDisplayName}
              onChange={(e) => setNewDisplayName(e.target.value)}
              placeholder="مثل علی رضایی"
              className="mt-1 h-12 w-full rounded-xl border border-[#cbd9d3] px-3 outline-none focus:border-[#176b50]"
            />
          </label>
          <label className="block font-bold text-[#425b52]">
            نام کاربری
            <input
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              required
              minLength={3}
              dir="ltr"
              className="mt-1 h-12 w-full rounded-xl border border-[#cbd9d3] px-3 text-left outline-none focus:border-[#176b50]"
            />
          </label>
          <label className="block font-bold text-[#425b52]">
            رمز عبور (حداقل 8 حرف)
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={8}
              dir="ltr"
              className="mt-1 h-12 w-full rounded-xl border border-[#cbd9d3] px-3 text-left outline-none focus:border-[#176b50]"
            />
          </label>
          {usersTab === 'suppliers' && (<label className="block font-bold text-[#425b52]">
            تأمین‌کننده
<input value={newSupplier} onChange={(e) => setNewSupplier(e.target.value)} placeholder="نام تأمین‌کننده" className="mt-1 h-12 w-full rounded-xl border border-[#cbd9d3] bg-white px-3 outline-none focus:border-[#176b50]" />
          </label>)}
          {usersTab === 'suppliers' && (<label className="block font-bold text-[#425b52]">
            محل ارسال
            <select value={newOrigin} onChange={(e) => setNewOrigin(e.target.value)} required className="mt-1 h-12 w-full rounded-xl border border-[#cbd9d3] bg-white px-3 outline-none focus:border-[#176b50]" aria-label="محل ارسال">
              <option value="">انتخاب استان محل ارسال</option>
              {SENDER_ORIGINS.map((o) => (<option key={o.code} value={o.code}>{o.name}</option>))}
            </select>
          </label>)}
          {usersTab === 'users' && (<div className="font-bold text-[#425b52]">
            دسترسی بخش‌ها (چندتایی)
            <div className="mt-1 flex flex-wrap gap-2">
              {roles.map((r: any) => (
                <button key={r.code} type="button" onClick={() => setNewRoles((prev) => prev.includes(r.code) ? prev.filter((x) => x !== r.code) : [...prev, r.code])} className={`h-11 rounded-full border px-3 text-[13px] font-bold ${newRoles.includes(r.code) ? 'border-[#176b50] bg-[#176b50] text-white' : 'border-[#cbd9d3] bg-white text-[#425b52]'}`}>{roleLabel(r.code)}</button>
              ))}
            </div>
          </div>)}
          <ActionButton type="submit" disabled={busy} fullWidth>
            {busy ? 'در حال ساخت...' : 'ساخت کاربر'}
          </ActionButton>
        </form>
      </ModalDialog>

      <ModalDialog
        open={Boolean(editingUser)}
        title={
          editingUser
            ? `${editingUser.supplierCode || usersTab === 'suppliers' ? 'ویرایش تأمین‌کننده' : 'ویرایش کاربر'} · ${editingUser.name || editingUser.username}`
            : 'ویرایش کاربر'
        }
        onClose={() => setEditingUser(null)}
        maxWidthClass="max-w-[640px]"
      >
        {editingUser && (() => {
          const isSupplierEditing = Boolean(editingUser.supplierCode || usersTab === 'suppliers');
          return (
          <div className="space-y-4 text-[14px]">
            {!isSupplierEditing && (
              <NoticeBanner tone="info" inline>
                مدیریت نقش‌ها، کارت ورود، PIN و بازنشانی رمز عبور در این بخش انجام می‌شود.
              </NoticeBanner>
            )}

            {isSupplierEditing ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!editSupplier.trim()) return;
                  setBusy(true);
                  try {
                    await api.updateUser(editingUser.id, {
                      displayName: editDisplayName.trim(),
                      supplierCode: editSupplier.trim(),
                      originCode: editOrigin || undefined,
                      status: editStatus,
                    });
                    setNotice({ tone: 'success', text: `اطلاعات تأمین‌کننده ${editingUser.username} ذخیره شد.` });
                    await load();
                  } catch (err) {
                    setNotice({ tone: 'error', text: translateOperationalError(err) });
                  } finally {
                    setBusy(false);
                  }
                }}
                className="space-y-3 rounded-xl border border-[#e3ece8] bg-[#fbfdfc] p-3.5"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block font-bold text-[#425b52]">
                    نام و نام خانوادگی
                    <input
                      value={editDisplayName}
                      onChange={(e) => setEditDisplayName(e.target.value)}
                      placeholder="نام تأمین‌کننده"
                      className="mt-1 h-11 w-full rounded-lg border border-[#cbd9d3] bg-white px-3 text-[14px] outline-none focus:border-[#176b50]"
                    />
                  </label>
                  <label className="block font-bold text-[#425b52]">
                    تأمین‌کننده
                    <input
                      value={editSupplier}
                      onChange={(e) => setEditSupplier(e.target.value)}
                      required
                      placeholder="نام یا کد تأمین‌کننده"
                      className="mt-1 h-11 w-full rounded-lg border border-[#cbd9d3] bg-white px-3 text-[14px] outline-none focus:border-[#176b50]"
                    />
                  </label>
                  <label className="block font-bold text-[#425b52]">
                    محل ارسال
                    <select value={editOrigin} onChange={(e) => setEditOrigin(e.target.value)} className="mt-1 h-11 w-full rounded-lg border border-[#cbd9d3] bg-white px-3 text-[14px] outline-none focus:border-[#176b50]" aria-label="محل ارسال">
                      <option value="">انتخاب استان محل ارسال</option>
                      {SENDER_ORIGINS.map((o) => (<option key={o.code} value={o.code}>{o.name}</option>))}
                    </select>
                  </label>
                  <label className="block font-bold text-[#425b52]">
                    وضعیت
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value === 'DISABLED' ? 'DISABLED' : 'ACTIVE')}
                      className="mt-1 h-11 w-full rounded-lg border border-[#cbd9d3] bg-white px-3 text-[14px] outline-none focus:border-[#176b50]"
                    >
                      <option value="ACTIVE">فعال</option>
                      <option value="DISABLED">غیرفعال</option>
                    </select>
                  </label>
                  <div>
                    <span className="block font-bold text-[#425b52]">نام کاربری</span>
                    <b className="mt-1 flex h-11 items-center justify-end rounded-lg border border-[#e3ece8] bg-[#f4f7f5] px-3 font-mono text-[14px] text-[#425b52]" dir="ltr">
                      {editingUser.username}
                    </b>
                  </div>
                </div>
                <div className="flex justify-end">
                  <ActionButton type="submit" disabled={busy || !editSupplier.trim()}>
                    {busy ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                  </ActionButton>
                </div>
              </form>
            ) : (
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#e3ece8] bg-[#fbfdfc] p-3">
                <div>
                  <span className="text-[13px] text-[#4e6059]">نام و نام خانوادگی</span>
                  <b className="mt-0.5 block text-[15px] text-[#18302a]">{editingUser.name || editingUser.username}</b>
                </div>
                <div>
                  <span className="text-[13px] text-[#4e6059]">نام کاربری</span>
                  <b className="mt-0.5 block text-right font-mono text-[15px] text-[#18302a]" dir="ltr">{editingUser.username}</b>
                </div>
              </div>
            )}

            {!isSupplierEditing && (
            <div className="rounded-xl border border-[#e3ece8] p-3.5">
              <b className="block text-[15px] text-[#18302a]">نقش‌های کاربر</b>
              <div className="mt-2 flex flex-wrap gap-2">
                {(editingUser.roles || []).length === 0 ? (
                  <span className="text-[#4d5f58]">نقشی اختصاص نیافته است.</span>
                ) : (
                  (editingUser.roles || []).map((r: string) => (
                    <span key={r} className="inline-flex items-center gap-1 rounded-full bg-[#dff3e9] pr-3 pl-1 py-0.5 text-[13px] font-bold text-[#0e6242]">
                      {roleLabel(r)}
                      <button
                        type="button"
                        disabled={busy}
                        aria-label={`حذف نقش ${roleLabel(r)}`}
                        title="حذف نقش"
                        onClick={async () => {
                          setBusy(true);
                          try {
                            await api.revokeUserRole(editingUser.id, r);
                            setNotice({ tone: 'success', text: `نقش ${roleLabel(r)} لغو شد.` });
                            await load();
                          } catch (err) {
                            setNotice({ tone: 'error', text: translateOperationalError(err) });
                          } finally {
                            setBusy(false);
                          }
                        }}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#a62b2b] hover:bg-[#fbe8e8] sm:h-9 sm:w-9"
                      >
                        <TrashIcon size={14} />
                      </button>
                    </span>
                  ))
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <select
                  aria-label="انتخاب نقش برای افزودن"
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="h-11 min-w-[180px] flex-1 rounded-lg border border-[#cbd9d3] bg-white px-3 text-[14px]"
                >
                  {roles.map((r) => (
                    <option key={r.code} value={r.code}>
                      {roleLabel(r.code)} ({r.code})
                    </option>
                  ))}
                </select>
                <ActionButton
                  disabled={busy || !selectedRole}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      await api.assignUserRole(editingUser.id, selectedRole);
                      setNotice({ tone: 'success', text: `نقش ${roleLabel(selectedRole)} اضافه شد.` });
                      await load();
                    } catch (err) {
                      setNotice({ tone: 'error', text: translateOperationalError(err) });
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  + افزودن نقش
                </ActionButton>
              </div>
            </div>
            )}

            <div className="rounded-xl border border-[#e3ece8] p-3.5 space-y-3">
              <b className="block text-[15px] text-[#18302a]">
                {isSupplierEditing ? 'تغییر رمز عبور' : 'اعتبارنامه ورود و ترمینال'}
              </b>
              {!isSupplierEditing && (
              <div className="flex flex-wrap gap-2">
                <ActionButton secondary disabled={busy} onClick={() => handleIssueAndShowQr(editingUser)}>
                  صدور کارت QR جدید
                </ActionButton>
                <ActionButton
                  secondary
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const res = await api.issuePin(editingUser.id);
                      setCredentialBanner(`PIN جدید برای ${editingUser.username}: ${res.pin || JSON.stringify(res)}`);
                    } catch (err) {
                      setNotice({ tone: 'error', text: translateOperationalError(err) });
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  بازنشانی PIN
                </ActionButton>
              </div>
              )}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!resetPwd.trim()) return;
                  setBusy(true);
                  try {
                    await api.resetUserPassword(editingUser.id, resetPwd);
                    setResetPwd('');
                    setNotice({ tone: 'success', text: `رمز عبور ${editingUser.username} بازنشانی شد.` });
                  } catch (err) {
                    setNotice({ tone: 'error', text: translateOperationalError(err) });
                  } finally {
                    setBusy(false);
                  }
                }}
                className="flex gap-2"
              >
                <input
                  type="password"
                  minLength={8}
                  aria-label="رمز عبور جدید کاربر"
                  value={resetPwd}
                  onChange={(e) => setResetPwd(e.target.value)}
                  placeholder="رمز عبور جدید (حداقل 8 کاراکتر)"
                  dir="ltr"
                  className="h-11 flex-1 rounded-lg border border-[#cbd9d3] px-3 text-[14px]"
                />
                <ActionButton type="submit" disabled={busy || resetPwd.length < 8}>
                  بازنشانی رمز
                </ActionButton>
              </form>
            </div>
          </div>
          );
        })()}
      </ModalDialog>

      <ModalDialog
        open={Boolean(qrUser)}
        title="کارت ورود اپراتور"
        onClose={() => setQrUser(null)}
        maxWidthClass="max-w-[420px]"
      >
        {qrUser && (
          <div className="space-y-4">
            {qrUser.badgeCode ? (
              <>
                <OperatorQrCard
                  name={qrUser.user.name || qrUser.user.username}
                  username={qrUser.user.username}
                  role={(qrUser.user.roles || []).map((r: string) => roleLabel(r)).join('، ') || 'اپراتور'}
                  badgeCode={qrUser.badgeCode}
                />
                <span className="mx-auto block w-fit rounded-full bg-[#dff3e9] px-3 py-1 text-[12px] font-bold text-[#176b50]">
                  این QR برای ورود همین کاربر در ترمینال ذخیره شده است
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => downloadQrPdf(qrUser.badgeCode, qrUser.user.username, { kind: 'user', label: qrUser.user.username })}
                    className="flex-1 rounded-xl bg-[#176b50] py-3 text-[14px] font-bold text-white"
                  >
                    چاپ PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrUser(null)}
                    className="rounded-xl border border-[#cbd8d2] px-4 py-3 text-[14px] font-bold text-[#425b52]"
                  >
                    بستن
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-3 text-center">
                <p className="text-[14px] text-[#5c726b]">
                  برای نمایش کارت QR، ابتدا باید یک کد کارت یکتا در سرور برای «{qrUser.user.username}» صادر شود.
                </p>
                <ActionButton fullWidth disabled={busy} onClick={() => handleIssueAndShowQr(qrUser.user)}>
                  صدور کارت و تولید QR
                </ActionButton>
              </div>
            )}
          </div>
        )}
      </ModalDialog>

    </div>
  );
}

export function WebOverridesScreen() {
  const { api } = useAuth();
  const [exceptions, setExceptions] = useState<any[]>([]);
  const [overrides, setOverrides] = useState<any[]>([]);
  const [exType, setExType] = useState('QUALITY_ISSUE');
  const [exNote, setExNote] = useState('');
  const [notice, setNotice] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    const [exc, ov] = await Promise.all([api.exceptions(), api.overrides()]);
    setExceptions(exc);
    setOverrides(ov);
  }, [api]);

  useEffect(() => {
    load().catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }));
  }, [load]);

  return (
    <div className="space-y-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      <Card className="p-5">
        <h3 className="mb-3 text-[17px] font-extrabold text-[#17342d]">ثبت استثنا / مغایرت جدید</h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await api.raiseException({ type: exType, entityType: 'SYSTEM', entityId: 'OPERATIONS', severity: 'WARNING', note: exNote });
              setExNote('');
              setNotice({ tone: 'success', text: 'استثنا ثبت شد.' });
              await load();
            } catch (err) {
              setNotice({ tone: 'error', text: translateOperationalError(err) });
            }
          }}
          className="flex flex-wrap gap-2"
        >
          <input value={exType} onChange={(e) => setExType(e.target.value)} dir="ltr" className="h-11 rounded-xl border border-[#cbd9d3] px-3 text-[14px]" />
          <input value={exNote} onChange={(e) => setExNote(e.target.value)} required placeholder="شرح استثنا" className="h-11 flex-1 rounded-xl border border-[#cbd9d3] px-3 text-[14px]" />
          <ActionButton type="submit">ثبت استثنا</ActionButton>
        </form>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-3 text-[17px] font-extrabold text-[#17342d]">استثناهای ثبت‌شده ({faKg(exceptions.length)})</h2>
          <div className="max-h-[340px] space-y-2 overflow-auto">
            {exceptions.map((x) => (
              <div key={x.id} className="rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-3 text-[14px]">
                <div className="flex justify-between gap-2">
                  <b>{exceptionTypeLabel(x.type)}</b>
                  <StatusBadge text={statusLabel(x.status)} tone={x.status === 'CLOSED' || x.status === 'RESOLVED' ? 'good' : 'warn'} />
                </div>
                {Number(x.shortageDetails?.soilWeightKg || 0) > 0 && (
                  <div className="mt-1 inline-block rounded-full bg-[#fff3d6] px-2 py-0.5 text-[12px] font-bold text-[#8a4b08]">
                    وزن خاک: {faKg(x.shortageDetails.soilWeightKg)} kg
                  </div>
                )}
                <p className="mt-1 text-[13px] text-[#5c726b]">{x.note || x.entityId}</p>
                {['OPEN', 'ASSIGNED', 'IN_PROGRESS'].includes(x.status) && (
                  <div className="mt-2 flex gap-1.5">
                    <ActionButton secondary onClick={async () => { await api.resolveException(x.id, { resolution: 'بررسی و تأیید شد' }); await load(); }}>حل‌شده</ActionButton>
                    <ActionButton onClick={async () => { await api.closeException(x.id, { reason: 'بستن مورد' }); await load(); }}>بستن</ActionButton>
                  </div>
                )}
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-5">
          <h2 className="mb-3 text-[17px] font-extrabold text-[#17342d]">درخواست‌های لغو/تغییر تصمیم ({faKg(overrides.length)})</h2>
          {overrides.length === 0 ? <EmptyState>موردی ثبت نشده است.</EmptyState> : (
            <div className="max-h-[340px] space-y-2 overflow-auto">
              {overrides.map((o) => (
                <div key={o.id} className="rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-3 text-[14px]">
                  <b>{o.type || o.reason}</b> · <StatusBadge text={statusLabel(o.status)} tone={o.status === 'APPROVED' ? 'good' : 'warn'} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

export function WebAuditScreen() {
  const { api } = useAuth();
  const [events, setEvents] = useState<any[]>([]);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    try {
      setEvents(await api.auditEvents(includeArchived));
    } catch (err) {
      setNotice(translateOperationalError(err));
    }
  }, [api, includeArchived]);

  useEffect(() => {
    load();
  }, [load]);

  const q = search.trim().toLowerCase();
  const filtered = q
    ? events.filter((e) => [e.type, e.category, e.entityId, e.username].some((v) => String(v || '').toLowerCase().includes(q)))
    : events;

  return (
    <div className="space-y-4" dir="rtl">
      {notice && <NoticeBanner tone="error">{notice}</NoticeBanner>}
      <Card className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[18px] font-extrabold text-[#17342d]">گزارش رویدادهای حسابرسی تغییرناپذیر ({faKg(filtered.length)})</h2>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-[14px]">
              <input type="checkbox" checked={includeArchived} onChange={(e) => setIncludeArchived(e.target.checked)} />
              شامل آرشیو
            </label>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="جستجو در رویدادها..." className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[14px]" />
            <ActionButton secondary onClick={load}>↻</ActionButton>
          </div>
        </div>
        <div className="max-h-[460px] space-y-2 overflow-auto">
          {filtered.slice(0, 100).map((e) => (
            <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-2.5 text-[14px]">
              <div>
                <b className="font-mono text-[#17342d]">{e.type}</b>
                <span className="mx-2 text-[#718079]">{e.category} · {e.username || 'SYSTEM'}</span>
              </div>
              <span className="font-mono text-[13px] text-[#5c726b]">{dtTehran(e.occurredAt)}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function WebCloudScreen() {
  const { api } = useAuth();
  const [reportKey, setReportKey] = useState(() => (isLocalTestHost() ? 'cloud-report-dev-key' : ''));
  const [health, setHealth] = useState<string>('در حال بررسی');
  const [summary, setSummary] = useState<any>(null);
  const [events, setEvents] = useState<any[]>([]);
  const [outbox, setOutbox] = useState<any[]>([]);
  const [notice, setNotice] = useState('');

  const load = useCallback(async () => {
    setNotice('');
    try {
      const cloud = createCloudApi(() => resolveCloudBase());
      const [h, ob] = await Promise.all([cloud.health().catch(() => null), api.outbox().catch(() => [])]);
      setHealth(h?.status === 'ok' ? 'متصل (OK)' : 'قطع');
      setOutbox(ob);
      if (reportKey.trim()) {
        const [sum, ev] = await Promise.all([
          cloud.summary(reportKey.trim()),
          cloud.events(reportKey.trim(), { limit: '25' }),
        ]);
        setSummary(sum);
        setEvents(Array.isArray(ev?.items) ? ev.items : Array.isArray(ev) ? ev : []);
      }
    } catch (err) {
      setNotice(translateOperationalError(err));
    }
  }, [api, reportKey]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-4" dir="rtl">
      {notice && <NoticeBanner tone="warn">{notice}</NoticeBanner>}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[18px] font-extrabold text-[#17342d]">همگام‌سازی ابری و Outbox</h2>
            <p className="text-[14px] text-[#718079]">وضعیت سرور Cloud: <b>{health}</b></p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="password"
              value={reportKey}
              onChange={(e) => setReportKey(e.target.value)}
              placeholder="X-Cloud-Report-Key"
              dir="ltr"
              className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[14px]"
            />
            <ActionButton secondary onClick={load}>بروزرسانی</ActionButton>
          </div>
        </div>
        {summary?.sites && (
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {Object.entries(summary.sites).map(([site, info]: [string, any]) => (
              <div key={site} className="rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-3 text-[14px]">
                <div className="flex justify-between">
                  <b className="font-mono">{site}</b>
                  <StatusBadge text={info.status} tone={info.status === 'CONNECTED' ? 'good' : 'warn'} />
                </div>
                <div className="mt-1 text-[#5c726b]">رویدادها: {faKg(info.events)}</div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-3 text-[17px] font-extrabold text-[#17342d]">صف ارسال محلی Outbox ({faKg(outbox.length)})</h3>
          {outbox.length === 0 ? <EmptyState>صف Outbox خالی است.</EmptyState> : (
            <div className="max-h-[300px] space-y-2 overflow-auto">
              {outbox.slice(0, 30).map((o) => (
                <div key={o.id} className="flex items-center justify-between rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-2.5 text-[14px]">
                  <span><b className="font-mono">{o.type}</b> · {o.status}</span>
                  {o.status !== 'DELIVERED' && (
                    <ActionButton secondary onClick={async () => { await api.requeueOutbox(o.id); await load(); }}>ارسال مجدد</ActionButton>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
        <Card className="p-5">
          <h3 className="mb-3 text-[17px] font-extrabold text-[#17342d]">رویدادهای دریافت‌شده در Cloud ({faKg(events.length)})</h3>
          {events.length === 0 ? <EmptyState>رویدادی نمایش داده نشد.</EmptyState> : (
            <div className="max-h-[300px] space-y-2 overflow-auto">
              {events.map((e: any) => (
                <div key={e.id} className="rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-2.5 text-[14px]">
                  <b className="font-mono">{e.site} · {e.type}</b>
                  <div className="text-[13px] text-[#718079]">{dtTehran(e.occurredAt)}</div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

export function WebSystemScreen() {
  const { api } = useAuth();
  const [devices, setDevices] = useState<any[]>([]);
  const [sessions, setSessions] = useState<any[]>([]);
  const [devCode, setDevCode] = useState('');
  const [devType, setDevType] = useState('SCALE');
  const [siteApiInput, setSiteApiInput] = useState(() => resolveApiBase());
  const [cloudApiInput, setCloudApiInput] = useState(() => resolveCloudBase());
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pendingSession, setPendingSession] = useState<any | null>(null);
  const [notice, setNotice] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [d, s] = await Promise.all([api.devices(), api.listSessions()]);
      setDevices(d);
      setSessions(s);
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    load().catch((e) => setNotice({ tone: 'error', text: translateOperationalError(e) }));
  }, [load]);

  const handleSaveEndpoints = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem('siteApi', siteApiInput.trim());
    localStorage.setItem('cloudApi', cloudApiInput.trim());
    setNotice({ tone: 'success', text: 'آدرس سرورهای اتصال ذخیره شد.' });
  };

  return (
    <div className="space-y-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      {loading && <div aria-busy="true" className="rounded-xl border border-[#d8e4df] bg-[#f8fbf9] px-4 py-2.5 text-[13px] font-bold text-[#4d5f58]">در حال دریافت وضعیت دستگاه‌ها و نشست‌ها...</div>}
      <Card className="p-5">
        <h2 className="mb-3 text-[17px] font-extrabold text-[#17342d]">تنظیمات اتصال به سرور (Site & Cloud API)</h2>
        <form onSubmit={handleSaveEndpoints} className="grid gap-2 sm:grid-cols-3">
          <input aria-label="آدرس Site API" value={siteApiInput} onChange={(e) => setSiteApiInput(e.target.value)} placeholder="Site API URL" dir="ltr" className="h-11 rounded-xl border border-[#cbd9d3] px-3 text-[14px]" />
          <input aria-label="آدرس Cloud API" value={cloudApiInput} onChange={(e) => setCloudApiInput(e.target.value)} placeholder="Cloud API URL" dir="ltr" className="h-11 rounded-xl border border-[#cbd9d3] px-3 text-[14px]" />
          <ActionButton type="submit">ذخیره آدرس‌ها</ActionButton>
        </form>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-3 text-[17px] font-extrabold text-[#17342d]">ثبت دستگاه سخت‌افزاری جدید ({faKg(devices.length)})</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              try {
                await api.registerDevice({ code: devCode, type: devType, assignedStation: null });
                setDevCode('');
                setNotice({ tone: 'success', text: 'دستگاه ثبت شد.' });
                await load();
              } catch (err) {
                setNotice({ tone: 'error', text: translateOperationalError(err) });
              } finally {
                setBusy(false);
              }
            }}
            className="mb-3 flex flex-wrap gap-2"
          >
            <input aria-label="کد دستگاه" value={devCode} onChange={(e) => setDevCode(e.target.value)} required placeholder="کد دستگاه (مثلاً SCALE-02)" dir="ltr" className="h-11 min-w-[160px] flex-1 rounded-xl border border-[#cbd9d3] px-3 text-[14px]" />
            <select aria-label="نوع دستگاه" value={devType} onChange={(e) => setDevType(e.target.value)} className="h-11 rounded-xl border border-[#cbd9d3] px-3 text-[14px]">
              <option value="SCALE">باسکول (SCALE)</option>
              <option value="TERMINAL">ترمینال (TERMINAL)</option>
              <option value="PRINTER">پرینتر (PRINTER)</option>
              <option value="PDA">اسکنر دستی (PDA)</option>
            </select>
            <ActionButton type="submit" loading={busy}>{busy ? 'در حال ثبت...' : 'ثبت'}</ActionButton>
          </form>
          <div className="max-h-[260px] space-y-2 overflow-auto">
            {devices.map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-2.5 text-[14px]">
                <span><b className="font-mono" dir="ltr">{d.code}</b> · {d.type === 'SCALE' ? 'باسکول' : d.type === 'TERMINAL' ? 'ترمینال' : d.type === 'PRINTER' ? 'پرینتر' : d.type === 'PDA' ? 'اسکنر دستی' : d.type}</span>
                <StatusBadge text={d.presence || d.status} tone={d.status === 'ACTIVE' ? 'good' : 'bad'} />
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 text-[17px] font-extrabold text-[#17342d]">سشن‌های عملیاتی ({faKg(sessions.length)})</h2>
          <div className="max-h-[300px] space-y-2 overflow-auto">
            {sessions.slice(0, 20).map((s) => (
              <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-2.5 text-[14px]">
                <div>
                  <b className="font-mono" dir="ltr">{s.deviceId}</b> · {s.station || '—'}
                  <StatusBadge text={statusLabel(s.status)} tone={s.status === 'ACTIVE' ? 'good' : 'neutral'} />
                </div>
                {['ACTIVE', 'SUSPENDED'].includes(s.status) && (
                  <ActionButton
                    danger
                    onClick={() => setPendingSession(s)}
                  >
                    بستن اجباری
                  </ActionButton>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>
      <ConfirmModal
        open={Boolean(pendingSession)}
        title="بستن اجباری نشست"
        message={`نشست دستگاه ${pendingSession?.deviceId || ''} به‌صورت اجباری بسته شود؟`}
        confirmLabel="بستن اجباری"
        busy={busy}
        onCancel={() => setPendingSession(null)}
        onConfirm={async () => {
          if (!pendingSession) return;
          setBusy(true);
          try {
            await api.terminateSession(pendingSession.id);
            setPendingSession(null);
            setNotice({ tone: 'success', text: 'نشست بسته شد.' });
            await load();
          } catch (err) {
            setNotice({ tone: 'error', text: translateOperationalError(err) });
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}

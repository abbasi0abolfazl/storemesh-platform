import React, { useCallback, useEffect, useState } from 'react';
import { createCloudApi, resolveApiBase, resolveCloudBase } from '../../core/api';
import { useAuth } from '../../core/auth';
import { isLocalTestHost } from '../../core/env';
import { dtTehran, faKg, roleLabel, statusLabel, translateOperationalError } from '../../core/format';
import { OperatorQrCard, OperatorQrPrintPortal } from '../../shared/QrCode';
import { ActionButton, Card, EmptyState, ModalDialog, NoticeBanner, StatusBadge } from '../../shared/UIPrimitives';

export function WebTraceScreen() {
  const { api } = useAuth();
  const [code, setCode] = useState('');
  const [result, setResult] = useState<any>(null);
  const [recall, setRecall] = useState<any>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    setNotice('');
    setRecall(null);
    try {
      const found = await api.traceSearch(code.trim());
      setResult(found);
      if (found?.batchIds?.[0]) {
        const rec = await api.traceRecall(found.batchIds[0]).catch(() => null);
        setRecall(rec);
      }
    } catch (err) {
      setNotice(translateOperationalError(err));
      setResult(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4" dir="rtl">
      {notice && <NoticeBanner tone="error">{notice}</NoticeBanner>}
      <Card className="p-5">
        <h2 className="mb-3 text-[16px] font-extrabold text-[#17342d]">رهگیری سرتاسری زنجیره تأمین</h2>
        <form onSubmit={handleSearch} className="flex flex-wrap gap-2">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            placeholder="کد بچ، ظرف، بسته، تحویل یا محموله را وارد کنید..."
            dir="ltr"
            className="h-11 flex-1 rounded-xl border border-[#cbd9d3] px-3 font-mono text-[13px]"
          />
          <ActionButton type="submit" disabled={busy}>{busy ? 'در حال جستجو...' : 'رهگیری'}</ActionButton>
        </form>
      </Card>

      {result && (
        <Card className="p-5">
          <h3 className="mb-2 text-[15px] font-extrabold text-[#17342d]">نتیجه تطابق</h3>
          <pre className="max-h-[300px] overflow-auto rounded-xl border border-[#dce6e1] bg-[#f8fbf9] p-3 font-mono text-[11px]" dir="ltr">
            {JSON.stringify(result, null, 2)}
          </pre>
        </Card>
      )}

      {recall && (
        <Card className="p-5">
          <h3 className="mb-2 text-[15px] font-extrabold text-[#17342d]">تحلیل فراخوان (Recall)</h3>
          <pre className="max-h-[300px] overflow-auto rounded-xl border border-[#dce6e1] bg-[#f8fbf9] p-3 font-mono text-[11px]" dir="ltr">
            {JSON.stringify(recall, null, 2)}
          </pre>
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
        <h3 className="mb-3 text-[15px] font-extrabold text-[#17342d]">ایجاد نسخه پیش‌نویس تنظیمات</h3>
        <form onSubmit={handleCreate} className="space-y-2.5">
          <select value={scope} onChange={(e) => setScope(e.target.value)} className="h-10 w-full rounded-xl border border-[#cbd9d3] px-3 text-[12px]">
            {['RECEIVING', 'PRODUCTION', 'YIELD_THRESHOLDS', 'SYSTEM_TIMEOUTS', 'WAREHOUSE_MOVEMENT', 'BASKET_MAINTENANCE'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <textarea
            value={valuesJson}
            onChange={(e) => setValuesJson(e.target.value)}
            rows={3}
            dir="ltr"
            className="w-full rounded-xl border border-[#cbd9d3] p-3 font-mono text-[12px]"
          />
          <ActionButton type="submit">ایجاد پیش‌نویس</ActionButton>
        </form>
      </Card>

      <Card className="p-5">
        <h2 className="mb-3 text-[16px] font-extrabold text-[#17342d]">نسخه‌های پیکربندی ({faKg(configs.length)})</h2>
        <div className="space-y-2">
          {configs.map((c) => (
            <div key={c.id} className="rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-3 text-[12px]">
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
              <pre className="mt-2 overflow-auto rounded bg-white p-2 font-mono text-[11px]" dir="ltr">
                {JSON.stringify(c.values, null, 2)}
              </pre>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

type MasterType = 'products' | 'suppliers' | 'grades' | 'sizes' | 'zones' | 'packageTypes';

export function WebMasterDataScreen() {
  const { api } = useAuth();
  const [tab, setTab] = useState<MasterType | 'harvestPeriods'>('products');
  const [items, setItems] = useState<any[]>([]);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState(`${new Date().getFullYear()}-01-01`);
  const [endDate, setEndDate] = useState(`${new Date().getFullYear()}-12-31`);
  const [notice, setNotice] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      if (tab === 'harvestPeriods') setItems(await api.harvestPeriods());
      else setItems(await api.allMasterData(tab));
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    }
  }, [api, tab]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (tab === 'harvestPeriods') {
        await api.createHarvestPeriod({ code, label: name, startDate, endDate });
      } else {
        await api.createMasterData(tab, { code, name, status: 'ACTIVE' });
      }
      setCode('');
      setName('');
      setNotice({ tone: 'success', text: 'رکورد جدید ثبت شد.' });
      await load();
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    }
  };

  const tabs: Array<{ id: MasterType | 'harvestPeriods'; label: string }> = [
    { id: 'products', label: 'محصولات' },
    { id: 'suppliers', label: 'تأمین‌کنندگان' },
    { id: 'grades', label: 'گریدها' },
    { id: 'sizes', label: 'اندازه‌ها' },
    { id: 'zones', label: 'زون‌ها' },
    { id: 'packageTypes', label: 'بسته‌ها' },
    { id: 'harvestPeriods', label: 'فصل برداشت' },
  ];

  return (
    <div className="space-y-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      <div className="flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-full px-3 py-1.5 text-[12px] font-bold ${
              tab === t.id ? 'bg-[#176b50] text-white' : 'bg-[#e8efec] text-[#425b52]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <Card className="p-5">
        <h3 className="mb-3 text-[15px] font-extrabold text-[#17342d]">افزودن مورد جدید</h3>
        <form onSubmit={handleCreate} className="flex flex-wrap gap-2">
          <input value={code} onChange={(e) => setCode(e.target.value)} required placeholder="کد (انگلیسی)" dir="ltr" className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
          <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="نام / عنوان" className="h-10 flex-1 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
          {tab === 'harvestPeriods' && (
            <>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} dir="ltr" className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} dir="ltr" className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
            </>
          )}
          <ActionButton type="submit">＋ ثبت</ActionButton>
        </form>
      </Card>

      <Card className="p-5">
        <div className="space-y-2">
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between rounded-xl border border-[#dce6e1] bg-[#fbfdfc] px-3 py-2 text-[12px]">
              <div>
                <b className="font-mono">{item.code}</b> · {item.name || item.label}
              </div>
              <StatusBadge text={statusLabel(item.status)} tone={item.status === 'ACTIVE' ? 'good' : 'neutral'} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function WebUsersScreen() {
  const { api } = useAuth();
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [selectedRole, setSelectedRole] = useState('');
  const [search, setSearch] = useState('');
  const [issuedBadges, setIssuedBadges] = useState<Record<string, string>>({});
  const [qrUser, setQrUser] = useState<{ user: any; badgeCode: string } | null>(null);
  const [credentialBanner, setCredentialBanner] = useState('');
  const [notice, setNotice] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const [u, r] = await Promise.all([api.users(), api.roles()]);
      setUsers(u);
      setRoles(r);
      setSelectedRole((prev) => prev || r[0]?.code || '');
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  const filteredUsers = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [u.username, u.name, ...(u.roles || [])].some((v) => String(v || '').toLowerCase().includes(q));
  });

  const handleIssueAndShowQr = async (u: any) => {
    try {
      const res = await api.issueBadge(u.id);
      const code = res.badgeCode || '';
      if (code) {
        setIssuedBadges((prev) => ({ ...prev, [u.id]: code }));
        setQrUser({ user: u, badgeCode: code });
      }
      setCredentialBanner(`کد کارت جدید برای ${u.username}: ${code || JSON.stringify(res)}`);
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
    }
  };

  return (
    <div className="space-y-4" dir="rtl">
      {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
      {credentialBanner && <NoticeBanner tone="success">{credentialBanner}</NoticeBanner>}
      <Card className="p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[16px] font-extrabold text-[#17342d]">مدیریت کاربران و نقش‌ها ({faKg(filteredUsers.length)})</h2>
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجوی کاربر یا نقش..."
              className="h-9 rounded-xl border border-[#cbd9d3] px-3 text-[12px]"
            />
            <select value={selectedRole} onChange={(e) => setSelectedRole(e.target.value)} className="h-9 rounded-xl border border-[#cbd9d3] px-3 text-[12px]">
              {roles.map((r) => <option key={r.code} value={r.code}>{roleLabel(r.code)}</option>)}
            </select>
          </div>
        </div>
        <div className="space-y-2">
          {filteredUsers.map((u) => {
            const knownBadge = issuedBadges[u.id] || u.badgeCode || '';
            return (
              <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-3 text-[12px]">
                <div>
                  <b>{u.name || u.username}</b>{' '}
                  <span className="font-mono text-[11px] text-[#718079]" dir="ltr">({u.username})</span>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {(u.roles || []).map((r: string) => (
                      <span key={r} className="rounded bg-[#e2f5ec] px-2 py-0.5 text-[10px] font-bold text-[#148057]">
                        {roleLabel(r)}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <ActionButton
                    secondary
                    onClick={async () => {
                      try {
                        await api.assignUserRole(u.id, selectedRole);
                        setNotice({ tone: 'success', text: `نقش ${selectedRole} اضافه شد.` });
                        await load();
                      } catch (err) {
                        setNotice({ tone: 'error', text: translateOperationalError(err) });
                      }
                    }}
                  >
                    افزودن نقش انتخابی
                  </ActionButton>
                  <button
                    type="button"
                    onClick={() => handleIssueAndShowQr(u)}
                    className="rounded border border-[#cbd8d2] bg-white px-2.5 py-1 text-[11px] font-bold text-[#174237]"
                  >
                    صدور کارت
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrUser({ user: u, badgeCode: knownBadge })}
                    className="rounded border border-[#176b50] bg-white px-2.5 py-1 text-[11px] font-bold text-[#176b50]"
                  >
                    QR ورود
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await api.issuePin(u.id);
                      setCredentialBanner(`PIN جدید برای ${u.username}: ${res.pin || JSON.stringify(res)}`);
                    }}
                    className="rounded border border-[#cbd8d2] bg-white px-2.5 py-1 text-[11px] font-bold text-[#174237]"
                  >
                    بازنشانی PIN
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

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
                <span className="mx-auto block w-fit rounded-full bg-[#dff3e9] px-3 py-1 text-[10px] font-bold text-[#176b50]">
                  پس از اسکن این کارت در ترمینال، وارد کردن PIN شش‌رقمی الزامی است
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="flex-1 rounded-xl bg-[#176b50] py-3 text-[12px] font-bold text-white"
                  >
                    چاپ کارت
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrUser(null)}
                    className="flex-1 rounded-xl border border-[#cbd8d2] py-3 text-[12px] font-bold text-[#425b52]"
                  >
                    بستن
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-3 text-center">
                <p className="text-[12px] text-[#5c726b]">
                  برای نمایش کارت QR، ابتدا باید یک کد کارت یکتا در سرور برای «{qrUser.user.username}» صادر شود.
                </p>
                <ActionButton fullWidth onClick={() => handleIssueAndShowQr(qrUser.user)}>
                  صدور کارت و تولید QR
                </ActionButton>
              </div>
            )}
          </div>
        )}
      </ModalDialog>

      {qrUser?.badgeCode && (
        <OperatorQrPrintPortal
          name={qrUser.user.name || qrUser.user.username}
          username={qrUser.user.username}
          role={(qrUser.user.roles || []).map((r: string) => roleLabel(r)).join('، ') || 'اپراتور'}
          badgeCode={qrUser.badgeCode}
        />
      )}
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
        <h3 className="mb-3 text-[15px] font-extrabold text-[#17342d]">ثبت استثنا / مغایرت جدید</h3>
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
          <input value={exType} onChange={(e) => setExType(e.target.value)} dir="ltr" className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
          <input value={exNote} onChange={(e) => setExNote(e.target.value)} required placeholder="شرح استثنا" className="h-10 flex-1 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
          <ActionButton type="submit">ثبت استثنا</ActionButton>
        </form>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-3 text-[15px] font-extrabold text-[#17342d]">استثناهای ثبت‌شده ({faKg(exceptions.length)})</h2>
          <div className="max-h-[340px] space-y-2 overflow-auto">
            {exceptions.map((x) => (
              <div key={x.id} className="rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-3 text-[12px]">
                <div className="flex justify-between">
                  <b>{x.type}</b>
                  <StatusBadge text={statusLabel(x.status)} tone={x.status === 'CLOSED' || x.status === 'RESOLVED' ? 'good' : 'warn'} />
                </div>
                <p className="mt-1 text-[11px] text-[#5c726b]">{x.note || x.entityId}</p>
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
          <h2 className="mb-3 text-[15px] font-extrabold text-[#17342d]">درخواست‌های لغو/تغییر تصمیم ({faKg(overrides.length)})</h2>
          {overrides.length === 0 ? <EmptyState>موردی ثبت نشده است.</EmptyState> : (
            <div className="max-h-[340px] space-y-2 overflow-auto">
              {overrides.map((o) => (
                <div key={o.id} className="rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-3 text-[12px]">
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
          <h2 className="text-[16px] font-extrabold text-[#17342d]">گزارش رویدادهای حسابرسی تغییرناپذیر ({faKg(filtered.length)})</h2>
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-[12px]">
              <input type="checkbox" checked={includeArchived} onChange={(e) => setIncludeArchived(e.target.checked)} />
              شامل آرشیو
            </label>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="جستجو در رویدادها..." className="h-9 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
            <ActionButton secondary onClick={load}>↻</ActionButton>
          </div>
        </div>
        <div className="max-h-[460px] space-y-2 overflow-auto">
          {filtered.slice(0, 100).map((e) => (
            <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-2.5 text-[12px]">
              <div>
                <b className="font-mono text-[#17342d]">{e.type}</b>
                <span className="mx-2 text-[#718079]">{e.category} · {e.username || 'SYSTEM'}</span>
              </div>
              <span className="font-mono text-[11px] text-[#5c726b]">{dtTehran(e.occurredAt)}</span>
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
            <h2 className="text-[16px] font-extrabold text-[#17342d]">همگام‌سازی ابری و Outbox</h2>
            <p className="text-[12px] text-[#718079]">وضعیت سرور Cloud: <b>{health}</b></p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="password"
              value={reportKey}
              onChange={(e) => setReportKey(e.target.value)}
              placeholder="X-Cloud-Report-Key"
              dir="ltr"
              className="h-9 rounded-xl border border-[#cbd9d3] px-3 text-[12px]"
            />
            <ActionButton secondary onClick={load}>بروزرسانی</ActionButton>
          </div>
        </div>
        {summary?.sites && (
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {Object.entries(summary.sites).map(([site, info]: [string, any]) => (
              <div key={site} className="rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-3 text-[12px]">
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
          <h3 className="mb-3 text-[15px] font-extrabold text-[#17342d]">صف ارسال محلی Outbox ({faKg(outbox.length)})</h3>
          {outbox.length === 0 ? <EmptyState>صف Outbox خالی است.</EmptyState> : (
            <div className="max-h-[300px] space-y-2 overflow-auto">
              {outbox.slice(0, 30).map((o) => (
                <div key={o.id} className="flex items-center justify-between rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-2.5 text-[12px]">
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
          <h3 className="mb-3 text-[15px] font-extrabold text-[#17342d]">رویدادهای دریافت‌شده در Cloud ({faKg(events.length)})</h3>
          {events.length === 0 ? <EmptyState>رویدادی نمایش داده نشد.</EmptyState> : (
            <div className="max-h-[300px] space-y-2 overflow-auto">
              {events.map((e: any) => (
                <div key={e.id} className="rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-2.5 text-[12px]">
                  <b className="font-mono">{e.site} · {e.type}</b>
                  <div className="text-[11px] text-[#718079]">{dtTehran(e.occurredAt)}</div>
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
  const [notice, setNotice] = useState<{ tone: 'info' | 'error' | 'success'; text: string } | null>(null);

  const load = useCallback(async () => {
    const [d, s] = await Promise.all([api.devices(), api.listSessions()]);
    setDevices(d);
    setSessions(s);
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
      <Card className="p-5">
        <h3 className="mb-3 text-[15px] font-extrabold text-[#17342d]">تنظیمات اتصال به سرور (Site & Cloud API)</h3>
        <form onSubmit={handleSaveEndpoints} className="grid gap-2 sm:grid-cols-3">
          <input value={siteApiInput} onChange={(e) => setSiteApiInput(e.target.value)} placeholder="Site API URL" dir="ltr" className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
          <input value={cloudApiInput} onChange={(e) => setCloudApiInput(e.target.value)} placeholder="Cloud API URL" dir="ltr" className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
          <ActionButton type="submit">ذخیره آدرس‌ها</ActionButton>
        </form>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-3 text-[15px] font-extrabold text-[#17342d]">ثبت دستگاه سخت‌افزاری جدید ({faKg(devices.length)})</h3>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api.registerDevice({ code: devCode, type: devType, assignedStation: null });
                setDevCode('');
                setNotice({ tone: 'success', text: 'دستگاه ثبت شد.' });
                await load();
              } catch (err) {
                setNotice({ tone: 'error', text: translateOperationalError(err) });
              }
            }}
            className="mb-3 flex gap-2"
          >
            <input value={devCode} onChange={(e) => setDevCode(e.target.value)} required placeholder="کد دستگاه (مثلاً SCALE-02)" dir="ltr" className="h-10 flex-1 rounded-xl border border-[#cbd9d3] px-3 text-[12px]" />
            <select value={devType} onChange={(e) => setDevType(e.target.value)} className="h-10 rounded-xl border border-[#cbd9d3] px-3 text-[12px]">
              <option value="SCALE">SCALE</option>
              <option value="TERMINAL">TERMINAL</option>
              <option value="PRINTER">PRINTER</option>
              <option value="PDA">PDA</option>
            </select>
            <ActionButton type="submit">ثبت</ActionButton>
          </form>
          <div className="max-h-[260px] space-y-2 overflow-auto">
            {devices.map((d) => (
              <div key={d.id} className="flex items-center justify-between rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-2.5 text-[12px]">
                <span><b className="font-mono">{d.code}</b> · {d.type}</span>
                <StatusBadge text={d.presence || d.status} tone={d.status === 'ACTIVE' ? 'good' : 'bad'} />
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 text-[15px] font-extrabold text-[#17342d]">سشن‌های عملیاتی ({faKg(sessions.length)})</h3>
          <div className="max-h-[300px] space-y-2 overflow-auto">
            {sessions.slice(0, 20).map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-xl border border-[#dce6e1] bg-[#fbfdfc] p-2.5 text-[12px]">
                <div>
                  <b className="font-mono">{s.deviceId}</b> · {s.station || '—'}
                  <StatusBadge text={statusLabel(s.status)} tone={s.status === 'ACTIVE' ? 'good' : 'neutral'} />
                </div>
                {['ACTIVE', 'SUSPENDED'].includes(s.status) && (
                  <ActionButton danger onClick={async () => { await api.terminateSession(s.id); await load(); }}>بستن اجباری</ActionButton>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

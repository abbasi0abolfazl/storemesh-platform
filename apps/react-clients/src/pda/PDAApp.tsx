import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../core/auth';
import { ApiError, newIdempotencyKey, resolveApiBase } from '../core/api';
import { isLocalTestHost } from '../core/env';
import { cleanMasterLabel, dtTehran, faKg, roleLabel, statusLabel, translateOperationalError } from '../core/format';
import { useScannerField } from '../core/scanner';
import { TsMark } from '../shared/BrandMark';
import { ScannerInput } from '../shared/ScannerInput';
import {
  ActionButton,
  Card,
  ConfirmModal,
  ConsumablesIcon,
  EmptyState,
  InventoryIcon,
  ModalDialog,
  NoticeBanner,
  QueueIcon,
  ScanIcon,
  ShippingIcon,
  StatusBadge,
  TasksIcon,
  TransferIcon,
  TrashIcon,
} from '../shared/UIPrimitives';
import { enqueueMutation, flushQueue, loadQueue, queueIdentity, removeQueued, type QueuedMutation } from './offlineQueue';

type PDAScreen = 'scan' | 'tasks' | 'inventory' | 'shipping' | 'consumables' | 'transfer' | 'queue';

function PDALogin() {
  const { login, loginBadge } = useAuth();
  const showLocalHint = isLocalTestHost();
  const [tab, setTab] = useState<'password' | 'badge'>('password');
  const [username, setUsername] = useState(showLocalHint ? 'operator' : '');
  const [password, setPassword] = useState(showLocalHint ? 'operator-demo' : '');
  const badgeScanner = useScannerField('', { preserveCase: true });
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submitPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(username, password);
    } catch (err) {
      setError(translateOperationalError(err));
    } finally {
      setBusy(false);
    }
  };

  const submitBadge = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await loginBadge(badgeScanner.value.trim(), pin);
    } catch (err) {
      setError(translateOperationalError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-[100dvh] items-center justify-center overflow-x-hidden bg-[#133a31] sm:bg-[#0d2b24] sm:p-4" dir="rtl">
      <div className="flex min-h-[100dvh] w-full flex-col items-center justify-center gap-6 overflow-auto bg-[#133a31] p-6 sm:min-h-0 sm:h-[min(750px,calc(100dvh-2rem))] sm:max-w-sm sm:rounded-3xl sm:shadow-2xl">
        <div className="mb-1 h-16 w-16 shrink-0">
          <TsMark className="h-full w-full" />
        </div>
        <div className="text-center">
          <p className="mb-1 text-[14px] tracking-widest text-[#b7cec5]">TSTOCK PDA</p>
          <h1 className="text-[24px] font-bold text-white">ورود اپراتور</h1>
        </div>

        <Card variant="pda" className="w-full p-5">
          <div className="mb-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setTab('password')}
              className={`min-h-[44px] rounded-xl py-2 text-[14px] font-bold ${tab === 'password' ? 'bg-[#176b50] text-white' : 'bg-[#eef4f1] text-[#3a554c]'}`}
            >
              رمز عبور
            </button>
            <button
              type="button"
              onClick={() => setTab('badge')}
              className={`min-h-[44px] rounded-xl py-2 text-[14px] font-bold ${tab === 'badge' ? 'bg-[#176b50] text-white' : 'bg-[#eef4f1] text-[#3a554c]'}`}
            >
              کارت پرسنلی
            </button>
          </div>

          {error && <div className="mb-3"><NoticeBanner tone="error">{error}</NoticeBanner></div>}

          {tab === 'password' ? (
            <form onSubmit={submitPassword} className="space-y-3">
              <input aria-label="شناسه کاربری" value={username} onChange={(e) => setUsername(e.target.value)} required placeholder="شناسه کاربری" dir="ltr" className="h-12 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-4 text-[15px]" />
              <input aria-label="رمز عبور" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="رمز عبور" dir="ltr" className="h-12 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-4 text-[15px]" />
              <ActionButton type="submit" disabled={busy} fullWidth className="h-12">{busy ? 'در حال ورود...' : 'ورود به سیستم'}</ActionButton>
              {showLocalHint && <p className="text-center text-[13px] text-[#4d5f58]">حساب توسعه: operator / operator-demo</p>}
            </form>
          ) : (
            <form onSubmit={submitBadge} className="space-y-3">
              <ScannerInput label="اسکن کارت پرسنلی" scanner={badgeScanner} required />
              <input aria-label="PIN شش‌رقمی" type="password" inputMode="numeric" maxLength={6} value={pin} onChange={(e) => setPin(e.target.value)} required placeholder="PIN شش‌رقمی" dir="ltr" className="h-12 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-4 text-[15px]" />
              <ActionButton type="submit" disabled={busy} fullWidth className="h-12">{busy ? 'در حال بررسی...' : 'ورود با کارت و PIN'}</ActionButton>
            </form>
          )}
        </Card>
        <p className="text-[13px] text-[#b7cec5]">TStock · نسخه 3.2.1</p>
      </div>
    </main>
  );
}

export function PDAApp() {
  const { token } = useAuth();
  return <PDAContent key={token || 'anonymous'} />;
}

function PDAContent() {
  const { token, claims, deviceId, selectedRole, setSelectedRole, ensureSession, api, changePassword, logout } = useAuth();
  const queueScope = token ? queueIdentity(location.origin, resolveApiBase(), claims.site, claims.sub, deviceId, claims.deviceId) : '';
  const activeToken = useRef(token);
  activeToken.current = token;
  useEffect(() => {
    activeToken.current = token;
    return () => { activeToken.current = ''; };
  }, [token]);
  const [screen, setScreen] = useState<PDAScreen>('scan');
  const [online, setOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [queue, setQueue] = useState<QueuedMutation[]>([]);
  const [notice, setNotice] = useState<{ tone: 'info' | 'warn' | 'error' | 'success'; text: string } | null>(null);
  const [loadError, setLoadError] = useState<string>('');
  const [loadingData, setLoadingData] = useState<boolean>(false);
  const [restrictedSections, setRestrictedSections] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [pendingQueueRemove, setPendingQueueRemove] = useState<QueuedMutation | null>(null);

  // Shared PDA state loaded from site-server
  const [containers, setContainers] = useState<any[]>([]);
  const [zones, setZones] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [shipments, setShipments] = useState<any[]>([]);
  const [consumables, setConsumables] = useState<any[]>([]);
  const [transfers, setTransfers] = useState<any[]>([]);

  // Screen-specific controls
  const scanField = useScannerField('');
  const [traceMatch, setTraceMatch] = useState<any>(null);
  const [recentScans, setRecentScans] = useState<Array<{ id: string; type: string; time: string }>>([]);
  const [taskFilter, setTaskFilter] = useState<'ALL' | 'OPEN' | 'IN_PROGRESS' | 'COMPLETED'>('ALL');
  const [quickMoveZone, setQuickMoveZone] = useState('');
  const [invSearch, setInvSearch] = useState('');
  const [selectedShipId, setSelectedShipId] = useState('');
  const cartonScanner = useScannerField('');
  const [consId, setConsId] = useState('');
  const [consQty, setConsQty] = useState('');
  const [consSource, setConsSource] = useState('');
  const transferScanner = useScannerField('');
  const [transferZone, setTransferZone] = useState('');
  const [transferReason, setTransferReason] = useState('');
  const [showPwdModal, setShowPwdModal] = useState(false);
  const [pwdBusy, setPwdBusy] = useState(false);
  const [pwdError, setPwdError] = useState('');
  const [curPwd, setCurPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');

  const refreshOnline = useCallback(async () => {
    try {
      await api.health();
      setOnline(true);
    } catch {
      setOnline(false);
    }
  }, [api]);

  const loadAll = useCallback(async () => {
    if (!token || !selectedRole) return;
    setLoadingData(true);
    try {
      const sid = await ensureSession(selectedRole);
      const [contRes, znRes, invRes, tskRes, shRes, consRes, trRes] = await Promise.allSettled([
        api.containers(),
        api.masterData('zones'),
        api.inventory(),
        api.myTasks(sid),
        api.shipments(),
        api.consumables(),
        api.internalTransfers(),
      ]);

      const requiredFailures: string[] = [];
      const nextRestricted: Record<string, boolean> = {};
      let sawNetworkError = false;

      const classifyFailure = (label: string, reason: unknown, optionalKey?: string) => {
        if (reason instanceof ApiError && reason.status === 403 && optionalKey) {
          nextRestricted[optionalKey] = true;
          return;
        }
        if (reason instanceof TypeError) {
          sawNetworkError = true;
        }
        requiredFailures.push(`${label}: ${translateOperationalError(reason)}`);
      };

      if (contRes.status === 'fulfilled') setContainers(contRes.value);
      else classifyFailure('ظروف', contRes.reason);

      if (znRes.status === 'fulfilled') {
        setZones(znRes.value);
        setQuickMoveZone((prev) => prev || znRes.value[0]?.code || '');
        setTransferZone((prev) => prev || znRes.value[0]?.code || '');
      } else classifyFailure('مناطق', znRes.reason);

      if (invRes.status === 'fulfilled') setInventory(invRes.value);
      else classifyFailure('موجودی', invRes.reason);

      if (tskRes.status === 'fulfilled') setTasks(tskRes.value);
      else classifyFailure('کارها', tskRes.reason);

      if (shRes.status === 'fulfilled') {
        setShipments(shRes.value);
        setSelectedShipId((prev) => prev || shRes.value[0]?.id || '');
      } else classifyFailure('ارسال', shRes.reason, 'shipping');

      if (consRes.status === 'fulfilled') {
        setConsumables(consRes.value.filter((x: any) => x.status !== 'INACTIVE'));
        setConsId((prev) => prev || consRes.value[0]?.id || '');
      } else classifyFailure('مصرفی', consRes.reason, 'consumables');

      if (trRes.status === 'fulfilled') setTransfers(trRes.value);
      else classifyFailure('انتقال', trRes.reason, 'transfer');

      setRestrictedSections(nextRestricted);
      if (requiredFailures.length) {
        setLoadError(requiredFailures[0]);
        setOnline(!sawNetworkError);
      } else {
        setLoadError('');
        setOnline(true);
      }
    } catch (err) {
      setLoadError(translateOperationalError(err));
      setOnline(!(err instanceof TypeError));
    } finally {
      setLoadingData(false);
    }
  }, [api, ensureSession, selectedRole, token]);

  useEffect(() => {
    const onUp = () => refreshOnline();
    const onDown = () => setOnline(false);
    window.addEventListener('online', onUp);
    window.addEventListener('offline', onDown);
    return () => {
      window.removeEventListener('online', onUp);
      window.removeEventListener('offline', onDown);
    };
  }, [refreshOnline]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    let active = true;
    setQueue([]);
    try {
      if (sessionStorage.getItem('storemesh_pda_offline_queue')) {
        setNotice({ tone: 'warn', text: 'صف قدیمی بدون هویت باقی مانده است؛ برای جلوگیری از ارسال با حساب اشتباه به صورت خودکار منتقل نمی‌شود.' });
      }
    } catch { /* IndexedDB errors are reported separately. */ }
    if (queueScope) loadQueue(queueScope).then(items => { if (active) setQueue(items); }).catch(error => { if (active) setNotice({ tone: 'error', text: translateOperationalError(error) }); });
    return () => { active = false; };
  }, [queueScope]);

  if (!token) {
    return <PDALogin />;
  }

  const roles = claims.roles?.length ? claims.roles : ['OPERATOR'];
  if (!selectedRole) {
    return (
      <main className="flex min-h-[100dvh] items-center justify-center bg-[#f4f7f5] sm:bg-[#0d2b24] sm:p-4" dir="rtl">
        <div className="flex min-h-[100dvh] w-full flex-col overflow-hidden bg-[#f4f7f5] sm:min-h-0 sm:h-[min(750px,calc(100dvh-2rem))] sm:max-w-sm sm:rounded-3xl sm:border sm:border-[#1d4f40] sm:shadow-2xl">
          <div className="shrink-0 bg-[#0f382f] px-5 py-4 text-white">
            <div className="text-[13px] text-[#b7cec5]">TSTOCK PDA</div>
            <h1 className="text-[20px] font-extrabold">انتخاب نقش</h1>
          </div>
          <div className="flex-1 space-y-3 overflow-auto p-4">
            {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}
            <p className="text-[14px] text-[#4d5f58]">نقش خود را برای این شیفت انتخاب کنید:</p>
            {roles.map((r) => (
              <button
                key={r}
                type="button"
                onClick={async () => {
                  try {
                    await ensureSession(r);
                    setSelectedRole(r);
                    setScreen('scan');
                  } catch (err) {
                    setNotice({ tone: 'error', text: translateOperationalError(err) });
                  }
                }}
                className="w-full rounded-2xl border border-[#dce6e1] bg-white p-4 text-right transition hover:border-[#35a17b]"
              >
                <div className="text-[16px] font-extrabold text-[#17342d]">{roleLabel(r)}</div>
                <div className="mt-0.5 font-mono text-[13px] text-[#4d5f58]">{r}</div>
              </button>
            ))}
            <button type="button" onClick={logout} className="min-h-[44px] w-full rounded-xl border border-[#efc4c4] bg-white py-2.5 text-[14px] font-bold text-[#a62b2b]">
              خروج
            </button>
          </div>
        </div>
      </main>
    );
  }

  const mutateOrQueue = async (
    label: string,
    method: 'POST' | 'PATCH' | 'DELETE',
    path: string,
    body: unknown,
    successMsg: string,
  ) => {
    setBusy(true);
    setNotice(null);
    const idempotencyKey = newIdempotencyKey();
    const initiatingToken = token;
    try {
      const queued = await enqueueMutation(queueScope, label, method, path, body, idempotencyKey);
      setQueue(queued);
      if (!navigator.onLine) {
        setOnline(false);
        setNotice({ tone: 'warn', text: `اتصال قطع است؛ عملیات «${label}» در صف ذخیره شد و هنوز ثبت نشده است.` });
        return;
      }
      const result = await flushQueue(api, queueScope, claims.site || '', () => activeToken.current === initiatingToken && !!claims.exp && claims.exp * 1000 > Date.now());
      setQueue(result.remaining);
      if (result.remaining.some(item => item.idempotencyKey === idempotencyKey)) {
        setNotice({ tone: 'warn', text: 'عملیات در صف باقی مانده و هنوز ثبت نشده است.' });
      } else {
        setNotice({ tone: 'success', text: successMsg });
        await loadAll();
      }
    } catch (error) {
      setNotice({ tone: 'error', text: translateOperationalError(error) });
    } finally {
      setBusy(false);
    }
  };

  const handleScanLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = scanField.value.trim();
    if (!code) return;
    setBusy(true);
    setNotice(null);
    try {
      const found = await api.traceSearch(code);
      setTraceMatch(found);
      setRecentScans((prev) => [
        { id: code, type: found?.matchedObject?.type || 'QR', time: new Date().toLocaleTimeString('fa-IR-u-nu-latn') },
        ...prev.slice(0, 4),
      ]);
    } catch (err) {
      setNotice({ tone: 'error', text: translateOperationalError(err) });
      setTraceMatch(null);
    } finally {
      setBusy(false);
    }
  };

  const pdaScreenHeader: Record<PDAScreen, { title: string; subtitle: string }> = {
    scan: { title: 'اسکن QR', subtitle: 'اسکن سریع ظرف یا محموله' },
    tasks: { title: 'کارهای من', subtitle: `${claims.name || claims.username || 'اپراتور'} · ${roleLabel(selectedRole)}` },
    inventory: { title: 'موجودی سیار', subtitle: 'بررسی موجودی در محل' },
    shipping: { title: 'ارسال', subtitle: 'بارگیری و تأیید ارسال' },
    consumables: { title: 'اقلام مصرفی', subtitle: 'درخواست و تحویل مواد مصرفی' },
    transfer: { title: 'انتقال داخلی', subtitle: 'جابجایی موجودی بین مکان‌ها' },
    queue: { title: 'صف آفلاین', subtitle: 'داده‌های در انتظار ارسال به سرور' },
  };

  const tabs: Array<{ id: PDAScreen; label: string; icon: React.ReactNode }> = [
    { id: 'scan', label: 'اسکن', icon: <ScanIcon size={18} /> },
    { id: 'tasks', label: 'کارها', icon: <TasksIcon size={18} /> },
    { id: 'inventory', label: 'موجودی', icon: <InventoryIcon size={18} /> },
    { id: 'shipping', label: 'ارسال', icon: <ShippingIcon size={18} /> },
    { id: 'consumables', label: 'مصرفی', icon: <ConsumablesIcon size={18} /> },
    { id: 'transfer', label: 'انتقال', icon: <TransferIcon size={18} /> },
  ];

  const filteredInv = invSearch.trim()
    ? inventory.filter((b) => [b.code, b.product, b.zone, b.grade].some((v) => String(v || '').toLowerCase().includes(invSearch.trim().toLowerCase())))
    : inventory;

  const filteredTasks = taskFilter === 'ALL' ? tasks : tasks.filter((t) => t.status === taskFilter);

  const totalInvKg = inventory.reduce((sum, b) => sum + Number(b.weightKg || 0), 0);

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#f4f7f5] sm:bg-[#0d2b24] sm:p-4" dir="rtl">
      <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#f4f7f5] sm:h-[min(750px,calc(100dvh-2rem))] sm:max-w-sm sm:rounded-3xl sm:border sm:border-[#1d4f40] sm:shadow-2xl">
        <header className="shrink-0 bg-[#0f382f] px-3.5 py-3 text-white sm:px-5 sm:py-4">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h1 className="truncate text-[18px] font-bold sm:text-[20px]">{pdaScreenHeader[screen].title}</h1>
              <p className="truncate text-[13px] text-[#b7cec5] sm:text-[14px]">{pdaScreenHeader[screen].subtitle}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <span className={`whitespace-nowrap rounded-full px-2 py-1 text-[12px] font-bold ${online ? 'bg-[#176b50] text-[#c9f7e4]' : 'bg-[#6b2020] text-[#ffdada]'}`}>
                {online ? '● آنلاین' : '○ آفلاین'}
              </span>
              <button type="button" onClick={() => { setPwdError(''); setShowPwdModal(true); }} className="min-h-[38px] min-w-[44px] rounded-lg bg-[#194f41] px-2.5 text-[12px] font-bold">رمز</button>
              <button type="button" onClick={logout} className="min-h-[38px] min-w-[44px] rounded-lg bg-[#6b2020] px-2.5 text-[12px] font-bold">خروج</button>
            </div>
          </div>
        </header>

        <main className="flex-1 space-y-3 overflow-x-hidden overflow-y-auto p-3.5 sm:p-4">
          {loadingData && (
            <div className="rounded-xl border border-[#d8e4df] bg-white px-3 py-2 text-center text-[13px] font-bold text-[#176b50]">
              در حال دریافت داده زنده از سرور...
            </div>
          )}
          {loadError && (
            <NoticeBanner tone="error" inline>
              <div className="flex items-center justify-between gap-2">
                <span>خطا در بارگذاری داده از سرور: {loadError}</span>
                <button type="button" onClick={() => void loadAll()} className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-[13px] font-bold text-[#a43838]">
                  تلاش مجدد
                </button>
              </div>
            </NoticeBanner>
          )}
          {restrictedSections[screen] && (
            <NoticeBanner tone="warn" inline>دسترسی این نقش به بخش «{pdaScreenHeader[screen].title}» محدود شده است (403).</NoticeBanner>
          )}
          {notice && <NoticeBanner tone={notice.tone}>{notice.text}</NoticeBanner>}

          {screen === 'scan' && (
            <div className="space-y-4">
              {/* Exact Figma 4-Corner Viewfinder Card */}
              <Card variant="pda" className="flex flex-col items-center gap-3 p-5">
                <div className="relative flex h-36 w-36 items-center justify-center rounded-2xl border-4 border-[#176b50] bg-[#f4f7f5]">
                  <div className="absolute left-2 top-2 h-6 w-6 rounded-tl-lg border-l-4 border-t-4 border-[#176b50]" />
                  <div className="absolute right-2 top-2 h-6 w-6 rounded-tr-lg border-r-4 border-t-4 border-[#176b50]" />
                  <div className="absolute bottom-2 left-2 h-6 w-6 rounded-bl-lg border-b-4 border-l-4 border-[#176b50]" />
                  <div className="absolute bottom-2 right-2 h-6 w-6 rounded-br-lg border-b-4 border-r-4 border-[#176b50]" />
                  <span className="text-[14px] font-bold text-[#4d5f58]">آماده اسکن بارکد</span>
                </div>
                <p className="text-center text-[14px] text-[#4d5f58]">بارکد را با اسکنر دستگاه اسکن کنید یا دستی وارد نمایید</p>
              </Card>

              <Card variant="pda" className="p-4">
                <h2 className="mb-3 text-[16px] font-bold text-[#18302a]">ورود دستی</h2>
                <form onSubmit={handleScanLookup} className="space-y-3">
                  <ScannerInput label="شناسه ظرف یا محموله" scanner={scanField} placeholder="مثال: CTR-001" required devSuggestedCode={containers[0]?.code} />
                  <ActionButton type="submit" disabled={busy} fullWidth>تأیید</ActionButton>
                </form>
              </Card>

              {traceMatch && (
                <Card variant="pda" className="p-4 text-[14px]">
                  <div className="flex justify-between">
                    <b>{traceMatch.matchedObject?.code || traceMatch.matchedObject?.id}</b>
                    <StatusBadge text={traceMatch.matchedObject?.type || 'OBJECT'} tone="good" />
                  </div>
                  {traceMatch.matchedObject?.type === 'CONTAINER' && (
                    <div className="mt-3 space-y-2 border-t border-[#edf2ef] pt-2">
                      <select aria-label="زون مقصد انتقال" value={quickMoveZone} onChange={(e) => setQuickMoveZone(e.target.value)} className="h-11 w-full rounded-xl border border-[#cbd9d3] px-2.5 text-[14px]">
                        {zones.map((z) => <option key={z.code} value={z.code}>{z.name || z.code}</option>)}
                      </select>
                      <ActionButton
                        disabled={busy}
                        fullWidth
                        onClick={async () => {
                          const sid = await ensureSession(selectedRole);
                          await mutateOrQueue(
                            `انتقال ${traceMatch.matchedObject.code}`,
                            'POST',
                            `/api/containers/${encodeURIComponent(traceMatch.matchedObject.id)}/move`,
                            { zone: quickMoveZone, destinationZoneCode: quickMoveZone, scannedContainerId: traceMatch.matchedObject.id, sessionId: sid },
                            `ظرف به ${quickMoveZone} منتقل شد.`,
                          );
                        }}
                      >
                        انتقال ظرف به زون
                      </ActionButton>
                    </div>
                  )}
                </Card>
              )}

              {recentScans.length > 0 && (
                <Card variant="pda" className="p-4">
                  <h4 className="mb-3 text-[15px] font-bold text-[#18302a]">اسکن‌های اخیر</h4>
                  <div className="space-y-2">
                    {recentScans.map((item, i) => (
                      <div key={i} className="flex items-center justify-between border-b border-[#edf2ef] py-2 text-[14px]">
                        <div>
                          <span className="font-mono font-bold text-[#18302a]">{item.id}</span>
                          <span className="mr-2 text-[13px] text-[#4e6059]">{item.type}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] text-[#4e6059]">{item.time}</span>
                          <StatusBadge text="OK" tone="good" />
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          )}

          {screen === 'tasks' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {([
                  ['ALL', 'همه'],
                  ['OPEN', 'باز'],
                  ['IN_PROGRESS', 'در حال انجام'],
                  ['COMPLETED', 'تکمیل'],
                ] as const).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTaskFilter(id)}
                    className={`min-h-[36px] rounded-full px-3 py-1.5 text-[13px] font-bold ${
                      taskFilter === id ? 'bg-[#176b50] text-white' : 'bg-[#e8efec] text-[#4d5f58]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {filteredTasks.length === 0 ? <EmptyState>کاری برای این فیلتر یافت نشد.</EmptyState> : filteredTasks.map((t) => (
                <Card variant="pda" key={t.id} className="p-4 text-[14px]">
                  <div className="mb-2 flex items-start justify-between">
                    <span className="font-mono text-[13px] text-[#4d5f58]">{t.code || t.id}</span>
                    <StatusBadge text={statusLabel(t.status)} tone={t.status === 'IN_PROGRESS' ? 'good' : 'warn'} />
                  </div>
                  <h2 className="mb-1 text-[16px] font-bold text-[#18302a]">{t.title}</h2>
                  <p className="mb-3 text-[14px] text-[#4d5f58]">زون: {t.zone} · اولویت: {t.priority}</p>
                  {t.status === 'OPEN' && (
                    <ActionButton fullWidth onClick={async () => { const s = await ensureSession(selectedRole); await mutateOrQueue('شروع کار', 'POST', `/api/tasks/${encodeURIComponent(t.id)}/claim`, { sessionId: s }, 'کار تخصیص یافت.'); }}>
                      شروع کار
                    </ActionButton>
                  )}
                  {t.status === 'IN_PROGRESS' && (
                    <ActionButton fullWidth onClick={() => mutateOrQueue('تکمیل کار', 'POST', `/api/tasks/${encodeURIComponent(t.id)}/complete`, {}, 'کار تکمیل شد.')}>
                      تکمیل کار
                    </ActionButton>
                  )}
                </Card>
              ))}
            </div>
          )}

          {screen === 'inventory' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <Card className="p-3"><div className="text-[13px] text-[#4d5f58]">کل موجودی</div><b className="font-mono text-[20px] text-[#176b50]">{faKg(totalInvKg)} kg</b></Card>
                <Card className="p-3"><div className="text-[13px] text-[#4d5f58]">تعداد بچ</div><b className="font-mono text-[20px] text-[#17342d]">{faKg(inventory.length)}</b></Card>
              </div>
              <input aria-label="جستجو در موجودی" value={invSearch} onChange={(e) => setInvSearch(e.target.value)} placeholder="جستجو در موجودی..." className="h-11 w-full rounded-xl border border-[#cbd9d3] bg-white px-3 text-[14px]" />
              {filteredInv.slice(0, 30).map((b) => (
                <Card key={b.id} className="p-3 text-[14px]">
                  <div className="flex justify-between">
                    <b className="font-mono">{b.code}</b>
                    <b className="font-mono text-[#176b50]">{faKg(b.weightKg)} kg</b>
                  </div>
                  <div className="mt-1 text-[13px] text-[#4d5f58]">{cleanMasterLabel(b.product)} · گرید {cleanMasterLabel(b.grade)} · {b.zone}</div>
                </Card>
              ))}
            </div>
          )}

          {screen === 'shipping' && (
            <div className="space-y-3">
              <Card className="p-4">
                <h2 className="mb-2 text-[16px] font-extrabold">اسکن کارتن برای بارگیری</h2>
                <select aria-label="انتخاب محموله خروجی" value={selectedShipId} onChange={(e) => setSelectedShipId(e.target.value)} className="mb-2 h-11 w-full rounded-xl border border-[#cbd9d3] px-2.5 text-[14px]">
                  {shipments.length === 0 && <option value="">محموله‌ای برای بارگیری موجود نیست</option>}
                  {shipments.map((s) => <option key={s.id} value={s.id}>{s.code} ({statusLabel(s.status)})</option>)}
                </select>
                <ScannerInput label="QR کارتن / بسته" scanner={cartonScanner} required />
                <div className="mt-2">
                  <ActionButton
                    disabled={busy || !selectedShipId || !cartonScanner.scanVerified}
                    fullWidth
                    onClick={async () => {
                      const sid = await ensureSession(selectedRole);
                      await mutateOrQueue(
                        `اسکن بارگیری ${cartonScanner.value}`,
                        'POST',
                        `/api/shipments/${encodeURIComponent(selectedShipId)}/scans`,
                        { packageCode: cartonScanner.value.trim(), sessionId: sid },
                        'کارتن در محموله ثبت شد.',
                      );
                      cartonScanner.clear(true);
                    }}
                  >
                    تأیید اسکن بارگیری
                  </ActionButton>
                </div>
              </Card>
              {shipments.map((s) => (
                <Card key={s.id} className="p-3 text-[14px]">
                  <div className="flex justify-between">
                    <b className="font-mono">{s.code}</b>
                    <StatusBadge text={statusLabel(s.status)} tone="neutral" />
                  </div>
                </Card>
              ))}
            </div>
          )}

          {screen === 'consumables' && (
            <div className="space-y-3">
              <Card className="p-4">
                <h2 className="mb-2 text-[16px] font-extrabold">ثبت ورود قلم مصرفی</h2>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    await mutateOrQueue(
                      'ورود قلم مصرفی',
                      'POST',
                      `/api/consumables/${encodeURIComponent(consId)}/receive`,
                      { quantity: Number(consQty), source: consSource.trim() || 'PDA' },
                      'موجودی مصرفی بروزرسانی شد.',
                    );
                    setConsQty('');
                    setConsSource('');
                  }}
                  className="space-y-2.5"
                >
                  <select aria-label="انتخاب قلم مصرفی" value={consId} onChange={(e) => setConsId(e.target.value)} className="h-11 w-full rounded-xl border border-[#cbd9d3] px-2.5 text-[14px]">
                    {consumables.length === 0 && <option value="">قلم مصرفی ثبت نشده است</option>}
                    {consumables.map((c) => <option key={c.id} value={c.id}>{c.name} ({faKg(c.quantity ?? 0)})</option>)}
                  </select>
                  <input aria-label="تعداد ورودی مصرفی" type="number" min="1" required value={consQty} onChange={(e) => setConsQty(e.target.value)} placeholder="تعداد" dir="ltr" className="h-11 w-full rounded-xl border border-[#cbd9d3] px-3 text-[14px]" />
                  <input aria-label="منبع تحویل" value={consSource} onChange={(e) => setConsSource(e.target.value)} required placeholder="منبع تحویل" className="h-11 w-full rounded-xl border border-[#cbd9d3] px-3 text-[14px]" />
                  <ActionButton type="submit" disabled={busy} fullWidth>ثبت رسید</ActionButton>
                </form>
              </Card>
              {consumables.map((c) => (
                <Card key={c.id} className="flex items-center justify-between p-3 text-[14px]">
                  <b>{c.name}</b>
                  <span className="font-mono text-[#176b50]">{faKg(c.quantity ?? 0)} {c.unit}</span>
                </Card>
              ))}
            </div>
          )}

          {screen === 'transfer' && (
            <div className="space-y-3">
              <Card className="p-4">
                <h2 className="mb-2 text-[16px] font-extrabold">انتقال ظرف بین زون‌ها</h2>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const found = containers.find((c) => c.code === transferScanner.value.trim());
                    if (!found) {
                      setNotice({ tone: 'error', text: 'ظرف اسکن‌شده یافت نشد.' });
                      return;
                    }
                    const sid = await ensureSession(selectedRole);
                    await mutateOrQueue(
                      `انتقال ${found.code}`,
                      'POST',
                      `/api/containers/${encodeURIComponent(found.id)}/move`,
                      { zone: transferZone, destinationZoneCode: transferZone, scannedContainerId: found.id, sessionId: sid, reason: transferReason },
                      `ظرف ${found.code} منتقل شد.`,
                    );
                    transferScanner.clear(true);
                    setTransferReason('');
                  }}
                  className="space-y-2.5"
                >
                  <ScannerInput label="اسکن QR ظرف" scanner={transferScanner} required devSuggestedCode={containers[0]?.code} />
                  <select aria-label="زون مقصد انتقال" value={transferZone} onChange={(e) => setTransferZone(e.target.value)} className="h-11 w-full rounded-xl border border-[#cbd9d3] px-2.5 text-[14px]">
                    {zones.length === 0 && <option value="">زونی یافت نشد</option>}
                    {zones.map((z) => <option key={z.code} value={z.code}>{z.name || z.code}</option>)}
                  </select>
                  <input aria-label="علت انتقال (اختیاری)" value={transferReason} onChange={(e) => setTransferReason(e.target.value)} placeholder="علت انتقال (اختیاری)" className="h-11 w-full rounded-xl border border-[#cbd9d3] px-3 text-[14px]" />
                  <ActionButton type="submit" disabled={busy} fullWidth>ثبت انتقال</ActionButton>
                </form>
              </Card>
              {transfers.slice(0, 5).map((tr) => (
                <Card key={tr.id} className="p-3 text-[14px]">
                  <b className="font-mono">{tr.code || tr.id}</b> · {tr.status}
                </Card>
              ))}
            </div>
          )}

          {screen === 'queue' && (
            <div className="space-y-3">
              <Card variant="pda" className="flex items-center justify-between p-3.5 text-[14px]">
                <div>
                  <div className="text-[13px] text-[#4d5f58]">وضعیت اتصال</div>
                  <b className={`text-[16px] ${online ? 'text-[#0e6242]' : 'text-[#a62b2b]'}`}>
                    {online ? 'آنلاین' : 'آفلاین'}
                  </b>
                </div>
                <div className="text-center">
                  <div className="text-[13px] text-[#4d5f58]">رکوردهای در انتظار</div>
                  <b className="font-mono text-[22px] text-[#18302a]">{faKg(queue.length)}</b>
                </div>
                <ActionButton
                  disabled={busy || queue.length === 0}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const initiatingToken = token;
                      const res = await flushQueue(api, queueScope, claims.site || '', () => activeToken.current === initiatingToken && !!claims.exp && claims.exp * 1000 > Date.now());
                      setQueue(res.remaining);
                      setNotice({ tone: res.failed ? 'warn' : 'success', text: `${res.sent} مورد ارسال شد، ${res.remaining.length} مورد باقی ماند.` });
                      await loadAll();
                    } catch (error) {
                      setNotice({ tone: 'error', text: translateOperationalError(error) });
                    } finally { setBusy(false); }
                  }}
                >
                  همگام‌سازی
                </ActionButton>
              </Card>
              {queue.length === 0 ? <EmptyState>صف آفلاین خالی است.</EmptyState> : queue.map((q) => (
                <Card variant="pda" key={q.id} className="p-3 text-[14px]">
                  <div className="flex items-center justify-between gap-2">
                    <b>{q.label}</b>
                    <button
                      type="button"
                      disabled={busy}
                      aria-label={`حذف ${q.label}`}
                      title="حذف"
                      onClick={() => setPendingQueueRemove(q)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#a62b2b] hover:bg-[#fbe8e8]"
                    >
                      <TrashIcon size={15} />
                    </button>
                  </div>
                  <div className="mt-1 text-[13px] text-[#4e6059]">{dtTehran(q.createdAt)}</div>
                  {q.lastError && <div className="mt-1 text-[13px] text-[#a62b2b]">{q.lastError}</div>}
                </Card>
              ))}
              <ConfirmModal
                open={Boolean(pendingQueueRemove)}
                title="حذف عملیات از صف آفلاین"
                message={`آیا عملیات «${pendingQueueRemove?.label || ''}» از صف آفلاین حذف شود؟`}
                confirmLabel="حذف"
                busy={busy}
                onCancel={() => setPendingQueueRemove(null)}
                onConfirm={async () => {
                  if (!pendingQueueRemove) return;
                  try {
                    setQueue(await removeQueued(queueScope, pendingQueueRemove.id));
                    setPendingQueueRemove(null);
                  } catch (error) {
                    setNotice({ tone: 'error', text: translateOperationalError(error) });
                  }
                }}
              />
            </div>
          )}
        </main>

        <nav className="flex shrink-0 border-t border-[#d8e4df] bg-white" aria-label="ناوبری تب‌های PDA">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-current={screen === t.id ? 'page' : undefined}
              onClick={() => setScreen(t.id)}
              className={`flex min-h-[50px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-0.5 py-2 transition-colors ${screen === t.id ? 'text-[#176b50]' : 'text-[#4d5f58]'}`}
            >
              <span className="leading-none">{t.icon}</span>
              <span className="max-w-full truncate text-[11px] font-bold">{t.label}</span>
              {screen === t.id && <div className="mt-0.5 h-1 w-1 rounded-full bg-[#176b50]" />}
            </button>
          ))}
          <button
            type="button"
            aria-current={screen === 'queue' ? 'page' : undefined}
            onClick={() => setScreen('queue')}
            className={`relative flex min-h-[50px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 px-0.5 py-2 transition-colors ${screen === 'queue' ? 'text-[#176b50]' : 'text-[#4d5f58]'}`}
          >
            <span className="leading-none"><QueueIcon size={18} /></span>
            <span className="max-w-full truncate text-[11px] font-bold">صف</span>
            {screen === 'queue' && <div className="mt-0.5 h-1 w-1 rounded-full bg-[#176b50]" />}
            {queue.length > 0 && (
              <div className="absolute left-0.5 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#b42318] px-1">
                <span className="text-[10px] font-extrabold text-white">{queue.length}</span>
              </div>
            )}
          </button>
        </nav>
      </div>

      <ModalDialog open={showPwdModal} title="تغییر رمز عبور" onClose={() => setShowPwdModal(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setPwdBusy(true);
            setPwdError('');
            try {
              await changePassword(curPwd, newPwd);
              setCurPwd('');
              setNewPwd('');
              setShowPwdModal(false);
              setNotice({ tone: 'success', text: 'رمز عبور با موفقیت تغییر یافت.' });
            } catch (err) {
              setPwdError(translateOperationalError(err));
            } finally {
              setPwdBusy(false);
            }
          }}
          className="space-y-3"
        >
          {pwdError && <NoticeBanner tone="error" inline>{pwdError}</NoticeBanner>}
          <label className="block text-[13px] font-bold text-[#3a554c]">
            رمز عبور فعلی
            <input type="password" value={curPwd} onChange={(e) => setCurPwd(e.target.value)} required placeholder="رمز فعلی" dir="ltr" className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] px-3" />
          </label>
          <label className="block text-[13px] font-bold text-[#3a554c]">
            رمز عبور جدید (حداقل 8 کاراکتر)
            <input type="password" minLength={8} value={newPwd} onChange={(e) => setNewPwd(e.target.value)} required placeholder="رمز جدید" dir="ltr" className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] px-3" />
          </label>
          <ActionButton type="submit" loading={pwdBusy} fullWidth>{pwdBusy ? 'در حال ثبت...' : 'تغییر رمز'}</ActionButton>
        </form>
      </ModalDialog>
    </div>
  );
}

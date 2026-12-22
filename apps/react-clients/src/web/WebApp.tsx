import React, { useState } from 'react';
import { useAuth } from '../core/auth';
import { isLocalTestHost } from '../core/env';
import { translateOperationalError } from '../core/format';
import { TsMark } from '../shared/BrandMark';
import { ActionButton, Card, ModalDialog, NoticeBanner } from '../shared/UIPrimitives';
import { DashboardScreen } from './screens/DashboardScreen';
import {
  WebAuditScreen,
  WebCloudScreen,
  WebConfigScreen,
  WebMasterDataScreen,
  WebOverridesScreen,
  WebSystemScreen,
  WebTraceScreen,
  WebUsersScreen,
} from './screens/GovernanceAndSystemScreens';
import {
  WebFreshExportScreen,
  WebInventoryMovementScreen,
  WebInventoryScreen,
  WebPackagingScreen,
  WebProductionScreen,
  WebReceivingScreen,
  WebShipmentsScreen,
} from './screens/OperationsScreens';
import {
  WebConsumablesScreen,
  WebContainersScreen,
  WebPrintingScreen,
  WebQualityScreen,
  WebTasksScreen,
} from './screens/QualityAndResourcesScreens';
import { getActiveSidebarSection, isScreenAllowed, isSectionAllowed, SIDEBAR_SECTIONS, WEB_SCREEN_LABELS, type WebScreen } from './webNav';

function WebLogin() {
  const { login, deviceId, setDeviceId } = useAuth();
  const showLocalHint = isLocalTestHost();
  const [username, setUsername] = useState(showLocalHint ? 'admin' : '');
  const [password, setPassword] = useState(showLocalHint ? 'storemesh-demo' : '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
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

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#102b23] p-4" dir="rtl">
      <Card className="w-full max-w-[420px] p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="h-12 w-11 shrink-0">
            <TsMark className="h-full w-full" />
          </div>
          <div>
            <div className="text-[13px] font-bold tracking-wider text-[#176b50]">TSTOCK PLATFORM</div>
            <h1 className="text-[20px] font-extrabold text-[#17342d]">ورود به مرکز عملیات وب</h1>
          </div>
        </div>
        {error && <div className="mb-3"><NoticeBanner tone="error">{error}</NoticeBanner></div>}
        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="block text-[14px] font-bold text-[#3a554c]">
            کد دستگاه ثبت‌شده
            <input
              value={deviceId}
              onChange={(e) => setDeviceId(e.target.value)}
              required
              placeholder="مثال: LOCAL-WEB-01"
              dir="ltr"
              className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 font-mono text-[14px]"
            />
          </label>
          <label className="block text-[14px] font-bold text-[#3a554c]">
            نام کاربری
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoComplete="username"
              dir="ltr"
              className="mt-1 h-12 w-full rounded-xl border border-[#cbd9d3] px-3 text-[15px]"
            />
          </label>
          <label className="block text-[14px] font-bold text-[#3a554c]">
            رمز عبور
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              dir="ltr"
              className="mt-1 h-12 w-full rounded-xl border border-[#cbd9d3] px-3 text-[15px]"
            />
          </label>
          <ActionButton type="submit" disabled={busy} fullWidth>
            {busy ? 'در حال ورود...' : 'ورود امن'}
          </ActionButton>
          {showLocalHint && (
            <p className="text-center text-[13px] text-[#718079]">حساب توسعه محلی: admin / storemesh-demo</p>
          )}
        </form>
      </Card>
    </div>
  );
}

export function WebApp() {
  const { token, claims, changePassword, logout } = useAuth();
  const [screen, setScreen] = useState<WebScreen>('receiving');
  const [history, setHistory] = useState<WebScreen[]>([]);
  const [productionHomeKey, setProductionHomeKey] = useState(0);
  const [showPwdModal, setShowPwdModal] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [curPwd, setCurPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [pwdMsg, setPwdMsg] = useState('');

  if (!token) {
    return <WebLogin />;
  }

  const navigate = (next: WebScreen) => {
    if (!isScreenAllowed(next)) return;
    setMenuOpen(false);
    if (next === 'production') setProductionHomeKey((v) => v + 1);
    if (next === screen) return;
    setHistory((prev) => [...prev.slice(-20), screen]);
    setScreen(next);
  };

  const goBack = () => {
    if (!history.length) return;
    const prevScreen = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setScreen(prevScreen);
  };

  const activeSection = getActiveSidebarSection(screen);
  const title = WEB_SCREEN_LABELS[screen];
  const subtitle = `Web / ${screen}`;

  function renderScreen() {
    switch (screen) {
      case 'dashboard': return <DashboardScreen onNavigate={navigate} />;
      case 'receiving': return <WebReceivingScreen />;
      case 'containers': return <WebContainersScreen />;
      case 'inventory': return <WebInventoryScreen />;
      case 'inventory-movement': return <WebInventoryMovementScreen />;
      case 'production': return <WebProductionScreen key={productionHomeKey} />;
      case 'fresh-export': return <WebFreshExportScreen />;
      case 'quality': return <WebQualityScreen />;
      case 'packaging': return <WebPackagingScreen />;
      case 'consumables': return <WebConsumablesScreen />;
      case 'shipments': return <WebShipmentsScreen />;
      case 'trace': return <WebTraceScreen />;
      case 'tasks': return <WebTasksScreen />;
      case 'printing': return <WebPrintingScreen />;
      case 'config': return <WebConfigScreen />;
      case 'master-data': return <WebMasterDataScreen onCreateBasket={() => navigate('containers')} />;
      case 'users': return <WebUsersScreen />;
      case 'overrides': return <WebOverridesScreen />;
      case 'audit': return <WebAuditScreen />;
      case 'cloud': return <WebCloudScreen />;
      case 'system': return <WebSystemScreen />;
      default: return <DashboardScreen onNavigate={navigate} />;
    }
  }

  return (
    <div className="web-app flex h-screen min-h-screen w-full flex-col bg-[#f4f7f5] text-[#18302a]">
      {/* Exact Figma Full-Width Dark Green TopBar */}
      <header className="flex h-[60px] shrink-0 items-center justify-between bg-[#0f382f] px-5 text-white" dir="rtl">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            className="web-menu-btn"
            aria-label="باز کردن منو"
            onClick={() => setMenuOpen(true)}
          >
            ☰
          </button>
          {history.length > 0 && (
            <button
              type="button"
              onClick={goBack}
              className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-[13px] font-bold text-white hover:bg-white/20"
            >
              → بازگشت
            </button>
          )}
          <span className="text-[17px] font-bold text-white">{title}</span>
          <span className="web-topbar-res text-[15px] text-[#adc8bf]">· {subtitle}</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden rounded-lg bg-white/10 px-2.5 py-1 text-[13px] text-[#d8ebe4] sm:inline-block">
            {claims.name || claims.username || 'اپراتور'}
          </span>
          <button
            type="button"
            onClick={() => setShowPwdModal(true)}
            className="rounded-lg border border-white/20 px-2.5 py-1 text-[13px] font-bold text-white hover:bg-white/10"
          >
            تغییر رمز
          </button>
          <button
            type="button"
            onClick={logout}
            className="rounded-lg bg-[#c6a45c] px-3 py-1 text-[13px] font-bold text-[#17342d]"
          >
            خروج
          </button>
        </div>
      </header>

      {/* Main Figma Grid: Content Left, Sidebar Right */}
      <div className="web-layout grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_220px] overflow-hidden" dir="ltr">
        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#f4f7f5]">
          {activeSection && activeSection.screens.length > 1 && (
            <div className="web-subnav shrink-0 border-b border-[#d8e4df] bg-[#f4f7f5]">
              <div className="flex flex-nowrap gap-1 overflow-x-auto px-4 pb-2 pt-3" dir="rtl">
                {activeSection.screens.map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={!isScreenAllowed(s)}
                    onClick={() => navigate(s)}
                    className={`shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-[14px] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                      s === screen
                        ? 'bg-[#176b50] text-white'
                        : 'bg-[#e8efec] text-[#718079] hover:bg-[#d0e0da]'
                    }`}
                  >
                    {WEB_SCREEN_LABELS[s] || s}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-auto p-5" dir="rtl">
            {renderScreen()}
          </div>
        </main>

        {menuOpen && (
          <button
            type="button"
            className="web-backdrop"
            aria-label="بستن منو"
            onClick={() => setMenuOpen(false)}
          />
        )}
        <aside className={`web-sidebar flex min-h-full w-[220px] shrink-0 flex-col bg-[#133a31] px-3 py-4 ${menuOpen ? 'open' : ''}`} dir="rtl">
          <button
            type="button"
            className="web-sidebar-close"
            onClick={() => setMenuOpen(false)}
          >
            بستن منو ×
          </button>
          <div className="mb-5 h-11 w-10 self-start">
            <TsMark className="h-full w-full" />
          </div>
          {SIDEBAR_SECTIONS.map((sec) => {
            const isActive = activeSection?.item === sec.item;
            return (
              <button
                key={sec.item}
                type="button"
                disabled={!isSectionAllowed(sec.item)}
                onClick={() => navigate(sec.item === 'config' ? 'master-data' : sec.screens[0])}
                className={`mb-0.5 w-full rounded-lg px-3 py-2 text-right text-[15px] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                  isActive
                    ? 'border-r-2 border-[#c6a45c] bg-[rgba(255,255,255,0.08)] text-white'
                    : 'text-[#b7cec5] hover:bg-[rgba(255,255,255,0.05)] hover:text-white'
                }`}
              >
                {sec.label}
              </button>
            );
          })}
        </aside>
      </div>

      <ModalDialog open={showPwdModal} title="تغییر رمز عبور" onClose={() => setShowPwdModal(false)} maxWidthClass="max-w-[420px]">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setPwdMsg('');
            try {
              await changePassword(curPwd, newPwd);
              setShowPwdModal(false);
              setCurPwd('');
              setNewPwd('');
            } catch (err) {
              setPwdMsg(translateOperationalError(err));
            }
          }}
          className="space-y-3"
        >
          {pwdMsg && <NoticeBanner tone="error">{pwdMsg}</NoticeBanner>}
          <input
            type="password"
            required
            value={curPwd}
            onChange={(e) => setCurPwd(e.target.value)}
            placeholder="رمز فعلی"
            dir="ltr"
            className="h-11 w-full rounded-lg border border-[#cbd9d3] px-3 text-[15px]"
          />
          <input
            type="password"
            required
            minLength={8}
            value={newPwd}
            onChange={(e) => setNewPwd(e.target.value)}
            placeholder="رمز جدید (حداقل ۸ کاراکتر)"
            dir="ltr"
            className="h-11 w-full rounded-lg border border-[#cbd9d3] px-3 text-[15px]"
          />
          <ActionButton type="submit" fullWidth>
            ثبت رمز جدید
          </ActionButton>
        </form>
      </ModalDialog>
    </div>
  );
}

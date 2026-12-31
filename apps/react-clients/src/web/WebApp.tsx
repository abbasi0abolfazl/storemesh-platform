import React, { useState } from 'react';
import { useAuth } from '../core/auth';
import { isLocalTestHost } from '../core/env';
import { translateOperationalError } from '../core/format';
import { TsMark } from '../shared/BrandMark';
import { ActionButton, Card, MenuIcon, ModalDialog, NoticeBanner } from '../shared/UIPrimitives';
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
import {
  getActiveSidebarSection,
  isScreenAllowed,
  isSectionAllowed,
  resolveInitialWebMode,
  SIDEBAR_SECTIONS,
  WEB_SCREEN_LABELS,
  type WebMode,
  type WebScreen,
  type WebTerminalStationId,
} from './webNav';
import { WebTerminalWorkspace } from './WebTerminalMode';

function WebLogin() {
  const { login } = useAuth();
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
    <main className="flex min-h-[100dvh] items-center justify-center overflow-x-hidden bg-[#102b23] p-4" dir="rtl">
      <Card className="w-full max-w-[420px] p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="h-12 w-11 shrink-0">
            <TsMark className="h-full w-full" />
          </div>
          <div className="min-w-0">
            <div className="text-[12px] font-bold tracking-wider text-[#176b50]">TSTOCK PLATFORM</div>
            <h1 className="text-[19px] font-extrabold text-[#17342d] sm:text-[21px]">ورود به مرکز عملیات وب</h1>
          </div>
        </div>
        {error && <div className="mb-3"><NoticeBanner tone="error">{error}</NoticeBanner></div>}
        <form onSubmit={handleSubmit} className="space-y-3">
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
          <ActionButton type="submit" disabled={busy} fullWidth className="h-12">
            {busy ? 'در حال ورود...' : 'ورود امن'}
          </ActionButton>
          {showLocalHint && (
            <p className="text-center text-[13px] text-[#4d5f58]">حساب توسعه محلی: admin / storemesh-demo</p>
          )}
        </form>
      </Card>
    </main>
  );
}

const WEB_MODE_STORAGE_KEY = 'storemesh_web_mode';

function readInitialWebMode(): WebMode {
  try {
    const search = typeof window !== 'undefined' ? window.location.search : '';
    const stored = typeof window !== 'undefined' ? sessionStorage.getItem(WEB_MODE_STORAGE_KEY) || '' : '';
    return resolveInitialWebMode(search, stored);
  } catch {
    return 'management';
  }
}

export function WebApp() {
  const { token, claims, changePassword, logout, setActiveStation } = useAuth();
  const [webMode, setWebModeState] = useState<WebMode>(() => readInitialWebMode());
  const [terminalLaunch, setTerminalLaunch] = useState<{
    station: WebTerminalStationId | null;
    editDeliveryId?: string;
  }>({ station: null });
  const [screen, setScreen] = useState<WebScreen>('dashboard');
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

  const switchMode = (nextMode: WebMode) => {
    setMenuOpen(false);
    if (nextMode === 'management') {
      setActiveStation('');
    }
    setWebModeState(nextMode);
    try {
      sessionStorage.setItem(WEB_MODE_STORAGE_KEY, nextMode);
    } catch {
      // ignore storage errors
    }
  };

  const openTerminalMode = (station?: WebTerminalStationId, editDeliveryId = '') => {
    setTerminalLaunch({ station: station ?? null, editDeliveryId });
    switchMode('terminal');
  };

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
  const title = webMode === 'terminal' ? 'حالت ترمینال وب' : WEB_SCREEN_LABELS[screen];

  function renderScreen() {
    switch (screen) {
      case 'dashboard': return <DashboardScreen onNavigate={navigate} onOpenTerminalStation={openTerminalMode} />;
      case 'receiving': return <WebReceivingScreen onOpenTerminalStation={openTerminalMode} />;
      case 'containers': return <WebContainersScreen />;
      case 'inventory': return <WebInventoryScreen />;
      case 'inventory-movement': return <WebInventoryMovementScreen />;
      case 'production': return <WebProductionScreen key={productionHomeKey} onOpenTerminalStation={openTerminalMode} />;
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
      default: return <DashboardScreen onNavigate={navigate} onOpenTerminalStation={openTerminalMode} />;
    }
  }

  return (
    <div className="web-app flex h-[100dvh] min-h-[100dvh] w-full flex-col bg-[#f4f7f5] text-[#18302a]">
      {/* Exact Figma Full-Width Dark Green TopBar */}
      <header className="flex min-h-[56px] shrink-0 items-center justify-between gap-2 bg-[#0f382f] px-3 text-white sm:h-[60px] sm:px-5" dir="rtl">
        <div className="flex min-w-0 items-center gap-2">
          {webMode === 'management' && (
            <button
              type="button"
              className="web-menu-btn shrink-0"
              aria-label="باز کردن منو"
              onClick={() => setMenuOpen(true)}
            >
              <MenuIcon size={20} />
            </button>
          )}
          {webMode === 'management' && history.length > 0 && (
            <button
              type="button"
              onClick={goBack}
              className="min-h-[40px] shrink-0 whitespace-nowrap rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-[12px] font-bold text-white hover:bg-white/20 sm:min-h-[36px] sm:text-[13px]"
            >
              → بازگشت
            </button>
          )}
          <h1 className="truncate text-[15px] font-bold text-white sm:text-[17px]">{title}</h1>
          <span className="web-topbar-res shrink-0 text-[13px] text-[#b7cec5]">· سامانه مدیریت عملیات انبار</span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div
            role="group"
            aria-label="انتخاب حالت وب"
            className="inline-flex items-center rounded-xl border border-white/20 bg-white/10 p-0.5"
          >
            <button
              type="button"
              aria-pressed={webMode === 'management'}
              onClick={() => switchMode('management')}
              className={`min-h-[32px] whitespace-nowrap rounded-lg px-2.5 py-1 text-[12px] font-bold transition-colors sm:px-3 sm:text-[13px] ${
                webMode === 'management'
                  ? 'bg-white text-[#0f382f] shadow-sm'
                  : 'text-[#d8ebe4] hover:bg-white/10'
              }`}
            >
              پنل مدیریتی
            </button>
            <button
              type="button"
              aria-pressed={webMode === 'terminal'}
              onClick={() => switchMode('terminal')}
              className={`min-h-[32px] whitespace-nowrap rounded-lg px-2.5 py-1 text-[12px] font-bold transition-colors sm:px-3 sm:text-[13px] ${
                webMode === 'terminal'
                  ? 'bg-[#c6a45c] text-[#17342d] shadow-sm'
                  : 'text-[#d8ebe4] hover:bg-white/10'
              }`}
            >
              حالت ترمینال
            </button>
          </div>
          <span className="hidden rounded-lg bg-white/10 px-2.5 py-1 text-[13px] text-[#d8ebe4] md:inline-block">
            {claims.name || claims.username || 'اپراتور'}
          </span>
          <button
            type="button"
            onClick={() => setShowPwdModal(true)}
            className="hidden min-h-[36px] whitespace-nowrap rounded-lg border border-white/20 px-2.5 py-1 text-[13px] font-bold text-white hover:bg-white/10 lg:inline-flex lg:items-center"
          >
            تغییر رمز
          </button>
          <button
            type="button"
            onClick={logout}
            className="min-h-[40px] whitespace-nowrap rounded-lg bg-[#c6a45c] px-3 py-1 text-[12px] font-bold text-[#17342d] sm:min-h-[36px] sm:text-[13px]"
          >
            خروج
          </button>
        </div>
      </header>

      {webMode === 'terminal' ? (
        <WebTerminalWorkspace
          initialStation={terminalLaunch.station}
          initialEditDeliveryId={terminalLaunch.editDeliveryId}
          onConsumedLaunchRequest={() => setTerminalLaunch({ station: null, editDeliveryId: '' })}
        />
      ) : (
        <>
          {/* Main Figma Grid: Content Left, Sidebar Right */}
          <div className="web-layout grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_220px] overflow-hidden" dir="ltr">
            <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#f4f7f5]">
              {activeSection && activeSection.screens.length > 1 && (
                <div className="web-subnav shrink-0 border-b border-[#d8e4df] bg-[#f4f7f5]">
                  <div className="flex flex-nowrap gap-1.5 overflow-x-auto px-4 pb-2 pt-3" dir="rtl">
                    {activeSection.screens.map((s) => (
                      <button
                        key={s}
                        type="button"
                        disabled={!isScreenAllowed(s)}
                        aria-current={s === screen ? 'page' : undefined}
                        onClick={() => navigate(s)}
                        className={`min-h-[36px] shrink-0 whitespace-nowrap rounded-full px-4 py-1.5 text-[14px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                          s === screen
                            ? 'bg-[#176b50] text-white'
                            : 'bg-[#e8efec] text-[#4d5f58] hover:bg-[#d0e0da]'
                        }`}
                      >
                        {WEB_SCREEN_LABELS[s] || s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div className="min-h-0 flex-1 overflow-auto p-5" dir="rtl">
                <div className="mx-auto w-full max-w-[1360px]">
                  {renderScreen()}
                </div>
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
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setShowPwdModal(true);
                }}
                className="mt-auto rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-right text-[14px] font-bold text-[#d8ebe4] hover:bg-white/10 sm:hidden"
              >
                تغییر رمز عبور
              </button>
            </aside>
          </div>

          {!menuOpen && (
            <nav
              className="web-bottom-nav fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#d8e4df] bg-white/95 px-1 py-1 backdrop-blur-sm"
              dir="rtl"
              aria-label="ناوبری سریع موبایل"
            >
              {(
                [
                  { id: 'dashboard', label: 'داشبورد', icon: '⌂' },
                  { id: 'receiving', label: 'دریافت', icon: '↓' },
                  { id: 'production', label: 'سورتینگ', icon: '⇥' },
                  { id: 'inventory', label: 'موجودی', icon: '◫' },
                ] as Array<{ id: WebScreen; label: string; icon: string }>
              ).map((item) => {
                const active = screen === item.id;
                const allowed = isScreenAllowed(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={!allowed}
                    aria-disabled={!allowed || undefined}
                    title={!allowed ? 'در این نسخه غیرفعال است' : undefined}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => navigate(item.id)}
                    className={`flex min-h-[46px] flex-col items-center justify-center rounded-lg text-[11px] font-bold transition-colors disabled:opacity-35 ${
                      active ? 'bg-[#e8f4ee] text-[#176b50]' : 'text-[#4d5f58]'
                    }`}
                  >
                    <span aria-hidden="true" className="mb-0.5 text-[15px] leading-none">{item.icon}</span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                className="flex min-h-[46px] flex-col items-center justify-center rounded-lg text-[11px] font-bold text-[#4d5f58]"
              >
                <span className="mb-0.5 leading-none"><MenuIcon size={16} /></span>
                <span>منو</span>
              </button>
            </nav>
          )}
        </>
      )}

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
          <label className="block text-[13px] font-bold text-[#3a554c]">
            رمز عبور فعلی
            <input
              type="password"
              required
              value={curPwd}
              onChange={(e) => setCurPwd(e.target.value)}
              placeholder="رمز فعلی"
              dir="ltr"
              className="mt-1 h-11 w-full rounded-lg border border-[#cbd9d3] px-3 text-[15px]"
            />
          </label>
          <label className="block text-[13px] font-bold text-[#3a554c]">
            رمز عبور جدید (حداقل 8 کاراکتر)
            <input
              type="password"
              required
              minLength={8}
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
              placeholder="رمز جدید (حداقل 8 کاراکتر)"
              dir="ltr"
              className="mt-1 h-11 w-full rounded-lg border border-[#cbd9d3] px-3 text-[15px]"
            />
          </label>
          <ActionButton type="submit" fullWidth>
            ثبت رمز جدید
          </ActionButton>
        </form>
      </ModalDialog>
    </div>
  );
}

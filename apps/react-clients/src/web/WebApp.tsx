import React, { useState } from 'react';
import { useAuth } from '../core/auth';
import { isLocalTestHost } from '../core/env';
import { translateOperationalError } from '../core/format';
import { TsMark } from '../shared/BrandMark';
import { ActionButton, MenuIcon, ModalDialog, NoticeBanner } from '../shared/UIPrimitives';
import warehouseImg from '../sender/warehouse-vector.svg';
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
  const { login } = useAuth();
  const showLocalHint = isLocalTestHost();
  const [username, setUsername] = useState(showLocalHint ? 'admin' : '');
  const [password, setPassword] = useState(showLocalHint ? 'storemesh-demo' : '');
  const [showPass, setShowPass] = useState(false);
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
    <main className="min-h-[100dvh] w-full bg-[#eef4f1] px-3 py-4 sm:px-6 sm:py-8 flex flex-col justify-center" dir="rtl">
      <div className="mx-auto w-full max-w-[960px]">
        <section className="overflow-hidden rounded-[24px] border border-[#d4e2dc] bg-white shadow-[0_18px_48px_rgba(15,56,47,0.12)] md:grid md:grid-cols-[1.02fr_1fr]">
          <header className="relative h-[200px] overflow-hidden bg-gradient-to-br from-[#164b3e] via-[#0f382f] to-[#08221c] text-white sm:h-[240px] md:h-auto md:min-h-[460px]">
            <div className="pointer-events-none absolute -left-12 -top-12 h-52 w-52 rounded-full bg-[#d4b455]/15 blur-2xl" />
            <img
              src={warehouseImg}
              alt=""
              className="pointer-events-none absolute right-0 top-0 h-auto w-[48%] translate-x-[8%] -translate-y-[5.5%] sm:w-[44%] md:w-[82%] md:translate-x-[6%]"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#08221c] via-[#08221c]/92 to-transparent md:h-40" />
            <div className="relative z-10 flex h-full items-end justify-between gap-3 p-4 sm:p-6 md:flex-col md:items-start md:justify-end md:p-7">
              <div className="flex items-end gap-3 md:w-full">
                <div className="h-12 w-12 shrink-0 rounded-2xl shadow-[0_6px_18px_rgba(0,0,0,0.22)] sm:h-14 sm:w-14 md:h-[68px] md:w-[68px]">
                  <TsMark className="h-full w-full" />
                </div>
                <div className="min-w-0 flex-1 text-right">
                  <h1 className="text-[21px] font-extrabold tracking-tight sm:text-[26px] md:text-[30px]">مرکز عملیات وب</h1>
                  <p className="mt-0.5 text-[11px] font-semibold tracking-wide text-[#e0c164] sm:text-[13px]">
                    TStock · ULTRUFFLE WAREHOUSE
                  </p>
                </div>
              </div>
              <p className="hidden text-[13px] leading-6 text-[#bfd6cd] md:block">
                مدیریت یکپارچه دریافت، تولید، موجودی، کنترل کیفیت، ارسال و رهگیری محموله‌ها.
              </p>
            </div>
          </header>

          <form onSubmit={handleSubmit} className="flex flex-col justify-center space-y-4 p-5 sm:space-y-5 sm:p-7">
            <div>
              <h2 className="text-[19px] font-extrabold text-[#17342d] sm:text-[23px]">ورود به وب</h2>
              <p className="mt-1 text-[13px] text-[#4d5f58]">برای مدیریت عملیات، وارد حساب کاربری خود شوید.</p>
            </div>

            {error && (
              <div className="rounded-xl border border-[#f5c7c7] bg-[#fdecec] px-3.5 py-2.5 text-[13px] font-bold text-[#a62b2b]" role="alert">
                {error}
              </div>
            )}

            <label className="block text-[14px] font-bold text-[#3c564e]">
              نام کاربری
              <div className="relative mt-1.5">
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#4d5f58]" aria-hidden="true">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </span>
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  dir="ltr"
                  autoComplete="username"
                  placeholder="username"
                  className="h-12 w-full rounded-xl border border-[#cfdcd6] bg-[#fbfdfc] pl-3.5 pr-11 text-[16px] text-[#18302a] transition focus:border-[#176b50] focus:bg-white focus:ring-3 focus:ring-[#176b50]/15 sm:h-13 sm:text-[15px]"
                />
              </div>
            </label>

            <label className="block text-[14px] font-bold text-[#3c564e]">
              رمز عبور
              <div className="relative mt-1.5">
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#4d5f58]" aria-hidden="true">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </span>
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  dir="ltr"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="h-12 w-full rounded-xl border border-[#cfdcd6] bg-[#fbfdfc] pl-11 pr-11 text-[16px] text-[#18302a] transition focus:border-[#176b50] focus:bg-white focus:ring-3 focus:ring-[#176b50]/15 sm:h-13 sm:text-[15px]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'مخفی کردن رمز عبور' : 'نمایش رمز عبور'}
                  className="absolute left-1.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-[#4d5f58] transition hover:bg-[#edf4f1] hover:text-[#17342d]"
                >
                  {showPass ? (
                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </label>

            <button
              type="submit"
              disabled={busy}
              className="h-12 w-full rounded-xl bg-[#176b50] text-[16px] font-extrabold text-white shadow-[0_6px_18px_rgba(23,107,80,0.28)] transition hover:bg-[#135942] active:scale-[0.99] disabled:opacity-60 sm:h-13 sm:text-[17px]"
            >
              {busy ? 'در حال ورود...' : 'ورود به سامانه'}
            </button>

            {showLocalHint && (
              <p className="text-center text-[13px] text-[#4d5f58]">حساب توسعه محلی: admin / storemesh-demo</p>
            )}
          </form>
        </section>
      </div>
    </main>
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
    <div className="web-app flex h-[100dvh] min-h-[100dvh] w-full flex-col bg-[#f4f7f5] text-[#18302a]">
      {/* Exact Figma Full-Width Dark Green TopBar */}
      <header className="flex min-h-[56px] shrink-0 items-center justify-between gap-2 bg-[#0f382f] px-3 text-white sm:h-[60px] sm:px-5" dir="rtl">
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            className="web-menu-btn shrink-0"
            aria-label="باز کردن منو"
            onClick={() => setMenuOpen(true)}
          >
            <MenuIcon size={20} />
          </button>
          {history.length > 0 && (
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
          <span className="hidden rounded-lg bg-white/10 px-2.5 py-1 text-[13px] text-[#d8ebe4] sm:inline-block">
            {claims.name || claims.username || 'اپراتور'}
          </span>
          <button
            type="button"
            onClick={() => setShowPwdModal(true)}
            className="hidden min-h-[36px] whitespace-nowrap rounded-lg border border-white/20 px-2.5 py-1 text-[13px] font-bold text-white hover:bg-white/10 sm:inline-flex sm:items-center"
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
              { id: 'inventory', label: 'موجودی', icon: '◫' },
              { id: 'shipments', label: 'ارسال', icon: '↗' },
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
                <span aria-hidden="true" className="text-[15px] leading-none mb-0.5">{item.icon}</span>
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

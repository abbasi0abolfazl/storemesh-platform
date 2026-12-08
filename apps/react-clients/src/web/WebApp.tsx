import React, { useState } from 'react';
import { useAuth } from '../core/auth';
import { isLocalTestHost } from '../core/env';
import { translateOperationalError } from '../core/format';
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
import { getActiveSidebarSection, SIDEBAR_SECTIONS, WEB_SCREEN_LABELS, type WebScreen } from './webNav';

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
    <div className="flex min-h-screen items-center justify-center bg-[#102b23] p-4" dir="rtl">
      <Card className="w-full max-w-[420px] p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#c6a45c] text-[14px] font-extrabold text-white">
            SM
          </div>
          <div>
            <div className="text-[11px] font-bold tracking-wider text-[#176b50]">STOREMESH PLATFORM</div>
            <h1 className="text-[18px] font-extrabold text-[#17342d]">ورود به مرکز عملیات وب</h1>
          </div>
        </div>
        {error && <div className="mb-3"><NoticeBanner tone="error">{error}</NoticeBanner></div>}
        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="block text-[12px] font-bold text-[#3a554c]">
            نام کاربری
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              autoComplete="username"
              dir="ltr"
              className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] px-3 text-[13px]"
            />
          </label>
          <label className="block text-[12px] font-bold text-[#3a554c]">
            رمز عبور
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              dir="ltr"
              className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] px-3 text-[13px]"
            />
          </label>
          <ActionButton type="submit" disabled={busy} fullWidth>
            {busy ? 'در حال ورود...' : 'ورود امن'}
          </ActionButton>
          {showLocalHint && (
            <p className="text-center text-[11px] text-[#718079]">حساب توسعه محلی: admin / storemesh-demo</p>
          )}
        </form>
      </Card>
    </div>
  );
}

export function WebApp() {
  const { token, claims, changePassword, logout } = useAuth();
  const [screen, setScreen] = useState<WebScreen>('dashboard');
  const [history, setHistory] = useState<WebScreen[]>([]);
  const [showPwdModal, setShowPwdModal] = useState(false);
  const [curPwd, setCurPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [pwdMsg, setPwdMsg] = useState('');

  if (!token) {
    return <WebLogin />;
  }

  const navigate = (next: WebScreen) => {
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

  function renderScreen() {
    switch (screen) {
      case 'dashboard': return <DashboardScreen onNavigate={navigate} />;
      case 'receiving': return <WebReceivingScreen />;
      case 'containers': return <WebContainersScreen />;
      case 'inventory': return <WebInventoryScreen />;
      case 'inventory-movement': return <WebInventoryMovementScreen />;
      case 'production': return <WebProductionScreen />;
      case 'fresh-export': return <WebFreshExportScreen />;
      case 'quality': return <WebQualityScreen />;
      case 'packaging': return <WebPackagingScreen />;
      case 'consumables': return <WebConsumablesScreen />;
      case 'shipments': return <WebShipmentsScreen />;
      case 'trace': return <WebTraceScreen />;
      case 'tasks': return <WebTasksScreen />;
      case 'printing': return <WebPrintingScreen />;
      case 'config': return <WebConfigScreen />;
      case 'master-data': return <WebMasterDataScreen />;
      case 'users': return <WebUsersScreen />;
      case 'overrides': return <WebOverridesScreen />;
      case 'audit': return <WebAuditScreen />;
      case 'cloud': return <WebCloudScreen />;
      case 'system': return <WebSystemScreen />;
      default: return <DashboardScreen onNavigate={navigate} />;
    }
  }

  return (
    <div className="flex min-h-screen bg-[#f4f7f5] text-[#17342d]" dir="rtl">
      <aside className="flex w-[220px] shrink-0 flex-col bg-[#133a31] px-3 py-4 text-white">
        <div className="mb-5 flex items-center gap-2.5 px-1">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#c6a45c] text-[12px] font-extrabold text-white">
            SM
          </div>
          <div className="min-w-0">
            <div className="truncate text-[13px] font-extrabold">StoreMesh</div>
            <div className="truncate text-[10px] text-[#9ec4b6]">پنل مدیریت عملیات</div>
          </div>
        </div>

        <nav className="space-y-1">
          {SIDEBAR_SECTIONS.map((sec) => {
            const isActive = activeSection?.item === sec.item;
            return (
              <button
                key={sec.item}
                type="button"
                onClick={() => navigate(sec.screens[0])}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-right text-[13px] font-bold transition ${
                  isActive ? 'bg-[#1e5a49] text-white' : 'text-[#b7d6cb] hover:bg-[#194a3c] hover:text-white'
                }`}
              >
                <span>{sec.label}</span>
                {sec.screens.length > 1 && <span className="text-[10px] opacity-70">{sec.screens.length}</span>}
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#dce6e1] bg-white px-5 py-3">
          <div className="flex flex-wrap items-center gap-2">
            {history.length > 0 && (
              <button
                type="button"
                onClick={goBack}
                className="rounded-lg border border-[#cbd8d2] bg-[#f4f8f6] px-3 py-1.5 text-[12px] font-bold text-[#174237] hover:bg-[#e5efe9]"
              >
                → بازگشت
              </button>
            )}
            <strong className="text-[15px] font-extrabold text-[#17342d]">{WEB_SCREEN_LABELS[screen]}</strong>
            {activeSection && activeSection.screens.length > 1 && (
              <div className="flex flex-wrap gap-1.5 pr-2">
                {activeSection.screens.map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => navigate(sub)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      screen === sub ? 'bg-[#176b50] text-white' : 'bg-[#eef4f1] text-[#425b52] hover:bg-[#dfebe5]'
                    }`}
                  >
                    {WEB_SCREEN_LABELS[sub]}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 text-[12px]">
            <span className="font-bold text-[#425b52]">{claims.name || claims.username || 'اپراتور'}</span>
            <button
              type="button"
              onClick={() => setShowPwdModal(true)}
              className="rounded-lg border border-[#cbd8d2] px-2.5 py-1 text-[11px] font-bold text-[#174237]"
            >
              تغییر رمز
            </button>
            <button
              type="button"
              onClick={logout}
              className="rounded-lg border border-[#efc4c4] bg-[#fff5f5] px-2.5 py-1 text-[11px] font-bold text-[#b84242]"
            >
              خروج
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-5">{renderScreen()}</main>
      </div>

      <ModalDialog open={showPwdModal} title="تغییر رمز عبور" onClose={() => setShowPwdModal(false)}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setPwdMsg('');
            try {
              await changePassword(curPwd, newPwd);
              setCurPwd('');
              setNewPwd('');
              setShowPwdModal(false);
            } catch (err) {
              setPwdMsg(translateOperationalError(err));
            }
          }}
          className="space-y-3"
        >
          {pwdMsg && <NoticeBanner tone="error">{pwdMsg}</NoticeBanner>}
          <input type="password" value={curPwd} onChange={(e) => setCurPwd(e.target.value)} required placeholder="رمز فعلی" dir="ltr" className="h-10 w-full rounded-xl border border-[#cbd9d3] px-3" />
          <input type="password" minLength={8} value={newPwd} onChange={(e) => setNewPwd(e.target.value)} required placeholder="رمز جدید (حداقل ۸ کاراکتر)" dir="ltr" className="h-10 w-full rounded-xl border border-[#cbd9d3] px-3" />
          <ActionButton type="submit" fullWidth>ثبت رمز جدید</ActionButton>
        </form>
      </ModalDialog>
    </div>
  );
}

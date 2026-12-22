import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../core/auth';
import { roleLabel, translateOperationalError } from '../core/format';
import { useScannerField } from '../core/scanner';
import { TsMark } from '../shared/BrandMark';
import warehouseScene from './warehouse-scene.svg';

export function TerminalLogin() {
  const { api, loginTerminal, deviceId, setDeviceId } = useAuth();
  const [mode, setMode] = useState<'QR' | 'PASSWORD'>('QR');
  const [showDeviceInput, setShowDeviceInput] = useState(!deviceId.trim());
  const [busy, setBusy] = useState(false);
  const [accounts, setAccounts] = useState<any[]>(() => {
    try { return JSON.parse(localStorage.getItem('tstock.terminal.accounts') || '[]'); } catch { return []; }
  });
  useEffect(() => {
    if (mode !== 'PASSWORD' || !deviceId.trim()) return;
    api.terminalAccounts(deviceId.trim())
      .then((items) => {
        if (items.length) setAccounts(items.map((a: any) => ({ name: a.name || a.username, role: roleLabel((a.roles || [])[0]), username: a.username })));
      })
      .catch(() => { /* keep remembered accounts */ });
  }, [mode, deviceId, api]);
  const enterAccount = async (account: any) => {
    setError('');
    setBusy(true);
    try {
      await loginTerminal({ username: account.username });
    } catch (err) {
      setError(translateOperationalError(err));
    } finally {
      setBusy(false);
    }
  };
  const [error, setError] = useState('');
  const badgeScanner = useScannerField('');
  const modeRef = useRef(mode);
  modeRef.current = mode;

  // Hardware scanners type the badge QR as a rapid key burst ending with Enter;
  // Hardware scan logs the operator in immediately, like the prototype.
  useEffect(() => {
    let buffer = '';
    let lastAt = 0;
    let startedAt = 0;
    const onKey = (event: KeyboardEvent) => {
      if (modeRef.current !== 'QR') return;
      const target = event.target as HTMLElement | null;
      if (target && target.tagName === 'INPUT' && (target as HTMLInputElement).type === 'password') return;
      const now = performance.now();
      if (event.key === 'Enter') {
        if (buffer.length >= 4 && now - startedAt < 3000) {
          event.preventDefault();
          const code = buffer.trim();
          buffer = '';
          badgeScanner.applyHardwareScan(code);
          setError('');
          setBusy(true);
          loginTerminal({ badgeCode: code })
            .catch((err) => setError(translateOperationalError(err)))
            .finally(() => setBusy(false));
        }
        buffer = '';
        return;
      }
      if (event.key.length !== 1) return;
      if (now - lastAt > 150) {
        buffer = '';
        startedAt = now;
      }
      buffer += event.key;
      lastAt = now;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [badgeScanner]);


  return (
    <main className="terminal-login flex min-h-0 flex-1 flex-col bg-[#eef4f1]" dir="rtl">
      <header className="terminal-login-header flex shrink-0 items-center gap-2 bg-[#0f382f] px-2 text-white">
        <span className="h-10 w-10 shrink-0"><TsMark className="h-full w-full" /></span>
        <div>
          <b className="block text-[15px]">ترمینال ایستگاهی TStock</b>
          <span className="block text-[12px] text-[#a9c9bd]">{deviceId} · در انتظار ورود</span>
        </div>
      </header>
      <div className="terminal-login-body">
      <div className="raspberry-login-card grid w-full max-w-[1040px] overflow-hidden rounded-3xl border border-[#cdded7] bg-white shadow-xl lg:grid-cols-[1fr_1.1fr]">
        <section className="raspberry-login-intro relative flex flex-col justify-between overflow-hidden bg-[#0f382f] p-7 text-white">
          <img
            src={warehouseScene}
            alt=""
            className="terminal-login-scene pointer-events-none max-w-none object-contain"
          />
          <div className="terminal-login-brand relative mt-auto">
            <div dir="ltr" className="flex items-center justify-center gap-3">
              <span className="block h-[52px] w-12 shrink-0 drop-shadow-lg">
                <TsMark className="h-full w-full" />
              </span>
              <span className="text-left">
                <b className="block text-[26px] font-extrabold leading-6 text-white">TStock</b>
                <span className="mt-1 block text-[11px] font-bold tracking-[.22em] text-[#c6a45c]">
                  ULTRUFFLE WAREHOUSE
                </span>
              </span>
            </div>
            <h1 className="mt-4 text-center text-[28px] font-extrabold">ورود اپراتور</h1>
          </div>
        </section>

        <section className="terminal-login-controls">
          {!deviceId.trim() && (
            <label className="mb-4 block text-[14px] font-bold text-[#425b52]">
              کد دستگاه ثبت‌شده
              <input
                value={deviceId}
                onChange={(e) => setDeviceId(e.target.value)}
                required
                dir="ltr"
                placeholder="مثال: LOCAL-RECEIVING-TERMINAL"
                className="mt-1.5 h-11 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-left font-mono text-[14px] outline-none focus:border-[#176b50]"
              />
            </label>
          )}

          {error && (
            <p
              role="alert"
              className="mb-4 rounded-xl border border-[#efc4c4] bg-[#fbe6e6] p-3 text-[14px] font-bold text-[#a43838]"
            >
              {error}
            </p>
          )}

          {mode === 'QR' ? (
            <div className="terminal-login-scan space-y-3.5">
              <div className="terminal-login-scan-box grid min-h-[168px] place-items-center rounded-2xl border-2 border-dashed border-[#29a574] bg-[#f4faf7] p-5 text-center">
                <div>
                  <div className="text-[48px] leading-none text-[#176b50]">⌗</div>
                  <p className="mt-3 text-[17px] font-extrabold text-[#18302a]">کارت یا QR اپراتور را اسکن کنید</p>
                  <p className="mx-auto mt-3 max-w-[360px] text-[13px] leading-6 text-[#718079]">
                    به‌محض اسکن، ورود به‌صورت خودکار انجام می‌شود؛ نیازی به وارد کردن چیزی نیست.
                  </p>
                </div>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setMode('PASSWORD');
                    setError('');
                  }}
                  className="h-[52px] w-full rounded-xl bg-[#176b50] text-[15px] font-bold text-white transition hover:bg-[#125941]"
                >
                  حساب کاربری
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div>
                <h2 className="text-[18px] font-extrabold text-[#18302a]">حساب‌های کاربری</h2>
                <p className="mt-0.5 text-[13px] text-[#718079]">برای ورود، روی حساب کاربری خود بزنید.</p>
              </div>
              {accounts.length > 0 ? (
                <div className="space-y-2.5">
                  {accounts.map((account) => (
                    <button
                      key={account.username}
                      type="button"
                      onClick={() => enterAccount(account)} disabled={busy}
                      className="flex w-full items-center justify-between rounded-2xl border border-[#d8e4df] bg-white px-4 py-3.5 text-right transition hover:border-[#176b50]"
                    >
                      <span>
                        <b className="block text-[16px] text-[#18302a]">{account.name}</b>
                        <small className="text-[13px] text-[#718079]">{account.role}</small>
                      </span>
                      <span className="font-mono text-[14px] text-[#718079]" dir="ltr">{account.username}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="py-6 text-center text-[14px] text-[#718079]">حسابی روی این دستگاه ثبت نشده است؛ با کارت یا QR وارد شوید.</p>
              )}
              <button
                type="button"
                onClick={() => {
                  setMode('QR');
                  setError('');
                }}
                className="w-full py-1 text-center text-[14px] font-bold text-[#718079] hover:text-[#176b50]"
              >
                بازگشت به اسکن
              </button>
            </div>
          )}
        </section>
      </div>
      </div>
    </main>
  );
}

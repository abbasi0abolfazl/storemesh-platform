import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../core/auth';
import { translateOperationalError } from '../core/format';
import { useScannerField } from '../core/scanner';
import { TsMark } from '../shared/BrandMark';
import warehouseScene from './warehouse-scene.svg';

export function TerminalLogin() {
  const { login, loginBadge, deviceId, setDeviceId } = useAuth();
  const [mode, setMode] = useState<'QR' | 'PASSWORD'>('QR');
  const [showDeviceInput, setShowDeviceInput] = useState(!deviceId.trim());
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const badgeScanner = useScannerField('');
  const pinInputRef = useRef<HTMLInputElement>(null);
  const modeRef = useRef(mode);
  modeRef.current = mode;

  // Hardware scanners type the badge QR as a rapid key burst ending with Enter;
  // in QR mode, capture the burst into the badge field and focus the 6-digit PIN field.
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
        if (buffer.length >= 4 && now - startedAt < 700) {
          event.preventDefault();
          const code = buffer.trim();
          buffer = '';
          badgeScanner.applyHardwareScan(code);
          setError('');
          pinInputRef.current?.focus();
        }
        buffer = '';
        return;
      }
      if (event.key.length !== 1) return;
      if (now - lastAt > 60) {
        buffer = '';
        startedAt = now;
      }
      buffer += event.key;
      lastAt = now;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [badgeScanner]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!deviceId.trim()) {
      setError('کد دستگاه ثبت‌شده الزامی است.');
      return;
    }
    setBusy(true);
    try {
      await login(username, password);
    } catch (err) {
      setError(translateOperationalError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleBadgeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!deviceId.trim()) {
      setError('کد دستگاه ثبت‌شده الزامی است.');
      return;
    }
    if (!badgeScanner.value.trim() || !pin.trim()) {
      setError('کد کارت پرسنلی و پین هر دو الزامی هستند.');
      return;
    }
    setBusy(true);
    try {
      await loginBadge(badgeScanner.value.trim(), pin.trim());
    } catch (err) {
      setError(translateOperationalError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="grid w-full place-items-center bg-[#eef4f1] p-3" dir="rtl">
      <div className="raspberry-login-card grid w-full max-w-[1040px] overflow-hidden rounded-3xl border border-[#cdded7] bg-white shadow-xl lg:grid-cols-[1fr_1.1fr]">
        <section className="raspberry-login-intro relative flex flex-col justify-between overflow-hidden bg-[#0f382f] p-7 text-white">
          <img
            src={warehouseScene}
            alt=""
            className="pointer-events-none absolute top-0 -right-[7.6%] w-[94%] max-w-none -translate-y-[5.5%] object-contain opacity-90"
          />
          <div className="relative mt-auto pt-28">
            <div dir="ltr" className="flex items-center justify-center gap-3">
              <span className="block h-12 w-12 shrink-0 drop-shadow-lg">
                <TsMark className="h-full w-full" />
              </span>
              <span className="text-left">
                <b className="block text-[24px] font-extrabold leading-6 text-white">TStock</b>
                <span className="mt-1 block text-[9px] font-bold tracking-[.22em] text-[#c6a45c]">
                  ULTRAFLE WAREHOUSE
                </span>
              </span>
            </div>
            <h1 className="mt-4 text-center text-[26px] font-extrabold">ورود اپراتور</h1>
          </div>
          <div className="raspberry-login-device relative mt-5 space-y-2 rounded-2xl border border-white/10 bg-[#0b2a23]/85 p-3.5 text-[12px] backdrop-blur-xs">
            <div className="flex justify-between">
              <span className="text-[#9fc4b6]">شناسه دستگاه</span>
              <b className="font-mono">{deviceId || 'تنظیم‌نشده'}</b>
            </div>
            <div className="flex justify-between">
              <span className="text-[#9fc4b6]">نوع</span>
              <b>Raspberry Pi · متصل به سرور</b>
            </div>
            <div className="border-t border-white/10 pt-2 text-center text-[#72d9ad]">
              ● احراز هویت واقعی · ● Idempotency فعال
            </div>
          </div>
        </section>

        <section className="p-8">
          <div className="mb-4 flex items-center justify-between gap-2 rounded-xl border border-[#d8e4df] bg-[#f7faf8] px-3 py-2 text-[11px]">
            <span className="text-[#425b52]">
              دستگاه ثبت‌شده: <b className="font-mono text-[#17342d]" dir="ltr">{deviceId || 'تنظیم‌نشده'}</b>
            </span>
            <button
              type="button"
              onClick={() => setShowDeviceInput((v) => !v)}
              className="font-bold text-[#176b50] hover:underline"
            >
              {showDeviceInput ? 'بستن' : 'تغییر دستگاه'}
            </button>
          </div>

          {showDeviceInput && (
            <label className="mb-4 block text-[12px] font-bold text-[#425b52]">
              کد دستگاه ثبت‌شده
              <input
                value={deviceId}
                onChange={(e) => setDeviceId(e.target.value)}
                required
                dir="ltr"
                placeholder="مثال: LOCAL-RECEIVING-TERMINAL"
                className="mt-1.5 h-10 w-full rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 text-left font-mono text-[12px] outline-none focus:border-[#176b50]"
              />
            </label>
          )}

          {error && (
            <p
              role="alert"
              className="mb-4 rounded-xl border border-[#efc4c4] bg-[#fbe6e6] p-3 text-[12px] font-bold text-[#a43838]"
            >
              {error}
            </p>
          )}

          {mode === 'QR' ? (
            <form onSubmit={handleBadgeSubmit} className="space-y-3.5">
              <div className="grid min-h-[168px] place-items-center rounded-2xl border-2 border-dashed border-[#29a574] bg-[#f4faf7] p-5 text-center">
                <div>
                  <div className="text-[46px] leading-none text-[#176b50]">⌗</div>
                  <p className="mt-3 text-[15px] font-extrabold text-[#18302a]">کارت یا QR اپراتور را اسکن کنید</p>
                  <p className="mt-1 text-[11px] leading-5 text-[#718079]">
                    پس از اسکن کارت پرسنلی، PIN شش‌رقمی را وارد کنید.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block text-[11px] font-bold text-[#425b52]">
                  کد کارت پرسنلی
                  <input
                    value={badgeScanner.value}
                    onChange={badgeScanner.onChange}
                    onKeyDown={badgeScanner.onKeyDown}
                    placeholder="BADGE-001"
                    dir="ltr"
                    className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] px-3 text-left font-mono text-[12px] outline-none focus:border-[#176b50]"
                  />
                </label>
                <label className="block text-[11px] font-bold text-[#425b52]">
                  PIN اپراتور
                  <input
                    ref={pinInputRef}
                    type="password"
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    inputMode="numeric"
                    placeholder="••••••"
                    dir="ltr"
                    className="mt-1 h-11 w-full rounded-xl border border-[#cbd9d3] px-3 text-left font-mono text-[12px] outline-none focus:border-[#176b50]"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="submit"
                  disabled={busy}
                  className="h-12 w-full rounded-xl bg-[#176b50] text-[13px] font-bold text-white transition hover:bg-[#125941] disabled:opacity-50"
                >
                  {busy ? 'در حال بررسی...' : 'ورود با کارت و PIN'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('PASSWORD');
                    setError('');
                  }}
                  className="h-12 w-full rounded-xl border border-[#176b50] bg-white text-[13px] font-bold text-[#176b50] transition hover:bg-[#f4faf7]"
                >
                  حساب کاربری
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
              <div>
                <h2 className="text-[16px] font-extrabold text-[#18302a]">ورود با حساب کاربری</h2>
                <p className="mt-0.5 text-[11px] text-[#718079]">نام کاربری و رمز عبور خود را وارد کنید.</p>
              </div>
              <label className="block text-[12px] font-bold text-[#425b52]">
                نام کاربری
                <input
                  autoFocus
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  dir="ltr"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#cbd9d3] px-4 text-left font-mono outline-none focus:border-[#176b50]"
                />
              </label>
              <label className="block text-[12px] font-bold text-[#425b52]">
                رمز عبور
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  dir="ltr"
                  placeholder="رمز عبور حساب کاربری"
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#cbd9d3] px-4 text-left font-mono outline-none focus:border-[#176b50]"
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="h-12 w-full rounded-xl bg-[#176b50] text-[14px] font-bold text-white transition hover:bg-[#125941] disabled:opacity-50"
              >
                {busy ? 'در حال ورود...' : 'ورود به ترمینال'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('QR');
                  setError('');
                }}
                className="w-full py-1 text-center text-[12px] font-bold text-[#718079] hover:text-[#176b50]"
              >
                بازگشت به اسکن
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}

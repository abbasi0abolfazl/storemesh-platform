import React, { useState } from 'react';
import { useAuth } from '../core/auth';
import { translateOperationalError } from '../core/format';
import { useScannerField } from '../core/scanner';

export function TerminalLogin() {
  const { login, loginBadge, deviceId } = useAuth();
  const [mode, setMode] = useState<'PASSWORD' | 'QR'>('PASSWORD');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const badgeScanner = useScannerField('');

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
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
    <main className="grid min-h-0 flex-1 place-items-center overflow-auto bg-[#eef4f1] p-6" dir="rtl">
      <div className="grid w-full max-w-[1040px] overflow-hidden rounded-3xl border border-[#cdded7] bg-white shadow-xl lg:grid-cols-[1fr_1.1fr]">
        <section className="flex flex-col justify-between bg-[#0f382f] p-8 text-white">
          <div>
            <span className="mb-6 grid h-14 w-14 place-items-center rounded-2xl bg-[#c6a45c] text-[15px] font-extrabold text-[#17342d]">
              SM
            </span>
            <p className="text-[11px] tracking-[.18em] text-[#8fb8aa]">FIXED RASPBERRY PI TERMINAL</p>
            <h1 className="mt-3 text-[28px] font-extrabold">ورود اپراتور</h1>
            <p className="mt-3 text-[13px] leading-7 text-[#b7d2c8]">
              احراز هویت مستقیم با سرور سایت انجام می‌شود. پس از ورود، ایستگاه عملیاتی و نشست واقعی دستگاه روی همین ترمینال فعال می‌گردد.
            </p>
          </div>
          <div className="mt-8 space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4 text-[12px]">
            <div className="flex justify-between">
              <span className="text-[#9fc4b6]">شناسه دستگاه</span>
              <b className="font-mono">{deviceId}</b>
            </div>
            <div className="flex justify-between">
              <span className="text-[#9fc4b6]">نوع</span>
              <b>Raspberry Pi · متصل به سرور</b>
            </div>
            <div className="border-t border-white/10 pt-3 text-center text-[#72d9ad]">
              ● احراز هویت واقعی · ● Idempotency فعال
            </div>
          </div>
        </section>

        <section className="p-8">
          <div className="mb-6 grid grid-cols-2 rounded-xl bg-[#edf3f0] p-1">
            <button
              type="button"
              onClick={() => { setMode('PASSWORD'); setError(''); }}
              className={`rounded-lg px-4 py-3 text-[13px] font-bold transition ${
                mode === 'PASSWORD' ? 'bg-white text-[#176b50] shadow' : 'text-[#718079]'
              }`}
            >
              نام کاربری و رمز
            </button>
            <button
              type="button"
              onClick={() => { setMode('QR'); setError(''); }}
              className={`rounded-lg px-4 py-3 text-[13px] font-bold transition ${
                mode === 'QR' ? 'bg-white text-[#176b50] shadow' : 'text-[#718079]'
              }`}
            >
              کارت پرسنلی و PIN
            </button>
          </div>

          {error && (
            <p role="alert" className="mb-4 rounded-xl border border-[#efc4c4] bg-[#fbe6e6] p-3 text-[12px] font-bold text-[#a43838]">
              {error}
            </p>
          )}

          {mode === 'PASSWORD' ? (
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <label className="block text-[12px] font-bold text-[#425b52]">
                نام کاربری
                <input
                  autoFocus
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  dir="ltr"
                  className="mt-2 h-12 w-full rounded-xl border border-[#cbd9d3] px-4 text-left font-mono outline-none focus:border-[#176b50]"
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
                  className="mt-2 h-12 w-full rounded-xl border border-[#cbd9d3] px-4 text-left font-mono outline-none focus:border-[#176b50]"
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="h-12 w-full rounded-xl bg-[#176b50] text-[14px] font-bold text-white transition hover:bg-[#125941] disabled:opacity-50"
              >
                {busy ? 'در حال ورود...' : 'ورود و ساخت نشست ترمینال'}
              </button>
              {import.meta.env.DEV && (
                <p className="text-center text-[11px] text-[#87968f]">
                  حساب توسعه پیش‌فرض: <span className="font-mono">admin</span> / <span className="font-mono">storemesh-demo</span>
                </p>
              )}
            </form>
          ) : (
            <form onSubmit={handleBadgeSubmit} className="space-y-4">
              <div className="grid min-h-[120px] place-items-center rounded-2xl border-2 border-dashed border-[#78a99a] bg-[#f5faf8] p-4 text-center">
                <div>
                  <span className="text-[36px] text-[#176b50]">⌗</span>
                  <b className="mt-1 block text-[14px] text-[#18302a]">کارت QR پرسنلی را اسکن کنید</b>
                  <small className="text-[#718079]">ورود مستقیم با `/api/auth/login-badge`</small>
                </div>
              </div>
              <label className="block text-[12px] font-bold text-[#425b52]">
                کد کارت پرسنلی (Badge Code)
                <input
                  autoFocus
                  value={badgeScanner.value}
                  onChange={badgeScanner.onChange}
                  onKeyDown={badgeScanner.onKeyDown}
                  placeholder="مثال: BADGE-001"
                  dir="ltr"
                  className="mt-2 h-12 w-full rounded-xl border border-[#cbd9d3] px-4 text-left font-mono outline-none focus:border-[#176b50]"
                />
              </label>
              <label className="block text-[12px] font-bold text-[#425b52]">
                PIN اپراتور
                <input
                  type="password"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  inputMode="numeric"
                  placeholder="••••"
                  dir="ltr"
                  className="mt-2 h-12 w-full rounded-xl border border-[#cbd9d3] px-4 text-left font-mono outline-none focus:border-[#176b50]"
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="h-12 w-full rounded-xl bg-[#176b50] text-[14px] font-bold text-white transition hover:bg-[#125941] disabled:opacity-50"
              >
                {busy ? 'در حال بررسی...' : 'ورود با کارت و PIN'}
              </button>
            </form>
          )}
        </section>
      </div>
    </main>
  );
}

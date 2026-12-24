import React, { useEffect, useMemo, useState } from 'react';
import { apiRequest, newIdempotencyKey, resolveApiBase } from '../core/api';
import { TsMark } from '../shared/BrandMark';
import { TrashIcon } from '../shared/UIPrimitives';
import warehouseImg from './warehouse-vector.svg';

interface OptionItem { code: string; name: string; productCodes?: string[] }

// Only items registered for the selected product are shown.
const forProduct = (items: OptionItem[], productCode: string) =>
  items.filter((x) => x.productCodes?.includes(productCode));
interface Row { id: number; grade: string; weightKg: string; size: string }

const inputClass =
  'mt-1.5 h-12 w-full rounded-xl border border-[#cfdcd6] bg-white px-3.5 text-[15px] text-[#18302a] outline-none transition focus:border-[#176b50] focus:ring-2 focus:ring-[#176b50]/15';
const labelClass = 'text-[13px] font-bold text-[#3c564e]';

export function SenderApp() {
  const [suppliers, setSuppliers] = useState<OptionItem[]>([]);
  const [products, setProducts] = useState<OptionItem[]>([]);
  const [grades, setGrades] = useState<OptionItem[]>([]);
  const [sizes, setSizes] = useState<OptionItem[]>([]);
  const [sizeCode, setSizeCode] = useState('');
  const [supplierCode, setSupplierCode] = useState('');
  const [productCode, setProductCode] = useState('');
  const [senderName, setSenderName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [rows, setRows] = useState<Row[]>([{ id: 1, grade: '', weightKg: '', size: '' }]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [doneCode, setDoneCode] = useState('');
  const [doneSummary, setDoneSummary] = useState<{
    code: string;
    supplierName: string;
    productName: string;
    createdAt: string;
    totalKg: number;
    senderName?: string;
    phone?: string;
    note?: string;
    items: Array<{ gradeName: string; sizeName?: string; weightKg: number }>;
  } | null>(null);
  const [loggedIn, setLoggedIn] = useState(false);
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loginBusy, setLoginBusy] = useState(false);

  useEffect(() => {
    apiRequest<{ suppliers: OptionItem[]; products: OptionItem[]; grades: OptionItem[]; sizes?: OptionItem[] }>(
      resolveApiBase(),
      '/api/sender-options',
      null,
    )
      .then((data) => {
        setSuppliers(data.suppliers ?? []);
        setProducts(data.products ?? []);
        setGrades(data.grades ?? []);
        setSizes(data.sizes ?? []);
        const firstProduct = data.products?.[0]?.code || '';
        setProductCode((prev) => prev || firstProduct);
        
        setSizeCode((prev) => prev || forProduct(data.sizes ?? [], firstProduct)[0]?.code || '');
        const firstGrade = forProduct(data.grades ?? [], firstProduct)[0]?.code;
        if (firstGrade) {
          setRows((prev) => prev.map((r, i) => (i === 0 ? { ...r, grade: r.grade || firstGrade, size: r.size || forProduct(data.sizes ?? [], firstProduct)[0]?.code || '' } : r)));
        }
      })
      .catch(() => setError('دریافت فهرست تأمین‌کننده و محصول ممکن نشد؛ اتصال را بررسی و صفحه را تازه کنید.'));
  }, [loggedIn]);

  const totalKg = useMemo(
    () => rows.reduce((sum, r) => sum + (Number(r.weightKg) > 0 ? Number(r.weightKg) : 0), 0),
    [rows],
  );

  const productSuppliers = forProduct(suppliers, productCode);
  const productGrades = forProduct(grades, productCode);
  const productSizes = forProduct(sizes, productCode);

  const changeProduct = (next: string) => {
    setProductCode(next);
    const nextGrades = forProduct(grades, next);
    const nextSizes = forProduct(sizes, next);
    setRows((prev) => prev.map((r, i) => ({
      ...r,
      grade: nextGrades.some((x) => x.code === r.grade) ? r.grade : (i === 0 ? nextGrades[0]?.code || '' : ''),
      size: nextSizes.some((x) => x.code === r.size) ? r.size : nextSizes[0]?.code || '',
    })));
    setSizeCode((prev) => (nextSizes.some((x) => x.code === prev) ? prev : nextSizes[0]?.code || ''));
  };

  const updateRow = (id: number, field: 'grade' | 'weightKg' | 'size', value: string) =>
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const valid = rows.filter((r) => r.grade && Number(r.weightKg) > 0);
    if (!supplierCode || !productCode || !valid.length) {
      setError('تأمین‌کننده، محصول و دست‌کم یک ردیف گرید با وزن را کامل کنید.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const created = await apiRequest<{ code: string; createdAt?: string; expectedTotalKg?: number }>(resolveApiBase(), '/api/sender-declarations', null, {
        method: 'POST',
        idempotencyKey: newIdempotencyKey(),
        body: {
          supplierCode,
          productCode,
          sizeCode: sizeCode || undefined,
          senderName: senderName.trim() || undefined,
          phone: phone.trim() || undefined,
          note: note.trim() || undefined,
          expectedGradeWeights: valid.map((r) => ({ grade: r.grade, weightKg: Number(r.weightKg), size: r.size || undefined })),
        },
      });
      setDoneCode(created.code);
      setDoneSummary({
        code: created.code,
        supplierName: suppliers.find((s) => s.code === supplierCode)?.name || supplierCode,
        productName: products.find((p) => p.code === productCode)?.name || productCode,
        createdAt: created.createdAt || new Date().toISOString(),
        totalKg: Number(created.expectedTotalKg ?? totalKg),
        senderName: senderName.trim() || undefined,
        phone: phone.trim() || undefined,
        note: note.trim() || undefined,
        items: valid.map((r) => ({
          gradeName: grades.find((g) => g.code === r.grade)?.name || r.grade,
          sizeName: r.size ? (sizes.find((s) => s.code === r.size)?.name || r.size) : undefined,
          weightKg: Number(r.weightKg),
        })),
      });
    } catch {
      setError('ثبت ارسال انجام نشد؛ اطلاعات را بررسی و دوباره تلاش کنید.');
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setDoneCode('');
    setDoneSummary(null);
    setSenderName('');
    setPhone('');
    setNote('');
    setRows([{ id: Date.now(), grade: productGrades[0]?.code || '', weightKg: '', size: productSizes[0]?.code || '' }]);
  };

  return (
    <main
      className={`mx-auto min-h-[100dvh] w-full max-w-[680px] bg-[#f2f7f5] px-4 sm:px-5 ${
        !loggedIn ? 'flex flex-col justify-center py-6 sm:py-10' : 'pb-16 pt-8 sm:pt-14'
      }`}
      dir="rtl"
    >
      {!loggedIn ? (
        <section className="overflow-hidden rounded-[28px] border border-[#d4e2dc] bg-white shadow-[0_18px_48px_rgba(15,56,47,0.12)]">
          <header className="relative h-[270px] overflow-hidden bg-gradient-to-br from-[#164b3e] via-[#0f382f] to-[#08221c] text-white sm:h-[360px]">
            <div className="pointer-events-none absolute -left-12 -top-12 h-52 w-52 rounded-full bg-[#d4b455]/15 blur-2xl" />
            <img
              src={warehouseImg}
              alt=""
              className="pointer-events-none absolute right-0 top-0 h-auto w-[54%] translate-x-[8%] -translate-y-[5.5%] sm:w-[48%]"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#08221c] via-[#08221c]/90 to-transparent" />
            <div className="relative z-10 flex h-full items-end justify-between gap-3 p-5 sm:p-7">
              <div className="h-14 w-14 shrink-0 rounded-2xl shadow-[0_6px_18px_rgba(0,0,0,0.22)] sm:h-[76px] sm:w-[76px]">
                <TsMark className="h-full w-full" />
              </div>
              <div className="min-w-0 flex-1 text-right">
                <h1 className="text-[22px] font-extrabold tracking-tight sm:text-[30px]">ثبت ارسال بار</h1>
                <p className="mt-0.5 text-[12px] font-semibold tracking-wide text-[#e0c164] sm:text-[15px]">
                  TStock · ULTRUFFLE WAREHOUSE
                </p>
              </div>
            </div>
          </header>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setError('');
              setLoginBusy(true);
              try {
                const res = await apiRequest<any>(resolveApiBase(), '/api/auth/login', null, {
                  method: 'POST',
                  body: { username: loginUser.trim(), password: loginPass },
                });
                if (!res.supplierCode) {
                  setError('این حساب تأمین‌کننده ندارد؛ در وب بخش کاربران برایش تأمین‌کننده ثبت کنید.');
                  return;
                }
                setSupplierCode(res.supplierCode);
                setLoggedIn(true);
              } catch {
                setError('نام کاربری یا رمز نادرست است.');
              } finally {
                setLoginBusy(false);
              }
            }}
            className="space-y-4 p-5 sm:space-y-5 sm:p-7"
          >
            <div>
              <h2 className="text-[19px] font-extrabold text-[#17342d] sm:text-[23px]">ورود ارسال‌کننده</h2>
              <p className="mt-1 text-[13px] text-[#647a72]">برای ثبت بار جدید وارد حساب تأمین‌کننده شوید.</p>
            </div>

            {error && (
              <div className="rounded-xl border border-[#f5c7c7] bg-[#fdecec] px-3.5 py-2.5 text-[13px] font-bold text-[#a33]" role="alert">
                {error}
              </div>
            )}

            <label className="block text-[14px] font-bold text-[#3c564e]">
              نام کاربری
              <div className="relative mt-1.5">
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6e857d]" aria-hidden="true">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </span>
                <input
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
                  required
                  dir="ltr"
                  autoComplete="username"
                  placeholder="username"
                  className="h-13 w-full rounded-xl border border-[#cfdcd6] bg-[#fbfdfc] pl-3.5 pr-11 text-[15px] text-[#18302a] outline-none transition focus:border-[#176b50] focus:bg-white focus:ring-3 focus:ring-[#176b50]/15 sm:h-14"
                />
              </div>
            </label>

            <label className="block text-[14px] font-bold text-[#3c564e]">
              رمز عبور
              <div className="relative mt-1.5">
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6e857d]" aria-hidden="true">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                </span>
                <input
                  type={showPass ? 'text' : 'password'}
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  required
                  dir="ltr"
                  autoComplete="current-password"
                  placeholder="••••••••"
                  className="h-13 w-full rounded-xl border border-[#cfdcd6] bg-[#fbfdfc] pl-11 pr-11 text-[15px] text-[#18302a] outline-none transition focus:border-[#176b50] focus:bg-white focus:ring-3 focus:ring-[#176b50]/15 sm:h-14"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'مخفی کردن رمز عبور' : 'نمایش رمز عبور'}
                  className="absolute left-2.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#6e857d] transition hover:bg-[#edf4f1] hover:text-[#17342d]"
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
              disabled={loginBusy}
              className="h-13 w-full rounded-xl bg-[#176b50] text-[16px] font-extrabold text-white shadow-[0_6px_18px_rgba(23,107,80,0.28)] transition hover:bg-[#135942] active:scale-[0.99] disabled:opacity-60 sm:h-14 sm:text-[18px]"
            >
              {loginBusy ? 'در حال ورود...' : 'ورود به سامانه'}
            </button>
          </form>
        </section>
      ) : doneCode ? (
        <section className="space-y-5 rounded-[24px] border border-[#d4e2dc] bg-white p-4 shadow-[0_8px_28px_rgba(15,56,47,0.08)] sm:p-6">
          <div className="flex items-center justify-between gap-3 border-b border-[#e6efeb] pb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 shrink-0"><TsMark className="h-full w-full" /></div>
              <div>
                <h2 className="text-[17px] font-extrabold text-[#17342d]">رسید ثبت ارسال بار</h2>
                <p className="text-[12px] font-bold text-[#176b50]">
                  تأمین‌کننده: {doneSummary?.supplierName || suppliers.find((s) => s.code === supplierCode)?.name || supplierCode}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => { setLoggedIn(false); setSupplierCode(''); setDoneCode(''); setDoneSummary(null); }}
              className="h-9 rounded-lg border border-[#d4e2dc] bg-[#f7faf8] px-3 text-[13px] font-bold text-[#425b52] transition hover:border-[#b84242] hover:text-[#b84242]"
            >
              خروج
            </button>
          </div>

          <div className="flex flex-col items-center pt-1 text-center">
            <div className="grid h-14 w-14 place-items-center rounded-full bg-[#dff3e9] text-[#176b50] shadow-[0_4px_14px_rgba(23,107,80,0.16)]">
              <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h3 className="mt-3 text-[18px] font-extrabold text-[#17342d]">ارسال شما با موفقیت ثبت شد</h3>
            <div className="mt-3 inline-flex flex-col items-center rounded-2xl border border-[#cde3d9] bg-[#f3faf6] px-6 py-2.5">
              <span className="text-[12px] font-bold text-[#527065]">کد پیگیری</span>
              <b className="mt-0.5 font-mono text-[22px] font-extrabold tracking-wide text-[#176b50]" dir="ltr">{doneCode}</b>
            </div>
          </div>

          {doneSummary && (
            <div className="space-y-3 rounded-2xl border border-[#dce8e2] bg-[#fbfdfc] p-4 text-[13px]">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div>
                  <span className="text-[#718079]">محصول</span>
                  <b className="mt-0.5 block text-[14px] text-[#18302a]">{doneSummary.productName}</b>
                </div>
                <div>
                  <span className="text-[#718079]">مجموع وزن</span>
                  <b className="mt-0.5 block font-mono text-[14px] text-[#176b50]" dir="ltr">
                    {doneSummary.totalKg.toLocaleString('fa-IR')} kg
                  </b>
                </div>
                <div>
                  <span className="text-[#718079]">زمان ثبت</span>
                  <b className="mt-0.5 block text-[14px] text-[#18302a]">
                    {new Date(doneSummary.createdAt).toLocaleString('fa-IR', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </b>
                </div>
                {doneSummary.senderName && (
                  <div>
                    <span className="text-[#718079]">نام فرستنده</span>
                    <b className="mt-0.5 block text-[14px] text-[#18302a]">{doneSummary.senderName}</b>
                  </div>
                )}
                {doneSummary.phone && (
                  <div>
                    <span className="text-[#718079]">شماره تماس</span>
                    <b className="mt-0.5 block font-mono text-[14px] text-[#18302a]" dir="ltr">{doneSummary.phone}</b>
                  </div>
                )}
                {doneSummary.note && (
                  <div className="col-span-2 sm:col-span-3">
                    <span className="text-[#718079]">توضیح</span>
                    <b className="mt-0.5 block text-[13px] font-medium text-[#18302a]">{doneSummary.note}</b>
                  </div>
                )}
              </div>

              <div className="border-t border-[#e3ece8] pt-3">
                <span className="mb-2 block text-[12px] font-bold text-[#527065]">جزئیات گرید و وزن ({doneSummary.items.length.toLocaleString('fa-IR')} ردیف)</span>
                <div className="space-y-1.5">
                  {doneSummary.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#e5eeea] bg-white px-3 py-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#18302a]">{item.gradeName}</span>
                        {item.sizeName && (
                          <span className="rounded-md bg-[#edf5f1] px-2 py-0.5 text-[12px] font-bold text-[#425b52]">
                            {item.sizeName}
                          </span>
                        )}
                      </div>
                      <b className="font-mono text-[14px] text-[#176b50]" dir="ltr">
                        {item.weightKg.toLocaleString('fa-IR')} kg
                      </b>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <p className="text-center text-[12px] text-[#718079]">
            این رسید را نزد خود نگه دارید؛ اطلاعات بار هنگام دریافت در انبار دیده می‌شود.
          </p>

          <button
            type="button"
            onClick={reset}
            className="h-12 w-full rounded-xl bg-[#176b50] text-[15px] font-extrabold text-white shadow-[0_6px_18px_rgba(23,107,80,0.22)] transition hover:bg-[#135942] active:scale-[0.99]"
          >
            ثبت ارسال دیگر
          </button>
        </section>
      ) : (
        <form onSubmit={submit} className="space-y-5 rounded-[24px] border border-[#d4e2dc] bg-white p-4 shadow-[0_8px_28px_rgba(15,56,47,0.08)] sm:p-6">
          <div className="flex items-center justify-between gap-3 border-b border-[#e6efeb] pb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 shrink-0"><TsMark className="h-full w-full" /></div>
              <div>
                <h2 className="text-[17px] font-extrabold text-[#17342d]">ثبت ارسال بار</h2>
                <p className="text-[12px] font-bold text-[#176b50]">
                  تأمین‌کننده: {suppliers.find((s) => s.code === supplierCode)?.name || supplierCode}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => { setLoggedIn(false); setSupplierCode(''); setDoneCode(''); }}
              className="h-9 rounded-lg border border-[#d4e2dc] bg-[#f7faf8] px-3 text-[13px] font-bold text-[#425b52] transition hover:border-[#b84242] hover:text-[#b84242]"
            >
              خروج
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-[#f2c6c6] bg-[#fdf2f2] px-3.5 py-2.5 text-[14px] font-bold text-[#a33]" role="alert">{error}</div>
          )}

          <label className={`${labelClass} block`}>
            محصول
            <select value={productCode} onChange={(e) => changeProduct(e.target.value)} required className={inputClass}>
              {products.map((p) => (
                <option key={p.code} value={p.code}>{p.name}</option>
              ))}
            </select>
          </label>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <b className="text-[14px] font-extrabold text-[#17342d]">گرید، وزن و اندازه ارسالی</b>
              <span className="rounded-full bg-[#e8f4ee] px-3 py-1 text-[13px] font-bold text-[#176b50]">
                مجموع: <b className="font-mono">{totalKg.toLocaleString('fa-IR')}</b> kg
              </span>
            </div>

            {productCode && !productGrades.length && (
              <p className="rounded-xl border border-[#f3d4a6] bg-[#fff9ef] px-3.5 py-2 text-[13px] font-bold text-[#8f5b12]">
                برای این محصول گریدی ثبت نشده است؛ ابتدا در وب (بخش محصولات) گرید اضافه کنید.
              </p>
            )}

            <div className="space-y-3">
              {rows.map((row, idx) => (
                <div key={row.id} className="rounded-2xl border border-[#d6e4de] border-r-4 border-r-[#176b50] bg-[#fbfdfc] p-3.5 shadow-[0_3px_12px_rgba(15,56,47,0.06)]">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="rounded-md bg-[#eaf3ef] px-2 py-0.5 text-[12px] font-extrabold text-[#176b50]">
                      ردیف {(idx + 1).toLocaleString('fa-IR')}
                    </span>
                    {rows.length > 1 && (
                      <button
                        type="button"
                        aria-label="حذف ردیف گرید"
                        title="حذف"
                        onClick={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
                        className="grid h-8 w-8 place-items-center rounded-lg text-[#b84242] hover:bg-[#fdecec]"
                      >
                        <TrashIcon size={16} />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <label className={labelClass}>
                      گرید
                      <select
                        aria-label={`گرید ${idx + 1}`}
                        value={row.grade}
                        onChange={(e) => updateRow(row.id, 'grade', e.target.value)}
                        className={inputClass}
                      >
                        <option value="">انتخاب گرید</option>
                        {productGrades
                          .filter((g) => g.code === row.grade || !rows.some((r) => r.id !== row.id && r.grade === g.code))
                          .map((g) => (
                            <option key={g.code} value={g.code}>{g.name || g.code}</option>
                          ))}
                      </select>
                    </label>
                    <label className={labelClass}>
                      وزن (kg)
                      <input
                        aria-label={`وزن گرید ${idx + 1}`}
                        value={row.weightKg}
                        onChange={(e) => updateRow(row.id, 'weightKg', e.target.value)}
                        className={`${inputClass} text-center font-mono`}
                        inputMode="decimal"
                        type="number"
                        min="0"
                        step="any"
                        dir="ltr"
                        placeholder="0"
                      />
                    </label>
                    <label className={labelClass}>
                      اندازه
                      <select aria-label={`اندازه ${idx + 1}`} value={row.size} onChange={(e) => updateRow(row.id, 'size', e.target.value)} className={inputClass}>
                        {productSizes.length === 0 && <option value="">— بدون اندازه —</option>}
                        {productSizes.map((x) => (<option key={x.code} value={x.code}>{x.name || x.code}</option>))}
                      </select>
                    </label>
                  </div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setRows((prev) => [...prev, { id: Date.now(), grade: '', weightKg: '', size: productSizes[0]?.code || '' }])}
              className="h-11 w-full rounded-xl border border-dashed border-[#176b50] bg-[#f4faf7] px-5 text-[14px] font-bold text-[#176b50] transition hover:bg-[#e6f4ed]"
            >
              + افزودن ردیف جدید
            </button>
          </div>

          <label className={`${labelClass} block`}>
            توضیح (اختیاری)
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="در صورت نیاز یادداشت یا شماره پلاک را بنویسید..."
              className="mt-1.5 min-h-[76px] w-full rounded-xl border border-[#cfdcd6] bg-white px-3.5 py-2.5 text-[15px] outline-none transition focus:border-[#176b50] focus:ring-2 focus:ring-[#176b50]/15"
            />
          </label>

          <button
            type="submit"
            disabled={busy || !supplierCode || !productCode}
            className="h-12 w-full rounded-xl bg-[#176b50] px-6 text-[16px] font-extrabold text-white shadow-sm transition hover:bg-[#135a43] active:scale-[0.99] disabled:opacity-40"
          >
            {busy ? 'در حال ثبت...' : 'ثبت ارسال'}
          </button>
        </form>
      )}
    </main>
  );
}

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
  'mt-1 h-12 w-full rounded-lg border border-[#d9e3de] bg-white px-3 text-[15px] text-[#18302a] outline-none focus:border-[#176b50]';
const labelClass = 'text-[13px] font-bold text-[#435a52]';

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
  const [loggedIn, setLoggedIn] = useState(false);
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');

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
    const nextSuppliers = forProduct(suppliers, next);
    setSupplierCode((prev) => (nextSuppliers.some((x) => x.code === prev) ? prev : nextSuppliers[0]?.code || ''));
    const nextGrades = forProduct(grades, next);
    setRows((prev) => prev.map((r) => ({ ...r, grade: nextGrades.some((x) => x.code === r.grade) ? r.grade : '', size: forProduct(sizes, next).some((x) => x.code === r.size) ? r.size : forProduct(sizes, next)[0]?.code || '' })));
    const nextSizes = forProduct(sizes, next);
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
      const created = await apiRequest<{ code: string }>(resolveApiBase(), '/api/sender-declarations', null, {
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
    } catch {
      setError('ثبت ارسال انجام نشد؛ اطلاعات را بررسی و دوباره تلاش کنید.');
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    setDoneCode('');
    setSenderName('');
    setPhone('');
    setNote('');
    setRows([{ id: Date.now(), grade: productGrades[0]?.code || '', weightKg: '', size: productSizes[0]?.code || '' }]);
  };

  return (
    <main className="mx-auto min-h-[100dvh] w-full max-w-[716px] bg-[#f2f7f5] px-5 pb-16 pt-8 sm:pt-20" dir="rtl">
      {!loggedIn && (
        <header className="relative mb-7 h-[300px] overflow-hidden rounded-[26px] bg-[#0f382f] text-white sm:h-[462px]">
          <img src={warehouseImg} alt="" className="absolute right-0 top-0 h-auto w-[62%] sm:w-[55%]" />
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5 sm:p-7">
            <div className="h-14 w-14 shrink-0 sm:h-[104px] sm:w-[104px]"><TsMark className="h-full w-full" /></div>
            <div className="min-w-0 flex-1 text-right">
              <h1 className="text-[22px] font-extrabold sm:text-[32px]">ثبت ارسال بار</h1>
              <p className="text-[12px] text-[#d4b455] sm:text-[19px]">TStock · ULTRUFFLE WAREHOUSE</p>
            </div>
          </div>
        </header>
      )}

      {!loggedIn ? (
        <form onSubmit={async (e) => { e.preventDefault(); setError(''); try { const res = await apiRequest<any>(resolveApiBase(), '/api/auth/login', null, { method: 'POST', body: { username: loginUser.trim(), password: loginPass } }); if (!res.supplierCode) { setError('این حساب تأمین‌کننده ندارد؛ در وب بخش کاربران برایش تأمین‌کننده ثبت کنید.'); return; } setSupplierCode(res.supplierCode); setLoggedIn(true); } catch { setError('نام کاربری یا رمز نادرست است.'); } }} className="space-y-5 rounded-[26px] border border-[#d9e3de] bg-white p-5 sm:p-7">
          <b className="block text-[19px] sm:text-[24px]">ورود ارسال‌کننده</b>
          {error && <div className="rounded-lg bg-[#fdecec] px-3 py-2 text-[14px] font-bold text-[#a33]" role="alert">{error}</div>}
          <label className="block text-[15px] font-bold text-[#435a52] sm:text-[18px]">نام کاربری<input value={loginUser} onChange={(e) => setLoginUser(e.target.value)} required dir="ltr" className={`${inputClass} h-14 sm:h-[78px]`} /></label>
          <label className="block text-[15px] font-bold text-[#435a52] sm:text-[18px]">رمز عبور<input type="password" value={loginPass} onChange={(e) => setLoginPass(e.target.value)} required dir="ltr" className={`${inputClass} h-14 sm:h-[78px]`} /></label>
          <button type="submit" className="h-14 w-full rounded-xl bg-[#176b50] text-[17px] font-bold text-white sm:h-[78px] sm:text-[21px]">ورود</button>
        </form>
      ) : doneCode ? (
        <section className="rounded-2xl border border-[#d9e3de] bg-white p-6 text-center">
          <p className="text-[17px] font-extrabold text-[#176b50]">ارسال شما ثبت شد ✓</p>
          <p className="mt-2 text-[14px] text-[#435a52]">کد پیگیری:</p>
          <p className="mt-1 font-mono text-[22px] font-bold text-[#18302a]" dir="ltr">{doneCode}</p>
          <p className="mt-2 text-[13px] text-[#718079]">این کد را نزد خود نگه دارید؛ اطلاعات بار هنگام دریافت در انبار دیده می‌شود.</p>
          <button
            type="button"
            onClick={reset}
            className="mt-5 h-12 rounded-lg bg-[#176b50] px-6 text-[14px] font-bold text-white"
          >
            ثبت ارسال دیگر
          </button>
        </section>
      ) : (
        <form onSubmit={submit} className="space-y-4 rounded-2xl border border-[#d9e3de] bg-white p-4 sm:p-5">
          <p className="text-[14px] text-[#435a52]">مشخصات باری را که ارسال می‌کنید وارد کنید تا هنگام رسیدن به انبار، دریافت سریع‌تر انجام شود.</p>
          {error && (
            <div className="rounded-lg bg-[#fdecec] px-3 py-2 text-[14px] font-bold text-[#a33]" role="alert">{error}</div>
          )}
          <div className="grid gap-3">
            <label className={labelClass}>
              محصول
              <select value={productCode} onChange={(e) => changeProduct(e.target.value)} required className={inputClass}>
                {products.map((p) => (
                  <option key={p.code} value={p.code}>{p.name}</option>
                ))}
              </select>
            </label>
          </div>

          <div className="rounded-xl border border-[#e3ece8] bg-[#fbfdfc] p-3">
            <div className="mb-2 flex items-center justify-between">
              <b className="text-[13px] font-bold text-[#435a52]">گرید، وزن و اندازه ارسالی</b>
              <span className="text-[13px] text-[#718079]">
                مجموع: <b className="font-mono text-[#18302a]">{totalKg.toLocaleString('fa-IR')}</b> kg
              </span>
            </div>
            {productCode && !productGrades.length && (
              <p className="mb-2 text-[12px] font-bold text-[#a33]">
                برای این محصول گریدی ثبت نشده است؛ اول در وب، بخش محصولات، برایش ثبت کنید.
              </p>
            )}
            <div className="space-y-3">
              {rows.map((row, idx) => (
                <div key={row.id} className="grid gap-2.5 rounded-xl border border-[#d9e3de] bg-white p-3 shadow-[0_6px_18px_rgba(15,56,47,0.12)]">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-bold text-[#718079]">
                      ردیف {(idx + 1).toLocaleString('fa-IR')}
                    </span>
                    {rows.length > 1 && (
                      <button
                        type="button"
                        aria-label="حذف ردیف گرید"
                        title="حذف"
                        onClick={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
                        className="grid h-8 w-8 place-items-center rounded-md text-[#b84242] hover:bg-[#fdecec]"
                      >
                        <TrashIcon size={17} />
                      </button>
                    )}
                  </div>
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
                      {productSizes.map((x) => (<option key={x.code} value={x.code}>{x.name || x.code}</option>))}
                    </select>
                  </label>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setRows((prev) => [...prev, { id: Date.now(), grade: '', weightKg: '', size: productSizes[0]?.code || '' }])}
              className="mt-3 h-12 rounded-lg border border-[#176b50] bg-white px-5 text-[14px] font-bold text-[#176b50]"
            >
              + افزودن ردیف
            </button>
          </div>

          <label className={labelClass}>
            توضیح (اختیاری)
            <textarea value={note} onChange={(e) => setNote(e.target.value)} className="mt-1 min-h-[72px] w-full rounded-lg border border-[#d9e3de] bg-white px-3 py-2 text-[15px] outline-none focus:border-[#176b50]" />
          </label>

          <button
            type="submit"
            disabled={busy || !supplierCode || !productCode}
            className="h-12 w-full rounded-lg bg-[#176b50] px-6 text-[15px] font-bold text-white disabled:opacity-40"
          >
            {busy ? 'در حال ثبت...' : 'ثبت ارسال'}
          </button>
        </form>
      )}
    </main>
  );
}

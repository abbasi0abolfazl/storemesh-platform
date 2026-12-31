import React, { useEffect, useMemo, useState } from 'react';
import { apiRequest, newIdempotencyKey, resolveApiBase } from '../core/api';
import { cleanMasterLabel } from '../core/format';
import { TsMark } from '../shared/BrandMark';
import { CheckIcon, ConfirmModal, EditIcon, TrashIcon } from '../shared/UIPrimitives';
import warehouseImg from './warehouse-vector.svg';

interface OptionItem { code: string; name: string; productCodes?: string[] }

// Only items registered for the selected product are shown.
const forProduct = (items: OptionItem[], productCode: string) =>
  items.filter((x) => x.productCodes?.includes(productCode));
const SENDER_ORIGINS = [
  { code: 'TH', name: 'تهران' },
  { code: 'AL', name: 'البرز' },
  { code: 'MZ', name: 'مازندران' },
  { code: 'GL', name: 'گیلان' },
  { code: 'GS', name: 'گلستان' },
  { code: 'SM', name: 'سمنان' },
  { code: 'KR', name: 'خراسان رضوی' },
  { code: 'KN', name: 'خراسان شمالی' },
  { code: 'KJ', name: 'خراسان جنوبی' },
  { code: 'QM', name: 'قم' },
  { code: 'QZ', name: 'قزوین' },
  { code: 'MK', name: 'مرکزی' },
  { code: 'ES', name: 'اصفهان' },
  { code: 'YZ', name: 'یزد' },
  { code: 'KM', name: 'کرمان' },
  { code: 'FR', name: 'فارس' },
  { code: 'BS', name: 'بوشهر' },
  { code: 'HR', name: 'هرمزگان' },
  { code: 'SB', name: 'سیستان و بلوچستان' },
  { code: 'KH', name: 'خوزستان' },
  { code: 'LR', name: 'لرستان' },
  { code: 'IL', name: 'ایلام' },
  { code: 'KS', name: 'کرمانشاه' },
  { code: 'KD', name: 'کردستان' },
  { code: 'HM', name: 'همدان' },
  { code: 'ZN', name: 'زنجان' },
  { code: 'AR', name: 'اردبیل' },
  { code: 'AS', name: 'آذربایجان شرقی' },
  { code: 'AG', name: 'آذربایجان غربی' },
  { code: 'CH', name: 'چهارمحال و بختیاری' },
  { code: 'KB', name: 'کهگیلویه و بویراحمد' },
];
interface Row { id: number; grade: string; weightKg: string; size: string }
interface SenderDeclarationItem {
  id: string;
  code: string;
  status: string;
  supplierCode: string;
  supplierName?: string;
  productCode: string;
  productName?: string;
  sizeCode?: string | null;
  senderName?: string | null;
  phone?: string | null;
  note?: string | null;
  expectedTotalKg?: number;
  createdAt?: string;
  expectedGradeWeights?: Array<{ grade: string; weightKg: number; size?: string }>;
}

const SENDER_AUTH_KEY = 'storemesh_sender_auth_v1';
const SENDER_DRAFT_KEY = 'storemesh_sender_draft_v1';

const readSessionJson = <T,>(key: string): T | null => {
  try {
    if (typeof sessionStorage === 'undefined') return null;
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
};

const writeSessionJson = (key: string, value: unknown | null) => {
  try {
    if (typeof sessionStorage === 'undefined') return;
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore storage quota or availability errors */
  }
};

const inputClass =
  'mt-1.5 h-12 w-full rounded-xl border border-[#cfdcd6] bg-white px-3.5 text-[15px] text-[#18302a] outline-none transition focus:border-[#176b50] focus:ring-2 focus:ring-[#176b50]/15';
const labelClass = 'text-[13px] font-bold text-[#3c564e]';

export function SenderApp() {
  const initialAuth = useMemo(
    () => readSessionJson<{ authToken: string; supplierCode: string; loginUser: string }>(SENDER_AUTH_KEY),
    [],
  );
  const initialDraft = useMemo(
    () => readSessionJson<{
      productCode?: string;
      sizeCode?: string;
      senderName?: string;
      phone?: string;
      note?: string;
      rows?: Row[];
      doneId?: string;
      doneCode?: string;
      editingId?: string;
      savedSnapshot?: { productCode: string; sizeCode: string; senderName?: string; phone?: string; note: string; rows: Row[] } | null;
      doneSummary?: {
        code: string;
        supplierName: string;
        productName: string;
        createdAt: string;
        totalKg: number;
        senderName?: string;
        phone?: string;
        note?: string;
        items: Array<{ gradeName: string; sizeName?: string; weightKg: number }>;
      } | null;
    }>(SENDER_DRAFT_KEY),
    [],
  );

  const [suppliers, setSuppliers] = useState<OptionItem[]>([]);
  const [products, setProducts] = useState<OptionItem[]>([]);
  const [grades, setGrades] = useState<OptionItem[]>([]);
  const [sizes, setSizes] = useState<OptionItem[]>([]);
  const [sizeCode, setSizeCode] = useState(() => initialDraft?.sizeCode || '');
  const [supplierCode, setSupplierCode] = useState(() => initialAuth?.supplierCode || '');
  const [productCode, setProductCode] = useState(() => initialDraft?.productCode || '');
  const [senderName, setSenderName] = useState(() => initialDraft?.senderName || '');
  const [phone, setPhone] = useState(() => initialDraft?.phone || '');
  const [originCode, setOriginCode] = useState('');
  const [note, setNote] = useState(() => initialDraft?.note || '');
  const [rows, setRows] = useState<Row[]>(() =>
    Array.isArray(initialDraft?.rows) && initialDraft.rows.length
      ? initialDraft.rows
      : [{ id: 1, grade: '', weightKg: '', size: '' }],
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const [expandedRowId, setExpandedRowId] = useState<number | null>(null);
  const [focusRowId, setFocusRowId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [doneId, setDoneId] = useState(() => initialDraft?.doneId || '');
  const [doneCode, setDoneCode] = useState(() => initialDraft?.doneCode || '');
  const [editingId, setEditingId] = useState(() => initialDraft?.editingId || '');
  const [editSavedNotice, setEditSavedNotice] = useState('');
  const [savedSnapshot, setSavedSnapshot] = useState<{
    productCode: string;
    sizeCode: string;
    senderName?: string;
    phone?: string;
    note: string;
    rows: Row[];
  } | null>(() => initialDraft?.savedSnapshot ?? null);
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
  } | null>(() => initialDraft?.doneSummary ?? null);
  const [recentDeclarations, setRecentDeclarations] = useState<SenderDeclarationItem[]>([]);
  const [loggedIn, setLoggedIn] = useState(() => Boolean(initialAuth?.authToken && initialAuth?.supplierCode));
  const [authToken, setAuthToken] = useState(() => initialAuth?.authToken || '');
  const [loginUser, setLoginUser] = useState(() => initialAuth?.loginUser || '');
  const [loginPass, setLoginPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loginBusy, setLoginBusy] = useState(false);

  const refreshDeclarations = async (token = authToken) => {
    if (!token) return;
    try {
      const res = await apiRequest<{ items: SenderDeclarationItem[] }>(
        resolveApiBase(),
        '/api/sender-declarations',
        token,
      );
      setRecentDeclarations(res.items ?? []);
    } catch (err: any) {
      if (err?.status === 401) {
        writeSessionJson(SENDER_AUTH_KEY, null);
        setAuthToken('');
        setSupplierCode('');
        setLoggedIn(false);
        setError('نشست شما منقضی شده است؛ لطفاً دوباره وارد شوید.');
      }
    }
  };

  useEffect(() => {
    if (loggedIn && authToken && supplierCode) {
      writeSessionJson(SENDER_AUTH_KEY, { authToken, supplierCode, loginUser });
      void refreshDeclarations(authToken);
    } else {
      setRecentDeclarations([]);
    }
  }, [loggedIn, authToken, supplierCode]);

  useEffect(() => {
    if (!loggedIn) return;
    writeSessionJson(SENDER_DRAFT_KEY, {
      productCode,
      sizeCode,
      senderName,
      phone,
      note,
      rows,
      doneId,
      doneCode,
      editingId,
      savedSnapshot,
      doneSummary,
    });
  }, [loggedIn, productCode, sizeCode, senderName, phone, note, rows, doneId, doneCode, editingId, savedSnapshot, doneSummary]);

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

  const validRows = useMemo(
    () => rows.filter((r) => r.grade && Number(r.weightKg) > 0),
    [rows],
  );
  const allRowsComplete = useMemo(
    () => rows.length > 0 && rows.every((r) => Boolean(r.grade) && Number(r.weightKg) > 0),
    [rows],
  );
  const sizePool = useMemo(
    () => (productSizes.length ? productSizes.map((s) => s.code) : ['']),
    [productSizes],
  );
  const unusedPairs = useMemo(() => {
    const taken = new Set(rows.filter((r) => r.grade).map((r) => `${r.grade}::${r.size || ''}`));
    const out: Array<{ grade: string; size: string }> = [];
    for (const g of productGrades) {
      for (const s of sizePool) {
        if (!taken.has(`${g.code}::${s}`)) out.push({ grade: g.code, size: s });
      }
    }
    return out;
  }, [productGrades, rows, sizePool]);
  const canAddRow = allRowsComplete && unusedPairs.length > 0 && rows.length < 20;
  const hasDuplicatePair = useMemo(() => {
    const seen = new Set<string>();
    for (const r of rows) {
      if (!r.grade) continue;
      const key = `${r.grade}::${r.size || ''}`;
      if (seen.has(key)) return true;
      seen.add(key);
    }
    return false;
  }, [rows]);
  const canSubmit = Boolean(supplierCode && productCode && originCode) && allRowsComplete && !hasDuplicatePair;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierCode || !productCode) {
      setError('تأمین‌کننده و محصول را انتخاب کنید.');
      return;
    }
    const seenPairs = new Set<string>();
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const rowNum = (i + 1).toLocaleString('en-US');
      if (!r.grade) {
        setError(`لطفاً در ردیف ${rowNum} گرید را انتخاب کنید.`);
        return;
      }
      if (!(Number(r.weightKg) > 0)) {
        setError(`لطفاً در ردیف ${rowNum} وزن معتبر (بیشتر از صفر) وارد کنید.`);
        return;
      }
      const pairKey = `${r.grade}::${r.size || ''}`;
      if (seenPairs.has(pairKey)) {
        setError(`ترکیب گرید و اندازه در ردیف ${rowNum} تکراری است.`);
        return;
      }
      seenPairs.add(pairKey);
    }
    const valid = rows.filter((r) => r.grade && Number(r.weightKg) > 0);
    if (!valid.length) {
      setError('دست‌کم یک ردیف گرید با وزن معتبر را کامل کنید.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const payload = {
        supplierCode,
        productCode,
        sizeCode: sizeCode || undefined,
        senderName: senderName.trim() || undefined,
        phone: phone.trim() || undefined,
        originCode: originCode || undefined,
        note: note.trim() || undefined,
        expectedGradeWeights: valid.map((r) => ({ grade: r.grade, weightKg: Number(r.weightKg), size: r.size || undefined })),
      };
      const isEdit = Boolean(editingId);
      const saved = isEdit
        ? await apiRequest<{ id: string; code: string; createdAt?: string; expectedTotalKg?: number }>(
            resolveApiBase(),
            `/api/sender-declarations/${encodeURIComponent(editingId)}`,
            authToken || null,
            {
              method: 'PATCH',
              idempotencyKey: newIdempotencyKey(),
              body: payload,
            },
          )
        : await apiRequest<{ id: string; code: string; createdAt?: string; expectedTotalKg?: number }>(
            resolveApiBase(),
            '/api/sender-declarations',
            authToken || null,
            {
              method: 'POST',
              idempotencyKey: newIdempotencyKey(),
              body: payload,
            },
          );
      setDoneId(saved.id || editingId);
      setDoneCode(saved.code || doneCode);
      setEditingId('');
      setEditSavedNotice(isEdit ? 'تغییرات ارسال با حفظ همان کد پیگیری ذخیره شد.' : '');
      setSavedSnapshot({
        productCode,
        sizeCode,
        senderName,
        phone,
        note,
        rows: valid.map((r) => ({ ...r })),
      });
      setDoneSummary({
        code: saved.code || doneCode,
        supplierName: suppliers.find((s) => s.code === supplierCode)?.name || supplierCode,
        productName: products.find((p) => p.code === productCode)?.name || productCode,
        createdAt: saved.createdAt || doneSummary?.createdAt || new Date().toISOString(),
        totalKg: Number(saved.expectedTotalKg ?? totalKg),
        senderName: senderName.trim() || undefined,
        phone: phone.trim() || undefined,
        note: note.trim() || undefined,
        items: valid.map((r) => ({
          gradeName: cleanMasterLabel(r.grade, grades),
          sizeName: r.size ? cleanMasterLabel(r.size, sizes) : undefined,
          weightKg: Number(r.weightKg),
        })),
      });
      void refreshDeclarations();
    } catch (err: any) {
      if (err?.status === 401) {
        writeSessionJson(SENDER_AUTH_KEY, null);
        setAuthToken('');
        setSupplierCode('');
        setLoggedIn(false);
        setError('نشست شما منقضی شده است؛ لطفاً دوباره وارد شوید.');
      } else if (err?.code === 'SENDER_DECLARATION_ALREADY_USED') {
        setError('این ارسال قبلاً در انبار پذیرش شده و دیگر قابل ویرایش نیست.');
      } else if (err?.code === 'SENDER_DECLARATION_GRADE_DUPLICATE') {
        setError('هر ترکیب گرید و اندازه فقط یک‌بار می‌تواند ثبت شود.');
      } else {
        setError('ثبت یا ویرایش ارسال انجام نشد؛ اطلاعات را بررسی و دوباره تلاش کنید.');
      }
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    writeSessionJson(SENDER_DRAFT_KEY, null);
    setDoneId('');
    setDoneCode('');
    setEditingId('');
    setEditSavedNotice('');
    setSavedSnapshot(null);
    setDoneSummary(null);
    setError('');
    setSenderName('');
    setPhone('');
    setNote('');
    setRows([{ id: Date.now(), grade: productGrades[0]?.code || '', weightKg: '', size: productSizes[0]?.code || '' }]);
  };

  const logout = () => {
    writeSessionJson(SENDER_AUTH_KEY, null);
    setLoggedIn(false);
    setAuthToken('');
    setSupplierCode('');
    setRecentDeclarations([]);
    reset();
  };

  const loadDeclarationForEdit = (item: SenderDeclarationItem) => {
    const nextSizes = forProduct(sizes, item.productCode);
    const loadedRows: Row[] = (item.expectedGradeWeights ?? []).map((rw, idx) => ({
      id: Date.now() + idx,
      grade: rw.grade,
      weightKg: String(rw.weightKg),
      size: rw.size || item.sizeCode || nextSizes[0]?.code || '',
    }));
    const safeRows = loadedRows.length ? loadedRows : [{ id: Date.now(), grade: '', weightKg: '', size: '' }];
    setError('');
    setEditSavedNotice('');
    setDoneId(item.id);
    setDoneCode(item.code);
    setEditingId(item.id);
    setProductCode(item.productCode);
    setSizeCode(item.sizeCode || nextSizes[0]?.code || '');
    setSenderName(item.senderName || '');
    setPhone(item.phone || '');
    setNote(item.note || '');
    setRows(safeRows);
    setSavedSnapshot({
      productCode: item.productCode,
      sizeCode: item.sizeCode || nextSizes[0]?.code || '',
      senderName: item.senderName || '',
      phone: item.phone || '',
      note: item.note || '',
      rows: safeRows.map((r) => ({ ...r })),
    });
    setDoneSummary({
      code: item.code,
      supplierName: item.supplierName || suppliers.find((s) => s.code === item.supplierCode)?.name || item.supplierCode,
      productName: item.productName || products.find((p) => p.code === item.productCode)?.name || item.productCode,
      createdAt: item.createdAt || new Date().toISOString(),
      totalKg: Number(item.expectedTotalKg ?? 0),
      senderName: item.senderName || undefined,
      phone: item.phone || undefined,
      note: item.note || undefined,
      items: (item.expectedGradeWeights ?? []).map((rw) => ({
        gradeName: cleanMasterLabel(rw.grade, grades),
        sizeName: rw.size ? cleanMasterLabel(rw.size, sizes) : undefined,
        weightKg: Number(rw.weightKg),
      })),
    });
  };

  const startEdit = () => {
    if (!doneId) return;
    setError('');
    setEditSavedNotice('');
    setEditingId(doneId);
  };

  const cancelEdit = () => {
    setError('');
    setEditingId('');
    if (savedSnapshot) {
      setProductCode(savedSnapshot.productCode);
      setSizeCode(savedSnapshot.sizeCode);
      setSenderName(savedSnapshot.senderName ?? '');
      setPhone(savedSnapshot.phone ?? '');
      setNote(savedSnapshot.note);
      setRows(savedSnapshot.rows.map((r) => ({ ...r })));
    }
  };

  const [copiedCode, setCopiedCode] = useState(false);
  const [pendingLoadEdit, setPendingLoadEdit] = useState<SenderDeclarationItem | null>(null);

  const selectedSupplierName =
    suppliers.find((s) => s.code === supplierCode)?.name || supplierCode;
  const selectedProductName =
    products.find((p) => p.code === productCode)?.name || productCode || '—';

  const copyTrackingCode = async (code: string) => {
    try {
      await navigator.clipboard?.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  const menuButton = (
    <button
      type="button"
      aria-label="منو"
      title="منو"
      onClick={() => setMenuOpen(true)}
      className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-[#d4e2dc] bg-[#f7faf8] text-[#17342d] transition hover:bg-[#eef7f3]"
    >
      <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <line x1="4" y1="7" x2="20" y2="7" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="17" x2="20" y2="17" />
      </svg>
    </button>
  );

  return (
    <main
      className={`mx-auto min-h-[100dvh] w-full bg-[#eef4f1] px-3 sm:px-6 ${
        !loggedIn
          ? 'flex max-w-[960px] flex-col justify-center py-4 sm:py-8'
          : doneCode && !editingId
            ? 'max-w-[760px] pb-12 pt-5 sm:pt-10'
            : 'max-w-[1060px] pb-24 pt-4 sm:pb-12 sm:pt-8'
      }`}
      dir="rtl"
    >
      {!loggedIn ? (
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
                  <h1 className="text-[21px] font-extrabold tracking-tight sm:text-[26px] md:text-[30px]">ثبت ارسال بار</h1>
                  <p className="mt-0.5 text-[11px] font-semibold tracking-wide text-[#e0c164] sm:text-[13px]">
                    TStock · ULTRUFFLE WAREHOUSE
                  </p>
                </div>
              </div>
              <p className="hidden text-[13px] leading-6 text-[#bfd6cd] md:block">
                اعلام وزن و گرید محموله پیش از تحویل به انبار برای پذیرش سریع‌تر در ایستگاه دریافت.
              </p>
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
                setAuthToken(res.token || '');
                setSupplierCode(res.supplierCode);
                setLoggedIn(true);
              } catch {
                setError('نام کاربری یا رمز نادرست است.');
              } finally {
                setLoginBusy(false);
              }
            }}
            className="flex flex-col justify-center space-y-4 p-5 sm:space-y-5 sm:p-7"
          >
            <div>
              <h2 className="text-[19px] font-extrabold text-[#17342d] sm:text-[23px]">ورود ارسال‌کننده</h2>
              <p className="mt-1 text-[13px] text-[#4d5f58]">برای ثبت بار جدید وارد حساب تأمین‌کننده شوید.</p>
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
                  value={loginUser}
                  onChange={(e) => setLoginUser(e.target.value)}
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
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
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
              disabled={loginBusy}
              className="h-12 w-full rounded-xl bg-[#176b50] text-[16px] font-extrabold text-white shadow-[0_6px_18px_rgba(23,107,80,0.28)] transition hover:bg-[#135942] active:scale-[0.99] disabled:opacity-60 sm:h-13 sm:text-[17px]"
            >
              {loginBusy ? 'در حال ورود...' : 'ورود به سامانه'}
            </button>
          </form>
        </section>
      ) : doneCode && !editingId ? (
        <section className="space-y-5 rounded-[24px] border border-[#d4e2dc] bg-white p-4 shadow-[0_8px_28px_rgba(15,56,47,0.08)] sm:p-6">
          <div className="flex items-center justify-between gap-3 border-b border-[#e6efeb] pb-3.5">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 shrink-0"><TsMark className="h-full w-full" /></div>
              <div>
                <h1 className="text-[17px] font-extrabold text-[#17342d]">رسید ثبت ارسال بار</h1>
                <p className="text-[12px] font-bold text-[#176b50]">
                  تأمین‌کننده: {doneSummary?.supplierName || selectedSupplierName}
                </p>
              </div>
            </div>
            {menuButton}
          </div>

          {editSavedNotice && (
            <div className="rounded-xl border border-[#b7e2ce] bg-[#e2f5ec] px-3.5 py-2.5 text-[13px] font-bold text-[#0e6242]">
              {editSavedNotice}
            </div>
          )}

          <div className="flex flex-col items-center pt-1 text-center">
            <div className="grid h-14 w-14 place-items-center rounded-full bg-[#dff3e9] text-[#176b50] shadow-[0_4px_14px_rgba(23,107,80,0.16)]">
              <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h3 className="mt-3 text-[18px] font-extrabold text-[#17342d]">ارسال شما با موفقیت ثبت شد</h3>
            <div className="mt-3 inline-flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-[#cde3d9] bg-[#f3faf6] px-5 py-2.5">
              <div className="text-center">
                <span className="block text-[12px] font-bold text-[#527065]">کد پیگیری</span>
                <b className="mt-0.5 block font-mono text-[22px] font-extrabold tracking-wide text-[#176b50]" dir="ltr">{doneCode}</b>
              </div>
              <button
                type="button"
                onClick={() => copyTrackingCode(doneCode)}
                className="min-h-[44px] rounded-xl border border-[#b9d6ca] bg-white px-3.5 text-[12px] font-bold text-[#176b50] transition hover:bg-[#e8f4ee]"
              >
                {copiedCode ? <span className="inline-flex items-center gap-1"><CheckIcon size={14} />کپی شد</span> : 'کپی کد'}
              </button>
            </div>
          </div>

          {doneSummary && (
            <div className="space-y-3 rounded-2xl border border-[#dce8e2] bg-[#fbfdfc] p-4 text-[13px]">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div>
                  <span className="text-[#4d5f58]">محصول</span>
                  <b className="mt-0.5 block text-[14px] text-[#18302a]">{doneSummary.productName}</b>
                </div>
                <div>
                  <span className="text-[#4d5f58]">مجموع وزن</span>
                  <b className="mt-0.5 block text-right font-mono text-[14px] text-[#176b50]" dir="ltr">
                    {doneSummary.totalKg.toLocaleString('en-US')} kg
                  </b>
                </div>
                <div>
                  <span className="text-[#4e6059]">زمان ثبت</span>
                  <b className="mt-0.5 block text-right font-mono text-[14px] text-[#18302a]" dir="ltr">
                    {new Date(doneSummary.createdAt).toLocaleString('fa-IR-u-nu-latn', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </b>
                </div>
                {doneSummary.senderName && (
                  <div>
                    <span className="text-[#4e6059]">نام فرستنده</span>
                    <b className="mt-0.5 block text-[14px] text-[#18302a]">{doneSummary.senderName}</b>
                  </div>
                )}
                {doneSummary.phone && (
                  <div>
                    <span className="text-[#4e6059]">شماره تماس</span>
                    <b className="mt-0.5 block text-right font-mono text-[14px] text-[#18302a]" dir="ltr">{doneSummary.phone}</b>
                  </div>
                )}
                {doneSummary.note && (
                  <div className="col-span-2 sm:col-span-3">
                    <span className="text-[#4e6059]">توضیح</span>
                    <b className="mt-0.5 block text-[13px] font-medium text-[#18302a]">{doneSummary.note}</b>
                  </div>
                )}
              </div>

              <div className="border-t border-[#e3ece8] pt-3">
                <span className="mb-2 block text-[12px] font-bold text-[#527065]">جزئیات گرید و وزن ({doneSummary.items.length.toLocaleString('en-US')} ردیف)</span>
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
                        {item.weightKg.toLocaleString('en-US')} kg
                      </b>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <p className="text-center text-[12px] text-[#4e6059]">
            این رسید را نزد خود نگه دارید؛ اطلاعات بار هنگام دریافت در انبار دیده می‌شود.
          </p>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {doneId && (
              <button
                type="button"
                onClick={startEdit}
                className="inline-flex h-12 w-full items-center justify-center gap-1.5 rounded-xl border border-[#176b50] bg-white text-[15px] font-extrabold text-[#176b50] transition hover:bg-[#eef7f3] active:scale-[0.99]"
              >
                <EditIcon size={16} />
                ویرایش همین ارسال
              </button>
            )}
            <button
              type="button"
              onClick={reset}
              className="h-12 w-full rounded-xl bg-[#176b50] text-[15px] font-extrabold text-white shadow-[0_6px_18px_rgba(23,107,80,0.22)] transition hover:bg-[#135942] active:scale-[0.99]"
            >
              + ثبت ارسال دیگر
            </button>
          </div>
        </section>
      ) : (
        <form onSubmit={submit} className="lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-5">
          <div className="space-y-5 rounded-[24px] border border-[#d4e2dc] bg-white p-4 shadow-[0_8px_28px_rgba(15,56,47,0.08)] sm:p-6">
            <div className="flex items-center justify-between gap-3 border-b border-[#e6efeb] pb-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-9 w-9 shrink-0"><TsMark className="h-full w-full" /></div>
                <div className="min-w-0">
                  <h1 className="text-[17px] font-extrabold text-[#17342d]">
                    {editingId ? 'ویرایش ارسال بار' : 'ثبت ارسال بار'}
                  </h1>
                  <p className="truncate text-[12px] font-bold text-[#176b50]">
                    تأمین‌کننده: {selectedSupplierName}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {editingId && (
                  <button
                    type="button"
                    onClick={cancelEdit}
                    className="min-h-[44px] rounded-lg border border-[#d4e2dc] bg-white px-3 text-[13px] font-bold text-[#365148] hover:bg-[#f4f7f5] sm:min-h-[40px]"
                  >
                    بازگشت به رسید
                  </button>
                )}
                {menuButton}
              </div>
            </div>

            {editingId && doneCode && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#f2d09b] bg-[#fff8ea] px-3.5 py-2.5 text-[13px] font-bold text-[#8f5b12]">
                <span>در حال ویرایش ارسال ثبت‌شده (تا پیش از پذیرش انبار)</span>
                <span className="font-mono text-[#176b50]" dir="ltr">{doneCode}</span>
              </div>
            )}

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

            <label className={`${labelClass} block`}>
              محل ارسال *
              <select value={originCode} onChange={(e) => setOriginCode(e.target.value)} required className={inputClass} aria-label="محل ارسال">
                <option value="">انتخاب استان محل ارسال</option>
                {SENDER_ORIGINS.map((o) => (
                  <option key={o.code} value={o.code}>{o.name}</option>
                ))}
              </select>
            </label>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <b className="text-[14px] font-extrabold text-[#17342d]">گرید، وزن و اندازه ارسالی</b>
                <span className="rounded-full bg-[#e8f4ee] px-3 py-1 text-[13px] font-bold text-[#176b50]">
                  مجموع: <b className="font-mono">{totalKg.toLocaleString('en-US')}</b> kg
                </span>
              </div>

              {productCode && !productGrades.length && (
                <p className="rounded-xl border border-[#f3d4a6] bg-[#fff9ef] px-3.5 py-2 text-[13px] font-bold text-[#8f5b12]">
                  برای این محصول گریدی ثبت نشده است؛ ابتدا در وب (بخش محصولات) گرید اضافه کنید.
                </p>
              )}

              <div className="space-y-3">
                {rows.map((row, idx) => {
                  const missingGrade = !row.grade && Number(row.weightKg) > 0;
                  const isExpanded = (expandedRowId ?? rows[rows.length - 1]?.id) === row.id;
                  if (!isExpanded) {
                    const gradeName = productGrades.find((g) => g.code === row.grade)?.name || cleanMasterLabel(row.grade, grades);
                    const sizeName = productSizes.find((x) => x.code === row.size)?.name || row.size;
                    return (
                      <div key={row.id} className="flex items-center justify-between gap-2 rounded-2xl border border-r-4 border-[#d6e4de] border-r-[#176b50] bg-[#fbfdfc] px-3.5 py-2.5">
                        <div className="flex min-w-0 flex-wrap items-center gap-2 text-[13px] font-bold text-[#18302a]">
                          <span className="rounded-md bg-[#eaf3ef] px-2.5 py-0.5 text-[12px] font-extrabold text-[#176b50]">ردیف {(idx + 1).toLocaleString('en-US')}</span>
                          <span>{gradeName || '—'}</span>
                          {sizeName && <span className="text-[#527065]">اندازه {sizeName}</span>}
                          {Number(row.weightKg) > 0 && <span className="font-mono" dir="ltr">{Number(row.weightKg).toLocaleString('en-US')} kg</span>}
                        </div>
                        <button type="button" onClick={() => setExpandedRowId(row.id)} className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg border border-[#176b50] bg-white px-3 text-[13px] font-bold text-[#176b50] hover:bg-[#eef7f3]">
                          <EditIcon size={15} /> ویرایش
                        </button>
                      </div>
                    );
                  }
                  return (
                  <div
                    key={row.id}
                    className={`rounded-2xl border border-r-4 bg-[#fbfdfc] p-3.5 shadow-[0_3px_12px_rgba(15,56,47,0.06)] ${
                      missingGrade ? 'border-[#e5a3a3] border-r-[#c64545] bg-[#fff9f9]' : 'border-[#d6e4de] border-r-[#176b50]'
                    }`}
                  >
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-md bg-[#eaf3ef] px-2.5 py-0.5 text-[12px] font-extrabold text-[#176b50]">
                          ردیف {(idx + 1).toLocaleString('en-US')}
                        </span>
                        {missingGrade && (
                          <span className="rounded-md bg-[#fdecec] px-2 py-0.5 text-[12px] font-bold text-[#a62b2b]">
                            گرید انتخاب نشده
                          </span>
                        )}
                        {Number(row.weightKg) > 0 && (
                          <span className="font-mono text-[12px] font-bold text-[#3c564e]" dir="ltr">
                            {Number(row.weightKg).toLocaleString('en-US')} kg
                          </span>
                        )}
                      </div>
                      {rows.length > 1 && (
                        <button
                          type="button"
                          aria-label="حذف ردیف گرید"
                          title="حذف"
                          onClick={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
                          className="grid h-11 w-11 place-items-center rounded-lg text-[#a62b2b] hover:bg-[#fdecec]"
                        >
                          <TrashIcon size={16} />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <label className={labelClass}>
                        گرید *
                        <select
                          required
                          autoFocus={row.id === focusRowId}
                          aria-label={`گرید ${idx + 1}`}
                          value={row.grade}
                          onChange={(e) => {
                            const nextGrade = e.target.value;
                            setError('');
                            setRows((prev) => prev.map((r) => {
                              if (r.id !== row.id) return r;
                              if (!nextGrade) return { ...r, grade: '' };
                              const conflict = prev.some((o) => o.id !== row.id && o.grade === nextGrade && (o.size || '') === (r.size || ''));
                              const nextSize = conflict
                                ? (sizePool.find((s) => !prev.some((o) => o.id !== row.id && o.grade === nextGrade && (o.size || '') === s)) ?? r.size)
                                : r.size;
                              return { ...r, grade: nextGrade, size: nextSize };
                            }));
                          }}
                          className={`${inputClass} ${missingGrade ? 'border-[#c64545]' : ''}`}
                        >
                          <option value="">انتخاب گرید</option>
                          {productGrades
                            .filter((g) => g.code === row.grade || sizePool.some((s) => !rows.some((r) => r.id !== row.id && r.grade === g.code && (r.size || '') === s)))
                            .map((g) => (
                              <option key={g.code} value={g.code}>{g.name || cleanMasterLabel(g.code)}</option>
                            ))}
                        </select>
                      </label>
                      <label className={labelClass}>
                        وزن (kg) *
                        <input
                          required
                          aria-label={`وزن گرید ${idx + 1}`}
                          value={row.weightKg}
                          onChange={(e) => {
                            setError('');
                            const normalized = e.target.value
                              .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
                              .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
                              .replace(',', '.')
                              .replace(/[^0-9.]/g, '')
                              .replace(/(\..*)\./g, '$1');
                            updateRow(row.id, 'weightKg', normalized);
                          }}
                          className={`${inputClass} text-center font-mono`}
                          inputMode="decimal"
                          pattern="[0-9]*[.]?[0-9]*"
                          type="text"
                          autoComplete="off"
                          dir="ltr"
                          placeholder="0"
                        />
                      </label>
                      <label className={labelClass}>
                        اندازه
                        <select
                          aria-label={`اندازه ${idx + 1}`}
                          value={row.size}
                          onChange={(e) => {
                            setError('');
                            updateRow(row.id, 'size', e.target.value);
                          }}
                          className={inputClass}
                        >
                          {productSizes.length === 0 && <option value="">— بدون اندازه —</option>}
                          {productSizes
                            .filter((x) => x.code === row.size || !row.grade || !rows.some((r) => r.id !== row.id && r.grade === row.grade && (r.size || '') === x.code))
                            .map((x) => (<option key={x.code} value={x.code}>{x.name || x.code}</option>))}
                        </select>
                      </label>
                    </div>
                  </div>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={!canAddRow}
                onClick={() => {
                  if (!canAddRow) return;
                  setError('');
                  const nextPair = unusedPairs[0];
                  const newRowId = Date.now();
                  setRows((prev) => [
                    ...prev,
                    { id: newRowId, grade: nextPair?.grade || '', weightKg: '', size: nextPair?.size || '' },
                  ]);
                  setExpandedRowId(newRowId);
                  setFocusRowId(newRowId);
                }}
                className="min-h-[44px] w-full rounded-xl border border-dashed border-[#176b50] bg-[#f4faf7] px-5 text-[14px] font-bold text-[#176b50] transition hover:bg-[#e6f4ed] disabled:cursor-not-allowed disabled:border-[#c9d6d0] disabled:bg-[#f6f8f7] disabled:text-[#869790]"
              >
                {unusedPairs.length === 0 && productGrades.length > 0
                  ? 'همه ترکیب‌های گرید و اندازه اضافه شده‌اند'
                  : rows.length >= 20
                    ? 'حداکثر 20 ردیف مجاز است'
                    : !allRowsComplete
                      ? 'برای افزودن ردیف جدید، ابتدا گرید و وزن ردیف فعلی را کامل کنید'
                      : '+ افزودن ردیف جدید'}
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
              disabled={busy || !canSubmit}
              className="hidden h-12 w-full rounded-xl bg-[#176b50] px-6 text-[16px] font-extrabold text-white shadow-sm transition hover:bg-[#135a43] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40 sm:block lg:hidden"
            >
              {editingId ? (busy ? 'در حال ذخیره...' : 'ذخیره تغییرات ارسال') : (busy ? 'در حال ثبت...' : 'ثبت ارسال')}
            </button>

          </div>

          {/* Desktop sticky live summary sidebar */}
          <aside className="hidden lg:sticky lg:top-6 lg:block">
            <div className="space-y-4 rounded-[24px] border border-[#d4e2dc] bg-white p-5 shadow-[0_8px_28px_rgba(15,56,47,0.08)]">
              <div className="border-b border-[#e6efeb] pb-3">
                <span className="text-[11px] font-extrabold tracking-wider text-[#176b50]">پیش‌نمایش ارسال</span>
                <h3 className="mt-0.5 text-[17px] font-extrabold text-[#17342d]">خلاصه محموله</h3>
              </div>

              <div className="space-y-2.5 rounded-2xl bg-[#f5faf8] p-3.5 text-[13px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#4e6059]">تأمین‌کننده</span>
                  <b className="truncate text-[#18302a]">{selectedSupplierName}</b>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#4e6059]">محصول</span>
                  <b className="truncate text-[#18302a]">{selectedProductName}</b>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#4e6059]">ردیف معتبر</span>
                  <b className="font-mono text-[#18302a]">{validRows.length.toLocaleString('en-US')}</b>
                </div>
                <div className="border-t border-[#dceae3] pt-2.5 flex items-center justify-between gap-2">
                  <span className="font-bold text-[#3c564e]">وزن کل ارسالی</span>
                  <b className="font-mono text-[20px] font-extrabold text-[#176b50]" dir="ltr">
                    {totalKg.toLocaleString('en-US')} kg
                  </b>
                </div>
              </div>

              {validRows.length > 0 && (
                <div className="space-y-1.5">
                  <span className="block text-[12px] font-bold text-[#4e6059]">تفکیک گرید و اندازه</span>
                  {validRows.map((r) => {
                    const gName = cleanMasterLabel(r.grade, grades);
                    const sName = r.size ? cleanMasterLabel(r.size, sizes) : '';
                    return (
                      <div key={r.id} className="flex items-center justify-between gap-2 rounded-xl border border-[#e6efeb] px-3 py-1.5 text-[12px]">
                        <span className="flex flex-wrap items-center gap-1.5 font-bold text-[#18302a]">
                          <span className="rounded bg-[#dff3e9] px-1.5 py-0.5 text-[#0e6242]">گرید {gName}</span>
                          {sName ? <span className="rounded bg-[#fff1cf] px-1.5 py-0.5 text-[#8a4b08]">اندازه {sName}</span> : null}
                        </span>
                        <b className="font-mono text-[#176b50]" dir="ltr">{Number(r.weightKg).toLocaleString('en-US')} kg</b>
                      </div>
                    );
                  })}
                </div>
              )}

              {!allRowsComplete && (
                <p className="rounded-xl border border-[#f2c6c6] bg-[#fdf2f2] px-3 py-2 text-center text-[12px] font-bold text-[#a33]">
                  برای فعال شدن همه ردیف‌ها رو کامل کنید
                </p>
              )}
              {hasDuplicatePair && (
                <p className="rounded-xl border border-[#f2c6c6] bg-[#fdf2f2] px-3 py-2 text-center text-[12px] font-bold text-[#a33]">
                  ترکیب گرید و اندازه تکراری در ردیف‌ها وجود دارد.
                </p>
              )}

              <button
                type="submit"
                disabled={busy || !canSubmit}
                className="h-12 w-full rounded-xl bg-[#176b50] px-6 text-[16px] font-extrabold text-white shadow-[0_6px_18px_rgba(23,107,80,0.25)] transition hover:bg-[#135a43] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {editingId ? (busy ? 'در حال ذخیره...' : 'ذخیره تغییرات ارسال') : (busy ? 'در حال ثبت...' : 'ثبت ارسال')}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="h-11 w-full rounded-xl border border-[#d4e2dc] bg-white px-4 text-[14px] font-bold text-[#365148] hover:bg-[#f4f7f5]"
                >
                  انصراف و بازگشت به رسید
                </button>
              )}
            </div>
          </aside>

          {/* Mobile sticky submit bar */}
          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-[#d4e2dc] bg-white/95 px-3 py-2.5 backdrop-blur-sm sm:hidden" dir="rtl">
            {!allRowsComplete && (
              <p className="mx-auto mb-2 max-w-[680px] rounded-xl border border-[#f2c6c6] bg-[#fdf2f2] px-3 py-2 text-center text-[13px] font-bold text-[#a33]">
                برای فعال شدن همه ردیف‌ها رو کامل کنید
              </p>
            )}
            <div className="mx-auto flex max-w-[680px] items-center gap-3">
              <div className="min-w-0 flex-1">
                <span className="block text-[12px] text-[#4e6059]">جمع وزن ({validRows.length.toLocaleString('en-US')} ردیف)</span>
                <b className="font-mono text-[16px] font-extrabold text-[#176b50]" dir="ltr">
                  {totalKg.toLocaleString('en-US')} kg
                </b>
              </div>
              <button
                type="submit"
                disabled={busy || !canSubmit}
                className="min-h-[46px] min-w-[140px] rounded-xl bg-[#176b50] px-5 text-[15px] font-extrabold text-white shadow-sm transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {editingId ? (busy ? 'در حال ذخیره...' : 'ذخیره تغییرات') : (busy ? 'در حال ثبت...' : 'ثبت ارسال')}
              </button>
            </div>
          </div>
          <ConfirmModal
            open={Boolean(pendingLoadEdit)}
            title="جایگزینی اطلاعات فرم"
            message={`اطلاعات فعلی فرم ذخیره نشده است. با ویرایش ارسال ${pendingLoadEdit?.code || ''}، مقادیر فعلی جایگزین می‌شوند؛ ادامه می‌دهید؟`}
            confirmLabel="ادامه و ویرایش"
            danger={false}
            onCancel={() => setPendingLoadEdit(null)}
            onConfirm={() => {
              if (!pendingLoadEdit) return;
              const target = pendingLoadEdit;
              setPendingLoadEdit(null);
              loadDeclarationForEdit(target);
            }}
          />
        </form>
      )}
      {loggedIn && menuOpen && (
        <div className="fixed inset-0 z-50" role="dialog" aria-label="منوی پنل ارسال‌کننده">
          <button type="button" aria-label="بستن منو" onClick={() => setMenuOpen(false)} className="absolute inset-0 h-full w-full bg-black/40" />
          <aside className="absolute inset-y-0 right-0 flex w-[min(88vw,360px)] flex-col gap-4 overflow-y-auto bg-white p-4 shadow-2xl">
            <div className="flex items-center justify-between gap-2 border-b border-[#e6efeb] pb-3">
              <b className="text-[16px] font-extrabold text-[#17342d]">منو</b>
              <button type="button" aria-label="بستن" onClick={() => setMenuOpen(false)} className="grid h-11 w-11 place-items-center rounded-lg text-[#425b52] hover:bg-[#f4f7f5]">
                <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><line x1="6" y1="6" x2="18" y2="18" /><line x1="18" y1="6" x2="6" y2="18" /></svg>
              </button>
            </div>
            {recentDeclarations.length > 0 && !editingId && (
              <div className="space-y-2.5 border-t border-[#e6efeb] pt-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-extrabold text-[#17342d]">ارسال‌های ثبت‌شده اخیر شما</span>
                  <span className="rounded-full bg-[#edf5f1] px-2.5 py-0.5 font-mono text-[12px] font-bold text-[#176b50]">
                    {recentDeclarations.length.toLocaleString('en-US')} مورد
                  </span>
                </div>
                <div className="space-y-2">
                  {recentDeclarations.slice(0, 6).map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#dce8e2] bg-[#f8fbf9] px-3.5 py-2.5 text-[13px]"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <b className="font-mono text-[#176b50]" dir="ltr">{item.code}</b>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[12px] font-bold ${
                              item.status === 'PENDING'
                                ? 'bg-[#fff4dd] text-[#8a4b08]'
                                : 'bg-[#e2f5ec] text-[#0e6242]'
                            }`}
                          >
                            {item.status === 'PENDING' ? 'در انتظار پذیرش' : 'پذیرش شده'}
                          </span>
                        </div>
                        <p className="truncate text-[12px] text-[#526b62]">
                          {item.productName || item.productCode} · <b className="font-mono" dir="ltr">{Number(item.expectedTotalKg ?? 0).toLocaleString('en-US')} kg</b>
                        </p>
                      </div>
                      {item.status === 'PENDING' && (
                        <button
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            const hasUnsaved = !editingId && (rows.some((r) => Number(r.weightKg) > 0 || Boolean(r.grade)) || Boolean(senderName.trim()) || Boolean(phone.trim()) || Boolean(note.trim()));
                            if (hasUnsaved) {
                              setPendingLoadEdit(item);
                            } else {
                              loadDeclarationForEdit(item);
                            }
                          }}
                          className="inline-flex min-h-[42px] shrink-0 items-center gap-1 rounded-lg border border-[#176b50] bg-white px-3 text-[12px] font-bold text-[#176b50] transition hover:bg-[#eef7f3] sm:min-h-[36px]"
                        >
                          <EditIcon size={13} />
                          ویرایش
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
            <button
              type="button"
              onClick={() => { setMenuOpen(false); logout(); }}
              className="mt-auto min-h-[48px] w-full rounded-xl border border-[#f2c6c6] bg-[#fdf2f2] px-4 text-[15px] font-extrabold text-[#a62b2b] transition hover:bg-[#fdecec]"
            >
              خروج
            </button>
          </aside>
        </div>
      )}
    </main>
  );
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { faKg, faNumber } from '../core/format';
import { ActionButton, EmptyState, ModalDialog, PagedModal } from './UIPrimitives';

export interface StationBatchOption {
  groupKey: string;
  code: string;
  product: string;
  grades: string[];
  sizes?: string[];
  baskets: any[];
  totalWeightKg: number;
}

export function StationBatchPickerModal({
  open,
  onClose,
  title,
  batchDetailTitlePrefix = 'سبدهای بچ',
  batches,
  mode,
  activeGroupKey = '',
  initialGroupKey = '',
  alreadyStagedIds = [],
  resolveBasketCode,
  resolveProductLabel = (code) => code,
  resolveGradeLabel = (code) => code,
  resolveSizeLabel = (code) => code,
  resolveZoneLabel,
  emptyText = 'بچی برای انتخاب موجود نیست.',
  pageSize = 4,
  onConfirmBaskets,
  onConfirmBatch,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  batchDetailTitlePrefix?: string;
  batches: StationBatchOption[];
  mode: 'select-baskets' | 'select-batch';
  activeGroupKey?: string;
  initialGroupKey?: string;
  alreadyStagedIds?: string[];
  resolveBasketCode: (basket: any) => string;
  resolveProductLabel?: (code: string) => string;
  resolveGradeLabel?: (code: string) => string;
  resolveSizeLabel?: (code: string) => string;
  resolveZoneLabel?: (basket: any) => string;
  emptyText?: string;
  pageSize?: number;
  onConfirmBaskets?: (groupKey: string, selectedBasketIds: string[]) => void;
  onConfirmBatch?: (groupKey: string) => void;
}) {
  const [activeKey, setActiveKey] = useState('');
  const [batchPage, setBatchPage] = useState(0);
  const [basketPage, setBasketPage] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    const justOpened = open && !wasOpenRef.current;
    wasOpenRef.current = open;
    if (!open) {
      setActiveKey('');
      setBatchPage(0);
      setBasketPage(0);
      setSelectedIds([]);
      return;
    }
    if (justOpened) {
      setActiveKey(initialGroupKey || '');
      setBasketPage(0);
      setSelectedIds([]);
    }
  }, [open, initialGroupKey]);

  const safeSize = Math.max(1, Math.floor(pageSize));
  const stagedSet = useMemo(() => new Set(alreadyStagedIds), [alreadyStagedIds]);

  const activeBatch = useMemo(
    () => (activeKey ? batches.find((b) => b.groupKey === activeKey) || null : null),
    [batches, activeKey],
  );

  useEffect(() => {
    const maxBatchPage = Math.max(0, Math.ceil(batches.length / safeSize) - 1);
    if (batchPage > maxBatchPage) setBatchPage(maxBatchPage);
  }, [batches.length, safeSize, batchPage]);

  useEffect(() => {
    if (!activeBatch) return;
    const maxBasketPage = Math.max(0, Math.ceil(activeBatch.baskets.length / safeSize) - 1);
    if (basketPage > maxBasketPage) setBasketPage(maxBasketPage);
  }, [activeBatch, safeSize, basketPage]);

  const safeBatchPage = Math.min(Math.max(0, batchPage), Math.max(0, Math.ceil(batches.length / safeSize) - 1));
  const pagedBatches = batches.slice(safeBatchPage * safeSize, (safeBatchPage + 1) * safeSize);

  const basketList = activeBatch?.baskets || [];
  const safeBasketPage = Math.min(Math.max(0, basketPage), Math.max(0, Math.ceil(basketList.length / safeSize) - 1));
  const pagedBaskets = basketList.slice(safeBasketPage * safeSize, (safeBasketPage + 1) * safeSize);

  const selectableIds = useMemo(
    () => (activeBatch ? activeBatch.baskets.filter((b) => !stagedSet.has(b.id)).map((b) => b.id) : []),
    [activeBatch, stagedSet],
  );
  const allSelected = selectableIds.length > 0 && selectableIds.every((id) => selectedIds.includes(id));

  const toggleBasketId = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  if (!activeBatch) {
    const gridTemplate = '48px 1.05fr 1.3fr 1fr 124px';
    return (
      <PagedModal
        open={open}
        title={title}
        subtitle={`${faNumber(batches.length)} بچ`}
        page={safeBatchPage}
        pageSize={safeSize}
        totalCount={batches.length}
        onPageChange={setBatchPage}
        onClose={onClose}
        headerCols={['#', 'کد بچ', 'محصول / گرید / سایز', 'سبد / وزن', 'عملیات']}
        gridTemplate={gridTemplate}
        emptyText={emptyText}
        centerHeaders
        paginationPlacement="top"
        compact
      >
        {pagedBatches.map((g, idx) => {
          const rowNum = safeBatchPage * safeSize + idx + 1;
          const isCurrent = Boolean(activeGroupKey && g.groupKey === activeGroupKey);
          const gradesLabel = g.grades.map((code) => resolveGradeLabel(code)).join('، ');
          const sizesLabel = (g.sizes || []).map((code) => resolveSizeLabel(code)).filter(Boolean).join('، ');
          const actionText = mode === 'select-baskets' ? 'انتخاب سبدها' : 'مشاهده و انتخاب';
          return (
            <React.Fragment key={g.groupKey}>
              <div className="space-y-2 border-t border-[#edf2ef] p-3 text-[13px] sm:hidden">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-[#edf2ef] px-2 py-0.5 text-[12px] font-bold tabular-nums">
                      {faNumber(rowNum)}
                    </span>
                    <b className="font-mono text-[#17342d]" dir="ltr">{g.code}</b>
                    {isCurrent && (
                      <span className="rounded-full bg-[#176b50] px-2 py-0.5 text-[11px] font-bold text-white">
                        فعال
                      </span>
                    )}
                  </div>
                  <b className="font-mono tabular-nums text-[#176b50]" dir="ltr">{g.totalWeightKg.toFixed(3)} kg</b>
                </div>
                <div className="text-[12px] text-[#4e6059]">
                  {resolveProductLabel(g.product)} · گرید {gradesLabel || '—'}{sizesLabel ? ` · سایز ${sizesLabel}` : ''} · {faNumber(g.baskets.length)} سبد
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveKey(g.groupKey);
                    setBasketPage(0);
                    setSelectedIds([]);
                  }}
                  className="min-h-[38px] w-full rounded-lg border border-[#176b50] bg-white px-3 text-[12px] font-bold text-[#176b50] hover:bg-[#eff8f5]"
                >
                  {actionText}
                </button>
              </div>
              <div
                className={`hidden items-center gap-2 border-t border-[#edf2ef] px-4 py-1.5 text-[14px] sm:grid ${
                  isCurrent ? 'bg-[#f4fbf7]' : 'bg-white'
                }`}
                style={{ gridTemplateColumns: gridTemplate }}
              >
                <span className="text-center tabular-nums font-bold text-[#4d5f58]">{faNumber(rowNum)}</span>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <b className="text-center font-mono text-[14px] text-[#17342d]" dir="ltr">{g.code}</b>
                  {isCurrent && (
                    <span className="rounded-full bg-[#176b50] px-2 py-0.5 text-[11px] font-bold text-white">
                      فعال
                    </span>
                  )}
                </div>
                <span className="text-center text-[13px] text-[#425b52] break-words">
                  {resolveProductLabel(g.product)} · گرید {gradesLabel || '—'}{sizesLabel ? ` · سایز ${sizesLabel}` : ''}
                </span>
                <div className="flex flex-col items-center leading-tight">
                  <span className="text-[13px] text-[#4e6059]">{faNumber(g.baskets.length)} سبد</span>
                  <b className="text-center font-mono text-[14px] text-[#176b50] tabular-nums" dir="ltr">
                    {g.totalWeightKg.toFixed(3)} kg
                  </b>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActiveKey(g.groupKey);
                    setBasketPage(0);
                    setSelectedIds([]);
                  }}
                  className="w-full max-w-[116px] justify-self-center whitespace-nowrap rounded-lg border border-[#176b50] bg-white px-2.5 text-[13px] font-bold text-[#176b50] hover:bg-[#eff8f5]"
                >
                  {actionText}
                </button>
              </div>
            </React.Fragment>
          );
        })}
      </PagedModal>
    );
  }

  const isSelectBaskets = mode === 'select-baskets';
  const detailHeaderCols = isSelectBaskets
    ? ['انتخاب', 'کد سبد', 'گرید / سایز / موقعیت', 'وزن خالص', 'وضعیت']
    : ['#', 'کد سبد', 'گرید / سایز', 'وزن خالص'];
  const detailGridTemplate = isSelectBaskets
    ? '48px .95fr 1.85fr .9fr .85fr'
    : '48px 1.1fr 1.4fr .95fr';

  return (
    <PagedModal
      open={open}
      title={`${batchDetailTitlePrefix} ${activeBatch.code}`}
      subtitle={`${resolveProductLabel(activeBatch.product)} · ${faNumber(activeBatch.baskets.length)} سبد · ${activeBatch.totalWeightKg.toFixed(3)} kg`}
      page={safeBasketPage}
      pageSize={safeSize}
      totalCount={basketList.length}
      onPageChange={setBasketPage}
      onClose={onClose}
      headerCols={detailHeaderCols}
      gridTemplate={detailGridTemplate}
      emptyText="سبدی در این بچ موجود نیست."
      centerHeaders
      paginationPlacement="top"
      topStart={
        <button
          type="button"
          onClick={() => {
            setActiveKey('');
            setBasketPage(0);
            setSelectedIds([]);
          }}
          className="h-12 min-h-[48px] rounded-xl border border-[#cbd9d3] bg-white px-4 text-[15px] font-bold text-[#174237] hover:bg-[#f4f8f6]"
        >
          → بازگشت به لیست بچ‌ها
        </button>
      }
      topEnd={
        isSelectBaskets ? (
          <button
            type="button"
            disabled={!selectableIds.length}
            onClick={() => setSelectedIds(allSelected ? [] : selectableIds)}
            className="h-12 min-h-[48px] rounded-xl border border-[#78a99a] bg-[#eff8f5] px-4 text-[15px] font-bold text-[#176b50] disabled:opacity-40"
          >
            {allSelected ? 'لغو انتخاب همه' : 'انتخاب همه'}
          </button>
        ) : undefined
      }
      footerContent={
        isSelectBaskets ? (
          <ActionButton
            fullWidth
            className="h-14 min-h-[56px] py-2 text-[17px]"
            disabled={!selectedIds.length}
            onClick={() => onConfirmBaskets?.(activeBatch.groupKey, selectedIds)}
          >
            افزودن {faNumber(selectedIds.length)} سبد به لیست
          </ActionButton>
        ) : (
          <div className="flex items-center gap-2">
            <div className="flex shrink-0 items-center gap-2 rounded-xl bg-[#eaf6f0] px-3 py-2 text-[13px]">
              <span>{faNumber(activeBatch.baskets.length)} سبد</span>
              <b className="font-mono text-[#176b50] tabular-nums" dir="ltr">
                {activeBatch.totalWeightKg.toFixed(3)} kg
              </b>
            </div>
            <ActionButton
              className="h-10 min-h-[40px] flex-1 py-1.5"
              onClick={() => onConfirmBatch?.(activeBatch.groupKey)}
            >
              انتخاب این بچ
            </ActionButton>
          </div>
        )
      }
    >
      {pagedBaskets.map((b, idx) => {
        const rowNum = safeBasketPage * safeSize + idx + 1;
        const code = resolveBasketCode(b);
        const gradeText = resolveGradeLabel(b.grade);
        const sizeText = resolveSizeLabel(b.size);
        const zoneText = resolveZoneLabel ? resolveZoneLabel(b) : '';
        const alreadyStaged = stagedSet.has(b.id);
        const checked = selectedIds.includes(b.id);

        if (isSelectBaskets) {
          return (
            <React.Fragment key={b.id}>
              <label
                className={`flex items-center justify-between gap-2 border-t border-[#edf2ef] p-3 text-[13px] sm:hidden ${
                  alreadyStaged
                    ? 'cursor-not-allowed bg-[#f4f6f5] text-[#83948e]'
                    : checked
                      ? 'cursor-pointer bg-[#ebfff6]'
                      : 'cursor-pointer bg-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    disabled={alreadyStaged}
                    checked={alreadyStaged || checked}
                    onChange={() => toggleBasketId(b.id)}
                    className="h-7 w-7 accent-[#176b50]"
                  />
                  <div>
                    <b className="font-mono text-[#17342d]" dir="ltr">{code}</b>
                    <div className="text-[12px] text-[#4e6059]">
                      گرید {gradeText} · سایز {sizeText}
                      {zoneText ? ` · ${zoneText}` : ''}
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <b className="font-mono tabular-nums text-[#176b50]" dir="ltr">{faKg(b.weightKg)} kg</b>
                  {alreadyStaged ? (
                    <span className="rounded-full bg-[#dce6e1] px-2 py-0.5 text-[11px] font-bold">در لیست</span>
                  ) : checked ? (
                    <span className="rounded-full bg-[#d9f3e7] px-2 py-0.5 text-[11px] font-bold text-[#0e6242]">انتخاب‌شده</span>
                  ) : null}
                </div>
              </label>
              <label
                className={`hidden min-h-[64px] items-center gap-2 border-t border-[#edf2ef] px-4 py-3 text-[17px] sm:grid ${
                  alreadyStaged
                    ? 'cursor-not-allowed bg-[#f4f6f5] text-[#83948e]'
                    : checked
                      ? 'cursor-pointer bg-[#ebfff6]'
                      : 'cursor-pointer bg-white hover:bg-[#f8fcf9]'
                }`}
                style={{ gridTemplateColumns: detailGridTemplate }}
              >
                <span className="flex items-center justify-center">
                  <input
                    type="checkbox"
                    disabled={alreadyStaged}
                    checked={alreadyStaged || checked}
                    onChange={() => toggleBasketId(b.id)}
                    className="h-7 w-7 accent-[#176b50]"
                  />
                </span>
                <b className="justify-self-center text-center font-mono text-[19px] font-extrabold text-[#17342d]" dir="ltr">{code}</b>
                <span
                  className="truncate text-center text-[16px] font-bold text-[#425b52]"
                  title={`گرید ${gradeText} · سایز ${sizeText}${zoneText ? ` · ${zoneText}` : ''}`}
                >
                  گرید {gradeText} · سایز {sizeText}
                  {zoneText ? ` · ${zoneText}` : ''}
                </span>
                <b className="justify-self-center text-center font-mono text-[20px] font-extrabold tabular-nums text-[#176b50]" dir="ltr">{faKg(b.weightKg)} kg</b>
                <span className="justify-self-center text-center">
                  {alreadyStaged ? (
                    <span className="rounded-full bg-[#dce6e1] px-2.5 py-0.5 text-[12px] font-bold">در لیست</span>
                  ) : checked ? (
                    <span className="rounded-full bg-[#d9f3e7] px-2.5 py-0.5 text-[12px] font-bold text-[#0e6242]">انتخاب‌شده</span>
                  ) : (
                    <span className="text-[12px] text-[#5c726b]">آماده انتخاب</span>
                  )}
                </span>
              </label>
            </React.Fragment>
          );
        }

        return (
          <React.Fragment key={b.id}>
            <div className="flex items-center justify-between gap-2 border-t border-[#edf2ef] p-3 text-[13px] sm:hidden">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-[#edf2ef] px-2 py-0.5 text-[12px] font-bold tabular-nums">
                  {faNumber(rowNum)}
                </span>
                <div>
                  <b className="font-mono text-[#17342d]" dir="ltr">{code}</b>
                  <div className="text-[12px] text-[#4e6059]">گرید {gradeText} · سایز {sizeText}</div>
                </div>
              </div>
              <b className="font-mono tabular-nums text-[#176b50]" dir="ltr">{faKg(b.weightKg)} kg</b>
            </div>
            <div
              className="hidden items-center gap-2 border-t border-[#edf2ef] px-3 py-1 text-[14px] sm:grid"
              style={{ gridTemplateColumns: detailGridTemplate }}
            >
              <span className="text-center tabular-nums font-bold text-[#4d5f58]">{faNumber(rowNum)}</span>
              <b className="justify-self-center text-center font-mono text-[14px] text-[#17342d]" dir="ltr">{code}</b>
              <span
                className="truncate text-center text-[13px] text-[#425b52]"
                title={`گرید ${gradeText} · سایز ${sizeText}`}
              >
                گرید {gradeText} · سایز {sizeText}
              </span>
              <b className="justify-self-center text-center font-mono text-[14px] tabular-nums text-[#176b50]" dir="ltr">{faKg(b.weightKg)} kg</b>
            </div>
          </React.Fragment>
        );
      })}
    </PagedModal>
  );
}

export function StationBasketListModal<T>({
  open,
  onClose,
  title,
  subtitle,
  items,
  pageSize = 4,
  headerCols,
  gridTemplate,
  emptyText = 'سبدی در این لیست ثبت نشده است.',
  topContent,
  footerContent,
  renderRow,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  items: T[];
  pageSize?: number;
  headerCols: string[];
  gridTemplate: string;
  emptyText?: string;
  topContent?: React.ReactNode;
  footerContent?: React.ReactNode;
  renderRow: (item: T, absoluteIndex: number) => React.ReactNode;
}) {
  const [page, setPage] = useState(0);
  const safeSize = Math.max(1, Math.floor(pageSize));

  useEffect(() => {
    if (open) setPage(0);
  }, [open]);

  useEffect(() => {
    const maxPage = Math.max(0, Math.ceil(items.length / safeSize) - 1);
    if (page > maxPage) setPage(maxPage);
  }, [items.length, safeSize, page]);

  const safePage = Math.min(Math.max(0, page), Math.max(0, Math.ceil(items.length / safeSize) - 1));
  const startIndex = safePage * safeSize;
  const pageItems = items.slice(startIndex, startIndex + safeSize);

  return (
    <PagedModal
      open={open}
      title={title}
      subtitle={subtitle}
      page={safePage}
      pageSize={safeSize}
      totalCount={items.length}
      onPageChange={setPage}
      onClose={onClose}
      headerCols={headerCols}
      gridTemplate={gridTemplate}
      topContent={topContent}
      footerContent={footerContent}
      emptyText={emptyText}
      centerHeaders
      paginationPlacement="top"
      compact
    >
      {pageItems.map((item, idx) => renderRow(item, startIndex + idx))}
    </PagedModal>
  );
}

export function TouchOptionPickerModal({
  open,
  onClose,
  title,
  options,
  selectedValue,
  onSelect,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  options: Array<{ value: string; label: string }>;
  selectedValue: string;
  onSelect: (value: string) => void;
}) {
  return (
    <ModalDialog open={open} onClose={onClose} title={title} maxWidthClass="max-w-[500px]" compact>
      <div className="grid grid-cols-2 gap-2.5 pt-1" dir="rtl">
        {options.map((opt) => {
          const active = opt.value === selectedValue;
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={active}
              onClick={() => {
                onSelect(opt.value);
                onClose();
              }}
              className={`min-h-[44px] rounded-xl border px-3 py-2 text-[14px] font-extrabold transition ${
                active
                  ? 'border-[#176b50] bg-[#176b50] text-white'
                  : 'border-[#cbd9d3] bg-[#f8fbf9] text-[#17342d] hover:bg-[#e8f5ee]'
              }`}
            >
              {active ? `✓ ${opt.label}` : opt.label}
            </button>
          );
        })}
      </div>
    </ModalDialog>
  );
}

export function StationFinalConfirmModal<T>({
  open,
  onClose,
  title,
  subtitle,
  summaryMetrics,
  gradeSummary,
  warningText,
  baskets,
  pageSize = 3,
  headerCols,
  gridTemplate,
  renderBasketRow,
  confirmLabel,
  cancelLabel = 'بازگشت و اصلاح',
  busy = false,
  size = 'default',
  onConfirm,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  summaryMetrics: Array<{ label: string; value: string; tone?: 'default' | 'good' | 'warn' }>;
  gradeSummary: Array<{ gradeLabel: string; count: number; totalWeightKg: number }>;
  warningText?: string;
  baskets: T[];
  pageSize?: number;
  headerCols: string[];
  gridTemplate: string;
  renderBasketRow: (item: T, absoluteIndex: number) => React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  busy?: boolean;
  size?: 'default' | 'lg';
  onConfirm: () => void | Promise<void>;
}) {
  const isLarge = size === 'lg';
  const [page, setPage] = useState(0);
  const safeSize = Math.max(1, Math.floor(pageSize));

  useEffect(() => {
    if (open) setPage(0);
  }, [open]);

  useEffect(() => {
    const maxPage = Math.max(0, Math.ceil(baskets.length / safeSize) - 1);
    if (page > maxPage) setPage(maxPage);
  }, [baskets.length, safeSize, page]);

  const safePage = Math.min(Math.max(0, page), Math.max(0, Math.ceil(baskets.length / safeSize) - 1));
  const startIndex = safePage * safeSize;
  const pageItems = baskets.slice(startIndex, startIndex + safeSize);

  const metricsColClass = summaryMetrics.length >= 4 ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3';

  return (
    <PagedModal
      open={open}
      title={title}
      subtitle={subtitle}
      page={safePage}
      pageSize={safeSize}
      totalCount={baskets.length}
      onPageChange={setPage}
      onClose={busy ? () => {} : onClose}
      headerCols={headerCols}
      gridTemplate={gridTemplate}
      emptyText="سبدی برای تأیید نهایی وجود ندارد."
      maxWidthClass={isLarge ? 'max-w-[96vw] lg:max-w-[1040px]' : 'max-w-[96vw] lg:max-w-[880px]'}
      centerHeaders
      paginationPlacement="top"
      compact={!isLarge}
      topContent={
        <div className={isLarge ? 'space-y-3' : 'space-y-1.5'} dir="rtl">
          {warningText && (
            <div className="flex justify-center">
              <div className={`inline-flex w-fit max-w-full items-center gap-1.5 rounded-full border border-[#e6c473] bg-[#fff5d9] font-extrabold text-[#7d4306] ${isLarge ? 'px-5 py-1.5 text-[14px]' : 'px-4 py-0.5 text-[12px]'}`}>
                <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-[#d98a18]" aria-hidden="true" />
                <span>{warningText}</span>
              </div>
            </div>
          )}

          <div className={`grid ${isLarge ? 'gap-3' : 'gap-2'} ${metricsColClass}`}>
            {summaryMetrics.map((m) => (
              <div
                key={m.label}
                className={`rounded-2xl border ${
                  isLarge
                    ? 'flex min-h-[108px] flex-col items-center justify-center gap-2 px-5 py-4 text-center'
                    : 'flex items-center justify-between gap-2 rounded-xl px-3 py-1'
                } ${
                  m.tone === 'good'
                    ? 'border-[#b4dcc9] bg-[#e7f7ef]'
                    : m.tone === 'warn'
                      ? 'border-[#e6c473] bg-[#fff5d9]'
                      : 'border-[#d6e3de] bg-[#f4f8f6]'
                }`}
              >
                <span className={isLarge ? 'text-[15px] font-bold leading-tight text-[#4e6059]' : 'text-[12px] font-bold leading-tight text-[#4e6059]'}>{m.label}</span>
                <b
                  className={`leading-tight tabular-nums ${
                    isLarge ? 'font-mono text-[30px] font-extrabold' : 'text-[14px]'
                  } ${
                    m.tone === 'good'
                      ? 'text-[#0e6242]'
                      : m.tone === 'warn'
                        ? 'text-[#8a4b08]'
                        : 'text-[#18302a]'
                  }`}
                >
                  {m.value}
                </b>
              </div>
            ))}
          </div>

          {gradeSummary.length > 0 && (
            <div
              className={`rounded-xl border border-[#cfe1d9] bg-[#f4faf7] ${isLarge ? 'px-3.5 py-2.5' : 'px-2.5 py-1.5'}`}
              aria-label="تفکیک گریدها"
            >
              <div className={`grid ${isLarge ? 'gap-2.5' : 'gap-1.5'} ${gradeSummary.length <= 2 ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-4'}`}>
                {gradeSummary.map((g) => (
                  <div
                    key={g.gradeLabel}
                    className={`flex items-center justify-between gap-2 rounded-xl border border-[#b9d9cc] bg-white ${isLarge ? 'px-3.5 py-2.5' : 'px-2.5 py-1'}`}
                  >
                    <div className="min-w-0">
                      <b className={`block truncate font-extrabold leading-tight text-[#17342d] ${isLarge ? 'text-[15px]' : 'text-[13px]'}`}>
                        {g.gradeLabel}
                      </b>
                      <span className={`font-bold text-[#4e6059] ${isLarge ? 'text-[13px]' : 'text-[12px]'}`}>
                        {faNumber(g.count)} سبد
                      </span>
                    </div>
                    <b
                      className={`shrink-0 rounded-md bg-[#0f382f] font-mono font-extrabold text-[#62e5ad] tabular-nums ${isLarge ? 'px-2.5 py-1 text-[16px]' : 'px-1.5 py-0.5 text-[12px]'}`}
                      dir="ltr"
                    >
                      {g.totalWeightKg.toFixed(3)}
                    </b>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      }
      topStart={
        <span className={isLarge ? 'text-[15px] font-extrabold text-[#174237]' : 'text-[13px] font-extrabold text-[#174237]'}>
          لیست سبدها ({faNumber(baskets.length)} سبد)
        </span>
      }
      footerContent={
        <div className={`flex flex-wrap ${isLarge ? 'gap-3' : 'gap-2'}`} dir="rtl">
          <ActionButton
            secondary
            disabled={busy}
            onClick={onClose}
            className={isLarge ? 'min-h-[56px] flex-1 py-2 text-[16px] font-extrabold' : 'h-10 min-h-[40px] flex-1 py-1.5'}
          >
            {cancelLabel}
          </ActionButton>
          <ActionButton
            loading={busy}
            disabled={busy || baskets.length === 0}
            onClick={() => {
              void onConfirm();
            }}
            className={isLarge ? 'min-h-[56px] flex-[1.5] py-2 text-[16px] font-extrabold' : 'h-10 min-h-[40px] flex-[1.5] py-1.5'}
          >
            {confirmLabel}
          </ActionButton>
        </div>
      }
    >
      {pageItems.map((item, idx) => renderBasketRow(item, startIndex + idx))}
    </PagedModal>
  );
}

export function InlinePagedBasketList<T>({
  title,
  subtitle,
  headerExtra,
  items,
  pageSize = 4,
  headerCols,
  gridTemplate,
  emptyText = 'سبدی در این لیست ثبت نشده است.',
  newestFirst = true,
  density = 'default',
  showChromeWhenEmpty = false,
  embedded = false,
  renderRow,
}: {
  title: string;
  subtitle?: string;
  headerExtra?: React.ReactNode;
  items: T[];
  pageSize?: number;
  headerCols: string[];
  gridTemplate: string;
  emptyText?: string;
  newestFirst?: boolean;
  density?: 'default' | 'v5' | 'v5-batch' | 'dense';
  showChromeWhenEmpty?: boolean;
  embedded?: boolean;
  renderRow: (item: T, originalIndex: number) => React.ReactNode;
}) {
  const [page, setPage] = useState(0);
  const prevLengthRef = useRef(items.length);
  const safeSize = Math.max(1, Math.floor(pageSize));
  const totalPages = Math.max(1, Math.ceil(items.length / safeSize));

  useEffect(() => {
    if (items.length > prevLengthRef.current) {
      setPage(0);
    } else if (items.length < prevLengthRef.current) {
      const maxPage = Math.max(0, Math.ceil(items.length / safeSize) - 1);
      setPage((prev) => Math.min(prev, maxPage));
    }
    prevLengthRef.current = items.length;
  }, [items.length, safeSize]);

  const safePage = Math.min(Math.max(0, page), totalPages - 1);
  const ordered = useMemo(
    () =>
      newestFirst
        ? items.map((item, originalIndex) => ({ item, originalIndex })).reverse()
        : items.map((item, originalIndex) => ({ item, originalIndex })),
    [items, newestFirst],
  );
  const startIndex = safePage * safeSize;
  const pageItems = ordered.slice(startIndex, startIndex + safeSize);

  const wrapperCls = embedded
    ? density === 'dense'
      ? 'proto-paged-list proto-paged-list-dense bg-white'
      : density === 'v5'
        ? 'proto-paged-list proto-paged-list-v5 bg-white'
        : density === 'v5-batch'
          ? 'proto-paged-list proto-paged-list-v5-batch bg-white'
          : 'proto-paged-list bg-white'
    : density === 'dense'
      ? 'proto-paged-list proto-paged-list-dense overflow-hidden rounded-xl border border-[#d1e0da] bg-white shadow-sm'
      : density === 'v5'
        ? 'proto-paged-list proto-paged-list-v5 overflow-hidden rounded-xl border border-[#d1e0da] bg-white shadow-sm'
        : density === 'v5-batch'
          ? 'proto-paged-list proto-paged-list-v5-batch overflow-hidden rounded-xl border border-[#d1e0da] bg-white shadow-sm'
          : 'proto-paged-list overflow-hidden rounded-xl border border-[#d8e4df] bg-white';

  const titleBarCls =
    density === 'dense'
      ? embedded
        ? 'flex h-[28px] items-center justify-between gap-2 border-b border-[#b9d0c6] bg-[#eef5f2] px-2.5 text-[12px] text-[#284239]'
        : 'flex h-[28px] items-center justify-between gap-2 border-b border-[#e6eeea] bg-[#f8fbf9] px-2.5 text-[12px] text-[#4d5f58]'
      : density === 'v5'
        ? 'flex h-[36px] items-center justify-between gap-2 border-b border-[#e6eeea] bg-[#f8fbf9] px-3 text-[12px] text-[#4d5f58]'
        : density === 'v5-batch'
          ? 'flex h-[38px] items-center justify-between gap-2 border-b border-[#e6eeea] bg-[#f8fbf9] px-3 text-[12px] text-[#4d5f58]'
          : 'flex min-h-[42px] flex-wrap items-center justify-between gap-2 border-b border-[#e6eeea] bg-[#f8fbf9] px-3 py-1 text-[14px] text-[#4d5f58]';

  const titleTextCls =
    density === 'dense'
      ? embedded
        ? 'text-[12px] font-extrabold text-[#113128]'
        : 'text-[12px] text-[#174237]'
      : density === 'v5' || density === 'v5-batch'
        ? 'text-[13px] text-[#174237]'
        : 'text-[#174237]';

  const subtitleTextCls = density === 'default' ? 'text-[13px]' : embedded ? 'text-[12px] font-bold text-[#2f4d43]' : 'text-[12px]';

  const navBtnCls =
    density === 'dense'
      ? 'h-[22px] rounded-md border border-[#176b50] bg-white px-2 text-[12px] font-bold leading-none text-[#176b50] disabled:opacity-30'
      : density === 'v5' || density === 'v5-batch'
        ? 'h-7 rounded-md border border-[#176b50] bg-white px-2.5 text-[12px] font-bold text-[#176b50] disabled:opacity-30'
        : 'h-9 rounded-lg border border-[#176b50] bg-white px-3 text-[14px] font-bold text-[#176b50] disabled:opacity-30';

  const pageLabelCls =
    density === 'default'
      ? 'whitespace-nowrap px-1 text-[14px] tabular-nums text-[#17342d]'
      : 'whitespace-nowrap px-0.5 text-[12px] tabular-nums text-[#17342d]';

  const headerBarCls =
    density === 'dense'
      ? embedded
        ? 'hidden h-[24px] items-center gap-x-2 border-b border-[#adc6bc] bg-[#dfebe6] px-2.5 text-[12px] font-extrabold leading-none text-[#1c382f] sm:grid'
        : 'hidden h-[22px] items-center gap-x-2 border-b border-[#d8e4df] bg-[#eef4f1] px-2.5 text-[12px] font-extrabold leading-none text-[#435b52] sm:grid'
      : density === 'v5' || density === 'v5-batch'
        ? 'hidden items-center gap-x-2 border-b border-[#d8e4df] bg-[#eef4f1] px-2.5 py-1.5 text-[12px] font-extrabold text-[#435b52] sm:grid'
        : 'hidden items-center gap-2 border-b border-[#d8e4df] bg-[#eef4f1] px-3 py-1.5 text-[13px] font-extrabold text-[#435b52] sm:grid';

  return (
    <div className={wrapperCls} dir="rtl">
      {items.length === 0 && !showChromeWhenEmpty ? (
        <EmptyState>{emptyText}</EmptyState>
      ) : (
        <>
          <div className={titleBarCls}>
            <div className="flex flex-wrap items-center gap-2">
              <b className={titleTextCls}>{title}</b>
              {subtitle && <span className={subtitleTextCls}>{subtitle}</span>}
              {headerExtra}
            </div>
            {totalPages > 1 && (
              <div className={`flex items-center ${density === 'default' ? 'gap-2' : 'gap-1.5'}`}>
                <button
                  type="button"
                  disabled={safePage === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className={navBtnCls}
                >
                  → قبلی
                </button>
                <b className={pageLabelCls}>
                  صفحه {faNumber(safePage + 1)} از {faNumber(totalPages)}
                </b>
                <button
                  type="button"
                  disabled={safePage >= totalPages - 1}
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  className={navBtnCls}
                >
                  بعدی ←
                </button>
              </div>
            )}
          </div>
          <div
            className={headerBarCls}
            style={{ gridTemplateColumns: gridTemplate }}
          >
            {headerCols.map((col, idx) => (
              <span key={idx} className="text-center">{col}</span>
            ))}
          </div>
          {items.length === 0 ? (
            <div className={`px-3 py-3 text-center text-[12px] font-bold ${embedded ? 'text-[#2e493f]' : 'text-[#5d736b]'}`}>
              {emptyText}
            </div>
          ) : (
            pageItems.map((entry) => renderRow(entry.item, entry.originalIndex))
          )}
        </>
      )}
    </div>
  );
}

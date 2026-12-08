import React, { useState } from 'react';

export type UIVariant = 'web' | 'pw' | 'pda';

export function usePagedModal(initialPage = 0) {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(initialPage);
  return { open, setOpen, page, setPage };
}

export function Card({
  children,
  className = '',
  variant = 'web',
  style,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { variant?: UIVariant }) {
  if (variant === 'pw') {
    return (
      <div
        {...props}
        className={className}
        style={{
          background: '#fff',
          border: '1px solid #dce6e1',
          borderRadius: 14,
          padding: 20,
          boxShadow: '0 10px 26px rgba(17,58,49,0.06)',
          ...style,
        }}
      >
        {children}
      </div>
    );
  }
  const base =
    variant === 'pda'
      ? 'bg-white rounded-2xl border border-[#d8e4df] shadow-sm'
      : 'bg-white rounded-xl border border-[#d8e4df] shadow-sm';
  return (
    <div {...props} style={style} className={`${base} ${className}`}>
      {children}
    </div>
  );
}

export function ActionButton({
  children,
  onClick,
  secondary = false,
  danger = false,
  disabled = false,
  type = 'button',
  fullWidth = false,
  className = '',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  secondary?: boolean;
  danger?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  fullWidth?: boolean;
  className?: string;
}) {
  const tone = danger
    ? 'bg-[#fbe6e6] text-[#c64545] hover:bg-[#fad0d0] border border-[#efc4c4]'
    : secondary
      ? 'border border-[#cbd8d2] bg-white text-[#174237] hover:bg-[#f4f8f6]'
      : 'bg-[#176b50] text-white hover:bg-[#14573f]';
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`${tone} rounded-lg px-4 py-2.5 text-[13px] font-bold transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed ${fullWidth ? 'w-full' : ''} ${className}`}
      dir="rtl"
    >
      {children}
    </button>
  );
}

export function StatusBadge({
  text,
  tone = 'neutral',
}: {
  text: string;
  tone?: 'good' | 'warn' | 'bad' | 'neutral';
}) {
  const palette: Record<string, string> = {
    good: 'bg-[#e2f5ec] text-[#148057]',
    warn: 'bg-[#fff0d9] text-[#bc6c16]',
    bad: 'bg-[#fbe8e8] text-[#c14242]',
    neutral: 'bg-[#edf1ef] text-[#54655f]',
  };
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${palette[tone] || palette.neutral}`}>
      {text}
    </span>
  );
}

export function NoticeBanner({
  children,
  tone = 'info',
}: {
  children: React.ReactNode;
  tone?: 'info' | 'warn' | 'error' | 'success';
}) {
  const styles: Record<string, string> = {
    info: 'bg-[#eff8f5] text-[#315f54] border-[#c8e1d7]',
    warn: 'bg-[#fff0d9] text-[#9b550c] border-[#f2d09b]',
    error: 'bg-[#fbe8e8] text-[#b43b3b] border-[#f0c2c2]',
    success: 'bg-[#e2f5ec] text-[#148057] border-[#b7e2ce]',
  };
  return (
    <div className={`rounded-xl border px-3.5 py-2.5 text-[12px] leading-6 ${styles[tone]}`} dir="rtl">
      {children}
    </div>
  );
}

export function EmptyState({ children }: { children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-[#cbd9d6] bg-[#f8faf9] p-6 text-center text-[13px] text-[#60746f]" dir="rtl">
      {children || 'هنوز موردی ثبت نشده است.'}
    </div>
  );
}

export function ModalDialog({
  open,
  title,
  subtitle,
  onClose,
  maxWidthClass = 'max-w-[680px]',
  children,
}: {
  open: boolean;
  title?: string;
  subtitle?: string;
  onClose: () => void;
  maxWidthClass?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[120] grid place-items-center bg-[#09231dcc] p-4"
      onClick={onClose}
      dir="rtl"
    >
      <Card
        className={`relative max-h-[90vh] w-full overflow-auto p-6 ${maxWidthClass}`}
        onClick={(e: React.MouseEvent<HTMLDivElement>) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            {title && <h3 className="text-[18px] font-bold text-[#18302a]">{title}</h3>}
            {subtitle && <p className="mt-1 text-[11px] text-[#718079]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="grid h-9 w-9 place-items-center rounded-lg border border-[#dce5e0] text-lg text-[#365148] hover:bg-[#f2f6f4]"
          >
            ×
          </button>
        </div>
        {children}
      </Card>
    </div>
  );
}

export function StatCard({
  label,
  value,
  sub,
  tone,
  onClick,
}: {
  label: string;
  value: string;
  sub?: string;
  tone?: string;
  onClick?: () => void;
}) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`flex flex-col gap-1 rounded-xl border border-[#d8e4df] bg-white p-3 text-right shadow-sm ${
        onClick ? 'cursor-pointer transition hover:border-[#35a17b]' : ''
      }`}
      dir="rtl"
    >
      <span className="text-[11px] text-[#718079]">{label}</span>
      <span className="text-[22px] font-bold" style={{ color: tone || '#18302a' }}>
        {value}
      </span>
      {sub && <span className="text-[10px] text-[#718079]">{sub}</span>}
    </Tag>
  );
}

export function TableHeader({
  cols,
  gridTemplate,
}: {
  cols: string[];
  gridTemplate?: string;
}) {
  return (
    <div
      className="grid gap-2 border-b border-[#edf2ef] bg-[#f8faf9] px-4 py-2"
      style={{ gridTemplateColumns: gridTemplate || `repeat(${cols.length}, minmax(0, 1fr))` }}
      dir="rtl"
    >
      {cols.map((c, idx) => (
        <span key={`${c}-${idx}`} className="text-[11px] font-bold text-[#718079]">
          {c}
        </span>
      ))}
    </div>
  );
}

export function TableRow({
  cells,
  badge,
  gridTemplate,
}: {
  cells: React.ReactNode[];
  badge?: { text: string; color: string; bg: string };
  gridTemplate?: string;
}) {
  return (
    <div
      className="grid items-center gap-2 border-b border-[#edf2ef] px-4 py-2.5 transition-colors hover:bg-[#fafcfb]"
      style={{ gridTemplateColumns: gridTemplate || `repeat(${cells.length}, minmax(0, 1fr))` }}
      dir="rtl"
    >
      {cells.map((c, i) =>
        i === 0 && badge ? (
          <span key={i} className="inline-flex">
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-extrabold"
              style={{ color: badge.color, background: badge.bg }}
            >
              {badge.text}
            </span>
          </span>
        ) : (
          <span key={i} className="text-[12px] text-[#18302a]">
            {c}
          </span>
        ),
      )}
    </div>
  );
}

export function PagedModal({
  open,
  title,
  subtitle,
  page,
  pageSize,
  totalCount,
  onPageChange,
  onClose,
  headerCols,
  gridTemplate,
  children,
}: {
  open: boolean;
  title: string;
  subtitle?: string;
  page: number;
  pageSize: number;
  totalCount: number;
  onPageChange: (nextPage: number) => void;
  onClose: () => void;
  headerCols: string[];
  gridTemplate: string;
  children: React.ReactNode;
}) {
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  return (
    <ModalDialog open={open} title={title} subtitle={subtitle} onClose={onClose} maxWidthClass="max-w-[820px]">
      <div className="overflow-hidden rounded-xl border border-[#dce5e0]">
        <div
          className="grid bg-[#f3f6f4] px-4 py-2 text-[10px] font-bold text-[#718079]"
          style={{ gridTemplateColumns: gridTemplate }}
        >
          {headerCols.map((c, idx) => (
            <span key={idx}>{c}</span>
          ))}
        </div>
        {children}
      </div>
      <div className="mt-3 flex items-center justify-center gap-4 border-t border-[#dce5e0] pt-3">
        <button
          type="button"
          disabled={page === 0}
          onClick={() => onPageChange(Math.max(0, page - 1))}
          className="h-10 rounded-lg border border-[#176b50] px-6 font-bold text-[#176b50] disabled:opacity-30"
        >
          → قبلی
        </button>
        <b className="text-[11px]">
          صفحه {page + 1} از {totalPages}
        </b>
        <button
          type="button"
          disabled={page >= totalPages - 1}
          onClick={() => onPageChange(Math.min(totalPages - 1, page + 1))}
          className="h-10 rounded-lg border border-[#176b50] px-6 font-bold text-[#176b50] disabled:opacity-30"
        >
          بعدی ←
        </button>
      </div>
    </ModalDialog>
  );
}

export function TaskRowCard({
  title,
  badgeText,
  badgeColor = '#176b50',
  badgeBg = '#e1f2eb',
  subtitle,
  onClick,
}: {
  title: string;
  badgeText: string;
  badgeColor?: string;
  badgeBg?: string;
  subtitle?: string;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-[#d8e4df] bg-white px-3 py-2 hover:bg-[#f8faf9]"
      dir="rtl"
    >
      <div>
        <span className="block text-[12px] text-[#18302a]">{title}</span>
        {subtitle && <small className="text-[10px] text-[#718079]">{subtitle}</small>}
      </div>
      <span
        className="rounded-full px-2 py-0.5 text-[10px] font-extrabold"
        style={{ color: badgeColor, background: badgeBg }}
      >
        {badgeText}
      </span>
    </div>
  );
}

export function QrReadyCard({
  code,
  caption = 'QR آماده چاپ',
  chip = 'شناسه یکتا ثبت شد',
  onReset,
  onAccept,
  acceptLabel = 'بستن و ادامه',
}: {
  code: string;
  caption?: string;
  chip?: string;
  onReset?: () => void;
  onAccept: () => void;
  acceptLabel?: string;
}) {
  return (
    <div className="rounded-xl border border-[#b9ddce] bg-[#edf8f3] p-5 text-center" dir="rtl">
      <div className="mx-auto mb-3 grid h-32 w-32 place-items-center border-4 border-[#18302a] bg-white text-[58px]">
        ⌗
      </div>
      <small className="block text-[#4d6b60]">{caption}</small>
      <b className="my-1 block font-mono text-[22px] text-[#133a31]">{code}</b>
      <span className="mt-2 inline-block rounded-full bg-[#d9f3e7] px-3 py-1 text-[10px] font-bold text-[#176b50]">
        ✓ {chip}
      </span>
      <div className="mt-4 flex gap-2">
        {onReset && (
          <button type="button" onClick={onReset} className="flex-1 rounded-lg bg-[#edf2ef] py-3 text-[11px]">
            ساخت مجدد
          </button>
        )}
        <button
          type="button"
          onClick={onAccept}
          className="flex-[2] rounded-lg bg-[#176b50] py-3 text-[12px] font-bold text-white"
        >
          {acceptLabel}
        </button>
      </div>
    </div>
  );
}

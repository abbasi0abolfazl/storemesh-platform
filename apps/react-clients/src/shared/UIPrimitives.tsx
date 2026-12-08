import React from 'react';

export type UIVariant = 'web' | 'pw' | 'pda';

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

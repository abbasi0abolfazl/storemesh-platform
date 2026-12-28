import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { QrCodeImage } from './QrCode';
import { faNumber } from '../core/format';

export type UIVariant = 'web' | 'pw' | 'pda';

export function TrashIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={{ display: 'inline-block', verticalAlign: 'middle' }}
    >
      <path d="M3 6h18" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </svg>
  );
}

export function CheckIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className} style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <path d="M20 6L9 17l-5-5" />
    </svg>
  );
}

export function RefreshIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className} style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <path d="M21 12a9 9 0 1 1-2.64-6.36" />
      <path d="M21 3v6h-6" />
    </svg>
  );
}

export function EditIcon({ size = 15, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className} style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

export function CloseIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className} style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

export function MenuIcon({ size = 18, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className} style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <path d="M4 6h16" />
      <path d="M4 12h16" />
      <path d="M4 18h16" />
    </svg>
  );
}

export function ScanIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className} style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <path d="M3 7V5a2 2 0 0 1 2-2h2" />
      <path d="M17 3h2a2 2 0 0 1 2 2v2" />
      <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
      <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
      <path d="M7 12h10" />
    </svg>
  );
}

export function TasksIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className} style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="m8 12 2.5 2.5L16 9" />
    </svg>
  );
}

export function InventoryIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className} style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
      <path d="m3.3 7 8.7 5 8.7-5" />
      <path d="M12 22V12" />
    </svg>
  );
}

export function ShippingIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className} style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <path d="M10 17h4V5H2v12h3" />
      <path d="M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5v8h1" />
      <circle cx="7.5" cy="17.5" r="2.5" />
      <circle cx="17.5" cy="17.5" r="2.5" />
    </svg>
  );
}

export function ConsumablesIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className} style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <path d="M12 2v6" />
      <path d="M5 10h14l-1.5 10h-11Z" />
      <path d="M8 10V6a4 4 0 0 1 8 0v4" />
    </svg>
  );
}

export function TransferIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className} style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <path d="m17 3 4 4-4 4" />
      <path d="M3 7h18" />
      <path d="m7 21-4-4 4-4" />
      <path d="M21 17H3" />
    </svg>
  );
}

export function QueueIcon({ size = 16, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className} style={{ display: 'inline-block', verticalAlign: 'middle' }}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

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
  loading = false,
  type = 'button',
  fullWidth = false,
  className = '',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  secondary?: boolean;
  danger?: boolean;
  disabled?: boolean;
  loading?: boolean;
  type?: 'button' | 'submit' | 'reset';
  fullWidth?: boolean;
  className?: string;
}) {
  const tone = danger
    ? 'bg-[#fbe6e6] text-[#a62b2b] hover:bg-[#fad0d0] border border-[#efc4c4]'
    : secondary
      ? 'border border-[#cbd8d2] bg-white text-[#174237] hover:bg-[#f4f8f6]'
      : 'bg-[#176b50] text-white hover:bg-[#14573f]';
  return (
    <button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      className={`${tone} inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-[15px] font-bold transition-colors disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed ${fullWidth ? 'w-full' : ''} ${className}`}
      dir="rtl"
    >
      {loading && (
        <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
          <path className="opacity-80" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v3a5 5 0 0 0-5 5H4Z" />
        </svg>
      )}
      {children}
    </button>
  );
}

export function ConfirmModal({
  open,
  title = 'تأیید عملیات',
  message,
  confirmLabel = 'تأیید',
  cancelLabel = 'انصراف',
  danger = true,
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}) {
  return (
    <ModalDialog open={open} title={title} onClose={onCancel} maxWidthClass="max-w-[440px]">
      <div className="space-y-4 text-[14px] leading-6 text-[#18302a]" dir="rtl">
        <p>{message}</p>
        <div className="flex justify-end gap-2">
          <ActionButton secondary disabled={busy} onClick={onCancel}>{cancelLabel}</ActionButton>
          <ActionButton danger={danger} loading={busy} onClick={onConfirm}>{confirmLabel}</ActionButton>
        </div>
      </div>
    </ModalDialog>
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
    good: 'bg-[#e2f5ec] text-[#0e6242]',
    warn: 'bg-[#fff0d9] text-[#8a4b08]',
    bad: 'bg-[#fbe8e8] text-[#a62b2b]',
    neutral: 'bg-[#edf1ef] text-[#455650]',
  };
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-[13px] font-extrabold ${palette[tone] || palette.neutral}`}>
      {text}
    </span>
  );
}

function getNoticeStackRoot(): HTMLElement {
  const host = document.querySelector('.raspberry-terminal') || document.body;
  let stack = host.querySelector(':scope > [data-sm-notice-stack="1"]') as HTMLElement | null;
  if (!stack) {
    stack = document.createElement('div');
    stack.setAttribute('data-sm-notice-stack', '1');
    stack.dir = 'rtl';
    stack.className = 'pointer-events-none fixed inset-x-0 top-3 z-[200] flex flex-col items-center gap-2 px-3';
    host.appendChild(stack);
  }
  return stack;
}

export type NoticeTone = 'info' | 'warn' | 'error' | 'success';

export interface NoticeItem {
  id: number;
  tone: NoticeTone;
  text: string;
}

export function useNotice() {
  const [notice, setNoticeState] = React.useState<NoticeItem | null>(null);
  const seqRef = React.useRef(0);
  const setNotice = React.useCallback((next: { tone: NoticeTone; text: string } | null) => {
    setNoticeState(next ? { ...next, id: ++seqRef.current } : null);
  }, []);
  const clearNotice = React.useCallback(() => setNoticeState(null), []);
  return { notice, setNotice, clearNotice };
}

export function NoticeBanner({
  children,
  tone = 'info',
  durationMs,
  onClose,
  inline = false,
}: {
  children: React.ReactNode;
  tone?: NoticeTone;
  durationMs?: number;
  onClose?: () => void;
  // Persistent in-place information (instructions, metric boxes, load
  // errors with a retry button) is not a transient notification: it stays
  // where it is rendered, with no overlay, timer or close cross. Only
  // transient notices float above open windows.
  inline?: boolean;
}) {
  const effectiveDurationMs = durationMs ?? (tone === 'error' ? 8000 : 6000);
  const [visible, setVisible] = React.useState(true);
  const [paused, setPaused] = React.useState(false);
  const onCloseRef = React.useRef(onClose);
  onCloseRef.current = onClose;
  // A new notice often replaces the previous one in the same spot without
  // unmounting this banner (e.g. a second scan error in receiving). Key the
  // timer to the notice text so the new one gets its full duration and
  // reappears even if the previous one was closed with the cross. Callers
  // using useNotice() should also pass key={notice.id} so identical repeat
  // messages always remount cleanly with a fresh timer.
  const textKey = typeof children === 'string' || typeof children === 'number' ? String(children) : null;
  React.useEffect(() => {
    if (inline) return;
    setVisible(true);
    setPaused(false);
  }, [textKey, tone, inline]);
  React.useEffect(() => {
    if (inline || !visible || paused || effectiveDurationMs <= 0) return;
    const timer = setTimeout(() => {
      setVisible(false);
      onCloseRef.current?.();
    }, effectiveDurationMs);
    return () => clearTimeout(timer);
  }, [textKey, tone, effectiveDurationMs, inline, visible, paused]);
  if (!visible) return null;
  const styles: Record<string, string> = {
    info: 'bg-[#eff8f5] text-[#265047] border-[#c8e1d7]',
    warn: 'bg-[#fff0d9] text-[#8a4b08] border-[#f2d09b]',
    error: 'bg-[#fbe8e8] text-[#a62b2b] border-[#f0c2c2]',
    success: 'bg-[#e2f5ec] text-[#0e6242] border-[#b7e2ce]',
  };
  if (inline) {
    return (
      <div
        role={tone === 'error' || tone === 'warn' ? 'alert' : 'status'}
        className={`flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-[14px] leading-6 ${styles[tone]}`}
        dir="rtl"
      >
        <div className="min-w-0 flex-1">{children}</div>
      </div>
    );
  }
  // Fixed overlay stacked inside shared container above every modal (z-120)
  // so multiple warnings raised together stack cleanly and never overlap.
  const noticeNode = (
    <div
      role={tone === 'error' || tone === 'warn' ? 'alert' : 'status'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={`pointer-events-auto flex w-full max-w-[560px] items-start gap-2 rounded-xl border px-3.5 py-2.5 text-[15px] font-bold leading-6 shadow-lg ${styles[tone]}`}
      dir="rtl"
    >
      <div className="min-w-0 flex-1">{children}</div>
      <button
        type="button"
        aria-label="بستن اعلان"
        onClick={() => {
          setVisible(false);
          onCloseRef.current?.();
        }}
        className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-md text-[16px] font-bold leading-6 opacity-80 hover:bg-black/5 hover:opacity-100"
      >
        <CloseIcon size={15} />
      </button>
    </div>
  );
  if (typeof document !== 'undefined') {
    return createPortal(noticeNode, getNoticeStackRoot());
  }
  return noticeNode;
}

export function EmptyState({ children }: { children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-[#cbd9d6] bg-[#f8faf9] p-6 text-center text-[15px] text-[#4d5f58]" dir="rtl">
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
  compact = false,
  children,
}: {
  open: boolean;
  title?: string;
  subtitle?: string;
  onClose: () => void;
  maxWidthClass?: string;
  compact?: boolean;
  children: React.ReactNode;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const cardHostRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const titleId = React.useId();

  useEffect(() => {
    if (!open) return;
    const prevActive = document.activeElement as HTMLElement | null;
    const appRoot = document.getElementById('root');
    const wasInert = appRoot ? appRoot.inert : false;
    if (appRoot) appRoot.inert = true;
    const getFocusables = () =>
      Array.from(
        cardHostRef.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
        ) || [],
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseRef.current();
        return;
      }
      if (e.key === 'Tab') {
        const list = getFocusables();
        if (!list.length) return;
        const first = list[0];
        const last = list[list.length - 1];
        if (e.shiftKey && (document.activeElement === first || !cardHostRef.current?.contains(document.activeElement))) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && (document.activeElement === last || !cardHostRef.current?.contains(document.activeElement))) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    const rafId = requestAnimationFrame(() => {
      if (!cardHostRef.current?.contains(document.activeElement)) {
        getFocusables()[0]?.focus();
      }
    });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKey);
      if (appRoot) appRoot.inert = wasInert;
      prevActive?.focus?.();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const box = boxRef.current;
    const cardHost = cardHostRef.current;
    if (!box || !cardHost) return;
    const cardEl = cardHost.firstElementChild as HTMLElement | null;
    if (!cardEl) return;

    const syncMaxHeight = () => {
      cardEl.style.maxHeight = 'calc(100dvh - 16px)';
      cardEl.style.overflow = 'auto';
    };
    const resize = new ResizeObserver(syncMaxHeight);
    resize.observe(box);
    window.addEventListener('resize', syncMaxHeight);
    syncMaxHeight();
    return () => {
      resize.disconnect();
      window.removeEventListener('resize', syncMaxHeight);
    };
  }, [open, maxWidthClass]);

  if (!open) return null;

  const modalNode = (
    <div
      className={`${typeof document !== 'undefined' && document.querySelector('.raspberry-terminal') ? 'raspberry-terminal ' : ''}fixed inset-0 z-[120] flex items-center justify-center overflow-hidden bg-[#09231dcc] p-2 sm:p-4`}
      onClick={onClose}
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
    >
      <div ref={boxRef} className={`w-full ${maxWidthClass}`} onClick={(e) => e.stopPropagation()}>
        <div ref={cardHostRef}>
          <Card className="proto-modal-card relative max-h-[calc(100dvh-16px)] w-full overflow-auto p-4 sm:p-6">
            <div className={`${compact ? 'mb-1.5' : 'mb-3'} flex items-start justify-between gap-3`}>
              <div>
                {title && <h3 id={titleId} className="text-[20px] font-bold text-[#18302a]">{title}</h3>}
                {subtitle && <p className="mt-0.5 text-[13px] text-[#4e6059]">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="بستن"
                className={`proto-modal-close grid ${compact ? 'h-8 w-8' : 'h-10 w-10'} shrink-0 place-items-center rounded-lg border border-[#dce5e0] text-[#365148] hover:bg-[#f2f6f4]`}
              >
                <CloseIcon size={16} />
              </button>
            </div>
            {children}
          </Card>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalNode, document.body);
  }
  return modalNode;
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
      <span className="text-[13px] text-[#4e6059]">{label}</span>
      <span className="text-[24px] font-bold" style={{ color: tone || '#18302a' }}>
        {value}
      </span>
      {sub && <span className="text-[12px] text-[#4e6059]">{sub}</span>}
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
        <span key={`${c}-${idx}`} className="text-[13px] font-bold text-[#4e6059]">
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
              className="rounded-full px-2 py-0.5 text-[12px] font-extrabold"
              style={{ color: badge.color, background: badge.bg }}
            >
              {badge.text}
            </span>
          </span>
        ) : (
          <span key={i} className="text-[14px] text-[#18302a]">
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
  topStart,
  topEnd,
  topContent,
  footerContent,
  emptyText,
  maxWidthClass = 'max-w-[820px]',
  centerHeaders = false,
  paginationPlacement = 'bottom',
  compact = false,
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
  topStart?: React.ReactNode;
  topEnd?: React.ReactNode;
  topContent?: React.ReactNode;
  footerContent?: React.ReactNode;
  emptyText?: string;
  maxWidthClass?: string;
  centerHeaders?: boolean;
  paginationPlacement?: 'bottom' | 'top';
  compact?: boolean;
  children: React.ReactNode;
}) {
  const safeSize = Math.max(1, Math.floor(pageSize));
  const totalPages = Math.max(1, Math.ceil(totalCount / safeSize));
  const safePage = Math.min(Math.max(0, Math.floor(page)), totalPages - 1);
  const topPaginationNode = (
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={safePage === 0}
        onClick={() => onPageChange(Math.max(0, safePage - 1))}
        className="h-9 rounded-lg border border-[#176b50] bg-white px-3 text-[13px] font-bold text-[#176b50] disabled:opacity-30"
      >
        → قبلی
      </button>
      <b className="whitespace-nowrap px-1 text-[13px] tabular-nums text-[#17342d]">
        صفحه {faNumber(safePage + 1)} از {faNumber(totalPages)}
      </b>
      <button
        type="button"
        disabled={safePage >= totalPages - 1}
        onClick={() => onPageChange(Math.min(totalPages - 1, safePage + 1))}
        className="h-9 rounded-lg border border-[#176b50] bg-white px-3 text-[13px] font-bold text-[#176b50] disabled:opacity-30"
      >
        بعدی ←
      </button>
    </div>
  );
  const hasTopBar = paginationPlacement === 'top' && (Boolean(topStart) || Boolean(topEnd) || totalPages > 1);
  return (
    <ModalDialog open={open} title={title} subtitle={subtitle} onClose={onClose} maxWidthClass={maxWidthClass} compact={compact}>
      {topContent && <div className={compact ? 'mb-1.5' : 'mb-2'}>{topContent}</div>}
      {hasTopBar && (
        <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2" dir="rtl">
          <div className="flex items-center gap-2">{topStart}</div>
          {totalPages > 1 && topPaginationNode}
          {Boolean(topEnd) && <div className="flex items-center gap-2">{topEnd}</div>}
        </div>
      )}
      <div className="proto-paged-list overflow-x-auto rounded-xl border border-[#dce5e0]">
        <div className="min-w-[540px]">
          <div
            className={`grid gap-2 bg-[#f3f6f4] px-4 py-1.5 text-[#4d5f58] ${centerHeaders ? 'text-[13px] font-extrabold' : 'text-[12px] font-bold'}`}
            style={{ gridTemplateColumns: gridTemplate }}
          >
            {headerCols.map((c, idx) => (
              <span key={idx} className={centerHeaders ? 'text-center' : undefined}>{c}</span>
            ))}
          </div>
          {totalCount === 0 && emptyText ? (
            <div className="p-4">
              <EmptyState>{emptyText}</EmptyState>
            </div>
          ) : (
            children
          )}
        </div>
      </div>
      {paginationPlacement === 'bottom' && (
        <div className="mt-2 flex items-center justify-center gap-4 border-t border-[#dce5e0] pt-2">
          <button
            type="button"
            disabled={safePage === 0}
            onClick={() => onPageChange(Math.max(0, safePage - 1))}
            className="h-9 rounded-lg border border-[#176b50] px-5 text-[14px] font-bold text-[#176b50] disabled:opacity-30"
          >
            → قبلی
          </button>
          <b className="text-[14px] tabular-nums">
            صفحه {safePage + 1} از {totalPages}
          </b>
          <button
            type="button"
            disabled={safePage >= totalPages - 1}
            onClick={() => onPageChange(Math.min(totalPages - 1, safePage + 1))}
            className="h-9 rounded-lg border border-[#176b50] px-5 text-[14px] font-bold text-[#176b50] disabled:opacity-30"
          >
            بعدی ←
          </button>
        </div>
      )}
      {footerContent && <div className="mt-2">{footerContent}</div>}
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
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } } : undefined}
      className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-[#d8e4df] bg-white px-3 py-2 hover:bg-[#f8faf9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176b50]"
      dir="rtl"
    >
      <div>
        <span className="block text-[14px] text-[#18302a]">{title}</span>
        {subtitle && <small className="text-[12px] text-[#4d5f58]">{subtitle}</small>}
      </div>
      <span
        className="rounded-full px-2 py-0.5 text-[12px] font-extrabold"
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
      <div className="mx-auto mb-3 w-fit border-4 border-[#18302a] bg-white p-1.5">
        <QrCodeImage value={code} size={116} />
      </div>
      <small className="block text-[#4d6b60]">{caption}</small>
      <b className="my-1 block font-mono text-[24px] text-[#133a31]">{code}</b>
      <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#d9f3e7] px-3 py-1 text-[12px] font-bold text-[#176b50]">
        <CheckIcon size={14} /> {chip}
      </span>
      <div className="mt-4 flex gap-2">
        {onReset && (
          <button type="button" onClick={onReset} className="flex-1 rounded-lg bg-[#edf2ef] py-3 text-[13px]">
            ساخت مجدد
          </button>
        )}
        <button
          type="button"
          onClick={onAccept}
          className="flex-[2] rounded-lg bg-[#176b50] py-3 text-[14px] font-bold text-white"
        >
          {acceptLabel}
        </button>
      </div>
    </div>
  );
}

import React, { useState } from "react";

export type UIVariant = "web" | "pw" | "pda";

export const protoFont = {
  regular: "font-['Vazirmatn:Regular',sans-serif]",
  bold: "font-['Vazirmatn:Bold',sans-serif] font-bold",
  extra: "font-['Vazirmatn:ExtraBold',sans-serif] font-extrabold",
};

export function usePagedModal(initialPage = 0) {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(initialPage);
  return { open, setOpen, page, setPage };
}

export function TsMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 456.511 443.489" className={className} aria-hidden="true"><path d="M336.636 443.489 L119.875 443.489 C53.6699 443.489 0 389.819 0 323.614 L0 119.875 C0 53.6699 53.6699 0 119.875 0 L336.636 0 C402.841 0 456.511 53.6699 456.511 119.875 L456.511 323.614 C456.511 389.819 402.841 443.489 336.636 443.489 Z" fill="#c2aa3f" /><path d="M125.362 132.553 C193.957 132.553 262.553 132.553 331.149 132.553 L300.511 186.17 L237.447 186.17 L264.766 139.447 L245.362 139.447 C233.106 160.553 220.851 181.66 208.596 202.766 C208.482 203.106 208.369 203.447 208.255 203.787 C216.879 203.787 225.504 203.787 234.128 203.787 C234.797 203.74 235.771 203.704 236.936 203.787 C244.728 204.344 250.1 209.43 252.681 211.872 C257.766 216.686 264.287 225.774 264.511 238.085 C264.689 247.884 260.796 255.153 258.809 258.34 C248.624 275.872 238.44 293.404 228.255 310.936 C221.191 298.965 214.128 286.993 207.064 275.021 C213.872 263.56 220.681 252.099 227.489 240.638 C218.241 240.298 208.993 239.957 199.745 239.617 C199.287 239.506 198.639 239.339 197.872 239.106 C185.2 235.267 178.213 225.184 177.617 224.298 C176.674 222.896 169.478 211.845 171.83 198.085 C172.751 192.695 174.795 188.893 175.915 186.851 C186.521 167.514 199.934 145.331 203.66 139.191 C197.135 139.021 190.61 138.851 184.085 138.681 C174.837 154.567 165.589 170.454 156.34 186.34 C146.014 168.411 135.688 150.482 125.362 132.553 Z" fill="#0e321e" /></svg>
  );
}

export function TrashIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ display: "inline-block", verticalAlign: "middle" }}>
      <path d="M3 6h18" /><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" /><path d="M10 11v6" /><path d="M14 11v6" />
    </svg>
  );
}

export function ProtoCard({
  children,
  className = "",
  variant = "web",
  style,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { variant?: UIVariant }) {
  if (variant === "pw") {
    return (
      <div
        {...props}
        className={className}
        style={{
          background: "#fff",
          border: "1px solid #dce6e1",
          borderRadius: 14,
          padding: 20,
          boxShadow: "0 10px 26px rgba(17,58,49,0.06)",
          ...style,
        }}
      >
        {children}
      </div>
    );
  }
  const base =
    variant === "pda"
      ? "bg-white rounded-2xl border border-[#d8e4df] shadow-sm"
      : "bg-white rounded-xl border border-[#d8e4df] shadow-sm";
  return (
    <div {...props} style={style} className={`${base} ${className}`}>
      {children}
    </div>
  );
}

export function ProtoButton({
  children,
  onClick,
  secondary = false,
  danger = false,
  disabled = false,
  type = "button",
  variant = "web",
  fullWidth = false,
  name,
  value,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  secondary?: boolean;
  danger?: boolean;
  disabled?: boolean;
  type?: "button" | "submit" | "reset";
  variant?: UIVariant;
  fullWidth?: boolean;
  name?: string;
  value?: string;
  className?: string;
}) {
  if (variant === "pw") {
    return (
      <button
        type={type}
        name={name}
        value={value}
        disabled={disabled}
        onClick={onClick}
        className={className}
        style={{
          border: secondary ? "1px solid #bfd1c9" : 0,
          background: disabled
            ? "#d8e2de"
            : danger
              ? "#fbe6e6"
              : secondary
                ? "#f6faf8"
                : "#176b50",
          color: disabled
            ? "#70847d"
            : danger
              ? "#b84242"
              : secondary
                ? "#174237"
                : "white",
          borderRadius: 9,
          padding: "10px 16px",
          fontWeight: 700,
          cursor: disabled ? "not-allowed" : "pointer",
          minHeight: 40,
        }}
      >
        {children}
      </button>
    );
  }
  const pad = variant === "pda" ? "rounded-xl px-4 py-3 text-[15px] w-full" : "rounded-lg px-4 py-2 text-[13px]";
  const tone = danger
    ? "bg-[#fbe6e6] text-[#c64545] hover:bg-[#fad0d0]"
    : secondary
      ? "border border-[#cbd8d2] bg-white text-[#174237] hover:bg-[#f4f8f6]"
      : "bg-[#176b50] text-white hover:bg-[#14573f]";
  return (
    <button
      type={type}
      name={name}
      value={value}
      disabled={disabled}
      onClick={onClick}
      className={`${tone} ${pad} ${fullWidth ? "w-full" : ""} ${protoFont.bold} transition-colors disabled:opacity-40 ${className}`}
      dir="rtl"
    >
      {children}
    </button>
  );
}

export function ProtoInput({
  label,
  placeholder,
  type = "text",
  variant = "web",
  value,
  onChange,
}: {
  label: string;
  placeholder?: string;
  type?: string;
  variant?: "web" | "pda";
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  const isPda = variant === "pda";
  return (
    <div className={`flex flex-col ${isPda ? "gap-1.5" : "gap-1"}`} dir="rtl">
      <label className={`${protoFont.regular} text-[#718079] ${isPda ? "text-[13px]" : "text-[11px]"}`}>
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        className={`bg-[#fbfdfc] border border-[#cbd8d2] ${
          isPda ? "rounded-xl px-4 py-3 text-[14px]" : "rounded-lg px-3 py-2 text-[12px]"
        } ${protoFont.regular} text-[#18302a] focus:outline-none focus:border-[#176b50] w-full`}
        placeholder={placeholder || label}
        dir="rtl"
      />
    </div>
  );
}

export function ProtoBadge({
  text,
  color,
  bg,
  variant = "web",
}: {
  text: string;
  color: string;
  bg: string;
  variant?: "web" | "pda";
}) {
  return (
    <span
      className={`${variant === "pda" ? "px-2.5 py-1 text-[11px]" : "px-2 py-0.5 text-[10px]"} rounded-full ${protoFont.extra}`}
      style={{ color, background: bg }}
    >
      {text}
    </span>
  );
}

export function ProtoStatCard({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <ProtoCard className="p-3 flex flex-col gap-1">
      <span className={`${protoFont.regular} text-[#718079] text-[11px]`} dir="rtl">
        {label}
      </span>
      <span className={`${protoFont.bold} text-[#18302a] text-[22px]`}>{value}</span>
      {sub && <span className={`${protoFont.regular} text-[#718079] text-[10px]`}>{sub}</span>}
    </ProtoCard>
  );
}

export function ProtoNotice({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        background: "#eff8f5",
        color: "#315f54",
        border: "1px solid #c8e1d7",
        padding: 12,
        borderRadius: 10,
        fontSize: 13,
        lineHeight: 1.9,
        marginBottom: 16,
      }}
    >
      {children}
    </div>
  );
}

export function ProtoEmpty({ children }: { children?: React.ReactNode }) {
  return (
    <div
      style={{
        padding: 28,
        background: "#f8faf9",
        border: "1px dashed #cbd9d6",
        borderRadius: 12,
        color: "#60746f",
        textAlign: "center",
      }}
    >
      {children || "هنوز موردی ثبت نشده است."}
    </div>
  );
}

export function ProtoTableHeader({ cols }: { cols: string[] }) {
  return (
    <div
      className="bg-[#f8faf9] border-b border-[#edf2ef] grid gap-2 px-4 py-2"
      style={{ gridTemplateColumns: `repeat(${cols.length}, 1fr)` }}
      dir="rtl"
    >
      {cols.map((c) => (
        <span key={c} className={`${protoFont.bold} text-[#718079] text-[11px]`}>
          {c}
        </span>
      ))}
    </div>
  );
}

export function ProtoTableRow({
  cells,
  badge,
}: {
  cells: string[];
  badge?: { text: string; color: string; bg: string };
}) {
  return (
    <div
      className="grid gap-2 px-4 py-2.5 border-b border-[#edf2ef] hover:bg-[#fafcfb] transition-colors"
      style={{ gridTemplateColumns: `repeat(${cells.length}, 1fr)` }}
      dir="rtl"
    >
      {cells.map((c, i) =>
        i === 0 && badge ? (
          <span key={i} className="inline-flex">
            <ProtoBadge text={badge.text} color={badge.color} bg={badge.bg} />
          </span>
        ) : (
          <span key={i} className={`${protoFont.regular} text-[#18302a] text-[12px]`}>
            {c}
          </span>
        ),
      )}
    </div>
  );
}

export function ProtoModal({
  open,
  title,
  subtitle,
  onClose,
  maxWidthClass = "max-w-[720px]",
  zClass = "z-[110]",
  children,
}: {
  open: boolean;
  title?: string;
  subtitle?: string;
  onClose: () => void;
  maxWidthClass?: string;
  zClass?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className={`fixed inset-0 ${zClass} grid place-items-center bg-[#09231dcc] p-4`}
      onClick={onClose}
      dir="rtl"
    >
      <ProtoCard
        className={`proto-modal-card w-full ${maxWidthClass} max-h-[90vh] overflow-auto p-6 relative`}
        onClick={(e: React.MouseEvent<HTMLDivElement>) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            {title && <h3 className="font-bold text-[#18302a] text-[18px]">{title}</h3>}
            {subtitle && <p className="text-[11px] text-[#718079] mt-1">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="grid h-9 w-9 place-items-center rounded-lg border border-[#dce5e0] text-lg text-[#365148]"
          >
            ×
          </button>
        </div>
        {children}
      </ProtoCard>
    </div>
  );
}

export function ProtoPagedModal({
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
    <ProtoModal open={open} title={title} subtitle={subtitle} onClose={onClose} maxWidthClass="max-w-[820px]" zClass="z-[130]">
      <div className="proto-paged-list overflow-hidden rounded-xl border border-[#dce5e0]">
        <div className="grid bg-[#f3f6f4] px-4 py-2 text-[10px] font-bold text-[#718079]" style={{ gridTemplateColumns: gridTemplate }}>
          {headerCols.map((c, idx) => (
            <span key={idx}>{c}</span>
          ))}
        </div>
        {children}
      </div>
      <div className="flex items-center justify-center gap-4 pt-3 mt-3 border-t border-[#dce5e0]">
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
    </ProtoModal>
  );
}

export function ProtoQrCard({
  code,
  caption = "QR آماده چاپ",
  chip = "شناسه یکتا ثبت شد",
  onReset,
  onAccept,
  acceptLabel = "بستن و ادامه",
}: {
  code: string;
  caption?: string;
  chip?: string;
  onReset?: () => void;
  onAccept: () => void;
  acceptLabel?: string;
}) {
  return (
    <div className="border border-[#b9ddce] bg-[#edf8f3] rounded-xl p-5 text-center" dir="rtl">
      <div className="w-32 h-32 mx-auto bg-white border-4 border-[#18302a] grid place-items-center text-[58px] mb-3">
        ⌗
      </div>
      <small className="block text-[#4d6b60]">{caption}</small>
      <b className="block font-mono text-[22px] text-[#133a31] my-1">{code}</b>
      <span className="inline-block mt-2 bg-[#d9f3e7] text-[#176b50] rounded-full px-3 py-1 text-[10px] font-bold">
        ✓ {chip}
      </span>
      <div className="flex gap-2 mt-4">
        {onReset && (
          <button type="button" onClick={onReset} className="flex-1 bg-[#edf2ef] rounded-lg py-3 text-[11px]">
            ساخت مجدد
          </button>
        )}
        <button
          type="button"
          onClick={onAccept}
          className="flex-[2] bg-[#176b50] text-white rounded-lg py-3 text-[12px] font-bold"
        >
          {acceptLabel}
        </button>
      </div>
    </div>
  );
}

export function ProtoTaskCard({
  title,
  badgeText,
  badgeColor = "#176b50",
  badgeBg = "#e1f2eb",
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
      className="bg-white border border-[#d8e4df] rounded-lg px-3 py-2 flex items-center justify-between gap-2 cursor-pointer hover:bg-[#f8faf9]"
      dir="rtl"
    >
      <div>
        <span className={`${protoFont.regular} text-[#18302a] text-[12px] block`}>{title}</span>
        {subtitle && <small className="text-[#718079] text-[10px]">{subtitle}</small>}
      </div>
      <ProtoBadge text={badgeText} color={badgeColor} bg={badgeBg} />
    </div>
  );
}

export function ProtoSupplierCard({
  id,
  supplier,
  basketsCount,
  statusText,
}: {
  id: string;
  supplier: string;
  basketsCount: number;
  statusText: string;
}) {
  return (
    <ProtoCard className="p-5" dir="rtl">
      <b>مبدأ و تأمین‌کننده</b>
      <p className="font-mono text-[#176b50] mt-2">{id}</p>
      <div className="space-y-2 mt-4 text-[11px]">
        <div className="flex justify-between">
          <span>تأمین‌کننده</span>
          <b>{supplier}</b>
        </div>
        <div className="flex justify-between">
          <span>تعداد ظروف</span>
          <b>{basketsCount}</b>
        </div>
        <div className="flex justify-between">
          <span>وضعیت</span>
          <b>{statusText}</b>
        </div>
      </div>
    </ProtoCard>
  );
}

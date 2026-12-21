import { printQrLabel } from '../core/print';
import React from 'react';
import { createPortal } from 'react-dom';
import qrcode from 'qrcode-generator';
import { ModalDialog } from './UIPrimitives';

/**
 * Generates an inline SVG QR code whose payload is the exact `value` string.
 */
export function QrCodeImage({
  value,
  size = 96,
  className = '',
}: {
  value: string;
  size?: number;
  className?: string;
}) {
  let svg = '';
  if (value) {
    try {
      const qr = qrcode(0, 'M');
      qr.addData(value);
      qr.make();
      svg = qr.createSvgTag(4, 0);
    } catch {
      svg = '';
    }
  }
  return (
    <div
      role="img"
      aria-label={`QR ${value}`}
      className={`shrink-0 bg-white [&>svg]:block [&>svg]:h-full [&>svg]:w-full ${className}`}
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

/**
 * Printable operator badge card (encodes real server-issued badgeCode; terminal login still requires 6-digit PIN).
 */
export function OperatorQrCard({
  name,
  username,
  role,
  badgeCode,
}: {
  name: string;
  username: string;
  role: string;
  badgeCode: string;
}) {
  return (
    <div className="mx-auto w-full max-w-[340px] overflow-hidden rounded-[28px] border-2 border-[#0f382f] bg-white text-center shadow-sm">
      <div className="bg-[#0f382f] px-6 py-5">
        <b className="block text-[24px] font-extrabold text-white">کارت ورود اپراتور</b>
        <span className="mt-1 block text-[15px] font-bold text-[#c6a45c]">TStock Terminal</span>
      </div>
      <div className="px-6 pb-7 pt-6">
        <div className="user-qr-art mx-auto w-fit">
          <QrCodeImage value={badgeCode} size={220} />
        </div>
        <b className="mt-5 block text-[26px] font-extrabold text-[#18302a]">{name || username}</b>
        <span className="mt-1 block text-[16px] text-[#5f7268]">{role}</span>
        <span
          className="mt-4 inline-block rounded-xl bg-[#e6f4ee] px-5 py-2 font-mono text-[16px] font-bold text-[#176b50]"
          dir="ltr"
        >
          {username} · {badgeCode}
        </span>
      </div>
    </div>
  );
}

export function OperatorQrPrintPortal({
  name,
  username,
  role,
  badgeCode,
}: {
  name: string;
  username: string;
  role: string;
  badgeCode: string;
}) {
  if (typeof document === 'undefined' || !badgeCode) return null;
  return createPortal(
    <div id="user-qr-print">
      <OperatorQrCard name={name} username={username} role={role} badgeCode={badgeCode} />
    </div>,
    document.body,
  );
}

export function SingleUseQrPrintPortal({
  code,
  containerLabel,
  tareLabel,
}: {
  code: string;
  containerLabel?: string;
  tareLabel?: string;
}) {
  if (typeof document === 'undefined' || !code) return null;
  return createPortal(
    <div id="single-use-print">
      <QrCodeImage value={code} size={180} />
      <b className="font-mono text-[28px] text-[#133a31]">{code}</b>
      {(containerLabel || tareLabel) && (
        <span className="text-[16px] text-[#18302a]">
          {containerLabel || 'ظرف یک‌بارمصرف'}
          {tareLabel ? ` — ${tareLabel}` : ''}
        </span>
      )}
    </div>,
    document.body,
  );
}

export function ContainerQrModal({
  open,
  code,
  title = 'QR سبد',
  subtitle,
  onClose,
  onQueueLabel,
}: {
  open: boolean;
  code: string;
  title?: string;
  subtitle?: string;
  onClose: () => void;
  onQueueLabel?: () => void | Promise<void>;
}) {
  if (!open || !code) return null;
  return (
    <>
      <ModalDialog open={open} title={title} subtitle={subtitle} onClose={onClose} maxWidthClass="max-w-[560px]">
        <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-[auto_1fr]">
          <div className="mx-auto w-fit rounded-xl border border-[#b9ddce] bg-[#edf8f3] p-2.5">
            <div className="border-4 border-[#18302a] bg-white p-1.5">
              <QrCodeImage value={code} size={132} />
            </div>
          </div>
          <div className="flex flex-col justify-between gap-3 text-center sm:text-right">
            <div className="rounded-xl border border-[#b9ddce] bg-[#edf8f3] p-3">
              <b className="block font-mono text-[22px] text-[#133a31]" dir="ltr">
                {code}
              </b>
              <span className="mt-1.5 inline-block rounded-full bg-[#dff3e9] px-3 py-1 text-[12px] font-bold text-[#176b50]">
                محتوای QR دقیقاً کد سبد است و با اسکنر خوانده می‌شود
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => printQrLabel(code, title)}
                className="flex-1 rounded-xl border border-[#176b50] bg-white py-2.5 text-[14px] font-bold text-[#176b50] hover:bg-[#eff8f5]"
              >
                چاپ کد
              </button>
              <button
                type="button"
                onClick={() => downloadQrPdf(code, title)}
                className="flex-1 rounded-xl border border-[#176b50] bg-white py-2.5 text-[14px] font-bold text-[#176b50] hover:bg-[#eff8f5]"
              >
                خروجی PDF
              </button>
              {onQueueLabel && (
                <button
                  type="button"
                  onClick={onQueueLabel}
                  className="flex-1 rounded-xl border border-[#cbd8d2] bg-[#f8fbf9] py-2.5 text-[14px] font-bold text-[#174237] hover:bg-[#eef5f1]"
                >
                  صف چاپ
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl bg-[#176b50] py-2.5 text-[14px] font-bold text-white"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      </ModalDialog>
      <SingleUseQrPrintPortal code={code} containerLabel={subtitle || title} />
    </>
  );
}

/** Download a one-page PDF containing the QR code and its code text. */
export function downloadQrPdf(value: string, title = '') {
  const qr = qrcode(0, 'M');
  qr.addData(value);
  qr.make();
  const count = qr.getModuleCount();
  const page = 420;
  const margin = 60;
  const cell = (page - margin * 2) / count;
  let content = '1 1 1 rg 0 0 420 420 re f\n0 0 0 rg\n';
  for (let r = 0; r < count; r += 1) {
    for (let c = 0; c < count; c += 1) {
      if (qr.isDark(r, c)) {
        const x = (margin + c * cell).toFixed(2);
        const y = (page - margin - (r + 1) * cell).toFixed(2);
        content += `${x} ${y} ${cell.toFixed(2)} ${cell.toFixed(2)} re f\n`;
      }
    }
  }
  const esc = (t: string) => t.replace(/[\\()]/g, '').replace(/[^\x20-\x7e]/g, '');
  const codeText = esc(value);
  content += `BT /F1 20 Tf ${(page - codeText.length * 12) / 2} 32 Td (${codeText}) Tj ET\n`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${page} ${page}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>`,
    `<< /Length ${content.length} >>\nstream\n${content}endstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
  ];
  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((obj, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((o) => { pdf += `${String(o).padStart(10, '0')} 00000 n \n`; });
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const blob = new Blob([pdf], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${esc(title) || 'qr'}-${codeText || 'code'}.pdf`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

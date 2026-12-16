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
        <b className="block text-[22px] font-extrabold text-white">کارت ورود اپراتور</b>
        <span className="mt-1 block text-[13px] font-bold text-[#c6a45c]">TStock Terminal</span>
      </div>
      <div className="px-6 pb-7 pt-6">
        <div className="user-qr-art mx-auto w-fit">
          <QrCodeImage value={badgeCode} size={220} />
        </div>
        <b className="mt-5 block text-[24px] font-extrabold text-[#18302a]">{name || username}</b>
        <span className="mt-1 block text-[14px] text-[#5f7268]">{role}</span>
        <span
          className="mt-4 inline-block rounded-xl bg-[#e6f4ee] px-5 py-2 font-mono text-[14px] font-bold text-[#176b50]"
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
      <b className="font-mono text-[26px] text-[#133a31]">{code}</b>
      {(containerLabel || tareLabel) && (
        <span className="text-[14px] text-[#18302a]">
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
              <b className="block font-mono text-[20px] text-[#133a31]" dir="ltr">
                {code}
              </b>
              <span className="mt-1.5 inline-block rounded-full bg-[#dff3e9] px-3 py-1 text-[10px] font-bold text-[#176b50]">
                محتوای QR دقیقاً کد سبد است و با اسکنر خوانده می‌شود
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => printQrLabel(code, title)}
                className="flex-1 rounded-xl border border-[#176b50] bg-white py-2.5 text-[12px] font-bold text-[#176b50] hover:bg-[#eff8f5]"
              >
                چاپ کد
              </button>
              {onQueueLabel && (
                <button
                  type="button"
                  onClick={onQueueLabel}
                  className="flex-1 rounded-xl border border-[#cbd8d2] bg-[#f8fbf9] py-2.5 text-[12px] font-bold text-[#174237] hover:bg-[#eef5f1]"
                >
                  صف چاپ
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-xl bg-[#176b50] py-2.5 text-[12px] font-bold text-white"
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

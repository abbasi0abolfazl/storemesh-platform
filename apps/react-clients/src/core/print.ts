import { qrMatrix } from './qr';

// Direct Zebra label printing: the site sends the QR code to the small
// device server running next to the printer (Raspberry Pi, port 8765),
// which writes ZPL straight to the USB printer. No Zebra software and no
// browser print dialog. When printing fails we say exactly why instead of
// silently falling back to window.print() — that fallback opened the
// browser "save as PDF" page and hid the real cause (old device server,
// printer not seen on the Pi, or the device server not running at all).

// Print results use the same 6-second notice as every other notification,
// not a blocking window.alert the operator has to dismiss by hand.
function showPrintNotice(text: string, ok: boolean) {
  document.getElementById('print-notice')?.remove();
  const el = document.createElement('div');
  el.id = 'print-notice';
  el.dir = 'rtl';
  el.setAttribute('role', ok ? 'status' : 'alert');
  el.style.cssText = [
    'position:fixed', 'left:50%', 'bottom:24px', 'transform:translateX(-50%)',
    'z-index:9999', 'display:flex', 'align-items:center', 'gap:8px',
    'max-width:min(92vw,560px)', 'padding:10px 14px', 'border-radius:12px',
    'border:1px solid', 'font-size:14px', 'font-weight:700', 'line-height:1.8',
    'box-shadow:0 8px 24px rgba(0,0,0,.18)',
    ok
      ? 'background:#e2f5ec;color:#148057;border-color:#b7e2ce'
      : 'background:#fbe8e8;color:#b43b3b;border-color:#f0c2c2',
  ].join(';');
  const msg = document.createElement('span');
  msg.textContent = text;
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = '✕';
  close.setAttribute('aria-label', 'بستن اعلان');
  close.style.cssText = 'background:none;border:none;cursor:pointer;font-size:14px;font-weight:700;color:inherit;padding:0 2px';
  close.onclick = () => el.remove();
  el.append(msg, close);
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 6000);
}

function buildZpl(code: string, _label = '', modules = 25): Uint8Array {
  const safeCode = String(code).replace(/[\^~]/g, '');
  // Zebra ZD220 (203 dpi, 8 dots/mm): 10 cm wide (800 dots) x 15 cm tall (1200 dots).
  // Scale QR ~70% larger (~600 dots) and keep basket code text safely inside 760 dots.
  const count = Math.max(21, modules || 25);
  const mag = Math.max(14, Math.min(26, Math.floor(620 / count)));
  const qrSize = count * mag;
  const qrX = Math.max(20, Math.round((800 - qrSize) / 2));
  const qrY = 140;
  const fontH = Math.min(84, Math.max(40, Math.floor(720 / Math.max(1, safeCode.length * 0.62))));
  const textY = qrY + qrSize + 70;
  const lines = [
    '^XA',
    '^PW800',
    '^LL1200',
    `^FO${qrX},${qrY}^BQN,2,${mag}^FDLA,${safeCode}^FS`,
    `^FO20,${textY}^FB760,1,0,C^A0N,${fontH},${fontH}^FD${safeCode}^FS`,
    '^XZ',
  ];
  return new TextEncoder().encode(lines.join('\n') + '\n');
}

async function tryWebUsbPrint(
  code: string,
  label: string,
  allowPrompt: boolean,
  modules = 25,
): Promise<{ status: 'printed' | 'unavailable' | 'failed'; reason?: string }> {
  const usb = typeof navigator !== 'undefined' ? (navigator as any).usb : null;
  if (!usb) return { status: 'unavailable' };
  try {
    const devices: any[] = await usb.getDevices();
    let device: any = devices.find((d: any) => d.vendorId === 0x0a5f) || devices[0] || null;
    if (!device && allowPrompt) {
      device = await usb.requestDevice({
        filters: [{ vendorId: 0x0a5f }, { classCode: 7 }],
      });
    }
    if (!device) return { status: 'unavailable' };
    if (!device.opened) await device.open();
    if (!device.configuration) await device.selectConfiguration(1);
    const interfaces: any[] = device.configuration?.interfaces || [];
    const sorted = [
      ...interfaces.filter((i: any) => i.alternates?.some((a: any) => a.interfaceClass === 7)),
      ...interfaces.filter((i: any) => !i.alternates?.some((a: any) => a.interfaceClass === 7)),
    ];
    let lastErr = '';
    for (const iface of sorted) {
      for (const alt of iface.alternates || []) {
        const endpoint = alt.endpoints?.find((e: any) => e.direction === 'out');
        if (!endpoint) continue;
        try {
          await device.claimInterface(iface.interfaceNumber);
          if (alt.alternateSetting !== iface.alternate?.alternateSetting && device.selectAlternateInterface) {
            await device.selectAlternateInterface(iface.interfaceNumber, alt.alternateSetting);
          }
          await device.transferOut(endpoint.endpointNumber, buildZpl(code, label, modules));
          return { status: 'printed' };
        } catch (err: any) {
          lastErr = err?.message || String(err);
        }
      }
    }
    return { status: 'failed', reason: lastErr || 'خروجی چاپ روی دستگاه USB پیدا نشد' };
  } catch (err: any) {
    if (err?.name === 'NotFoundError') return { status: 'unavailable' };
    return { status: 'failed', reason: err?.message || String(err) };
  }
}

export async function printQrLabel(
  code: string,
  label = '',
  options: { allowUsbPrompt?: boolean } = {},
): Promise<boolean> {
  const allowUsbPrompt = options.allowUsbPrompt !== false;
  let matrix: string[];
  try {
    matrix = qrMatrix(code);
  } catch {
    showPrintNotice('ساخت QR برای چاپ ممکن نشد.', false);
    return false;
  }
  const hosts: string[] = [];
  try {
    const saved = (localStorage.getItem('scaleHost') || '').trim();
    if (saved) hosts.push(saved);
  } catch { /* ignore */ }
  const configured = (import.meta.env.VITE_DEVICE_HOST || '').trim();
  if (configured) hosts.push(configured);
  hosts.push('127.' + '0.0.1');

  for (const host of [...new Set(hosts)]) {
    try {
      const res = await fetch(`http://${host}:8765/print`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, label, matrix }),
        signal: AbortSignal.timeout(1200),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        showPrintNotice('لیبل چاپ شد ✅', true);
        return true;
      }
      if (res.status === 503) {
        showPrintNotice('چاپگر زبرا روی رزبری پیدا نشد؛ کابل USB چاپگر به رزبری و روشن بودنش را چک کن.', false);
        return false;
      }
    } catch { /* no local print server on 8765; try WebUSB */ }
  }

  const usbResult = await tryWebUsbPrint(code, label, allowUsbPrompt, matrix.length);
  if (usbResult.status === 'printed') {
    showPrintNotice('لیبل چاپ شد ✅', true);
    return true;
  }
  if (usbResult.status === 'unavailable' && !allowUsbPrompt) {
    showPrintNotice('برای اتصال اولیه چاپگر USB، دکمه «چاپ لیبل» را بزنید.', false);
    return false;
  }
  showPrintNotice(
    usbResult.reason
      ? `خطا در چاپ USB: ${usbResult.reason}`
      : 'چاپگر USB پیدا نشد یا متصل نیست؛ کابل USB چاپگر و دسترسی مرورگر را بررسی کنید.',
    false,
  );
  return false;
}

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

export async function printQrLabel(code: string, label = ''): Promise<boolean> {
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
    } catch { /* no local print server on 8765; fall back to browser print */ }
  }
  if (typeof window !== 'undefined' && typeof window.print === 'function') {
    window.print();
    return true;
  }
  showPrintNotice('چاپ در این مرورگر در دسترس نیست.', false);
  return false;
}

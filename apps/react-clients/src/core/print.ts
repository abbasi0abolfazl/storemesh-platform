// Direct Zebra label printing: the site sends the QR code to the small
// device server running next to the printer (Raspberry Pi, port 8765),
// which writes ZPL straight to the USB printer. No Zebra software and no
// browser print dialog. When printing fails we say exactly why instead of
// silently falling back to window.print() — that fallback opened the
// browser "save as PDF" page and hid the real cause (old device server,
// printer not seen on the Pi, or the device server not running at all).
export async function printQrLabel(code: string, label = ''): Promise<boolean> {
  const hosts: string[] = [];
  try {
    const saved = (localStorage.getItem('scaleHost') || '').trim();
    if (saved) hosts.push(saved);
  } catch { /* ignore */ }
  hosts.push('127.0.0.1');

  let failure = 'به سرور دستگاه روی رزبری نرسید؛ مطمئن شو scale_server.py روی رزبری در حال اجراست.';
  for (const host of [...new Set(hosts)]) {
    try {
      const res = await fetch(`http://${host}:8765/print`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, label }),
        signal: AbortSignal.timeout(4000),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) { window.alert('لیبل چاپ شد ✅'); return true; }
      if (res.status === 404) {
        // The device server answered but has no /print: it is the old
        // scale-only version still running on the Pi.
        failure = 'سرور دستگاه روی رزبری نسخهٔ قدیمی است و چاپ را نمی‌شناسد؛ اجرای قبلی را ببند و فایل جدید scale_server.py را اجرا کن.';
      } else if (res.status === 503) {
        failure = 'چاپگر زبرا روی رزبری پیدا نشد؛ کابل USB چاپگر به رزبری و روشن بودنش را چک کن.';
      } else if (data?.error) {
        failure = `چاپ انجام نشد: ${data.error}`;
      }
    } catch { /* unreachable host; try the next one */ }
  }
  window.alert(failure);
  return false;
}

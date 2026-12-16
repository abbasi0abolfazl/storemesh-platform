// Direct Zebra label printing: the site sends the QR code to the small
// device server running next to the printer (Raspberry Pi, port 8765),
// which writes ZPL straight to the USB printer. No Zebra software and no
// browser print dialog. Falls back to the browser print dialog when the
// device server is unreachable.
export async function printQrLabel(code: string, label = ''): Promise<boolean> {
  const hosts: string[] = [];
  try {
    const saved = (localStorage.getItem('scaleHost') || '').trim();
    if (saved) hosts.push(saved);
  } catch { /* ignore */ }
  hosts.push('127.0.0.1');
  for (const host of [...new Set(hosts)]) {
    try {
      const res = await fetch(`http://${host}:8765/print`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, label }),
        signal: AbortSignal.timeout(4000),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) return true;
    } catch { /* try next host */ }
  }
  window.print();
  return false;
}

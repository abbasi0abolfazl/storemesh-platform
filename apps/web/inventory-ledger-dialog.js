import { faKg, dtTehran } from './ui-core-format.js';
import { openLedgerDialog } from './ui-core-widgets.js';

export async function openInventoryLedgerDialog({ document, item, apiBase, token = '', fetchImpl = fetch }) {
  const response = await fetchImpl(`${apiBase}/api/inventory/BATCH/${item.id}/ledger`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const payload = await response.json();
  if (!response.ok) throw Error(payload.message || payload.errorCode || 'خطای ارتباط');
  const rows = (payload.data ?? payload).items ?? [];
  const esc = (v) => String(v ?? '—').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return openLedgerDialog({
    doc: document,
    title: `${item.code} — تاریخچه موجودی`,
    sections: [
      {
        headers: ['زمان', 'دلیل', 'قبل', 'تغییر', 'بعد'],
        rows: rows.map(
          (entry) =>
            `<tr><td>${dtTehran(entry.occurredAt)}</td><td>${esc(entry.reason)}</td><td>${faKg(entry.beforeQty)}</td><td>${faKg(entry.delta)}</td><td>${faKg(entry.afterQty)}</td></tr>`,
        ),
      },
    ],
  });
}

import { faNumber, dtTehran } from './ui-core-format.js';
import { openLedgerDialog } from './ui-core-widgets.js';

export async function openConsumableLedgerDialog({ document, item, apiBase, token = '', fetchImpl = fetch }) {
  const load = async (suffix) => {
    const response = await fetchImpl(`${apiBase}/api/consumables/${item.id}/${suffix}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const payload = await response.json();
    if (!response.ok) throw Error(payload.message || payload.errorCode || 'خطای ارتباط');
    return payload.data ?? payload;
  };
  const [receipts, transactions] = await Promise.all([load('receipts'), load('transactions')]);
  const esc = (v) => String(v ?? '—').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return openLedgerDialog({
    doc: document,
    title: `${item.name} — دفتر گردش`,
    sections: [
      {
        title: 'تراکنش‌ها',
        headers: ['نوع', 'مقدار', 'مانده', 'زمان'],
        rows: (transactions.items || []).map(
          (entry) =>
            `<tr><td>${esc(entry.type)}</td><td>${faNumber(entry.quantity, 2)}</td><td>${faNumber(entry.balance, 2)}</td><td>${dtTehran(entry.occurredAt || entry.receivedAt)}</td></tr>`,
        ),
      },
      {
        title: 'رسیدها',
        headers: ['منبع', 'مقدار', 'زمان'],
        rows: (receipts.items || []).map(
          (entry) =>
            `<tr><td>${esc(entry.source)}</td><td>${faNumber(entry.quantity, 2)}</td><td>${dtTehran(entry.receivedAt)}</td></tr>`,
        ),
      },
    ],
  });
}

import { esc as baseEsc, faKg, ROLE_LABELS_FA } from './ui-core-format.js';
import { listRowHtml, manifestChecklistHtml, taskCardListHtml } from './ui-core-widgets.js';
import { renderTouchOptionsHtml } from './ui-core-workflows.js';

export const esc = (value) => baseEsc(value, '');

export function inventoryHtml(stock = []) {
  return stock.length
    ? stock
        .map((x) =>
          listRowHtml({
            icon: '▦',
            title: x.code,
            subtitle: `${x.product} · ${x.zone}`,
            badge: `${faKg(x.weightKg)} kg`,
          }),
        )
        .join('')
    : 'موجودی ذخیره‌شده خالی است';
}

export function tasksHtml(tasks = [], actions = {}) {
  return tasks.length
    ? taskCardListHtml(tasks, { actionsByStatus: actions, compact: true, allowReassign: false })
    : 'کاری در صف نیست';
}

export function queueHtml(ops = []) {
  return ops.length
    ? ops
        .map((x) =>
          listRowHtml({
            icon: '↻',
            title: 'انتقال زون',
            subtitle: `${x.body?.zone || '—'} · در انتظار همگام‌سازی`,
            badge: 'PENDING',
          }),
        )
        .join('')
    : 'صف خالی است';
}

export function roleOptionsHtml(roles = [], names = ROLE_LABELS_FA) {
  return renderTouchOptionsHtml(roles, {
    dataAttr: 'role',
    labelFn: (x) => names[x] ?? x,
  });
}

export function shipmentsHtml(shipments = [], scans = [], itemsById = new Map()) {
  return shipments
    .map((s) => {
      const expected = [...(s.packageIds ?? []), ...(s.shippingBoxIds ?? [])];
      const scannedIds = new Set(scans.filter((x) => x.shipmentId === s.id).map((x) => x.packageId ?? x.shippingBoxId));
      const expectedCodes = expected.map((id) => itemsById.get(id)?.code ?? id);
      const scannedCodes = new Set(expected.filter((id) => scannedIds.has(id)).map((id) => itemsById.get(id)?.code ?? id));
      const checklist = manifestChecklistHtml({
        id: s.id,
        expectedCodes,
        scannedCodes,
        scanInputAttrs: s.status === 'PICKING' ? `data-shipment-scan="${esc(s.id)}"` : '',
        scanBtnAttrs: s.status === 'PICKING' ? `data-scan-shipment="${esc(s.id)}"` : '',
        scanPlaceholder: 'اسکن کارتن/جعبه',
        vehicleAttrs: s.status !== 'PICKING' ? `data-vehicle="${esc(s.id)}"` : '',
        loadBtnAttrs: s.status !== 'PICKING' ? `data-load-shipment="${esc(s.id)}"` : '',
        extraButtonsHtml:
          s.status === 'PICKING'
            ? `<button type="button" data-ready-shipment="${esc(s.id)}">تأیید تکمیل Picking</button>`
            : '',
        statusAttrs: `data-shipping-status="${esc(s.id)}"`,
        statusText: 'آماده',
      });
      return `<article class="shipment-card"><div><b>${esc(s.code)}</b><small>${esc(s.status)} · ${scannedIds.size}/${expected.length}</small>${checklist}</div></article>`;
    })
    .join('');
}

export function consumablesHtml(items = [], exceptions = []) {
  const shortages = new Map(
    exceptions
      .filter((x) => x.type === 'CONSUMABLE_SHORTAGE' && ['OPEN', 'ASSIGNED'].includes(x.status))
      .map((x) => [x.entityId, x]),
  );
  return items
    .map((item) => {
      const shortage = shortages.get(item.id);
      const low = Number(item.quantity) <= Number(item.reorderThreshold);
      const extraHtml = shortage
        ? `<small class="danger">کسری ${esc(shortage.severity)} · ${esc(shortage.status)}</small>`
        : low
          ? '<small class="danger">موجودی به حد سفارش رسیده است</small>'
          : '';
      return listRowHtml({
        icon: shortage ? '!' : '◫',
        title: `${item.code} · ${item.name}`,
        subtitle: `${faKg(item.quantity)} ${item.unit} موجود · حد سفارش ${faKg(item.reorderThreshold)}`,
        extraHtml,
        badge: shortage ? 'SHORTAGE' : low ? 'LOW' : 'OK',
        warning: low || Boolean(shortage),
      });
    })
    .join('');
}

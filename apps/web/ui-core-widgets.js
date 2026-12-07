function esc(value, fallback = '') {
  const raw = value === null || value === undefined ? fallback : value;
  return String(raw).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);
}

function faNum(value, maxDigits = 3) {
  const num = Number(value) || 0;
  const safe = Object.is(num, -0) ? 0 : num;
  return new Intl.NumberFormat('fa-IR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDigits,
  }).format(safe);
}

function dtTehranFallback(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('fa-IR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'Asia/Tehran',
  }).format(d);
}

export function statusPillHtml(value) {
  const raw = String(value ?? '—');
  const cls = /APPROVED|ACTIVE|AVAILABLE|COMPLETED|DELIVERED|CONFIRMED|RECEIVED|RELEASED|ONLINE|OK|PRINTED/.test(raw)
    ? 'good'
    : /REJECT|FAILED|CRITICAL|HIGH|QUARANTIN|WASTED|BLOCKED|OFFLINE|DEAD_LETTER|SHORTAGE|CANCEL/.test(raw)
      ? 'bad'
      : /PENDING|HOLD|WARN|DRAFT|PICKING|REORDER|LOW|SUSPENDED/.test(raw)
        ? 'warn'
        : 'neutral';
  return `<span class="status ${cls}">${esc(raw)}</span>`;
}

export function scannerFieldHtml({
  label = 'اسکن سخت‌افزاری QR',
  name = 'containerCode',
  id = '',
  value = '',
  placeholder = 'اسکنر را مقابل بارکد بگیرید...',
  validationType = 'container',
  required = false,
  multiline = false,
  rows = 3,
  extraAttrs = '',
  wrapperClass = '',
} = {}) {
  const idAttr = id ? ` id="${esc(id)}"` : '';
  const nameAttr = name ? ` name="${esc(name)}"` : '';
  const reqAttr = required ? ' required' : '';
  const typeAttr = ` data-scan-type="${esc(validationType)}"`;
  const control = multiline
    ? `<textarea${idAttr}${nameAttr} rows="${Number(rows) || 3}" data-scanner-input data-scan-verified="false"${typeAttr} readonly inputmode="none" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(placeholder)}"${reqAttr}${extraAttrs ? ' ' + extraAttrs : ''}>${esc(value)}</textarea>`
    : `<input${idAttr}${nameAttr} value="${esc(value)}" data-scanner-input data-scan-verified="false"${typeAttr} readonly inputmode="none" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(placeholder)}"${reqAttr}${extraAttrs ? ' ' + extraAttrs : ''}>`;
  return `<label${wrapperClass ? ` class="${esc(wrapperClass)}"` : ''}><span>${esc(label)}</span>${control}</label>`;
}

export function movableItemsSelectHtml({
  items = [],
  name = 'inventoryItem',
  label = 'قلم',
  selectedValue = '',
  required = true,
} = {}) {
  const opts = items
    .map((x) => {
      const val = `${x.itemType}:${x.id}`;
      const sel = val === selectedValue ? ' selected' : '';
      return `<option value="${esc(val)}"${sel}>${esc(x.code)} · ${esc(x.itemType)} · ${esc(x.warehouseLocation || x.zone || 'بدون موقعیت')}</option>`;
    })
    .join('');
  return `<label><span>${esc(label)}</span><select name="${esc(name)}"${required ? ' required' : ''}>${opts}</select></label>`;
}

export function weightMeasurementFieldHtml({
  label = 'وزن (kg)',
  name = 'weightKg',
  value = '',
  step = '.001',
  min = '.001',
  required = false,
  purpose = '',
  scaleRequired = false,
  scaleSelectHtml = '',
  hint = '',
} = {}) {
  const attrs = [
    `type="number"`,
    `name="${esc(name)}"`,
    `value="${esc(value)}"`,
    `step="${esc(step)}"`,
    `min="${esc(min)}"`,
    purpose ? `data-measurement-purpose="${esc(purpose)}"` : '',
    scaleRequired ? `data-scale-required="true"` : '',
    required ? 'required' : '',
  ]
    .filter(Boolean)
    .join(' ');
  return `${scaleSelectHtml}<label><span>${esc(label)}</span><input ${attrs}></label>${hint ? `<small class="muted">${esc(hint)}</small>` : ''}`;
}

export function emptyStateHtml(message = 'داده‌ای ثبت نشده است', icon = '○') {
  return `<div class="empty"><b>${esc(icon)}</b><p>${esc(message)}</p></div>`;
}

export function dataTableHtml(headers = [], rows = [], { emptyText = 'داده‌ای ثبت نشده است', className = 'table-wrap' } = {}) {
  if (!rows || !rows.length) return emptyStateHtml(emptyText);
  return `<div class="${esc(className)}"><table><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}

export function alertsTableHtml(
  exceptions = [],
  { entityTitle = 'موجودیت', resolveEntityLabel = (x) => x.entityId, emptyText = 'هشداری وجود ندارد' } = {},
) {
  return dataTableHtml(
    ['نوع', entityTitle, 'شدت', 'وضعیت'],
    exceptions.map(
      (x) =>
        `<tr><td>${esc(x.type)}</td><td>${esc(resolveEntityLabel(x))}</td><td>${statusPillHtml(x.severity)}</td><td>${statusPillHtml(x.status)}</td></tr>`,
    ),
    { emptyText },
  );
}

export function kpiCardsHtml(cards = [], { compact = false } = {}) {
  return `<div class="kpis${compact ? ' compact' : ''}">${cards
    .map(
      ([label, value, icon = '▦', tone = 'green']) =>
        `<article><span class="kpi-icon ${esc(tone)}">${esc(icon)}</span><div><small>${esc(label)}</small><b>${esc(value)}</b></div></article>`,
    )
    .join('')}</div>`;
}

export function pageIntroHtml({
  title = '',
  subtitle = '',
  chipText = '',
  chipTone = 'neutral',
  actionsHtml = '',
} = {}) {
  const chip = chipText
    ? `<span class="device-chip ${chipTone === 'ok' ? 'good' : chipTone === 'bad' ? 'bad' : ''}">${esc(chipText)}</span>`
    : '';
  return `<div class="page-intro"><div><h2>${esc(title)}</h2>${subtitle ? `<p>${esc(subtitle)}</p>` : ''}</div><div class="actions">${chip}${actionsHtml}</div></div>`;
}

export function liveServiceGridHtml({
  apiHealthy = true,
  dbReady = true,
  outboxPending = 0,
  outboxDead = 0,
  onlineDevices = 0,
  totalDevices = 0,
  activeSessions = 0,
} = {}) {
  const cards = [
    {
      ok: apiHealthy,
      title: 'Site API',
      sub: `نشست فعال: ${faNum(activeSessions, 0)}`,
      state: apiHealthy ? 'Operational' : 'Degraded',
    },
    {
      ok: dbReady,
      title: 'PostgreSQL / Storage',
      sub: 'پایداری تراکنش و دفتر رویداد',
      state: dbReady ? 'Ready' : 'Check Needed',
    },
    {
      ok: outboxDead === 0,
      title: 'Cloud Outbox',
      sub: `در صف: ${faNum(outboxPending, 0)} · خطا: ${faNum(outboxDead, 0)}`,
      state: outboxDead > 0 ? 'Dead Letter Alert' : outboxPending > 0 ? 'Syncing' : 'Synced',
    },
    {
      ok: totalDevices > 0 ? onlineDevices > 0 : true,
      title: 'دستگاه‌های متصل',
      sub: `${faNum(onlineDevices, 0)} آنلاین از ${faNum(totalDevices, 0)} دستگاه`,
      state: onlineDevices > 0 ? 'Online' : totalDevices ? 'Standby' : 'No Devices',
    },
  ];
  return `<div class="service-grid">${cards
    .map(
      (c) =>
        `<article><span class="${c.ok ? 'service-ok' : 'error-note'}">${c.ok ? '●' : '▲'}</span><h3>${esc(c.title)}</h3><p>${esc(c.sub)}</p><b>${esc(c.state)}</b></article>`,
    )
    .join('')}</div>`;
}

export function terminalDeviceStatusBar(devices = [], { scaleConnected = true } = {}) {
  const byType = (type) => (devices || []).filter((d) => d.type === type && d.status === 'ACTIVE');
  const scales = byType('SCALE');
  const printers = byType('PRINTER');
  const onlineScales = scales.filter((d) => d.presence === 'ONLINE').length;
  const onlinePrinters = printers.filter((d) => d.presence === 'ONLINE').length;
  return [
    {
      key: 'scale',
      label: scales.length
        ? `● ترازو ${onlineScales}/${scales.length} آنلاین`
        : scaleConnected
          ? '● ترازو متصل'
          : '○ ترازو قطع',
      ok: scales.length ? onlineScales > 0 || scaleConnected : scaleConnected,
    },
    {
      key: 'scanner',
      label: '● اسکنر سخت‌افزاری فعال',
      ok: true,
    },
    {
      key: 'printer',
      label: printers.length
        ? `${onlinePrinters > 0 ? '●' : '○'} چاپگر ${onlinePrinters}/${printers.length} آنلاین`
        : '○ چاپگر تعریف‌نشده',
      ok: printers.length ? onlinePrinters > 0 : false,
    },
  ];
}

export function zoneBarChartHtml(
  items = [],
  { zoneKey = 'zone', weightKey = 'weightKg', emptyText = 'داده‌ای برای نمایش وجود ندارد' } = {},
) {
  const groups = Object.entries(
    items.reduce((acc, item) => {
      const zone = item[zoneKey] || 'UNKNOWN';
      acc[zone] = (acc[zone] || 0) + (Number(item[weightKey]) || 0);
      return acc;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);
  if (!groups.length) return emptyStateHtml(emptyText);
  const max = Math.max(1, ...groups.map((x) => x[1]));
  return `<div class="bar-chart">${groups
    .map(
      ([z, n]) =>
        `<div><span>${esc(z)}</span><i><b style="width:${(n / max) * 100}%"></b></i><strong>${faNum(n)} kg</strong></div>`,
    )
    .join('')}</div>`;
}

export function capacityMeterHtml({ used = 0, capacity = 1, label = '' } = {}) {
  const cap = Math.max(0.001, Number(capacity) || 1);
  const pct = Math.min(100, Math.max(0, (Number(used) / cap) * 100));
  return `<div class="meter" title="${esc(label)}"><span style="width:${pct.toFixed(1)}%"></span></div>`;
}

export function approvalFlowHtml(steps = ['DRAFT', 'APPROVED', 'ACTIVE']) {
  return `<div class="approval-flow">${steps.map((s) => `<span>${esc(s)}</span>`).join('<b>←</b>')}</div>`;
}

export function filterToolbarHtml({
  searchId = 'tableSearch',
  searchPlaceholder = 'جست‌وجو...',
  exportAction = '',
  exportLabel = 'دریافت CSV',
  primaryActionHtml = '',
} = {}) {
  return `<div class="toolbar"><div class="search">⌕ <input id="${esc(searchId)}" placeholder="${esc(searchPlaceholder)}"></div>${exportAction ? `<button type="button" data-export="${esc(exportAction)}">${esc(exportLabel)}</button>` : ''}${primaryActionHtml}</div>`;
}

export function downloadBlobFile({
  content,
  mimeType = 'text/plain;charset=utf-8',
  filename = 'export.txt',
  doc = globalThis.document,
  urlApi = globalThis.URL,
} = {}) {
  if (!doc?.createElement || !urlApi?.createObjectURL) return false;
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const href = urlApi.createObjectURL(blob);
  const link = doc.createElement('a');
  link.href = href;
  link.download = filename;
  doc.body?.appendChild?.(link);
  link.click();
  link.remove?.();
  if (typeof urlApi.revokeObjectURL === 'function') {
    setTimeout(() => urlApi.revokeObjectURL(href), 500);
  }
  return true;
}

export function attestationBlockHtml({
  checkboxName = 'confirmed',
  confirmText = 'نتیجه را با نقش فعلی صریحاً تأیید و امضا می‌کنم',
  roles = [],
  roleSelectName = 'attestationRole',
  roleLabel = 'نقش امضاکننده',
  formatRole = (r) => r,
} = {}) {
  const roleHtml = roles.length
    ? `<label><span>${esc(roleLabel)}</span><select name="${esc(roleSelectName)}" required>${roles.map((r) => `<option value="${esc(r)}">${esc(formatRole(r))}</option>`).join('')}</select></label>`
    : '';
  return `${roleHtml}<label class="sm-attestation"><input type="checkbox" name="${esc(checkboxName)}" required> <span>${esc(confirmText)}</span></label>`;
}

export async function openLedgerDialog({
  doc = globalThis.document,
  title = 'جزئیات گردش',
  sections = [],
  closeLabel = 'بستن',
} = {}) {
  const dialog = doc.createElement('dialog');
  dialog.className = 'sm-modal sm-ledger-dialog';
  dialog.setAttribute?.('dir', 'rtl');
  const sectionsHtml = sections
    .map((sec) => {
      const tableMarkup = dataTableHtml(sec.headers || [], sec.rows || [], {
        emptyText: sec.emptyText || 'سابقه‌ای ثبت نشده است',
      });
      return `${sec.title ? `<h4>${esc(sec.title)}</h4>` : ''}${tableMarkup}`;
    })
    .join('');
  dialog.innerHTML = `<div class="sm-modal-card sm-ledger-card" role="dialog" aria-modal="true"><div class="sm-modal-head"><h3>${esc(title)}</h3><button type="button" class="ghost sm-modal-close" data-close aria-label="${esc(closeLabel)}">✕</button></div><div class="sm-ledger-body">${sectionsHtml}</div><div class="actions sm-modal-actions"><button type="button" class="secondary" data-close>${esc(closeLabel)}</button></div></div>`;
  doc.body.append(dialog);
  const closeFn = () => {
    dialog.close?.();
    dialog.remove?.();
  };
  const closeBtns = dialog.querySelectorAll?.('[data-close]');
  if (closeBtns && closeBtns.length) {
    closeBtns.forEach((btn) => {
      btn.onclick = closeFn;
    });
  } else {
    const single = dialog.querySelector?.('[data-close]');
    if (single) single.onclick = closeFn;
  }
  dialog.showModal?.();
  return dialog;
}

export function listRowHtml({
  icon = '▦',
  title = '',
  subtitle = '',
  extraHtml = '',
  badge = '',
  badgeClass = 'badge',
  actionHtml = '',
  warning = false,
} = {}) {
  return `<article class="sm-list-row${warning ? ' stock-warning' : ''}"><span class="avatar">${esc(icon)}</span><div class="sm-list-main"><b>${esc(title)}</b>${subtitle ? `<small>${esc(subtitle)}</small>` : ''}${extraHtml}</div>${actionHtml || (badge ? `<span class="${esc(badgeClass)}">${esc(badge)}</span>` : '')}</article>`;
}

export function manifestChecklistHtml({
  id = '',
  expectedCodes = [],
  scannedCodes = new Set(),
  scanInputAttrs = '',
  scanBtnAttrs = '',
  scanPlaceholder = 'اسکن بارکد کارتن/بسته',
  vehicleAttrs = '',
  loadBtnAttrs = '',
  extraButtonsHtml = '',
  statusAttrs = '',
  statusText = 'آماده',
} = {}) {
  const scannedSet = scannedCodes instanceof Set ? scannedCodes : new Set(scannedCodes || []);
  const rows = expectedCodes
    .map((code) => `<small class="sm-check-item">${scannedSet.has(code) ? '✓' : '○'} ${esc(code)}</small>`)
    .join('');
  return `<div class="sm-checklist" data-manifest-id="${esc(id)}"><div class="sm-check-items">${rows || '<small class="muted">بدون قلم مورد انتظار</small>'}</div>${scanInputAttrs ? `<input ${scanInputAttrs} data-scanner-input data-scan-verified="false" readonly inputmode="none" placeholder="${esc(scanPlaceholder)}">` : ''}${scanBtnAttrs ? `<button type="button" ${scanBtnAttrs}>ثبت اسکن</button>` : ''}${vehicleAttrs ? `<input ${vehicleAttrs} placeholder="شناسه خودرو">` : ''}${loadBtnAttrs ? `<button type="button" ${loadBtnAttrs}>تأیید بارگیری</button>` : ''}${extraButtonsHtml}<div class="statusbox" ${statusAttrs}>${esc(statusText)}</div></div>`;
}

export function taskCardListHtml(
  items = [],
  {
    actionsByStatus = {
      IN_PROGRESS: [['complete', 'تکمیل'], ['pause', 'توقف'], ['fail', 'شکست']],
      PAUSED: [['resume', 'ادامه']],
      FAILED: [['reopen', 'بازگشایی']],
    },
    formatDateTime = dtTehranFallback,
    compact = false,
    allowReassign = true,
    emptyText = 'کاری در صف نیست',
  } = {},
) {
  if (!items.length) return emptyStateHtml(emptyText);
  return `<div class="task-list">${items
    .map((t) => {
      const ops = (actionsByStatus[t.status] || []).filter(
        ([action]) => action !== 'complete' || !t.operationType,
      );
      const actionBtns =
        t.status === 'OPEN'
          ? `<button type="button" class="badge" data-task="${esc(t.id)}">شروع</button>`
          : ops
              .map(
                ([action, label]) =>
                  `<button type="button" class="badge" data-task-action="${esc(action)}" data-task-id="${esc(t.id)}">${esc(label)}</button>`,
              )
              .join('');
      const reassignBtn =
        !compact && allowReassign && t.status !== 'BLOCKED'
          ? `<button type="button" data-task-action="reassign" data-task-id="${esc(t.id)}">واگذاری</button>`
          : '';
      if (compact) {
        return listRowHtml({
          icon: '☷',
          title: t.code ? `${t.code} · ${t.title}` : t.title,
          subtitle: `${t.zone || '—'} · ${t.status}`,
          actionHtml: `${actionBtns}${reassignBtn}`,
        });
      }
      const pTier = Math.ceil((t.priority || 50) / 25);
      return `<article class="${t.overdue ? 'task-overdue ' : ''}${t.status === 'BLOCKED' ? 'task-blocked' : ''}"><span class="priority p${pTier}">${esc(t.priority || 50)}</span><div><b>${esc(t.code || '—')} · ${esc(t.title)}</b><small>${esc(t.zone)} · ${esc(formatDateTime(t.createdAt))}${t.dueAt ? ` · مهلت ${esc(formatDateTime(t.dueAt))}` : ''}${t.expectedDurationMinutes ? ` · ${t.expectedDurationMinutes} دقیقه` : ''}${t.overdue ? ' · عقب‌افتاده' : ''}${t.blockingException ? ` · مسدود با ${esc(t.blockingException.type)} (${esc(t.blockingException.severity)})` : ''}${t.operationType ? ` · تکمیل خودکار با ${esc(t.operationType)}` : ''}</small></div>${statusPillHtml(t.status)}<div class="task-actions">${actionBtns}${reassignBtn}</div></article>`;
    })
    .join('')}</div>`;
}

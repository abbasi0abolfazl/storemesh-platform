import { OfflineQueue } from './queue.js';
import { bindScannerInputs } from './scanner-capture.js';
import {
  inventoryHtml,
  tasksHtml,
  queueHtml,
  roleOptionsHtml,
  shipmentsHtml,
  consumablesHtml,
} from './view-html.js';
import { esc, ROLE_LABELS_FA, roleLabel, decodeJwtClaims } from './ui-core-format.js';
import { resolveApiBase, apiRequest, withSubmitLock, browserUuid } from './ui-core-http.js';
import { openPromptDialog, openFormDialog } from './ui-core-dialog.js';
import {
  translateOperationalError,
  extractActiveZoneCodes,
  validatePasswordChangeInput,
  validateBadgeLoginInput,
  performLogout,
  renderTouchOptionsHtml,
  findPriorityTaskForScan,
  preserveScanBasketState,
} from './ui-core-workflows.js';

const API = resolveApiBase();
const queue = new OfflineQueue();
const $ = (s) => document.querySelector(s);
const deviceId = localStorage.deviceId || (localStorage.deviceId = `PDA-${browserUuid()}`);
const fallbackZones = [
  'RECEIVING',
  'COLD_ROOM_DIRTY',
  'SORTING',
  'WASHING',
  'SLICING',
  'FREEZING',
  'COLD_ROOM_CLEAN',
  'DRY_WAREHOUSE',
  'PACKAGING',
  'SHIPPING',
  'QUARANTINE',
];

let token = sessionStorage.token || '';
let sessionId = sessionStorage.sessionId || '';
let stock = [];
let containers = [];
let tasks = [];
let recommendedTask = null;
let lastPdaScan = { code: '', verified: false };
let shipments = [];
let shipmentScans = [];
let shipmentItems = new Map();
let consumables = [];
let consumableExceptions = [];
let activeZones = [...fallbackZones];
let tab = 'scan';
let selectedRole = sessionStorage.selectedRole || '';

const scanner = bindScannerInputs(document);

async function request(path, { method = 'GET', body, key, signal } = {}) {
  return apiRequest({
    baseUrl: API,
    path,
    method,
    token,
    body: body ? JSON.stringify(body) : undefined,
    headers: key ? { 'Idempotency-Key': key } : {},
    signal,
  });
}

const claims = () => decodeJwtClaims(token);

function syncAuthUi() {
  const loggedIn = Boolean(token);
  $('#loginOpen')?.classList.toggle('hidden', loggedIn);
  $('#changePassword')?.classList.toggle('hidden', !loggedIn);
  $('#logout')?.classList.toggle('hidden', !loggedIn);
  const c = claims();
  $('#identity').textContent = loggedIn ? c.username || 'اپراتور' : 'اپراتور وارد نشده';
  $('#selectedRole').textContent = selectedRole ? 'نقش: ' + roleLabel(selectedRole) : 'نقش انتخاب نشده';
}

async function ensureSession() {
  if (!selectedRole) throw Error('ابتدا نقش عملیاتی را انتخاب کنید');
  if (!sessionId) {
    const operatorId = claims().sub;
    if (!operatorId) throw Error('هویت توکن معتبر نیست');
    sessionId = (
      await request('/api/sessions', {
        method: 'POST',
        body: { operatorId, deviceId, station: deviceId, selectedRole },
        key: browserUuid(),
      })
    ).id;
    sessionStorage.sessionId = sessionId;
  }
  return sessionId;
}

async function refresh() {
  syncAuthUi();
  if (!token || !navigator.onLine) return;
  const sid = sessionId || sessionStorage.sessionId || '';
  const taskUrl = sid ? `/api/tasks?eligible=me&sessionId=${encodeURIComponent(sid)}` : '/api/tasks';
  const [i, ctn, t, rec, s, ss, p, b, c, e, z] = await Promise.all([
    request('/api/inventory'),
    request('/api/containers').catch(() => ({ items: [] })),
    request(taskUrl),
    sid ? request(`/api/tasks/recommended?sessionId=${encodeURIComponent(sid)}`).catch(() => null) : Promise.resolve(null),
    request('/api/shipments'),
    request('/api/shipment-carton-scans'),
    request('/api/packages'),
    request('/api/fresh-shipping-boxes'),
    request('/api/consumables'),
    request('/api/exceptions?entityType=CONSUMABLE&type=CONSUMABLE_SHORTAGE'),
    request('/api/master-data/zones').catch(() => ({ items: [] })),
  ]);
  stock = i.items;
  containers = ctn.items || [];
  tasks = [...(t.available || []), ...(t.mine || []), ...(t.items || [])];
  recommendedTask = rec && typeof rec === 'object' ? rec.data ?? rec : null;
  shipments = s.items.filter((x) => x.kind !== 'INTERNAL_TRANSFER' && ['PICKING', 'READY'].includes(x.status));
  shipmentScans = ss.items;
  shipmentItems = new Map([...p.items, ...b.items].map((x) => [x.id, x]));
  consumables = c.items;
  consumableExceptions = e.items.filter(
    (x) => x.entityType === 'CONSUMABLE' && x.type === 'CONSUMABLE_SHORTAGE' && ['OPEN', 'ASSIGNED'].includes(x.status),
  );
  activeZones = extractActiveZoneCodes(z, fallbackZones);
  localStorage.inventory = JSON.stringify(i);
  render();
}

function screen() {
  const defaultZone = activeZones[0] || fallbackZones[0];
  if (tab === 'scan') {
    const preserved = preserveScanBasketState({
      containerCode: lastPdaScan.code,
      scanVerified: lastPdaScan.verified,
      lastScanCode: lastPdaScan.code,
    });
    return `<div class="screen"><section class="card scanner"><div class="scan-frame">⌗</div><p>بارکد Batch یا Container را اسکن کنید</p><input id="batch" data-scanner-input data-scan-verified="${preserved.scanVerified ? 'true' : 'false'}" value="${esc(preserved.basketCode, '')}" readonly inputmode="none" placeholder="برای اسکن لمس کنید" autocomplete="off"><button type="button" id="pdaScanBack" class="secondary ${preserved.lastScanCode ? '' : 'hidden'}">بازگشت کد سبد قبلی (${esc(preserved.lastScanCode, '')})</button></section><section class="card"><h2>انتقال سریع زون</h2><input id="zone" type="hidden" value="${esc(defaultZone)}"><button id="zonePicker" class="picker-trigger">زون مقصد: ${esc(defaultZone)}</button><button id="move" class="primary">ثبت انتقال</button><div id="status" class="statusbox">${preserved.basketCode ? `کد سبد ${esc(preserved.basketCode)} آماده انتقال است` : 'آماده اسکن'}</div></section></div>`;
  }
  if (tab === 'inventory')
    return `<div class="screen"><section class="card"><h2>موجودی همراه</h2><div class="list">${stock.length ? inventoryHtml(stock) : 'موجودی ذخیره‌شده خالی است'}</div></section></div>`;
  if (tab === 'tasks') {
    const actions = {
      IN_PROGRESS: [['complete', 'تکمیل'], ['pause', 'توقف'], ['fail', 'شکست']],
      PAUSED: [['resume', 'ادامه']],
      FAILED: [['reopen', 'بازگشایی']],
    };
    const recHtml = recommendedTask
      ? `<div class="statusbox">اولویت پیشنهادی: <b>${esc(recommendedTask.title)}</b> (اولویت ${esc(recommendedTask.priority)})</div>`
      : '';
    return `<div class="screen"><section class="card"><h2>شروع روند اولویت با اسکن</h2>${recHtml}<input id="priorityScanCode" data-scanner-input data-scan-verified="false" readonly inputmode="none" placeholder="QR سبد / بچ را اسکن کنید" autocomplete="off"><button type="button" id="startPriorityScan" class="primary">شروع کار اولویت‌دار با اسکن</button><div id="priorityScanStatus" class="statusbox">اسکنر را روی سبد یا بچ اولویت‌دار بگیرید</div></section><section class="card"><h2>وظایف من</h2><div class="list">${tasks.length ? tasksHtml(tasks, actions) : 'کاری در صف نیست'}</div></section></div>`;
  }
  if (tab === 'shipping')
    return `<div class="screen"><section class="card"><h2>اسکن و بارگیری محموله</h2><div class="list">${shipments.length ? shipmentsHtml(shipments, shipmentScans, shipmentItems) : 'محموله Picking یا Ready وجود ندارد'}</div></section></div>`;
  if (tab === 'consumables')
    return `<div class="screen"><section class="card"><h2>موجودی اقلام مصرفی</h2><p class="muted">نمایش فقط‌خواندنی موجودی و کسری‌های باز بسته‌بندی و صادرات تازه</p><div class="list">${consumables.length ? consumablesHtml(consumables, consumableExceptions) : 'قلم مصرفی ثبت نشده است'}</div></section></div>`;
  return `<div class="screen"><section class="card"><h2>صف عملیات آفلاین</h2><div class="list">${queue.list().length ? queueHtml(queue.list()) : 'صف خالی است'}</div><button id="sync" class="primary">همگام‌سازی اکنون</button><div id="status" class="statusbox">اتصال: ${navigator.onLine ? 'آنلاین' : 'آفلاین'}</div></section></div>`;
}

function render() {
  syncAuthUi();
  $('#network').textContent = navigator.onLine ? '● آنلاین' : '○ آفلاین';
  $('#pending').textContent = queue.list().length;
  $('#content').innerHTML = screen();
  document.querySelectorAll('nav button').forEach((x) => x.classList.toggle('active', x.dataset.tab === tab));
  bindScannerInputs($('#content'));
  bind();
}

function bind() {
  $('#move')?.addEventListener('click', (e) => withSubmitLock(e.currentTarget, move));
  $('#zonePicker')?.addEventListener('click', openZonePicker);
  $('#sync')?.addEventListener('click', (e) => withSubmitLock(e.currentTarget, sync));
  if (lastPdaScan.code && $('#batch')) {
    $('#batch').dataset.lastScanCode = lastPdaScan.code;
  }
  $('#batch')?.addEventListener('change', () => {
    const el = $('#batch');
    if (el && scanner.isVerified(el) && el.value.trim()) {
      lastPdaScan = { code: el.value.trim(), verified: true };
    }
  });
  $('#pdaScanBack')?.addEventListener('click', () => {
    const el = $('#batch');
    if (!el) return;
    if (!el.dataset.lastScanCode && lastPdaScan.code) el.dataset.lastScanCode = lastPdaScan.code;
    const res = scanner.restoreLastScan(el);
    if (res.restored && $('#status')) {
      lastPdaScan = { code: res.code, verified: true };
      $('#status').textContent = `کد سبد ${res.code} در اسکن بازیابی شد`;
    }
  });
  $('#startPriorityScan')?.addEventListener('click', () =>
    withSubmitLock($('#startPriorityScan'), async () => {
      const box = $('#priorityScanStatus');
      try {
        const input = $('#priorityScanCode');
        if (!scanner.isVerified(input) || !input?.value.trim()) {
          throw Error('اسکن سخت‌افزاری سبد یا بچ الزامی است');
        }
        const match = findPriorityTaskForScan({
          scanCode: input.value,
          tasks,
          containers,
          batches: stock,
          recommendedTask,
        });
        if (!match) throw Error('کار اولویت‌دار فعالی برای کد اسکن‌شده پیدا نشد');
        const sid = await ensureSession();
        if (match.task.status === 'OPEN') {
          await request(`/api/tasks/${match.task.id}/claim`, {
            method: 'POST',
            body: { sessionId: sid },
            key: browserUuid(),
          });
        }
        lastPdaScan = { code: input.value.trim(), verified: true };
        if (box) box.textContent = `کار اولویت‌دار «${match.task.title}» (${match.priorityTier}) شروع شد`;
        await refresh();
      } catch (err) {
        if (box) box.textContent = operationError(err);
      }
    }),
  );
  document.querySelectorAll('[data-task]').forEach((b) => {
    b.onclick = () =>
      withSubmitLock(b, async () => {
        await request('/api/tasks/' + b.dataset.task + '/claim', { method: 'POST', body: {}, key: browserUuid() });
        await refresh();
      });
  });
  document.querySelectorAll('[data-task-action]').forEach((b) => {
    b.onclick = () =>
      withSubmitLock(b, async () => {
        const action = b.dataset.taskAction;
        let reason;
        if (['pause', 'fail'].includes(action)) {
          const val = await openPromptDialog({
            title: action === 'pause' ? 'توقف وظیفه' : 'ثبت شکست وظیفه',
            label: 'علت را ثبت کنید',
            placeholder: 'ثبت توسط اپراتور',
          });
          if (val === null) return;
          reason = val || 'ثبت توسط اپراتور';
        }
        await request(`/api/tasks/${b.dataset.taskId}/${action}`, {
          method: 'POST',
          body: reason ? { reason } : {},
          key: browserUuid(),
        });
        await refresh();
      });
  });
  document.querySelectorAll('[data-scan-shipment]').forEach((b) => {
    b.onclick = () => withSubmitLock(b, () => scanShipment(b.dataset.scanShipment));
  });
  document.querySelectorAll('[data-ready-shipment]').forEach((b) => {
    b.onclick = () => withSubmitLock(b, () => advanceShipment(b.dataset.readyShipment, 'ready'));
  });
  document.querySelectorAll('[data-load-shipment]').forEach((b) => {
    b.onclick = () =>
      withSubmitLock(b, () =>
        advanceShipment(b.dataset.loadShipment, 'load', {
          vehicle: document.querySelector(`[data-vehicle="${b.dataset.loadShipment}"]`).value.trim(),
        }),
      );
  });
}

function operationError(error) {
  if (error?.code === 'CONSUMABLE_STOCK_INSUFFICIENT') {
    tab = 'consumables';
    render();
    return 'موجودی قلم مصرفی کافی نیست؛ جزئیات موجودی و کسری نمایش داده شد';
  }
  return translateOperationalError(error);
}

function shippingStatus(id, message) {
  const target = document.querySelector(`[data-shipping-status="${id}"]`);
  if (target) target.textContent = message;
}

async function scanShipment(id) {
  try {
    const input = document.querySelector(`[data-shipment-scan="${id}"]`);
    if (!scanner.isVerified(input)) throw Error('اسکن سخت‌افزاری کارتن یا جعبه الزامی است');
    await request(`/api/shipments/${id}/scans`, {
      method: 'POST',
      body: { sessionId: await ensureSession(), itemCode: input.value.trim() },
      key: browserUuid(),
    });
    await refresh();
  } catch (e) {
    shippingStatus(id, operationError(e));
  }
}

async function advanceShipment(id, action, body = {}) {
  try {
    await request(`/api/shipments/${id}/${action}`, { method: 'POST', body, key: browserUuid() });
    await refresh();
  } catch (e) {
    shippingStatus(id, operationError(e));
  }
}

function openZonePicker() {
  $('#pickerOptions').innerHTML = renderTouchOptionsHtml(activeZones, { dataAttr: 'zone' });
  $('#pickerOptions')
    .querySelectorAll('button')
    .forEach((b) => {
      b.onclick = () => {
        $('#zone').value = b.dataset.zone;
        $('#zonePicker').textContent = 'زون مقصد: ' + b.dataset.zone;
        $('#picker').close();
      };
    });
  $('#picker').showModal();
}

async function move() {
  try {
    if (!token) throw Error('ابتدا وارد شوید');
    const scan = $('#batch');
    if (!scanner.isVerified(scan)) throw Error('اسکن سخت‌افزاری بچ الزامی است');
    const code = scan.value.trim();
    const cached = stock.length ? stock : JSON.parse(localStorage.inventory || '{"items":[]}').items;
    const batch = cached.find((x) => x.code === code);
    if (!batch) throw Error('بچ پیدا نشد');
    queue.add({
      id: browserUuid(),
      path: '/api/movements',
      body: { batchId: batch.id, zone: $('#zone').value, sessionId: await ensureSession() },
    });
    render();
    await sync();
  } catch (e) {
    $('#status').textContent = translateOperationalError(e);
  }
}

async function sync() {
  if (!navigator.onLine) return;
  await queue.flush((op) => request(op.path, { method: 'POST', body: op.body, key: op.id }));
  render();
  await refresh();
}

function chooseRole() {
  const roles = (claims().roles ?? []).filter((x) => ROLE_LABELS_FA[x] || ['ADMIN', 'MANAGER', 'SUPERVISOR'].includes(x));
  $('#roleOptions').innerHTML = roleOptionsHtml(roles, ROLE_LABELS_FA);
  $('#roleOptions')
    .querySelectorAll('button')
    .forEach((b) => {
      b.onclick = async () => {
        selectedRole = b.dataset.role;
        sessionStorage.selectedRole = selectedRole;
        sessionId = '';
        sessionStorage.removeItem('sessionId');
        syncAuthUi();
        $('#roleDialog').close();
        await ensureSession();
        await refresh();
      };
    });
  $('#roleDialog').showModal();
}

document.querySelectorAll('nav button').forEach((b) => {
  b.onclick = () => {
    const batchInput = $('#batch');
    if (batchInput && scanner.isVerified(batchInput) && batchInput.value.trim()) {
      lastPdaScan = { code: batchInput.value.trim(), verified: true };
    }
    tab = b.dataset.tab;
    render();
  };
});

$('#loginOpen').onclick = () => $('#auth').showModal();
$('#logout')?.addEventListener('click', () =>
  performLogout({
    token,
    jti: claims().jti,
    request,
    onDone: () => {
      sessionStorage.clear();
      token = '';
      sessionId = '';
      selectedRole = '';
      syncAuthUi();
      render();
      $('#auth').showModal();
    },
  }),
);

$('#changePassword')?.addEventListener('click', async () => {
  const v = await openFormDialog({
    title: 'تغییر رمز عبور اپراتور',
    submitLabel: 'ذخیره رمز جدید',
    fields: [
      { name: 'currentPassword', label: 'رمز عبور فعلی', type: 'password', required: true },
      { name: 'newPassword', label: 'رمز عبور جدید (حداقل ۸ کاراکتر)', type: 'password', required: true },
      { name: 'confirmPassword', label: 'تکرار رمز عبور جدید', type: 'password', required: true },
    ],
    validate: (vals) => {
      try {
        validatePasswordChangeInput(vals);
        return null;
      } catch (err) {
        return err.message;
      }
    },
  });
  if (!v) return;
  try {
    const body = validatePasswordChangeInput(v);
    await request('/api/auth/password/change', { method: 'POST', body, key: browserUuid() });
    const statusBox = $('#status');
    if (statusBox) statusBox.textContent = 'رمز عبور با موفقیت تغییر یافت';
  } catch (e) {
    const statusBox = $('#status');
    if (statusBox) statusBox.textContent = translateOperationalError(e);
  }
});

document.querySelectorAll('[data-auth]').forEach((b) => {
  b.onclick = () => {
    document.querySelectorAll('[data-auth]').forEach((btn) => btn.classList.toggle('active', btn === b));
    $('#passwordAuth').classList.toggle('hidden', b.dataset.auth !== 'password');
    $('#badgeAuth').classList.toggle('hidden', b.dataset.auth !== 'badge');
  };
});

$('#login').onclick = () =>
  withSubmitLock($('#login'), async () => {
    try {
      const r = await request('/api/auth/login', {
        method: 'POST',
        body: { username: $('#username').value, password: $('#password').value, deviceId },
      });
      token = r.token;
      sessionStorage.token = token;
      syncAuthUi();
      $('#auth').close();
      chooseRole();
    } catch (e) {
      $('#authError').textContent = translateOperationalError(e);
    }
  });

$('#badgeLogin').onclick = () =>
  withSubmitLock($('#badgeLogin'), async () => {
    try {
      const payload = validateBadgeLoginInput({
        badgeCode: $('#badgeCode').value,
        pin: $('#badgePin').value,
        badgeVerified: scanner.isVerified($('#badgeCode')),
        deviceId,
      });
      const r = await request('/api/auth/login-badge', { method: 'POST', body: payload });
      token = r.token;
      sessionStorage.token = token;
      syncAuthUi();
      $('#auth').close();
      chooseRole();
    } catch (e) {
      $('#authError').textContent = translateOperationalError(e);
    }
  });

$('#pickerClose').onclick = () => $('#picker').close();
addEventListener('online', () => sync());
addEventListener('offline', render);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./service-worker.js');
render();
refresh().catch(() => {});

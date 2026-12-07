import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile } from 'node:fs/promises';

import {
  esc,
  faKg,
  dtTehran,
  decodeJwtClaims,
  ROLE_LABELS_FA,
  roleLabel,
} from '../format.js';
import { resolveApiBase, browserUuid, apiRequest, withSubmitLock } from '../http.js';
import { createNavigationHistory } from '../nav-history.js';
import { bindScannerInputs } from '../scanner-capture.js';
import { createTerminalShell } from '../terminal-shell.js';
import {
  scannerFieldHtml,
  movableItemsSelectHtml,
  weightMeasurementFieldHtml,
  alertsTableHtml,
  kpiCardsHtml,
  pageIntroHtml,
  liveServiceGridHtml,
  terminalDeviceStatusBar,
  zoneBarChartHtml,
  capacityMeterHtml,
  approvalFlowHtml,
  filterToolbarHtml,
  attestationBlockHtml,
  openLedgerDialog,
  listRowHtml,
  manifestChecklistHtml,
  taskCardListHtml,
} from '../widgets.js';
import {
  translateOperationalError,
  extractActiveZoneCodes,
  prepareQcSubmission,
  verifiedReprintScan,
  submitVerifiedReprint,
  SharedInternalTransferWorkflow,
  validatePasswordChangeInput,
  validateBadgeLoginInput,
  renderTouchOptionsHtml,
} from '../workflows.js';
import { activeScales, resolveSelectedScale, stageBadgeInfo, scaleSelectOptionsHtml, captureScaleMeasurement } from '../scale-selector.js';
import { buildFieldMarkup } from '../dialog.js';
import { filterSelectOptions, filterItemsByProduct, renderReferenceOptionsHtml } from '../entity-select.js';
import { renderExpectedGradeRowsHtml, sumExpectedWeightKg } from '../dynamic-rows.js';
import {
  exceptionalPolicyFromConfigs,
  roleCanExceptionalOverride,
  buildExceptionalOverridePayload,
  buildPostConfirmBasketEditPayload,
  normalizeReprintPayload,
} from '../operations.js';

const run = promisify(execFile);

test('format helpers preserve 3 decimal kg precision, Tehran timezone and safe escaping', () => {
  assert.equal(esc('<script>"&\''), '&lt;script&gt;&quot;&amp;&#39;');
  assert.equal(esc(null, '—'), '—');
  assert.equal(esc(null, ''), '');

  const zeroDot255 = faKg(0.255);
  assert.match(zeroDot255, /۲۵۵/);
  assert.equal(faKg(0), '۰');
  assert.equal(faKg(undefined), '۰');

  const tehran = dtTehran('2026-06-01T12:00:00.000Z');
  assert.notEqual(tehran, '—');
  assert.equal(dtTehran(null), '—');

  assert.equal(roleLabel('ADMIN'), ROLE_LABELS_FA.ADMIN);
  assert.equal(roleLabel('CUSTOM_UNKNOWN'), 'CUSTOM_UNKNOWN');

  const payload = Buffer.from(JSON.stringify({ sub: 'u1', roles: ['ADMIN'] })).toString('base64url');
  assert.deepEqual(decodeJwtClaims(`h.${payload}.s`), { sub: 'u1', roles: ['ADMIN'] });
  assert.deepEqual(decodeJwtClaims('invalid'), {});
});

test('http helpers resolve base URLs, generate fallback UUIDs, and attach idempotency keys', async () => {
  assert.equal(
    resolveApiBase({ localStore: {}, loc: { protocol: 'http:', hostname: '10.0.0.5', port: '8080' } }),
    'http://10.0.0.5:3000'
  );
  assert.equal(
    resolveApiBase({ localStore: {}, loc: { protocol: 'https:', hostname: 'site.local', port: '8443' } }),
    ''
  );
  assert.equal(
    resolveApiBase({ localStore: { api: 'https://custom.local:3001/' }, loc: {} }),
    'https://custom.local:3001'
  );

  const uuid = browserUuid({ getRandomValues: arr => arr.fill(0x55) });
  assert.match(uuid, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);

  const calls = [];
  const data = await apiRequest({
    baseUrl: 'http://example.local:3000',
    path: '/api/deliveries',
    method: 'POST',
    token: 'tok-1',
    key: 'idem-1',
    body: { supplierCode: 'SUP-1' },
    fetchImpl: async (url, init) => {
      calls.push({ url, init });
      return {
        ok: true,
        async json() {
          return { data: { id: 'del-1' } };
        },
      };
    },
  });
  assert.deepEqual(data, { id: 'del-1' });
  assert.equal(calls[0].url, 'http://example.local:3000/api/deliveries');
  assert.equal(calls[0].init.headers.Authorization, 'Bearer tok-1');
  assert.equal(calls[0].init.headers['Idempotency-Key'], 'idem-1');
});

test('navigation history supports Back traversal without losing per-screen drafts', () => {
  const nav = createNavigationHistory({ initialKey: 'dashboard' });
  assert.equal(nav.current(), 'dashboard');
  assert.equal(nav.canGoBack(), false);

  nav.saveDraft('receiving', { supplierCode: 'SUP-9', product: 'TEA' });
  nav.push('receiving');
  nav.push('inventory');
  assert.equal(nav.canGoBack(), true);
  assert.equal(nav.peekPrevious(), 'receiving');

  const prev = nav.back();
  assert.equal(prev, 'receiving');
  assert.deepEqual(nav.getDraft('receiving'), { supplierCode: 'SUP-9', product: 'TEA' });
  assert.equal(nav.back(), 'dashboard');
  assert.equal(nav.canGoBack(), false);
});

test('bindScannerInputs detaches previous keydown listeners on repeated bindings', () => {
  const listeners = new Map();
  const makeInput = () => ({
    readOnly: false,
    inputMode: '',
    value: '',
    dataset: {},
    addEventListener(type, fn) {
      listeners.set(type, fn);
    },
    dispatchEvent() {},
  });
  const rootListeners = [];
  const root = {
    querySelectorAll: () => [makeInput()],
    addEventListener(type, fn) {
      rootListeners.push({ type, fn, removed: false });
    },
    removeEventListener(type, fn) {
      for (const item of rootListeners) {
        if (item.type === type && item.fn === fn) item.removed = true;
      }
    },
  };

  bindScannerInputs(root);
  const second = bindScannerInputs(root);
  assert.equal(rootListeners[0].removed, true);
  assert.equal(rootListeners[1].removed, false);
  second.destroy();
  assert.equal(rootListeners[1].removed, true);
});

test('createTerminalShell manages single active module host, Back and Logout cleanly', () => {
  const classes = new Map();
  const makeEl = (id) => {
    const set = new Set();
    classes.set(id, set);
    return {
      id,
      removed: false,
      textContent: '',
      disabled: false,
      classList: {
        add: c => set.add(c),
        remove: c => set.delete(c),
        toggle: (c, force) => (force === undefined ? (set.has(c) ? set.delete(c) : set.add(c)) : (force ? set.add(c) : set.delete(c))),
        contains: c => set.has(c),
      },
      remove() {
        this.removed = true;
      },
    };
  };
  const roleScreen = makeEl('roleScreen');
  const workflow = makeEl('workflow');
  const devices = makeEl('devices');
  const moduleHost = makeEl('moduleHost');
  const footer = makeEl('footer');
  const backBtn = makeEl('backBtn');
  const moduleTitle = makeEl('moduleTitle');

  const mounted = [];
  let backCalls = 0;
  const fakeDoc = {
    querySelector: sel => ({
      '.devices': devices,
      '.workflow': workflow,
      'main': {
        insertBefore(node) {
          mounted.push(node);
        },
      },
      'footer': footer,
      '#terminalBack': backBtn,
      '#moduleBarTitle': moduleTitle,
      '#moduleScreen': mounted.find(x => !x.removed) || null,
    }[sel] || null),
    querySelectorAll: (sel) => {
      if (sel.includes('data-module-screen')) return mounted.filter((x) => !x.removed && x.dataset?.moduleScreen);
      if (sel.includes('main>section')) return [roleScreen, workflow];
      return [];
    },
    createElement: () => makeEl('dynamic'),
  };

  const shell = createTerminalShell({ doc: fakeDoc, onBack: () => { backCalls += 1; } });
  const firstHost = shell.openModule({ id: 'packagingScreen', title: 'بسته‌بندی' });
  assert.equal(roleScreen.classList.contains('hidden'), true);
  assert.equal(firstHost.dataset.moduleScreen, 'packagingScreen');

  const secondHost = shell.openModule({ id: 'qualityScreen', title: 'کنترل کیفیت' });
  assert.equal(firstHost.removed, true);
  assert.equal(secondHost.dataset.moduleScreen, 'qualityScreen');

  shell.triggerBack();
  assert.equal(backCalls, 1);
});

test('scale selector and stage badges resolve preferred scale and stage codes', () => {
  const devices = [
    { id: 'd1', code: 'SCALE-01', type: 'SCALE', status: 'ACTIVE', assignedStation: 'RECEIVING' },
    { id: 'd2', code: 'SCALE-02', type: 'SCALE', status: 'ACTIVE', assignedStation: 'RECEIVING' },
    { id: 'd3', code: 'SCALE-OLD', type: 'SCALE', status: 'RETIRED', assignedStation: 'RECEIVING' },
  ];
  assert.equal(activeScales(devices, 'RECEIVING').length, 2);
  assert.equal(resolveSelectedScale(devices, { preferredId: 'SCALE-02', station: 'RECEIVING' })?.code, 'SCALE-02');
  assert.equal(resolveSelectedScale(devices, { preferredId: 'SCALE-OLD', station: 'RECEIVING' })?.code, 'SCALE-01');
  assert.deepEqual(stageBadgeInfo({ stageCode: 'WS' }), { code: 'WS', label: 'شست‌وشو' });
  assert.deepEqual(stageBadgeInfo({ status: 'SORTED', zone: 'SORTING' }), { code: 'ST', label: 'سورت' });
});

test('synced ui-core copies in web and terminal match packages/ui-core', async () => {
  const { stdout } = await run('node', ['../../scripts/sync-ui-core.mjs', '--check'], {
    cwd: new URL('..', import.meta.url),
  });
  assert.match(stdout, /OK/);
  const webFormat = await readFile(new URL('../../../apps/web/ui-core-format.js', import.meta.url), 'utf8');
  const srcFormat = await readFile(new URL('../format.js', import.meta.url), 'utf8');
  assert.equal(webFormat, srcFormat);
});

test('dialog field markup escapes unsafe HTML and entity-select filter narrows matching items', () => {
  const selectHtml = buildFieldMarkup({
    name: 'supplier',
    label: '<تامین‌کننده>',
    type: 'select',
    value: 'S2',
    options: [
      { value: 'S1', label: 'باغ شمال' },
      { value: 'S2', label: 'باغ <جنوب>' },
    ],
  });
  assert.match(selectHtml, /&lt;تامین‌کننده&gt;/);
  assert.match(selectHtml, /value="S2" selected>باغ &lt;جنوب&gt;</);

  const filtered = filterSelectOptions(
    [
      { value: 'SUP-01', label: 'شالیزار گیلان' },
      { value: 'SUP-02', label: 'باغ لاهیجان' },
    ],
    'لاهیج',
  );
  assert.equal(filtered[0].matched, false);
  assert.equal(filtered[1].matched, true);
});

test('shared operations helpers build exceptional overrides, post-confirm edits, and policy checks', () => {
  const policy = exceptionalPolicyFromConfigs([
    {
      scope: 'EXCEPTIONAL_OVERRIDES',
      status: 'ACTIVE',
      values: {
        allowedRoles: ['MANAGER', 'SUPERVISOR', 'SORTING_OPERATOR'],
        requireTwoStepApproval: true,
        approvalRoles: ['ADMIN', 'MANAGER'],
        requireReason: false,
        raiseExceptionAlert: true,
        includeInAlertReport: false,
      },
    },
  ]);
  assert.equal(roleCanExceptionalOverride(policy, ['SORTING_OPERATOR']), true);
  assert.equal(roleCanExceptionalOverride(policy, ['VIEWER']), false);

  const payload = buildExceptionalOverridePayload({
    supplier: 'SUP-9',
    targetStatus: 'WASHED',
    targetZone: 'WASHING',
    destination: 'DRYING',
    reason: '',
  });
  assert.deepEqual(payload, {
    origin: { supplier: 'SUP-9' },
    route: { targetStatus: 'WASHED', targetZone: 'WASHING' },
    destination: 'DRYING',
    reason: '',
  });

  const editPayload = buildPostConfirmBasketEditPayload({
    item: { product: 'TEA', grade: 'A', size: 'L', weightKg: 10, containerId: 'c-1' },
    grade: 'B',
    weightKg: 12.5,
    reason: 'اصلاح',
    scaleId: 'sc-1',
  });
  assert.equal(editPayload.reweigh, true);
  assert.equal(editPayload.grade, 'B');

  assert.deepEqual(
    normalizeReprintPayload({ labelId: 'lb-1', reasonCode: 'printer_error', printerId: 'pr-1' }),
    { labelId: 'lb-1', reasonCode: 'PRINTER_ERROR', printerId: 'pr-1' },
  );
});

test('receiving ui-core modules: dynamic rows, dependent product filtering, measurement helper, and submit lock', async () => {
  assert.equal(sumExpectedWeightKg([{ grade: 'A', weightKg: 12.125 }, { grade: 'B', weightKg: 7.5 }]), 19.625);
  const rowsHtml = renderExpectedGradeRowsHtml(
    [
      { code: 'A', name: 'درجه یک', status: 'ACTIVE' },
      { code: 'OLD', name: 'قدیمی', status: 'INACTIVE' },
    ],
    [{ grade: 'A', weightKg: 5.5 }],
  );
  assert.match(rowsHtml, /value="A" selected>درجه یک</);
  assert.doesNotMatch(rowsHtml, /OLD/);

  const validForTea = filterItemsByProduct(
    [
      { code: 'G1', name: 'درجه ۱', status: 'ACTIVE', productCodes: ['TEA'] },
      { code: 'G2', name: 'درجه ۲', status: 'ACTIVE', productCodes: ['FRUIT'] },
      { code: 'G3', name: 'عمومی', status: 'ACTIVE', productCodes: [] },
    ],
    'TEA',
  );
  assert.deepEqual(validForTea.map((x) => x.code), ['G1', 'G3']);

  const refHtml = renderReferenceOptionsHtml(
    [{ code: 'P1', name: 'چای', productCodes: ['P1'], status: 'ACTIVE' }],
    { selected: 'P1', includeProductsAttr: true },
  );
  assert.match(refHtml, /data-products="P1" selected>چای</);

  const scaleOpts = scaleSelectOptionsHtml(
    [{ id: 's1', code: 'SCALE-01', type: 'SCALE', status: 'ACTIVE', assignedStation: 'RECEIVING' }],
    { station: 'RECEIVING', preferredId: 's1', useCodeAsValue: true },
  );
  assert.match(scaleOpts, /value="SCALE-01" selected>/);

  let posted = null;
  await captureScaleMeasurement({
    post: async (path, body) => {
      posted = { path, body };
      return { id: 'm-1' };
    },
    devices: [{ id: 's1', code: 'SCALE-01', type: 'SCALE', status: 'ACTIVE', assignedStation: 'RECEIVING' }],
    sessionId: 'sess-1',
    purpose: 'RECEIVING',
    rawReadingKg: 14.325,
    containerId: 'c-1',
    requireContainer: true,
    station: 'RECEIVING',
  });
  assert.equal(posted.path, '/api/measurements');
  assert.equal(posted.body.scaleId, 's1');
  assert.equal(posted.body.containerId, 'c-1');
  assert.equal(posted.body.requireContainer, true);

  const btn = { disabled: false, dataset: {} };
  await assert.rejects(
    withSubmitLock(btn, async () => {
      assert.equal(btn.disabled, true);
      assert.equal(btn.dataset.loading, 'true');
      throw Error('boom');
    }),
    /boom/,
  );
  assert.equal(btn.disabled, false);
  assert.equal(btn.dataset.loading, undefined);
});

test('widgets render opaque ledger dialog, alerts, KPIs, hardware bar, checklists, and list rows', async () => {
  const scan = scannerFieldHtml({ label: 'اسکن لیبل', validationType: 'label', multiline: true });
  assert.match(scan, /data-scanner-input/);
  assert.match(scan, /data-scan-type="label"/);
  assert.match(scan, /<textarea/);

  const movable = movableItemsSelectHtml({
    items: [{ id: 'c1', code: 'BSK-1', itemType: 'CONTAINER', zone: 'SORTING' }],
    selectedValue: 'CONTAINER:c1',
  });
  assert.match(movable, /value="CONTAINER:c1" selected/);

  const weight = weightMeasurementFieldHtml({ purpose: 'PACKAGING', scaleRequired: true });
  assert.match(weight, /data-measurement-purpose="PACKAGING"/);
  assert.match(weight, /data-scale-required="true"/);

  const alerts = alertsTableHtml([
    { type: 'SHORTAGE', entityId: 'd1', severity: 'CRITICAL', status: 'OPEN' },
  ]);
  assert.match(alerts, /SHORTAGE/);
  assert.match(alerts, /status bad/);

  assert.match(kpiCardsHtml([['تست', 5, '✓', 'green']], { compact: true }), /kpis compact/);
  assert.match(pageIntroHtml({ title: 'عنوان', chipText: '● آنلاین', chipTone: 'ok' }), /device-chip good/);
  assert.match(liveServiceGridHtml({ outboxDead: 2, onlineDevices: 1, totalDevices: 3 }), /Dead Letter Alert/);
  const hw = terminalDeviceStatusBar([{ type: 'SCALE', status: 'ACTIVE', presence: 'ONLINE' }]);
  assert.equal(hw.find((x) => x.key === 'scale').ok, true);
  assert.match(zoneBarChartHtml([{ zone: 'SORTING', weightKg: 12 }]), /SORTING/);
  assert.match(capacityMeterHtml({ used: 25, capacity: 100 }), /width:25\.0%/);
  assert.match(approvalFlowHtml(), /DRAFT/);
  assert.match(filterToolbarHtml({ exportAction: 'inventory' }), /data-export="inventory"/);
  assert.match(attestationBlockHtml({ roles: ['MANAGER'] }), /sm-attestation/);
  assert.match(listRowHtml({ title: 'S1', subtitle: 'Z1', badge: 'OK' }), /sm-list-row/);
  assert.match(
    manifestChecklistHtml({ expectedCodes: ['PKG-1', 'PKG-2'], scannedCodes: ['PKG-1'] }),
    /✓ PKG-1/,
  );
  assert.match(taskCardListHtml([{ id: 't1', title: 'Work', zone: 'Z1', status: 'OPEN' }], { compact: true }), /sm-list-row/);

  const dlg = {
    innerHTML: '',
    shown: false,
    removed: false,
    setAttribute() {},
    querySelectorAll: () => [{ onclick: null }],
    showModal() { this.shown = true; },
    close() {},
    remove() { this.removed = true; },
  };
  await openLedgerDialog({
    doc: { createElement: () => dlg, body: { append() {} } },
    title: 'دفتر <گردش>',
    sections: [{ title: 'تراکنش', headers: ['زمان', 'مقدار'], rows: ['<tr><td>1</td><td>2</td></tr>'] }],
  });
  assert.equal(dlg.shown, true);
  assert.match(dlg.innerHTML, /sm-modal-card sm-ledger-card/);
  assert.match(dlg.innerHTML, /data-close/);
});

test('workflows validate QC, reprint verification, badge PIN, transfers, errors, and zones', async () => {
  assert.equal(translateOperationalError({ code: 'SHIPMENT_VEHICLE_REQUIRED' }), 'شناسه خودرو الزامی است');
  assert.deepEqual(
    extractActiveZoneCodes({ items: [{ code: 'Z1', status: 'ACTIVE' }, { code: 'Z2', status: 'INACTIVE' }] }, ['FALLBACK']),
    ['Z1'],
  );
  assert.deepEqual(extractActiveZoneCodes({ items: [] }, ['FALLBACK']), ['FALLBACK']);

  const qc = prepareQcSubmission(
    { items: [{ code: 'C1', required: true }] },
    [{ itemCode: 'C1', value: 'fail' }],
    'APPROVED',
  );
  assert.equal(qc.responses[0].value, 'FAIL');
  assert.ok(qc.warning.length > 0);

  assert.throws(() => verifiedReprintScan('WRONG', 'LBL-1'), /مطابقت ندارد/);
  let sentUrl = '';
  await submitVerifiedReprint({
    jobId: 'j1',
    scannedValue: 'LBL-1',
    expectedIdentity: 'LBL-1',
    sessionId: 's1',
    reason: 'damaged',
    send: async (u) => { sentUrl = u; return { ok: true }; },
  });
  assert.equal(sentUrl, '/api/print-jobs/j1/retry');

  assert.throws(() => validatePasswordChangeInput({ currentPassword: '1', newPassword: 'short', confirmPassword: 'short' }), /۸ کاراکتر/);
  assert.deepEqual(validateBadgeLoginInput({ badgeCode: 'B1', pin: '123456', badgeVerified: true }), {
    badgeCode: 'B1',
    pin: '123456',
  });
  assert.match(renderTouchOptionsHtml(['COLD_ROOM'], { dataAttr: 'zone' }), /data-zone="COLD_ROOM"/);

  const flow = new SharedInternalTransferWorkflow({
    request: async () => ({ shipment: { id: 'sh-1' }, packages: [{ code: 'PK-1' }] }),
    getSessionId: async () => 'sess-1',
    scanner: { isVerified: () => true },
    nextKey: () => 'k-1',
  });
  await flow.fetch('sh-1');
  flow.scan({ value: 'PK-1' });
  assert.deepEqual(flow.expected(), ['PK-1']);
});

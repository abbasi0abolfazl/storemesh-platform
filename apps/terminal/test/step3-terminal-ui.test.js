import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { BrowserTerminalRuntime } from '../src/browser-runtime.js';

test('terminal runtime supports configurations, delivery fulfillment scorecard, and post-confirm edit API calls', async () => {
  const calls = [];
  const runtime = new BrowserTerminalRuntime({
    baseUrl: 'https://terminal.local:3000',
    localStore: {},
    sessionStore: { terminalToken: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJvcC0xIiwicm9sZXMiOlsiUkVDRUlWSU5HX09QRVJBVE9SIl19.sig' },
    fetchImpl: async (url, init = {}) => {
      calls.push({ url, method: init.method || 'GET', body: init.body ? JSON.parse(init.body) : null });
      if (url.endsWith('/api/sessions') && !init.method) {
        return { ok: true, json: async () => ({ items: [{ id: 'sess-1', operatorId: 'op-1', deviceId: runtime.deviceId, selectedRole: null, status: 'ACTIVE' }] }) };
      }
      if (url.endsWith('/api/measurements')) {
        return { ok: true, json: async () => ({ data: { id: 'meas-1', weightKg: 42 } }) };
      }
      if (url.includes('/post-confirm-edit')) {
        return { ok: true, json: async () => ({ data: { id: 'batch-1', grade: 'B', weightKg: 42 } }) };
      }
      if (url.includes('/fulfillment')) {
        return { ok: true, json: async () => ({ data: { supplierName: 'S1', receivedTotalKg: 42 } }) };
      }
      return { ok: true, json: async () => ({ items: [] }) };
    },
  });

  await runtime.configurations();
  await runtime.deliveryFulfillment('del-1');
  const updated = await runtime.editConfirmedReceivingBasket('batch-1', {
    product: 'STRAW',
    grade: 'B',
    size: 'L',
    weightKg: 42,
    reweigh: true,
    containerId: 'cont-1',
    reason: 'تصحیح وزن سبد',
  });
  assert.equal(updated.grade, 'B');
  assert.ok(calls.some((c) => c.url.endsWith('/api/deliveries/del-1/fulfillment')));
  const editCall = calls.find((c) => c.url.endsWith('/api/receiving/baskets/batch-1/post-confirm-edit'));
  assert.ok(editCall);
  assert.equal(editCall.body.measurementId, 'meas-1');
  assert.equal(editCall.body.reason, 'تصحیح وزن سبد');
});

test('terminal UI preserves total delivery weight, critical shortage alert banner, and per-basket post-confirm edit controls', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const ui = await readFile(new URL('../terminal-ui.js', import.meta.url), 'utf8');
  assert.ok(html.includes('id="completionShortageAlert"'));
  assert.ok(html.includes('id="completedBasketsList"'));
  assert.ok(html.includes('id="completedFulfillmentBox"'));
  assert.ok(ui.includes('data-post-edit-basket'));
  assert.ok(ui.includes('result.delivery.receivedTotalKg'));
  assert.ok(ui.includes('requirePostConfirmEditReason'));
});

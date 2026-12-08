import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const webAppSource = () => readFile(new URL('../app.js', import.meta.url), 'utf8');

test('web receiving exposes post-confirm editing up to sorting, manager policy forms, critical shortage alerts, and supplier fulfillment', async () => {
  const text = await webAppSource();
  assert.ok(text.includes("'reports/supplier-fulfillment'"), 'must fetch reports/supplier-fulfillment');
  assert.ok(text.includes('data-action="post-confirm-edit"'), 'must render post-confirm edit form');
  assert.ok(text.includes('/post-confirm-edit'), 'must submit post-confirm edit endpoint');
  assert.ok(text.includes('data-post-confirm-edit'), 'must offer per-basket post-confirm edit trigger');
  assert.ok(text.includes('CRITICAL_WEIGHT_SHORTAGE'), 'must display critical weight shortage alerts');
  assert.ok(text.includes('data-action="config-receiving-policy"'), 'must expose manager RECEIVING edit policy form');
  assert.ok(text.includes('data-action="config-yield-shortage"'), 'must expose manager critical shortage threshold form');
  assert.ok(text.includes('postConfirmEditAllowedRoles'), 'must configure postConfirmEditAllowedRoles');
  assert.ok(text.includes('requirePostConfirmEditReason'), 'must configure requirePostConfirmEditReason');
  assert.ok(text.includes('criticalShortageDropPercent'), 'must configure criticalShortageDropPercent');
  assert.ok(text.includes('blockOnCriticalShortage'), 'must configure blockOnCriticalShortage');
});

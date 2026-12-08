import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('terminal UI eliminates native prompt/confirm dialogs, enables SUPERVISOR, and wires searchable selects', async () => {
  const ui = await readFile(new URL('../terminal-ui.js', import.meta.url), 'utf8');
  const runtime = await readFile(new URL('../src/browser-runtime.js', import.meta.url), 'utf8');

  assert.equal(/\b(prompt|confirm|alert)\(/.test(ui), false);
  for (const token of [
    './src/ui-core-dialog.js',
    './src/ui-core-select.js',
    './src/ui-core-operations.js',
    'openPromptDialog',
    'openFormDialog',
    'enhanceAllEntitySelects',
    'SUPERVISOR',
    'data-terminal-exceptional-override',
    'buildPostConfirmBasketEditPayload',
    'buildExceptionalOverridePayload',
  ]) {
    assert.equal(ui.includes(token), true, `Missing terminal token: ${token}`);
  }
  assert.equal(runtime.includes('exceptionalOverrideBatch'), true);
});

test('terminal receiving wires dynamic rows, product-dependent picker filter, scale helper, and submit locks', async () => {
  const ui = await readFile(new URL('../terminal-ui.js', import.meta.url), 'utf8');
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');

  assert.equal(html.includes('id="expectedTotalBadge"'), true);
  for (const token of [
    './src/ui-core-rows.js',
    'renderExpectedGradeRowsHtml',
    'readExpectedGradeRows',
    'sumExpectedWeightKg',
    'bindDynamicRows',
    'filterItemsByProduct',
    'scaleSelectOptionsHtml',
    'withSubmitLock',
    'expectedTotalBadge',
  ]) {
    assert.equal(ui.includes(token), true, `Missing terminal receiving token: ${token}`);
  }
});

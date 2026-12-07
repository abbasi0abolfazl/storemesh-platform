import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('web app replaces all native prompt/confirm dialogs with ui-core modals and searchable entity selects', async () => {
  const source = await readFile(new URL('../app.js', import.meta.url), 'utf8');
  assert.equal(/\b(prompt|confirm|alert)\(/.test(source), false);
  for (const token of [
    './ui-core-dialog.js',
    './ui-core-select.js',
    './ui-core-operations.js',
    'openConfirmDialog',
    'openPromptDialog',
    'openFormDialog',
    'openNoticeDialog',
    'enhanceAllEntitySelects',
  ]) {
    assert.equal(source.includes(token), true, `Missing token: ${token}`);
  }
});

test('web app exposes Admin/Manager EXCEPTIONAL_OVERRIDES settings, modal override actions, and override report', async () => {
  const source = await readFile(new URL('../app.js', import.meta.url), 'utf8');
  for (const token of [
    'config-exceptional-overrides',
    'excAllowedRoles',
    'excApprovalRoles',
    'requireTwoStepApproval',
    'excRequireReason',
    'raiseExceptionAlert',
    'includeInAlertReport',
    'data-exceptional-override',
    '/exceptional-override',
    'reports/exceptional-overrides',
  ]) {
    assert.equal(source.includes(token), true, `Missing exceptional override UI token: ${token}`);
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

test('PDA integrates shared ui-core auth, logout, password change, live zones, widgets, and offline cache', async () => {
  const [html, app, viewHtml, sw] = await Promise.all(
    ['../index.html', '../app.js', '../view-html.js', '../service-worker.js'].map((p) =>
      readFile(new URL(p, import.meta.url), 'utf8'),
    ),
  );
  assert.match(html, /id="changePassword"/);
  assert.match(html, /id="logout"/);
  assert.match(app, /\/api\/master-data\/zones/);
  assert.match(app, /extractActiveZoneCodes/);
  assert.match(app, /performLogout/);
  assert.match(app, /validatePasswordChangeInput/);
  assert.match(app, /openPromptDialog/);
  assert.doesNotMatch(app, /\bprompt\s*\(/);
  assert.match(viewHtml, /listRowHtml/);
  assert.match(viewHtml, /manifestChecklistHtml/);
  assert.match(viewHtml, /taskCardListHtml/);
  assert.match(app, /findPriorityTaskForScan/);
  assert.match(app, /preserveScanBasketState/);
  assert.match(app, /id="priorityScanCode"/);
  assert.match(app, /id="startPriorityScan"/);
  assert.match(app, /id="pdaScanBack"/);
  assert.match(app, /\/api\/tasks\?eligible=me&sessionId=/);
  for (const mod of ['ui-core-format.js', 'ui-core-http.js', 'ui-core-dialog.js', 'ui-core-widgets.js', 'ui-core-workflows.js']) {
    assert.ok(sw.includes(mod), `service-worker missing ${mod}`);
  }
});

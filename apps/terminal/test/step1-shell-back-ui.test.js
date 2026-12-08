import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const readTerminal = (rel) => readFile(new URL(`../${rel}`, import.meta.url), 'utf8');

test('terminal shell exposes Back button, Logout button, and module bar in HTML', async () => {
  const html = await readTerminal('index.html');
  assert.match(html, /id="terminalBack"/);
  assert.match(html, /id="logout"/);
  assert.match(html, /id="moduleBarTitle"/);
  assert.match(html, /id="cancelOpenDelivery"/);
  assert.match(html, /id="resumeDelivery"/);
});

test('terminal main UI supports Back across role, delivery, weigh and complete while preserving open delivery', async () => {
  const ui = await readTerminal('terminal-ui.js');
  const workflows = await readTerminal('src/ui-core-workflows.js');
  assert.match(ui, /getTerminalShell/);
  assert.match(ui, /createNavigationHistory/);
  assert.match(ui, /handleBack/);
  assert.match(ui, /\/api\/deliveries\/\$\{delivery\.id\}\/cancel/);
  assert.match(ui, /performLogout/);
  assert.match(workflows, /\/api\/auth\/sessions\/\$\{encodeURIComponent\(sessionTokenId\)\}\/revoke/);
});

test('all 4 terminal tool modules mount cleanly through unified getTerminalShell launcher', async () => {
  for (const [file, id] of [
    ['packaging-ui.js', 'packagingScreen'],
    ['quality-ui.js', 'qualityScreen'],
    ['transfer-ui.js', 'transferScreen'],
    ['consumables-ui.js', 'consumablesScreen'],
  ]) {
    const src = await readTerminal(file);
    assert.match(src, /getTerminalShell/, `${file} must use shared terminal shell`);
    assert.match(src, new RegExp(`openModule\\(\\{[^}]*id:\\s*['"]${id}['"]`), `${file} must open through shell.openModule`);
    assert.doesNotMatch(src, /main>section,main>div\.terminal-grid/, `${file} must not duplicate manual section hiding`);
  }
});

test('terminal view-html delegates escaping and role localization to ui-core-format', async () => {
  const vh = await readTerminal('src/view-html.js');
  assert.match(vh, /ui-core-format\.js/);
  assert.match(vh, /\broleLabel\b/);
});

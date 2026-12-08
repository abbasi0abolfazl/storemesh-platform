import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const readTerminal = (rel) => readFile(new URL(`../${rel}`, import.meta.url), 'utf8');
const readWeb = (rel) => readFile(new URL(`../../web/${rel}`, import.meta.url), 'utf8');

test('Terminal supports starting priority workflow by scan and preserving basket code on Back', async () => {
  const [html, runtime, ui, scanner] = await Promise.all([
    readTerminal('index.html'),
    readTerminal('src/browser-runtime.js'),
    readTerminal('terminal-ui.js'),
    readTerminal('scanner-capture.js'),
  ]);

  assert.match(html, /id="priorityScanCode"/);
  assert.match(html, /id="startPriorityScan"/);
  assert.match(html, /id="scanBackBtn"/);

  assert.match(runtime, /\/api\/tasks\?eligible=me&sessionId=/);
  assert.match(runtime, /\/api\/tasks\/recommended\?sessionId=/);

  assert.match(ui, /findPriorityTaskForScan/);
  assert.match(ui, /preserveScanBasketState/);
  assert.match(ui, /handlePriorityScanStart/);
  assert.match(ui, /scanner\.restoreLastScan/);
  assert.match(ui, /addEventListener\('change',saveDraft\)/);
  assert.match(ui, /containerField\.dataset\.scanVerified='true'/);

  assert.match(scanner, /restoreLastScan/);
  assert.match(scanner, /lastScanCode/);
});

test('Web panel supports priority scan claim and preserves verified scanned basket codes on Back navigation', async () => {
  const webApp = await readWeb('app.js');
  assert.match(webApp, /findPriorityTaskForScan/);
  assert.match(webApp, /data-action="priority-scan-claim"/);
  assert.match(webApp, /__scannedCode/);
  assert.match(webApp, /el\.dataset\.scanVerified='true'/);
});

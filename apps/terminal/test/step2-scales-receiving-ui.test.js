import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const readTerminal = (rel) => readFile(new URL(`../${rel}`, import.meta.url), 'utf8');

test('terminal exposes active scale selector and binds containerId + requireContainer on measurements', async () => {
  const [html, runtime, ui] = await Promise.all([
    readTerminal('index.html'),
    readTerminal('src/browser-runtime.js'),
    readTerminal('terminal-ui.js'),
  ]);
  assert.match(html, /id="scaleSelect"/);
  assert.match(runtime, /containerId:\s*container\.id,\s*containerCode:\s*container\.code,\s*requireContainer:\s*true/);
  assert.match(ui, /ui-core-scale\.js/);
  assert.match(ui, /resolveSelectedScale/);
  assert.match(ui, /#scaleSelect/);
});

test('terminal delivery setup uses repeatable expected grade+weight rows instead of expected container count', async () => {
  const [html, ui] = await Promise.all([readTerminal('index.html'), readTerminal('terminal-ui.js')]);
  assert.match(html, /id="expectedGradeRows"/);
  assert.match(html, /id="addExpectedGradeRow"/);
  assert.match(ui, /expectedGradeWeights/);
  assert.doesNotMatch(html + ui, /تعداد ظرف مورد انتظار|تعداد ظروف در انتظار/);
});

test('terminal basket list shows fixed rootBatchCode, stageCode, Edit and Delete buttons without modal pattern', async () => {
  const [vh, ui] = await Promise.all([readTerminal('src/view-html.js'), readTerminal('terminal-ui.js')]);
  assert.match(vh, /data-edit-basket/);
  assert.match(vh, /data-delete-basket/);
  assert.match(vh, /stageBadgeInfo/);
  assert.match(vh, /rootBatchCode/);
  assert.match(ui, /updateReceivingBasket/);
  assert.match(ui, /cancelReceivingBasket/);
  assert.doesNotMatch(ui + vh, /مشاهده لیست و اصلاح/);
});

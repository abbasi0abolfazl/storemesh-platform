import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const readWeb = (rel) => readFile(new URL(`../${rel}`, import.meta.url), 'utf8');

test('web receiving requires scale selection, binds containerId on measurements, and uses repeatable expected grade+weight rows', async () => {
  const app = await readWeb('app.js');
  assert.match(app, /ui-core-scale\.js/);
  assert.match(app, /resolveSelectedScale/);
  assert.match(app, /name="scaleId"/);
  assert.match(app, /containerId:\s*container\.id,\s*requireContainer:\s*true/);
  assert.match(app, /data-expected-rows/);
  assert.match(app, /data-add-expected-row/);
  assert.match(app, /expectedGradeWeights/);
  assert.doesNotMatch(app, /تعداد ظرف مورد انتظار|تعداد ظروف در انتظار/);
});

test('web exposes inline Edit alongside Delete for open receiving baskets and sorting rows without modal list pattern', async () => {
  const app = await readWeb('app.js');
  assert.match(app, /data-edit-receiving/);
  assert.match(app, /\/api\/receiving\/baskets\/\$\{[^}]+\}\/update/);
  assert.match(app, /data-edit-sort-output/);
  assert.match(app, /data-edit-sort-input/);
  assert.doesNotMatch(app, /مشاهده لیست و اصلاح/);
});

test('web surfaces fixed rootBatchCode, stage codes, WASH clean-basket transfer, and per-grade fate breakdown', async () => {
  const app = await readWeb('app.js');
  assert.match(app, /stageBadgeInfo/);
  assert.match(app, /rootBatchCode/);
  assert.match(app, /cleanTargetContainerCode|اسکن QR سبد تمیز مقصد/);
  assert.match(app, /gradeFate/);
  assert.match(app, /سرنوشت گریدهای بچ/);
});

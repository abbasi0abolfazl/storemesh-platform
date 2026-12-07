import { BrowserTerminalRuntime } from './src/browser-runtime.js';
import { PackagingWorkflow } from './src/packaging.js';
import { bindScannerInputs } from './scanner-capture.js';
import { esc } from './src/view-html.js';
import { getTerminalShell } from './src/terminal-shell.js';
import { resolveApiBase, withSubmitLock } from './src/ui-core-http.js';
import { enhanceAllEntitySelects } from './src/ui-core-select.js';
import { translateOperationalError } from './src/ui-core-workflows.js';

const launch = document.createElement('button');
launch.id = 'packagingLaunch';
launch.textContent = 'بسته‌بندی';
document.querySelector('.devices').prepend(launch);

launch.onclick = async () => {
  const host = getTerminalShell({ doc: document }).openModule({
    id: 'packagingScreen',
    title: 'بسته‌بندی ترمینال',
    className: 'full-screen packaging-screen',
  });
  host.innerHTML =
    '<h1>بسته‌بندی ترمینال</h1><p>تمام وزن‌ها مستقیماً از ترازوی متصل و تمام شناسه‌ها از اسکنر فیزیکی دریافت می‌شوند.</p><div class="packaging-grid"><article><h2>۱. آماده‌سازی Batch</h2><label>اسکن Batch<input id="packagingBatch" data-scanner-input data-scan-verified="false" readonly inputmode="none"></label><button id="packagingPrepare">ثبت Measurement آماده‌سازی</button></article><article><h2>۲. ساخت UNIT</h2><select id="packagingType"></select><button id="packagingUnit">توزین و ساخت UNIT</button></article><article><h2>۳. مونتاژ Carton</h2><button id="packagingCarton">ایجاد Carton خالی</button><select id="packagingCartonId"></select><label>اسکن UNIT<input id="packagingUnitCode" data-scanner-input data-scan-verified="false" readonly inputmode="none"></label><button id="packagingScan">افزودن UNIT اسکن‌شده</button></article><article><h2>۴. تکرار چاپ ناموفق</h2><select id="packagingFailedJob"></select><label>اسکن لیبل موجود<input id="packagingLabel" data-scanner-input data-scan-verified="false" readonly inputmode="none"></label><input id="packagingRetryReason" placeholder="علت چاپ مجدد"><button id="packagingRetry">تکرار چاپ</button></article></div><p id="packagingMessage"></p>';

  const runtime = new BrowserTerminalRuntime({ baseUrl: resolveApiBase() });
  const scanner = bindScannerInputs(host);
  const flow = new PackagingWorkflow({ runtime, scanner, scale: globalThis.storemeshScaleController });
  const message = (x) => (host.querySelector('#packagingMessage').textContent = x);

  let jobs = [];
  const refresh = async () => {
    const [types, packages, printJobs] = await Promise.all([
      runtime.masterData('packageTypes'),
      runtime.request('/api/packages'),
      runtime.request('/api/print-jobs'),
    ]);
    jobs = (printJobs.items ?? []).filter((x) => x.status === 'FAILED' && x.entityType === 'PACKAGE');
    host.querySelector('#packagingType').innerHTML = types.map((x) => `<option value="${esc(x.code)}">${esc(x.name || x.code)}</option>`).join('');
    host.querySelector('#packagingCartonId').innerHTML = (packages.items ?? [])
      .filter((x) => x.level === 'CARTON' && ['DRAFT', 'PACKING'].includes(x.status))
      .map((x) => `<option value="${esc(x.id)}">${esc(x.code)}</option>`)
      .join('');
    host.querySelector('#packagingFailedJob').innerHTML = jobs
      .map((x) => `<option value="${esc(x.id)}">${esc(x.label)} · ${esc(x.lastError)}</option>`)
      .join('');
  };

  const run = async (btn, fn, ok) => withSubmitLock(btn, async () => {
    try {
      await fn();
      await refresh();
      message(ok);
    } catch (e) {
      message('خطا: ' + translateOperationalError(e));
    }
  });

  host.querySelector('#packagingPrepare').onclick = (e) => run(e.currentTarget, () => flow.prepareBatch(host.querySelector('#packagingBatch')), 'Batch با Measurement رسمی آماده شد');
  host.querySelector('#packagingUnit').onclick = (e) => run(e.currentTarget, () => flow.createUnit(host.querySelector('#packagingBatch'), host.querySelector('#packagingType').value), 'UNIT با Measurement رسمی ساخته شد');
  host.querySelector('#packagingCarton').onclick = (e) => run(e.currentTarget, () => flow.createCarton(), 'Carton خالی ساخته شد');
  host.querySelector('#packagingScan').onclick = (e) => run(e.currentTarget, () => flow.scanUnit(host.querySelector('#packagingCartonId').value, host.querySelector('#packagingUnitCode')), 'UNIT اسکن‌شده به Carton اضافه شد');
  host.querySelector('#packagingRetry').onclick = (e) =>
    run(e.currentTarget, () => flow.retryFailedLabel(jobs.find((x) => x.id === host.querySelector('#packagingFailedJob').value), host.querySelector('#packagingLabel'), host.querySelector('#packagingRetryReason').value), 'چاپ ناموفق با احراز لیبل دوباره در صف قرار گرفت');

  enhanceAllEntitySelects(host, { threshold: 6 });
  await refresh().catch((e) => message('خطا: ' + translateOperationalError(e)));
};

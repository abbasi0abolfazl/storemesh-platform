import { BrowserTerminalRuntime } from './src/browser-runtime.js';
import { QualityControlWorkflow } from './src/quality-control.js';
import { bindScannerInputs } from './scanner-capture.js';
import { esc } from './src/view-html.js';
import { getTerminalShell } from './src/terminal-shell.js';
import { resolveApiBase, withSubmitLock } from './src/ui-core-http.js';
import { translateOperationalError } from './src/ui-core-workflows.js';

const launch = document.createElement('button');
launch.id = 'qualityLaunch';
launch.textContent = 'کنترل کیفیت';
document.querySelector('.devices').prepend(launch);

launch.onclick = () => {
  const host = getTerminalShell({ doc: document }).openModule({
    id: 'qualityScreen',
    title: 'کنترل کیفیت ترمینال',
  });
  host.innerHTML =
    '<h1>کنترل کیفیت ترمینال</h1><label>اسکن سخت‌افزاری Batch یا Container<input id="qualityScan" data-scanner-input data-scan-verified="false" readonly inputmode="none"></label><button id="qualityResolve">دریافت پرونده QC</button><h2 id="qualityBatch">—</h2><select id="qualityChecklist"></select><div id="qualityItems"></div><select id="qualityResult"><option>APPROVED</option><option>REJECTED</option><option>QUARANTINED</option></select><input id="qualityNotes" placeholder="یادداشت بازرسی"><select id="qualityRole"></select><label><input id="qualityConfirmed" type="checkbox"> نتیجه را با نقش احرازشده امضا و تأیید می‌کنم</label><button id="qualitySubmit">ثبت بازرسی</button><hr><input id="qualityReleaseReason" placeholder="علت آزادسازی"><input id="qualityDestination" placeholder="زون مقصد (اختیاری)"><button id="qualityRelease">آزادسازی قرنطینه</button><p id="qualityMessage"></p>';

  const runtime = new BrowserTerminalRuntime({ baseUrl: resolveApiBase() });
  const scanner = bindScannerInputs(host);
  const flow = new QualityControlWorkflow({ runtime, scanner });
  const message = (x) => (host.querySelector('#qualityMessage').textContent = x);

  let lists = [];
  host.querySelector('#qualityRole').innerHTML = runtime.roles().map((x) => `<option>${esc(x)}</option>`).join('');

  const render = () => {
    const selected = lists.find((x) => x.id === host.querySelector('#qualityChecklist').value) ?? lists[0];
    host.querySelector('#qualityItems').innerHTML = (selected?.items ?? [])
      .map(
        (x) =>
          `<label>${esc(x.prompt)}${x.required === false ? '' : ' *'}<select data-qc-item="${esc(x.code)}"><option value="">انتخاب</option><option value="PASS">Pass</option><option value="FAIL">Fail</option><option value="NA">N/A</option></select></label>`
      )
      .join('');
  };

  host.querySelector('#qualityChecklist').onchange = render;

  host.querySelector('#qualityResolve').onclick = async () => {
    try {
      const batch = await flow.resolveScan(host.querySelector('#qualityScan'));
      lists = await flow.checklists();
      host.querySelector('#qualityBatch').textContent = `${batch.code} · ${batch.product} · ${batch.status}`;
      host.querySelector('#qualityChecklist').innerHTML = lists.map((x) => `<option value="${esc(x.id)}">${esc(x.name)} · ${esc(x.stage)}</option>`).join('');
      render();
      message('Batch از روی اسکن فیزیکی تعیین شد');
    } catch (e) {
      message('خطا: ' + e.message);
    }
  };

  host.querySelector('#qualitySubmit').onclick = (e) => withSubmitLock(e.currentTarget, async () => {
    try {
      if (!host.querySelector('#qualityConfirmed').checked) throw Error('تأیید و امضای صریح الزامی است');
      const checklist = lists.find((x) => x.id === host.querySelector('#qualityChecklist').value);
      const responses = [...host.querySelectorAll('[data-qc-item]')].map((x) => ({ itemCode: x.dataset.qcItem, value: x.value }));
      await flow.inspect({
        checklist,
        result: host.querySelector('#qualityResult').value,
        responses,
        notes: host.querySelector('#qualityNotes').value,
        signingRole: host.querySelector('#qualityRole').value,
      });
      message('بازرسی و attestation ثبت شد');
    } catch (err) {
      message('خطا: ' + translateOperationalError(err));
    }
  });

  host.querySelector('#qualityRelease').onclick = (e) => withSubmitLock(e.currentTarget, async () => {
    try {
      if (!host.querySelector('#qualityConfirmed').checked) throw Error('تأیید و امضای صریح الزامی است');
      await flow.release({
        reason: host.querySelector('#qualityReleaseReason').value,
        destinationZone: host.querySelector('#qualityDestination').value.trim() || undefined,
        signingRole: host.querySelector('#qualityRole').value,
      });
      message('آزادسازی با کنترل نقش سرور ثبت شد');
    } catch (err) {
      message('خطا: ' + translateOperationalError(err));
    }
  });
};

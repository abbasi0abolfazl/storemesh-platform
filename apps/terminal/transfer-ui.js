import { BrowserTerminalRuntime } from './src/browser-runtime.js';
import { InternalTransferWorkflow } from './src/internal-transfer.js';
import { bindScannerInputs } from './scanner-capture.js';
import { esc } from './src/view-html.js';
import { getTerminalShell } from './src/terminal-shell.js';
import { resolveApiBase, withSubmitLock } from './src/ui-core-http.js';
import { manifestChecklistHtml } from './src/ui-core-widgets.js';
import { translateOperationalError } from './src/ui-core-workflows.js';

const launch = document.createElement('button');
launch.id = 'transferLaunch';
launch.textContent = 'انتقال بین‌سایتی';
document.querySelector('.devices').prepend(launch);

launch.onclick = () => {
  const host = getTerminalShell({ doc: document }).openModule({
    id: 'transferScreen',
    title: 'ارسال / دریافت بین‌سایتی',
  });
  host.innerHTML =
    '<h1>ارسال / دریافت بین‌سایتی</h1><label>شناسه محموله<input id="transferId"></label><button id="transferFetch">دریافت مانیفست از سرور</button><div id="transferPackages"></div><label>اسکن بسته<input id="transferPackage" data-scanner-input data-scan-verified="false" readonly inputmode="none"></label><button id="transferScan">ثبت اسکن بسته</button><label>خودرو<input id="transferVehicle"></label><button id="transferLoad">بارگیری</button><button id="transferDispatch">ارسال</button><label>اسکن ظرف مقصد<input id="transferContainer" data-scanner-input data-scan-verified="false" readonly inputmode="none"></label><button id="transferReceive">دریافت مقصد</button><p id="transferMessage"></p>';

  const runtime = new BrowserTerminalRuntime({ baseUrl: resolveApiBase() });
  const scanner = bindScannerInputs(host);
  const role = runtime.roles().includes('SHIPPING_OPERATOR') ? 'SHIPPING_OPERATOR' : 'RECEIVING_OPERATOR';
  const flow = new InternalTransferWorkflow({ runtime, scanner, role });
  const message = (x) => (host.querySelector('#transferMessage').textContent = x);
  const render = () =>
    (host.querySelector('#transferPackages').innerHTML = manifestChecklistHtml({
      id: flow.detail?.shipment?.id || '',
      expectedCodes: (flow.detail?.packages ?? []).map((x) => `${x.code} (${x.status})`),
      scannedCodes: new Set((flow.detail?.packages ?? []).filter((x) => flow.scanned.has(x.code)).map((x) => `${x.code} (${x.status})`)),
      statusText: '',
    }));

  host.querySelector('#transferFetch').onclick = (e) => withSubmitLock(e.currentTarget, async () => {
    try {
      await flow.fetch(host.querySelector('#transferId').value);
      render();
      message('فهرست مورد انتظار دریافت شد');
    } catch (err) {
      message(translateOperationalError(err));
    }
  });
  host.querySelector('#transferScan').onclick = () => {
    try {
      flow.scan(host.querySelector('#transferPackage'));
      render();
      message('اسکن ثبت شد');
    } catch (e) {
      message(e.message);
    }
  };
  host.querySelector('#transferLoad').onclick = async () => {
    try {
      await flow.load(host.querySelector('#transferVehicle').value);
      message('بارگیری ثبت شد');
    } catch (e) {
      message(e.message);
    }
  };
  host.querySelector('#transferDispatch').onclick = async () => {
    try {
      await flow.dispatch();
      message('ارسال ثبت شد');
    } catch (e) {
      message(e.message);
    }
  };
  host.querySelector('#transferReceive').onclick = async () => {
    try {
      await flow.receive(host.querySelector('#transferContainer'));
      message('دریافت ثبت شد');
    } catch (e) {
      message(e.message);
    }
  };
};

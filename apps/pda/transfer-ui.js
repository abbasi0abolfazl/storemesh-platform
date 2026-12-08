import { bindScannerInputs } from './scanner-capture.js';
import { resolveApiBase, apiRequest, withSubmitLock, browserUuid } from './ui-core-http.js';
import { listRowHtml, manifestChecklistHtml } from './ui-core-widgets.js';
import { translateOperationalError } from './ui-core-workflows.js';
import { InternalTransferWorkflow } from './internal-transfer.js';

const API = resolveApiBase();
const $ = (s) => document.querySelector(s);

async function request(path, { method = 'GET', body, key } = {}) {
  return apiRequest({
    baseUrl: API,
    path,
    method,
    token: sessionStorage.token || '',
    body: body ? JSON.stringify(body) : undefined,
    headers: key ? { 'Idempotency-Key': key } : {},
  });
}

const session = async () => {
  const id = sessionStorage.sessionId;
  if (!id) throw Error('ابتدا نقش عملیاتی و نشست دستگاه را انتخاب کنید');
  return id;
};

const button = document.createElement('button');
button.dataset.tab = 'transfer';
button.innerHTML = '<i>⇄</i>انتقال';
document.querySelector('nav').insertBefore(button, document.querySelector('[data-tab="queue"]'));

button.onclick = () => {
  document.querySelectorAll('nav button').forEach((x) => x.classList.toggle('active', x === button));
  $('#content').innerHTML =
    '<div class="screen"><section class="card"><h2>انتقال بین‌سایتی</h2><label>شناسه محموله<input id="transferId" autocomplete="off"></label><button id="fetchTransfer" class="primary">دریافت مانیفست از سرور</button><div id="transferManifest" class="list"></div><label>اسکن بسته<input id="transferPackage" data-scanner-input data-scan-verified="false" readonly inputmode="none"></label><button id="scanTransferPackage">تأیید بسته اسکن‌شده</button><label>خودرو<input id="transferVehicle"></label><button id="loadTransfer">بارگیری</button><button id="dispatchTransfer">ارسال</button><label>اسکن ظرف ورودی<input id="transferContainer" data-scanner-input data-scan-verified="false" readonly inputmode="none"></label><button id="receiveTransfer">دریافت مقصد</button><div id="transferStatus" class="statusbox">شناسه محموله را وارد کنید</div></section></div>';

  const scanner = bindScannerInputs($('#content'));
  const workflow = new InternalTransferWorkflow({ request, session, scanner, key: browserUuid });
  const status = (value) => ($('#transferStatus').textContent = value);

  const render = () => {
    const pkgs = workflow.detail?.packages ?? [];
    $('#transferManifest').innerHTML = pkgs.length
      ? `${manifestChecklistHtml({
          id: workflow.detail?.shipment?.id || '',
          expectedCodes: pkgs.map((x) => x.code),
          scannedCodes: workflow.scanned,
          statusText: `${workflow.scanned.size}/${pkgs.length} اسکن شده`,
        })}${pkgs
          .map((x) =>
            listRowHtml({
              icon: workflow.scanned.has(x.code) ? '✓' : '○',
              title: x.code,
              subtitle: x.status,
              badge: workflow.scanned.has(x.code) ? '✓' : '○',
            }),
          )
          .join('')}`
      : '';
  };

  $('#fetchTransfer').onclick = (e) =>
    withSubmitLock(e.currentTarget, async () => {
      try {
        await workflow.fetch($('#transferId').value);
        render();
        status(`${workflow.expected().length} بسته مورد انتظار از سرور دریافت شد`);
      } catch (err) {
        status(translateOperationalError(err));
      }
    });

  $('#scanTransferPackage').onclick = () => {
    try {
      workflow.scan($('#transferPackage'));
      render();
      status('اسکن بسته ثبت شد');
    } catch (err) {
      status(translateOperationalError(err));
    }
  };

  $('#loadTransfer').onclick = (e) =>
    withSubmitLock(e.currentTarget, async () => {
      try {
        await workflow.load($('#transferVehicle').value);
        status('بارگیری ثبت شد؛ اکنون همه بسته‌ها را اسکن کنید');
      } catch (err) {
        status(translateOperationalError(err));
      }
    });

  $('#dispatchTransfer').onclick = (e) =>
    withSubmitLock(e.currentTarget, async () => {
      try {
        await workflow.dispatch();
        status('ارسال بین‌سایتی ثبت شد');
      } catch (err) {
        status(translateOperationalError(err));
      }
    });

  $('#receiveTransfer').onclick = (e) =>
    withSubmitLock(e.currentTarget, async () => {
      try {
        await workflow.receive($('#transferContainer'));
        status('دریافت مقصد ثبت شد');
      } catch (err) {
        status(translateOperationalError(err));
      }
    });
};

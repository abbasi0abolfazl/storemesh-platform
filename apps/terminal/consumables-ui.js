import { BrowserTerminalRuntime } from './src/browser-runtime.js';
import { ConsumablesWorkflow } from './src/consumables.js';
import { esc, dtTehran } from './src/ui-core-format.js';
import { getTerminalShell } from './src/terminal-shell.js';
import { resolveApiBase, withSubmitLock } from './src/ui-core-http.js';
import { translateOperationalError } from './src/ui-core-workflows.js';

const launch = document.createElement('button');
launch.id = 'consumablesLaunch';
launch.textContent = 'دریافت اقلام';
document.querySelector('.devices').prepend(launch);

launch.onclick = async () => {
  const host = getTerminalShell({ doc: document }).openModule({
    id: 'consumablesScreen',
    title: 'دریافت و شمارش اقلام مصرفی',
  });
  host.innerHTML =
    '<h1>دریافت و شمارش اقلام مصرفی</h1><p>ثبت خرید در همان ترمینال و نشست Receiving؛ مصرف تولید همچنان خودکار است.</p><select id="consumableId"></select><input id="consumableQuantity" type="number" min="0.001" step="0.001" placeholder="تعداد شمارش‌شده"><input id="consumableSource" placeholder="منبع خرید"><input id="consumableReceivedAt" type="datetime-local"><button id="consumableReceive">ثبت دریافت</button><div id="consumableCount"></div><div id="consumableHistory"></div><p id="consumableMessage"></p>';

  const runtime = new BrowserTerminalRuntime({ baseUrl: resolveApiBase() });
  const flow = new ConsumablesWorkflow({ runtime });
  const message = (x) => (host.querySelector('#consumableMessage').textContent = x);

  let items = [];
  const details = async () => {
    const item = items.find((x) => x.id === host.querySelector('#consumableId').value);
    if (!item) return;
    const history = await flow.history(item.id);
    host.querySelector('#consumableCount').innerHTML = `<h2>${esc(item.quantity)} ${esc(item.unit)} موجود</h2><small>حد سفارش: ${esc(item.reorderThreshold)}</small>`;
    host.querySelector('#consumableHistory').innerHTML = history.transactions
      .map((x) => `<p>${esc(x.type)} · ${esc(x.quantity)} · مانده ${esc(x.balance)} · ${esc(dtTehran(x.occurredAt || x.receivedAt))}</p>`)
      .join('');
  };

  const render = async () => {
    items = await flow.list();
    host.querySelector('#consumableId').innerHTML = items
      .filter((x) => x.status === 'ACTIVE')
      .map((x) => `<option value="${esc(x.id)}">${esc(x.code)} · ${esc(x.name)}</option>`)
      .join('');
    await details();
  };

  host.querySelector('#consumableId').onchange = () => details().catch((e) => message('خطا: ' + e.message));
  host.querySelector('#consumableReceive').onclick = (e) => withSubmitLock(e.currentTarget, async () => {
    try {
      await flow.receive(host.querySelector('#consumableId').value, {
        quantity: host.querySelector('#consumableQuantity').value,
        source: host.querySelector('#consumableSource').value,
        receivedAt: host.querySelector('#consumableReceivedAt').value,
      });
      await render();
      message('دریافت ثبت و شمارش به‌روزرسانی شد');
    } catch (err) {
      message('خطا: ' + translateOperationalError(err));
    }
  });

  await render().catch((e) => message('خطا: ' + e.message));
};

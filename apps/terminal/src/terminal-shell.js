const shellRegistry = new WeakMap();

export function createTerminalShell({ doc = globalThis.document, onBack = null } = {}) {
  let backHandler = typeof onBack === 'function' ? onBack : null;
  const getBackButton = () => doc.querySelector('#terminalBack');
  const getWorkflow = () => doc.querySelector('.workflow');
  const getModuleTitle = () => doc.querySelector('#moduleBarTitle');

  const clearModules = () => {
    doc.querySelectorAll?.('[data-module-screen]')?.forEach?.((el) => el.remove());
  };

  const setModuleBar = (title = '') => {
    const workflow = getWorkflow();
    const titleEl = getModuleTitle();
    if (workflow) workflow.classList.toggle('workflow--module', Boolean(title));
    if (titleEl) {
      titleEl.textContent = title || '';
      titleEl.classList.toggle('hidden', !title);
    }
  };

  const syncBackButton = ({ visible = false, disabled = false, label = '→ بازگشت' } = {}) => {
    const btn = getBackButton();
    if (!btn) return;
    btn.classList.toggle('hidden', !visible);
    btn.disabled = Boolean(disabled);
    btn.textContent = label;
  };

  const openModule = ({ id, title = '', className = 'full-screen' } = {}) => {
    clearModules();
    doc.querySelector(`#${id}`)?.remove?.();
    doc.querySelectorAll('main>section,main>div.terminal-grid').forEach((el) => {
      if (!el.classList?.contains?.('workflow')) el.classList.add('hidden');
    });
    const host = doc.createElement('section');
    host.id = id;
    host.className = className;
    if (!host.dataset) host.dataset = {};
    host.dataset.moduleScreen = id;
    host.setAttribute?.('data-module-screen', id);
    const main = doc.querySelector('main');
    const footer = doc.querySelector('footer');
    if (main && footer) main.insertBefore(host, footer);
    setModuleBar(title);
    syncBackButton({ visible: true, disabled: false });
    return host;
  };

  const closeModules = () => {
    clearModules();
    setModuleBar('');
  };

  const triggerBack = () => {
    if (typeof backHandler === 'function') return backHandler();
    return null;
  };

  const setBackHandler = (fn) => {
    if (typeof fn === 'function') backHandler = fn;
    const btn = getBackButton();
    if (btn) btn.onclick = () => triggerBack();
  };

  setBackHandler(backHandler);

  return {
    openModule,
    closeModules,
    setModuleBar,
    syncBackButton,
    triggerBack,
    setBackHandler,
  };
}

export function getTerminalShell({ doc = globalThis.document, onBack = null } = {}) {
  let existing = shellRegistry.get(doc);
  if (!existing) {
    existing = createTerminalShell({ doc, onBack });
    shellRegistry.set(doc, existing);
  } else if (typeof onBack === 'function') {
    existing.setBackHandler(onBack);
  }
  return existing;
}

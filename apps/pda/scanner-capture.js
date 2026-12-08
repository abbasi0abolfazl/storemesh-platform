const boundCleanups = new WeakMap();

export function createScannerCapture({ maxGapMs = 80, minLength = 3 } = {}) {
  let buffer = '', lastAt = 0, target = null;
  const arm = (input) => {
    target = input;
    buffer = '';
    lastAt = 0;
    if (input.dataset.scanVerified === 'true' && String(input.value || '').trim()) {
      input.dataset.lastScanCode = String(input.value).trim();
    }
    input.value = '';
    input.dataset.scanVerified = 'false';
  };
  const restoreLastScan = (input) => {
    const prev = String(input?.dataset?.lastScanCode || '').trim();
    if (!input || !prev) return { restored: false, code: '' };
    input.value = prev;
    input.dataset.scanVerified = 'true';
    input.dispatchEvent?.(new Event('change', { bubbles: true }));
    return { restored: true, code: prev };
  };
  const handle = (event) => {
    if (!target || !event.isTrusted) return false;
    const now = event.timeStamp || performance.now();
    if (event.key === 'Enter') {
      const accepted = buffer.length >= minLength;
      if (accepted) {
        target.value = buffer;
        target.dataset.scanVerified = 'true';
        target.dataset.lastScanCode = buffer;
        target.dispatchEvent(new Event('change', { bubbles: true }));
      }
      buffer = '';
      lastAt = 0;
      return accepted;
    }
    if (event.key.length !== 1) return false;
    if (lastAt && now - lastAt > maxGapMs) buffer = '';
    buffer += event.key;
    lastAt = now;
    return false;
  };
  return { arm, handle, restoreLastScan, isVerified: (input) => input?.dataset.scanVerified === 'true' };
}

export function bindScannerInputs(root = document) {
  const prevCleanup = boundCleanups.get(root);
  if (typeof prevCleanup === 'function') prevCleanup();

  const scanner = createScannerCapture();
  const inputCleanups = [];
  for (const input of root.querySelectorAll('[data-scanner-input]')) {
    input.readOnly = true;
    input.inputMode = 'none';
    const onArm = () => scanner.arm(input);
    input.addEventListener('pointerdown', onArm);
    input.addEventListener('focus', onArm);
    inputCleanups.push(() => {
      input.removeEventListener?.('pointerdown', onArm);
      input.removeEventListener?.('focus', onArm);
    });
  }
  root.addEventListener('keydown', scanner.handle, { capture: true });

  const destroy = () => {
    root.removeEventListener?.('keydown', scanner.handle, { capture: true });
    for (const fn of inputCleanups) fn();
    if (boundCleanups.get(root) === destroy) boundCleanups.delete(root);
  };
  boundCleanups.set(root, destroy);

  return { ...scanner, destroy };
}

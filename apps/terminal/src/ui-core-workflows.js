function esc(value, fallback = '') {
  const raw = value === null || value === undefined ? fallback : value;
  return String(raw).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);
}

export const SHIPPING_ERROR_MESSAGES = {
  PACKAGE_NOT_READY_TO_SHIP: 'کارتن آماده ارسال نیست',
  FRESH_SHIPPING_BOX_NOT_READY: 'جعبه Fresh آماده ارسال نیست',
  SHIPMENT_QC_APPROVAL_REQUIRED: 'QC قلم تأیید نشده است',
  BATCH_QC_REJECTED: 'آخرین نتیجه QC رد شده است',
  SHIPMENT_LABEL_NOT_PRINTED: 'لیبل معتبر چاپ نشده است',
  SHIPMENT_ITEM_LOCKED: 'قلم قفل است',
  SHIPMENT_BLOCKING_EXCEPTION: 'استثنای عملیاتی مانع ارسال است',
  SHIPMENT_SCAN_INCOMPLETE: 'همه اقلام مورد انتظار هنوز اسکن نشده‌اند',
  SHIPMENT_ITEM_UNEXPECTED: 'این قلم در محموله انتظار نمی‌رود',
  SHIPMENT_ITEM_DUPLICATE: 'این قلم قبلاً اسکن شده است',
  SHIPMENT_VEHICLE_REQUIRED: 'شناسه خودرو الزامی است',
  CONSUMABLE_STOCK_INSUFFICIENT: 'موجودی قلم مصرفی کافی نیست',
  SCAN_VERIFICATION_REQUIRED: 'اسکن سخت‌افزاری معتبر الزامی است',
};

export function translateOperationalError(error, customMap = {}) {
  const code = error?.code || error?.errorCode || '';
  if (code && customMap[code]) return customMap[code];
  if (code && SHIPPING_ERROR_MESSAGES[code]) return SHIPPING_ERROR_MESSAGES[code];
  return error?.message || code || 'خطای عملیاتی';
}

export function extractActiveZoneCodes(zonesResponse, fallbackZones = []) {
  const items = Array.isArray(zonesResponse)
    ? zonesResponse
    : zonesResponse?.items || zonesResponse?.data?.items || [];
  const active = items.filter((z) => z && z.status !== 'INACTIVE' && z.code).map((z) => String(z.code));
  return active.length ? active : [...fallbackZones];
}

export function prepareQcSubmission(checklist, answerEntries, result) {
  const answers = new Map(
    (answerEntries || []).map(({ itemCode, value }) => [
      itemCode,
      String(value ?? '').trim().toUpperCase(),
    ]),
  );
  const missing = (checklist?.items || []).filter((item) => item.required !== false && !answers.get(item.code));
  if (missing.length) throw Error('پاسخ همه آیتم‌های الزامی باید صریحاً ثبت شود');
  const responses = (checklist?.items || [])
    .filter((item) => answers.get(item.code))
    .map((item) => ({ itemCode: item.code, value: answers.get(item.code) }));
  const requiredFailure = (checklist?.items || []).some(
    (item) => item.required !== false && answers.get(item.code) === 'FAIL',
  );
  return {
    responses,
    warning:
      result === 'APPROVED' && requiredFailure
        ? 'نتیجه تأییدشده با پاسخ ناموفق الزامی سازگار نیست؛ سرور این ترکیب را رد خواهد کرد.'
        : '',
  };
}

export function verifiedReprintScan(scannedValue, expectedIdentity) {
  const scanned = String(scannedValue ?? '').trim();
  if (!scanned) throw new Error('ابتدا لیبل موجود را با اسکنر بخوانید');
  if (scanned !== String(expectedIdentity ?? '')) {
    throw new Error('کد اسکن‌شده با لیبل مورد انتظار مطابقت ندارد');
  }
  return scanned;
}

export async function submitVerifiedReprint({ jobId, scannedValue, expectedIdentity, sessionId, reason, send }) {
  const verifiedScan = verifiedReprintScan(scannedValue, expectedIdentity);
  const retryReason = String(reason ?? '').trim();
  if (!retryReason) throw new Error('علت چاپ مجدد را وارد کنید');
  return send(`/api/print-jobs/${jobId}/retry`, {
    method: 'POST',
    body: JSON.stringify({ verifiedScan, sessionId, reason: retryReason }),
  });
}

export class SharedInternalTransferWorkflow {
  constructor({ request, getSessionId, scanner, nextKey = () => crypto.randomUUID?.() } = {}) {
    this.request = request;
    this.getSessionId = getSessionId;
    this.scanner = scanner;
    this.nextKey = nextKey;
    this.detail = null;
    this.scanned = new Set();
  }

  async fetch(shipmentId) {
    if (!shipmentId?.trim()) throw Error('شناسه محموله الزامی است');
    this.detail = await this.request(`/api/internal-shipments/${encodeURIComponent(shipmentId.trim())}`);
    this.scanned.clear();
    return this.detail;
  }

  expected() {
    return (this.detail?.packages ?? []).map((x) => x.code);
  }

  scan(field) {
    if (!this.scanner.isVerified(field)) throw Error('اسکن سخت‌افزاری بسته الزامی است');
    const code = field.value.trim();
    if (!this.expected().includes(code)) throw Error('بسته اسکن‌شده در مانیفست نیست');
    if (this.scanned.has(code)) throw Error('این بسته قبلاً اسکن شده است');
    this.scanned.add(code);
    return code;
  }

  assertComplete() {
    const expected = this.expected();
    if (!expected.length || expected.some((code) => !this.scanned.has(code)) || this.scanned.size !== expected.length) {
      throw Error('همه بسته‌های مورد انتظار باید اسکن شوند');
    }
  }

  async load(vehicle) {
    if (!vehicle?.trim()) throw Error('اطلاعات خودرو الزامی است');
    return this.request(`/api/internal-shipments/${this.detail.shipment.id}/load`, {
      method: 'POST',
      key: this.nextKey(),
      body: { sessionId: await this.getSessionId(), vehicle: vehicle.trim() },
    });
  }

  async dispatch() {
    this.assertComplete();
    return this.request(`/api/internal-shipments/${this.detail.shipment.id}/dispatch`, {
      method: 'POST',
      key: this.nextKey(),
      body: { sessionId: await this.getSessionId(), scannedPackageCodes: [...this.scanned] },
    });
  }

  async receive(containerField) {
    this.assertComplete();
    if (!this.detail?.manifest) throw Error('مانیفست امضاشده هنوز آماده نیست');
    if (!this.scanner.isVerified(containerField)) throw Error('اسکن سخت‌افزاری ظرف ورودی الزامی است');
    const containers = await this.request('/api/containers');
    const container = (containers.items || []).find((x) => x.code === containerField.value.trim());
    if (!container) throw Error('ظرف اسکن‌شده معتبر نیست');
    return this.request('/api/internal-transfers/receive', {
      method: 'POST',
      key: this.nextKey(),
      body: {
        sessionId: await this.getSessionId(),
        containerId: container.id,
        manifest: this.detail.manifest,
        scannedPackageCodes: [...this.scanned],
      },
    });
  }
}

export function validatePasswordChangeInput({ currentPassword, newPassword, confirmPassword } = {}) {
  if (!String(currentPassword || '')) throw Error('رمز عبور فعلی الزامی است');
  if (String(newPassword || '').length < 8) throw Error('رمز عبور جدید باید حداقل ۸ کاراکتر باشد');
  if (newPassword !== confirmPassword) throw Error('تکرار رمز عبور جدید مطابقت ندارد');
  return { currentPassword, newPassword };
}

export function validateBadgeLoginInput({ badgeCode, pin, badgeVerified = true, deviceId } = {}) {
  if (!badgeVerified || !String(badgeCode || '').trim()) throw Error('اسکن سخت‌افزاری کارت پرسنلی الزامی است');
  const cleanPin = String(pin || '').trim();
  if (!/^\d{6}$/.test(cleanPin)) throw Error('PIN شش‌رقمی الزامی است');
  return { badgeCode: String(badgeCode).trim(), pin: cleanPin, ...(deviceId ? { deviceId } : {}) };
}

export function renderTouchOptionsHtml(options = [], { dataAttr = 'option', labelFn = (x) => x, valueFn = (x) => x } = {}) {
  return (options || [])
    .map((item) => `<button type="button" data-${esc(dataAttr)}="${esc(valueFn(item))}">${esc(labelFn(item))}</button>`)
    .join('');
}

export function openTouchPicker({
  doc = globalThis.document,
  title = 'انتخاب سریع',
  options = [],
  valueFn = (x) => x,
  labelFn = (x) => x,
  onSelect,
} = {}) {
  let dialog = doc.getElementById?.('smTouchPicker');
  if (!dialog) {
    dialog = doc.createElement('dialog');
    dialog.id = 'smTouchPicker';
    dialog.className = 'sm-modal picker-modal';
    dialog.setAttribute?.('dir', 'rtl');
    doc.body?.appendChild?.(dialog);
  }
  dialog.innerHTML = `<div class="sm-modal-card picker-card"><div class="sm-modal-head"><h3>${esc(title)}</h3><button type="button" class="ghost sm-modal-close" data-picker-close>✕</button></div><div class="touch-options">${renderTouchOptionsHtml(options, { dataAttr: 'pick-value', valueFn, labelFn })}</div></div>`;
  dialog.querySelector('[data-picker-close]')?.addEventListener('click', () => dialog.close?.());
  dialog.querySelectorAll('[data-pick-value]')?.forEach?.((btn) => {
    btn.addEventListener('click', () => {
      dialog.close?.();
      onSelect?.(btn.dataset.pickValue);
    });
  });
  dialog.showModal?.();
  return dialog;
}

export async function performLogout({ token, jti, request, onDone } = {}) {
  const sessionTokenId = jti;
  if (token && sessionTokenId && typeof request === 'function') {
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 2500) : null;
    try {
      await request(`/api/auth/sessions/${encodeURIComponent(sessionTokenId)}/revoke`, {
        method: 'POST',
        signal: controller?.signal,
      });
    } catch {
      // Clear local session state even if network is unavailable during logout.
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  onDone?.();
}

export function bindDualAuthDialog({
  dialog,
  tabSelector = '[data-auth]',
  passwordPane,
  badgePane,
  scanner,
  badgeField,
  pinField,
  usernameField,
  passwordField,
  errorBox,
  loginButton,
  badgeButton,
  deviceId = '',
  request,
  onAuthenticated,
} = {}) {
  if (!dialog) return null;
  const tabs = [...(dialog.querySelectorAll?.(tabSelector) || [])];
  tabs.forEach((btn) => {
    btn.onclick = () => {
      const mode = btn.dataset.auth;
      tabs.forEach((t) => t.classList?.toggle('active', t === btn));
      passwordPane?.classList?.toggle('hidden', mode !== 'password');
      badgePane?.classList?.toggle('hidden', mode !== 'badge');
    };
  });
  if (loginButton) {
    loginButton.onclick = async () => {
      try {
        if (errorBox) errorBox.textContent = '';
        const res = await request('/api/auth/login', {
          method: 'POST',
          body: { username: usernameField?.value, password: passwordField?.value, ...(deviceId ? { deviceId } : {}) },
        });
        await onAuthenticated?.(res);
      } catch (e) {
        if (errorBox) errorBox.textContent = translateOperationalError(e);
      }
    };
  }
  if (badgeButton) {
    badgeButton.onclick = async () => {
      try {
        if (errorBox) errorBox.textContent = '';
        const payload = validateBadgeLoginInput({
          badgeCode: badgeField?.value,
          pin: pinField?.value,
          badgeVerified: scanner?.isVerified ? scanner.isVerified(badgeField) : true,
          deviceId,
        });
        const res = await request('/api/auth/login-badge', { method: 'POST', body: payload });
        await onAuthenticated?.(res);
      } catch (e) {
        if (errorBox) errorBox.textContent = translateOperationalError(e);
      }
    };
  }
  return { dialog };
}

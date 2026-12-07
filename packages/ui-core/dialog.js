const escapeHtml = (value, fallback = '') => {
  const raw = value === null || value === undefined ? fallback : value;
  return String(raw).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);
};
const esc = escapeHtml;

function attachInlineSelectFilter(selectEl, { placeholder = 'جستجو در فهرست...', threshold = 5, doc = globalThis.document } = {}) {
  if (!selectEl || !doc?.createElement || selectEl.dataset?.searchableEnhanced === 'true') return null;
  if (selectEl.dataset?.searchableSelect !== 'true' && (selectEl.options?.length ?? 0) < threshold) return null;
  selectEl.dataset.searchableEnhanced = 'true';
  const input = doc.createElement('input');
  input.type = 'search';
  input.className = 'sm-select-search';
  input.placeholder = placeholder;
  input.setAttribute('aria-label', placeholder);
  selectEl.parentNode?.insertBefore?.(input, selectEl);
  const onInput = () => {
    const q = String(input.value ?? '').trim().toLowerCase();
    for (const opt of [...(selectEl.options || [])]) {
      const hay = `${opt.value ?? ''} ${opt.label ?? opt.textContent ?? ''}`.toLowerCase();
      const matched = !q || hay.includes(q);
      opt.hidden = !matched;
      opt.disabled = !matched && opt.value !== selectEl.value;
    }
  };
  input.addEventListener('input', onInput);
  return { destroy: () => { input.removeEventListener?.('input', onInput); input.remove?.(); if (selectEl.dataset) delete selectEl.dataset.searchableEnhanced; } };
}

function ensureDialogHost(doc, id = 'smCoreDialog') {
  let dialog = doc.getElementById(id);
  if (!dialog) {
    dialog = doc.createElement('dialog');
    dialog.id = id;
    dialog.className = 'sm-modal';
    dialog.setAttribute('dir', 'rtl');
    doc.body?.appendChild?.(dialog);
  }
  return dialog;
}

function showDialogNode(dialog) {
  if (typeof dialog.showModal === 'function') {
    if (!dialog.open) dialog.showModal();
  } else {
    dialog.open = true;
    dialog.setAttribute?.('open', '');
  }
}

function closeDialogNode(dialog) {
  if (typeof dialog.close === 'function') {
    if (dialog.open) dialog.close();
  } else {
    dialog.open = false;
    dialog.removeAttribute?.('open');
  }
}

export function buildFieldMarkup(field) {
  const name = esc(field.name);
  const label = esc(field.label ?? field.name);
  const req = field.required ? ' required' : '';
  const val = field.value ?? '';

  if (field.type === 'select') {
    const options = (field.options || [])
      .map((opt) => {
        const optVal = typeof opt === 'object' ? opt.value : opt;
        const optLabel = typeof opt === 'object' ? (opt.label ?? opt.value) : opt;
        const selected = String(optVal) === String(val) ? ' selected' : '';
        return `<option value="${esc(optVal)}"${selected}>${esc(optLabel)}</option>`;
      })
      .join('');
    return `<label class="sm-modal-field"><span>${label}</span><select name="${name}"${field.searchable !== false ? ' data-searchable-select="true"' : ''}${req}>${options}</select></label>`;
  }

  if (field.type === 'textarea') {
    return `<label class="sm-modal-field"><span>${label}</span><textarea name="${name}" rows="${Number(field.rows || 3)}" placeholder="${esc(field.placeholder || '')}"${req}>${esc(val)}</textarea></label>`;
  }

  if (field.type === 'checkbox') {
    return `<label class="sm-modal-check"><input type="checkbox" name="${name}"${val ? ' checked' : ''}><span>${label}</span></label>`;
  }

  const typeAttr = esc(field.type || 'text');
  const stepAttr = field.type === 'number' && field.step !== undefined ? ` step="${esc(field.step)}"` : (field.type === 'number' ? ' step="any"' : '');
  const minAttr = field.min !== undefined ? ` min="${esc(field.min)}"` : '';
  const maxAttr = field.max !== undefined ? ` max="${esc(field.max)}"` : '';
  const minLenAttr = field.minlength !== undefined ? ` minlength="${esc(field.minlength)}"` : '';
  return `<label class="sm-modal-field"><span>${label}</span><input type="${typeAttr}" name="${name}" value="${esc(val)}" placeholder="${esc(field.placeholder || '')}"${stepAttr}${minAttr}${maxAttr}${minLenAttr}${req}></label>`;
}

export function openFormDialog({
  title = 'تکمیل اطلاعات',
  message = '',
  fields = [],
  confirmLabel = 'ثبت',
  cancelLabel = 'انصراف',
  tone = 'primary',
  validate = null,
  doc = globalThis.document,
} = {}) {
  const dialog = ensureDialogHost(doc);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      closeDialogNode(dialog);
      dialog.innerHTML = '';
      resolve(result);
    };

    const btnClass = tone === 'danger' ? 'danger' : 'primary';
    dialog.innerHTML = `
      <form class="sm-modal-card" method="dialog" novalidate>
        <div class="sm-modal-head">
          <h3>${esc(title)}</h3>
          <button type="button" class="ghost sm-modal-close" data-dialog-cancel aria-label="${esc(cancelLabel)}">✕</button>
        </div>
        ${message ? `<p class="sm-modal-msg">${esc(message)}</p>` : ''}
        <div class="sm-modal-body">${fields.map(buildFieldMarkup).join('')}</div>
        <p class="form-error sm-modal-error" role="alert"></p>
        <div class="actions sm-modal-actions">
          <button type="submit" class="${btnClass}">${esc(confirmLabel)}</button>
          <button type="button" class="secondary" data-dialog-cancel>${esc(cancelLabel)}</button>
        </div>
      </form>`;

    const form = dialog.querySelector('form');
    const errorEl = dialog.querySelector('.sm-modal-error');
    const selectCleanups = [];
    dialog.querySelectorAll('select[data-searchable-select]')?.forEach?.((sel) => {
      const handle = attachInlineSelectFilter(sel, { threshold: 5, doc });
      if (handle?.destroy) selectCleanups.push(handle.destroy);
    });

    const cleanup = () => {
      for (const fn of selectCleanups) fn();
    };

    dialog.querySelectorAll('[data-dialog-cancel]')?.forEach?.((btn) => {
      btn.addEventListener('click', () => {
        cleanup();
        finish(null);
      });
    });

    dialog.oncancel = (e) => {
      e?.preventDefault?.();
      cleanup();
      finish(null);
    };

    form.onsubmit = (e) => {
      e?.preventDefault?.();
      const values = {};
      for (const field of fields) {
        const el = form.elements?.[field.name];
        if (!el) continue;
        if (field.type === 'checkbox') {
          values[field.name] = Boolean(el.checked);
        } else {
          const raw = el.value ?? '';
          if (field.required && !String(raw).trim()) {
            if (errorEl) errorEl.textContent = `تکمیل فیلد «${field.label || field.name}» الزامی است`;
            el.focus?.();
            return;
          }
          if (field.type === 'number' && String(raw).trim() !== '') {
            const num = Number(raw);
            if (!Number.isFinite(num) || (field.min !== undefined && num < field.min) || (field.max !== undefined && num > field.max)) {
              if (errorEl) errorEl.textContent = `مقدار عددی فیلد «${field.label || field.name}» معتبر نیست`;
              el.focus?.();
              return;
            }
            values[field.name] = num;
          } else {
            values[field.name] = field.trim === false ? raw : String(raw).trim();
          }
        }
      }
      if (typeof validate === 'function') {
        const customError = validate(values);
        if (customError) {
          if (errorEl) errorEl.textContent = customError;
          return;
        }
      }
      cleanup();
      finish(values);
    };

    showDialogNode(dialog);
    const firstInput = form.querySelector('input:not([type="checkbox"]), select, textarea, button[type="submit"]');
    firstInput?.focus?.();
  });
}

export async function openConfirmDialog({
  title = 'تأیید عملیات',
  message = '',
  confirmLabel = 'تأیید',
  cancelLabel = 'انصراف',
  tone = 'primary',
  doc = globalThis.document,
} = {}) {
  const result = await openFormDialog({
    title,
    message,
    fields: [],
    confirmLabel,
    cancelLabel,
    tone,
    doc,
  });
  return result !== null;
}

export async function openPromptDialog({
  title = 'ورود اطلاعات',
  message = '',
  label = 'مقدار',
  value = '',
  placeholder = '',
  required = false,
  inputType = 'text',
  confirmLabel = 'ثبت',
  cancelLabel = 'انصراف',
  doc = globalThis.document,
} = {}) {
  const result = await openFormDialog({
    title,
    message,
    fields: [{ name: 'value', label, type: inputType, value, placeholder, required }],
    confirmLabel,
    cancelLabel,
    doc,
  });
  return result ? result.value : null;
}

export function openNoticeDialog({
  title = 'اطلاعیه',
  message = '',
  value = '',
  closeLabel = 'متوجه شدم',
  doc = globalThis.document,
} = {}) {
  const dialog = ensureDialogHost(doc);
  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      closeDialogNode(dialog);
      dialog.innerHTML = '';
      resolve();
    };
    dialog.innerHTML = `
      <div class="sm-modal-card" role="alertdialog" aria-modal="true">
        <div class="sm-modal-head">
          <h3>${esc(title)}</h3>
          <button type="button" class="ghost sm-modal-close" data-dialog-ok aria-label="${esc(closeLabel)}">✕</button>
        </div>
        ${message ? `<p class="sm-modal-msg">${esc(message)}</p>` : ''}
        ${value !== '' ? `<div class="sm-notice-code"><code>${esc(value)}</code></div>` : ''}
        <div class="actions sm-modal-actions">
          <button type="button" class="primary" data-dialog-ok>${esc(closeLabel)}</button>
        </div>
      </div>`;
    dialog.querySelectorAll('[data-dialog-ok]')?.forEach?.((btn) => btn.addEventListener('click', finish));
    dialog.oncancel = (e) => {
      e?.preventDefault?.();
      finish();
    };
    showDialogNode(dialog);
  });
}

export function resolveApiBase({
  localStore = typeof localStorage !== 'undefined' ? localStorage : {},
  loc = typeof location !== 'undefined' ? location : null,
} = {}) {
  const override = String(localStore?.api || '').trim();
  if (override) return override.replace(/\/$/, '');
  if (loc && loc.port === '8443' && loc.protocol === 'https:') return '';
  if (loc && loc.protocol && loc.hostname) return `${loc.protocol}//${loc.hostname}:3000`;
  return 'http://127.0.0.1:3000';
}

export function browserUuid(cryptoImpl = globalThis.crypto) {
  if (typeof cryptoImpl?.randomUUID === 'function') return cryptoImpl.randomUUID();
  const bytes = new Uint8Array(16);
  if (typeof cryptoImpl?.getRandomValues === 'function') {
    cryptoImpl.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export async function apiRequest({
  baseUrl = '',
  path,
  method = 'GET',
  token = '',
  key = '',
  body,
  headers = {},
  signal,
  fetchImpl = globalThis.fetch,
} = {}) {
  const hasBody = body !== undefined && body !== null;
  const payload = hasBody && typeof body !== 'string' ? JSON.stringify(body) : body;
  const mergedHeaders = {
    ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(key ? { 'Idempotency-Key': key } : {}),
    ...headers,
  };
  const response = await fetchImpl(baseUrl + path, {
    method,
    headers: mergedHeaders,
    ...(hasBody ? { body: payload } : {}),
    ...(signal ? { signal } : {}),
  });
  let parsed = {};
  try {
    parsed = await response.json();
  } catch {
    parsed = {};
  }
  if (!response.ok) {
    throw Object.assign(Error(parsed.message || parsed.errorCode || 'خطای ارتباط'), {
      status: response.status,
      code: parsed.errorCode,
    });
  }
  return parsed.data ?? parsed;
}

export async function withSubmitLock(target, task) {
  const buttons = [];
  if (target?.tagName === 'FORM' && target.querySelectorAll) {
    target.querySelectorAll('button[type="submit"], button:not([type]), button.primary').forEach((b) => buttons.push(b));
  } else if (target && 'disabled' in target) {
    buttons.push(target);
  }
  const prev = buttons.map((b) => [b, Boolean(b.disabled), b.dataset?.loading]);
  for (const b of buttons) {
    b.disabled = true;
    if (b.dataset) b.dataset.loading = 'true';
  }
  try {
    return await task();
  } finally {
    for (const [b, wasDisabled, prevLoading] of prev) {
      b.disabled = wasDisabled;
      if (b.dataset) {
        if (prevLoading === undefined) delete b.dataset.loading;
        else b.dataset.loading = prevLoading;
      }
    }
  }
}

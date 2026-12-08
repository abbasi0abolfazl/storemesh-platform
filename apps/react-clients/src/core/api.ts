export interface JwtClaims {
  sub?: string;
  username?: string;
  name?: string;
  roles?: string[];
  permissions?: string[];
  skills?: string[];
  exp?: number;
}

export class ApiError extends Error {
  code?: string;
  status?: number;
  constructor(message: string, opts: { code?: string; status?: number } = {}) {
    super(message);
    this.name = 'ApiError';
    this.code = opts.code;
    this.status = opts.status;
  }
}

export function resolveApiBase(storage?: Pick<Storage, 'getItem'> | null): string {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    const saved = (store?.getItem('siteApi') || '').trim().replace(/\/$/, '');
    if (saved) return saved;
  } catch {
    // ignore storage access issues
  }
  if (typeof location !== 'undefined') {
    if (location.port === '8443' && location.protocol === 'https:') return '';
    if (location.hostname) return `${location.protocol}//${location.hostname}:3000`;
  }
  return 'http://localhost:3000';
}

export function resolveCloudBase(storage?: Pick<Storage, 'getItem'> | null): string {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    const saved = (store?.getItem('cloudApi') || '').trim().replace(/\/$/, '');
    if (saved) return saved;
  } catch {
    // ignore
  }
  if (typeof location !== 'undefined') {
    if (location.port === '8443' && location.protocol === 'https:') return '/cloud';
    if (location.hostname) return `${location.protocol}//${location.hostname}:4000`;
  }
  return 'http://localhost:4000';
}

export function newIdempotencyKey(): string {
  const c = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (c && typeof c.randomUUID === 'function') {
    return c.randomUUID();
  }
  const bytes = new Uint8Array(16);
  if (c && typeof c.getRandomValues === 'function') {
    c.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function decodeJwtClaims(token: string | null | undefined): JwtClaims {
  try {
    const part = String(token || '').split('.')[1];
    if (!part) return {};
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const pad = base64.length % 4 === 0 ? '' : '='.repeat(4 - (base64.length % 4));
    return JSON.parse(atob(base64 + pad)) as JwtClaims;
  } catch {
    return {};
  }
}

export interface RequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  idempotencyKey?: string;
  signal?: AbortSignal;
}

export async function apiRequest<T = any>(
  baseUrl: string,
  path: string,
  token: string | null | undefined,
  options: RequestOptions = {},
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const isMutating = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
  const headers: Record<string, string> = {
    ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(isMutating ? { 'Idempotency-Key': (options.idempotencyKey || newIdempotencyKey()).slice(0, 128) } : {}),
    ...(options.headers || {}),
  };

  const url = `${baseUrl.replace(/\/$/, '')}${path}`;
  const res = await fetch(url, {
    method,
    headers,
    body: options.body !== undefined ? (typeof options.body === 'string' ? options.body : JSON.stringify(options.body)) : undefined,
    signal: options.signal,
  });

  const text = await res.text();
  let json: any = {};
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { message: text };
  }

  if (!res.ok) {
    throw new ApiError(json?.message || json?.errorCode || `HTTP ${res.status}`, {
      code: json?.errorCode || json?.code,
      status: res.status,
    });
  }

  return (json?.data !== undefined ? json.data : json) as T;
}

export function createSiteApi(getBaseUrl: () => string, getToken: () => string | null | undefined) {
  const req = <T = any>(path: string, options?: RequestOptions) =>
    apiRequest<T>(getBaseUrl(), path, getToken(), options);

  const get = <T = any>(path: string) => req<T>(path, { method: 'GET' });
  const post = <T = any>(path: string, body: unknown = {}) => req<T>(path, { method: 'POST', body });
  const patch = <T = any>(path: string, body: unknown = {}) => req<T>(path, { method: 'PATCH', body });
  const del = <T = any>(path: string) => req<T>(path, { method: 'DELETE' });

  return {
    request: req,
    get,
    post,
    patch,
    del,

    // Auth
    login: (username: string, password: string, deviceId?: string) =>
      post<{ token: string; user?: any }>('/api/auth/login', { username, password, ...(deviceId ? { deviceId } : {}) }),
    loginBadge: (badgeCode: string, pin: string, deviceId?: string) =>
      post<{ token: string; user?: any }>('/api/auth/login-badge', { badgeCode, pin, ...(deviceId ? { deviceId } : {}) }),
    changePassword: (currentPassword: string, newPassword: string) =>
      post('/api/auth/change-password', { currentPassword, newPassword }),

    // Sessions
    listSessions: async () => (await get<{ items?: any[] }>('/api/sessions')).items ?? [],
    createSession: (payload: { operatorId: string; deviceId: string; station?: string; selectedRole?: string | null }) =>
      post<any>('/api/sessions', payload),
    resumeSession: (id: string) => post<any>(`/api/sessions/${encodeURIComponent(id)}/resume`, {}),
    saveSessionDraft: (id: string, draft: unknown) =>
      post<any>(`/api/sessions/${encodeURIComponent(id)}/draft`, { draft }),
    completeSession: (id: string) => post<any>(`/api/sessions/${encodeURIComponent(id)}/complete`, {}),

    // Reference & Inventory
    masterData: async (type: 'products' | 'suppliers' | 'grades' | 'sizes' | 'zones' | 'packageTypes') =>
      ((await get<{ items?: any[] }>(`/api/master-data/${type}`)).items ?? []).filter((x: any) => x.status === 'ACTIVE'),
    devices: async () => (await get<{ items?: any[] }>('/api/devices')).items ?? [],
    containers: async () => (await get<{ items?: any[] }>('/api/containers')).items ?? [],
    inventory: async () => (await get<{ items?: any[] }>('/api/inventory')).items ?? [],
    deliveries: async () => (await get<{ items?: any[] }>('/api/deliveries')).items ?? [],
    cycles: async () => (await get<{ items?: any[] }>('/api/cycles')).items ?? [],
    packages: async () => (await get<{ items?: any[] }>('/api/packages')).items ?? [],
    freshNetLots: async () => (await get<{ items?: any[] }>('/api/fresh-net-lots')).items ?? [],
    freshShippingBoxes: async () => (await get<{ items?: any[] }>('/api/fresh-shipping-boxes')).items ?? [],
    shipments: async () => (await get<{ items?: any[] }>('/api/shipments')).items ?? [],
    customers: async () => (await get<{ items?: any[] }>('/api/customers')).items ?? [],
    consumables: async () => (await get<{ items?: any[] }>('/api/consumables')).items ?? [],
    configurations: async () => (await get<{ items?: any[] }>('/api/configurations')).items ?? [],
    exceptions: async (params: Record<string, string> = {}) => {
      const qs = new URLSearchParams(params).toString();
      return (await get<{ items?: any[] }>(`/api/exceptions${qs ? `?${qs}` : ''}`)).items ?? [];
    },
    printJobs: async () => (await get<{ items?: any[] }>('/api/print-jobs')).items ?? [],
    qcChecklists: async () => (await get<{ items?: any[] }>('/api/qc-checklists')).items ?? [],
    qualityChecks: async () => (await get<{ items?: any[] }>('/api/quality-checks')).items ?? [],
    internalTransfers: async () => (await get<{ items?: any[] }>('/api/internal-transfers')).items ?? [],
    internalShipment: (id: string) => get<any>(`/api/internal-shipments/${encodeURIComponent(id)}`),

    // Tasks
    myTasks: async (sessionId?: string) => {
      const q = sessionId ? `/api/tasks?eligible=me&sessionId=${encodeURIComponent(sessionId)}` : '/api/tasks';
      const res = await get<{ available?: any[]; mine?: any[]; items?: any[] }>(q);
      const list = [...(res.available ?? []), ...(res.mine ?? []), ...(res.items ?? [])];
      return list.sort((a, b) => Number(b.priority || 0) - Number(a.priority || 0));
    },
    recommendedTask: (sessionId: string) =>
      get<any>(`/api/tasks/recommended?sessionId=${encodeURIComponent(sessionId)}`).catch(() => null),
    claimTask: (id: string, sessionId: string) => post(`/api/tasks/${encodeURIComponent(id)}/claim`, { sessionId }),
    transitionTask: (id: string, action: 'complete' | 'pause' | 'fail' | 'resume' | 'reopen', reason?: string) =>
      post(`/api/tasks/${encodeURIComponent(id)}/${action}`, reason ? { reason } : {}),

    // Measurements & Receiving
    captureMeasurement: (payload: {
      sessionId: string;
      scaleId: string;
      purpose: string;
      rawReadingKg: number;
      batchId?: string;
      containerId?: string;
      containerCode?: string;
      requireContainer?: boolean;
    }) => post<{ id: string; weightKg: number }>('/api/measurements', payload),
    startDelivery: (payload: { supplierCode: string; sessionId: string; expectedGradeWeights?: Array<{ grade: string; weightKg: number }> }) =>
      post<any>('/api/deliveries', payload),
    updateDeliveryExpected: (
      deliveryId: string,
      payload: {
        sessionId: string;
        expectedGradeWeights: Array<{ grade: string; weightKg: number }>;
        supplierCode?: string;
      },
    ) => post<any>(`/api/deliveries/${encodeURIComponent(deliveryId)}/expected`, payload),
    cancelDelivery: (deliveryId: string, payload: { sessionId: string; reason?: string }) =>
      post<any>(`/api/deliveries/${encodeURIComponent(deliveryId)}/cancel`, payload),
    completeDelivery: (deliveryId: string, payload: { sessionId: string }) =>
      post<any>(`/api/deliveries/${encodeURIComponent(deliveryId)}/complete`, payload),
    moveDeliveryToColdStorage: (deliveryId: string, payload: { sessionId: string; destination?: string; zone?: string }) =>
      post<any>(`/api/deliveries/${encodeURIComponent(deliveryId)}/move-to-cold-storage`, payload),
    deliveryFulfillment: (deliveryId: string) =>
      get<any>(`/api/deliveries/${encodeURIComponent(deliveryId)}/fulfillment`),
    receiveBasket: (payload: any) => post<any>('/api/receiving', payload),
    updateReceivingBasket: (batchId: string, payload: any) =>
      post<any>(`/api/receiving/baskets/${encodeURIComponent(batchId)}/update`, payload),
    postConfirmEditBasket: (batchId: string, payload: any) =>
      post<any>(`/api/receiving/baskets/${encodeURIComponent(batchId)}/post-confirm-edit`, payload),
    cancelReceivingBasket: (batchId: string, payload: { sessionId: string; reason?: string }) =>
      post<any>(`/api/batches/${encodeURIComponent(batchId)}/cancel-receiving`, payload),

    // Production
    sortBatch: (payload: any) => post<any>('/api/sorting', { ...payload, requireDestinations: true }),
    assignSortingDestination: (batchId: string, destination: string) =>
      post<any>(`/api/batches/${encodeURIComponent(batchId)}/destination`, { destination }),
    transformBatch: (payload: any) => post<any>('/api/transforms', payload),
    allocateToTray: (batchId: string, payload: any) =>
      post<any>(`/api/batches/${encodeURIComponent(batchId)}/tray-allocations`, payload),
    createCycle: (payload: any) => post<any>('/api/cycles', payload),
    transitionCycle: (cycleId: string, action: string, payload: any = {}) =>
      post<any>(`/api/cycles/${encodeURIComponent(cycleId)}/${action.toLowerCase()}`, payload),
    applyExceptionalBatchOverride: (batchId: string, payload: any) =>
      post<any>(`/api/batches/${encodeURIComponent(batchId)}/exceptional-override`, payload),

    // Packaging, Fresh Export & Shipments
    createPackagingSession: (payload: any) => post<any>('/api/packaging/sessions', payload),
    weighForPackaging: (payload: any) => post<any>('/api/packaging/weigh', payload),
    createPackage: (payload: any) => post<any>('/api/packages', payload),
    scanPackageItem: (pkgId: string, payload: any) =>
      post<any>(`/api/packages/${encodeURIComponent(pkgId)}/scans`, payload),
    transitionPackage: (pkgId: string, action: string, payload: any = {}) =>
      post<any>(`/api/packages/${encodeURIComponent(pkgId)}/${action.toLowerCase()}`, payload),
    retryPrintJob: (jobId: string, payload: { verifiedScan: string; sessionId: string; reason: string }) =>
      post<any>(`/api/print-jobs/${encodeURIComponent(jobId)}/retry`, payload),
    createFreshNetLot: (payload: any) => post<any>('/api/fresh-net-lots', payload),
    draftFreshBox: (payload: any) => post<any>('/api/fresh-shipping-boxes/drafts', payload),
    confirmFreshBox: (boxId: string, payload: any) =>
      post<any>(`/api/fresh-shipping-boxes/${encodeURIComponent(boxId)}/confirm`, payload),
    moveFreshBoxColdHolding: (boxId: string, payload: any) =>
      post<any>(`/api/fresh-shipping-boxes/${encodeURIComponent(boxId)}/cold-holding`, payload),
    createShipment: (payload: any) => post<any>('/api/shipments', payload),
    scanShipmentCarton: (shipmentId: string, payload: any) =>
      post<any>(`/api/shipments/${encodeURIComponent(shipmentId)}/scans`, payload),
    transitionShipment: (shipmentId: string, action: string, payload: any = {}) =>
      post<any>(`/api/shipments/${encodeURIComponent(shipmentId)}/${action.toLowerCase()}`, payload),

    // Quality, Containers, Transfers, Consumables
    submitQualityCheck: (payload: any) => post<any>('/api/quality-checks', payload),
    releaseQuarantine: (payload: any) => post<any>('/api/quality-checks/release', payload),
    moveContainer: (containerId: string, payload: any) =>
      post<any>(`/api/containers/${encodeURIComponent(containerId)}/move`, payload),
    receiveInternalTransfer: (payload: any) => post<any>('/api/internal-transfers/receive', payload),
    receiveConsumable: (id: string, payload: { qty: number; note?: string }) =>
      post<any>(`/api/consumables/${encodeURIComponent(id)}/receive`, payload),
  };
}

export type SiteApiClient = ReturnType<typeof createSiteApi>;

export interface JwtClaims {
  sub?: string;
  jti?: string;
  username?: string;
  name?: string;
  site?: string;
  deviceId?: string;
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

export function detectDeploymentPrefix(pathname?: string | null): string {
  const path = String(pathname ?? (typeof location !== 'undefined' ? location.pathname : '') ?? '');
  if (path === '/dev' || path.startsWith('/dev/')) return '/dev';
  return '';
}

export function resolveApiBase(storage?: Pick<Storage, 'getItem'> | null): string {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    const saved = (store?.getItem('siteApi') || '').trim().replace(/\/$/, '');
    if (saved) return saved;
  } catch {
    // ignore storage access issues
  }
  const prefix = detectDeploymentPrefix();
  if (typeof document !== 'undefined' && document.querySelector('meta[name="storemesh-api-proxy"]')?.getAttribute('content') === 'same-origin') return prefix;
  if (typeof location !== 'undefined') {
    if (location.protocol === 'https:' && (location.port === '' || location.port === '443' || location.port === '8443')) return prefix;
    if (prefix) return prefix;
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
  const prefix = detectDeploymentPrefix();
  if (typeof location !== 'undefined') {
    if (location.protocol === 'https:' && (location.port === '' || location.port === '443' || location.port === '8443')) return `${prefix}/cloud`;
    if (prefix) return `${prefix}/cloud`;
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
    const binary = atob(base64 + pad);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const decoded =
      typeof TextDecoder !== 'undefined'
        ? new TextDecoder('utf-8').decode(bytes)
        : decodeURIComponent(escape(binary));
    return JSON.parse(decoded) as JwtClaims;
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
  onUnauthorized?: () => void,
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
    if (res.ok) throw new ApiError('پاسخ سرویس معتبر نیست', { status: res.status, code: 'INVALID_RESPONSE' });
    json = { message: text };
  }

  if (!res.ok) {
    if (res.status === 401 && onUnauthorized && !path.startsWith('/api/auth/login')) {
      onUnauthorized();
    }
    throw new ApiError(json?.message || json?.errorCode || `HTTP ${res.status}`, {
      code: json?.errorCode || json?.code,
      status: res.status,
    });
  }

  if (text && !res.headers.get('content-type')?.includes('json')) {
    throw new ApiError('پاسخ سرویس معتبر نیست', { status: res.status, code: 'INVALID_RESPONSE' });
  }
  if (json?.success === false) throw new ApiError(json.message || json.errorCode || 'درخواست ناموفق بود', { status: res.status, code: json.errorCode });

  return (json?.data !== undefined ? json.data : json) as T;
}

export function createSiteApi(
  getBaseUrl: () => string,
  getToken: () => string | null | undefined,
  onUnauthorized?: () => void,
) {
  const req = <T = any>(path: string, options?: RequestOptions) =>
    apiRequest<T>(getBaseUrl(), path, getToken(), options, onUnauthorized);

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
    loginTerminal: (payload: { badgeCode?: string; username?: string }, deviceId?: string) =>
      post<{ token: string }>('/api/auth/login-terminal', { ...payload, ...(deviceId ? { deviceId } : {}) }),
    terminalAccounts: async (deviceId: string) =>
      (await get<{ items?: any[] }>(`/api/auth/terminal-accounts?deviceId=${encodeURIComponent(deviceId)}`)).items ?? [],
    changePassword: (currentPassword: string, newPassword: string) =>
      post('/api/auth/password/change', { currentPassword, newPassword }),

    // Sessions
    listSessions: async () => (await get<{ items?: any[] }>('/api/sessions')).items ?? [],
    createSession: (payload: { operatorId: string; deviceId: string; station?: string; selectedRole?: string | null }) =>
      post<any>('/api/sessions', payload),
    resumeSession: (id: string) => post<any>(`/api/sessions/${encodeURIComponent(id)}/resume`, {}),
    saveSessionDraft: (id: string, draft: unknown) =>
      post<any>(`/api/sessions/${encodeURIComponent(id)}/draft`, { draft }),
    completeSession: (id: string) => post<any>(`/api/sessions/${encodeURIComponent(id)}/complete`, {}),

    // Health & Reports
    health: () => get<any>('/health'),
    ready: () => get<any>('/ready'),
    operationsReport: () => get<any>('/api/reports/operations'),
    sortingLossReport: (params?: { from?: string; to?: string }) => {
      const qs = new URLSearchParams(
        Object.entries(params || {}).filter(([, v]) => Boolean(v)) as [string, string][],
      ).toString();
      return get<any>(`/api/reports/sorting-loss${qs ? `?${qs}` : ''}`);
    },
    supplierFulfillmentReport: () => get<any>('/api/reports/supplier-fulfillment'),
    exceptionalOverridesReport: (params: Record<string, string> = {}) => {
      const qs = new URLSearchParams(params).toString();
      return get<any>(`/api/reports/exceptional-overrides${qs ? `?${qs}` : ''}`);
    },

    // Reference & Inventory
    masterData: async (type: 'products' | 'suppliers' | 'grades' | 'sizes' | 'zones' | 'packageTypes' | 'containerTypes' | 'singleUseTypes' | 'exceptionDestinations') =>
      ((await get<{ items?: any[] }>(`/api/master-data/${type}`)).items ?? []).filter((x: any) => x.status === 'ACTIVE' && !x.deleted),
    allMasterData: async (type: 'products' | 'suppliers' | 'grades' | 'sizes' | 'zones' | 'packageTypes' | 'containerTypes' | 'singleUseTypes' | 'exceptionDestinations') =>
      (await get<{ items?: any[] }>(`/api/master-data/${type}`)).items ?? [],
    createMasterData: (type: 'products' | 'suppliers' | 'grades' | 'sizes' | 'zones' | 'packageTypes' | 'containerTypes' | 'singleUseTypes' | 'exceptionDestinations', payload: any) =>
      post<any>(`/api/master-data/${type}`, payload),
    updateMasterData: (type: 'products' | 'suppliers' | 'grades' | 'sizes' | 'zones' | 'packageTypes' | 'containerTypes' | 'singleUseTypes' | 'exceptionDestinations', id: string, payload: any) =>
      post<any>(`/api/master-data/${type}/${encodeURIComponent(id)}/update`, payload),
    harvestPeriods: async () => (await get<{ items?: any[] }>('/api/harvest-periods')).items ?? [],
    createHarvestPeriod: (payload: { code: string; label: string; startDate: string; endDate: string }) =>
      post<any>('/api/harvest-periods', payload),
    updateHarvestPeriod: (id: string, payload: any) =>
      post<any>(`/api/harvest-periods/${encodeURIComponent(id)}/update`, payload),
    deleteMasterData: (type: 'products' | 'suppliers' | 'grades' | 'sizes' | 'zones' | 'packageTypes' | 'containerTypes' | 'singleUseTypes' | 'exceptionDestinations', id: string) =>
      del<any>(`/api/master-data/${type}/${encodeURIComponent(id)}`),
    deleteHarvestPeriod: (id: string) => del<any>(`/api/harvest-periods/${encodeURIComponent(id)}`),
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
      get<any>(`/api/tasks/recommended?sessionId=${encodeURIComponent(sessionId)}`),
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
    senderDeclarations: async (status?: string) =>
      (await get<{ items?: any[] }>(`/api/sender-declarations${status ? `?status=${encodeURIComponent(status)}` : ''}`)).items ?? [],
    useSenderDeclaration: (id: string, deliveryId?: string) =>
      post<any>(`/api/sender-declarations/${encodeURIComponent(id)}/use`, deliveryId ? { deliveryId } : {}),
    startDelivery: (payload: { supplierCode: string; sessionId: string; expectedGradeWeights?: Array<{ grade: string; weightKg: number; size?: string }> }) =>
      post<any>('/api/deliveries', payload),
    updateDeliveryExpected: (
      deliveryId: string,
      payload: {
        sessionId: string;
        expectedGradeWeights: Array<{ grade: string; weightKg: number; size?: string }>;
        supplierCode?: string;
      },
    ) => post<any>(`/api/deliveries/${encodeURIComponent(deliveryId)}/expected`, payload),
    cancelDelivery: (deliveryId: string, payload: { sessionId: string; reason?: string }) =>
      post<any>(`/api/deliveries/${encodeURIComponent(deliveryId)}/cancel`, payload),
    completeDelivery: (deliveryId: string, payload: { sessionId: string }) =>
      post<any>(`/api/deliveries/${encodeURIComponent(deliveryId)}/complete`, payload),
    reopenDelivery: (deliveryId: string, payload: { sessionId: string }) =>
      post<any>(`/api/deliveries/${encodeURIComponent(deliveryId)}/reopen`, payload),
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
    enterSorting: (payload: {
      sessionId: string;
      allowMixedGrades?: boolean;
      items: Array<{ containerId: string; batchId?: string; measurementId?: string }>;
    }) => post<any>('/api/sorting/entries', payload),
    sortBatch: (payload: any) => post<any>('/api/sorting', { ...payload, requireDestinations: true, requireSortingEntry: true }),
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
    createQcChecklist: (payload: any) => post<any>('/api/qc-checklists', payload),
    releaseQuarantine: (payload: any) => post<any>('/api/quality-checks/release', payload),
    createContainer: (payload: any) => post<any>('/api/containers', payload),
    updateContainer: (id: string, payload: any) => post<any>(`/api/containers/${encodeURIComponent(id)}/update`, payload),
    requestContainerLabel: (id: string, payload: any = {}) => post<any>(`/api/containers/${encodeURIComponent(id)}/label`, payload),
    setContainerPriority: (id: string, payload: { priority: string; reason?: string }) =>
      post<any>(`/api/containers/${encodeURIComponent(id)}/priority`, payload),
    moveContainer: (containerId: string, payload: any) =>
      post<any>(`/api/containers/${encodeURIComponent(containerId)}/move`, payload),
    moveInventoryItem: (entityType: string, entityId: string, payload: any) =>
      post<any>(`/api/inventory-items/${encodeURIComponent(entityType)}/${encodeURIComponent(entityId)}/move`, payload),
    emergencyRelocate: (entityType: string, entityId: string, payload: any) =>
      post<any>(`/api/inventory-items/${encodeURIComponent(entityType)}/${encodeURIComponent(entityId)}/emergency-relocate`, payload),
    inventoryAdjustments: async () => (await get<{ items?: any[] }>('/api/inventory-adjustments')).items ?? [],
    requestInventoryAdjustment: (payload: any) => post<any>('/api/inventory-adjustments', payload),
    approveInventoryAdjustment: (id: string) => post<any>(`/api/inventory-adjustments/${encodeURIComponent(id)}/approve`, {}),
    rejectInventoryAdjustment: (id: string, reason: string) =>
      post<any>(`/api/inventory-adjustments/${encodeURIComponent(id)}/reject`, { reason }),
    receiveInternalTransfer: (payload: any) => post<any>('/api/internal-transfers/receive', payload),
    createInternalShipment: (payload: any) => post<any>('/api/internal-shipments', payload),
    updateInternalShipment: (id: string, action: 'load' | 'dispatch' | 'deliver' | 'cancel', payload: any = {}) =>
      post<any>(`/api/internal-shipments/${encodeURIComponent(id)}/${action}`, payload),
    createConsumable: (payload: any) => post<any>('/api/consumables', payload),
    updateConsumable: (id: string, payload: any) => patch<any>(`/api/consumables/${encodeURIComponent(id)}`, payload),
    deleteConsumable: (id: string) => del<any>(`/api/consumables/${encodeURIComponent(id)}`),
    activateConsumable: (id: string) => post<any>(`/api/consumables/${encodeURIComponent(id)}/activate`, {}),
    deactivateConsumable: (id: string, reason?: string) =>
      post<any>(`/api/consumables/${encodeURIComponent(id)}/deactivate`, reason ? { reason } : {}),
    zeroConsumable: (id: string, reason?: string) =>
      post<any>(`/api/consumables/${encodeURIComponent(id)}/zero`, reason ? { reason } : {}),
    consumableTransactions: async (id: string) =>
      (await get<{ items?: any[] }>(`/api/consumables/${encodeURIComponent(id)}/transactions`)).items ?? [],
    receiveConsumable: (id: string, payload: { quantity: number; source: string; receivedAt?: string }) =>
      post<any>(`/api/consumables/${encodeURIComponent(id)}/receive`, payload),

    // Users, Roles, Skills, Devices, Sessions
    users: async () => (await get<{ items?: any[] }>('/api/users')).items ?? [],
    roles: async () => (await get<{ items?: any[] }>('/api/roles')).items ?? [],
    skills: async () => (await get<{ items?: any[] }>('/api/skills')).items ?? [],
    createRole: (payload: any) => post<any>('/api/roles', payload),
    createSkill: (payload: any) => post<any>('/api/skills', payload),
    assignUserRole: (userId: string, roleCode: string) =>
      post<any>(`/api/users/${encodeURIComponent(userId)}/roles`, { roleCode }),
    revokeUserRole: (userId: string, roleCode: string) =>
      del<any>(`/api/users/${encodeURIComponent(userId)}/roles/${encodeURIComponent(roleCode)}`),
    assignUserSkill: (userId: string, skillId: string) =>
      post<any>(`/api/users/${encodeURIComponent(userId)}/skills`, { skillId }),
    issueBadge: (userId: string) => post<any>(`/api/users/${encodeURIComponent(userId)}/badge`, {}),
    createUser: (payload: { username: string; password: string; roles: string[]; displayName?: string; supplierCode?: string }) => post<any>('/api/users', payload),
    updateUser: (userId: string, payload: { displayName?: string; supplierCode?: string | null; status?: 'ACTIVE' | 'DISABLED' }) =>
      patch<any>(`/api/users/${encodeURIComponent(userId)}`, payload),
    issuePin: (userId: string) => post<any>(`/api/users/${encodeURIComponent(userId)}/pin`, {}),
    resetUserPassword: (userId: string, newPassword: string) =>
      post<any>(`/api/users/${encodeURIComponent(userId)}/password/reset`, { newPassword }),
    registerDevice: (payload: any) => post<any>('/api/devices', payload),
    retireDevice: (id: string) => post<any>(`/api/devices/${encodeURIComponent(id)}/retire`, {}),
    terminateSession: (id: string) => post<any>(`/api/sessions/${encodeURIComponent(id)}/terminate`, {}),

    // Tasks, Exceptions, Overrides, Config, Print, Audit, Outbox, Trace, Customers, SalesOrders
    allTasks: async () => (await get<{ items?: any[] }>('/api/tasks')).items ?? [],
    createTask: (payload: any) => post<any>('/api/tasks', payload),
    reassignTask: (id: string, payload: { operatorId: string; reason?: string }) =>
      post<any>(`/api/tasks/${encodeURIComponent(id)}/reassign`, payload),
    raiseException: (payload: any) => post<any>('/api/exceptions', payload),
    assignException: (id: string, payload: any) => post<any>(`/api/exceptions/${encodeURIComponent(id)}/assign`, payload),
    resolveException: (id: string, payload: any) => post<any>(`/api/exceptions/${encodeURIComponent(id)}/resolve`, payload),
    closeException: (id: string, payload: any) => post<any>(`/api/exceptions/${encodeURIComponent(id)}/close`, payload),
    overrides: async () => (await get<{ items?: any[] }>('/api/overrides')).items ?? [],
    requestOverride: (payload: any) => post<any>('/api/overrides', payload),
    resolveOverride: (id: string, payload: any) => post<any>(`/api/overrides/${encodeURIComponent(id)}/resolve`, payload),
    createConfiguration: (payload: any) => post<any>('/api/configurations', payload),
    transitionConfiguration: (id: string, action: 'approve' | 'activate') =>
      post<any>(`/api/configurations/${encodeURIComponent(id)}/${action}`, {}),
    reprintLabel: (payload: any) => post<any>('/api/labels/reprint', payload),
    printJobAction: (id: string, action: 'claim' | 'complete' | 'fail', payload: any) =>
      post<any>(`/api/print-jobs/${encodeURIComponent(id)}/${action}`, payload),
    auditEvents: async (includeArchived = false) =>
      (await get<{ items?: any[] }>(`/api/audit${includeArchived ? '?includeArchived=true' : ''}`)).items ?? [],
    outbox: async () => (await get<{ items?: any[] }>('/api/outbox')).items ?? [],
    requeueOutbox: (id: string) => post<any>(`/api/outbox/${encodeURIComponent(id)}/requeue`, {}),
    traceSearch: (code: string) => get<any>(`/api/trace/search?code=${encodeURIComponent(code)}`),
    traceBatch: (batchId: string) => get<any>(`/api/trace/${encodeURIComponent(batchId)}`),
    traceForward: (batchId: string) => get<any>(`/api/trace/${encodeURIComponent(batchId)}/forward`),
    traceRecall: (batchId: string) => get<any>(`/api/trace/${encodeURIComponent(batchId)}/recall`),
    traceSupplier: (code: string) => get<any>(`/api/trace/supplier/${encodeURIComponent(code)}`),
    traceCustomer: (id: string) => get<any>(`/api/trace/customer/${encodeURIComponent(id)}`),
    createCustomer: (payload: any) => post<any>('/api/customers', payload),
    salesOrders: async () => (await get<{ items?: any[] }>('/api/sales-orders')).items ?? [],
    createSalesOrder: (payload: any) => post<any>('/api/sales-orders', payload),
  };
}

export function createCloudApi(getBaseUrl: () => string) {
  const req = <T = any>(path: string, reportKey?: string) =>
    apiRequest<T>(getBaseUrl(), path, null, {
      method: 'GET',
      headers: reportKey ? { 'X-Cloud-Report-Key': reportKey } : {},
    });

  return {
    health: () => req<{ status: string }>('/health'),
    summary: (reportKey: string) => req<any>('/api/summary', reportKey),
    events: (reportKey: string, params: Record<string, string> = {}) => {
      const qs = new URLSearchParams(
        Object.entries(params).filter(([, v]) => Boolean(v)),
      ).toString();
      return req<any>(`/api/events${qs ? `?${qs}` : ''}`, reportKey);
    },
  };
}

export type SiteApiClient = ReturnType<typeof createSiteApi>;

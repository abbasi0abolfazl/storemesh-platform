import { ApiError, newIdempotencyKey, type SiteApiClient } from '../core/api.ts';

export interface QueuedMutation {
  id: string;
  sequence?: number;
  scope: string;
  label: string;
  method: 'POST' | 'PATCH' | 'DELETE';
  path: string;
  body: unknown;
  idempotencyKey: string;
  createdAt: string;
  lastError?: string;
  blocked?: boolean;
}

export function queueIdentity(origin: string, base: string, site?: string, principal?: string, device?: string, tokenDevice?: string | null): string {
  if (!origin || !site || !principal || !device || tokenDevice !== device) return '';
  return JSON.stringify([origin, base, site, principal, device]);
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('storemesh-pda-queue', 1);
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore('mutations', { keyPath: 'sequence', autoIncrement: true });
      store.createIndex('scope', 'scope');
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('پایگاه صف در دسترس نیست'));
  });
}

async function transaction<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('mutations', mode);
      const request = work(tx.objectStore('mutations'));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = tx.onerror = () => reject(tx.error || request.error || new Error('ذخیره صف ناموفق بود'));
    });
  } finally { db.close(); }
}

export async function loadQueue(scope: string): Promise<QueuedMutation[]> {
  if (!scope) return [];
  const items = await transaction<QueuedMutation[]>('readonly', store => store.index('scope').getAll(scope));
  return items.sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0));
}

export async function enqueueMutation(scope: string, label: string, method: QueuedMutation['method'], path: string, body: unknown, idempotencyKey: string): Promise<QueuedMutation[]> {
  if (!scope) throw new Error('هویت صف مشخص نیست');
  const item: QueuedMutation = { id: newIdempotencyKey(), scope, label, method, path, body, idempotencyKey, createdAt: new Date().toISOString() };
  await transaction('readwrite', store => store.add(item));
  return loadQueue(scope);
}

export async function removeQueued(scope: string, id: string): Promise<QueuedMutation[]> {
  if (!scope || !navigator.locks) throw new Error('حذف ایمن صف در این مرورگر در دسترس نیست');
  return navigator.locks.request(`storemesh-pda:${scope}`, async () => {
    const item = (await loadQueue(scope)).find(entry => entry.id === id);
    if (item?.sequence !== undefined) await transaction('readwrite', store => store.delete(item.sequence!));
    return loadQueue(scope);
  });
}

export async function flushQueue(api: SiteApiClient, scope: string, expectedSite: string, isCurrent: () => boolean): Promise<{ sent: number; failed: number; remaining: QueuedMutation[] }> {
  if (!scope || !expectedSite || !navigator.locks) throw new Error('همگام‌سازی ایمن در این مرورگر در دسترس نیست');
  return navigator.locks.request(`storemesh-pda:${scope}`, async () => {
    let sent = 0;
    let failed = 0;
    for (const item of await loadQueue(scope)) {
      if (!isCurrent()) throw new Error('هویت نشست تغییر کرده است');
      if (item.blocked) { failed++; break; }
      // The server retains idempotency records for seven days. Stop conservatively
      // before that window expires instead of risking a second business effect.
      const age = Date.now() - Date.parse(item.createdAt);
      if (!Number.isFinite(age) || age < 0 || age >= 6 * 86400000 + 23 * 3600000) {
        item.blocked = true;
        item.lastError = 'مهلت تلاش مجدد گذشته است؛ وضعیت عملیات باید در سرور بررسی شود';
        await transaction('readwrite', store => store.put(item));
        failed++;
        break;
      }
      const health = await api.health();
      if (!isCurrent() || health?.site !== expectedSite) throw new Error('سایت یا هویت نشست تغییر کرده است');
      try {
        await api.request(item.path, { method: item.method, body: item.body, idempotencyKey: item.idempotencyKey });
        await transaction('readwrite', store => store.delete(item.sequence!));
        sent++;
      } catch (error) {
        failed++;
        const status = error instanceof ApiError ? error.status : undefined;
        item.blocked = !!status && status >= 400 && status < 500 && status !== 429;
        item.lastError = error instanceof Error ? error.message : 'خطا در همگام‌سازی';
        await transaction('readwrite', store => store.put(item));
        break;
      }
    }
    return { sent, failed, remaining: await loadQueue(scope) };
  });
}

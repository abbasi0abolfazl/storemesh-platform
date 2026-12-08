import { newIdempotencyKey, type SiteApiClient } from '../core/api';

const QUEUE_KEY = 'storemesh_pda_offline_queue';

export interface QueuedMutation {
  id: string;
  label: string;
  method: 'POST' | 'PATCH' | 'DELETE';
  path: string;
  body: unknown;
  idempotencyKey: string;
  createdAt: string;
  lastError?: string;
}

export function loadQueue(): QueuedMutation[] {
  try {
    const raw = sessionStorage.getItem(QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveQueue(items: QueuedMutation[]): void {
  try {
    sessionStorage.setItem(QUEUE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

export function enqueueMutation(
  label: string,
  method: 'POST' | 'PATCH' | 'DELETE',
  path: string,
  body: unknown,
): QueuedMutation[] {
  const next: QueuedMutation[] = [
    ...loadQueue(),
    {
      id: newIdempotencyKey(),
      label,
      method,
      path,
      body,
      idempotencyKey: newIdempotencyKey(),
      createdAt: new Date().toISOString(),
    },
  ];
  saveQueue(next);
  return next;
}

export function removeQueued(id: string): QueuedMutation[] {
  const next = loadQueue().filter((x) => x.id !== id);
  saveQueue(next);
  return next;
}

export async function flushQueue(api: SiteApiClient): Promise<{ sent: number; failed: number; remaining: QueuedMutation[] }> {
  const items = loadQueue();
  const remaining: QueuedMutation[] = [];
  let sent = 0;
  let failed = 0;

  for (const item of items) {
    try {
      await api.request(item.path, {
        method: item.method,
        body: item.body,
        idempotencyKey: item.idempotencyKey,
      });
      sent += 1;
    } catch (err: any) {
      failed += 1;
      remaining.push({
        ...item,
        lastError: err?.message || 'خطا در همگام‌سازی',
      });
    }
  }

  saveQueue(remaining);
  return { sent, failed, remaining };
}

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../core/auth';
import { dtTehran, faKg, statusLabel, translateOperationalError } from '../core/format';
import { ActionButton, EmptyState, NoticeBanner, StatusBadge } from '../shared/UIPrimitives';

export function RecentDeliveriesPanel() {
  const { api } = useAuth();
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'OPEN' | 'COMPLETED' | 'CANCELLED'>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await api.deliveries();
      const sorted = [...list].sort((a, b) =>
        String(b.completedAt || b.startedAt || '').localeCompare(String(a.completedAt || a.startedAt || '')),
      );
      setDeliveries(sorted);
    } catch (err) {
      setError(translateOperationalError(err));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  const rows = useMemo(
    () => (filter === 'ALL' ? deliveries : deliveries.filter((d) => d.status === filter)),
    [deliveries, filter],
  );

  return (
    <main className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#f2f6f4] p-3" dir="rtl">
      <section className="mx-auto flex min-h-0 w-full max-w-[920px] flex-1 flex-col overflow-hidden rounded-2xl border border-[#d8e4df] bg-white shadow-sm">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#edf2ef] px-5 py-3">
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-[#e1f2eb] text-[#176b50]">↟</span>
            <h3 className="text-[16px] font-bold text-[#18302a]">تحویل‌های اخیر ({faKg(rows.length)})</h3>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(['ALL', 'OPEN', 'COMPLETED', 'CANCELLED'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                  filter === f ? 'bg-[#176b50] text-white' : 'bg-[#e8efec] text-[#425b52]'
                }`}
              >
                {f === 'ALL' ? 'همه' : statusLabel(f)}
              </button>
            ))}
            <ActionButton secondary onClick={load}>
              ↻ بروزرسانی
            </ActionButton>
          </div>
        </div>

        {error && (
          <div className="p-3">
            <NoticeBanner tone="error">{error}</NoticeBanner>
          </div>
        )}

        <div className="grid shrink-0 grid-cols-[1fr_1fr_1.2fr_.6fr_.7fr_.9fr] gap-3 bg-[#fbfdfc] px-5 py-2.5 text-[11px] font-bold text-[#718079]">
          <span>کد</span>
          <span>بچ تجمیعی</span>
          <span>تأمین‌کننده</span>
          <span>سبدها</span>
          <span>وزن</span>
          <span>وضعیت</span>
        </div>

        <div className="min-h-0 flex-1 overflow-auto">
          {loading ? (
            <p className="px-5 py-8 text-center text-[12px] text-[#718079]">در حال دریافت فهرست تحویل‌ها...</p>
          ) : rows.length === 0 ? (
            <div className="p-4">
              <EmptyState>تحویلی با این فیلتر ثبت نشده است.</EmptyState>
            </div>
          ) : (
            rows.slice(0, 30).map((row) => (
              <div
                key={row.id || row.code}
                className="grid grid-cols-[1fr_1fr_1.2fr_.6fr_.7fr_.9fr] items-center gap-3 border-t border-[#e8efeb] px-5 py-3 text-[12px]"
              >
                <div>
                  <b className="block font-mono text-[#17342d]">{row.code}</b>
                  <small className="text-[10px] text-[#718079]">{dtTehran(row.startedAt)}</small>
                </div>
                <b className="font-mono text-[#365c4f]">{row.batchCode || row.rootBatchCode || '—'}</b>
                <span>{row.supplierName || row.supplierCode || '—'}</span>
                <b className="font-mono">{faKg((row.baskets || []).length)}</b>
                <b className="font-mono">{faKg(row.receivedTotalKg ?? 0)} kg</b>
                <div>
                  <StatusBadge
                    text={statusLabel(row.status)}
                    tone={row.status === 'COMPLETED' ? 'good' : row.status === 'OPEN' ? 'warn' : 'bad'}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </main>
  );
}

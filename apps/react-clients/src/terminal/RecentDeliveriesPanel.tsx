import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../core/auth';
import { dtTehran, faKg, statusLabel, translateOperationalError } from '../core/format';
import { EmptyState, NoticeBanner, StatusBadge } from '../shared/UIPrimitives';

export function RecentDeliveriesPanel({ onEdit }: { onEdit?: (deliveryId: string) => void }) {
  const { api } = useAuth();
  const [deliveries, setDeliveries] = useState<any[]>([]);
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

  const rows = deliveries.slice(0, 7);

  return (
    <main className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#f2f6f4] p-2" dir="rtl">
      <section className="mx-auto flex min-h-0 w-full max-w-[920px] flex-1 flex-col overflow-hidden rounded-2xl border border-[#d8e4df] bg-white shadow-sm">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#edf2ef] px-4 py-1.5">
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="grid h-6 w-6 place-items-center rounded-full bg-[#e1f2eb] text-[#176b50]">↟</span>
            <h2 className="text-[16px] font-bold text-[#18302a]">تحویل‌های اخیر ({faKg(rows.length)})</h2>
          </div>
        </div>

        {error && (
          <div className="p-3">
            <NoticeBanner tone="error">{error}</NoticeBanner>
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-auto">
          <div className="min-w-[640px]">
            <div className="grid grid-cols-[.95fr_.9fr_1.15fr_.45fr_.7fr_.85fr_auto] gap-2 bg-[#fbfdfc] px-3 py-1.5 text-[12px] font-bold text-[#4d5f58]">
              <span>کد</span>
              <span>بچ تجمیعی</span>
              <span>تأمین‌کننده</span>
              <span>سبد</span>
              <span>وزن</span>
              <span>وضعیت</span>
              <span>عملیات</span>
            </div>

            {loading ? (
              <p className="px-5 py-8 text-center text-[14px] text-[#4d5f58]">در حال دریافت فهرست تحویل‌ها...</p>
            ) : rows.length === 0 ? (
              <div className="p-4">
                <EmptyState>تحویلی ثبت نشده است.</EmptyState>
              </div>
            ) : (
              rows.map((row) => (
                <div
                  key={row.id || row.code}
                  className="grid grid-cols-[.95fr_.9fr_1.15fr_.45fr_.7fr_.85fr_auto] items-center gap-2 border-t border-[#e8efeb] px-3 py-1.5 text-[12px]"
                >
                  <div className="min-w-0">
                    <b className="block truncate text-right font-mono text-[#17342d]" dir="ltr">{row.code}</b>
                    <small className="block truncate text-[11px] text-[#4d5f58]">{dtTehran(row.startedAt)}</small>
                  </div>
                  <b className="truncate text-right font-mono text-[#365c4f]" dir="ltr">{row.batchCode || row.rootBatchCode || '—'}</b>
                  <span className="truncate">{row.supplierName || row.supplierCode || '—'}</span>
                  <b className="font-mono">{faKg((row.baskets || []).length)}</b>
                  <b className="text-right font-mono whitespace-nowrap" dir="ltr">{faKg(row.receivedTotalKg ?? 0)} kg</b>
                  <div>
                    <StatusBadge
                      text={statusLabel(row.status)}
                      tone={row.status === 'COMPLETED' ? 'good' : row.status === 'OPEN' ? 'warn' : 'bad'}
                    />
                  </div>
                  <div>
                    {row.status !== 'CANCELLED' && onEdit && (
                      <button
                        type="button"
                        onClick={() => onEdit(row.id)}
                        className="min-h-[36px] whitespace-nowrap rounded-lg bg-[#176b50] px-3 text-[12px] font-bold text-white hover:bg-[#14573f]"
                      >
                        اصلاح
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

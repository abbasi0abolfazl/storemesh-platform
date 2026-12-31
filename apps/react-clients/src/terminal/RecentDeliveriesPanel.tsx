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
          {loading ? (
            <p className="px-5 py-8 text-center text-[14px] text-[#4d5f58]">در حال دریافت فهرست تحویل‌ها...</p>
          ) : rows.length === 0 ? (
            <div className="p-4">
              <EmptyState>تحویلی ثبت نشده است.</EmptyState>
            </div>
          ) : (
            <table className="w-full min-w-[680px] table-fixed border-collapse text-[12px]">
              <colgroup>
                <col className="w-[18%]" />
                <col className="w-[17%]" />
                <col className="w-[19%]" />
                <col className="w-[8%]" />
                <col className="w-[13%]" />
                <col className="w-[14%]" />
                <col className="w-[11%]" />
              </colgroup>
              <thead className="sticky top-0 z-10 border-b border-[#c9dbd3] bg-[#edf4f1] text-[12px] font-extrabold text-[#2b473d]">
                <tr>
                  <th className="border-l border-[#d7e5df] px-2.5 py-2 text-center">کد</th>
                  <th className="border-l border-[#d7e5df] px-2.5 py-2 text-center">بچ تجمیعی</th>
                  <th className="border-l border-[#d7e5df] px-2.5 py-2 text-center">تأمین‌کننده</th>
                  <th className="border-l border-[#d7e5df] px-2 py-2 text-center">سبد</th>
                  <th className="border-l border-[#d7e5df] px-2.5 py-2 text-center">وزن</th>
                  <th className="border-l border-[#d7e5df] px-2.5 py-2 text-center">وضعیت</th>
                  <th className="px-2.5 py-2 text-center">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr
                    key={row.id || row.code}
                    className="border-b border-[#e2ebe7] bg-white transition-colors hover:bg-[#f6faf8]"
                  >
                    <td className="border-l border-[#e6efeb] px-2.5 py-1.5 text-center">
                      <b className="block truncate font-mono text-[#17342d]" dir="ltr">{row.code}</b>
                      <small className="block truncate text-[11px] text-[#4d5f58]" dir="ltr">{dtTehran(row.startedAt)}</small>
                    </td>
                    <td className="border-l border-[#e6efeb] px-2.5 py-1.5 text-center">
                      <b className="block truncate font-mono text-[#365c4f]" dir="ltr">{row.batchCode || row.rootBatchCode || '—'}</b>
                    </td>
                    <td className="border-l border-[#e6efeb] px-2.5 py-1.5 text-center">
                      <span className="block truncate text-[#18302a]">{row.supplierName || row.supplierCode || '—'}</span>
                    </td>
                    <td className="border-l border-[#e6efeb] px-2 py-1.5 text-center font-mono font-bold text-[#17342d]">
                      {faKg((row.baskets || []).length)}
                    </td>
                    <td className="border-l border-[#e6efeb] px-2.5 py-1.5 text-center">
                      <b className="whitespace-nowrap font-mono text-[#17342d]" dir="ltr">{faKg(row.receivedTotalKg ?? 0)} kg</b>
                    </td>
                    <td className="border-l border-[#e6efeb] px-2.5 py-1.5 text-center">
                      <StatusBadge
                        text={statusLabel(row.status)}
                        tone={row.status === 'COMPLETED' ? 'good' : row.status === 'OPEN' ? 'warn' : 'bad'}
                      />
                    </td>
                    <td className="px-2.5 py-1.5 text-center">
                      {row.status !== 'CANCELLED' && onEdit && (
                        <button
                          type="button"
                          onClick={() => onEdit(row.id)}
                          className="min-h-[34px] whitespace-nowrap rounded-lg bg-[#176b50] px-3 text-[12px] font-bold text-white hover:bg-[#14573f]"
                        >
                          اصلاح
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </main>
  );
}

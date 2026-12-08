import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../core/auth';
import { faKg, statusLabel, translateOperationalError } from '../../core/format';
import { ActionButton, Card, EmptyState, NoticeBanner, StatusBadge } from '../../shared/UIPrimitives';
import type { WebScreen } from '../webNav';

export function DashboardScreen({ onNavigate }: { onNavigate: (screen: WebScreen) => void }) {
  const { api } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [ops, setOps] = useState<any>(null);
  const [fulfillment, setFulfillment] = useState<any>(null);
  const [sortingLoss, setSortingLoss] = useState<any>(null);
  const [exceptions, setExceptions] = useState<any[]>([]);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [opRes, fulRes, lossRes, excRes, delRes, invRes, taskRes] = await Promise.all([
        api.operationsReport().catch(() => null),
        api.supplierFulfillmentReport().catch(() => null),
        api.sortingLossReport().catch(() => null),
        api.exceptions().catch(() => []),
        api.deliveries().catch(() => []),
        api.inventory().catch(() => []),
        api.allTasks().catch(() => []),
      ]);
      setOps(opRes);
      setFulfillment(fulRes);
      setSortingLoss(lossRes);
      setExceptions(excRes);
      setDeliveries(delRes);
      setInventory(invRes);
      setTasks(taskRes);
    } catch (err) {
      setError(translateOperationalError(err));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    load();
  }, [load]);

  const activeInvKg = inventory
    .filter((b) => !['CANCELLED', 'CONSUMED', 'SCRAPPED'].includes(b.status))
    .reduce((sum, b) => sum + Number(b.weightKg || 0), 0);
  const openDeliveries = deliveries.filter((d) => d.status === 'OPEN').length;
  const openTasks = tasks.filter((t) => ['OPEN', 'IN_PROGRESS', 'PAUSED', 'BLOCKED'].includes(t.status)).length;
  const criticalShortages = exceptions.filter(
    (x) => x.type === 'CRITICAL_WEIGHT_SHORTAGE' && ['OPEN', 'ASSIGNED', 'IN_PROGRESS'].includes(x.status),
  );
  const openExceptions = exceptions.filter((x) => ['OPEN', 'ASSIGNED', 'IN_PROGRESS'].includes(x.status)).length;

  const kpis = [
    { label: 'موجودی فعال (kg)', value: faKg(ops?.totalInventoryKg ?? activeInvKg), tone: '#176b50', screen: 'inventory' as WebScreen },
    { label: 'تحویل‌های باز', value: faKg(openDeliveries), tone: '#16825b', screen: 'receiving' as WebScreen },
    { label: 'وظایف فعال', value: faKg(openTasks), tone: '#bc6c16', screen: 'tasks' as WebScreen },
    { label: 'استثناهای باز', value: faKg(openExceptions), tone: openExceptions > 0 ? '#b84242' : '#16825b', screen: 'overrides' as WebScreen },
  ];

  const supplierRows: any[] = Array.isArray(fulfillment?.suppliers)
    ? fulfillment.suppliers
    : Array.isArray(fulfillment?.items)
      ? fulfillment.items
      : [];

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-[20px] font-extrabold text-[#17342d]">نمای کلی عملیات کارخانه</h1>
          <p className="text-[12px] text-[#718079]">گزارش زنده وضعیت دریافت، موجودی، تولید، کیفیت و ارسال از سرور</p>
        </div>
        <ActionButton secondary onClick={load} disabled={loading}>
          {loading ? 'در حال بروزرسانی...' : '↻ بروزرسانی آمار'}
        </ActionButton>
      </div>

      {error && <NoticeBanner tone="error">{error}</NoticeBanner>}

      {criticalShortages.length > 0 && (
        <NoticeBanner tone="warn">
          <b>هشدار افت بحرانی وزن ({faKg(criticalShortages.length)} مورد):</b>{' '}
          {criticalShortages.slice(0, 3).map((x) => x.note || x.entityId).join(' | ')}
        </NoticeBanner>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <button
            key={k.label}
            type="button"
            onClick={() => onNavigate(k.screen)}
            className="rounded-2xl border border-[#dce6e1] bg-white p-4 text-right shadow-xs transition hover:border-[#35a17b]"
          >
            <div className="text-[12px] font-bold text-[#718079]">{k.label}</div>
            <div className="mt-2 font-mono text-[26px] font-extrabold" style={{ color: k.tone }}>
              {k.value}
            </div>
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[15px] font-extrabold text-[#17342d]">تطابق تحویل تأمین‌کنندگان</h2>
            <button
              type="button"
              onClick={() => onNavigate('receiving')}
              className="text-[12px] font-bold text-[#176b50] hover:underline"
            >
              مدیریت دریافت ←
            </button>
          </div>
          {supplierRows.length === 0 ? (
            <EmptyState>هنوز گزارش تطابق تأمین‌کننده ثبت نشده است.</EmptyState>
          ) : (
            <div className="space-y-2">
              {supplierRows.slice(0, 6).map((row: any, idx: number) => (
                <div key={row.supplierCode || idx} className="flex items-center justify-between rounded-xl border border-[#edf2ef] bg-[#fbfdfc] px-3 py-2 text-[12px]">
                  <span className="font-bold text-[#17342d]">{row.supplierName || row.supplierCode}</span>
                  <span className="font-mono text-[#176b50]">
                    {faKg(row.receivedTotalKg ?? row.totalReceivedKg ?? 0)} kg
                    {row.fulfillmentPercent != null ? ` (${row.fulfillmentPercent}%)` : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[15px] font-extrabold text-[#17342d]">خلاصه افت سورتینگ و تحویل‌های اخیر</h2>
            <button
              type="button"
              onClick={() => onNavigate('production')}
              className="text-[12px] font-bold text-[#176b50] hover:underline"
            >
              خط تولید ←
            </button>
          </div>
          {sortingLoss && (
            <div className="mb-3 rounded-xl border border-[#dce6e1] bg-[#f8fbf9] p-3 text-[12px]">
              ورودی سورتینگ: <b className="font-mono">{faKg(sortingLoss.totalInputKg ?? 0)} kg</b> · خروجی:{' '}
              <b className="font-mono">{faKg(sortingLoss.totalOutputKg ?? 0)} kg</b> · افت:{' '}
              <b className="font-mono text-[#bc6c16]">{faKg(sortingLoss.totalLossKg ?? 0)} kg</b>
            </div>
          )}
          {deliveries.length === 0 ? (
            <EmptyState>تحویلی در سیستم ثبت نشده است.</EmptyState>
          ) : (
            <div className="space-y-2">
              {deliveries.slice(0, 5).map((d) => (
                <div key={d.id} className="flex items-center justify-between rounded-xl border border-[#edf2ef] bg-[#fbfdfc] px-3 py-2 text-[12px]">
                  <div>
                    <b className="font-mono text-[#17342d]">{d.code}</b>
                    <span className="mx-2 text-[#718079]">{d.supplierCode}</span>
                  </div>
                  <StatusBadge text={statusLabel(d.status)} tone={d.status === 'COMPLETED' ? 'good' : d.status === 'OPEN' ? 'warn' : 'neutral'} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

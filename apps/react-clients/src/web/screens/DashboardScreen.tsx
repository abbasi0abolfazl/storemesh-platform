import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../../core/auth';
import { faKg, translateOperationalError } from '../../core/format';
import { Card, EmptyState, NoticeBanner, StatCard, StatusBadge, TaskRowCard } from '../../shared/UIPrimitives';
import type { WebScreen, WebTerminalStationId } from '../webNav';

export function DashboardScreen({
  onNavigate,
  onOpenTerminalStation,
}: {
  onNavigate: (screen: WebScreen) => void;
  onOpenTerminalStation?: (station?: WebTerminalStationId) => void;
}) {
  const { api } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [fulfillment, setFulfillment] = useState<any>(null);
  const [sortingLoss, setSortingLoss] = useState<any>(null);
  const [exceptions, setExceptions] = useState<any[]>([]);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [shipments, setShipments] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [fulRes, lossRes, excRes, delRes, invRes, shipRes, taskRes] = await Promise.all([
        api.supplierFulfillmentReport().catch(() => null),
        api.sortingLossReport().catch(() => null),
        api.exceptions().catch(() => []),
        api.deliveries().catch(() => []),
        api.inventory().catch(() => []),
        api.shipments().catch(() => []),
        api.allTasks().catch(() => []),
      ]);
      setFulfillment(fulRes);
      setSortingLoss(lossRes);
      setExceptions(excRes);
      setDeliveries(delRes);
      setInventory(invRes);
      setShipments(shipRes);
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

  const totalReceivedKg = deliveries.reduce((s, d) => s + Number(d.receivedTotalKg || 0), 0);
  const activeBatches = inventory.filter((b) => !['CANCELLED', 'CONSUMED', 'SCRAPPED', 'SHIPPED'].includes(b.status));
  const inSortingCount = activeBatches.filter(
    (b) => b.status !== 'SORTED' && (String(b.zone || '').toUpperCase() === 'SORTING' || b.status === 'IN_SORTING'),
  ).length;
  const sortedCount = activeBatches.filter((b) => b.status === 'SORTED').length;
  const criticalShortages = exceptions.filter(
    (x) => x.type === 'CRITICAL_WEIGHT_SHORTAGE' && ['OPEN', 'ASSIGNED', 'IN_PROGRESS'].includes(x.status),
  );

  // Zone distribution from real inventory
  const zoneTotals = new Map<string, number>();
  let grandTotalKg = 0;
  for (const b of inventory) {
    if (['CANCELLED', 'CONSUMED', 'SCRAPPED'].includes(b.status)) continue;
    const w = Number(b.weightKg || 0);
    const z = b.zone || 'OTHER';
    zoneTotals.set(z, (zoneTotals.get(z) || 0) + w);
    grandTotalKg += w;
  }
  const zoneBars = Array.from(zoneTotals.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([label, kg]) => ({
      label,
      pct: grandTotalKg > 0 ? Math.round((kg / grandTotalKg) * 100) : 0,
      kg,
    }));

  const priorityTasks = [
    ...exceptions
      .filter((x) => ['OPEN', 'ASSIGNED', 'IN_PROGRESS'].includes(x.status))
      .slice(0, 2)
      .map((x) => ({
        title: x.note || x.type || 'استثناء باز',
        badgeText: 'P4',
        badgeColor: '#c64545',
        badgeBg: '#fbe6e6',
        screen: 'overrides' as WebScreen,
      })),
    ...tasks
      .filter((t) => ['OPEN', 'IN_PROGRESS'].includes(t.status))
      .slice(0, 3)
      .map((t) => ({
        title: t.title || t.type || t.code,
        badgeText: t.priority || 'P2',
        badgeColor: '#176b50',
        badgeBg: '#e1f2eb',
        screen: 'tasks' as WebScreen,
      })),
  ].slice(0, 4);

  const supplierRows: any[] = Array.isArray(fulfillment?.suppliers)
    ? fulfillment.suppliers
    : Array.isArray(fulfillment?.items)
      ? fulfillment.items
      : [];

  return (
    <div className="space-y-4" dir="rtl">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-[24px] font-bold text-[#18302a]">داشبورد</h2>
          <p className="text-[15px] text-[#718079]">نمای کلی عملیات</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="rounded-lg border border-[#d8e4df] bg-white px-3 py-1 text-[13px] font-bold text-[#174237] hover:bg-[#f4f8f6]"
          >
            {loading ? '...' : '↻ بروزرسانی'}
          </button>
          <StatusBadge text="سایت ایران" tone="good" />
        </div>
      </div>

      {/* Exact Figma Gradient Hero Card */}
      <div
        className="rounded-xl p-4 text-white"
        style={{ background: 'linear-gradient(166deg, #173f35 6%, #24785e 94%)' }}
      >
        <h3 className="mb-1 text-[20px] font-bold">امروز در سایت ایران</h3>
        <p className="text-[14px] text-[#bdd4cc]">وضعیت زنده جریان مواد از دریافت تا ارسال</p>
      </div>

      {error && <NoticeBanner tone="error">{error}</NoticeBanner>}

      {criticalShortages.length > 0 && (
        <NoticeBanner tone="warn" inline>
          <b>هشدار افت بحرانی وزن ({faKg(criticalShortages.length)} مورد):</b>{' '}
          {criticalShortages.slice(0, 3).map((x) => x.note || x.entityId).join(' | ')}
        </NoticeBanner>
      )}

      {/* Active KPI StatCards up to Sorting Exit */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="دریافت ثبت‌شده"
          value={`${faKg(totalReceivedKg)} kg`}
          onClick={() => onNavigate('receiving')}
        />
        <StatCard
          label="در حال سورتینگ"
          value={faKg(inSortingCount)}
          onClick={() => onNavigate('production')}
        />
        <StatCard
          label="خروجی سورت‌شده"
          value={faKg(sortedCount)}
          onClick={() => onNavigate('inventory')}
        />
      </div>

      {/* Exact 2-Column Distribution + Priority Tasks */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Card className="p-4">
          <h4 className="mb-3 text-[15px] font-bold text-[#18302a]">توزیع موجودی</h4>
          {zoneBars.length === 0 ? (
            <EmptyState>موجودی فعالی ثبت نشده است.</EmptyState>
          ) : (
            <div className="space-y-2">
              {zoneBars.map(({ label, pct, kg }) => (
                <div key={label} className="flex flex-col gap-1">
                  <div className="flex justify-between text-[13px]">
                    <span className="text-[#718079]">{label} ({faKg(kg)} kg)</span>
                    <span className="font-bold text-[#18302a]">{pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#e8efec]">
                    <div className="h-1.5 rounded-full bg-[#35a17b]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-4">
          <h4 className="mb-3 text-[15px] font-bold text-[#18302a]">کارهای اولویت‌دار</h4>
          {priorityTasks.length === 0 ? (
            <EmptyState>مورد اولویت‌دار باز وجود ندارد.</EmptyState>
          ) : (
            <div className="space-y-2">
              {priorityTasks.map((t, i) => (
                <TaskRowCard
                  key={i}
                  title={t.title}
                  badgeText={t.badgeText}
                  badgeColor={t.badgeColor}
                  badgeBg={t.badgeBg}
                  onClick={() => onNavigate(t.screen)}
                />
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Quick Links up to Sorting Exit + Terminal Mode shortcut */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {[
          { label: 'دریافت', screen: 'receiving' as WebScreen },
          { label: 'تولید و سورتینگ', screen: 'production' as WebScreen },
          { label: 'موجودی', screen: 'inventory' as WebScreen },
          { label: 'رهگیری', screen: 'trace' as WebScreen },
        ].map(({ label, screen }) => (
          <button
            key={screen}
            type="button"
            onClick={() => onNavigate(screen)}
            className="rounded-xl border border-[#d8e4df] bg-white p-3 text-center transition-colors hover:border-[#35a17b] hover:bg-[#f4f7f5]"
          >
            <span className="text-[15px] font-bold text-[#18302a]">{label}</span>
          </button>
        ))}
        {onOpenTerminalStation && (
          <button
            type="button"
            onClick={() => onOpenTerminalStation()}
            className="rounded-xl border border-[#176b50] bg-[#176b50] p-3 text-center text-white transition-colors hover:bg-[#14573f]"
          >
            <span className="text-[15px] font-bold">ورود به حالت ترمینال</span>
          </button>
        )}
      </div>

      {/* New Backend Analytics Reports */}
      {(supplierRows.length > 0 || sortingLoss) && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {supplierRows.length > 0 && (
            <Card className="p-4">
              <h4 className="mb-2 text-[15px] font-bold text-[#18302a]">تطابق تحویل تأمین‌کنندگان</h4>
              <div className="space-y-1.5">
                {supplierRows.slice(0, 4).map((row: any, idx: number) => (
                  <div key={row.supplierCode || idx} className="flex justify-between rounded-lg bg-[#f8faf9] px-3 py-1.5 text-[14px]">
                    <span>{row.supplierName || row.supplierCode}</span>
                    <b className="font-mono text-[#176b50]">
                      {faKg(row.receivedTotalKg ?? row.totalReceivedKg ?? 0)} kg
                      {row.fulfillmentPercent != null ? ` (${row.fulfillmentPercent}%)` : ''}
                    </b>
                  </div>
                ))}
              </div>
            </Card>
          )}
          {sortingLoss && (() => {
            const lossItems: any[] = Array.isArray(sortingLoss?.items) ? sortingLoss.items : [];
            const totalLossKg =
              sortingLoss.totalLossKg ??
              lossItems.reduce((sum, item) => sum + Number(item.totalLossKg || 0), 0);
            const eventCount =
              sortingLoss.eventCount ??
              lossItems.reduce((sum, item) => sum + Number(item.eventCount || 0), 0);
            return (
              <Card className="p-4">
                <h4 className="mb-2 text-[15px] font-bold text-[#18302a]">خلاصه افت سورتینگ</h4>
                <div className="rounded-lg bg-[#f8faf9] p-3 text-[14px]">
                  {sortingLoss.totalInputKg != null && (
                    <>ورودی: <b className="font-mono">{faKg(sortingLoss.totalInputKg)} kg</b> · </>
                  )}
                  {sortingLoss.totalOutputKg != null && (
                    <>خروجی: <b className="font-mono">{faKg(sortingLoss.totalOutputKg)} kg</b> · </>
                  )}
                  مجموع افت: <b className="font-mono text-[#bc6c16]">{faKg(totalLossKg)} kg</b>
                  {eventCount > 0 && <> · تعداد رویداد: <b className="font-mono">{faKg(eventCount)}</b></>}
                </div>
              </Card>
            );
          })()}
        </div>
      )}
    </div>
  );
}

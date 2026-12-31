import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../core/auth';
import { dtTehran, faKg, roleLabel, statusLabel, translateOperationalError } from '../core/format';
import { useLiveScale } from '../core/scale';
import { TerminalSharedScaleBar } from '../shared/ScaleConsole';
import { ActionButton, Card, EmptyState, ModalDialog, NoticeBanner, RefreshIcon, StatusBadge } from '../shared/UIPrimitives';
import { WebTerminalStationHost } from './screens/OperationsScreens';
import {
  isWebTerminalStationAllowed,
  WEB_TERMINAL_STATIONS,
  type WebTerminalStationId,
} from './webNav';

function StationGlyph({ id }: { id: WebTerminalStationId | 'recent' }) {
  const common = {
    width: 28,
    height: 28,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.9,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  switch (id) {
    case 'recent':
      return (
        <svg {...common}>
          <path d="M12 8v4l3 2" />
          <circle cx="12" cy="12" r="9" />
        </svg>
      );
    case 'receiving':
      return (
        <svg {...common}>
          <path d="M12 3v12" />
          <path d="m7 10 5 5 5-5" />
          <path d="M4 19h16" />
        </svg>
      );
    case 'sorting-entry':
      return (
        <svg {...common}>
          <path d="M3 6h10" />
          <path d="M3 12h10" />
          <path d="M3 18h10" />
          <path d="m17 9 4 3-4 3" />
        </svg>
      );
    case 'sorting-exit':
      return (
        <svg {...common}>
          <path d="M11 6h10" />
          <path d="M11 12h10" />
          <path d="M11 18h10" />
          <path d="m7 9-4 3 4 3" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <rect x="4" y="4" width="16" height="16" rx="3" />
          <path d="M9 12h6" />
        </svg>
      );
  }
}

function WebRecentDeliveriesView({ onEdit }: { onEdit: (deliveryId: string) => void }) {
  const { api } = useAuth();
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [scorecard, setScorecard] = useState<any>(null);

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

  const rows = deliveries.slice(0, 12);

  return (
    <div className="mx-auto w-full max-w-[1160px] space-y-3" dir="rtl">
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#edf2ef] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="grid h-7 w-7 place-items-center rounded-full bg-[#e1f2eb] text-[#176b50]">↟</span>
            <h2 className="text-[17px] font-bold text-[#18302a]">تحویل‌های اخیر ({faKg(rows.length)})</h2>
          </div>
          <ActionButton secondary onClick={load}>
            <RefreshIcon size={14} className="ml-1.5" />
            بروزرسانی
          </ActionButton>
        </div>

        {error && (
          <div className="p-3">
            <NoticeBanner tone="error">{error}</NoticeBanner>
          </div>
        )}

        <div className="overflow-x-auto">
          <div className="min-w-[680px]">
            <div className="web-keep-cols grid grid-cols-[1fr_1fr_1.15fr_.45fr_.75fr_.85fr_auto] gap-3 bg-[#fbfdfc] px-4 py-2 text-[12px] font-bold text-[#4d5f58]">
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
              <div className="p-5">
                <EmptyState>تحویلی ثبت نشده است.</EmptyState>
              </div>
            ) : (
              rows.map((row) => (
                <div
                  key={row.id || row.code}
                  className="web-keep-cols grid grid-cols-[1fr_1fr_1.15fr_.45fr_.75fr_.85fr_auto] items-center gap-3 border-t border-[#e8efeb] px-4 py-2 text-[13px]"
                >
                  <div className="min-w-0">
                    <b className="block truncate text-right font-mono text-[#17342d]" dir="ltr">{row.code}</b>
                    <small className="block truncate text-[11px] text-[#4d5f58]">{dtTehran(row.startedAt)}</small>
                  </div>
                  <b className="truncate text-right font-mono text-[#365c4f]" dir="ltr">{row.batchCode || row.rootBatchCode || '—'}</b>
                  <span className="truncate">{row.supplierName || row.supplierCode || '—'}</span>
                  <b className="font-mono">{faKg((row.baskets || []).length)}</b>
                  <b className="whitespace-nowrap text-right font-mono" dir="ltr">{faKg(row.receivedTotalKg ?? 0)} kg</b>
                  <div>
                    <StatusBadge
                      text={statusLabel(row.status)}
                      tone={row.status === 'COMPLETED' ? 'good' : row.status === 'OPEN' ? 'warn' : 'bad'}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {row.status !== 'CANCELLED' && (
                      <button
                        type="button"
                        onClick={() => onEdit(row.id)}
                        className="min-h-[34px] whitespace-nowrap rounded-lg bg-[#176b50] px-3 text-[12px] font-bold text-white hover:bg-[#14573f]"
                      >
                        اصلاح
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => setScorecard(await api.deliveryFulfillment(row.id).catch(() => null))}
                      className="min-h-[34px] whitespace-nowrap rounded-lg border border-[#cbd8d2] bg-white px-2.5 text-[12px] font-bold text-[#174237] hover:bg-[#eff8f5]"
                    >
                      کارنامه
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </Card>

      <ModalDialog open={Boolean(scorecard)} title="کارنامه تطابق تحویل" onClose={() => setScorecard(null)}>
        {scorecard && (
          <div className="space-y-2 text-[15px]">
            <div>دریافت‌شده: <b className="font-mono">{faKg(scorecard.receivedTotalKg)} kg</b></div>
            {scorecard.expectedTotalKg != null && (
              <div>مورد انتظار: <b className="font-mono">{faKg(scorecard.expectedTotalKg)} kg</b> ({scorecard.receivingFulfillmentPercent ?? '—'}%)</div>
            )}
          </div>
        )}
      </ModalDialog>
    </div>
  );
}

export function WebTerminalWorkspace({
  initialStation = null,
  initialEditDeliveryId = '',
  onConsumedLaunchRequest,
}: {
  initialStation?: WebTerminalStationId | null;
  initialEditDeliveryId?: string;
  onConsumedLaunchRequest?: () => void;
}) {
  const { claims, deviceId, setActiveStation } = useAuth();
  const {
    devices,
    setStation: setScaleStation,
    captureMeasurement,
    selectedScale,
    weightKg,
    hardwareConnected,
    scaleHost,
  } = useLiveScale();

  const [station, setStation] = useState<WebTerminalStationId | null>(() =>
    initialStation && isWebTerminalStationAllowed(initialStation) ? initialStation : null,
  );
  const [recentOpen, setRecentOpen] = useState(false);
  const [editDeliveryId, setEditDeliveryId] = useState(initialEditDeliveryId);
  const [receivingKey, setReceivingKey] = useState(0);
  const [capturing, setCapturing] = useState(false);
  const [captureBanner, setCaptureBanner] = useState('');
  const stepBackHandlerRef = useRef<(() => boolean) | null>(null);
  const registerStepBack = useCallback((fn: (() => boolean) | null) => {
    stepBackHandlerRef.current = fn;
  }, []);

  useEffect(() => {
    if (!initialStation && !initialEditDeliveryId) return;
    if (initialStation && isWebTerminalStationAllowed(initialStation)) {
      setRecentOpen(false);
      setStation(initialStation);
      setEditDeliveryId(initialEditDeliveryId || '');
      if (initialStation === 'receiving') setReceivingKey((k) => k + 1);
    }
    onConsumedLaunchRequest?.();
  }, [initialStation, initialEditDeliveryId, onConsumedLaunchRequest]);

  const selectedDef = WEB_TERMINAL_STATIONS.find((s) => s.id === station);

  useEffect(() => {
    const stationCode = selectedDef?.scalePurpose || '';
    setActiveStation(stationCode);
    setScaleStation(stationCode);
    return () => {
      setActiveStation('');
      setScaleStation('');
    };
  }, [selectedDef?.scalePurpose, setActiveStation, setScaleStation]);

  useEffect(() => {
    stepBackHandlerRef.current = null;
  }, [station, recentOpen]);

  const handleSelectStation = (
    next: WebTerminalStationId,
    options?: { keepEditDelivery?: boolean },
  ) => {
    if (!isWebTerminalStationAllowed(next)) return;
    const def = WEB_TERMINAL_STATIONS.find((s) => s.id === next);
    const stationCode = def?.scalePurpose || '';
    if (!options?.keepEditDelivery) {
      setEditDeliveryId('');
      if (next === 'receiving') setReceivingKey((k) => k + 1);
    }
    setActiveStation(stationCode);
    setScaleStation(stationCode);
    setRecentOpen(false);
    setCaptureBanner('');
    setStation(next);
  };

  const handleStepBack = () => {
    if (recentOpen) {
      setRecentOpen(false);
      return;
    }
    if (stepBackHandlerRef.current && stepBackHandlerRef.current()) {
      return;
    }
    setActiveStation('');
    setScaleStation('');
    setEditDeliveryId('');
    setCaptureBanner('');
    setStation(null);
  };

  const handleReturnHome = () => {
    setActiveStation('');
    setScaleStation('');
    setEditDeliveryId('');
    setCaptureBanner('');
    setStation(null);
    setRecentOpen(false);
  };

  const handleQuickCapture = async () => {
    if (!selectedDef || !selectedScale || !(weightKg > 0)) return;
    setCapturing(true);
    setCaptureBanner('');
    try {
      const purposeMap: Record<string, string> = {
        RECEIVING: 'RECEIVING',
        SORTING: station === 'sorting-entry' ? 'SORTING_ENTRY' : 'SORTING_OUTPUT',
      };
      const m = await captureMeasurement({
        purpose: purposeMap[selectedDef.scalePurpose] || 'RECEIVING',
        rawReadingKg: weightKg,
      });
      setCaptureBanner(`وزن ${m.weightKg.toFixed(3)} kg با شناسه ${m.id} در سرور ثبت شد.`);
    } catch (err) {
      setCaptureBanner(translateOperationalError(err));
    } finally {
      setCapturing(false);
    }
  };

  const hasScale = devices.some((d) => d.type === 'SCALE' && d.status === 'ACTIVE');
  const hasScanner = devices.some((d) => d.type === 'SCANNER' && d.status === 'ACTIVE');
  const hasPrinter = devices.some((d) => d.type === 'PRINTER' && d.status === 'ACTIVE');
  const primaryRole = claims.roles?.[0] ? roleLabel(claims.roles[0]) : 'اپراتور';
  const operatorName = claims.name || claims.username || claims.sub || 'اپراتور';
  const stationIdx = selectedDef ? WEB_TERMINAL_STATIONS.findIndex((s) => s.id === selectedDef.id) + 1 : 0;
  const inWorkspace = Boolean(station || recentOpen);

  return (
    <div className="web-terminal-mode flex min-h-0 flex-1 flex-col overflow-hidden bg-[#f2f6f4]" dir="rtl">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#d4e1db] bg-[#144338] px-4 py-2 text-white">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <span className="rounded-md bg-[#c6a45c] px-2 py-0.5 text-[12px] font-extrabold text-[#17342d]">
            حالت ترمینال
          </span>
          {inWorkspace ? (
            <div className="min-w-0">
              <span className="text-[12px] text-[#b7d6ca]">
                {recentOpen ? 'بخش جداگانه' : `ایستگاه ${String(stationIdx).padStart(2, '0')} از ${WEB_TERMINAL_STATIONS.length}`}
              </span>
              <span className="mx-1.5 text-white/40">·</span>
              <b className="text-[15px] text-white">
                {recentOpen ? 'تحویل‌های اخیر' : selectedDef?.label}
              </b>
            </div>
          ) : (
            <div className="min-w-0 text-[13px] text-[#d8ebe4]">
              <b className="text-white">{operatorName}</b> · {primaryRole} ·{' '}
              <span className="font-mono text-[#a9c9bd]" dir="ltr">{deviceId || 'LOCAL-WEB-01'}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[12px] text-[#b7d6ca]">
            <span className={hasScanner ? 'text-[#77dda9]' : 'text-[#fca5a5]'}>● اسکنر</span>
            <span className={hasScale ? 'text-[#77dda9]' : 'text-[#fca5a5]'}>● باسکول</span>
            <span className={hasPrinter ? 'text-[#77dda9]' : 'text-[#fca5a5]'}>● چاپگر</span>
            {hardwareConnected && (
              <span className="border-r border-white/15 pr-2 font-mono text-[#62e5ad]" dir="ltr">
                {scaleHost || 'NET'}
              </span>
            )}
          </span>

          {inWorkspace && (
            <>
              {!recentOpen && (
                <button
                  type="button"
                  onClick={handleStepBack}
                  className="min-h-[34px] whitespace-nowrap rounded-lg border border-[#c6a45c]/70 bg-white/10 px-3 text-[13px] font-bold text-white hover:bg-white/20"
                >
                  → بازگشت
                </button>
              )}
              <button
                type="button"
                onClick={handleReturnHome}
                className="min-h-[34px] whitespace-nowrap rounded-lg border border-[#78a99a] px-3 text-[13px] font-bold text-white hover:bg-white/10"
              >
                انتخاب ایستگاه دیگر
              </button>
            </>
          )}
        </div>
      </div>

      {!inWorkspace ? (
        <div className="min-h-0 flex-1 overflow-auto p-4 sm:p-5">
          <div className="mx-auto w-full max-w-[1220px] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#d5e2dc] bg-white px-4 py-3 shadow-sm">
              <div>
                <h2 className="text-[18px] font-extrabold text-[#17342d]">ایستگاه‌های عملیاتی ترمینال در وب</h2>
                <p className="text-[13px] text-[#4d5f58]">
                  ایستگاه‌های فعال در این فاز: دریافت، تحویل‌های اخیر، ورود به سورتینگ و خروج از سورتینگ
                </p>
              </div>
              <StatusBadge
                text={hardwareConnected ? 'باسکول شبکه‌ای متصل' : 'آماده اتصال باسکول شبکه‌ای / وزن نمونه'}
                tone={hardwareConnected ? 'good' : 'warn'}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <button
                type="button"
                aria-label="تحویل‌های اخیر"
                onClick={() => setRecentOpen(true)}
                className="group flex min-h-[126px] flex-col items-center justify-center rounded-2xl border border-[#d5e2dc] bg-white p-4 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-[#176b50] hover:shadow-md"
              >
                <span className="mb-3 grid h-12 w-12 place-items-center rounded-xl bg-[#e4f3ed] text-[#176b50]">
                  <StationGlyph id="recent" />
                </span>
                <b className="text-[15px] leading-6 text-[#17342d] group-hover:text-[#176b50]">تحویل‌های اخیر</b>
              </button>

              {WEB_TERMINAL_STATIONS.map((item) => {
                const locked = !isWebTerminalStationAllowed(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={item.label}
                    disabled={locked}
                    title={locked ? 'در این فاز تا خروج از سورتینگ فعال است' : undefined}
                    onClick={() => handleSelectStation(item.id)}
                    className={`group flex min-h-[126px] flex-col items-center justify-center rounded-2xl border border-[#d5e2dc] bg-white p-4 text-center shadow-sm transition ${
                      locked
                        ? 'cursor-not-allowed opacity-40'
                        : 'hover:-translate-y-0.5 hover:border-[#176b50] hover:shadow-md'
                    }`}
                  >
                    <span className="mb-3 grid h-12 w-12 place-items-center rounded-xl bg-[#e4f3ed] text-[#176b50]">
                      <StationGlyph id={item.id} />
                    </span>
                    <b className="text-[15px] leading-6 text-[#17342d] group-hover:text-[#176b50]">
                      {item.label}
                    </b>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : recentOpen ? (
        <div className="min-h-0 flex-1 overflow-auto p-4 sm:p-5">
          <WebRecentDeliveriesView
            onEdit={(id) => {
              setEditDeliveryId(id);
              setReceivingKey((k) => k + 1);
              handleSelectStation('receiving', { keepEditDelivery: true });
            }}
          />
        </div>
      ) : station ? (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden" data-web-terminal-station={station}>
          <TerminalSharedScaleBar
            stationLabel={selectedDef?.label}
            onCapture={handleQuickCapture}
            capturing={capturing}
            showNetworkHostConfig
          />
          {captureBanner && (
            <div className="px-4 pt-2">
              <NoticeBanner tone="info" onClose={() => setCaptureBanner('')}>{captureBanner}</NoticeBanner>
            </div>
          )}
          <div className="web-terminal-workspace min-h-0 flex-1 overflow-auto p-3 sm:p-5">
            <div className="mx-auto w-full max-w-[1220px]">
              <WebTerminalStationHost
                station={station}
                receivingKey={receivingKey}
                initialDeliveryId={editDeliveryId}
                onRegisterStepBack={registerStepBack}
                onEditDeliveryHandled={() => setEditDeliveryId('')}
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

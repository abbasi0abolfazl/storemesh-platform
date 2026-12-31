import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../core/auth';
import { roleLabel, translateOperationalError } from '../core/format';
import { ScaleProvider, useLiveScale } from '../core/scale';
import { TsMark } from '../shared/BrandMark';
import { TerminalSharedScaleBar } from '../shared/ScaleConsole';
import { ActionButton, ModalDialog, NoticeBanner } from '../shared/UIPrimitives';
import { RecentDeliveriesPanel } from './RecentDeliveriesPanel';
import { TERMINAL_STATIONS, TEST_TERMINAL_STATIONS, type TerminalStationId } from './stations';
import { StationSelector } from './StationSelector';
import { TerminalLogin } from './TerminalLogin';
import { cycleTerminalSelect, RaspberryTerminalStyles, TerminalAutoFit } from './TerminalTouchShell';
import { ReceivingStation } from './stations/ReceivingStation';
import {
  DryerOutputStation,
  FreezeDryEntryStation,
  FreezeDryOutputStation,
  FreezeOutputStation,
  SliceStation,
  SortingEntryStation,
  SortingExitStation,
  WashEntryStation,
  WashExitStation,
} from './stations/ProductionStations';
import { FreshExportStation, PackagingStation, ShippingStation } from './stations/PackagingShippingStations';

function TerminalWorkspace() {
  const { token, claims, deviceId, logout, setActiveStation } = useAuth();
  const { devices, setStation: setScaleStation, captureMeasurement, selectedScale, weightKg } = useLiveScale();

  const [station, setStation] = useState<TerminalStationId | null>(null);
  const [recentOpen, setRecentOpen] = useState(false);
  const [editDeliveryId, setEditDeliveryId] = useState('');
  const [receivingKey, setReceivingKey] = useState(0);
  const [initialScanCode, setInitialScanCode] = useState('');
  const [capturing, setCapturing] = useState(false);
  const [captureBanner, setCaptureBanner] = useState('');
  const stepBackHandlerRef = useRef<(() => boolean) | null>(null);
  const registerStepBack = useCallback((fn: (() => boolean) | null) => {
    stepBackHandlerRef.current = fn;
  }, []);

  const selectedDef = TERMINAL_STATIONS.find((s) => s.id === station);

  useEffect(() => {
    const stationCode = selectedDef?.scalePurpose || '';
    setActiveStation(stationCode);
    setScaleStation(stationCode);
  }, [selectedDef?.scalePurpose, setActiveStation, setScaleStation]);

  useEffect(() => {
    stepBackHandlerRef.current = null;
  }, [station, recentOpen]);

  useEffect(() => {
    const handlePointerDown = (event: Event) => cycleTerminalSelect(event);
    document.addEventListener('pointerdown', handlePointerDown, true);
    document.addEventListener('click', handlePointerDown, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
      document.removeEventListener('click', handlePointerDown, true);
    };
  }, []);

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
    setStation(null);
  };

  const handleSelectStation = (
    next: TerminalStationId,
    scanCode = '',
    options?: { keepEditDelivery?: boolean },
  ) => {
    if (!TEST_TERMINAL_STATIONS.includes(next)) return;
    const def = TERMINAL_STATIONS.find((s) => s.id === next);
    const stationCode = def?.scalePurpose || '';
    if (!options?.keepEditDelivery) {
      setEditDeliveryId('');
      if (next === 'receiving') setReceivingKey((k) => k + 1);
    }
    setActiveStation(stationCode);
    setScaleStation(stationCode);
    setRecentOpen(false);
    setInitialScanCode(scanCode);
    setStation(next);
  };

  const handleQuickCapture = async () => {
    if (!selectedDef || !selectedScale || !(weightKg > 0)) return;
    setCapturing(true);
    setCaptureBanner('');
    try {
      const purposeMap: Record<string, string> = {
        RECEIVING: 'RECEIVING',
        SORTING: station === 'sorting-entry' ? 'SORTING_ENTRY' : 'SORTING_OUTPUT',
        WASHING: 'WASH_OBSERVATION',
        SLICING: 'SLICE_OBSERVATION',
        DRYING: 'PRODUCTION_UNLOAD',
        FREEZE_DRYING: 'PRODUCTION_UNLOAD',
        PACKAGING: 'PACKAGING_CHECKPOINT',
        FRESH_EXPORT: 'FRESH_SHIPPING_BOX',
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
  const stationIdx = selectedDef ? TERMINAL_STATIONS.findIndex((s) => s.id === selectedDef.id) + 1 : 0;
  const operatorName = claims.name || claims.username || claims.sub || 'اپراتور';

  // Remember this operator on the device so the login screen can offer the
  // account list (name/role/username) like the prototype. No credentials stored.
  useEffect(() => {
    if (!token || !claims.username) return;
    try {
      const key = 'tstock.terminal.accounts';
      const list = JSON.parse(localStorage.getItem(key) || '[]');
      const entry = { name: operatorName, role: primaryRole, username: claims.username };
      const next = [entry, ...list.filter((a: any) => a.username !== entry.username)].slice(0, 6);
      localStorage.setItem(key, JSON.stringify(next));
    } catch { /* storage unavailable */ }
  }, [token, claims.username, operatorName, primaryRole]);
  const inWorkspace = Boolean(token && (station || recentOpen));

  return (
    <div className="raspberry-terminal flex h-[100dvh] min-h-0 w-full flex-col overflow-hidden bg-[#f2f6f4]" dir="rtl">
      <RaspberryTerminalStyles />
      {token && (
      <header
        className={`raspberry-terminal-header flex min-h-16 shrink-0 items-center justify-between gap-4 bg-[#0f382f] px-6 text-white ${
          inWorkspace ? 'raspberry-workspace-header' : ''
        }`}
      >
        <div className="flex min-w-0 items-center gap-4">
          <div className="terminal-header-logo h-11 w-10 shrink-0">
            <TsMark className="h-full w-full" />
          </div>
          {inWorkspace ? (
            <>
              <div className="terminal-header-brand hidden sm:block">
                <b className="block text-[17px] text-white">TStock</b>
                <span className="font-mono text-[12px] text-[#a9c9bd]">{deviceId}</span>
              </div>
              <span className="terminal-header-divider hidden h-7 w-px bg-white/15 sm:block" aria-hidden="true" />
              <div className="terminal-workspace-title min-w-0">
                <small className="block text-[12px] text-[#9fc4b6]">
                  {recentOpen ? 'بخش جداگانه' : `ایستگاه ${String(stationIdx).padStart(2, '0')} از ${TERMINAL_STATIONS.length}`}
                </small>
                <h1 className="block truncate text-[17px] font-bold text-white">
                  {recentOpen ? 'تحویل‌های اخیر' : selectedDef?.label}
                </h1>
              </div>
            </>
          ) : (
            <div className="min-w-0">
              <b className="block truncate text-[18px] text-white">ترمینال ایستگاهی TStock</b>
              <span className="block truncate text-[14px] text-[#a9c9bd]">
                {!token ? `${deviceId} · در انتظار ورود` : `${operatorName} · ${primaryRole}`}
              </span>
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {inWorkspace && (
            <span className="hidden h-11 max-w-[110px] items-center truncate rounded-lg bg-white/10 px-3 text-[13px] text-[#d8ebe4] md:inline-flex">
              {operatorName}
            </span>
          )}
          {token && (
            <span className="raspberry-device-badges inline-flex h-11 items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 text-[13px] text-[#9fc4b6] lg:gap-3">
              <span className={hasScanner ? 'text-[#77dda9]' : 'text-[#fca5a5]'}>● اسکنر</span>
              <span className={hasScale ? 'text-[#77dda9]' : 'text-[#fca5a5]'}>● باسکول</span>
              <span className={hasPrinter ? 'text-[#77dda9]' : 'text-[#fca5a5]'}>● چاپگر</span>
            </span>
          )}
          {inWorkspace && (
            <>
              {!recentOpen && (
              <button
                type="button"
                onClick={handleStepBack}
                className="inline-flex h-11 items-center whitespace-nowrap rounded-lg border border-[#c6a45c]/70 bg-white/10 px-3 text-[13px] font-bold text-white hover:bg-white/20"
              >
                → بازگشت
              </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setActiveStation('');
                  setScaleStation('');
                  setEditDeliveryId('');
                  setStation(null);
                  setRecentOpen(false);
                }}
                className="inline-flex h-11 items-center whitespace-nowrap rounded-lg border border-[#78a99a] px-3 text-[13px] font-bold text-white hover:bg-white/10"
              >
                انتخاب ایستگاه دیگر
              </button>
            </>
          )}
          {token && (
            <>
              <button
                type="button"
                onClick={() => {
                  setActiveStation('');
                  setScaleStation('');
                  setEditDeliveryId('');
                  setStation(null);
                  setRecentOpen(false);
                  logout();
                }}
                className="inline-flex h-11 items-center whitespace-nowrap rounded-lg bg-[#c6a45c] px-3 text-[13px] font-bold text-[#17342d]"
              >
                خروج اپراتور
              </button>
            </>
          )}
        </div>
      </header>
      )}

      {!token ? (
        <TerminalLogin />
      ) : recentOpen ? (
        <RecentDeliveriesPanel
          onEdit={(id) => {
            setEditDeliveryId(id);
            setReceivingKey((k) => k + 1);
            handleSelectStation('receiving', '', { keepEditDelivery: true });
          }}
        />
      ) : !station ? (
        <StationSelector onSelect={handleSelectStation} onRecent={() => setRecentOpen(true)} />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden" data-terminal-station={station}>
          <TerminalSharedScaleBar
            stationLabel={selectedDef?.label}
            onCapture={handleQuickCapture}
            capturing={capturing}
          />
          {captureBanner && (
            <div className="px-4 pt-2">
              <NoticeBanner tone="info" onClose={() => setCaptureBanner('')}>{captureBanner}</NoticeBanner>
            </div>
          )}
          <TerminalAutoFit stationKey={station}>
            {station === 'receiving' && (
              <ReceivingStation
                key={receivingKey}
                initialScanCode={initialScanCode}
                initialDeliveryId={editDeliveryId}
                terminalMode
                onRegisterStepBack={registerStepBack}
                onEditDeliveryHandled={() => setEditDeliveryId('')}
              />
            )}
            {station === 'sorting-entry' && <SortingEntryStation onRegisterStepBack={registerStepBack} />}
            {station === 'sorting-exit' && <SortingExitStation onRegisterStepBack={registerStepBack} />}
            {station === 'wash-entry' && <WashEntryStation />}
            {station === 'wash-exit' && <WashExitStation />}
            {station === 'slice' && <SliceStation />}
            {station === 'freeze-output' && <FreezeOutputStation />}
            {station === 'dryer-output' && <DryerOutputStation />}
            {station === 'freeze-dry-entry' && <FreezeDryEntryStation />}
            {station === 'freeze-dry-output' && <FreezeDryOutputStation />}
            {station === 'packaging' && <PackagingStation terminalMode />}
            {station === 'fresh-export' && <FreshExportStation terminalMode />}
            {station === 'shipping' && <ShippingStation terminalMode />}
          </TerminalAutoFit>
        </div>
      )}

    </div>
  );
}

export default function TerminalApp() {
  return (
    <ScaleProvider>
      <TerminalWorkspace />
    </ScaleProvider>
  );
}

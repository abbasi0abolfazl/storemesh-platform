import React, { useEffect, useState } from 'react';
import { useAuth } from '../core/auth';
import { roleLabel, translateOperationalError } from '../core/format';
import { ScaleProvider, useLiveScale } from '../core/scale';
import { TerminalSharedScaleBar } from '../shared/ScaleConsole';
import { ActionButton, ModalDialog, NoticeBanner } from '../shared/UIPrimitives';
import { TERMINAL_STATIONS, type TerminalStationId } from './stations';
import { StationSelector } from './StationSelector';
import { TerminalLogin } from './TerminalLogin';
import { ReceivingStation } from './stations/ReceivingStation';
import { CyclesStation, ProcessingStation, SortingStation } from './stations/ProductionStations';
import { FreshExportStation, PackagingStation, ShippingStation } from './stations/PackagingShippingStations';
import { ConsumablesStation, QualityStation, TransferStation } from './stations/QualityTransferConsumablesStations';

function TerminalWorkspace() {
  const { token, claims, deviceId, logout, changePassword } = useAuth();
  const { devices, setStation: setScaleStation, captureMeasurement, selectedScale, weightKg } = useLiveScale();

  const [station, setStation] = useState<TerminalStationId | null>(null);
  const [initialScanCode, setInitialScanCode] = useState('');
  const [pwOpen, setPwOpen] = useState(false);
  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwMsg, setPwMsg] = useState('');
  const [capturing, setCapturing] = useState(false);
  const [captureBanner, setCaptureBanner] = useState('');

  const selectedDef = TERMINAL_STATIONS.find((s) => s.id === station);

  useEffect(() => {
    setScaleStation(selectedDef?.scalePurpose || '');
  }, [selectedDef?.scalePurpose, setScaleStation]);

  const handleSelectStation = (next: TerminalStationId, scanCode = '') => {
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

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg('');
    try {
      await changePassword(curPw, newPw);
      setPwOpen(false);
      setCurPw('');
      setNewPw('');
    } catch (err) {
      setPwMsg(translateOperationalError(err));
    }
  };

  const hasScale = devices.some((d) => d.type === 'SCALE' && d.status === 'ACTIVE');
  const hasScanner = devices.some((d) => d.type === 'SCANNER' && d.status === 'ACTIVE');
  const hasPrinter = devices.some((d) => d.type === 'PRINTER' && d.status === 'ACTIVE');
  const primaryRole = claims.roles?.[0] ? roleLabel(claims.roles[0]) : 'اپراتور';
  const stationIdx = selectedDef ? TERMINAL_STATIONS.findIndex((s) => s.id === selectedDef.id) + 1 : 0;

  return (
    <div className="flex h-screen min-h-0 w-full flex-col overflow-hidden bg-[#f2f6f4]" dir="rtl">
      <header className="flex min-h-16 shrink-0 items-center justify-between gap-3 bg-[#0f382f] px-4 text-white sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {token && station && (
            <button
              type="button"
              onClick={() => setStation(null)}
              className="rounded-lg border border-[#78a99a] px-3 py-1.5 text-[12px] font-bold text-white hover:bg-white/10"
            >
              → بازگشت
            </button>
          )}
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#c6a45c] text-[12px] font-extrabold text-[#17342d]">
            SM
          </div>
          {token && selectedDef ? (
            <div className="min-w-0">
              <small className="block text-[10px] text-[#9fc4b6]">
                ایستگاه {String(stationIdx).padStart(2, '0')} از {TERMINAL_STATIONS.length} · {deviceId}
              </small>
              <b className="block truncate text-[15px]">{selectedDef.label}</b>
            </div>
          ) : (
            <div className="min-w-0">
              <b className="block truncate text-[15px]">ترمینال ایستگاهی StoreMesh</b>
              <span className="block truncate text-[11px] text-[#a9c9bd]">
                {!token ? `${deviceId} · در انتظار ورود` : `${claims.sub || 'اپراتور'} · ${primaryRole}`}
              </span>
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {token && (
            <span className="hidden rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] text-[#9fc4b6] lg:inline-flex lg:gap-3">
              <span className={hasScanner ? 'text-[#77dda9]' : 'text-[#fca5a5]'}>● اسکنر</span>
              <span className={hasScale ? 'text-[#77dda9]' : 'text-[#fca5a5]'}>● باسکول</span>
              <span className={hasPrinter ? 'text-[#77dda9]' : 'text-[#fca5a5]'}>● چاپگر</span>
            </span>
          )}
          {token && (
            <>
              <button
                type="button"
                onClick={() => setPwOpen(true)}
                className="rounded-lg border border-[#78a99a] px-3 py-2 text-[12px] font-bold text-white hover:bg-white/10"
              >
                تغییر رمز
              </button>
              <button
                type="button"
                onClick={() => { setStation(null); logout(); }}
                className="rounded-lg bg-[#c6a45c] px-4 py-2 text-[12px] font-bold text-[#17342d]"
              >
                خروج اپراتور
              </button>
            </>
          )}
        </div>
      </header>

      {!token ? (
        <TerminalLogin />
      ) : !station ? (
        <StationSelector onSelect={handleSelectStation} />
      ) : (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden" data-terminal-station={station}>
          <TerminalSharedScaleBar
            stationLabel={selectedDef?.label}
            onCapture={handleQuickCapture}
            capturing={capturing}
          />
          {captureBanner && (
            <div className="px-4 pt-2">
              <NoticeBanner tone="info">{captureBanner}</NoticeBanner>
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-auto">
            {station === 'receiving' && <ReceivingStation initialScanCode={initialScanCode} />}
            {station === 'sorting' && <SortingStation />}
            {station === 'washing' && <ProcessingStation process="WASH" />}
            {station === 'slicing' && <ProcessingStation process="SLICE" />}
            {station === 'freeze' && <CyclesStation cycleType="FREEZE" />}
            {station === 'drying' && <CyclesStation cycleType="DRY" />}
            {station === 'freeze-dry' && <CyclesStation cycleType="FREEZE_DRY" />}
            {station === 'packaging' && <PackagingStation />}
            {station === 'fresh-export' && <FreshExportStation />}
            {station === 'shipping' && <ShippingStation />}
            {station === 'quality' && <QualityStation />}
            {station === 'transfer' && <TransferStation />}
            {station === 'consumables' && <ConsumablesStation />}
          </div>
        </div>
      )}

      <ModalDialog open={pwOpen} title="تغییر رمز عبور" onClose={() => setPwOpen(false)} maxWidthClass="max-w-[420px]">
        <form onSubmit={handlePasswordSubmit} className="space-y-3">
          {pwMsg && <NoticeBanner tone="error">{pwMsg}</NoticeBanner>}
          <label className="block text-[12px] font-bold text-[#425b52]">
            رمز فعلی
            <input
              type="password"
              required
              value={curPw}
              onChange={(e) => setCurPw(e.target.value)}
              dir="ltr"
              className="mt-1 h-10 w-full rounded-lg border border-[#cbd9d3] px-3"
            />
          </label>
          <label className="block text-[12px] font-bold text-[#425b52]">
            رمز جدید (حداقل ۸ کاراکتر)
            <input
              type="password"
              required
              minLength={8}
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              dir="ltr"
              className="mt-1 h-10 w-full rounded-lg border border-[#cbd9d3] px-3"
            />
          </label>
          <ActionButton type="submit" fullWidth>ثبت رمز جدید</ActionButton>
        </form>
      </ModalDialog>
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

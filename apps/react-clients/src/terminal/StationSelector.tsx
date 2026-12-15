import React, { useEffect, useState } from 'react';
import { useAuth } from '../core/auth';
import { translateOperationalError } from '../core/format';
import { useScannerField } from '../core/scanner';
import { ScannerInput } from '../shared/ScannerInput';
import { NoticeBanner, StatusBadge } from '../shared/UIPrimitives';
import { isStationAllowedInTestMode, mapTaskToStation, TERMINAL_STATIONS, type TerminalStationId } from './stations';

import receivingIcon from './station-icons/receiving.png';
import sortingEntryIcon from './station-icons/sorting-entry.png';
import sortingExitIcon from './station-icons/sorting-exit.png';
import washEntryIcon from './station-icons/wash-entry.png';
import washExitIcon from './station-icons/wash-exit.png';
import sliceIcon from './station-icons/slice.png';
import freezeOutputIcon from './station-icons/freeze-output.png';
import dryerOutputIcon from './station-icons/dryer-output.png';
import freezeDryEntryIcon from './station-icons/freeze-dry-entry.png';
import freezeDryOutputIcon from './station-icons/freeze-dry-output.png';
import packagingIcon from './station-icons/packaging.png';
import freshExportIcon from './station-icons/fresh-export.png';
import shippingIcon from './station-icons/shipping.png';

const STATION_ICONS: Record<TerminalStationId, string> = {
  receiving: receivingIcon,
  'sorting-entry': sortingEntryIcon,
  'sorting-exit': sortingExitIcon,
  'wash-entry': washEntryIcon,
  'wash-exit': washExitIcon,
  slice: sliceIcon,
  'freeze-output': freezeOutputIcon,
  'dryer-output': dryerOutputIcon,
  'freeze-dry-entry': freezeDryEntryIcon,
  'freeze-dry-output': freezeDryOutputIcon,
  packaging: packagingIcon,
  'fresh-export': freshExportIcon,
  shipping: shippingIcon,
};

export function StationSelector({
  onSelect,
  onRecent,
}: {
  onSelect: (station: TerminalStationId, initialScanCode?: string) => void;
  onRecent?: () => void;
}) {
  const { api, ensureSession } = useAuth();
  const priorityScanner = useScannerField('');
  const [recommended, setRecommended] = useState<any>(null);
  const [myTasks, setMyTasks] = useState<any[]>([]);
  const [scanMsg, setScanMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const sid = await ensureSession();
        const [rec, tasks] = await Promise.all([
          api.recommendedTask(sid),
          api.myTasks(sid).catch(() => []),
        ]);
        if (!cancelled) {
          setRecommended(rec);
          setMyTasks(tasks);
        }
      } catch {
        // non-blocking
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, ensureSession]);

  const handlePriorityScan = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = priorityScanner.value.trim();
    if (!code) {
      setScanMsg('ابتدا QR سبد، بچ یا کد وظیفه را اسکن کنید.');
      return;
    }
    setBusy(true);
    setScanMsg('');
    try {
      const sid = await ensureSession();
      const tasks = myTasks.length ? myTasks : await api.myTasks(sid);
      const matched =
        tasks.find((t: any) =>
          [t.code, t.id, t.batchCode, t.containerCode, t.targetCode]
            .filter(Boolean)
            .some((v) => String(v).toUpperCase() === code.toUpperCase()),
        ) || recommended;

      if (matched) {
        if (!matched.assignedTo) {
          await api.claimTask(matched.id, sid).catch(() => undefined);
        }
        const targetStation = mapTaskToStation(matched) || 'receiving';
        onSelect(targetStation, code);
        return;
      }
      onSelect('receiving', code);
    } catch (err) {
      setScanMsg(translateOperationalError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="raspberry-station-selector flex min-h-0 flex-1 flex-col overflow-hidden bg-[#f2f6f4] p-3" dir="rtl">
      <div className="mx-auto flex min-h-0 w-full max-w-[1280px] flex-1 flex-col gap-2">
        <details className="terminal-priority-bar shrink-0 rounded-2xl border border-[#d5e2dc] bg-white p-3.5 shadow-sm">
          <summary className="flex cursor-pointer items-center justify-between gap-3 text-[13px] font-bold text-[#17342d]">
            <span>⌗ شروع روند اولویت با اسکن QR</span>
            {recommended ? (
              <StatusBadge
                text={`پیشنهاد بعدی: ${recommended.title || recommended.code || recommended.type}`}
                tone="good"
              />
            ) : (
              <span className="text-[11px] font-normal text-[#718079]">
                اسکن کد سبد / بچ / وظیفه برای ورود مستقیم به ایستگاه
              </span>
            )}
          </summary>
          <form onSubmit={handlePriorityScan} className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <ScannerInput
                label="کد QR سبد / بچ / وظیفه"
                scanner={priorityScanner}
                placeholder="QR را اسکن کنید..."
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="h-11 rounded-xl bg-[#176b50] px-5 text-[13px] font-bold text-white hover:bg-[#14573f] disabled:opacity-50"
            >
              {busy ? 'در حال بررسی...' : 'شروع کار اولویت‌دار'}
            </button>
          </form>
          {scanMsg && (
            <div className="mt-2">
              <NoticeBanner tone="warn">{scanMsg}</NoticeBanner>
            </div>
          )}
        </details>

        <section className="flex min-h-0 flex-1 flex-col">
          <div className="terminal-station-grid mx-auto grid min-h-0 w-full flex-1 grid-cols-2 gap-2 sm:grid-cols-5 sm:auto-rows-fr">
            {onRecent && (
              <button
                type="button"
                aria-label="تحویل‌های اخیر"
                onClick={onRecent}
                className="terminal-station-card group flex min-h-[122px] flex-col items-center justify-center rounded-2xl border border-[#d5e2dc] bg-white p-3 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-[#176b50] hover:shadow-lg"
              >
                <span className="mb-3 grid h-12 w-12 place-items-center rounded-xl bg-[#e4f3ed] text-[24px] text-[#176b50]">
                  ↟
                </span>
                <b className="text-[15px] leading-6 text-[#17342d] group-hover:text-[#176b50]">تحویل‌های اخیر</b>
              </button>
            )}
            {TERMINAL_STATIONS.map((station) => {
              const locked = !isStationAllowedInTestMode(station.id);
              return (
              <button
                key={station.id}
                type="button"
                aria-label={station.label}
                disabled={locked}
                onClick={() => onSelect(station.id)}
                className={`terminal-station-card group flex min-h-[122px] flex-col items-center justify-center rounded-2xl border border-[#d5e2dc] bg-white p-3 text-center shadow-sm transition ${locked ? 'cursor-not-allowed opacity-40' : 'hover:-translate-y-0.5 hover:border-[#176b50] hover:shadow-lg'}`}
              >
                <span className="mb-3 grid h-12 w-12 place-items-center rounded-xl bg-[#e4f3ed]">
                  <img src={STATION_ICONS[station.id]} alt="" className="h-9 w-9 object-contain" />
                </span>
                <b className="text-[15px] leading-6 text-[#17342d] group-hover:text-[#176b50]">
                  {station.label}
                </b>
              </button>
              );
            })}
          </div>
          <p className="terminal-icons-credit mt-2 text-center text-[9px] text-[#8aa79b]">
            Icons by{' '}
            <a href="https://icons8.com" target="_blank" rel="noreferrer" className="underline">
              Icons8
            </a>
          </p>
        </section>
      </div>
    </main>
  );
}

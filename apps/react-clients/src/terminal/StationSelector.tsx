import React, { useEffect, useState } from 'react';
import { useAuth } from '../core/auth';
import { translateOperationalError } from '../core/format';
import { useScannerField } from '../core/scanner';
import { ScannerInput } from '../shared/ScannerInput';
import { NoticeBanner, StatusBadge } from '../shared/UIPrimitives';
import { mapTaskToStation, TERMINAL_STATIONS, type TerminalStationId } from './stations';

export function StationSelector({
  onSelect,
}: {
  onSelect: (station: TerminalStationId, initialScanCode?: string) => void;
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
    return () => { cancelled = true; };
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
      // Fallback: open receiving with scanned code preserved
      onSelect('receiving', code);
    } catch (err) {
      setScanMsg(translateOperationalError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-0 flex-1 overflow-auto bg-[#f2f6f4] p-4" dir="rtl">
      <div className="mx-auto max-w-[1280px] space-y-4">
        <details className="rounded-2xl border border-[#d5e2dc] bg-white p-3.5 shadow-sm">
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

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {TERMINAL_STATIONS.map((station, index) => (
            <button
              key={station.id}
              type="button"
              aria-label={station.label}
              onClick={() => onSelect(station.id)}
              className="group flex flex-col items-center justify-center rounded-2xl border border-[#d5e2dc] bg-white p-4 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-[#176b50] hover:shadow-lg"
            >
              <span className="mb-2.5 grid h-9 w-9 place-items-center rounded-xl bg-[#e4f3ed] font-mono text-[13px] font-bold text-[#176b50]">
                {String(index + 1).padStart(2, '0')}
              </span>
              <b className="text-[15px] leading-6 text-[#17342d] group-hover:text-[#176b50]">
                {station.label}
              </b>
              <small className="mt-1 line-clamp-2 text-[11px] text-[#718079]">
                {station.description}
              </small>
            </button>
          ))}
        </section>
      </div>
    </main>
  );
}

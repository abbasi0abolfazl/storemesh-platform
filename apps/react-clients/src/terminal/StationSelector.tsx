import React from 'react';
import { TERMINAL_STATIONS, TEST_TERMINAL_STATIONS, type TerminalStationId } from './stations';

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
  return (
    <main className="raspberry-station-selector flex min-h-0 flex-1 flex-col overflow-hidden bg-[#f2f6f4] p-3" dir="rtl">
      <h1 className="sr-only">انتخاب ایستگاه کاری ترمینال</h1>
      <div className="mx-auto flex min-h-0 w-full max-w-[1280px] flex-1 flex-col gap-2">
        <section className="flex min-h-0 flex-1 flex-col">
          <div className="terminal-station-grid mx-auto grid min-h-0 w-full flex-1 grid-cols-2 gap-2 sm:grid-cols-5 sm:auto-rows-fr">
            {onRecent && (
              <button
                type="button"
                aria-label="تحویل‌های اخیر"
                onClick={onRecent}
                className="terminal-station-card group flex min-h-[122px] flex-col items-center justify-center rounded-2xl border border-[#d5e2dc] bg-white p-3 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-[#176b50] hover:shadow-lg"
              >
                <span aria-hidden="true" className="mb-3 grid h-[52px] w-12 place-items-center rounded-xl bg-[#e4f3ed] text-[26px] text-[#176b50]">
                  ↟
                </span>
                <b className="text-[17px] leading-6 text-[#17342d] group-hover:text-[#176b50]">تحویل‌های اخیر</b>
              </button>
            )}
            {TERMINAL_STATIONS.map((station) => {
              const locked = !TEST_TERMINAL_STATIONS.includes(station.id);
              return (
              <button
                key={station.id}
                type="button"
                aria-label={station.label}
                disabled={locked}
                onClick={() => onSelect(station.id)}
                className={`terminal-station-card group flex min-h-[122px] flex-col items-center justify-center rounded-2xl border border-[#d5e2dc] bg-white p-3 text-center shadow-sm transition ${locked ? 'cursor-not-allowed opacity-40' : 'hover:-translate-y-0.5 hover:border-[#176b50] hover:shadow-lg'}`}
              >
                <span className="mb-3 grid h-[52px] w-12 place-items-center rounded-xl bg-[#e4f3ed]">
                  <img src={STATION_ICONS[station.id]} alt="" className="h-10 w-9 object-contain" />
                </span>
                <b className="text-[17px] leading-6 text-[#17342d] group-hover:text-[#176b50]">
                  {station.label}
                </b>
              </button>
              );
            })}
          </div>
          <p className="terminal-icons-credit mt-2 text-center text-[11px] text-[#4d5f58]">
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

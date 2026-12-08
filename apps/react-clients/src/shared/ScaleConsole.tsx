import React from 'react';
import { isLocalTestHost } from '../core/env';
import { useLiveScale } from '../core/scale';

const fmt3 = (v: number) => (Number.isFinite(v) ? v.toFixed(3) : '0.000');

export function TerminalSharedScaleBar({
  stationLabel,
  onCapture,
  capturing = false,
}: {
  stationLabel?: string;
  onCapture?: () => void;
  capturing?: boolean;
}) {
  const {
    stationScales,
    selectedScale,
    setScaleId,
    weightKg,
    setWeightKg,
    tareKg,
    activeCode,
    stable,
    hardwareConnected,
    zero,
    tare,
  } = useLiveScale();

  const allowLocalTestInput = isLocalTestHost() && !hardwareConnected;

  return (
    <section
      className="terminal-shared-scale shrink-0 border-b border-[#245849] bg-[#07231a] p-2.5 text-white"
      dir="rtl"
      aria-label="باسکول مشترک ترمینال"
    >
      <div className="grid items-stretch gap-2 md:grid-cols-[1.2fr_.9fr_1fr_auto]">
        <div className="flex min-w-0 flex-col justify-center rounded-lg border border-[#255b49] bg-[#0b3025] px-3 py-1.5">
          <div className="flex items-center justify-between gap-2">
            <small className="text-[10px] text-[#8fb8aa]">
              باسکول مشترک{stationLabel ? ` · ${stationLabel}` : ''}
            </small>
            <select
              aria-label="انتخاب باسکول"
              value={selectedScale?.id || ''}
              onChange={(e) => setScaleId(e.target.value)}
              className="rounded border border-[#2f6b56] bg-[#041711] px-2 py-0.5 text-[11px] text-[#c9f7e4] outline-none"
            >
              {stationScales.length ? (
                stationScales.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} {s.assignedStation ? `(${s.assignedStation})` : ''}
                  </option>
                ))
              ) : (
                <option value="">باسکول فعالی ثبت نشده</option>
              )}
            </select>
          </div>
          <b className="mt-0.5 truncate font-mono text-[13px] text-[#62e5ad]">
            {activeCode || 'در انتظار اسکن'}
          </b>
          <small className="truncate text-[10px] text-[#8fb8aa]">
            تار: {fmt3(tareKg)} kg · {stable ? 'پایدار ±0.002 kg' : 'در حال تثبیت'}
          </small>
        </div>

        <div className="flex flex-col justify-center rounded-lg border border-[#255b49] bg-[#0b3025] px-3 py-1.5">
          <small className="text-[10px] text-[#8fb8aa]">اتصال باسکول</small>
          <b className="text-[12px] text-[#62e5ad]">
            {selectedScale ? `● ${selectedScale.code} آنلاین` : '○ بدون باسکول'}
          </b>
          <div className="mt-1 flex items-center gap-1.5">
            <button
              type="button"
              onClick={zero}
              className="rounded border border-[#2f6b56] bg-[#041711] px-2 py-0.5 text-[10px] font-bold text-[#c9f7e4] hover:bg-[#103c2f]"
            >
              ZERO
            </button>
            <button
              type="button"
              onClick={tare}
              className="rounded border border-[#2f6b56] bg-[#041711] px-2 py-0.5 text-[10px] font-bold text-[#c9f7e4] hover:bg-[#103c2f]"
            >
              TARE
            </button>
          </div>
        </div>

        <div className="flex flex-col justify-center rounded-lg border border-[#255b49] bg-[#041711] px-3 py-1.5">
          <div className="flex items-center justify-between gap-2">
            <small className="text-[10px] text-[#8fb8aa]">وزن آنلاین</small>
            {allowLocalTestInput && (
              <div className="flex items-center gap-1">
                {[5, 12.5, 22.5].map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setWeightKg(w)}
                    className="rounded border border-[#245849] px-1.5 py-0.5 font-mono text-[9px] text-[#62e5ad] hover:bg-[#0b3025]"
                  >
                    {w}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-baseline justify-between gap-2" dir="ltr">
            <b className="font-mono text-[26px] leading-none text-white">{fmt3(weightKg)}</b>
            <span className="text-[11px] font-bold text-[#62e5ad]">kg</span>
          </div>
        </div>

        <div className="flex items-stretch gap-1.5">
          {allowLocalTestInput && (
            <input
              type="number"
              step="0.001"
              min="0"
              aria-label="وزن خوانش باسکول"
              value={weightKg || ''}
              onChange={(e) => setWeightKg(Number(e.target.value) || 0)}
              className="w-24 rounded-lg border border-[#2f6b56] bg-[#041711] px-2 text-center font-mono text-[13px] text-white outline-none"
              dir="ltr"
            />
          )}
          {onCapture && (
            <button
              type="button"
              disabled={capturing || !(weightKg > 0) || !selectedScale}
              onClick={onCapture}
              className="min-w-[116px] rounded-lg border border-[#36775f] bg-[#176b50] px-3 text-[12px] font-extrabold text-white transition hover:bg-[#1f8362] disabled:cursor-default disabled:opacity-35"
            >
              {capturing ? 'در حال ثبت...' : '↻ ثبت وزن'}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

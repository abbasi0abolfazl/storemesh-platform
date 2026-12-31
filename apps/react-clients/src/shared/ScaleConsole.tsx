import React, { useEffect, useState } from 'react';
import { useLiveScale } from '../core/scale';

const fmt3 = (v: number) => (Number.isFinite(v) ? v.toFixed(3) : '0.000');

export function TerminalSharedScaleBar({
  stationLabel,
  onCapture,
  capturing = false,
  showNetworkHostConfig = false,
}: {
  stationLabel?: string;
  onCapture?: () => void;
  capturing?: boolean;
  showNetworkHostConfig?: boolean;
}) {
  const {
    stationScales,
    selectedScale,
    setScaleId,
    scaleHost,
    setScaleHost,
    connectedScaleUrl,
    weightKg,
    rawReading,
    scaleCalibrated,
    setWeightKg,
    tareKg,
    activeCode,
    stable,
    hardwareConnected,
    zero,
    calibrate,
    tare,
  } = useLiveScale();

  const [hostDraft, setHostDraft] = useState(scaleHost);
  useEffect(() => {
    setHostDraft(scaleHost);
  }, [scaleHost]);

  const allowLocalTestInput = !hardwareConnected;

  return (
    <section
      className="terminal-shared-scale shrink-0 border-b border-[#245849] bg-[#07231a] p-1.5 text-white"
      dir="rtl"
      aria-label="باسکول مشترک ترمینال"
    >
      <div className="terminal-shared-scale-grid grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-[1.25fr_.85fr_1.05fr_auto] items-stretch">
        <div className="terminal-shared-scale-cell flex min-w-0 flex-col justify-center rounded-lg border border-[#255b49] bg-[#0b3025] px-2 py-1">
          <div className="flex items-center justify-between gap-1.5">
            <small className="truncate text-[12px] text-[#a6ccc0]">
              باسکول{stationLabel ? ` · ${stationLabel}` : ''}
            </small>
            <select
              aria-label="انتخاب باسکول"
              dir="ltr"
              value={selectedScale?.id || ''}
              onChange={(e) => setScaleId(e.target.value)}
              className="h-7 shrink-0 whitespace-nowrap rounded border border-[#2f6b56] bg-[#041711] px-2 text-[12px] text-[#c9f7e4] focus-visible:ring-2 focus-visible:ring-[#62e5ad]"
            >
              {stationScales.length ? (
                stationScales.map((s) => (
                  <option key={s.id} value={s.id} title={s.assignedStation || s.code}>
                    {s.code}
                  </option>
                ))
              ) : (
                <option value="">باسکول فعالی ثبت نشده</option>
              )}
            </select>
          </div>
          <b className="mt-0.5 truncate font-mono text-[14px] text-[#62e5ad]">
            {activeCode || 'در انتظار اسکن'}
          </b>
          <small className="truncate text-[11px] text-[#8fb8aa]">
            تار: {fmt3(tareKg)} kg · {stable ? 'پایدار ±0.002 kg' : 'در حال تثبیت'}
          </small>
        </div>

        <div className="terminal-shared-scale-cell flex flex-col justify-center rounded-lg border border-[#255b49] bg-[#0b3025] px-2 py-1">
          <small className="truncate text-[11px] text-[#8fb8aa]">اتصال باسکول</small>
          <b className="truncate text-[13px] text-[#62e5ad]">
            {selectedScale ? `● ${selectedScale.code} آنلاین` : '○ بدون باسکول'}
          </b>
          <div className="mt-1 flex items-center gap-1.5">
            <button
              type="button"
              onClick={zero}
              className="inline-flex h-7 min-w-[44px] items-center justify-center rounded border border-[#2f6b56] bg-[#041711] px-2 text-[12px] font-bold text-[#c9f7e4] hover:bg-[#103c2f] focus-visible:ring-2 focus-visible:ring-[#62e5ad]"
            >
              ZERO
            </button>
            <button
              type="button"
              onClick={tare}
              className="inline-flex h-7 min-w-[44px] items-center justify-center rounded border border-[#2f6b56] bg-[#041711] px-2 text-[12px] font-bold text-[#c9f7e4] hover:bg-[#103c2f] focus-visible:ring-2 focus-visible:ring-[#62e5ad]"
            >
              TARE
            </button>
          </div>
        </div>

        <div className="terminal-shared-scale-cell flex flex-col justify-center rounded-lg border border-[#255b49] bg-[#041711] px-2 py-1">
          <div className="flex items-center justify-between gap-1">
            <small className="text-[11px] text-[#a6ccc0]">وزن باسکول{hardwareConnected && !scaleCalibrated ? ' · کالیبره نشده' : ''}</small>
            {allowLocalTestInput && (
              <div className="flex items-center gap-1">
                {[5, 12.5, 22.5].map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setWeightKg(w)}
                    className="inline-flex h-7 min-w-[30px] items-center justify-center rounded border border-[#245849] px-1.5 font-mono text-[12px] font-bold text-[#62e5ad] hover:bg-[#0b3025] focus-visible:ring-2 focus-visible:ring-[#62e5ad]"
                  >
                    {w}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-baseline justify-between gap-1.5" dir="ltr">
            <b className="terminal-shared-scale-weight font-mono text-[24px] leading-none text-white">{fmt3(weightKg)}</b>
            <span className="text-[12px] font-bold text-[#62e5ad]">kg</span>
          </div>
          {hardwareConnected && rawReading !== null && (
            <small className="truncate font-mono text-[11px] text-[#a6ccc0]" dir="ltr">raw: {rawReading}</small>
          )}
          {hardwareConnected && !scaleCalibrated && (
            <div className="mt-1 flex items-center gap-1">
              <input
                id="scale-calibrate-kg"
                type="number"
                step="0.001"
                min="0"
                placeholder="وزن معلوم kg"
                aria-label="وزن معلوم برای کالیبراسیون"
                className="h-7 w-24 rounded border border-[#2f6b56] bg-[#041711] px-1.5 text-center font-mono text-[12px] text-white focus-visible:ring-2 focus-visible:ring-[#62e5ad]"
                dir="ltr"
              />
              <button
                type="button"
                onClick={() => {
                  const input = document.getElementById('scale-calibrate-kg') as HTMLInputElement | null;
                  void calibrate(Number(input?.value) || 0);
                }}
                className="h-7 rounded border border-[#c6a45c] bg-[#c6a45c] px-2 text-[12px] font-bold text-[#17342d]"
              >
                کالیبره
              </button>
            </div>
          )}
        </div>

        <div className="flex items-stretch gap-1">
          {allowLocalTestInput && (
            <input
              type="number"
              step="0.001"
              min="0"
              aria-label="وزن خوانش باسکول"
              value={weightKg || ''}
              onChange={(e) => setWeightKg(Number(e.target.value) || 0)}
              className="min-h-[30px] w-16 rounded-lg border border-[#2f6b56] bg-[#041711] px-1.5 text-center font-mono text-[14px] text-white focus-visible:ring-2 focus-visible:ring-[#62e5ad]"
              dir="ltr"
            />
          )}
          {onCapture && (
            <button
              type="button"
              disabled={capturing || !(weightKg > 0) || !selectedScale}
              onClick={onCapture}
              className="min-h-[30px] min-w-[88px] rounded-lg border border-[#36775f] bg-[#176b50] px-2.5 text-[13px] font-extrabold text-white transition hover:bg-[#1f8362] disabled:cursor-default disabled:opacity-55"
            >
              {capturing ? 'در حال ثبت...' : '↻ ثبت وزن'}
            </button>
          )}
        </div>
      </div>
      {showNetworkHostConfig && (
        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#255b49] bg-[#0b3025] px-2.5 py-1.5 text-[12px]">
          <div className="flex flex-wrap items-center gap-2">
            <span className={hardwareConnected ? 'font-bold text-[#62e5ad]' : 'font-bold text-[#f6cf7f]'}>
              {hardwareConnected ? '● متصل به باسکول شبکه‌ای' : '○ باسکول شبکه‌ای متصل نیست (ورود وزن نمونه فعال است)'}
            </span>
            {hardwareConnected && connectedScaleUrl && (
              <span className="font-mono text-[11px] text-[#a6ccc0]" dir="ltr">{connectedScaleUrl}</span>
            )}
          </div>
          <form
            className="flex flex-wrap items-center gap-1.5"
            onSubmit={(e) => {
              e.preventDefault();
              setScaleHost(hostDraft);
            }}
          >
            <label htmlFor="web-scale-host-input" className="text-[11px] text-[#a6ccc0]">
              آدرس شبکه باسکول:
            </label>
            <input
              id="web-scale-host-input"
              type="text"
              value={hostDraft}
              onChange={(e) => setHostDraft(e.target.value)}
              placeholder="مثلاً 192.168.1.50"
              dir="ltr"
              className="h-7 w-40 rounded border border-[#2f6b56] bg-[#041711] px-2 font-mono text-[12px] text-white placeholder:text-[#6d9486] focus-visible:ring-2 focus-visible:ring-[#62e5ad]"
            />
            <button
              type="submit"
              className="inline-flex h-7 items-center justify-center rounded border border-[#36775f] bg-[#176b50] px-2.5 text-[12px] font-bold text-white hover:bg-[#1f8362]"
            >
              اتصال شبکه
            </button>
            {scaleHost && (
              <button
                type="button"
                onClick={() => {
                  setHostDraft('');
                  setScaleHost('');
                }}
                className="inline-flex h-7 items-center justify-center rounded border border-[#2f6b56] bg-[#041711] px-2 text-[12px] font-bold text-[#c9f7e4] hover:bg-[#103c2f]"
              >
                حذف آدرس
              </button>
            )}
          </form>
        </div>
      )}
    </section>
  );
}

export function ProductionScaleBanner({
  title,
  mode = 'EXIT',
  code,
  net,
  previousNet = 0,
  tare = 0,
  netOnly = false,
  onSetWeight,
  testWeights = [0.5, 2.5, 5],
}: {
  title: string;
  mode?: 'ENTRY' | 'EXIT';
  code?: string;
  net: number;
  previousNet?: number;
  tare?: number;
  netOnly?: boolean;
  onSetWeight?: (weight: number) => void;
  testWeights?: number[];
}) {
  const { hardwareConnected, selectedScale } = useLiveScale();
  const allowLocalTest = !hardwareConnected;
  const isEntry = mode === 'ENTRY';
  const gross = Math.round((net + tare) * 1000) / 1000;

  return (
    <div className="my-3 rounded-xl border border-[#cfe0d9] bg-[#edf7f2] p-2.5" dir="rtl">
      <b className="text-[12px] text-[#17342d]">{title}</b>
      <section className="mt-2 w-full rounded-xl border border-[#1b5a46] bg-[#06291f] p-2.5 text-white">
        <div className="flex flex-wrap items-center justify-between gap-x-3.5 gap-y-1.5 rounded-lg bg-[#041d16] px-2.5 py-1.5 text-[11px]">
          <b className="text-[#c9f7e4]">● {selectedScale?.code || 'باسکول ایستگاه'}</b>
          <span className="font-mono text-[#62e5ad]">RS485 · 10 Hz</span>
          <span className="text-[#91b9aa]">قرائت پایدار ± 0.002 kg</span>
          {code && <b className="font-mono text-[#62e5ad]" dir="ltr">{code}</b>}
        </div>
        <div className={`mt-2 grid gap-2 ${netOnly ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
          <div className="rounded-[10px] border border-[#1b5a46] bg-[#041d16] px-3 py-2 text-center">
            <div className="flex justify-between text-[11px] text-[#c9f7e4]">
              <b>{isEntry ? 'وزن خالص جدید' : 'وزن خالص خروجی'}</b>
              <span className="font-mono text-[#62e5ad]">SENS: HIGH</span>
            </div>
            <div className="my-1.5 flex items-baseline justify-center gap-1.5" dir="ltr">
              <strong className="font-mono text-[26px]">{fmt3(net)}</strong>
              <span className="text-[11px] text-[#62e5ad]">kg</span>
            </div>
            <small className="text-[#91b9aa]">{netOnly ? 'وزن خالص محصول' : `وزن ظرف (Tare): ${fmt3(tare)} kg`}</small>
          </div>
          {!netOnly && (
            <div className="rounded-[10px] border border-[#1b5a46] bg-[#041d16] px-3 py-2 text-center">
              <div className="flex justify-between text-[11px] text-[#c9f7e4]">
                <b>{isEntry ? 'وزن خالص قبلی' : 'وزن ناخالص (Gross)'}</b>
                <span className="font-mono text-[#62e5ad]">{isEntry ? 'DELTA' : 'GROSS'}</span>
              </div>
              <div className="my-1.5 flex items-baseline justify-center gap-1.5" dir="ltr">
                <strong className="font-mono text-[24px]">{fmt3(isEntry ? previousNet : gross)}</strong>
                <span className="text-[11px] text-[#62e5ad]">kg</span>
              </div>
              <small className="text-[#91b9aa]">{isEntry ? `اختلاف ${fmt3(net - previousNet)} kg` : 'STATUS: READY'}</small>
            </div>
          )}
        </div>
        {allowLocalTest && onSetWeight && (
          <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5 text-[11px]">
            <span className="text-[#91b9aa]">وزن آزمایشی:</span>
            {testWeights.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => onSetWeight(w)}
                className="min-h-[30px] cursor-pointer rounded-lg border border-[#1b5a46] bg-[#041d16] px-2.5 py-1 font-mono text-[#62e5ad] hover:bg-[#0b3327]"
              >
                {fmt3(w)} kg
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

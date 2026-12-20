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

  const allowLocalTestInput = isLocalTestHost() && !hardwareConnected;

  return (
    <section
      className="terminal-shared-scale shrink-0 border-b border-[#245849] bg-[#07231a] p-1.5 text-white"
      dir="rtl"
      aria-label="باسکول مشترک ترمینال"
    >
      <div className="terminal-shared-scale-grid grid items-stretch gap-1.5">
        <div className="terminal-shared-scale-cell flex min-w-0 flex-col justify-center rounded-lg border border-[#255b49] bg-[#0b3025] px-2 py-1">
          <div className="flex items-center justify-between gap-1.5">
            <small className="truncate text-[12px] text-[#8fb8aa]">
              باسکول{stationLabel ? ` · ${stationLabel}` : ''}
            </small>
            <select
              aria-label="انتخاب باسکول"
              value={selectedScale?.id || ''}
              onChange={(e) => setScaleId(e.target.value)}
              className="rounded border border-[#2f6b56] bg-[#041711] px-1.5 py-0.5 text-[12px] text-[#c9f7e4] outline-none"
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
          <div className="mt-0.5 flex items-center gap-1">
            <button
              type="button"
              onClick={zero}
              className="rounded border border-[#2f6b56] bg-[#041711] px-1.5 py-0.5 text-[12px] font-bold text-[#c9f7e4] hover:bg-[#103c2f]"
            >
              ZERO
            </button>
            <button
              type="button"
              onClick={tare}
              className="rounded border border-[#2f6b56] bg-[#041711] px-1.5 py-0.5 text-[12px] font-bold text-[#c9f7e4] hover:bg-[#103c2f]"
            >
              TARE
            </button>
          </div>
        </div>

        <div className="terminal-shared-scale-cell flex flex-col justify-center rounded-lg border border-[#255b49] bg-[#041711] px-2 py-1">
          <div className="flex items-center justify-between gap-1">
            <small className="text-[11px] text-[#8fb8aa]">وزن باسکول{hardwareConnected && !scaleCalibrated ? ' · کالیبره نشده' : ''}</small>
            {allowLocalTestInput && (
              <div className="flex items-center gap-1">
                {[5, 12.5, 22.5].map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setWeightKg(w)}
                    className="rounded border border-[#245849] px-1 py-0.5 font-mono text-[11px] text-[#62e5ad] hover:bg-[#0b3025]"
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
            <small className="truncate font-mono text-[11px] text-[#8fb8aa]" dir="ltr">raw: {rawReading}</small>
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
                className="w-24 rounded border border-[#2f6b56] bg-[#041711] px-1.5 py-0.5 text-center font-mono text-[12px] text-white outline-none"
                dir="ltr"
              />
              <button
                type="button"
                onClick={() => {
                  const input = document.getElementById('scale-calibrate-kg') as HTMLInputElement | null;
                  void calibrate(Number(input?.value) || 0);
                }}
                className="rounded border border-[#c6a45c] bg-[#c6a45c] px-2 py-0.5 text-[12px] font-bold text-[#17342d]"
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
              className="w-16 rounded-lg border border-[#2f6b56] bg-[#041711] px-1.5 text-center font-mono text-[14px] text-white outline-none"
              dir="ltr"
            />
          )}
          {onCapture && (
            <button
              type="button"
              disabled={capturing || !(weightKg > 0) || !selectedScale}
              onClick={onCapture}
              className="min-w-[88px] rounded-lg border border-[#36775f] bg-[#176b50] px-2.5 text-[13px] font-extrabold text-white transition hover:bg-[#1f8362] disabled:cursor-default disabled:opacity-35"
            >
              {capturing ? 'در حال ثبت...' : '↻ ثبت وزن'}
            </button>
          )}
        </div>
      </div>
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
  const allowLocalTest = isLocalTestHost() && !hardwareConnected;
  const isEntry = mode === 'ENTRY';
  const gross = Math.round((net + tare) * 1000) / 1000;

  return (
    <div style={{ margin: '12px 0', padding: 10, border: '1px solid #cfe0d9', borderRadius: 12, background: '#edf7f2' }} dir="rtl">
      <b style={{ fontSize: 12, color: '#17342d' }}>{title}</b>
      <section
        style={{
          width: '100%',
          marginTop: 8,
          background: '#06291f',
          border: '1px solid #1b5a46',
          borderRadius: 12,
          padding: 10,
          color: 'white',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '6px 14px',
            padding: '5px 10px',
            borderRadius: 8,
            background: '#041d16',
            fontSize: 10,
          }}
        >
          <b style={{ color: '#c9f7e4' }}>● {selectedScale?.code || 'باسکول ایستگاه'}</b>
          <span style={{ fontFamily: 'monospace', color: '#62e5ad' }}>RS485 · 10 Hz</span>
          <span style={{ color: '#91b9aa' }}>قرائت پایدار ± 0.002 kg</span>
          {code && <b style={{ fontFamily: 'monospace', color: '#62e5ad' }}>{code}</b>}
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: netOnly ? '1fr' : 'repeat(auto-fit, minmax(160px, 1fr))',
            gap: 8,
            marginTop: 8,
          }}
        >
          <div style={{ border: '1px solid #1b5a46', borderRadius: 10, padding: '8px 12px', background: '#041d16', textAlign: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#c9f7e4' }}>
              <b>{isEntry ? 'وزن خالص جدید' : 'وزن خالص خروجی'}</b>
              <span style={{ fontFamily: 'monospace', color: '#62e5ad' }}>SENS: HIGH</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: 6, margin: '6px 0' }} dir="ltr">
              <strong style={{ fontFamily: 'monospace', fontSize: 26 }}>{fmt3(net)}</strong>
              <span style={{ fontSize: 10, color: '#62e5ad' }}>kg</span>
            </div>
            <small style={{ color: '#91b9aa' }}>{netOnly ? 'وزن خالص محصول' : `وزن ظرف (Tare): ${fmt3(tare)} kg`}</small>
          </div>
          {!netOnly && (
            <div style={{ border: '1px solid #1b5a46', borderRadius: 10, padding: '8px 12px', background: '#041d16', textAlign: 'center' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#c9f7e4' }}>
                <b>{isEntry ? 'وزن خالص قبلی' : 'وزن ناخالص (Gross)'}</b>
                <span style={{ fontFamily: 'monospace', color: '#62e5ad' }}>{isEntry ? 'DELTA' : 'GROSS'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: 6, margin: '6px 0' }} dir="ltr">
                <strong style={{ fontFamily: 'monospace', fontSize: 24 }}>{fmt3(isEntry ? previousNet : gross)}</strong>
                <span style={{ fontSize: 10, color: '#62e5ad' }}>kg</span>
              </div>
              <small style={{ color: '#91b9aa' }}>{isEntry ? `اختلاف ${fmt3(net - previousNet)} kg` : 'STATUS: READY'}</small>
            </div>
          )}
        </div>
        {allowLocalTest && onSetWeight && (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 6, marginTop: 8, fontSize: 10 }}>
            <span style={{ color: '#91b9aa' }}>وزن آزمایشی:</span>
            {testWeights.map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => onSetWeight(w)}
                style={{ border: '1px solid #1b5a46', background: '#041d16', color: '#62e5ad', borderRadius: 8, padding: '4px 10px', cursor: 'pointer' }}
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

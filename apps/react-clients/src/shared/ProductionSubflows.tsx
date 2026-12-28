import React from 'react';
import { faNumber } from '../core/format';
import { ActionButton, EmptyState, NoticeBanner, TrashIcon } from './UIPrimitives';

export const pwInputStyle: React.CSSProperties = {
  width: '100%',
  padding: '9px 11px',
  border: '1px solid #cbd9d6',
  borderRadius: 9,
  background: '#fbfdfc',
  color: '#18302a',
  fontSize: 13,
};

export function GradeSplitRowsCard({
  rows,
  grades = ['A++', 'A+', 'A', 'B', 'Industrial'],
  inputWeightKg,
  totalGradedKg,
  processLossKg,
  onUpdate,
  onRemove,
  onAdd,
}: {
  rows: Array<{ id: number; grade: string; weightKg: string }>;
  grades?: string[];
  inputWeightKg: number;
  totalGradedKg: number;
  processLossKg: number;
  onUpdate: (id: number, field: 'grade' | 'weightKg', value: string) => void;
  onRemove: (id: number) => void;
  onAdd: () => void;
}) {
  return (
    <>
      <div style={{ border: '1px solid #d8e4df', borderRadius: 11, overflow: 'hidden', marginTop: 12 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '.35fr 1fr 1fr .35fr',
            gap: 8,
            padding: 10,
            background: '#eef4f1',
            fontSize: 11,
            fontWeight: 800,
          }}
        >
          <span>#</span>
          <span>گرید نهایی</span>
          <span>وزن خروجی (kg)</span>
          <span />
        </div>
        {rows.map((row, index) => (
          <div
            key={row.id}
            style={{
              display: 'grid',
              gridTemplateColumns: '.35fr 1fr 1fr .35fr',
              gap: 8,
              padding: 10,
              borderTop: '1px solid #e1eae6',
              alignItems: 'center',
            }}
          >
            <b>{index + 1}</b>
            <select
              aria-label={`گرید نهایی خروجی ${index + 1}`}
              value={row.grade}
              onChange={(e) => onUpdate(row.id, 'grade', e.target.value)}
              style={pwInputStyle}
            >
              {grades.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <input
              aria-label={`وزن خروجی گرید ${index + 1}`}
              type="number"
              min="0.001"
              step="0.001"
              value={row.weightKg}
              onChange={(e) => onUpdate(row.id, 'weightKg', e.target.value)}
              required
              style={pwInputStyle}
              dir="ltr"
            />
            <button
              type="button"
              disabled={rows.length === 1}
              onClick={() => onRemove(row.id)}
              style={{ border: 0, background: 'transparent', color: '#b84242', cursor: rows.length === 1 ? 'not-allowed' : 'pointer' }}
            >
              <TrashIcon />
            </button>
          </div>
        ))}
      </div>
      <div style={{ margin: '10px 0' }}>
        <ActionButton secondary onClick={onAdd}>
          ＋ افزودن گرید خروجی
        </ActionButton>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, margin: '12px 0' }}>
        <NoticeBanner inline>
          وزن ورودی
          <br />
          <b>{inputWeightKg.toFixed(3)} kg</b>
        </NoticeBanner>
        <NoticeBanner inline>
          خروج تفکیک‌شده
          <br />
          <b>{totalGradedKg.toFixed(3)} kg</b>
        </NoticeBanner>
        <NoticeBanner inline>
          افت فرآیند
          <br />
          <b>{processLossKg.toFixed(3)} kg</b>
        </NoticeBanner>
      </div>
    </>
  );
}

export function PackageWeightMetricsRow({
  cards,
}: {
  cards: Array<{ label: string; value: string }>;
}) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cards.length}, 1fr)`, gap: 8, margin: '12px 0' }}>
      {cards.map((c) => (
        <NoticeBanner key={c.label} inline>
          {c.label}
          <br />
          <b>{c.value}</b>
        </NoticeBanner>
      ))}
    </div>
  );
}

export function PreparedPackagesTable({
  title,
  emptyText = 'هنوز بسته‌ای ساخته نشده است.',
  headers,
  rows,
}: {
  title: string;
  emptyText?: string;
  headers: string[];
  rows: Array<{ key: string; cells: React.ReactNode[] }>;
}) {
  return (
    <div style={{ marginTop: 18 }}>
      <h3 style={{ marginTop: 0, marginBottom: 10, fontSize: 15, fontWeight: 800, color: '#18302a' }}>{title}</h3>
      {!rows.length ? (
        <EmptyState>{emptyText}</EmptyState>
      ) : (
        <div style={{ border: '1px solid #d8e4df', borderRadius: 11, overflow: 'hidden', background: 'white' }}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${headers.length}, 1fr)`,
              padding: 10,
              background: '#eef4f1',
              fontSize: 11,
              fontWeight: 800,
              color: '#435b52',
            }}
          >
            {headers.map((h) => (
              <span key={h}>{h}</span>
            ))}
          </div>
          {rows.map((r) => (
            <div
              key={r.key}
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${headers.length}, 1fr)`,
                padding: 10,
                borderTop: '1px solid #e1eae6',
                fontSize: 12,
                alignItems: 'center',
              }}
            >
              {r.cells.map((cell, i) => (
                <span key={i}>{cell}</span>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function CloseSessionRemainderCard({
  description,
  remainderCode,
  onRemainderChange,
  onOpenScan,
  disabled,
  onCloseSession,
  scanDialog,
}: {
  description?: string;
  remainderCode: string;
  onRemainderChange: (val: string) => void;
  onOpenScan?: () => void;
  disabled: boolean;
  onCloseSession: () => void;
  scanDialog?: React.ReactNode;
}) {
  return (
    <div style={{ marginTop: 16, padding: 13, border: '1px solid #d8e4df', borderRadius: 11, background: '#fafcfb' }}>
      <h4 style={{ margin: '0 0 5px', fontWeight: 800, fontSize: 13, color: '#18302a' }}>بستن نشست و ثبت مانده</h4>
      {description && <p style={{ fontSize: 11, color: '#718079', marginBottom: 8 }}>{description}</p>}
      <div style={{ display: 'grid', gridTemplateColumns: onOpenScan ? '1fr auto' : '1fr', gap: 8, alignItems: 'end' }}>
        <label style={{ display: 'grid', gap: 6, fontSize: 12, fontWeight: 700, color: '#1b4338' }}>
          <span>QR سبد مانده</span>
          <input
            value={remainderCode}
            onChange={(e) => onRemainderChange(e.target.value)}
            style={{ ...pwInputStyle, fontFamily: 'monospace' }}
            placeholder="CTR-..."
            dir="ltr"
          />
        </label>
        {onOpenScan && (
          <ActionButton secondary onClick={onOpenScan}>
            ⌗ اسکن سبد
          </ActionButton>
        )}
      </div>
      {scanDialog}
      <div style={{ marginTop: 10 }}>
        <ActionButton secondary disabled={disabled} onClick={onCloseSession}>
          بستن نشست و ثبت مانده
        </ActionButton>
      </div>
    </div>
  );
}

export function EntryBasketWeighRow({
  rowNumber,
  code,
  weightState,
  lastWeightKg,
  subtitleLabel,
  subtitleValue,
  isActive,
  onSelect,
  onRemove,
  disableRemove = false,
}: {
  rowNumber?: number;
  code: string;
  weightState: 'CAPTURED' | 'PENDING' | 'PREVIOUS' | string;
  lastWeightKg: number;
  subtitleLabel?: string;
  subtitleValue?: string;
  isActive?: boolean;
  onSelect: () => void;
  onRemove: () => void;
  disableRemove?: boolean;
}) {
  const pillTone =
    weightState === 'CAPTURED'
      ? 'border-[#72d9ad] bg-[#ebfff6] text-[#0e6242]'
      : weightState === 'PENDING'
        ? 'border-[#efbd4e] bg-[#fff9e9] text-[#8a4b08]'
        : 'border-[#cfd9d5] bg-[#f5f7f6] text-[#4e6059]';
  const pillText =
    weightState === 'CAPTURED'
      ? '✓ وزن جدید ثبت شد'
      : weightState === 'PENDING'
        ? 'در انتظار ثبت وزن'
        : 'وزن قبلی انتخاب شد';

  return (
    <div
      className={`grid items-center gap-2.5 border-b border-[#e6eeea] px-3.5 py-2.5 text-[12px] ${
        rowNumber !== undefined
          ? subtitleValue
            ? 'grid-cols-1 sm:grid-cols-[40px_1.05fr_1.15fr_1.2fr_1.1fr_auto]'
            : 'grid-cols-1 sm:grid-cols-[40px_1.15fr_1.25fr_1.2fr_auto]'
          : subtitleValue
            ? 'grid-cols-1 sm:grid-cols-[1.05fr_1.15fr_1.2fr_1.1fr_auto]'
            : 'grid-cols-1 sm:grid-cols-[1.15fr_1.25fr_1.2fr_auto]'
      } ${isActive ? 'bg-[#f7fcf9]' : 'bg-white'}`}
    >
      {rowNumber !== undefined && (
        <span
          data-row-number={rowNumber}
          aria-label={`ردیف ${rowNumber}`}
          className="inline-flex h-7 min-w-[28px] items-center justify-center rounded-lg border border-[#cde3da] bg-[#eaf6f0] px-1.5 text-[13px] font-extrabold text-[#176b50]"
        >
          {faNumber(rowNumber)}
        </span>
      )}
      <b className="text-right font-mono text-[13px] text-[#17342d]" dir="ltr">{code}</b>
      {subtitleValue && (
        <span className="rounded-[9px] border border-[#cde3da] bg-[#edf7f3] px-2.5 py-1.5 text-center">
          <small className="block text-[12px] text-[#4e6059]">{subtitleLabel}</small>
          <b className="text-[#17342d]">{subtitleValue}</b>
        </span>
      )}
      <button
        type="button"
        onClick={onSelect}
        className={`min-h-[38px] cursor-pointer rounded-xl border px-2.5 py-1.5 text-center text-[12px] font-extrabold ${pillTone}`}
      >
        {pillText}
      </button>
      <span className="text-[#4e6059]">
        آخرین وزن:{' '}
        <b className="rounded-[5px] bg-[#f1f3f2] px-2 py-1 font-mono text-[#18302a] tabular-nums" dir="ltr">
          {lastWeightKg.toFixed(3)} kg
        </b>
      </span>
      <button
        type="button"
        disabled={disableRemove}
        aria-label={`حذف سبد ${code}`}
        title="حذف"
        onClick={onRemove}
        className={`inline-flex h-10 w-10 items-center justify-center rounded-lg border-0 bg-transparent text-[#a62b2b] hover:bg-[#fbe8e8] ${
          disableRemove ? 'cursor-not-allowed opacity-40' : 'cursor-pointer'
        }`}
      >
        <TrashIcon />
      </button>
    </div>
  );
}

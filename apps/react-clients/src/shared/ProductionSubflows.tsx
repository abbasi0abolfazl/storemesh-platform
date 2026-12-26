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
  const pillColor =
    weightState === 'CAPTURED'
      ? { border: '#72d9ad', bg: '#ebfff6', fg: '#176b50', text: '✓ وزن جدید ثبت شد' }
      : weightState === 'PENDING'
        ? { border: '#efbd4e', bg: '#fff9e9', fg: '#9a6420', text: 'در انتظار ثبت وزن' }
        : { border: '#cfd9d5', bg: '#f5f7f6', fg: '#718079', text: 'وزن قبلی انتخاب شد' };

  const gridTemplateColumns =
    rowNumber !== undefined
      ? subtitleValue
        ? '40px 1.05fr 1.15fr 1.2fr 1.1fr .45fr'
        : '40px 1.15fr 1.25fr 1.2fr .45fr'
      : subtitleValue
        ? '1.05fr 1.15fr 1.2fr 1.1fr .45fr'
        : '1.15fr 1.25fr 1.2fr .45fr';

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns,
        gap: 10,
        padding: '11px 14px',
        borderBottom: '1px solid #e6eeea',
        fontSize: 12,
        alignItems: 'center',
        background: isActive ? '#f7fcf9' : 'white',
      }}
    >
      {rowNumber !== undefined && (
        <span
          data-row-number={rowNumber}
          aria-label={`ردیف ${rowNumber}`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            minWidth: 28,
            height: 28,
            padding: '0 6px',
            borderRadius: 8,
            background: '#eaf6f0',
            border: '1px solid #cde3da',
            color: '#176b50',
            fontWeight: 800,
            fontSize: 13,
          }}
        >
          {faNumber(rowNumber)}
        </span>
      )}
      <b style={{ fontFamily: 'monospace', fontSize: 13 }}>{code}</b>
      {subtitleValue && (
        <span style={{ border: '1px solid #cde3da', background: '#edf7f3', borderRadius: 9, padding: '6px 9px', textAlign: 'center' }}>
          <small style={{ display: 'block', color: '#718079' }}>{subtitleLabel}</small>
          <b>{subtitleValue}</b>
        </span>
      )}
      <button
        type="button"
        onClick={onSelect}
        style={{
          border: `1px solid ${pillColor.border}`,
          background: pillColor.bg,
          color: pillColor.fg,
          borderRadius: 12,
          padding: '6px 9px',
          fontWeight: 800,
          textAlign: 'center',
          cursor: 'pointer',
        }}
      >
        {pillColor.text}
      </button>
      <span style={{ color: '#718079' }}>
        آخرین وزن:{' '}
        <b style={{ fontFamily: 'monospace', color: '#18302a', background: '#f1f3f2', padding: '4px 7px', borderRadius: 5 }}>
          {lastWeightKg.toFixed(3)} kg
        </b>
      </span>
      <button
        type="button"
        aria-label={`حذف سبد ${code}`}
        title="حذف"
        disabled={disableRemove}
        onClick={onRemove}
        style={{ border: 0, background: 'transparent', color: '#c23d3d', cursor: disableRemove ? 'not-allowed' : 'pointer' }}
      >
        <TrashIcon />
      </button>
    </div>
  );
}

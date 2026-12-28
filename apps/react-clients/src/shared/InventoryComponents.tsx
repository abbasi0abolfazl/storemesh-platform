import React from 'react';
import { cleanMasterLabel, dtTehran, faKg, statusLabel } from '../core/format';
import { StatusBadge } from './UIPrimitives';

export function computeAgingDays(isoDate?: string | null): number {
  if (!isoDate) return 0;
  const ts = Date.parse(isoDate);
  if (!Number.isFinite(ts)) return 0;
  const days = Math.floor((Date.now() - ts) / 86_400_000);
  return days > 0 ? days : 0;
}

const STAGE_META: Record<string, { label: string; bg: string; fg: string }> = {
  RECEIVING: { label: 'دریافت', bg: '#e6f4ee', fg: '#176b50' },
  SORTED: { label: 'سورت‌شده', bg: '#e5eefb', fg: '#2b5f9e' },
  WASHED: { label: 'شسته‌شده', bg: '#e3f4f7', fg: '#166e80' },
  SLICED: { label: 'اسلایس‌شده', bg: '#f2ecfb', fg: '#6b3fa0' },
  FROZEN: { label: 'منجمد', bg: '#e5f0fb', fg: '#1d5fa3' },
  DRIED: { label: 'خشک‌شده', bg: '#fff4df', fg: '#9a6420' },
  FREEZE_DRIED: { label: 'فریزدرای‌شده', bg: '#f7ebf9', fg: '#7c338a' },
  PACKAGED: { label: 'بسته‌بندی‌شده', bg: '#dff3e9', fg: '#16825b' },
};

export function InventoryKindBadge({
  stage,
  status,
  agingDays = 0,
}: {
  stage?: string;
  status?: string;
  agingDays?: number;
}) {
  const key = String(stage || '').toUpperCase();
  const meta = STAGE_META[key];
  const tone = status === 'QUARANTINED' ? 'bad' : status === 'CONSUMED' ? 'neutral' : 'good';
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {meta ? (
        <span
          className="inline-block rounded-full px-2.5 py-0.5 text-[12px] font-extrabold"
          style={{ background: meta.bg, color: meta.fg }}
        >
          {meta.label}
        </span>
      ) : null}
      <StatusBadge text={statusLabel(status || stage || 'ACTIVE')} tone={tone} />
      {agingDays >= 3 && (
        <span className="inline-block rounded-full bg-[#fff0d9] px-2.5 py-0.5 text-[12px] font-extrabold text-[#bc6c16]">
          ماندگاری {faKg(agingDays)} روز
        </span>
      )}
    </div>
  );
}

export function InventoryBatchDetails({
  batch,
  containerCode,
  onRequestAdjust,
}: {
  batch: any;
  containerCode?: string;
  onRequestAdjust?: (batchId: string) => void;
}) {
  const trail = Array.isArray(batch.containerTrail) && batch.containerTrail.length
    ? batch.containerTrail.join(' ← ')
    : containerCode || batch.containerCode || 'بدون ظرف';
  const parents = Array.isArray(batch.parentBatchIds) && batch.parentBatchIds.length
    ? batch.parentBatchIds.join('، ')
    : batch.rootBatchCode && batch.rootBatchCode !== batch.code
      ? batch.rootBatchCode
      : 'مبدأ دریافت';
  const agingDays = computeAgingDays(batch.storedAt || batch.createdAt);

  return (
    <div className="grid gap-3 border-t border-[#e2ebe6] bg-[#fbfdfc] p-4 text-[14px] md:grid-cols-3">
      <div className="rounded-lg border border-[#e3ece7] bg-white p-3">
        <small className="block text-[12px] text-[#718079]">ظروف حامل / زنجیره ظرف</small>
        <b className="mt-1 block font-mono text-[#17342d]">{trail}</b>
      </div>
      <div className="rounded-lg border border-[#e3ece7] bg-white p-3">
        <small className="block text-[12px] text-[#718079]">بچ ریشه / والد</small>
        <b className="mt-1 block font-mono text-[#17342d]">{parents}</b>
        {batch.stageCode && (
          <small className="mt-1 block text-[12px] text-[#5c726b]">مرحله: {batch.stageCode}</small>
        )}
      </div>
      <div className="rounded-lg border border-[#e3ece7] bg-white p-3">
        <small className="block text-[12px] text-[#718079]">مقصد / تأمین‌کننده</small>
        <b className="mt-1 block text-[#17342d]">
          {batch.destination || batch.zone || '—'} · {batch.supplier || 'داخلی'}
        </b>
        <small className="mt-1 block text-[12px] text-[#5c726b]">
          ثبت: {dtTehran(batch.createdAt)} {agingDays > 0 ? `(${faKg(agingDays)} روز)` : ''}
        </small>
      </div>
      {onRequestAdjust && (
        <div className="flex items-center justify-between rounded-lg bg-[#edf8f3] px-3 py-2 md:col-span-3">
          <span className="text-[13px] text-[#315f54]">
            وضعیت فعلی: <b>{statusLabel(batch.status)}</b> در زون <b>{batch.zone || '—'}</b>
          </span>
          <button
            type="button"
            onClick={() => onRequestAdjust(batch.id)}
            className="rounded-lg border border-[#176b50] bg-white px-3 py-1.5 text-[13px] font-bold text-[#176b50] hover:bg-[#e4f3ed]"
          >
            درخواست تعدیل موجودی
          </button>
        </div>
      )}
    </div>
  );
}

export function InventoryBatchRow({
  batch,
  containerCode,
  onRequestAdjust,
}: {
  batch: any;
  containerCode?: string;
  onRequestAdjust?: (batchId: string) => void;
}) {
  const agingDays = computeAgingDays(batch.storedAt || batch.createdAt);
  return (
    <details className="overflow-hidden rounded-xl border border-[#d8e4df] bg-white">
      <summary className="grid cursor-pointer list-none items-center gap-3 p-3.5 hover:bg-[#fafcfb] md:grid-cols-[1.2fr_.9fr_1fr_.7fr_auto]">
        <div>
          <InventoryKindBadge stage={batch.stageCode || batch.stage} status={batch.status} agingDays={agingDays} />
          <b className="mt-1.5 block font-mono text-[15px] text-[#183e38]">
            {batch.rootBatchCode || batch.code}
          </b>
          {batch.code && batch.rootBatchCode && batch.code !== batch.rootBatchCode && (
            <small className="block font-mono text-[12px] text-[#718079]">{batch.code}</small>
          )}
        </div>
        <div>
          <small className="block text-[12px] text-[#718079]">محصول / گرید</small>
          <b className="text-[14px] text-[#17342d]">
            {cleanMasterLabel(batch.product) || '—'} · {cleanMasterLabel(batch.grade) || '—'} {batch.size ? `(${cleanMasterLabel(batch.size)})` : ''}
          </b>
        </div>
        <div>
          <small className="block text-[12px] text-[#718079]">زون / ظرف</small>
          <b className="text-[14px] text-[#17342d]">
            {batch.zone || '—'} {containerCode ? `· ${containerCode}` : ''}
          </b>
        </div>
        <div>
          <small className="block text-[12px] text-[#718079]">وزن خالص</small>
          <b className="font-mono text-[16px] text-[#176b50]">{faKg(batch.weightKg)} kg</b>
        </div>
        <div className="flex items-center justify-end gap-2">
          {onRequestAdjust && (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                onRequestAdjust(batch.id);
              }}
              className="rounded-lg border border-[#cbd8d2] bg-white px-2.5 py-1 text-[13px] font-bold text-[#174237] hover:bg-[#f2f6f4]"
            >
              تعدیل
            </button>
          )}
        </div>
      </summary>
      <InventoryBatchDetails
        batch={batch}
        containerCode={containerCode}
        onRequestAdjust={onRequestAdjust}
      />
    </details>
  );
}

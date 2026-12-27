import React from 'react';
import { isLocalTestHost } from '../core/env';
import type { ScannerFieldState } from '../core/scanner';

export function ScannerInput({
  label,
  scanner,
  placeholder = 'برای اسکن لمس کنید یا بارکد را اسکن نمایید',
  required = false,
  devSuggestedCode,
  showRestoreLast = true,
}: {
  label: string;
  scanner: ScannerFieldState;
  placeholder?: string;
  required?: boolean;
  devSuggestedCode?: string;
  showRestoreLast?: boolean;
}) {
  const allowLocalQuickScan = isLocalTestHost();
  const inputId = React.useId();

  return (
    <div className="flex flex-col gap-1.5" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-[14px] font-bold text-[#3a554c]">{label}</label>
        <div className="flex items-center gap-2">
          {scanner.scanVerified ? (
            <span className="rounded-full bg-[#e2f5ec] px-2 py-0.5 text-[12px] font-extrabold text-[#0e6242]">
              ✓ اسکن تأییدشده
            </span>
          ) : (
            <span className="rounded-full bg-[#fff0d9] px-2 py-0.5 text-[12px] font-bold text-[#8a4b08]">
              در انتظار اسکن سخت‌افزاری
            </span>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          id={inputId}
          value={scanner.value}
          onChange={scanner.onChange}
          onKeyDown={scanner.onKeyDown}
          required={required}
          data-scanner-input="true"
          data-scan-verified={String(scanner.scanVerified)}
          placeholder={placeholder}
          dir="ltr"
          className="h-12 min-w-[160px] flex-1 rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 font-mono text-[15px] text-[#17342d] focus:border-[#176b50]"
        />
        {showRestoreLast && scanner.canRestoreLast && (
          <button
            type="button"
            onClick={scanner.restoreLastScan}
            className="min-h-[44px] max-w-full rounded-xl border border-[#bfd1c9] bg-[#f4f8f6] px-3 py-1.5 text-[13px] font-bold text-[#174237] hover:bg-[#e5efe9]"
          >
            بازگشت کد سبد قبلی (<span dir="ltr" className="font-mono">{scanner.lastScanCode}</span>)
          </button>
        )}
        {allowLocalQuickScan && devSuggestedCode && (
          <button
            type="button"
            onClick={() => scanner.applyHardwareScan(devSuggestedCode)}
            className="min-h-[44px] max-w-full rounded-xl border border-dashed border-[#78a99a] bg-[#eff8f5] px-3 py-1.5 text-[13px] font-bold text-[#0e6242] hover:bg-[#dff2ea]"
          >
            <span aria-hidden="true">⌗</span> اسکن (<span dir="ltr" className="font-mono">{devSuggestedCode}</span>)
          </button>
        )}
      </div>
    </div>
  );
}

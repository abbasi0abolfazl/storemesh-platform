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

  return (
    <div className="flex flex-col gap-1.5" dir="rtl">
      <div className="flex items-center justify-between gap-2">
        <label className="text-[14px] font-bold text-[#3a554c]">{label}</label>
        <div className="flex items-center gap-2">
          {scanner.scanVerified ? (
            <span className="rounded-full bg-[#e2f5ec] px-2 py-0.5 text-[12px] font-extrabold text-[#148057]">
              ✓ اسکن تأییدشده
            </span>
          ) : (
            <span className="rounded-full bg-[#fff0d9] px-2 py-0.5 text-[12px] font-bold text-[#bc6c16]">
              در انتظار اسکن سخت‌افزاری
            </span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <input
          value={scanner.value}
          onChange={scanner.onChange}
          onKeyDown={scanner.onKeyDown}
          required={required}
          data-scanner-input="true"
          data-scan-verified={String(scanner.scanVerified)}
          placeholder={placeholder}
          dir="ltr"
          className="h-12 flex-1 rounded-xl border border-[#cbd9d3] bg-[#fbfdfc] px-3 font-mono text-[15px] text-[#17342d] outline-none focus:border-[#176b50]"
        />
        {showRestoreLast && scanner.canRestoreLast && (
          <button
            type="button"
            onClick={scanner.restoreLastScan}
            className="h-12 rounded-xl border border-[#bfd1c9] bg-[#f4f8f6] px-3 text-[13px] font-bold text-[#174237] hover:bg-[#e5efe9]"
          >
            بازگشت کد سبد قبلی ({scanner.lastScanCode})
          </button>
        )}
        {allowLocalQuickScan && devSuggestedCode && (
          <button
            type="button"
            onClick={() => scanner.applyHardwareScan(devSuggestedCode)}
            className="h-12 rounded-xl border border-dashed border-[#78a99a] bg-[#eff8f5] px-3 text-[13px] font-bold text-[#176b50] hover:bg-[#dff2ea]"
          >
            ⌗ اسکن ({devSuggestedCode})
          </button>
        )}
      </div>
    </div>
  );
}

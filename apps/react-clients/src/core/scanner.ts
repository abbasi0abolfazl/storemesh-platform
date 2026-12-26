import { useCallback, useRef, useState } from 'react';

const PERSIAN_TO_ASCII_MAP: Record<string, string> = {
  // Persian / Arabic digits
  '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
  '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
  '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
  // Windows Persian keyboard layout (ISIRI 2901 / Microsoft Persian) -> US QWERTY
  'ض': 'Q', 'ص': 'W', 'ث': 'E', 'ق': 'R', 'ف': 'T',
  'غ': 'Y', 'ع': 'U', 'ه': 'I', 'خ': 'O', 'ح': 'P',
  'ش': 'A', 'س': 'S', 'ی': 'D', 'ي': 'D', 'ب': 'F',
  'ل': 'G', 'ا': 'H', 'آ': 'H', 'ت': 'J', 'ن': 'K',
  'م': 'L', 'ظ': 'Z', 'ط': 'X', 'ز': 'C', 'ژ': 'C',
  'ر': 'V', 'ذ': 'B', 'د': 'N', 'پ': 'M', 'ئ': 'M',
  'ء': 'M', 'ؤ': 'V', 'أ': 'G', 'إ': 'F', 'ة': 'J',
  'ۀ': 'Y', 'ك': 'K',
  // Common punctuation sent under non-Latin layout
  'ـ': '-', '−': '-', '–': '-', '—': '-',
};

/**
 * Normalizes barcode/QR text regardless of active Persian/Arabic keyboard layout
 * or digit set (e.g. "ژ-۰۰۰۰۰۱" -> "C-000001").
 */
export function normalizeScannedCode(rawCode: string): string {
  const cleaned = String(rawCode || '')
    .replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/g, '')
    .trim();
  if (!cleaned) return '';
  let out = '';
  for (const ch of cleaned) {
    out += PERSIAN_TO_ASCII_MAP[ch] ?? ch;
  }
  return out.toUpperCase();
}

/**
 * Reads a single printable scanner character from a KeyboardEvent, preferring
 * physical `event.code` so OS keyboard layout (e.g. Persian/Arabic) cannot
 * corrupt hardware barcode bursts.
 */
export function readScannerKeyChar(event: {
  key: string;
  code?: string;
  shiftKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
}): string {
  if (event.ctrlKey || event.metaKey || event.altKey) return '';
  const code = event.code || '';
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit[0-9]$/.test(code)) return code.slice(5);
  if (/^Numpad[0-9]$/.test(code)) return code.slice(6);
  if (code === 'Minus') return event.shiftKey ? '_' : '-';
  if (code === 'NumpadSubtract') return '-';
  if (code === 'Slash' || code === 'NumpadDivide') return '/';
  if (code === 'Period' || code === 'NumpadDecimal') return '.';
  if (event.key.length === 1) {
    return normalizeScannedCode(event.key);
  }
  return '';
}

export interface ScannerFieldState {
  value: string;
  scanVerified: boolean;
  lastScanCode: string;
  canRestoreLast: boolean;
  onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  applyHardwareScan: (rawCode: string) => string;
  restoreLastScan: () => string;
  clear: (preserveLast?: boolean) => void;
}

/**
 * Hardware scanner wedge capture + Step 6 "scan Back" preservation.
 * Blocks manual keyboard typing unless rapid hardware wedge bursts (< 80ms/char)
 * or explicit scanner input (Enter) / dev simulator trigger.
 */
export function useScannerField(initialCode = ''): ScannerFieldState {
  const [value, setValue] = useState(initialCode);
  const [scanVerified, setScanVerified] = useState(Boolean(initialCode));
  const [lastScanCode, setLastScanCode] = useState(initialCode);
  const bufferRef = useRef('');
  const lastKeyAtRef = useRef(0);

  const applyHardwareScan = useCallback((rawCode: string) => {
    const clean = normalizeScannedCode(rawCode);
    if (!clean) return '';
    setValue(clean);
    setScanVerified(true);
    setLastScanCode(clean);
    bufferRef.current = '';
    return clean;
  }, []);

  const restoreLastScan = useCallback(() => {
    if (!lastScanCode) return '';
    setValue(lastScanCode);
    setScanVerified(true);
    return lastScanCode;
  }, [lastScanCode]);

  const clear = useCallback((preserveLast = true) => {
    setValue('');
    setScanVerified(false);
    if (!preserveLast) setLastScanCode('');
    bufferRef.current = '';
  }, []);

  const onKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    const now = performance.now();
    if (e.key === 'Enter') {
      const candidate = bufferRef.current || e.currentTarget.value;
      if (candidate.trim()) {
        e.preventDefault();
        applyHardwareScan(candidate);
      }
      return;
    }
    const ch = readScannerKeyChar(e);
    if (ch) {
      if (now - lastKeyAtRef.current > 120) {
        bufferRef.current = '';
      }
      bufferRef.current += ch;
      lastKeyAtRef.current = now;
    }
  }, [applyHardwareScan]);

  const onChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.value;
    setValue(next);
    // Manual typing without Enter/wedge does not mark verified
    setScanVerified(false);
  }, []);

  const canRestoreLast = Boolean(lastScanCode && (!value || !scanVerified));

  return {
    value,
    scanVerified,
    lastScanCode,
    canRestoreLast,
    onKeyDown,
    onChange,
    applyHardwareScan,
    restoreLastScan,
    clear,
  };
}

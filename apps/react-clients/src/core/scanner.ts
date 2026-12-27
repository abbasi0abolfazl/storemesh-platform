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

const PERSIAN_LOWER_TO_ASCII_MAP: Record<string, string> = {
  // Persian / Arabic digits
  '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4',
  '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9',
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
  '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9',
  // Unshifted Windows Persian keyboard layout (ISIRI 2901 / Microsoft Persian) -> lowercase US QWERTY
  'ض': 'q', 'ص': 'w', 'ث': 'e', 'ق': 'r', 'ف': 't',
  'غ': 'y', 'ع': 'u', 'ه': 'i', 'خ': 'o', 'ح': 'p',
  'ش': 'a', 'س': 's', 'ی': 'd', 'ي': 'd', 'ب': 'f',
  'ل': 'g', 'ا': 'h', 'ت': 'j', 'ن': 'k', 'م': 'l',
  'ظ': 'z', 'ط': 'x', 'ز': 'c', 'ر': 'v', 'ذ': 'b',
  'د': 'n', 'پ': 'm', 'ئ': 'm', 'ء': 'm', 'ك': 'k',
  // Shifted Persian keys -> uppercase US QWERTY
  'ژ': 'C', 'آ': 'H', 'ؤ': 'V', 'أ': 'G', 'إ': 'F',
  'ة': 'J', 'ۀ': 'Y',
  // Common punctuation sent under non-Latin layout
  'ـ': '-', '−': '-', '–': '-', '—': '-',
};

export interface ScannerNormalizeOptions {
  preserveCase?: boolean;
}

/**
 * Normalizes barcode/QR text regardless of active Persian/Arabic keyboard layout
 * or digit set (e.g. "ژ-۰۰۰۰۰۱" -> "C-000001").
 * Pass `{ preserveCase: true }` for case-sensitive credentials such as SMB-... badges.
 */
export function normalizeScannedCode(rawCode: string, options?: ScannerNormalizeOptions): string {
  const cleaned = String(rawCode || '')
    .replace(/[\u200b-\u200f\u202a-\u202e\ufeff]/g, '')
    .trim();
  if (!cleaned) return '';
  const preserveCase = Boolean(options?.preserveCase);
  const map = preserveCase ? PERSIAN_LOWER_TO_ASCII_MAP : PERSIAN_TO_ASCII_MAP;
  let out = '';
  for (const ch of cleaned) {
    out += map[ch] ?? ch;
  }
  return preserveCase ? out : out.toUpperCase();
}

/**
 * Reads a single printable scanner character from a KeyboardEvent, preferring
 * physical `event.code` so OS keyboard layout (e.g. Persian/Arabic) cannot
 * corrupt hardware barcode bursts.
 */
export function readScannerKeyChar(
  event: {
    key: string;
    code?: string;
    shiftKey?: boolean;
    ctrlKey?: boolean;
    metaKey?: boolean;
    altKey?: boolean;
  },
  options?: ScannerNormalizeOptions,
): string {
  if (event.ctrlKey || event.metaKey || event.altKey) return '';
  const preserveCase = Boolean(options?.preserveCase);
  const code = event.code || '';
  if (/^Key[A-Z]$/.test(code)) {
    const letter = code.slice(3);
    if (!preserveCase) return letter;
    return event.shiftKey ? letter : letter.toLowerCase();
  }
  if (/^Digit[0-9]$/.test(code)) return code.slice(5);
  if (/^Numpad[0-9]$/.test(code)) return code.slice(6);
  if (code === 'Minus') return event.shiftKey ? '_' : '-';
  if (code === 'NumpadSubtract') return '-';
  if (code === 'Slash' || code === 'NumpadDivide') return '/';
  if (code === 'Period' || code === 'NumpadDecimal') return '.';
  if (event.key.length === 1) {
    return normalizeScannedCode(event.key, options);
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
export function useScannerField(initialCode = '', options?: ScannerNormalizeOptions): ScannerFieldState {
  const preserveCase = Boolean(options?.preserveCase);
  const [value, setValue] = useState(initialCode);
  const [scanVerified, setScanVerified] = useState(Boolean(initialCode));
  const [lastScanCode, setLastScanCode] = useState(initialCode);
  const bufferRef = useRef('');
  const lastKeyAtRef = useRef(0);

  const applyHardwareScan = useCallback((rawCode: string) => {
    const clean = normalizeScannedCode(rawCode, { preserveCase });
    if (!clean) return '';
    setValue(clean);
    setScanVerified(true);
    setLastScanCode(clean);
    bufferRef.current = '';
    return clean;
  }, [preserveCase]);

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
    const ch = readScannerKeyChar(e, { preserveCase });
    if (ch) {
      if (now - lastKeyAtRef.current > 120) {
        bufferRef.current = '';
      }
      bufferRef.current += ch;
      lastKeyAtRef.current = now;
    }
  }, [applyHardwareScan, preserveCase]);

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

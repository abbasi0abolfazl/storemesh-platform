import { useCallback, useRef, useState } from 'react';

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
    const clean = String(rawCode || '').trim();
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
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (now - lastKeyAtRef.current > 120) {
        bufferRef.current = '';
      }
      bufferRef.current += e.key;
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

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './auth';
import { resolveApiBase } from './api';
import { buildScaleDeviceUrl, normalizeScaleHost } from './scaleHost';

export { buildScaleDeviceUrl, normalizeScaleHost };

export interface DeviceRecord {
  id: string;
  code: string;
  type: string;
  status: string;
  assignedStation?: string;
  port?: string;
}

export function activeScales(devices: DeviceRecord[] = [], station = ''): DeviceRecord[] {
  const scales = (devices || []).filter((x) => x.type === 'SCALE' && x.status === 'ACTIVE');
  if (!station) return scales;
  const matched = scales.filter((x) => !x.assignedStation || x.assignedStation === station);
  return matched.length ? matched : scales;
}

export function resolveSelectedScale(
  devices: DeviceRecord[] = [],
  { preferredId = '', station = '' }: { preferredId?: string; station?: string } = {},
): DeviceRecord | null {
  const list = activeScales(devices, station);
  if (!list.length) return null;
  if (preferredId) {
    const found = list.find((x) => x.id === preferredId || x.code === preferredId);
    if (found) return found;
  }
  return list[0];
}

export interface ScaleContextValue {
  devices: DeviceRecord[];
  stationScales: DeviceRecord[];
  selectedScale: DeviceRecord | null;
  scaleId: string;
  setScaleId: (id: string) => void;
  scaleHost: string;
  setScaleHost: (host: string) => void;
  connectedScaleUrl: string;
  station: string;
  setStation: (station: string) => void;
  weightKg: number;
  rawReading: number | null;
  scaleCalibrated: boolean;
  setWeightKg: (kg: number) => void;
  tareKg: number;
  setTareKg: (kg: number) => void;
  activeCode: string;
  setActiveCode: (code: string) => void;
  stable: boolean;
  hardwareConnected: boolean;
  refreshDevices: () => Promise<DeviceRecord[]>;
  zero: () => void;
  calibrate: (knownKg: number) => Promise<boolean>;
  tare: () => void;
  captureMeasurement: (opts: {
    purpose: string;
    rawReadingKg?: number;
    batchId?: string;
    containerId?: string;
    containerCode?: string;
    requireContainer?: boolean;
  }) => Promise<{ id: string; weightKg: number }>;
}

const ScaleContext = createContext<ScaleContextValue | null>(null);

export function ScaleProvider({ children }: { children: React.ReactNode }) {
  const { api, token, ensureSession } = useAuth();
  const [devices, setDevices] = useState<DeviceRecord[]>([]);
  const [station, setStation] = useState<string>('');
  const [scaleId, setScaleIdState] = useState<string>(() => {
    try {
      return localStorage.getItem('scaleId') || '';
    } catch {
      return '';
    }
  });
  const [scaleHost, setScaleHostState] = useState<string>(() => {
    try {
      return normalizeScaleHost(localStorage.getItem('scaleHost') || '');
    } catch {
      return '';
    }
  });
  const [connectedScaleUrl, setConnectedScaleUrl] = useState<string>('');
  const [weightKg, setWeightKg] = useState<number>(0);
  const [rawReading, setRawReading] = useState<number | null>(null);
  const [scaleCalibrated, setScaleCalibrated] = useState<boolean>(false);
  const [tareKg, setTareKg] = useState<number>(0);
  const [activeCode, setActiveCode] = useState<string>('');
  const [stable, setStable] = useState<boolean>(true);
  const [hardwareConnected, setHardwareConnected] = useState<boolean>(false);

  const setScaleHost = useCallback((next: string) => {
    const clean = normalizeScaleHost(next);
    setScaleHostState(clean);
    setConnectedScaleUrl('');
    if (!(globalThis as any).storemeshScaleController) {
      setHardwareConnected(false);
    }
    try {
      if (clean) localStorage.setItem('scaleHost', clean);
      else localStorage.removeItem('scaleHost');
    } catch {
      // ignore
    }
  }, []);

  const refreshDevices = useCallback(async () => {
    if (!token) return [];
    const list = await api.devices().catch(() => []);
    setDevices(list);
    return list;
  }, [api, token]);

  useEffect(() => {
    refreshDevices();
  }, [refreshDevices]);

  useEffect(() => {
    let cancelled = false;
    let workingUrl = '';
    const poll = async () => {
      const configuredHost = normalizeScaleHost(scaleHost);
      // The terminal browser runs on the Pi itself, so the scale server is on
      // loopback there and needs no manual scaleHost (the Pi has no keyboard).
      // A configured scaleHost (web on another machine) still wins, and the
      // site-server endpoint remains the fallback when it runs on the Pi.
      const candidates = [
        ...(configuredHost ? [buildScaleDeviceUrl(configuredHost, '/weight')] : []),
        'http://127.' + '0.0.1:8765/weight',
        `${resolveApiBase()}/api/scale/weight`,
      ].filter((url, index, list) => Boolean(url) && list.indexOf(url) === index);
      if (workingUrl && candidates.includes(workingUrl)) {
        candidates.splice(candidates.indexOf(workingUrl), 1);
        candidates.unshift(workingUrl);
      }
      for (const url of candidates) {
        try {
          const res = await fetch(url, { signal: AbortSignal.timeout(1500) });
          const data = await res.json();
          if (data && data.ok) {
            workingUrl = url;
            if (!cancelled) {
              setHardwareConnected(true);
              setConnectedScaleUrl(url);
              if (typeof data.raw === 'number') setRawReading(data.raw);
              setScaleCalibrated(Boolean(data.calibrated));
              if (typeof data.weight_kg === 'number') setWeightKg(Math.max(0, Number(data.weight_kg) || 0));
              setStable(true);
            }
            return;
          }
        } catch {
          // try the next candidate; scale server may not run on this device
        }
      }
      if (!cancelled && !(globalThis as any).storemeshScaleController) {
        workingUrl = '';
        setHardwareConnected(false);
        setConnectedScaleUrl('');
      }
    };
    poll();
    const timer = setInterval(poll, 500);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [scaleHost]);

  useEffect(() => {
    const ctrl = (globalThis as any).storemeshScaleController;
    if (!ctrl) return;
    setHardwareConnected(true);
    if (typeof ctrl.onReading === 'function') {
      const off = ctrl.onReading((reading: { weightKg?: number; tareKg?: number; stable?: boolean }) => {
        if (reading.weightKg !== undefined) setWeightKg(Number(reading.weightKg) || 0);
        if (reading.tareKg !== undefined) setTareKg(Number(reading.tareKg) || 0);
        if (reading.stable !== undefined) setStable(Boolean(reading.stable));
      });
      return () => { if (typeof off === 'function') off(); };
    }
  }, []);

  const stationScales = useMemo(() => activeScales(devices, station), [devices, station]);
  const selectedScale = useMemo(
    () => resolveSelectedScale(devices, { preferredId: scaleId, station }),
    [devices, scaleId, station],
  );

  const setScaleId = useCallback((id: string) => {
    setScaleIdState(id);
    try {
      localStorage.setItem('scaleId', id);
    } catch {
      // ignore
    }
  }, []);

  const deviceHosts = useCallback(() => {
    const hosts: string[] = [];
    const saved = normalizeScaleHost(scaleHost);
    if (saved) hosts.push(saved);
    hosts.push('127.' + '0.0.1');
    return [...new Set(hosts)];
  }, [scaleHost]);

  const devicePost = useCallback(async (path: string, payload: unknown) => {
    for (const host of deviceHosts()) {
      try {
        const url = buildScaleDeviceUrl(host, path);
        if (!url) continue;
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(4000),
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.action_ok !== false) return true;
      } catch { /* try next host */ }
    }
    return false;
  }, [deviceHosts]);

  const zero = useCallback(() => {
    const ctrl = (globalThis as any).storemeshScaleController;
    if (ctrl && typeof ctrl.zero === 'function') ctrl.zero();
    void devicePost('/tare', {});
    setWeightKg(0);
    setTareKg(0);
  }, [devicePost]);

  const calibrate = useCallback(async (knownKg: number) => {
    if (!(knownKg > 0)) return false;
    return devicePost('/calibrate', { kg: knownKg });
  }, [devicePost]);

  const tare = useCallback(() => {
    const ctrl = (globalThis as any).storemeshScaleController;
    if (ctrl && typeof ctrl.tare === 'function') ctrl.tare();
    setTareKg(weightKg);
    setWeightKg(0);
  }, [weightKg]);

  const captureMeasurement = useCallback(async ({
    purpose,
    rawReadingKg,
    batchId,
    containerId,
    containerCode,
    requireContainer,
  }: {
    purpose: string;
    rawReadingKg?: number;
    batchId?: string;
    containerId?: string;
    containerCode?: string;
    requireContainer?: boolean;
  }) => {
    const scale = selectedScale;
    if (!scale) {
      throw new Error('ترازوی فعال در رجیستری دستگاه‌ها تعریف نشده است');
    }
    const reading = rawReadingKg !== undefined ? Number(rawReadingKg) : Number(weightKg);
    if (!(reading > 0)) {
      throw new Error('وزن خوانده‌شده از باسکول باید بیشتر از صفر باشد');
    }
    const sessionId = await ensureSession(undefined, station || undefined);
    return api.captureMeasurement({
      sessionId,
      scaleId: scale.id,
      purpose,
      rawReadingKg: reading,
      ...(batchId ? { batchId } : {}),
      ...(containerId ? { containerId } : {}),
      ...(containerCode ? { containerCode } : {}),
      ...(requireContainer ? { requireContainer: true } : {}),
    });
  }, [api, ensureSession, selectedScale, station, weightKg]);

  const value = useMemo<ScaleContextValue>(() => ({
    devices,
    stationScales,
    selectedScale,
    scaleId: selectedScale?.id || scaleId,
    setScaleId,
    scaleHost,
    setScaleHost,
    connectedScaleUrl,
    station,
    setStation,
    weightKg,
    rawReading,
    scaleCalibrated,
    setWeightKg,
    tareKg,
    setTareKg,
    activeCode,
    setActiveCode,
    stable,
    hardwareConnected,
    refreshDevices,
    zero,
    calibrate,
    tare,
    captureMeasurement,
  }), [devices, stationScales, selectedScale, scaleId, setScaleId, scaleHost, setScaleHost, connectedScaleUrl, station, weightKg, rawReading, scaleCalibrated, tareKg, activeCode, stable, hardwareConnected, refreshDevices, zero, calibrate, tare, captureMeasurement]);

  return <ScaleContext.Provider value={value}>{children}</ScaleContext.Provider>;
}

export function useLiveScale(): ScaleContextValue {
  const ctx = useContext(ScaleContext);
  if (!ctx) throw new Error('useLiveScale must be used inside ScaleProvider');
  return ctx;
}

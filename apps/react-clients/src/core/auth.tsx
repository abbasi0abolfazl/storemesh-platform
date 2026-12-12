import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { createSiteApi, decodeJwtClaims, resolveApiBase, type JwtClaims, type SiteApiClient } from './api';

const DEFAULT_TOKEN_KEY = 'storemesh_terminal_token';
const DEVICE_KEY = 'storemesh_device_id';

function readStoredToken(storageKey: string): string {
  try {
    const raw = sessionStorage.getItem(storageKey) || '';
    if (!raw) return '';
    const claims = decodeJwtClaims(raw);
    if (claims.exp && claims.exp * 1000 <= Date.now()) {
      sessionStorage.removeItem(storageKey);
      return '';
    }
    return raw;
  } catch {
    return '';
  }
}

function readOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_KEY);
    if (existing) return existing;
    const created = `RPI-TERM-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    localStorage.setItem(DEVICE_KEY, created);
    return created;
  } catch {
    return 'RPI-TERM-IRAN-01';
  }
}

export interface AuthContextValue {
  token: string;
  claims: JwtClaims;
  deviceId: string;
  sessionId: string;
  selectedRole: string | null;
  activeStation: string;
  api: SiteApiClient;
  login: (username: string, password: string) => Promise<void>;
  loginBadge: (badgeCode: string, pin: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  logout: () => void;
  setSelectedRole: (role: string | null) => void;
  setActiveStation: (station: string) => void;
  ensureSession: (roleOverride?: string | null, stationOverride?: string | null) => Promise<string>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  children,
  storageKey = DEFAULT_TOKEN_KEY,
}: {
  children: React.ReactNode;
  storageKey?: string;
}) {
  const [token, setToken] = useState<string>(() => readStoredToken(storageKey));
  const [deviceId] = useState<string>(() => readOrCreateDeviceId());
  const [sessionId, setSessionId] = useState<string>('');
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [activeStation, setActiveStationState] = useState<string>('');
  const tokenRef = useRef(token);
  tokenRef.current = token;
  const sessionIdRef = useRef(sessionId);
  sessionIdRef.current = sessionId;
  const activeStationRef = useRef<string>('');
  const lastVerifiedAtRef = useRef<number>(0);
  const pendingSessionRef = useRef<Promise<string> | null>(null);

  const persistToken = useCallback((nextToken: string) => {
    tokenRef.current = nextToken;
    setToken(nextToken);
    try {
      if (nextToken) sessionStorage.setItem(storageKey, nextToken);
      else sessionStorage.removeItem(storageKey);
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

  const logout = useCallback(() => {
    persistToken('');
    setSessionId('');
    sessionIdRef.current = '';
    activeStationRef.current = '';
    setActiveStationState('');
    lastVerifiedAtRef.current = 0;
    pendingSessionRef.current = null;
    setSelectedRole(null);
  }, [persistToken]);

  const setActiveStation = useCallback((next: string) => {
    const clean = String(next || '').trim();
    if (clean !== activeStationRef.current) {
      activeStationRef.current = clean;
      setActiveStationState(clean);
      lastVerifiedAtRef.current = 0;
    }
  }, []);

  const api = useMemo(
    () => createSiteApi(() => resolveApiBase(), () => tokenRef.current, logout),
    [logout],
  );

  const claims = useMemo(() => decodeJwtClaims(token), [token]);

  const login = useCallback(async (username: string, password: string) => {
    const res = await api.login(username.trim(), password, deviceId);
    persistToken(res.token);
    setSessionId('');
    sessionIdRef.current = '';
  }, [api, deviceId, persistToken]);

  const loginBadge = useCallback(async (badgeCode: string, pin: string) => {
    const res = await api.loginBadge(badgeCode.trim(), pin, deviceId);
    persistToken(res.token);
    setSessionId('');
    sessionIdRef.current = '';
  }, [api, deviceId, persistToken]);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    await api.changePassword(currentPassword, newPassword);
  }, [api]);

  const ensureSession = useCallback(async (roleOverride?: string | null, stationOverride?: string | null) => {
    if (
      sessionIdRef.current &&
      roleOverride === undefined &&
      stationOverride === undefined &&
      Date.now() - lastVerifiedAtRef.current < 5000
    ) {
      return sessionIdRef.current;
    }
    if (pendingSessionRef.current && roleOverride === undefined && stationOverride === undefined) {
      return pendingSessionRef.current;
    }
    const task = (async () => {
      const operatorId = claims.sub || claims.username;
      if (!operatorId) throw new Error('هویت اپراتور معتبر نیست');
      const desiredRole = roleOverride !== undefined ? roleOverride : (selectedRole || claims.roles?.[0] || null);
      const desiredStation = (stationOverride !== undefined ? stationOverride : activeStationRef.current) || '';
      const sessions = await api.listSessions();

      const devices = await api.devices().catch(() => []);
      const activeTerminal =
        devices.find(
          (d: any) =>
            d.code === deviceId &&
            d.status === 'ACTIVE' &&
            (!d.assignedStation || !desiredStation || d.assignedStation === desiredStation),
        ) ||
        (desiredStation
          ? devices.find((d: any) => d.type === 'TERMINAL' && d.status === 'ACTIVE' && d.assignedStation === desiredStation)
          : null) ||
        devices.find((d: any) => d.type === 'TERMINAL' && d.status === 'ACTIVE' && !d.assignedStation) ||
        devices.find((d: any) => d.type === 'TERMINAL' && d.status === 'ACTIVE') ||
        devices.find((d: any) => d.status === 'ACTIVE');
      const resolvedDeviceId = activeTerminal?.code || deviceId;
      const resolvedStation = activeTerminal?.assignedStation || desiredStation || resolvedDeviceId;

      if (sessionIdRef.current && roleOverride === undefined && stationOverride === undefined) {
        const current = sessions.find((s: any) => s.id === sessionIdRef.current);
        if (
          current &&
          ['ACTIVE', 'SUSPENDED'].includes(current.status) &&
          current.station === resolvedStation &&
          (!desiredRole || current.selectedRole === desiredRole)
        ) {
          if (current.status === 'SUSPENDED') {
            await api.resumeSession(current.id);
          }
          lastVerifiedAtRef.current = Date.now();
          return current.id;
        }
        sessionIdRef.current = '';
        setSessionId('');
      }

      const existing = sessions.find(
        (s: any) =>
          s.operatorId === operatorId &&
          s.deviceId === resolvedDeviceId &&
          s.station === resolvedStation &&
          (!desiredRole || s.selectedRole === desiredRole) &&
          ['ACTIVE', 'SUSPENDED'].includes(s.status),
      );
      if (existing) {
        if (existing.status === 'SUSPENDED') {
          await api.resumeSession(existing.id);
        }
        sessionIdRef.current = existing.id;
        lastVerifiedAtRef.current = Date.now();
        setSessionId(existing.id);
        return existing.id;
      }
      const created = await api.createSession({
        operatorId,
        deviceId: resolvedDeviceId,
        station: resolvedStation,
        selectedRole: desiredRole,
      });
      sessionIdRef.current = created.id;
      lastVerifiedAtRef.current = Date.now();
      setSessionId(created.id);
      return created.id;
    })();
    pendingSessionRef.current = task;
    try {
      return await task;
    } finally {
      if (pendingSessionRef.current === task) {
        pendingSessionRef.current = null;
      }
    }
  }, [api, claims.roles, claims.sub, claims.username, deviceId, selectedRole]);

  const value = useMemo<AuthContextValue>(() => ({
    token,
    claims,
    deviceId,
    sessionId,
    selectedRole,
    activeStation,
    api,
    login,
    loginBadge,
    changePassword,
    logout,
    setSelectedRole,
    setActiveStation,
    ensureSession,
  }), [token, claims, deviceId, sessionId, selectedRole, activeStation, api, login, loginBadge, changePassword, logout, setActiveStation, ensureSession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

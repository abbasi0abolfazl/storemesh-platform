import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { apiRequest, createSiteApi, decodeJwtClaims, newIdempotencyKey, resolveApiBase, type JwtClaims, type SiteApiClient } from './api';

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

function readConfiguredDeviceId(defaultDeviceId = ''): string {
  try {
    if (typeof window !== 'undefined' && window.location?.search) {
      const fromQuery = new URLSearchParams(window.location.search).get('device')?.trim();
      if (fromQuery) {
        localStorage.setItem(DEVICE_KEY, fromQuery);
        return fromQuery;
      }
    }
    const existing = (localStorage.getItem(DEVICE_KEY) || '').trim();
    if (existing) return existing;
    return defaultDeviceId.trim();
  } catch {
    return defaultDeviceId.trim();
  }
}

function readStoredSessionId(storageKey: string): string {
  try {
    return (sessionStorage.getItem(`${storageKey}:session`) || '').trim();
  } catch {
    return '';
  }
}

export interface AuthContextValue {
  token: string;
  claims: JwtClaims;
  deviceId: string;
  setDeviceId: (next: string) => void;
  sessionId: string;
  selectedRole: string | null;
  activeStation: string;
  api: SiteApiClient;
  login: (username: string, password: string) => Promise<void>;
  loginBadge: (badgeCode: string, pin: string) => Promise<void>;
  loginTerminal: (payload: { badgeCode?: string; username?: string }) => Promise<void>;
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
  defaultDeviceId = '',
}: {
  children: React.ReactNode;
  storageKey?: string;
  defaultDeviceId?: string;
}) {
  const [token, setToken] = useState<string>(() => readStoredToken(storageKey));
  const [deviceId, setDeviceIdState] = useState<string>(() => readConfiguredDeviceId(defaultDeviceId));
  const [sessionId, setSessionId] = useState<string>(() => (readStoredToken(storageKey) ? readStoredSessionId(storageKey) : ''));
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [activeStation, setActiveStationState] = useState<string>('');
  const tokenRef = useRef(token);
  tokenRef.current = token;
  const sessionIdRef = useRef(sessionId);
  sessionIdRef.current = sessionId;
  const activeStationRef = useRef<string>('');
  const lastVerifiedAtRef = useRef<number>(0);
  const pendingSessionRef = useRef<Promise<string> | null>(null);

  const persistSessionId = useCallback((nextSessionId: string) => {
    sessionIdRef.current = nextSessionId;
    setSessionId(nextSessionId);
    try {
      if (nextSessionId) sessionStorage.setItem(`${storageKey}:session`, nextSessionId);
      else sessionStorage.removeItem(`${storageKey}:session`);
    } catch {
      // ignore storage errors
    }
  }, [storageKey]);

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

  const setDeviceId = useCallback((next: string) => {
    const clean = String(next || '').trim();
    setDeviceIdState(clean);
    persistSessionId('');
    lastVerifiedAtRef.current = 0;
    try {
      if (clean) localStorage.setItem(DEVICE_KEY, clean);
      else localStorage.removeItem(DEVICE_KEY);
    } catch {
      // ignore storage errors
    }
  }, [persistSessionId]);

  const logout = useCallback(() => {
    const oldToken = tokenRef.current;
    const activeSessionId = sessionIdRef.current;
    const oldClaims = decodeJwtClaims(oldToken);
    const oldOperatorId = oldClaims.sub || oldClaims.username || '';
    const oldDeviceId = (oldClaims.deviceId || deviceId || '').trim();
    const jti = oldClaims.jti;
    persistToken('');
    persistSessionId('');
    activeStationRef.current = '';
    setActiveStationState('');
    lastVerifiedAtRef.current = 0;
    pendingSessionRef.current = null;
    setSelectedRole(null);
    if (oldToken) {
      const apiBase = resolveApiBase();
      void (async () => {
        if (activeSessionId) {
          try {
            await apiRequest(apiBase, `/api/sessions/${encodeURIComponent(activeSessionId)}/complete`, oldToken, { method: 'POST', body: {}, idempotencyKey: newIdempotencyKey() });
          } catch {
            // ignore session completion errors during logout
          }
        } else if (oldOperatorId) {
          try {
            const listed = await apiRequest<{ items?: any[] }>(apiBase, '/api/sessions', oldToken);
            const activeOwnSessions = (listed?.items ?? []).filter(
              (s: any) =>
                s.status === 'ACTIVE' &&
                s.operatorId === oldOperatorId &&
                (!oldDeviceId || s.deviceId === oldDeviceId),
            );
            for (const s of activeOwnSessions) {
              try {
                await apiRequest(apiBase, `/api/sessions/${encodeURIComponent(s.id)}/complete`, oldToken, { method: 'POST', body: {}, idempotencyKey: newIdempotencyKey() });
              } catch {
                // ignore individual completion failures during logout
              }
            }
          } catch {
            // ignore listing errors during logout
          }
        }
        if (jti) {
          try {
            await apiRequest(apiBase, `/api/auth/sessions/${encodeURIComponent(jti)}/revoke`, oldToken, { method: 'POST', body: {} });
          } catch {
            // ignore revoke errors during logout
          }
        }
      })();
    }
  }, [deviceId, persistSessionId, persistToken]);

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
    const cleanDevice = deviceId.trim();
    const res = await api.login(username.trim(), password, cleanDevice);
    if (cleanDevice) {
      try { localStorage.setItem(DEVICE_KEY, cleanDevice); } catch { /* ignore */ }
    }
    persistToken(res.token);
    persistSessionId('');
  }, [api, deviceId, persistSessionId, persistToken]);

  const loginBadge = useCallback(async (badgeCode: string, pin: string) => {
    const cleanDevice = deviceId.trim();
    const res = await api.loginBadge(badgeCode.trim(), pin, cleanDevice);
    if (cleanDevice) {
      try { localStorage.setItem(DEVICE_KEY, cleanDevice); } catch { /* ignore */ }
    }
    persistToken(res.token);
    persistSessionId('');
  }, [api, deviceId, persistSessionId, persistToken]);

  const loginTerminal = useCallback(async (payload: { badgeCode?: string; username?: string }) => {
    const cleanDevice = deviceId.trim();
    const res = await api.loginTerminal(payload, cleanDevice);
    if (cleanDevice) {
      try { localStorage.setItem(DEVICE_KEY, cleanDevice); } catch { /* ignore */ }
    }
    persistToken(res.token);
    persistSessionId('');
  }, [api, deviceId, persistSessionId, persistToken]);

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
      const initiatingToken = tokenRef.current;
      const assertSameUser = () => {
        if (tokenRef.current !== initiatingToken) throw new Error('نشست کاربر تغییر کرده است');
      };
      const operatorId = claims.sub || claims.username;
      if (!operatorId) throw new Error('هویت اپراتور معتبر نیست');
      const desiredRole = roleOverride !== undefined ? roleOverride : (selectedRole || claims.roles?.[0] || null);
      const desiredStation = (stationOverride !== undefined ? stationOverride : activeStationRef.current) || '';
      const sessions = await api.listSessions();
      assertSameUser();

      const devices = await api.devices();
      assertSameUser();
      const targetDeviceCode = (claims.deviceId || deviceId || '').trim();
      const activeTerminal =
        devices.find(
          (d: any) =>
            d.code === targetDeviceCode &&
            d.status === 'ACTIVE' &&
            (!d.assignedStation || !desiredStation || d.assignedStation === desiredStation),
        ) ||
        devices.find(
          (d: any) =>
            d.status === 'ACTIVE' &&
            (!d.assignedStation || !desiredStation || d.assignedStation === desiredStation),
        ) ||
        devices.find((d: any) => d.status === 'ACTIVE');
      const resolvedDeviceId = activeTerminal?.code || targetDeviceCode || 'BROWSER-DEVICE';
      const resolvedStation = activeTerminal?.assignedStation || desiredStation || resolvedDeviceId;

      if (desiredStation) {
        const staleSameDeviceSessions = sessions.filter(
          (s: any) =>
            s.operatorId === operatorId &&
            s.deviceId === resolvedDeviceId &&
            s.status === 'ACTIVE' &&
            (s.station !== resolvedStation || (desiredRole && s.selectedRole !== desiredRole)),
        );
        let openDeliverySessionIds: Set<string> | null = null;
        if (staleSameDeviceSessions.some((s: any) => s.station === 'RECEIVING')) {
          try {
            const allDeliveries = await api.deliveries();
            assertSameUser();
            openDeliverySessionIds = new Set(
              allDeliveries
                .filter((d: any) => d.status === 'OPEN' && d.sessionId)
                .map((d: any) => String(d.sessionId)),
            );
          } catch {
            // Fail-safe: do not close active RECEIVING sessions if deliveries cannot be checked.
            openDeliverySessionIds = null;
          }
        }
        for (const stale of staleSameDeviceSessions) {
          if (stale.station === 'RECEIVING' && (!openDeliverySessionIds || openDeliverySessionIds.has(stale.id))) {
            continue;
          }
          try {
            await api.completeSession(stale.id);
          } catch {
            // ignore if session already transitioned concurrently
          }
          assertSameUser();
        }
      }

      if (sessionIdRef.current && roleOverride === undefined && stationOverride === undefined) {
        const current = sessions.find((s: any) => s.id === sessionIdRef.current);
        if (
          current &&
          current.operatorId === operatorId &&
          current.deviceId === resolvedDeviceId &&
          ['ACTIVE', 'SUSPENDED'].includes(current.status) &&
          current.station === resolvedStation &&
          (!desiredRole || current.selectedRole === desiredRole)
        ) {
          if (current.status === 'SUSPENDED') {
            await api.resumeSession(current.id);
          }
          assertSameUser();
          lastVerifiedAtRef.current = Date.now();
          return current.id;
        }
        persistSessionId('');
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
        assertSameUser();
        persistSessionId(existing.id);
        lastVerifiedAtRef.current = Date.now();
        return existing.id;
      }
      const created = await api.createSession({
        operatorId,
        deviceId: resolvedDeviceId,
        station: resolvedStation,
        selectedRole: desiredRole,
      });
      assertSameUser();
      persistSessionId(created.id);
      lastVerifiedAtRef.current = Date.now();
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
  }, [api, claims.deviceId, claims.roles, claims.sub, claims.username, deviceId, persistSessionId, selectedRole]);

  const value = useMemo<AuthContextValue>(() => ({
    token,
    claims,
    deviceId,
    setDeviceId,
    sessionId,
    selectedRole,
    activeStation,
    api,
    login,
    loginBadge,
    loginTerminal,
    changePassword,
    logout,
    setSelectedRole,
    setActiveStation,
    ensureSession,
  }), [token, claims, deviceId, setDeviceId, sessionId, selectedRole, activeStation, api, login, loginBadge, loginTerminal, changePassword, logout, setActiveStation, ensureSession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { authService } from '../services/authService';
import { tokenStore } from '../lib/api/tokenStore';
import type { Session } from '../lib/api/types';
import { clearStoredRefreshToken, getStoredRefreshToken, setStoredRefreshToken } from './storage';

type SessionStatus = 'loading' | 'authenticated' | 'unauthenticated';

type SessionContextValue = {
  status: SessionStatus;
  session: Session | null;
  principal: Session['principal'] | null;
  signIn: (session: Session) => Promise<void>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<Session | null>;
};

const SessionContext = createContext<SessionContextValue | undefined>(undefined);

function applySession(session: Session | null) {
  tokenStore.setAccessToken(session?.accessToken ?? null);
  tokenStore.setRefreshToken(session?.refreshToken ?? null);
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<SessionStatus>('loading');
  const [session, setSession] = useState<Session | null>(null);
  const refreshPromise = useRef<Promise<Session | null> | null>(null);

  const clearSession = useCallback(async () => {
    refreshPromise.current = null;
    applySession(null);
    tokenStore.clear();
    await clearStoredRefreshToken();
    setSession(null);
    setStatus('unauthenticated');
  }, []);

  const signIn = useCallback(async (next: Session) => {
    applySession(next);
    await setStoredRefreshToken(next.refreshToken);
    setSession(next);
    setStatus('authenticated');
  }, []);

  const refreshSession = useCallback(async () => {
    if (refreshPromise.current) return refreshPromise.current;
    const run = async () => {
      const stored = tokenStore.getRefreshToken() || await getStoredRefreshToken();
      if (!stored) {
        await clearSession();
        return null;
      }
      try {
        const next = await authService.refresh(stored);
        await signIn(next);
        return next;
      } catch {
        await clearSession();
        return null;
      } finally {
        refreshPromise.current = null;
      }
    };
    const promise = run();
    refreshPromise.current = promise;
    return promise;
  }, [clearSession, signIn]);

  const signOut = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
    } finally {
      await clearSession();
    }
  }, [clearSession]);

  useEffect(() => {
    tokenStore.setRefreshHandler(async () => {
      const next = await refreshSession();
      return next?.accessToken ?? null;
    });
    tokenStore.setUnauthorizedHandler(async () => {
      await clearSession();
    });
    return () => {
      tokenStore.setRefreshHandler(null);
      tokenStore.setUnauthorizedHandler(null);
    };
  }, [clearSession, refreshSession]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const stored = await getStoredRefreshToken();
      if (!mounted) return;
      if (!stored && Platform.OS !== 'web') {
        setStatus('unauthenticated');
        return;
      }
      tokenStore.setRefreshToken(stored);
      const next = await refreshSession();
      if (!mounted) return;
      if (!next) setStatus('unauthenticated');
    })();
    return () => {
      mounted = false;
    };
  }, [refreshSession]);

  const value = useMemo<SessionContextValue>(() => ({
    status,
    session,
    principal: session?.principal ?? null,
    signIn,
    signOut,
    refreshSession,
  }), [status, session, signIn, signOut, refreshSession]);

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used within SessionProvider');
  return ctx;
}

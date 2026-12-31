import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useProgress } from './progressContext';
import type { LearnerProfileProgress } from '../types/curriculum';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
}

export type AuthActionResult = { ok: true } | { ok: false; error: string };

interface AuthContextValue {
  user: AuthUser | null;
  apiAvailable: boolean;
  loading: boolean;
  syncState: 'idle' | 'syncing' | 'saved' | 'offline';
  signUp: (email: string, password: string, displayName?: string) => Promise<AuthActionResult>;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

async function safeJsonFetch(
  url: string,
  init?: RequestInit
): Promise<{ reachable: true; status: number; data: Record<string, unknown> } | { reachable: false }> {
  try {
    const res = await fetch(url, {
      credentials: 'include',
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      return { reachable: false };
    }
    const data = (await res.json()) as Record<string, unknown>;
    return { reachable: true, status: res.status, data };
  } catch {
    return { reachable: false };
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { activeLearner, replaceActiveLearner } = useProgress();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [apiAvailable, setApiAvailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [syncState, setSyncState] = useState<'idle' | 'syncing' | 'saved' | 'offline'>('idle');
  const skipNextSyncRef = useRef(false);
  const lastSyncedJsonRef = useRef<string>('');

  // Quietly probe /api/auth/me on mount; stay in guest mode when static-only dev is running
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await safeJsonFetch('/api/auth/me', { method: 'GET' });
      if (cancelled) return;
      if (!res.reachable) {
        setApiAvailable(false);
        setLoading(false);
        return;
      }
      setApiAvailable(true);
      const maybeUser = res.data.user as AuthUser | null;
      const maybeProgress = res.data.progress as LearnerProfileProgress | null;
      if (maybeUser) {
        setUser(maybeUser);
        if (maybeProgress) {
          skipNextSyncRef.current = true;
          lastSyncedJsonRef.current = JSON.stringify(maybeProgress);
          replaceActiveLearner(maybeProgress);
        }
      }
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [replaceActiveLearner]);

  // Debounced background sync to D1 whenever the signed-in learner's progress changes
  useEffect(() => {
    if (!user || !apiAvailable) return;
    const serialized = JSON.stringify(activeLearner);
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      lastSyncedJsonRef.current = serialized;
      return;
    }
    if (serialized === lastSyncedJsonRef.current) return;

    const timer = window.setTimeout(async () => {
      setSyncState('syncing');
      const res = await safeJsonFetch('/api/progress', {
        method: 'PUT',
        body: JSON.stringify({ progress: activeLearner }),
      });
      if (!res.reachable) {
        setSyncState('offline');
        return;
      }
      if (res.status >= 200 && res.status < 300) {
        lastSyncedJsonRef.current = serialized;
        setSyncState('saved');
      } else {
        setSyncState('offline');
      }
    }, 550);

    return () => window.clearTimeout(timer);
  }, [activeLearner, user, apiAvailable]);

  const signUp = useCallback(
    async (email: string, password: string, displayName?: string): Promise<AuthActionResult> => {
      const res = await safeJsonFetch('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password,
          displayName,
          localProgress: activeLearner,
        }),
      });
      if (!res.reachable) {
        setApiAvailable(false);
        return {
          ok: false,
          error: 'Account service is offline right now. Your progress stays safely saved in this browser.',
        };
      }
      setApiAvailable(true);
      if (res.status >= 400) {
        return { ok: false, error: String(res.data.error ?? 'Could not create account.') };
      }
      const nextUser = res.data.user as AuthUser;
      const mergedProgress = res.data.progress as LearnerProfileProgress | null;
      setUser(nextUser);
      if (mergedProgress) {
        skipNextSyncRef.current = true;
        lastSyncedJsonRef.current = JSON.stringify(mergedProgress);
        replaceActiveLearner(mergedProgress);
      }
      setSyncState('saved');
      return { ok: true };
    },
    [activeLearner, replaceActiveLearner]
  );

  const signIn = useCallback(
    async (email: string, password: string): Promise<AuthActionResult> => {
      const res = await safeJsonFetch('/api/auth/signin', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password,
          localProgress: activeLearner,
        }),
      });
      if (!res.reachable) {
        setApiAvailable(false);
        return {
          ok: false,
          error: 'Account service is offline right now. Your progress stays safely saved in this browser.',
        };
      }
      setApiAvailable(true);
      if (res.status >= 400) {
        return { ok: false, error: String(res.data.error ?? 'Could not sign in.') };
      }
      const nextUser = res.data.user as AuthUser;
      const mergedProgress = res.data.progress as LearnerProfileProgress | null;
      setUser(nextUser);
      if (mergedProgress) {
        skipNextSyncRef.current = true;
        lastSyncedJsonRef.current = JSON.stringify(mergedProgress);
        replaceActiveLearner(mergedProgress);
      }
      setSyncState('saved');
      return { ok: true };
    },
    [activeLearner, replaceActiveLearner]
  );

  const signOut = useCallback(async () => {
    await safeJsonFetch('/api/auth/signout', { method: 'POST' });
    setUser(null);
    setSyncState('idle');
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, apiAvailable, loading, syncState, signUp, signIn, signOut }),
    [user, apiAvailable, loading, syncState, signUp, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>.');
  return ctx;
}

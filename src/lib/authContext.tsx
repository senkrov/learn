import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useProgress } from './progressContext';
import type { LearnerProfileProgress } from '../types/curriculum';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  hasPassword: boolean;
}

export interface AuthCapabilities {
  emailConfigured: boolean;
  googleConfigured: boolean;
}

export type SyncState = 'idle' | 'syncing' | 'saved' | 'offline';

type ActionResult = { ok: true; message?: string; verificationSent?: boolean } | { ok: false; error: string };

interface AuthContextValue {
  user: AuthUser | null;
  capabilities: AuthCapabilities;
  apiAvailable: boolean;
  loading: boolean;
  syncState: SyncState;
  refreshAuth: () => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<ActionResult>;
  signIn: (email: string, password: string) => Promise<ActionResult>;
  signOut: () => Promise<void>;
  signOutAll: () => Promise<ActionResult>;
  verifyEmail: (token: string) => Promise<ActionResult>;
  resendVerification: () => Promise<ActionResult>;
  requestPasswordReset: (email: string) => Promise<ActionResult>;
  completePasswordReset: (token: string, newPassword: string) => Promise<ActionResult>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<ActionResult>;
  deleteAccount: (confirm: string, password?: string) => Promise<ActionResult>;
}

const DEFAULT_CAPABILITIES: AuthCapabilities = {
  emailConfigured: false,
  googleConfigured: false,
};

const AuthContext = createContext<AuthContextValue | null>(null);

async function safeJsonFetch(
  url: string,
  init?: RequestInit
): Promise<{ reachable: boolean; status: number; data: Record<string, unknown> }> {
  try {
    const res = await fetch(url, {
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      ...init,
    });
    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      return { reachable: false, status: res.status, data: {} };
    }
    const data = (await res.json()) as Record<string, unknown>;
    return { reachable: true, status: res.status, data };
  } catch {
    return { reachable: false, status: 0, data: {} };
  }
}

function parseCapabilities(raw: unknown): AuthCapabilities {
  if (!raw || typeof raw !== 'object') return DEFAULT_CAPABILITIES;
  const obj = raw as Record<string, unknown>;
  return {
    emailConfigured: Boolean(obj.emailConfigured),
    googleConfigured: Boolean(obj.googleConfigured),
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { activeLearner, replaceActiveLearner } = useProgress();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [capabilities, setCapabilities] = useState<AuthCapabilities>(DEFAULT_CAPABILITIES);
  const [apiAvailable, setApiAvailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [syncState, setSyncState] = useState<SyncState>('idle');

  const skipNextSyncRef = useRef(false);
  const lastSyncedJsonRef = useRef<string>('');
  const activeLearnerRef = useRef(activeLearner);
  activeLearnerRef.current = activeLearner;

  const refreshAuth = useCallback(async () => {
    const res = await safeJsonFetch('/api/auth/me', { method: 'GET' });
    if (!res.reachable) {
      setApiAvailable(false);
      setLoading(false);
      return;
    }
    setApiAvailable(true);
    setCapabilities(parseCapabilities(res.data.capabilities));
    const remoteUser = (res.data.user as AuthUser | null) ?? null;
    const remoteProgress = (res.data.progress as LearnerProfileProgress | null) ?? null;
    setUser(remoteUser);

    if (remoteUser) {
      const hashHasGoogleOk =
        typeof window !== 'undefined' && window.location.hash.includes('google=ok');
      if (hashHasGoogleOk) {
        // Merge any local guest progress into the newly Google-authenticated account
        const mergeRes = await safeJsonFetch('/api/progress', {
          method: 'PUT',
          body: JSON.stringify({ progress: activeLearnerRef.current }),
        });
        if (mergeRes.reachable && mergeRes.status === 200 && mergeRes.data.progress) {
          const merged = mergeRes.data.progress as LearnerProfileProgress;
          skipNextSyncRef.current = true;
          lastSyncedJsonRef.current = JSON.stringify(merged);
          replaceActiveLearner(merged);
          setSyncState('saved');
          setLoading(false);
          return;
        }
      }
      if (remoteProgress) {
        skipNextSyncRef.current = true;
        lastSyncedJsonRef.current = JSON.stringify(remoteProgress);
        replaceActiveLearner(remoteProgress);
      }
      setSyncState('saved');
    }
    setLoading(false);
  }, [replaceActiveLearner]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!active) return;
      await refreshAuth();
    })();
    return () => {
      active = false;
    };
  }, [refreshAuth]);

  // Debounced sync to /api/progress whenever signed in and local progress changes
  useEffect(() => {
    if (!user || !apiAvailable) return;
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }
    const serialized = JSON.stringify(activeLearner);
    if (serialized === lastSyncedJsonRef.current) return;

    setSyncState('syncing');
    const timer = window.setTimeout(async () => {
      const res = await safeJsonFetch('/api/progress', {
        method: 'PUT',
        body: JSON.stringify({ progress: activeLearner }),
      });
      if (res.reachable && res.status === 200) {
        lastSyncedJsonRef.current = serialized;
        setSyncState('saved');
      } else {
        setSyncState('offline');
      }
    }, 600);

    return () => window.clearTimeout(timer);
  }, [activeLearner, user, apiAvailable]);

  const signUp = useCallback(
    async (email: string, password: string, displayName: string): Promise<ActionResult> => {
      const res = await safeJsonFetch('/api/auth/signup', {
        method: 'POST',
        body: JSON.stringify({
          email,
          password,
          displayName: displayName.trim() || activeLearner.name,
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
      if (res.data.capabilities) setCapabilities(parseCapabilities(res.data.capabilities));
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
      return { ok: true, verificationSent: Boolean(res.data.verificationSent) };
    },
    [activeLearner, replaceActiveLearner]
  );

  const signIn = useCallback(
    async (email: string, password: string): Promise<ActionResult> => {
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
      if (res.data.capabilities) setCapabilities(parseCapabilities(res.data.capabilities));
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

  const signOutAll = useCallback(async (): Promise<ActionResult> => {
    const res = await safeJsonFetch('/api/auth/signout-all', { method: 'POST' });
    if (!res.reachable) return { ok: false, error: 'Account service is offline right now.' };
    if (res.status >= 400) return { ok: false, error: String(res.data.error ?? 'Could not sign out everywhere.') };
    setUser(null);
    setSyncState('idle');
    return { ok: true };
  }, []);

  const verifyEmail = useCallback(async (token: string): Promise<ActionResult> => {
    const res = await safeJsonFetch('/api/auth/verify-email', {
      method: 'POST',
      body: JSON.stringify({ token }),
    });
    if (!res.reachable) return { ok: false, error: 'Account service is offline right now.' };
    if (res.status >= 400) return { ok: false, error: String(res.data.error ?? 'Could not verify email.') };
    setUser((prev) => (prev ? { ...prev, emailVerified: true } : prev));
    return { ok: true };
  }, []);

  const resendVerification = useCallback(async (): Promise<ActionResult> => {
    const res = await safeJsonFetch('/api/auth/resend-verification', { method: 'POST' });
    if (!res.reachable) return { ok: false, error: 'Account service is offline right now.' };
    if (res.status >= 400) return { ok: false, error: String(res.data.error ?? 'Could not send verification link.') };
    if (res.data.alreadyVerified) {
      setUser((prev) => (prev ? { ...prev, emailVerified: true } : prev));
      return { ok: true, message: 'Your email is already verified.' };
    }
    return { ok: true, message: 'Verification link sent. Check your inbox.' };
  }, []);

  const requestPasswordReset = useCallback(async (email: string): Promise<ActionResult> => {
    const res = await safeJsonFetch('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    if (!res.reachable) return { ok: false, error: 'Account service is offline right now.' };
    if (res.status >= 400) return { ok: false, error: String(res.data.error ?? 'Could not request a reset link.') };
    return {
      ok: true,
      message: String(res.data.message ?? 'If an account matches that email, a reset link is on the way.'),
    };
  }, []);

  const completePasswordReset = useCallback(
    async (token: string, newPassword: string): Promise<ActionResult> => {
      const res = await safeJsonFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, newPassword }),
      });
      if (!res.reachable) return { ok: false, error: 'Account service is offline right now.' };
      if (res.status >= 400) return { ok: false, error: String(res.data.error ?? 'Could not reset password.') };
      if (res.data.user) {
        setUser(res.data.user as AuthUser);
        if (res.data.progress) {
          const p = res.data.progress as LearnerProfileProgress;
          skipNextSyncRef.current = true;
          lastSyncedJsonRef.current = JSON.stringify(p);
          replaceActiveLearner(p);
        }
        setSyncState('saved');
      }
      return { ok: true };
    },
    [replaceActiveLearner]
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<ActionResult> => {
      const res = await safeJsonFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (!res.reachable) return { ok: false, error: 'Account service is offline right now.' };
      if (res.status >= 400) return { ok: false, error: String(res.data.error ?? 'Could not change password.') };
      setUser((prev) => (prev ? { ...prev, hasPassword: true } : prev));
      return { ok: true, message: 'Password updated. All other devices were signed out.' };
    },
    []
  );

  const deleteAccount = useCallback(async (confirm: string, password?: string): Promise<ActionResult> => {
    const res = await safeJsonFetch('/api/auth/account', {
      method: 'DELETE',
      body: JSON.stringify({ confirm, password }),
    });
    if (!res.reachable) return { ok: false, error: 'Account service is offline right now.' };
    if (res.status >= 400) return { ok: false, error: String(res.data.error ?? 'Could not delete account.') };
    setUser(null);
    setSyncState('idle');
    return { ok: true };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      capabilities,
      apiAvailable,
      loading,
      syncState,
      refreshAuth,
      signUp,
      signIn,
      signOut,
      signOutAll,
      verifyEmail,
      resendVerification,
      requestPasswordReset,
      completePasswordReset,
      changePassword,
      deleteAccount,
    }),
    [
      user,
      capabilities,
      apiAvailable,
      loading,
      syncState,
      refreshAuth,
      signUp,
      signIn,
      signOut,
      signOutAll,
      verifyEmail,
      resendVerification,
      requestPasswordReset,
      completePasswordReset,
      changePassword,
      deleteAccount,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>.');
  return ctx;
}

import { describe, expect, it } from 'vitest';
import { handleApiRequest } from '../../worker/api';
import { hashPassword, sha256Base64Url, verifyPassword } from '../../worker/crypto';
import type { D1DatabaseLike, SendEmailMessageBuilder, WorkerEnv } from '../../worker/types';

function createMockDb(): D1DatabaseLike {
  const users = new Map<
    string,
    {
      id: string;
      email: string;
      display_name: string;
      password_hash: string | null;
      email_verified_at: string | null;
    }
  >();
  const identities = new Map<string, { id: string; user_id: string; provider: string; provider_subject: string }>();
  const sessions = new Map<string, { id: string; user_id: string; token_hash: string; expires_at: string }>();
  const progress = new Map<string, string>();
  const tokens = new Map<
    string,
    { id: string; user_id: string; purpose: string; token_hash: string; expires_at: string; used_at: string | null }
  >();
  const rateLimits = new Map<string, { count: number; window_start: number }>();
  const oauthStates = new Map<string, { state_hash: string; provider: string; code_verifier: string; expires_at: string }>();

  return {
    prepare(query: string) {
      let args: unknown[] = [];
      const stmt = {
        bind(...values: unknown[]) {
          args = values;
          return stmt;
        },
        async first<T>() {
          if (query.includes('FROM users WHERE email = ?')) {
            const email = String(args[0]);
            for (const u of users.values()) {
              if (u.email === email) return { ...u } as T;
            }
            return null;
          }
          if (query.includes('FROM users WHERE id = ?')) {
            const u = users.get(String(args[0]));
            return (u ? { ...u } : null) as T | null;
          }
          if (query.includes('FROM sessions s') && query.includes('WHERE s.token_hash = ?')) {
            const s = sessions.get(String(args[0]));
            if (!s) return null;
            const u = users.get(s.user_id);
            if (!u) return null;
            return {
              id: u.id,
              email: u.email,
              display_name: u.display_name,
              password_hash: u.password_hash,
              email_verified_at: u.email_verified_at,
              expires_at: s.expires_at,
            } as T;
          }
          if (query.includes('SELECT progress_json FROM user_progress WHERE user_id = ?')) {
            const p = progress.get(String(args[0]));
            return (p ? { progress_json: p } : null) as T | null;
          }
          if (query.includes('FROM auth_tokens WHERE token_hash = ?')) {
            const t = tokens.get(String(args[0]));
            return (t ? { ...t } : null) as T | null;
          }
          if (query.includes('FROM rate_limits WHERE bucket_key = ?')) {
            const r = rateLimits.get(String(args[0]));
            return (r ? { ...r } : null) as T | null;
          }
          if (query.includes('FROM oauth_states WHERE state_hash = ?')) {
            const s = oauthStates.get(String(args[0]));
            if (!s || s.provider !== String(args[1])) return null;
            return { code_verifier: s.code_verifier, expires_at: s.expires_at } as T;
          }
          if (query.includes('FROM auth_identities WHERE provider = ? AND provider_subject = ?')) {
            const key = `${args[0]}:${args[1]}`;
            const idRow = identities.get(key);
            return (idRow ? { user_id: idRow.user_id } : null) as T | null;
          }
          return null;
        },
        async run() {
          if (query.startsWith('INSERT INTO users')) {
            if (query.includes('NULL, ?, ?, ?')) {
              // google signup (password_hash = NULL, email_verified_at = now)
              const [id, email, display_name, verifiedAt] = args as [string, string, string, string];
              users.set(id, { id, email, display_name, password_hash: null, email_verified_at: verifiedAt });
            } else {
              // signup (email_verified_at = NULL)
              const [id, email, display_name, password_hash] = args as [string, string, string, string | null];
              users.set(id, { id, email, display_name, password_hash, email_verified_at: null });
            }
          } else if (query.startsWith('UPDATE users SET email_verified_at = ?, updated_at = ? WHERE id = ?')) {
            const [verifiedAt, , id] = args as [string, string, string];
            const u = users.get(id);
            if (u) u.email_verified_at = verifiedAt;
          } else if (query.startsWith('UPDATE users SET password_hash = ?, email_verified_at = ?, updated_at = ? WHERE id = ?')) {
            const [pw, verifiedAt, , id] = args as [string, string, string, string];
            const u = users.get(id);
            if (u) {
              u.password_hash = pw;
              u.email_verified_at = verifiedAt;
            }
          } else if (query.startsWith('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?')) {
            const [pw, , id] = args as [string, string, string];
            const u = users.get(id);
            if (u) u.password_hash = pw;
          } else if (query.startsWith('DELETE FROM users WHERE id = ?')) {
            users.delete(String(args[0]));
          } else if (query.includes('INTO auth_identities')) {
            const [id, user_id, provider, provider_subject] = args as [string, string, string, string];
            const key = `${provider}:${provider_subject}`;
            if (!identities.has(key)) identities.set(key, { id, user_id, provider, provider_subject });
          } else if (query.startsWith('DELETE FROM auth_identities WHERE user_id = ?')) {
            const uid = String(args[0]);
            for (const [k, v] of identities.entries()) if (v.user_id === uid) identities.delete(k);
          } else if (query.startsWith('INSERT INTO sessions')) {
            const [id, user_id, token_hash, expires_at] = args as [string, string, string, string];
            sessions.set(token_hash, { id, user_id, token_hash, expires_at });
          } else if (query.startsWith('DELETE FROM sessions WHERE token_hash = ?')) {
            sessions.delete(String(args[0]));
          } else if (query.startsWith('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?')) {
            const [uid, keepHash] = args as [string, string];
            for (const [k, v] of sessions.entries()) {
              if (v.user_id === uid && k !== keepHash) sessions.delete(k);
            }
          } else if (query.startsWith('DELETE FROM sessions WHERE user_id = ?')) {
            const uid = String(args[0]);
            for (const [k, v] of sessions.entries()) if (v.user_id === uid) sessions.delete(k);
          } else if (query.includes('INSERT INTO user_progress')) {
            const [user_id, progress_json] = args as [string, string];
            progress.set(user_id, progress_json);
          } else if (query.startsWith('DELETE FROM user_progress WHERE user_id = ?')) {
            progress.delete(String(args[0]));
          } else if (query.startsWith('INSERT INTO auth_tokens')) {
            const [id, user_id, purpose, token_hash, expires_at] = args as [string, string, string, string, string];
            tokens.set(token_hash, { id, user_id, purpose, token_hash, expires_at, used_at: null });
          } else if (query.startsWith('UPDATE auth_tokens SET used_at = ? WHERE user_id = ? AND purpose = ?')) {
            const [usedAt, uid, purpose] = args as [string, string, string];
            for (const t of tokens.values()) {
              if (t.user_id === uid && t.purpose === purpose && t.used_at === null) t.used_at = usedAt;
            }
          } else if (query.startsWith('UPDATE auth_tokens SET used_at = ? WHERE id = ?')) {
            const [usedAt, id] = args as [string, string];
            for (const t of tokens.values()) if (t.id === id) t.used_at = usedAt;
          } else if (query.startsWith('DELETE FROM auth_tokens WHERE user_id = ?')) {
            const uid = String(args[0]);
            for (const [k, v] of tokens.entries()) if (v.user_id === uid) tokens.delete(k);
          } else if (query.includes('INSERT INTO rate_limits')) {
            const [bucketKey, windowStart] = args as [string, number];
            rateLimits.set(bucketKey, { count: 1, window_start: windowStart });
          } else if (query.startsWith('UPDATE rate_limits SET count = ? WHERE bucket_key = ?')) {
            const [count, bucketKey] = args as [number, string];
            const prev = rateLimits.get(bucketKey);
            if (prev) prev.count = count;
          } else if (query.startsWith('DELETE FROM rate_limits WHERE bucket_key = ?')) {
            rateLimits.delete(String(args[0]));
          } else if (query.startsWith('INSERT INTO oauth_states')) {
            const [state_hash, provider, code_verifier, , expires_at] = args as [string, string, string, string, string];
            oauthStates.set(state_hash, { state_hash, provider, code_verifier, expires_at });
          } else if (query.startsWith('DELETE FROM oauth_states WHERE state_hash = ?')) {
            oauthStates.delete(String(args[0]));
          }
          return { success: true };
        },
      };
      return stmt;
    },
  };
}

function extractCookies(res: Response): string[] {
  const hdrs = res.headers as unknown as { getSetCookie?: () => string[] };
  if (typeof hdrs.getSetCookie === 'function') {
    return hdrs.getSetCookie().map((c) => c.split(';')[0] ?? '');
  }
  const raw = res.headers.get('set-cookie') ?? '';
  return raw ? [raw.split(';')[0] ?? ''] : [];
}

function extractCookie(res: Response, name = 'learn_session'): string {
  const found = extractCookies(res).find((c) => c.startsWith(`${name}=`));
  return found ?? '';
}

function extractTokenFromEmail(text: string): string {
  const match = text.match(/token=([A-Za-z0-9_%-]+)/);
  if (!match) throw new Error(`No token found in email text: ${text}`);
  return decodeURIComponent(match[1]);
}

describe('worker crypto', () => {
  it('hashes and verifies passwords with PBKDF2-SHA256', async () => {
    const hash = await hashPassword('correct-horse-battery');
    expect(hash.startsWith('pbkdf2$100000$')).toBe(true);
    expect(await verifyPassword('correct-horse-battery', hash)).toBe(true);
    expect(await verifyPassword('wrong-password', hash)).toBe(false);
  });

  it('computes base64url SHA-256 for PKCE', async () => {
    const challenge = await sha256Base64Url('test-verifier');
    expect(challenge).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(challenge.length).toBe(43);
  });
});

describe('worker API', () => {
  it('supports signup, progress sync, signout, and signin merge', async () => {
    const env: WorkerEnv = { DB: createMockDb(), EMAIL_DEV_CONSOLE: '0' };

    const health = await handleApiRequest(new Request('https://learn.senkrov.com/api/health'), env);
    expect(health.status).toBe(200);

    const signupRes = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'ada@example.com',
          password: 'password123',
          displayName: 'Ada',
          localProgress: {
            id: 'local-1',
            name: 'Guest',
            createdAt: '2026-12-30T00:00:00.000Z',
            completedLessons: {},
            checkpointAnswers: {},
            xp: 40,
            completedSteps: { 'phys-1:step-1': '2026-12-30T00:00:00.000Z' },
          },
        }),
      }),
      env
    );
    expect(signupRes.status).toBe(201);
    const cookie = extractCookie(signupRes);
    expect(cookie).toContain('learn_session=');
    const signupBody = (await signupRes.json()) as {
      user: { email: string; displayName: string; emailVerified: boolean; hasPassword: boolean };
      progress: { xp: number };
      capabilities: { emailConfigured: boolean; googleConfigured: boolean };
    };
    expect(signupBody.user.email).toBe('ada@example.com');
    expect(signupBody.user.emailVerified).toBe(false);
    expect(signupBody.user.hasPassword).toBe(true);
    expect(signupBody.progress.xp).toBe(40);
    expect(signupBody.capabilities.emailConfigured).toBe(false);
    expect(signupBody.capabilities.googleConfigured).toBe(false);

    const putRes = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/progress', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          progress: {
            id: 'local-1',
            name: 'Ada',
            createdAt: '2026-12-30T00:00:00.000Z',
            completedLessons: {},
            checkpointAnswers: {},
            xp: 95,
            completedSteps: {
              'phys-1:step-1': '2026-12-30T00:00:00.000Z',
              'phys-1:step-2': '2026-12-31T00:00:00.000Z',
            },
          },
        }),
      }),
      env
    );
    expect(putRes.status).toBe(200);
    const putBody = (await putRes.json()) as { progress: { xp: number } };
    expect(putBody.progress.xp).toBe(95);

    const signoutRes = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/signout', {
        method: 'POST',
        headers: { Cookie: cookie },
      }),
      env
    );
    expect(signoutRes.status).toBe(200);

    const meAfterSignout = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/me', { headers: { Cookie: cookie } }),
      env
    );
    const meJson = (await meAfterSignout.json()) as { user: unknown };
    expect(meJson.user).toBeNull();

    const signinRes = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'ada@example.com', password: 'password123' }),
      }),
      env
    );
    expect(signinRes.status).toBe(200);
    const signinBody = (await signinRes.json()) as { progress: { xp: number } };
    expect(signinBody.progress.xp).toBe(95);
  });

  it('sends email verification on signup and verifies single-use token', async () => {
    const sentEmails: SendEmailMessageBuilder[] = [];
    const env: WorkerEnv = {
      DB: createMockDb(),
      EMAIL: {
        async send(msg) {
          sentEmails.push(msg);
          return { messageId: 'msg-1' };
        },
      },
      EMAIL_FROM: 'noreply@learn.senkrov.com',
    };

    const signupRes = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'grace@example.com', password: 'password123', displayName: 'Grace' }),
      }),
      env
    );
    expect(signupRes.status).toBe(201);
    const cookie = extractCookie(signupRes);
    const signupBody = (await signupRes.json()) as {
      verificationSent: boolean;
      capabilities: { emailConfigured: boolean };
    };
    expect(signupBody.verificationSent).toBe(true);
    expect(signupBody.capabilities.emailConfigured).toBe(true);
    expect(sentEmails.length).toBe(1);

    const token = extractTokenFromEmail(sentEmails[0].text ?? '');

    const verifyRes = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      }),
      env
    );
    expect(verifyRes.status).toBe(200);

    // Reusing the same token fails
    const replayRes = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      }),
      env
    );
    expect(replayRes.status).toBe(400);

    const meRes = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/me', { headers: { Cookie: cookie } }),
      env
    );
    const meBody = (await meRes.json()) as { user: { emailVerified: boolean } };
    expect(meBody.user.emailVerified).toBe(true);
  });

  it('handles password reset and invalidates all previous sessions', async () => {
    const sentEmails: SendEmailMessageBuilder[] = [];
    const env: WorkerEnv = {
      DB: createMockDb(),
      EMAIL: {
        async send(msg) {
          sentEmails.push(msg);
          return { messageId: 'msg-2' };
        },
      },
      EMAIL_FROM: 'noreply@learn.senkrov.com',
    };

    const signupRes = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'newton@example.com', password: 'oldpassword1', displayName: 'Isaac' }),
      }),
      env
    );
    const oldCookie = extractCookie(signupRes);

    // Forgot password returns 200 for unknown email too (no enumeration)
    const unknownRes = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'nobody@example.com' }),
      }),
      env
    );
    expect(unknownRes.status).toBe(200);

    const forgotRes = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'newton@example.com' }),
      }),
      env
    );
    expect(forgotRes.status).toBe(200);
    expect(sentEmails.length).toBe(2); // 1 verify + 1 reset
    const resetToken = extractTokenFromEmail(sentEmails[1].text ?? '');

    const resetRes = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: resetToken, newPassword: 'newpassword2' }),
      }),
      env
    );
    expect(resetRes.status).toBe(200);
    const newCookie = extractCookie(resetRes);
    expect(newCookie).not.toBe(oldCookie);

    // Old session is invalidated
    const oldMe = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/me', { headers: { Cookie: oldCookie } }),
      env
    );
    expect(((await oldMe.json()) as { user: unknown }).user).toBeNull();

    // New session works
    const newMe = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/me', { headers: { Cookie: newCookie } }),
      env
    );
    expect(((await newMe.json()) as { user: { email: string } }).user.email).toBe('newton@example.com');

    // Old password fails, new password works
    const badSignin = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'newton@example.com', password: 'oldpassword1' }),
      }),
      env
    );
    expect(badSignin.status).toBe(401);

    const goodSignin = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'newton@example.com', password: 'newpassword2' }),
      }),
      env
    );
    expect(goodSignin.status).toBe(200);
  });

  it('rate-limits repeated failed sign-in attempts per email and per IP', async () => {
    const env: WorkerEnv = { DB: createMockDb(), EMAIL_DEV_CONSOLE: '0' };

    await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.0.1' },
        body: JSON.stringify({ email: 'target@example.com', password: 'realpassword' }),
      }),
      env
    );

    // 8 failed attempts from different IPs hit per-email limit
    for (let i = 0; i < 8; i++) {
      const res = await handleApiRequest(
        new Request('https://learn.senkrov.com/api/auth/signin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': `10.0.1.${i}` },
          body: JSON.stringify({ email: 'target@example.com', password: 'wrongpassword' }),
        }),
        env
      );
      expect(res.status).toBe(401);
    }

    const blocked = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '10.0.1.99' },
        body: JSON.stringify({ email: 'target@example.com', password: 'realpassword' }),
      }),
      env
    );
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get('Retry-After'))).toBeGreaterThan(0);
  });

  it('supports change-password, signout-all, and account deletion', async () => {
    const env: WorkerEnv = { DB: createMockDb(), EMAIL_DEV_CONSOLE: '0' };

    const s1 = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'curie@example.com', password: 'password123', displayName: 'Marie' }),
      }),
      env
    );
    const cookie1 = extractCookie(s1);

    const s2 = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'curie@example.com', password: 'password123' }),
      }),
      env
    );
    const cookie2 = extractCookie(s2);

    // Change password from session 2 -> invalidates session 1, keeps session 2
    const chpw = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: cookie2 },
        body: JSON.stringify({ currentPassword: 'password123', newPassword: 'newpassword456' }),
      }),
      env
    );
    expect(chpw.status).toBe(200);

    const me1 = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/me', { headers: { Cookie: cookie1 } }),
      env
    );
    expect(((await me1.json()) as { user: unknown }).user).toBeNull();

    const me2 = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/me', { headers: { Cookie: cookie2 } }),
      env
    );
    expect(((await me2.json()) as { user: { email: string } }).user.email).toBe('curie@example.com');

    // Delete account requires DELETE confirmation & password
    const badDel = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', Cookie: cookie2 },
        body: JSON.stringify({ confirm: 'nope', password: 'newpassword456' }),
      }),
      env
    );
    expect(badDel.status).toBe(400);

    const goodDel = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', Cookie: cookie2 },
        body: JSON.stringify({ confirm: 'DELETE', password: 'newpassword456' }),
      }),
      env
    );
    expect(goodDel.status).toBe(200);

    // Account is gone
    const afterDelSignin = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'curie@example.com', password: 'newpassword456' }),
      }),
      env
    );
    expect(afterDelSignin.status).toBe(401);
  });

  it('supports Google OIDC + PKCE flow when credentials are configured', async () => {
    const mockFetch: typeof fetch = async (input) => {
      const u = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (u.includes('oauth2.googleapis.com/token')) {
        return new Response(JSON.stringify({ access_token: 'mock-access-token' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      if (u.includes('openidconnect.googleapis.com/v1/userinfo')) {
        return new Response(
          JSON.stringify({
            sub: 'google-sub-123',
            email: 'feynman@example.com',
            email_verified: true,
            name: 'Richard',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response('not found', { status: 404 });
    };

    const env: WorkerEnv = {
      DB: createMockDb(),
      EMAIL_DEV_CONSOLE: '0',
      GOOGLE_CLIENT_ID: 'client-id',
      GOOGLE_CLIENT_SECRET: 'client-secret',
      fetchFn: mockFetch,
    };

    const startRes = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/google/start'),
      env
    );
    expect(startRes.status).toBe(302);
    const location = startRes.headers.get('Location') ?? '';
    const authUrl = new URL(location);
    expect(authUrl.origin).toBe('https://accounts.google.com');
    expect(authUrl.searchParams.get('code_challenge_method')).toBe('S256');
    const state = authUrl.searchParams.get('state') ?? '';
    const stateCookie = extractCookie(startRes, 'learn_oauth_state');
    expect(stateCookie).toContain('learn_oauth_state=');

    const cbRes = await handleApiRequest(
      new Request(`https://learn.senkrov.com/api/auth/google/callback?code=auth-code-1&state=${encodeURIComponent(state)}`, {
        headers: { Cookie: stateCookie },
      }),
      env
    );
    expect(cbRes.status).toBe(302);
    expect(cbRes.headers.get('Location')).toBe('https://learn.senkrov.com/#/profile?google=ok');
    const sessionCookie = extractCookie(cbRes, 'learn_session');
    expect(sessionCookie).toContain('learn_session=');

    const meRes = await handleApiRequest(
      new Request('https://learn.senkrov.com/api/auth/me', { headers: { Cookie: sessionCookie } }),
      env
    );
    const meBody = (await meRes.json()) as {
      user: { email: string; displayName: string; emailVerified: boolean; hasPassword: boolean };
      capabilities: { googleConfigured: boolean };
    };
    expect(meBody.user.email).toBe('feynman@example.com');
    expect(meBody.user.emailVerified).toBe(true);
    expect(meBody.user.hasPassword).toBe(false);
    expect(meBody.capabilities.googleConfigured).toBe(true);
  });
});

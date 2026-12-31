import { describe, expect, it } from 'vitest';
import { hashPassword, sha256Hex, verifyPassword } from '../../worker/crypto';
import { handleApiRequest } from '../../worker/api';
import type { D1DatabaseLike, D1PreparedStatementLike, WorkerEnv } from '../../worker/types';

/** Lightweight in-memory mock D1 supporting the exact queries used by worker/api.ts */
function createMockD1(): D1DatabaseLike {
  const users = new Map<string, { id: string; email: string; display_name: string; password_hash: string | null }>();
  const sessions = new Map<string, { id: string; user_id: string; token_hash: string; expires_at: string }>();
  const progress = new Map<string, string>();

  return {
    prepare(query: string): D1PreparedStatementLike {
      let args: unknown[] = [];
      const stmt: D1PreparedStatementLike = {
        bind(...values: unknown[]) {
          args = values;
          return stmt;
        },
        async first<T = Record<string, unknown>>() {
          if (query.includes('SELECT id FROM users WHERE email = ?')) {
            const u = Array.from(users.values()).find((x) => x.email === args[0]);
            return (u ? { id: u.id } : null) as T | null;
          }
          if (query.includes('SELECT id, email, display_name, password_hash FROM users WHERE email = ?')) {
            const u = Array.from(users.values()).find((x) => x.email === args[0]);
            return (u ?? null) as T | null;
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
              expires_at: s.expires_at,
            } as T;
          }
          if (query.includes('SELECT progress_json FROM user_progress WHERE user_id = ?')) {
            const p = progress.get(String(args[0]));
            return (p ? { progress_json: p } : null) as T | null;
          }
          return null;
        },
        async run() {
          if (query.startsWith('INSERT INTO users')) {
            const [id, email, display_name, password_hash] = args as [string, string, string, string | null];
            users.set(id, { id, email, display_name, password_hash });
          } else if (query.startsWith('INSERT INTO sessions')) {
            const [id, user_id, token_hash, expires_at] = args as [string, string, string, string];
            sessions.set(token_hash, { id, user_id, token_hash, expires_at });
          } else if (query.startsWith('DELETE FROM sessions WHERE token_hash = ?')) {
            sessions.delete(String(args[0]));
          } else if (query.includes('INSERT INTO user_progress')) {
            const [user_id, progress_json] = args as [string, string];
            progress.set(user_id, progress_json);
          }
          return { success: true };
        },
      };
      return stmt;
    },
  };
}

function extractCookie(res: Response): string {
  const raw = res.headers.get('set-cookie') ?? '';
  return raw.split(';')[0] ?? '';
}

describe('worker crypto', () => {
  it('hashes and verifies passwords with PBKDF2-SHA256', async () => {
    const hash = await hashPassword('correct-horse-battery');
    expect(hash.startsWith('pbkdf2$100000$')).toBe(true);
    expect(await verifyPassword('correct-horse-battery', hash)).toBe(true);
    expect(await verifyPassword('wrong-password', hash)).toBe(false);
  });

  it('produces deterministic SHA-256 hex digests', async () => {
    const a = await sha256Hex('token-123');
    const b = await sha256Hex('token-123');
    expect(a).toBe(b);
    expect(a).toHaveLength(64);
  });
});

describe('worker auth & progress API', () => {
  it('supports signup, progress sync, signout, and signin with union/max merge', async () => {
    const env: WorkerEnv = { DB: createMockD1() };

    // 1. Sign up with existing local guest XP
    const signupRes = await handleApiRequest(
      new Request('http://127.0.0.1:8788/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'nev@example.com',
          password: 'password123',
          displayName: 'Nev',
          localProgress: {
            id: 'default',
            name: 'Learner 1',
            createdAt: '2026-12-31T00:00:00.000Z',
            xp: 30,
            completedLessons: {},
            checkpointAnswers: { 'mfp-check-peak': { passed: true, attempts: 1 } },
            completedSteps: { 'motion-first-principles:step-1': '2026-12-31T00:00:00.000Z' },
          },
        }),
      }),
      env
    );
    expect(signupRes.status).toBe(201);
    const cookie = extractCookie(signupRes);
    expect(cookie).toContain('learn_session=');
    const signupBody = (await signupRes.json()) as { user: { email: string }; progress: { xp: number } };
    expect(signupBody.user.email).toBe('nev@example.com');
    expect(signupBody.progress.xp).toBe(30);

    // 2. Duplicate email is rejected
    const dupRes = await handleApiRequest(
      new Request('http://127.0.0.1:8788/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'nev@example.com', password: 'password123' }),
      }),
      env
    );
    expect(dupRes.status).toBe(409);

    // 3. Earn more XP and PUT /api/progress
    const putRes = await handleApiRequest(
      new Request('http://127.0.0.1:8788/api/progress', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Cookie: cookie },
        body: JSON.stringify({
          progress: {
            id: 'default',
            name: 'Nev',
            createdAt: '2026-12-31T00:00:00.000Z',
            xp: 90,
            completedLessons: {
              'motion-first-principles': {
                completedAt: '2026-12-31T01:00:00.000Z',
                checkpointsPassed: 3,
                checkpointsTotal: 3,
              },
            },
            checkpointAnswers: { 'mfp-check-peak': { passed: true, attempts: 1 } },
            completedSteps: { 'motion-first-principles:step-1': '2026-12-31T00:00:00.000Z' },
          },
        }),
      }),
      env
    );
    expect(putRes.status).toBe(200);

    // 4. Sign out
    const signoutRes = await handleApiRequest(
      new Request('http://127.0.0.1:8788/api/auth/signout', {
        method: 'POST',
        headers: { Cookie: cookie },
      }),
      env
    );
    expect(signoutRes.status).toBe(200);

    // Old session cookie is now invalidated
    const meAfterOut = await handleApiRequest(
      new Request('http://127.0.0.1:8788/api/auth/me', { headers: { Cookie: cookie } }),
      env
    );
    expect(((await meAfterOut.json()) as { user: unknown }).user).toBeNull();

    // 5. Wrong password rejected
    const badLogin = await handleApiRequest(
      new Request('http://127.0.0.1:8788/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'nev@example.com', password: 'wrong-password' }),
      }),
      env
    );
    expect(badLogin.status).toBe(401);

    // 6. Sign back in with another local step -> union/max merge preserves 90 XP + completed lesson + new local step
    const signinRes = await handleApiRequest(
      new Request('http://127.0.0.1:8788/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'nev@example.com',
          password: 'password123',
          localProgress: {
            id: 'default',
            name: 'Guest',
            createdAt: '2026-12-31T00:00:00.000Z',
            xp: 10,
            completedLessons: {},
            checkpointAnswers: {},
            completedSteps: { 'motion-first-principles:step-2': '2026-12-31T02:00:00.000Z' },
          },
        }),
      }),
      env
    );
    expect(signinRes.status).toBe(200);
    const signinBody = (await signinRes.json()) as {
      progress: { xp: number; completedLessons: Record<string, unknown>; completedSteps: Record<string, string> };
    };
    expect(signinBody.progress.xp).toBe(90);
    expect(signinBody.progress.completedLessons['motion-first-principles']).toBeDefined();
    expect(signinBody.progress.completedSteps['motion-first-principles:step-1']).toBeDefined();
    expect(signinBody.progress.completedSteps['motion-first-principles:step-2']).toBeDefined();
  });
});

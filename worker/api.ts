import { mergeLearnerProgress } from '../src/lib/xp';
import type { LearnerProfileProgress } from '../src/types/curriculum';
import { generateSessionToken, hashPassword, sha256Hex, verifyPassword } from './crypto';
import type { WorkerEnv } from './types';

const SESSION_COOKIE = 'learn_session';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
}

function json(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function parseCookie(header: string | null, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return decodeURIComponent(part.slice(idx + 1).trim());
  }
  return null;
}

function buildSessionCookie(request: Request, token: string, maxAge: number): string {
  const isHttps = new URL(request.url).protocol === 'https:';
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const email = raw.trim().toLowerCase();
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return null;
  }
  return email;
}

function sanitizeLearnerProgress(raw: unknown, fallbackId: string, fallbackName: string): LearnerProfileProgress | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : fallbackId,
    name: typeof obj.name === 'string' && obj.name.trim() ? obj.name.trim() : fallbackName,
    createdAt: typeof obj.createdAt === 'string' && obj.createdAt ? obj.createdAt : new Date().toISOString(),
    ...(typeof obj.lastVisitedLessonId === 'string' ? { lastVisitedLessonId: obj.lastVisitedLessonId } : {}),
    completedLessons:
      obj.completedLessons && typeof obj.completedLessons === 'object'
        ? (obj.completedLessons as LearnerProfileProgress['completedLessons'])
        : {},
    checkpointAnswers:
      obj.checkpointAnswers && typeof obj.checkpointAnswers === 'object'
        ? (obj.checkpointAnswers as LearnerProfileProgress['checkpointAnswers'])
        : {},
    ...(typeof obj.xp === 'number' && Number.isFinite(obj.xp) ? { xp: Math.max(0, Math.floor(obj.xp)) } : { xp: 0 }),
    ...(obj.completedSteps && typeof obj.completedSteps === 'object'
      ? { completedSteps: obj.completedSteps as Record<string, string> }
      : {}),
    ...(obj.previewedLessons && typeof obj.previewedLessons === 'object'
      ? { previewedLessons: obj.previewedLessons as Record<string, string> }
      : {}),
    ...(obj.streak && typeof obj.streak === 'object' ? { streak: obj.streak as LearnerProfileProgress['streak'] } : {}),
    ...(typeof obj.focusMode === 'boolean' ? { focusMode: obj.focusMode } : { focusMode: true }),
    ...(['standard', 'simpler', 'game', 'reallife'].includes(obj.explainStyle as string)
      ? { explainStyle: obj.explainStyle as LearnerProfileProgress['explainStyle'] }
      : {}),
    ...(obj.calibration && typeof obj.calibration === 'object'
      ? { calibration: obj.calibration as LearnerProfileProgress['calibration'] }
      : {}),
    ...(obj.review && typeof obj.review === 'object' ? { review: obj.review as LearnerProfileProgress['review'] } : {}),
  };
}

async function readUserProgress(env: WorkerEnv, userId: string): Promise<LearnerProfileProgress | null> {
  const row = await env.DB.prepare('SELECT progress_json FROM user_progress WHERE user_id = ?')
    .bind(userId)
    .first<{ progress_json: string }>();
  if (!row?.progress_json) return null;
  try {
    return JSON.parse(row.progress_json) as LearnerProfileProgress;
  } catch {
    return null;
  }
}

async function writeUserProgress(env: WorkerEnv, userId: string, progress: LearnerProfileProgress): Promise<void> {
  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO user_progress (user_id, progress_json, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET progress_json = excluded.progress_json, updated_at = excluded.updated_at`
  )
    .bind(userId, JSON.stringify(progress), now)
    .run();
}

async function createSession(env: WorkerEnv, userId: string): Promise<string> {
  const token = generateSessionToken();
  const tokenHash = await sha256Hex(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_SECONDS * 1000).toISOString();
  await env.DB.prepare(
    'INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)'
  )
    .bind(crypto.randomUUID(), userId, tokenHash, expiresAt, now.toISOString())
    .run();
  return token;
}

async function getAuthenticatedUser(request: Request, env: WorkerEnv): Promise<AuthUser | null> {
  const token = parseCookie(request.headers.get('Cookie'), SESSION_COOKIE);
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const row = await env.DB.prepare(
    `SELECT u.id, u.email, u.display_name, s.expires_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?`
  )
    .bind(tokenHash)
    .first<{ id: string; email: string; display_name: string; expires_at: string }>();

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
    return null;
  }
  return { id: row.id, email: row.email, displayName: row.display_name };
}

export async function handleApiRequest(request: Request, env: WorkerEnv): Promise<Response> {
  const url = new URL(request.url);
  const { pathname } = url;
  const method = request.method.toUpperCase();

  if (pathname === '/api/health' && method === 'GET') {
    return json({ ok: true });
  }

  if (pathname === '/api/auth/me' && method === 'GET') {
    const user = await getAuthenticatedUser(request, env);
    if (!user) return json({ user: null, progress: null });
    const progress = await readUserProgress(env, user.id);
    return json({ user, progress });
  }

  if (pathname === '/api/auth/signup' && method === 'POST') {
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return json({ error: 'Invalid request body.' }, 400);
    }

    const email = normalizeEmail(body.email);
    const password = typeof body.password === 'string' ? body.password : '';
    const displayName =
      typeof body.displayName === 'string' && body.displayName.trim()
        ? body.displayName.trim().slice(0, 60)
        : email?.split('@')[0] || 'Learner';

    if (!email) return json({ error: 'Please enter a valid email address.' }, 400);
    if (password.length < 8) return json({ error: 'Password must be at least 8 characters.' }, 400);

    const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?')
      .bind(email)
      .first<{ id: string }>();
    if (existing) {
      return json({ error: 'An account with that email already exists. Try signing in instead.' }, 409);
    }

    const userId = crypto.randomUUID();
    const now = new Date().toISOString();
    const passwordHash = await hashPassword(password);

    await env.DB.prepare(
      'INSERT INTO users (id, email, display_name, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
    )
      .bind(userId, email, displayName, passwordHash, now, now)
      .run();

    await env.DB.prepare(
      'INSERT INTO auth_identities (id, user_id, provider, provider_subject, created_at) VALUES (?, ?, ?, ?, ?)'
    )
      .bind(crypto.randomUUID(), userId, 'password', email, now)
      .run();

    const localProgress = sanitizeLearnerProgress(body.localProgress, userId, displayName) ?? {
      id: userId,
      name: displayName,
      createdAt: now,
      completedLessons: {},
      checkpointAnswers: {},
      xp: 0,
      completedSteps: {},
      previewedLessons: {},
      focusMode: true,
    };
    const initialProgress: LearnerProfileProgress = { ...localProgress, name: displayName };
    await writeUserProgress(env, userId, initialProgress);

    const token = await createSession(env, userId);
    const user: AuthUser = { id: userId, email, displayName };

    return json({ user, progress: initialProgress }, 201, {
      'Set-Cookie': buildSessionCookie(request, token, SESSION_TTL_SECONDS),
    });
  }

  if (pathname === '/api/auth/signin' && method === 'POST') {
    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return json({ error: 'Invalid request body.' }, 400);
    }

    const email = normalizeEmail(body.email);
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !password) {
      return json({ error: 'Please enter your email and password.' }, 400);
    }

    const row = await env.DB.prepare(
      'SELECT id, email, display_name, password_hash FROM users WHERE email = ?'
    )
      .bind(email)
      .first<{ id: string; email: string; display_name: string; password_hash: string | null }>();

    if (!row || !row.password_hash || !(await verifyPassword(password, row.password_hash))) {
      return json({ error: 'Email or password did not match.' }, 401);
    }

    const remoteProgress = await readUserProgress(env, row.id);
    const localProgress = sanitizeLearnerProgress(body.localProgress, row.id, row.display_name);

    let merged: LearnerProfileProgress | null = remoteProgress;
    if (localProgress && remoteProgress) {
      merged = mergeLearnerProgress(localProgress, remoteProgress);
      await writeUserProgress(env, row.id, merged);
    } else if (localProgress && !remoteProgress) {
      merged = { ...localProgress, name: row.display_name };
      await writeUserProgress(env, row.id, merged);
    }

    const token = await createSession(env, row.id);
    const user: AuthUser = { id: row.id, email: row.email, displayName: row.display_name };
    return json({ user, progress: merged }, 200, {
      'Set-Cookie': buildSessionCookie(request, token, SESSION_TTL_SECONDS),
    });
  }

  if (pathname === '/api/auth/signout' && method === 'POST') {
    const token = parseCookie(request.headers.get('Cookie'), SESSION_COOKIE);
    if (token) {
      const tokenHash = await sha256Hex(token);
      await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
    }
    return json({ ok: true }, 200, {
      'Set-Cookie': buildSessionCookie(request, '', 0),
    });
  }

  if (pathname === '/api/progress' && method === 'GET') {
    const user = await getAuthenticatedUser(request, env);
    if (!user) return json({ error: 'Sign in required.' }, 401);
    const progress = await readUserProgress(env, user.id);
    return json({ progress });
  }

  if (pathname === '/api/progress' && method === 'PUT') {
    const user = await getAuthenticatedUser(request, env);
    if (!user) return json({ error: 'Sign in required.' }, 401);

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return json({ error: 'Invalid request body.' }, 400);
    }

    const incoming = sanitizeLearnerProgress(body.progress, user.id, user.displayName);
    if (!incoming) return json({ error: 'Missing progress payload.' }, 400);

    const existing = await readUserProgress(env, user.id);
    const saved = existing ? mergeLearnerProgress(incoming, existing) : incoming;
    await writeUserProgress(env, user.id, saved);
    return json({ progress: saved });
  }

  return json({ error: 'Not found' }, 404);
}

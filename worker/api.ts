import { mergeLearnerProgress } from '../src/lib/xp';
import type { LearnerProfileProgress } from '../src/types/curriculum';
import {
  generateSessionToken,
  hashPassword,
  sha256Base64Url,
  sha256Hex,
  verifyPassword,
} from './crypto';
import {
  buildPasswordChangedEmail,
  buildPasswordResetEmail,
  buildVerificationEmail,
  createEmailSender,
  type EmailSender,
} from './email';
import { checkRateLimit, clearRateLimit, consumeRateLimit, getClientIp } from './rateLimit';
import type { WorkerEnv } from './types';

const SESSION_COOKIE = 'learn_session';
const OAUTH_STATE_COOKIE = 'learn_oauth_state';
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const EMAIL_VERIFY_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours
const PASSWORD_RESET_TTL_MS = 1000 * 60 * 60; // 1 hour
const OAUTH_STATE_TTL_MS = 1000 * 60 * 10; // 10 minutes
const RATE_WINDOW_MS = 1000 * 60 * 15; // 15 minutes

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

function isGoogleConfigured(env: WorkerEnv): boolean {
  return Boolean(env.GOOGLE_CLIENT_ID?.trim() && env.GOOGLE_CLIENT_SECRET?.trim());
}

function getCapabilities(env: WorkerEnv, emailSender: EmailSender): AuthCapabilities {
  return {
    emailConfigured: emailSender.configured,
    googleConfigured: isGoogleConfigured(env),
  };
}

function getPublicOrigin(request: Request, env: WorkerEnv): string {
  if (env.PUBLIC_ORIGIN && env.PUBLIC_ORIGIN.trim()) {
    return env.PUBLIC_ORIGIN.trim().replace(/\/+$/, '');
  }
  return new URL(request.url).origin;
}

function json(data: unknown, status = 200, extraHeaders?: HeadersInit): Response {
  const headers = new Headers(extraHeaders);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  headers.set('Cache-Control', 'no-store');
  return new Response(JSON.stringify(data), { status, headers });
}

function rateLimitedResponse(retryAfterSeconds: number): Response {
  return json(
    { error: 'Too many attempts. Please wait a few minutes and try again.' },
    429,
    { 'Retry-After': String(retryAfterSeconds) }
  );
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

function buildCookie(request: Request, name: string, value: string, maxAge: number): string {
  const isHttps = new URL(request.url).protocol === 'https:';
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
  ];
  if (isHttps) parts.push('Secure');
  return parts.join('; ');
}

function buildSessionCookie(request: Request, token: string, maxAge: number): string {
  return buildCookie(request, SESSION_COOKIE, token, maxAge);
}

function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const email = raw.trim().toLowerCase();
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return null;
  }
  return email;
}

function sanitizeLearnerProgress(
  raw: unknown,
  fallbackId: string,
  fallbackName: string
): LearnerProfileProgress | null {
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

interface AuthenticatedSession {
  user: AuthUser;
  passwordHash: string | null;
  tokenHash: string;
}

async function getAuthenticatedSession(request: Request, env: WorkerEnv): Promise<AuthenticatedSession | null> {
  const token = parseCookie(request.headers.get('Cookie'), SESSION_COOKIE);
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const row = await env.DB.prepare(
    `SELECT u.id, u.email, u.display_name, u.password_hash, u.email_verified_at, s.expires_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?`
  )
    .bind(tokenHash)
    .first<{
      id: string;
      email: string;
      display_name: string;
      password_hash: string | null;
      email_verified_at?: string | null;
      expires_at: string;
    }>();

  if (!row) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
    return null;
  }
  return {
    user: {
      id: row.id,
      email: row.email,
      displayName: row.display_name,
      emailVerified: Boolean(row.email_verified_at),
      hasPassword: Boolean(row.password_hash),
    },
    passwordHash: row.password_hash,
    tokenHash,
  };
}

async function issueAuthToken(
  env: WorkerEnv,
  userId: string,
  purpose: 'email_verify' | 'password_reset',
  ttlMs: number
): Promise<string> {
  const now = new Date();
  const nowIso = now.toISOString();
  // Invalidate any prior unused tokens for the same user & purpose
  await env.DB.prepare(
    'UPDATE auth_tokens SET used_at = ? WHERE user_id = ? AND purpose = ? AND used_at IS NULL'
  )
    .bind(nowIso, userId, purpose)
    .run();

  const rawToken = generateSessionToken();
  const tokenHash = await sha256Hex(rawToken);
  const expiresAt = new Date(now.getTime() + ttlMs).toISOString();

  await env.DB.prepare(
    'INSERT INTO auth_tokens (id, user_id, purpose, token_hash, expires_at, used_at, created_at) VALUES (?, ?, ?, ?, ?, NULL, ?)'
  )
    .bind(crypto.randomUUID(), userId, purpose, tokenHash, expiresAt, nowIso)
    .run();

  return rawToken;
}

async function consumeAuthToken(
  env: WorkerEnv,
  rawToken: string,
  purpose: 'email_verify' | 'password_reset'
): Promise<{ userId: string } | null> {
  if (!rawToken || rawToken.length < 16) return null;
  const tokenHash = await sha256Hex(rawToken);
  const row = await env.DB.prepare(
    'SELECT id, user_id, purpose, expires_at, used_at FROM auth_tokens WHERE token_hash = ?'
  )
    .bind(tokenHash)
    .first<{
      id: string;
      user_id: string;
      purpose: string;
      expires_at: string;
      used_at: string | null;
    }>();

  if (!row || row.purpose !== purpose || row.used_at !== null) return null;
  if (new Date(row.expires_at).getTime() <= Date.now()) return null;

  const nowIso = new Date().toISOString();
  await env.DB.prepare('UPDATE auth_tokens SET used_at = ? WHERE id = ?').bind(nowIso, row.id).run();
  return { userId: row.user_id };
}

function redirectToProfile(origin: string, query: string, cookies: string[] = []): Response {
  const headers = new Headers({
    Location: `${origin}/#/profile${query ? `?${query}` : ''}`,
    'Cache-Control': 'no-store',
  });
  for (const c of cookies) headers.append('Set-Cookie', c);
  return new Response(null, { status: 302, headers });
}

/** Best-effort security notice after a password change or reset. Never blocks the response. */
async function sendPasswordChangedNotice(
  emailSender: EmailSender,
  to: string,
  displayName: string
): Promise<void> {
  if (!emailSender.configured) return;
  try {
    await emailSender.send({ to, ...buildPasswordChangedEmail(displayName) });
  } catch (err) {
    console.error('[learn-email] Failed to send password-changed notice:', err);
  }
}

export async function handleApiRequest(request: Request, env: WorkerEnv): Promise<Response> {
  const url = new URL(request.url);
  const { pathname } = url;
  const method = request.method.toUpperCase();
  const emailSender = createEmailSender(env, request);
  const capabilities = getCapabilities(env, emailSender);
  const origin = getPublicOrigin(request, env);

  if (pathname === '/api/health' && method === 'GET') {
    return json({ ok: true });
  }

  if (pathname === '/api/auth/me' && method === 'GET') {
    const auth = await getAuthenticatedSession(request, env);
    if (!auth) return json({ user: null, progress: null, capabilities });
    const progress = await readUserProgress(env, auth.user.id);
    return json({ user: auth.user, progress, capabilities });
  }

  if (pathname === '/api/auth/signup' && method === 'POST') {
    const ip = getClientIp(request);
    const ipLimit = await consumeRateLimit(env.DB, `signup:ip:${ip}`, 8, RATE_WINDOW_MS);
    if (!ipLimit.allowed) return rateLimitedResponse(ipLimit.retryAfterSeconds);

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
      return json(
        { error: 'Could not create an account with that email. If you already have one, try signing in.' },
        409
      );
    }

    const userId = crypto.randomUUID();
    const now = new Date().toISOString();
    const passwordHash = await hashPassword(password);

    await env.DB.prepare(
      'INSERT INTO users (id, email, display_name, password_hash, email_verified_at, created_at, updated_at) VALUES (?, ?, ?, ?, NULL, ?, ?)'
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

    let verificationSent = false;
    if (emailSender.configured) {
      try {
        const verifyToken = await issueAuthToken(env, userId, 'email_verify', EMAIL_VERIFY_TTL_MS);
        const verifyUrl = `${origin}/#/verify-email?token=${encodeURIComponent(verifyToken)}`;
        const msg = buildVerificationEmail(displayName, verifyUrl);
        const sent = await emailSender.send({ to: email, ...msg });
        verificationSent = sent.ok;
      } catch (err) {
        console.error('[learn-email] Failed to send verification email:', err);
      }
    }

    const token = await createSession(env, userId);
    const user: AuthUser = {
      id: userId,
      email,
      displayName,
      emailVerified: false,
      hasPassword: true,
    };

    return json({ user, progress: initialProgress, capabilities, verificationSent }, 201, {
      'Set-Cookie': buildSessionCookie(request, token, SESSION_TTL_SECONDS),
    });
  }

  if (pathname === '/api/auth/signin' && method === 'POST') {
    const ip = getClientIp(request);
    const ipLimit = await consumeRateLimit(env.DB, `signin:ip:${ip}`, 15, RATE_WINDOW_MS);
    if (!ipLimit.allowed) return rateLimitedResponse(ipLimit.retryAfterSeconds);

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

    const emailKey = `signin:email:${email}`;
    const emailCheck = await checkRateLimit(env.DB, emailKey, 8, RATE_WINDOW_MS);
    if (!emailCheck.allowed) return rateLimitedResponse(emailCheck.retryAfterSeconds);

    const row = await env.DB.prepare(
      'SELECT id, email, display_name, password_hash, email_verified_at FROM users WHERE email = ?'
    )
      .bind(email)
      .first<{
        id: string;
        email: string;
        display_name: string;
        password_hash: string | null;
        email_verified_at?: string | null;
      }>();

    if (!row || !row.password_hash || !(await verifyPassword(password, row.password_hash))) {
      await consumeRateLimit(env.DB, emailKey, 8, RATE_WINDOW_MS);
      return json({ error: 'Email or password did not match.' }, 401);
    }

    await clearRateLimit(env.DB, emailKey);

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
    const user: AuthUser = {
      id: row.id,
      email: row.email,
      displayName: row.display_name,
      emailVerified: Boolean(row.email_verified_at),
      hasPassword: true,
    };
    return json({ user, progress: merged, capabilities }, 200, {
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

  if (pathname === '/api/auth/signout-all' && method === 'POST') {
    const auth = await getAuthenticatedSession(request, env);
    if (!auth) return json({ error: 'Sign in required.' }, 401);
    await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(auth.user.id).run();
    return json({ ok: true }, 200, {
      'Set-Cookie': buildSessionCookie(request, '', 0),
    });
  }

  if (pathname === '/api/auth/verify-email' && method === 'POST') {
    const ip = getClientIp(request);
    const ipLimit = await consumeRateLimit(env.DB, `verify:ip:${ip}`, 20, RATE_WINDOW_MS);
    if (!ipLimit.allowed) return rateLimitedResponse(ipLimit.retryAfterSeconds);

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return json({ error: 'Invalid request body.' }, 400);
    }

    const rawToken = typeof body.token === 'string' ? body.token.trim() : '';
    const consumed = await consumeAuthToken(env, rawToken, 'email_verify');
    if (!consumed) {
      return json({ error: 'This verification link is invalid or has expired.' }, 400);
    }

    const now = new Date().toISOString();
    await env.DB.prepare('UPDATE users SET email_verified_at = ?, updated_at = ? WHERE id = ?')
      .bind(now, now, consumed.userId)
      .run();

    return json({ ok: true, emailVerified: true });
  }

  if (pathname === '/api/auth/resend-verification' && method === 'POST') {
    const auth = await getAuthenticatedSession(request, env);
    if (!auth) return json({ error: 'Sign in required.' }, 401);
    if (!emailSender.configured) {
      return json({ error: 'Email verification is not set up yet.' }, 503);
    }
    if (auth.user.emailVerified) {
      return json({ ok: true, alreadyVerified: true });
    }

    const userLimit = await consumeRateLimit(env.DB, `verify:user:${auth.user.id}`, 4, RATE_WINDOW_MS);
    if (!userLimit.allowed) return rateLimitedResponse(userLimit.retryAfterSeconds);

    const verifyToken = await issueAuthToken(env, auth.user.id, 'email_verify', EMAIL_VERIFY_TTL_MS);
    const verifyUrl = `${origin}/#/verify-email?token=${encodeURIComponent(verifyToken)}`;
    const msg = buildVerificationEmail(auth.user.displayName, verifyUrl);
    try {
      await emailSender.send({ to: auth.user.email, ...msg });
    } catch (err) {
      console.error('[learn-email] Failed to send verification email:', err);
      return json({ error: 'Could not send the verification email right now. Please try again later.' }, 502);
    }

    return json({ ok: true });
  }

  if (pathname === '/api/auth/forgot-password' && method === 'POST') {
    if (!emailSender.configured) {
      return json({ error: 'Password reset by email is not set up yet.' }, 503);
    }

    const ip = getClientIp(request);
    const ipLimit = await consumeRateLimit(env.DB, `reset:ip:${ip}`, 8, RATE_WINDOW_MS);
    if (!ipLimit.allowed) return rateLimitedResponse(ipLimit.retryAfterSeconds);

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return json({ error: 'Invalid request body.' }, 400);
    }

    const email = normalizeEmail(body.email);
    if (!email) return json({ error: 'Please enter a valid email address.' }, 400);

    const emailLimit = await consumeRateLimit(env.DB, `reset:email:${email}`, 4, RATE_WINDOW_MS);
    if (!emailLimit.allowed) return rateLimitedResponse(emailLimit.retryAfterSeconds);

    const row = await env.DB.prepare('SELECT id, email, display_name FROM users WHERE email = ?')
      .bind(email)
      .first<{ id: string; email: string; display_name: string }>();

    if (row) {
      try {
        const resetToken = await issueAuthToken(env, row.id, 'password_reset', PASSWORD_RESET_TTL_MS);
        const resetUrl = `${origin}/#/reset-password?token=${encodeURIComponent(resetToken)}`;
        const msg = buildPasswordResetEmail(row.display_name, resetUrl);
        await emailSender.send({ to: row.email, ...msg });
      } catch (err) {
        console.error('[learn-email] Failed to send password reset email:', err);
      }
    }

    return json({
      ok: true,
      message: 'If an account matches that email, a reset link is on the way.',
    });
  }

  if (pathname === '/api/auth/reset-password' && method === 'POST') {
    const ip = getClientIp(request);
    const ipLimit = await consumeRateLimit(env.DB, `reset-complete:ip:${ip}`, 10, RATE_WINDOW_MS);
    if (!ipLimit.allowed) return rateLimitedResponse(ipLimit.retryAfterSeconds);

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return json({ error: 'Invalid request body.' }, 400);
    }

    const rawToken = typeof body.token === 'string' ? body.token.trim() : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    if (newPassword.length < 8) {
      return json({ error: 'Password must be at least 8 characters.' }, 400);
    }

    const consumed = await consumeAuthToken(env, rawToken, 'password_reset');
    if (!consumed) {
      return json({ error: 'This reset link is invalid or has expired.' }, 400);
    }

    const userRow = await env.DB.prepare(
      'SELECT id, email, display_name, email_verified_at FROM users WHERE id = ?'
    )
      .bind(consumed.userId)
      .first<{ id: string; email: string; display_name: string; email_verified_at?: string | null }>();
    if (!userRow) {
      return json({ error: 'This reset link is invalid or has expired.' }, 400);
    }

    const now = new Date().toISOString();
    const newHash = await hashPassword(newPassword);
    // Completing a password reset via email also confirms email ownership if not yet verified.
    const verifiedAt = userRow.email_verified_at ?? now;

    await env.DB.prepare(
      'UPDATE users SET password_hash = ?, email_verified_at = ?, updated_at = ? WHERE id = ?'
    )
      .bind(newHash, verifiedAt, now, userRow.id)
      .run();

    await env.DB.prepare(
      'INSERT OR IGNORE INTO auth_identities (id, user_id, provider, provider_subject, created_at) VALUES (?, ?, ?, ?, ?)'
    )
      .bind(crypto.randomUUID(), userRow.id, 'password', userRow.email, now)
      .run();

    // Invalidate all existing sessions across every device.
    await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userRow.id).run();
    await clearRateLimit(env.DB, `signin:email:${userRow.email}`);

    await sendPasswordChangedNotice(emailSender, userRow.email, userRow.display_name);

    const freshToken = await createSession(env, userRow.id);
    const progress = await readUserProgress(env, userRow.id);
    const user: AuthUser = {
      id: userRow.id,
      email: userRow.email,
      displayName: userRow.display_name,
      emailVerified: true,
      hasPassword: true,
    };

    return json({ ok: true, user, progress, capabilities }, 200, {
      'Set-Cookie': buildSessionCookie(request, freshToken, SESSION_TTL_SECONDS),
    });
  }

  if (pathname === '/api/auth/change-password' && method === 'POST') {
    const auth = await getAuthenticatedSession(request, env);
    if (!auth) return json({ error: 'Sign in required.' }, 401);

    const userLimit = await consumeRateLimit(env.DB, `chpw:user:${auth.user.id}`, 8, RATE_WINDOW_MS);
    if (!userLimit.allowed) return rateLimitedResponse(userLimit.retryAfterSeconds);

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return json({ error: 'Invalid request body.' }, 400);
    }

    const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
    if (newPassword.length < 8) {
      return json({ error: 'New password must be at least 8 characters.' }, 400);
    }

    if (auth.passwordHash) {
      if (!currentPassword || !(await verifyPassword(currentPassword, auth.passwordHash))) {
        return json({ error: 'Current password did not match.' }, 401);
      }
    }

    const now = new Date().toISOString();
    const newHash = await hashPassword(newPassword);
    await env.DB.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?')
      .bind(newHash, now, auth.user.id)
      .run();

    await env.DB.prepare(
      'INSERT OR IGNORE INTO auth_identities (id, user_id, provider, provider_subject, created_at) VALUES (?, ?, ?, ?, ?)'
    )
      .bind(crypto.randomUUID(), auth.user.id, 'password', auth.user.email, now)
      .run();

    // Sign out all other devices, keeping this session active.
    await env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?')
      .bind(auth.user.id, auth.tokenHash)
      .run();

    await sendPasswordChangedNotice(emailSender, auth.user.email, auth.user.displayName);

    return json({ ok: true });
  }

  if (pathname === '/api/auth/account' && method === 'DELETE') {
    const auth = await getAuthenticatedSession(request, env);
    if (!auth) return json({ error: 'Sign in required.' }, 401);

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return json({ error: 'Invalid request body.' }, 400);
    }

    if (body.confirm !== 'DELETE') {
      return json({ error: 'Please type DELETE to confirm removing your account.' }, 400);
    }

    if (auth.passwordHash) {
      const password = typeof body.password === 'string' ? body.password : '';
      if (!password || !(await verifyPassword(password, auth.passwordHash))) {
        return json({ error: 'Password did not match.' }, 401);
      }
    }

    await env.DB.prepare('DELETE FROM sessions WHERE user_id = ?').bind(auth.user.id).run();
    await env.DB.prepare('DELETE FROM auth_tokens WHERE user_id = ?').bind(auth.user.id).run();
    await env.DB.prepare('DELETE FROM auth_identities WHERE user_id = ?').bind(auth.user.id).run();
    await env.DB.prepare('DELETE FROM user_progress WHERE user_id = ?').bind(auth.user.id).run();
    await env.DB.prepare('DELETE FROM email_log WHERE to_email = ?').bind(auth.user.email).run();
    await env.DB.prepare('DELETE FROM users WHERE id = ?').bind(auth.user.id).run();

    return json({ ok: true }, 200, {
      'Set-Cookie': buildSessionCookie(request, '', 0),
    });
  }

  if (pathname === '/api/auth/google/start' && method === 'GET') {
    if (!isGoogleConfigured(env)) {
      return redirectToProfile(origin, 'authError=google_unavailable');
    }

    const state = generateSessionToken();
    const stateHash = await sha256Hex(state);
    const codeVerifier = generateSessionToken();
    const codeChallenge = await sha256Base64Url(codeVerifier);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + OAUTH_STATE_TTL_MS).toISOString();

    await env.DB.prepare(
      'INSERT INTO oauth_states (state_hash, provider, code_verifier, redirect_to, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)'
    )
      .bind(stateHash, 'google', codeVerifier, '/#/profile', expiresAt, now.toISOString())
      .run();

    const redirectUri = `${origin}/api/auth/google/callback`;
    const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    authUrl.searchParams.set('client_id', env.GOOGLE_CLIENT_ID!.trim());
    authUrl.searchParams.set('redirect_uri', redirectUri);
    authUrl.searchParams.set('response_type', 'code');
    authUrl.searchParams.set('scope', 'openid email profile');
    authUrl.searchParams.set('state', state);
    authUrl.searchParams.set('code_challenge', codeChallenge);
    authUrl.searchParams.set('code_challenge_method', 'S256');
    authUrl.searchParams.set('prompt', 'select_account');

    return new Response(null, {
      status: 302,
      headers: {
        Location: authUrl.toString(),
        'Cache-Control': 'no-store',
        'Set-Cookie': buildCookie(request, OAUTH_STATE_COOKIE, state, 600),
      },
    });
  }

  if (pathname === '/api/auth/google/callback' && method === 'GET') {
    const clearStateCookie = buildCookie(request, OAUTH_STATE_COOKIE, '', 0);
    if (!isGoogleConfigured(env)) {
      return redirectToProfile(origin, 'authError=google_unavailable', [clearStateCookie]);
    }

    const code = url.searchParams.get('code');
    const state = url.searchParams.get('state');
    const oauthError = url.searchParams.get('error');
    const cookieState = parseCookie(request.headers.get('Cookie'), OAUTH_STATE_COOKIE);

    if (oauthError || !code || !state || !cookieState || state !== cookieState) {
      return redirectToProfile(origin, 'authError=google_cancelled', [clearStateCookie]);
    }

    const stateHash = await sha256Hex(state);
    const stateRow = await env.DB.prepare(
      'SELECT code_verifier, expires_at FROM oauth_states WHERE state_hash = ? AND provider = ?'
    )
      .bind(stateHash, 'google')
      .first<{ code_verifier: string; expires_at: string }>();

    await env.DB.prepare('DELETE FROM oauth_states WHERE state_hash = ?').bind(stateHash).run();

    if (!stateRow || new Date(stateRow.expires_at).getTime() <= Date.now()) {
      return redirectToProfile(origin, 'authError=google_expired', [clearStateCookie]);
    }

    const fetchImpl = env.fetchFn ?? fetch;
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetchImpl('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: env.GOOGLE_CLIENT_ID!.trim(),
        client_secret: env.GOOGLE_CLIENT_SECRET!.trim(),
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
        code_verifier: stateRow.code_verifier,
      }).toString(),
    });

    if (!tokenRes.ok) {
      return redirectToProfile(origin, 'authError=google_failed', [clearStateCookie]);
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    if (!tokenJson.access_token) {
      return redirectToProfile(origin, 'authError=google_failed', [clearStateCookie]);
    }

    const userInfoRes = await fetchImpl('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenJson.access_token}` },
    });
    if (!userInfoRes.ok) {
      return redirectToProfile(origin, 'authError=google_failed', [clearStateCookie]);
    }

    const info = (await userInfoRes.json()) as {
      sub?: string;
      email?: string;
      email_verified?: boolean;
      name?: string;
    };
    const sub = typeof info.sub === 'string' ? info.sub.trim() : '';
    const email = normalizeEmail(info.email);
    if (!sub || !email) {
      return redirectToProfile(origin, 'authError=google_failed', [clearStateCookie]);
    }

    const now = new Date().toISOString();
    const displayName =
      typeof info.name === 'string' && info.name.trim()
        ? info.name.trim().slice(0, 60)
        : email.split('@')[0] || 'Learner';

    const existingIdentity = await env.DB.prepare(
      'SELECT user_id FROM auth_identities WHERE provider = ? AND provider_subject = ?'
    )
      .bind('google', sub)
      .first<{ user_id: string }>();

    let userId: string;
    if (existingIdentity) {
      userId = existingIdentity.user_id;
    } else {
      if (info.email_verified !== true) {
        return redirectToProfile(origin, 'authError=google_unverified_email', [clearStateCookie]);
      }

      const existingUser = await env.DB.prepare('SELECT id, email_verified_at FROM users WHERE email = ?')
        .bind(email)
        .first<{ id: string; email_verified_at?: string | null }>();

      if (existingUser) {
        userId = existingUser.id;
        if (!existingUser.email_verified_at) {
          await env.DB.prepare('UPDATE users SET email_verified_at = ?, updated_at = ? WHERE id = ?')
            .bind(now, now, userId)
            .run();
        }
      } else {
        userId = crypto.randomUUID();
        await env.DB.prepare(
          'INSERT INTO users (id, email, display_name, password_hash, email_verified_at, created_at, updated_at) VALUES (?, ?, ?, NULL, ?, ?, ?)'
        )
          .bind(userId, email, displayName, now, now, now)
          .run();

        const initialProgress: LearnerProfileProgress = {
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
        await writeUserProgress(env, userId, initialProgress);
      }

      await env.DB.prepare(
        'INSERT INTO auth_identities (id, user_id, provider, provider_subject, created_at) VALUES (?, ?, ?, ?, ?)'
      )
        .bind(crypto.randomUUID(), userId, 'google', sub, now)
        .run();
    }

    const sessionToken = await createSession(env, userId);
    return redirectToProfile(origin, 'google=ok', [
      clearStateCookie,
      buildSessionCookie(request, sessionToken, SESSION_TTL_SECONDS),
    ]);
  }

  if (pathname === '/api/progress' && method === 'GET') {
    const auth = await getAuthenticatedSession(request, env);
    if (!auth) return json({ error: 'Sign in required.' }, 401);
    const progress = await readUserProgress(env, auth.user.id);
    return json({ progress });
  }

  if (pathname === '/api/progress' && method === 'PUT') {
    const auth = await getAuthenticatedSession(request, env);
    if (!auth) return json({ error: 'Sign in required.' }, 401);

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return json({ error: 'Invalid request body.' }, 400);
    }

    const incoming = sanitizeLearnerProgress(body.progress, auth.user.id, auth.user.displayName);
    if (!incoming) return json({ error: 'Missing progress payload.' }, 400);

    const existing = await readUserProgress(env, auth.user.id);
    const saved = existing ? mergeLearnerProgress(incoming, existing) : incoming;
    await writeUserProgress(env, auth.user.id, saved);
    return json({ progress: saved });
  }

  return json({ error: 'Not found' }, 404);
}

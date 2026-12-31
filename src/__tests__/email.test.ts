import { describe, expect, it } from 'vitest';
import {
  buildPasswordChangedEmail,
  buildPasswordResetEmail,
  buildVerificationEmail,
  createEmailSender,
  parseFromAddress,
} from '../../worker/email';
import type { D1DatabaseLike, SendEmailMessageBuilder, WorkerEnv } from '../../worker/types';

function recordingDb(rows: unknown[][], fail = false): D1DatabaseLike {
  return {
    prepare(query: string) {
      let args: unknown[] = [];
      const stmt = {
        bind(...values: unknown[]) {
          args = values;
          return stmt;
        },
        async first<T>() {
          return null as T | null;
        },
        async run() {
          if (fail) throw new Error('db down');
          if (query.startsWith('INSERT INTO email_log')) rows.push(args);
          return { success: true };
        },
      };
      return stmt;
    },
  };
}

const liveRequest = new Request('https://learn.senkrov.com/api/auth/signup');

describe('email templates', () => {
  const url = 'https://learn.senkrov.com/#/verify-email?token=abc123';

  it('builds a branded verification email with button, fallback link, and plain text', () => {
    const msg = buildVerificationEmail('Ada', url);
    expect(msg.kind).toBe('email_verify');
    expect(msg.html).toContain('>Learn</a>');
    expect(msg.html).toContain('Confirm my email');
    expect(msg.html).toContain(url);
    expect(msg.html).toContain('mailto:support@senkrov.com');
    expect(msg.html).toContain('<table role="presentation"');
    expect(msg.text).toContain(url);
    expect(msg.text).not.toContain('<');
  });

  it('builds reset and password-changed emails', () => {
    const reset = buildPasswordResetEmail('Ada', 'https://learn.senkrov.com/#/reset-password?token=xyz');
    expect(reset.kind).toBe('password_reset');
    expect(reset.text).toContain('token=xyz');
    const changed = buildPasswordChangedEmail('Ada', new Date('2026-12-31T23:00:00Z'));
    expect(changed.kind).toBe('password_changed');
    expect(changed.text).toContain('December 31, 2026');
    expect(changed.text).not.toContain('<a ');
  });

  it('escapes names in HTML', () => {
    const msg = buildVerificationEmail('<b>Eve</b>', url);
    expect(msg.html).not.toContain('<b>Eve</b>');
  });

  it('parses display-name sender format', () => {
    expect(parseFromAddress('Learn <support@senkrov.com>')).toEqual({ email: 'support@senkrov.com', name: 'Learn' });
    expect(parseFromAddress('support@senkrov.com')).toEqual({ email: 'support@senkrov.com', name: 'Learn' });
  });
});

describe('email sending and logging', () => {
  it('sends from the configured name/address with Reply-To support and logs the attempt', async () => {
    const sent: SendEmailMessageBuilder[] = [];
    const rows: unknown[][] = [];
    const env: WorkerEnv = {
      DB: recordingDb(rows),
      EMAIL: {
        async send(msg) {
          sent.push(msg);
          return { messageId: 'cf-123' };
        },
      },
      EMAIL_FROM: 'Learn <support@senkrov.com>',
      EMAIL_REPLY_TO: 'support@senkrov.com',
    };
    const sender = createEmailSender(env, liveRequest);
    expect(sender.configured).toBe(true);
    const res = await sender.send({ to: 'ada@example.com', ...buildVerificationEmail('Ada', 'https://x/#/verify-email?token=t') });
    expect(res.ok).toBe(true);
    expect(sent[0].from).toEqual({ email: 'support@senkrov.com', name: 'Learn' });
    expect(sent[0].replyTo).toEqual({ email: 'support@senkrov.com', name: 'Learn Support' });
    expect(rows).toHaveLength(1);
    expect(rows[0].slice(2, 8)).toEqual(['email_verify', 'ada@example.com', 'Confirm your email for Learn', 'sent', 'cloudflare', 'cf-123']);
  });

  it('logs failed sends and rethrows', async () => {
    const rows: unknown[][] = [];
    const env: WorkerEnv = {
      DB: recordingDb(rows),
      EMAIL: {
        async send() {
          throw new Error('E_SENDER_NOT_VERIFIED');
        },
      },
      EMAIL_FROM: 'Learn <support@senkrov.com>',
    };
    const sender = createEmailSender(env, liveRequest);
    await expect(
      sender.send({ to: 'ada@example.com', ...buildPasswordResetEmail('Ada', 'https://x/#/reset-password?token=t') })
    ).rejects.toThrow('E_SENDER_NOT_VERIFIED');
    expect(rows).toHaveLength(1);
    expect(rows[0][5]).toBe('failed');
    expect(rows[0][8]).toBe('E_SENDER_NOT_VERIFIED');
  });

  it('still reports success when the log write fails', async () => {
    const env: WorkerEnv = {
      DB: recordingDb([], true),
      EMAIL: { async send() { return { messageId: 'm' }; } },
      EMAIL_FROM: 'support@senkrov.com',
    };
    const sender = createEmailSender(env, liveRequest);
    const res = await sender.send({ to: 'ada@example.com', ...buildVerificationEmail('Ada', 'https://x') });
    expect(res.ok).toBe(true);
  });
});

import type { D1DatabaseLike, SendEmailAddress, WorkerEnv } from './types';

export type EmailKind = 'email_verify' | 'password_reset' | 'password_changed';

export interface EmailMessagePayload {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** What kind of account email this is, recorded in email_log. */
  kind: EmailKind;
}

export interface EmailSender {
  configured: boolean;
  mode: 'cloudflare' | 'console' | 'disabled';
  send(message: EmailMessagePayload): Promise<{ ok: boolean; id?: string }>;
}

export const SUPPORT_EMAIL = 'support@senkrov.com';
const SITE_URL = 'https://learn.senkrov.com';

function isLocalOrigin(request: Request): boolean {
  try {
    const host = new URL(request.url).hostname;
    return host === '127.0.0.1' || host === 'localhost';
  } catch {
    return false;
  }
}

/** Accepts either "support@senkrov.com" or "Learn <support@senkrov.com>". */
export function parseFromAddress(raw: string): SendEmailAddress {
  const trimmed = raw.trim();
  const match = trimmed.match(/^(.*?)\s*<([^<>\s]+)>$/);
  if (match) {
    const name = match[1].trim().replace(/^"|"$/g, '');
    return { email: match[2], name: name || 'Learn' };
  }
  return { email: trimmed, name: 'Learn' };
}

async function logEmail(
  db: D1DatabaseLike,
  entry: {
    kind: EmailKind;
    to: string;
    subject: string;
    status: 'sent' | 'failed';
    mode: string;
    providerMessageId?: string;
    error?: string;
  }
): Promise<void> {
  try {
    await db
      .prepare(
        'INSERT INTO email_log (id, created_at, kind, to_email, subject, status, mode, provider_message_id, error) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
      )
      .bind(
        crypto.randomUUID(),
        new Date().toISOString(),
        entry.kind,
        entry.to,
        entry.subject,
        entry.status,
        entry.mode,
        entry.providerMessageId ?? null,
        entry.error ? entry.error.slice(0, 500) : null
      )
      .run();
  } catch (err) {
    console.error('[learn-email] Could not write email_log row:', err);
  }
}

function errorText(err: unknown): string {
  if (err instanceof Error) {
    const code = (err as Error & { code?: string }).code;
    return code ? `${code}: ${err.message}` : err.message;
  }
  return String(err);
}

export function createEmailSender(env: WorkerEnv, request: Request): EmailSender {
  const fromRaw = typeof env.EMAIL_FROM === 'string' ? env.EMAIL_FROM.trim() : '';
  const replyToRaw = typeof env.EMAIL_REPLY_TO === 'string' ? env.EMAIL_REPLY_TO.trim() : '';
  const replyTo = replyToRaw || SUPPORT_EMAIL;

  if (env.EMAIL && fromRaw) {
    const binding = env.EMAIL;
    const from = parseFromAddress(fromRaw);
    return {
      configured: true,
      mode: 'cloudflare',
      async send(message) {
        try {
          const res = await binding.send({
            to: message.to,
            from,
            replyTo: { email: replyTo, name: 'Learn Support' },
            subject: message.subject,
            text: message.text,
            html: message.html,
          });
          const id = res && 'messageId' in res ? res.messageId : undefined;
          await logEmail(env.DB, {
            kind: message.kind,
            to: message.to,
            subject: message.subject,
            status: 'sent',
            mode: 'cloudflare',
            providerMessageId: id,
          });
          return { ok: true, id };
        } catch (err) {
          await logEmail(env.DB, {
            kind: message.kind,
            to: message.to,
            subject: message.subject,
            status: 'failed',
            mode: 'cloudflare',
            error: errorText(err),
          });
          throw err;
        }
      },
    };
  }

  const allowConsole =
    env.EMAIL_DEV_CONSOLE === '1' ||
    (env.EMAIL_DEV_CONSOLE !== '0' && isLocalOrigin(request));

  if (allowConsole) {
    return {
      configured: true,
      mode: 'console',
      async send(message) {
        console.info(
          `[learn-email] to=${message.to} subject=${JSON.stringify(message.subject)}\n${message.text}`
        );
        const id = `dev-${Date.now()}`;
        await logEmail(env.DB, {
          kind: message.kind,
          to: message.to,
          subject: message.subject,
          status: 'sent',
          mode: 'console',
          providerMessageId: id,
        });
        return { ok: true, id };
      },
    };
  }

  return {
    configured: false,
    mode: 'disabled',
    async send() {
      return { ok: false };
    },
  };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface TemplateInput {
  preheader: string;
  heading: string;
  greetingName: string;
  paragraphs: string[];
  button?: { label: string; url: string };
  notes: string[];
  footerReason: string;
}

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";

function renderHtml(t: TemplateInput): string {
  const name = escapeHtml(t.greetingName);
  const paragraphs = t.paragraphs
    .map(
      (p) =>
        `<p style="margin: 0 0 16px 0; font-family: ${FONT}; font-size: 16px; line-height: 26px; color: #2B2926;">${p}</p>`
    )
    .join('\n                ');

  const button = t.button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin: 12px 0 24px 0;">
                  <tr>
                    <td align="center" bgcolor="#181715" style="border-radius: 999px;">
                      <a href="${escapeHtml(t.button.url)}" target="_blank" style="display: inline-block; padding: 13px 28px; font-family: ${FONT}; font-size: 16px; font-weight: 600; line-height: 20px; color: #FAF8F4; text-decoration: none; border-radius: 999px;">${escapeHtml(t.button.label)}</a>
                    </td>
                  </tr>
                </table>
                <p style="margin: 0 0 6px 0; font-family: ${FONT}; font-size: 13px; line-height: 20px; color: #646159;">If the button doesn't work, copy and paste this link into your browser:</p>
                <p style="margin: 0 0 24px 0; font-family: ${FONT}; font-size: 13px; line-height: 20px; word-break: break-all;"><a href="${escapeHtml(t.button.url)}" target="_blank" style="color: #4F46E5; text-decoration: underline;">${escapeHtml(t.button.url)}</a></p>`
    : '';

  const notes = t.notes
    .map(
      (n) =>
        `<p style="margin: 0 0 8px 0; font-family: ${FONT}; font-size: 14px; line-height: 22px; color: #646159;">${n}</p>`
    )
    .join('\n                ');

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light">
    <meta name="supported-color-schemes" content="light">
    <title>${escapeHtml(t.heading)}</title>
  </head>
  <body style="margin: 0; padding: 0; background-color: #FAF8F4; -webkit-text-size-adjust: 100%;">
    <div style="display: none; max-height: 0; overflow: hidden; opacity: 0; color: transparent;">${escapeHtml(t.preheader)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#FAF8F4" style="background-color: #FAF8F4;">
      <tr>
        <td align="center" style="padding: 32px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 560px;">
            <tr>
              <td style="padding: 0 4px 18px 4px;">
                <a href="${SITE_URL}" target="_blank" style="font-family: ${SERIF}; font-size: 26px; font-weight: 500; letter-spacing: -0.5px; color: #181715; text-decoration: none;">Learn</a>
                <span style="font-family: ${FONT}; font-size: 13px; color: #646159; padding-left: 10px;">learn.senkrov.com</span>
              </td>
            </tr>
            <tr>
              <td bgcolor="#FFFFFF" style="background-color: #FFFFFF; border: 1px solid #E6E2DA; border-radius: 16px; padding: 36px 32px 28px 32px;">
                <h1 style="margin: 0 0 20px 0; font-family: ${SERIF}; font-size: 28px; line-height: 34px; font-weight: 500; letter-spacing: -0.4px; color: #181715;">${escapeHtml(t.heading)}</h1>
                <p style="margin: 0 0 16px 0; font-family: ${FONT}; font-size: 16px; line-height: 26px; color: #2B2926;">Hi ${name},</p>
                ${paragraphs}
                ${button}
                <div style="border-top: 1px solid #E6E2DA; padding-top: 18px; margin-top: 4px;">
                ${notes}
                </div>
              </td>
            </tr>
            <tr>
              <td style="padding: 20px 8px 0 8px;">
                <p style="margin: 0 0 6px 0; font-family: ${FONT}; font-size: 12px; line-height: 19px; color: #7A766E;">${t.footerReason}</p>
                <p style="margin: 0; font-family: ${FONT}; font-size: 12px; line-height: 19px; color: #7A766E;">Questions? Just reply to this email or write to <a href="mailto:${SUPPORT_EMAIL}" style="color: #646159; text-decoration: underline;">${SUPPORT_EMAIL}</a>. Learn never sends marketing email.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function renderText(t: TemplateInput): string {
  const strip = (s: string) => s.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
  const lines = [`Hi ${t.greetingName},`, '', ...t.paragraphs.map(strip), ''];
  if (t.button) {
    lines.push(`${t.button.label}: ${t.button.url}`, '');
  }
  lines.push(...t.notes.map(strip), '', '--', strip(t.footerReason));
  lines.push(`Questions? Just reply to this email or write to ${SUPPORT_EMAIL}. Learn never sends marketing email.`);
  return lines.join('\n');
}

function safeName(displayName: string): string {
  const cleaned = displayName.replace(/[<>&"']/g, '').trim();
  return cleaned || 'there';
}

export interface BuiltEmail {
  subject: string;
  text: string;
  html: string;
  kind: EmailKind;
}

export function buildVerificationEmail(displayName: string, verifyUrl: string): BuiltEmail {
  const t: TemplateInput = {
    preheader: 'One click to confirm your email address for Learn.',
    heading: 'Confirm your email',
    greetingName: safeName(displayName),
    paragraphs: [
      'Welcome to Learn. Please confirm that this is your email address so we can keep your account safe and help you get back in if you ever forget your password.',
    ],
    button: { label: 'Confirm my email', url: verifyUrl },
    notes: [
      'This link works for 24 hours.',
      "If you didn't create a Learn account, you can ignore this email and nothing will happen.",
    ],
    footerReason: 'You got this email because someone signed up for Learn with this address.',
  };
  return { subject: 'Confirm your email for Learn', text: renderText(t), html: renderHtml(t), kind: 'email_verify' };
}

export function buildPasswordResetEmail(displayName: string, resetUrl: string): BuiltEmail {
  const t: TemplateInput = {
    preheader: 'Use this link to choose a new password for Learn.',
    heading: 'Reset your password',
    greetingName: safeName(displayName),
    paragraphs: [
      'Someone asked to reset the password for your Learn account. Click the button below to choose a new one.',
    ],
    button: { label: 'Choose a new password', url: resetUrl },
    notes: [
      'This link works for 1 hour and can only be used once.',
      "If you didn't ask for this, you can ignore this email. Your password will stay the same.",
    ],
    footerReason: 'You got this email because a password reset was requested for the Learn account that uses this address.',
  };
  return { subject: 'Reset your Learn password', text: renderText(t), html: renderHtml(t), kind: 'password_reset' };
}

export function buildPasswordChangedEmail(displayName: string, changedAt: Date = new Date()): BuiltEmail {
  const when = changedAt.toLocaleString('en-US', {
    timeZone: 'America/Los_Angeles',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
  const t: TemplateInput = {
    preheader: 'The password on your Learn account was just changed.',
    heading: 'Your password was changed',
    greetingName: safeName(displayName),
    paragraphs: [
      `The password for your Learn account was changed on ${when} (Pacific time). You can keep learning right where you left off.`,
    ],
    button: { label: 'Open Learn', url: `${SITE_URL}/#/profile` },
    notes: [
      `If this wasn't you, reset your password right away at <a href="${SITE_URL}/#/profile" style="color: #4F46E5;">${SITE_URL}</a> using "Forgot password?", or reply to this email and we'll help.`,
    ],
    footerReason: 'You got this email because the password on the Learn account that uses this address was changed.',
  };
  // Plain text should not contain the HTML link markup from the note.
  const text = renderText({
    ...t,
    notes: [
      `If this wasn't you, reset your password right away at ${SITE_URL} using "Forgot password?", or reply to this email and we'll help.`,
    ],
  });
  return { subject: 'Your Learn password was changed', text, html: renderHtml(t), kind: 'password_changed' };
}

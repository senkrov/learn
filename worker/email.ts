import type { WorkerEnv } from './types';

export interface EmailMessagePayload {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface EmailSender {
  configured: boolean;
  mode: 'cloudflare' | 'console' | 'disabled';
  send(message: EmailMessagePayload): Promise<{ ok: boolean; id?: string }>;
}

function isLocalOrigin(request: Request): boolean {
  try {
    const host = new URL(request.url).hostname;
    return host === '127.0.0.1' || host === 'localhost';
  } catch {
    return false;
  }
}

export function createEmailSender(env: WorkerEnv, request: Request): EmailSender {
  const fromAddress = typeof env.EMAIL_FROM === 'string' ? env.EMAIL_FROM.trim() : '';

  if (env.EMAIL && fromAddress) {
    const binding = env.EMAIL;
    return {
      configured: true,
      mode: 'cloudflare',
      async send(message) {
        const res = await binding.send({
          to: message.to,
          from: { email: fromAddress, name: 'Learn' },
          subject: message.subject,
          text: message.text,
          html: message.html,
        });
        return { ok: true, id: res && 'messageId' in res ? res.messageId : undefined };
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
        return { ok: true, id: `dev-${Date.now()}` };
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

export function buildVerificationEmail(displayName: string, verifyUrl: string): {
  subject: string;
  text: string;
  html: string;
} {
  const safeName = displayName.replace(/[<>&"]/g, '');
  const subject = 'Verify your email for Learn';
  const text = [
    `Hi ${safeName},`,
    '',
    'Click the link below to verify your email address for Learn:',
    verifyUrl,
    '',
    'This link expires in 24 hours. If you did not create a Learn account, you can ignore this message.',
  ].join('\n');
  const html = `<!doctype html>
<html>
  <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #1a1917; line-height: 1.6; max-width: 520px; margin: 0 auto; padding: 24px;">
    <p>Hi ${safeName},</p>
    <p>Click the button below to verify your email address for Learn:</p>
    <p style="margin: 24px 0;">
      <a href="${verifyUrl}" style="display: inline-block; background: #121210; color: #faf8f4; text-decoration: none; padding: 11px 22px; border-radius: 999px; font-weight: 500;">Verify email</a>
    </p>
    <p style="font-size: 13px; color: #666;">Or copy this link into your browser:<br>${verifyUrl}</p>
    <p style="font-size: 13px; color: #666;">This link expires in 24 hours. If you did not create a Learn account, you can safely ignore this email.</p>
  </body>
</html>`;
  return { subject, text, html };
}

export function buildPasswordResetEmail(displayName: string, resetUrl: string): {
  subject: string;
  text: string;
  html: string;
} {
  const safeName = displayName.replace(/[<>&"]/g, '');
  const subject = 'Reset your Learn password';
  const text = [
    `Hi ${safeName},`,
    '',
    'Use the link below to choose a new password for your Learn account:',
    resetUrl,
    '',
    'This link expires in 1 hour and can only be used once. If you did not ask for a reset, you can ignore this email.',
  ].join('\n');
  const html = `<!doctype html>
<html>
  <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #1a1917; line-height: 1.6; max-width: 520px; margin: 0 auto; padding: 24px;">
    <p>Hi ${safeName},</p>
    <p>Use the button below to choose a new password for your Learn account:</p>
    <p style="margin: 24px 0;">
      <a href="${resetUrl}" style="display: inline-block; background: #121210; color: #faf8f4; text-decoration: none; padding: 11px 22px; border-radius: 999px; font-weight: 500;">Reset password</a>
    </p>
    <p style="font-size: 13px; color: #666;">Or copy this link into your browser:<br>${resetUrl}</p>
    <p style="font-size: 13px; color: #666;">This link expires in 1 hour and can only be used once. If you did not ask for a password reset, you can safely ignore this email.</p>
  </body>
</html>`;
  return { subject, text, html };
}

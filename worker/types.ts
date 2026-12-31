export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all?<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<{ success: boolean }>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
}

export interface FetcherLike {
  fetch(request: Request): Promise<Response>;
}

export interface SendEmailAddress {
  email: string;
  name: string;
}

export interface SendEmailMessageBuilder {
  to: string | SendEmailAddress | (string | SendEmailAddress)[];
  from: string | SendEmailAddress;
  subject: string;
  html?: string;
  text?: string;
  replyTo?: string | SendEmailAddress;
}

export interface SendEmailBindingLike {
  send(message: SendEmailMessageBuilder): Promise<{ messageId?: string } | void>;
}

export interface WorkerEnv {
  DB: D1DatabaseLike;
  ASSETS?: FetcherLike;
  /** Cloudflare Email Service send_email binding (zero-new-account transactional email). */
  EMAIL?: SendEmailBindingLike;
  /** Verified sender on an onboarded Cloudflare Email Sending domain, e.g. "Learn <accounts@senkrov.com>" or a bare address. */
  EMAIL_FROM?: string;
  /** Reply-To address for account emails. Defaults to support@senkrov.com. */
  EMAIL_REPLY_TO?: string;
  /** Set to "1" in local dev to log verification/reset links to console; "0" to force disabled. */
  EMAIL_DEV_CONSOLE?: string;
  /** Optional Google OAuth credentials (configured via wrangler secret put). */
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  /** Optional public origin override (e.g. https://learn.senkrov.com). Defaults to request origin. */
  PUBLIC_ORIGIN?: string;
  /** Optional injectable fetch for unit tests (defaults to globalThis.fetch). */
  fetchFn?: typeof fetch;
}

-- Outgoing account email log: one row per send attempt (verification, password reset, password changed).
-- Read it with: npx wrangler d1 execute learn-db --remote --command "SELECT created_at, kind, to_email, subject, status, error FROM email_log ORDER BY created_at DESC LIMIT 50"

CREATE TABLE IF NOT EXISTS email_log (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  kind TEXT NOT NULL,
  to_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('sent', 'failed')),
  mode TEXT NOT NULL,
  provider_message_id TEXT,
  error TEXT
);

CREATE INDEX IF NOT EXISTS idx_email_log_created_at ON email_log(created_at);
CREATE INDEX IF NOT EXISTS idx_email_log_to_email ON email_log(to_email);

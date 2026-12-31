import { useEffect, useState } from 'react';
import { ArrowRight, Check, MailCheck } from 'lucide-react';
import { useAuth } from '../../lib/authContext';

interface VerifyEmailViewProps {
  token: string;
  onNavigateProfile: () => void;
  onNavigateHome: () => void;
}

export function VerifyEmailView({ token, onNavigateProfile, onNavigateHome }: VerifyEmailViewProps) {
  const { verifyEmail } = useAuth();
  const [state, setState] = useState<'verifying' | 'ok' | 'err'>(() => (token ? 'verifying' : 'err'));
  const [message, setMessage] = useState<string>(
    token ? 'Checking your verification link...' : 'This verification link is missing its token.'
  );

  useEffect(() => {
    if (!token) return;
    let active = true;
    (async () => {
      const res = await verifyEmail(token);
      if (!active) return;
      if (res.ok) {
        setState('ok');
        setMessage('Your email address is verified.');
      } else {
        setState('err');
        setMessage(res.error);
      }
    })();
    return () => {
      active = false;
    };
  }, [token, verifyEmail]);

  return (
    <main className="mx-auto max-w-[520px] w-full px-6 py-16 flex-1">
      <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-7">
        <div className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] mb-4">
          {state === 'ok' ? (
            <Check className="w-5 h-5 text-[var(--status-pass)]" strokeWidth={2} />
          ) : (
            <MailCheck className="w-5 h-5 text-[var(--muted)]" strokeWidth={1.8} />
          )}
        </div>
        <h1 className="font-serif-editorial text-[1.75rem] font-medium text-[var(--fg)] m-0">
          {state === 'ok' ? 'Email verified' : state === 'verifying' ? 'Verifying email' : 'Link could not be used'}
        </h1>
        <p className="text-[15px] leading-[1.6] text-[var(--muted)] mt-2 mb-6">{message}</p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onNavigateProfile}
            className="learn-focus inline-flex items-center gap-1.5 min-h-[42px] px-5 rounded-full text-[14px] font-medium cursor-pointer"
            style={{ backgroundColor: 'var(--accent-active)', color: 'var(--bg)' }}
          >
            Go to profile
            <ArrowRight className="w-4 h-4" strokeWidth={1.9} />
          </button>
          <button
            type="button"
            onClick={onNavigateHome}
            className="learn-focus min-h-[42px] px-4 rounded-full border border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] text-[14px] font-medium text-[var(--fg)] cursor-pointer"
          >
            Home
          </button>
        </div>
      </div>
    </main>
  );
}

interface ResetPasswordViewProps {
  token: string;
  onNavigateProfile: () => void;
  onNavigateHome: () => void;
}

export function ResetPasswordView({ token, onNavigateProfile, onNavigateHome }: ResetPasswordViewProps) {
  const { completePasswordReset } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(token ? null : 'This reset link is missing its token.');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords did not match.');
      return;
    }
    setBusy(true);
    setError(null);
    const res = await completePasswordReset(token, newPassword);
    setBusy(false);
    if (res.ok) {
      setDone(true);
      setNewPassword('');
      setConfirmPassword('');
    } else {
      setError(res.error);
    }
  };

  return (
    <main className="mx-auto max-w-[520px] w-full px-6 py-16 flex-1">
      <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] p-7">
        <h1 className="font-serif-editorial text-[1.75rem] font-medium text-[var(--fg)] m-0">
          {done ? 'Password updated' : 'Choose a new password'}
        </h1>
        {done ? (
          <>
            <p className="text-[15px] leading-[1.6] text-[var(--muted)] mt-2 mb-6">
              Your password is updated and every other device has been signed out. You are signed in here.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onNavigateProfile}
                className="learn-focus inline-flex items-center gap-1.5 min-h-[42px] px-5 rounded-full text-[14px] font-medium cursor-pointer"
                style={{ backgroundColor: 'var(--accent-active)', color: 'var(--bg)' }}
              >
                Go to profile
                <ArrowRight className="w-4 h-4" strokeWidth={1.9} />
              </button>
              <button
                type="button"
                onClick={onNavigateHome}
                className="learn-focus min-h-[42px] px-4 rounded-full border border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] text-[14px] font-medium text-[var(--fg)] cursor-pointer"
              >
                Home
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="text-[14.5px] leading-[1.6] text-[var(--muted)] mt-2 mb-5">
              Pick a new password of at least 8 characters. Setting it will sign out all other devices.
            </p>
            <form onSubmit={handleSubmit} className="space-y-3">
              <div>
                <label htmlFor="reset-new-pw" className="block text-[13px] font-medium text-[var(--fg)]/85 mb-1">
                  New password
                </label>
                <input
                  id="reset-new-pw"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="learn-focus w-full min-h-[42px] px-3.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] text-[14.5px] text-[var(--fg)] placeholder:text-[var(--muted)]"
                />
              </div>
              <div>
                <label htmlFor="reset-confirm-pw" className="block text-[13px] font-medium text-[var(--fg)]/85 mb-1">
                  Confirm new password
                </label>
                <input
                  id="reset-confirm-pw"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Type it again"
                  className="learn-focus w-full min-h-[42px] px-3.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] text-[14.5px] text-[var(--fg)] placeholder:text-[var(--muted)]"
                />
              </div>

              {error ? (
                <p role="status" className="text-[13.5px] text-[var(--status-fail)] m-0">
                  {error}
                </p>
              ) : null}

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={busy || !token}
                  className="learn-focus min-h-[42px] px-5 rounded-full text-[14px] font-medium cursor-pointer disabled:opacity-60"
                  style={{ backgroundColor: 'var(--accent-active)', color: 'var(--bg)' }}
                >
                  {busy ? 'Saving...' : 'Save new password'}
                </button>
                <button
                  type="button"
                  onClick={onNavigateProfile}
                  className="learn-focus min-h-[42px] px-3 text-[13.5px] text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
                >
                  Back to profile
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </main>
  );
}

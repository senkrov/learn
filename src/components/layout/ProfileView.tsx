import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  Download,
  Flame,
  Lock,
  Mail,
  Play,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { COURSES, getAllAvailableLessons, getDomainById } from '../../data/curriculum';
import { useAuth } from '../../lib/authContext';
import { useProgress } from '../../lib/progressContext';
import { getLessonMastery } from '../../lib/progressStore';
import { EXPLAIN_STYLE_LABELS, EXPLAIN_STYLE_ORDER } from '../../kit/explain';
import { getDisplayStreak, getLevelInfo, getMasteryBadges } from '../../lib/xp';
import type { CourseId } from '../../types/curriculum';

interface ProfileViewProps {
  onSelectCourse: (courseId: CourseId) => void;
  onSelectLesson: (slug: string) => void;
}

const FALLBACK_SLUG = 'position-velocity-and-acceleration';

/**
 * Calm Profile & Progress page (#/profile):
 * Level + XP bar, gentle streak, continue card, Focus Mode toggle,
 * per-course progress, earned & locked badges, and local learner profiles + backup.
 */
export function ProfileView({ onSelectCourse, onSelectLesson }: ProfileViewProps) {
  const {
    activeLearner,
    learnersList,
    setFocusMode,
    setExplainStyle,
    addLearner,
    switchLearner,
    renameLearner,
    removeLearner,
    exportJson,
    importJson,
    resetActiveLearner,
  } = useProgress();

  const [newName, setNewName] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [renameDraft, setRenameDraft] = useState(activeLearner.name);
  const [confirmReset, setConfirmReset] = useState(false);
  const {
    user,
    capabilities,
    apiAvailable,
    syncState,
    signIn,
    signUp,
    signOut,
    signOutAll,
    resendVerification,
    requestPasswordReset,
    changePassword,
    deleteAccount,
  } = useAuth();
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Calm account settings state (collapsed by default)
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [confirmSignOutAll, setConfirmSignOutAll] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hash = window.location.hash;
    const qIdx = hash.indexOf('?');
    if (qIdx === -1) return;
    const params = new URLSearchParams(hash.slice(qIdx + 1));
    if (params.get('google') === 'ok') {
      setAuthMessage({ kind: 'ok', text: 'Signed in with Google — your progress is synced.' });
    } else {
      const err = params.get('authError');
      if (err) {
        const errorLabels: Record<string, string> = {
          google_unavailable: 'Google sign-in is not set up on this server yet.',
          google_cancelled: 'Google sign-in was cancelled.',
          google_expired: 'Google sign-in expired. Please try again.',
          google_unverified_email: 'Your Google account email must be verified before signing in.',
          google_failed: 'Could not complete Google sign-in. Please try again.',
        };
        setAuthMessage({ kind: 'err', text: errorLabels[err] ?? 'Sign-in could not be completed.' });
      }
    }
  }, []);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const levelInfo = getLevelInfo(activeLearner.xp ?? 0);
  const streak = getDisplayStreak(activeLearner.streak);
  const badges = getMasteryBadges(activeLearner);
  const earnedBadges = badges.filter((b) => b.earned);
  const lockedBadges = badges.filter((b) => !b.earned);
  const focusModeEnabled = activeLearner.focusMode ?? true;
  const explainStyle = activeLearner.explainStyle ?? 'standard';

  const allLessons = getAllAvailableLessons();
  const lastVisited = activeLearner.lastVisitedLessonId
    ? allLessons.find((ctx) => ctx.lesson.id === activeLearner.lastVisitedLessonId)
    : undefined;
  const continueCtx = lastVisited ?? allLessons.find((ctx) => ctx.lesson.slug === FALLBACK_SLUG) ?? allLessons[0];

  const handleAddLearner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addLearner(newName.trim());
    setNewName('');
    setStatusNote('Added new local learner profile.');
  };

  const handleRenameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (renameDraft.trim()) {
      renameLearner(activeLearner.id, renameDraft.trim());
    }
    setRenaming(false);
  };

  const handleExport = () => {
    const json = exportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `learn-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusNote('Saved a JSON backup to your downloads.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importJson(text);
    setStatusNote(res.ok ? 'Imported progress backup.' : res.error);
    e.target.value = '';
  };

  return (
    <main className="w-full max-w-[860px] mx-auto px-5 sm:px-6 pt-10 sm:pt-14 pb-24">
      {/* Header: Learner + Level + XP bar */}
      <header className="pb-12 sm:pb-14">
        <div className="text-[13.5px] font-medium text-[var(--muted)] mb-2">Profile &amp; progress</div>
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h1 className="font-serif-editorial text-[3rem] sm:text-[4.1rem] font-medium tracking-[-0.032em] leading-[1.02] text-[var(--fg)]">
            {activeLearner.name}
          </h1>
          <div className="font-mono-tabular text-[15px] font-medium text-[var(--accent-active)]">
            {`Level ${levelInfo.level} · ${levelInfo.totalXp} XP`}
          </div>
        </div>

        {/* Calm XP progress bar */}
        <div className="mt-7 max-w-[540px]">
          <div className="h-2 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent-active)] motion-safe:transition-[width] motion-safe:duration-300"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[13.5px] text-[var(--muted)]">
            <span className="font-mono-tabular">
              {`${levelInfo.xpIntoLevel} / ${levelInfo.xpForNextLevel} Experience Points to Level ${levelInfo.level + 1}`}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 text-[var(--accent-active)]" strokeWidth={2} aria-hidden="true" />
              {streak.current > 0
                ? `${streak.current}-day streak${streak.longest > streak.current ? ` · Best: ${streak.longest} days` : ''}`
                : 'No streak yet'}
            </span>
          </div>
          <p className="mt-2 text-[13px] text-[var(--muted)] m-0">
            Learn at your own pace. Missing a day never loses Experience Points or badges.
          </p>
        </div>

        {/* Continue where you left off */}
        {continueCtx ? (
          <div className="mt-8">
            <button
              type="button"
              onClick={() => onSelectLesson(continueCtx.lesson.slug)}
              className="learn-focus group inline-flex items-center gap-4 rounded-2xl px-5 py-4 text-left cursor-pointer transition-opacity hover:opacity-95"
              style={{ backgroundColor: 'var(--accent-active)', color: 'var(--bg)' }}
            >
              <div>
                <div className="flex items-center gap-1.5 text-[12px] opacity-85">
                  <Play className="w-3 h-3 fill-current" aria-hidden="true" />
                  {lastVisited ? 'Continue where you left off' : 'Start your first lesson'}
                </div>
                <div className="font-serif-editorial text-[1.28rem] font-medium leading-snug mt-0.5">
                  {continueCtx.lesson.title}
                </div>
                <div className="text-[12.5px] opacity-80">
                  {`${continueCtx.course.title} · Lesson ${continueCtx.lesson.number}`}
                </div>
              </div>
              <ArrowRight className="w-4 h-4 shrink-0 group-hover:translate-x-0.5 transition-transform" strokeWidth={2} />
            </button>
          </div>
        ) : null}
      </header>

      {/* Account & progress sync */}
      <section id="account" className="border-t border-[var(--border)] py-10 grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-4 sm:gap-8">
        <div>
          <h2 className="font-serif-editorial text-[1.35rem] font-medium text-[var(--fg)]">Account</h2>
          <p className="text-[13.5px] text-[var(--muted)] mt-1 m-0">
            {user ? 'Progress synced' : 'Optional sync'}
          </p>
        </div>

        <div className="max-w-[460px] space-y-4">
          {user ? (
            <>
              <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[12.5px] text-[var(--muted)]">Signed in as</div>
                    <div className="font-serif-editorial text-[1.25rem] font-medium text-[var(--fg)] mt-0.5">
                      {user.displayName}
                    </div>
                    <div className="text-[13.5px] text-[var(--muted)] mt-0.5">{user.email}</div>
                  </div>
                  {user.emailVerified ? (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11.5px] text-[var(--muted)]">
                      <Check className="w-3 h-3 text-[var(--status-pass)]" strokeWidth={2.2} />
                      Verified
                    </span>
                  ) : null}
                </div>

                {capabilities.emailConfigured && !user.emailVerified ? (
                  <div className="mt-4 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[13px] text-[var(--fg)]/85">
                      <Mail className="w-4 h-4 shrink-0 text-[var(--muted)]" strokeWidth={1.8} />
                      <span>Verify your email so you can recover your account later.</span>
                    </div>
                    <button
                      type="button"
                      disabled={verifyBusy}
                      onClick={async () => {
                        setVerifyBusy(true);
                        setAuthMessage(null);
                        const res = await resendVerification();
                        setVerifyBusy(false);
                        setAuthMessage(
                          res.ok
                            ? { kind: 'ok', text: res.message ?? 'Verification link sent.' }
                            : { kind: 'err', text: res.error }
                        );
                      }}
                      className="learn-focus min-h-[32px] px-3 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--bg)] text-[12.5px] font-medium text-[var(--fg)] cursor-pointer disabled:opacity-60"
                    >
                      {verifyBusy ? 'Sending...' : 'Send link'}
                    </button>
                  </div>
                ) : null}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--border)]">
                  <span className="text-[12.5px] text-[var(--muted)]">
                    {syncState === 'syncing'
                      ? 'Saving progress...'
                      : syncState === 'offline'
                        ? 'Offline — saved locally on this device'
                        : 'Experience Points and lessons are synced'}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await signOut();
                      setSettingsOpen(false);
                      setAuthMessage({ kind: 'ok', text: 'Signed out. You are back in guest mode.' });
                    }}
                    className="learn-focus min-h-[36px] px-3.5 rounded-full border border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] text-[13px] font-medium text-[var(--fg)] cursor-pointer transition-colors"
                  >
                    Sign out
                  </button>
                </div>
              </div>

              {authMessage ? (
                <p
                  role="status"
                  className={`text-[13.5px] m-0 ${
                    authMessage.kind === 'err' ? 'text-[var(--status-fail)]' : 'text-[var(--status-pass)]'
                  }`}
                >
                  {authMessage.text}
                </p>
              ) : null}

              {/* Calm collapsible account settings */}
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/60">
                <button
                  type="button"
                  aria-expanded={settingsOpen}
                  onClick={() => {
                    setSettingsOpen((v) => !v);
                    setSettingsMessage(null);
                  }}
                  className="learn-focus w-full flex items-center justify-between gap-3 px-4 py-3 text-left text-[13.5px] font-medium text-[var(--fg)] cursor-pointer"
                >
                  <span>Account settings</span>
                  <ChevronDown
                    className={`w-4 h-4 text-[var(--muted)] transition-transform ${settingsOpen ? 'rotate-180' : ''}`}
                    strokeWidth={1.9}
                  />
                </button>

                {settingsOpen ? (
                  <div className="px-4 pb-5 pt-2 border-t border-[var(--border)] space-y-6">
                    {/* Change / set password */}
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setPwBusy(true);
                        setSettingsMessage(null);
                        const res = await changePassword(currentPw, newPw);
                        setPwBusy(false);
                        if (res.ok) {
                          setCurrentPw('');
                          setNewPw('');
                          setSettingsMessage({
                            kind: 'ok',
                            text: res.message ?? 'Password updated.',
                          });
                        } else {
                          setSettingsMessage({ kind: 'err', text: res.error });
                        }
                      }}
                      className="space-y-2.5"
                    >
                      <div className="text-[13.5px] font-medium text-[var(--fg)]">
                        {user.hasPassword ? 'Change password' : 'Set a password'}
                      </div>
                      {user.hasPassword ? (
                        <input
                          type="password"
                          required
                          autoComplete="current-password"
                          value={currentPw}
                          onChange={(e) => setCurrentPw(e.target.value)}
                          placeholder="Current password"
                          aria-label="Current password"
                          className="learn-focus w-full min-h-[40px] px-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] text-[14px] text-[var(--fg)] placeholder:text-[var(--muted)]"
                        />
                      ) : null}
                      <input
                        type="password"
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={newPw}
                        onChange={(e) => setNewPw(e.target.value)}
                        placeholder="New password (at least 8 characters)"
                        aria-label="New password"
                        className="learn-focus w-full min-h-[40px] px-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] text-[14px] text-[var(--fg)] placeholder:text-[var(--muted)]"
                      />
                      <button
                        type="submit"
                        disabled={pwBusy}
                        className="learn-focus min-h-[36px] px-4 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[13px] font-medium text-[var(--fg)] cursor-pointer disabled:opacity-60"
                      >
                        {pwBusy ? 'Updating...' : 'Update password'}
                      </button>
                    </form>

                    {/* Sign out everywhere */}
                    <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="text-[13.5px] font-medium text-[var(--fg)]">Sign out everywhere</div>
                        <p className="text-[12.5px] text-[var(--muted)] mt-0.5 m-0">
                          Ends your session on this and every other device.
                        </p>
                      </div>
                      {confirmSignOutAll ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await signOutAll();
                              setConfirmSignOutAll(false);
                              if (res.ok) {
                                setSettingsOpen(false);
                                setAuthMessage({ kind: 'ok', text: 'Signed out on all devices.' });
                              } else {
                                setSettingsMessage({ kind: 'err', text: res.error });
                              }
                            }}
                            className="learn-focus min-h-[34px] px-3.5 rounded-full bg-[var(--fg)] text-[var(--bg)] text-[12.5px] font-medium cursor-pointer"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmSignOutAll(false)}
                            className="learn-focus min-h-[34px] px-2 text-[12.5px] text-[var(--muted)] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmSignOutAll(true)}
                          className="learn-focus min-h-[34px] px-3.5 rounded-full border border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] text-[12.5px] font-medium text-[var(--fg)] cursor-pointer"
                        >
                          Sign out all
                        </button>
                      )}
                    </div>

                    {/* Delete account */}
                    <div className="pt-4 border-t border-[var(--border)]">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="text-[13.5px] font-medium text-[var(--fg)]">Delete account</div>
                          <p className="text-[12.5px] text-[var(--muted)] mt-0.5 m-0">
                            Permanently removes your synced account and cloud progress.
                          </p>
                        </div>
                        {!deleteOpen ? (
                          <button
                            type="button"
                            onClick={() => setDeleteOpen(true)}
                            className="learn-focus min-h-[34px] px-3.5 rounded-full border border-[var(--border-strong)] text-[12.5px] font-medium text-[var(--status-fail)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                          >
                            Delete account
                          </button>
                        ) : null}
                      </div>

                      {deleteOpen ? (
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            setDeleteBusy(true);
                            setSettingsMessage(null);
                            const res = await deleteAccount(deleteConfirmText.trim(), deletePassword);
                            setDeleteBusy(false);
                            if (res.ok) {
                              setDeleteOpen(false);
                              setDeleteConfirmText('');
                              setDeletePassword('');
                              setSettingsOpen(false);
                              setAuthMessage({
                                kind: 'ok',
                                text: 'Your account has been deleted. You can still learn in guest mode.',
                              });
                            } else {
                              setSettingsMessage({ kind: 'err', text: res.error });
                            }
                          }}
                          className="mt-3 space-y-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] p-3.5"
                        >
                          <p className="text-[12.5px] text-[var(--muted)] m-0">
                            Type <strong className="text-[var(--fg)]">DELETE</strong> to confirm. This cannot be undone.
                          </p>
                          <input
                            type="text"
                            required
                            value={deleteConfirmText}
                            onChange={(e) => setDeleteConfirmText(e.target.value)}
                            placeholder="Type DELETE"
                            aria-label="Type DELETE to confirm"
                            className="learn-focus w-full min-h-[38px] px-3 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-[13.5px] text-[var(--fg)]"
                          />
                          {user.hasPassword ? (
                            <input
                              type="password"
                              required
                              autoComplete="current-password"
                              value={deletePassword}
                              onChange={(e) => setDeletePassword(e.target.value)}
                              placeholder="Enter your password"
                              aria-label="Confirm password to delete account"
                              className="learn-focus w-full min-h-[38px] px-3 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-[13.5px] text-[var(--fg)]"
                            />
                          ) : null}
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="submit"
                              disabled={deleteBusy || deleteConfirmText.trim() !== 'DELETE'}
                              className="learn-focus min-h-[36px] px-4 rounded-full bg-[var(--status-fail)] text-white text-[13px] font-medium cursor-pointer disabled:opacity-50"
                            >
                              {deleteBusy ? 'Deleting...' : 'Permanently delete'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteOpen(false);
                                setDeleteConfirmText('');
                                setDeletePassword('');
                              }}
                              className="learn-focus min-h-[36px] px-2.5 text-[13px] text-[var(--muted)] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      ) : null}
                    </div>

                    {settingsMessage ? (
                      <p
                        role="status"
                        className={`text-[13px] m-0 ${
                          settingsMessage.kind === 'err' ? 'text-[var(--status-fail)]' : 'text-[var(--status-pass)]'
                        }`}
                      >
                        {settingsMessage.text}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            <div>
              <p className="text-[14.5px] leading-[1.6] text-[var(--muted)] mt-0 mb-4">
                Guest mode is always the default — your progress is saved in this browser. Sign in or create an account to back up your Experience Points and keep them across devices. Your current progress will merge in automatically.
              </p>

              {capabilities.googleConfigured ? (
                <div className="mb-4">
                  <a
                    href="/api/auth/google/start"
                    className="learn-focus inline-flex items-center justify-center gap-2.5 w-full min-h-[42px] px-4 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[14px] font-medium text-[var(--fg)] no-underline transition-colors"
                  >
                    Continue with Google
                  </a>
                  <div className="flex items-center gap-3 my-4 text-[12px] text-[var(--muted)]">
                    <span className="h-px flex-1 bg-[var(--border)]" />
                    <span>or with email</span>
                    <span className="h-px flex-1 bg-[var(--border)]" />
                  </div>
                </div>
              ) : null}

              {authMode === 'forgot' ? (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setAuthBusy(true);
                    setAuthMessage(null);
                    const res = await requestPasswordReset(authEmail);
                    setAuthBusy(false);
                    setAuthMessage(
                      res.ok
                        ? { kind: 'ok', text: res.message ?? 'Reset link sent if that account exists.' }
                        : { kind: 'err', text: res.error }
                    );
                  }}
                  className="space-y-3"
                >
                  <div>
                    <label htmlFor="auth-reset-email" className="block text-[13px] font-medium text-[var(--fg)]/85 mb-1">
                      Email
                    </label>
                    <input
                      id="auth-reset-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="learn-focus w-full min-h-[42px] px-3.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-[14.5px] text-[var(--fg)] placeholder:text-[var(--muted)]"
                    />
                  </div>
                  <div className="pt-1 flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="learn-focus min-h-[42px] px-5 rounded-full text-[14px] font-medium cursor-pointer disabled:opacity-60"
                      style={{ backgroundColor: 'var(--accent-active)', color: 'var(--bg)' }}
                    >
                      {authBusy ? 'Sending...' : 'Send reset link'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('signin');
                        setAuthMessage(null);
                      }}
                      className="learn-focus min-h-[38px] px-2 text-[13.5px] text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
                    >
                      Back to sign in
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="inline-flex rounded-full border border-[var(--border-strong)] p-0.5 mb-4" role="tablist">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={authMode === 'signin'}
                      onClick={() => {
                        setAuthMode('signin');
                        setAuthMessage(null);
                      }}
                      className={`learn-focus px-3.5 py-1.5 rounded-full text-[13px] font-medium cursor-pointer transition-colors ${
                        authMode === 'signin'
                          ? 'bg-[var(--accent-active)] text-[var(--bg)]'
                          : 'text-[var(--muted)] hover:text-[var(--fg)]'
                      }`}
                    >
                      Sign in
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={authMode === 'signup'}
                      onClick={() => {
                        setAuthMode('signup');
                        setAuthMessage(null);
                      }}
                      className={`learn-focus px-3.5 py-1.5 rounded-full text-[13px] font-medium cursor-pointer transition-colors ${
                        authMode === 'signup'
                          ? 'bg-[var(--accent-active)] text-[var(--bg)]'
                          : 'text-[var(--muted)] hover:text-[var(--fg)]'
                      }`}
                    >
                      Create account
                    </button>
                  </div>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setAuthBusy(true);
                      setAuthMessage(null);
                      const res =
                        authMode === 'signup'
                          ? await signUp(authEmail, authPassword, authName)
                          : await signIn(authEmail, authPassword);
                      setAuthBusy(false);
                      if (res.ok) {
                        setAuthPassword('');
                        setAuthMessage({
                          kind: 'ok',
                          text:
                            authMode === 'signup'
                              ? res.verificationSent
                                ? 'Account created and synced. Check your inbox to verify your email.'
                                : 'Account created and your local progress is synced.'
                              : 'Welcome back — your progress is synced.',
                        });
                      } else {
                        setAuthMessage({ kind: 'err', text: res.error });
                      }
                    }}
                    className="space-y-3"
                  >
                    {authMode === 'signup' ? (
                      <div>
                        <label htmlFor="auth-name" className="block text-[13px] font-medium text-[var(--fg)]/85 mb-1">
                          Display name
                        </label>
                        <input
                          id="auth-name"
                          type="text"
                          value={authName}
                          onChange={(e) => setAuthName(e.target.value)}
                          placeholder={activeLearner.name}
                          className="learn-focus w-full min-h-[42px] px-3.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-[14.5px] text-[var(--fg)] placeholder:text-[var(--muted)]"
                        />
                      </div>
                    ) : null}

                    <div>
                      <label htmlFor="auth-email" className="block text-[13px] font-medium text-[var(--fg)]/85 mb-1">
                        Email
                      </label>
                      <input
                        id="auth-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={authEmail}
                        onChange={(e) => setAuthEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="learn-focus w-full min-h-[42px] px-3.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-[14.5px] text-[var(--fg)] placeholder:text-[var(--muted)]"
                      />
                    </div>

                    <div>
                      <label htmlFor="auth-password" className="block text-[13px] font-medium text-[var(--fg)]/85 mb-1">
                        Password
                      </label>
                      <input
                        id="auth-password"
                        type="password"
                        required
                        minLength={8}
                        autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                        value={authPassword}
                        onChange={(e) => setAuthPassword(e.target.value)}
                        placeholder="At least 8 characters"
                        className="learn-focus w-full min-h-[42px] px-3.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-[14.5px] text-[var(--fg)] placeholder:text-[var(--muted)]"
                      />
                    </div>

                    <div className="pt-1 flex flex-wrap items-center gap-3">
                      <button
                        type="submit"
                        disabled={authBusy}
                        className="learn-focus min-h-[42px] px-5 rounded-full text-[14px] font-medium cursor-pointer transition-opacity hover:opacity-95 disabled:opacity-60"
                        style={{ backgroundColor: 'var(--accent-active)', color: 'var(--bg)' }}
                      >
                        {authBusy
                          ? 'Please wait...'
                          : authMode === 'signup'
                            ? 'Create account & sync'
                            : 'Sign in'}
                      </button>
                      {authMode === 'signin' && capabilities.emailConfigured ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode('forgot');
                            setAuthMessage(null);
                          }}
                          className="learn-focus min-h-[38px] px-2 text-[13px] text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
                        >
                          Forgot password?
                        </button>
                      ) : null}
                      {!apiAvailable ? (
                        <span className="text-[12.5px] text-[var(--muted)]">
                          Guest mode active (local static preview)
                        </span>
                      ) : null}
                    </div>
                  </form>
                </>
              )}

              {authMessage ? (
                <p
                  role="status"
                  className={`mt-3 text-[13.5px] m-0 ${
                    authMessage.kind === 'err' ? 'text-[var(--status-fail)]' : 'text-[var(--status-pass)]'
                  }`}
                >
                  {authMessage.text}
                </p>
              ) : null}
            </div>
          )}
        </div>
      </section>

      {/* Focus mode preference */}
      <section className="border-t border-[var(--border)] py-10 grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-4 sm:gap-8">
        <div>
          <h2 className="font-serif-editorial text-[1.35rem] font-medium text-[var(--fg)]">Focus mode</h2>
          <p className="text-[13.5px] text-[var(--muted)] mt-1 m-0">How lessons appear</p>
        </div>
        <div className="flex items-start justify-between gap-4">
          <div className="max-w-[46ch]">
            <div className="text-[15.5px] font-medium text-[var(--fg)]">One step at a time</div>
            <p className="text-[14px] leading-[1.6] text-[var(--muted)] mt-1 m-0">
              Shows one lesson section at a time with a single Next button so the page stays calm and easy to follow. You can also switch this inside any lesson.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={focusModeEnabled}
            onClick={() => setFocusMode(!focusModeEnabled)}
            className={`learn-focus relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
              focusModeEnabled
                ? 'border-[var(--accent-active)] bg-[var(--accent-active)]'
                : 'border-[var(--border-strong)] bg-[var(--surface-subtle)]'
            }`}
          >
            <span className="sr-only">Toggle focus mode</span>
            <span
              className={`inline-block h-5 w-5 rounded-full bg-[var(--bg)] shadow-sm motion-safe:transition-transform ${
                focusModeEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Explanation style preference */}
      <section className="border-t border-[var(--border)] py-10 grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-4 sm:gap-8">
        <div>
          <h2 className="font-serif-editorial text-[1.35rem] font-medium text-[var(--fg)]">Explanations</h2>
          <p className="text-[13.5px] text-[var(--muted)] mt-1 m-0">Your favorite way to have things explained</p>
        </div>
        <div>
          <div
            role="radiogroup"
            aria-label="Preferred explanation style"
            className="inline-flex flex-wrap items-center gap-0.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] p-0.5"
          >
            {EXPLAIN_STYLE_ORDER.map((style) => {
              const active = style === explainStyle;
              return (
                <button
                  key={style}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setExplainStyle(style)}
                  className={
                    'learn-focus min-h-[34px] px-3.5 rounded-full text-[13.5px] cursor-pointer transition-colors ' +
                    (active
                      ? 'bg-[var(--accent-active-soft)] text-[var(--accent-active)] font-medium'
                      : 'text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-subtle)]')
                  }
                >
                  {EXPLAIN_STYLE_LABELS[style]}
                </button>
              );
            })}
          </div>
          <p className="text-[14px] leading-[1.6] text-[var(--muted)] mt-3 m-0 max-w-[52ch]">
            Lessons start with this style wherever another version is written. You can still switch any single explanation inside a lesson.
          </p>
        </div>
      </section>

      {/* Per-course progress */}
      <section className="border-t border-[var(--border)] py-10 grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-4 sm:gap-8">
        <div>
          <h2 className="font-serif-editorial text-[1.35rem] font-medium text-[var(--fg)]">Courses</h2>
          <p className="text-[13.5px] text-[var(--muted)] mt-1 m-0">Your progress across all four paths</p>
        </div>
        <div className="space-y-3">
          {COURSES.map((course) => {
            const domain = getDomainById(course.id);
            const courseLessons = allLessons.filter((ctx) => ctx.course.id === course.id);
            const completed = courseLessons.filter(
              ({ lesson }) => lesson.status === 'live' && getLessonMastery(activeLearner, lesson).isComplete
            ).length;
            const liveCount = courseLessons.filter(({ lesson }) => lesson.status === 'live').length;
            const pct = courseLessons.length > 0 ? Math.round((completed / courseLessons.length) * 100) : 0;

            return (
              <button
                key={course.id}
                type="button"
                onClick={() => onSelectCourse(course.id)}
                className="learn-focus group w-full text-left rounded-xl border border-[var(--border)] bg-[var(--surface)]/70 hover:border-[var(--border-strong)] p-4 cursor-pointer transition-colors"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: `var(${domain.accentVar})` }}
                    />
                    <span className="font-serif-editorial text-[1.2rem] font-medium text-[var(--fg)]">
                      {course.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono-tabular text-[12.5px] text-[var(--muted)] shrink-0">
                    <span>{`${completed} / ${courseLessons.length} lessons`}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" strokeWidth={1.8} />
                  </div>
                </div>
                <div className="mt-3 h-1.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${pct}%`, backgroundColor: `var(${domain.accentVar})` }}
                  />
                </div>
                <div className="mt-1.5 text-[12.5px] text-[var(--muted)]">
                  {liveCount > 0
                    ? `${liveCount} live ${liveCount === 1 ? 'lesson' : 'lessons'} ready now · ${courseLessons.length - liveCount} coming soon`
                    : `${courseLessons.length} lessons in preview`}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Badges: earned & locked */}
      <section className="border-t border-[var(--border)] py-10 grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-4 sm:gap-8">
        <div>
          <h2 className="font-serif-editorial text-[1.35rem] font-medium text-[var(--fg)]">Badges</h2>
          <p className="text-[13.5px] text-[var(--muted)] mt-1 m-0 font-mono-tabular">
            {`${earnedBadges.length} of ${badges.length} earned`}
          </p>
        </div>
        <div className="space-y-6">
          {earnedBadges.length > 0 ? (
            <div>
              <div className="text-[12.5px] font-medium text-[var(--status-pass)] mb-2.5">Earned</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {earnedBadges.map((b) => (
                  <div
                    key={b.id}
                    className="rounded-xl border border-[var(--status-pass)]/35 bg-[var(--status-pass-soft)]/50 p-3.5 flex items-start gap-3"
                  >
                    <Award className="w-4 h-4 text-[var(--status-pass)] shrink-0 mt-0.5" strokeWidth={2.2} />
                    <div className="min-w-0">
                      <div className="text-[14px] font-medium text-[var(--fg)]">{b.title}</div>
                      <div className="text-[12.5px] text-[var(--muted)] mt-0.5">{b.subtitle}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div>
            <div className="text-[12.5px] font-medium text-[var(--muted)] mb-2.5">
              {earnedBadges.length > 0 ? 'Still to unlock' : 'Available badges'}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {lockedBadges.map((b) => (
                <div
                  key={b.id}
                  className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/45 p-3.5 flex items-start gap-3"
                >
                  <Lock className="w-3.5 h-3.5 text-[var(--muted)] shrink-0 mt-1" strokeWidth={2} />
                  <div className="min-w-0">
                    <div className="text-[14px] font-medium text-[var(--fg)]/80">{b.title}</div>
                    <div className="text-[12.5px] text-[var(--muted)] mt-0.5">{b.subtitle}</div>
                    <div className="font-mono-tabular text-[11.5px] text-[var(--muted)]/85 mt-1">{b.progressLabel}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Local learner profiles & backup */}
      <section className="border-t border-[var(--border)] py-10 grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-4 sm:gap-8">
        <div>
          <h2 className="font-serif-editorial text-[1.35rem] font-medium text-[var(--fg)]">Learners &amp; data</h2>
          <p className="text-[13.5px] text-[var(--muted)] mt-1 m-0">Saved on this device</p>
        </div>

        <div className="space-y-6">
          {/* Switch or rename learner */}
          <div>
            <div className="flex flex-wrap gap-2">
              {learnersList.map((learner) => {
                const isActive = learner.id === activeLearner.id;
                const lv = getLevelInfo(learner.xp ?? 0);
                return (
                  <div key={learner.id} className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        switchLearner(learner.id);
                        setRenameDraft(learner.name);
                        setRenaming(false);
                      }}
                      className={`learn-focus inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-full border text-[13.5px] cursor-pointer transition-colors ${
                        isActive
                          ? 'border-[var(--accent-active)] bg-[var(--accent-active-soft)] text-[var(--accent-active)] font-medium'
                          : 'border-[var(--border-strong)] text-[var(--fg)]/85 hover:bg-[var(--surface-subtle)]'
                      }`}
                    >
                      {isActive ? <Check className="w-3.5 h-3.5" strokeWidth={2.4} /> : null}
                      <span>{learner.name}</span>
                      <span className="font-mono-tabular text-[11.5px] opacity-75">{`Lv ${lv.level}`}</span>
                    </button>
                    {learnersList.length > 1 ? (
                      <button
                        type="button"
                        aria-label={`Remove ${learner.name}`}
                        onClick={() => removeLearner(learner.id)}
                        className="learn-focus p-2 rounded-full text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.9} />
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>

            <div className="mt-3">
              {renaming ? (
                <form onSubmit={handleRenameSubmit} className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={renameDraft}
                    onChange={(e) => setRenameDraft(e.target.value)}
                    aria-label="Learner name"
                    className="learn-focus min-h-[38px] px-3 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-[14px] text-[var(--fg)]"
                  />
                  <button
                    type="submit"
                    className="learn-focus min-h-[38px] px-3.5 rounded-lg bg-[var(--accent-active)] text-[var(--bg)] text-[13.5px] font-medium cursor-pointer"
                  >
                    Save name
                  </button>
                  <button
                    type="button"
                    onClick={() => setRenaming(false)}
                    className="learn-focus min-h-[38px] px-3 text-[13.5px] text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setRenameDraft(activeLearner.name);
                    setRenaming(true);
                  }}
                  className="learn-focus text-[13.5px] text-[var(--muted)] hover:text-[var(--fg)] underline underline-offset-4 cursor-pointer"
                >
                  {`Rename ${activeLearner.name}`}
                </button>
              )}
            </div>
          </div>

          {/* Add new learner */}
          <form onSubmit={handleAddLearner} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Add another learner on this device"
              className="learn-focus flex-1 min-w-[200px] min-h-[40px] px-3.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] text-[14px] text-[var(--fg)] placeholder:text-[var(--muted)]"
            />
            <button
              type="submit"
              className="learn-focus inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[13.5px] font-medium text-[var(--fg)] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
              Add learner
            </button>
          </form>

          {/* Export / Import / Print / Reset */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <button
              type="button"
              onClick={handleExport}
              className="learn-focus inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[13px] font-medium cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" strokeWidth={1.9} />
              Export backup
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="learn-focus inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[13px] font-medium cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" strokeWidth={1.9} />
              Import backup
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => window.print()}
              className="learn-focus inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[13px] font-medium cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" strokeWidth={1.9} />
              Print summary
            </button>

            {confirmReset ? (
              <span className="inline-flex items-center gap-2 ml-1">
                <button
                  type="button"
                  onClick={() => {
                    resetActiveLearner();
                    setConfirmReset(false);
                    setStatusNote('Reset progress for this learner.');
                  }}
                  className="learn-focus min-h-[38px] px-3.5 rounded-lg bg-[var(--status-fail)] text-white text-[13px] font-medium cursor-pointer"
                >
                  Confirm reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="learn-focus min-h-[38px] px-2 text-[13px] text-[var(--muted)] cursor-pointer"
                >
                  Cancel
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="learn-focus inline-flex items-center gap-1.5 min-h-[38px] px-3 text-[13px] text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.9} />
                Reset progress
              </button>
            )}
          </div>

          {statusNote ? (
            <p role="status" className="text-[13px] text-[var(--accent-active)] m-0">
              {statusNote}
            </p>
          ) : null}
        </div>
      </section>
    </main>
  );
}

import { Award, Sparkles } from 'lucide-react';
import { useProgress } from '../../lib/progressContext';

/**
 * Calm, non-jarring XP and level-up feedback toast.
 * Respects prefers-reduced-motion automatically via motion-safe utilities.
 */
export function XpToast() {
  const { xpToast, dismissXpToast } = useProgress();
  if (!xpToast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 pointer-events-auto"
    >
      <button
        type="button"
        onClick={dismissXpToast}
        className="learn-focus flex items-center gap-3 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 shadow-[0_10px_32px_rgba(0,0,0,0.2)] cursor-pointer text-left motion-safe:transition-all"
      >
        <span
          className="inline-flex items-center justify-center w-8 h-8 rounded-full shrink-0"
          style={{
            backgroundColor: xpToast.leveledUpTo ? 'var(--status-pass-soft)' : 'var(--accent-active-soft)',
            color: xpToast.leveledUpTo ? 'var(--status-pass)' : 'var(--accent-active)',
          }}
        >
          {xpToast.leveledUpTo ? (
            <Award className="w-4 h-4" strokeWidth={2.2} aria-hidden="true" />
          ) : (
            <Sparkles className="w-4 h-4" strokeWidth={2.2} aria-hidden="true" />
          )}
        </span>
        <div>
          <div className="font-mono-tabular text-[13.5px] font-semibold text-[var(--fg)]">
            {xpToast.leveledUpTo
              ? `Level ${xpToast.leveledUpTo} reached · +${xpToast.amount} XP`
              : `+${xpToast.amount} XP`}
          </div>
          <div className="text-[12.5px] text-[var(--muted)]">{xpToast.reason}</div>
        </div>
      </button>
    </div>
  );
}

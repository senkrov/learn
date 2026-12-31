import React, { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Eye, Layers } from 'lucide-react';
import { useProgress } from '../lib/progressContext';
import { XP_REWARDS } from '../lib/xp';
import type { Lesson } from '../types/curriculum';

export interface FocusStepMeta {
  id: string;
  title: string;
  awardsXp: boolean;
}

interface FocusModeContextValue {
  enabled: boolean;
  steps: FocusStepMeta[];
  activeIndex: number;
  activeStepId: string | null;
  registerStep: (step: FocusStepMeta) => () => void;
  setActiveIndex: (index: number) => void;
  goNext: () => void;
  goPrev: () => void;
  toggleMode: () => void;
}

const FocusModeContext = createContext<FocusModeContextValue | null>(null);

export function useFocusModeOptional(): FocusModeContextValue | null {
  return useContext(FocusModeContext);
}

/**
 * Registers a lesson block as a Focus Mode step while keeping it mounted
 * so the total step list stays stable even while inactive steps render null.
 */
export function useFocusStep(step: FocusStepMeta): { isHidden: boolean; inFocusMode: boolean } {
  const ctx = useFocusModeOptional();
  const registerStep = ctx?.registerStep;

  useLayoutEffect(() => {
    if (!registerStep) return;
    return registerStep(step);
  }, [registerStep, step.id, step.title, step.awardsXp]);

  if (!ctx || !ctx.enabled) {
    return { isHidden: false, inFocusMode: false };
  }
  const isActive = ctx.activeStepId === step.id || (ctx.activeStepId === null && ctx.steps.length === 0);
  return { isHidden: !isActive, inFocusMode: true };
}

interface FocusModeProviderProps {
  lesson: Lesson;
  children: React.ReactNode;
}

export const FocusModeProvider: React.FC<FocusModeProviderProps> = ({ lesson, children }) => {
  const { activeLearner, completeStep, setFocusMode } = useProgress();
  const enabled = activeLearner.focusMode ?? true;
  const [steps, setSteps] = useState<FocusStepMeta[]>([]);
  const [activeIndex, setActiveIndexRaw] = useState(0);
  const topAnchorRef = useRef<HTMLDivElement | null>(null);

  const registerStep = useCallback((step: FocusStepMeta) => {
    setSteps((prev) => {
      if (prev.some((s) => s.id === step.id)) return prev;
      return [...prev, step];
    });
    return () => {
      setSteps((prev) => prev.filter((s) => s.id !== step.id));
    };
  }, []);

  const clampedIndex = steps.length > 0 ? Math.min(activeIndex, steps.length - 1) : 0;
  const activeStep = steps[clampedIndex] ?? null;

  const scrollToStepTop = useCallback(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (topAnchorRef.current) {
      topAnchorRef.current.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'start' });
    } else {
      window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
    }
  }, []);

  const setActiveIndex = useCallback(
    (idx: number) => {
      setActiveIndexRaw(Math.max(0, Math.min(idx, Math.max(0, steps.length - 1))));
      scrollToStepTop();
    },
    [steps.length, scrollToStepTop]
  );

  const goNext = useCallback(() => {
    if (activeStep && activeStep.awardsXp && lesson.status === 'live') {
      completeStep(lesson, activeStep.id);
    }
    if (clampedIndex < steps.length - 1) {
      setActiveIndexRaw(clampedIndex + 1);
      scrollToStepTop();
    }
  }, [activeStep, clampedIndex, completeStep, lesson, scrollToStepTop, steps.length]);

  const goPrev = useCallback(() => {
    if (clampedIndex > 0) {
      setActiveIndexRaw(clampedIndex - 1);
      scrollToStepTop();
    }
  }, [clampedIndex, scrollToStepTop]);

  const toggleMode = useCallback(() => {
    setFocusMode(!enabled);
  }, [enabled, setFocusMode]);

  const value = useMemo<FocusModeContextValue>(
    () => ({
      enabled,
      steps,
      activeIndex: clampedIndex,
      activeStepId: activeStep?.id ?? null,
      registerStep,
      setActiveIndex,
      goNext,
      goPrev,
      toggleMode,
    }),
    [enabled, steps, clampedIndex, activeStep?.id, registerStep, setActiveIndex, goNext, goPrev, toggleMode]
  );

  return (
    <FocusModeContext.Provider value={value}>
      <div ref={topAnchorRef} className="scroll-mt-20" />
      <FocusModeHeader lesson={lesson} />
      {children}
      <FocusModeNav lesson={lesson} />
    </FocusModeContext.Provider>
  );
};

const FocusModeHeader: React.FC<{ lesson: Lesson }> = ({ lesson }) => {
  const ctx = useFocusModeOptional();
  if (!ctx) return null;

  const total = ctx.steps.length;
  const current = ctx.activeIndex + 1;
  const pct = total > 0 ? Math.round((current / total) * 100) : 0;

  return (
    <div className="mb-8 pb-4 border-b border-[var(--border)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[13px] text-[var(--muted)]">
          {ctx.enabled && total > 0 ? (
            <span className="font-mono-tabular font-medium text-[var(--fg)]">
              {`Step ${current} of ${total}`}
            </span>
          ) : (
            <span>Full lesson view</span>
          )}
          {lesson.status === 'placeholder' ? (
            <span className="text-[12px] text-[var(--muted)]">· Preview</span>
          ) : null}
        </div>

        <button
          type="button"
          onClick={ctx.toggleMode}
          className="learn-focus inline-flex items-center gap-1.5 min-h-[34px] px-3 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[12.5px] font-medium text-[var(--fg)]/85 cursor-pointer transition-colors"
        >
          {ctx.enabled ? (
            <>
              <Layers className="w-3.5 h-3.5 text-[var(--muted)]" strokeWidth={2} aria-hidden="true" />
              Show full page
            </>
          ) : (
            <>
              <Eye className="w-3.5 h-3.5 text-[var(--accent-active)]" strokeWidth={2} aria-hidden="true" />
              Focus mode (one step at a time)
            </>
          )}
        </button>
      </div>

      {ctx.enabled && total > 0 ? (
        <div className="mt-3 h-1.5 w-full rounded-full bg-[var(--surface-subtle)] overflow-hidden" aria-hidden="true">
          <div
            className="h-full rounded-full bg-[var(--accent-active)] motion-safe:transition-[width] motion-safe:duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
      ) : null}
    </div>
  );
};

const FocusModeNav: React.FC<{ lesson: Lesson }> = ({ lesson }) => {
  const ctx = useFocusModeOptional();
  const { activeLearner } = useProgress();
  if (!ctx || !ctx.enabled || ctx.steps.length === 0) return null;

  const isFirst = ctx.activeIndex === 0;
  const isLast = ctx.activeIndex >= ctx.steps.length - 1;
  const currentStep = ctx.steps[ctx.activeIndex];
  const nextStep = !isLast ? ctx.steps[ctx.activeIndex + 1] : null;

  const stepKey = currentStep ? `${lesson.id}:${currentStep.id}` : '';
  const alreadyAwarded = Boolean(stepKey && activeLearner.completedSteps?.[stepKey]);
  const willAwardXp = Boolean(
    lesson.status === 'live' && currentStep?.awardsXp && !alreadyAwarded
  );

  return (
    <div className="mt-10 pt-6 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4">
      {!isFirst ? (
        <button
          type="button"
          onClick={ctx.goPrev}
          className="learn-focus inline-flex items-center gap-1.5 min-h-[44px] px-3 text-[14px] font-medium text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer transition-colors"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={1.9} aria-hidden="true" />
          Back
        </button>
      ) : (
        <span />
      )}

      {!isLast ? (
        <button
          type="button"
          onClick={ctx.goNext}
          className="learn-focus group inline-flex items-center gap-2.5 min-h-[48px] px-5 rounded-full text-[15px] font-medium cursor-pointer transition-opacity hover:opacity-95"
          style={{ backgroundColor: 'var(--accent-active)', color: 'var(--bg)' }}
        >
          <span>{nextStep ? 'Next' : 'Continue'}</span>
          {willAwardXp ? (
            <span className="font-mono-tabular text-[12px] opacity-85">{`+${XP_REWARDS.step} XP`}</span>
          ) : null}
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" strokeWidth={2.2} aria-hidden="true" />
        </button>
      ) : (
        <button
          type="button"
          onClick={ctx.goNext}
          disabled={!willAwardXp}
          className={`learn-focus inline-flex items-center gap-2 min-h-[46px] px-5 rounded-full text-[14.5px] font-medium transition-colors ${
            willAwardXp
              ? 'cursor-pointer'
              : 'border border-[var(--status-pass)]/35 bg-[var(--status-pass-soft)] text-[var(--status-pass)] cursor-default'
          }`}
          style={willAwardXp ? { backgroundColor: 'var(--accent-active)', color: 'var(--bg)' } : undefined}
        >
          <Check className="w-4 h-4" strokeWidth={2.3} aria-hidden="true" />
          {willAwardXp
            ? `Complete final step · +${XP_REWARDS.step} XP`
            : lesson.status === 'live'
              ? 'All steps reviewed'
              : 'End of preview'}
        </button>
      )}
    </div>
  );
};

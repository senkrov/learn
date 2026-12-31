import React, { useId, useState } from 'react';
import { Check, CheckCircle2, ChevronDown, HelpCircle, RotateCcw, SlidersHorizontal, XCircle } from 'lucide-react';
import { useFocusStep } from './focusMode';
import { useProgress } from '../lib/progressContext';
import { clamp } from '../engine/spring';
import { fmt, isBoolParam, toneVar, type Tone } from './model';
import { useRuntime, useRuntimeOptional } from './runtime';
import { XP_REWARDS } from '../lib/xp';
import { useLessonStore, useParam } from './store';

/* -------------------------------------------------------------------------- */
/* Non-interactive editorial teaching blocks                                  */
/* -------------------------------------------------------------------------- */

export interface LessonObjectivesProps {
  items: string[];
  prerequisites?: string;
}

/** Clearly non-interactive learning-objectives summary at the start of a course lesson. */
export const LessonObjectives: React.FC<LessonObjectivesProps> = ({ items, prerequisites }) => {
  const { isHidden } = useFocusStep({ id: 'overview', title: 'What you will learn', awardsXp: false });
  if (isHidden) return null;
  return (
  <aside
    aria-label="Learning objectives"
    className="mt-7 mb-10 py-4 pl-5 pr-4 border-l-2 border-[var(--accent-active)] bg-[var(--surface-subtle)]/55 rounded-r-lg"
  >
    <div className="font-mono-tabular text-[11.5px] font-semibold tracking-[0.04em] text-[var(--accent-active)] mb-2">
      What you will learn
    </div>
    <ul className="space-y-1.5 text-[15px] leading-[1.6] text-[var(--fg)]/90">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2.5">
          <span
            aria-hidden="true"
            className="mt-[9px] w-1.5 h-1.5 rounded-full bg-[var(--accent-active)]/75 shrink-0"
          />
          <span>{item}</span>
        </li>
      ))}
    </ul>
    {prerequisites ? (
      <p className="mt-3 pt-2.5 border-t border-[var(--border)] text-[13.5px] text-[var(--muted)]">
        <strong className="font-medium text-[var(--fg)]/80">Prerequisites:</strong> {prerequisites}
      </p>
    ) : null}
  </aside>
  );
};

export interface SectionProps {
  title: string;
  id?: string;
  /** Hide the inline step checkpoint button (used by focus mode, which completes steps on Next). */
  hideCheckpoint?: boolean;
  children: React.ReactNode;
}

function slugifyStep(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'step'
  );
}

/** Major structured section inside a course lesson. */
export const Section: React.FC<SectionProps> = ({ title, id, hideCheckpoint, children }) => {
  const rt = useRuntimeOptional();
  const { activeLearner, completeStep } = useProgress();
  const stepId = id ?? slugifyStep(title);
  const { isHidden, inFocusMode } = useFocusStep({ id: stepId, title, awardsXp: true });
  const stepKey = rt ? `${rt.lesson.id}:${stepId}` : '';
  const isLiveLesson = Boolean(rt && rt.lesson.status === 'live');
  const done = Boolean(stepKey && activeLearner.completedSteps?.[stepKey]);

  if (isHidden) return null;

  return (
    <section id={id} className={inFocusMode ? 'mt-4' : 'mt-14 first:mt-8'}>
      <h2 className="font-serif-editorial text-[1.48rem] sm:text-[1.6rem] font-medium tracking-[-0.016em] leading-[1.2] text-[var(--fg)] mb-4">
        {title}
      </h2>
      {children}
      {isLiveLesson && rt && !hideCheckpoint && !inFocusMode ? (
        <div className="mt-6 pt-4 border-t border-[var(--border)]/70 flex items-center justify-between gap-3">
          {done ? (
            <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--status-pass)]">
              <CheckCircle2 className="w-4 h-4" strokeWidth={2.2} aria-hidden="true" />
              {`Step done · +${XP_REWARDS.step} XP`}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => completeStep(rt.lesson, stepId)}
              className="learn-focus inline-flex items-center gap-2 min-h-[38px] px-3.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface)] hover:border-[var(--accent-active)] text-[13px] font-medium text-[var(--fg)]/90 hover:text-[var(--accent-active)] cursor-pointer transition-colors"
            >
              <Check className="w-3.5 h-3.5" strokeWidth={2.2} aria-hidden="true" />
              {`Mark step done · +${XP_REWARDS.step} XP`}
            </button>
          )}
        </div>
      ) : null}
    </section>
  );
};

export interface KeyIdeaProps {
  title?: string;
  tone?: Tone;
  children: React.ReactNode;
}

/** Non-interactive first-principles definition, law, or takeaway callout. */
export const KeyIdea: React.FC<KeyIdeaProps> = ({ title = 'Key idea', tone = 'accent', children }) => {
  const color = toneVar(tone);
  return (
    <div
      className="my-6 py-4 pl-5 pr-4 border-l-2 rounded-r-lg"
      style={{
        borderLeftColor: color,
        backgroundColor: `color-mix(in srgb, ${color} 7%, transparent)`,
      }}
    >
      <div className="font-mono-tabular text-[11.5px] font-semibold tracking-[0.03em] mb-1.5" style={{ color }}>
        {title}
      </div>
      <div className="[&_p:last-child]:mb-0 [&_p]:text-[15.5px] [&_p]:leading-[1.68]">{children}</div>
    </div>
  );
};

export interface WorkedExampleProps {
  title: string;
  problem: string;
  children: React.ReactNode;
}

/** Collapsible extra-detail block ("Show more") to keep pages calm. */
export const CollapsibleDetail: React.FC<{ label?: string; defaultOpen?: boolean; children: React.ReactNode }> = ({
  label = 'Show more',
  defaultOpen = false,
  children,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="my-4">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="learn-focus inline-flex items-center gap-1.5 min-h-[36px] text-[13.5px] font-medium text-[var(--accent-active)] hover:underline underline-offset-4 cursor-pointer"
      >
        <ChevronDown
          className={`w-4 h-4 motion-safe:transition-transform ${open ? 'rotate-180' : ''}`}
          strokeWidth={2}
          aria-hidden="true"
        />
        {open ? 'Show less' : label}
      </button>
      {open ? <div className="mt-3 space-y-3 [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p:last-child]:mb-0">{children}</div> : null}
    </div>
  );
};

/** Structured, non-interactive step-by-step worked example (extra detail collapses behind Show more). */
export const WorkedExample: React.FC<WorkedExampleProps> = ({ title, problem, children }) => {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="my-7 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/40 p-5 sm:p-6">
      <div className="font-mono-tabular text-[11.5px] font-semibold tracking-[0.04em] text-[var(--muted)] mb-1">
        Worked example
      </div>
      <h3 className="font-serif-editorial text-[1.2rem] font-medium text-[var(--fg)] mb-2">{title}</h3>
      <p className="text-[15.5px] leading-[1.65] text-[var(--fg)]/92 mb-3">
        {problem}
      </p>
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((v) => !v)}
        className="learn-focus inline-flex items-center gap-1.5 min-h-[36px] text-[13.5px] font-medium text-[var(--accent-active)] hover:underline underline-offset-4 cursor-pointer"
      >
        <ChevronDown
          className={`w-4 h-4 motion-safe:transition-transform ${expanded ? 'rotate-180' : ''}`}
          strokeWidth={2}
          aria-hidden="true"
        />
        {expanded ? 'Hide step-by-step walkthrough' : 'Show more — step-by-step walkthrough'}
      </button>
      {expanded ? (
        <div className="mt-4 pt-4 border-t border-[var(--border)] space-y-3 [&_p]:text-[15px] [&_p]:leading-[1.65] [&_p:last-child]:mb-0">
          {children}
        </div>
      ) : null}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Interactive workbench frame & accessible tactile controls                  */
/* -------------------------------------------------------------------------- */

export interface InteractiveLabProps {
  title: string;
  hint: string;
  children: React.ReactNode;
}

/**
 * Framed interactive lab surface that clearly separates hands-on experiments
 * from static reading prose, with an unmistakable interactive cue and inline hint.
 */
export const InteractiveLab: React.FC<InteractiveLabProps> = ({ title, hint, children }) => (
  <div className="my-7 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] shadow-[0_2px_18px_rgba(0,0,0,0.04)] overflow-hidden">
    <div className="px-4 sm:px-5 py-3 border-b border-[var(--border)] bg-[var(--surface-subtle)]/65 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-2 min-w-0">
        <span
          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-mono-tabular font-semibold shrink-0"
          style={{
            color: 'var(--accent-active)',
            backgroundColor: 'var(--accent-active-soft)',
          }}
        >
          <SlidersHorizontal className="w-3 h-3" strokeWidth={2.2} aria-hidden="true" />
          Interactive
        </span>
        <span className="font-serif-editorial text-[15.5px] font-medium text-[var(--fg)] truncate">{title}</span>
      </div>
      <span className="text-[12.5px] text-[var(--muted)]">{hint}</span>
    </div>
    <div className="p-4 sm:p-5">{children}</div>
  </div>
);

export interface ControlSliderProps {
  /** Numeric param key in the lesson model. */
  p: string;
  label?: string;
  tone?: Tone;
  showReset?: boolean;
}

/**
 * Tactile, accessible slider bound to a lesson model param.
 * Uses a custom high-contrast track + draggable thumb + keyboard support so
 * learners immediately see what can be adjusted.
 */
export const ControlSlider: React.FC<ControlSliderProps> = ({ p, label, tone, showReset = false }) => {
  const store = useLessonStore();
  const def = store.model.params[p];
  const value = useParam<number>(p);
  const inputId = useId();
  if (!def || isBoolParam(def)) throw new Error(`<ControlSlider p="${p}"> needs a numeric param.`);

  const color = toneVar(tone ?? def.tone ?? 'accent');
  const pct = clamp(((value - def.min) / Math.max(1e-6, def.max - def.min)) * 100, 0, 100);
  const formatted = fmt(value, {
    d: def.decimals ?? 0,
    prefix: def.prefix,
    suffix: def.suffix,
  });
  const isModified = Math.abs(value - def.initial) > 1e-6;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={inputId} className="text-[13px] font-medium text-[var(--fg)]/90 select-none">
          {label ?? def.label}
        </label>
        <div className="flex items-center gap-2">
          <span className="font-mono-tabular text-[13px] font-semibold tabular-nums" style={{ color }}>
            {formatted}
          </span>
          {showReset && isModified ? (
            <button
              type="button"
              onClick={() => store.setParam(p, def.initial)}
              aria-label={`Reset ${label ?? def.label}`}
              title="Reset to default"
              className="learn-focus inline-flex items-center justify-center w-6 h-6 rounded-md border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--fg)] hover:border-[var(--fg)]/35 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3 h-3" strokeWidth={2} />
            </button>
          ) : null}
        </div>
      </div>

      <div className="relative h-8 flex items-center select-none">
        <div className="w-full h-2 rounded-full bg-[var(--surface-subtle)] border border-[var(--border)] overflow-hidden">
          <div
            className="h-full rounded-full"
            style={{
              width: `${pct}%`,
              backgroundColor: color,
              opacity: 0.78,
            }}
          />
        </div>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-[var(--surface)] border-2 shadow-sm transition-transform"
          style={{
            left: `${pct}%`,
            borderColor: color,
          }}
        />
        <input
          id={inputId}
          type="range"
          min={def.min}
          max={def.max}
          step={def.step}
          value={value}
          onChange={(e) => store.setParam(p, Number(e.target.value))}
          aria-valuetext={formatted}
          className="learn-focus absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
        />
      </div>

      <div className="flex justify-between font-mono-tabular text-[11px] text-[var(--muted)]">
        <span>{fmt(def.min, { d: def.decimals ?? 0, prefix: def.prefix, suffix: def.suffix })}</span>
        <span>{fmt(def.max, { d: def.decimals ?? 0, prefix: def.prefix, suffix: def.suffix })}</span>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Practice & Check Questions (Khan-inspired mastery checks)                  */
/* -------------------------------------------------------------------------- */

export interface CheckQuestionProps {
  /** Checkpoint id matching `curriculum.ts`. */
  id: string;
  question: string;
  choices: string[];
  correctIndex: number;
  explanation: string;
  /** Optional per-wrong-choice feedback, indexed by choice index. */
  wrongHints?: Record<number, string>;
}

/** Multiple-choice conceptual check with unmistakable selectable options and instant feedback. */
export const CheckQuestion: React.FC<CheckQuestionProps> = ({
  id,
  question,
  choices,
  correctIndex,
  explanation,
  wrongHints,
}) => {
  const rt = useRuntime();
  const { activeLearner, submitCheckpoint } = useProgress();
  const alreadyPassed = Boolean(activeLearner.checkpointAnswers[id]?.passed);
  const [selected, setSelected] = useState<number | null>(alreadyPassed ? correctIndex : null);
  const [submitted, setSubmitted] = useState<boolean>(alreadyPassed);
  const groupName = useId();

  const isCorrect = submitted && selected === correctIndex;

  const handleCheck = () => {
    if (selected === null) return;
    const passed = selected === correctIndex;
    setSubmitted(true);
    submitCheckpoint(rt.lesson, id, passed);
  };

  return (
    <div className="my-6 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-5">
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="font-mono-tabular text-[11.5px] font-semibold text-[var(--accent-active)]">
          Concept check
        </span>
        {isCorrect ? (
          <span className="inline-flex items-center gap-1 font-mono-tabular text-[11.5px] font-semibold text-[var(--status-pass)]">
            <Check className="w-3.5 h-3.5" strokeWidth={2.4} />
            Completed
          </span>
        ) : null}
      </div>

      <p className="text-[16px] font-medium leading-[1.55] text-[var(--fg)] mb-4">{question}</p>

      <div role="radiogroup" aria-label={question} className="space-y-2.5">
        {choices.map((choice, idx) => {
          const isPicked = selected === idx;
          const showCorrect = submitted && idx === correctIndex;
          const showWrong = submitted && isPicked && idx !== correctIndex;

          let borderClass = 'border-[var(--border-strong)] hover:border-[var(--accent-active)]/60 hover:bg-[var(--surface-subtle)]/70';
          if (showCorrect) borderClass = 'border-[var(--status-pass)] bg-[var(--status-pass-soft)]';
          else if (showWrong) borderClass = 'border-[var(--status-warn)] bg-[var(--status-warn-soft)]';
          else if (isPicked) borderClass = 'border-[var(--accent-active)] bg-[var(--accent-active-soft)]';

          return (
            <label
              key={choice}
              className={`learn-focus flex items-start gap-3 p-3.5 rounded-lg border transition-all cursor-pointer ${borderClass}`}
            >
              <input
                type="radio"
                name={groupName}
                checked={isPicked}
                onChange={() => {
                  setSelected(idx);
                  if (submitted && selected !== correctIndex) setSubmitted(false);
                }}
                className="mt-1 accent-[var(--accent-active)] cursor-pointer shrink-0"
              />
              <span className="text-[15px] leading-[1.5] text-[var(--fg)]/92">{choice}</span>
            </label>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleCheck}
          disabled={selected === null}
          className="learn-focus inline-flex items-center justify-center min-h-[42px] px-4 rounded-lg text-[14px] font-semibold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          style={{
            backgroundColor: 'var(--accent-active)',
            color: 'var(--bg)',
          }}
        >
          {submitted && !isCorrect ? 'Try again' : 'Check answer'}
        </button>
      </div>

      {submitted ? (
        <div
          className={`mt-4 p-3.5 rounded-lg border-l-2 ${
            isCorrect
              ? 'border-[var(--status-pass)] bg-[var(--status-pass-soft)]'
              : 'border-[var(--status-warn)] bg-[var(--status-warn-soft)]'
          }`}
          role="status"
          aria-live="polite"
        >
          <div
            className={`flex items-center gap-1.5 font-mono-tabular text-[12.5px] font-semibold mb-1 ${
              isCorrect ? 'text-[var(--status-pass)]' : 'text-[var(--status-warn)]'
            }`}
          >
            {isCorrect ? (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={2} />
                <span>Correct</span>
              </>
            ) : (
              <>
                <XCircle className="w-4 h-4 shrink-0" strokeWidth={2} />
                <span>Not quite — check the sign or definition and try again</span>
              </>
            )}
          </div>
          <p className="text-[14.5px] leading-[1.6] text-[var(--fg)]/90">
            {isCorrect
              ? explanation
              : (selected !== null && wrongHints?.[selected]) || 'Re-read the relationship between velocity and acceleration, or test it in the lab above.'}
          </p>
        </div>
      ) : null}
    </div>
  );
};

export interface NumericCheckProps {
  /** Checkpoint id matching `curriculum.ts`. */
  id: string;
  question: string;
  answer: number;
  tolerance?: number;
  unit?: string;
  hint?: string;
  explanation: string;
}

/** Quantitative practice question with optional hint toggle and worked explanation. */
export const NumericCheck: React.FC<NumericCheckProps> = ({
  id,
  question,
  answer,
  tolerance = 0.05,
  unit = '',
  hint,
  explanation,
}) => {
  const rt = useRuntime();
  const { activeLearner, submitCheckpoint } = useProgress();
  const alreadyPassed = Boolean(activeLearner.checkpointAnswers[id]?.passed);
  const [raw, setRaw] = useState<string>(alreadyPassed ? String(answer) : '');
  const [status, setStatus] = useState<'idle' | 'pass' | 'fail'>(alreadyPassed ? 'pass' : 'idle');
  const [showHint, setShowHint] = useState(false);
  const inputId = useId();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(raw.replace(/,/g, '').trim());
    if (!Number.isFinite(parsed)) return;
    const passed = Math.abs(parsed - answer) <= tolerance;
    setStatus(passed ? 'pass' : 'fail');
    submitCheckpoint(rt.lesson, id, passed);
  };

  return (
    <div className="my-6 rounded-xl border border-[var(--border-strong)] bg-[var(--surface)] p-5">
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="font-mono-tabular text-[11.5px] font-semibold text-[var(--accent-active)]">
          Practice calculation
        </span>
        {status === 'pass' ? (
          <span className="inline-flex items-center gap-1 font-mono-tabular text-[11.5px] font-semibold text-[var(--status-pass)]">
            <Check className="w-3.5 h-3.5" strokeWidth={2.4} />
            Completed
          </span>
        ) : null}
      </div>

      <label htmlFor={inputId} className="block text-[16px] font-medium leading-[1.55] text-[var(--fg)] mb-4">
        {question}
      </label>

      <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-3 py-1.5 focus-within:border-[var(--accent-active)]">
          <input
            id={inputId}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            placeholder="Enter number"
            value={raw}
            onChange={(e) => {
              setRaw(e.target.value);
              if (status === 'fail') setStatus('idle');
            }}
            className="w-28 bg-transparent font-mono-tabular text-[15px] text-[var(--fg)] outline-none tabular-nums"
          />
          {unit ? <span className="font-mono-tabular text-[13.5px] text-[var(--muted)]">{unit}</span> : null}
        </div>

        <button
          type="submit"
          disabled={raw.trim() === ''}
          className="learn-focus inline-flex items-center justify-center min-h-[42px] px-4 rounded-lg text-[14px] font-semibold transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          style={{
            backgroundColor: 'var(--accent-active)',
            color: 'var(--bg)',
          }}
        >
          Check answer
        </button>

        {hint ? (
          <button
            type="button"
            onClick={() => setShowHint((v) => !v)}
            className="learn-focus inline-flex items-center gap-1.5 min-h-[42px] px-3 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)]/60 text-[13.5px] font-medium text-[var(--fg)]/85 hover:bg-[var(--surface-subtle)] cursor-pointer transition-colors"
          >
            <HelpCircle className="w-4 h-4 text-[var(--muted)]" strokeWidth={1.9} />
            <span>{showHint ? 'Hide hint' : 'Show hint'}</span>
          </button>
        ) : null}
      </form>

      {showHint && hint ? (
        <p className="mt-3 text-[14px] leading-[1.6] text-[var(--muted)] pl-3 border-l-2 border-[var(--border-strong)]">
          {hint}
        </p>
      ) : null}

      {status !== 'idle' ? (
        <div
          className={`mt-4 p-3.5 rounded-lg border-l-2 ${
            status === 'pass'
              ? 'border-[var(--status-pass)] bg-[var(--status-pass-soft)]'
              : 'border-[var(--status-warn)] bg-[var(--status-warn-soft)]'
          }`}
          role="status"
          aria-live="polite"
        >
          <div
            className={`flex items-center gap-1.5 font-mono-tabular text-[12.5px] font-semibold mb-1 ${
              status === 'pass' ? 'text-[var(--status-pass)]' : 'text-[var(--status-warn)]'
            }`}
          >
            {status === 'pass' ? (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={2} />
                <span>{`Correct · ${answer}${unit ? ` ${unit}` : ''}`}</span>
              </>
            ) : (
              <>
                <XCircle className="w-4 h-4 shrink-0" strokeWidth={2} />
                <span>Not quite — check the units and the ½ factor, then try again</span>
              </>
            )}
          </div>
          <p className="text-[14.5px] leading-[1.6] text-[var(--fg)]/90">
            {status === 'pass' ? explanation : 'Try plugging v₀, a, and t into x(t) = v₀t + ½at² (or compute the area under the velocity-time line).'}
          </p>
        </div>
      ) : null}
    </div>
  );
};

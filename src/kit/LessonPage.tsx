import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { MDXComponents, MDXContent } from 'mdx/types';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useProgress } from '../lib/progressContext';
import type { DomainMeta, Lesson } from '../types/curriculum';
import { RuntimeProvider, useRuntime, type RuntimeContextValue } from './runtime';
import { fmt, toneVar, type LessonModel, type ParamDef, type Tone } from './model';
import { Predict, type PredictProps } from './pedagogy';
import {
  CheckQuestion,
  ControlSlider,
  InteractiveLab,
  KeyIdea,
  LessonObjectives,
  NumericCheck,
  Section,
  WorkedExample,
} from './course';
import { LessonStoreContext, createLessonStore, useEstimate } from './store';
import { FocusModeProvider } from './focusMode';
import { Explain, GameWorld, RealLife, Simpler, Standard, Visual } from './explain';
import { Animated } from './animated';

/* ------------------------------------------------------------------------ */
/* Five fixed slots: Situation → Guess → See it → Rule of thumb → Try it      */
/* ------------------------------------------------------------------------ */

const Step: React.FC<{ title?: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="mt-12 first:mt-8">
    {title ? (
      <h2 className="font-serif-editorial text-[1.25rem] font-medium text-[var(--fg)] mb-3">{title}</h2>
    ) : null}
    {children}
  </section>
);

/** A real moment from everyday life. No heading: the lesson title is the question. */
export const Situation: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Step>
    <div className="[&_p]:text-[17.5px] [&_p]:leading-[1.7]">{children}</div>
  </Step>
);

/** One-tap blind guess. Wraps `Predict` so the estimate is still calibrated + enrolls review. */
export const Guess: React.FC<PredictProps & { question: string }> = ({ question, ...props }) => (
  <Step title="Your guess">
    <p className="text-[16.5px] leading-[1.7] text-[var(--fg)]/90 mb-1">{question}</p>
    <Predict {...props} />
  </Step>
);

/** One picture with (at most) one control. The explanation appears once the guess is locked in, so it never spoils it. */
export const SeeIt: React.FC<{ figure: React.ReactNode; children: React.ReactNode }> = ({ figure, children }) => {
  const rt = useRuntime();
  const { activeLearner } = useProgress();
  const guessId = rt.lesson.checkpoints.find((c) => c.kind === 'predict')?.id ?? '';
  const estimate = useEstimate(guessId);
  const guessed = estimate !== undefined || Boolean(activeLearner.checkpointAnswers[guessId]?.passed);
  return (
    <Step title="See it">
      <div className="relative h-[300px] sm:h-[360px] my-4">{figure}</div>
      {guessed ? (
        <div>{children}</div>
      ) : (
        <p className="text-[15px] leading-[1.6] text-[var(--muted)]">The rest of the picture appears after your guess.</p>
      )}
    </Step>
  );
};

/** The one sentence to remember. */
export const Rule: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Step title="Rule of thumb">
    <div className="pl-4 border-l-2 border-[var(--accent-active)] font-serif-editorial [&_p]:font-serif-editorial [&_p]:text-[1.3rem] [&_p]:leading-[1.5] [&_p]:text-[var(--fg)] [&_p]:mb-2">
      {children}
    </div>
  </Step>
);

export interface TryInput {
  id: string;
  label: string;
  initial: number;
  min: number;
  max: number;
  prefix?: string;
  suffix?: string;
}

export interface TryResult {
  /** The one big answer, already formatted (e.g. "8%"). */
  answer: string;
  /** What the answer means, in one plain sentence. */
  meaning: string;
  /** Optional follow-up sentence (e.g. what a second test would do). */
  next?: string;
  tone?: Tone;
}

export interface TryItProps {
  /** Checkpoint id; passes the first time the learner enters their own numbers. */
  id: string;
  inputs: TryInput[];
  result: (values: Record<string, number>) => TryResult;
}

/** Personal calculator: the learner's own numbers in, one big answer out. */
export const TryIt: React.FC<TryItProps> = ({ id, inputs, result }) => {
  const rt = useRuntime();
  const { activeLearner, submitCheckpoint } = useProgress();
  const [raw, setRaw] = useState<Record<string, string>>(() =>
    Object.fromEntries(inputs.map((i) => [i.id, String(i.initial)]))
  );
  const touched = useRef(false);

  const parsed = inputs.map((i) => {
    const v = Number(raw[i.id].replace(/[,\s%$]/g, ''));
    const ok = raw[i.id].trim() !== '' && Number.isFinite(v) && v >= i.min && v <= i.max;
    return { input: i, value: v, ok };
  });
  const allOk = parsed.every((p) => p.ok);
  const values = Object.fromEntries(parsed.map((p) => [p.input.id, p.value]));
  const out = allOk ? result(values) : null;

  const passed = Boolean(activeLearner.checkpointAnswers[id]?.passed);
  useEffect(() => {
    if (touched.current && allOk && !passed) submitCheckpoint(rt.lesson, id, true);
  }, [raw, allOk, passed, submitCheckpoint, rt.lesson, id]);

  return (
    <Step title="Try it with your numbers">
      <div className="flex flex-col gap-4">
        {parsed.map(({ input: i, ok }) => {
          const inputId = `try-${id}-${i.id}`;
          return (
            <div key={i.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <label htmlFor={inputId} className="text-[16px] text-[var(--fg)]/90">
                {i.label}
              </label>
              <span
                className={`ml-auto inline-flex items-baseline gap-1.5 border-b-[1.5px] font-mono-tabular text-[17px] ${
                  ok ? 'border-[var(--accent-active)]' : 'border-[var(--status-warn)]'
                }`}
              >
                {i.prefix ? <span className="text-[var(--muted)] text-[15px]">{i.prefix}</span> : null}
                <input
                  id={inputId}
                  inputMode="decimal"
                  autoComplete="off"
                  value={raw[i.id]}
                  aria-invalid={!ok}
                  onChange={(e) => {
                    touched.current = true;
                    setRaw((r) => ({ ...r, [i.id]: e.target.value }));
                  }}
                  className="learn-focus w-[6.5rem] bg-transparent py-1.5 text-right text-[var(--fg)] outline-none tabular-nums"
                />
                {i.suffix ? <span className="text-[var(--muted)] text-[15px]">{i.suffix}</span> : null}
              </span>
              {!ok ? (
                <span className="basis-full text-right text-[12.5px] text-[var(--status-warn)]">
                  {`Between ${fmt(i.min)} and ${fmt(i.max)}`}
                </span>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="mt-7 min-h-[7.5rem]" aria-live="polite">
        {out ? (
          <>
            <div
              className="font-serif-editorial text-[2.6rem] leading-none font-medium tabular-nums"
              style={{ color: toneVar(out.tone ?? 'accent') }}
            >
              {out.answer}
            </div>
            <p className="mt-2 text-[16px] leading-[1.6] text-[var(--fg)]/90">{out.meaning}</p>
            {out.next ? <p className="mt-1 text-[15px] leading-[1.6] text-[var(--muted)]">{out.next}</p> : null}
          </>
        ) : null}
      </div>
    </Step>
  );
};

/* ------------------------------------------------------------------------ */
/* Runtime                                                                   */
/* ------------------------------------------------------------------------ */

const lessonProse = {
  p: (props: React.HTMLAttributes<HTMLParagraphElement>) => (
    <p className="text-[16.5px] leading-[1.72] text-[var(--fg)]/90 mb-4" {...props} />
  ),
};

export const lessonComponents: MDXComponents = {
  Situation,
  Guess,
  SeeIt,
  Rule,
  TryIt,
  LessonObjectives,
  Section,
  KeyIdea,
  WorkedExample,
  InteractiveLab,
  ControlSlider,
  CheckQuestion,
  NumericCheck,
  Explain,
  Standard,
  Simpler,
  GameWorld,
  RealLife,
  Visual,
  Animated,
  ...lessonProse,
};

export interface LessonPageProps {
  lesson: Lesson;
  domain: DomainMeta;
  nextLesson?: Lesson;
  labId: string;
  model: LessonModel<Record<string, ParamDef>, unknown>;
  Content: MDXContent;
  components: MDXComponents;
  onBack: () => void;
  onSelectLesson: (slug: string) => void;
}

/** Single calm column, figure inline. Built for a two-minute read on a phone. */
export function LessonPage({
  lesson,
  domain,
  nextLesson,
  labId,
  model,
  Content,
  components,
  onBack,
  onSelectLesson,
}: LessonPageProps) {
  const store = useMemo(() => createLessonStore(model), [model]);
  const { markLessonVisited } = useProgress();

  useEffect(() => {
    markLessonVisited(lesson.id);
  }, [lesson.id, markLessonVisited]);

  const runtime = useMemo<RuntimeContextValue>(
    () => ({ lesson, labId, model }),
    [lesson, labId, model]
  );
  const allComponents = useMemo(() => ({ ...components, ...lessonComponents }), [components]);

  return (
    <LessonStoreContext.Provider value={store}>
      <RuntimeProvider value={runtime}>
        <div
          className="flex-1 bg-[var(--bg)] text-[var(--fg)]"
          style={{
            ['--accent-active' as string]: `var(${domain.accentVar})`,
            ['--accent-active-soft' as string]: `var(${domain.accentSoftVar})`,
          }}
        >
          <main className="max-w-[680px] mx-auto px-5 sm:px-6 pt-12 sm:pt-20 pb-24">
            <div className="text-[14px] text-[var(--muted)]">
              <button
                type="button"
                onClick={onBack}
                className="learn-focus font-medium text-[var(--accent-active)] hover:underline underline-offset-4 cursor-pointer"
              >
                {lesson.courseTitle}
              </button>
              <span className="mx-2" aria-hidden="true">·</span>
              <span>{`Lesson ${lesson.number}`}</span>
            </div>
            <h1 className="mt-4 mb-10 sm:mb-12 font-serif-editorial text-[2.7rem] sm:text-[3.6rem] font-medium tracking-[-0.03em] leading-[1.04]">
              {lesson.title}
            </h1>

            <FocusModeProvider lesson={lesson}>
              <Content components={allComponents} />
            </FocusModeProvider>

            <footer className="mt-16 pt-6 border-t border-[var(--border)] space-y-2">
              {[nextLesson ? { label: 'Up next', l: nextLesson } : null]
                .filter((x): x is { label: string; l: Lesson } => Boolean(x))
                .map(({ label, l }) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => onSelectLesson(l.slug)}
                    className="learn-focus group w-full text-left py-3 flex items-center justify-between gap-4 min-h-[48px] cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-[12.5px] text-[var(--muted)]">{label}</div>
                      <div className="font-serif-editorial text-[1.2rem] font-medium group-hover:text-[var(--accent-active)] transition-colors truncate">
                        {l.title}
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[var(--muted)] group-hover:text-[var(--fg)] shrink-0" strokeWidth={1.8} />
                  </button>
                ))}
              <button
                type="button"
                onClick={onBack}
                className="learn-focus inline-flex items-center gap-2 min-h-[44px] text-[13px] text-[var(--muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.8} />
                <span>{`Back to ${lesson.courseTitle} course`}</span>
              </button>
            </footer>
          </main>
        </div>
      </RuntimeProvider>
    </LessonStoreContext.Provider>
  );
}

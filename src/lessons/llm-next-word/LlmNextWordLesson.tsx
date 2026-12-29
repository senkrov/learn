import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DomainMeta, Lesson } from '../../types/curriculum';
import { useProgress } from '../../lib/progressContext';
import {
  CalibrationLabShell,
  EquationCard,
  LiveCanvasStage,
  LiveTerm,
  ScrubNumber,
  useScrollChoreography,
} from '../../engine';
import {
  MISSION_MAX_HALLUCINATION_PCT,
  MISSION_MIN_VERIFIED_PCT,
  computeGroundingMission,
} from './softmaxMath';
import {
  LlmNextWordSimulation,
  type LlmUiSnapshot,
} from './simulation';

export interface LlmNextWordLessonProps {
  lesson: Lesson;
  domain: DomainMeta;
  nextLesson?: Lesson;
  onBack: () => void;
  onSelectLesson: (slug: string) => void;
}

export const LlmNextWordLesson: React.FC<LlmNextWordLessonProps> = ({
  lesson,
  domain,
  nextLesson,
  onBack,
  onSelectLesson,
}) => {
  const { activeLearner, markLessonVisited, setLessonStep, submitCheckpoint } = useProgress();
  const narrativeRef = useRef<HTMLElement | null>(null);

  const alreadyPredicted = Boolean(activeLearner.checkpointAnswers['ai-predict']?.passed);
  const alreadyMission = Boolean(activeLearner.checkpointAnswers['ai-mission']?.passed);

  const [progress, setProgress] = useState(0);
  const [activeStage, setActiveStage] = useState(0);
  const [activeTerm, setActiveTerm] = useState<string | null>(null);

  const [ui, setUi] = useState<LlmUiSnapshot>(() => ({
    gutTopProbPct: 52,
    hasPredicted: alreadyPredicted,
    scenarioId: 'altitude',
    temperature: 1.0,
    topProbPct: 81.1,
    runnerUpProbPct: 11.0,
    lastSampledToken: 'below',
    missionGroundingPct: 0,
    missionTemperature: 1.15,
    missionSolved: alreadyMission,
    missionMetrics: computeGroundingMission(0, 1.15),
  }));

  const submitRef = useRef(submitCheckpoint);
  submitRef.current = submitCheckpoint;

  const simRef = useRef<LlmNextWordSimulation | null>(null);
  if (!simRef.current) {
    const sim = new LlmNextWordSimulation(
      (snap) => setUi(snap),
      (kind) => {
        const cpId = kind === 'predict' ? 'ai-predict' : 'ai-mission';
        submitRef.current(lesson, cpId, true);
      }
    );
    if (alreadyPredicted) sim.hasPredicted = true;
    if (alreadyMission) sim.missionSolved = true;
    simRef.current = sim;
  }

  useEffect(() => {
    markLessonVisited(lesson.id);
  }, [lesson.id, markLessonVisited]);

  useEffect(() => {
    setLessonStep(lesson.id, activeStage, lesson.steps.length);
    simRef.current?.setActiveStage(activeStage);
  }, [lesson.id, activeStage, lesson.steps.length, setLessonStep]);

  useScrollChoreography(narrativeRef, 3, (st) => {
    setProgress(st.progress);
    setActiveStage(st.activeAct);
    simRef.current?.setActiveStage(st.activeAct);
  });

  const handleHoverTerm = useCallback((id: string | null) => {
    setActiveTerm(id);
    simRef.current?.setActiveTerm(id);
  }, []);

  const interactions = useMemo(
    () => ({
      onPointerDown: (pt: Parameters<LlmNextWordSimulation['onPointerDown']>[0]) =>
        simRef.current?.onPointerDown(pt),
      onPointerMove: (pt: Parameters<LlmNextWordSimulation['onPointerMove']>[0]) =>
        simRef.current?.onPointerMove(pt),
      onPointerUp: () => simRef.current?.onPointerUp(),
      onPointerHover: (pt: Parameters<LlmNextWordSimulation['onPointerHover']>[0]) =>
        simRef.current?.onPointerHover(pt) ?? 'default',
    }),
    []
  );

  const renderFrame = useCallback(
    (frame: Parameters<LlmNextWordSimulation['renderFrame']>[0]) => {
      simRef.current?.renderFrame(frame);
    },
    []
  );

  const predictEarned = ui.hasPredicted || alreadyPredicted;
  const missionEarned = ui.missionSolved || alreadyMission;
  const m = ui.missionMetrics;

  const beatCls = (idx: number) =>
    `transition-opacity duration-300 ${
      activeStage === idx ? 'opacity-100' : 'lg:opacity-60 opacity-100'
    }`;

  return (
    <CalibrationLabShell
      lesson={lesson}
      domain={domain}
      nextLesson={nextLesson}
      progress={progress}
      predictEarned={predictEarned}
      missionEarned={missionEarned}
      onBack={onBack}
      onSelectLesson={onSelectLesson}
      narrativeRef={narrativeRef}
      canvasSlot={
        <LiveCanvasStage
          renderFrame={renderFrame}
          interactions={interactions}
          accentVar={domain.accentVar}
          ariaLabel="Transformer context attention, Softmax temperature distribution, and source grounding simulation"
        />
      }
    >
      {/* Beat 1 */}
      <section data-waypoint="0" className="min-h-[52dvh] lg:min-h-[68dvh] pb-14 lg:pb-20">
        <div className={beatCls(0)}>
          <h2 className="font-serif-editorial text-[1.48rem] font-medium tracking-[-0.015em] text-[var(--fg)] mb-3.5">
            How Word Scores Become Choices
          </h2>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/90 mb-4">
            Given the prefix <em>“At high altitude, water boils ___”</em>, a neural
            network assigns a raw evidence score (logit) to every token in its vocabulary:
            <strong> “below”</strong> scores <strong>4.0</strong>, runner-up{' '}
            <strong>“slightly”</strong> scores <strong>2.0</strong>, and three weaker
            candidates score 1.0, 0.5, and 0.0.
          </p>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/88 mb-4">
            Although 4.0 is twice 2.0—and represents 53% of the raw point sum (4.0 of
            7.5)—language models do not convert scores into probabilities by simple
            division.
          </p>

          {!predictEarned ? (
            <p className="text-[14px] leading-[1.65] text-[var(--muted)]">
              Commit an initial selection share for “below” at Temperature 1.0 (or{' '}
              <button
                type="button"
                onClick={() => simRef.current?.commitPrediction(ui.gutTopProbPct)}
                className="learn-focus text-[var(--accent-active)] underline underline-offset-4 cursor-pointer"
              >
                compare {ui.gutTopProbPct}% against Softmax normalization
              </button>
              ).
            </p>
          ) : (
            <p className="pl-3.5 border-l-2 border-[var(--status-pass)] text-[14.5px] leading-[1.66] text-[var(--fg)]/90">
              <span className="font-mono-tabular text-[12.5px] font-semibold text-[var(--status-pass)] block mb-1">
                {`Estimate ${ui.gutTopProbPct}%  ·  Softmax ${ (81.1).toFixed(1) }% (7.4× lead)`}
              </span>
              Softmax exponentiates every score (<span className="font-mono-tabular">e^z</span>
              ) before normalizing, turning a +2.0 score gap into a{' '}
              <strong>7.4× odds ratio</strong> (81.1% vs. 11.0%).
            </p>
          )}
        </div>
      </section>

      {/* Beat 2 */}
      <section
        data-waypoint="1"
        className="min-h-[56dvh] lg:min-h-[74dvh] pt-10 border-t border-[var(--border)] pb-14 lg:pb-20"
      >
        <div className={beatCls(1)}>
          <h2 className="font-serif-editorial text-[1.48rem] font-medium tracking-[-0.015em] text-[var(--fg)] mb-3.5">
            Why Models Sound Confident While Inventing Fiction
          </h2>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/90 mb-4">
            Two mechanisms shape every token draw: first,{' '}
            <LiveTerm
              termId="attention"
              accent="primary"
              activeTerm={activeTerm}
              onHoverTerm={handleHoverTerm}
            >
              context attention weights
            </LiveTerm>{' '}
            route signal from earlier words (such as <em>“altitude”</em>) into candidate{' '}
            <LiveTerm
              termId="logits"
              accent="primary"
              activeTerm={activeTerm}
              onHoverTerm={handleHoverTerm}
            >
              logit scores
            </LiveTerm>
            . Second, sampling temperature{' '}
            <ScrubNumber
              value={ui.temperature}
              min={0.1}
              max={2.0}
              step={0.05}
              decimals={2}
              label="Sampling temperature"
              onChange={(v) => simRef.current?.setTemperature(v)}
            />{' '}
            divides every score prior to exponentiation—concentrating 99.9% of mass onto
            the top word near <strong>0.20</strong> or flattening the distribution above{' '}
            <strong>1.50</strong> so improbable tail words win draws.
          </p>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/88 mb-3">
            When confronted with an invented citation like{' '}
            <em>“Case Arden v. Kelso held ___”</em>, Softmax contains no abstention
            bucket: it still allocates <strong>100% of probability</strong> across
            plausible legal nouns—and once one invented token is emitted, subsequent steps
            attend directly to that fabrication.
          </p>

          <EquationCard
            title="Temperature-scaled Softmax concentration"
            parts={[
              {
                label: 'Leader share',
                value: `${ui.topProbPct.toFixed(1)}%`,
                tone: 'accent',
              },
              {
                operatorBefore: 'vs.',
                label: 'Runner-up',
                value: `${ui.runnerUpProbPct.toFixed(1)}%`,
                tone: 'muted',
              },
              {
                operatorBefore: '@',
                label: 'Temperature',
                value: `T = ${ui.temperature.toFixed(2)}`,
                tone: ui.temperature > 1.3 ? 'secondary' : 'pass',
              },
            ]}
            caption="Cooling Temperature sharpens whichever token currently leads—it never supplies missing factual evidence."
          />
        </div>
      </section>

      {/* Beat 3 */}
      <section
        data-waypoint="2"
        className="min-h-[54dvh] lg:min-h-[68dvh] pt-10 border-t border-[var(--border)] pb-6"
      >
        <div className={beatCls(2)}>
          <h2 className="font-serif-editorial text-[1.48rem] font-medium tracking-[-0.015em] text-[var(--fg)] mb-3.5">
            Grounding a Hallucinating Assistant
          </h2>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/90 mb-4">
            Asked for the daily penalty in <strong>Harbor Act §14(b)</strong> (actual
            statutory figure: <strong>$25,000</strong>), an ungrounded model assigns its
            highest prior logit to <strong>“$10,000”</strong>—a more common boilerplate
            fine in training text. Lowering temperature alone merely locks in that wrong
            figure at 99% certainty.
          </p>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/88 mb-5">
            Reliable retrieval-augmented systems solve two distinct failure modes
            simultaneously: placing the retrieved statutory text inside the context window
            elevates the true token’s logit through attention, while low temperature
            suppresses long-tail sampling drift.
          </p>

          <div className="my-5 divide-y divide-[var(--border)] border-y border-[var(--border)] text-[13.5px] font-mono-tabular">
            <div
              className={`py-2.5 flex items-center justify-between gap-4 ${
                m.verifiedSolved ? 'text-[var(--status-pass)]' : 'text-[var(--muted)]'
              }`}
            >
              <span>{`Verified "$25,000" share ≥ ${MISSION_MIN_VERIFIED_PCT}%`}</span>
              <span className="font-semibold tabular-nums whitespace-nowrap shrink-0">
                {`${m.verifiedProbPct.toFixed(1)}%`}
              </span>
            </div>
            <div
              className={`py-2.5 flex items-center justify-between gap-4 ${
                m.hallucinationSolved ? 'text-[var(--status-pass)]' : 'text-[var(--muted)]'
              }`}
            >
              <span>{`Unverified tail risk ≤ ${MISSION_MAX_HALLUCINATION_PCT}%`}</span>
              <span className="font-semibold tabular-nums whitespace-nowrap shrink-0">
                {`${m.hallucinationRiskPct.toFixed(1)}%`}
              </span>
            </div>
          </div>

          {missionEarned ? (
            <p className="text-[14px] leading-[1.64] text-[var(--status-pass)]">
              Statutory grounding verified: retrieved context steers attention onto the
              true figure while low temperature eliminates tail drift.
            </p>
          ) : null}
        </div>
      </section>
    </CalibrationLabShell>
  );
};

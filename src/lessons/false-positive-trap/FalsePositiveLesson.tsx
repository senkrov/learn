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
import { computeScreeningOutcome } from './bayesMath';
import {
  FalsePositiveSimulation,
  type FalsePositiveUiSnapshot,
} from './simulation';

export interface FalsePositiveLessonProps {
  lesson: Lesson;
  domain: DomainMeta;
  nextLesson?: Lesson;
  onBack: () => void;
  onSelectLesson: (slug: string) => void;
}

export const FalsePositiveLesson: React.FC<FalsePositiveLessonProps> = ({
  lesson,
  domain,
  nextLesson,
  onBack,
  onSelectLesson,
}) => {
  const { activeLearner, markLessonVisited, setLessonStep, submitCheckpoint } = useProgress();
  const narrativeRef = useRef<HTMLElement | null>(null);

  const alreadyPredicted = Boolean(activeLearner.checkpointAnswers['fp-predict']?.passed);
  const alreadyMission = Boolean(activeLearner.checkpointAnswers['fp-mission']?.passed);

  const [progress, setProgress] = useState(0);
  const [activeStage, setActiveStage] = useState(0);
  const [activeTerm, setActiveTerm] = useState<string | null>(null);

  const [ui, setUi] = useState<FalsePositiveUiSnapshot>(() => ({
    gutGuessPct: 85,
    hasPredicted: alreadyPredicted,
    prevalencePct: 1.0,
    falseAlarmPct: 10.0,
    missionScreen1FalsePct: 10.0,
    missionConfirmEnabled: false,
    missionConfirmFalsePct: 5.0,
    missionSolved: alreadyMission,
    stage2Outcome: computeScreeningOutcome({
      prevalencePct: 1.0,
      sensitivityPct: 90,
      falseAlarmPct: 10.0,
    }),
    missionOutcome: computeScreeningOutcome({
      prevalencePct: 2.0,
      sensitivityPct: 95,
      falseAlarmPct: 10.0,
      confirmEnabled: false,
    }),
  }));

  const submitRef = useRef(submitCheckpoint);
  submitRef.current = submitCheckpoint;

  const simRef = useRef<FalsePositiveSimulation | null>(null);
  if (!simRef.current) {
    const sim = new FalsePositiveSimulation(
      (snap) => setUi(snap),
      (kind) => {
        const cpId = kind === 'predict' ? 'fp-predict' : 'fp-mission';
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
      onPointerDown: (pt: Parameters<FalsePositiveSimulation['onPointerDown']>[0]) =>
        simRef.current?.onPointerDown(pt),
      onPointerMove: (pt: Parameters<FalsePositiveSimulation['onPointerMove']>[0]) =>
        simRef.current?.onPointerMove(pt),
      onPointerUp: () => simRef.current?.onPointerUp(),
      onPointerHover: (pt: Parameters<FalsePositiveSimulation['onPointerHover']>[0]) =>
        simRef.current?.onPointerHover(pt) ?? 'default',
    }),
    []
  );

  const renderFrame = useCallback(
    (frame: Parameters<FalsePositiveSimulation['renderFrame']>[0]) => {
      simRef.current?.renderFrame(frame);
    },
    []
  );

  const predictEarned = ui.hasPredicted || alreadyPredicted;
  const missionEarned = ui.missionSolved || alreadyMission;
  const s2 = ui.stage2Outcome;
  const mOut = ui.missionOutcome;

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
          ariaLabel="1,000-citizen population screening simulation"
        />
      }
    >
      {/* Beat 1 */}
      <section data-waypoint="0" className="min-h-[52dvh] lg:min-h-[68dvh] pb-14 lg:pb-20">
        <div className={beatCls(0)}>
          <h2 className="font-serif-editorial text-[1.48rem] font-medium tracking-[-0.015em] text-[var(--fg)] mb-3.5">
            A “90% Accurate” Positive Result
          </h2>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/90 mb-4">
            Suppose <strong>1,000 neighbors</strong> undergo a routine medical or security
            screen. Exactly <strong>10 of them (1%)</strong> carry the underlying
            condition; the remaining <strong>990</strong> do not.
          </p>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/88 mb-4">
            The screen is <strong>90% accurate in both directions</strong>: it detects 90%
            of real cases, and it clears 90% of healthy people. When an individual result
            flashes <strong>positive</strong>, human intuition routinely confuses the
            accuracy of the instrument with the probability of the illness.
          </p>

          {!predictEarned ? (
            <p className="text-[14px] leading-[1.65] text-[var(--muted)]">
              Commit an initial odds estimate on the scale (or{' '}
              <button
                type="button"
                onClick={() => simRef.current?.commitPrediction(ui.gutGuessPct)}
                className="learn-focus text-[var(--accent-active)] underline underline-offset-4 cursor-pointer"
              >
                compare {ui.gutGuessPct}% against the 1,000-person scan
              </button>
              ).
            </p>
          ) : (
            <p className="pl-3.5 border-l-2 border-[var(--status-pass)] text-[14.5px] leading-[1.66] text-[var(--fg)]/90">
              <span className="font-mono-tabular text-[12.5px] font-semibold text-[var(--status-pass)] block mb-1">
                {`Estimate ${ui.gutGuessPct}%  ·  Actual 8.3% (1 in 12)`}
              </span>
              In clinical intuition studies, most physicians estimate 85%–90%. Yet across
              1,000 people, <strong>11 out of 12 positive flags are false alarms</strong>.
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
            A Small Slice of a Huge Crowd Wins
          </h2>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/90 mb-4">
            Counting whole individuals strips away every paradox. At a{' '}
            <ScrubNumber
              value={ui.prevalencePct}
              min={0.5}
              max={25}
              step={0.5}
              decimals={1}
              suffix="%"
              accent="pass"
              label="Condition rarity percentage"
              onChange={(v) => simRef.current?.setPrevalencePct(v)}
            />{' '}
            base rate, only <strong>{s2.sickCount}</strong> people carry the condition,
            yielding{' '}
            <LiveTerm
              termId="true-pos"
              accent="pass"
              activeTerm={activeTerm}
              onHoverTerm={handleHoverTerm}
            >
              {s2.stage1TruePos} true positives
            </LiveTerm>
            .
          </p>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/88 mb-3">
            Meanwhile, the{' '}
            <LiveTerm
              termId="healthy-crowd"
              accent="fg"
              activeTerm={activeTerm}
              onHoverTerm={handleHoverTerm}
            >
              healthy majority ({s2.healthyCount} people)
            </LiveTerm>{' '}
            is nearly a hundred times larger. A{' '}
            <ScrubNumber
              value={ui.falseAlarmPct}
              min={1}
              max={20}
              step={0.5}
              decimals={1}
              suffix="%"
              accent="secondary"
              label="False alarm rate on healthy people"
              onChange={(v) => simRef.current?.setFalseAlarmPct(v)}
            />{' '}
            error rate applied to {s2.healthyCount} healthy neighbors generates{' '}
            <LiveTerm
              termId="false-pos"
              accent="secondary"
              activeTerm={activeTerm}
              onHoverTerm={handleHoverTerm}
            >
              {s2.stage1FalsePos} false alarms
            </LiveTerm>
            , swamping the genuine cases in the flagged pool.
          </p>

          <EquationCard
            title="Posterior odds in plain counts"
            parts={[
              {
                label: 'Real odds',
                value: `${s2.stage1OddsPct.toFixed(1)}%`,
                tone: 'pass',
              },
              {
                operatorBefore: '=',
                label: 'Caught real',
                value: `${s2.stage1TruePos}`,
                tone: 'pass',
              },
              {
                operatorBefore: '÷',
                openParen: true,
                label: 'Caught real',
                value: `${s2.stage1TruePos}`,
                tone: 'pass',
              },
              {
                operatorBefore: '+',
                label: 'False alarms',
                value: `${s2.stage1FalsePos}`,
                tone: 'secondary',
                closeParen: true,
              },
            ]}
            caption="When prevalence rises to 20%, the exact same test exceeds 69% real odds because healthy people no longer outnumber real cases 99-to-1."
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
            Two Modest Screens Beat One Miracle Test
          </h2>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/90 mb-4">
            Consider a clinic screening a population where{' '}
            <strong>20 in 1,000 patients (2%)</strong> carry an illness. Even pushing a
            single assay to its 4% physical false-alarm floor leaves positive results
            right only 33% of the time—far too noisy for invasive treatment.
          </p>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/88 mb-5">
            Diagnostic medicine and fraud engineering solve this sequentially: the first
            screen concentrates the base rate more than tenfold inside the{' '}
            {mOut.stage1Flagged} flagged cases ({mOut.stage1OddsPct.toFixed(0)}% vs. 2%),
            so an independent second screen faces very few healthy people left to
            misclassify.
          </p>

          <div className="my-5 divide-y divide-[var(--border)] border-y border-[var(--border)] text-[13.5px] font-mono-tabular">
            <div
              className={`py-2.5 flex items-center justify-between gap-4 ${
                mOut.finalOddsPct >= 80 ? 'text-[var(--status-pass)]' : 'text-[var(--muted)]'
              }`}
            >
              <span>Confirmed positive odds ≥ 80%</span>
              <span className="font-semibold tabular-nums whitespace-nowrap shrink-0">
                {`${mOut.finalOddsPct.toFixed(1)}%`}
              </span>
            </div>
            <div
              className={`py-2.5 flex items-center justify-between gap-4 ${
                mOut.finalTruePos >= 15 ? 'text-[var(--status-pass)]' : 'text-[var(--muted)]'
              }`}
            >
              <span>Real cases detected ≥ 15 of 20</span>
              <span className="font-semibold tabular-nums whitespace-nowrap shrink-0">
                {`${mOut.finalTruePos} / 20`}
              </span>
            </div>
          </div>

          {missionEarned ? (
            <p className="text-[14px] leading-[1.64] text-[var(--status-pass)]">
              Sequential protocol stabilized: filtering only first-round positives cuts
              surviving false alarms down to single digits while preserving detection.
            </p>
          ) : null}
        </div>
      </section>
    </CalibrationLabShell>
  );
};

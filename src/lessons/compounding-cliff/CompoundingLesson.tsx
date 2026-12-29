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
  MISSION_MONTHLY_BUDGET_CAP,
  computeLumpSumDrag,
  computeRealFreedomPlan,
} from './compoundMath';
import {
  CompoundingSimulation,
  type CompoundingUiSnapshot,
} from './simulation';

export interface CompoundingLessonProps {
  lesson: Lesson;
  domain: DomainMeta;
  nextLesson?: Lesson;
  onBack: () => void;
  onSelectLesson: (slug: string) => void;
}

export const CompoundingLesson: React.FC<CompoundingLessonProps> = ({
  lesson,
  domain,
  nextLesson,
  onBack,
  onSelectLesson,
}) => {
  const { activeLearner, markLessonVisited, setLessonStep, submitCheckpoint } = useProgress();
  const narrativeRef = useRef<HTMLElement | null>(null);

  const alreadyPredicted = Boolean(activeLearner.checkpointAnswers['cc-predict']?.passed);
  const alreadyMission = Boolean(activeLearner.checkpointAnswers['cc-mission']?.passed);

  const [progress, setProgress] = useState(0);
  const [activeStage, setActiveStage] = useState(0);
  const [activeTerm, setActiveTerm] = useState<string | null>(null);

  const [ui, setUi] = useState<CompoundingUiSnapshot>(() => ({
    gutNetBalanceK: 152,
    hasPredicted: alreadyPredicted,
    grossRatePct: 8.5,
    feeDragPct: 1.8,
    logScale: false,
    missionDelayYears: 9,
    missionFeePct: 1.65,
    missionMonthly: 480,
    missionSolved: alreadyMission,
    stage2Outcome: computeLumpSumDrag({ grossRatePct: 8.5, feeDragPct: 1.8 }),
    missionMetrics: computeRealFreedomPlan({
      startDelayYears: 9,
      monthlyContribution: 480,
      feeDragPct: 1.65,
    }),
  }));

  const submitRef = useRef(submitCheckpoint);
  submitRef.current = submitCheckpoint;

  const simRef = useRef<CompoundingSimulation | null>(null);
  if (!simRef.current) {
    const sim = new CompoundingSimulation(
      (snap) => setUi(snap),
      (kind) => {
        const cpId = kind === 'predict' ? 'cc-predict' : 'cc-mission';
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
      onPointerDown: (pt: Parameters<CompoundingSimulation['onPointerDown']>[0]) =>
        simRef.current?.onPointerDown(pt),
      onPointerMove: (pt: Parameters<CompoundingSimulation['onPointerMove']>[0]) =>
        simRef.current?.onPointerMove(pt),
      onPointerUp: () => simRef.current?.onPointerUp(),
      onPointerHover: (pt: Parameters<CompoundingSimulation['onPointerHover']>[0]) =>
        simRef.current?.onPointerHover(pt) ?? 'default',
    }),
    []
  );

  const renderFrame = useCallback(
    (frame: Parameters<CompoundingSimulation['renderFrame']>[0]) => {
      simRef.current?.renderFrame(frame);
    },
    []
  );

  const predictEarned = ui.hasPredicted || alreadyPredicted;
  const missionEarned = ui.missionSolved || alreadyMission;
  const s2 = ui.stage2Outcome;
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
          ariaLabel="35-year exponential compounding, doubling scale, and real purchasing power simulation"
        />
      }
    >
      {/* Beat 1 */}
      <section data-waypoint="0" className="min-h-[52dvh] lg:min-h-[68dvh] pb-14 lg:pb-20">
        <div className={beatCls(0)}>
          <h2 className="font-serif-editorial text-[1.48rem] font-medium tracking-[-0.015em] text-[var(--fg)] mb-3.5">
            “It’s Only a 1.8% Annual Fee”
          </h2>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/90 mb-4">
            Left untouched at <strong>8.5% per year</strong> for <strong>35 years</strong>,
            a single <strong>$10,000</strong> deposit compounds to{' '}
            <strong>$173,800</strong>.
          </p>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/88 mb-4">
            Suppose a managed fund extracts a <strong>1.8% annual fee</strong>, reducing
            the net rate to 6.7%. Linear intuition treats a 1.8% fee as a minor trim off
            the final balance—missing every future year of compounding lost on dollars
            removed in the first two decades.
          </p>

          {!predictEarned ? (
            <p className="text-[14px] leading-[1.65] text-[var(--muted)]">
              Place a Year-35 balance estimate on the right axis (or{' '}
              <button
                type="button"
                onClick={() => simRef.current?.commitPrediction(ui.gutNetBalanceK)}
                className="learn-focus text-[var(--accent-active)] underline underline-offset-4 cursor-pointer"
              >
                compare ${ui.gutNetBalanceK}k against 35 years of fee drag
              </button>
              ).
            </p>
          ) : (
            <p className="pl-3.5 border-l-2 border-[var(--status-pass)] text-[14.5px] leading-[1.66] text-[var(--fg)]/90">
              <span className="font-mono-tabular text-[12.5px] font-semibold text-[var(--status-pass)] block mb-1">
                {`Estimate $${ui.gutNetBalanceK}k  ·  Actual $96.8k (44% lost)`}
              </span>
              A 1.8% annual drag consumes <strong>$77,000—44% of the entire ending
              fortune</strong>—leaving $96,800 out of $173,800.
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
            Half the Magic Arrives in the Final Doubling
          </h2>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/90 mb-4">
            Across{' '}
            <LiveTerm
              termId="flat-decade"
              accent="primary"
              activeTerm={activeTerm}
              onHoverTerm={handleHoverTerm}
            >
              the opening decade
            </LiveTerm>
            , $10,000 rises modestly to $22,600. Across{' '}
            <LiveTerm
              termId="final-decade"
              accent="primary"
              activeTerm={activeTerm}
              onHoverTerm={handleHoverTerm}
            >
              the final decade (Years 25–35)
            </LiveTerm>
            , the identical annual rate adds nearly <strong>$100,000</strong>. Viewed on a
            logarithmic doubling scale, the curve is a straight line whose slope is pure
            doubling speed.
          </p>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/88 mb-3">
            At{' '}
            <ScrubNumber
              value={ui.grossRatePct}
              min={4}
              max={13}
              step={0.5}
              decimals={1}
              suffix="%"
              label="Gross annual return"
              onChange={(v) => simRef.current?.setGrossRatePct(v)}
            />{' '}
            return, capital doubles every{' '}
            <strong>{s2.grossDoublingYears.toFixed(1)} years</strong> (
            {s2.grossDoublingsCount.toFixed(1)} doublings in 35 years). Subtracting a{' '}
            <ScrubNumber
              value={ui.feeDragPct}
              min={0}
              max={3.0}
              step={0.1}
              decimals={2}
              suffix="%"
              accent="secondary"
              label="Annual fee drag"
              onChange={(v) => simRef.current?.setFeeDragPct(v)}
            />{' '}
            annual drag stretches each doubling to{' '}
            <strong>{s2.netDoublingYears.toFixed(1)} years</strong>, forfeiting nearly{' '}
            <LiveTerm
              termId="fee-wedge"
              accent="secondary"
              activeTerm={activeTerm}
              onHoverTerm={handleHoverTerm}
            >
              one full doubling at the end
            </LiveTerm>
            —and losing a single doubling always erases half of the final stack.
          </p>

          <EquationCard
            title="Doubling clock (Rule of 72)"
            parts={[
              {
                label: 'Years to 2×',
                value: `${s2.netDoublingYears.toFixed(1)}y`,
                tone: 'accent',
              },
              {
                operatorBefore: '≈',
                label: 'Constant',
                value: '72',
                tone: 'muted',
              },
              {
                operatorBefore: '÷',
                openParen: true,
                label: 'Gross rate',
                value: `${s2.grossRatePct.toFixed(1)}%`,
                tone: 'pass',
              },
              {
                operatorBefore: '−',
                label: 'Annual drag',
                value: `${s2.feeDragPct.toFixed(2)}%`,
                tone: 'secondary',
                closeParen: true,
              },
            ]}
            caption={`Over 35 years: ${s2.grossDoublingsCount.toFixed(2)} gross doublings ($${(s2.grossFinal / 1000).toFixed(0)}k) versus ${s2.netDoublingsCount.toFixed(2)} net doublings ($${(s2.netFinal / 1000).toFixed(0)}k).`}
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
            Real Buying Power After Inflation
          </h2>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/90 mb-4">
            Nominal future projections flatter long horizons because{' '}
            <strong>3% annual inflation</strong> silently halves purchasing power every 24
            years. Measuring every balance in <strong>today’s real dollars</strong> reveals
            why time and low drag dominate raw monthly effort.
          </p>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/88 mb-5">
            Starting <strong>9 years late</strong> in a <strong>1.65%-fee</strong> fund
            leaves Age-60 buying power stuck near $264k—and pushing monthly savings to the{' '}
            <strong>${MISSION_MONTHLY_BUDGET_CAP}/mo</strong> ceiling cannot close the gap
            without reclaiming the lost early doubling and trimming fee drag.
          </p>

          <div className="my-5 divide-y divide-[var(--border)] border-y border-[var(--border)] text-[13.5px] font-mono-tabular">
            <div
              className={`py-2.5 flex items-center justify-between gap-4 ${
                m.wealthTargetSolved ? 'text-[var(--status-pass)]' : 'text-[var(--muted)]'
              }`}
            >
              <span>Real Age-60 purchasing power ≥ $500k</span>
              <span className="font-semibold tabular-nums whitespace-nowrap shrink-0">
                {`$${Math.round(m.realFinalWealth / 1000)}k`}
              </span>
            </div>
            <div
              className={`py-2.5 flex items-center justify-between gap-4 ${
                m.budgetCapSolved ? 'text-[var(--status-pass)]' : 'text-[var(--muted)]'
              }`}
            >
              <span>{`Monthly savings ≤ $${MISSION_MONTHLY_BUDGET_CAP}/mo`}</span>
              <span className="font-semibold tabular-nums whitespace-nowrap shrink-0">
                {`$${m.monthlyContribution}/mo`}
              </span>
            </div>
          </div>

          {missionEarned ? (
            <p className="text-[14px] leading-[1.64] text-[var(--status-pass)]">
              Real purchasing-power target reached: preserving early compounding years and
              index-level fees adds a full doubling within budget.
            </p>
          ) : null}
        </div>
      </section>
    </CalibrationLabShell>
  );
};

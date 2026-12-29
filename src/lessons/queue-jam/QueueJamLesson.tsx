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
  MISSION_MAX_BUDGET_USD,
  MISSION_MAX_WAIT_MIN,
  computeQueueMetrics,
  computeRushHourMission,
} from './queueMath';
import { QueueJamSimulation, type QueueJamUiSnapshot } from './simulation';

export interface QueueJamLessonProps {
  lesson: Lesson;
  domain: DomainMeta;
  nextLesson?: Lesson;
  onBack: () => void;
  onSelectLesson: (slug: string) => void;
}

export const QueueJamLesson: React.FC<QueueJamLessonProps> = ({
  lesson,
  domain,
  nextLesson,
  onBack,
  onSelectLesson,
}) => {
  const { activeLearner, markLessonVisited, setLessonStep, submitCheckpoint } = useProgress();
  const narrativeRef = useRef<HTMLElement | null>(null);

  const alreadyPredicted = Boolean(activeLearner.checkpointAnswers['qj-predict']?.passed);
  const alreadyMission = Boolean(activeLearner.checkpointAnswers['qj-mission']?.passed);

  const [progress, setProgress] = useState(0);
  const [activeStage, setActiveStage] = useState(0);
  const [activeTerm, setActiveTerm] = useState<string | null>(null);

  const [ui, setUi] = useState<QueueJamUiSnapshot>(() => ({
    gutWaitMin: 2.4,
    hasPredicted: alreadyPredicted,
    utilizationPct: 92,
    burstiness: 1.0,
    missionCapacity: 95,
    missionBurstiness: 1.4,
    missionSolved: alreadyMission,
    stage2Metrics: computeQueueMetrics({ utilizationPct: 92, burstiness: 1.0 }),
    missionMetrics: computeRushHourMission({ capacityPerMin: 95, burstiness: 1.4 }),
  }));

  const submitRef = useRef(submitCheckpoint);
  submitRef.current = submitCheckpoint;

  const simRef = useRef<QueueJamSimulation | null>(null);
  if (!simRef.current) {
    const sim = new QueueJamSimulation(
      (snap) => setUi(snap),
      (kind) => {
        const cpId = kind === 'predict' ? 'qj-predict' : 'qj-mission';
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
      onPointerDown: (pt: Parameters<QueueJamSimulation['onPointerDown']>[0]) =>
        simRef.current?.onPointerDown(pt),
      onPointerMove: (pt: Parameters<QueueJamSimulation['onPointerMove']>[0]) =>
        simRef.current?.onPointerMove(pt),
      onPointerUp: () => simRef.current?.onPointerUp(),
      onPointerHover: (pt: Parameters<QueueJamSimulation['onPointerHover']>[0]) =>
        simRef.current?.onPointerHover(pt) ?? 'default',
    }),
    []
  );

  const renderFrame = useCallback(
    (frame: Parameters<QueueJamSimulation['renderFrame']>[0]) => {
      simRef.current?.renderFrame(frame);
    },
    []
  );

  const predictEarned = ui.hasPredicted || alreadyPredicted;
  const missionEarned = ui.missionSolved || alreadyMission;
  const s2 = ui.stage2Metrics;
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
          ariaLabel="Live 60fps service bottleneck and utilization wait-time simulation"
        />
      }
    >
      {/* Beat 1 */}
      <section data-waypoint="0" className="min-h-[52dvh] lg:min-h-[68dvh] pb-14 lg:pb-20">
        <div className={beatCls(0)}>
          <h2 className="font-serif-editorial text-[1.48rem] font-medium tracking-[-0.015em] text-[var(--fg)] mb-3.5">
            The “100% Efficiency” Trap
          </h2>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/90 mb-4">
            At <strong>50% utilization</strong>, a highway tollgate, hospital triage desk,
            or cloud server experiences a mean queue wait of <strong>1.0 minute</strong>.
          </p>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/88 mb-4">
            When traffic climbs to <strong>92% busy</strong>, average capacity still
            exceeds demand with <strong>8% spare headroom</strong>. Proportional intuition
            expects wait time to roughly double alongside load—yet real infrastructure
            bends sharply upward long before 100%.
          </p>

          {!predictEarned ? (
            <p className="text-[14px] leading-[1.65] text-[var(--muted)]">
              Place an initial wait estimate on the 92% line (or{' '}
              <button
                type="button"
                onClick={() => simRef.current?.commitPrediction(ui.gutWaitMin)}
                className="learn-focus text-[var(--accent-active)] underline underline-offset-4 cursor-pointer"
              >
                compare {ui.gutWaitMin.toFixed(1)} min against steady-state traffic
              </button>
              ).
            </p>
          ) : (
            <p className="pl-3.5 border-l-2 border-[var(--status-pass)] text-[14.5px] leading-[1.66] text-[var(--fg)]/90">
              <span className="font-mono-tabular text-[12.5px] font-semibold text-[var(--status-pass)] block mb-1">
                {`Estimate ${ui.gutWaitMin.toFixed(1)}m  ·  Actual 11.5m (11.5× longer)`}
              </span>
              Climbing from 50% busy to 92% busy multiplies waiting time{' '}
              <strong>11.5×</strong>, and at 96% load the backlog stretches to{' '}
              <strong>24 minutes</strong>.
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
            Idle Minutes Cannot Be Saved in a Jar
          </h2>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/90 mb-4">
            Queue collapse requires two ingredients acting together: thin slack and{' '}
            <ScrubNumber
              value={ui.burstiness}
              min={0}
              max={1.8}
              step={0.05}
              decimals={2}
              suffix="×"
              accent="secondary"
              label="Arrival burstiness factor"
              onChange={(v) => simRef.current?.setBurstiness(v)}
            />{' '}
            arrival burstiness. Under deterministic metronome spacing (
            <strong>0.00×</strong>), even a <strong>97% busy</strong> conveyor belt has{' '}
            <strong>0.0 minutes</strong> of queue delay because no arrival overlaps the
            previous job.
          </p>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/88 mb-3">
            Real people, network packets, and emergency admissions arrive in random clumps.
            Inside the{' '}
            <LiveTerm
              termId="slack-cliff"
              accent="secondary"
              activeTerm={activeTerm}
              onHoverTerm={handleHoverTerm}
            >
              high-utilization cliff ({ui.utilizationPct}% busy)
            </LiveTerm>
            , every quiet gap wastes service capacity permanently—leaving only a{' '}
            <strong>{s2.slackPct.toFixed(0)}% trickle of slack</strong> to drain each
            subsequent burst.
          </p>

          <EquationCard
            title="Kingman’s bottleneck relationship"
            parts={[
              {
                label: 'Mean wait',
                value: `${s2.waitMin.toFixed(1)}m`,
                tone: s2.waitMin > 5 ? 'secondary' : 'pass',
              },
              {
                operatorBefore: '=',
                label: 'Burstiness',
                value: `${s2.burstiness.toFixed(2)}×`,
                tone: 'secondary',
              },
              {
                operatorBefore: '×',
                openParen: true,
                label: 'Busy %',
                value: `${s2.utilizationPct}%`,
                tone: 'accent',
              },
              {
                operatorBefore: '÷',
                label: 'Slack %',
                value: `${s2.slackPct}%`,
                tone: 'pass',
                closeParen: true,
              },
            ]}
            caption="Shrinking slack from 20% down to 4% divides every arrival clump by a fivefold smaller denominator."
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
            Balancing Headroom Against Arrival Bursts
          </h2>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/90 mb-4">
            A live intake gate faces <strong>90 jobs/min</strong> of clumpy rush-hour
            demand (1.40× burstiness). At 95/min capacity (95% busy), mean wait time
            exceeds <strong>12 minutes</strong>.
          </p>
          <p className="text-[15.5px] leading-[1.72] text-[var(--fg)]/88 mb-5">
            Over-provisioning raw capacity alone breaches the{' '}
            <strong>${MISSION_MAX_BUDGET_USD}/hr</strong> operating budget, whereas
            smoothing arrivals alone still starves when slack remains at 5%. Highway ramp
            meters, appointment windows, and cloud rate limiters pair{' '}
            <strong>15%–20% slack headroom</strong> with <strong>arrival pacing</strong>.
          </p>

          <div className="my-5 divide-y divide-[var(--border)] border-y border-[var(--border)] text-[13.5px] font-mono-tabular">
            <div
              className={`py-2.5 flex items-center justify-between gap-4 ${
                m.waitSolved ? 'text-[var(--status-pass)]' : 'text-[var(--muted)]'
              }`}
            >
              <span>{`Mean queue wait ≤ ${MISSION_MAX_WAIT_MIN.toFixed(1)} min`}</span>
              <span className="font-semibold tabular-nums whitespace-nowrap shrink-0">
                {`${m.waitMin.toFixed(2)} min`}
              </span>
            </div>
            <div
              className={`py-2.5 flex items-center justify-between gap-4 ${
                m.budgetSolved ? 'text-[var(--status-pass)]' : 'text-[var(--muted)]'
              }`}
            >
              <span>{`Operating cost ≤ $${MISSION_MAX_BUDGET_USD}/hr`}</span>
              <span className="font-semibold tabular-nums whitespace-nowrap shrink-0">
                {`$${m.hourlyCostUsd}/hr`}
              </span>
            </div>
          </div>

          {missionEarned ? (
            <p className="text-[14px] leading-[1.64] text-[var(--status-pass)]">
              Rush-hour envelope stabilized: ~17% spare headroom combined with moderate
              pacing keeps latency below two minutes within budget.
            </p>
          ) : null}
        </div>
      </section>
    </CalibrationLabShell>
  );
};

import { describe, expect, it } from 'vitest';
import {
  computeScreeningOutcome,
  isClinicMissionSolved,
} from '../lessons/false-positive-trap/bayesMath';
import {
  computeQueueMetrics,
  computeRushHourMission,
} from '../lessons/queue-jam/queueMath';
import {
  computeLumpSumDrag,
  computeRealFreedomPlan,
} from '../lessons/compounding-cliff/compoundMath';
import {
  STAGE1_CANDIDATES,
  computeGroundingMission,
  computeSoftmax,
} from '../lessons/llm-next-word/softmaxMath';
import { LlmNextWordSimulation } from '../lessons/llm-next-word/simulation';

describe('Lesson 01 — False-Positive Trap (bayesMath)', () => {
  it('computes exact 1-in-12 (8.33%) positive odds on a 1% condition with a 90% accurate test', () => {
    const out = computeScreeningOutcome({
      population: 1000,
      prevalencePct: 1.0,
      sensitivityPct: 90,
      falseAlarmPct: 10.0,
    });
    expect(out.sickCount).toBe(10);
    expect(out.healthyCount).toBe(990);
    expect(out.stage1TruePos).toBe(9);
    expect(out.stage1FalsePos).toBe(99);
    expect(out.stage1Flagged).toBe(108);
    expect(out.stage1OddsPct).toBeCloseTo(8.333, 2);
  });

  it('requires two-stage confirmation to pass the 80% clinic precision target on a 2% condition', () => {
    const singleScreenTight = computeScreeningOutcome({
      population: 1000,
      prevalencePct: 2.0,
      sensitivityPct: 95,
      falseAlarmPct: 4.0,
      confirmEnabled: false,
    });
    expect(isClinicMissionSolved(singleScreenTight)).toBe(false);

    const twoStage = computeScreeningOutcome({
      population: 1000,
      prevalencePct: 2.0,
      sensitivityPct: 95,
      falseAlarmPct: 6.0,
      confirmEnabled: true,
      confirmFalseAlarmPct: 4.0,
      confirmSensitivityPct: 95,
    });
    expect(twoStage.finalOddsPct).toBeGreaterThanOrEqual(80);
    expect(twoStage.finalTruePos).toBeGreaterThanOrEqual(15);
    expect(isClinicMissionSolved(twoStage)).toBe(true);
  });
});

describe('Lesson 02 — Why Systems Jam at 90% Capacity (queueMath)', () => {
  it('exhibits the 11.5x Kingman bottleneck spike from 50% to 92% busy and collapses to 0 when burstiness is 0', () => {
    const at50 = computeQueueMetrics({ utilizationPct: 50, burstiness: 1.0, baseServiceMin: 1.0 });
    const at92 = computeQueueMetrics({ utilizationPct: 92, burstiness: 1.0, baseServiceMin: 1.0 });
    const conveyor97 = computeQueueMetrics({ utilizationPct: 97, burstiness: 0.0, baseServiceMin: 1.0 });

    expect(at50.waitMin).toBeCloseTo(1.0, 3);
    expect(at92.waitMin).toBeCloseTo(11.5, 2);
    expect(conveyor97.waitMin).toBe(0);
  });

  it('requires combining slack headroom and burst smoothing to pass rush-hour SLA within budget', () => {
    const bruteCapOnly = computeRushHourMission({ capacityPerMin: 118, burstiness: 1.4 });
    expect(bruteCapOnly.solved).toBe(false);

    const smoothOnly = computeRushHourMission({ capacityPerMin: 95, burstiness: 0.55 });
    expect(smoothOnly.solved).toBe(false);

    const balanced = computeRushHourMission({ capacityPerMin: 108, burstiness: 0.68 });
    expect(balanced.waitSolved).toBe(true);
    expect(balanced.budgetSolved).toBe(true);
    expect(balanced.solved).toBe(true);
  });
});

describe('Lesson 03 — The Compounding Cliff & Silent Drag (compoundMath)', () => {
  it('demonstrates a 1.8% annual fee devouring ~44.3% of a 35-year 8.5% compounding nest egg', () => {
    const res = computeLumpSumDrag({
      principal: 10000,
      years: 35,
      grossRatePct: 8.5,
      feeDragPct: 1.8,
    });
    expect(res.grossFinal).toBeCloseTo(173796, 0);
    expect(res.netFinal).toBeCloseTo(96773, 0);
    expect(res.lostSharePct).toBeCloseTo(44.32, 1);
  });

  it('reaches $500k real inflation-adjusted buying power under $550/mo when starting early with low fees', () => {
    const lateHighFee = computeRealFreedomPlan({
      startDelayYears: 9,
      monthlyContribution: 550,
      feeDragPct: 1.65,
    });
    expect(lateHighFee.solved).toBe(false);

    const earlyLowFee = computeRealFreedomPlan({
      startDelayYears: 1,
      monthlyContribution: 500,
      feeDragPct: 0.15,
    });
    expect(earlyLowFee.realFinalWealth).toBeGreaterThanOrEqual(500000);
    expect(earlyLowFee.solved).toBe(true);
  });
});

describe('Lesson 04 — How AI Picks the Next Word (softmaxMath & ticker hygiene)', () => {
  it('amplifies a 4.0 vs 2.0 raw logit lead into an 81.1% vs 11.0% Softmax probability landslide', () => {
    const probs = computeSoftmax(
      STAGE1_CANDIDATES.map((c) => c.logit),
      1.0
    );
    const total = probs.reduce((a, b) => a + b, 0);
    expect(total).toBeCloseTo(1, 6);
    expect(probs[0] * 100).toBeCloseTo(81.06, 1);
    expect(probs[1] * 100).toBeCloseTo(10.97, 1);
  });

  it('fails on low temperature alone when ungrounded, and passes when RAG grounding + cool temperature combine', () => {
    const coldUngrounded = computeGroundingMission(0, 0.15);
    expect(coldUngrounded.verifiedProbPct).toBeLessThan(15);
    expect(coldUngrounded.solved).toBe(false);

    const hotGrounded = computeGroundingMission(95, 1.7);
    expect(hotGrounded.hallucinationRiskPct).toBeGreaterThan(3);
    expect(hotGrounded.solved).toBe(false);

    const groundedAndCool = computeGroundingMission(88, 0.45);
    expect(groundedAndCool.verifiedProbPct).toBeGreaterThanOrEqual(92);
    expect(groundedAndCool.hallucinationRiskPct).toBeLessThanOrEqual(3);
    expect(groundedAndCool.solved).toBe(true);
  });

  it('clears transient sampled token history when transitioning between physics stages and the Harbor Act stage', () => {
    const sim = new LlmNextWordSimulation(
      () => {},
      () => {}
    );
    sim.setActiveStage(1);
    sim.sampleHistory.push({ token: 'slightly', hallucinated: false });
    expect(sim.sampleHistory).toHaveLength(1);

    // Transitioning into Stage 2 (Harbor Act statute context) must clear Stage 1/2 physics tokens
    sim.setActiveStage(2);
    expect(sim.sampleHistory).toHaveLength(0);
    expect(sim.lastSampledIdx).toBe(0);

    sim.sampleHistory.push({ token: '$25,000', hallucinated: false });
    sim.setActiveStage(1);
    expect(sim.sampleHistory).toHaveLength(0);
  });
});

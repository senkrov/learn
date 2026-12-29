import { clamp } from '../../engine';

export interface ScreeningParams {
  population?: number;
  prevalencePct: number;
  sensitivityPct: number;
  falseAlarmPct: number;
  confirmEnabled?: boolean;
  confirmFalseAlarmPct?: number;
  confirmSensitivityPct?: number;
}

export interface ScreeningOutcome {
  population: number;
  sickCount: number;
  healthyCount: number;
  stage1TruePos: number;
  stage1Missed: number;
  stage1FalsePos: number;
  stage1Cleared: number;
  stage1Flagged: number;
  stage1OddsPct: number;
  finalTruePos: number;
  finalFalsePos: number;
  finalFlagged: number;
  finalOddsPct: number;
}

/**
 * Exact whole-person Bayesian population accounting over `N = 1,000` individuals
 * so every dot on the 60fps canvas corresponds 1-to-1 with the plain-English ratio.
 */
export function computeScreeningOutcome(params: ScreeningParams): ScreeningOutcome {
  const population = Math.max(100, Math.round(params.population ?? 1000));
  const prev = clamp(params.prevalencePct, 0.2, 50) / 100;
  const sens = clamp(params.sensitivityPct, 50, 100) / 100;
  const fpRate = clamp(params.falseAlarmPct, 0.5, 40) / 100;

  const sickCount = Math.max(1, Math.min(population - 1, Math.round(population * prev)));
  const healthyCount = population - sickCount;

  const stage1TruePos = Math.max(1, Math.min(sickCount, Math.round(sickCount * sens)));
  const stage1Missed = sickCount - stage1TruePos;

  const stage1FalsePos = Math.max(0, Math.min(healthyCount, Math.round(healthyCount * fpRate)));
  const stage1Cleared = healthyCount - stage1FalsePos;

  const stage1Flagged = stage1TruePos + stage1FalsePos;
  const stage1OddsPct = stage1Flagged > 0 ? (stage1TruePos / stage1Flagged) * 100 : 0;

  if (!params.confirmEnabled) {
    return {
      population,
      sickCount,
      healthyCount,
      stage1TruePos,
      stage1Missed,
      stage1FalsePos,
      stage1Cleared,
      stage1Flagged,
      stage1OddsPct,
      finalTruePos: stage1TruePos,
      finalFalsePos: stage1FalsePos,
      finalFlagged: stage1Flagged,
      finalOddsPct: stage1OddsPct,
    };
  }

  const sens2 = clamp(params.confirmSensitivityPct ?? 95, 50, 100) / 100;
  const fpRate2 = clamp(params.confirmFalseAlarmPct ?? 5, 0.5, 30) / 100;

  const finalTruePos = Math.max(1, Math.min(stage1TruePos, Math.round(stage1TruePos * sens2)));
  const finalFalsePos = Math.max(0, Math.min(stage1FalsePos, Math.round(stage1FalsePos * fpRate2)));
  const finalFlagged = finalTruePos + finalFalsePos;
  const finalOddsPct = finalFlagged > 0 ? (finalTruePos / finalFlagged) * 100 : 0;

  return {
    population,
    sickCount,
    healthyCount,
    stage1TruePos,
    stage1Missed,
    stage1FalsePos,
    stage1Cleared,
    stage1Flagged,
    stage1OddsPct,
    finalTruePos,
    finalFalsePos,
    finalFlagged,
    finalOddsPct,
  };
}

export const MISSION_PRECISION_TARGET_PCT = 80;
export const MISSION_MIN_CAUGHT_CASES = 15;

export function isClinicMissionSolved(outcome: ScreeningOutcome): boolean {
  return (
    outcome.finalOddsPct >= MISSION_PRECISION_TARGET_PCT &&
    outcome.finalTruePos >= MISSION_MIN_CAUGHT_CASES
  );
}

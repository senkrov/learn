import { clamp } from '../../engine';

export interface QueueParams {
  utilizationPct: number;
  burstiness: number;
  baseServiceMin?: number;
}

export interface QueueMetrics {
  utilizationPct: number;
  slackPct: number;
  burstiness: number;
  waitMin: number;
  queueLength: number;
}

/**
 * Exact Pollaczek–Khinchine / Kingman VUT bottleneck expectation:
 *   W_q = tau * V * (rho / (1 - rho))
 * Shows mathematically why wait times explode as slack (1 - rho) approaches zero
 * whenever arrivals or service times carry randomness (V > 0).
 */
export function computeQueueMetrics(params: QueueParams): QueueMetrics {
  const utilizationPct = clamp(params.utilizationPct, 10, 98);
  const rho = utilizationPct / 100;
  const slack = Math.max(0.015, 1 - rho);
  const slackPct = 100 - utilizationPct;
  const burstiness = clamp(params.burstiness, 0, 2.0);
  const tau = params.baseServiceMin ?? 1.0;

  const waitMin = tau * burstiness * (rho / slack);
  // Little's Law: L_q = lambda * W_q, where lambda = rho / tau
  const queueLength = (rho / tau) * waitMin;

  return {
    utilizationPct,
    slackPct,
    burstiness,
    waitMin,
    queueLength,
  };
}

export interface RushHourMissionParams {
  demandPerMin?: number;
  capacityPerMin: number;
  burstiness: number;
}

export interface RushHourMissionMetrics {
  demandPerMin: number;
  capacityPerMin: number;
  utilizationPct: number;
  slackPct: number;
  burstiness: number;
  waitMin: number;
  hourlyCostUsd: number;
  waitSolved: boolean;
  budgetSolved: boolean;
  solved: boolean;
}

export const MISSION_MAX_WAIT_MIN = 2.0;
export const MISSION_MAX_BUDGET_USD = 118;

export function computeRushHourMission(
  params: RushHourMissionParams
): RushHourMissionMetrics {
  const demandPerMin = params.demandPerMin ?? 90;
  const capacityPerMin = clamp(params.capacityPerMin, 93, 134);
  const burstiness = clamp(params.burstiness, 0.45, 1.5);
  const utilizationPct = clamp((demandPerMin / capacityPerMin) * 100, 10, 98);

  const q = computeQueueMetrics({
    utilizationPct,
    burstiness,
    baseServiceMin: 0.5,
  });

  // Capacity costs $1/hr per req/min slot; pacing/triage smoothing costs up to $10/hr
  const smoothingCost = Math.max(0, (1.4 - burstiness) * 10);
  const hourlyCostUsd = Math.round(capacityPerMin + smoothingCost);

  const waitSolved = q.waitMin <= MISSION_MAX_WAIT_MIN;
  const budgetSolved = hourlyCostUsd <= MISSION_MAX_BUDGET_USD;

  return {
    demandPerMin,
    capacityPerMin,
    utilizationPct,
    slackPct: 100 - utilizationPct,
    burstiness,
    waitMin: q.waitMin,
    hourlyCostUsd,
    waitSolved,
    budgetSolved,
    solved: waitSolved && budgetSolved,
  };
}

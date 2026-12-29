import { clamp } from '../../engine';

export interface LumpSumDragParams {
  principal?: number;
  years?: number;
  grossRatePct: number;
  feeDragPct: number;
}

export interface LumpSumDragOutcome {
  principal: number;
  years: number;
  grossRatePct: number;
  feeDragPct: number;
  netRatePct: number;
  grossFinal: number;
  netFinal: number;
  lostToFee: number;
  lostSharePct: number;
  grossDoublingYears: number;
  netDoublingYears: number;
  grossDoublingsCount: number;
  netDoublingsCount: number;
}

export function computeLumpSumDrag(params: LumpSumDragParams): LumpSumDragOutcome {
  const principal = params.principal ?? 10000;
  const years = params.years ?? 35;
  const grossRatePct = clamp(params.grossRatePct, 1, 16);
  const feeDragPct = clamp(params.feeDragPct, 0, Math.min(4, grossRatePct - 0.2));
  const netRatePct = Math.max(0.1, grossRatePct - feeDragPct);

  const rGross = grossRatePct / 100;
  const rNet = netRatePct / 100;

  const grossFinal = principal * Math.pow(1 + rGross, years);
  const netFinal = principal * Math.pow(1 + rNet, years);
  const lostToFee = Math.max(0, grossFinal - netFinal);
  const lostSharePct = grossFinal > 0 ? (lostToFee / grossFinal) * 100 : 0;

  const grossDoublingYears = Math.LN2 / Math.log(1 + rGross);
  const netDoublingYears = Math.LN2 / Math.log(1 + rNet);

  return {
    principal,
    years,
    grossRatePct,
    feeDragPct,
    netRatePct,
    grossFinal,
    netFinal,
    lostToFee,
    lostSharePct,
    grossDoublingYears,
    netDoublingYears,
    grossDoublingsCount: years / grossDoublingYears,
    netDoublingsCount: years / netDoublingYears,
  };
}

export interface FreedomPlanParams {
  totalHorizonYears?: number;
  startDelayYears: number;
  monthlyContribution: number;
  feeDragPct: number;
  grossReturnPct?: number;
  inflationPct?: number;
}

export interface FreedomPlanMetrics {
  totalHorizonYears: number;
  startDelayYears: number;
  investedYears: number;
  monthlyContribution: number;
  feeDragPct: number;
  realAnnualReturnPct: number;
  realFinalWealth: number;
  realContributedTotal: number;
  wealthTargetSolved: boolean;
  budgetCapSolved: boolean;
  solved: boolean;
}

export const MISSION_REAL_WEALTH_TARGET = 500000;
export const MISSION_MONTHLY_BUDGET_CAP = 550;

/**
 * Computes inflation-adjusted (today's purchasing power) wealth trajectory
 * across a 35-year career window so every dollar reflects true real-world buying power.
 */
export function computeRealFreedomPlan(params: FreedomPlanParams): FreedomPlanMetrics {
  const totalHorizonYears = params.totalHorizonYears ?? 35;
  const startDelayYears = clamp(Math.round(params.startDelayYears), 0, 14);
  const investedYears = Math.max(1, totalHorizonYears - startDelayYears);
  const monthlyContribution = clamp(Math.round(params.monthlyContribution), 200, 800);
  const feeDragPct = clamp(params.feeDragPct, 0.05, 2.2);

  const gross = (params.grossReturnPct ?? 9.0) / 100;
  const fee = feeDragPct / 100;
  const inflation = (params.inflationPct ?? 3.0) / 100;

  const rReal = (1 + gross - fee) / (1 + inflation) - 1;
  const annualContribution = monthlyContribution * 12;

  let realFinalWealth = 0;
  if (Math.abs(rReal) < 1e-6) {
    realFinalWealth = annualContribution * investedYears;
  } else {
    realFinalWealth =
      annualContribution * ((Math.pow(1 + rReal, investedYears) - 1) / rReal);
  }

  const realContributedTotal = annualContribution * investedYears;
  const wealthTargetSolved = realFinalWealth >= MISSION_REAL_WEALTH_TARGET;
  const budgetCapSolved = monthlyContribution <= MISSION_MONTHLY_BUDGET_CAP;

  return {
    totalHorizonYears,
    startDelayYears,
    investedYears,
    monthlyContribution,
    feeDragPct,
    realAnnualReturnPct: rReal * 100,
    realFinalWealth,
    realContributedTotal,
    wealthTargetSolved,
    budgetCapSolved,
    solved: wealthTargetSolved && budgetCapSolved,
  };
}

export function realPlanBalanceAtYear(params: FreedomPlanParams, year: number): number {
  const delay = clamp(Math.round(params.startDelayYears), 0, 14);
  if (year <= delay) return 0;
  const activeYears = year - delay;
  const gross = (params.grossReturnPct ?? 9.0) / 100;
  const fee = clamp(params.feeDragPct, 0.05, 2.2) / 100;
  const inflation = (params.inflationPct ?? 3.0) / 100;
  const rReal = (1 + gross - fee) / (1 + inflation) - 1;
  const annual = clamp(params.monthlyContribution, 200, 800) * 12;
  if (Math.abs(rReal) < 1e-6) return annual * activeYears;
  return annual * ((Math.pow(1 + rReal, activeYears) - 1) / rReal);
}

/**
 * A yearly fee is taken out of the growth every year, so your money grows at
 * (growth − fee) instead of growth. The gap between the two balances is what
 * the fee really costs.
 */

/** Balance after `years` when money grows `growthPct` a year and pays `feePct` a year. */
export function balance(amount: number, years: number, growthPct: number, feePct = 0): number {
  return amount * (1 + (growthPct - feePct) / 100) ** years;
}

export interface FeeCost {
  /** What you would have with no fee. */
  noFee: number;
  /** What you actually have after the fee. */
  withFee: number;
  /** Whole dollars lost to the fee. */
  lost: number;
  /** Share (0–100) of the no-fee result that the fee took. */
  sharePct: number;
}

/** Whole-dollar cost of a yearly fee over a stretch of years. */
export function feeCost(amount: number, years: number, growthPct: number, feePct: number): FeeCost {
  const noFee = Math.round(balance(amount, years, growthPct));
  const withFee = Math.round(balance(amount, years, growthPct, feePct));
  const lost = noFee - withFee;
  return { noFee, withFee, lost, sharePct: noFee > 0 ? (lost / noFee) * 100 : 0 };
}

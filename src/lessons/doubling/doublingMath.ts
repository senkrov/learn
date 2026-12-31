/** Exact years for money growing `ratePct` a year to double. */
export function yearsToDouble(ratePct: number): number {
  return Math.log(2) / Math.log(1 + ratePct / 100);
}

/** The shortcut: divide 72 by the yearly growth rate. */
export function quickDouble(ratePct: number): number {
  return 72 / ratePct;
}

/** Balance after `years` at `ratePct` a year. */
export function grow(amount: number, ratePct: number, years: number): number {
  return amount * (1 + ratePct / 100) ** years;
}

/** Times (in years) at which the money has doubled, up to `horizon` years. */
export function doublingTimes(ratePct: number, horizon: number): number[] {
  const step = yearsToDouble(ratePct);
  const out: number[] = [];
  for (let t = step; t <= horizon + 1e-9; t += step) out.push(t);
  return out;
}

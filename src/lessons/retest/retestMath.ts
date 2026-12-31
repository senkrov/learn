/**
 * "90% accurate" means right 90% of the time for sick people AND for healthy
 * people — the way it is usually described to patients.
 */

const clampAcc = (pct: number) => Math.min(0.99999, Math.max(0.5, pct / 100));

/** Exact chance (0–100) that one positive result is real. */
export function chanceAfterOne(oneIn: number, accuracyPct: number): number {
  const p = 1 / Math.max(1, oneIn);
  const a = clampAcc(accuracyPct);
  const real = a * p;
  const fake = (1 - a) * (1 - p);
  return (100 * real) / (real + fake);
}

/** Exact chance (0–100) after two positives on two separate tests that can't make the same mistake. */
export function chanceAfterTwo(oneIn: number, firstPct: number, secondPct: number): number {
  const first = chanceAfterOne(oneIn, firstPct) / 100;
  const b = clampAcc(secondPct);
  return (100 * b * first) / (b * first + (1 - b) * (1 - first));
}

export interface Retest {
  population: number;
  sick: number;
  /** After test one. */
  real1: number;
  false1: number;
  positives1: number;
  /** After test two (only the first-round positives are retested). */
  real2: number;
  false2: number;
  positives2: number;
  /** Real cases the second test missed, and false alarms it cleared. */
  realDropped: number;
  falseDropped: number;
  /** Share of second-round positives that are real, from whole-person counts. */
  sharePct: number;
}

/**
 * Whole-person counts. A separate second test re-tests only the positives.
 * If it is the same test again (`separate = false`), it repeats the same
 * mistakes, so nobody drops out.
 */
export function retest(population: number, oneIn: number, accuracyPct: number, separate = true): Retest {
  const a = accuracyPct / 100;
  const sick = Math.max(1, Math.round(population / oneIn));
  const real1 = Math.round(sick * a);
  const false1 = Math.round((population - sick) * (1 - a));
  const real2 = separate ? Math.round(real1 * a) : real1;
  const false2 = separate ? Math.round(false1 * (1 - a)) : false1;
  const positives2 = real2 + false2;
  return {
    population,
    sick,
    real1,
    false1,
    positives1: real1 + false1,
    real2,
    false2,
    positives2,
    realDropped: real1 - real2,
    falseDropped: false1 - false2,
    sharePct: positives2 > 0 ? (real2 / positives2) * 100 : 0,
  };
}

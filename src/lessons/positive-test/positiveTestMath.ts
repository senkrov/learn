/**
 * "90% accurate" here means the test is right 90% of the time for sick people
 * AND 90% of the time for healthy people — the way it is usually described to patients.
 */

/** Exact chance (0–100) that a positive result is real. */
export function chanceIfPositive(oneIn: number, accuracyPct: number): number {
  const p = 1 / Math.max(1, oneIn);
  const a = Math.min(0.99999, Math.max(0.5, accuracyPct / 100));
  const real = a * p;
  const fake = (1 - a) * (1 - p);
  return (100 * real) / (real + fake);
}

/** Chance after a second, independent positive with the same accuracy. */
export function chanceAfterSecondPositive(oneIn: number, accuracyPct: number): number {
  const first = chanceIfPositive(oneIn, accuracyPct) / 100;
  const a = Math.min(0.99999, Math.max(0.5, accuracyPct / 100));
  return (100 * a * first) / (a * first + (1 - a) * (1 - first));
}

export interface Crowd {
  population: number;
  sick: number;
  caught: number;
  missed: number;
  healthy: number;
  falseAlarms: number;
  cleared: number;
  positives: number;
  /** Share of positive results that are real, from whole-person counts. */
  realSharePct: number;
}

/** Whole-person counts for a crowd, so every dot in the picture is one person. */
export function crowd(population: number, oneIn: number, accuracyPct: number): Crowd {
  const a = accuracyPct / 100;
  const sick = Math.max(1, Math.round(population / oneIn));
  const caught = Math.round(sick * a);
  const healthy = population - sick;
  const falseAlarms = Math.round(healthy * (1 - a));
  const positives = caught + falseAlarms;
  return {
    population,
    sick,
    caught,
    missed: sick - caught,
    healthy,
    falseAlarms,
    cleared: healthy - falseAlarms,
    positives,
    realSharePct: positives > 0 ? (caught / positives) * 100 : 0,
  };
}

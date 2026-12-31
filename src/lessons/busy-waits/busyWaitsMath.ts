/**
 * One server, people arriving at random, visits of random length (the textbook
 * single-line case). The average time spent waiting in line before your turn is
 *
 *   wait ≈ visit time × busy ÷ (1 − busy)
 *
 * so at 50% busy you wait about one visit, and at 90% busy about nine.
 */

/** Average wait in line, in the same units as `visitMinutes`. */
export function averageWait(busyPct: number, visitMinutes: number): number {
  const r = Math.min(0.999, Math.max(0, busyPct / 100));
  return (visitMinutes * r) / (1 - r);
}

/** Average wait measured in whole visits (busy ÷ (1 − busy)). */
export function visitsOfWait(busyPct: number): number {
  return averageWait(busyPct, 1);
}

export interface Clinic {
  busyPct: number;
  visitMin: number;
  /** Average wait, rounded to whole minutes for the picture and prose. */
  waitMin: number;
  /** The same wait counted in visits, to one decimal. */
  visits: number;
}

export function clinic(busyPct: number, visitMin: number): Clinic {
  return {
    busyPct,
    visitMin,
    waitMin: Math.round(averageWait(busyPct, visitMin)),
    visits: Math.round(visitsOfWait(busyPct) * 10) / 10,
  };
}

/**
 * Rule of thumb for a line you can see:
 *
 *   wait ≈ people ahead × minutes each ÷ open counters
 */

export function lineWait(ahead: number, minutesEach: number, counters: number): number {
  return (Math.max(0, ahead) * Math.max(0, minutesEach)) / Math.max(1, Math.round(counters));
}

/**
 * Minute at which each person ahead reaches a counter, one list per counter,
 * when everyone takes `minutesEach` and the next person goes to the next free counter.
 */
export function servingTimes(ahead: number, minutesEach: number, counters: number): number[][] {
  const c = Math.max(1, Math.round(counters));
  const rows: number[][] = Array.from({ length: c }, () => []);
  for (let j = 0; j < ahead; j += 1) rows[j % c].push(Math.floor(j / c) * minutesEach);
  return rows;
}

export interface Line {
  ahead: number;
  minutesEach: number;
  counters: number;
  /** Start minute of each person ahead, per counter. */
  rows: number[][];
  /** Which counter (0-based) you end up at. */
  yourCounter: number;
  /** Minute you reach a counter in the picture. */
  yourStart: number;
  /** Rule-of-thumb wait, rounded to whole minutes. */
  waitMin: number;
  /** Minutes of work in front of you if only one counter were open. */
  totalMin: number;
}

export function line(ahead: number, minutesEach: number, counters: number): Line {
  const c = Math.max(1, Math.round(counters));
  return {
    ahead,
    minutesEach,
    counters: c,
    rows: servingTimes(ahead, minutesEach, c),
    yourCounter: ahead % c,
    yourStart: Math.floor(ahead / c) * minutesEach,
    waitMin: Math.round(lineWait(ahead, minutesEach, c)),
    totalMin: ahead * minutesEach,
  };
}

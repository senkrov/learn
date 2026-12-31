/**
 * With N similar lines, each line is equally likely to finish first, so yours is
 * the fastest 1 time in N, and some other line beats yours (N − 1) times in N.
 */

/** Chance (0–100) that your line is the fastest of `lines` similar lines. */
export function fastestPct(lines: number): number {
  return 100 / Math.max(1, lines);
}

/** Chance (0–100) that at least one other line beats yours. */
export function beatenPct(lines: number): number {
  return 100 - fastestPct(lines);
}

/** Expected number of trips (out of `trips`) where another line wins. */
export function unluckyTrips(lines: number, trips: number): number {
  return (trips * beatenPct(lines)) / 100;
}

export interface Trips {
  lines: number;
  trips: number;
  /** Whole trips where your line is fastest. */
  wins: number;
  /** Whole trips where another line beats yours. */
  losses: number;
}

export function shoppingTrips(lines: number, trips = 100): Trips {
  const wins = Math.round((trips * fastestPct(lines)) / 100);
  return { lines, trips, wins, losses: trips - wins };
}

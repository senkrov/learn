/**
 * Yearly saving: one deposit at the start of each year, growing a fixed rate.
 */

/** Balance right after `years` of yearly deposits (deposits at the start of each year). */
export function savedAfter(yearly: number, years: number, ratePct: number): number {
  const g = 1 + ratePct / 100;
  let total = 0;
  for (let i = 0; i < years; i += 1) total = (total + yearly) * g;
  return total;
}

/** Save `yearly` for `years` years starting at `startAge`; balance at `endAge` (left to grow after stopping). */
export function balanceAt(yearly: number, startAge: number, years: number, endAge: number, ratePct: number): number {
  const saving = Math.max(0, Math.min(years, endAge - startAge));
  const idle = Math.max(0, endAge - startAge - saving);
  return savedAfter(yearly, saving, ratePct) * (1 + ratePct / 100) ** idle;
}

/** Balance at any (fractional) age, for drawing: each deposit grows from the day it goes in. */
export function balanceCurve(yearly: number, startAge: number, years: number, age: number, ratePct: number): number {
  const g = 1 + ratePct / 100;
  let total = 0;
  for (let i = 0; i < years; i += 1) {
    const d = startAge + i;
    if (d > age) break;
    total += yearly * g ** (age - d);
  }
  return total;
}

/** Dollars put in by a given age. */
export function putInBy(yearly: number, startAge: number, years: number, age: number): number {
  if (age < startAge) return 0;
  return yearly * Math.min(years, Math.floor(age - startAge) + 1);
}

export interface TwoSavers {
  earlyIn: number;
  earlyEnd: number;
  lateIn: number;
  lateEnd: number;
  /** Early saver's result minus the late saver's (whole dollars). */
  lead: number;
}

/** Early saver: `earlyYears` from `earlyStart`. Late saver: from `lateStart` to `endAge`. Whole dollars. */
export function twoSavers(
  yearly: number,
  earlyStart: number,
  earlyYears: number,
  lateStart: number,
  endAge: number,
  ratePct: number
): TwoSavers {
  const earlyEnd = Math.round(balanceAt(yearly, earlyStart, earlyYears, endAge, ratePct));
  const lateEnd = Math.round(balanceAt(yearly, lateStart, endAge - lateStart, endAge, ratePct));
  return {
    earlyIn: yearly * earlyYears,
    earlyEnd,
    lateIn: yearly * (endAge - lateStart),
    lateEnd,
    lead: earlyEnd - lateEnd,
  };
}

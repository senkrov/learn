/**
 * If each fact in an answer is right with chance p (and mistakes are
 * independent), every one of n facts is right with chance p × p × … = pⁿ.
 */

/** Chance (0–100) that all `facts` facts are right when each is right `perFactPct`% of the time. */
export function allRightPct(perFactPct: number, facts: number): number {
  const p = Math.max(0, Math.min(100, perFactPct)) / 100;
  return 100 * Math.pow(p, Math.max(0, facts));
}

/** Average number of wrong facts in one answer. */
export function expectedWrong(perFactPct: number, facts: number): number {
  return facts * (1 - Math.max(0, Math.min(100, perFactPct)) / 100);
}

/** How many facts it takes before the chance of a fully right answer drops to one half. */
export function factsUntilHalf(perFactPct: number): number {
  const p = Math.max(0, Math.min(99.9999, perFactPct)) / 100;
  return Math.log(0.5) / Math.log(p);
}

export interface Answers {
  /** Out of `total` answers like this one... */
  total: number;
  facts: number;
  /** ...how many have no mistakes, as whole answers. */
  fullyRight: number;
  /** ...and how many have at least one wrong fact. */
  withMistake: number;
  allRightPct: number;
  expectedWrong: number;
}

/** Whole-answer counts, so every dot in the picture is one answer. */
export function answers(total: number, perFactPct: number, facts: number): Answers {
  const c = allRightPct(perFactPct, facts);
  const fullyRight = Math.round((total * c) / 100);
  return {
    total,
    facts,
    fullyRight,
    withMistake: total - fullyRight,
    allRightPct: c,
    expectedWrong: expectedWrong(perFactPct, facts),
  };
}

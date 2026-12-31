/**
 * When a chatbot isn't given your specific document, it spreads its chances
 * across common-sounding answers and states one in a confident voice. Paste
 * the receipt or policy in, and nearly all the chance moves to the true rule.
 */

export interface Candidate {
  name: string;
  /** Chance (0–100) of stating this policy from memory. */
  memory: number;
  /** Chance (0–100) with the receipt pasted in. */
  source: number;
  right?: boolean;
}

/** "How long do I have to return this jacket?" — five common store policies. */
export const POLICIES: readonly Candidate[] = [
  { name: '30 days', memory: 24, source: 1 },
  { name: '14 days', memory: 20, source: 96, right: true },
  { name: '60 days', memory: 20, source: 1 },
  { name: '90 days', memory: 19, source: 1 },
  { name: 'Store credit', memory: 17, source: 1 },
];

/** Chance (0–100) that a guess among `believable` equally likely answers is right. */
export function chanceRightPct(believable: number): number {
  return 100 / Math.max(1, believable);
}

/** Expected wrong answers out of `questions` when each is right `rightPct`% of the time. */
export function expectedWrong(questions: number, rightPct: number): number {
  return questions * (1 - Math.max(0, Math.min(100, rightPct)) / 100);
}

export interface Chances {
  withSource: boolean;
  names: { name: string; pct: number; right: boolean }[];
  /** Chance it gives the true policy on your receipt. */
  rightPct: number;
  /** Chance it states a wrong, made-up policy. */
  madeUpPct: number;
}

export function chances(withSource: boolean, list: readonly Candidate[] = POLICIES): Chances {
  const names = list.map((c) => ({ name: c.name, pct: withSource ? c.source : c.memory, right: Boolean(c.right) }));
  const rightPct = names.filter((n) => n.right).reduce((a, n) => a + n.pct, 0);
  return { withSource, names, rightPct, madeUpPct: 100 - rightPct };
}

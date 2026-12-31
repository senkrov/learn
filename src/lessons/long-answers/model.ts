import { defineModel, fmt, pick } from '../../kit/model';
import type { TryResult } from '../../kit/LessonPage';
import { allRightPct, answers, expectedWrong, factsUntilHalf } from './longAnswersMath';

export const BASE = { total: 100, perFactPct: 98, facts: 30 } as const;
export const base = answers(BASE.total, BASE.perFactPct, BASE.facts);

const pct = (v: number) => (v > 0 && v < 0.1 ? 'under 0.1%' : fmt(v, { d: v < 10 && v > 0 ? 1 : 0, suffix: '%' }));

export function tryIt(v: Record<string, number>): TryResult {
  const c = allRightPct(v.perFact, v.facts);
  const wrong = expectedWrong(v.perFact, v.facts);
  return {
    answer: pct(c),
    meaning: `Chance the entire reply is error-free across all ${fmt(v.facts)} details.`,
    next: `Expect about ${fmt(wrong, { d: wrong < 10 ? 1 : 0 })} wrong ${wrong === 1 ? 'detail' : 'details'} on average. Double-check hours, prices, and dates before you go.`,
    tone: c < 50 ? 'secondary' : 'pass',
  };
}

export default defineModel({
  spec: {
    objective:
      'See how small per-fact error rates add up across long AI summaries or trip plans, and check key dates and numbers.',
    misconception: 'If an AI is 98% accurate on single facts, a 30-fact summary or trip plan is 98% likely to be error-free.',
  },
  params: {
    facts: { initial: BASE.facts, min: 1, max: 100, step: 1, suffix: ' facts', label: 'Facts in the reply', tone: 'accent' },
  },
  derive: (p) => answers(BASE.total, BASE.perFactPct, p.facts),
  recall: [
    {
      id: 'all-right',
      make: (rng) => {
        const p = pick(rng, [95, 98, 99]);
        const n = pick(rng, [10, 20, 50]);
        const c = allRightPct(p, n);
        return {
          prompt: `An AI gets single facts right ${p}% of the time. It writes a trip plan with ${n} times and prices. About what is the chance every single one is right?`,
          answer: c,
          tolerance: Math.max(4, c * 0.2),
          decimals: c < 10 ? 1 : 0,
          suffix: '%',
          explain: `Multiply ${p}% by itself ${n} times: about ${pct(c)}.`,
        };
      },
    },
    {
      id: 'wrong-facts',
      make: (rng) => {
        const p = pick(rng, [90, 95, 98]);
        const n = pick(rng, [20, 50, 100]);
        const w = expectedWrong(p, n);
        return {
          prompt: `An AI is ${p}% accurate per claim. About how many wrong claims should you expect inside a ${n}-claim work summary?`,
          answer: w,
          tolerance: Math.max(0.5, w * 0.2),
          decimals: w < 10 ? 1 : 0,
          explain: `${100 - p}% of ${n} claims slip on average: about ${fmt(w, { d: w < 10 ? 1 : 0 })} wrong claims.`,
        };
      },
    },
    {
      id: 'coin-flip',
      make: (rng) => {
        const p = pick(rng, [95, 98, 99]);
        const n = factsUntilHalf(p);
        return {
          prompt: `At ${p}% accuracy per fact, roughly how many facts can an AI reply include before an error-free answer drops to a 50/50 coin flip?`,
          answer: n,
          tolerance: Math.max(2, n * 0.2),
          suffix: ' facts',
          explain: `${p}% multiplied by itself about ${fmt(n)} times drops to 50%.`,
        };
      },
    },
  ],
});

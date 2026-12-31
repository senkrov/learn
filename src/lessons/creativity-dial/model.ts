import { defineModel, fmt, pick } from '../../kit/model';
import type { TryResult } from '../../kit/LessonPage';
import { dial, sameEveryTime } from './creativityDialMath';

export const BASE = { temperature: 1, asks: 5 } as const;
export const base = dial(BASE.temperature, BASE.asks);

const pct = (v: number) => (v > 0 && v < 0.1 ? 'under 0.1%' : fmt(v, { d: v < 10 && v > 0 ? 1 : 0, suffix: '%' }));

export function tryIt(v: Record<string, number>): TryResult {
  const k = dial(v.temperature, v.asks);
  const times = v.asks === 1 ? 'once' : `all ${fmt(v.asks)} times`;
  return {
    answer: pct(k.allSamePct),
    meaning: `Chance you get the exact same top suggestion (“pasta”) ${times}.`,
    next: `Expect about ${fmt(k.different, { d: k.different < 10 ? 1 : 0 })} distinct suggestions. Use near 0 for strict, repeatable tasks; raise it above 1 for brainstorming.`,
    tone: k.allSamePct < 50 ? 'secondary' : 'pass',
  };
}

export default defineModel({
  spec: {
    objective:
      'Explain why asking a chatbot the same prompt twice gives different replies, and choose low vs. high temperature for strict tasks vs. brainstorming.',
    misconception: 'A chatbot looks up one stored answer, so asking the same question should return the exact same words.',
  },
  params: {
    temperature: { initial: BASE.temperature, min: 0.1, max: 2, step: 0.1, decimals: 1, label: 'Temperature', tone: 'accent' },
  },
  derive: (p) => dial(p.temperature, BASE.asks),
  recall: [
    {
      id: 'every-time',
      make: (rng) => {
        const p = pick(rng, [60, 70, 80, 90]);
        const n = pick(rng, [3, 5, 10]);
        const c = sameEveryTime(p, n);
        return {
          prompt: `A chatbot gives its top dinner idea a ${p}% chance. You ask ${n} times. About what is the chance it suggests that exact meal every time?`,
          answer: c,
          tolerance: Math.max(3, c * 0.25),
          decimals: c < 10 ? 1 : 0,
          suffix: '%',
          explain: `Each ask is a fresh roll, so multiply ${p}% by itself ${n} times: about ${pct(c)}.`,
        };
      },
    },
    {
      id: 'other-word',
      make: (rng) => {
        const p = pick(rng, [60, 75, 90]);
        const n = pick(rng, [20, 40, 100]);
        const other = (n * (100 - p)) / 100;
        return {
          prompt: `A chatbot gives its top subject-line word a ${p}% chance. Across ${n} tries, about how many replies start with a different word?`,
          answer: other,
          tolerance: Math.max(1, other * 0.2),
          explain: `${100 - p}% of rolls pick another option: ${100 - p}% of ${n} = ${fmt(other)} replies.`,
        };
      },
    },
    {
      id: 'at-least-once',
      make: (rng) => {
        const p = pick(rng, [80, 90, 95]);
        const n = pick(rng, [5, 10, 20]);
        const c = 100 - sameEveryTime(p, n);
        return {
          prompt: `Even at a low temperature where the top word has a ${p}% chance, you run the prompt ${n} times. About what is the chance you see a different word at least once?`,
          answer: c,
          tolerance: Math.max(3, c * 0.15),
          suffix: '%',
          explain: `The top word wins all ${n} rolls ${pct(100 - c)} of the time, so a variation appears about ${pct(c)} of the time.`,
        };
      },
    },
  ],
});

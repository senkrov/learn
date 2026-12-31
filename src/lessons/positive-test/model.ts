import { defineModel, fmt, pick } from '../../kit/model';
import type { TryResult } from '../../kit/LessonPage';
import { chanceAfterSecondPositive, chanceIfPositive, crowd } from './positiveTestMath';

export const BASE = { population: 1000, oneIn: 100, accuracyPct: 90 } as const;
export const base = {
  ...crowd(BASE.population, BASE.oneIn, BASE.accuracyPct),
  chancePct: chanceIfPositive(BASE.oneIn, BASE.accuracyPct),
};

const pct = (v: number) => fmt(v, { d: v < 10 ? 1 : 0, suffix: '%' });

export function tryIt(v: Record<string, number>): TryResult {
  const c = chanceIfPositive(v.oneIn, v.accuracy);
  const second = chanceAfterSecondPositive(v.oneIn, v.accuracy);
  return {
    answer: pct(c),
    meaning: `Chance a positive result is real, rather than a false alarm.`,
    next: `Confirming with a separate second test would lift that to about ${pct(second)}.`,
    tone: c < 50 ? 'secondary' : 'pass',
  };
}

export default defineModel({
  spec: {
    objective:
      'Explain why a surprise positive result for a rare illness is usually a false alarm, and ask how common the illness is before panicking.',
    misconception: 'A "90% accurate" positive test means a 90% chance you are sick.',
  },
  params: {
    oneIn: { initial: BASE.oneIn, min: 10, max: 500, step: 10, prefix: '1 in ', label: 'How common the illness is', tone: 'pass' },
  },
  derive: (p) => crowd(BASE.population, p.oneIn, BASE.accuracyPct),
  recall: [
    {
      id: 'chance',
      make: (rng) => {
        const oneIn = pick(rng, [50, 100, 200, 500]);
        const acc = pick(rng, [90, 95]);
        const c = chanceIfPositive(oneIn, acc);
        const k = crowd(1000, oneIn, acc);
        return {
          prompt: `Out of season, only 1 in ${oneIn} people have the flu. Your ${acc}% accurate home test turns positive. About what is the chance you really have it?`,
          answer: c,
          tolerance: Math.max(2, c * 0.3),
          decimals: c < 10 ? 1 : 0,
          suffix: '%',
          explain: `In 1,000 people about ${k.sick} have it and ~${k.caught} test positive, alongside ~${k.falseAlarms} healthy false alarms. Real share: about ${pct(c)}.`,
        };
      },
    },
    {
      id: 'false-alarms',
      make: (rng) => {
        const acc = pick(rng, [90, 95, 98]);
        const oneIn = pick(rng, [100, 200]);
        const k = crowd(1000, oneIn, acc);
        return {
          prompt: `1,000 healthy-feeling adults take a ${acc}% accurate screen for an illness only 1 in ${oneIn} have. Roughly how many get a false-alarm positive?`,
          answer: k.falseAlarms,
          tolerance: Math.max(2, Math.round(k.falseAlarms * 0.15)),
          explain: `About ${fmt(k.healthy)} are healthy, and the test flags ${100 - acc}% of them by mistake: about ${k.falseAlarms} false alarms.`,
        };
      },
    },
    {
      id: 'retest',
      make: (rng) => {
        const oneIn = pick(rng, [100, 200]);
        const acc = pick(rng, [90, 95]);
        const second = chanceAfterSecondPositive(oneIn, acc);
        return {
          prompt: `An illness affects 1 in ${oneIn} people. You test positive on a ${acc}% accurate home test, then positive again on a separate ${acc}% lab test. About what is the chance you have it?`,
          answer: second,
          tolerance: Math.max(4, second * 0.2),
          suffix: '%',
          explain: `The first positive lifts the chance to ${pct(chanceIfPositive(oneIn, acc))}. The separate lab test clears most false alarms, lifting it to about ${pct(second)}.`,
        };
      },
    },
  ],
});

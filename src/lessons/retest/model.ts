import { defineModel, fmt, pick } from '../../kit/model';
import type { TryResult } from '../../kit/LessonPage';
import { chanceAfterOne, chanceAfterTwo, retest } from './retestMath';

export const BASE = { population: 1000, oneIn: 100, accuracyPct: 90 } as const;
export const base = {
  ...retest(BASE.population, BASE.oneIn, BASE.accuracyPct),
  afterOnePct: chanceAfterOne(BASE.oneIn, BASE.accuracyPct),
  afterTwoPct: chanceAfterTwo(BASE.oneIn, BASE.accuracyPct, BASE.accuracyPct),
};

const pct = (v: number) => fmt(v, { d: v < 10 ? 1 : 0, suffix: '%' });

export function tryIt(v: Record<string, number>): TryResult {
  const one = chanceAfterOne(v.oneIn, v.first);
  const two = chanceAfterTwo(v.oneIn, v.first, v.second);
  return {
    answer: pct(two),
    meaning: `Chance you really have it when both tests agree, up from ${pct(one)} after the first test alone.`,
    next:
      two < 50
        ? 'Still below half — talk with your doctor before starting heavy treatment.'
        : 'Two different tests agreeing is a strong signal to act on.',
    tone: two < 50 ? 'secondary' : 'pass',
  };
}

export default defineModel({
  spec: {
    objective:
      'Explain why confirming a surprise positive with a different lab test clears most false alarms, while repeating the same strip does not.',
    misconception: 'Taking a second strip from the same box confirms a positive just as well as a different lab test.',
  },
  params: {
    separate: { initial: true, label: 'Which second test', on: 'a separate lab test', off: 'the same strip again', tone: 'pass' },
  },
  derive: (p) => retest(BASE.population, BASE.oneIn, BASE.accuracyPct, p.separate),
  recall: [
    {
      id: 'two-positives',
      make: (rng) => {
        const oneIn = pick(rng, [50, 100, 200]);
        const acc = pick(rng, [90, 95]);
        const one = chanceAfterOne(oneIn, acc);
        const two = chanceAfterTwo(oneIn, acc, acc);
        return {
          prompt: `An illness affects 1 in ${oneIn} people. You test positive on a ${acc}% home strip and again on a separate ${acc}% lab test. About what is the chance you really have it?`,
          answer: two,
          tolerance: Math.max(5, two * 0.15),
          suffix: '%',
          explain: `The home test lifts the chance to ${pct(one)}. The separate lab test filters out most healthy false alarms, raising it to about ${pct(two)}.`,
        };
      },
    },
    {
      id: 'false-alarms-left',
      make: (rng) => {
        const oneIn = pick(rng, [50, 100, 200]);
        const acc = pick(rng, [80, 90, 95]);
        const k = retest(1000, oneIn, acc);
        return {
          prompt: `About ${k.false1} healthy people get a false alarm on a ${acc}% rapid test. All ${k.false1} take a separate ${acc}% lab test. About how many get flagged twice?`,
          answer: k.false2,
          tolerance: Math.max(1, Math.round(k.false2 * 0.2)),
          explain: `The separate test only slips on ${100 - acc}% of healthy people, leaving about ${k.false2} false alarms instead of ${k.false1}.`,
        };
      },
    },
    {
      id: 'better-second',
      make: (rng) => {
        const oneIn = pick(rng, [100, 200]);
        const second = pick(rng, [95, 99]);
        const one = chanceAfterOne(oneIn, 90);
        const two = chanceAfterTwo(oneIn, 90, second);
        return {
          prompt: `Only 1 in ${oneIn} people have strep right now. A 90% home test is positive, then a ${second}% clinic lab test agrees. About what is the chance you have it?`,
          answer: two,
          tolerance: Math.max(5, two * 0.15),
          suffix: '%',
          explain: `After the home test the chance is ${pct(one)}. The ${second}% clinic lab test lets only ${100 - second}% of false alarms slip through, lifting it to ${pct(two)}.`,
        };
      },
    },
  ],
});

import { describe, expect, it } from 'vitest';
import { dial, expectedDifferent, sameEveryTime, softmax } from '../lessons/creativity-dial/creativityDialMath';

describe('creativity-dial math', () => {
  it('at temperature 1, "pasta" gets about 66% and the chances add to 100', () => {
    const k = dial(1, 5);
    expect(k.topPct).toBeCloseTo(65.8, 0);
    expect(k.words.reduce((a, w) => a + w.pct, 0)).toBeCloseTo(100, 6);
  });

  it('"pasta" wins all 5 asks only about 12% of the time', () => {
    expect(dial(1, 5).allSamePct).toBeCloseTo(12.3, 0);
    expect(sameEveryTime(50, 3)).toBeCloseTo(12.5, 6);
  });

  it('lower temperature makes the top pick near-certain; higher evens things out', () => {
    expect(dial(0.5, 5).topPct).toBeGreaterThan(90);
    expect(dial(2, 5).topPct).toBeLessThan(50);
    expect(softmax([5, 3.6, 1], 0)).toEqual([100, 0, 0]);
  });

  it('expects about 2 different dinner picks in 5 asks at temperature 1', () => {
    expect(dial(1, 5).different).toBeCloseTo(2.3, 1);
    expect(expectedDifferent([100, 0], 10)).toBe(1);
  });
});

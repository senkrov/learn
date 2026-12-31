import { describe, expect, it } from 'vitest';
import { chanceAfterOne, chanceAfterTwo, retest } from '../lessons/retest/retestMath';

describe('retest math', () => {
  it('one positive on a 90% test for a 1-in-100 condition is real only ~8% of the time', () => {
    expect(chanceAfterOne(100, 90)).toBeCloseTo(8.33, 1);
  });

  it('a second separate 90% positive lifts it to ~45%', () => {
    expect(chanceAfterTwo(100, 90, 90)).toBeCloseTo(45, 0);
  });

  it('whole-person counts match the picture: 9 real + 99 false, then 8 real + 10 false', () => {
    const k = retest(1000, 100, 90);
    expect(k).toMatchObject({ real1: 9, false1: 99, positives1: 108, real2: 8, false2: 10, realDropped: 1, falseDropped: 89 });
    expect(k.sharePct).toBeCloseTo(44.4, 1);
  });

  it('the same test again repeats its mistakes, so nobody drops out', () => {
    const k = retest(1000, 100, 90, false);
    expect(k).toMatchObject({ real2: 9, false2: 99, realDropped: 0, falseDropped: 0 });
  });

  it('a more accurate second test helps more', () => {
    expect(chanceAfterTwo(100, 90, 99)).toBeGreaterThan(88);
  });
});

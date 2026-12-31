import { describe, expect, it } from 'vitest';
import { beatenPct, fastestPct, shoppingTrips, unluckyTrips } from '../lessons/other-line/otherLineMath';
import { tryIt } from '../lessons/other-line/model';

describe('other-line math', () => {
  it('with three lines yours is fastest about a third of the time', () => {
    expect(fastestPct(3)).toBeCloseTo(33.33, 1);
    expect(beatenPct(3)).toBeCloseTo(66.67, 1);
  });

  it('100 trips with three lines: 33 wins, 67 losses', () => {
    expect(shoppingTrips(3)).toMatchObject({ wins: 33, losses: 67 });
    expect(shoppingTrips(5)).toMatchObject({ wins: 20, losses: 80 });
  });

  it('50 trips a year with three lines: about 33 unlucky trips', () => {
    expect(unluckyTrips(3, 50)).toBeCloseTo(33.33, 1);
    expect(tryIt({ lines: 3, trips: 50 }).next).toContain('about 33 times');
  });

  it('one line is always the fastest', () => {
    expect(fastestPct(1)).toBe(100);
    expect(tryIt({ lines: 1, trips: 50 }).answer).toBe('100%');
  });
});

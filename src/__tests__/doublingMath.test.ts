import { describe, expect, it } from 'vitest';
import { doublingTimes, grow, quickDouble, yearsToDouble } from '../lessons/doubling/doublingMath';
import { tryIt } from '../lessons/doubling/model';

describe('doubling math', () => {
  it('at 7% a year, money doubles in about 10 years', () => {
    expect(yearsToDouble(7)).toBeCloseTo(10.24, 2);
    expect(quickDouble(7)).toBeCloseTo(10.29, 2);
  });

  it("dividing 72 by the rate stays within 3% of the exact answer from 2% to 12%", () => {
    for (let r = 2; r <= 12; r += 1) expect(Math.abs(quickDouble(r) / yearsToDouble(r) - 1)).toBeLessThan(0.03);
  });

  it('$1,000 at 7% for 30 years becomes about $7,612, after two full doublings', () => {
    expect(Math.round(grow(1000, 7, 30))).toBe(7612);
    expect(doublingTimes(7, 30)).toHaveLength(2);
    expect(doublingTimes(12, 30)).toHaveLength(4);
  });

  it('try it gives years to double and the 30-year result', () => {
    const r = tryIt({ rate: 7, amount: 10000 });
    expect(r.answer).toBe('10.2 years');
    expect(r.next).toContain('$76,123');
  });
});

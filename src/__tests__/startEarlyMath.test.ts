import { describe, expect, it } from 'vitest';
import { balanceAt, balanceCurve, putInBy, savedAfter, twoSavers } from '../lessons/start-early/startEarlyMath';
import { tryIt } from '../lessons/start-early/model';

describe('start-early math', () => {
  it('$400/month ($4,800/year) from 25 to 35 beats $400/month from 35 to 65 at 7%', () => {
    const t = twoSavers(4800, 25, 10, 35, 65, 7);
    expect(t).toMatchObject({ earlyIn: 48000, lateIn: 144000 });
    expect(t.earlyEnd).toBeCloseTo(540176, -2);
    expect(t.lateEnd).toBeCloseTo(485151, -2);
    expect(t.lead).toBeGreaterThan(50000);
  });

  it('nine early years are enough to win; eight are not', () => {
    expect(twoSavers(4800, 25, 9, 35, 65, 7).lead).toBeGreaterThan(0);
    expect(twoSavers(4800, 25, 8, 35, 65, 7).lead).toBeLessThan(0);
  });

  it('the drawn curve and the put-in line agree with the totals', () => {
    expect(balanceCurve(4800, 25, 10, 65, 7)).toBeCloseTo(balanceAt(4800, 25, 10, 65, 7), 4);
    expect(putInBy(4800, 25, 10, 64)).toBe(48000);
    expect(putInBy(4800, 35, 30, 34)).toBe(0);
  });

  it('try it: waiting five years costs far more than the monthly deposits skipped', () => {
    const r = tryIt({ monthly: 400, age: 30, retire: 65 });
    expect(r.answer).toBe(`$${Math.round(savedAfter(4800, 35, 7)).toLocaleString('en-US')}`);
    expect(Math.round(savedAfter(4800, 35, 7) - savedAfter(4800, 30, 7))).toBeGreaterThan(190000);
  });
});

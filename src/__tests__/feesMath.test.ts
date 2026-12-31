import { describe, expect, it } from 'vitest';
import { balance, feeCost } from '../lessons/fees/feesMath';
import { tryIt } from '../lessons/fees/model';

describe('fees math', () => {
  it('$10,000 at 7% for 30 years becomes about $76,123; with a 1% fee about $57,435', () => {
    const c = feeCost(10000, 30, 7, 1);
    expect(c).toMatchObject({ noFee: 76123, withFee: 57435, lost: 18688 });
  });

  it('a 1% fee takes about a quarter of the result after 30 years', () => {
    expect(feeCost(10000, 30, 7, 1).sharePct).toBeCloseTo(24.5, 0);
  });

  it('the share lost grows with time', () => {
    expect(feeCost(10000, 10, 7, 1).sharePct).toBeLessThan(10);
    expect(feeCost(10000, 40, 7, 1).sharePct).toBeGreaterThan(30);
  });

  it('no fee means nothing lost', () => {
    expect(balance(10000, 30, 7, 0)).toBeCloseTo(balance(10000, 30, 7), 6);
    expect(feeCost(10000, 30, 7, 0).lost).toBe(0);
  });

  it('try it reports the dollars lost', () => {
    expect(tryIt({ amount: 10000, years: 30, fee: 1 }).answer).toBe('$18,688');
  });
});

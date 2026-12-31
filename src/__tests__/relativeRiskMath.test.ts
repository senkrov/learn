import { describe, expect, it } from 'vitest';
import { extraPer, newOneIn, perGroup, riskCrowd } from '../lessons/relative-risk/relativeRiskMath';

describe('relative-risk math', () => {
  it('doubling a 1-in-1,000 risk gives 1 in 500', () => {
    expect(newOneIn(1000, 2)).toBe(500);
  });

  it('doubling a 1-in-1,000 risk adds just 1 extra person per 1,000', () => {
    expect(extraPer(1000, 2, 1000)).toBe(1);
    expect(riskCrowd(1000, 1000, 2)).toEqual({ population: 1000, anyway: 1, extra: 1, withRisk: 2, fine: 998 });
  });

  it('the same doubling of a common 1-in-10 risk adds 100 per 1,000', () => {
    expect(riskCrowd(1000, 10, 2)).toMatchObject({ anyway: 100, extra: 100 });
  });

  it('tiny risks are counted per 10,000 or more so there is at least one extra case', () => {
    expect(perGroup(1000, 2)).toBe(1000);
    expect(perGroup(20000, 2)).toBe(100000);
    expect(extraPer(20000, 2, perGroup(20000, 2))).toBe(5);
  });
});

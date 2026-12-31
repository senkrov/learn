import { describe, expect, it } from 'vitest';
import { POLICIES, chanceRightPct, chances, expectedWrong } from '../lessons/made-up/madeUpMath';

describe('made-up math', () => {
  it('from memory, the store’s real return policy gets only 20% (1 in 5)', () => {
    const k = chances(false);
    expect(k.rightPct).toBe(20);
    expect(k.madeUpPct).toBe(80);
    expect(chanceRightPct(POLICIES.length)).toBe(20);
  });

  it('with the receipt pasted in, the real policy gets 96%', () => {
    expect(chances(true).rightPct).toBe(96);
  });

  it('both sets of chances add up to 100%', () => {
    for (const s of [false, true]) expect(chances(s).names.reduce((a, n) => a + n.pct, 0)).toBe(100);
  });

  it('10 questions without a source and 5 believable policies each: about 8 made up', () => {
    expect(expectedWrong(10, chanceRightPct(5))).toBeCloseTo(8, 6);
  });
});

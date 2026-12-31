import { describe, expect, it } from 'vitest';
import { chanceAfterSecondPositive, chanceIfPositive, crowd } from '../lessons/positive-test/positiveTestMath';

describe('positive-test math', () => {
  it('a 90% accurate test for a 1-in-100 condition is right about a positive only ~8% of the time', () => {
    expect(chanceIfPositive(100, 90)).toBeCloseTo(8.33, 1);
  });

  it('whole-person counts match the picture: 10 sick, 9 caught, 99 false alarms in 1,000', () => {
    const k = crowd(1000, 100, 90);
    expect(k).toMatchObject({ sick: 10, caught: 9, falseAlarms: 99, positives: 108 });
    expect(k.realSharePct).toBeCloseTo(8.33, 1);
  });

  it('a second independent positive raises the chance a lot', () => {
    expect(chanceAfterSecondPositive(100, 90)).toBeCloseTo(45, 0);
    expect(chanceAfterSecondPositive(100, 90)).toBeGreaterThan(chanceIfPositive(100, 90) * 5);
  });

  it('common conditions make positives trustworthy', () => {
    expect(chanceIfPositive(2, 90)).toBeCloseTo(90, 5);
  });
});

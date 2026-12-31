import { describe, expect, it } from 'vitest';
import {
  CRASH_ACTORS,
  averageStopForce,
  momentum,
  safetyVerdict,
  stopDistance,
  stopGs,
} from '../lessons/momentum-and-crashes/momentumMath';

describe('momentumMath', () => {
  it('computes momentum as mass times speed', () => {
    expect(momentum(70, 20)).toBe(1400);
    expect(momentum(10000, 2)).toBe(20000);
    expect(momentum(100, 20)).toBe(2000);
  });

  it('cuts stopping force by 10x when stopping time is 10x longer', () => {
    const hard = averageStopForce(70, 20, 0.02);
    const cushioned = averageStopForce(70, 20, 0.2);
    expect(hard).toBeCloseTo(70000, 4);
    expect(cushioned).toBeCloseTo(7000, 4);
    expect(hard / cushioned).toBeCloseTo(10, 6);
  });

  it('computes G-forces and stopping distance consistently', () => {
    expect(stopGs(20, 0.02)).toBeCloseTo(100, 5);
    expect(stopGs(20, 0.2)).toBeCloseTo(10, 5);
    expect(stopDistance(20, 0.2)).toBeCloseTo(2, 5);
  });

  it('maps Gs to plain-English safety tiers', () => {
    expect(safetyVerdict(1.5).tier).toBe('gentle');
    expect(safetyVerdict(8).tier).toBe('firm');
    expect(safetyVerdict(20).tier).toBe('rough');
    expect(safetyVerdict(80).tier).toBe('dangerous');
    expect(CRASH_ACTORS.sedan.massKg).toBe(1500);
  });
});


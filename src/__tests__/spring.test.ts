import { describe, expect, it } from 'vitest';
import {
  Spring1D,
  applyMagneticDetent,
  stepSpring,
} from '../engine/spring';

describe('Analytical spring physics (src/engine/spring.ts)', () => {
  it('converges monotonically without overshoot when critically damped (zeta = 1)', () => {
    let pos = 0;
    let vel = 0;
    const target = 10;
    let settled = false;

    for (let i = 0; i < 120; i += 1) {
      const next = stepSpring(pos, vel, target, 180, 0.016, 1);
      expect(next.pos).toBeGreaterThanOrEqual(pos);
      expect(next.pos).toBeLessThanOrEqual(target);
      pos = next.pos;
      vel = next.vel;
      if (next.settled) {
        settled = true;
        break;
      }
    }

    expect(settled).toBe(true);
    expect(pos).toBeCloseTo(target, 3);
    expect(vel).toBe(0);
  });

  it('oscillates and settles safely when underdamped (zeta = 0.45)', () => {
    const s = new Spring1D(0);
    s.target = 1;
    let maxSeen = 0;

    for (let i = 0; i < 180; i += 1) {
      const v = s.step(0.016, 160, 0.45);
      if (v > maxSeen) maxSeen = v;
    }

    expect(maxSeen).toBeGreaterThan(1.05);
    expect(s.value).toBeCloseTo(1, 2);
  });

  it('remains finite and bounded under huge frame-drop deltas', () => {
    const r = stepSpring(0, 20, 4, 220, 2.0, 0.8);
    expect(Number.isFinite(r.pos)).toBe(true);
    expect(Number.isFinite(r.vel)).toBe(true);
    expect(Math.abs(r.pos - 4)).toBeLessThan(10);
  });

  it('snaps magnetic detents within radius and preserves raw values outside', () => {
    expect(applyMagneticDetent(1.94, [1.08, 1.5, 2.0], 0.14)).toEqual({
      value: 2.0,
      activeDetent: 2.0,
    });
    expect(applyMagneticDetent(1.75, [1.08, 1.5, 2.0], 0.14)).toEqual({
      value: 1.75,
      activeDetent: null,
    });
  });
});

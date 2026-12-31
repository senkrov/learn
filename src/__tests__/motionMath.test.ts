import { describe, expect, it } from 'vitest';
import {
  averageVelocity,
  displacementParts,
  motionState,
  positionAt,
  sampleTrajectory,
  stoppingMetrics,
  turningPointTime,
  velocityAt,
} from '../lessons/motion-first-principles/motionMath';

describe('motionMath (Physics from First Principles 1.1)', () => {
  it('computes position and velocity under constant acceleration', () => {
    expect(positionAt(0, 0, 2, 6)).toBe(36);
    expect(positionAt(5, 4, 0, 3)).toBe(17);
    expect(velocityAt(6, -2, 3)).toBe(0);
    expect(velocityAt(6, -2, 5)).toBe(-4);
  });

  it('decomposes displacement into rectangle (v0*t) and triangle (0.5*a*t^2) matching positionAt', () => {
    const parts = displacementParts(4, 2, 4);
    expect(parts.rectangleArea).toBe(16);
    expect(parts.triangleArea).toBe(16);
    expect(parts.totalDisplacement).toBe(32);
    expect(parts.totalDisplacement).toBeCloseTo(positionAt(0, 4, 2, 4), 8);
    expect(parts.finalVelocity).toBe(12);
  });

  it('computes average velocity equal to midpoint instantaneous velocity for constant acceleration', () => {
    expect(averageVelocity(0, 4, 2, 1, 5)).toBeCloseTo(velocityAt(4, 2, 3), 8);
  });

  it('identifies turning point and qualitative motion phases accurately', () => {
    expect(turningPointTime(6, -2)).toBe(3);
    expect(turningPointTime(4, 0)).toBeNull();
    expect(turningPointTime(4, 2)).toBeNull();

    expect(motionState(6, -2, 1).phase).toBe('slowing-down');
    expect(motionState(6, -2, 3).phase).toBe('turning-point');
    expect(motionState(6, -2, 5).phase).toBe('speeding-up'); // both v and a negative!
    expect(motionState(4, 0, 2).phase).toBe('constant-velocity');
    expect(motionState(0, 0, 2).phase).toBe('resting');
  });

  it('computes stopping time and braking distance for worked example', () => {
    const m = stoppingMetrics(20, -4);
    expect(m.stopTime).toBe(5);
    expect(m.stopDistance).toBe(50);
  });

  it('samples trajectory with expected length and endpoints', () => {
    const pts = sampleTrajectory(6, -2, 8, 40);
    expect(pts).toHaveLength(41);
    expect(pts[0].t).toBe(0);
    expect(pts[40].t).toBe(8);
    expect(pts[40].x).toBeCloseTo(positionAt(0, 6, -2, 8), 8);
  });
});

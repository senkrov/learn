/**
 * Pure 1D kinematics math for "Position, Velocity, and Acceleration".
 * All units are SI: position in meters (m), velocity in m/s, acceleration in m/s², time in s.
 */

export const T_MAX = 8;

export function positionAt(x0: number, v0: number, a: number, t: number): number {
  return x0 + v0 * t + 0.5 * a * t * t;
}

export function velocityAt(v0: number, a: number, t: number): number {
  return v0 + a * t;
}

export function averageVelocity(x0: number, v0: number, a: number, t1: number, t2: number): number {
  if (Math.abs(t2 - t1) < 1e-9) return velocityAt(v0, a, t1);
  return (positionAt(x0, v0, a, t2) - positionAt(x0, v0, a, t1)) / (t2 - t1);
}

/**
 * Geometric decomposition of displacement under constant acceleration:
 * displacement = rectangle area (v0 * t) + triangle area (0.5 * a * t^2).
 */
export function displacementParts(v0: number, a: number, t: number): {
  rectangleArea: number;
  triangleArea: number;
  totalDisplacement: number;
  finalVelocity: number;
} {
  const rectangleArea = v0 * t;
  const triangleArea = 0.5 * a * t * t;
  return {
    rectangleArea,
    triangleArea,
    totalDisplacement: rectangleArea + triangleArea,
    finalVelocity: velocityAt(v0, a, t),
  };
}

/** Returns the time t >= 0 when velocity reaches zero, or null if it never crosses zero for t >= 0. */
export function turningPointTime(v0: number, a: number): number | null {
  if (Math.abs(a) < 1e-9) return null;
  const tZero = -v0 / a;
  if (tZero < 0) return null;
  return tZero;
}

export type MotionPhase =
  | 'resting'
  | 'constant-velocity'
  | 'turning-point'
  | 'speeding-up'
  | 'slowing-down';

export interface MotionState {
  t: number;
  x: number;
  v: number;
  a: number;
  speed: number;
  phase: MotionPhase;
  phaseLabel: string;
  phaseDetail: string;
  turningTime: number | null;
}

export function motionState(v0: number, a: number, t: number): MotionState {
  const x = positionAt(0, v0, a, t);
  const v = velocityAt(v0, a, t);
  const speed = Math.abs(v);
  const turningTime = turningPointTime(v0, a);

  const eps = 0.08;
  let phase: MotionPhase;
  let phaseLabel: string;
  let phaseDetail: string;

  if (Math.abs(a) < 1e-6) {
    if (speed < eps) {
      phase = 'resting';
      phaseLabel = 'At rest';
      phaseDetail = 'Both velocity and acceleration are zero, so position never changes.';
    } else {
      phase = 'constant-velocity';
      phaseLabel = 'Constant velocity';
      phaseDetail = `Acceleration is 0, so velocity stays locked at ${v.toFixed(1)} m/s and position changes steadily.`;
    }
  } else if (speed < eps) {
    phase = 'turning-point';
    phaseLabel = 'Momentarily at rest (turning point)';
    phaseDetail = `Velocity is 0 m/s right now, yet acceleration is still ${a > 0 ? '+' : ''}${a.toFixed(1)} m/s² — pulling velocity across zero.`;
  } else if (v * a > 0) {
    phase = 'speeding-up';
    phaseLabel = 'Speeding up';
    phaseDetail =
      v > 0
        ? 'Velocity and acceleration are both positive, so speed is increasing to the right.'
        : 'Velocity and acceleration are both negative — same sign means speeding up to the left.';
  } else {
    phase = 'slowing-down';
    phaseLabel = 'Slowing down';
    phaseDetail = 'Velocity and acceleration have opposite signs, so acceleration is eating away at speed.';
  }

  return { t, x, v, a, speed, phase, phaseLabel, phaseDetail, turningTime };
}

export interface TrajectoryPoint {
  t: number;
  x: number;
  v: number;
  a: number;
}

export function sampleTrajectory(v0: number, a: number, tMax = T_MAX, steps = 80): TrajectoryPoint[] {
  const pts: TrajectoryPoint[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = (tMax * i) / steps;
    pts.push({
      t,
      x: positionAt(0, v0, a, t),
      v: velocityAt(v0, a, t),
      a,
    });
  }
  return pts;
}

/** Braking worked-example helper: time and distance to stop from v0 under deceleration a (< 0). */
export function stoppingMetrics(v0: number, a: number): { stopTime: number; stopDistance: number } {
  const stopTime = Math.abs(a) < 1e-9 ? Infinity : -v0 / a;
  const stopDistance = Number.isFinite(stopTime) ? positionAt(0, v0, a, stopTime) : Infinity;
  return { stopTime, stopDistance };
}

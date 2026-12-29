export interface SpringStepResult {
  pos: number;
  vel: number;
  settled: boolean;
}

export interface MagneticDetentResult {
  value: number;
  activeDetent: number | null;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function invLerp(a: number, b: number, v: number): number {
  if (Math.abs(b - a) < 1e-9) return 0;
  return clamp((v - a) / (b - a), 0, 1);
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = invLerp(edge0, edge1, x);
  return t * t * (3 - 2 * t);
}

/**
 * Closed-form analytical spring step supporting critically damped (`zeta = 1`)
 * and underdamped (`0 < zeta < 1`) motion. Unconditionally stable across frame drops.
 */
export function stepSpring(
  pos: number,
  vel: number,
  target: number,
  stiffness: number,
  dt: number,
  dampingRatio = 1,
  precision = 0.0008
): SpringStepResult {
  if (!Number.isFinite(target) || stiffness <= 0 || dt <= 0) {
    return { pos: target, vel: 0, settled: true };
  }

  const clampedDt = Math.min(0.064, Math.max(0.0005, dt));
  const x0 = pos - target;
  const v0 = vel;
  const omega0 = Math.sqrt(stiffness);
  const zeta = clamp(dampingRatio, 0.05, 1.5);

  let nextX: number;
  let nextV: number;

  if (Math.abs(zeta - 1) < 1e-4) {
    const expTerm = Math.exp(-omega0 * clampedDt);
    const c2 = v0 + omega0 * x0;
    nextX = target + (x0 + c2 * clampedDt) * expTerm;
    nextV = (v0 - omega0 * c2 * clampedDt) * expTerm;
  } else if (zeta < 1) {
    const omegaD = omega0 * Math.sqrt(1 - zeta * zeta);
    const expTerm = Math.exp(-zeta * omega0 * clampedDt);
    const cosT = Math.cos(omegaD * clampedDt);
    const sinT = Math.sin(omegaD * clampedDt);
    const c2 = (v0 + zeta * omega0 * x0) / omegaD;
    const dx = (x0 * cosT + c2 * sinT) * expTerm;
    nextX = target + dx;
    nextV =
      ((c2 * omegaD - zeta * omega0 * x0) * cosT -
        (x0 * omegaD + zeta * omega0 * c2) * sinT) *
      expTerm;
  } else {
    // Overdamped
    const r = Math.sqrt(zeta * zeta - 1);
    const r1 = -omega0 * (zeta - r);
    const r2 = -omega0 * (zeta + r);
    const c2 = (v0 - r1 * x0) / (r2 - r1);
    const c1 = x0 - c2;
    const e1 = Math.exp(r1 * clampedDt);
    const e2 = Math.exp(r2 * clampedDt);
    nextX = target + c1 * e1 + c2 * e2;
    nextV = c1 * r1 * e1 + c2 * r2 * e2;
  }

  if (Math.abs(nextX - target) <= precision && Math.abs(nextV) <= precision) {
    return { pos: target, vel: 0, settled: true };
  }

  return { pos: nextX, vel: nextV, settled: false };
}

/**
 * Lightweight mutable spring instance designed for 60fps simulation loops
 * without triggering React re-renders.
 */
export class Spring1D {
  value: number;
  velocity = 0;
  target: number;

  constructor(initial: number) {
    this.value = initial;
    this.target = initial;
  }

  snap(v: number): void {
    this.value = v;
    this.target = v;
    this.velocity = 0;
  }

  step(dt: number, stiffness = 175, dampingRatio = 1): number {
    const res = stepSpring(this.value, this.velocity, this.target, stiffness, dt, dampingRatio);
    this.value = res.pos;
    this.velocity = res.vel;
    return res.pos;
  }
}

/**
 * Soft magnetic detent snapping for musical ratios, integer harmonics, or landmark anchors.
 */
export function applyMagneticDetent(
  rawValue: number,
  detents: readonly number[],
  radius: number
): MagneticDetentResult {
  if (radius <= 0 || detents.length === 0 || !Number.isFinite(rawValue)) {
    return { value: rawValue, activeDetent: null };
  }

  let bestDetent: number | null = null;
  let bestDist = Infinity;

  for (const d of detents) {
    const dist = Math.abs(rawValue - d);
    if (dist <= radius && dist < bestDist) {
      bestDist = dist;
      bestDetent = d;
    }
  }

  if (bestDetent !== null) {
    return { value: bestDetent, activeDetent: bestDetent };
  }

  return { value: rawValue, activeDetent: null };
}

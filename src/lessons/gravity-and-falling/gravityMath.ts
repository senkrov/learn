/** Pure physics math for Lesson 1.2: Gravity & Falling Things. */

/** Rounded Earth gravity used throughout the lesson so mental math matches the lab. */
export const G = 10;

export type DropObjectId = 'steel' | 'bowling' | 'phone' | 'parachute' | 'feather';

export interface DropObjectSpec {
  id: DropObjectId;
  label: string;
  massKg: number;
  terminalSpeed: number; // m/s in Earth air
  note: string;
}

export const DROP_OBJECTS: Record<DropObjectId, DropObjectSpec> = {
  steel: {
    id: 'steel',
    label: 'Steel ball',
    massKg: 5,
    terminalSpeed: 90,
    note: 'Dense and smooth: air barely slows it down.',
  },
  bowling: {
    id: 'bowling',
    label: 'Bowling ball',
    massKg: 6,
    terminalSpeed: 70,
    note: 'Heavy and compact: cuts right through the air.',
  },
  phone: {
    id: 'phone',
    label: 'Phone',
    massKg: 0.2,
    terminalSpeed: 25,
    note: 'Flat and light enough to feel noticeable air drag on tall drops.',
  },
  parachute: {
    id: 'parachute',
    label: 'Parachute',
    massKg: 75,
    terminalSpeed: 5,
    note: 'Wide canopy catches huge air, capping speed to a safe landing.',
  },
  feather: {
    id: 'feather',
    label: 'Feather',
    massKg: 0.002,
    terminalSpeed: 1.5,
    note: 'Tiny weight and wide fluff: reaches slow terminal speed almost immediately.',
  },
};

export interface FallState {
  t: number;
  distanceFallen: number;
  heightLeft: number;
  speed: number;
  dragRatio: number; // 0..1 (fraction of gravity balanced by upward air drag)
  landed: boolean;
}

/** Exact time to fall distance H from rest (with or without air resistance). */
export function timeToFall(height: number, airOn: boolean, terminalSpeed: number, g = G): number {
  const h = Math.max(0, height);
  if (h === 0) return 0;
  if (!airOn || !Number.isFinite(terminalSpeed) || terminalSpeed <= 0) {
    return Math.sqrt((2 * h) / g);
  }
  const u = (g * h) / (terminalSpeed * terminalSpeed);
  // acosh(exp(u)) avoids overflow for large u: for u > 20, acosh(e^u) = u + ln(2) to full float precision.
  const arg = u > 20 ? u + Math.LN2 : Math.acosh(Math.exp(u));
  return (terminalSpeed / g) * arg;
}

/** Speed and distance fallen at time t from rest, clamped at ground impact. */
export function fallStateAt(
  height: number,
  t: number,
  airOn: boolean,
  terminalSpeed: number,
  g = G,
): FallState {
  const h = Math.max(0, height);
  const impactT = timeToFall(h, airOn, terminalSpeed, g);
  const clampedT = Math.min(Math.max(0, t), impactT);
  const landed = t >= impactT - 1e-6 && h > 0;

  if (!airOn || !Number.isFinite(terminalSpeed) || terminalSpeed <= 0) {
    const speed = g * clampedT;
    const dist = Math.min(h, 0.5 * g * clampedT * clampedT);
    return {
      t: clampedT,
      distanceFallen: dist,
      heightLeft: Math.max(0, h - dist),
      speed,
      dragRatio: 0,
      landed,
    };
  }

  const x = (g * clampedT) / terminalSpeed;
  const speed = terminalSpeed * Math.tanh(x);
  // ln(cosh(x)) stably computed without overflow
  const lnCosh = x > 20 ? x - Math.LN2 : Math.log(Math.cosh(x));
  const dist = Math.min(h, ((terminalSpeed * terminalSpeed) / g) * lnCosh);
  const dragRatio = Math.min(1, (speed / terminalSpeed) ** 2);

  return {
    t: clampedT,
    distanceFallen: dist,
    heightLeft: Math.max(0, h - dist),
    speed,
    dragRatio,
    landed,
  };
}

/** Impact speed right as the object reaches the ground from height H. */
export function impactSpeed(height: number, airOn: boolean, terminalSpeed: number, g = G): number {
  const tHit = timeToFall(height, airOn, terminalSpeed, g);
  return fallStateAt(height, tHit, airOn, terminalSpeed, g).speed;
}

/** Convert meters per second to miles per hour for intuitive everyday feel. */
export function mpsToMph(mps: number): number {
  return mps * 2.23694;
}

/** Simple vacuum fall distance after t seconds: half of g * t^2. */
export function vacuumDistance(t: number, g = G): number {
  return 0.5 * g * t * t;
}

/** Simple vacuum fall speed after t seconds: g * t. */
export function vacuumSpeed(t: number, g = G): number {
  return g * t;
}


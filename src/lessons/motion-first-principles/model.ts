import { defineModel, fmt, pick } from '../../kit/model';
import {
  T_MAX,
  displacementParts,
  motionState,
  positionAt,
  stoppingMetrics,
  velocityAt,
} from './motionMath';

export interface MotionPreset {
  id: string;
  label: string;
  v0: number;
  a: number;
  t: number;
  note: string;
}

export const MOTION_PRESETS: readonly MotionPreset[] = [
  {
    id: 'toss-reverse',
    label: 'Toss & turn around',
    v0: 6,
    a: -2,
    t: 3,
    note: 'Starts moving forward, pauses for an instant at 3 seconds, then speeds up backward.',
  },
  {
    id: 'cruise',
    label: 'Steady cruise',
    v0: 4,
    a: 0,
    t: 4,
    note: 'Zero acceleration: every second covers the exact same distance.',
  },
  {
    id: 'accelerate',
    label: 'Speed up from rest',
    v0: 0,
    a: 1.5,
    t: 4,
    note: 'Starts stopped; each second covers more ground than the one before.',
  },
  {
    id: 'brake',
    label: 'Brake to a stop',
    v0: 8,
    a: -1.5,
    t: 3.5,
    note: 'Acceleration pushes against the motion until the object stops.',
  },
];

export const WORKED_BRAKE = {
  v0: 20,
  a: -4,
  ...stoppingMetrics(20, -4),
} as const;

export const AREA_DEMO = {
  v0: 4,
  a: 2,
} as const;

export default defineModel({
  spec: {
    objective:
      'Explain position, velocity (speed plus direction), and acceleration in plain everyday terms, read live motion graphs, and understand why doubling speed quadruples stopping distance.',
    misconception:
      'An object paused for an instant must have zero acceleration, and negative acceleration always means slowing down.',
  },
  params: {
    v0: {
      initial: 6,
      min: -8,
      max: 10,
      step: 0.5,
      decimals: 1,
      suffix: ' m/s',
      label: 'Starting speed & direction',
      tone: 'accent',
    },
    a: {
      initial: -2,
      min: -3,
      max: 3,
      step: 0.5,
      decimals: 1,
      suffix: ' m/s each s',
      label: 'Speed change each second (acceleration)',
      tone: 'secondary',
    },
    t: {
      initial: 3,
      min: 0,
      max: T_MAX,
      step: 0.1,
      decimals: 1,
      suffix: ' s',
      label: 'Time elapsed',
      tone: 'fg',
    },
    areaT: {
      initial: 4,
      min: 0.5,
      max: 6,
      step: 0.5,
      decimals: 1,
      suffix: ' s',
      label: 'Time elapsed (distance builder)',
      tone: 'accent',
    },
  },
  derive: (p) => ({
    state: motionState(p.v0, p.a, p.t),
    area: displacementParts(AREA_DEMO.v0, AREA_DEMO.a, p.areaT),
  }),
  recall: [
    {
      id: 'distance-from-rest',
      make: (rng) => {
        const a = pick(rng, [2, 3, 4]);
        const t = pick(rng, [3, 4, 5, 6]);
        const x = positionAt(0, 0, a, t);
        return {
          prompt: `A train starts from a full stop and adds ${a} meters per second to its speed every second for ${t} seconds. How many meters does it travel?`,
          answer: x,
          tolerance: 0.2,
          decimals: 0,
          suffix: ' m',
          explain: `Its speed climbs smoothly from 0 to ${a * t} meters per second, so its average speed is ${(a * t) / 2} meters per second. Multiply by ${t} seconds to get ${fmt(x)} meters.`,
        };
      },
    },
    {
      id: 'braking-distance',
      make: (rng) => {
        const aMag = pick(rng, [2, 4, 5]);
        const stopT = pick(rng, [3, 4, 5]);
        const v0 = aMag * stopT;
        const dist = positionAt(0, v0, -aMag, stopT);
        return {
          prompt: `A car moving at ${v0} meters per second brakes steadily, losing ${aMag} meters per second of speed each second until it stops. How many meters does it travel while stopping?`,
          answer: dist,
          tolerance: 0.5,
          decimals: 0,
          suffix: ' m',
          explain: `It takes ${v0} ÷ ${aMag} = ${stopT} seconds to stop. Its average speed while braking is half of ${v0}, or ${v0 / 2} meters per second, so stopping distance is ${v0 / 2} × ${stopT} = ${fmt(dist)} meters.`,
        };
      },
    },
    {
      id: 'velocity-after-time',
      make: (rng) => {
        const v0 = pick(rng, [4, 6, 8, 10]);
        const a = pick(rng, [-2, -3, 2]);
        const t = pick(rng, [3, 4, 5]);
        const v = velocityAt(v0, a, t);
        return {
          prompt: `An object starts moving at ${v0} meters per second and its velocity changes by ${a} meters per second every second. What is its velocity after ${t} seconds?`,
          answer: v,
          tolerance: 0.1,
          decimals: 0,
          suffix: ' m/s',
          explain: `Add ${a} meters per second for each of the ${t} seconds: ${v0} + (${a} × ${t}) = ${fmt(v)} meters per second.`,
        };
      },
    },
  ],
});

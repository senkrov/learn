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
    label: 'Toss & reverse',
    v0: 6,
    a: -2,
    t: 3,
    note: 'Starts moving right, pauses at t = 3 s while a = −2 m/s², then speeds up left.',
  },
  {
    id: 'cruise',
    label: 'Constant cruise',
    v0: 4,
    a: 0,
    t: 4,
    note: 'Zero acceleration: equal 1-second strobe steps and a straight x(t) line.',
  },
  {
    id: 'accelerate',
    label: 'Accelerate from rest',
    v0: 0,
    a: 1.5,
    t: 4,
    note: 'Starts at v = 0; each second covers more ground than the last (curved parabola).',
  },
  {
    id: 'brake',
    label: 'Brake to a stop',
    v0: 8,
    a: -1.5,
    t: 3.5,
    note: 'Opposite signs of v and a eat away at speed until the puck stops.',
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
      'Explain position, velocity, and acceleration as linked rates of change, interpret x-t and v-t graphs via slope and area, and solve constant-acceleration motion problems from first principles.',
    misconception:
      'An object with zero velocity must have zero acceleration, and negative acceleration always means slowing down.',
  },
  params: {
    v0: {
      initial: 6,
      min: -8,
      max: 10,
      step: 0.5,
      decimals: 1,
      suffix: ' m/s',
      label: 'Initial velocity v₀',
      tone: 'accent',
    },
    a: {
      initial: -2,
      min: -3,
      max: 3,
      step: 0.5,
      decimals: 1,
      suffix: ' m/s²',
      label: 'Acceleration a',
      tone: 'secondary',
    },
    t: {
      initial: 3,
      min: 0,
      max: T_MAX,
      step: 0.1,
      decimals: 1,
      suffix: ' s',
      label: 'Time t',
      tone: 'fg',
    },
    areaT: {
      initial: 4,
      min: 0.5,
      max: 6,
      step: 0.5,
      decimals: 1,
      suffix: ' s',
      label: 'Elapsed time t (area explorer)',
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
          prompt: `A cart starts from rest (v₀ = 0) and accelerates at ${a} m/s² for ${t} seconds. How many meters does it travel?`,
          answer: x,
          tolerance: 0.2,
          decimals: 0,
          suffix: ' m',
          explain: `Its velocity grows linearly from 0 to ${a * t} m/s. The area of that velocity triangle is ½ × ${t} × ${a * t} = ${fmt(x)} m (same as ½at²).`,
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
          prompt: `A car moving at ${v0} m/s brakes at −${aMag} m/s² until it stops. How far (in meters) does it travel while stopping?`,
          answer: dist,
          tolerance: 0.5,
          decimals: 0,
          suffix: ' m',
          explain: `It takes ${v0} ÷ ${aMag} = ${stopT} s to reach 0 m/s. Its average velocity while braking is ${v0 / 2} m/s, so distance = ${v0 / 2} × ${stopT} = ${fmt(dist)} m.`,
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
          prompt: `An object starts with velocity ${v0} m/s and has constant acceleration ${a} m/s². What is its velocity (in m/s) after ${t} seconds?`,
          answer: v,
          tolerance: 0.1,
          decimals: 0,
          suffix: ' m/s',
          explain: `Velocity changes by ${a} m/s every second: v = ${v0} + (${a}) × ${t} = ${fmt(v)} m/s.`,
        };
      },
    },
  ],
});

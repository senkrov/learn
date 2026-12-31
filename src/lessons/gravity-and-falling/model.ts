import { defineModel, fmt, pick } from '../../kit/model';
import {
  DROP_OBJECTS,
  G,
  fallStateAt,
  impactSpeed,
  mpsToMph,
  timeToFall,
  vacuumDistance,
  vacuumSpeed,
  type DropObjectId,
} from './gravityMath';

export const COMPARE_LIST: readonly DropObjectId[] = ['feather', 'phone', 'parachute', 'bowling'];

export interface DropPreset {
  id: string;
  label: string;
  height: number;
  compareIndex: number;
  airOn: boolean;
  note: string;
}

export const DROP_PRESETS: readonly DropPreset[] = [
  {
    id: 'vacuum-feather',
    label: 'Vacuum: ball vs. feather',
    height: 45,
    compareIndex: 0,
    airOn: false,
    note: 'No air at all: the steel ball and the feather drop side by side and land together at 3.0 seconds.',
  },
  {
    id: 'air-feather',
    label: 'In air: ball vs. feather',
    height: 45,
    compareIndex: 0,
    airOn: true,
    note: 'Turn air back on: the feather hits its slow top speed almost instantly while the steel ball rockets down.',
  },
  {
    id: 'phone-balcony',
    label: 'Phone off a balcony',
    height: 20,
    compareIndex: 1,
    airOn: true,
    note: 'From 20 meters up, a phone falls for about 2 seconds and hits around 18 m/s (40 mph).',
  },
  {
    id: 'parachute-drop',
    label: 'Parachute landing',
    height: 60,
    compareIndex: 2,
    airOn: true,
    note: 'A wide chute catches enough air to cap the landing speed at a gentle 5 m/s (11 mph).',
  },
];

export const PHONE_DROP_EXAMPLES = {
  pocket: { height: 1, speed: impactSpeed(1, false, 999), mph: mpsToMph(impactSpeed(1, false, 999)) },
  balcony: { height: 5, speed: impactSpeed(5, false, 999), mph: mpsToMph(impactSpeed(5, false, 999)) },
  roof: { height: 20, speed: impactSpeed(20, false, 999), mph: mpsToMph(impactSpeed(20, false, 999)) },
} as const;

export default defineModel({
  spec: {
    objective:
      'Explain why all objects fall together without air, how falling speed grows each second, and how air drag creates a steady terminal speed.',
    misconception:
      'Heavier objects naturally fall faster than lighter ones, and falling objects keep speeding up forever even in air.',
  },
  params: {
    height: {
      initial: 45,
      min: 1,
      max: 80,
      step: 1,
      suffix: ' m',
      label: 'Drop height',
      tone: 'accent',
    },
    time: {
      initial: 1.5,
      min: 0,
      max: 8,
      step: 0.05,
      decimals: 2,
      suffix: ' s',
      label: 'Elapsed time',
      tone: 'muted',
    },
    airOn: {
      initial: true,
      label: 'Air resistance',
      on: 'Air ON',
      off: 'Vacuum (No Air)',
      tone: 'secondary',
    },
    compareIndex: {
      initial: 0,
      min: 0,
      max: COMPARE_LIST.length - 1,
      step: 1,
      label: 'Compare with',
      tone: 'secondary',
    },
  },
  derive: (p) => {
    const compareId = COMPARE_LIST[Math.round(p.compareIndex)] ?? 'feather';
    const compareSpec = DROP_OBJECTS[compareId];
    const steelSpec = DROP_OBJECTS.steel;

    const steelImpactT = timeToFall(p.height, p.airOn, steelSpec.terminalSpeed, G);
    const compareImpactT = timeToFall(p.height, p.airOn, compareSpec.terminalSpeed, G);

    const steel = fallStateAt(p.height, p.time, p.airOn, steelSpec.terminalSpeed, G);
    const compare = fallStateAt(p.height, p.time, p.airOn, compareSpec.terminalSpeed, G);

    return {
      compareId,
      steel,
      compare,
      compareSpec,
      steelImpactT,
      compareImpactT,
      steelImpactSpeed: impactSpeed(p.height, p.airOn, steelSpec.terminalSpeed, G),
      compareImpactSpeed: impactSpeed(p.height, p.airOn, compareSpec.terminalSpeed, G),
      maxTime: Math.min(12, Math.max(steelImpactT, Math.min(compareImpactT, 12))),
    };
  },
  recall: [
    {
      id: 'fall-speed-after-t',
      make: (rng) => {
        const t = pick(rng, [2, 3, 4, 5]);
        const ans = vacuumSpeed(t);
        return {
          prompt: `In a vacuum (no air), gravity adds 10 meters per second of speed every second. How fast is a dropped stone moving after ${t} seconds?`,
          answer: ans,
          tolerance: 0.5,
          suffix: ' m/s',
          explain: `Start from 0 and add 10 each second for ${t} seconds: 10 × ${t} = ${fmt(ans)} meters per second.`,
        };
      },
    },
    {
      id: 'fall-distance-after-t',
      make: (rng) => {
        const t = pick(rng, [1, 2, 3, 4]);
        const vEnd = vacuumSpeed(t);
        const ans = vacuumDistance(t);
        return {
          prompt: `Ignoring air, a rock falls from rest for ${t} second${t === 1 ? '' : 's'} (reaching ${vEnd} m/s). How many meters does it fall?`,
          answer: ans,
          tolerance: 0.5,
          suffix: ' m',
          explain: `Its average speed from 0 to ${vEnd} m/s is ${vEnd / 2} m/s. Multiply by ${t} second${t === 1 ? '' : 's'}: ${vEnd / 2} × ${t} = ${fmt(ans)} meters.`,
        };
      },
    },
  ],
});


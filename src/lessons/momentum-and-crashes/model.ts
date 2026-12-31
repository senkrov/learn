import { defineModel, fmt, pick } from '../../kit/model';
import {
  CRASH_ACTORS,
  averageStopForce,
  momentum,
  safetyVerdict,
  stopDistance,
  stopGs,
  type CrashActorId,
} from './momentumMath';

export const ACTOR_LIST: readonly CrashActorId[] = ['person', 'sedan', 'truck'];

export interface CrashPreset {
  id: string;
  label: string;
  actorIndex: number;
  speed: number;
  stopTime: number;
  note: string;
}

export const CRASH_PRESETS: readonly CrashPreset[] = [
  {
    id: 'bare-dashboard',
    label: 'Hard slam (no cushion)',
    actorIndex: 0,
    speed: 20,
    stopTime: 0.02,
    note: 'Stopping from 20 m/s in 0.02 seconds creates a brutal 100 G spike.',
  },
  {
    id: 'airbag-crumple',
    label: 'Seatbelt + airbag',
    actorIndex: 0,
    speed: 20,
    stopTime: 0.2,
    note: 'Same speed, 10× longer stop: force drops to one-tenth (10 Gs, survivable!).',
  },
  {
    id: 'bent-knees',
    label: 'Jump landing (bent knees)',
    actorIndex: 0,
    speed: 6,
    stopTime: 0.3,
    note: 'Bending your knees stretches the landing to 0.3 s — a gentle 2 G stop.',
  },
  {
    id: 'heavy-truck',
    label: 'Slow heavy truck',
    actorIndex: 2,
    speed: 8,
    stopTime: 0.4,
    note: 'Even at just 8 m/s, a 10,000 kg truck packs huge momentum and stopping force.',
  },
];

export const WORKED_CRUMPLE = {
  mass: 70,
  speed: 20,
  momentum: momentum(70, 20),
  hardTime: 0.02,
  hardForce: averageStopForce(70, 20, 0.02),
  hardGs: stopGs(20, 0.02),
  softTime: 0.2,
  softForce: averageStopForce(70, 20, 0.2),
  softGs: stopGs(20, 0.2),
} as const;

export default defineModel({
  spec: {
    objective:
      'Explain momentum as how hard a moving object is to stop, and show why stretching stopping time dramatically cuts crash force.',
    misconception:
      'Crash force depends only on speed, or safety gear like airbags and helmets work by making you lighter.',
  },
  params: {
    actorIndex: {
      initial: 0,
      min: 0,
      max: ACTOR_LIST.length - 1,
      step: 1,
      label: 'Moving object',
      tone: 'accent',
    },
    speed: {
      initial: 20,
      min: 2,
      max: 30,
      step: 1,
      suffix: ' m/s',
      label: 'Impact speed',
      tone: 'accent',
    },
    stopTime: {
      initial: 0.2,
      min: 0.02,
      max: 0.6,
      step: 0.02,
      decimals: 2,
      suffix: ' s',
      label: 'Stopping time (cushion)',
      tone: 'secondary',
    },
  },
  derive: (p) => {
    const actorId = ACTOR_LIST[Math.round(p.actorIndex)] ?? 'person';
    const spec = CRASH_ACTORS[actorId];
    const mom = momentum(spec.massKg, p.speed);
    const force = averageStopForce(spec.massKg, p.speed, p.stopTime);
    const gs = stopGs(p.speed, p.stopTime);
    const dist = stopDistance(p.speed, p.stopTime);
    const verdict = safetyVerdict(gs);
    return {
      actorId,
      spec,
      momentum: mom,
      force,
      gs,
      dist,
      verdict,
    };
  },
  recall: [
    {
      id: 'momentum-product',
      make: (rng) => {
        const mass = pick(rng, [50, 80, 100, 200]);
        const speed = pick(rng, [4, 5, 10, 12]);
        const ans = momentum(mass, speed);
        return {
          prompt: `An object weighs ${mass} kg and moves at ${speed} m/s. What is its momentum (heaviness × speed)?`,
          answer: ans,
          tolerance: 0.5,
          suffix: ' kg·m/s',
          explain: `Multiply heaviness by speed: ${mass} × ${speed} = ${fmt(ans)} kg·m/s.`,
        };
      },
    },
    {
      id: 'stop-force-time',
      make: (rng) => {
        const mom = pick(rng, [1000, 2000, 4000, 6000]);
        const dt = pick(rng, [0.5, 1, 2, 4]);
        const ans = mom / dt;
        return {
          prompt: `A moving object carries ${mom} units of momentum and is brought to a smooth stop in ${dt} second${dt === 1 ? '' : 's'}. What is the average stopping force?`,
          answer: ans,
          tolerance: 1,
          suffix: ' N',
          explain: `Divide total momentum by stopping time: ${mom} ÷ ${dt} = ${fmt(ans)} N.`,
        };
      },
    },
  ],
});


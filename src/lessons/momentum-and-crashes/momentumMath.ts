/** Pure physics math for Lesson 1.3: Momentum & Why Crashes Hurt. */

export type CrashActorId = 'person' | 'sedan' | 'truck';

export interface CrashActorSpec {
  id: CrashActorId;
  label: string;
  massKg: number;
  note: string;
}

export const CRASH_ACTORS: Record<CrashActorId, CrashActorSpec> = {
  person: {
    id: 'person',
    label: 'Person (70 kg)',
    massKg: 70,
    note: 'Jumping off a wall or riding inside a car.',
  },
  sedan: {
    id: 'sedan',
    label: 'Sedan (1,500 kg)',
    massKg: 1500,
    note: 'Typical family car at city or highway speed.',
  },
  truck: {
    id: 'truck',
    label: 'Loaded truck (10,000 kg)',
    massKg: 10000,
    note: 'Huge mass means huge momentum even at slow speeds.',
  },
};

/** Momentum = mass (kg) * speed (m/s). */
export function momentum(massKg: number, speedMps: number): number {
  return Math.max(0, massKg) * Math.max(0, speedMps);
}

/** Average stopping force (Newtons) to bring an object to rest in stopTimeSec seconds. */
export function averageStopForce(massKg: number, speedMps: number, stopTimeSec: number): number {
  const dt = Math.max(0.001, stopTimeSec);
  return momentum(massKg, speedMps) / dt;
}

/** Average deceleration expressed in Earth Gs (using g = 10 m/s^2 to match Lesson 1.2). */
export function stopGs(speedMps: number, stopTimeSec: number, g = 10): number {
  const dt = Math.max(0.001, stopTimeSec);
  return Math.max(0, speedMps) / (dt * g);
}

/** Distance traveled while smoothly decelerating from speedMps to 0 in stopTimeSec seconds. */
export function stopDistance(speedMps: number, stopTimeSec: number): number {
  return 0.5 * Math.max(0, speedMps) * Math.max(0, stopTimeSec);
}

export type SafetyTier = 'gentle' | 'firm' | 'rough' | 'dangerous';

export interface SafetyVerdict {
  tier: SafetyTier;
  label: string;
  detail: string;
}

/** Plain-English feel of a deceleration measured in Gs. */
export function safetyVerdict(gs: number): SafetyVerdict {
  if (gs < 3) {
    return {
      tier: 'gentle',
      label: 'Gentle stop',
      detail: 'Feels like firm braking or a playful hop.',
    };
  }
  if (gs < 12) {
    return {
      tier: 'firm',
      label: 'Firm jolt (survivable)',
      detail: 'Like a seatbelt + airbag stop: bruising, not fatal.',
    };
  }
  if (gs < 30) {
    return {
      tier: 'rough',
      label: 'Severe impact',
      detail: 'High risk of injury without extra cushioning.',
    };
  }
  return {
    tier: 'dangerous',
    label: 'Dangerous slam',
    detail: 'Way too much momentum dumped in too little time.',
  };
}


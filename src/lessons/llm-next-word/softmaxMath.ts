import { clamp, lerp } from '../../engine';

export interface CandidateToken {
  token: string;
  logit: number;
  isVerifiedTruth?: boolean;
  isHallucination?: boolean;
}

/**
 * Numerically stable temperature-scaled Softmax:
 *   P(i) = exp((z_i - maxZ) / T) / sum_j exp((z_j - maxZ) / T)
 */
export function computeSoftmax(
  logits: readonly number[],
  temperature: number
): number[] {
  if (logits.length === 0) return [];
  const t = clamp(temperature, 0.05, 3.0);
  let maxLogit = -Infinity;
  for (const z of logits) {
    if (z > maxLogit) maxLogit = z;
  }
  const exps = logits.map((z) => Math.exp((z - maxLogit) / t));
  const sum = exps.reduce((acc, v) => acc + v, 0);
  if (sum <= 0 || !Number.isFinite(sum)) {
    return logits.map(() => 1 / logits.length);
  }
  return exps.map((v) => v / sum);
}

export const STAGE1_PROMPT_TOKENS = ['At', 'high', 'altitude,', 'water', 'boils'] as const;

export const STAGE1_CANDIDATES: readonly CandidateToken[] = [
  { token: 'below', logit: 4.0 },
  { token: 'slightly', logit: 2.0 },
  { token: 'faster', logit: 1.0 },
  { token: 'around', logit: 0.5 },
  { token: 'upward', logit: 0.0, isHallucination: true },
];

export type ContextScenarioId = 'altitude' | 'ambiguous';

export interface ContextScenario {
  id: ContextScenarioId;
  label: string;
  promptTokens: readonly string[];
  attentionWeights: readonly number[];
  candidates: readonly CandidateToken[];
}

export const STAGE2_SCENARIOS: Record<ContextScenarioId, ContextScenario> = {
  altitude: {
    id: 'altitude',
    label: 'Clear Physics Clue',
    promptTokens: ['At', 'high', 'altitude,', 'water', 'boils'],
    attentionWeights: [0.06, 0.24, 0.42, 0.12, 0.16],
    candidates: STAGE1_CANDIDATES,
  },
  ambiguous: {
    id: 'ambiguous',
    label: 'Obscure Fact (No Source)',
    promptTokens: ['Case', 'Arden', 'v.', 'Kelso', 'held'],
    attentionWeights: [0.14, 0.31, 0.08, 0.29, 0.18],
    candidates: [
      { token: 'cities', logit: 2.1, isHallucination: true },
      { token: 'patents', logit: 1.9, isHallucination: true },
      { token: 'tenants', logit: 1.7, isHallucination: true },
      { token: 'banks', logit: 1.4, isHallucination: true },
      { token: 'vessels', logit: 1.1, isHallucination: true },
    ],
  },
};

export interface GroundingMissionMetrics {
  groundingPct: number;
  temperature: number;
  candidates: Array<CandidateToken & { probPct: number }>;
  verifiedProbPct: number;
  hallucinationRiskPct: number;
  verifiedSolved: boolean;
  hallucinationSolved: boolean;
  solved: boolean;
}

export const MISSION_MIN_VERIFIED_PCT = 92;
export const MISSION_MAX_HALLUCINATION_PCT = 3;

const UNGROUNDED_HARBOR_LOGITS = [1.8, 2.35, 1.95, 1.5, 1.15] as const;
const GROUNDED_HARBOR_LOGITS = [5.6, 1.35, 1.1, 0.7, 0.4] as const;
const HARBOR_TOKENS = [
  { token: '$25,000', isVerifiedTruth: true },
  { token: '$10,000', isHallucination: true },
  { token: '$250,000', isHallucination: true },
  { token: 'revocation', isHallucination: true },
  { token: '90-day', isHallucination: true },
] as const;

export function computeGroundingMission(
  groundingPct: number,
  temperature: number
): GroundingMissionMetrics {
  const g = clamp(groundingPct, 0, 100) / 100;
  const temp = clamp(temperature, 0.1, 1.8);

  const logits = HARBOR_TOKENS.map((_, idx) =>
    lerp(UNGROUNDED_HARBOR_LOGITS[idx], GROUNDED_HARBOR_LOGITS[idx], g)
  );
  const probs = computeSoftmax(logits, temp);

  const candidates = HARBOR_TOKENS.map((item, idx) => ({
    ...item,
    logit: logits[idx],
    probPct: probs[idx] * 100,
  }));

  const verifiedProbPct = candidates[0].probPct;
  const hallucinationRiskPct = Math.max(0, 100 - verifiedProbPct);

  const verifiedSolved = verifiedProbPct >= MISSION_MIN_VERIFIED_PCT;
  const hallucinationSolved = hallucinationRiskPct <= MISSION_MAX_HALLUCINATION_PCT;

  return {
    groundingPct: clamp(groundingPct, 0, 100),
    temperature: temp,
    candidates,
    verifiedProbPct,
    hallucinationRiskPct,
    verifiedSolved,
    hallucinationSolved,
    solved: verifiedSolved && hallucinationSolved,
  };
}

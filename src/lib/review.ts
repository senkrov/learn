import type { ReviewCardRecord } from '../types/curriculum';

/** Days until the next review once a card reaches box `i` (Leitner schedule). */
export const REVIEW_INTERVAL_DAYS = [1, 3, 7, 21, 60] as const;
export const MAX_REVIEW_BOX = REVIEW_INTERVAL_DAYS.length - 1;

const DAY_MS = 24 * 60 * 60 * 1000;

export function addDays(now: Date, days: number): string {
  return new Date(now.getTime() + days * DAY_MS).toISOString();
}

export function reviewCardKey(labId: string, promptId: string): string {
  return `${labId}:${promptId}`;
}

/** Adds any missing cards in box 0, due one day out. Existing cards are untouched. */
export function enrollCards(
  cards: Record<string, ReviewCardRecord>,
  keys: string[],
  now: Date = new Date()
): Record<string, ReviewCardRecord> {
  let changed = false;
  const next = { ...cards };
  for (const key of keys) {
    if (!next[key]) {
      next[key] = { box: 0, due: addDays(now, REVIEW_INTERVAL_DAYS[0]), seen: 0, correct: 0 };
      changed = true;
    }
  }
  return changed ? next : cards;
}

/** Correct answers climb one box; a miss drops the card back to box 0. */
export function scheduleAnswer(
  card: ReviewCardRecord | undefined,
  correct: boolean,
  now: Date = new Date()
): ReviewCardRecord {
  const prev = card ?? { box: 0, due: now.toISOString(), seen: 0, correct: 0 };
  const box = correct ? Math.min(MAX_REVIEW_BOX, prev.box + 1) : 0;
  return {
    box,
    due: addDays(now, REVIEW_INTERVAL_DAYS[box]),
    seen: prev.seen + 1,
    correct: prev.correct + (correct ? 1 : 0),
    lastAnsweredAt: now.toISOString(),
  };
}

export function dueCardKeys(
  cards: Record<string, ReviewCardRecord> | undefined,
  now: Date = new Date()
): string[] {
  if (!cards) return [];
  return Object.entries(cards)
    .filter(([, c]) => new Date(c.due).getTime() <= now.getTime())
    .sort((a, b) => a[1].due.localeCompare(b[1].due))
    .map(([k]) => k);
}

export function nextDueDate(cards: Record<string, ReviewCardRecord> | undefined): string | null {
  if (!cards) return null;
  let min: string | null = null;
  for (const c of Object.values(cards)) {
    if (!min || c.due < min) min = c.due;
  }
  return min;
}

/** Deterministic PRNG so a recall prompt keeps the same numbers until it is answered. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

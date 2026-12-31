import { describe, expect, it } from 'vitest';
import {
  REVIEW_INTERVAL_DAYS,
  dueCardKeys,
  enrollCards,
  mulberry32,
  scheduleAnswer,
} from '../lib/review';
import {
  createDefaultProgressStore,
  getActiveLearner,
  recordEstimate,
  recordReviewAnswer,
  validateAndNormalizeProgress,
} from '../lib/progressStore';
import { LABS } from '../data/curriculum';

const NOW = new Date('2026-06-01T12:00:00.000Z');
const DAY = 86_400_000;

describe('spaced review scheduling', () => {
  it('enrolls new cards due one day out and leaves existing cards alone', () => {
    const cards = enrollCards({}, ['a:x', 'a:y'], NOW);
    expect(Object.keys(cards)).toEqual(['a:x', 'a:y']);
    expect(new Date(cards['a:x'].due).getTime() - NOW.getTime()).toBe(REVIEW_INTERVAL_DAYS[0] * DAY);
    const again = enrollCards(cards, ['a:x'], NOW);
    expect(again).toBe(cards);
  });

  it('climbs one box on a correct answer and resets on a miss', () => {
    let card = scheduleAnswer(undefined, true, NOW);
    expect(card.box).toBe(1);
    card = scheduleAnswer(card, true, NOW);
    expect(card.box).toBe(2);
    expect(new Date(card.due).getTime() - NOW.getTime()).toBe(REVIEW_INTERVAL_DAYS[2] * DAY);
    card = scheduleAnswer(card, false, NOW);
    expect(card.box).toBe(0);
    expect(card.seen).toBe(3);
    expect(card.correct).toBe(2);
  });

  it('lists only due cards, oldest first', () => {
    const cards = {
      'a:late': { box: 0, due: new Date(NOW.getTime() - 2 * DAY).toISOString(), seen: 0, correct: 0 },
      'a:soon': { box: 0, due: new Date(NOW.getTime() - DAY).toISOString(), seen: 0, correct: 0 },
      'a:future': { box: 0, due: new Date(NOW.getTime() + DAY).toISOString(), seen: 0, correct: 0 },
    };
    expect(dueCardKeys(cards, NOW)).toEqual(['a:late', 'a:soon']);
  });

  it('seeded PRNG is deterministic', () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});

describe('progress store: calibration + review', () => {
  const lesson = LABS.find((l) => l.checkpoints.some((c) => c.kind === 'predict'))!;
  const predictId = lesson.checkpoints.find((c) => c.kind === 'predict')!.id;

  it('recordEstimate passes the checkpoint, stores calibration, and enrolls recall cards', () => {
    const store = recordEstimate(createDefaultProgressStore(), lesson, predictId, 50, 8.3, ['x:a', 'x:b'], NOW);
    const learner = getActiveLearner(store);
    expect(learner.checkpointAnswers[predictId].passed).toBe(true);
    expect(learner.calibration?.[predictId]).toMatchObject({ estimate: 50, actual: 8.3 });
    expect(Object.keys(learner.review ?? {})).toEqual(['x:a', 'x:b']);
  });

  it('recordReviewAnswer schedules the card', () => {
    const store = recordReviewAnswer(createDefaultProgressStore(), 'x:a', true, NOW);
    expect(getActiveLearner(store).review?.['x:a'].box).toBe(1);
  });

  it('round-trips through validation and drops malformed optional entries', () => {
    let store = recordEstimate(createDefaultProgressStore(), lesson, predictId, 40, 8.3, ['x:a'], NOW);
    const raw = JSON.parse(JSON.stringify(store));
    const learnerId = raw.activeLearnerId;
    raw.learners[learnerId].review['x:bad'] = { box: 'nope' };
    const res = validateAndNormalizeProgress(raw);
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    store = res.data;
    const learner = getActiveLearner(store);
    expect(learner.calibration?.[predictId].estimate).toBe(40);
    expect(learner.review?.['x:a']).toBeDefined();
    expect(learner.review?.['x:bad']).toBeUndefined();
  });

  it('still accepts stores written before calibration/review existed', () => {
    const legacy = JSON.parse(JSON.stringify(createDefaultProgressStore()));
    const res = validateAndNormalizeProgress(legacy);
    expect(res.ok).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import {
  createDefaultProgressStore,
  recordStepCheckpointWithXp,
  setExplainStylePreference,
  validateAndNormalizeProgress,
} from '../lib/progressStore';
import { mergeLearnerProgress } from '../lib/xp';

describe('explanation style preference', () => {
  it('defaults to no stored style (treated as standard) and saves a chosen style', () => {
    const store = createDefaultProgressStore();
    expect(store.learners.default.explainStyle).toBeUndefined();
    const next = setExplainStylePreference(store, 'game');
    expect(next.learners.default.explainStyle).toBe('game');
  });

  it('keeps a valid saved style when loading and drops an unknown one', () => {
    const base = createDefaultProgressStore();
    const raw = JSON.parse(JSON.stringify(base));
    raw.learners.default.explainStyle = 'simpler';
    const ok = validateAndNormalizeProgress(raw);
    expect(ok.ok && ok.data.learners.default.explainStyle).toBe('simpler');

    raw.learners.default.explainStyle = 'pirate';
    const bad = validateAndNormalizeProgress(raw);
    expect(bad.ok && bad.data.learners.default.explainStyle).toBeUndefined();
  });

  it('never changes XP or completed steps when the style changes', () => {
    const store = createDefaultProgressStore();
    const withStyle = setExplainStylePreference(store, 'simpler');
    expect(withStyle.learners.default.xp ?? 0).toBe(store.learners.default.xp ?? 0);
    expect(withStyle.learners.default.completedSteps ?? {}).toEqual(store.learners.default.completedSteps ?? {});
    expect(withStyle.learners.default.checkpointAnswers).toEqual(store.learners.default.checkpointAnswers);
  });

  it('merges the style on account sync: local choice wins, otherwise the account copy', () => {
    const base = createDefaultProgressStore().learners.default;
    expect(mergeLearnerProgress({ ...base, explainStyle: 'game' }, { ...base, explainStyle: 'simpler' }).explainStyle).toBe('game');
    expect(mergeLearnerProgress({ ...base }, { ...base, explainStyle: 'simpler' }).explainStyle).toBe('simpler');
    expect(mergeLearnerProgress({ ...base }, { ...base }).explainStyle).toBeUndefined();
  });

  it('step checkpoints still award XP independently of the style', () => {
    const store = setExplainStylePreference(createDefaultProgressStore(), 'game');
    const lesson = { id: 'motion-first-principles', status: 'live', checkpoints: [] } as unknown as Parameters<typeof recordStepCheckpointWithXp>[1];
    const outcome = recordStepCheckpointWithXp(store, lesson, 'step-1');
    expect(outcome.xpAwarded).toBe(10);
    expect(outcome.store.learners.default.explainStyle).toBe('game');
  });
});

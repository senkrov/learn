import { describe, expect, it } from 'vitest';
import { allRightPct, answers, expectedWrong, factsUntilHalf } from '../lessons/long-answers/longAnswersMath';

describe('long-answers math', () => {
  it('98% per fact over 30 facts is only about 55% fully right', () => {
    expect(allRightPct(98, 30)).toBeCloseTo(54.5, 1);
  });

  it('whole-answer counts match the picture: 55 of 100 fully right', () => {
    expect(answers(100, 98, 30)).toMatchObject({ fullyRight: 55, withMistake: 45 });
  });

  it('expects 0.6 wrong facts in a 30-fact answer at 98%', () => {
    expect(expectedWrong(98, 30)).toBeCloseTo(0.6, 6);
  });

  it('at 98% per fact, about 34 facts make it a coin flip', () => {
    expect(factsUntilHalf(98)).toBeCloseTo(34.3, 1);
    expect(allRightPct(98, 1)).toBeCloseTo(98, 6);
  });
});

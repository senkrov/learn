import { describe, expect, it } from 'vitest';
import { line, lineWait, servingTimes } from '../lessons/line-wait/lineWaitMath';
import { tryIt } from '../lessons/line-wait/model';

describe('line-wait math', () => {
  it('six people, four minutes each, two counters: about 12 minutes', () => {
    expect(lineWait(6, 4, 2)).toBe(12);
    expect(line(6, 4, 2)).toMatchObject({ waitMin: 12, totalMin: 24, yourStart: 12, yourCounter: 0 });
  });

  it('one counter means all the work lands on it', () => {
    expect(lineWait(6, 4, 1)).toBe(24);
  });

  it('the picture matches the rule for one to three counters', () => {
    expect(servingTimes(6, 4, 2)).toEqual([[0, 4, 8], [0, 4, 8]]);
    for (const c of [1, 2, 3]) expect(line(6, 4, c).yourStart).toBe(lineWait(6, 4, c));
  });

  it('the calculator suggests one more counter for medium waits', () => {
    const r = tryIt({ ahead: 6, each: 4, counters: 2 });
    expect(r.answer).toBe('12 min');
    expect(r.next).toContain('8 min');
  });
});

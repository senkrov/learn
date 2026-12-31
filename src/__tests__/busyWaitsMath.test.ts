import { describe, expect, it } from 'vitest';
import { averageWait, clinic, visitsOfWait } from '../lessons/busy-waits/busyWaitsMath';
import { tryIt } from '../lessons/busy-waits/model';

describe('busy-waits math', () => {
  it('at 50% busy you wait about one visit; at 90% about nine', () => {
    expect(visitsOfWait(50)).toBeCloseTo(1, 6);
    expect(visitsOfWait(90)).toBeCloseTo(9, 6);
  });

  it('the clinic in the lesson: 10-minute visits at 90% busy means a 90-minute average wait', () => {
    expect(clinic(90, 10)).toMatchObject({ waitMin: 90, visits: 9 });
  });

  it('easing from 90% to 80% busy cuts the wait by more than half', () => {
    expect(averageWait(80, 10)).toBeCloseTo(40, 6);
    expect(averageWait(90, 10) / averageWait(80, 10)).toBeCloseTo(2.25, 6);
  });

  it('the calculator shows the wait and what 80% busy would do', () => {
    const r = tryIt({ busy: 90, minutes: 10 });
    expect(r.answer).toBe('90 min');
    expect(r.next).toContain('40 min');
  });
});

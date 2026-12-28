import { describe, expect, it } from 'vitest';
import { comeback, reason } from '../src/lib/comeback';
import { needsGuardian } from '../src/lib/age';
import { addDays } from '../src/lib/dates';
import { emptyData } from '../src/lib/store';
import type { Data } from '../src/lib/types';

const T = '2027-01-20';
/** One letter a day, ending today: x is a day with something logged. */
const log = (s: string): Data => { const from = addDays(T, 1 - s.length); return { ...emptyData(), habits: [{ id: 'h', name: 'H', area: 'mind', days: [0, 1, 2, 3, 4, 5, 6], target: 1, unit: '', created: from }], checks: Object.fromEntries([...s].flatMap((c, i) => (c === 'x' ? [[addDays(from, i), { h: 1 }]] : []))) }; };
describe('comeback', () => {
  it('starts at nothing', () => { const c = comeback(log('.'), T); expect(c).toEqual({ days: 0, today: false, slipped: false, away: 0, best: 0 }); expect(reason(c).title).toMatch(/Day 1 starts/); });
  it('counts today only once something is logged', () => { expect(comeback(log('xx.'), T)).toMatchObject({ days: 2, today: false }); expect(comeback(log('xxx'), T)).toMatchObject({ days: 3, today: true }); });
  it('forgives one missed day', () => { expect(comeback(log('xxx.x'), T).days).toBe(4); const c = comeback(log('xxx..'), T); expect(c).toMatchObject({ days: 3, slipped: true }); expect(reason(c).text).toContain('day 4'); });
  it('ends after two missed days in a row, and remembers the best run', () => { const c = comeback(log('xxxxx...'), T); expect(c).toMatchObject({ days: 0, away: 2, best: 5 }); expect(reason(c).text).toContain('away 2 days'); expect(comeback(log('xxxxx..x'), T)).toMatchObject({ days: 1, best: 5 }); });
  it('marks thirty days', () => { expect(reason(comeback(log('x'.repeat(30)), T)).text).toContain('30 days of showing up'); });
  it('counts a focus session on a day without habits', () => { const d = log('.'); d.focus = [{ id: 'f', date: T, planned: 25, minutes: 25, label: '', finished: true }]; expect(comeback(d, T).days).toBe(1); });
});
describe('guardian permission', () => { it('is needed under 18 only', () => { expect(needsGuardian({ age: 17 })).toBe(true); expect(needsGuardian({ age: 17, guardian: T })).toBe(false); expect(needsGuardian({ age: 18 })).toBe(false); }); });

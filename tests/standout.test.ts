import { describe, expect, it } from 'vitest';
import { patterns } from '../src/lib/patterns';
import { canEase, dayScore, dueOn, easiest, streak } from '../src/lib/score';
import { comeback } from '../src/lib/comeback';
import { context } from '../src/lib/coach';
import { merge, rebuild, track } from '../src/lib/merge';
import { addDays, lastDays } from '../src/lib/dates';
import { emptyData } from '../src/lib/store';
import type { Data, Habit } from '../src/lib/types';

const T = '2027-03-20', H = (id: string): Habit => ({ id, name: id, area: 'mind', days: [0, 1, 2, 3, 4, 5, 6], target: 1, unit: '', created: '2026-12-01' });
const make = (ids: string[], done: (day: string, id: string, i: number) => boolean, n = 60): Data => ({ ...emptyData(), habits: ids.map(H), checks: Object.fromEntries(lastDays(n, T).map((x, i) => [x, Object.fromEntries(ids.filter((id) => done(x, id, i)).map((id) => [id, 1]))])) });
const dice = (seed: number) => () => (seed = (seed * 48271) % 2147483647) / 2147483647;

describe('rough days', () => {
  const d = make(['a', 'b', 'c'], (x, id) => x !== T && (id !== 'c' || x < '2027-03-10'));
  it('keeps one habit, the one that goes best', () => { expect(easiest(d, T)).toEqual(['a']); });
  it('keeps what is already done as well', () => { expect(easiest({ ...d, checks: { ...d.checks, [T]: { c: 1 } } }, T)).toEqual(['c', 'a']); });
  it('protects the streaks of everything else', () => {
    const y = addDays(T, -1), missed: Data = { ...d, checks: { ...d.checks, [y]: { a: 1 }, [T]: { a: 1, b: 1 } } };
    expect(streak(missed, H('b'), T)).toBe(1); const eased = { ...missed, easy: { [y]: ['a'] } }; expect(streak(eased, H('b'), T)).toBeGreaterThan(50); expect(dueOn(eased, y).map((h) => h.id)).toEqual(['a']);
  });
  it('earns up to 50, counts as showing up, and never lowers a score', () => {
    const e = { ...d, easy: { [T]: ['a'] } }; expect(dayScore(e, T).total).toBe(0); const one = { ...e, checks: { ...e.checks, [T]: { a: 1 } } }; expect(dayScore(one, T).total).toBe(50); expect(comeback(one, T).today).toBe(true);
    const all = { ...d, checks: { ...d.checks, [T]: { a: 1, b: 1, c: 1 } } }; expect(dayScore({ ...all, easy: { [T]: ['a'] } }, T)).toEqual(dayScore(all, T));
  });
  it('is limited to two in seven days', () => { expect(canEase(d, T)).toBe(true); const two = { ...d, easy: { [addDays(T, -1)]: ['a'], [addDays(T, -6)]: ['a'] } }; expect(canEase(two, T)).toBe(false); expect(canEase({ ...d, easy: { [addDays(T, -1)]: ['a'], [addDays(T, -7)]: ['a'] } }, T)).toBe(true); });
  it('syncs, and so does taking it back', () => {
    const e = { ...d, easy: { [T]: ['a'] } }, one = track({}, e, 1); expect(rebuild(merge(track({}, d, 1), one), d).easy).toEqual({ [T]: ['a'] });
    expect(rebuild(merge(one, track(one, d, 5)), e).easy).toEqual({});
  });
});
describe('what goes together', () => {
  it('finds a habit that lifts the rest', () => { const r = dice(5), good = new Set(lastDays(60, T).filter(() => r() < 0.5)); const d = make(['walk', 'b', 'c', 'd'], (x, id) => (id === 'walk' ? good.has(x) : r() < (good.has(x) ? 0.9 : 0.4))); const p = patterns(d, T); expect(p[0].name).toBe('walk'); expect(p[0].with - p[0].without).toBeGreaterThan(0.3); expect(p[0].days[0]).toBeGreaterThanOrEqual(7); });
  it('says nothing about a short log', () => { expect(patterns(make(['a', 'b'], (_x, id, i) => id === 'b' || i % 2 === 0, 10), T)).toEqual([]); });
  it('rarely sees patterns in pure chance', () => { let logs = 0; for (let s = 1; s <= 200; s++) { const r = dice(s * 7919); for (let i = 0; i < 9; i++) r(); if (patterns(make(['a', 'b', 'c', 'd', 'e'], () => r() < 0.6), T).length) logs++; } console.log('chance logs with a pattern:', logs, 'of 200'); expect(logs).toBeLessThan(16); });
});
it('never sends the note to an AI', () => { const d = make(['a'], () => true); d.profile = { name: 'A', age: 25, sex: 'male', heightCm: 180, weightKg: 80, activity: 1, aim: 'maintain', focus: ['body'], trainDays: [], units: 'metric', note: { text: 'secret words', date: T } }; expect(context(d, T)).not.toContain('secret'); });

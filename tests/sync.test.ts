import { describe, expect, it } from 'vitest';
import { emptyData } from '../src/lib/store';
import type { Data, Habit } from '../src/lib/types';
import { alignHabits, equal, flatten, merge, rebuild, track, type Log } from '../src/lib/merge';
import { seal, unseal } from '../src/lib/sync';
const h = (id: string, name = id): Habit => ({ id, name, area: 'body', days: [1], target: 1, unit: '', created: '2026-01-01' });
const P = { name: 'A', age: 20, sex: 'male', heightCm: 180, weightKg: 80, activity: 1, aim: 'gain', focus: ['body'], trainDays: [1], units: 'metric' } as const;
const base = (): Data => ({ ...emptyData(), profile: { ...P, focus: ['body'], trainDays: [1] }, habits: [h('a'), h('b')], checks: { '2026-01-05': { a: 1 } }, weights: [{ date: '2026-01-05', kg: 80 }] });
const strip = (d: Data) => flatten(d);

it('rebuilds exactly what it flattened', () => { const d = base(); expect(rebuild(track({}, d, 5), d)).toEqual(d); });
describe('two devices', () => {
  const d = base(), log = track({}, d, 10);
  it('keep both edits, deletions included, in any merge order', () => {
    const one = { ...d, checks: { ...d.checks, '2026-01-06': { a: 1 } }, habits: [h('a')] }, two = { ...d, checks: { '2026-01-05': { a: 1, b: 1 } }, habits: [h('a', 'Renamed'), h('b'), h('c')] };
    const A = track(log, one, 20), B = track(log, two, 30), m = merge(A, B); expect(equal(m, merge(B, A))).toBe(true); expect(equal(merge(m, A), m)).toBe(true);
    const r = rebuild(m, d); expect(r.habits.map((x) => x.name)).toEqual(['Renamed', 'c']); expect(r.checks).toEqual({ '2026-01-05': { a: 1, b: 1 }, '2026-01-06': { a: 1 } });
  });
  it('let the later edit win, even against a delete', () => {
    const del = track(log, { ...d, habits: [h('a')] }, 20), edit = track(log, { ...d, habits: [h('a'), h('b', 'Later')] }, 25); expect(rebuild(merge(del, edit), d).habits).toHaveLength(2);
    const later = track(log, { ...d, habits: [h('a')] }, 40); expect(rebuild(merge(later, edit), d).habits).toHaveLength(1);
  });
  it('recover when one upload overwrites another', () => { const A = track(log, { ...d, blocklist: [...d.blocklist, 'X'] }, 20), B = track(log, { ...d, blocklist: [...d.blocklist, 'Y'] }, 21); const cloud = B; const healed = merge(A, cloud); expect(rebuild(healed, d).blocklist).toEqual(expect.arrayContaining(['X', 'Y'])); });
  it('do not re-stamp unchanged data, even with a clock set back', () => { expect(equal(track(log, d, 99), log)).toBe(true); const A = track(log, { ...d, weights: [] }, 1); expect(A['weights/2026-01-05']).toEqual({ t: 11, v: null }); });
});
it('combines separate logs without doubling habits', () => {
  const laptop = track({}, base(), 50), phone: Data = { ...base(), habits: [h('p', 'A '), h('q', 'Only here')], checks: { '2026-01-07': { p: 1, q: 1 } } };
  const mine = alignHabits(phone, laptop), r = rebuild(merge(track({}, mine, 1), laptop), mine); expect(r.habits.map((x) => x.id).sort()).toEqual(['a', 'b', 'q']); expect(r.checks['2026-01-07']).toEqual({ a: 1, q: 1 });
});
it('encrypts, and only the same token opens it', async () => {
  const log: Log = track({}, base(), 1), s = await seal('ghp_one', log); expect(s).not.toContain('habit'); expect(await unseal('ghp_one', s)).toEqual(log); await expect(unseal('ghp_two', s)).rejects.toThrow('same token'); await expect(unseal('ghp_one', s.slice(0, -6) + 'AAAA==')).rejects.toThrow(); expect(strip(base())).toHaveProperty('profile');
});
describe('records an older version doesn’t know', () => {
  const review = { id: 'r1', date: '2026-03-01', kind: 'voice' as const, score: 80, parts: [] }, d = { ...emptyData(), reviews: [review] };
  it('survive a device that reports them as deleted, whichever way they merge', () => {
    const mine = track({}, d, 10), old = { ...mine, 'reviews/r1': { t: 99, v: null } };
    expect(equal(merge(mine, old), mine)).toBe(true); expect(equal(merge(old, mine), mine)).toBe(true); expect(rebuild(merge(old, mine), emptyData()).reviews).toEqual([review]);
  });
  it('stay deleted once really deleted', () => {
    const mine = track({}, d, 10), gone = track(mine, { ...d, reviews: [{ ...review, gone: true as const }] }, 20);
    expect(rebuild(merge(mine, gone), d).reviews[0].gone).toBe(true);
  });
  it('are passed along when they come from a newer version', () => { const log = { ...track({}, d, 10), 'later/x': { t: 5, v: 1 } }; expect(track(log, d, 20)['later/x']).toEqual({ t: 5, v: 1 }); });
});

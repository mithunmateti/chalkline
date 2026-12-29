import { describe, expect, it } from 'vitest';
import { FULL, applyWeek, deviceWeek, parseWeek, weekDue, weekFacts } from '../src/lib/week';
import { isDone, streak, targetOn } from '../src/lib/score';
import { emptyData, retarget } from '../src/lib/store';
import { toHabit } from '../src/lib/plan';
import { addDays, lastDays } from '../src/lib/dates';
import type { Data, Habit, Profile } from '../src/lib/types';

const T = '2027-03-20', all = [0, 1, 2, 3, 4, 5, 6];
const H = (id: string, target = 10, unit = 'min'): Habit => ({ id, name: id, area: 'mind', days: all, target, unit, created: '2027-01-01' });
const profile: Profile = { name: 'Nameless', age: 30, sex: 'male', heightCm: 180, weightKg: 81, activity: 1, aim: 'maintain', focus: ['mind'], trainDays: [], units: 'metric', life: 'college' };
const make = (hs: Habit[], n: (id: string, i: number) => number): Data => ({ ...emptyData(), profile, habits: hs, checks: Object.fromEntries(lastDays(40, T).slice(0, -1).map((x, i) => [x, Object.fromEntries(hs.map((h) => [h.id, n(h.id, i)]))])) });
const reply = (changes: unknown[], note?: string) => JSON.stringify({ note, changes });

describe('changing an amount', () => {
  const d = make([H('a')], () => 10);
  it('leaves past days and streaks alone', () => {
    const h = retarget(d.habits[0], 15, T), e = { ...d, habits: [h] };
    expect(targetOn(h, addDays(T, -1))).toBe(10); expect(targetOn(h, T)).toBe(15); expect(isDone(e, h, addDays(T, -1))).toBe(true); expect(streak(e, h, T)).toBe(39);
  });
  it('remembers several changes, and only the last one made on a day', () => {
    const h = retarget(retarget(retarget(H('a'), 15, '2027-02-01'), 20, T), 30, T);
    expect(h.was).toEqual([{ until: '2027-02-01', target: 10 }, { until: T, target: 15 }]); expect([targetOn(h, '2027-01-15'), targetOn(h, '2027-02-10'), targetOn(h, T)]).toEqual([10, 15, 30]);
  });
  it('starts tomorrow when today is already done', () => {
    const done = { ...d, checks: { ...d.checks, [T]: { a: 10 } } }, [h] = applyWeek(done, [{ kind: 'target', id: 'a', to: 12, why: '' }], toHabit, retarget, T);
    expect(isDone({ ...done, habits: [h] }, h, T)).toBe(true); expect(targetOn(h, addDays(T, 1))).toBe(12);
  });
});
describe('weekly plan on the device', () => {
  it('eases what slips and raises what holds', () => { const w = deviceWeek(make([H('slips', 20), H('holds', 20)], (id, i) => (id === 'holds' || i % 5 === 0 ? 20 : 0)), T); expect(w.changes.map((c) => c.kind === 'target' && [c.id, c.to])).toEqual([['slips', 10], ['holds', 25]]); });
  it('never raises glasses of water', () => { expect(deviceWeek(make([H('water', 8, 'glasses'), H('b', 1, '')], () => 8), T).changes.filter((c) => c.kind === 'target')).toEqual([]); });
  it('says nothing about a brand new plan', () => { expect(deviceWeek({ ...emptyData(), profile, habits: [{ ...H('a'), created: T }] }, T).changes).toEqual([]); });
  it('comes up once a week', () => { const d = make([H('a')], () => 10); expect(weekDue(d, T)).toBe(true); expect(weekDue({ ...d, profile: { ...profile, planned: addDays(T, -6) } }, T)).toBe(false); expect(weekDue({ ...d, profile: { ...profile, planned: addDays(T, -7) } }, T)).toBe(true); });
});
describe('weekly plan from an AI', () => {
  const d = make([H('a'), H('b')], () => 10), add = { kind: 'add', name: 'Tidy desk', area: 'work', when: 'evening', amount: 1, unit: '', days: ['Mon'], why: 'Quick.' };
  it('is told nothing personal', () => { const s = JSON.stringify(weekFacts({ ...d, profile: { ...profile, note: { text: 'SECRET', date: T }, gender: 'man', pronouns: 'he/him' } }, T)); for (const x of ['Nameless', 'SECRET', '180', '81', 'he/him', 'gender', 'rough', '"30"']) expect(s).not.toContain(x); expect(s).toContain('done 14 of 14 times'); });
  it('is sent only what the plan screen lists', () => { expect(Object.keys(weekFacts({ ...d, profile: { ...profile, life: 'work', hours: 'day', load: 'sit' } }, T)).sort()).toEqual(['ageGroup', 'daysFilledBy', 'focusMinutesInTwoWeeks', 'habits', 'openGoals', 'trainingDays', 'turnedDown', 'wantsToWorkOn', 'workIs', 'workoutsInTwoWeeks', 'worksAt']); });
  it('reads a good answer, even in a code block', () => { const w = parseWeek(d, '```json\n' + reply([add, { kind: 'target', ref: 'h1', amount: 12, why: 'Going well.' }], 'Nice.') + '\n```')!; expect(w.note).toBe('Nice.'); expect(w.changes).toHaveLength(2); expect(w.changes[0]).toMatchObject({ seed: { days: [1] } }); });
  it('caps a big jump', () => { expect(parseWeek(d, reply([{ kind: 'target', ref: 'h1', amount: 500, why: 'x' }]))!.changes[0]).toMatchObject({ to: 15 }); });
  it('drops anything unsafe, unknown, repeated or broken', () => {
    const bad = [{ ...add, name: 'Fast until noon' }, { ...add, name: 'Weigh yourself' }, { ...add, why: 'Helps you lose weight' }, { ...add, area: 'toString' }, { ...add, name: 'A' }, { ...add, when: 'midnight' }, { kind: 'target', ref: 'h9', amount: 5, why: 'x' }, { kind: 'target', ref: 'h1', amount: 0, why: 'x' }, { kind: 'target', ref: 'h1', amount: 10, why: 'x' }, { kind: 'remove', ref: 'h1' }, null, 'x'];
    for (const b of bad) expect(parseWeek(d, reply([b]))!.changes, JSON.stringify(b)).toEqual([]);
    expect(parseWeek(d, reply([{ kind: 'remove', ref: 'h1', why: 'x' }, { kind: 'target', ref: 'h1', amount: 5, why: 'x' }]))!.changes).toHaveLength(1);
    expect(parseWeek(d, 'Sorry, no.')).toBeNull(); expect(parseWeek(d, '{"changes": 3}')).toBeNull();
  });
  it('never fills the plan past its limit', () => { const full = make(Array.from({ length: FULL }, (_, i) => H(`x${i}`)), () => 10); expect(parseWeek(full, reply([add]))!.changes).toEqual([]); });
});

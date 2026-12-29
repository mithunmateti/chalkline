import { describe, expect, it } from 'vitest';
import { GOALS, SHORT, advice, checkDue, kept, nextTarget, sessionFor, shortOf, strengthDays, updateGoals } from '../src/lib/body';
import { context, deviceCoach } from '../src/lib/coach';
import { flatten, merge, rebuild, track } from '../src/lib/merge';
import { emptyData } from '../src/lib/store';
import { weekday } from '../src/lib/dates';
import type { Data, FitCheck, FitGoal, Profile, Workout } from '../src/lib/types';

const T = '2027-03-20';
type Fit = NonNullable<Profile['fit']>;
const fit: Fit = { goals: ['muscle'], kit: 'none', minutes: 25, past: 'some', sore: [] };
const make = (age: number, f: Partial<Fit> = {}, trainDays = [1, 3, 5], check?: Partial<FitCheck>): Data => ({ ...emptyData(), profile: { name: 'A', age, sex: 'male', heightCm: 160, weightKg: 50, activity: 1, aim: 'maintain', focus: ['body'], trainDays, units: 'metric', fit: { ...fit, ...f } }, fit: check ? [{ id: 'c', date: '2027-03-01', pushups: 0, squats: 0, plank: 0, ...check }] : [] });
const did = (exercise: string, reps: number[], kg = 0, name = 'x', date = '2027-03-10'): Workout => ({ id: exercise + reps + date, date, name, minutes: 20, entries: [{ exercise, unit: 'reps', sets: reps.map((r) => ({ reps: r, kg, done: true })) }] });
const all = (d: Data) => [0, 1, 2, 3, 4, 5, 6].flatMap((w) => sessionFor(d, w) ?? []);
const move = (d: Data, re: RegExp) => all(d).flatMap((r) => r.moves).find((m) => re.test(m.name));
const HURTS: Record<string, RegExp> = { knees: /squat|lunge|step-up|kneeling/i, shoulders: /push-up|plank|pull|hang|lowering|press|wall slide|doorway/i, wrists: /push-up/i, back: /superman|backpack|deadlift/i };

describe('every combination of answers', () => {
  it('gives sane sessions, avoids sore spots, and holds teens back', () => {
    const goals = GOALS.map((g) => g[0]), sets: FitGoal[][] = [...goals.map((g) => [g]), ...goals.flatMap((a, i) => goals.slice(i + 1).map((b) => [a, b])), ['muscle', 'height', 'strength'], ['height', 'stamina', 'bend']];
    let n = 0;
    for (const age of [13, 25]) for (const g of sets) for (const kit of ['none', 'bar', 'gym'] as const) for (const minutes of [15, 25, 40]) for (const past of ['new', 'regular'] as const) for (const sore of [[], ['knees'], ['shoulders'], ['back'], ['knees', 'shoulders', 'wrists', 'back']]) for (const days of [[1, 3, 5], [1, 2, 3, 4, 5, 6, 0]]) {
      const d = make(age, { goals: g, kit, minutes, past, sore }, days, { pushups: 12, squats: 30, plank: 40, pullups: 1 }), rs = all(d); n++;
      expect(rs).toHaveLength(days.length);
      for (const r of rs) {
        const tag = JSON.stringify([age, g, kit, minutes, past, sore, r.name]);
        expect(r.moves.length, tag).toBeGreaterThanOrEqual(2); expect(new Set(r.moves.map((m) => m.name)).size, tag).toBe(r.moves.length); expect(r.minutes, tag).toBeLessThanOrEqual(60);
        for (const m of r.moves) { expect(m.amount, tag + m.name).toBeGreaterThan(0); expect(m.sets, tag).toBeLessThanOrEqual(age < 18 ? 3 : 4); for (const s of sore) expect(m.name, tag).not.toMatch(HURTS[s]); }
      }
      if (age < 18) expect(rs.filter((r) => r.name !== 'Easy movement').length).toBeLessThanOrEqual(3);
    }
    expect(n).toBeGreaterThan(2000);
  });
  it('gives only gentle sessions when a doctor should be asked', () => { for (const age of [13, 40]) expect(new Set(all(make(age, { ask: true, kit: 'gym' })).map((r) => r.name))).toEqual(new Set(['Easy movement'])); });
  it('spreads strength days for teens, and never repeats muscles on back-to-back days', () => {
    expect(strengthDays(make(13, {}, [0, 1, 2, 3, 4, 5, 6]).profile!)).toEqual([1, 3, 5]); expect(strengthDays(make(30, {}, [0, 1, 2, 3, 4, 5, 6]).profile!)).toHaveLength(5);
    const d = make(30, {}, [1, 2, 3, 4]); expect([1, 2, 3, 4].map((w) => sessionFor(d, w)!.name)).toEqual(['Push and core', 'Legs', 'Pull and core', 'Push and core']);
  });
  it('leaves everyone without a body plan as they were', () => { const d = make(25); d.profile!.fit = undefined; expect(sessionFor(d, 1)!.name).toBe('Bodyweight push'); expect(sessionFor(d, 2)).toBeNull(); });
});
describe('starting and moving up', () => {
  it('starts easy with no check, and at the right step with one', () => {
    expect(move(make(13), /push-up/i)!.name).toBe('Incline push-up'); expect(move(make(13, {}, [1, 3, 5], { pushups: 4 }), /push-up/i)!.name).toBe('Knee push-up'); expect(move(make(13, {}, [1, 3, 5], { pushups: 15 }), /push-up/i)).toMatchObject({ name: 'Push-up', amount: 9 });
    expect(move(make(13, { kit: 'bar' }, [1, 3, 5], { pullups: 0 }), /hang|lowering|pull-up/i)!.name).toBe('Bar hang');
  });
  it('adds a rep after a full session, and eases after a hard one', () => { const d = make(25, {}, [1, 3, 5], { pushups: 15 }); d.workouts = [did('Push-up', [9, 9, 9])]; expect(move(d, /^Push-up/)!.amount).toBe(10); d.workouts.push(did('Push-up', [9, 6, 4], 0, 'x', '2027-03-12')); expect(move(d, /^Push-up/)!.amount).toBe(5); });
  it('moves to a harder version at the top, sooner when strength is the goal', () => { const w = [did('Push-up', [8, 8, 8])], c = { pushups: 15 }; expect(move({ ...make(25, { goals: ['strength'] }, [1, 3, 5], c), workouts: w }, /push-up/i)!.name).toBe('Slow push-up'); expect(move({ ...make(25, {}, [1, 3, 5], c), workouts: w }, /push-up/i)!.name).toBe('Push-up'); expect(move({ ...make(13, { goals: ['strength'] }, [1, 3, 5], c), workouts: w }, /push-up/i)!.name).toBe('Push-up'); });
  it('adds a little weight, less for a teen', () => { for (const [age, top, kg] of [[25, 12, 12.5], [13, 15, 11]]) expect(move({ ...make(age, { kit: 'gym' }), workouts: [did('Goblet squat', [top, top], 10)] }, /Goblet/)).toMatchObject({ kg, amount: 8 }); });
  it('does not let a five-minute day lower the plan', () => { const d = make(25, {}, [1, 3, 5], { pushups: 15 }), s = shortOf(sessionFor(d, 1)!); expect(s.moves).toHaveLength(2); expect(s.moves.every((m) => m.sets === 1)).toBe(true); d.workouts = [did('Push-up', [3], 0, SHORT)]; expect(move(d, /^Push-up/)!.amount).toBe(9); });
});
describe('checks, goals and discipline', () => {
  it('asks again after four weeks', () => { expect(checkDue(make(13), T)).toBe(true); expect(checkDue(make(13, {}, [1], { date: '2027-03-01' }), T)).toBe(false); expect(checkDue(make(13, {}, [1], { date: '2027-02-20' }), T)).toBe(true); });
  it('sets the next target, and a later check moves or finishes it', () => { const g = { ...nextTarget(make(13, {}, [1], { pushups: 6 }), 'pushups', T)!, id: 'g' }; expect(g).toMatchObject({ title: 'Do 10 push-ups', target: 10, start: 6 }); const c = { date: T, pushups: 8, squats: 0, plank: 0 }; expect(updateGoals([g], c)[0]).toMatchObject({ current: 8 }); expect(updateGoals([g], c)[0].doneOn).toBeUndefined(); expect(updateGoals([g], { ...c, pushups: 11 })[0].doneOn).toBe(T); expect(updateGoals([{ ...g, title: 'Mine' }], c)[0].current).toBe(6); });
  it('counts kept sessions, not rough days', () => { const d = make(13, {}, [1, 3, 5]); d.habits = [{ id: 'h', name: 'h', area: 'body', days: [], target: 1, unit: '', created: '2027-01-01' }]; const mon = '2027-03-15', wed = '2027-03-17'; expect([weekday(mon), weekday(wed)]).toEqual([1, 3]); d.workouts = [did('a', [1, 1], 0, 'x', mon)]; expect(kept(d, T)).toEqual({ of: 12, done: 1 }); expect(kept({ ...d, easy: { [wed]: [] } }, T)).toEqual({ of: 11, done: 1 }); });
  it('syncs checks between devices, and tolerates a log without them', () => { const d = make(13, {}, [1], { pushups: 5 }), a = track({}, d, 1); expect(rebuild(merge(a, {}), emptyData()).fit).toEqual(d.fit); const old = { ...d, fit: undefined } as unknown as Data; expect(() => flatten(old)).not.toThrow(); });
});
describe('what a 13-year-old is told', () => {
  const words = GOALS.flatMap(([g]) => advice(make(13), g).lines).join(' ');
  it('is honest about height and sells nothing', () => { expect(words).toContain('No exercise, stretch or supplement makes you taller'); expect(words).toContain('You don’t need powders'); expect(words).not.toMatch(/calorie deficit|lose weight|body fat|bulk/i); expect(deviceCoach(make(13), 'how do I get taller?', T).text).toContain('makes you taller'); });
  it('keeps the body plan out of what an AI is sent under 18', () => { expect(context(make(13, {}, [1], { pushups: 5 }), T)).not.toContain('Fitness goals'); expect(context(make(25, {}, [1], { pushups: 5 }), T)).toContain('5 push-ups'); });
});

import { beforeEach, describe, expect, it } from 'vitest';
import { emptyData, validData } from '../src/lib/store';
import type { Data, Habit, Profile } from '../src/lib/types';
import { addDays, key, lastDays, weekStart, weekday } from '../src/lib/dates';
import { dayScore, streak, weekPoints } from '../src/lib/score';
import { RANKS, rankOf, slotOf, xp } from '../src/lib/rank';
import { targetsFor } from '../src/lib/plan';
import { TIPS, startPlan, tipsFor } from '../src/lib/suggest';
import { macros, parseMeal, searchFoods } from '../src/lib/foods';
import { analyse, fromLevel, fromVertical, type Pt } from '../src/lib/posture';
import { measure, reviewVoice } from '../src/lib/voice';
import { context, deviceCoach, parseReview, parseScan } from '../src/lib/coach';
import { ROUTINES, routineFor } from '../src/lib/workouts';

const P: Profile = { name: 'A', age: 25, sex: 'male', heightCm: 180, weightKg: 80, activity: 1, aim: 'maintain', focus: ['body'], trainDays: [1, 3, 5], units: 'metric' };
const T = '2026-03-11'; // a Wednesday
const H = (x: Partial<Habit> = {}): Habit => ({ id: 'h', name: 'Read', area: 'mind', days: [0, 1, 2, 3, 4, 5, 6], target: 1, unit: '', created: '2026-03-01', ...x });
let d: Data;
beforeEach(() => { d = { ...emptyData(), profile: P, habits: [H()] }; });

describe('dates', () => {
  it('uses the local day and survives clock changes and leap years', () => {
    expect(key(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    let k = '2026-01-01'; for (let i = 0; i < 365; i++) k = addDays(k, 1); expect(k).toBe('2027-01-01');
    expect(weekStart('2026-03-15')).toBe('2026-03-09'); expect(lastDays(3, T)).toEqual(['2026-03-09', '2026-03-10', T]);
  });
});
describe('streak', () => {
  it('counts back, and an unfinished today does not break it', () => {
    d.checks = { '2026-03-09': { h: 1 }, '2026-03-10': { h: 1 } }; expect(streak(d, d.habits[0], T)).toBe(2);
    d.checks[T] = { h: 1 }; expect(streak(d, d.habits[0], T)).toBe(3);
  });
  it('skips unscheduled days and stops at a miss', () => {
    const h = H({ days: [1, 3] }); d.checks = { [T]: { h: 1 }, '2026-03-09': { h: 1 }, '2026-03-02': { h: 1 } }; expect(streak(d, h, T)).toBe(2);
  });
});
describe('day score', () => {
  it('goes from 0 to 100 and always adds up to 100 points', () => {
    expect(dayScore(d, T).total).toBe(0);
    d.checks[T] = { h: 1 }; for (const slot of ['Breakfast', 'Lunch', 'Dinner'] as const) d.meals.push({ id: slot, date: T, slot, name: 'x', kcal: 1, p: 0, c: 0, f: 0 });
    expect(dayScore(d, T).total).toBe(80);
    d.workouts.push({ id: 'w', date: T, name: 'w', minutes: 20, entries: [] }); const s = dayScore(d, T); expect(s.total).toBe(100); expect(s.parts.reduce((a, p) => a + p.of, 0)).toBe(100);
  });
  it('works with no habits, gives partial credit, and caps a week at 700', () => {
    expect(dayScore({ ...d, habits: [] }, '2026-03-10').total).toBe(0);
    d.habits = [H({ target: 10 })]; d.checks['2026-03-10'] = { h: 5 }; expect(dayScore(d, '2026-03-10').total).toBe(40);
    expect(weekPoints(d, T)).toBeLessThanOrEqual(700);
  });
});
describe('plan', () => {
  it('matches the Mifflin formula and orders aims', () => {
    expect(targetsFor(P).kcal).toBe(Math.round(((800 + 1125 - 125 + 5) * 1.375) / 10) * 10);
    expect(targetsFor({ ...P, aim: 'lose' }).kcal).toBeLessThan(targetsFor(P).kcal); expect(targetsFor({ ...P, aim: 'gain' }).kcal).toBeGreaterThan(targetsFor(P).kcal);
  });
  it('never cuts calories for under-18s, underweight people, or below the floor', () => {
    expect(targetsFor({ ...P, age: 16, aim: 'lose' }).kcal).toBe(targetsFor({ ...P, age: 16 }).kcal);
    expect(targetsFor({ ...P, weightKg: 55, aim: 'lose' }).kcal).toBe(targetsFor({ ...P, weightKg: 55 }).kcal);
    expect(targetsFor({ ...P, sex: 'female', age: 80, weightKg: 45, heightCm: 145, activity: 0, aim: 'lose' }).kcal).toBeGreaterThanOrEqual(1200);
  });
  it('keeps the first plan small and spreads routines', () => {
    expect(startPlan({ ...P, focus: ['body', 'mind', 'people'] }).length).toBeLessThanOrEqual(6); expect(startPlan({ ...P, focus: ['body'] }).filter((s) => s.name === 'Drink water')).toHaveLength(1);
    expect(routineFor(2, [1, 3, 5])).toBeNull(); expect(routineFor(1, [1, 3, 5])).not.toBe(routineFor(3, [1, 3, 5]));
  });
});
describe('meal parser', () => {
  const g = (t: string) => parseMeal(t).found.map((p) => [p.food.name, p.grams]);
  it.each([
    ['2 eggs, 100g rice and a banana', [['Egg', 100], ['Rice, cooked', 100], ['Banana', 118]]], ['two slices of bread with 1 tbsp peanut butter', [['Bread', 64], ['Peanut butter', 16]]],
    ['1.5 cups of brown rice', [['Brown rice, cooked', 240]]], ['0,5 kg potatoes', [['Potato, boiled', 500]]], ['grilled chicken', [['Chicken breast', 150]]], ['strawberries', [['Strawberries', 150]]], ['3 oz salmon', [['Salmon', 85]]], ['half avocado', [['Avocado', 75]]],
  ])('%s', (t, want) => expect(g(t)).toEqual(want));
  it('reports unknown food and never guesses', () => { const r = parseMeal('zorblax, 2 eggs'); expect(r.missed).toEqual(['zorblax']); expect(r.found).toHaveLength(1); expect(parseMeal('')).toEqual({ found: [], missed: [] }); });
  it('scales macros', () => { expect(macros({ food: searchFoods('egg')[0], grams: 100 }).kcal).toBe(143); });
});
describe('posture', () => {
  const body = (o: Record<number, Partial<Pt>>) => { const l: Pt[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 })); for (const [i, p] of Object.entries(o)) l[+i] = { x: 0, y: 0, visibility: 0.9, ...p }; return l; };
  it('measures angles', () => { expect(fromVertical({ x: 0, y: 10 }, { x: 0, y: 0 })).toBe(0); expect(fromVertical({ x: 0, y: 10 }, { x: 10, y: 0 })).toBeCloseTo(45); expect(fromLevel({ x: 10, y: 0 }, { x: 0, y: 0 })).toBeCloseTo(0); });
  const side = (ear: number) => body({ 7: { x: ear, y: 100 }, 11: { x: 100, y: 160 }, 12: { x: 105, y: 160 }, 23: { x: 100, y: 320 }, 27: { x: 100, y: 560 } });
  it('scores upright above forward head, in either direction', () => { const a = analyse(side(100), 'side'), b = analyse(side(140), 'side'), c = analyse(side(60), 'side'); if (!a.ok || !b.ok || !c.ok) throw 0; expect(a.score).toBe(100); expect(b.score).toBeLessThan(a.score); expect(c.score).toBe(b.score); });
  it('refuses missing joints and the wrong angle', () => { expect(analyse(body({}), 'side').ok).toBe(false); const f = side(100); f[12] = { x: 260, y: 160, visibility: 0.9 }; expect(analyse(f, 'side').ok).toBe(false); });
  it('grades front view', () => { const l = body({ 7: { x: 130, y: 100 }, 8: { x: 90, y: 100 }, 11: { x: 160, y: 160 }, 12: { x: 60, y: 160 }, 23: { x: 140, y: 320 }, 24: { x: 80, y: 320 } }); const a = analyse(l, 'front'); l[11].y = 175; const b = analyse(l, 'front'); if (!a.ok || !b.ok) throw 0; expect(a.score).toBe(100); expect(b.score).toBeLessThan(100); });
});
describe('coach', () => {
  it('answers from the log', () => { expect(deviceCoach(d, 'what should I eat?', T).text).toContain('2200 kcal'); expect(deviceCoach(d, 'whats my workout', T).text).toContain('training day'); expect(deviceCoach(d, 'how am I doing', T).text).toContain('0 of 100'); });
  it('sends a crisis to a person before anything else', () => { for (const q of ['I want to kill myself', 'workout is failing, thinking of self harm', 'should I starve to lose weight']) expect(deviceCoach(d, q, T).text).toContain('findahelpline'); });
  it('sends pronouns but never gender or guardian details to an AI', () => { d.profile = { ...P, gender: 'nonbinary', pronouns: 'they/them', guardian: '2026-12-01' }; const c = context(d, T); expect(c).toContain('they/them'); expect(c).not.toMatch(/nonbinary|guardian|2026-12-01/i); });
  it('leaves the name out of what goes to an AI service', () => { d.profile = { ...P, name: 'Zebediah' }; expect(context(d, T)).not.toContain('Zebediah'); });
  it('reads scans defensively', () => {
    expect(parseScan('```json\n[{"name":"Rice","kcal":200,"p":4,"c":44,"f":0.5}]\n```')).toEqual([{ name: 'Rice', kcal: 200, p: 4, c: 44, f: 0.5 }]);
    expect(parseScan('no food')).toEqual([]); expect(parseScan('[{"name":"x"},null,{"name":"y","kcal":-5,"p":"9"}]')).toEqual([{ name: 'y', kcal: 0, p: 0, c: 0, f: 0 }]);
  });
});
it('validates backups', () => { expect(validData(emptyData())).toBe(true); for (const x of [null, [], {}, { habits: [] }, 'x']) expect(validData(x)).toBe(false); });
it('has unique routine names and sane weekdays', () => { expect(new Set(ROUTINES.map((r) => r.name)).size).toBe(ROUTINES.length); expect(weekday(T)).toBe(3); });

describe('rank', () => {
  it('adds up day scores and never counts days before the first habit', () => {
    const start = addDays(T, -2); d.habits = [H({ created: start })]; d.checks = { [start]: { h: 1 }, [addDays(T, -9)]: { h: 1 } };
    expect(xp(d, T)).toBe(dayScore(d, start).total); expect(xp(d, T)).toBeGreaterThan(0);
  });
  it('finds the level at, below and above each threshold', () => {
    expect(rankOf(0).level).toBe(1); expect(rankOf(199).level).toBe(1); expect(rankOf(200).level).toBe(2); expect(rankOf(400).share).toBe(0.5);
    expect(rankOf(1e6)).toMatchObject({ level: RANKS.length, share: 1, next: undefined });
  });
  it('places habits by choice, then reminder, then library, then a default', () => {
    expect(slotOf(H({ when: 'evening', remind: '08:00' }))).toBe('evening'); expect(slotOf(H({ remind: '08:00' }))).toBe('morning');
    expect(slotOf(H({ name: 'Read' }))).toBe('evening'); expect(slotOf(H({ name: 'Juggle' }))).toBe('afternoon');
  });
});

describe('suggestions', () => {
  const areas = ['body', 'mind', 'looks', 'people', 'work'] as const, names = (p: Partial<Profile>, h: Habit[] = []) => tipsFor({ ...P, ...p }, h).map((t) => t.name);
  it('gives each group its own, and never another group’s', () => {
    for (const life of ['school', 'college', 'work'] as const) {
      const got = tipsFor({ ...P, life, hours: 'day', load: 'sit' });
      expect(got[0].fit.life).toBe(life); expect(got.every((t) => !t.fit.life || t.fit.life === life)).toBe(true);
      for (const a of areas) expect(tipsFor({ ...P, life, hours: 'day', load: 'sit', focus: [a] })[0]).toMatchObject({ area: a, fit: { life } });
    }
    expect(tipsFor({ ...P, life: 'other' }).every((t) => !t.fit.life)).toBe(true); expect(tipsFor(P).every((t) => !t.fit.life)).toBe(true);
  });
  it('tells workers apart by what they said, with something for every answer', () => {
    for (const hours of ['day', 'night', 'varies'] as const) for (const load of ['sit', 'feet', 'heavy', 'mix'] as const) {
      const got = tipsFor({ ...P, life: 'work', hours, load });
      expect(got.some((t) => t.fit.hours === hours)).toBe(true); expect(got.slice(0, 3).some((t) => t.fit.load === load)).toBe(true); expect(got.every((t) => (!t.fit.hours || t.fit.hours === hours) && (!t.fit.load || t.fit.load === load))).toBe(true);
    }
    expect(tipsFor({ ...P, life: 'college', hours: 'night', load: 'heavy' }).every((t) => !t.fit.hours && !t.fit.load)).toBe(true);
  });
  it('leaves out what is in the plan, was removed, or was skipped', () => {
    const [a, b, c] = names({ life: 'school' }), rest = names({ life: 'school', skipped: [c] }, [H({ name: a.toUpperCase() }), H({ id: 'x', name: b, archived: T })]);
    for (const n of [a, b, c]) expect(rest).not.toContain(n); expect(rest.length).toBeGreaterThan(5);
  });
  it('offers everything made for the group before any general habit', () => { for (const life of ['school', 'college', 'work'] as const) { const own = tipsFor({ ...P, life, hours: 'varies', load: 'mix', focus: ['work'] }).map((t) => !!t.fit.life); expect(own.lastIndexOf(true)).toBeLessThan(own.indexOf(false)); } });
  it('has names that fit the habit form and appear once', () => { expect(new Set(TIPS.map((t) => t.name)).size).toBe(TIPS.length); expect(TIPS.every((t) => t.name.length <= 60 && t.days!.length > 0)).toBe(true); });
  it('starts each group on a different plan', () => { const plans = (['school', 'college', 'work'] as const).map((life) => startPlan({ ...P, life, hours: 'day', load: 'feet', focus: ['body', 'work'] })); expect(new Set(plans.map((x) => JSON.stringify(x))).size).toBe(3); expect(plans.every((x) => x.length <= 6 && x[0].name === 'Drink water')).toBe(true); });
});

describe('voice', () => {
  const RATE = 16000;
  /** Buzzes shaped like syllables: `per` a second, in phrases with silence between them. */
  const talk = ({ per = 3.5, phrase = 3, gap = 0.6, count = 5, hz = 130, swing = 4, fade = 0 } = {}) => {
    const out: number[] = []; let ph = 0;
    for (let k = 0; k < count; k++) { for (let i = 0; i < phrase * RATE; i++) { const t = i / RATE, f = hz * 2 ** ((swing * Math.sin(2 * Math.PI * 0.4 * (t + k))) / 12); ph += f / RATE; const env = 0.05 + 0.95 * Math.sin(Math.PI * ((t * per) % 1)) ** 2, loud = 0.4 * 10 ** ((-fade * (k + t / phrase)) / count / 20); let v = 0; for (let h = 1; h <= 8; h++) v += Math.sin(2 * Math.PI * h * ph) / h; out.push(v * env * loud * 0.4); } if (k < count - 1) for (let i = 0; i < gap * RATE; i++) out.push(Math.sin(i * 7919) * 0.0005); }
    return Float32Array.from(out);
  };
  it('hears pace, pauses and tone close to what was made', () => {
    const m = measure(talk(), RATE)!; expect(m.pauses).toBe(4); expect(m.longest).toBeGreaterThan(0.45); expect(m.longest).toBeLessThan(0.9);
    const made = ((3.5 * 15) / m.seconds) * 60 / 1.4; expect(Math.abs(m.wpm - made) / made).toBeLessThan(0.15); expect(m.range).toBeGreaterThan(2); expect(m.range).toBeLessThan(3.6);
    expect(measure(talk({ per: 5.5 }), RATE)!.wpm).toBeGreaterThan(m.wpm * 1.3); expect(measure(talk({ swing: 0 }), RATE)!.range).toBeLessThan(0.4); expect(measure(talk({ hz: 220 }), 16000)!.range).toBeGreaterThan(2);
  });
  it('marks down what it should, and says which', () => {
    const score = (o: object, name: string) => { const r = reviewVoice(talk(o), RATE); if (!r.ok) throw new Error(r.reason); return r.parts.find((p) => p.name === name)!.score!; };
    expect(score({}, 'Tone')).toBeGreaterThan(85); expect(score({ swing: 0 }, 'Tone')).toBeLessThan(45); expect(score({ gap: 4 }, 'Pauses')).toBeLessThan(65); expect(score({ gap: 0 }, 'Pauses')).toBeLessThan(75); expect(score({}, 'Volume')).toBe(100); expect(score({ fade: 18 }, 'Volume')).toBeLessThan(65);
  });
  it('refuses silence, noise and very short takes', () => {
    expect(reviewVoice(new Float32Array(RATE * 12), RATE).ok).toBe(false); expect(reviewVoice(new Float32Array(0), RATE).ok).toBe(false); expect(reviewVoice(talk({ count: 1 }), RATE).ok).toBe(false);
    let seed = 7; const noise = Float32Array.from({ length: RATE * 12 }, () => ((seed = (seed * 48271) % 2147483647) / 2147483647 - 0.5) * 0.4), hum = Float32Array.from({ length: RATE * 12 }, (_, i) => Math.sin((2 * Math.PI * 100 * i) / RATE) * 0.2);
    expect(reviewVoice(noise, RATE).ok).toBe(false); expect(reviewVoice(hum, RATE).ok).toBe(false);
  });
});
describe('photo feedback', () => {
  it('keeps only what was asked for', () => {
    expect(parseReview('outfit', 'Sure! {"ok":true,"parts":[{"name":"Fit","score":140,"note":"Good."},{"name":"Colour","score":50,"note":"Ok."},{"name":"Body","score":"x","note":"no"}],"tip":"Roll the cuffs."}')).toEqual({ parts: [{ name: 'Fit', note: 'Good.', score: 100 }, { name: 'Colour', note: 'Ok.', score: 50 }], tip: 'Roll the cuffs.', score: 75 });
    const p = parseReview('physique', '{"ok":true,"score":40,"parts":[{"name":"Back","value":"Build next","score":20,"note":"Rows."},{"name":"Looks","value":"Bad","note":"x"}]}')!; expect(p).toEqual({ parts: [{ name: 'Back', note: 'Rows.', value: 'Build next' }] });
    for (const bad of ['', 'no', '{"ok":false}', '{"ok":true,"parts":[]}', '{"parts":"x"}']) expect(parseReview('outfit', bad)).toBeNull();
  });
});

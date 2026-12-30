import { describe, expect, it } from 'vitest';
import { emptyData } from '../src/lib/store';
import type { Data, Habit, Profile } from '../src/lib/types';
import { busyOn, placed, trainSlot, usual } from '../src/lib/day';
import { amountOf, blockNow, earnedOn, focusRun, movesFor, nextAt, nextEarn, openUntil } from '../src/lib/screen';
import { slotOf } from '../src/lib/rank';
import { tipsFor } from '../src/lib/suggest';
import { flatten, merge, rebuild, track } from '../src/lib/merge';

const P: Profile = { name: 'A', age: 16, sex: 'male', heightCm: 170, weightKg: 60, activity: 1, aim: 'maintain', focus: ['body'], trainDays: [1], units: 'metric', life: 'school' };
const at = (from: string, to: string, days = [1, 2, 3, 4, 5]): Profile => ({ ...P, busy: { from, to, days } });
const H = (name: string, x: Partial<Habit> = {}) => ({ id: 'h', name, area: 'body', days: [1], target: 1, unit: '', created: '2026-01-01', when: 'afternoon', ...x }) as Habit;
const D = (x: Partial<Data> = {}): Data => ({ ...emptyData(), profile: P, ...x });

describe('the day’s hours', () => {
  it('put after-school habits where school really ends', () => {
    const slot = (p: Profile, x = {}) => slotOf(H('Move after school', x), p);
    expect(slot(at('08:00', '15:00'))).toBe('afternoon'); expect(slot(at('12:30', '18:30'))).toBe('evening'); expect(slot(at('06:30', '11:30'))).toBe('morning');
    expect(slot(at('12:30', '18:30'), { fixed: true })).toBe('afternoon'); expect(slot(at('', ''))).toBe('afternoon'); expect(slot(P)).toBe('afternoon');
  });
  it('handle a night shift that ends the next morning', () => { const p = { ...at('22:00', '06:00'), life: 'work' } as Profile; expect(placed({ name: 'Put my feet up' }, p)).toBe('morning'); expect(placed({ name: 'Warm up before work' }, p)).toBe('evening'); expect(placed({ name: 'Read' }, p)).toBeUndefined(); });
  it('fit training around the day, unless a time was chosen', () => {
    expect(trainSlot(at('08:00', '15:00'), 1)).toBe('afternoon'); expect(trainSlot(at('09:00', '18:00'), 1)).toBe('evening'); expect(trainSlot(at('12:30', '18:30'), 1)).toBe('morning'); expect(trainSlot(at('09:00', '18:00'), 0)).toBe('afternoon'); expect(trainSlot({ ...at('09:00', '18:00'), trainAt: 'morning' }, 1)).toBe('morning');
  });
  it('schedule new suggestions on the real days', () => { const t = tipsFor(at('08:00', '14:00', [0, 1, 2, 3, 4])), days = (n: string) => t.find((x) => x.name === n)!.days; expect(days('Move after school')).toEqual([0, 1, 2, 3, 4]); expect(days('Pack my school bag')).toEqual([0, 1, 2, 3, 6]); });
  it('are only shown on busy days, and only with both times', () => { expect(busyOn(at('08:00', '14:00'), 6)).toBeUndefined(); expect(busyOn(at('08:00', ''), 1)).toBeUndefined(); expect(busyOn(at('08:00', '14:00'), 1)).toBeTruthy(); expect(usual('work', 'varies')!.from).toBe(''); expect(usual('other')).toBeUndefined(); });
});
describe('screen time', () => {
  const e = (minutes: number, until = 0) => ({ id: String(minutes), date: '2026-01-05', minutes, how: 'Squats', until });
  it('stops at the daily limit', () => { const T = '2026-01-05'; expect(nextEarn(D({ earned: [e(50)] }), T)).toBe(10); expect(nextEarn(D({ earned: [e(60)] }), T)).toBe(0); expect(nextEarn(D({ earned: [e(60)], limit: 0 }), T)).toBe(15); expect(earnedOn(D({ earned: [e(60)] }), '2026-01-06')).toBe(0); });
  it('runs until the latest earned time', () => { expect(openUntil(D({ earned: [e(15, 100), e(16, 500)] }), 200)).toBe(500); expect(openUntil(D({ earned: [e(15, 100)] }), 200)).toBe(0); expect(openUntil(D(), 1)).toBe(0); });
  it('sizes exercises from the last check, and keeps to breathing when a doctor comes first', () => {
    const c = { id: 'c', date: '2026-01-01', pushups: 10, squats: 100, plank: 40 }; expect(amountOf(D(), 'Push-ups')).toBe(15); expect(amountOf(D({ fit: [c] }), 'Push-ups')).toBe(6); expect(amountOf(D({ fit: [c] }), 'Squats')).toBe(30); expect(amountOf(D({ fit: [c] }), 'Plank')).toBe(25); expect(amountOf(D({ fit: [{ ...c, pushups: 0 }] }), 'Push-ups')).toBe(3);
    expect(movesFor(D({ profile: { ...P, fit: { goals: [], kit: 'none', minutes: 15, past: 'new', sore: [], ask: true } } }))).toEqual(['Breathe']);
  });
  it('knows which schedule is on, past midnight too', () => {
    const l = (from: string, to: string, days: number[]) => D({ locks: [{ id: 'l', name: 'x', from, to, days }] }), mon = (h: number, m = 0) => new Date(2026, 0, 5, h, m), tue = (h: number) => new Date(2026, 0, 6, h);
    expect(blockNow(l('19:00', '20:00', [1]), mon(19, 30))!.left).toBe(30); expect(blockNow(l('19:00', '20:00', [1]), mon(20))).toBeNull(); expect(blockNow(l('19:00', '20:00', [2]), mon(19, 30))).toBeNull();
    expect(blockNow(l('22:00', '06:00', [1]), mon(23))!.left).toBe(420); expect(blockNow(l('22:00', '06:00', [1]), tue(5))!.left).toBe(60); expect(blockNow(l('22:00', '06:00', [1]), mon(5))).toBeNull();
  });
  it('counts focus days in a row', () => { const f = (date: string) => ({ id: date, date, planned: 25, minutes: 25, label: '', finished: true }), d = D({ focus: ['2026-01-01', '2026-01-03', '2026-01-04'].map(f) }); expect(focusRun(d, '2026-01-05')).toBe(2); expect(focusRun(d, '2026-01-04')).toBe(2); expect(focusRun(d, '2026-01-06')).toBe(0); });
  it('finds the next time a clock shows', () => { const n = new Date(2026, 0, 5, 22); expect(nextAt('07:00', n)).toBe(new Date(2026, 0, 6, 7).getTime()); expect(nextAt('23:00', n)).toBe(new Date(2026, 0, 5, 23).getTime()); });
  it('syncs earned time, schedules and the limit, but not the alarm', () => {
    const a = D({ earned: [e(15, 9)], locks: [{ id: 'l', name: 'x', from: '19:00', to: '20:00', days: [1] }], limit: 90, alarm: { time: '07:00', move: 'Squats' } });
    expect(Object.keys(flatten(a)).some((k) => k.includes('alarm'))).toBe(false); const b = rebuild(merge(track({}, a, 5), {}), D()); expect(b.earned).toEqual(a.earned); expect(b.locks).toEqual(a.locks); expect(b.limit).toBe(90); expect(b.alarm).toBeNull();
  });
});

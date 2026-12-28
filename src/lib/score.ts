import type { Data, Habit } from './types';
import { addDays, key, lastDays, weekStart, weekday } from './dates';

export const isDue = (h: Habit, day: string) =>
  h.created <= day && (!h.archived || h.archived > day) && h.days.includes(weekday(day));
export const dueOn = (d: Data, day: string) => d.habits.filter((h) => isDue(h, day));
export const amount = (d: Data, h: Habit, day: string) => d.checks[day]?.[h.id] ?? 0;
export const isDone = (d: Data, h: Habit, day: string) => amount(d, h, day) >= h.target;

/** Consecutive scheduled days completed. Today only counts once done, and never breaks the streak early. */
export function streak(d: Data, h: Habit, today = key()): number {
  let n = 0;
  for (let day = today; day >= h.created; day = addDays(day, -1)) {
    if (!isDue(h, day)) continue;
    if (isDone(d, h, day)) n++;
    else if (day !== today) break;
  }
  return n;
}

export interface Part { label: string; earned: number; of: number }
/** 100 points: habits 60, food logged 20, training 20. Parts that do not apply hand their points to habits. */
export function dayScore(d: Data, day = key()): { total: number; parts: Part[] } {
  const due = dueOn(d, day);
  const trainDay = d.profile?.trainDays.includes(weekday(day)) ?? false;
  const trained = d.workouts.some((w) => w.date === day);
  const trainOf = trainDay || trained ? 20 : 0;
  const habitOf = due.length ? 80 - trainOf : 0;
  const ratio = due.length ? due.reduce((s, h) => s + Math.min(1, amount(d, h, day) / h.target), 0) / due.length : 0;
  const slots = new Set(d.meals.filter((m) => m.date === day).map((m) => m.slot)).size;
  const parts: Part[] = [
    ...(habitOf ? [{ label: 'Habits', earned: Math.round(ratio * habitOf), of: habitOf }] : []),
    { label: 'Food log', earned: Math.round((Math.min(3, slots) / 3) * 20), of: 20 },
    ...(trainOf ? [{ label: 'Training', earned: trained ? 20 : 0, of: 20 }] : []),
  ];
  const of = parts.reduce((s, p) => s + p.of, 0);
  return { total: Math.round((parts.reduce((s, p) => s + p.earned, 0) / of) * 100), parts };
}

export const weekPoints = (d: Data, today = key()) => {
  let sum = 0;
  for (let day = weekStart(today); day <= today; day = addDays(day, 1)) sum += dayScore(d, day).total;
  return sum;
};
export const mealsOn = (d: Data, day: string) => d.meals.filter((m) => m.date === day);
export const eaten = (d: Data, day: string) =>
  mealsOn(d, day).reduce((t, m) => ({ kcal: t.kcal + m.kcal, p: t.p + m.p, c: t.c + m.c, f: t.f + m.f }), { kcal: 0, p: 0, c: 0, f: 0 });
/** Share of scheduled habit days completed over the last n days, per habit. */
export const consistency = (d: Data, h: Habit, n = 14, today = key()) => {
  const days = lastDays(n, today).filter((x) => isDue(h, x) && (x !== today || isDone(d, h, x)));
  return days.length ? days.filter((x) => isDone(d, h, x)).length / days.length : null;
};

import type { Data, Habit } from './types';
import { addDays, key, lastDays, weekStart, weekday } from './dates';

const planned = (h: Habit, day: string) =>
  h.created <= day && (!h.archived || h.archived > day) && h.days.includes(weekday(day));
/** On a rough day only the habits that were kept are due, so the rest neither count nor break a streak. */
export const isDue = (d: Data, h: Habit, day: string) => planned(h, day) && (!d.easy[day] || d.easy[day].includes(h.id));
export const dueOn = (d: Data, day: string) => d.habits.filter((h) => isDue(d, h, day));
/** The amount that was asked for on that day, so changing a habit never rewrites the past. */
export const targetOn = (h: Habit, day: string) => h.was?.find((w) => day < w.until)?.target ?? h.target;
export const amount = (d: Data, h: Habit, day: string) => d.checks[day]?.[h.id] ?? 0;
export const isDone = (d: Data, h: Habit, day: string) => amount(d, h, day) >= targetOn(h, day);

/** Consecutive scheduled days completed. Today only counts once done, and never breaks the streak early. */
export function streak(d: Data, h: Habit, today = key()): number {
  let n = 0;
  for (let day = today; day >= h.created; day = addDays(day, -1)) {
    if (!isDue(d, h, day)) continue;
    if (isDone(d, h, day)) n++;
    else if (day !== today) break;
  }
  return n;
}

export interface Part { label: string; earned: number; of: number }
/** What a rough day can earn. It never lowers a score that is already higher. */
export const ROUGH_MAX = 50;
/** Two rough days in any seven. */
export const canEase = (d: Data, today = key()) => !d.easy[today] && lastDays(7, today).filter((x) => d.easy[x]).length < 2;
/** Keeps what is already done, plus the one habit that usually goes best. */
export function easiest(d: Data, day = key()): string[] {
  const due = dueOn(d, day), left = due.filter((h) => !isDone(d, h, day)).map((h) => ({ h, c: consistency(d, h, 28, day) ?? 0 })).sort((a, b) => b.c - a.c);
  return [...due.filter((h) => isDone(d, h, day)).map((h) => h.id), ...left.slice(0, 1).map((x) => x.h.id)];
}
/** 100 points: habits 60, food logged 20, training 20. Parts that do not apply hand their points to habits. */
export function dayScore(d: Data, day = key()): { total: number; parts: Part[] } {
  const due = d.habits.filter((h) => planned(h, day));
  const trainDay = d.profile?.trainDays.includes(weekday(day)) ?? false;
  const trained = d.workouts.some((w) => w.date === day);
  const trainOf = trainDay || trained ? 20 : 0;
  const habitOf = due.length ? 80 - trainOf : 0;
  const ratio = due.length ? due.reduce((s, h) => s + Math.min(1, amount(d, h, day) / targetOn(h, day)), 0) / due.length : 0;
  const slots = new Set(d.meals.filter((m) => m.date === day).map((m) => m.slot)).size;
  const parts: Part[] = [
    ...(habitOf ? [{ label: 'Habits', earned: Math.round(ratio * habitOf), of: habitOf }] : []),
    { label: 'Food log', earned: Math.round((Math.min(3, slots) / 3) * 20), of: 20 },
    ...(trainOf ? [{ label: 'Training', earned: trained ? 20 : 0, of: 20 }] : []),
  ];
  const of = parts.reduce((s, p) => s + p.of, 0), kept = d.easy[day] && dueOn(d, day);
  if (kept?.length) { const half = Math.round((kept.reduce((s, h) => s + Math.min(1, amount(d, h, day) / targetOn(h, day)), 0) / kept.length) * ROUGH_MAX); if (half >= Math.round((parts.reduce((s, p) => s + p.earned, 0) / of) * 100)) return { total: half, parts: [{ label: 'Rough day', earned: half, of: ROUGH_MAX }] }; }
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
  const days = lastDays(n, today).filter((x) => isDue(d, h, x) && (x !== today || isDone(d, h, x)));
  return days.length ? days.filter((x) => isDone(d, h, x)).length / days.length : null;
};

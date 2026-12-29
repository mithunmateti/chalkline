import type { Data, Habit } from './types';
import { lastDays, key } from './dates';
import { isDone, isDue } from './score';
import { showedUp } from './comeback';

export interface Pattern { name: string; with: number; without: number; days: [number, number] }
/** At least this many days of each kind before anything is said. */
export const ENOUGH = 7;
/**
 * Habits that go with better days: how much of everything else gets done with and without each one.
 * Days with nothing logged are left out, or every habit would seem to help. Small or shaky gaps are not shown.
 */
export function patterns(d: Data, today = key()): Pattern[] {
  const days = lastDays(91, today).slice(0, -1).filter((x) => !d.easy[x] && showedUp(d, x)), live = d.habits.filter((h) => !h.archived);
  const rest = (h: Habit | null, day: string) => { const o = d.habits.filter((x) => x.id !== h?.id && isDue(d, x, day)); return o.length ? o.filter((x) => isDone(d, x, day)).length / o.length : null; };
  const compare = (name: string, h: Habit | null, on: string[], did: (day: string) => boolean): Pattern | null => {
    const a: number[] = [], b: number[] = [];
    for (const day of on) { const r = rest(h, day); if (r !== null) (did(day) ? a : b).push(r); }
    if (a.length < ENOUGH || b.length < ENOUGH) return null;
    const mean = (x: number[]) => x.reduce((s, n) => s + n, 0) / x.length, spread = (x: number[]) => { const m = mean(x); return x.reduce((s, n) => s + (n - m) ** 2, 0) / (x.length - 1) / x.length; };
    const gap = mean(a) - mean(b);
    return gap >= 0.15 && gap >= 2.5 * Math.max(0.03, Math.sqrt(spread(a) + spread(b))) ? { name, with: mean(a), without: mean(b), days: [a.length, b.length] } : null;
  };
  return [
    ...live.map((h) => compare(h.name, h, days.filter((x) => isDue(d, h, x)), (x) => isDone(d, h, x))),
    compare('A workout', null, days, (x) => d.workouts.some((w) => w.date === x)),
    compare('A focus session', null, days, (x) => d.focus.some((f) => f.date === x)),
  ].filter((p) => p !== null).sort((x, y) => (y.with - y.without) - (x.with - x.without)).slice(0, 3);
}

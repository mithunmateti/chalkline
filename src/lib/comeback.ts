import type { Data } from './types';
import { addDays, key } from './dates';
import { dayScore } from './score';
import { firstDay } from './rank';

export const ARC = 30;
/** Anything logged counts as showing up, however small. */
export const showedUp = (d: Data, day: string) => dayScore(d, day).total > 0 || Object.values(d.checks[day] ?? {}).some((n) => n > 0) || [...d.focus, ...d.posture, ...d.reviews.filter((r) => !r.gone)].some((x) => x.date === day) || d.goals.some((g) => g.doneOn === day);

export interface Comeback { days: number; today: boolean; slipped: boolean; away: number; best: number }
/** Counts the days shown up in the current run. One missed day is forgiven, two in a row end it. */
export function comeback(d: Data, today = key()): Comeback {
  let days = 0, best = 0, missed = 0, ever = false;
  const logged = [...Object.keys(d.checks), ...d.meals.map((m) => m.date), ...d.workouts.map((w) => w.date), firstDay(d, today)].filter((x) => x <= today).sort()[0];
  for (let day = logged; day < today; day = addDays(day, 1)) {
    if (showedUp(d, day)) { days++; missed = 0; ever = true; best = Math.max(best, days); } else if (++missed >= 2) days = 0;
  }
  const now = showedUp(d, today); if (now) { days++; best = Math.max(best, days); }
  return { days, today: now, slipped: days > 0 && !now && missed === 1, away: ever && days === 0 ? missed : 0, best };
}
/** One line saying why today is worth opening the app for. */
export function reason(c: Comeback): { title: string; text: string } {
  if (c.today) return { title: `Day ${c.days} done`, text: c.days % ARC === 0 ? `That’s ${c.days} days of showing up. The next ${ARC} start tomorrow.` : `Come back tomorrow for day ${c.days + 1}.` };
  if (c.slipped) return { title: 'Yesterday slipped. You’re still in', text: `Log one thing today to make it day ${c.days + 1}.` };
  if (c.days) return { title: `Make today day ${c.days + 1}`, text: 'One small thing is enough to count.' };
  if (c.away) return { title: 'Today can be day 1 again', text: `You’ve been away ${c.away} days. Your best run is ${c.best} ${c.best === 1 ? 'day' : 'days'}, and it’s still yours.` };
  return { title: 'Day 1 starts with one tick', text: `Show up for ${ARC} days. You can miss one, just not two in a row.` };
}

import type { Data, Lock } from './types';
import { addDays, key, weekday } from './dates';
import { mins } from './day';

/** Screen time that is earned with a short exercise, and hours set aside to stay off apps. */
export type Move = 'Push-ups' | 'Squats' | 'Sit-ups' | 'Lunges' | 'Plank' | 'Breathe';
export const EARN = 15;
const USUAL: Record<Move, number> = { 'Push-ups': 15, Squats: 25, 'Sit-ups': 20, Lunges: 20, Plank: 30, Breathe: 60 };
export const MOVES = Object.keys(USUAL) as Move[];
/** Anyone who should ask a doctor first only gets breathing. */
export const movesFor = (d: Data): Move[] => (d.profile?.fit?.ask ? ['Breathe'] : MOVES);
/** About 60% of what the last fitness check showed, where there is one. */
export function amountOf(d: Data, m: Move): number {
  const c = [...d.fit].sort((a, b) => a.date.localeCompare(b.date)).at(-1), best = m === 'Push-ups' ? c?.pushups : m === 'Squats' ? c?.squats : m === 'Plank' ? c?.plank : undefined;
  if (best === undefined) return USUAL[m];
  return m === 'Plank' ? Math.min(60, Math.max(10, Math.round((best * 0.6) / 5) * 5)) : Math.min(30, Math.max(3, Math.round(best * 0.6)));
}
export const sayMove = (m: Move, n: number) => (m === 'Breathe' ? 'breathe for 1 minute' : m === 'Plank' ? `do a ${n}-second plank` : `do ${n} ${m.toLowerCase()}`);
export const upper = (s: string) => s[0].toUpperCase() + s.slice(1);

export const earnedOn = (d: Data, day = key()) => d.earned.filter((e) => e.date === day).reduce((s, e) => s + e.minutes, 0);
/** What one more exercise would give today. Zero once the daily limit is used up. */
export const nextEarn = (d: Data, day = key()) => (d.limit ? Math.max(0, Math.min(EARN, d.limit - earnedOn(d, day))) : EARN);
/** When earned time runs out, or 0 if none is running. */
export const openUntil = (d: Data, now = Date.now()) => { const t = Math.max(0, ...d.earned.map((e) => e.until)); return t > now ? t : 0; };

/** The scheduled block running now, and the minutes left in it. Blocks may run past midnight. */
export function blockNow(d: Data, now = new Date()): { lock: Lock; left: number } | null {
  const m = now.getHours() * 60 + now.getMinutes(), today = weekday(key(now)), yesterday = weekday(addDays(key(now), -1));
  for (const lock of d.locks) {
    const a = mins(lock.from), b = mins(lock.to);
    if (a < b ? lock.days.includes(today) && m >= a && m < b : lock.days.includes(today) && m >= a) return { lock, left: a < b ? b - m : 1440 - m + b };
    if (a > b && lock.days.includes(yesterday) && m < b) return { lock, left: b - m };
  }
  return null;
}
/** Days in a row with focused minutes. Today only counts once it has some, but doesn't break the row before that. */
export function focusRun(d: Data, today = key()): number {
  const days = new Set(d.focus.filter((f) => f.minutes > 0).map((f) => f.date));
  let day = days.has(today) ? today : addDays(today, -1), n = 0;
  while (days.has(day)) { n++; day = addDays(day, -1); }
  return n;
}
/** The next moment a clock shows this time. */
export function nextAt(time: string, now = new Date()): number {
  const t = new Date(now); t.setHours(Number(time.slice(0, 2)), Number(time.slice(3, 5)), 0, 0);
  if (t <= now) t.setDate(t.getDate() + 1);
  return t.getTime();
}

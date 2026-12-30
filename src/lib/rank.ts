import type { Data, Habit, Profile, When } from './types';
import { addDays, key } from './dates';
import { placed } from './day';
import { LIBRARY } from './plan';
import { dayScore } from './score';

/** Ten levels, named after what a wall is built from. XP is every day score added up, so 100 is a perfect day. */
export const RANKS = [
  { name: 'Dust', xp: 0, note: 'Everyone starts here.', color: '#A3A8B5' },
  { name: 'Clay', xp: 200, note: 'It’s starting to take shape.', color: '#D98359' },
  { name: 'Timber', xp: 600, note: 'A frame you can lean on.', color: '#C9964F' },
  { name: 'Brick', xp: 1400, note: 'One on top of another.', color: '#EF6A5B' },
  { name: 'Stone', xp: 3000, note: 'Hard to knock over.', color: '#93A9C1' },
  { name: 'Iron', xp: 5500, note: 'You show up when it’s dull.', color: '#4FB3A5' },
  { name: 'Steel', xp: 9000, note: 'You bend, and you hold.', color: '#38BDF8' },
  { name: 'Marble', xp: 14000, note: 'Now it’s about the details.', color: '#C4B5FD' },
  { name: 'Obsidian', xp: 22000, note: 'Sharp every single day.', color: '#9F67FF' },
  { name: 'Keystone', xp: 33000, note: 'Everything else rests on this.', color: '#FACC15' },
] as const;

export const firstDay = (d: Data, today = key()) => [...d.habits.map((h) => h.created), today].sort()[0];
export function xp(d: Data, today = key()) {
  let sum = 0;
  for (let day = firstDay(d, today); day <= today; day = addDays(day, 1)) sum += dayScore(d, day).total;
  return sum;
}
export function rankOf(points: number) {
  const i = RANKS.findLastIndex((r) => points >= r.xp), next = RANKS[i + 1];
  return { level: i + 1, rank: RANKS[i], next, share: next ? (points - RANKS[i].xp) / (next.xp - RANKS[i].xp) : 1 };
}

export const WHEN: [When, string][] = [['morning', 'Morning'], ['afternoon', 'Afternoon'], ['evening', 'Evening']];
/** The person's own choice first, then where their school or work hours put it, then their reminder time, then a sensible default. */
export function slotOf(h: Habit, p?: Profile | null): When {
  const by = placed(h, p);
  if (by) return by;
  if (h.when) return h.when;
  if (h.remind) { const hour = Number(h.remind.slice(0, 2)); return hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'; }
  return LIBRARY.find((s) => s.name === h.name)?.when ?? 'afternoon';
}

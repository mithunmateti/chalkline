import type { Busy, Habit, Profile, When } from './types';

/** When someone's school, classes or work run, and what that means for the rest of the day. */
const week = [1, 2, 3, 4, 5];
export function usual(life: Profile['life'], hours?: Profile['hours']): Busy | undefined {
  if (life === 'school') return { from: '08:00', to: '15:00', days: week };
  if (life === 'college') return { from: '09:00', to: '16:00', days: week };
  if (life === 'work') return hours === 'varies' ? { from: '', to: '', days: week } : hours === 'night' ? { from: '22:00', to: '06:00', days: week } : { from: '09:00', to: '17:00', days: week };
  return undefined;
}
export const DUTY = { school: 'School', college: 'Classes', work: 'Work', other: '' } as const;
export const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export const hhmm = (m: number) => { const x = ((m % 1440) + 1440) % 1440; return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`; };
export const clock = (t: string) => new Date(2026, 0, 1, Number(t.slice(0, 2)), Number(t.slice(3, 5))).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
export const slotAt = (m: number): When => { const h = (((m % 1440) + 1440) % 1440) / 60; return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'; };
/** Both times, or nothing: an empty box means the hours change. */
export const hoursOf = (p?: Profile | null) => (p?.busy?.from && p.busy.to && p.busy.from !== p.busy.to ? p.busy : undefined);
export const busyOn = (p: Profile | null | undefined, weekday: number) => { const b = hoursOf(p); return b?.days.includes(weekday) ? b : undefined; };

type Anchor = 'before' | 'during' | 'after';
/** Habits tied to the school or work day, so they move when its hours do. */
const ANCHOR: Record<string, Anchor> = {
  'Homework before screens': 'after', 'Phone in another room while I study': 'after', 'Move after school': 'after', 'Say hi to someone new at school': 'during', 'Ask one question in class': 'during',
  'Walk between classes': 'during', 'Speak up once in class': 'during',
  'Get outside before work': 'before', 'Warm up before work': 'before', 'Take one proper break': 'during', 'Chat with a coworker about something else': 'during', 'Stand up and move': 'during', 'Sit tall and reset my shoulders': 'during',
  'Write down tomorrow’s first task': 'after', 'Put work messages away': 'after', 'Put my feet up': 'after', 'Stretch my calves and back': 'after', 'Eat protein after work': 'after', 'Loosen up after work': 'after',
};
export const anchorOf = (h: Pick<Habit, 'name' | 'fixed'>): Anchor | undefined => (!h.fixed && Object.hasOwn(ANCHOR, h.name) ? ANCHOR[h.name] : undefined);
/** Where the day's hours put a habit, or nothing when they don't decide it. */
export function placed(h: Pick<Habit, 'name' | 'fixed'>, p?: Profile | null): When | undefined {
  const a = anchorOf(h), b = hoursOf(p);
  if (!a || !b) return undefined;
  const from = mins(b.from), span = (mins(b.to) - from + 1440) % 1440;
  return slotAt(a === 'before' ? from - 60 : a === 'after' ? from + span : from + span / 2);
}
/** Training goes after the day's hours, or before them when they start at noon or later. */
export function trainSlot(p: Profile, weekday: number): When {
  if (p.trainAt) return p.trainAt;
  const b = busyOn(p, weekday);
  if (!b) return 'afternoon';
  const from = mins(b.from);
  return from >= 17 * 60 ? 'afternoon' : from >= 12 * 60 ? 'morning' : slotAt(mins(b.to));
}

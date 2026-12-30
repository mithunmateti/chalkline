import type { Habit, Profile } from './types';
import { LIBRARY, type Seed } from './plan';

/** A suggestion, with who it suits. Anything left out of `fit` suits everyone in the group. */
export interface Tip extends Seed { why: string; fit: Pick<Profile, 'life' | 'hours' | 'load'> }
export const LIFE: [NonNullable<Profile['life']>, string, string][] = [
  ['school', 'School student', 'Classes, homework and friends'], ['college', 'College student', 'Lectures, deadlines and your own schedule'], ['work', 'Working', 'Any kind of job'], ['other', 'Something else', 'General suggestions'],
];
/** Workers describe their own days. The app never asks for, or guesses, a job title. */
export const HOURS: [NonNullable<Profile['hours']>, string][] = [['day', 'Daytime'], ['night', 'Evenings or nights'], ['varies', 'It changes']];
export const LOAD: [NonNullable<Profile['load']>, string][] = [['sit', 'Mostly sitting'], ['feet', 'Mostly on my feet'], ['heavy', 'Physically demanding'], ['mix', 'A mix']];

const all = [0, 1, 2, 3, 4, 5, 6], week = [1, 2, 3, 4, 5], before = [0, 1, 2, 3, 4];
const tip = (fit: Tip['fit'], area: Seed['area'], when: Seed['when'], name: string, why: string, target = 1, unit = '', days = all): Tip => ({ fit, area, when, name, why, target, unit, days });
const school = { life: 'school' } as const, college = { life: 'college' } as const, work = { life: 'work' } as const;
export const TIPS: Tip[] = [
  tip(school, 'work', 'evening', 'Pack my school bag', 'One less thing to rush in the morning.', 1, '', before),
  tip(school, 'work', 'afternoon', 'Homework before screens', 'It’s easier to start before you get comfortable.', 30, 'min', week),
  tip(school, 'mind', 'afternoon', 'Phone in another room while I study', 'You’ll finish sooner without it next to you.', 1, '', week),
  tip(school, 'mind', 'evening', 'Lights out on time', 'What you learned today sticks better after sleep.', 1, '', before),
  tip(school, 'people', 'morning', 'Say hi to someone new at school', 'Small hellos make the next one easier.', 1, '', week),
  tip(school, 'people', 'morning', 'Ask one question in class', 'Good practice at speaking up.', 1, '', week),
  tip(school, 'body', 'afternoon', 'Move after school', 'You’ve been sitting in class most of the day.', 20, 'min', week),
  tip(school, 'looks', 'evening', 'Lay out my school clothes', 'A calmer start tomorrow.', 1, '', before),
  tip(college, 'work', 'evening', 'Go over today’s notes', 'A quick review now makes exam weeks lighter.', 10, 'min', week),
  tip(college, 'work', 'morning', 'Start the next assignment early', 'A rough first page beats a blank one the night before.', 25, 'min', week),
  tip(college, 'mind', 'evening', 'Stop studying at a set time', 'Without a finish line, work fills the whole evening.'),
  tip(college, 'mind', 'evening', 'Plan tomorrow around my classes', 'The gaps between lectures are easy to lose.', 1, '', before),
  tip(college, 'people', 'afternoon', 'Eat with someone', 'An easy way to see people when days are busy.'),
  tip(college, 'people', 'morning', 'Speak up once in class', 'Good practice for interviews and presentations.', 1, '', week),
  tip(college, 'body', 'afternoon', 'Walk between classes', 'Exercise that needs no extra time.', 10, 'min', week),
  tip(college, 'body', 'evening', 'Cook one simple meal', 'Cheaper than takeaway, and you know what’s in it.'),
  tip(college, 'looks', 'afternoon', 'Fix my posture while I study', 'Long reading sessions pull your head forward.', 3, 'times'),
  tip(work, 'work', 'evening', 'Write down tomorrow’s first task', 'You’ll start without having to think about it.'),
  tip(work, 'mind', 'evening', 'Put work messages away', 'Time off only helps if it feels like time off.'),
  tip(work, 'mind', 'afternoon', 'Take one proper break', 'Step away from where you work, even briefly.'),
  tip(work, 'people', 'afternoon', 'Chat with a coworker about something else', 'Work is easier with people you know.'),
  tip(work, 'looks', 'evening', 'Get my work clothes ready', 'One decision fewer before you leave.'),
  tip({ ...work, hours: 'day' }, 'body', 'morning', 'Get outside before work', 'Morning light helps you wake up.', 10, 'min'),
  tip({ ...work, hours: 'night' }, 'mind', 'morning', 'Dark, quiet room before I sleep', 'You sleep while it’s light out, so block it.'),
  tip({ ...work, hours: 'night' }, 'body', 'afternoon', 'Get daylight after I wake up', 'It tells your body the day has started.', 10, 'min'),
  tip({ ...work, hours: 'varies' }, 'mind', 'evening', 'Check my next shift and set a bedtime', 'Your hours change, so your sleep needs a plan.'),
  tip({ ...work, hours: 'varies' }, 'work', 'morning', 'Pick today’s one must-do', 'It survives even when the schedule doesn’t.'),
  tip({ ...work, load: 'sit' }, 'body', 'afternoon', 'Stand up and move', 'You sit for most of your work day.', 5, 'times'),
  tip({ ...work, load: 'sit' }, 'looks', 'afternoon', 'Sit tall and reset my shoulders', 'Hours in a chair round your back.', 3, 'times'),
  tip({ ...work, load: 'feet' }, 'body', 'evening', 'Put my feet up', 'You’re on them for most of your work day.', 10, 'min'),
  tip({ ...work, load: 'feet' }, 'body', 'evening', 'Stretch my calves and back', 'They take the strain when you stand a lot.', 5, 'min'),
  tip({ ...work, load: 'heavy' }, 'body', 'morning', 'Warm up before work', 'Heavy work goes better on warm muscles.', 5, 'min'),
  tip({ ...work, load: 'heavy' }, 'body', 'evening', 'Eat protein after work', 'It helps your muscles recover.'),
  tip({ ...work, load: 'mix' }, 'body', 'evening', 'Loosen up after work', 'A few easy stretches for whatever the day asked of you.', 5, 'min'),
];

const keys = ['life', 'hours', 'load'] as const;
const norm = (s: string) => s.trim().toLowerCase();
/** Everything that suits this person and isn't in their plan yet, best match first. Habits they removed stay gone. */
export function tipsFor(p: Profile, habits: Habit[] = []): Tip[] {
  const out = new Set([...habits.map((h) => h.name), ...(p.skipped ?? [])].map(norm));
  const general: Tip[] = LIBRARY.map((s) => ({ ...s, why: 'A good habit for most people.', fit: {} }));
  // Suiting someone's days counts for more than matching a chosen area, so general habits only come up last.
  const score = (t: Tip) => (t.fit.life ? 10 : 0) + (p.focus.includes(t.area) ? 4 : 0) + keys.filter((k) => t.fit[k]).length * 2;
  const days = p.busy?.days.length ? p.busy.days : null, fitDays = (t: Tip): Tip => (!days ? t : t.days === week ? { ...t, days: [...days] } : t.days === before ? { ...t, days: days.map((x) => (x + 6) % 7).sort() } : t);
  const ranked = [...TIPS, ...general].filter((t) => keys.every((k) => !t.fit[k] || t.fit[k] === p[k]) && !out.has(norm(t.name))).map((t, i) => ({ t, i, s: score(t) })).sort((a, b) => b.s - a.s || a.i - b.i).map((x) => fitDays(x.t));
  // The first few come from different areas, so one part of life doesn't fill the list.
  const seen = new Set<string>(), first = ranked.filter((t) => p.focus.includes(t.area) && t.fit.life === ranked[0]?.fit.life && !seen.has(t.area) && seen.add(t.area));
  return [...first, ...ranked.filter((t) => !first.includes(t))];
}
/** The starting plan: water plus the best matches for each chosen area, capped so the first week is winnable. */
export function startPlan(p: Profile): Seed[] {
  const per = p.focus.length > 2 ? 1 : 2, tips = tipsFor(p).filter((t) => t.name !== LIBRARY[0].name);
  return [LIBRARY[0], ...p.focus.flatMap((a) => tips.filter((t) => t.area === a).slice(0, per))].slice(0, 6);
}

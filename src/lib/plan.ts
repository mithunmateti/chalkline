import type { Area, Habit, Profile, Targets } from './types';
import { key, uid } from './dates';

const ACTIVITY = [1.2, 1.375, 1.55, 1.725];
/** Mifflin-St Jeor estimate. Deficits are never applied under 18 and never go below a floor. */
export function targetsFor(p: Profile): Targets {
  const sexTerm = p.sex === 'male' ? 5 : p.sex === 'female' ? -161 : -78;
  const maintain = (10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + sexTerm) * ACTIVITY[p.activity];
  const bmi = p.weightKg / (p.heightCm / 100) ** 2;
  let kcal = maintain;
  if (p.aim === 'lose' && p.age >= 18 && bmi >= 18.5) kcal = maintain * 0.85;
  if (p.aim === 'gain') kcal = maintain * 1.1;
  const floor = p.sex === 'male' ? 1500 : p.sex === 'female' ? 1200 : 1350;
  kcal = Math.round(Math.max(kcal, floor) / 10) * 10;
  const protein = Math.round(Math.min(p.weightKg * 1.6, (kcal * 0.35) / 4));
  const fat = Math.round((kcal * 0.28) / 9);
  return { kcal, p: protein, f: fat, c: Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4)) };
}

export type Seed = Pick<Habit, 'name' | 'area' | 'target' | 'unit' | 'when'> & { days?: number[] };
export const AREAS: Record<Area, { label: string; hint: string }> = {
  body: { label: 'Fitness', hint: 'Get stronger and move more' },
  mind: { label: 'Focus and calm', hint: 'Less phone, better sleep' },
  looks: { label: 'Appearance', hint: 'Skin, grooming, posture' },
  people: { label: 'Social confidence', hint: 'Talk to more people' },
  work: { label: 'Discipline', hint: 'Study, work, side projects' },
};
export const LIBRARY: Seed[] = [
  { name: 'Drink water', area: 'body', target: 8, unit: 'glasses', when: 'morning' },
  { name: 'Walk outside', area: 'body', target: 20, unit: 'min', when: 'afternoon' },
  { name: 'Stretch', area: 'body', target: 10, unit: 'min', when: 'evening' },
  { name: 'Phone out of the bedroom', area: 'mind', target: 1, unit: '', when: 'evening' },
  { name: 'Read', area: 'mind', target: 10, unit: 'pages', when: 'evening' },
  { name: 'Sit quietly', area: 'mind', target: 5, unit: 'min', when: 'morning' },
  { name: 'Wash face, morning and night', area: 'looks', target: 2, unit: 'times', when: 'morning' },
  { name: 'Posture reset', area: 'looks', target: 3, unit: 'times', when: 'afternoon' },
  { name: 'Lay out tomorrow’s clothes', area: 'looks', target: 1, unit: '', when: 'evening' },
  { name: 'Start one conversation', area: 'people', target: 1, unit: '', when: 'afternoon' },
  { name: 'Message a friend first', area: 'people', target: 1, unit: '', when: 'evening' },
  { name: 'Give a sincere compliment', area: 'people', target: 1, unit: '', when: 'afternoon' },
  { name: 'Deep work', area: 'work', target: 45, unit: 'min', when: 'morning' },
  { name: 'Plan tomorrow in three lines', area: 'work', target: 1, unit: '', when: 'evening' },
  { name: 'Hardest task before noon', area: 'work', target: 1, unit: '', when: 'morning' },
];
export const toHabit = (s: Seed): Habit => ({ id: uid(), name: s.name, area: s.area, target: s.target, unit: s.unit, when: s.when, days: s.days ?? [0, 1, 2, 3, 4, 5, 6], created: key() });
/** Two habits per chosen area plus water, capped at six so the first week is winnable. */
export function suggest(focus: Area[]): Seed[] {
  const per = focus.length > 2 ? 1 : 2;
  const picks = focus.flatMap((a) => LIBRARY.filter((s) => s.area === a && s.name !== 'Drink water').slice(0, per));
  return [LIBRARY[0], ...picks].slice(0, 6);
}

/** One small social step per day, easiest first. */
export const SOCIAL_STEPS = [
  'Say good morning to someone you usually walk past.',
  'Ask a cashier how their day is going, and wait for the answer.',
  'Hold eye contact until the other person finishes their sentence.',
  'Ask one follow-up question in every conversation today.',
  'Send a voice note where you would normally text.',
  'Tell someone exactly what you liked about their work.',
  'Share an opinion in a group before anyone asks for it.',
  'Invite one person for a coffee or a walk.',
  'Introduce yourself to someone whose name you should already know.',
  'Say no to one thing without over-explaining.',
];

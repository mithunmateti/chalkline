import type { Data, FitCheck, FitGoal, Goal, Profile } from './types';
import type { Seed } from './plan';
import { addDays, key, lastDays, weekday } from './dates';
import { type Move, type Routine, ROUTINES, routineFor } from './workouts';
import { firstDay } from './rank';

export const GOALS: [FitGoal, string, string][] = [['muscle', 'Build muscle', 'Bigger and firmer, slowly'], ['strength', 'Get stronger', 'Harder moves, more control'], ['height', 'Grow and stand tall', 'What really helps, and what doesn’t'], ['stamina', 'Last longer', 'Less out of breath'], ['bend', 'Move freely', 'Looser hips, back and shoulders']];
export const KIT: [NonNullable<Profile['fit']>['kit'], string][] = [['none', 'Nothing'], ['bar', 'A pull-up bar'], ['gym', 'A gym or dumbbells']];
export const SORE: [string, string][] = [['knees', 'Knees'], ['shoulders', 'Shoulders'], ['wrists', 'Wrists'], ['back', 'Back']];
export const SHORT = 'Five-minute version';

type Rung = Move & { hurts?: string[]; top?: number };
const R = (name: string, amount: number, muscles: string, cue: string, more: { unit?: 'sec'; hurts?: string[]; top?: number } = {}): Rung => ({ name, sets: 2, amount, muscles, cue, unit: more.unit ?? 'reps', hurts: more.hurts, top: more.top });
/** Each ladder goes from easiest to hardest. Reaching the top of one step moves you to the next. */
const L = {
  push: [R('Incline push-up', 8, 'Chest, triceps', 'Hands on something solid that can’t slide, like a wall or a heavy table.', { hurts: ['shoulders', 'wrists'] }), R('Knee push-up', 8, 'Chest, triceps', 'Straight line from knees to head.', { hurts: ['shoulders', 'wrists'] }), R('Push-up', 5, 'Chest, triceps', 'Keep one straight line from head to heel. Drop to your knees if your hips sag.', { hurts: ['shoulders', 'wrists'] }), R('Slow push-up', 5, 'Chest, triceps', 'Three seconds down, one second up.', { hurts: ['shoulders', 'wrists'] }), R('Feet-raised push-up', 5, 'Chest, shoulders', 'Feet on a low step that can’t move. Keep your hips level.', { hurts: ['shoulders', 'wrists'] })],
  squat: [R('Chair squat', 8, 'Legs', 'Sit back to a chair, touch it lightly, stand up.', { hurts: ['knees'] }), R('Squat', 8, 'Legs', 'Sit between your heels and keep your whole foot down.', { hurts: ['knees'] }), R('Reverse lunge', 8, 'Legs', 'Step back far enough that your front shin stays upright. Count each leg.', { hurts: ['knees'] }), R('Split squat', 8, 'Legs', 'One foot forward, one back, and lower straight down. Count each leg.', { hurts: ['knees'] })],
  hinge: [R('Glute bridge', 10, 'Glutes, hamstrings', 'Pause for a second at the top.'), R('One-leg glute bridge', 6, 'Glutes, hamstrings', 'Keep your hips level. Count each leg.')],
  pullBar: [R('Bar hang', 10, 'Back, grip', 'Hang with straight arms. Step down, don’t drop.', { unit: 'sec', hurts: ['shoulders'], top: 40 }), R('Slow lowering', 3, 'Back, arms', 'Step up to the top of a pull-up, then lower for three seconds.', { hurts: ['shoulders'], top: 6 }), R('Pull-up', 3, 'Back, arms', 'Start each rep by pulling your shoulders down.', { hurts: ['shoulders'] })],
  row: [R('Backpack row', 8, 'Back, arms', 'A light bag. Bend at the hips with a flat back and pull to your waist.', { hurts: ['back'] })],
  back: [R('Lying Y raise', 8, 'Upper back', 'Face down, arms in a Y. Lift your thumbs, not your chin.'), R('Superman hold', 10, 'Back', 'Lift chest and thighs together, look at the floor.', { unit: 'sec', hurts: ['back'], top: 30 })],
  core: [R('Plank', 15, 'Core', 'Squeeze glutes and pull ribs down.', { unit: 'sec', hurts: ['shoulders'], top: 60 })],
  bug: [R('Dead bug', 6, 'Core', 'Lower back stays pressed into the floor. Count each side.')],
  side: [R('Side plank', 10, 'Side core', 'Stack your shoulders and lift the bottom hip. Do both sides.', { unit: 'sec', hurts: ['shoulders'], top: 40 })],
  pike: [R('Pike push-up', 5, 'Shoulders', 'Hips high, lower your head slowly between your hands.', { hurts: ['shoulders', 'wrists'] })],
  calf: [R('Calf raise', 10, 'Calves', 'Slow on the way down.', { top: 20 })],
  step: [R('Step-up', 30, 'Legs, heart', 'A low, solid step. Go at a pace where you can still talk.', { unit: 'sec', hurts: ['knees'], top: 60 })],
  march: [R('Fast march', 30, 'Heart', 'On the spot, knees to hip height if that’s comfortable.', { unit: 'sec', top: 60 })],
  hip: [R('Half-kneeling hip stretch', 30, 'Hip flexors', 'Tuck your pelvis before you lean forward. Do both sides.', { unit: 'sec', hurts: ['knees'], top: 40 })],
  chest: [R('Doorway chest stretch', 30, 'Chest', 'Step through until you feel it across the front of your shoulder.', { unit: 'sec', hurts: ['shoulders'], top: 40 })],
  tall: [R('Wall slide', 8, 'Upper back', 'Keep forearms on the wall as you reach up.', { hurts: ['shoulders'] })],
  gSquat: [R('Goblet squat', 8, 'Legs', 'Hold one dumbbell at your chest and keep your whole foot down.', { hurts: ['knees'] })],
  gPush: [R('Dumbbell bench press', 8, 'Chest, triceps', 'Lower slowly until your elbows are level with the bench.', { hurts: ['shoulders'] })],
  gPull: [R('Lat pulldown', 8, 'Back, arms', 'Pull to the top of your chest.', { hurts: ['shoulders'] })],
  gRow: [R('Seated row', 8, 'Back, arms', 'Finish with elbows behind you, not shoulders up.')],
  gHinge: [R('Dumbbell deadlift', 8, 'Glutes, hamstrings', 'Push your hips back with a flat back, weights close to your legs.', { hurts: ['back'] })],
  gPress: [R('Dumbbell shoulder press', 8, 'Shoulders', 'Sit tall and press without arching your back.', { hurts: ['shoulders'] })],
} satisfies Record<string, Rung[]>;
type Ladder = keyof typeof L;
export const LADDERS: Record<string, Rung[]> = L;
/** Every move the app can explain, for cues and the exercise list. */
export const MOVES: Move[] = [...new Map([...Object.values(LADDERS).flat(), ...ROUTINES.flatMap((r) => r.moves)].map((m) => [m.name, m])).values()];
const LOADED = new Set<Ladder>(['gSquat', 'gPush', 'gPull', 'gRow', 'gHinge', 'gPress']);
const ALWAYS: Ladder[] = ['bug', 'hinge', 'back', 'calf'];

export const lastCheck = (d: Data): FitCheck | undefined => [...d.fit].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
export const checkDue = (d: Data, today = key()) => { const c = lastCheck(d); return !c || c.date <= addDays(today, -28); };
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Where to start on a ladder. With no check yet, everyone starts at the easiest step. */
function startAt(l: Ladder, c?: FitCheck): [number, number?] {
  if (!c) return [0];
  const some = (n: number, lo: number) => Math.max(lo, Math.round(n * 0.6));
  if (l === 'push') return c.pushups < 3 ? [0] : c.pushups < 8 ? [1] : c.pushups < 20 ? [2, some(c.pushups, 5)] : c.pushups < 30 ? [3] : [4];
  if (l === 'squat') return c.squats < 10 ? [0] : c.squats < 25 ? [1, some(c.squats, 6)] : c.squats < 40 ? [2] : [3];
  if (l === 'pullBar') return !c.pullups ? [0] : c.pullups < 3 ? [1] : [2, some(c.pullups, 3)];
  if (l === 'core') return [0, clamp(Math.round((c.plank * 0.6) / 5) * 5, 10, 60)];
  return [0];
}
/** The move to do now: starts from the check, then follows what was really done. */
function now(d: Data, l: Ladder, sets: number, cap: number, young: boolean): Move {
  const c = lastCheck(d), rungs: Rung[] = L[l], loaded = LOADED.has(l); let [i, amount = rungs[i].amount] = startAt(l, c), kg: number | undefined;
  for (;;) {
    const r = rungs[i], top = r.top ?? cap; amount = Math.min(amount, top);
    const w = [...d.workouts].reverse().find((x) => x.name !== SHORT && (loaded || !c || x.date >= c.date) && x.entries.some((e) => e.exercise === r.name)), done = w?.entries.find((e) => e.exercise === r.name)?.sets ?? [];
    if (done.length) {
      const low = Math.min(...done.map((s) => s.reps)), was = Math.min(...done.map((s) => s.kg)); if (loaded) kg = was;
      if (done.length < 2) amount = clamp(low, 1, top);
      else if (low < top) amount = clamp(low + (r.unit === 'sec' ? 5 : 1), 1, top);
      else if (loaded && was > 0) { kg = was + (young ? 1 : 2.5); amount = r.amount; }
      else if (i < rungs.length - 1) { i++; amount = rungs[i].amount; continue; }
      else amount = top;
    }
    return { name: r.name, unit: r.unit, sets, amount, cue: r.cue, muscles: r.muscles, ...(kg !== undefined ? { kg } : {}) };
  }
}
const EASY: Ladder[] = ['tall', 'hip', 'chest', 'march'];
const make = (d: Data, name: string, note: string, ls: Ladder[], sets: number, cap: number): Routine => {
  const p = d.profile!, sore = p.fit?.sore ?? [], fine = (l: Ladder) => !L[l].some((r) => (r as Rung).hurts?.some((h) => sore.includes(h)));
  const want = ls.length, picked = [...new Set(ls.filter(fine))]; for (const l of ALWAYS) if (picked.length < want && !picked.includes(l) && fine(l)) picked.push(l);
  const moves = picked.map((l) => now(d, l, EASY.includes(l) || l === 'step' ? Math.min(2, sets) : sets, cap, p.age < 18)), secs = moves.reduce((s, m) => s + m.sets * ((m.unit === 'sec' ? m.amount : m.amount * 4) + 60), 0);
  return { name, where: p.fit?.kit === 'gym' ? 'Gym' : 'Home', minutes: Math.max(5, Math.round((secs / 60 + 3) / 5) * 5), note, moves, exact: true };
};
/** Which training days are for strength. Under 18 that is at most three, so there is always time to recover. */
export function strengthDays(p: Profile): number[] {
  const days = [...p.trainDays].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)), max = p.age < 18 ? 3 : 5;
  return days.length <= max ? days : Array.from({ length: max }, (_, i) => days[Math.floor((i * days.length) / max)]);
}
/** The session for a weekday, or null on a rest day. */
export function sessionFor(d: Data, wd: number, gym = false): Routine | null {
  const p = d.profile, f = p?.fit;
  if (!p || !f) return routineFor(wd, p?.trainDays ?? [], gym);
  if (!p.trainDays.includes(wd)) return null;
  const easy = () => make(d, 'Easy movement', 'Gentle on purpose, so your body can catch up.', EASY, 2, 10);
  const strong = strengthDays(p), i = strong.indexOf(wd);
  if (f.ask || i < 0) return easy();
  const young = p.age < 18, has = (g: FitGoal) => f.goals.includes(g), sets = Math.min(young ? 3 : 4, { new: 2, some: 3, regular: 4 }[f.past]), n = f.minutes <= 15 ? 3 : f.minutes <= 25 ? 4 : 5;
  // Going for strength moves you to harder steps sooner. Growing bodies stay with lighter, longer sets.
  const cap = young ? 15 : has('strength') && !has('muscle') ? 8 : 12, g = f.kit === 'gym', bar = f.kit === 'bar';
  const push: Ladder = g ? 'gPush' : 'push', squat: Ladder = g ? 'gSquat' : 'squat', hinge: Ladder = g ? 'gHinge' : 'hinge', pull: Ladder = g ? 'gPull' : bar ? 'pullBar' : 'row', row: Ladder = g ? 'gRow' : bar ? 'row' : 'back', press: Ladder = g ? 'gPress' : (lastCheck(d)?.pushups ?? 0) >= 8 ? 'pike' : 'tall';
  // Back-to-back days work different muscles. With a day between, every session covers the whole body.
  const close = strong.some((x) => strong.includes((x + 1) % 7)), kinds: [string, Ladder[]][] = close
    ? [['Push and core', [push, press, 'core', 'side', 'bug']], ['Legs', [squat, hinge, 'calf', 'bug', 'side']], ['Pull and core', [pull, row, 'bug', 'side', 'back']]]
    : [['Whole body A', [squat, push, pull, 'core', hinge]], ['Whole body B', [hinge, row, press, squat, 'side']]];
  const [name, ls] = kinds[i % kinds.length], extra: Ladder[] = [...(has('stamina') ? [f.sore.includes('knees') ? 'march' : 'step'] as Ladder[] : []), ...(has('height') ? ['tall'] as Ladder[] : []), ...(has('bend') ? ['hip', 'chest'] as Ladder[] : [])];
  return make(d, name, g ? 'Pick a weight you could lift three more times.' : 'Stop each set while you could still do two more.', [...ls.slice(0, n), ...extra.slice(0, 2)], sets, cap);
}
/** For days when starting is the hard part. One set of the first two moves still counts. */
export const shortOf = (r: Routine): Routine => ({ ...r, name: SHORT, minutes: 5, note: 'One set of two moves.', moves: r.moves.slice(0, 2).map((m) => ({ ...m, sets: 1, amount: Math.max(1, Math.ceil(m.amount / 2)) })) });

/** Planned sessions that happened in the last four weeks. Rough days and today don't count against anyone. */
export function kept(d: Data, today = key()): { done: number; of: number } {
  const from = firstDay(d, today), on = lastDays(29, today).slice(0, -1).filter((x) => x >= from && !d.easy[x] && d.profile!.trainDays.includes(weekday(x)));
  return { of: on.length, done: on.filter((x) => d.workouts.some((w) => w.date === x)).length };
}
export const TESTS: { id: 'pushups' | 'squats' | 'plank' | 'pullups'; label: string; unit: string; how: string; steps: number[] }[] = [
  { id: 'pushups', label: 'Push-ups', unit: 'reps', how: 'Full push-ups in a row. Stop when your hips sag. Zero is a fine place to start.', steps: [1, 5, 10, 20, 30, 40] },
  { id: 'squats', label: 'Squats', unit: 'reps', how: 'In a row, heels down. Stop when it gets sloppy, or at 50.', steps: [10, 20, 30, 40, 50] },
  { id: 'plank', label: 'Plank', unit: 'sec', how: 'On your forearms. Stop when your back dips, or at two minutes.', steps: [20, 30, 45, 60, 90, 120] },
  { id: 'pullups', label: 'Pull-ups', unit: 'reps', how: 'From straight arms, chin over the bar.', steps: [1, 3, 5, 8, 10, 15] },
];
const word = (id: string) => TESTS.find((t) => t.id === id)!;
export const targetTitle = (id: string, n: number) => (id === 'plank' ? `Hold a plank for ${n} seconds` : `Do ${n} ${n === 1 ? word(id).label.toLowerCase().replace(/s$/, '') : word(id).label.toLowerCase()}`);
/** The next round number worth aiming for. */
export function nextTarget(d: Data, id: (typeof TESTS)[number]['id'], today = key()): Omit<Goal, 'id'> | null {
  const v = lastCheck(d)?.[id], n = v === undefined ? undefined : word(id).steps.find((x) => x > v);
  return n === undefined ? null : { title: targetTitle(id, n), why: '', unit: word(id).unit, start: v!, current: v!, target: n, due: addDays(today, 56) };
}
/** A new check moves the goals that came from an earlier one. */
export const updateGoals = (goals: Goal[], c: Omit<FitCheck, 'id'>): Goal[] => goals.map((g) => { const t = g.doneOn ? undefined : TESTS.find((x) => g.title === targetTitle(x.id, g.target)), v = t && c[t.id]; return v === undefined ? g : { ...g, current: v, ...(v >= g.target ? { doneOn: c.date } : {}) }; });

export interface Advice { title: string; lines: string[]; habits: Seed[] }
const S = (name: string, area: Seed['area'], when: Seed['when'], target = 1, unit = ''): Seed => ({ name, area, when, target, unit });
export function advice(d: Data, g: FitGoal): Advice {
  const p = d.profile!, young = p.age < 18;
  if (g === 'muscle') return { title: 'Building muscle', lines: ['Train, eat enough and sleep. Muscle grows on the days between sessions.', ...(young ? ['How much you gain depends a lot on puberty, and everyone’s starts at a different time. You’ll get stronger first, and that counts.', 'Normal meals do the job. You don’t need powders, creatine or anything sold to build muscle.'] : [`Your food target has ${d.targets.p} g of protein a day. Spread it over your meals.`, 'Expect strength in weeks and visible change in months.'])], habits: [S('Protein with every meal', 'body', 'afternoon', 3, 'meals'), S('Eat breakfast', 'body', 'morning')] };
  if (g === 'strength') return { title: 'Getting stronger', lines: ['Good form first, then more reps, then a harder version. The plan moves you up by itself.', young ? 'Don’t test the heaviest weight you can lift. Have an adult who knows the moves with you when you use weights.' : 'Leave two reps in the tank on most sets. You’ll recover faster and progress for longer.'], habits: [S('Warm up before training', 'body', 'afternoon', 5, 'min')] };
  if (g === 'height') return young ? { title: 'Growing taller', lines: ['No exercise, stretch or supplement makes you taller. Your genes decide most of it, and your body follows its own timing.', 'You can give it what it needs: 8 to 10 hours of sleep, enough food, and milk, yoghurt or other calcium-rich food.', 'Safe strength training doesn’t stop you growing. Skipping meals can slow it down.', 'If you haven’t grown in a year, or you’re worried, ask a doctor. It’s a common question.'], habits: [S('In bed for 9 hours of sleep', 'body', 'evening'), S('Eat something with calcium', 'body', 'morning', 2, 'times'), S('Stand tall reset', 'looks', 'afternoon', 3, 'times')] }
    : { title: 'Standing taller', lines: ['Most people stop growing by their late teens, and no exercise or supplement changes that.', 'Posture is the part you can change. A stronger back and looser chest help you use the height you have.'], habits: [S('Stand tall reset', 'looks', 'afternoon', 3, 'times')] };
  if (g === 'stamina') return { title: 'Lasting longer', lines: ['Go at a pace where you can still talk. Slow and often beats hard and rare.', young ? 'Aim for about an hour of moving a day. Sport, cycling and walking to school all count.' : 'Aim for about 150 minutes a week. Brisk walking counts.'], habits: [young ? S('Move around outside', 'body', 'afternoon', 30, 'min') : S('Brisk walk', 'body', 'afternoon', 20, 'min')] };
  return { title: 'Moving freely', lines: ['Stretch when you’re warm, and stop at a pull, never at pain.', 'A few minutes most days works better than one long session.'], habits: [S('Stretch', 'body', 'evening', 10, 'min')] };
}

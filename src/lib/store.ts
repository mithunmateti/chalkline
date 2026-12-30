import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AiSettings, Data, Habit, Profile, Review, ServerSettings } from './types';
import { addDays, key, uid } from './dates';
import { targetOn } from './score';
import { type Seed, targetsFor, toHabit } from './plan';

export const emptyData = (): Data => ({
  profile: null, targets: { kcal: 2200, p: 120, c: 270, f: 68 }, habits: [], checks: {}, easy: {}, meals: [], workouts: [], goals: [], focus: [], posture: [], reviews: [], fit: [], weights: [], messages: [],
  blocklist: ['Instagram', 'TikTok', 'YouTube'], earned: [], locks: [], limit: 60, alarm: null, theme: 'auto',
});
interface Store {
  data: Data; ai: AiSettings; server: ServerSettings; changedAt: number;
  set: (fn: (d: Data) => Partial<Data>) => void;
  replace: (d: Data, changedAt?: number) => void;
  setAi: (a: Partial<AiSettings>) => void;
  setServer: (s: Partial<ServerSettings>) => void;
}
/** `ai` and `server` hold secrets, so they stay outside `data`, which is what gets synced and exported. */
export const useStore = create<Store>()(persist((set) => ({
  data: emptyData(), changedAt: 0,
  ai: { provider: 'device', key: '', model: 'gemini-flash-latest', base: '' },
  server: { url: '', token: '', code: '' },
  set: (fn) => set((s) => ({ data: { ...s.data, ...fn(s.data) }, changedAt: Date.now() })),
  replace: (d, changedAt = Date.now()) => set({ data: { ...emptyData(), ...d }, changedAt }),
  setAi: (a) => set((s) => ({ ai: { ...s.ai, ...a } })),
  setServer: (x) => set((s) => ({ server: { ...s.server, ...x } })),
}), { name: 'chalkline', version: 1,
  // Logs saved by an older version lack newer lists, so those start empty.
  merge: (old, now) => { const o = old as Partial<Store> | undefined; return { ...now, ...o, data: { ...now.data, ...o?.data } }; } }));

const change = (fn: (d: Data) => Partial<Data>) => useStore.getState().set(fn);
type ListKey = 'meals' | 'workouts' | 'goals' | 'focus' | 'posture' | 'reviews' | 'fit' | 'earned' | 'locks' | 'messages';
export const act = {
  start: (p: Profile, seeds: Seed[]) => change(() => ({ profile: p, targets: targetsFor(p), habits: seeds.map(toHabit), weights: [{ date: key(), kg: p.weightKg }] })),
  profile: (p: Profile) => change((d) => ({ profile: p, targets: targetsFor(p), weights: p.weightKg === d.profile?.weightKg ? d.weights : weigh(d, p.weightKg) })),
  weigh: (kg: number) => change((d) => ({ weights: weigh(d, kg), profile: d.profile && { ...d.profile, weightKg: kg } })),
  check: (h: Habit, value: number, day = key()) => change((d) => ({ checks: { ...d.checks, [day]: { ...d.checks[day], [h.id]: Math.max(0, value) } } })),
  addHabit: (s: Seed) => change((d) => { const h = toHabit(s); return { habits: [...d.habits, h], ...alsoToday(d, h.id) }; }),
  ease: (ids: string[] | null, day = key()) => change((d) => { const { [day]: _, ...rest } = d.easy; return { easy: ids ? { ...rest, [day]: ids } : rest }; }),
  saveHabit: (h: Habit) => change((d) => ({ habits: d.habits.some((x) => x.id === h.id) ? d.habits.map((x) => (x.id === h.id ? { ...h, was: retarget(x, h.target).was } : x)) : [...d.habits, h], ...(d.habits.some((x) => x.id === h.id) ? {} : alsoToday(d, h.id)) })),
  archiveHabit: (id: string) => change((d) => ({ habits: d.habits.map((h) => (h.id === id ? { ...h, archived: key() } : h)) })),
  add: <K extends ListKey>(k: K, item: Omit<Data[K][number], 'id'>) => change((d) => ({ [k]: [...d[k], { ...item, id: uid() }] }) as Partial<Data>),
  update: <K extends ListKey>(k: K, id: string, patch: Partial<Data[K][number]>) => change((d) => ({ [k]: (d[k] as { id: string }[]).map((x) => (x.id === id ? { ...x, ...patch } : x)) }) as Partial<Data>),
  remove: (k: ListKey, id: string) => change((d) => ({ [k]: (d[k] as { id: string }[]).filter((x) => x.id !== id) }) as Partial<Data>),
  /** The contents go, and an empty marker stays, so another device still running an older version can't bring it back or wipe the rest. */
  hideReview: (r: Review) => act.update('reviews', r.id, { gone: true, parts: [], score: undefined, tip: undefined }),
  set: change,
};
/** Changes the amount from a day on, and remembers what it was before. */
export const retarget = (h: Habit, to: number, from = key()): Habit => (to === h.target ? h : { ...h, target: to, ...(h.created < from ? { was: [...(h.was ?? []).filter((w) => w.until < from), { until: from, target: targetOn(h, addDays(from, -1)) }] } : {}) });
/** Something added on a rough day was added on purpose, so it shows up. */
const alsoToday = (d: Data, id: string): Partial<Data> => (d.easy[key()] ? { easy: { ...d.easy, [key()]: [...d.easy[key()], id] } } : {});
const weigh = (d: Data, kg: number) => [...d.weights.filter((w) => w.date !== key()), { date: key(), kg }];

/** Checks the shape of an imported or synced file before it can replace anything. */
export function validData(x: unknown): x is Data {
  if (!x || typeof x !== 'object') return false;
  const d = x as Record<string, unknown>;
  return ['habits', 'meals', 'workouts', 'goals', 'focus', 'posture', 'weights', 'messages'].every((k) => Array.isArray(d[k])) && typeof d.checks === 'object' && d.checks !== null && 'profile' in d;
}

export type When = 'morning' | 'afternoon' | 'evening';
export type Area = 'body' | 'mind' | 'looks' | 'people' | 'work';
export type Aim = 'lose' | 'maintain' | 'gain';
export type Slot = 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';

export interface Profile {
  name: string; age: number; sex: 'male' | 'female' | 'unspecified';
  heightCm: number; weightKg: number; activity: 0 | 1 | 2 | 3;
  aim: Aim; focus: Area[]; trainDays: number[]; units: 'metric' | 'imperial';
  /** Used only to pick suggestions. `hours` and `load` describe a worker's days in their own words. */
  life?: 'school' | 'college' | 'work' | 'other'; hours?: 'day' | 'night' | 'varies'; load?: 'sit' | 'feet' | 'heavy' | 'mix'; skipped?: string[];
  gender?: 'woman' | 'man' | 'nonbinary' | 'other' | ''; pronouns?: string;
  /** The day a parent or guardian agreed. Only asked for under 18. */
  guardian?: string;
  /** Written on a good day, shown on a bad one. */
  note?: { text: string; date: string };
  /** The last day the weekly plan was looked at. */
  planned?: string;
  /** Answers behind the body plan. `ask` means a doctor should be asked first, so only gentle sessions are given. */
  fit?: { goals: FitGoal[]; kit: 'none' | 'bar' | 'gym'; minutes: number; past: 'new' | 'some' | 'regular'; sore: string[]; ask?: boolean };
}
export type FitGoal = 'muscle' | 'strength' | 'height' | 'stamina' | 'bend';
/** What someone could do on one day. Compared only with their own earlier checks. */
export interface FitCheck { id: string; date: string; pushups: number; squats: number; plank: number; pullups?: number; heightCm?: number }
export interface Habit {
  id: string; name: string; area: Area; days: number[]; target: number; unit: string;
  remind?: string; when?: When; created: string; archived?: string;
  /** Earlier amounts, oldest first. Each one held on the days before `until`. */
  was?: { until: string; target: number }[];
}
export interface Meal { id: string; date: string; slot: Slot; name: string; kcal: number; p: number; c: number; f: number }
export interface SetRow { reps: number; kg: number; done: boolean }
export interface WorkoutEntry { exercise: string; unit: 'reps' | 'sec'; sets: SetRow[] }
export interface Workout { id: string; date: string; name: string; minutes: number; entries: WorkoutEntry[] }
export interface Goal { id: string; title: string; why: string; due: string; unit: string; start: number; target: number; current: number; doneOn?: string }
export interface FocusSession { id: string; date: string; planned: number; minutes: number; label: string; finished: boolean }
export interface PostureMetric { key: string; label: string; degrees: number; score: number; note: string }
export interface PostureCheck { id: string; date: string; view: 'side' | 'front'; score: number; metrics: PostureMetric[] }
export interface ReviewPart { name: string; note: string; score?: number; value?: string }
/** A finished outfit, physique or voice check. `gone` marks one that was deleted. */
export interface Review { id: string; date: string; kind: 'outfit' | 'physique' | 'voice'; score?: number; parts: ReviewPart[]; tip?: string; gone?: true }
export interface CoachAction { label: string; kind: 'habit' | 'go'; habit?: { name: string; area: Area; target: number; unit: string }; to?: string }
export interface Message { id: string; from: 'you' | 'coach'; text: string; actions?: CoachAction[]; source?: string }
export interface Targets { kcal: number; p: number; c: number; f: number }
export interface AiSettings { provider: 'device' | 'gemini' | 'compatible'; key: string; model: string; base: string }
export interface ServerSettings { url: string; token: string; code: string }

export interface Data {
  profile: Profile | null;
  targets: Targets;
  habits: Habit[];
  checks: Record<string, Record<string, number>>;
  /** Rough days, and the habits that still counted on each. */
  easy: Record<string, string[]>;
  meals: Meal[];
  workouts: Workout[];
  goals: Goal[];
  focus: FocusSession[];
  posture: PostureCheck[];
  reviews: Review[];
  fit: FitCheck[];
  weights: { date: string; kg: number }[];
  messages: Message[];
  blocklist: string[];
  theme: 'auto' | 'light' | 'dark';
}

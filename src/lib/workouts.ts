export interface Move { name: string; unit: 'reps' | 'sec'; sets: number; amount: number; cue: string; muscles: string; kg?: number }
export interface Routine { name: string; where: 'Home' | 'Gym'; minutes: number; note: string; moves: Move[]; /** Made for this person, so its amounts are used as they are. */ exact?: true }
const M = (name: string, sets: number, amount: number, muscles: string, cue: string, unit: 'reps' | 'sec' = 'reps'): Move => ({ name, sets, amount, muscles, cue, unit });
export const ROUTINES: Routine[] = [
  { name: 'Bodyweight push', where: 'Home', minutes: 25, note: 'Chest, shoulders and triceps. No equipment.', moves: [
    M('Push-up', 4, 10, 'Chest, triceps', 'Keep one straight line from head to heel. Drop to your knees if your hips sag.'), M('Pike push-up', 3, 8, 'Shoulders', 'Hips high, lower the crown of your head between your hands.'),
    M('Chair dip', 3, 10, 'Triceps', 'Elbows point back, not out. Stop when your upper arm is level.'), M('Plank', 3, 40, 'Core', 'Squeeze glutes and pull ribs down.', 'sec') ] },
  { name: 'Bodyweight pull and core', where: 'Home', minutes: 25, note: 'Back, biceps and midsection. A bar or sturdy table helps.', moves: [
    M('Pull-up or table row', 4, 6, 'Back, biceps', 'Start each rep by pulling your shoulders down.'), M('Superman hold', 3, 25, 'Lower back', 'Lift chest and thighs together, look at the floor.', 'sec'),
    M('Dead bug', 3, 10, 'Core', 'Lower back stays pressed into the floor.'), M('Side plank', 2, 30, 'Obliques', 'Stack shoulders, lift the bottom hip. Do both sides.', 'sec') ] },
  { name: 'Legs at home', where: 'Home', minutes: 25, note: 'Quads, glutes and hamstrings. No equipment.', moves: [
    M('Squat', 4, 15, 'Quads, glutes', 'Sit between your heels and keep your whole foot down.'), M('Reverse lunge', 3, 10, 'Quads, glutes', 'Step back far enough that your front shin stays upright.'),
    M('Glute bridge', 3, 15, 'Glutes', 'Pause for a second at the top.'), M('Calf raise', 3, 20, 'Calves', 'Slow on the way down.') ] },
  { name: 'Upper body', where: 'Gym', minutes: 50, note: 'Two pushes, two pulls, then arms.', moves: [
    M('Bench press', 4, 8, 'Chest', 'Shoulder blades pinned, bar to lower chest.'), M('Seated row', 4, 10, 'Back', 'Finish with elbows behind you, not shoulders up.'), M('Overhead press', 3, 8, 'Shoulders', 'Squeeze glutes so your back stays flat.'),
    M('Lat pulldown', 3, 10, 'Back', 'Pull to the top of your chest.'), M('Dumbbell curl', 3, 12, 'Biceps', 'Elbows stay by your sides.') ] },
  { name: 'Lower body', where: 'Gym', minutes: 50, note: 'One squat, one hinge, then accessories.', moves: [
    M('Back squat', 4, 6, 'Quads, glutes', 'Brace before you descend.'), M('Romanian deadlift', 3, 8, 'Hamstrings', 'Push hips back, bar close to your legs.'), M('Leg press', 3, 12, 'Quads', 'Stop before your lower back rounds.'), M('Leg curl', 3, 12, 'Hamstrings', 'Control the return.'), M('Standing calf raise', 4, 12, 'Calves', 'Full stretch at the bottom.') ] },
  { name: 'Posture and mobility', where: 'Home', minutes: 15, note: 'For desk shoulders and a forward head. Good on rest days.', moves: [
    M('Chin tuck', 3, 10, 'Deep neck flexors', 'Slide your head straight back. Eyes stay level.'), M('Wall slide', 3, 10, 'Upper back', 'Keep forearms on the wall as you reach up.'), M('Doorway chest stretch', 2, 40, 'Chest', 'Step through until you feel it across the front of your shoulder.', 'sec'),
    M('Half-kneeling hip stretch', 2, 40, 'Hip flexors', 'Tuck your pelvis before you lean forward. Do both sides.', 'sec'), M('Band pull-apart', 3, 15, 'Rear shoulders', 'A towel held tight works too.') ] },
];
/** Rotates through routines by training day so the week stays balanced. */
export const routineFor = (weekday: number, trainDays: number[], gym = false) => {
  const pool = gym ? [ROUTINES[3], ROUTINES[4]] : [ROUTINES[0], ROUTINES[2], ROUTINES[1]];
  const i = [...trainDays].sort().indexOf(weekday);
  return i < 0 ? null : pool[i % pool.length];
};

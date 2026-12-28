import type { PostureMetric } from './types';
export interface Pt { x: number; y: number; visibility?: number }
const deg = (r: number) => (r * 180) / Math.PI;
const mid = (a: Pt, b: Pt): Pt => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
/** Lean from vertical, in degrees, of the line running up from `low` to `high`. */
export const fromVertical = (low: Pt, high: Pt) => deg(Math.atan2(Math.abs(high.x - low.x), low.y - high.y));
export const fromLevel = (a: Pt, b: Pt) => { const d = Math.abs(deg(Math.atan2(b.y - a.y, b.x - a.x))); return Math.min(d, 180 - d); };
const grade = (d: number, good: number, bad: number) => Math.round(100 * (1 - Math.min(1, Math.max(0, (d - good) / (bad - good)))));
const metric = (key: string, label: string, degrees: number, good: number, bad: number, ok: string, fix: string): PostureMetric => {
  const score = grade(degrees, good, bad);
  return { key, label, degrees: Math.round(degrees * 10) / 10, score, note: score >= 75 ? ok : fix };
};
export type Result = { ok: true; score: number; metrics: PostureMetric[]; line: Pt[] } | { ok: false; reason: string };
/**
 * Landmarks use the 33-point body model, already scaled to pixels so angles are not distorted by aspect ratio.
 * Thresholds are plain rules of thumb for comparing your own photos over time. They are not clinical.
 */
export function analyse(l: Pt[], view: 'side' | 'front'): Result {
  const seen = (...i: number[]) => i.every((n) => l[n] && (l[n].visibility ?? 1) > 0.5);
  if (view === 'side') {
    const left = [7, 11, 23, 27], right = [8, 12, 24, 28];
    const vis = (s: number[]) => s.reduce((t, i) => t + (l[i]?.visibility ?? 0), 0);
    const s = vis(left) >= vis(right) ? left : right;
    if (!seen(s[0], s[1], s[2])) return { ok: false, reason: 'Your ear, shoulder and hip need to be in the picture. Step back and turn side-on.' };
    const [ear, sh, hip, ankle] = s.map((i) => l[i]);
    if (l[11] && l[12] && Math.abs(l[11].x - l[12].x) > 0.6 * Math.abs(hip.y - sh.y)) return { ok: false, reason: 'You look front-on here. Turn side-on, or switch to the front check.' };
    const metrics = [
      metric('head', 'Head over shoulders', fromVertical(sh, ear), 8, 35, 'Your head sits close to over your shoulders.', 'Your head sits ahead of your shoulders. Try chin tucks.'),
      metric('trunk', 'Shoulders over hips', fromVertical(hip, sh), 3, 16, 'Your trunk is close to upright.', 'Your trunk leans. Stack your ribs over your hips.'),
    ];
    if (ankle && (ankle.visibility ?? 1) > 0.5) metrics.push(metric('legs', 'Hips over ankles', fromVertical(ankle, hip), 3, 12, 'Your hips stack over your ankles.', 'Your hips drift from your ankles. Share weight between heel and toe.'));
    return finish(metrics, [ear, sh, hip, ...(ankle ? [ankle] : [])]);
  }
  if (!seen(7, 8, 11, 12, 23, 24)) return { ok: false, reason: 'Both ears, shoulders and hips need to be in the picture. Face the camera and step back.' };
  const sh = mid(l[11], l[12]), hip = mid(l[23], l[24]);
  return finish([
    metric('tilt', 'Head level', fromLevel(l[7], l[8]), 2, 12, 'Your head is level.', 'Your head tips to one side. Check which way you hold your phone.'),
    metric('shoulders', 'Shoulders level', fromLevel(l[11], l[12]), 1.5, 9, 'Your shoulders are level.', 'One shoulder sits higher. Try swapping the side you carry a bag on.'),
    metric('hips', 'Hips level', fromLevel(l[23], l[24]), 1.5, 9, 'Your hips are level.', 'One hip sits higher. Stand with weight on both feet.'),
    metric('centre', 'Shoulders over hips', fromVertical(hip, sh), 1.5, 9, 'You stand centred.', 'You shift to one side. Centre your weight.'),
  ], [mid(l[7], l[8]), sh, hip]);
}
const finish = (metrics: PostureMetric[], line: Pt[]): Result => ({ ok: true, metrics, line, score: Math.round(metrics.reduce((s, m) => s + m.score, 0) / metrics.length) });

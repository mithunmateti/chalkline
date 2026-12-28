import type { ReviewPart } from './types';

/**
 * Measures how something was said, never what was said. Everything runs on the device on the raw sound.
 * Pace is estimated by counting syllables as bumps in loudness, so it's a guide rather than a stopwatch.
 */
export interface VoiceStats { seconds: number; wpm: number; pauses: number; longest: number; silence: number; range: number; drop: number }
export type VoiceResult = { ok: false; reason: string } | { ok: true; stats: VoiceStats; score: number; parts: ReviewPart[]; tip: string };

const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const at = (a: number[], q: number) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * q))] ?? 0;
const HOP = 0.01;

export function measure(input: Float32Array, rate: number): VoiceStats | null {
  // Speech energy and pitch sit well below 4 kHz, so a lower rate loses nothing needed here and is far quicker.
  const step = Math.max(1, Math.floor(rate / 8000)), sr = rate / step, x = new Float32Array(Math.floor(input.length / step));
  for (let i = 0; i < x.length; i++) { let s = 0; for (let j = 0; j < step; j++) s += input[i * step + j]; x[i] = s / step; }
  const hop = Math.round(sr * HOP), win = hop * 3, db: number[] = [];
  for (let i = 0; i + win <= x.length; i += hop) { let e = 0; for (let j = 0; j < win; j++) e += x[i + j] ** 2; db.push(10 * Math.log10(e / win + 1e-10)); }
  if (!db.length) return null;
  const env = db.map((_, i) => mean(db.slice(Math.max(0, i - 2), i + 3))), loud = at(env, 0.95), floor = at(env, 0.05);
  if (loud < -55) return null;
  const gate = Math.max(loud - 25, floor + Math.min(8, (loud - floor) * 0.4)), on = env.map((e) => e > gate);
  // Gaps shorter than a quarter of a second belong to the word, not to a pause.
  const runs: [number, number][] = [];
  on.forEach((v, i) => { if (!v) return; const last = runs.at(-1); if (last && i - last[1] < 25) last[1] = i; else runs.push([i, i]); });
  const spoken = runs.filter(([a, b]) => b - a >= 8);
  if (!spoken.length) return null;
  const start = spoken[0][0], end = spoken.at(-1)![1], span = (end - start + 1) * HOP, gaps = spoken.slice(1).map(([a], i) => (a - spoken[i][1]) * HOP);
  const pitch = env.map((_, i) => (on[i] ? f0(x, i * hop, sr) : 0));
  let syllables = 0;
  for (const [a, b] of spoken) {
    let low = env[a] - 6, top = -Infinity, topAt = a, last = -99;
    for (let i = a; i <= b; i++) {
      if (env[i] > top) { top = env[i]; topAt = i; }
      if (env[i] < top - 2 || i === b) { const voiced = pitch.slice(Math.max(0, topAt - 3), topAt + 4).some(Boolean); if (top - low >= 2 && voiced && topAt - last >= 9) { syllables++; last = topAt; } low = env[i]; top = env[i]; topAt = i; }
      if (env[i] < low) low = env[i];
    }
  }
  // Wind, fans and hums are loud too. Speech has a pitch for a good part of the time, and syllables.
  if (pitch.filter(Boolean).length < on.filter(Boolean).length * 0.2 || syllables < span * 0.5) return null;
  const tones = pitch.filter(Boolean), mid = at(tones, 0.5), semis = tones.map((p) => 12 * Math.log2(p / mid)).filter((s) => Math.abs(s) < 9), avg = mean(semis);
  const third = Math.floor((end - start) / 3), level = (a: number, b: number) => mean(env.slice(a, b).filter((_, i) => on[a + i]));
  return { seconds: span, wpm: ((syllables / span) * 60) / 1.4, pauses: gaps.filter((g) => g >= 0.4).length, longest: Math.max(0, ...gaps), silence: gaps.reduce((a, b) => a + b, 0) / span, range: Math.sqrt(mean(semis.map((s) => (s - avg) ** 2))), drop: level(start, start + third) - level(end - third, end + 1) };
}
/** Pitch of one short stretch by autocorrelation, or 0 when it isn't a voiced sound. */
function f0(x: Float32Array, i: number, sr: number): number {
  const n = Math.round(sr * 0.04), lo = Math.floor(sr / 400), hi = Math.ceil(sr / 70);
  if (i + n + hi >= x.length) return 0;
  const r: number[] = []; let best = 0, lag = 0;
  for (let l = lo; l <= hi; l++) { let s = 0, a = 0, b = 0; for (let j = 0; j < n; j++) { const p = x[i + j], q = x[i + j + l]; s += p * q; a += p * p; b += q * q; } const c = s / Math.sqrt(a * b + 1e-12); r[l] = c; if (c > best) { best = c; lag = l; } }
  if (best < 0.55) return 0;
  // Prefer the shortest strong match, which avoids hearing a note an octave too low.
  for (let l = lo + 1; l < lag; l++) if (r[l] > best * 0.9 && r[l] >= r[l - 1] && r[l] >= r[l + 1]) { lag = l; break; }
  const a = r[lag - 1] ?? r[lag], b = r[lag], c = r[lag + 1] ?? r[lag], d = a - 2 * b + c;
  return sr / (lag + (d ? Math.max(-0.5, Math.min(0.5, (a - c) / (2 * d))) : 0));
}

/** Full marks between lo and hi, fading to 30 at the outer limits. */
const band = (v: number, out0: number, lo: number, hi: number, out1: number) => Math.round(v < lo ? Math.max(30, 100 - (70 * (lo - v)) / (lo - out0)) : v > hi ? Math.max(30, 100 - (70 * (v - hi)) / (out1 - hi)) : 100);
export function reviewVoice(input: Float32Array, rate: number): VoiceResult {
  const s = measure(input, rate);
  if (!s) return { ok: false, reason: 'No voice came through. Check the microphone, then speak a little closer to it.' };
  if (s.seconds < 8) return { ok: false, reason: 'That was too short to judge. Speak for at least ten seconds.' };
  const wpm = Math.round(s.wpm / 5) * 5, one = (n: number) => n.toFixed(1);
  const parts: ReviewPart[] = [
    { name: 'Pace', value: `About ${wpm} words a minute`, score: band(s.wpm, 60, 110, 170, 240), note: s.wpm > 170 ? 'Quick. Slow down on the words that matter.' : s.wpm < 110 ? 'Slow. Try running short words together.' : 'Easy to follow.' },
    { name: 'Pauses', value: `${s.pauses} ${s.pauses === 1 ? 'pause' : 'pauses'}, longest ${one(s.longest)} s`, score: Math.min(band(s.silence, -0.08, 0.06, 0.3, 0.6), band(s.longest, -1, 0, 2, 5)), note: s.longest > 2 ? 'One long gap. Knowing your next point helps.' : s.silence < 0.06 ? 'Hardly any. Stop for a breath after each point.' : s.silence > 0.3 ? 'Many gaps. Say each thought in one go.' : 'Room to breathe, without losing the thread.' },
    { name: 'Tone', value: `Moves by ${one(s.range)} semitones`, score: band(s.range, 0.3, 2.5, 6, 12), note: s.range < 2.5 ? 'Quite flat. Lift your voice on the key word.' : 'Lively enough to hold attention.' },
    { name: 'Volume', value: s.drop > 3 ? `Fades by ${Math.round(s.drop)} dB` : 'Steady to the end', score: band(s.drop, -14, -6, 3, 12), note: s.drop > 3 ? 'You trail off. Finish as strongly as you start.' : 'You kept your energy up.' },
  ];
  const low = parts.reduce((a, b) => (b.score! < a.score! ? b : a));
  return { ok: true, stats: s, score: Math.round(mean(parts.map((p) => p.score!))), parts, tip: low.score! >= 85 ? 'Strong take. Try a harder topic, or no preparation at all.' : `Next take, work only on ${low.name.toLowerCase()}.` };
}

export const TOPICS = ['Introduce yourself to someone you’d like to know.', 'Explain something you’re good at to a beginner.', 'Tell the story of a small thing that went wrong.', 'Say no to a request, kindly and clearly.', 'Talk someone into watching your favourite film.', 'Describe your best day this year.', 'Ask for something you want, and give your reason.', 'Give an opinion most of your friends don’t share.', 'Thank someone, and say exactly what for.', 'Explain a goal of yours and why it matters.'];

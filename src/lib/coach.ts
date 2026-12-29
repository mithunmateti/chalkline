import type { AiSettings, CoachAction, Data, Meal, Review, ReviewPart } from './types';
import { key, lastDays, weekday } from './dates';
import { amount, consistency, dayScore, dueOn, eaten, isDone, streak, targetOn } from './score';
import { FOODS, macros } from './foods';
import { SOCIAL_STEPS } from './plan';
import { lastCheck, sessionFor } from './body';

export interface Reply { text: string; actions?: CoachAction[] }
const go = (label: string, to: string): CoachAction => ({ label, kind: 'go', to });

/** One short, data-based note for the Today screen. */
export function dailyNote(d: Data, today = key()): string {
  const due = dueOn(d, today);
  const left = due.filter((h) => !isDone(d, h, today));
  if (!due.length) return 'Nothing scheduled today. Rest, or add a habit.';
  if (!left.length) return `All ${due.length} done. Leave it there and sleep on time.`;
  const best = left.map((h) => ({ h, s: streak(d, h, today) })).sort((a, b) => b.s - a.s)[0];
  if (best.s >= 2) return `“${best.h.name}” is on a ${best.s}-day streak. Do that one next.`;
  const small = [...left].sort((a, b) => a.target - b.target)[0];
  return left.length === due.length ? `Start with “${small.name}”. The first one is the hardest.` : `${left.length} to go. “${small.name}” is the quickest.`;
}
function weak(d: Data) {
  return d.habits.filter((h) => !h.archived).map((h) => ({ h, c: consistency(d, h) })).filter((x): x is { h: typeof x.h; c: number } => x.c !== null).sort((a, b) => a.c - b.c);
}
/** Rule-based coach. Works offline, and only says things the log can back up. */
export function deviceCoach(d: Data, q: string, today = key()): Reply {
  const s = q.toLowerCase(), has = (...w: string[]) => w.some((x) => new RegExp(`\\b${x}`).test(s));
  if (/\b(suicid|kill myself|self.?harm|hurt myself|end my life|starv|purg|throw(ing)? up)/.test(s))
    return { text: 'I’m a habit app, so I’m not the right help for this, but a person is. Please talk to someone you trust today. If you might be in danger, call your local emergency number now. findahelpline.com lists free helplines by country.' };
  if (has('pain', 'injur', 'dizzy', 'faint', 'chest hurt')) return { text: 'Stop the exercise that causes it. I can’t assess an injury. If it’s sharp, getting worse or came with dizziness, see a doctor before you train again.' };
  if (has('eat', 'food', 'meal', 'protein', 'calorie', 'hungry', 'dinner', 'lunch', 'breakfast', 'macro')) {
    const e = eaten(d, today), k = d.targets.kcal - e.kcal, p = Math.round(d.targets.p - e.p);
    if (k <= 100) return { text: `You’ve logged ${e.kcal} of ${d.targets.kcal} kcal, so you’re at your target. If you’re hungry, eat. One day over changes nothing.`, actions: [go('Open food log', 'food')] };
    const picks = FOODS.filter((f) => f.p / f.kcal > (p > 25 ? 0.09 : 0.03) && f.unit >= 50).map((food) => ({ food, m: macros({ food, grams: food.unit }) })).filter((x) => x.m.kcal <= k && x.m.kcal > 60).sort((a, b) => b.m.p - a.m.p).slice(0, 3);
    return { text: `You have about ${k} kcal and ${Math.max(0, p)} g of protein left today.` + (picks.length ? ` These fit:\n${picks.map((x) => `• ${x.food.name}, one ${x.food.piece}: ${x.m.kcal} kcal, ${Math.round(x.m.p)} g protein`).join('\n')}` : ''), actions: [go('Log a meal', 'food')] };
  }
  if (has('taller', 'height', 'grow')) return { text: (d.profile?.age ?? 18) < 18 ? 'No exercise or supplement makes you taller. Genes decide most of it. Sleeping 8 to 10 hours, eating enough and staying active help your body do its part. If you’re worried about your growth, ask a doctor.' : 'Most people stop growing by their late teens, and no exercise changes that. Better posture helps you use the height you have.', actions: [go('Open body plan', 'body')] };
  if (has('train', 'workout', 'work out', 'exercise', 'gym', 'muscle', 'strength', 'strong')) {
    const r = sessionFor(d, weekday(today));
    const week = d.workouts.filter((w) => lastDays(7, today).includes(w.date)).length;
    return { text: `${r ? `Today is a training day. I’d do “${r.name}”, about ${r.minutes} minutes.` : 'Today is a rest day in your plan. Fifteen minutes of mobility is plenty.'} You’ve logged ${week} ${week === 1 ? 'session' : 'sessions'} in the last 7 days.`, actions: [go('Open training', 'train')] };
  }
  if (has('confiden', 'social', 'talk', 'shy', 'friend', 'people', 'anxious', 'date', 'dating'))
    return { text: `Confidence comes from reps, so keep them small. Today’s: ${SOCIAL_STEPS[new Date(today).getDate() % SOCIAL_STEPS.length]} Afterwards, note what actually happened. It’s usually better than what you predicted.`, actions: [{ label: 'Add “Start one conversation”', kind: 'habit', habit: { name: 'Start one conversation', area: 'people', target: 1, unit: '' } }] };
  if (has('phone', 'focus', 'distract', 'scroll', 'procrast', 'study', 'concentrat')) {
    const mins = d.focus.filter((f) => lastDays(7, today).includes(f.date)).reduce((t, f) => t + f.minutes, 0);
    return { text: `You’ve logged ${mins} focused minutes this week. Pick one task, set 25 minutes and put your phone in another room. Starting matters more than the length.`, actions: [go('Start a focus session', 'focus')] };
  }
  if (has('posture', 'slouch', 'neck', 'back', 'shoulder')) {
    const last = d.posture.at(-1);
    const low = last && [...last.metrics].sort((a, b) => a.score - b.score)[0];
    return { text: low ? `Your last check scored ${last.score}. The lowest part was “${low.label.toLowerCase()}” at ${low.degrees}°. ${low.note}` : 'Take a side-on photo in Posture first. Then I can tell you which part to work on.', actions: [go('Open posture', 'posture')] };
  }
  if (has('sleep', 'tired', 'energy')) return { text: 'Fix your wake-up time first and keep it at weekends. Then keep the phone out of the bedroom. Those two do more than any supplement.', actions: [{ label: 'Add “Phone out of the bedroom”', kind: 'habit', habit: { name: 'Phone out of the bedroom', area: 'mind', target: 1, unit: '' } }] };
  if (has('goal', 'target')) {
    const g = d.goals.find((x) => !x.doneOn);
    return { text: g ? `“${g.title}” is at ${g.current} of ${g.target} ${g.unit}. What’s the smallest thing that moves it this week? Put that on today’s list.` : 'You have no open goals. Pick one with a number and a date, so you’ll know when it’s done.', actions: [go('Open goals', 'goals')] };
  }
  if (has('motivat', 'lazy', 'give up', 'quit', 'fail', 'miss', 'streak')) {
    const w = weak(d)[0];
    return { text: w ? `Missing a day costs almost nothing. Missing two in a row starts a pattern. “${w.h.name}” is your shakiest at ${Math.round(w.c * 100)}% over two weeks. Halve it until it’s easy.` : 'Pick the smallest version of one habit and do it now. Motivation usually shows up after you start.', actions: [go('Go to today', 'today')] };
  }
  const { total } = dayScore(d, today), ws = weak(d), low = ws[0], top = ws.at(-1);
  const left = dueOn(d, today).filter((h) => !isDone(d, h, today));
  return { text: [`Today you’re at ${total} of 100.`, left.length ? `Still open: ${left.map((h) => h.name + (targetOn(h, today) > 1 ? ` (${amount(d, h, today)}/${targetOn(h, today)})` : '')).join(', ')}.` : 'Every habit is done.', top && ws.length > 1 && top.c > low.c ? `Over two weeks your steadiest is “${top.h.name}” at ${Math.round(top.c * 100)}%, and “${low.h.name}” is lowest at ${Math.round(low.c * 100)}%.` : '', 'You can ask me about food, training, focus, posture, sleep or confidence.'].filter(Boolean).join(' ') };
}

export function context(d: Data, today = key()) {
  const e = eaten(d, today), p = d.profile;
  return [
    `Date ${today}. Day score ${dayScore(d, today).total}/100.`,
    p && `Age ${p.age}, ${p.heightCm} cm, ${p.weightKg} kg, aim: ${p.aim}, focus: ${p.focus.join(', ')}.`,
    p?.pronouns?.trim() && `Pronouns: ${p.pronouns.trim()}.`,
    `Habits today: ${dueOn(d, today).map((h) => `${h.name} ${amount(d, h, today)}/${targetOn(h, today)}, streak ${streak(d, h, today)}`).join('; ') || 'none'}.`,
    `Eaten ${e.kcal}/${d.targets.kcal} kcal, protein ${Math.round(e.p)}/${d.targets.p} g.`,
    `Workouts in last 7 days: ${d.workouts.filter((w) => lastDays(7, today).includes(w.date)).map((w) => w.name).join(', ') || 'none'}.`,
    `Open goals: ${d.goals.filter((g) => !g.doneOn).map((g) => `${g.title} ${g.current}/${g.target} ${g.unit} by ${g.due}`).join('; ') || 'none'}.`,
    p?.fit && p.age >= 18 && `Fitness goals: ${p.fit.goals.join(', ')}.${lastCheck(d) ? ` Last check: ${lastCheck(d)!.pushups} push-ups, ${lastCheck(d)!.squats} squats, ${lastCheck(d)!.plank} s plank.` : ''}`,
    d.posture.length ? `Latest posture score ${d.posture.at(-1)!.score}.` : '',
  ].filter(Boolean).join('\n');
}
const SYSTEM = `You are the coach inside a habit and fitness app. Be direct, warm and brief: at most 120 words, plain text, no markdown headings. Base advice on the log below and never invent data. Do not rate anyone's looks. Do not diagnose. Never recommend a calorie deficit to anyone under 18 or an extreme diet to anyone. If someone mentions self-harm or disordered eating, point them kindly to a person or helpline.`;

type Part = { text: string } | { image: string; mime: string };
export async function callModel(ai: AiSettings, system: string, turns: { role: 'user' | 'model'; parts: Part[] }[]): Promise<string> {
  const gemini = ai.provider === 'gemini';
  const url = gemini ? `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(ai.model)}:generateContent` : `${ai.base.replace(/\/+$/, '')}/chat/completions`;
  const body = gemini
    ? { systemInstruction: { parts: [{ text: system }] }, contents: turns.map((t) => ({ role: t.role, parts: t.parts.map((p) => ('text' in p ? p : { inlineData: { mimeType: p.mime, data: p.image } })) })) }
    : { model: ai.model, messages: [{ role: 'system', content: system }, ...turns.map((t) => ({ role: t.role === 'model' ? 'assistant' : 'user', content: t.parts.every((p) => 'text' in p) ? t.parts.map((p) => ('text' in p ? p.text : '')).join('\n') : t.parts.map((p) => ('text' in p ? { type: 'text', text: p.text } : { type: 'image_url', image_url: { url: `data:${p.mime};base64,${p.image}` } })) }))] };
  let res: Response;
  try {
    res = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(60000), headers: { 'content-type': 'application/json', ...(gemini ? { 'x-goog-api-key': ai.key } : ai.key ? { authorization: `Bearer ${ai.key}` } : {}) }, body: JSON.stringify(body) });
  } catch { throw new Error('Couldn’t reach the AI service. Check your connection and the address in Settings.'); }
  if (res.status === 429) throw new Error('The free limit for this AI service is used up for now. Try again later.');
  if ([400, 401, 403].includes(res.status)) throw new Error('The AI service refused the request. Check the key and model in Settings.');
  if (res.status === 404) throw new Error(`The AI service doesn’t have a model called “${ai.model}”. Change it in Settings.`);
  if (!res.ok) throw new Error(`The AI service returned an error (${res.status}). Try again in a minute.`);
  const j = await res.json();
  const text: string = gemini ? (j.candidates?.[0]?.content?.parts ?? []).filter((p: { thought?: boolean }) => !p.thought).map((p: { text?: string }) => p.text ?? '').join('') : (j.choices?.[0]?.message?.content ?? '');
  if (!text.trim()) throw new Error('The AI service sent back an empty answer. Try rephrasing.');
  return text.trim();
}
/** One tiny request, to see that the key and model work. */
export const checkAi = (ai: AiSettings) => callModel(ai, 'Answer with one word.', [{ role: 'user', parts: [{ text: 'Say OK.' }] }]);
export const aiReady = (ai: AiSettings) => (ai.provider === 'gemini' && !!ai.key) || (ai.provider === 'compatible' && !!ai.base && !!ai.model);

export async function ask(d: Data, ai: AiSettings, q: string): Promise<Reply> {
  if (!aiReady(ai)) return deviceCoach(d, q);
  const history = d.messages.slice(-9, -1).map((m) => ({ role: m.from === 'you' ? ('user' as const) : ('model' as const), parts: [{ text: m.text }] }));
  while (history[0]?.role === 'model') history.shift();
  return { text: await callModel(ai, `${SYSTEM}\n\nLog:\n${context(d)}`, [...history, { role: 'user', parts: [{ text: q }] }]) };
}

export type ScanItem = Pick<Meal, 'name' | 'kcal' | 'p' | 'c' | 'f'>;
/** Pulls the item list out of a model answer and drops anything that is not a sane number. */
export function parseScan(text: string): ScanItem[] {
  const a = text.indexOf('['), b = text.lastIndexOf(']');
  if (a < 0 || b < a) return [];
  let raw: unknown;
  try { raw = JSON.parse(text.slice(a, b + 1)); } catch { return []; }
  const n = (v: unknown, max: number) => (typeof v === 'number' && isFinite(v) ? Math.min(max, Math.max(0, Math.round(v * 10) / 10)) : 0);
  return (raw as Record<string, unknown>[]).filter((x) => x && typeof x.name === 'string' && x.name && typeof x.kcal === 'number').map((x) => ({ name: String(x.name).slice(0, 60), kcal: Math.round(n(x.kcal, 5000)), p: n(x.p, 500), c: n(x.c, 1000), f: n(x.f, 500) }));
}
export async function scanFood(ai: AiSettings, image: string, mime: string): Promise<ScanItem[]> {
  const items = parseScan(await callModel(ai, 'You estimate nutrition from meal photos. Answer only with JSON.', [{ role: 'user', parts: [{ image, mime }, { text: 'List each food you can see with an estimated portion. JSON array of {"name": "food, portion in g", "kcal": number, "p": grams protein, "c": grams carbs, "f": grams fat}. Empty array if there is no food.' }] }]));
  if (!items.length) throw new Error('No food found in that photo. Try a brighter shot from above, or type the meal instead.');
  return items;
}
const PHOTO = {
  outfit: 'You are a stylist. Judge only the clothes: never the body, face, weight, attractiveness, age, gender or ethnicity. Be kind, specific and practical, and suggest changes that cost little. Answer only with JSON.',
  physique: 'You are a strength coach looking at an adult’s training photo. Talk only about muscle groups and what to train. Never estimate weight, body fat or attractiveness, never comment on looks, never suggest dieting, and never diagnose. Be encouraging. If the person could be under 18, is undressed beyond sportswear or swimwear, or is not clearly visible, answer {"ok": false}. Answer only with JSON.',
};
const PHOTO_ASK = {
  outfit: 'Rate this outfit. JSON: {"ok": true, "parts": [{"name": "Fit", "score": 0-100, "note": "one short sentence"}, {"name": "Colour", ...}, {"name": "Occasion", ...}], "tip": "the one change that would help most"}. {"ok": false} if there is no outfit to see.',
  physique: 'For each muscle group you can see clearly, pick one level. JSON: {"ok": true, "parts": [{"name": "Shoulders", "value": "Strong" or "Steady" or "Build next", "note": "one short sentence with an exercise"}], "tip": "what to focus on for the next month"}. Use 3 to 6 groups. {"ok": false} if you can’t tell.',
};
export type PhotoReview = Pick<Review, 'score' | 'parts' | 'tip'>;
/** Keeps only what was asked for, whatever the model sends back. */
export function parseReview(kind: 'outfit' | 'physique', text: string): PhotoReview | null {
  let j: { ok?: unknown; parts?: unknown; tip?: unknown };
  try { j = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch { return null; }
  if (j.ok === false || !Array.isArray(j.parts)) return null;
  const LEVELS = ['Strong', 'Steady', 'Build next'];
  const parts = (j.parts as Record<string, unknown>[]).filter((p) => p && typeof p.name === 'string' && p.name.trim() && typeof p.note === 'string' && (kind === 'outfit' ? typeof p.score === 'number' && isFinite(p.score) : LEVELS.includes(p.value as string)))
    .slice(0, 6).map((p) => ({ name: String(p.name).slice(0, 40), note: String(p.note).slice(0, 240), ...(kind === 'outfit' ? { score: Math.round(Math.min(100, Math.max(0, p.score as number))) } : { value: p.value as string }) }) as ReviewPart);
  if (!parts.length) return null;
  return { parts, ...(typeof j.tip === 'string' && j.tip ? { tip: j.tip.slice(0, 300) } : {}), ...(kind === 'outfit' ? { score: Math.round(parts.reduce((a, p) => a + p.score!, 0) / parts.length) } : {}) };
}
export async function reviewPhoto(ai: AiSettings, kind: 'outfit' | 'physique', image: string, mime: string, occasion = ''): Promise<PhotoReview> {
  const r = parseReview(kind, await callModel(ai, PHOTO[kind], [{ role: 'user', parts: [{ image, mime }, { text: PHOTO_ASK[kind] + (occasion ? ` The occasion, in the wearer’s words: ${JSON.stringify(occasion)}.` : '') }] }]));
  if (!r) throw new Error(kind === 'outfit' ? 'The AI couldn’t judge that photo. Try a full-length one in good light.' : 'The AI couldn’t judge that photo. Try good light, a plain background and sportswear.');
  return r;
}
/** Open Food Facts is a free, open product database. */
export async function lookupBarcode(code: string): Promise<{ name: string; per100: ScanItem; serving: number }> {
  if (!/^\d{8,14}$/.test(code)) throw new Error('A barcode has 8 to 14 digits.');
  let res: Response;
  try { res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${code}?fields=product_name,brands,nutriments,serving_quantity`, { signal: AbortSignal.timeout(15000) }); }
  catch { throw new Error('Couldn’t reach the product database. Check your connection.'); }
  const j = await res.json().catch(() => null), n = j?.product?.nutriments;
  if (!n || typeof n['energy-kcal_100g'] !== 'number') throw new Error('That product isn’t in the database, or has no nutrition data. Add it by hand.');
  const name = [j.product.brands?.split(',')[0], j.product.product_name].filter(Boolean).join(' ') || 'Packaged food';
  return { name, serving: Number(j.product.serving_quantity) || 100, per100: { name, kcal: n['energy-kcal_100g'], p: Number(n.proteins_100g) || 0, c: Number(n.carbohydrates_100g) || 0, f: Number(n.fat_100g) || 0 } };
}

import { useEffect, useRef, useState } from 'react';
import { ChevronRight, Send, TrendingDown, TrendingUp } from 'lucide-react';
import { act, useStore } from '../lib/store';
import { aiReady, ask, dailyNote } from '../lib/coach';
import { key, lastDays, pretty } from '../lib/dates';
import { consistency, dayScore, eaten } from '../lib/score';
import { firstDay } from '../lib/rank';
import type { CoachAction, Review } from '../lib/types';
import { Choice, Head, Line, askCoach, go, toast, useNav } from '../ui/kit';
import { Art } from '../ui/art';
import { Together } from '../ui/Extras';

type Tile = [string, string, string, string, string | undefined, () => void];
type Span = 'week' | 'month' | 'all';
export function Coach() {
  const d = useStore((s) => s.data), [span, setSpan] = useState<Span>('month'), [q, setQ] = useState('');
  const list = (title: string, items: Tile[]) => <section className="tight"><h2>{title}</h2><ul className="kit">{items.map(([id, name, hint, area, score, open]) => <li key={id}><button className={`c-${area}`} onClick={open}><Art of={id} /><span className="grow"><span className="row"><strong>{name}</strong>{score && <span className="score">{score}</span>}</span><span className="small soft">{hint}</span></span><ChevronRight size={18} className="soft" aria-hidden="true" /></button></li>)}</ul></section>;
  const social = d.habits.filter((h) => !h.archived && h.area === 'people').map((h) => consistency(d, h)).filter((x) => x !== null), meals = eaten(d, key());
  const pct = (n: number) => String(Math.round(n * 100));
  const last = (k: Review['kind']) => d.reviews.filter((r) => r.kind === k && !r.gone).at(-1)?.score?.toString();
  const show: Tile[] = [
    ['body', 'Body plan', 'Muscle, strength, growth', 'body', undefined, () => go('body')],
    ['food', 'Food', 'Log or scan a meal', 'food', meals.kcal ? `${pct(meals.kcal / d.targets.kcal)}%` : undefined, () => go('food')],
    ['posture', 'Posture', 'See how you line up', 'mind', d.posture.at(-1)?.score.toString(), () => go('posture')],
    ['outfit', 'Style check', 'Get tips on clothes', 'looks', last('outfit'), () => go('outfit')],
    ...(d.profile!.age >= 18 ? [['physique', 'Muscle map', 'Find what to train next', 'sky', undefined, () => go('physique')] as Tile] : []),
  ], say: Tile[] = [
    ['voice', 'Speaking', 'Practise out loud', 'work', last('voice'), () => go('voice')],
    ['chat', 'Chat', 'Talk it through', 'people', undefined, () => go('chat')],
    ['social', 'Social', 'One small step today', 'green', social.length ? pct(social.reduce((a, x) => a + x, 0) / social.length) : undefined, () => askCoach('Help me be more social')],
    ['breathe', 'Breathe', 'Slow down for a minute', 'sky', undefined, () => go('breathe')],
    ['sleep', 'Sleep', 'Wind down properly', 'work', undefined, () => askCoach('How do I sleep better?')],
    ...(d.profile!.age < 18 ? [['goals', 'Goals', 'A number and a date', 'body', undefined, () => go('goals')] as Tile] : []),
  ];
  const first = firstDay(d), days = lastDays(span === 'week' ? 7 : span === 'month' ? 28 : 364).filter((x) => x >= first), size = Math.max(1, Math.ceil(days.length / 12));
  // Longer spans are averaged into at most twelve points, so the line stays readable.
  const points = Array.from({ length: Math.ceil(days.length / size) }, (_, i) => days.slice(i * size, (i + 1) * size)).map((g) => ({ x: pretty(g.at(-1)!, { day: 'numeric', month: 'short' }), y: Math.round(g.reduce((a, x) => a + dayScore(d, x).total, 0) / g.length) }));
  // Today is still in progress, so it stays out of the comparison.
  const past = days.slice(0, -1).map((x) => dayScore(d, x).total), half = Math.floor(past.length / 2), mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length, diff = half ? Math.round(mean(past.slice(-half)) - mean(past.slice(0, half))) : null;
  return <><Head title="Coach" sub={dailyNote(d)} />
    <form className="askbar" onSubmit={(e) => { e.preventDefault(); if (q.trim()) askCoach(q.trim()); }}><input aria-label="Ask your coach" maxLength={2000} placeholder="What’s getting in the way?" value={q} onChange={(e) => setQ(e.target.value)} /><button className="btn main" disabled={!q.trim()}>Ask</button></form>
    <div className="split even"><div className="stack">{list('Show it', show)}{list('Talk about it', say)}</div>
      <div className="stack"><section className="tight"><div className="row between"><h2>How it’s going</h2>{diff !== null && <span className={`trend ${diff < 0 ? 'down' : ''}`}>{diff < 0 ? <TrendingDown size={14} aria-hidden="true" /> : <TrendingUp size={14} aria-hidden="true" />}{diff > 0 && '+'}{diff} pts</span>}</div>
        <Choice seg="box" label="Time span" value={span} options={[['week', 'Week'], ['month', 'Month'], ['all', 'Year']]} onChange={setSpan} />
        <div className="panel"><Line label="Average day score" unit="" points={points} /></div></section><Together /></div></div></>;
}

const STARTERS = ['How am I doing?', 'What should I eat next?', 'What’s my workout today?', 'I keep scrolling my phone', 'Help me be more social'];
export function Chat() {
  const d = useStore((s) => s.data), ai = useStore((s) => s.ai), [q, setQ] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState(''), end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [d.messages.length, busy]);
  const send = async (text: string) => {
    text = text.trim(); if (!text || busy) return;
    setQ(''); setErr(''); setBusy(true); act.add('messages', { from: 'you', text });
    try { const r = await ask(useStore.getState().data, ai, text); act.add('messages', { from: 'coach', ...r }); } catch (e) { setErr((e as Error).message); setQ(text); const last = useStore.getState().data.messages.at(-1); if (last?.from === 'you') act.remove('messages', last.id); }
    setBusy(false);
  };
  useEffect(() => { const { question } = useNav.getState(); if (question) { useNav.setState({ question: '' }); send(question); } }, []);
  const doIt = (a: CoachAction) => { if (a.kind === 'go') return go(a.to!); if (d.habits.some((h) => !h.archived && h.name === a.habit!.name)) return toast('That habit is already on your list'); act.addHabit(a.habit!); toast('Habit added'); };
  return <><Head title="Chat" sub={aiReady(ai) ? `Answers come from ${ai.provider === 'gemini' ? 'Google’s AI' : ai.model}. Your log summary is sent with each question.` : 'Runs on this device, using your own log.'}>{d.messages.length > 0 && <button className="btn quiet" onClick={() => { const m = d.messages; act.set(() => ({ messages: [] })); toast('Chat cleared', () => act.set(() => ({ messages: m }))); }}>Clear chat</button>}</Head>
    <div className="thread" aria-live="polite">{!d.messages.length && <p className="soft">Ask about today, food, training, focus, posture, sleep or confidence. {!aiReady(ai) && 'For open-ended chat, connect Coach in Settings.'}</p>}
      {d.messages.map((m) => <div key={m.id} className={`msg ${m.from}`}><p className="pre">{m.text}</p>{m.actions && <div className="chips">{m.actions.map((a) => <button key={a.label} className="btn" onClick={() => doIt(a)}>{a.label}</button>)}</div>}</div>)}{busy && <p className="soft">Thinking…</p>}{err && <p className="note err" role="alert">{err}</p>}</div>
    {!d.messages.length && <div className="ask tight">{STARTERS.map((s) => <button key={s} className="card line" onClick={() => send(s)}><strong>{s}</strong></button>)}</div>}
    <div ref={end} /><form className="compose" onSubmit={(e) => { e.preventDefault(); send(q); }}><input aria-label="Message to coach" maxLength={2000} placeholder="Ask your coach" value={q} onChange={(e) => setQ(e.target.value)} /><button className="btn main" aria-label="Send" disabled={!q.trim() || busy}><Send size={18} /></button></form></>;
}

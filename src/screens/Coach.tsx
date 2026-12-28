import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { act, useStore } from '../lib/store';
import { aiReady, ask } from '../lib/coach';
import type { CoachAction } from '../lib/types';
import { Head, go, toast } from '../ui/kit';

const STARTERS = ['How am I doing?', 'What should I eat next?', 'What’s my workout today?', 'I keep scrolling my phone', 'Help me be more social'];
export function Coach() {
  const d = useStore((s) => s.data), ai = useStore((s) => s.ai), [q, setQ] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState(''), end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [d.messages.length, busy]);
  const send = async (text: string) => {
    text = text.trim(); if (!text || busy) return;
    setQ(''); setErr(''); setBusy(true); act.add('messages', { from: 'you', text });
    try { const r = await ask(useStore.getState().data, ai, text); act.add('messages', { from: 'coach', ...r }); } catch (e) { setErr((e as Error).message); setQ(text); const last = useStore.getState().data.messages.at(-1); if (last?.from === 'you') act.remove('messages', last.id); }
    setBusy(false);
  };
  const doIt = (a: CoachAction) => { if (a.kind === 'go') return go(a.to!); if (d.habits.some((h) => !h.archived && h.name === a.habit!.name)) return toast('That habit is already on your list'); act.addHabit(a.habit!); toast('Habit added'); };
  return <><Head title="Coach" sub={aiReady(ai) ? `Answers come from ${ai.model}. Your log summary is sent with each question.` : 'Runs on this device, using your own log.'}>{d.messages.length > 0 && <button className="btn quiet" onClick={() => { const m = d.messages; act.set(() => ({ messages: [] })); toast('Chat cleared', () => act.set(() => ({ messages: m }))); }}>Clear chat</button>}</Head>
    <div className="thread" aria-live="polite">{!d.messages.length && <p>Ask about today, food, training, focus, posture, sleep or confidence. {!aiReady(ai) && 'For open-ended chat, connect a free AI model in Settings.'}</p>}
      {d.messages.map((m) => <div key={m.id} className={`msg ${m.from}`}><p className="pre">{m.text}</p>{m.actions && <div className="chips">{m.actions.map((a) => <button key={a.label} className="btn" onClick={() => doIt(a)}>{a.label}</button>)}</div>}</div>)}{busy && <p className="soft">Thinking…</p>}{err && <p className="note err" role="alert">{err}</p>}</div>
    {!d.messages.length && <div className="ask bands">{STARTERS.map((s, i) => <button key={s} className={`pick c-${['work', 'people', 'body', 'mind', 'looks'][i]}`} onClick={() => send(s)}><strong>{s}</strong></button>)}</div>}
    <div ref={end} /><form className="compose" onSubmit={(e) => { e.preventDefault(); send(q); }}><input aria-label="Message to coach" maxLength={2000} placeholder="Ask your coach" value={q} onChange={(e) => setQ(e.target.value)} /><button className="btn main" aria-label="Send" disabled={!q.trim() || busy}><Send size={18} /></button></form></>;
}

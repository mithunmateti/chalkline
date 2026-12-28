import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { act, useStore } from '../lib/store';
import { key, lastDays, pretty } from '../lib/dates';
import { lockKind, lockScreen } from '../lib/platform';
import { Bob, Choice, Field, Head, toast } from '../ui/kit';

const HOW = { desktop: 'On this laptop, the session fills the screen and stays on top of everything else until it ends.', android: 'On this phone, Android pins the app to the screen until the session ends.', ios: 'iPhones don’t let apps lock the screen by themselves. For a hard lock, turn on Guided Access in your phone’s Accessibility settings.', browser: 'In a browser, the session goes full screen but can’t stop you leaving. The laptop app can.' };
export function Focus() {
  const d = useStore((s) => s.data), [mins, setMins] = useState(25), [label, setLabel] = useState(''), [app, setApp] = useState(''), [run, setRun] = useState<{ began: number; mins: number; label: string } | null>(null);
  const week = d.focus.filter((f) => lastDays(7).includes(f.date)).reduce((t, f) => t + f.minutes, 0);
  const finish = (finished: boolean) => { if (!run) return; const m = finished ? run.mins : Math.floor((Date.now() - run.began) / 60000); lockScreen(false); setRun(null); if (m > 0) act.add('focus', { date: key(), planned: run.mins, minutes: m, label: run.label, finished }); toast(finished ? `${m} minutes logged` : m ? `Stopped early. ${m} minutes logged` : 'Session stopped'); };
  return <><Head title="Focus" sub={`${week} focused minutes in the last 7 days`} />
    <div className="split"><form className="stack" onSubmit={(e) => { e.preventDefault(); lockScreen(true); setRun({ began: Date.now(), mins, label: label.trim() || 'Focus' }); }}>
      <Field label="What are you working on?"><input maxLength={60} placeholder="Chapter 4 notes" value={label} onChange={(e) => setLabel(e.target.value)} /></Field>
      <Choice label="How long?" value={mins} options={[[15, '15 min'], [25, '25 min'], [45, '45 min'], [60, '60 min'], [90, '90 min']]} onChange={setMins} />
      <p className="note">{HOW[lockKind]}</p><button className="btn main" style={{ justifySelf: 'start' }}>Start and lock screen</button>
    </form><aside className="stack"><section className="panel tight"><h2>Staying off</h2><p className="small soft">You’ll be reminded of this list if you try to leave early.</p><div className="chips">{d.blocklist.map((b) => <button key={b} className="chip row" style={{ gap: 6 }} aria-label={`Remove ${b}`} onClick={() => act.set((x) => ({ blocklist: x.blocklist.filter((y) => y !== b) }))}>{b}<X size={15} /></button>)}</div>
      <form className="row" onSubmit={(e) => { e.preventDefault(); const n = app.trim(); if (n && !d.blocklist.includes(n)) act.set((x) => ({ blocklist: [...x.blocklist, n] })); setApp(''); }}><input aria-label="App to stay off" placeholder="Add an app" maxLength={30} value={app} onChange={(e) => setApp(e.target.value)} /><button className="btn">Add</button></form></section>
      <section><h2>Sessions</h2>{d.focus.length ? <ul className="rows">{[...d.focus].reverse().slice(0, 8).map((f) => <li key={f.id}><div className="grow">{f.label}<p className="small soft">{pretty(f.date, { day: 'numeric', month: 'short' })}{!f.finished && ', stopped early'}</p></div><span className="num">{f.minutes} min</span></li>)}</ul> : <p className="soft">Finished sessions are listed here.</p>}</section></aside></div>
    {run && <Lock run={run} blocklist={d.blocklist} finish={finish} />}</>;
}
function Lock({ run, blocklist, finish }: { run: { began: number; mins: number; label: string }; blocklist: string[]; finish: (f: boolean) => void }) {
  const total = run.mins * 60, [left, setLeft] = useState(total), [ask, setAsk] = useState(0), ref = useRef<HTMLDivElement>(null), ended = useRef(false);
  useEffect(() => { ref.current?.focus(); const t = setInterval(() => { const l = Math.max(0, Math.ceil(total - (Date.now() - run.began) / 1000)); setLeft(l); setAsk((a) => (a > 1 ? a - 1 : a)); if (!l && !ended.current) { ended.current = true; finish(true); } }, 1000); const warn = (e: BeforeUnloadEvent) => e.preventDefault(); addEventListener('beforeunload', warn); return () => { clearInterval(t); removeEventListener('beforeunload', warn); }; }, []);
  // Leaving takes ten seconds on purpose: long enough for an urge to pass, never a trap.
  return <div className="lock" role="dialog" aria-modal="true" aria-label="Focus session" ref={ref} tabIndex={-1}><div className="drop" style={{ height: `${(1 - left / total) * 30}%` }} aria-hidden="true"><Bob /></div><h1>{run.label}</h1><div className="clock display" role="timer">{String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}</div>
    {!ask ? <button className="btn" onClick={() => setAsk(11)}>End early</button> : <><p>{blocklist.length ? `Is this for ${blocklist.slice(0, 3).join(' or ')}?` : 'Is it worth stopping?'} <span className="soft">Take a breath first.</span></p><div className="row wrap"><button className="btn" onClick={() => setAsk(0)}>Keep going</button><button className="btn" disabled={ask > 1} onClick={() => finish(false)}>{ask > 1 ? `End in ${ask - 1} s` : 'End session'}</button></div></>}</div>;
}

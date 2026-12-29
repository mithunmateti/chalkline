import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { act, useStore } from '../lib/store';
import { key, lastDays, pretty } from '../lib/dates';
import { lockKind, lockScreen } from '../lib/platform';
import { Breath } from '../ui/Breath';
import { Choice, Field, Head, Ring, Sheet, toast } from '../ui/kit';

const HOW = { desktop: 'On this laptop, the session fills the screen and stays on top of everything else until it ends.', android: 'On this phone, Android pins the app to the screen until the session ends.', ios: 'iPhones don’t let apps lock the screen by themselves. For a hard lock, turn on Guided Access in your phone’s Accessibility settings.', browser: 'In a browser, the session goes full screen but can’t stop you leaving.' };
const MOVES = { 'Push-ups': 15, Squats: 25, 'Sit-ups': 20, Lunges: 20 } as const;
type Exit = 'wait' | 'breathe' | keyof typeof MOVES;
interface Run { began: number; mins: number; label: string; exit: Exit }
export function Focus() {
  const d = useStore((s) => s.data), [mins, setMins] = useState(25), [label, setLabel] = useState(''), [app, setApp] = useState(''), [exit, setExit] = useState<Exit>('wait'), [off, setOff] = useState(false), [run, setRun] = useState<Run | null>(null);
  const week = d.focus.filter((f) => lastDays(7).includes(f.date)).reduce((t, f) => t + f.minutes, 0);
  const finish = (finished: boolean) => { if (!run) return; const m = finished ? run.mins : Math.floor((Date.now() - run.began) / 60000); lockScreen(false); setRun(null); if (m > 0) act.add('focus', { date: key(), planned: run.mins, minutes: m, label: run.label, finished }); toast(finished ? `${m} minutes logged` : m ? `Stopped early. ${m} minutes logged` : 'Session stopped'); };
  return <><Head title="Focus" sub={`${week} focused minutes in the last 7 days`} />
    <div className="split"><form className="stack" onSubmit={(e) => { e.preventDefault(); lockScreen(true); setRun({ began: Date.now(), mins, label: label.trim() || 'Focus', exit }); }}>
        <div className="measure"><p><strong>{mins}</strong> minutes</p><div className="tape"><div className="marks" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => (i + 1) * 5).map((m) => <i key={m} className={`${m <= mins ? 'on' : ''} ${m % 15 ? '' : 'long'}`}>{m % 15 ? '' : <span>{m}</span>}</i>)}</div><input type="range" aria-label="How long?" aria-valuetext={`${mins} minutes`} min={5} max={90} step={5} value={mins} onChange={(e) => setMins(Number(e.target.value))} /></div></div>
        <Field label="What are you working on?"><input maxLength={60} placeholder="Chapter 4 notes" value={label} onChange={(e) => setLabel(e.target.value)} /></Field>
        <Choice<Exit> label="To leave early, I have to" value={exit} options={[['wait', 'Wait 10 seconds'], ['breathe', 'Breathe for 1 minute'], ...(Object.keys(MOVES) as (keyof typeof MOVES)[]).map((m) => [m, `Do ${MOVES[m]} ${m.toLowerCase()}`] as [Exit, string])]} onChange={setExit} />
        <button className="btn main">Start and lock screen</button><p className="small soft">{HOW[lockKind]}</p>
      </form><aside className="stack"><section className="tight"><div className="row between"><h2>Apps to stay off</h2><button type="button" className="btn quiet" onClick={() => setOff(true)}>Change list</button></div><p className="soft">{d.blocklist.join(', ') || 'None yet'}</p></section>
      <section className="tight"><h2>Past sessions</h2>{d.focus.length ? <ul className="rows">{[...d.focus].reverse().slice(0, 30).map((f) => <li key={f.id}><div className="grow"><strong>{f.label}</strong><p className="small soft">{pretty(f.date, { day: 'numeric', month: 'short' })}{!f.finished && ', stopped early'}</p></div><span className="num">{f.minutes} min</span></li>)}</ul> : <p className="soft">Finished sessions are listed here.</p>}</section></aside></div>
    {off && <Sheet title="Apps to stay off" onClose={() => setOff(false)}><p className="small soft">You’ll be reminded of this list if you try to leave early. Chalkline can’t block other apps.</p><div className="chips">{d.blocklist.map((b) => <button key={b} className="chip row" style={{ gap: 6 }} aria-label={`Remove ${b}`} onClick={() => act.set((x) => ({ blocklist: x.blocklist.filter((y) => y !== b) }))}>{b}<X size={15} /></button>)}</div>
      <form className="row" onSubmit={(e) => { e.preventDefault(); const n = app.trim(); if (n && !d.blocklist.includes(n)) act.set((x) => ({ blocklist: [...x.blocklist, n] })); setApp(''); }}><input aria-label="App to stay off" placeholder="Add an app" maxLength={30} value={app} onChange={(e) => setApp(e.target.value)} /><button className="btn">Add</button></form></Sheet>}
    {run && <Lock run={run} blocklist={d.blocklist} finish={finish} />}</>;
}
function Lock({ run, blocklist, finish }: { run: Run; blocklist: string[]; finish: (f: boolean) => void }) {
  const total = run.mins * 60, [left, setLeft] = useState(total), [ask, setAsk] = useState(0), ref = useRef<HTMLDivElement>(null), ended = useRef(false);
  useEffect(() => { ref.current?.focus(); const t = setInterval(() => { const l = Math.max(0, Math.ceil(total - (Date.now() - run.began) / 1000)); setLeft(l); setAsk((a) => (a > 1 ? a - 1 : a)); if (!l && !ended.current) { ended.current = true; finish(true); } }, 1000); const warn = (e: BeforeUnloadEvent) => e.preventDefault(); addEventListener('beforeunload', warn); return () => { clearInterval(t); removeEventListener('beforeunload', warn); }; }, []);
  // Leaving takes ten seconds, or a short set, on purpose: long enough for an urge to pass, never a trap.
  return <div className="lock" role="dialog" aria-modal="true" aria-label="Focus session" ref={ref} tabIndex={-1}><h1>{run.label}</h1>{ask > 0 && run.exit === 'breathe' ? <Breath pace="long" /> : <Ring size={280} width={12} n={1 - left / total} label="Session progress"><strong className="clock" role="timer">{String(Math.floor(left / 60)).padStart(2, '0')}:{String(left % 60).padStart(2, '0')}</strong></Ring>}
    {!ask ? <button className="btn" onClick={() => setAsk(run.exit === 'wait' ? 11 : run.exit === 'breathe' ? 61 : 21)}>End early</button> : <><p>{run.exit === 'breathe' ? 'Follow the circle for a minute.' : run.exit !== 'wait' ? `Do ${MOVES[run.exit]} ${run.exit.toLowerCase()} first.` : blocklist.length ? `Is this for ${blocklist.slice(0, 3).join(' or ')}?` : 'Is it worth stopping?'} <span className="soft">{run.exit === 'wait' ? 'Take a breath first.' : 'Then you can go.'}</span></p><div className="row wrap"><button className="btn" onClick={() => setAsk(0)}>Keep going</button><button className="btn" disabled={ask > 1} onClick={() => finish(false)}>{ask > 1 ? `End in ${ask - 1} s` : run.exit === 'wait' || run.exit === 'breathe' ? 'End session' : 'I did them, end session'}</button></div></>}</div>;
}

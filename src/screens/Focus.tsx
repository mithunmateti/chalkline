import { type ReactNode, useEffect, useRef, useState } from 'react';
import { ChevronRight, X } from 'lucide-react';
import { act, useStore } from '../lib/store';
import { key, lastDays, pretty } from '../lib/dates';
import { clock, hhmm, hoursOf, mins as toMins } from '../lib/day';
import { type Move, amountOf, blockNow, earnedOn, focusRun, movesFor, nextEarn, openUntil, sayMove, upper } from '../lib/screen';
import type { Lock as Block } from '../lib/types';
import { allowReminders, lockKind, lockScreen } from '../lib/platform';
import { Choice, Days, Field, Head, Ring, Sheet, toast } from '../ui/kit';
import { Alarm } from '../ui/Alarm';
import { Do } from '../ui/Do';

const HOW = { desktop: 'On this laptop, the session fills the screen and stays on top of everything else until it ends.', android: 'On this phone, Android pins the app to the screen until the session ends.', ios: 'iPhones don’t let apps lock the screen by themselves. For a hard lock, turn on Guided Access in your phone’s Accessibility settings.', browser: 'In a browser, the session goes full screen but can’t stop you leaving.' };
type Exit = 'wait' | Move;
type Tab = 'timer' | 'earn' | 'alarm';
interface Run { began: number; mins: number; label: string; exit: Exit }
const list = (d: number[]) => (d.length === 7 ? 'every day' : [1, 2, 3, 4, 5, 6, 0].filter((x) => d.includes(x)).map((x) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][x]).join(', '));
const Line = ({ title, value, open }: { title: string; value: string; open: () => void }) => <li><button type="button" onClick={open}><span className="grow"><strong>{title}</strong><span className="small soft">{value}</span></span><ChevronRight size={18} className="soft" aria-hidden="true" /></button></li>;

export function Focus() {
  const d = useStore((s) => s.data), [tab, setTab] = useState<Tab>('timer'), [mins, setMins] = useState(25), [label, setLabel] = useState(''), [run, setRun] = useState<Run | null>(null), [sheet, setSheet] = useState<'exit' | 'apps' | 'blocks' | 'limit' | 'real' | null>(null), [all, setAll] = useState(false);
  const moves = movesFor(d), [picked, setPicked] = useState<Exit>(() => (localStorage.getItem('chalkline-exit') as Exit) ?? 'wait'), exit: Exit = moves.includes(picked as Move) ? picked : 'wait';
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const week = d.focus.filter((f) => lastDays(7).includes(f.date)).reduce((t, f) => t + f.minutes, 0), streak = focusRun(d), block = blockNow(d, now);
  const begin = (m: number, what: string) => { lockScreen(true); setRun({ began: Date.now(), mins: m, label: what.trim() || 'Focus', exit }); };
  const finish = (finished: boolean) => { if (!run) return; const m = finished ? run.mins : Math.floor((Date.now() - run.began) / 60000); lockScreen(false); setRun(null); if (m > 0) act.add('focus', { date: key(), planned: run.mins, minutes: m, label: run.label, finished }); toast(finished ? `${m} minutes logged` : m ? `Stopped early. ${m} minutes logged` : 'Session stopped'); };
  const apps = <Line title="Apps to stay off" value={d.blocklist.join(', ') || 'None yet'} open={() => setSheet('apps')} />, past = [...d.focus].reverse();
  return <><Head title="Focus" sub={`${week} focused minutes in the last 7 days${streak > 1 ? `, ${streak} days in a row` : ''}`} />
    {block && <div className="nudge"><p className="grow"><strong>{block.lock.name}</strong> until {clock(block.lock.to)}</p><button className="btn main" onClick={() => begin(block.left, block.lock.name)}>Start now</button></div>}
    <div className="narrow stack"><Choice<Tab> seg="box" label="Focus tools" value={tab} onChange={setTab} options={[['timer', 'Timer'], ['earn', 'Earn time'], ['alarm', 'Alarm']]} />
      {tab === 'timer' && <><form className="stack" onSubmit={(e) => { e.preventDefault(); begin(mins, label); }}>
        <div className="measure"><p><strong>{mins}</strong> minutes</p><div className="tape"><div className="marks" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => (i + 1) * 5).map((m) => <i key={m} className={`${m <= mins ? 'on' : ''} ${m % 15 ? '' : 'long'}`}>{m % 15 ? '' : <span>{m}</span>}</i>)}</div><input type="range" aria-label="How long?" aria-valuetext={`${mins} minutes`} min={5} max={90} step={5} value={mins} onChange={(e) => setMins(Number(e.target.value))} /></div></div>
        <Field label="What are you working on?"><input maxLength={60} placeholder="Chapter 4 notes" value={label} onChange={(e) => setLabel(e.target.value)} /></Field>
        <button className="btn main">Start and lock screen</button></form>
        <ul className="kit"><Line title="To leave early" value={exit === 'wait' ? 'Wait 10 seconds' : upper(sayMove(exit, amountOf(d, exit)))} open={() => setSheet('exit')} /><Line title="Schedules" value={d.locks.map((l) => `${l.name}, ${clock(l.from)}`).join('; ') || 'None yet'} open={() => setSheet('blocks')} />{apps}</ul>
        {past.length > 0 && <section className="tight"><h2>Past sessions</h2><ul className="rows">{past.slice(0, all ? 60 : 4).map((f) => <li key={f.id}><div className="grow"><strong>{f.label}</strong><p className="small soft">{pretty(f.date, { day: 'numeric', month: 'short' })}{!f.finished && ', stopped early'}</p></div><span className="num">{f.minutes} min</span></li>)}</ul>{past.length > 4 && !all && <button className="btn quiet" style={{ justifySelf: 'start' }} onClick={() => setAll(true)}>Show more</button>}</section>}</>}
      {tab === 'earn' && <Earn now={now.getTime()}><ul className="kit">{apps}<Line title="Daily limit" value={d.limit ? `${d.limit} minutes` : 'No limit'} open={() => setSheet('limit')} /><Line title="Block the apps for real" value="Uses your phone’s own settings" open={() => setSheet('real')} /></ul></Earn>}
      {tab === 'alarm' && <Alarm />}</div>
    {sheet === 'exit' && <Sheet title="To leave early" onClose={() => setSheet(null)}><Choice<Exit> label="I have to" value={exit} options={[['wait', 'Wait 10 seconds'], ...moves.map((m) => [m, upper(sayMove(m, amountOf(d, m)))] as [Exit, string])]} onChange={(x) => { setPicked(x); localStorage.setItem('chalkline-exit', x); }} /><p className="small soft">{HOW[lockKind]}</p></Sheet>}
    {sheet === 'apps' && <Apps onClose={() => setSheet(null)} />}{sheet === 'blocks' && <Blocks onClose={() => setSheet(null)} />}
    {sheet === 'limit' && <Sheet title="Daily limit" onClose={() => setSheet(null)}><Choice label="The most I can earn in a day" value={d.limit} options={[[30, '30 minutes'], [60, '1 hour'], [90, '1½ hours'], [120, '2 hours'], [0, 'No limit']]} onChange={(limit) => act.set(() => ({ limit }))} /></Sheet>}
    {sheet === 'real' && <Sheet title="Block the apps for real" onClose={() => setSheet(null)}><p>A website can’t close other apps, but your phone can. Set this once, and use Chalkline to earn the time.</p><ul className="rows"><li><div><strong>iPhone or iPad</strong><p className="soft">Settings, Screen Time, App Limits, Add Limit. Pick your apps and a time, and turn on “Block at End of Limit”.</p></div></li><li><div><strong>Android</strong><p className="soft">Settings, Digital Wellbeing, Dashboard. Tap the timer beside each app. Names can differ a little by phone.</p></div></li><li><div><strong>Mac</strong><p className="soft">System Settings, Screen Time, App Limits.</p></div></li></ul></Sheet>}
    {run && <Session run={run} blocklist={d.blocklist} finish={finish} />}</>;
}
function Earn({ now, children }: { now: number; children: ReactNode }) {
  const d = useStore((s) => s.data), moves = movesFor(d), [pick, setMove] = useState<Move>('Push-ups'), move = moves.includes(pick) ? pick : moves[0], [going, setGoing] = useState(false), [asked, setAsked] = useState(false), canAsk = !asked && 'Notification' in window && Notification.permission === 'default';
  const n = amountOf(d, move), next = nextEarn(d), until = openUntil(d, now), left = Math.max(0, Math.ceil((until - Math.max(now, Date.now())) / 1000)), today = earnedOn(d);
  const done = () => { const at = Date.now(), min = nextEarn(d); lockScreen(false); setGoing(false); act.add('earned', { date: key(), minutes: min, how: move, until: Math.max(at, openUntil(d, at)) + min * 60000 }); toast(`${min} minutes earned`); };
  return <><div className="measure"><p>{until ? <><strong role="timer">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</strong> left</> : <><strong>{next}</strong> minutes to earn</>}</p><p className="small">{until ? 'Close your apps when it reaches zero. Your phone may delay the alert while you’re in another app.' : `${today} earned today${d.limit ? `, out of ${d.limit}` : ''}`}</p></div>
    {next > 0 ? <><Choice<Move> label="Pay with" value={move} options={moves.map((m) => [m, m])} onChange={setMove} /><button className="btn main" onClick={() => { lockScreen(true); setGoing(true); }}>{upper(sayMove(move, n))} for {next} min</button></> : <p className="note">That’s all of today’s screen time. More tomorrow.</p>}
    {canAsk && <button type="button" className="btn quiet" style={{ justifySelf: 'start', padding: 0 }} onClick={async () => { await allowReminders(); setAsked(true); }}>Tell me when time is up</button>}{children}{going && <Full label="Earn screen time"><Do move={move} n={n} onDone={done} /><button className="btn" onClick={() => { lockScreen(false); setGoing(false); }}>Cancel</button></Full>}</>;
}
function Full({ label, children }: { label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return <div className="lock" role="dialog" aria-modal="true" aria-label={label} ref={ref} tabIndex={-1}>{children}</div>;
}
function Apps({ onClose }: { onClose: () => void }) {
  const apps = useStore((s) => s.data.blocklist), [app, setApp] = useState('');
  return <Sheet title="Apps to stay off" onClose={onClose}><p className="small soft">You’ll be reminded of this list if you try to leave early. Chalkline can’t block other apps.</p><div className="chips">{apps.map((b) => <button key={b} className="chip row" style={{ gap: 6 }} aria-label={`Remove ${b}`} onClick={() => act.set((x) => ({ blocklist: x.blocklist.filter((y) => y !== b) }))}>{b}<X size={15} /></button>)}</div>
    <form className="row" onSubmit={(e) => { e.preventDefault(); const n = app.trim(); if (n && !apps.includes(n)) act.set((x) => ({ blocklist: [...x.blocklist, n] })); setApp(''); }}><input aria-label="App to stay off" placeholder="Add an app" maxLength={30} value={app} onChange={(e) => setApp(e.target.value)} /><button className="btn">Add</button></form></Sheet>;
}
function Blocks({ onClose }: { onClose: () => void }) {
  const d = useStore((s) => s.data), p = d.profile!, b = hoursOf(p), start = b ? hhmm(toMins(b.to) + 60) : '18:00';
  // The first suggestion starts an hour after school, classes or work end.
  const [n, setN] = useState<Omit<Block, 'id'>>({ name: p.life === 'school' ? 'Homework' : p.life === 'college' ? 'Study' : 'No phone', from: start, to: hhmm(toMins(start) + 60), days: p.busy?.days.length ? p.busy.days : [1, 2, 3, 4, 5] }), up = (x: Partial<typeof n>) => setN({ ...n, ...x });
  return <Sheet title="Schedules" onClose={onClose}>{d.locks.length > 0 && <ul className="rows">{d.locks.map((l) => <li key={l.id}><div className="grow"><strong>{l.name}</strong><p className="small soft">{clock(l.from)} to {clock(l.to)}, {list(l.days)}</p></div><button className="icon" aria-label={`Remove ${l.name}`} onClick={() => { act.remove('locks', l.id); toast('Schedule removed', () => act.set((x) => ({ locks: [...x.locks, l] }))); }}><X size={18} /></button></li>)}</ul>}
    <form className="stack" onSubmit={(e) => { e.preventDefault(); act.add('locks', { ...n, name: n.name.trim() }); toast('Schedule added'); onClose(); }}><Field label="Name"><input required pattern=".*\S.*" maxLength={40} value={n.name} onChange={(e) => up({ name: e.target.value })} /></Field>
      <div className="cols two"><Field label="From"><input type="time" required value={n.from} onChange={(e) => up({ from: e.target.value })} /></Field><Field label="To"><input type="time" required value={n.to} onChange={(e) => up({ to: e.target.value })} /></Field></div><Days label="On these days" value={n.days} onChange={(days) => up({ days })} />
      <button className="btn main" disabled={!n.days.length || !n.from || !n.to || n.from === n.to}>Add schedule</button><p className="small soft">When it’s time, Chalkline offers to start the session. It can only remind you while it’s open.</p></form></Sheet>;
}
function Session({ run, blocklist, finish }: { run: Run; blocklist: string[]; finish: (f: boolean) => void }) {
  const d = useStore((s) => s.data), total = run.mins * 60, [left, setLeft] = useState(total), [ask, setAsk] = useState<'' | 'doing' | 'done'>(''), [wait, setWait] = useState(0), ended = useRef(false), n = run.exit === 'wait' ? 0 : amountOf(d, run.exit);
  useEffect(() => { const t = setInterval(() => { const l = Math.max(0, Math.ceil(total - (Date.now() - run.began) / 1000)); setLeft(l); setWait((a) => Math.max(0, a - 1)); if (!l && !ended.current) { ended.current = true; finish(true); } }, 1000); const warn = (e: BeforeUnloadEvent) => e.preventDefault(); addEventListener('beforeunload', warn); return () => { clearInterval(t); removeEventListener('beforeunload', warn); }; }, []);
  const h = Math.floor(left / 3600), two = (x: number) => String(x).padStart(2, '0'), free = run.exit === 'wait' ? !wait : ask === 'done';
  // Leaving takes ten seconds, or a short exercise, on purpose: long enough for an urge to pass, never a trap.
  return <Full label="Focus session"><h1>{run.label}</h1>{ask === 'doing' && run.exit !== 'wait' ? <Do move={run.exit} n={n} onDone={() => setAsk('done')} /> : <Ring size={280} width={12} n={1 - left / total} label="Session progress"><strong className="clock" role="timer">{h ? `${h}:` : ''}{two(Math.floor(left / 60) % 60)}:{two(left % 60)}</strong></Ring>}
    {!ask ? <button className="btn" onClick={() => { setAsk('doing'); setWait(10); }}>End early</button> : <><p>{run.exit !== 'wait' ? (free ? 'Done. Still want to stop?' : `${upper(sayMove(run.exit, n))} first.`) : blocklist.length ? `Is this for ${blocklist.slice(0, 3).join(' or ')}?` : 'Is it worth stopping?'}</p><div className="row wrap"><button className="btn" onClick={() => setAsk('')}>Keep going</button>{(free || run.exit === 'wait') && <button className="btn" disabled={!free} onClick={() => finish(false)}>{free ? 'End session' : `End in ${wait} s`}</button>}</div></>}</Full>;
}

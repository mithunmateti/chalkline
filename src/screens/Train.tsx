import { useEffect, useRef, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { act, useStore } from '../lib/store';
import { key, pretty, weekday } from '../lib/dates';
import { ROUTINES, routineFor, type Routine } from '../lib/workouts';
import type { WorkoutEntry } from '../lib/types';
import { Choice, Field, Head, Num, Sheet, toast } from '../ui/kit';

interface Live { name: string; began: number; entries: WorkoutEntry[] }
const KEY = 'chalkline-live';
const readLive = (): Live | null => { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; } };
const LB = 2.20462;

export function Train() {
  const d = useStore((s) => s.data), [live, setLiveState] = useState(readLive), [open, setOpen] = useState<Routine | null>(null), [where, setWhere] = useState<'Home' | 'Gym'>(() => (localStorage.getItem('chalkline-where') === 'Gym' ? 'Gym' : 'Home'));
  // Kept on disk so a refresh or a closed app never loses a half-finished session.
  const setLive = (l: Live | null) => { l ? localStorage.setItem(KEY, JSON.stringify(l)) : localStorage.removeItem(KEY); setLiveState(l); };
  const begin = (r: Routine) => { setOpen(null); setLive({ name: r.name, began: Date.now(), entries: r.moves.map((m) => ({ exercise: m.name, unit: m.unit, sets: Array.from({ length: m.sets }, (_, i) => { const last = [...d.workouts].reverse().flatMap((w) => w.entries).find((e) => e.exercise === m.name)?.sets[i]; return { reps: last?.reps ?? m.amount, kg: last?.kg ?? 0, done: false }; }) })) }); };
  if (live) return <Session live={live} setLive={setLive} />;
  const next = routineFor(weekday(key()), d.profile!.trainDays, where === 'Gym');
  return <><Head title="Train" sub={next ? `Today’s session is ${next.name.toLowerCase()}.` : 'Today is a rest day in your plan.'} />
    <div className="split"><section className="tight">
      <Choice label="Where are you training?" value={where} options={[['Home', 'Home'], ['Gym', 'Gym']]} onChange={(w) => { setWhere(w); localStorage.setItem('chalkline-where', w); }} />
      <ul className="rows">{ROUTINES.filter((r) => r.where === where || r.name.startsWith('Posture')).map((r) => <li key={r.name}><div className="grow"><h3>{r.name}</h3><p className="small soft">{r.note} About {r.minutes} min.</p></div><button className="btn" onClick={() => setOpen(r)} aria-label={`View ${r.name}`}>View</button><button className={`btn ${r === next ? 'main' : ''}`} onClick={() => begin(r)} aria-label={`Start ${r.name}`}>Start</button></li>)}</ul>
      <button className="btn" style={{ justifySelf: 'start' }} onClick={() => setLive({ name: 'My workout', began: Date.now(), entries: [] })}>Start an empty workout</button>
    </section><section className="panel"><h2>History</h2>{d.workouts.length ? <ul className="rows">{[...d.workouts].reverse().slice(0, 20).map((w) => { const sets = w.entries.flatMap((e) => e.sets), vol = w.entries.filter((e) => e.unit === 'reps').flatMap((e) => e.sets).reduce((t, s) => t + s.reps * s.kg, 0), imp = d.profile!.units === 'imperial'; return <li key={w.id}><div className="grow"><h3>{w.name}</h3><p className="small soft">{pretty(w.date, { day: 'numeric', month: 'short' })}, {w.minutes} min, {sets.length} {sets.length === 1 ? 'set' : 'sets'}{vol > 0 && `, ${Math.round(imp ? vol * LB : vol).toLocaleString()} ${imp ? 'lb' : 'kg'} lifted`}</p></div><button className="icon" aria-label={`Delete ${w.name}`} onClick={() => { act.remove('workouts', w.id); toast('Workout deleted', () => act.set((x) => ({ workouts: [...x.workouts, w] }))); }}><Trash2 size={18} /></button></li>; })}</ul> : <p className="soft">Finished workouts show up here with sets and total weight.</p>}</section></div>
    {open && <Sheet title={open.name} onClose={() => setOpen(null)}><ul className="rows">{open.moves.map((m) => <li key={m.name}><div><h3>{m.name}</h3><p className="small">{m.sets} sets of {m.amount} {m.unit === 'sec' ? 'seconds' : 'reps'}. {m.muscles}.</p><p className="small soft">{m.cue}</p></div></li>)}</ul><button className="btn main" onClick={() => begin(open)}>Start workout</button></Sheet>}
  </>;
}
function Session({ live, setLive }: { live: Live; setLive: (l: Live | null) => void }) {
  const imp = useStore((s) => s.data.profile!.units === 'imperial'), [rest, setRest] = useState(0), [now, setNow] = useState(Date.now()), [adding, setAdding] = useState(''), end = useRef(0);
  useEffect(() => { const t = setInterval(() => { setNow(Date.now()); setRest(Math.max(0, Math.ceil((end.current - Date.now()) / 1000))); }, 500); return () => clearInterval(t); }, []);
  const edit = (fn: (e: WorkoutEntry[]) => void) => { const c = structuredClone(live); fn(c.entries); setLive(c); };
  const mins = Math.max(1, Math.round((now - live.began) / 60000)), done = live.entries.flatMap((e) => e.sets).filter((s) => s.done).length;
  const cue = (n: string) => ROUTINES.flatMap((r) => r.moves).find((m) => m.name === n)?.cue;
  return <><Head title={live.name} sub={`${mins} min, ${done} ${done === 1 ? 'set' : 'sets'} done`}>{rest > 0 && <span className="row"><strong className="num" role="timer">Rest {rest} s</strong><button className="btn quiet" onClick={() => { end.current = 0; setRest(0); }}>Skip</button></span>}</Head>
    <div className="stack" style={{ maxWidth: 640 }}>{live.entries.map((e, i) => <section key={i} className="panel tight"><div className="row between"><h2>{e.exercise}</h2><button className="icon" aria-label={`Remove ${e.exercise}`} onClick={() => edit((x) => x.splice(i, 1))}><Trash2 size={18} /></button></div>{cue(e.exercise) && <p className="small soft">{cue(e.exercise)}</p>}
      <div className="sets"><div className="set small soft"><span>Set</span><span>{e.unit === 'sec' ? 'Seconds' : 'Reps'}</span><span>Weight ({imp ? 'lb' : 'kg'})</span><span>Done</span></div>{e.sets.map((s, j) => <div className="set" key={j}><span className="num">{j + 1}</span><Num label={`${e.exercise} set ${j + 1} ${e.unit === 'sec' ? 'seconds' : 'reps'}`} value={s.reps} max={3600} onChange={(v) => edit((x) => { x[i].sets[j].reps = v; })} /><Num label={`${e.exercise} set ${j + 1} weight`} step={0.5} max={1500} value={imp ? Math.round(s.kg * LB * 2) / 2 : s.kg} onChange={(v) => edit((x) => { x[i].sets[j].kg = imp ? v / LB : v; })} /><button className="tick" aria-pressed={s.done} aria-label={`${e.exercise} set ${j + 1} done`} onClick={() => { if (!s.done) { end.current = Date.now() + 60000; setRest(60); } edit((x) => { x[i].sets[j].done = !s.done; }); }}>{s.done && <Check />}</button></div>)}</div>
      <button className="btn quiet" style={{ justifySelf: 'start' }} onClick={() => edit((x) => x[i].sets.push({ ...(x[i].sets.at(-1) ?? { reps: 10, kg: 0 }), done: false }))}><Plus size={18} />Add set</button></section>)}
      <form className="row" onSubmit={(ev) => { ev.preventDefault(); const n = adding.trim(); if (!n) return; edit((x) => x.push({ exercise: n, unit: ROUTINES.flatMap((r) => r.moves).find((m) => m.name === n)?.unit ?? 'reps', sets: [{ reps: 10, kg: 0, done: false }] })); setAdding(''); }}><div className="grow"><Field label="Add an exercise"><input list="moves" maxLength={60} value={adding} onChange={(ev) => setAdding(ev.target.value)} /></Field><datalist id="moves">{[...new Set(ROUTINES.flatMap((r) => r.moves.map((m) => m.name)))].map((m) => <option key={m} value={m} />)}</datalist></div><button className="btn" style={{ alignSelf: 'end' }}>Add</button></form>
      <div className="row wrap"><button className="btn main" disabled={!done} onClick={() => { act.add('workouts', { date: key(), name: live.name, minutes: mins, entries: live.entries.map((e) => ({ ...e, sets: e.sets.filter((s) => s.done) })).filter((e) => e.sets.length) }); setLive(null); toast('Workout saved'); }}>Finish workout</button><button className="btn danger" onClick={() => { const old = live; setLive(null); toast('Workout discarded', () => { localStorage.setItem(KEY, JSON.stringify(old)); location.reload(); }); }}>Discard</button></div>{!done && <p className="small soft">Tick at least one set to finish.</p>}</div></>;
}

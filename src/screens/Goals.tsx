import { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { act, useStore } from '../lib/store';
import { addDays, key, parse, pretty } from '../lib/dates';
import type { Goal } from '../lib/types';
import { Bar, Field, Head, Num, Sheet, toast } from '../ui/kit';

const share = (g: Goal) => (g.target === g.start ? (g.current === g.target ? 1 : 0) : Math.min(1, Math.max(0, (g.current - g.start) / (g.target - g.start))));
export function Goals() {
  const goals = useStore((s) => s.data.goals), [edit, setEdit] = useState<Goal | 'new' | null>(null), [log, setLog] = useState<Goal | null>(null);
  const open = goals.filter((g) => !g.doneOn), done = goals.filter((g) => g.doneOn);
  return <><Head title="Goals" sub="A number, a date, and a reason."><button className="btn main" onClick={() => setEdit('new')}><Plus size={18} />Add goal</button></Head>
    <div className="stack" style={{ maxWidth: 720 }}>{open.map((g) => { const days = Math.round((+parse(g.due) - +parse(key())) / 864e5); return <section key={g.id} className="panel tight"><div className="row between"><h2 className="grow">{g.title}</h2><button className="icon" aria-label={`Edit ${g.title}`} onClick={() => setEdit(g)}><Pencil size={18} /></button></div>{g.why && <p>{g.why}</p>}<Bar value={share(g) * 100} of={100} label={`${g.title} progress`} /><div className="row between wrap"><span className="num">{g.current} of {g.target} {g.unit}</span><span className="soft">{days > 1 ? `${days} days left` : days === 1 ? '1 day left' : days === 0 ? 'Due today' : `Was due ${pretty(g.due, { day: 'numeric', month: 'short' })}`}</span></div><button className="btn" style={{ justifySelf: 'start' }} onClick={() => setLog(g)}>Update progress</button></section>; })}
      {!open.length && <p className="soft">No open goals. Add one you could finish in the next three months.</p>}
      {done.length > 0 && <section><h2>Finished</h2><ul className="rows">{done.map((g) => <li key={g.id}><span className="grow">{g.title}</span><span className="soft">{pretty(g.doneOn!, { day: 'numeric', month: 'short', year: 'numeric' })}</span></li>)}</ul></section>}</div>
    {edit && <Edit goal={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}{log && <Log goal={log} onClose={() => setLog(null)} />}</>;
}
function Edit({ goal, onClose }: { goal: Goal | null; onClose: () => void }) {
  const [g, setG] = useState<Omit<Goal, 'id'>>(goal ?? { title: '', why: '', due: addDays(key(), 60), unit: '', start: 0, target: 10, current: 0 }), up = (p: Partial<Goal>) => setG({ ...g, ...p });
  return <Sheet title={goal ? 'Edit goal' : 'Add goal'} onClose={onClose}><form className="stack" onSubmit={(e) => { e.preventDefault(); if (goal) act.update('goals', goal.id, g); else act.add('goals', { ...g, current: g.start }); toast(goal ? 'Goal saved' : 'Goal added'); onClose(); }}>
    <Field label="Goal"><input required pattern=".*\S.*" maxLength={80} placeholder="Do 10 pull-ups" value={g.title} onChange={(e) => up({ title: e.target.value })} /></Field><Field label="Why it matters (optional)"><input maxLength={140} value={g.why} onChange={(e) => up({ why: e.target.value })} /></Field>
    <div className="cols"><Field label="Starting at"><Num value={g.start} step={0.1} onChange={(start) => up({ start })} /></Field><Field label="Target"><Num value={g.target} step={0.1} onChange={(target) => up({ target })} /></Field><Field label="Unit"><input maxLength={16} placeholder="reps" value={g.unit} onChange={(e) => up({ unit: e.target.value })} /></Field></div><Field label="By"><input required type="date" value={g.due} onChange={(e) => up({ due: e.target.value })} /></Field>
    {g.start === g.target && <p className="note err">The target has to differ from the starting number.</p>}<div className="row wrap"><button className="btn main" disabled={g.start === g.target}>{goal ? 'Save goal' : 'Add goal'}</button>{goal && <button type="button" className="btn danger" onClick={() => { act.remove('goals', goal.id); toast('Goal deleted', () => act.set((x) => ({ goals: [...x.goals, goal] }))); onClose(); }}>Delete goal</button>}</div></form></Sheet>;
}
function Log({ goal, onClose }: { goal: Goal; onClose: () => void }) {
  const [v, setV] = useState(goal.current);
  return <Sheet title={goal.title} onClose={onClose}><form className="stack" onSubmit={(e) => { e.preventDefault(); const hit = goal.target > goal.start ? v >= goal.target : v <= goal.target; act.update('goals', goal.id, { current: v, doneOn: hit ? key() : undefined }); toast(hit ? 'Goal finished. Well earned.' : 'Progress saved'); onClose(); }}><Field label={`Where are you now?${goal.unit ? ` (${goal.unit})` : ''}`}><Num value={v} step={0.1} onChange={setV} /></Field><button className="btn main">Save progress</button></form></Sheet>;
}

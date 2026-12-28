import { useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Minus, Pencil, Plus } from 'lucide-react';
import { act, useStore } from '../lib/store';
import { addDays, key, parse, pretty, weekday } from '../lib/dates';
import { amount, dayScore, dueOn, eaten, streak } from '../lib/score';
import { dailyNote } from '../lib/coach';
import { AREAS, LIBRARY, SOCIAL_STEPS } from '../lib/plan';
import { routineFor } from '../lib/workouts';
import type { Area, Habit } from '../lib/types';
import { Choice, Days, Field, Fit, Head, Lane, Meter, Num, Puff, Sheet, go, toast } from '../ui/kit';

export function Today() {
  const d = useStore((s) => s.data), [day, setDay] = useState(key()), [edit, setEdit] = useState<Habit | 'new' | null>(null), [burst, setBurst] = useState('');
  const today = key(), due = dueOn(d, day);
  const { total, parts } = dayScore(d, day), e = eaten(d, day), routine = routineFor(weekday(day), d.profile!.trainDays), trained = d.workouts.find((w) => w.date === day);
  const set = (h: Habit, v: number) => { act.check(h, v, day); setBurst(v >= h.target ? h.id : ''); };
  const inc = (h: Habit) => (h.target >= 20 ? 5 : 1);
  return <>
    <Head title={day === today ? 'Today' : pretty(day, { weekday: 'long' })} sub={pretty(day, { weekday: day === today ? 'long' : undefined, day: 'numeric', month: 'long' })} hero={<><div className="display huge"><Fit max={420} stretch={50 + total} label={`Day score ${total} of 100`}>{String(total)}</Fit></div><p>{day === today ? dailyNote(d) : `out of 100 on ${pretty(day, { weekday: 'long' })}.`}</p></>}>
      <div className="row"><button className="icon" aria-label="Previous day" onClick={() => setDay(addDays(day, -1))}><ChevronLeft /></button>{day !== today && <button className="btn quiet" onClick={() => setDay(today)}>Today</button>}<button className="icon" aria-label="Next day" disabled={day >= today} onClick={() => setDay(addDays(day, 1))}><ChevronRight /></button></div>
    </Head>
    <div className="split">
      <section aria-label="Habits" className="tight">
        <div>
          <ul className="day">{due.map((h) => { const v = amount(d, h, day), ok = v >= h.target, s = streak(d, h); return <li key={h.id} className={`stroke task c-${h.area}`}><Lane n={v / h.target} />{burst === h.id && ok && <Puff />}
            <div className="grow"><button className="name" aria-label={`Edit ${h.name}`} onClick={() => setEdit(h)}>{h.name} <Pencil size={13} aria-hidden="true" /></button><div className="meta">{h.target > 1 && `${v} of ${h.target} ${h.unit}`}{h.target > 1 && s > 0 && ', '}{s > 0 && `${s}-day streak`}{h.target === 1 && s === 0 && AREAS[h.area].label}</div></div>
            {h.target > 1 && !ok && <div className="step">{v > 0 && <button className="icon" aria-label={`Less ${h.name}`} onClick={() => set(h, v - inc(h))}><Minus size={18} /></button>}<button className="icon" aria-label={`More ${h.name}`} onClick={() => set(h, Math.min(h.target, v + inc(h)))}><Plus size={18} /></button></div>}
            <button className="tick" aria-pressed={ok} aria-label={`${h.name} done`} onClick={() => set(h, ok ? 0 : h.target)}>{ok && <Check />}</button></li>; })}
            {!due.length && <li className="panel">Nothing is scheduled for this day. Add a habit, or enjoy the rest.</li>}</ul>
        </div>
        <button className="btn" style={{ justifySelf: 'start' }} onClick={() => setEdit('new')}><Plus size={18} />Add a habit</button>
      </section>
      <aside className="stack">
        <section className="panel tight"><h2>Day score</h2>{parts.map((p, i) => <Meter key={p.label} label={p.label} value={p.earned} of={p.of} text={`${p.earned} of ${p.of}`} area={['mind', 'people', 'body'][p.label === 'Training' ? 2 : i]} />)}</section>
        {d.profile!.focus.includes('people') && <section className="slab full c-people"><div className="tight"><h3>Today’s social step</h3><p style={{ fontSize: 19, fontWeight: 600, lineHeight: 1.35 }}>{SOCIAL_STEPS[parse(day).getDate() % SOCIAL_STEPS.length]}</p></div></section>}
        <ul className="rows">
          <li><div className="grow"><h3>Food</h3><p className="small soft num">{e.kcal} of {d.targets.kcal} kcal, {Math.round(e.p)} of {d.targets.p} g protein</p></div><button className="btn" onClick={() => go('food')}>Log food</button></li>
          <li><div className="grow"><h3>{trained ? trained.name : routine ? routine.name : 'Rest day'}</h3><p className="small soft">{trained ? `Done in ${trained.minutes} min` : routine ? `About ${routine.minutes} min` : 'Nothing to do here. Recover.'}</p></div>{!trained && routine && <button className="btn" onClick={() => go('train')}>Train</button>}</li>
        </ul>
      </aside>
    </div>
    {edit && <HabitSheet habit={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
  </>;
}
function HabitSheet({ habit, onClose }: { habit: Habit | null; onClose: () => void }) {
  const [h, setH] = useState<Habit>(habit ?? { id: crypto.randomUUID(), name: '', area: 'body', days: [0, 1, 2, 3, 4, 5, 6], target: 1, unit: '', created: key() });
  const have = useStore((s) => s.data.habits), up = (p: Partial<Habit>) => setH({ ...h, ...p });
  return <Sheet title={habit ? 'Edit habit' : 'Add a habit'} onClose={onClose}><form className="stack" onSubmit={(e) => { e.preventDefault(); act.saveHabit({ ...h, name: h.name.trim(), target: Math.max(1, h.target) }); toast(habit ? 'Habit saved' : 'Habit added'); onClose(); }}>
    {!habit && <div className="chips">{LIBRARY.filter((s) => !have.some((x) => !x.archived && x.name === s.name)).slice(0, 6).map((s) => <button type="button" className="chip" key={s.name} onClick={() => up({ ...s, days: h.days })}>{s.name}</button>)}</div>}
    <Field label="Name"><input required maxLength={60} pattern=".*\S.*" value={h.name} onChange={(e) => up({ name: e.target.value })} /></Field>
    <div className="cols"><Field label="Daily amount"><Num value={h.target} min={1} max={10000} onChange={(target) => up({ target })} /></Field><Field label="Unit (optional)"><input maxLength={16} placeholder="pages, min" value={h.unit} onChange={(e) => up({ unit: e.target.value })} /></Field><Field label="Remind me at"><input type="time" value={h.remind ?? ''} onChange={(e) => up({ remind: e.target.value || undefined })} /></Field></div>
    <Choice<Area> label="Area" value={h.area} onChange={(area) => up({ area })} options={(Object.keys(AREAS) as Area[]).map((a) => [a, AREAS[a].label])} />
    <Days label="On these days" value={h.days} onChange={(days) => up({ days })} />
    <div className="row wrap"><button className="btn main" disabled={!h.days.length}>{habit ? 'Save habit' : 'Add habit'}</button>{habit && <button type="button" className="btn danger" onClick={() => { act.archiveHabit(h.id); toast('Habit removed', () => act.saveHabit(habit)); onClose(); }}>Remove habit</button>}</div>
    {habit && <p className="small soft">Removing keeps your past check-ins.</p>}
  </form></Sheet>;
}

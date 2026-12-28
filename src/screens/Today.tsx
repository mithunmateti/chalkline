import { type CSSProperties, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Dumbbell, Flame, Minus, Pencil, Plus, Utensils } from 'lucide-react';
import { act, useStore } from '../lib/store';
import { addDays, key, parse, pretty, weekday } from '../lib/dates';
import { amount, dayScore, dueOn, eaten, streak } from '../lib/score';
import { dailyNote } from '../lib/coach';
import { AREAS, LIBRARY, SOCIAL_STEPS } from '../lib/plan';
import { routineFor } from '../lib/workouts';
import type { Area, Habit } from '../lib/types';
import { Choice, Days, Field, Glyph, Head, Lane, Num, Puff, Rings, Sheet, go, toast } from '../ui/kit';

const PART_AREA: Record<string, string> = { Habits: 'work', 'Food log': 'people', Training: 'mind' };
export function Today() {
  const d = useStore((s) => s.data), [day, setDay] = useState(key()), [edit, setEdit] = useState<Habit | 'new' | null>(null), [burst, setBurst] = useState('');
  const today = key(), due = dueOn(d, day);
  const { total, parts } = dayScore(d, day), e = eaten(d, day), routine = routineFor(weekday(day), d.profile!.trainDays), trained = d.workouts.find((w) => w.date === day);
  const set = (h: Habit, v: number) => { act.check(h, v, day); setBurst(v >= h.target ? h.id : ''); };
  const end = day >= addDays(today, -6) ? today : day;
  const hour = new Date().getHours(), first = d.habits.map((h) => h.created).sort()[0] ?? today, month = Array.from({ length: 35 }, (_, i) => addDays(today, i - 34)).map((x) => ({ day: x, n: x < first ? 0 : dayScore(d, x).total }));
  const best = d.habits.filter((h) => !h.archived).map((h) => ({ name: h.name, n: streak(d, h) })).sort((a, b) => b.n - a.n)[0];
  const inc = (h: Habit) => (h.target >= 20 ? 5 : 1);
  return <>
    <Head title={day === today ? `Good ${hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'}, ${d.profile!.name}` : pretty(day, { weekday: 'long' })} sub={pretty(day, { weekday: day === today ? 'long' : undefined, day: 'numeric', month: 'long' })} hero={<><div className="hero-main"><div className="hero-ring" aria-hidden="true"><Rings size={104} width={11} label="" rings={[{ area: 'ultra', n: total / 100 }]}><span className="display" style={{ fontStretch: `${70 + total * 0.5}%` }}>{total}</span></Rings></div><p className="lead">{day === today ? dailyNote(d) : `You scored ${total} out of 100 on ${pretty(day, { weekday: 'long' })}.`}</p></div>
      <div className="week" role="group" aria-label="Day scores this week">{Array.from({ length: 7 }, (_, i) => addDays(end, i - 6)).map((x) => { const n = dayScore(d, x).total; return <button key={x} aria-pressed={x === day} aria-label={`${pretty(x, { weekday: 'long', day: 'numeric', month: 'long' })}, score ${n}`} onClick={() => setDay(x)}><i style={{ '--h': `${n}%` } as CSSProperties} />{pretty(x, { weekday: 'short' })}</button>; })}</div></>}>
      <div className="row"><button className="icon" aria-label="Previous day" onClick={() => setDay(addDays(day, -1))}><ChevronLeft /></button>{day !== today && <button className="btn quiet" onClick={() => setDay(today)}>Today</button>}<button className="icon" aria-label="Next day" disabled={day >= today} onClick={() => setDay(addDays(day, 1))}><ChevronRight /></button></div>
    </Head>
    <div className="bento">
      {day === today && due.length > 0 && due.every((h) => amount(d, h, day) >= h.target) && <section className="lead-slab t-done c-people" role="status"><Puff /><span className="glyph"><Check size={24} aria-hidden="true" /></span><div className="grow"><h2>You showed up today</h2><p>{due.length === 1 ? 'Your habit is done.' : `All ${due.length} habits are done.`} {best && best.n > 1 ? `${best.name} is now ${best.n} days in a row.` : 'Come back tomorrow to start a streak.'}</p></div></section>}
      <section aria-label="Habits" className="tight t-habits">
        <div>
          <ul className="day">{due.map((h) => { const v = amount(d, h, day), ok = v >= h.target, s = streak(d, h); return <li key={h.id} className={`stroke task c-${h.area}`}><Lane n={v / h.target} />{burst === h.id && ok && <Puff />}
            <Glyph area={h.area} /><div className="grow"><button className="name" aria-label={`Edit ${h.name}`} onClick={() => setEdit(h)}>{h.name}{'\u00a0'}<Pencil size={13} aria-hidden="true" /></button><div className="meta">{h.target > 1 && <span>{v} of {h.target} {h.unit}</span>}{s > 0 && <span className="flame"><Flame size={14} aria-hidden="true" />{s}<span className="wide">-day streak</span></span>}{h.target === 1 && s === 0 && AREAS[h.area].label}</div></div>
            {h.target > 1 && !ok && <div className="step">{v > 0 && <button className="icon" aria-label={`Less ${h.name}`} onClick={() => set(h, v - inc(h))}><Minus size={18} /></button>}<button className="icon" aria-label={`More ${h.name}`} onClick={() => set(h, Math.min(h.target, v + inc(h)))}><Plus size={18} /></button></div>}
            <button className="tick" aria-pressed={ok} aria-label={`${h.name} done`} onClick={() => set(h, ok ? 0 : h.target)}>{ok && <Check />}</button></li>; })}
            {!due.length && <li className="panel">Nothing is scheduled for this day. Add a habit, or enjoy the rest.</li>}</ul>
        </div>
        <button className="btn" style={{ justifySelf: 'start' }} onClick={() => setEdit('new')}><Plus size={18} />Add a habit</button>
      </section>
      <section className="panel t-score"><h2>Day score</h2><Rings label={`Day score ${total} of 100`} rings={parts.map((p) => ({ area: PART_AREA[p.label], n: p.earned / p.of }))}><span className="display" style={{ fontStretch: `${70 + total * 0.5}%` }}>{total}</span></Rings>
        <ul className="legend">{parts.map((p) => <li key={p.label} className={`c-${PART_AREA[p.label]}`}><i /><span className="grow">{p.label}</span><span className="soft">{p.earned} of {p.of}</span></li>)}</ul></section>
      <section className="panel tight t-food c-people"><Rings size={92} width={11} label={`${e.kcal} of ${d.targets.kcal} kcal eaten`} rings={[{ area: 'people', n: e.kcal / d.targets.kcal }]}><Utensils size={22} /></Rings><div><h2>{Math.abs(d.targets.kcal - e.kcal).toLocaleString()} kcal {e.kcal > d.targets.kcal ? 'over' : 'left'}</h2><p className="small soft">{Math.round(e.p)} of {d.targets.p} g protein</p></div><button className="btn" onClick={() => go('food')}>Log food</button></section>
      <section className="lead-slab tight t-train c-body"><Dumbbell size={26} aria-hidden="true" /><div><h2>{trained ? trained.name : routine ? routine.name : 'Rest day'}</h2><p className="small">{trained ? `Done in ${trained.minutes} min` : routine ? `About ${routine.minutes} min` : 'Nothing to do here. Recover.'}</p></div>{!trained && routine && <button className="btn main" onClick={() => go('train')}>Train</button>}</section>
      <section className="panel tight t-month"><div><h2>{best && best.n > 1 ? `${best.n} days in a row` : 'Your last five weeks'}</h2><p className="small soft">{best && best.n > 1 ? `Longest streak right now: ${best.name}` : 'Each square gets stronger as your day score grows.'}</p></div>
        <div className="month" role="img" aria-label={`Day scores for the last five weeks. ${month.filter((x) => x.n >= 70).length} days scored 70 or more.`}>{month.map((x) => <i key={x.day} title={`${pretty(x.day)}: ${x.n}`} className={x.day === day ? 'on' : ''} style={{ '--h': `${x.n}%` } as CSSProperties} />)}</div></section>
      {d.profile!.focus.includes('people') && <section className="slab full tight t-social c-people"><h2>Today’s social step</h2><p>{SOCIAL_STEPS[parse(day).getDate() % SOCIAL_STEPS.length]}</p></section>}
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

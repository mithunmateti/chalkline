import { useEffect, useMemo, useRef, useState } from 'react';
import { ChartColumn, Check, ChevronRight, Coffee, Dumbbell, Flame, Flag, MessagesSquare, Minus, Moon, Plus, Settings, SlidersHorizontal, Sun, Trophy, Utensils } from 'lucide-react';
import { act, useStore } from '../lib/store';
import { key, lastDays, parse, pretty, weekday } from '../lib/dates';
import { amount, dayScore, dueOn, eaten, isDone, streak } from '../lib/score';
import { AREAS, LIBRARY, SOCIAL_STEPS } from '../lib/plan';
import { WHEN, firstDay, rankOf, slotOf, xp } from '../lib/rank';
import { routineFor } from '../lib/workouts';
import type { Area, Habit, When } from '../lib/types';
import { Choice, Days, Field, Glyph, Num, Puff, Ring, Sheet, go, toast } from '../ui/kit';
import { Badge } from '../ui/art';
import { Suggested } from '../ui/Suggested';
import { ARC, comeback, reason } from '../lib/comeback';

const SKY = { morning: Coffee, afternoon: Sun, evening: Moon };
export function Today() {
  const d = useStore((s) => s.data), today = key(), [day, setDay] = useState(today), [edit, setEdit] = useState<Habit | 'new' | null>(null), [plan, setPlan] = useState(false), [burst, setBurst] = useState(''), strip = useRef<HTMLDivElement>(null);
  const due = dueOn(d, day), { total } = dayScore(d, day), e = eaten(d, day), routine = routineFor(weekday(day), d.profile!.trainDays), trained = d.workouts.find((w) => w.date === day);
  const back = useMemo(() => comeback(d), [d]), why = reason(back), inArc = back.days ? ((back.days - 1) % ARC) + 1 : 0;
  const points = useMemo(() => xp(d), [d]), { level, rank } = rankOf(points), first = firstDay(d), week = Math.floor(Math.round((+parse(today) - +parse(first)) / 864e5) / 7) + 1;
  const goal = d.goals.find((g) => !g.doneOn), share = goal ? Math.min(1, Math.max(0, (goal.current - goal.start) / (goal.target - goal.start || 1))) : 0;
  const set = (h: Habit, v: number) => { act.check(h, v, day); setBurst(v >= h.target ? h.id : ''); };
  const inc = (h: Habit) => (h.target >= 20 ? 5 : 1), best = d.habits.filter((h) => !h.archived).map((h) => ({ name: h.name, n: streak(d, h) })).sort((a, b) => b.n - a.n)[0];
  // Opens on this week, and returns to it when the phone is turned or the window changes size.
  useEffect(() => { const el = strip.current!, o = new ResizeObserver(() => { el.scrollLeft = el.scrollWidth; }); o.observe(el); return () => o.disconnect(); }, []);
  const habit = (h: Habit) => { const v = amount(d, h, day), ok = v >= h.target, s = streak(d, h), counting = h.target > 1 && !ok; return <li key={h.id} className={`task c-${h.area} ${ok ? 'ok' : ''}`}>{burst === h.id && ok && <Puff />}
    <button className="tick" aria-pressed={ok} aria-label={`${h.name} done`} onClick={() => set(h, ok ? 0 : h.target)}><i>{ok && <Check size={15} strokeWidth={3} />}</i></button>
    <button className="open" aria-label={`Edit ${h.name}`} onClick={() => setEdit(h)}><span className="grow"><strong>{h.name}</strong><span className="meta">{h.target > 1 ? `${v} of ${h.target} ${h.unit}` : AREAS[h.area].label}{s > 1 && <span className="flame"><Flame size={13} aria-hidden="true" />{s} days</span>}</span></span>{!counting && <><Glyph area={h.area} /><ChevronRight size={18} className="soft" aria-hidden="true" /></>}</button>
    {counting && <div className="step">{v > 0 && <button className="round" aria-label={`Less ${h.name}`} onClick={() => set(h, v - inc(h))}><Minus size={16} /></button>}<button className="round" aria-label={`More ${h.name}`} onClick={() => set(h, Math.min(h.target, v + inc(h)))}><Plus size={16} /></button></div>}</li>; };
  // Training, food and the social step sit in the plan beside the habits, and tick themselves off.
  const extra: Record<When, React.ReactNode[]> = { morning: [], afternoon: [], evening: [] }, link = (id: string, area: string, ok: boolean, title: string, sub: string, I: typeof Sun, to: () => void) => <li key={id} className={`task c-${area} ${ok ? 'ok' : ''}`}><button className="open whole" onClick={to}><span className="tick" aria-hidden="true"><i>{ok && <Check size={15} strokeWidth={3} />}</i></span><span className="grow"><strong>{title}</strong><span className="meta">{sub}</span></span><span className="glyph" aria-hidden="true"><I size={15} /></span><ChevronRight size={18} className="soft" aria-hidden="true" /></button></li>;
  if (routine || trained) extra.afternoon.push(link('train', 'body', !!trained, trained?.name ?? routine!.name, trained ? `Done in ${trained.minutes} min` : `Workout, about ${routine!.minutes} min`, Dumbbell, () => go('train')));
  extra.evening.push(link('food', 'food', new Set(d.meals.filter((m) => m.date === day).map((m) => m.slot)).size >= 3, 'Log your meals', `${e.kcal.toLocaleString()} of ${d.targets.kcal.toLocaleString()} kcal`, Utensils, () => go('food')));
  return <>
    <header className="head"><div className="head-row"><div className="grow"><h1>{day === today ? 'Today’s line' : pretty(day, { weekday: 'long' })}</h1><p>{pretty(day, { weekday: day === today ? 'long' : undefined, day: 'numeric', month: 'long' })}</p></div>
      <div className="tools-row"><button className="round" aria-label="Edit plan" onClick={() => setPlan(true)}><SlidersHorizontal size={18} /></button><button className="round phone" aria-label="Progress" onClick={() => go('progress')}><ChartColumn size={18} /></button><button className="round phone" aria-label="Rank" onClick={() => go('rank')}><Trophy size={18} /></button><button className="round phone" aria-label="Settings" onClick={() => go('setup')}><Settings size={18} /></button></div></div></header>
    <div className="home"><section className="tight side">
      <button className="goal" onClick={() => go('goals')}><span className="coin"><Flag size={13} aria-hidden="true" /></span><strong>{goal ? goal.title : 'Set your first goal'}</strong>{goal && <><span className="count">{goal.current}/{goal.target}</span><span className="soft">{Math.round(share * 100)}%</span></>}</button>
      <div className="row gap"><Ring n={total / 100} label={`Day score ${total} of 100`}><strong>{total}%</strong></Ring><button className="card rank" onClick={() => go('rank')} aria-label={`${rank.name}, level ${level}, ${points} XP. See all ranks`}><span className="thumb gold"><Badge level={level} size={40} /></span><span className="grow"><strong>{rank.name}</strong><span className="meta">{points.toLocaleString()} XP</span></span><span className="pill"><i />Week {week}</span></button></div>
      <section className="card arc" aria-label="Your comeback"><div className="row between"><h2>{why.title}</h2><span className="soft small num">{inArc} of {ARC}</span></div><p className="small soft">{why.text}</p><div className="arcline" aria-hidden="true">{Array.from({ length: ARC }, (_, i) => <i key={i} className={i < inArc ? 'on' : ''} />)}</div></section>
      <div className="week" ref={strip} role="group" aria-label="Pick a day">{lastDays(56).map((x) => { const n = x < first ? 0 : dayScore(d, x).total; return <button key={x} className={x === today ? 'today' : n >= 60 ? 'full' : n > 0 ? 'part' : ''} aria-pressed={x === day} aria-label={`${pretty(x, { weekday: 'long', day: 'numeric', month: 'long' })}, score ${n}`} onClick={() => setDay(x)}><i>{pretty(x, { weekday: 'narrow' })}</i></button>; })}</div>
    </section>
    <section className="stack plan" aria-label="Plan">
      {day === today && due.length > 0 && due.every((h) => isDone(d, h, day)) && <div className="card won" role="status"><Puff /><span className="round"><Check size={20} aria-hidden="true" /></span><div className="grow"><h2>You showed up today</h2><p className="small">{due.length === 1 ? 'Your habit is done.' : `All ${due.length} habits are done.`} {best && best.n > 1 ? `${best.name} is now ${best.n} days in a row.` : 'Come back tomorrow to start a streak.'}</p></div></div>}
      {WHEN.map(([w, label]) => { const I = SKY[w], hs = due.filter((h) => slotOf(h) === w); return (hs.length > 0 || extra[w].length > 0) && <div key={w} className="tight"><h2 className="label"><I size={15} aria-hidden="true" />{label}</h2><ul className="day">{hs.map(habit)}{extra[w]}</ul></div>; })}
      {!due.length && <p className="note">No habits are scheduled for this day. Add one, or enjoy the rest.</p>}
      {day === today && <Suggested />}
      {d.profile!.focus.includes('people') && <div className="tight"><h2 className="label"><MessagesSquare size={15} aria-hidden="true" />Social step</h2><p className="note">{SOCIAL_STEPS[parse(day).getDate() % SOCIAL_STEPS.length]}</p></div>}
      <button className="btn" onClick={() => setEdit('new')}><Plus size={18} />Add a habit</button>
    </section></div>
    {plan && <Sheet title="Edit plan" onClose={() => setPlan(false)}><ul className="rows">{d.habits.filter((h) => !h.archived).map((h) => <li key={h.id}><Glyph area={h.area} /><div className="grow"><strong>{h.name}</strong><p className="small soft">{WHEN.find((w) => w[0] === slotOf(h))![1]}, {h.days.length === 7 ? 'every day' : `${h.days.length} ${h.days.length === 1 ? 'day' : 'days'} a week`}</p></div><button className="btn" aria-label={`Change ${h.name}`} onClick={() => { setPlan(false); setEdit(h); }}>Change</button></li>)}</ul><button className="btn main" onClick={() => { setPlan(false); setEdit('new'); }}><Plus size={18} />Add a habit</button></Sheet>}
    {edit && <HabitSheet habit={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
  </>;
}
function HabitSheet({ habit, onClose }: { habit: Habit | null; onClose: () => void }) {
  const [h, setH] = useState<Habit>(habit ? { ...habit, when: slotOf(habit) } : { id: crypto.randomUUID(), name: '', area: 'body', days: [0, 1, 2, 3, 4, 5, 6], target: 1, unit: '', when: 'morning', created: key() });
  const have = useStore((s) => s.data.habits), up = (p: Partial<Habit>) => setH({ ...h, ...p });
  return <Sheet title={habit ? 'Edit habit' : 'Add a habit'} onClose={onClose}><form className="stack" onSubmit={(e) => { e.preventDefault(); act.saveHabit({ ...h, name: h.name.trim(), target: Math.max(1, h.target) }); toast(habit ? 'Habit saved' : 'Habit added'); onClose(); }}>
    {!habit && <div className="chips">{LIBRARY.filter((s) => !have.some((x) => !x.archived && x.name === s.name)).slice(0, 6).map((s) => <button type="button" className="chip" key={s.name} onClick={() => up({ ...s, days: h.days })}>{s.name}</button>)}</div>}
    <Field label="Name"><input required maxLength={60} pattern=".*\S.*" value={h.name} onChange={(e) => up({ name: e.target.value })} /></Field>
    <div className="cols"><Field label="Daily amount"><Num value={h.target} min={1} max={10000} onChange={(target) => up({ target })} /></Field><Field label="Unit (optional)"><input maxLength={16} placeholder="pages, min" value={h.unit} onChange={(e) => up({ unit: e.target.value })} /></Field><Field label="Remind me at"><input type="time" value={h.remind ?? ''} onChange={(e) => up({ remind: e.target.value || undefined })} /></Field></div>
    <Choice label="Time of day" value={h.when!} onChange={(when) => up({ when })} options={WHEN} />
    <Choice<Area> label="Area" value={h.area} onChange={(area) => up({ area })} options={(Object.keys(AREAS) as Area[]).map((a) => [a, AREAS[a].label])} />
    <Days label="On these days" value={h.days} onChange={(days) => up({ days })} />
    <div className="row wrap"><button className="btn main" disabled={!h.days.length}>{habit ? 'Save habit' : 'Add habit'}</button>{habit && <button type="button" className="btn danger" onClick={() => { act.archiveHabit(h.id); toast('Habit removed', () => act.saveHabit(habit)); onClose(); }}>Remove habit</button>}</div>
    {habit && <p className="small soft">Removing keeps your past check-ins.</p>}
  </form></Sheet>;
}

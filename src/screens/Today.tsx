import { useEffect, useMemo, useRef, useState } from 'react';
import { CalendarCheck, Check, CloudRain, Coffee, Flame, Minus, Moon, Plus, Settings, SlidersHorizontal, Sun } from 'lucide-react';
import { act, useStore } from '../lib/store';
import { key, lastDays, parse, pretty, weekday } from '../lib/dates';
import { amount, canEase, dayScore, dueOn, easiest, eaten, isDone, streak, targetOn } from '../lib/score';
import { AREAS, LIBRARY, SOCIAL_STEPS } from '../lib/plan';
import { WHEN, firstDay, rankOf, slotOf, xp } from '../lib/rank';
import { DUTY, anchorOf, busyOn, clock, slotAt, mins, trainSlot } from '../lib/day';
import { blockNow } from '../lib/screen';
import { sessionFor } from '../lib/body';
import type { Area, Habit, When } from '../lib/types';
import { Choice, Days, Field, Num, Puff, Sheet, go, toast } from '../ui/kit';
import { Suggested } from '../ui/Suggested';
import { RunExtras } from '../ui/Extras';
import { PlanWeek, WeekCard } from '../ui/PlanWeek';
import { ARC, comeback, reason } from '../lib/comeback';

const SKY = { morning: Coffee, afternoon: Sun, evening: Moon };
export function Today() {
  const d = useStore((s) => s.data), today = key(), [day, setDay] = useState(today), [edit, setEdit] = useState<Habit | 'new' | null>(null), [plan, setPlan] = useState(false), [week, setWeek] = useState(false), [burst, setBurst] = useState(''), strip = useRef<HTMLDivElement>(null);
  const due = dueOn(d, day), { total } = dayScore(d, day), e = eaten(d, day), routine = sessionFor(d, weekday(day)), trained = d.workouts.find((w) => w.date === day);
  const rough = !!d.easy[day], left = due.filter((h) => !isDone(d, h, day)).length;
  const ease = () => { act.ease(easiest(d)); toast('Today is down to one thing', () => act.ease(null)); };
  const back = useMemo(() => comeback(d), [d]), why = reason(back), inArc = back.days ? ((back.days - 1) % ARC) + 1 : 0;
  const points = useMemo(() => xp(d), [d]), { level, rank } = rankOf(points), first = firstDay(d);
  const goal = d.goals.find((g) => !g.doneOn), share = goal ? Math.min(1, Math.max(0, (goal.current - goal.start) / (goal.target - goal.start || 1))) : 0;
  const set = (h: Habit, v: number) => { act.check(h, v, day); setBurst(v >= targetOn(h, day) ? h.id : ''); };
  const inc = (h: Habit) => (targetOn(h, day) >= 20 ? 5 : 1), best = d.habits.filter((h) => !h.archived).map((h) => ({ name: h.name, n: streak(d, h) })).sort((a, b) => b.n - a.n)[0];
  // Opens on this week, and returns to it when the phone is turned or the window changes size.
  useEffect(() => { const el = strip.current!, o = new ResizeObserver(() => { el.scrollLeft = el.scrollWidth; }); o.observe(el); return () => o.disconnect(); }, []);
  const habit = (h: Habit) => { const v = amount(d, h, day), t = targetOn(h, day), ok = v >= t, s = streak(d, h), counting = t > 1 && !ok; return <li key={h.id} className={`task c-${h.area} ${ok ? 'ok' : ''}`}>{burst === h.id && ok && <Puff />}
    <button className="tick" aria-pressed={ok} aria-label={`${h.name} done`} onClick={() => set(h, ok ? 0 : t)}><i>{ok && <Check size={16} strokeWidth={3} />}</i></button>
    <button className="open" aria-label={`Edit ${h.name}`} onClick={() => setEdit(h)}><span className="grow"><strong>{h.name}</strong><span className="meta">{t > 1 ? `${v} of ${t} ${h.unit}` : AREAS[h.area].label}{s > 1 && <span className="flame"><Flame size={13} aria-hidden="true" />{s} days</span>}</span></span></button>
    {counting && <div className="step">{v > 0 && <button className="round" aria-label={`Less ${h.name}`} onClick={() => set(h, v - inc(h))}><Minus size={16} /></button>}<button className="round" aria-label={`More ${h.name}`} onClick={() => set(h, Math.min(t, v + inc(h)))}><Plus size={16} /></button></div>}</li>; };
  // Training, food and the social step sit in the plan beside the habits, and tick themselves off.
  const extra: Record<When, React.ReactNode[]> = { morning: [], afternoon: [], evening: [] }, link = (id: string, area: string, ok: boolean, title: string, sub: string, to: () => void) => <li key={id} className={`task c-${area} ${ok ? 'ok' : ''}`}><button className="open whole" onClick={to}><span className="tick" aria-hidden="true"><i>{ok && <Check size={16} strokeWidth={3} />}</i></span><span className="grow"><strong>{title}</strong><span className="meta">{sub}</span></span></button></li>;
  if (trained || (routine && !rough)) extra[trainSlot(d.profile!, weekday(day))].push(link('train', 'body', !!trained, trained?.name ?? routine!.name, trained ? `Done in ${trained.minutes} min` : `Workout, about ${routine!.minutes} min`, () => go('train')));
  if (!rough) extra.evening.push(link('food', 'food', new Set(d.meals.filter((m) => m.date === day).map((m) => m.slot)).size >= 3, 'Log your meals', `${e.kcal.toLocaleString()} of ${d.targets.kcal.toLocaleString()} kcal`, () => go('food')));
  const p = d.profile!, duty = busyOn(p, weekday(day)), dutyAt = duty && slotAt(mins(duty.from)), block = day === today ? blockNow(d) : null;
  return <>
    <header className="head"><div className="head-row"><div className="grow"><h1>{day === today ? 'Today’s line' : pretty(day, { weekday: 'long' })}</h1><p>{pretty(day, { weekday: day === today ? 'long' : undefined, day: 'numeric', month: 'long' })}</p></div>
      <button className="round phone" aria-label="Settings" onClick={() => go('setup')}><Settings size={18} /></button></div></header>
    <div className="home"><section className="stack side">
      <section className="run" aria-label="Your comeback"><div className="count"><strong>{inArc}</strong><span>of {ARC} days{back.days > ARC && `, round ${Math.ceil(back.days / ARC)}`}</span></div><h2>{why.title}</h2><p className="soft">{why.text}</p><div className="arcline" aria-hidden="true">{Array.from({ length: ARC }, (_, i) => <i key={i} className={i < inArc ? 'on' : ''} />)}</div><RunExtras run={back} rough={!!d.easy[today]} /></section>
      <div className="facts"><button onClick={() => go('progress')} aria-label={`Day score ${total} of 100. See progress`}><strong>{total}%</strong><span>{day === today ? 'done today' : 'that day'}</span></button><button onClick={() => go('rank')} aria-label={`${rank.name}, level ${level}, ${points} XP. See all ranks`}><strong style={{ color: rank.color }}>{rank.name}</strong><span>{points.toLocaleString()} XP</span></button><button onClick={() => go('goals')}><strong>{goal ? `${Math.round(share * 100)}%` : 'No goal'}</strong><span>{goal ? goal.title : 'Set your first'}</span></button></div>
      <div className="week" ref={strip} role="group" aria-label="Pick a day">{lastDays(56).map((x) => { const n = x < first ? 0 : dayScore(d, x).total; return <button key={x} className={x === today ? 'today' : ''} aria-pressed={x === day} aria-label={`${pretty(x, { weekday: 'long', day: 'numeric', month: 'long' })}, score ${n}`} onClick={() => setDay(x)}><b><i style={{ height: `${n ? Math.max(8, n) : 0}%` }} /></b><span>{pretty(x, { weekday: 'narrow' })}</span></button>; })}</div>
    </section>
    <section className="stack plan" aria-label="Plan"><div className="row between"><h2>{day === today ? (rough ? 'Just this today' : 'What’s on it') : 'What was on it'}</h2><button className="btn quiet" onClick={() => setPlan(true)}><SlidersHorizontal size={16} />Edit plan</button></div>
      {day === today && rough && <div className="rough"><p>One small thing is enough. Everything else is off today, and your streaks are safe.</p><button className="btn quiet" onClick={() => act.ease(null)}>Bring back the full plan</button></div>}
      {day === today && due.length > 0 && due.every((h) => isDone(d, h, day)) && <div className="card won" role="status"><Puff /><span className="round"><Check size={20} aria-hidden="true" /></span><div className="grow"><h2>You showed up today</h2><p className="small">{due.length === 1 ? 'Your habit is done.' : `All ${due.length} habits are done.`} {best && best.n > 1 ? `${best.name} is now ${best.n} days in a row.` : 'Come back tomorrow to start a streak.'}</p></div></div>}
      {block && <div className="nudge"><p className="grow">{block.lock.name} until {clock(block.lock.to)}</p><button className="btn" onClick={() => go('focus')}>Open Focus</button></div>}
      {day === today && !rough && <WeekCard open={() => setWeek(true)} />}
      {day === today && !rough && left > 1 && canEase(d) && <button className="btn quiet roughbtn" onClick={ease}><CloudRain size={18} aria-hidden="true" />Rough day? Keep just one thing</button>}
      {WHEN.map(([w, label]) => { const I = SKY[w], all = due.filter((h) => slotOf(h, p) === w), here = w === dutyAt, first = here ? all.filter((h) => anchorOf(h) === 'before') : [], hs = all.filter((h) => !first.includes(h)); return (all.length > 0 || extra[w].length > 0 || here) && <div key={w} className="hang"><h2><span className="knot"><I size={14} aria-hidden="true" /></span>{label}</h2><ul className="day">{first.map(habit)}{here && <li className="duty">{DUTY[p.life!]}, {clock(duty!.from)} to {clock(duty!.to)}</li>}{hs.map(habit)}{extra[w]}</ul></div>; })}
      {!due.length && <p className="note">No habits are scheduled for this day. Add one, or enjoy the rest.</p>}
      {day === today && !rough && <Suggested />}
      {!rough && d.profile!.focus.includes('people') && <div className="tight"><h2>Social step</h2><p className="soft">{SOCIAL_STEPS[parse(day).getDate() % SOCIAL_STEPS.length]}</p></div>}
      <button className="btn" onClick={() => setEdit('new')}><Plus size={18} />Add a habit</button>
    </section></div>
    {plan && <Sheet title="Edit plan" onClose={() => setPlan(false)}><ul className="rows">{d.habits.filter((h) => !h.archived).map((h) => <li key={h.id}><div className="grow"><strong>{h.name}</strong><p className="small soft">{WHEN.find((w) => w[0] === slotOf(h, p))![1]}, {h.days.length === 7 ? 'every day' : `${h.days.length} ${h.days.length === 1 ? 'day' : 'days'} a week`}</p></div><button className="btn" aria-label={`Change ${h.name}`} onClick={() => { setPlan(false); setEdit(h); }}>Change</button></li>)}</ul><div className="row wrap"><button className="btn main" onClick={() => { setPlan(false); setEdit('new'); }}><Plus size={18} />Add a habit</button><button className="btn" onClick={() => { setPlan(false); setWeek(true); }}><CalendarCheck size={18} />Plan my week</button></div></Sheet>}
    {week && <PlanWeek onClose={() => setWeek(false)} />}
    {edit && <HabitSheet habit={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
  </>;
}
function HabitSheet({ habit, onClose }: { habit: Habit | null; onClose: () => void }) {
  const p = useStore((s) => s.data.profile), [h, setH] = useState<Habit>(habit ? { ...habit, when: slotOf(habit, p) } : { id: crypto.randomUUID(), name: '', area: 'body', days: [0, 1, 2, 3, 4, 5, 6], target: 1, unit: '', when: 'morning', created: key() });
  const have = useStore((s) => s.data.habits), up = (p: Partial<Habit>) => setH({ ...h, ...p });
  return <Sheet title={habit ? 'Edit habit' : 'Add a habit'} onClose={onClose}><form className="stack" onSubmit={(e) => { e.preventDefault(); const name = h.name.trim();
    // Left alone, the time keeps following school or work hours. A new name keeps the place it had.
    act.saveHabit({ ...h, name, when: habit && !h.fixed && name === habit.name ? habit.when : h.when, target: Math.max(1, h.target) }); toast(habit ? 'Habit saved' : 'Habit added'); onClose(); }}>
    {!habit && <div className="chips">{LIBRARY.filter((s) => !have.some((x) => !x.archived && x.name === s.name)).slice(0, 6).map((s) => <button type="button" className="chip" key={s.name} onClick={() => up({ ...s, days: h.days, fixed: undefined })}>{s.name}</button>)}</div>}
    <Field label="Name"><input required maxLength={60} pattern=".*\S.*" value={h.name} onChange={(e) => up({ name: e.target.value })} /></Field>
    <div className="cols"><Field label="Daily amount"><Num value={h.target} min={1} max={10000} onChange={(target) => up({ target })} /></Field><Field label="Unit (optional)"><input maxLength={16} placeholder="pages, min" value={h.unit} onChange={(e) => up({ unit: e.target.value })} /></Field><Field label="Remind me at"><input type="time" value={h.remind ?? ''} onChange={(e) => up({ remind: e.target.value || undefined })} /></Field></div>
    <Choice label="Time of day" value={h.when!} onChange={(when) => up({ when, fixed: true })} options={WHEN} />
    <Choice<Area> label="Area" value={h.area} onChange={(area) => up({ area })} options={(Object.keys(AREAS) as Area[]).map((a) => [a, AREAS[a].label])} />
    <Days label="On these days" value={h.days} onChange={(days) => up({ days })} />
    <div className="row wrap"><button className="btn main" disabled={!h.days.length}>{habit ? 'Save habit' : 'Add habit'}</button>{habit && <button type="button" className="btn danger" onClick={() => { act.archiveHabit(h.id); toast('Habit removed', () => act.saveHabit(habit)); onClose(); }}>Remove habit</button>}</div>
    {habit && <p className="small soft">Removing keeps your past check-ins.</p>}
  </form></Sheet>;
}

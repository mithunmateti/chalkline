import { useState } from 'react';
import { CalendarCheck, CalendarPlus } from 'lucide-react';
import { act, retarget, useStore } from '../lib/store';
import { aiReady } from '../lib/coach';
import { toHabit } from '../lib/plan';
import { key } from '../lib/dates';
import { type Change, type Week, aiWeek, applyWeek, deviceWeek, weekDue } from '../lib/week';
import { Sheet, go, toast } from './kit';

const planned = (day = key()) => act.set((d) => ({ profile: { ...d.profile!, planned: day } }));
/** Shows up on Today once a week. */
export function WeekCard({ open }: { open: () => void }) {
  const d = useStore((s) => s.data);
  if (!weekDue(d)) return null;
  return <div className="panel tight"><h2 className="label"><CalendarCheck size={15} aria-hidden="true" />Time to plan your week</h2><p className="soft">See what to ease, raise or swap, going by your last two weeks.</p><div className="row wrap"><button className="btn main" onClick={open}>Plan my week</button><button className="btn quiet" onClick={() => { const was = d.profile!.planned; planned(); toast('Asking again in a week', () => act.set((x) => ({ profile: { ...x.profile!, planned: was } }))); }}>Not this week</button></div></div>;
}
export function PlanWeek({ onClose }: { onClose: () => void }) {
  const d = useStore((s) => s.data), ai = useStore((s) => s.ai), [week, setWeek] = useState<Week | null>(null), [off, setOff] = useState<Set<number>>(new Set()), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const google = ai.provider === 'gemini', young = google && d.profile!.age < 18, ready = aiReady(ai) && !young;
  const show = (w: Week) => { setWeek(w); setOff(new Set()); setErr(''); };
  const ask = async () => { setBusy(true); setErr(''); try { show(await aiWeek(d, ai)); } catch (e) { setErr((e as Error).message); } setBusy(false); };
  const habit = (id: string) => d.habits.find((h) => h.id === id)!, amount = (n: number, unit: string) => `${n} ${unit}`.trim();
  const title = (c: Change) => (c.kind === 'add' ? `Add “${c.seed.name}”${c.seed.target > 1 ? `, ${amount(c.seed.target, c.seed.unit)}` : ''}` : c.kind === 'remove' ? `Remove “${habit(c.id).name}”` : `${habit(c.id).name}: ${habit(c.id).target} to ${amount(c.to, habit(c.id).unit)}`);
  const use = () => {
    const picked = week!.changes.filter((_, i) => !off.has(i)), old = d.habits, was = d.profile!.planned, easy = d.easy;
    act.set((x) => { const habits = applyWeek(x, picked, toHabit, retarget), day = key(), fresh = habits.slice(x.habits.length).map((h) => h.id); return { habits, profile: { ...x.profile!, planned: day }, ...(x.easy[day] ? { easy: { ...x.easy, [day]: [...x.easy[day], ...fresh] } } : {}) }; });
    toast(picked.length === 1 ? 'One change made to your plan' : `${picked.length} changes made to your plan`, () => act.set((x) => ({ habits: old, easy, profile: { ...x.profile!, planned: was } }))); onClose();
  };
  return <Sheet title="Plan your week" onClose={onClose}>{!week ? <>
      {ready ? <p className="soft">Coach suggests a few changes, and you choose which to keep. {google ? 'It uses Google’s AI, which is' : 'The AI you connected is'} sent your habits and how often you did them, your goals’ titles, what you want to work on, training days, workout and focus totals, suggestions you turned down, whether you’re an adult, and what fills your days, including work hours and type. Your name, height, weight, food, rough days and note aren’t sent, unless you typed them into a habit or goal.{google && ' On the free plan, Google may keep it to improve its products.'}</p>
        : <p className="soft">Suggestions come from your own log, on this device. {young ? 'Google’s AI is for people over 18, so Coach can’t write this one for you.' : 'For a plan written for you, connect Coach with a free key from Google.'}</p>}
      {err && <p className="note err" role="alert">{err}</p>}
      <div className="row wrap">{ready && <button className="btn main" disabled={busy} onClick={ask}><CalendarPlus size={18} />{busy ? 'Planning…' : 'Plan with Coach'}</button>}<button className={`btn ${ready ? '' : 'main'}`} disabled={busy} onClick={() => show(deviceWeek(d))}>Plan on this device</button>{!ready && !young && <button className="btn" onClick={() => { onClose(); go('setup'); }}>Connect Coach</button>}</div></>
    : <>{week.note && <p>{week.note}</p>}{week.changes.length ? <><ul className="rows picks">{week.changes.map((c, i) => <li key={i}><label><input type="checkbox" checked={!off.has(i)} onChange={() => setOff((o) => { const n = new Set(o); if (!n.delete(i)) n.add(i); return n; })} /><span className="grow"><strong>{title(c)}</strong><span className="small soft">{c.why}</span></span></label></li>)}</ul>
      <div className="row wrap"><button className="btn main" disabled={off.size === week.changes.length} onClick={use}>Use these changes</button><button className="btn" onClick={() => { planned(); toast('Plan kept as it is'); onClose(); }}>Keep my plan</button></div><p className="small soft">Past days and streaks stay as they were.</p></>
      : <><p>Your plan fits for now, so there’s nothing to change.</p><button className="btn main" style={{ justifySelf: 'start' }} onClick={() => { planned(); onClose(); }}>Keep my plan</button></>}</>}</Sheet>;
}

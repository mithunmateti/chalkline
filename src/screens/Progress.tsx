import { type CSSProperties, useState } from 'react';
import { act, useStore } from '../lib/store';
import { key, lastDays, pretty } from '../lib/dates';
import { consistency, dayScore, isDone, isDue, streak } from '../lib/score';
import { firstDay } from '../lib/rank';
import { Field, Head, Line, Num, toast } from '../ui/kit';

const LB = 2.20462;
export function Progress() {
  const d = useStore((s) => s.data), imp = d.profile!.units === 'imperial', shown = (kg: number) => Math.round((imp ? kg * LB : kg) * 10) / 10, [w, setW] = useState(shown(d.profile!.weightKg));
  const first = [...d.habits.map((h) => h.created), key()].sort()[0], days = lastDays(28).filter((x) => x >= first), hs = d.habits.filter((h) => !h.archived);
  const scores = days.map((x) => ({ x: pretty(x, { day: 'numeric', month: 'short' }), y: dayScore(d, x).total })), avg = Math.round(scores.reduce((a, s) => a + s.y, 0) / scores.length);
  const start = firstDay(d), month = lastDays(35).map((x) => ({ x, n: x < start ? 0 : dayScore(d, x).total }));
  return <><Head title="Progress" sub={`Your average day scores ${avg}.`} /><div className="split"><section className="stack"><div className="panel tight"><h2>Day score, last four weeks</h2><Line label="Day score" unit="" points={scores} /></div>
    <div className="panel tight" style={{ gap: 18 }}><h2>Habits, last 14 days</h2>{hs.map((h) => { const c = consistency(d, h), s = streak(d, h); return <div key={h.id} className={`tight c-${h.area}`} style={{ gap: 6 }}><div className="row between"><strong>{h.name}</strong><span className="small soft num">{c === null ? 'New' : `${Math.round(c * 100)}%`}{s > 1 && `, ${s} in a row`}</span></div><div className="heat" role="img" aria-label={`${h.name}: ${lastDays(14).filter((x) => isDone(d, h, x) && isDue(d, h, x)).length} days done in the last 14`}>{lastDays(14).map((x) => <i key={x} title={pretty(x)} className={!isDue(d, h, x) ? 'off' : isDone(d, h, x) ? 'on' : ''} />)}</div></div>; })}{!hs.length && <p className="soft">Add a habit to see it here.</p>}</div></section>
    <aside className="stack"><section className="panel tight"><h2>Last five weeks</h2><div className="month" role="img" aria-label={`Day scores for the last five weeks. ${month.filter((m) => m.n >= 70).length} days scored 70 or more.`}>{month.map((m) => <i key={m.x} title={`${pretty(m.x)}: ${m.n}`} style={{ '--h': `${m.n}%` } as CSSProperties} />)}</div></section><section className="panel tight"><h2>Weight</h2><Line label="Weight" unit={imp ? 'lb' : 'kg'} points={d.weights.slice(-30).map((x) => ({ x: pretty(x.date, { day: 'numeric', month: 'short' }), y: shown(x.kg) }))} /><form className="row" style={{ alignItems: 'end' }} onSubmit={(e) => { e.preventDefault(); act.weigh(imp ? w / LB : w); toast('Weight saved'); }}><div className="grow"><Field label={`Today (${imp ? 'lb' : 'kg'})`}><Num value={w} min={imp ? 55 : 25} max={imp ? 880 : 400} step={0.1} onChange={setW} /></Field></div><button className="btn">Save</button></form></section>
    <ul className="rows panel">{([['Workouts', d.workouts.length], ['Focused hours', Math.round(d.focus.reduce((a, f) => a + f.minutes, 0) / 6) / 10], ['Goals finished', d.goals.filter((g) => g.doneOn).length], ['Posture checks', d.posture.length]] as const).map(([l, v]) => <li key={l}><span className="grow">{l}</span><strong className="num">{v}</strong></li>)}</ul></aside></div></>;
}

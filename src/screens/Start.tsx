import { useState } from 'react';
import { act } from '../lib/store';
import { AREAS, type Seed, targetsFor } from '../lib/plan';
import { LIFE, startPlan } from '../lib/suggest';
import type { Area, Profile } from '../lib/types';
import { Field, Glyph } from '../ui/kit';
import { BodyFields } from '../ui/ProfileFields';
import { HoursFields, WorkFields } from '../ui/Suggested';
import { Badge } from '../ui/art';
import { AboutFields } from '../ui/AboutFields';
import { GuardianTerms } from './Guardian';
import { usual } from '../lib/day';
import { MIN_AGE } from '../lib/age';
import { key } from '../lib/dates';
import { Connect } from '../ui/SyncPanel';

export function Start() {
  const [at, setAt] = useState(0), [years, setYears] = useState(''), [ok, setOk] = useState(false), [p, setP] = useState<Profile>({ name: '', age: 21, sex: 'unspecified', heightCm: 175, weightKg: 72, activity: 1, aim: 'maintain', focus: ['body'], trainDays: [1, 3, 5], units: navigator.language === 'en-US' ? 'imperial' : 'metric' }), [seeds, setSeeds] = useState<Seed[]>([]), [off, setOff] = useState<string[]>([]), [linking, setLinking] = useState(false);
  const up = (x: Partial<Profile>) => setP({ ...p, ...x }), t = targetsFor(p), minor = p.age < 18, young = years !== '' && Number(years) < MIN_AGE;
  // Under 18, a guardian page comes right after the age question.
  const PAGES = ['hello', 'about', ...(minor ? ['guardian'] : []), 'life', 'areas', 'numbers', 'plan'], step = PAGES[at], move = (n: number) => { setAt(n); scrollTo(0, 0); };
  if (linking) return <Link back={() => setLinking(false)} />;
  return <main className={`start ${step === 'hello' ? 'first' : ''}`}><form className="stack" onSubmit={(e) => { e.preventDefault(); if (step === 'areas') { setSeeds(startPlan(p)); setOff([]); } if (step !== 'plan') move(at + 1); else act.start({ ...p, name: p.name.trim(), pronouns: p.pronouns?.trim() || undefined, guardian: minor && ok ? key() : undefined }, seeds.filter((s) => !off.includes(s.name))); }}>
    {step === 'hello' && <><div className="crest"><Badge level={7} size={190} /></div><h1>Snap your days <span>into line</span></h1><p className="lead">Chalkline puts habits, training, food, focus and posture into one daily plan. It’s free, there’s no account, and your log stays on this device.</p><Field label="What should we call you?"><input required pattern=".*\S.*" maxLength={40} autoComplete="given-name" value={p.name} onChange={(e) => up({ name: e.target.value })} /></Field></>}
    {step === 'about' && <><h1>About you</h1><Field label="How old are you?"><input required type="number" inputMode="numeric" min={1} max={100} value={years} onChange={(e) => { setYears(e.target.value); setOk(false); if (e.target.value) up({ age: Number(e.target.value) }); }} /></Field>{young ? <p className="note" role="alert">Chalkline is for people aged {MIN_AGE} and over, so you can’t set it up yet. Nothing you typed was saved.</p> : <AboutFields p={p} up={up} />}</>}
    {step === 'guardian' && <GuardianTerms name={p.name.trim()} ok={ok} setOk={setOk} />}
    {step === 'life' && <><h1>What fills most of your days?</h1><p>Your plan and suggestions are picked to fit. You can change this later.</p><div className="tight">{LIFE.map(([v, l, hint]) => <button type="button" key={v} className="pick" aria-pressed={p.life === v} onClick={() => up({ life: v, busy: usual(v, p.hours) })}><span><strong>{l}</strong><br /><span className="small">{hint}</span></span></button>)}</div>{p.life === 'work' && <WorkFields p={p} up={up} />}<HoursFields p={p} up={up} /></>}
    {step === 'areas' && <><h1>What do you want to work on?</h1><p>Pick up to three. Fewer is easier to keep.</p><div className="tight">{(Object.keys(AREAS) as Area[]).map((a) => { const on = p.focus.includes(a); return <button type="button" key={a} className="pick" aria-pressed={on} disabled={!on && p.focus.length >= 3} onClick={() => up({ focus: on ? p.focus.filter((x) => x !== a) : [...p.focus, a] })}><Glyph area={a} /><span><strong>{AREAS[a].label}</strong><br /><span className="small">{AREAS[a].hint}</span></span></button>; })}</div></>}
    {step === 'numbers' && <><h1>A few numbers</h1><p>These set your food targets and training days. You can change them later.</p><BodyFields p={p} up={up} age={false} /></>}
    {step === 'plan' && <><h1>Your plan, {p.name.trim()}</h1><div><h2 className="label">Picked for you</h2><ul className="day" style={{ marginTop: 12 }}>{seeds.map((s) => <li key={s.name} className="task"><label className="row grow" style={{ minHeight: 44 }}><input type="checkbox" checked={!off.includes(s.name)} onChange={() => setOff(off.includes(s.name) ? off.filter((x) => x !== s.name) : [...off, s.name])} style={{ width: 22, height: 22 }} /><span className="grow">{s.name}</span><span className="num small soft">{[s.target > 1 && `${s.target} ${s.unit}`, s.days && s.days.length < 7 && `${s.days.length} days a week`].filter(Boolean).join(', ')}</span></label></li>)}</ul></div><p>Food: about <strong className="num">{t.kcal} kcal</strong> and <strong className="num">{t.p} g</strong> of protein.<br />Training: {p.trainDays.length ? `${p.trainDays.length} ${p.trainDays.length === 1 ? 'day' : 'days'} a week.` : 'none scheduled.'}</p></>}
    <div className="row">{at > 0 && <button type="button" className="btn" onClick={() => move(at - 1)}>Back</button>}<button className="btn main" disabled={(step === 'about' && (!years || young)) || (step === 'guardian' && !ok) || (step === 'life' && (!p.life || (p.life === 'work' && !(p.hours && p.load)))) || (step === 'areas' && !p.focus.length)}>{({ hello: 'Get started', guardian: 'Give permission', numbers: 'See my plan', plan: 'Start today' } as Record<string, string>)[step] ?? 'Next'}</button></div>
    {step === 'hello' && <button type="button" className="btn quiet" style={{ justifySelf: 'start' }} onClick={() => setLinking(true)}>I already use Chalkline on another device</button>}
    {step === 'hello' && <section className="reasons" aria-label="Why come back"><h2>Fell off? This is your comeback.</h2><ul><li><strong>A run that forgives you</strong><span>Show up for 30 days. Miss one and you’re still in.</span></li><li><strong>A button for rough days</strong><span>Cut today to one small thing and keep your streaks.</span></li><li><strong>A plan that fits your real days</strong><span>Set your own school, class or work hours.</span></li><li><strong>Coaching you can use today</strong><span>Workouts, meals, posture and speaking practice.</span></li></ul></section>}
  </form></main>;
}
function Link({ back }: { back: () => void }) {
  return <main className="start"><div className="stack"><h1>Bring your log here</h1><p>On your other device, open Settings, turn on sync and choose “Add another device”. Then paste the same token here.</p><Connect fresh /><button type="button" className="btn" style={{ justifySelf: 'start' }} onClick={back}>Back</button></div></main>;
}

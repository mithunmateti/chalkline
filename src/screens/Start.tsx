import { useState } from 'react';
import { act } from '../lib/store';
import { AREAS, type Seed, targetsFor } from '../lib/plan';
import { LIFE, startPlan } from '../lib/suggest';
import type { Area, Profile } from '../lib/types';
import { Field, Glyph } from '../ui/kit';
import { BodyFields } from '../ui/ProfileFields';
import { WorkFields } from '../ui/Suggested';
import { Badge } from '../ui/art';
import { Connect } from '../ui/SyncPanel';

export function Start() {
  const [step, setStep] = useState(0), [p, setP] = useState<Profile>({ name: '', age: 21, sex: 'unspecified', heightCm: 175, weightKg: 72, activity: 1, aim: 'maintain', focus: ['body'], trainDays: [1, 3, 5], units: navigator.language === 'en-US' ? 'imperial' : 'metric' }), [seeds, setSeeds] = useState<Seed[]>([]), [off, setOff] = useState<string[]>([]), [linking, setLinking] = useState(false);
  const up = (x: Partial<Profile>) => setP({ ...p, ...x }), t = targetsFor(p);
  if (linking) return <Link back={() => setLinking(false)} />;
  return <main className={`start ${step === 0 ? 'first' : ''}`}><form className="stack" onSubmit={(e) => { e.preventDefault(); if (step === 2) { setSeeds(startPlan(p)); setOff([]); } if (step < 4) { setStep(step + 1); scrollTo(0, 0); } else act.start({ ...p, name: p.name.trim() }, seeds.filter((s) => !off.includes(s.name))); }}>
    {step === 0 && <><div className="crest"><Badge level={7} size={190} glow /></div><h1>Snap your days <span>into line.</span></h1><p className="lead">Chalkline puts habits, training, food, focus and posture into one daily plan. It’s free, there’s no account, and your log stays on this device.</p><Field label="What should we call you?"><input required pattern=".*\S.*" maxLength={40} autoComplete="given-name" value={p.name} onChange={(e) => up({ name: e.target.value })} /></Field></>}
    {step === 1 && <><h1>What fills most of your days?</h1><p>Your plan and suggestions are picked to fit. You can change this later.</p><div className="tight">{LIFE.map(([v, l, hint]) => <button type="button" key={v} className="pick" aria-pressed={p.life === v} onClick={() => up({ life: v, ...(v === 'school' && p.age === 21 ? { age: 15 } : v !== 'school' && p.life === 'school' && p.age === 15 ? { age: 21 } : {}) })}><span><strong>{l}</strong><br /><span className="small">{hint}</span></span></button>)}</div>{p.life === 'work' && <WorkFields p={p} up={up} />}</>}
    {step === 2 && <><h1>What do you want to work on?</h1><p>Pick up to three. Fewer is easier to keep.</p><div className="tight">{(Object.keys(AREAS) as Area[]).map((a) => { const on = p.focus.includes(a); return <button type="button" key={a} className="pick" aria-pressed={on} disabled={!on && p.focus.length >= 3} onClick={() => up({ focus: on ? p.focus.filter((x) => x !== a) : [...p.focus, a] })}><Glyph area={a} /><span><strong>{AREAS[a].label}</strong><br /><span className="small">{AREAS[a].hint}</span></span></button>; })}</div></>}
    {step === 3 && <><h1>A few numbers</h1><p>These set your food targets and training days. You can change them later.</p><BodyFields p={p} up={up} /></>}
    {step === 4 && <><h1>Your plan, {p.name.trim()}</h1><div><h2 className="label">Picked for you</h2><ul className="day" style={{ marginTop: 12 }}>{seeds.map((s) => <li key={s.name} className="task"><label className="row grow" style={{ minHeight: 44 }}><input type="checkbox" checked={!off.includes(s.name)} onChange={() => setOff(off.includes(s.name) ? off.filter((x) => x !== s.name) : [...off, s.name])} style={{ width: 22, height: 22 }} /><span className="grow">{s.name}</span><span className="num small soft">{[s.target > 1 && `${s.target} ${s.unit}`, s.days && s.days.length < 7 && `${s.days.length} days a week`].filter(Boolean).join(', ')}</span></label></li>)}</ul></div><p>Food: about <strong className="num">{t.kcal} kcal</strong> and <strong className="num">{t.p} g</strong> of protein.<br />Training: {p.trainDays.length ? `${p.trainDays.length} ${p.trainDays.length === 1 ? 'day' : 'days'} a week.` : 'none scheduled.'}</p></>}
    <div className="row">{step > 0 && <button type="button" className="btn" onClick={() => setStep(step - 1)}>Back</button>}<button className="btn main" disabled={(step === 1 && (!p.life || (p.life === 'work' && !(p.hours && p.load)))) || (step === 2 && !p.focus.length)}>{['Get started', 'Next', 'Next', 'See my plan', 'Start today'][step]}</button></div>
    {step === 0 && <button type="button" className="btn quiet" style={{ justifySelf: 'start' }} onClick={() => setLinking(true)}>I already use Chalkline on another device</button>}
  </form></main>;
}
function Link({ back }: { back: () => void }) {
  return <main className="start"><div className="stack"><h1>Bring your log here</h1><p>On your other device, open Settings, turn on sync and choose “Add another device”. Then paste the same token here.</p><Connect fresh /><button type="button" className="btn" style={{ justifySelf: 'start' }} onClick={back}>Back</button></div></main>;
}

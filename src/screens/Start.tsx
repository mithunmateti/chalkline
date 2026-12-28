import { type CSSProperties, useState } from 'react';
import { act } from '../lib/store';
import { AREAS, type Seed, suggest, targetsFor } from '../lib/plan';
import type { Area, Profile } from '../lib/types';
import { Field, Fit, Lane } from '../ui/kit';
import { BodyFields } from '../ui/ProfileFields';
import { Connect } from '../ui/SyncPanel';

export function Start() {
  const [step, setStep] = useState(0), [p, setP] = useState<Profile>({ name: '', age: 21, sex: 'unspecified', heightCm: 175, weightKg: 72, activity: 1, aim: 'maintain', focus: ['body'], trainDays: [1, 3, 5], units: navigator.language === 'en-US' ? 'imperial' : 'metric' }), [seeds, setSeeds] = useState<Seed[]>([]), [off, setOff] = useState<string[]>([]), [linking, setLinking] = useState(false);
  const up = (x: Partial<Profile>) => setP({ ...p, ...x }), t = targetsFor(p);
  if (linking) return <Link back={() => setLinking(false)} />;
  return <main className={`start ${step === 0 ? 'first c-ultra' : 'c-ultra'}`}><form className="stack" onSubmit={(e) => { e.preventDefault(); if (step === 1) { setSeeds(suggest(p.focus)); setOff([]); } if (step < 3) { setStep(step + 1); scrollTo(0, 0); } else act.start({ ...p, name: p.name.trim() }, seeds.filter((s) => !off.includes(s.name))); }}>
    {step === 0 && <><h1><Fit max={260}>Chalkline</Fit></h1><div className="snap" aria-hidden="true">{(['body', 'people', 'looks', 'work', 'mind'] as const).map((a, i) => <i key={a} className={`c-${a}`} style={{ '--w': `${[72, 94, 58, 100, 81][i]}%`, '--d': `${i * 90}ms` } as CSSProperties} />)}</div><p className="lead">Snap your days into line. Habits, training, food, focus and posture in one place. It’s free, there’s no account, and your log stays on this device.</p><Field label="What should we call you?"><input required pattern=".*\S.*" maxLength={40} autoComplete="given-name" value={p.name} onChange={(e) => up({ name: e.target.value })} /></Field></>}
    {step === 1 && <><h1>What do you want to work on?</h1><p>Pick up to three. Fewer is easier to keep.</p><div className="tight">{(Object.keys(AREAS) as Area[]).map((a) => { const on = p.focus.includes(a); return <button type="button" key={a} className={`pick c-${a}`} aria-pressed={on} disabled={!on && p.focus.length >= 3} onClick={() => up({ focus: on ? p.focus.filter((x) => x !== a) : [...p.focus, a] })}><span><strong>{AREAS[a].label}</strong><br /><span className="small">{AREAS[a].hint}</span></span></button>; })}</div></>}
    {step === 2 && <><h1>A few numbers</h1><p>These set your food targets and training days. You can change them later.</p><BodyFields p={p} up={up} /></>}
    {step === 3 && <><h1>Your plan, {p.name.trim()}</h1><div><h2>Every day</h2><ul className="day" style={{ marginTop: 12 }}>{seeds.map((s) => <li key={s.name} className={`stroke meter c-${s.area}`}><Lane n={off.includes(s.name) ? 0 : 1} /><label className="row grow" style={{ minHeight: 56 }}><input type="checkbox" checked={!off.includes(s.name)} onChange={() => setOff(off.includes(s.name) ? off.filter((x) => x !== s.name) : [...off, s.name])} style={{ width: 24, height: 24, accentColor: 'var(--ink)' }} /><span className="grow">{s.name}</span>{s.target > 1 && <span className="num">{s.target} {s.unit}</span>}</label></li>)}</ul></div><p>Food: about <strong className="num">{t.kcal} kcal</strong> and <strong className="num">{t.p} g</strong> of protein.<br />Training: {p.trainDays.length ? `${p.trainDays.length} ${p.trainDays.length === 1 ? 'day' : 'days'} a week.` : 'none scheduled.'}</p></>}
    <div className="row">{step > 0 && <button type="button" className="btn" onClick={() => setStep(step - 1)}>Back</button>}<button className="btn main" disabled={step === 1 && !p.focus.length}>{['Get started', 'Next', 'See my plan', 'Start today'][step]}</button></div>
    {step === 0 && <button type="button" className="btn quiet" style={{ justifySelf: 'start' }} onClick={() => setLinking(true)}>I already use Chalkline on another device</button>}
  </form></main>;
}
function Link({ back }: { back: () => void }) {
  return <main className="start c-ultra"><div className="stack"><h1>Bring your log here</h1><p>On your other device, open Settings, turn on sync and choose “Add another device”. Then paste the same token here.</p><Connect fresh /><button type="button" className="btn" style={{ justifySelf: 'start' }} onClick={back}>Back</button></div></main>;
}

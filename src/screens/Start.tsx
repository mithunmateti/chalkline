import { useState } from 'react';
import { act, useStore } from '../lib/store';
import { AREAS, type Seed, suggest, targetsFor } from '../lib/plan';
import type { Area, Profile } from '../lib/types';
import { Bob, Field } from '../ui/kit';
import { BodyFields } from '../ui/ProfileFields';
import { link } from '../lib/social';

export function Start() {
  const [step, setStep] = useState(0), [p, setP] = useState<Profile>({ name: '', age: 21, sex: 'unspecified', heightCm: 175, weightKg: 72, activity: 1, aim: 'maintain', focus: ['body'], trainDays: [1, 3, 5], units: navigator.language === 'en-US' ? 'imperial' : 'metric' }), [seeds, setSeeds] = useState<Seed[]>([]), [off, setOff] = useState<string[]>([]), [linking, setLinking] = useState(false);
  const up = (x: Partial<Profile>) => setP({ ...p, ...x }), t = targetsFor(p);
  if (linking) return <Link back={() => setLinking(false)} />;
  return <main className="start" style={{ position: 'relative' }}><form className="stack" onSubmit={(e) => { e.preventDefault(); if (step === 1) { setSeeds(suggest(p.focus)); setOff([]); } if (step < 3) { setStep(step + 1); scrollTo(0, 0); } else act.start({ ...p, name: p.name.trim() }, seeds.filter((s) => !off.includes(s.name))); }}>
    {step === 0 && <><div style={{ position: 'relative', height: 110 }} aria-hidden="true"><div className="string" style={{ height: 70 }}><Bob /></div></div><h1 style={{ fontSize: 36 }}>Chalkline keeps your days straight</h1><p>Habits, training, food, focus and posture in one place. It’s free, there’s no account, and your log stays on this device.</p><Field label="What should we call you?"><input required pattern=".*\S.*" maxLength={40} autoComplete="given-name" value={p.name} onChange={(e) => up({ name: e.target.value })} /></Field></>}
    {step === 1 && <><h1>What do you want to work on?</h1><p>Pick up to three. Fewer is easier to keep.</p><div className="tight">{(Object.keys(AREAS) as Area[]).map((a) => { const on = p.focus.includes(a); return <button type="button" key={a} className="pick" aria-pressed={on} disabled={!on && p.focus.length >= 3} onClick={() => up({ focus: on ? p.focus.filter((x) => x !== a) : [...p.focus, a] })}><span><strong>{AREAS[a].label}</strong><br /><span className="soft small">{AREAS[a].hint}</span></span></button>; })}</div></>}
    {step === 2 && <><h1>A few numbers</h1><p>These set your food targets and training days. You can change them later.</p><BodyFields p={p} up={up} /></>}
    {step === 3 && <><h1>Your plan, {p.name.trim()}</h1><div><h2>Every day</h2><ul className="rows">{seeds.map((s) => <li key={s.name}><label className="row grow" style={{ minHeight: 32 }}><input type="checkbox" checked={!off.includes(s.name)} onChange={() => setOff(off.includes(s.name) ? off.filter((x) => x !== s.name) : [...off, s.name])} style={{ width: 22, height: 22, accentColor: 'var(--chalk)' }} /><span className="grow">{s.name}</span>{s.target > 1 && <span className="soft num">{s.target} {s.unit}</span>}</label></li>)}</ul></div><p>Food: about <strong className="num">{t.kcal} kcal</strong> and <strong className="num">{t.p} g</strong> of protein.<br />Training: {p.trainDays.length ? `${p.trainDays.length} ${p.trainDays.length === 1 ? 'day' : 'days'} a week.` : 'none scheduled.'}</p></>}
    <div className="row">{step > 0 && <button type="button" className="btn" onClick={() => setStep(step - 1)}>Back</button>}<button className="btn main" disabled={step === 1 && !p.focus.length}>{['Get started', 'Next', 'See my plan', 'Start today'][step]}</button></div>
    {step === 0 && <button type="button" className="btn quiet" style={{ justifySelf: 'start' }} onClick={() => setLinking(true)}>I already use Chalkline on another device</button>}
  </form></main>;
}
function Link({ back }: { back: () => void }) {
  const s = useStore((x) => x.server), [url, setUrl] = useState(s.url || 'http://localhost:8787'), [key, setKey] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  return <main className="start"><form className="stack" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setErr(''); try { await link(url.trim(), key.trim()); if (!useStore.getState().data.profile) setErr('Connected, but nothing has been synced from your other device yet. Press “Sync now” there, then try again.'); } catch (x) { setErr((x as Error).message); } setBusy(false); }}><h1>Link this device</h1><p>On your other device, open Settings and copy the server address and device key.</p><Field label="Server address"><input required type="url" value={url} onChange={(e) => setUrl(e.target.value)} /></Field><Field label="Device key"><input required type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} /></Field>{err && <p className="note err" role="alert">{err}</p>}<div className="row"><button type="button" className="btn" onClick={back}>Back</button><button className="btn main" disabled={busy}>{busy ? 'Linking…' : 'Link device'}</button></div></form></main>;
}

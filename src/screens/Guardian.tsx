import { useState } from 'react';
import { MIN_AGE } from '../lib/age';
import { key } from '../lib/dates';
import { act, useStore } from '../lib/store';
import { Field } from '../ui/kit';

/** What a parent or guardian reads before saying yes. */
export function GuardianTerms({ name, ok, setOk }: { name: string; ok: boolean; setOk: (v: boolean) => void }) {
  return <><h1>Hand this to a parent or guardian</h1><p>{name} is under 18, so an adult who looks after them needs to agree first.</p>
    <ul className="panel terms"><li>Chalkline tracks habits, workouts, meals, focus and posture. The log stays on this device unless someone turns on sync or joins a crew.</li><li>An outside AI is optional. If one is connected, questions, a log summary and any food photos are sent to it.</li><li>Google’s AI terms ask for users to be 18 or over, so read them before setting up a key.</li><li>Under 18, there’s no weight-loss target and no body photo check.</li></ul>
    <label className="row pick"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} style={{ width: 22, height: 22, flex: 'none' }} /><span>I’m {name}’s parent or guardian, I’m an adult, and I agree to them using Chalkline.</span></label></>;
}
/** Shown to under-18s who set the app up before permission was needed, or after it is withdrawn. */
export function Guardian() {
  const p = useStore((s) => s.data.profile!), [ok, setOk] = useState(false), [fix, setFix] = useState(false), [age, setAge] = useState('');
  const save = (x: Partial<typeof p>) => act.profile({ ...p, ...x });
  return <main className="start"><form className="stack" onSubmit={(e) => { e.preventDefault(); act.set((d) => ({ profile: { ...d.profile!, guardian: key() } })); }}><GuardianTerms name={p.name} ok={ok} setOk={setOk} /><p className="small soft">Everything already logged is safe and will be here afterwards.</p>
    <div className="row wrap"><button className="btn main" disabled={!ok}>Give permission</button>{!fix && <button type="button" className="btn quiet" onClick={() => setFix(true)}>{p.age} is the wrong age</button>}</div></form>
    {fix && <form className="row wrap" style={{ marginTop: 24, alignItems: 'end' }} onSubmit={(e) => { e.preventDefault(); save({ age: Number(age) }); setFix(false); }}><Field label="Correct age"><input required type="number" inputMode="numeric" min={MIN_AGE} max={100} value={age} onChange={(e) => setAge(e.target.value)} /></Field><button className="btn">Save age</button></form>}</main>;
}

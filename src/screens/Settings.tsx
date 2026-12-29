import { useEffect, useRef, useState } from 'react';
import { emptyData, act, useStore, validData } from '../lib/store';
import { targetsFor } from '../lib/plan';
import { key, pretty } from '../lib/dates';
import { turnOff } from '../lib/sync';
import { SyncPanel } from '../ui/SyncPanel';
import { allowReminders, canInstall, install, installed, native } from '../lib/platform';
import type { AiSettings, Profile } from '../lib/types';
import { Choice, Field, Head, Num, Sheet, go, toast } from '../ui/kit';
import { LifeFields } from '../ui/Suggested';
import { BodyFields } from '../ui/ProfileFields';
import { AboutFields } from '../ui/AboutFields';

function Install() {
  const [ready, setReady] = useState(canInstall());
  useEffect(() => { const f = () => setReady(true); addEventListener('installable', f); return () => removeEventListener('installable', f); }, []);
  if (installed()) return null;
  return <section className="tight"><h2>Install Chalkline</h2>{ready ? <><p className="small soft">Gives it its own icon and window. It also works offline.</p><button className="btn main" style={{ justifySelf: 'start' }} onClick={async () => { const ok = await install(); setReady(canInstall()); if (ok) toast('Chalkline installed'); }}>Install app</button></> : <p className="small soft">On iPhone or iPad, tap Share, then “Add to Home Screen”. On Mac Safari, choose File, then “Add to Dock”. In Chrome or Edge, open the browser menu and look for Install.</p>}</section>;
}
export function Settings() {
  const { data: d, ai, setAi, setServer, replace } = useStore(), [p, setP] = useState<Profile>(d.profile!), [t, setT] = useState(d.targets), [err, setErr] = useState(''), [wipe, setWipe] = useState(false), file = useRef<HTMLInputElement>(null);
  const exportFile = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' })); a.download = `chalkline-${key()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); toast('Backup saved'); };
  const importFile = async (f?: File) => { if (!f) return; try { const j = JSON.parse(await f.text()); if (!validData(j)) throw 0; const old = d; replace(j); toast('Backup restored', () => replace(old)); go('today'); } catch { setErr('That file isn’t a Chalkline backup. Nothing was changed.'); } };
  const pick = (provider: AiSettings['provider']) => setAi({ provider, model: provider === 'gemini' ? 'gemini-flash-latest' : provider === 'compatible' ? 'llama3.2' : ai.model, base: provider === 'compatible' ? ai.base || 'http://localhost:11434/v1' : ai.base, key: '' });
  return <><Head title="Settings" /><div className="split"><div className="stack">
    <form className="panel stack" onSubmit={(e) => { e.preventDefault(); act.profile(p); setT(targetsFor(p)); toast('Profile saved, targets updated'); }}><h2>You</h2><Field label="Name"><input required maxLength={40} value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></Field><AboutFields p={p} up={(x) => setP({ ...p, ...x })} /><LifeFields p={p} up={(x) => setP({ ...p, ...x })} /><BodyFields p={p} up={(x) => setP({ ...p, ...x })} /><button className="btn main" style={{ justifySelf: 'start' }}>Save profile</button></form>
    <form className="panel stack" onSubmit={(e) => { e.preventDefault(); act.set(() => ({ targets: t })); toast('Targets saved'); }}><h2>Daily food targets</h2><div className="cols"><Field label="Calories"><Num value={t.kcal} min={1200} max={8000} onChange={(kcal) => setT({ ...t, kcal })} /></Field><Field label="Protein (g)"><Num value={t.p} max={500} onChange={(x) => setT({ ...t, p: x })} /></Field><Field label="Carbs (g)"><Num value={t.c} max={1200} onChange={(c) => setT({ ...t, c })} /></Field><Field label="Fat (g)"><Num value={t.f} max={500} onChange={(f) => setT({ ...t, f })} /></Field></div><button className="btn main" style={{ justifySelf: 'start' }}>Save targets</button></form>
  </div><div className="stack">
    <Install />
    <section className="tight"><h2>Coach and photo scan</h2><Choice label="Where answers come from" value={ai.provider} options={[['device', 'This device'], ['gemini', 'Google Gemini'], ['compatible', 'Ollama or other']]} onChange={pick} />
      {ai.provider === 'device' && <p className="small soft">Rule-based, private and offline. It can’t read food photos.</p>}
      {ai.provider === 'gemini' && <><p className="small soft">Create a free key at aistudio.google.com. On the free plan, Google may use what you send to improve its products. That includes your questions, log summary and meal photos.</p>{d.profile!.age < 18 && <p className="note small">Google’s terms ask for users to be 18 or over. Go through them with your parent or guardian before adding a key.</p>}<Field label="API key"><input type="password" autoComplete="off" value={ai.key} onChange={(e) => setAi({ key: e.target.value.trim() })} /></Field><Field label="Model"><input value={ai.model} onChange={(e) => setAi({ model: e.target.value.trim() })} /></Field></>}
      {ai.provider === 'compatible' && <><p className="small soft">Works with any OpenAI-style address. Ollama runs free on your own laptop. Photo scan needs a model that can see images.</p><Field label="Address"><input type="url" value={ai.base} onChange={(e) => setAi({ base: e.target.value.trim() })} /></Field><Field label="Model"><input value={ai.model} onChange={(e) => setAi({ model: e.target.value.trim() })} /></Field><Field label="Key, if it needs one"><input type="password" autoComplete="off" value={ai.key} onChange={(e) => setAi({ key: e.target.value.trim() })} /></Field></>}</section>
    <SyncPanel />
    {d.profile!.guardian && d.profile!.age < 18 && <section className="tight"><h2>Guardian permission</h2><p className="small soft">Given on {pretty(d.profile!.guardian, { day: 'numeric', month: 'long', year: 'numeric' })}. Withdrawing it closes the app until an adult agrees again. Nothing is deleted.</p><button className="btn" style={{ justifySelf: 'start' }} onClick={() => act.set((x) => ({ profile: { ...x.profile!, guardian: undefined } }))}>Withdraw permission</button></section>}
    <section className="tight"><h2>Reminders</h2><p className="small soft">Set a time on each habit. {native ? 'They arrive even when the app is closed.' : 'They only arrive while Chalkline is open.'}</p><button className="btn" style={{ justifySelf: 'start' }} onClick={async () => toast((await allowReminders()) ? 'Reminders allowed' : 'Reminders are blocked in system settings')}>Allow reminders</button></section>
    <section className="tight"><h2>Your data</h2><div className="row wrap"><button className="btn" onClick={exportFile}>Save backup</button><button className="btn" onClick={() => file.current!.click()}>Restore backup</button><button className="btn danger" onClick={() => setWipe(true)}>Erase everything</button></div><input ref={file} hidden type="file" accept="application/json,.json" aria-label="Backup file" onChange={(e) => { importFile(e.target.files?.[0]); e.target.value = ''; }} />{err && <p className="note err" role="alert">{err}</p>}</section>
  </div></div>{wipe && <Sheet title="Erase everything on this device?" onClose={() => setWipe(false)}><p>This deletes your log, settings and keys from this device. It can’t be undone. A synced copy on GitHub and your other devices aren’t touched. Save a backup first if you might want it back.</p><div className="row wrap"><button className="btn danger" onClick={() => { turnOff(); setAi({ provider: 'device', key: '' }); setServer({ url: '', token: '', code: '' }); localStorage.removeItem('chalkline-live'); go('today'); replace(emptyData(), 0); }}>Erase everything</button><button className="btn" onClick={() => setWipe(false)}>Keep my data</button></div></Sheet>}</>;
}

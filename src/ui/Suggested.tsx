import { Plus, Lightbulb, X } from 'lucide-react';
import { act, useStore } from '../lib/store';
import { HOURS, LIFE, LOAD, type Tip, tipsFor } from '../lib/suggest';
import type { Profile } from '../lib/types';
import { Choice, Glyph, toast } from './kit';

/** Which group someone is in, and for workers, what their days are like. */
export function LifeFields({ p, up }: { p: Profile; up: (x: Partial<Profile>) => void }) {
  return <><Choice label="Which is most like you?" value={p.life ?? ''} options={LIFE.map(([v, l]) => [v, l] as [string, string])} onChange={(life) => up({ life: life as Profile['life'] })} />{p.life === 'work' && <WorkFields p={p} up={up} />}</>;
}
export function WorkFields({ p, up }: { p: Profile; up: (x: Partial<Profile>) => void }) {
  return <><Choice label="When do you usually work?" value={p.hours ?? ''} options={HOURS as [string, string][]} onChange={(h) => up({ hours: h as Profile['hours'] })} /><Choice label="What is the work like?" value={p.load ?? ''} options={LOAD as [string, string][]} onChange={(l) => up({ load: l as Profile['load'] })} /></>;
}
/** Two suggestions at a time. Adding or skipping one brings up the next by itself. */
export function Suggested() {
  const p = useStore((s) => s.data.profile!), habits = useStore((s) => s.data.habits), up = (x: Partial<Profile>) => act.set((d) => ({ profile: { ...d.profile!, ...x } }));
  const title = <h2 className="label"><Lightbulb size={15} aria-hidden="true" />Suggested for you</h2>;
  if (!p.life || (p.life === 'work' && !(p.hours && p.load))) return <section className="tight" aria-label="Suggested for you">{title}<div className="panel stack"><p className="small soft">Answer this once and suggestions that fit your days will show up here by themselves.</p><LifeFields p={p} up={up} /></div></section>;
  const tips = tipsFor(p, habits).slice(0, 2);
  if (!tips.length) return null;
  const add = (t: Tip) => { const { why: _, fit: __, ...seed } = t; act.addHabit(seed); const id = useStore.getState().data.habits.at(-1)!.id; toast('Added to your plan', () => act.set((d) => ({ habits: d.habits.filter((h) => h.id !== id) }))); };
  const skip = (t: Tip) => { up({ skipped: [...(p.skipped ?? []), t.name] }); toast('You won’t see that one again', () => { const now = useStore.getState().data.profile!; up({ skipped: now.skipped?.filter((n) => n !== t.name) }); }); };
  return <section className="tight" aria-label="Suggested for you">{title}<ul className="day">{tips.map((t) => <li key={t.name} className={`task tip c-${t.area}`}><Glyph area={t.area} /><div className="grow"><strong>{t.name}</strong><span className="meta">{t.why}</span></div><button className="icon" aria-label={`Skip ${t.name}`} onClick={() => skip(t)}><X size={18} /></button><button className="round" aria-label={`Add ${t.name}`} onClick={() => add(t)}><Plus size={18} /></button></li>)}</ul></section>;
}

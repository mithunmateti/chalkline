import { useRef, useState } from 'react';
import { Barcode, Camera, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import { act, useStore } from '../lib/store';
import { addDays, key, pretty } from '../lib/dates';
import { eaten, mealsOn } from '../lib/score';
import { macros, parseMeal, searchFoods } from '../lib/foods';
import { type ScanItem, aiReady, lookupBarcode, scanFood } from '../lib/coach';
import type { Meal, Slot } from '../lib/types';
import { Bar, Choice, Field, Head, Num, Sheet, go, toast } from '../ui/kit';
import { shrink } from '../ui/image';

const SLOTS: Slot[] = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];
const nowSlot = (): Slot => { const h = new Date().getHours(); return h < 11 ? 'Breakfast' : h < 16 ? 'Lunch' : h < 22 ? 'Dinner' : 'Snack'; };
const r1 = (n: number) => Math.round(n * 10) / 10;

export function Food() {
  const d = useStore((s) => s.data), ai = useStore((s) => s.ai), [day, setDay] = useState(key()), [slot, setSlot] = useState<Slot>(nowSlot), [text, setText] = useState(''), [draft, setDraft] = useState<ScanItem[] | null>(null), [missed, setMissed] = useState<string[]>([]), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [code, setCode] = useState<string | null>(null), file = useRef<HTMLInputElement>(null);
  const e = eaten(d, day), t = d.targets, left = t.kcal - e.kcal, hits = !/\d|,/.test(text) ? searchFoods(text).slice(0, 5) : [];
  const read = () => { const r = parseMeal(text); setMissed(r.missed); if (r.found.length) setDraft(r.found.map((p) => ({ name: `${p.food.name}, ${p.grams} g`, ...macros(p) }))); };
  const run = async (fn: () => Promise<void>) => { setBusy(true); setErr(''); try { await fn(); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); } };
  const photo = (f?: File) => f && run(async () => { const { base64, mime } = await shrink(f); setDraft(await scanFood(ai, base64, mime)); });
  return <><Head title="Food" sub={pretty(day)}><div className="row"><button className="icon" aria-label="Previous day" onClick={() => setDay(addDays(day, -1))}><ChevronLeft /></button><button className="icon" aria-label="Next day" disabled={day >= key()} onClick={() => setDay(addDays(day, 1))}><ChevronRight /></button></div></Head>
    <div className="split"><section className="stack">
      <form className="tight" onSubmit={(x) => { x.preventDefault(); read(); }}><Field label="What did you eat?"><textarea rows={2} placeholder="2 eggs, 100 g rice and a banana" value={text} onChange={(x) => { setText(x.target.value); setMissed([]); }} onKeyDown={(x) => { if (x.key === 'Enter' && !x.shiftKey) { x.preventDefault(); read(); } }} /></Field>
        {hits.length > 0 && <div className="chips">{hits.map((f) => <button type="button" key={f.name} className="chip" onClick={() => { setDraft([{ name: `${f.name}, ${f.unit} g`, ...macros({ food: f, grams: f.unit }) }]); setMissed([]); }}>{f.name}</button>)}</div>}
        {missed.length > 0 && <p className="note">Couldn’t match {missed.map((m) => `“${m}”`).join(', ')}. <button type="button" className="btn quiet" onClick={() => { setDraft(missed.map((name) => ({ name, kcal: 0, p: 0, c: 0, f: 0 }))); }}>Enter it by hand</button></p>}
        <div className="row wrap"><button className="btn main" disabled={!text.trim()}>Review meal</button><button type="button" className="btn" disabled={busy} onClick={() => (aiReady(ai) ? file.current!.click() : setErr('need-ai'))}><Camera size={18} />{busy ? 'Reading photo…' : 'Scan photo'}</button><button type="button" className="btn" onClick={() => setCode('')}><Barcode size={18} />Barcode</button></div>
        <input ref={file} hidden type="file" accept="image/*" aria-label="Meal photo" onChange={(x) => { photo(x.target.files?.[0]); x.target.value = ''; }} />
        {err === 'need-ai' ? <p className="note">Reading photos needs a free AI key. <button type="button" className="btn quiet" onClick={() => go('setup')}>Set it up</button></p> : err && <p className="note err" role="alert">{err}</p>}</form>
      {SLOTS.map((s) => { const ms = mealsOn(d, day).filter((m) => m.slot === s); return ms.length > 0 && <div key={s}><div className="row between"><h2>{s}</h2><span className="soft num">{ms.reduce((a, m) => a + m.kcal, 0)} kcal</span></div><ul className="rows">{ms.map((m) => <li key={m.id}><div className="grow">{m.name}<p className="small soft num">{Math.round(m.p)} g protein, {Math.round(m.c)} g carbs, {Math.round(m.f)} g fat</p></div><span className="num">{m.kcal}</span><button className="icon" aria-label={`Delete ${m.name}`} onClick={() => { act.remove('meals', m.id); toast('Food deleted', () => act.set((x) => ({ meals: [...x.meals, m] }))); }}><Trash2 size={18} /></button></li>)}</ul></div>; })}
      {!mealsOn(d, day).length && <p className="soft">Nothing logged yet. Type a meal above. Rough amounts are fine.</p>}
    </section><aside className="panel tight"><h2>{left >= 0 ? 'Left today' : 'Over target'}</h2><div className="scoreline"><span className="display">{Math.abs(left)}</span><span className="soft">of {t.kcal} kcal</span></div><Bar value={e.kcal} of={t.kcal} label="Calories" />{([['Protein', e.p, t.p], ['Carbs', e.c, t.c], ['Fat', e.f, t.f]] as const).map(([l, v, of]) => <div key={l}><div className="row between small"><span>{l}</span><span className="num">{Math.round(v)} of {of} g</span></div><Bar value={v} of={of} label={l} /></div>)}<p className="small soft">Targets are estimates from your height, weight and activity. Change them in Settings.</p></aside></div>
    {draft && <Review items={draft} slot={slot} setSlot={setSlot} onClose={() => setDraft(null)} onSave={(items) => { const add: Meal[] = items.map((i) => ({ ...i, id: crypto.randomUUID(), date: day, slot })); act.set((x) => ({ meals: [...x.meals, ...add] })); setDraft(null); setText(missed.join(', ')); if (!missed.length) setErr(''); toast('Meal logged'); }} />}
    {code !== null && <BarcodeSheet onClose={() => setCode(null)} onFound={(i) => { setCode(null); setMissed([]); setDraft([i]); }} />}
  </>;
}
function Review({ items, slot, setSlot, onClose, onSave }: { items: ScanItem[]; slot: Slot; setSlot: (s: Slot) => void; onClose: () => void; onSave: (i: ScanItem[]) => void }) {
  const [list, setList] = useState(items), up = (i: number, p: Partial<ScanItem>) => setList(list.map((x, j) => (j === i ? { ...x, ...p } : x)));
  const scale = (i: number, k: number) => { const x = list[i]; up(i, { kcal: Math.round(x.kcal * k), p: r1(x.p * k), c: r1(x.c * k), f: r1(x.f * k), name: x.name.replace(/(\d+(?:\.\d+)?) g$/, (_, g) => `${Math.round(g * k)} g`) }); };
  return <Sheet title="Check the amounts" onClose={onClose}><p className="small soft">These are estimates. Fix anything that looks off before you save.</p>
    {list.map((x, i) => <div key={i} className="tight"><div className="row"><input aria-label="Food name" maxLength={80} value={x.name} onChange={(e) => up(i, { name: e.target.value })} /><button className="icon" aria-label={`Remove ${x.name}`} onClick={() => setList(list.filter((_, j) => j !== i))}><Trash2 size={18} /></button></div><div className="cols" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>{([['kcal', 'kcal'], ['p', 'Protein'], ['c', 'Carbs'], ['f', 'Fat']] as const).map(([k, l]) => <Field key={k} label={l}><Num value={x[k]} max={9999} step={0.1} onChange={(v) => up(i, { [k]: v })} /></Field>)}</div><div className="row"><button className="btn" onClick={() => scale(i, 0.5)}>Half</button><button className="btn" onClick={() => scale(i, 2)}>Double</button></div></div>)}
    <Choice label="Meal" value={slot} options={SLOTS.map((s) => [s, s])} onChange={setSlot} /><button className="btn main" disabled={!list.length || list.some((x) => !x.name.trim())} onClick={() => onSave(list)}>Log {list.reduce((a, x) => a + Math.round(x.kcal), 0)} kcal</button></Sheet>;
}
interface Detector { detect(s: ImageBitmapSource): Promise<{ rawValue: string }[]> }
function BarcodeSheet({ onClose, onFound }: { onClose: () => void; onFound: (i: ScanItem) => void }) {
  const [code, setCode] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false), D = (window as unknown as { BarcodeDetector?: new () => Detector }).BarcodeDetector;
  const find = async (c: string) => { setBusy(true); setErr(''); try { const { name, per100: n, serving } = await lookupBarcode(c), k = serving / 100; onFound({ name: `${name}, ${Math.round(serving)} g`, kcal: Math.round(n.kcal * k), p: r1(n.p * k), c: r1(n.c * k), f: r1(n.f * k) }); } catch (e) { setErr((e as Error).message); setBusy(false); } };
  return <Sheet title="Look up a barcode" onClose={onClose}><form className="tight" onSubmit={(e) => { e.preventDefault(); find(code.replace(/\s/g, '')); }}><Field label="Number under the barcode"><input inputMode="numeric" value={code} onChange={(e) => setCode(e.target.value)} /></Field><div className="row wrap"><button className="btn main" disabled={busy || !code}>{busy ? 'Looking…' : 'Look up'}</button>{D && <label className="btn"><Camera size={18} />Photograph it<input type="file" hidden accept="image/*" capture="environment" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { const r = await new D().detect(await createImageBitmap(f)); if (!r[0]) return setErr('No barcode found in that photo. Get closer, or type the number.'); setCode(r[0].rawValue); find(r[0].rawValue); } catch { setErr('This device couldn’t read the barcode. Type the number instead.'); } }} /></label>}</div>{err && <p className="note err" role="alert">{err}</p>}<p className="small soft">Uses Open Food Facts, a free public database.</p></form></Sheet>;
}

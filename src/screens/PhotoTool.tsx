import { useEffect, useRef, useState } from 'react';
import { ImageUp, Sparkles } from 'lucide-react';
import { act, useStore } from '../lib/store';
import { key } from '../lib/dates';
import { type PhotoReview, aiReady, reviewPhoto } from '../lib/coach';
import { Field, Head, go } from '../ui/kit';
import { shrink } from '../ui/image';
import { coverFace } from '../ui/pose';
import { History, Result } from '../ui/Reviews';

const TEXT = {
  outfit: { title: 'Style check', sub: 'A second opinion on your clothes, never on you.', how: 'Stand back so your whole outfit is in the picture, in good light.', empty: 'Your ratings will show up here. The photos aren’t saved.' },
  physique: { title: 'Muscle map', sub: 'What’s strong, and what to train next.', how: 'Good light, plain background, sportswear, and only you in the picture.', empty: 'Your checks will show up here. The photos aren’t saved.' },
};
export const Outfit = () => <PhotoTool kind="outfit" />;
export const Physique = () => <PhotoTool kind="physique" />;
function PhotoTool({ kind }: { kind: 'outfit' | 'physique' }) {
  const ai = useStore((s) => s.ai), age = useStore((s) => s.data.profile!.age), [photo, setPhoto] = useState<HTMLCanvasElement | null>(null), [occasion, setOccasion] = useState(''), [busy, setBusy] = useState(''), [err, setErr] = useState(''), [res, setRes] = useState<PhotoReview | null>(null), box = useRef<HTMLDivElement>(null), t = TEXT[kind], google = ai.provider === 'gemini';
  useEffect(() => { box.current?.replaceChildren(...(photo ? [photo] : [])); }, [photo]);
  const pick = async (f?: File) => {
    if (!f) return; setBusy('Covering your face…'); setErr(''); setRes(null); setPhoto(null);
    try { const { canvas } = await shrink(f, 1024); if (await coverFace(canvas)) setPhoto(canvas); else setErr('No person found, so nothing was sent. Get your whole body in, in good light.'); }
    catch (e) { console.warn(e); setErr((e as Error).message?.includes('photo this device') ? (e as Error).message : 'The photo couldn’t be prepared, so nothing was sent. Reload the app and try again.'); } finally { setBusy(''); }
  };
  const send = async () => {
    setBusy('Looking at your photo…'); setErr('');
    try { const r = await reviewPhoto(ai, kind, photo!.toDataURL('image/jpeg', 0.85).split(',')[1], 'image/jpeg', occasion.trim()); setRes(r); act.add('reviews', { date: key(), kind, ...r }); }
    catch (e) { setErr((e as Error).message); } finally { setBusy(''); }
  };
  const head = <Head title={t.title} sub={t.sub} />, wall = (text: string, label: string, to: string) => <>{head}<div className="narrow panel stack"><p>{text}</p><button className="btn main" onClick={() => go(to)}>{label}</button></div></>;
  if (kind === 'physique' && age < 18) return wall('This one is for adults. While you’re growing, bodies change on their own schedule, and a photo can’t tell you much. A steady training plan can.', 'See workouts', 'train');
  if (google && age < 18) return wall('Google’s AI is for people over 18, so your photo can’t be sent there. An AI running on your own laptop works instead.', 'Open Settings', 'setup');
  if (!aiReady(ai)) return wall('Reading photos needs an AI. You can connect Coach with a free key from Google, or one that runs on your own laptop.', 'Set it up', 'setup');
  return <>{head}<div className="split"><section className="tight">
    <div className="photo"><div ref={box} hidden={!photo} />{!photo && <p style={{ padding: 24, textAlign: 'center' }} role="status">{busy || t.how}</p>}</div>
    {photo && !res && <>{kind === 'outfit' && <Field label="What’s it for? (optional)"><input maxLength={80} placeholder="A friend’s birthday" value={occasion} onChange={(e) => setOccasion(e.target.value)} /></Field>}
      <p className="note small">This exact picture will be sent to {google ? 'Google. On the free plan, Google may keep it to improve its products, and people may look at it.' : ai.base.replace(/^https?:\/\//, '').split('/')[0] + '.'} Check that your face is covered. The app doesn’t save the photo.</p></>}
    {err && <p className="note err" role="alert">{err}</p>}
    <div className="row wrap">{photo && !res && <button className="btn main" disabled={!!busy} onClick={send}><Sparkles size={18} />{busy || 'Send for feedback'}</button>}<label className={`btn ${photo && !res ? '' : 'main'}`}><ImageUp size={18} />{photo ? 'Another photo' : 'Choose or take a photo'}<input hidden type="file" accept="image/*" disabled={!!busy} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} /></label></div>
  </section><aside className="stack">{res && <Result r={res} />}{res && kind === 'physique' && <button className="btn" onClick={() => go('train')}>See workouts</button>}<History kind={kind} empty={t.empty} open={(r) => { setPhoto(null); setRes(r); }} />
    <p className="small soft">{kind === 'outfit' ? 'One AI’s taste, not a verdict. Wear what you like.' : 'There’s no score here on purpose. An AI can misjudge light and angles, and it isn’t medical advice.'}</p></aside></div></>;
}

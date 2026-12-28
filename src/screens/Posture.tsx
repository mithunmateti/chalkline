import { useEffect, useRef, useState } from 'react';
import { Camera, ImageUp, Trash2 } from 'lucide-react';
import type { PoseLandmarker } from '@mediapipe/tasks-vision';
import { act, useStore } from '../lib/store';
import { key, pretty } from '../lib/dates';
import { type Result, analyse } from '../lib/posture';
import { Choice, Head, Line, go, toast } from '../ui/kit';
import { shrink } from '../ui/image';

let model: Promise<PoseLandmarker> | null = null;
/** The model ships with the app and runs here. Photos never leave the device. */
const getModel = () => (model ??= import('@mediapipe/tasks-vision').then(({ PoseLandmarker }) => {
  const at = (f: string) => new URL(`./pose/${f}`, document.baseURI).toString();
  return PoseLandmarker.createFromOptions({ wasmLoaderPath: at('vision_wasm_internal.js'), wasmBinaryPath: at('vision_wasm_internal.wasm') }, { baseOptions: { modelAssetPath: at('pose_landmarker_lite.task'), delegate: 'CPU' }, runningMode: 'IMAGE', numPoses: 1 });
}).catch((e) => { model = null; throw e; }));

export function Posture() {
  const checks = useStore((s) => s.data.posture), [view, setView] = useState<'side' | 'front'>('side'), [busy, setBusy] = useState(false), [res, setRes] = useState<Result | null>(null), [err, setErr] = useState(''), [cam, setCam] = useState<MediaStream | null>(null), [count, setCount] = useState(0), video = useRef<HTMLVideoElement>(null), box = useRef<HTMLDivElement>(null), stream = useRef<MediaStream | null>(null), timer = useRef(0);
  const stop = () => { clearInterval(timer.current); stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; setCam(null); setCount(0); };
  useEffect(() => stop, []);
  useEffect(() => { if (cam && video.current) video.current.srcObject = cam; }, [cam]);
  const check = async (blob: Blob) => {
    setBusy(true); setErr(''); setRes(null);
    try {
      const { canvas } = await shrink(blob, 900), m = await getModel(), found = m.detect(canvas).landmarks[0];
      box.current!.replaceChildren(canvas);
      if (!found) { setErr('No person found. Use a plain background, good light, and get your whole body in.'); return; }
      const r = analyse(found.map((p) => ({ x: p.x * canvas.width, y: p.y * canvas.height, visibility: p.visibility })), view);
      if (!r.ok) { setErr(r.reason); return; }
      draw(canvas, r.line); setRes(r); act.add('posture', { date: key(), view, score: r.score, metrics: r.metrics });
    } catch (e) { console.warn(e); setErr((e as Error).message?.includes('photo this device') ? (e as Error).message : 'The posture model couldn’t load. Reload the app and try again.'); } finally { setBusy(false); }
  };
  const openCam = async () => { setErr(''); setRes(null); box.current?.replaceChildren(); try { stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', height: { ideal: 1280 } } }); setCam(stream.current); } catch { setErr('The camera isn’t available. Allow it in your system settings, or choose a photo.'); } };
  const snap = () => { let n = 8; setCount(n); timer.current = window.setInterval(() => { setCount(--n); if (n > 0) return; clearInterval(timer.current); const v = video.current!, c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d')!.drawImage(v, 0, 0); c.toBlob((b) => { stop(); if (b) check(b); }, 'image/jpeg', 0.92); }, 1000); };
  const list = checks.filter((c) => c.view === view);
  return <><Head title="Posture" sub="One photo, checked against a plumb line. It stays on this device." />
    <div className="split"><section className="tight"><Choice label="Which check?" value={view} options={[['side', 'Side-on'], ['front', 'Front-on']]} onChange={(v) => { setView(v); setRes(null); setErr(''); box.current?.replaceChildren(); }} />
      <div className="photo">{cam && <video ref={video} autoPlay playsInline muted />}<div ref={box} hidden={!!cam} />{!cam && !res && !busy && !err && <div className="stand"><svg viewBox="0 0 160 240" aria-hidden="true"><g fill="var(--text)" stroke="var(--text)" strokeLinecap="round" strokeLinejoin="round"><circle cx="86" cy="26" r="18" stroke="none" /><path d="M94 26l10 5-8 5z" strokeWidth="2" /><path d="M80 44v12" strokeWidth="13" fill="none" /><path d="M66 62q14-10 26 0 8 24 0 46l-2 24q-14 6-26 0-6-34 2-70z" strokeWidth="4" /><path d="M78 132v46l-3 44" strokeWidth="21" fill="none" /><path d="M75 228h24" strokeWidth="11" fill="none" /></g><path d="M78 72l-4 32 10 30" fill="none" stroke="color-mix(in srgb, var(--pig) 55%, var(--text))" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" /><path d="M80 0v240" stroke="var(--pig)" strokeWidth="4" strokeDasharray="1 11" strokeLinecap="round" />{[26, 66, 130, 222].map((y) => <circle key={y} cx="80" cy={y} r="7" fill="var(--people)" stroke="var(--text)" strokeWidth="2" />)}</svg><p>Stand {view === 'side' ? 'side-on' : 'facing the camera'}, whole body in frame, phone at hip height. Stand how you normally do.</p></div>}{busy && <p role="status" style={{ padding: 24 }}>Checking your photo…</p>}{count > 0 && <strong className="display" style={{ position: 'absolute', fontSize: 90, color: '#fff', textShadow: '0 0 12px #000' }}>{count}</strong>}</div>
      {err && <p className="note err" role="alert">{err}</p>}
      <div className="row wrap">{cam ? <><button className="btn main" disabled={count > 0} onClick={snap}>Take photo in 8 seconds</button><button className="btn" onClick={stop}>Cancel</button></> : <><button className="btn main" disabled={busy} onClick={openCam}><Camera size={18} />Use camera</button><label className="btn"><ImageUp size={18} />Choose photo<input hidden type="file" accept="image/*" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; if (f) check(f); e.target.value = ''; }} /></label></>}</div>
    </section><aside className="stack">
      {res?.ok && <section className="panel tight" aria-label="Result"><h2>This check</h2><div className="scoreline"><span className="display">{res.score}</span><span className="soft">of 100</span></div><ul className="rows">{res.metrics.map((m) => <li key={m.key}><div className="grow"><h3>{m.label}</h3><p className="small soft">{m.note}</p></div><span className="num">{m.degrees}°</span></li>)}</ul><button className="btn" onClick={() => go('train')}>See mobility routine</button></section>}
      <section className="tight"><h2>Over time</h2>{list.length ? <><Line label="Posture score" unit="" points={list.slice(-20).map((c) => ({ x: pretty(c.date, { day: 'numeric', month: 'short' }), y: c.score }))} /><ul className="rows">{[...list].reverse().slice(0, 5).map((c) => <li key={c.id}><span className="grow">{pretty(c.date, { day: 'numeric', month: 'long' })}</span><strong className="num">{c.score}</strong><button className="icon" aria-label="Delete check" onClick={() => { act.remove('posture', c.id); toast('Check deleted', () => act.set((x) => ({ posture: [...x.posture, c] }))); }}><Trash2 size={18} /></button></li>)}</ul></> : <p className="soft">Your scores will show up here. The photos aren’t saved.</p>}</section>
      <p className="small soft">Use this to compare your own photos, taken the same way. It isn’t a medical assessment. If something hurts, see a professional.</p></aside></div></>;
}
function draw(c: HTMLCanvasElement, line: { x: number; y: number }[]) {
  const g = c.getContext('2d')!, w = Math.max(3, c.width / 180), base = line.at(-1)!;
  g.lineWidth = w; g.strokeStyle = '#8FA8D8'; g.beginPath(); g.moveTo(base.x, 0); g.lineTo(base.x, c.height); g.stroke();
  g.strokeStyle = '#D9B764'; g.beginPath(); line.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke();
  g.fillStyle = '#fff'; line.forEach((p) => { g.beginPath(); g.arc(p.x, p.y, w * 2, 0, 7); g.fill(); g.stroke(); });
}

import { type CSSProperties, type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { create } from 'zustand';

export const useNav = create<{ at: string; go: (to: string) => void }>((set) => ({ at: location.hash.slice(1) || 'today', go: (to) => { location.hash = to; set({ at: to }); } }));
export const go = (to: string) => useNav.getState().go(to);

interface Toast { text: string; undo?: () => void; n: number }
export const useToast = create<{ t: Toast | null }>(() => ({ t: null }));
let n = 0;
export const toast = (text: string, undo?: () => void) => { const id = ++n; useToast.setState({ t: { text, undo, n: id } }); setTimeout(() => useToast.getState().t?.n === id && useToast.setState({ t: null }), undo ? 6000 : 3000); };
export function Toaster() {
  const t = useToast((s) => s.t);
  return <div role="status">{t && <div className="toast"><span>{t.text}</span>{t.undo && <button onClick={() => { t.undo!(); useToast.setState({ t: null }); }}>Undo</button>}</div>}</div>;
}
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  return <dialog ref={ref} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => e.target === ref.current && onClose()}><div>
    <div className="row between"><h2 id={id}>{title}</h2><button className="icon" aria-label="Close" onClick={onClose}><X /></button></div>{children}</div></dialog>;
}
/** Type scaled until it fills the width of its container, up to `max` pixels tall. */
export function Fit({ children, max, stretch, label }: { children: string; max: number; stretch?: number; label?: string }) {
  const box = useRef<HTMLSpanElement>(null), [size, setSize] = useState(64);
  useLayoutEffect(() => {
    const el = box.current!, inner = el.firstElementChild as HTMLElement;
    const fit = () => { inner.style.transition = 'none'; inner.style.fontSize = '100px'; const w = inner.offsetWidth; inner.style.fontSize = ''; void inner.offsetWidth; inner.style.transition = ''; if (w) setSize(Math.floor(Math.min(max, innerHeight * 0.42, (el.clientWidth / w) * 99))); };
    fit(); const o = new ResizeObserver(fit); o.observe(el); document.fonts?.addEventListener('loadingdone', fit); return () => { o.disconnect(); document.fonts?.removeEventListener('loadingdone', fit); };
  }, [children, max, stretch]);
  return <span className="fit" ref={box}><span style={{ '--fs': `${size}px`, fontStretch: stretch ? `${stretch}%` : undefined } as CSSProperties} role={label ? 'img' : undefined} aria-label={label}>{children}</span></span>;
}
export const Head = ({ title, sub, hero, children }: { title: string; sub?: ReactNode; hero?: ReactNode; children?: ReactNode }) => <header className={`head ${hero ? 'has-hero' : ''}`}><div className="head-row"><div className="grow"><h1>{hero ? title : <Fit max={230}>{title}</Fit>}</h1>{sub && <p>{sub}</p>}</div>{children}</div>{hero && <div className="hero">{hero}</div>}</header>;
export const Field = ({ label, children }: { label: string; children: ReactNode }) => <label className="field">{label}{children}</label>;
export function Choice<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return <div className="field"><span>{label}</span><div className="chips" role="radiogroup" aria-label={label}>{options.map(([v, l]) => <button type="button" key={v} role="radio" aria-checked={v === value} className="chip" onClick={() => onChange(v)}>{l}</button>)}</div></div>;
}
export function Days({ value, onChange, label }: { value: number[]; onChange: (d: number[]) => void; label: string }) {
  return <div className="field"><span>{label}</span><div className="chips" role="group" aria-label={label}>{[1, 2, 3, 4, 5, 6, 0].map((d) => <button type="button" key={d} className="chip" aria-pressed={value.includes(d)} onClick={() => onChange(value.includes(d) ? value.filter((x) => x !== d) : [...value, d].sort())}>{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d]}</button>)}</div></div>;
}
const lane = (n: number) => <span className="lane"><i style={{ '--n': Math.min(1, Math.max(0, n)) } as CSSProperties} /></span>;
export const Lane = ({ n }: { n: number }) => lane(n);
/** A labelled amount, drawn as a stroke of chalk. */
export const Meter = ({ label, value, of, text, area = '' }: { label: string; value: number; of: number; text: string; area?: string }) => <div className={`stroke meter ${area && `c-${area}`}`} role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={Math.round(of)}>{lane(of ? value / of : 0)}<span className="grow">{label}</span><span className="num">{text}</span></div>;
/** Chalk dust, thrown once when something is finished. */
export function Puff() {
  const [bits] = useState(() => Array.from({ length: 60 }, () => ({ '--x': `${Math.random() * 100}%`, '--w': `${5 + Math.random() * 16}px`, '--dx': `${Math.random() * 60 - 20}px`, '--dy': `${(Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 110)}px`, animationDelay: `${Math.random() * 120}ms` }) as CSSProperties));
  return <span className="puff" aria-hidden="true">{bits.map((b, i) => <i key={i} style={b} />)}</span>;
}
/** Line chart with its first and last values labelled. */
export function Line({ points, unit, label }: { points: { x: string; y: number }[]; unit: string; label: string }) {
  if (points.length < 2) return <p className="soft">Two entries are needed to draw a line.</p>;
  const ys = points.map((p) => p.y), lo = Math.min(...ys), hi = Math.max(...ys), W = 400, H = 150, r = hi - lo || 1;
  const at = (p: { y: number }, i: number) => [8 + (i / (points.length - 1)) * (W - 90), 14 + (1 - (p.y - lo) / r) * (H - 44)] as const;
  const [ex, ey] = at(points.at(-1)!, points.length - 1);
  return <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}: from ${points[0].y} to ${points.at(-1)!.y} ${unit}`}>
    <line x1="8" x2={W - 82} y1={H - 22} y2={H - 22} stroke="var(--line)" /><polyline fill="none" stroke="var(--pig)" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" points={points.map((p, i) => at(p, i).join(',')).join(' ')} />
    <circle cx={ex} cy={ey} r="8" fill="var(--text)" /><text x={ex + 15} y={ey + 6} style={{ fontSize: 18, fontWeight: 800, fill: 'var(--text)' }}>{points.at(-1)!.y} {unit}</text><text x="8" y={H - 4}>{points[0].x}</text><text x={W - 82} y={H - 4} textAnchor="end">{points.at(-1)!.x}</text></svg>;
}
/** Number input that lets people clear the box while typing. */
export function Num({ value, onChange, min = 0, max = 100000, step = 1, label, id }: { value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number; label?: string; id?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ref.current && Number(ref.current.value) !== value) ref.current.value = String(value); }, [value]);
  return <input ref={ref} id={id} type="number" inputMode="decimal" aria-label={label} defaultValue={value} min={min} max={max} step={step} onChange={(e) => { const n = e.target.valueAsNumber; if (Number.isFinite(n)) onChange(Math.min(max, Math.max(0, n))); }} onBlur={(e) => { const n = e.target.valueAsNumber; const v = Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : value; e.target.value = String(v); onChange(v); }} />;
}

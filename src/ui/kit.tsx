import { type CSSProperties, type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { Brain, ChevronLeft, Dumbbell, MessagesSquare, Sparkles, Target, X } from 'lucide-react';
import type { Area } from '../lib/types';
import { create } from 'zustand';

export const useNav = create<{ at: string; question: string; go: (to: string) => void }>((set) => ({ at: location.hash.slice(1) || 'today', question: '', go: (to) => { location.hash = to; set({ at: to }); } }));
export const go = (to: string) => useNav.getState().go(to);
/** Opens the chat and asks this straight away. */
export const askCoach = (question: string) => { useNav.setState({ question }); go('chat'); };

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
const GLYPH = { body: Dumbbell, mind: Brain, looks: Sparkles, people: MessagesSquare, work: Target };
/** Each life area keeps the same symbol and colour everywhere. */
export const Glyph = ({ area }: { area: Area }) => { const I = GLYPH[area]; return <span className={`glyph c-${area}`} aria-hidden="true"><I size={20} /></span>; };
/** Pages opened from another page, and where their back button leads. */
export const PARENT: Record<string, string> = { food: 'coach', posture: 'coach', outfit: 'coach', physique: 'coach', voice: 'coach', breathe: 'coach', body: 'train', chat: 'coach', goals: 'today', rank: 'today', progress: 'today', setup: 'today' };
export function Head({ title, sub, hero, children }: { title: string; sub?: ReactNode; hero?: ReactNode; children?: ReactNode }) {
  const up = PARENT[useNav((s) => s.at)];
  return <header className="head"><div className="head-row">{up && <button className="round back" aria-label="Back" onClick={() => go(up)}><ChevronLeft size={20} /></button>}<div className="grow"><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{children}</div>{hero && <div className="hero">{hero}</div>}</header>;
}
export const Field = ({ label, children }: { label: string; children: ReactNode }) => <label className="field">{label}{children}</label>;
export function Choice<T extends string | number>({ label, value, options, onChange, seg }: { label: string; value: T; options: [T, string][]; onChange: (v: T) => void; seg?: 'pill' | 'box' }) {
  return <div className="field">{!seg && <span>{label}</span>}<div className={seg ? `seg ${seg}` : 'chips'} role="radiogroup" aria-label={label}>{options.map(([v, l]) => <button type="button" key={v} role="radio" aria-checked={v === value} className="chip" onClick={() => onChange(v)}>{l}</button>)}</div></div>;
}
export function Days({ value, onChange, label }: { value: number[]; onChange: (d: number[]) => void; label: string }) {
  return <div className="field"><span>{label}</span><div className="chips" role="group" aria-label={label}>{[1, 2, 3, 4, 5, 6, 0].map((d) => <button type="button" key={d} className="chip" aria-pressed={value.includes(d)} onClick={() => onChange(value.includes(d) ? value.filter((x) => x !== d) : [...value, d].sort())}>{['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d]}</button>)}</div></div>;
}
/** A labelled amount with a thin bar. */
export const Meter = ({ label, value, of, text, area = '' }: { label: string; value: number; of: number; text: string; area?: string }) => <div className={`meter ${area && `c-${area}`}`} role="progressbar" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={Math.round(of)}><div className="row between"><span className="grow">{label}</span><span className="soft">{text}</span></div><Bar n={of ? value / of : 0} /></div>;
export const Bar = ({ n }: { n: number }) => <span className="bar"><i style={{ width: `${Math.min(1, Math.max(0, n)) * 100}%` }} /></span>;
export function Ring({ n, size = 92, width = 9, label, children }: { n: number; size?: number; width?: number; label: string; children?: ReactNode }) {
  const r = (size - width) / 2, c = 2 * Math.PI * r, v = Math.min(1, Math.max(0, n));
  return <div className="ring" role="img" aria-label={label} style={{ width: size, height: size }}><svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true"><g fill="none" strokeWidth={width} transform={`rotate(-90 ${size / 2} ${size / 2})`}><circle cx={size / 2} cy={size / 2} r={r} stroke="var(--track)" />{v > 0 && <circle className="arc" cx={size / 2} cy={size / 2} r={r} stroke="var(--text)" strokeLinecap="round" strokeDasharray={`${v * c} ${c}`} />}</g></svg><div>{children}</div></div>;
}
/** A few sparks, thrown once when something is finished. */
export function Puff() {
  const [bits] = useState(() => Array.from({ length: 18 }, () => ({ '--x': `${Math.random() * 100}%`, '--w': `${3 + Math.random() * 4}px`, '--dx': `${Math.random() * 60 - 30}px`, '--dy': `${(Math.random() < 0.5 ? -1 : 1) * (24 + Math.random() * 44)}px`, animationDelay: `${Math.random() * 120}ms` }) as CSSProperties));
  return <span className="puff" aria-hidden="true">{bits.map((b, i) => <i key={i} style={b} />)}</span>;
}
/** Area chart. Dots appear when there is room for them, and the latest value is labelled. */
export function Line({ points, unit, label }: { points: { x: string; y: number }[]; unit: string; label: string }) {
  const id = useId();
  if (points.length < 2) return <p className="soft">Two entries are needed to draw a line.</p>;
  const ys = points.map((p) => p.y), lo = Math.min(...ys), hi = Math.max(...ys), W = 400, H = 170, r = hi - lo || 1, base = H - 26;
  const xy = points.map((p, i) => [12 + (i / (points.length - 1)) * (W - 30), 34 + (1 - (p.y - lo) / r) * (base - 48)] as const), [ex, ey] = xy.at(-1)!;
  const path = xy.map(([x, y], i) => { if (!i) return `M${x} ${y}`; const [a, b] = xy[i - 1], m = (a + x) / 2; return `C${m} ${b} ${m} ${y} ${x} ${y}`; }).join('');
  return <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${label}: from ${points[0].y} to ${points.at(-1)!.y} ${unit}`}>
    <linearGradient id={id} x1="0" x2="0" y1="0" y2="1"><stop stopColor="var(--sky)" stopOpacity=".38" /><stop offset="1" stopColor="var(--sky)" stopOpacity="0" /></linearGradient>
    {[0, 1, 2].map((i) => <line key={i} x1="12" x2={W - 18} y1={34 + (i * (base - 34)) / 2} y2={34 + (i * (base - 34)) / 2} stroke="var(--line)" />)}
    <path d={`${path}L${ex} ${base}L12 ${base}Z`} fill={`url(#${id})`} /><path d={path} fill="none" stroke="var(--sky)" strokeWidth="2.5" strokeLinecap="round" />
    {points.length <= 14 && xy.slice(0, -1).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="3" fill="var(--bg)" stroke="var(--sky)" strokeWidth="2" />)}
    <circle cx={ex} cy={ey} r="10" fill="var(--sky)" opacity=".25" /><circle cx={ex} cy={ey} r="5.5" fill="var(--sky)" /><text x={ex + 6} y={ey - 14} textAnchor="end" style={{ fontSize: 15, fontWeight: 700, fill: 'var(--text)' }}>{points.at(-1)!.y} {unit}</text>
    <text x="12" y={H - 6}>{points[0].x}</text><text x={W - 12} y={H - 6} textAnchor="end">{points.at(-1)!.x}</text></svg>;
}
/** Number input that lets people clear the box while typing. */
export function Num({ value, onChange, min = 0, max = 100000, step = 1, label, id }: { value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number; label?: string; id?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ref.current && Number(ref.current.value) !== value) ref.current.value = String(value); }, [value]);
  return <input ref={ref} id={id} type="number" inputMode="decimal" aria-label={label} defaultValue={value} min={min} max={max} step={step} onChange={(e) => { const n = e.target.valueAsNumber; if (Number.isFinite(n)) onChange(Math.min(max, Math.max(0, n))); }} onBlur={(e) => { const n = e.target.valueAsNumber; const v = Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : value; e.target.value = String(v); onChange(v); }} />;
}

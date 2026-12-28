import { Trash2 } from 'lucide-react';
import { act, useStore } from '../lib/store';
import { pretty } from '../lib/dates';
import type { Review } from '../lib/types';
import { Bar, Line, toast } from './kit';

export function Result({ r }: { r: Pick<Review, 'score' | 'parts' | 'tip'> }) {
  return <section className="panel tight" aria-label="Result"><h2>This check</h2>{r.score !== undefined && <div className="scoreline"><span className="big">{r.score}</span><span className="soft">of 100</span></div>}
    {r.tip && <p className="note">{r.tip}</p>}<ul className="result c-green">{r.parts.map((p) => <li key={p.name}><div className="row between"><strong>{p.name}</strong><span className="soft">{p.value ?? p.score}</span></div>{p.score !== undefined && <Bar n={p.score / 100} />}<p className="soft">{p.note}</p></li>)}</ul></section>;
}
export function History({ kind, empty, open }: { kind: Review['kind']; empty: string; open: (r: Review) => void }) {
  const list = useStore((s) => s.data.reviews).filter((r) => r.kind === kind && !r.gone);
  if (!list.length) return <section className="tight"><h2>Over time</h2><p className="soft">{empty}</p></section>;
  return <section className="tight"><h2>Over time</h2>{list[0].score !== undefined && list.length > 1 && <Line label="Score" unit="" points={list.slice(-20).map((r) => ({ x: pretty(r.date, { day: 'numeric', month: 'short' }), y: r.score ?? 0 }))} />}
    <ul className="rows panel">{[...list].reverse().slice(0, 8).map((r) => <li key={r.id}><button className="btn quiet grow" style={{ justifyContent: 'space-between' }} onClick={() => open(r)}><span>{pretty(r.date, { day: 'numeric', month: 'long' })}</span><strong>{r.score ?? 'View'}</strong></button><button className="icon" aria-label="Delete check" onClick={() => { act.hideReview(r); toast('Check deleted', () => act.update('reviews', r.id, { ...r, gone: undefined })); }}><Trash2 size={18} /></button></li>)}</ul></section>;
}

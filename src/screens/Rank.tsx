import { type CSSProperties, useMemo } from 'react';
import { Target, Users } from 'lucide-react';
import { useStore } from '../lib/store';
import { dayScore } from '../lib/score';
import { RANKS, rankOf, xp } from '../lib/rank';
import { Head, Meter, go } from '../ui/kit';

export function Rank() {
  const d = useStore((s) => s.data), total = useMemo(() => xp(d), [d]), { level, next, share } = rankOf(total);
  return <><Head title="Your rank" sub="Every day you log lays a few more bricks." /><div className="split">
    <div className="stack"><div><strong className="huge num">{total.toLocaleString()}</strong><p className="soft">{next ? `XP so far. ${(next.xp - total).toLocaleString()} more to ${next.name}.` : 'XP so far. You’ve reached the top.'}</p></div>
    <ol className="wall" reversed aria-label="All ranks">{[...RANKS].reverse().map((r, i) => { const n = RANKS.length - i, now = n === level; return <li key={r.name} className={now ? 'now' : n < level ? 'laid' : ''} style={{ '--c': r.color } as CSSProperties} aria-current={now ? 'step' : undefined}>
      <div><strong>{r.name}</strong><span className="small">{r.note}</span></div><div><strong className="num">{r.xp.toLocaleString()} XP</strong><span className="small">{now ? 'You’re here' : n < level ? 'Laid' : 'Ahead'}</span></div>{now && <span className="bricks" aria-hidden="true">{Array.from({ length: 12 }, (_, k) => <i key={k} className={k < Math.ceil(share * 12) ? 'on' : ''} />)}</span>}</li>; })}</ol></div>
    <section className="stack"><div className="tight"><h2>Today’s XP</h2>{dayScore(d).parts.map((p) => <Meter key={p.label} label={p.label} value={p.earned} of={p.of} text={`${p.earned} of ${p.of}`} area="sky" />)}<p className="small soft">Each day is worth up to 100 XP. Filling in a past day counts too.</p></div>
      <div className="row wrap"><button className="btn" onClick={() => go('friends')}><Users size={18} />Compare with friends</button><button className="btn" onClick={() => go('goals')}><Target size={18} />Set a goal</button></div>
    </section>
  </div></>;
}

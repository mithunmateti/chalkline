import { useMemo } from 'react';
import { Target, Users } from 'lucide-react';
import { useStore } from '../lib/store';
import { dayScore } from '../lib/score';
import { RANKS, rankOf, xp } from '../lib/rank';
import { Bar, Head, Meter, go } from '../ui/kit';
import { Badge } from '../ui/art';

export function Rank() {
  const d = useStore((s) => s.data), total = useMemo(() => xp(d), [d]), { level, rank, next, share } = rankOf(total);
  return <><Head title="Your rank" /><div className="split">
    <section className="stack"><div className="crest"><Badge level={level} size={220} glow /><span className="pill">Level {level} of {RANKS.length}, {rank.name}</span></div>
      <div className="tight c-gold"><p className="label">Current XP</p><strong className="big">{total.toLocaleString()}</strong><Bar n={share} /><p className="small soft">{next ? `${(next.xp - total).toLocaleString()} XP to ${next.name}` : 'You’ve reached the top.'}</p></div>
      <div className="duo"><button className="card" onClick={() => go('friends')}><span className="round"><Users size={18} /></span><strong>Friends</strong><span className="small soft">Compare this week’s points</span></button><button className="card" onClick={() => go('goals')}><span className="round"><Target size={18} /></span><strong>Goals</strong><span className="small soft">Aim for something bigger</span></button></div>
      <div className="panel tight"><h2>Today’s XP</h2>{dayScore(d).parts.map((p) => <Meter key={p.label} label={p.label} value={p.earned} of={p.of} text={`${p.earned} of ${p.of}`} area="green" />)}<p className="small soft">Each day is worth up to 100 XP. Filling in a past day counts too.</p></div>
    </section>
    <section><h2 className="label">All ranks</h2><ol className="ladder" reversed>{[...RANKS].reverse().map((r, i) => { const n = RANKS.length - i, now = n === level; return <li key={r.name} className={now ? 'now' : n < level ? 'past' : ''} aria-current={now ? 'step' : undefined}><span className="thumb"><Badge level={n} size={38} /></span><div className="grow"><strong>{r.name}</strong><p className="small soft">{r.note}</p><p className="small xp" style={{ color: r.color }}>{r.xp.toLocaleString()} XP</p></div><span className="tag">{now ? 'You’re here' : n < level ? 'Passed' : 'Ahead'}</span></li>; })}</ol></section>
  </div></>;
}

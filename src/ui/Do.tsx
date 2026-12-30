import { useEffect, useRef, useState } from 'react';
import type { Move } from '../lib/screen';
import { Breath } from './Breath';
import { Ring } from './kit';

/** One exercise from start to finish: taps for reps, a timer for a plank, a circle for breathing. */
export function Do({ move, n, onDone }: { move: Move; n: number; onDone: () => void }) {
  const [count, setCount] = useState(0), last = useRef(0), ended = useRef(false);
  const end = () => { if (!ended.current) { ended.current = true; onDone(); } };
  if (move === 'Breathe') return <Breath pace="long" onSecond={(s) => s >= n && end()} />;
  if (move === 'Plank') return <Plank n={n} onDone={end} />;
  // Half a second between taps, so a shaky finger or nose counts once.
  const tap = () => { const now = Date.now(); if (now - last.current < 500) return; last.current = now; setCount(count + 1); if (count + 1 >= n) end(); };
  return <><button className="rep" onClick={tap} aria-label={`Count one. ${count} of ${n} ${move.toLowerCase()}`}><strong aria-hidden="true">{count}</strong><span aria-hidden="true">of {n} {move.toLowerCase()}</span></button><p className="soft">{move === 'Push-ups' ? 'Put your phone under you and tap with your nose.' : 'Tap once for each one.'}</p></>;
}
function Plank({ n, onDone }: { n: number; onDone: () => void }) {
  const [s, setS] = useState(-5);
  useEffect(() => { const t0 = Date.now(), t = setInterval(() => setS(Math.floor((Date.now() - t0) / 1000) - 5), 200); return () => clearInterval(t); }, []);
  useEffect(() => { if (s >= n) onDone(); }, [s]);
  return <><Ring size={260} width={10} n={Math.max(0, s) / n} label="Plank progress"><strong className="clock" role="timer">{s < 0 ? -s : Math.max(0, n - s)}</strong></Ring><p className="soft">{s < 0 ? 'Get into position.' : 'Hold it. Keep breathing.'}</p></>;
}

import { useEffect, useState } from 'react';

export type Pace = 'long' | 'box';
/** No long holds: these are the gentle patterns, safe to stop at any point. */
export const PACES: Record<Pace, { name: string; hint: string; steps: [string, number, number][] }> = {
  long: { name: 'Long breath out', hint: 'In for 4, out for 6. Good for winding down.', steps: [['Breathe in', 4, 1], ['Breathe out', 6, 0.45]] },
  box: { name: 'Box', hint: 'In, hold, out, hold, 4 seconds each. Good before something hard.', steps: [['Breathe in', 4, 1], ['Hold', 4, 1], ['Breathe out', 4, 0.45], ['Hold', 4, 0.45]] },
};
/** A circle that grows and shrinks, with the same thing in words and numbers. */
export function Breath({ pace, onSecond }: { pace: Pace; onSecond?: (s: number) => void }) {
  const [s, setS] = useState(0), [open, setOpen] = useState(false), { steps } = PACES[pace];
  useEffect(() => { const t0 = Date.now(), t = setInterval(() => setS(Math.floor((Date.now() - t0) / 1000)), 200); return () => clearInterval(t); }, []);
  // Starts small, so the first breath in grows too.
  useEffect(() => { const t = setTimeout(() => setOpen(true), 30); return () => clearTimeout(t); }, []);
  useEffect(() => { onSecond?.(s); }, [s]);
  let at = s % steps.reduce((n, x) => n + x[1], 0), i = 0;
  while (at >= steps[i][1]) at -= steps[i++][1];
  const [word, secs, size] = steps[i];
  return <div className="breath"><i style={{ transform: `scale(${open ? size : 0.45})`, transitionDuration: `${secs}s` }} aria-hidden="true" /><div><strong aria-live="polite">{word}</strong><span aria-hidden="true">{secs - at}</span></div></div>;
}

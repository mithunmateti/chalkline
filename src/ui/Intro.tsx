import { useEffect, useState } from 'react';
import { Badge } from './art';
const SEEN = 'chalkline-intro';
const show = () => { try { if (sessionStorage.getItem(SEEN) || matchMedia('(prefers-reduced-motion: reduce)').matches) return false; sessionStorage.setItem(SEEN, '1'); return true; } catch { return false; } };
/** A chalk line is pulled tight, let go, and leaves its mark. Once per visit; a tap or key skips it. */
export function Intro() {
  const [on, setOn] = useState(show);
  useEffect(() => { if (!on) return; const end = () => setOn(false), t = setTimeout(end, 1900); addEventListener('keydown', end); return () => { clearTimeout(t); removeEventListener('keydown', end); }; }, [on]);
  if (!on) return null;
  return <div className="intro" aria-hidden="true" onClick={() => setOn(false)}><div><svg viewBox="0 0 320 120">
    <g className="dust">{Array.from({ length: 22 }, (_, i) => <circle key={i} cx={14 + i * 14} cy={60} r={1 + (i % 3) * 0.7} style={{ '--y': `${((i * 37) % 46) - 30}px`, '--x': `${((i * 23) % 18) - 9}px` } as React.CSSProperties} />)}</g>
    <path className="string" d="M0 60Q160 -30 320 60" pathLength={1} /></svg><Badge level={7} size={104} /><strong>Chalkline</strong></div></div>;
}

import { useEffect, useRef, useState } from 'react';
import { act, useStore } from '../lib/store';
import { clock, hhmm, hoursOf, mins } from '../lib/day';
import { type Move, amountOf, movesFor, nextAt, sayMove, upper } from '../lib/screen';
import { keepAwake, makeAlarm } from '../lib/sound';
import { lockScreen } from '../lib/platform';
import { Choice, Field, toast } from './kit';
import { Do } from './Do';

/** A bedside clock that keeps the screen on, and rings until an exercise is done. */
export function Alarm() {
  const d = useStore((s) => s.data), b = hoursOf(d.profile), moves = movesFor(d), saved = d.alarm?.move as Move, move = moves.includes(saved) ? saved : moves[0];
  const time = d.alarm?.time ?? (b && mins(b.from) < 12 * 60 ? hhmm(mins(b.from) - 75) : '07:00'), [on, setOn] = useState<ReturnType<typeof makeAlarm> | null>(null);
  const save = (x: { time?: string; move?: Move }) => act.set(() => ({ alarm: { time, move, ...x } }));
  return <><form className="stack narrow" onSubmit={(e) => { e.preventDefault(); save({}); lockScreen(true); setOn(makeAlarm()); }}>
    <Field label="Wake me at"><input className="wake" type="time" required value={time} onChange={(e) => e.target.value && save({ time: e.target.value })} /></Field>
    <Choice<Move> label="It stops when I" value={move} options={moves.map((m) => [m, sayMove(m, amountOf(d, m))])} onChange={(m) => save({ move: m })} />
    <div className="row wrap"><button className="btn main">Set alarm</button><button type="button" className="btn quiet" onClick={() => { const a = makeAlarm(); a.once(); setTimeout(a.stop, 1200); }}>Test the sound</button></div>
    <p className="small soft">It only rings while this screen stays open. Plug your phone in, turn the volume up and turn silent mode off. If you can’t miss it, set your phone’s own alarm too.</p>
  </form>{on && <Bedside time={time} move={move} n={amountOf(d, move)} sound={on} close={(text) => { on.stop(); lockScreen(false); setOn(null); toast(text); }} />}</>;
}
function Bedside({ time, move, n, sound, close }: { time: string; move: Move; n: number; sound: ReturnType<typeof makeAlarm>; close: (text: string) => void }) {
  const [at] = useState(() => nextAt(time)), [now, setNow] = useState(Date.now()), [awake, setAwake] = useState(true), [doing, setDoing] = useState(false), rang = useRef(0), ref = useRef<HTMLDivElement>(null);
  const ringing = now >= at, wait = rang.current ? Math.max(0, 10 - Math.floor((now - rang.current) / 1000)) : 10;
  useEffect(() => { ref.current?.focus(); const t = setInterval(() => setNow(Date.now()), 500), warn = (e: BeforeUnloadEvent) => e.preventDefault(), rest = keepAwake(setAwake); addEventListener('beforeunload', warn); return () => { clearInterval(t); rest(); removeEventListener('beforeunload', warn); sound.stop(); }; }, []);
  useEffect(() => { if (ringing) { rang.current = Date.now(); sound.ring(); } }, [ringing]);
  return <div className={`lock ${ringing ? '' : 'night'}`} role="dialog" aria-modal="true" aria-label="Alarm" ref={ref} tabIndex={-1}>
    {doing ? <Do move={move} n={n} onDone={() => close('Alarm off. Good morning')} /> : <strong className="clock" role="timer">{new Date(now).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</strong>}
    {!ringing ? <><p className="soft">Rings at {clock(time)}. {awake ? 'Leave this screen open.' : 'This browser can’t keep the screen on, so change your screen timeout to never.'}</p><button className="btn" onClick={() => close('Alarm turned off')}>Turn off alarm</button></>
      : <div className="row wrap">{!doing && <button className="btn main" onClick={() => setDoing(true)}>{upper(sayMove(move, n))}</button>}<button className="btn quiet" disabled={wait > 0} onClick={() => close('Alarm turned off')}>{wait > 0 ? `Stop without it in ${wait} s` : 'Stop without it'}</button></div>}</div>;
}

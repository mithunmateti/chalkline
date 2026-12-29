import { useState } from 'react';
import { Breath, PACES, type Pace } from '../ui/Breath';
import { Choice, Head } from '../ui/kit';

export function Breathe() {
  const [pace, setPace] = useState<Pace>('long'), [mins, setMins] = useState(1), [run, setRun] = useState(false), [left, setLeft] = useState(0), [done, setDone] = useState(false);
  const tick = (s: number) => { setLeft(Math.max(0, mins * 60 - s)); if (s >= mins * 60) { setRun(false); setDone(true); } };
  return <><Head title="Breathe" sub="A minute is enough to slow down." /><div className="narrow stack">
    {run ? <><Breath pace={pace} onSecond={tick} /><p className="soft num" style={{ textAlign: 'center' }}>{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')} left</p><button className="btn" onClick={() => setRun(false)}>Stop</button></>
      : <>{done && <div className="card won" role="status"><h2>That’s it</h2><p className="small">Carry on when you’re ready.</p></div>}
        <Choice<Pace> label="Pattern" value={pace} onChange={setPace} options={(Object.keys(PACES) as Pace[]).map((p) => [p, PACES[p].name])} /><p className="soft">{PACES[pace].hint}</p>
        <Choice label="How long?" value={mins} onChange={setMins} options={[[1, '1 minute'], [3, '3 minutes'], [5, '5 minutes']]} />
        <button className="btn main" onClick={() => { setDone(false); setLeft(mins * 60); setRun(true); }}>Start breathing</button><p className="small soft">Breathe gently. If you feel dizzy, stop and breathe normally.</p></>}
  </div></>;
}

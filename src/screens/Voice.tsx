import { useEffect, useRef, useState } from 'react';
import { Mic, Shuffle, Square } from 'lucide-react';
import { act } from '../lib/store';
import { key } from '../lib/dates';
import { TOPICS, reviewVoice } from '../lib/voice';
import type { Review } from '../lib/types';
import { Head, Ring } from '../ui/kit';
import { History, Result } from '../ui/Reviews';

const MAX = 60;
export function Voice() {
  const [topic, setTopic] = useState(() => Math.floor(Math.random() * TOPICS.length)), [sec, setSec] = useState<number | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [res, setRes] = useState<Pick<Review, 'score' | 'parts' | 'tip'> | null>(null), [url, setUrl] = useState(''), rec = useRef<MediaRecorder | null>(null), timer = useRef(0), alive = useRef(true);
  const off = () => { clearInterval(timer.current); rec.current?.stream.getTracks().forEach((t) => t.stop()); };
  useEffect(() => { alive.current = true; return () => { alive.current = false; off(); }; }, []);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  const listen = async (blob: Blob) => {
    setBusy(true); const ctx = new AudioContext();
    try {
      const sound = await ctx.decodeAudioData(await blob.arrayBuffer()); await new Promise((r) => setTimeout(r, 50));
      const r = reviewVoice(sound.getChannelData(0), sound.sampleRate); if (!alive.current) return;
      setUrl(URL.createObjectURL(blob));
      if (r.ok) { const kept = { score: r.score, parts: r.parts, tip: r.tip }; setRes(kept); act.add('reviews', { date: key(), kind: 'voice', ...kept }); } else setErr(r.reason);
    } catch (e) { console.warn(e); setErr('That recording couldn’t be read. Try again.'); } finally { ctx.close(); setBusy(false); }
  };
  const start = async () => {
    setErr(''); setRes(null); setUrl('');
    try {
      // The browser's clean-up would even out the volume and hide the pauses, so it's off.
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (!alive.current) return stream.getTracks().forEach((t) => t.stop());
      const m = (rec.current = new MediaRecorder(stream)), bits: Blob[] = [], began = Date.now();
      m.ondataavailable = (e) => bits.push(e.data); m.onstop = () => { off(); if (!alive.current) return; setSec(null); listen(new Blob(bits, { type: m.mimeType })); };
      m.start(); setSec(0); timer.current = window.setInterval(() => { const s = Math.floor((Date.now() - began) / 1000); setSec(s); if (s >= MAX && m.state === 'recording') m.stop(); }, 250);
    } catch { setErr('The microphone isn’t available. Allow it for this app in your browser or system settings.'); }
  };
  return <><Head title="Speaking" sub="Speak for up to a minute. It’s all measured on this device." /><div className="split"><section className="panel stack rec">
    <div className="tight"><p className="label" style={{ justifyContent: 'center' }}>Your topic</p><p className="topic">{TOPICS[topic]}</p></div>
    <Ring size={180} width={10} n={(sec ?? 0) / MAX} label="Recording time"><strong className="big" role="timer">{sec === null ? <Mic size={44} aria-hidden="true" /> : `0:${String(Math.min(59, sec)).padStart(2, '0')}`}</strong></Ring>
    {sec === null ? <div className="row wrap" style={{ justifyContent: 'center' }}><button className="btn main" disabled={busy} onClick={start}><Mic size={18} />{busy ? 'Listening back…' : 'Start speaking'}</button><button className="btn" disabled={busy} onClick={() => setTopic((topic + 1) % TOPICS.length)}><Shuffle size={18} />New topic</button></div> : <button className="btn main" onClick={() => rec.current!.stop()}><Square size={16} />Finish</button>}
    {err && <p className="note err" role="alert">{err}</p>}{url && <audio controls src={url} aria-label="Your recording" />}
  </section><aside className="stack">{res && <Result r={res} />}<History kind="voice" empty="Your scores will show up here. Recordings aren’t saved." open={setRes} /><p className="small soft">Pace is an estimate, and it’s tuned for English. The app hears how you speak, not which words you use.</p></aside></div></>;
}

import { useEffect, useState } from 'react';
import { ImageDown, PenLine, Share2 } from 'lucide-react';
import { act, useStore } from '../lib/store';
import { key, pretty } from '../lib/dates';
import { ARC, type Comeback } from '../lib/comeback';
import { ENOUGH, patterns } from '../lib/patterns';
import { Bar, Field, Sheet, toast } from './kit';

/** The buttons under the comeback count, and the note when it's needed. */
export function RunExtras({ run, rough }: { run: Comeback; rough: boolean }) {
  const note = useStore((s) => s.data.profile!.note), [open, setOpen] = useState<'note' | 'card' | null>(null);
  return <>{note && (run.slipped || run.away > 0 || rough) && <blockquote className="letter"><p className="pre">{note.text}</p><footer>From you, {pretty(note.date, { day: 'numeric', month: 'long' })}</footer></blockquote>}
    <div className="row wrap extras"><button className="btn quiet" onClick={() => setOpen('note')}><PenLine size={16} />{note ? 'Your note' : 'Write a note for a bad day'}</button>{run.days > 0 && <button className="btn quiet" onClick={() => setOpen('card')}><Share2 size={16} />Share</button>}</div>
    {open === 'note' && <NoteSheet onClose={() => setOpen(null)} />}{open === 'card' && <CardSheet days={run.days} onClose={() => setOpen(null)} />}</>;
}
function NoteSheet({ onClose }: { onClose: () => void }) {
  const note = useStore((s) => s.data.profile!.note), [text, setText] = useState(note?.text ?? '');
  const save = (n: typeof note) => act.set((d) => ({ profile: { ...d.profile!, note: n } }));
  return <Sheet title="A note for a bad day" onClose={onClose}><form className="stack" onSubmit={(e) => { e.preventDefault(); save({ text: text.trim(), date: key() }); toast('Note saved'); onClose(); }}>
    <p className="soft">Write it while things are going well. It comes back when you miss a day or tap “Rough day”. It’s never sent to an AI or your crew.</p>
    <Field label="What should you hear?"><textarea required rows={5} maxLength={280} placeholder="You’ve done this before. Start with the smallest thing." value={text} onChange={(e) => setText(e.target.value)} /></Field>
    <div className="row wrap"><button className="btn main" disabled={!text.trim()}>Save note</button>{note && <button type="button" className="btn danger" onClick={() => { save(undefined); toast('Note deleted', () => save(note)); onClose(); }}>Delete note</button>}</div></form></Sheet>;
}
/** Draws the picture on this device. It holds the day count and nothing else about the person. */
async function drawCard(days: number): Promise<File> {
  const W = 1080, H = 1350, c = document.createElement('canvas'), g = c.getContext('2d')!, face = '"Bricolage Grotesque Variable", system-ui, sans-serif', done = ((days - 1) % ARC) + 1;
  c.width = W; c.height = H; await Promise.all([document.fonts.load(`800 100px ${face}`), document.fonts.load(`500 40px ${face}`)]).catch(() => {});
  const logo = new Image(); logo.src = './icon-512.png'; await logo.decode();
  g.fillStyle = '#0A0B12'; g.fillRect(0, 0, W, H); g.drawImage(logo, 60, 60, 190, 190); g.textBaseline = 'alphabetic';
  g.fillStyle = '#F6F7F9'; g.font = `700 60px ${face}`; g.fillText('Chalkline', 262, 178);
  g.fillStyle = '#38BDF8'; let size = 620; do g.font = `800 ${size}px ${face}`; while (g.measureText(String(days)).width > W - 160 && (size -= 20)); g.fillText(String(days), 66, 800);
  g.fillStyle = '#F6F7F9'; g.font = `700 76px ${face}`; g.fillText(days === 1 ? 'day of showing up' : 'days of showing up', 80, 930);
  const w = (W - 160 - (ARC - 1) * 9) / ARC; for (let i = 0; i < ARC; i++) { const h = (i + 1) % 5 ? 26 : 64; g.fillStyle = i < done ? '#38BDF8' : '#1F2A3D'; g.fillRect(80 + i * (w + 9), 1080 - h, w, h); }
  g.fillStyle = '#9DA1AE'; g.font = `500 40px ${face}`; g.fillText(/^https:/.test(location.href) && location.hostname !== 'localhost' ? (location.host + location.pathname).replace(/\/(index\.html)?$/, '') : 'Miss one day and you’re still in.', 80, 1230);
  const blob = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('no picture'))), 'image/png'));
  return new File([blob], `chalkline-day-${days}.png`, { type: 'image/png' });
}
function CardSheet({ days, onClose }: { days: number; onClose: () => void }) {
  const [file, setFile] = useState<File | null>(null), [url, setUrl] = useState(''), [bad, setBad] = useState(false);
  useEffect(() => { let u = '', on = true; drawCard(days).then((f) => { if (!on) return; u = URL.createObjectURL(f); setFile(f); setUrl(u); }).catch(() => on && setBad(true)); return () => { on = false; if (u) URL.revokeObjectURL(u); }; }, [days]);
  const can = !!file && !!navigator.canShare?.({ files: [file] });
  // Closing the share menu without choosing anything is not an error.
  const share = () => navigator.share({ files: [file!] }).catch((e: Error) => { if (e.name !== 'AbortError') toast('Sharing didn’t work. Save the picture instead'); });
  return <Sheet title="Share your comeback" onClose={onClose}>{bad ? <p className="note err" role="alert">The picture couldn’t be made. Close this and try again.</p> : <div className="sharecard">{url && <img src={url} alt={`Chalkline: ${days} ${days === 1 ? 'day' : 'days'} of showing up`} />}</div>}
    <p className="small soft">It shows your day count and the app’s web address. Nothing is posted until you choose where.</p>
    <div className="row wrap">{can && <button className="btn main" onClick={share}><Share2 size={18} />Share picture</button>}{url && <a className={`btn ${can ? '' : 'main'}`} href={url} download={file!.name}><ImageDown size={18} />Save picture</a>}</div></Sheet>;
}
/** Which habits go with better days, from the person's own log. */
export function Together() {
  const d = useStore((s) => s.data), found = patterns(d), pct = (n: number) => `${Math.round(n * 100)}%`;
  return <section className="tight" aria-label="What goes together"><h2>What goes together</h2>
    {found.length ? <><ul className="together">{found.map((p) => <li key={p.name}><strong>{p.name}</strong><p className="small soft">How many of your other habits you finish</p>
      <div className="pair c-sky"><span>With it</span><Bar n={p.with} /><b>{pct(p.with)}</b></div><div className="pair"><span>Without</span><Bar n={p.without} /><b>{pct(p.without)}</b></div>
      <p className="small soft">From {p.days[0]} days with it and {p.days[1]} without.</p></li>)}</ul><p className="small soft">These are patterns in your log. They don’t prove one thing causes the other.</p></>
      : <p className="soft">Keep logging. Once a habit has at least {ENOUGH} days done and {ENOUGH} missed, this can show whether the rest of your day goes better with it.</p>}</section>;
}

import { useState } from 'react';
import qrcode from 'qrcode-generator';
import { useStore } from '../lib/store';
import { type Found, TOKEN_URL, look, syncNow, syncToken, turnOff, turnOn, useSync } from '../lib/sync';
import { Field, Sheet, toast } from './kit';

function Qr({ text }: { text: string }) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  const n = q.getModuleCount(); let path = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) path += `M${c + 4} ${r + 4}h1v1h-1z`;
  return <svg viewBox={`0 0 ${n + 8} ${n + 8}`} role="img" aria-label="QR code of your token" style={{ width: 220, background: '#fff', borderRadius: 6 }} shapeRendering="crispEdges"><path d={path} fill="#000" /></svg>;
}
/** The token form, used in Settings and on the first screen of a new device. */
export function Connect({ fresh }: { fresh?: boolean }) {
  const [token, setToken] = useState(''), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [found, setFound] = useState<Found | null>(null);
  const start = async (f: Found, how: 'use' | 'combine') => { setBusy(true); try { await turnOn(f, how); setFound(null); toast('Sync is on'); } catch (e) { setErr((e as Error).message); } setBusy(false); };
  return <><form className="tight" onSubmit={async (e) => { e.preventDefault(); setBusy(true); setErr(''); try { const f = await look(token.trim()), has = Object.keys(f.remote).length > 0; if (fresh && !has) setErr('That token works, but nothing is synced with it yet. Turn on sync on your other device first.'); else if (has && !fresh) setFound(f); else await start(f, has ? 'use' : 'combine'); } catch (x) { setErr((x as Error).message); } setBusy(false); }}>
    <Field label="GitHub token"><input required type="password" autoComplete="off" autoCapitalize="none" spellCheck={false} value={token} onChange={(e) => setToken(e.target.value)} /></Field>{err && <p className="note err" role="alert">{err}</p>}
    <button className="btn main" style={{ justifySelf: 'start' }} disabled={busy}>{busy ? 'Connecting…' : fresh ? 'Get my log' : 'Turn on sync'}</button></form>
    {found && <Sheet title="There’s already a synced log" onClose={() => setFound(null)}><p>What should happen to the log on this device?</p><button className="btn main" disabled={busy} onClick={() => start(found, 'combine')}>Combine both logs</button><button className="btn" disabled={busy} onClick={() => start(found, 'use')}>Replace this device’s log</button><p className="small soft">Combining merges habits with the same name. Replacing deletes what’s only on this device.</p></Sheet>}</>;
}
export function SyncPanel() {
  const { on, busy, at, error } = useSync(), [show, setShow] = useState(false), ready = useStore((s) => !!s.data.profile);
  if (!ready) return null;
  return <section className="tight"><h2>Sync phone and laptop</h2>
    {on ? <><p className="small soft" role="status">{busy ? 'Syncing…' : at ? `Last synced ${new Date(at).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}. It syncs by itself while Chalkline is open.` : 'Not synced yet.'}</p>{error && <p className="note err" role="alert">{error}</p>}<div className="row wrap"><button className="btn main" disabled={busy} onClick={() => syncNow()}>Sync now</button><button className="btn" onClick={() => setShow(true)}>Add another device</button><button className="btn" onClick={() => { turnOff(); toast('Sync is off on this device'); }}>Turn off</button></div></>
      : <><p className="small soft">Uses your free GitHub account. Your log is encrypted on this device first, so GitHub can’t read it. Coach chat isn’t synced.</p><ol className="small tight" style={{ paddingLeft: 20, gap: 4 }}><li><a href={TOKEN_URL} target="_blank" rel="noreferrer" style={{ color: 'inherit', fontWeight: 700 }}>Create a token on GitHub</a>. Leave only “gist” ticked.</li><li>Set how long it lasts, then press Generate token.</li><li>Copy it and paste it here.</li></ol><Connect /></>}
    {show && <Sheet title="Add another device" onClose={() => setShow(false)}><ol className="tight" style={{ paddingLeft: 20 }}><li>Point your phone’s camera at this code and copy the text it shows.</li><li>Open Chalkline there. On the first screen choose “I already use Chalkline on another device”, or open Settings.</li><li>Paste the text as the GitHub token.</li></ol><div style={{ justifySelf: 'center' }}><Qr text={syncToken()} /></div><p className="small soft">Treat this code like a password. It gives access to your gists and your log.</p></Sheet>}
  </section>;
}

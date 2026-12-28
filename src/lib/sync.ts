import { create } from 'zustand';
import { useStore, validData } from './store';
import { type Log, alignHabits, equal, merge, rebuild, track } from './merge';

/**
 * Syncs through one secret gist on the person's own GitHub account. "Secret" only means unlisted, so the log is
 * encrypted with a key made from the token. Both devices use the same token, and GitHub only ever holds scrambled text.
 */
const API = 'https://api.github.com', FILE = 'chalkline-sync.txt', ABOUT = 'Chalkline sync (encrypted, made by the app)';
export const TOKEN_URL = 'https://github.com/settings/tokens/new?scopes=gist&description=Chalkline%20sync';
const KEY = 'chalkline-sync';
interface Saved { token: string; gist: string; log: Log; at: number }
const read = (): Saved | null => { try { return JSON.parse(localStorage.getItem(KEY) ?? 'null'); } catch { return null; } };
let saved = read();
const write = (s: Saved | null) => { saved = s; if (s) localStorage.setItem(KEY, JSON.stringify(s)); else localStorage.removeItem(KEY); useSync.setState({ on: !!s, at: s?.at ?? 0 }); };
export const useSync = create<{ on: boolean; busy: boolean; at: number; error: string }>(() => ({ on: !!saved, busy: false, at: saved?.at ?? 0, error: '' }));
export const syncToken = () => saved?.token ?? '';

const b64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768)); return btoa(s); };
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const pipe = async (b: Uint8Array<ArrayBuffer>, t: CompressionStream | DecompressionStream) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(t)).arrayBuffer());
async function keyFor(token: string, salt: Uint8Array<ArrayBuffer>) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(token), 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt, info: new TextEncoder().encode('chalkline sync 1') }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
export async function seal(token: string, log: Log) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const body = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyFor(token, salt), await pipe(new TextEncoder().encode(JSON.stringify(log)), new CompressionStream('gzip')));
  return ['chalkline1', b64(salt), b64(iv), b64(new Uint8Array(body))].join('.');
}
export async function unseal(token: string, text: string): Promise<Log> {
  const [v, salt, iv, body] = text.trim().split('.');
  if (v !== 'chalkline1') throw new Error('The synced copy was made by a newer version of Chalkline. Reload this page to update.');
  try { return JSON.parse(new TextDecoder().decode(await pipe(new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, await keyFor(token, unb64(salt)), unb64(body))), new DecompressionStream('gzip')))); }
  catch { throw new Error('This token can’t open the synced copy. Use the same token on every device.'); }
}
async function gh<T>(token: string, path: string, method = 'GET', body?: unknown): Promise<T> {
  let r: Response;
  try { r = await fetch(API + path, { method, cache: 'no-store', signal: AbortSignal.timeout(20000), headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${token}`, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined }); }
  catch { throw new Error('Couldn’t reach GitHub. Your changes are saved here and will sync when you’re back online.'); }
  if (r.status === 401) throw new Error('GitHub didn’t accept the token. Check that you copied all of it. If it has expired, turn sync off and on again with a new one.');
  if (r.status === 403 || r.status === 429) throw new Error('GitHub refused the request. Check that the token has the “gist” permission, or wait a few minutes.');
  if (r.status === 404) throw Object.assign(new Error('GitHub couldn’t find the synced copy. Check that the token has the “gist” permission.'), { missing: true });
  if (!r.ok) throw new Error(`GitHub returned an error (${r.status}). Chalkline will try again.`);
  return r.json();
}
interface Gist { id: string; created_at: string; description: string | null; files: Record<string, { content?: string; truncated?: boolean; raw_url: string }> }
async function find(token: string) {
  const all: Gist[] = [];
  for (let page = 1; page <= 10; page++) { const g = await gh<Gist[]>(token, `/gists?per_page=100&page=${page}`); all.push(...g); if (g.length < 100) break; }
  // Two devices could both create one. Everyone picks the oldest, so they still meet in the same place.
  return all.filter((g) => FILE in g.files).sort((a, b) => a.created_at.localeCompare(b.created_at))[0]?.id ?? '';
}
async function fetchLog(token: string, id: string): Promise<Log> {
  const f = (await gh<Gist>(token, `/gists/${id}`)).files[FILE];
  if (!f) return {};
  return unseal(token, f.truncated || f.content === undefined ? await (await fetch(f.raw_url, { cache: 'no-store' })).text() : f.content);
}
const push = async (token: string, id: string, log: Log) => gh<Gist>(token, id ? `/gists/${id}` : '/gists', id ? 'PATCH' : 'POST', { description: ABOUT, ...(id ? {} : { public: false }), files: { [FILE]: { content: await seal(token, log) } } });

/** Notes local edits with the time they were made, so an edit made offline keeps its real time. */
function note() { if (!saved || !useStore.getState().data.profile) return; const log = track(saved.log, useStore.getState().data); if (!equal(log, saved.log)) write({ ...saved, log }); }
function apply(log: Log) {
  const { data, replace } = useStore.getState(), next = rebuild(log, data);
  if (!validData(next) || !next.profile) throw new Error('The synced copy is damaged, so nothing was changed here.');
  if (!equal(track(log, data, 0), log)) replace(next);
}

let running: Promise<void> | null = null;
export function syncNow(): Promise<void> {
  if (!saved) return Promise.resolve();
  return (running ??= (async () => {
    useSync.setState({ busy: true });
    try {
      note(); const { token } = saved!; let { gist } = saved!, remote: Log = {};
      try { if (gist) remote = await fetchLog(token, gist); } catch (e) { if (!(e as { missing?: boolean }).missing) throw e; gist = ''; }
      if (!gist && (gist = await find(token))) remote = await fetchLog(token, gist);
      if (saved?.token !== token) return;
      note(); const log = merge(saved.log, remote);
      apply(log); write({ ...saved, gist, log });
      if (!equal(log, remote)) { const g = await push(token, gist, log); if (saved?.token === token) write({ ...saved, gist: g.id }); }
      if (saved?.token === token) write({ ...saved, at: Date.now() }); useSync.setState({ error: '' });
    } catch (e) { if (saved) useSync.setState({ error: (e as Error).message }); } finally { running = null; useSync.setState({ busy: false }); }
  })());
}
export type Found = { token: string; gist: string; remote: Log };
export async function look(token: string): Promise<Found> { const gist = await find(token); return { token, gist, remote: gist ? await fetchLog(token, gist) : {} }; }
/** Turns sync on. `use` takes the synced log as it is. `combine` keeps both, and the synced profile wins. */
export async function turnOn({ token, gist, remote }: Found, how: 'use' | 'combine') {
  const { data, replace } = useStore.getState();
  let log: Log = remote;
  if (how === 'combine') { const mine = alignHabits(data, remote); replace(mine); log = merge(track({}, mine, 1), remote); }
  // The first upload happens before anything is switched on, so a token without the gist permission fails here.
  if (!gist) gist = (await push(token, '', log)).id;
  apply(log); write({ token, gist, log, at: 0 }); await syncNow();
}
export const turnOff = () => { write(null); useSync.setState({ error: '' }); };

/** Runs for as long as the app is open: on start, on return, a few seconds after a change, and once a minute. */
export function keepSynced() {
  let soon = 0;
  const stop = useStore.subscribe((s, p) => { if (s.data === p.data || !saved) return; const before = saved.log; note(); if (saved.log !== before) { clearTimeout(soon); soon = window.setTimeout(syncNow, 3000); } });
  const go = () => { if (saved && navigator.onLine) { clearTimeout(soon); syncNow(); } };
  const shown = () => { if (document.visibilityState === 'visible' || soon) go(); };
  const every = setInterval(() => document.visibilityState === 'visible' && go(), 60000);
  // Another open tab may have synced. Take its copy instead of working from an old one.
  const tab = (e: StorageEvent) => { if (e.key === KEY) { saved = read(); useSync.setState({ on: !!saved, at: saved?.at ?? 0 }); } };
  addEventListener('online', go); document.addEventListener('visibilitychange', shown); addEventListener('storage', tab); go();
  return () => { stop(); clearInterval(every); clearTimeout(soon); removeEventListener('online', go); document.removeEventListener('visibilitychange', shown); removeEventListener('storage', tab); };
}

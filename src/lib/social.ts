import { useStore } from './store';
import { weekPoints } from './score';
import { key, weekStart } from './dates';

export interface Friend { name: string; code: string; points: number; me?: boolean }
export interface Challenge { id: string; title: string; unit: string; target: number; ends: string; people: { name: string; code: string; value: number }[] }
export interface Social { friends: Friend[]; challenges: Challenge[] }

async function call<T>(path: string, body: unknown = {}, server = useStore.getState().server): Promise<T> {
  if (location.protocol === 'https:' && /^http:\/\/(?!localhost|127\.0\.0\.1)/i.test(server.url)) throw new Error('The web app can only reach servers that start with https://. Browsers block plain http addresses.');
  let r: Response;
  try {
    r = await fetch(server.url.replace(/\/+$/, '') + path, { method: 'POST', signal: AbortSignal.timeout(12000), headers: { 'content-type': 'application/json', authorization: `Bearer ${server.token}` }, body: JSON.stringify(body) });
  } catch { throw new Error('Couldn’t reach your server. Check the address, and that it’s running.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `The server returned an error (${r.status}).`);
  return j as T;
}
export async function join(url: string, name: string) {
  const s = await call<{ token: string; code: string }>('/join', { name }, { url, token: '', code: '' });
  useStore.getState().setServer({ url, ...s });
}
export const load = () => { const d = useStore.getState().data; return call<Social>('/social', { points: weekPoints(d), week: weekStart(key()) }); };
export const befriend = (code: string) => call('/friend', { code });
export const createChallenge = (c: { title: string; unit: string; target: number; ends: string; codes: string[] }) => call('/challenge', c);
export const logChallenge = (id: string, value: number) => call('/challenge/log', { id, value });

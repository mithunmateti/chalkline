import { afterAll, beforeAll, expect, it } from 'vitest';
// @ts-expect-error plain JS module
import { start } from '../server/server.mjs';
let s: { port: number; close: () => void };
beforeAll(async () => { s = await start({ port: 0, db: ':memory:', host: '127.0.0.1' }); }); afterAll(() => s.close());
const post = async (p: string, b: unknown, t = '') => { const r = await fetch(`http://127.0.0.1:${s.port}${p}`, { method: 'POST', headers: { authorization: `Bearer ${t}` }, body: typeof b === 'string' ? b : JSON.stringify(b) }); return { status: r.status, j: await r.json() }; };
it('runs friends, rankings, challenges and sync for two people, and keeps a third out', async () => {
  const [a, b, c] = await Promise.all(['Ana', 'Ben', 'Cy'].map(async (name) => (await post('/join', { name })).j)), week = '2026-03-09';
  expect((await post('/friend', { code: b.code.toLowerCase() }, a.token)).status).toBe(200); await post('/friend', { code: b.code }, a.token);
  expect((await post('/friend', { code: a.code }, a.token)).status).toBe(400); expect((await post('/friend', { code: 'NOPE' }, a.token)).status).toBe(404);
  await post('/social', { points: 200, week }, b.token); const soc = (await post('/social', { points: 150, week }, a.token)).j;
  expect(soc.friends).toEqual([{ name: 'Ben', code: b.code, points: 200, me: false }, { name: 'Ana', code: a.code, points: 150, me: true }]);
  expect((await post('/social', { points: 0, week: '2026-03-16' }, a.token)).j.friends.every((f: { points: number }) => f.points === 0)).toBe(true);
  const { id } = (await post('/challenge', { title: 'Push-ups', unit: 'reps', target: 100, ends: '2026-03-20', codes: [b.code, c.code] }, a.token)).j;
  expect((await post('/challenge/log', { id, value: 40 }, b.token)).status).toBe(200); expect((await post('/challenge/log', { id, value: 40 }, c.token)).status).toBe(404);
  const ch = (await post('/social', { points: 0, week }, a.token)).j.challenges[0]; expect(ch.people.map((p: { name: string; value: number }) => [p.name, p.value])).toEqual([['Ben', 40], ['Ana', 0]]);
  expect((await post('/push', { data: { x: 1 }, changedAt: 200 }, a.token)).status).toBe(200); expect((await post('/push', { data: { x: 0 }, changedAt: 100 }, a.token)).status).toBe(409);
  expect((await post('/pull', {}, a.token)).j).toEqual({ changedAt: 200, data: { x: 1 } }); expect((await post('/pull', {}, b.token)).j.data).toBeNull();
});
it('rejects bad input without falling over', async () => {
  expect((await post('/pull', {}, 'wrong')).status).toBe(401); expect((await post('/pull', {})).status).toBe(401); expect((await post('/join', '{oops')).status).toBe(400); expect((await post('/join', { name: ' ' })).status).toBe(400);
  expect((await post('/constructor', {})).status).toBe(404); expect((await post('/join', 'null')).status).toBe(400); expect((await fetch(`http://127.0.0.1:${s.port}/`)).status).toBe(200);
});

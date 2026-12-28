// Optional sync and friends server. No dependencies: needs only Node 22.13 or newer.
//   node server/server.mjs          (PORT and DB can be set in the environment)
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes, randomUUID } from 'node:crypto';

const MAX = 5_000_000;
const hash = (t) => createHash('sha256').update(t).digest('hex');
const fail = (status, error) => Object.assign(new Error(error), { status });
const text = (v, max, name) => { if (typeof v !== 'string' || !v.trim() || v.trim().length > max) throw fail(400, `${name} must be 1 to ${max} characters.`); return v.trim(); };
const num = (v, max, name) => { if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > max) throw fail(400, `${name} must be between 0 and ${max}.`); return v; };
const day = (v) => { if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw fail(400, 'That date isn’t valid.'); return v; };

export function start({ port = 8787, db: file = 'chalkline.db', host = '0.0.0.0' } = {}) {
  const db = new DatabaseSync(file);
  db.exec(`pragma foreign_keys=on; pragma journal_mode=wal;
    create table if not exists users(id text primary key, name text not null, code text unique not null, token text unique not null, points real not null default 0, week text not null default '', data text, changed integer not null default 0);
    create table if not exists friends(a text not null references users(id) on delete cascade, b text not null references users(id) on delete cascade, primary key(a,b));
    create table if not exists challenges(id text primary key, title text not null, unit text not null, target real not null, ends text not null);
    create table if not exists entries(challenge text not null references challenges(id) on delete cascade, user text not null references users(id) on delete cascade, value real not null default 0, primary key(challenge,user));
    create index if not exists entries_user on entries(user);`);
  const q = (sql) => db.prepare(sql);
  const hits = new Map();
  const limited = (ip, max) => { const m = Math.floor(Date.now() / 60000), k = `${ip}:${max}`, h = hits.get(k); if (!h || h.m !== m) { if (hits.size > 5000) hits.clear(); hits.set(k, { m, n: 1 }); return false; } return ++h.n > max; };

  const routes = {
    '/join': (_, b) => {
      const token = randomBytes(24).toString('base64url'), code = randomBytes(5).toString('hex').toUpperCase();
      q('insert into users(id,name,code,token) values(?,?,?,?)').run(randomUUID(), text(b.name, 40, 'Name'), code, hash(token));
      return { token, code };
    },
    '/me': (u) => ({ code: u.code, name: u.name }),
    '/pull': (u) => ({ changedAt: u.changed, data: u.data ? JSON.parse(u.data) : null }),
    '/push': (u, b) => {
      if (!b.data || typeof b.data !== 'object') throw fail(400, 'There is no data to save.');
      const at = num(b.changedAt, Date.now() + 86400000, 'Time');
      if (at < u.changed) throw fail(409, 'Another device saved newer data. Sync again.');
      q('update users set data=?, changed=? where id=?').run(JSON.stringify(b.data), at, u.id); return {};
    },
    '/social': (u, b) => {
      const week = day(b.week);
      q('update users set points=?, week=? where id=?').run(num(b.points, 700, 'Points'), week, u.id);
      const friends = q('select id,name,code,case when week=? then points else 0 end points from users where id=? or id in (select b from friends where a=?) order by points desc, name').all(week, u.id, u.id)
        .map(({ id, ...f }) => ({ ...f, me: id === u.id }));
      const challenges = q('select c.* from challenges c join entries e on e.challenge=c.id where e.user=? order by c.ends desc limit 30').all(u.id)
        .map((c) => ({ ...c, people: q('select u.name,u.code,e.value from entries e join users u on u.id=e.user where e.challenge=? order by e.value desc').all(c.id) }));
      return { friends, challenges };
    },
    '/friend': (u, b) => {
      const f = q('select id from users where code=?').get(text(b.code, 20, 'Code').toUpperCase());
      if (!f) throw fail(404, 'No one has that code. Check it with your friend.');
      if (f.id === u.id) throw fail(400, 'That’s your own code.');
      for (const [x, y] of [[u.id, f.id], [f.id, u.id]]) q('insert or ignore into friends values(?,?)').run(x, y);
      return {};
    },
    '/challenge': (u, b) => {
      const id = randomUUID(), target = num(b.target, 1e6, 'Target');
      if (!target) throw fail(400, 'Target must be more than 0.');
      if (!Array.isArray(b.codes) || b.codes.length > 20) throw fail(400, 'Pick up to 20 friends.');
      const title = text(b.title, 60, 'Title'), unit = text(b.unit, 20, 'Unit'), ends = day(b.ends);
      const ids = b.codes.map((c) => q('select id from users where code=? and id in (select b from friends where a=?)').get(String(c), u.id)?.id).filter(Boolean);
      q('insert into challenges values(?,?,?,?,?)').run(id, title, unit, target, ends);
      for (const x of new Set([u.id, ...ids])) q('insert into entries(challenge,user) values(?,?)').run(id, x);
      return { id };
    },
    '/challenge/log': (u, b) => {
      const r = q('update entries set value=? where challenge=? and user=?').run(num(b.value, 1e6, 'Amount'), String(b.id), u.id);
      if (!r.changes) throw fail(404, 'You’re not in that challenge.');
      return {};
    },
  };

  const server = createServer(async (req, res) => {
    const send = (status, body) => { res.writeHead(status, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type', 'access-control-allow-methods': 'POST', 'access-control-allow-private-network': 'true', 'cache-control': 'no-store' }); res.end(JSON.stringify(body)); };
    try {
      if (req.method === 'OPTIONS') return send(200, {});
      const route = Object.hasOwn(routes, req.url) ? routes[req.url] : null;
      if (req.method === 'GET' && req.url === '/') return send(200, { ok: true });
      if (req.method !== 'POST' || !route) throw fail(404, 'Not found.');
      const ip = req.socket.remoteAddress;
      if (limited(ip, 240) || (req.url === '/join' && limited(ip, 10))) throw fail(429, 'Too many requests. Wait a minute.');
      const chunks = []; let size = 0;
      for await (const c of req) { size += c.length; if (size > MAX) throw fail(413, 'That’s too much data.'); chunks.push(c); }
      let body; try { body = JSON.parse(Buffer.concat(chunks).toString() || '{}'); } catch { throw fail(400, 'That request wasn’t valid JSON.'); }
      let user = null;
      if (req.url !== '/join') {
        user = q('select * from users where token=?').get(hash((req.headers.authorization ?? '').replace(/^Bearer /, '')));
        if (!user) throw fail(401, 'This device isn’t signed in to the server.');
      }
      send(200, route(user, body ?? {}));
    } catch (e) { if (!e.status) console.error(e); send(e.status ?? 500, { error: e.status ? e.message : 'Something broke on the server.' }); }
  });
  return new Promise((ok) => server.listen(port, host, () => ok({ port: server.address().port, close: () => { server.close(); server.closeAllConnections(); db.close(); } })));
}
if (process.argv[1] && import.meta.filename === process.argv[1]) {
  const s = await start({ port: Number(process.env.PORT) || 8787, db: process.env.DB || 'chalkline.db' });
  console.log(`Chalkline server on port ${s.port}`);
}

import type { Data } from './types';

/**
 * The log as a flat set of records, each with the time it last changed. Merging keeps the newer copy of each
 * record, so the result is the same whichever device merges first, and an overwritten upload heals itself.
 * A null value marks something deleted. Coach chat and the colour theme stay on each device.
 */
export type Log = Record<string, { t: number; v: unknown }>;
const LISTS = ['habits', 'meals', 'workouts', 'goals', 'focus', 'posture', 'reviews', 'fit', 'earned', 'locks'] as const;
const KINDS = new Set<string>([...LISTS, 'profile', 'targets', 'checks', 'weights', 'blocklist', 'easy', 'limit']);

export function flatten(d: Data): Record<string, unknown> {
  const out: Record<string, unknown> = { targets: d.targets, limit: d.limit ?? 60 };
  if (d.profile) out.profile = d.profile;
  for (const k of LISTS) for (const x of d[k] ?? []) out[`${k}/${x.id}`] = x;
  for (const [day, c] of Object.entries(d.checks)) for (const [h, n] of Object.entries(c)) out[`checks/${day}/${h}`] = n;
  for (const [day, ids] of Object.entries(d.easy ?? {})) out[`easy/${day}`] = ids;
  for (const w of d.weights) out[`weights/${w.date}`] = w.kg;
  for (const b of d.blocklist) out[`blocklist/${b}`] = true;
  return out;
}
/** Key order can differ between devices, so records are compared in a fixed order. */
const same = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
  const x = a as Record<string, unknown>, y = b as Record<string, unknown>, ks = Object.keys(x).filter((k) => x[k] !== undefined);
  return ks.length === Object.keys(y).filter((k) => y[k] !== undefined).length && ks.every((k) => same(x[k], y[k]));
};
/** Stamps whatever changed since the last look. `now` never goes backwards for a record, even if a clock does. */
export function track(log: Log, d: Data, now = Date.now()): Log {
  const flat = flatten(d), next: Log = { ...log };
  for (const [k, v] of Object.entries(flat)) if (!log[k] || !same(log[k].v, v)) next[k] = { t: Math.max(now, (log[k]?.t ?? 0) + 1), v };
  for (const k of Object.keys(log)) if (log[k].v !== null && !(k in flat) && KINDS.has(k.split('/')[0])) next[k] = { t: Math.max(now, log[k].t + 1), v: null };
  // Records of a kind this version doesn't know belong to a newer one, and are passed along untouched.
  return next;
}
export function merge(a: Log, b: Log): Log {
  const out: Log = { ...a };
  for (const [k, y] of Object.entries(b)) {
    const x = out[k];
    // Versions from before reviews existed report them as deleted. Real deletions carry a `gone` mark instead.
    if (k.startsWith('reviews/') && x && (x.v === null) !== (y.v === null)) { if (x.v === null) out[k] = y; continue; }
    // A tie is settled by content, so both devices settle it the same way.
    if (!x || y.t > x.t || (y.t === x.t && !same(x.v, y.v) && JSON.stringify(y.v) > JSON.stringify(x.v))) out[k] = y;
  }
  return out;
}
export const equal = (a: Log, b: Log) => { const ks = Object.keys(a); return ks.length === Object.keys(b).length && ks.every((k) => b[k] && a[k].t === b[k].t && same(a[k].v, b[k].v)); };

/** Rebuilds the app's data from the records, keeping the order things already had on this device. */
export function rebuild(log: Log, d: Data): Data {
  const live = Object.entries(log).filter(([, r]) => r.v !== null), out: Data = { ...d, checks: {}, easy: {}, weights: [], blocklist: [] };
  const got: Record<string, { id: string; date?: string }[]> = Object.fromEntries(LISTS.map((k) => [k, []]));
  out.profile = null;
  for (const [k, { v }] of live) {
    const [kind, a] = k.split('/'), rest = k.slice(kind.length + 1);
    if (kind === 'profile') out.profile = v as Data['profile'];
    else if (kind === 'targets') out.targets = v as Data['targets'];
    else if (kind === 'limit') out.limit = v as number;
    else if (kind === 'checks') { const h = rest.slice(a.length + 1); (out.checks[a] ??= {})[h] = v as number; }
    else if (kind === 'easy') out.easy[rest] = v as string[];
    else if (kind === 'weights') out.weights.push({ date: rest, kg: v as number });
    else if (kind === 'blocklist') out.blocklist.push(rest);
    else if (got[kind]) got[kind].push(v as { id: string });
  }
  for (const k of LISTS) {
    const at = new Map(((d[k] ?? []) as { id: string }[]).map((x, i) => [x.id, i]));
    got[k].sort((x, y) => (x.date && y.date && x.date !== y.date ? x.date.localeCompare(y.date) : (at.get(x.id) ?? 1e9) - (at.get(y.id) ?? 1e9)));
    (out as unknown as Record<string, unknown>)[k] = got[k];
  }
  const seen = new Map(d.blocklist.map((b, i) => [b, i]));
  out.blocklist.sort((x, y) => (seen.get(x) ?? 1e9) - (seen.get(y) ?? 1e9));
  out.weights.sort((x, y) => x.date.localeCompare(y.date));
  return out;
}
/** Before two separate logs are combined: habits with the same name become one, so nothing shows up twice. */
export function alignHabits(d: Data, remote: Log): Data {
  const theirs = new Map(Object.entries(remote).filter(([k, r]) => k.startsWith('habits/') && r.v).map(([, r]) => r.v as Data['habits'][number]).filter((h) => !h.archived).map((h) => [h.name.trim().toLowerCase(), h]));
  const ids = new Map(d.habits.filter((h) => !h.archived && theirs.has(h.name.trim().toLowerCase())).map((h) => [h.id, theirs.get(h.name.trim().toLowerCase())!]));
  return { ...d, habits: d.habits.map((h) => { const t = ids.get(h.id); return t ? { ...t, created: h.created < t.created ? h.created : t.created } : h; }), checks: Object.fromEntries(Object.entries(d.checks).map(([day, c]) => [day, Object.fromEntries(Object.entries(c).map(([h, n]) => [ids.get(h)?.id ?? h, n]))])), easy: Object.fromEntries(Object.entries(d.easy ?? {}).map(([day, k]) => [day, k.map((h) => ids.get(h)?.id ?? h)])) };
}

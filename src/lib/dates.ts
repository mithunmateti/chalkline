const pad = (n: number) => String(n).padStart(2, '0');
/** Local calendar day, never UTC, so a late-night check-in lands on the right day. */
export const key = (d: Date = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** Noon avoids daylight-saving edges when adding days. */
export const parse = (k: string) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (k: string, n: number) => { const d = parse(k); d.setDate(d.getDate() + n); return key(d); };
export const weekday = (k: string) => parse(k).getDay();
export const lastDays = (n: number, end = key()) => Array.from({ length: n }, (_, i) => addDays(end, i - n + 1));
export const weekStart = (k: string) => addDays(k, -((weekday(k) + 6) % 7));
export const pretty = (k: string, o: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }) => parse(k).toLocaleDateString(undefined, o);
export const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const uid = () => crypto.randomUUID();

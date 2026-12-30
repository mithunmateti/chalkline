// Uses the live web app on a device, then syncs that device with a second "laptop" browser, both ways.
//   node e2e/devices.cjs iphone|android|windows   (BASE changes the address, PHOTO is a full-body picture)
// GitHub itself is replaced by a small stand-in inside the page. Encryption and merging are the real thing.
const pw = require('playwright'), fs = require('node:fs'), assert = require('node:assert'), { spawn, execFileSync } = require('node:child_process');
const kind = process.argv[2], BASE = process.env.BASE || 'https://mithunmateti.github.io/chalkline/', sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync('shots', { recursive: true });
const lit = (s) => (s.includes("'") ? `"${s}"` : `'${s}'`);
const X = { btn: (n) => `//button[normalize-space(.)=${lit(n)} or @aria-label=${lit(n)}]`, field: (n) => `//label[contains(@class,'field')][starts-with(normalize-space(.),${lit(n)})]//*[self::input or self::textarea]` };

async function playwrightDriver(page, done) {
  page.setDefaultTimeout(20000);
  return { js: (body, ...a) => page.evaluate(([b, args]) => new Function(...args.map((_, i) => 'a' + i), b)(...args), [body, a]), open: (u) => page.goto(u), reload: () => page.reload(), click: (x) => page.locator('xpath=' + x).first().click(), type: (x, t) => page.locator('xpath=' + x).first().fill(t), shot: (n) => page.screenshot({ path: `shots/${n}.png` }), close: done };
}
async function iphoneDriver() {
  const all = JSON.parse(execFileSync('xcrun', ['simctl', 'list', 'devices', 'available', '-j'])).devices;
  const phones = Object.entries(all).filter(([k]) => k.includes('iOS')).sort(([a], [b]) => b.localeCompare(a, undefined, { numeric: true })).flatMap(([k, v]) => v.filter((d) => d.name.startsWith('iPhone')).map((d) => ({ ...d, os: k.split('.').pop() })));
  const d = phones[0]; console.log('Simulator:', d.name, d.os);
  try { execFileSync('xcrun', ['simctl', 'boot', d.udid]); } catch { /* already on */ }
  execFileSync('xcrun', ['simctl', 'bootstatus', d.udid, '-b'], { stdio: 'ignore', timeout: 400000 });
  // Open the Simulator app and Safari first: on a cold Mac they take longer than safaridriver is willing to wait.
  try { execFileSync('open', ['-a', 'Simulator', '--args', '-CurrentDeviceUDID', d.udid]); } catch (e) { console.log('open:', e.message); }
  for (let i = 0; i < 40; i++) { try { execFileSync('pgrep', ['-x', 'Simulator']); break; } catch { await sleep(3000); } }
  await sleep(20000);
  for (let i = 0; i < 5; i++) try { execFileSync('xcrun', ['simctl', 'openurl', d.udid, BASE], { timeout: 90000 }); break; } catch (e) { console.log('openurl:', e.message.slice(0, 200)); await sleep(10000); }
  await sleep(25000); try { execFileSync('xcrun', ['simctl', 'io', d.udid, 'screenshot', 'shots/iphone-0-safari.png'], { stdio: 'ignore', timeout: 60000 }); } catch { /* no picture */ }
  const srv = spawn('safaridriver', ['-p', '4723'], { stdio: 'inherit' }); await sleep(3000);
  const call = async (m, p, b) => { const r = await fetch('http://localhost:4723' + p, { method: m, headers: { 'content-type': 'application/json' }, body: b ? JSON.stringify(b) : undefined, signal: AbortSignal.timeout(240000) }), j = await r.json(); if (!r.ok) throw new Error(`${p.split('/').pop()}: ${j.value?.error} ${j.value?.message}`); return j.value; };
  let ses, last; for (let i = 0; i < 6 && !ses; i++) try { ses = await call('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'Safari', platformName: 'iOS', 'safari:useSimulator': true, 'safari:deviceUDID': d.udid } } }); } catch (e) { last = e; console.log('session:', e.message); await sleep(20000); }
  if (!ses) throw last;
  const S = `/session/${ses.sessionId}`, js = (script, ...args) => call('POST', S + '/execute/sync', { script: `return (function(${args.map((_, i) => 'a' + i)}){${script}}).apply(null, arguments)`, args });
  const find = async (x) => { for (let i = 0; ; i++) try { const e = Object.values(await call('POST', S + '/element', { using: 'xpath', value: x }))[0]; await js("a0.scrollIntoView({block:'center'})", { 'element-6066-11e4-a52e-4f735466cecf': e }); return e; } catch (e) { if (i > 25) throw new Error(`not found: ${x} (${e.message})`); await sleep(600); } };
  return { js, name: `${d.name}, ${d.os}`, open: (url) => call('POST', S + '/url', { url }), reload: () => call('POST', S + '/refresh', {}), click: async (x) => call('POST', `${S}/element/${await find(x)}/click`, {}), type: async (x, text) => call('POST', `${S}/element/${await find(x)}/value`, { text }), shot: async (n) => execFileSync('xcrun', ['simctl', 'io', d.udid, 'screenshot', `shots/${n}.png`], { stdio: 'ignore' }), close: async () => { await call('DELETE', S).catch(() => {}); srv.kill(); } };
}
const laptop = async (opts = {}) => { const b = await pw.chromium.launch(opts); return playwrightDriver(await b.newPage({ viewport: { width: 1280, height: 850 } }), () => b.close()); };
const device = { iphone: iphoneDriver, webkit: async () => { const b = await pw.webkit.launch(), c = await b.newContext({ ...pw.devices['iPhone 15'] }); return playwrightDriver(await c.newPage(), () => b.close()); }, windows: () => laptop({ channel: 'msedge' }), android: async () => { const [a] = await pw._android.devices(); console.log('Emulator:', a.model()); const c = await a.launchBrowser(); return playwrightDriver(c.pages()[0] ?? (await c.newPage()), async () => { await c.close(); await a.close(); }); } };

const has = async (d, text, ms = 20000) => { for (const end = Date.now() + ms; ; await sleep(400)) { if (await d.js('return document.body.innerText.includes(a0)', text)) return; if (Date.now() > end) throw new Error(`never saw “${text}”. Page says: ${(await d.js('return document.body.innerText')).replace(/\s+/g, ' ').slice(0, 300)}`); } };
const nav = async (d, id) => { await d.js('location.hash = a0', id); await sleep(500); if (id === 'setup') await d.js("document.querySelectorAll('details.fold').forEach((x) => { x.open = true; })"); };
const ticked = (d, h) => d.js("return document.querySelector('[aria-label=\"' + a0 + ' done\"]')?.getAttribute('aria-pressed')", h);
const STAND_IN = `if (window.__gists) return; window.__gists = {}; const real = window.fetch.bind(window), json = (b, status) => new Response(JSON.stringify(b), { status: status || 200 });
window.fetch = async (u, o) => { u = String(u); o = o || {}; if (!u.startsWith('https://api.github.com')) return real(u, o); const id = u.split('?')[0].split('/')[4]; if (!o.method || o.method === 'GET') return id ? (window.__gists[id] ? json(window.__gists[id]) : json({}, 404)) : json(Object.values(window.__gists)); const b = JSON.parse(o.body), k = id || 'g1', files = {}; for (const f in b.files) files[f] = { content: b.files[f].content, raw_url: '' }; return json(window.__gists[k] = { id: k, created_at: '2026', files }); };`;
const carry = async (from, to) => to.js('Object.assign(window.__gists, JSON.parse(a0))', await from.js('return JSON.stringify(window.__gists)'));

(async () => {
  const results = []; let d, l;
  const step = async (name, fn) => { const t = Date.now(); try { const extra = await fn(); results.push(['pass', name, extra ?? '']); } catch (e) { results.push(['FAIL', name, String(e.message).replace(/\s+/g, ' ').slice(0, 500)]); try { await d?.shot(`${kind}-fail-${results.length}`); } catch { /* no picture */ } } console.log(...results.at(-1), `${Math.round((Date.now() - t) / 1000)}s`); };
  await step('start the device', async () => { d = await device[kind](); return d.name; });
  if (d) {
    const watch = () => d.js("if (!window.__errs) { window.__errs = []; addEventListener('error', (e) => window.__errs.push(e.message)); addEventListener('unhandledrejection', (e) => window.__errs.push(String(e.reason))); }");
    await step('open the site and set up a plan', async () => { for (let i = 0; ; i++) try { await d.open(BASE); break; } catch (e) { if (i > 5) throw e; await sleep(8000); } await has(d, 'What should we call you?'); await watch(); await d.shot(`${kind}-1-start`); await d.type(X.field('What should we call you?'), 'Test'); await d.click(X.btn('Get started')); await d.type(X.field('How old are you?'), '24'); await d.click(X.btn('Next')); await d.click("//button[contains(., 'Something else')]"); for (const b of ['Next', 'Next', 'See my plan', 'Start today']) await d.click(X.btn(b)); await has(d, 'Today’s line'); return d.js('return navigator.userAgent'); });
    await step('tick a habit, and it is still there after a reload', async () => { await d.click(X.btn('Drink water done')); await sleep(900); await d.shot(`${kind}-2-today`); await d.reload(); await has(d, 'Today’s line'); assert.equal(await ticked(d, 'Drink water'), 'true'); await watch(); });
    await step('log a meal', async () => { await nav(d, 'food'); await d.type(X.field('What did you eat?'), '2 eggs and a banana'); await d.click(X.btn('Review meal')); await has(d, 'Check the amounts'); await d.shot(`${kind}-3-meal`); await d.click(X.btn('Log 248 kcal')); await has(d, 'Egg, 100 g'); });
    await step('ask the coach', async () => { await nav(d, 'chat'); await d.click(X.btn('What should I eat next?')); await has(d, 'You have about'); await d.shot(`${kind}-4-coach`); });
    await step('do and save a workout', async () => { await nav(d, 'train'); await d.click(X.btn('Start Legs at home')); await d.click(X.btn('Squat set 1 done')); await d.click(X.btn('Finish workout')); await has(d, 'History'); await has(d, '1 set'); });
    await step('focus session starts and lets you out', async () => { await nav(d, 'focus'); await d.click(X.btn('Start and lock screen')); await has(d, '24:5'); await d.shot(`${kind}-5-focus`); await d.click(X.btn('End early')); await has(d, 'End session'); await d.click(X.btn('End session')); await has(d, 'What are you working on?'); });
    await step('earn screen time, and set the alarm', async () => { await nav(d, 'focus'); await d.click(X.btn('Earn time')); await d.click(X.btn('Squats')); await d.click(X.btn('Do 25 squats for 15 min')); for (let i = 0; i < 25; i++) { await d.js("document.querySelector('.rep').click()"); await sleep(560); } await has(d, 'Close your apps when it reaches zero'); await d.shot(`${kind}-5b-earn`); await d.click(X.btn('Alarm')); await d.click(X.btn('Set alarm')); await has(d, 'Rings at'); await sleep(1500); const awake = !(await d.js('return document.body.innerText')).includes('can’t keep the screen on'); await d.shot(`${kind}-5c-alarm`); await d.click(X.btn('Turn off alarm')); await has(d, 'Wake me at'); return `screen kept on: ${awake}`; });
    await step('posture check on a photo', async () => { await nav(d, 'posture'); await d.click("//button[normalize-space(.)='Front-on']"); await d.js("const b = Uint8Array.from(atob(a0), (c) => c.charCodeAt(0)), t = new DataTransfer(); t.items.add(new File([b], 'p.jpg', { type: 'image/jpeg' })); const i = document.querySelector('input[type=file]'); i.files = t.files; i.dispatchEvent(new Event('change', { bubbles: true }));", fs.readFileSync(process.env.PHOTO).toString('base64')); await has(d, 'This check', 90000); await d.shot(`${kind}-6-posture`); return `score ${await d.js("return document.querySelector('[aria-label=Result] .display').textContent")}`; });
    await step('ready to work offline', async () => { for (let i = 0; i < 20; i++) { if (await d.js('return !!navigator.serviceWorker?.controller')) return; await sleep(1000); } throw new Error('the offline worker never took over'); });
    await step('every screen fits the width', async () => { const wide = []; for (const id of ['today', 'train', 'food', 'coach', 'goals', 'focus', 'posture', 'friends', 'progress', 'setup', 'rank', 'chat', 'outfit', 'physique', 'voice']) { await nav(d, id); if (await d.js('return document.documentElement.scrollWidth > innerWidth')) wide.push(id); } assert.deepEqual(wide, []); return `${await d.js('return innerWidth')}px wide`; });
    await step('sync: device to laptop', async () => {
      await d.js(STAND_IN); await nav(d, 'setup'); await d.type(X.field('GitHub token'), 'ghp_devicetest'); await d.click(X.btn('Turn on sync')); await has(d, 'Last synced'); await d.js("[...document.querySelectorAll('h2')].find((h) => h.textContent.startsWith('Sync')).scrollIntoView()"); await d.shot(`${kind}-7-sync`);
      l = await laptop(); await l.open(BASE); await l.js(STAND_IN); await carry(d, l); await l.click(X.btn('I already use Chalkline on another device')); await l.type(X.field('GitHub token'), 'ghp_devicetest'); await l.click(X.btn('Get my log')); await has(l, 'Today’s line'); assert.equal(await ticked(l, 'Drink water'), 'true'); await nav(l, 'food'); await has(l, 'Egg, 100 g');
    });
    await step('sync: laptop back to device, both edits kept', async () => {
      await nav(d, 'today'); await d.click(X.btn('Stretch done')); await nav(l, 'today'); await l.click(X.btn('Walk outside done')); await sleep(4500);
      await carry(l, d); await nav(d, 'setup'); await d.click(X.btn('Sync now')); await sleep(2500); await carry(d, l); await nav(l, 'setup'); await l.click(X.btn('Sync now')); await sleep(2500);
      for (const [n, p] of [['device', d], ['laptop', l]]) { await nav(p, 'today'); for (const h of ['Drink water', 'Walk outside', 'Stretch']) assert.equal(await ticked(p, h), 'true', `${h} on ${n}`); } await d.shot(`${kind}-8-synced`); await l.shot(`${kind}-9-laptop`);
    });
    await step('no script errors', async () => assert.deepEqual(await d.js('return window.__errs'), []));
  }
  const bad = results.filter((r) => r[0] === 'FAIL').length, text = results.map((r) => r.join(' | ')).join('\n') + `\n${results.length - bad} of ${results.length} passed`;
  // When Android's browser disappears, the system log says whether it crashed or was closed for memory.
  if (bad && kind === 'android') { try { const log = execFileSync('adb', ['logcat', '-d', '-b', 'all'], { maxBuffer: 2 ** 28 }).toString().split('\n').filter((x) => /lowmemorykiller|am_kill|am_proc_died|am_crash|am_low_memory|Fatal signal|has died|Killing \d+|Force stopping|libc\s*:|DEBUG\s*:/.test(x) && /chrom|webview|lowmem|signal|am_low/i.test(x)); console.log('SYSTEM LOG\n' + log.slice(-40).join('\n')); console.log(`::warning title=android system log::${log.slice(-15).join('%0A').slice(0, 3500)}`); } catch (e) { console.log('no system log:', e.message); } }
  console.log(`::${bad ? 'error' : 'notice'} title=${kind} results::${text.replace(/%/g, '%25').replace(/\n/g, '%0A')}`);
  await l?.close().catch(() => {}); await d?.close().catch(() => {}); process.exit(bad ? 1 : 0);
})();

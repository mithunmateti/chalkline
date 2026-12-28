// Checks the web app the way GitHub Pages serves it: under /chalkline/, installable, and usable offline.
const { chromium } = require('playwright'), http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert');
const D = path.join(__dirname, '..', 'dist'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const s = http.createServer((q, r) => { const u = q.url.split('?')[0].replace(/^\/chalkline\//, ''), f = path.join(D, u || 'index.html'); if (!q.url.startsWith('/chalkline/') || !f.startsWith(D) || !fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': T[path.extname(f)] ?? 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
s.listen(0, '127.0.0.1', async () => {
  const b = await chromium.launch(); let code = 1;
  try {
    const c = await b.newContext(), p = await c.newPage(), bad = []; p.setDefaultTimeout(10000); p.on('pageerror', (e) => bad.push(String(e))); p.on('response', (r) => r.status() >= 400 && bad.push(r.url()));
    await p.goto(`http://127.0.0.1:${s.address().port}/chalkline/`); await p.getByLabel('What should we call you?').fill('Ana'); await p.getByRole('button', { name: 'Get started' }).click(); await p.getByLabel('How old are you?').fill('24'); for (const n of ['Next', 'Something else', 'Next', 'Next', 'See my plan', 'Start today']) await p.getByRole('button', { name: n }).click();
    await p.evaluate(() => navigator.serviceWorker.ready); await p.reload(); await p.waitForFunction(() => navigator.serviceWorker.controller);
    const cdp = await c.newCDPSession(p), m = await cdp.send('Page.getAppManifest'); assert.equal(m.errors.length, 0); assert.equal(JSON.parse(m.data).name, 'Chalkline'); assert.deepEqual((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors.filter((e) => e.errorId !== 'in-incognito'), []);
    await p.getByRole('button', { name: 'Drink water done' }).click(); s.close(); s.closeAllConnections(); await c.setOffline(true); await p.reload();
    assert.equal(await p.getByRole('button', { name: 'Drink water done' }).getAttribute('aria-pressed'), 'true'); await p.getByRole('button', { name: 'Settings' }).click(); await p.getByRole('heading', { name: 'Install Chalkline' }).waitFor(); assert.deepEqual(bad, []);
    console.log('web app: pass'); code = 0;
  } catch (e) { console.error('web app: FAIL', e.message); } await b.close(); process.exit(code);
});

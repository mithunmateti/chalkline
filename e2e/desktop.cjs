// Smoke test of the real laptop app. Usage: xvfb-run -a node e2e/desktop.cjs [path to packaged executable]
const { _electron } = require('playwright'), assert = require('node:assert'), os = require('node:os'), fs = require('node:fs'), path = require('node:path');
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'chalkline-')), exe = process.argv[2];
  const app = await _electron.launch({ ...(exe ? { executablePath: exe } : { executablePath: require('electron') }), args: [...(exe ? [] : [path.join(__dirname, '..')]), '--no-sandbox', `--user-data-dir=${dir}`] });
  const p = await app.firstWindow(), kiosk = () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isAlwaysOnTop());
  await p.getByLabel('What should we call you?').fill('Ana'); await p.getByRole('button', { name: 'Get started' }).click(); await p.getByLabel('How old are you?').fill('24'); for (const n of ['Next', 'Something else', 'Next', 'Next', 'See my plan', 'Start today']) await p.getByRole('button', { name: n }).click();
  await p.getByRole('button', { name: 'Focus' }).click(); await p.getByText('On this laptop').waitFor();
  await p.getByRole('button', { name: 'Start and lock screen' }).click(); await p.waitForTimeout(600); assert.equal(await kiosk(), true, 'locked');
  await p.getByRole('button', { name: 'End early' }).click(); await p.getByRole('button', { name: 'End session' }).click({ timeout: 15000 }); await p.waitForTimeout(400); assert.equal(await kiosk(), false, 'unlocked');
  await p.getByRole('button', { name: 'Posture' }).click(); if (process.env.PHOTO) { await p.getByRole('radio', { name: 'Front-on' }).click(); await p.locator('input[type=file]').setInputFiles(process.env.PHOTO); await p.getByText('This check').waitFor({ timeout: 40000 }); }
  assert.equal(await p.evaluate(() => typeof window.require), 'undefined'); await p.reload(); await p.getByRole('heading', { name: 'Posture', level: 1 }).waitFor();
  console.log('desktop app: pass'); await app.close(); try { fs.rmSync(dir, { recursive: true, maxRetries: 5 }); } catch { /* Windows can hold files briefly. */ }
})().catch((e) => { console.error('desktop app: FAIL', e.message); process.exit(1); });

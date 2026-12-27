// node test/live.mjs [address]: opens a running game as a computer and as a phone, starts the game, and takes a picture. Reports failed files and errors.
import { chromium, devices } from 'playwright-core';
const U = process.argv[2] || 'http://localhost:8080/', b = await chromium.launch({ channel: 'chrome' }); let bad = 0;
for (const [n, o] of [['computer', { viewport: { width: 1280, height: 720 } }], ['phone', devices['Pixel 7 landscape']]]) {
  const c = await b.newContext(o), p = await c.newPage(), E = [], T = {}; p.on('pageerror', e => E.push(String(e))); p.on('console', m => m.type() === 'error' && E.push(m.text())); p.on('response', r => { const t = r.headers()['content-type'] || ''; if (r.status() >= 400) E.push(r.status() + ' ' + r.url()); T[t] = (T[t] || 0) + 1; });
  const t0 = Date.now(); await p.goto(U); const ok = await p.waitForFunction(() => !document.getElementById('start').disabled, null, { timeout: 90000 }).then(() => true, () => false), s = (Date.now() - t0) / 1000; if (ok) { await p.evaluate(() => document.getElementById('start').click()); console.log('  longest standstill after Drive:', await p.evaluate(() => new Promise(r => { let l = performance.now(), m = 0; const t = l, f = () => { const n = performance.now(); m = Math.max(m, n - l); l = n; n - t < 20000 ? requestAnimationFrame(f) : r(Math.round(m) + ' ms'); }; requestAnimationFrame(f); }))); }
  const fps = await p.evaluate(() => new Promise(r => { let k = 0; const t = performance.now(), f = () => { k++; performance.now() - t > 3000 ? r(Math.round(k / 3)) : requestAnimationFrame(f); }; requestAnimationFrame(f); }));
  await p.screenshot({ path: `${process.env.OUT || '.'}/live-${n}.png` }); console.log(n, ok ? `starts in ${s.toFixed(1)} s` : 'DOES NOT START', `${fps} frames a second here`, JSON.stringify(T), E.length ? E : 'no errors'); if (!ok || E.length) bad = 1; await c.close();
}
await b.close(); process.exit(bad);

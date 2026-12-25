// Picture bench for the graphics work. Keeps one browser open and answers on :8200.
//   node gfx.js [folder] [port]           start it (serves the game itself on port-77)
//   curl -d '{"views":[["name",x,z,tx,tz,eye,pitch,"day"],...],"out":"/tmp/x","w":1280,"h":720}' localhost:8200/shot
//   curl -d '<javascript>' localhost:8200/eval        runs in the page, `game` is the game
//   curl -X POST localhost:8200/reload[?phone]
// A view with eye 0 uses the chase camera; x,z is then where the car goes and tx,tz where it looks.
const http = require('http'), fs = require('fs'), p = require('path'), { chromium } = require('/opt/node22/lib/node_modules/playwright');
const root = p.resolve(process.argv[2] || p.join(__dirname, '..')), port = +(process.argv[3] || 8200), site = port - 77, T3 = process.env.THREE_DIR || '/tmp/lib/package/build/';
const TY = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png' };
http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u === '/') u = '/index.html'; fs.readFile(p.join(root, p.normalize(u)), (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TY[p.extname(u)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); r.end(d); }); }).listen(site);
let g, logs = [];
async function open(query = '', size = [1280, 720]) {
  if (g) await g.context().close(); logs = []; const c = await br.newContext({ viewport: { width: size[0], height: size[1] } }); g = await c.newPage();
  g.on('console', m => { if (m.type() === 'error' || m.type() === 'warning' || /THREE|GFX/.test(m.text())) logs.push(m.text().slice(0, 1800)); }); g.on('pageerror', e => logs.push('ERR ' + e.stack.slice(0, 900)));
  await c.route(/cdn\.jsdelivr\.net/, r => r.fulfill({ path: T3 + 'three.module.js', contentType: 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' } })); await c.route(/fonts\.g/, r => r.abort());
  const t = Date.now(); await g.goto(`http://localhost:${site}/${query}`); await g.waitForFunction('!document.getElementById("start").disabled||/could not/.test(document.getElementById("start").textContent)', null, { timeout: 60000 }); await g.evaluate(async () => { game.stop(); document.getElementById('start').click(); game.renderer.setPixelRatio(1); game.save.q = 'high'; await game.setTime('day'); });
  return `loaded in ${Date.now() - t} ms\n` + logs.join('\n');
}
async function shot(o) {
  const out = o.out || '/tmp/work/out'; fs.mkdirSync(out, { recursive: true }); if (o.w) await g.setViewportSize({ width: o.w, height: o.h }); const R = [];
  for (const v of o.views) {
    const t = Date.now(), n0 = logs.length, r = await g.evaluate(async ([n, x, z, tx, tz, eye, pitch, time, run]) => {
      const G = game; if (time && G.save.time !== time) await G.setTime(time); G.jump(x, z); const s = G.me.s, th = Math.atan2(-(tx - x), -(tz - z)); if (!eye) { s.th = Math.abs(((s.th - th) % 6.283 + 9.425) % 6.283 - 3.1416) > 1.5 && Math.abs(((s.th - th) % 6.283 + 9.425) % 6.283 - 3.1416) < 4 ? s.th + Math.PI : s.th; } for (let i = 0; i < 20; i++) G.tick(1 / 60); if (run) { G.keys.KeyW = true; for (let i = 0; i < run * 60; i++) G.tick(1 / 60); G.keys.KeyW = false; }
      for (let i = 0; i < 8; i++) G.signs.update(x, z); const X = eye ? { x, z, eye, yaw: th, pitch } : null; G.shotCam = X; G.render(.05); G.render(.016); const i = G.renderer.info.render, k = `${i.calls} calls ${(i.triangles / 1e6).toFixed(2)}M`; const u = G.renderer.domElement.toDataURL('image/jpeg', .92); G.shotCam = null; return [u, k];
    }, v); fs.writeFileSync(`${out}/${v[0]}.jpg`, Buffer.from(r[0].split(',')[1], 'base64')); R.push(`${v[0]} ${Date.now() - t} ms, ${r[1]}`, ...logs.slice(n0));
  } return R.join('\n');
}
let br; (async () => {
  br = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-proxy-server'] });
  br.on('disconnected', () => process.exit(1)); for (const k of ['SIGTERM', 'SIGINT']) process.on(k, () => process.exit(0));
  let busy = Promise.resolve(); http.createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', () => busy = busy.then(async () => { let a; try { if (q.url.startsWith('/shot')) a = await shot(JSON.parse(b)); else if (q.url.startsWith('/eval')) { const n = logs.length; a = JSON.stringify(await g.evaluate(`(async()=>{${b}})()`)) + '\n' + logs.slice(n).join('\n'); } else if (q.url.startsWith('/reload')) a = await open(q.url.slice(7), b ? JSON.parse(b) : undefined); else a = '?'; } catch (e) { a = 'FAILED ' + e.message.slice(0, 1500) + '\n' + logs.slice(-6).join('\n'); } r.end(a + '\n'); })); }).listen(port, () => console.log('ready')); open(process.env.Q || '', process.env.Q ? [844, 390] : undefined).then(console.log, e => console.log('FAILED', e.message, logs.join('\n')));
})();

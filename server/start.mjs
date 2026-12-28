// Runs the built game on this computer, multiplayer included: node start.mjs, then open http://localhost:8080
// Three small servers: the game with its relay, the service that keeps the list of public games, and in front of them the address that you open.
import http from 'node:http'; import net from 'node:net'; import { spawn } from 'node:child_process';
const PORT = +process.env.PORT || 8080, GAME = PORT + 1, LIST = PORT + 2, HOST = '127.0.0.1';
const run = (f, o) => spawn(process.execPath, [f], { env: { ...process.env, NODE_NO_WARNINGS: 1, ...o }, stdio: ['ignore', 'ignore', 'inherit'] });
const kids = [run('dist/relay.cjs', { PORT: GAME, WEB: 'dist/web', ROOMS: `http://${HOST}:${LIST}/inside/rooms` }), run('dist/stats/stats.mjs', { PORT: LIST, DATA: process.env.DATA || 'data', STATIC: 'dist/stats/admin' })];
const from = q => q.socket.remoteAddress || '';
const front = http.createServer((q, r) => {
  const port = /^\/(admin|stats)(\/|$)/.test(q.url.split('?')[0]) ? LIST : GAME;
  const x = http.request({ host: HOST, port, method: q.method, path: q.url, headers: { ...q.headers, 'x-forwarded-for': from(q) } }, y => { r.writeHead(y.statusCode, y.headers); y.pipe(r); });
  x.on('error', () => { if (!r.headersSent) r.writeHead(502); r.end(); }); q.pipe(x);
});
front.on('upgrade', (q, s, head) => {
  const t = net.connect(GAME, HOST, () => { const h = { ...q.headers, 'x-forwarded-for': from(q) }; t.write(`${q.method} ${q.url} HTTP/1.1\r\n${Object.entries(h).map(([k, v]) => `${k}: ${v}`).join('\r\n')}\r\n\r\n`); t.write(head); s.pipe(t).pipe(s); });
  t.on('error', () => s.destroy()); s.on('error', () => t.destroy());
});
front.listen(PORT, () => console.log(`Aphrodite Speed: http://localhost:${PORT}`));
const end = () => { for (const k of kids) k.kill(); process.exit(); }; process.on('SIGINT', end); process.on('SIGTERM', end);

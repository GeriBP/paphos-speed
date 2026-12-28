// A race against one rival who stands somewhere on the map until you talk to him: the pelican at the harbour (pelican.js) and Beerus in Konia (boss.js).
// makeDuel wraps the quests, so the menu, the goal panel, cancelling and the result card work as they do for a quest.
// C says who he is: id, name, title, HOME (x, z, face), PARK (his bike or car: x, z, th), LINE and GATES (made by art/pelicanline.js and art/pelicanline.py), TOP (m/s), FRIENDS (seconds of his lap with friends), gold (seconds for gold there),
// target(clean lap of the player, clean) = his lap in seconds, make(G, HOME) = his model, kind and engine (how the rest of the game sees and hears him), revs (his gears, if he has any), wide (how much wider than a bike), touch (circles along him, reach, share of a push he takes), pull (how much he waits and hurries), and his lines
import * as THREE from 'three';
import { W, uni, groundH, nearRoad } from './world.js';
import { SPECS, newState } from './physics.js';
import { traffic, people, spawnTraffic } from './life.js';
import { makeBubble } from './bubble.js';

const NEAR = 3.4, NEARCAR = 8, STEP = 2, GRID = 14;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot, wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const fmt = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;

export function makeDuel(G, base, C) {
  const { HOME, PARK, LINE, GATES, TOP } = C, wide = C.wide || 0;
  let R = null, T = null, B = null, talks = 0, squawk = 0, panel = null, lap = null, arch = null;
  const Q = base({ ...G, hear: null, stopOthers() { stop(); G.stopOthers(); } }), rec = G.save[C.id] ||= { n: 0, won: 0, best: 0, last: 0 };

  // ---- the track: his racing line made smooth, a sample every two metres with direction, bend, the free room to the right (lo) and left (hi) of it and whether it is on asphalt
  function track() {
    if (T) return T; const P = [], raw = []; for (let i = 0, x = 0, z = 0; i < LINE.length; i += 4) P.push([(x += LINE[i]) / 100, (z += LINE[i + 1]) / 100, LINE[i + 2] / 10, LINE[i + 3] / 10]);
    let left = 0; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], l = hyp(c[0] - b[0], c[1] - b[1]); let s = left; for (; s < l; s += STEP) { const t = s / l, f = k => b[k] + .5 * t * (c[k] - a[k] + t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * (b[k] - c[k]) + d[k] - a[k]))); raw.push({ x: f(0), z: f(1), lo: Math.max(b[2], c[2]), hi: Math.min(b[3], c[3]) }); } left = s - l; }
    const S = raw; S.forEach((q, i) => { const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], l = hyp(b.x - a.x, b.z - a.z) || 1; q.tx = (b.x - a.x) / l; q.tz = (b.z - a.z) / l; const e = nearRoad(q.x, q.z, 7); q.on = !!e && e.k < .4; });
    S.forEach((q, i) => { const a = S[Math.max(0, i - 2)], b = S[Math.min(S.length - 1, i + 2)]; q.k = Math.abs(wrap(Math.atan2(b.tx, b.tz) - Math.atan2(a.tx, a.tz))) / (4 * STEP); });
    const gates = GATES.map(([s, l, r]) => { const q = S[s / STEP]; return { s, l, r, x: q.x, z: q.z, tx: q.tx, tz: q.tz }; }), goal = gates.pop(), end = goal.s;
    return T = { S, end, goal, tail: (S.length - 1) * STEP, len: end - GRID, gates, all: [...gates, goal], pts: S.map(q => [q.x, q.z]) };
  }
  // is this spot in the opening of the gate? A driver who passes beside it has to come back
  const through = (g, x, z) => { const o = (x - g.x) * g.tz - (z - g.z) * g.tx; return Math.abs((x - g.x) * g.tx + (z - g.z) * g.tz) < 3.5 && o < g.l + 1 && o > -g.r - 1; };
  const smp = s => T.S[clamp(Math.round(s / STEP), 0, T.S.length - 1)];
  const spot = (s, o) => { const i = clamp(Math.floor(s / STEP), 0, T.S.length - 2), f = clamp(s / STEP - i, 0, 1), a = T.S[i], b = T.S[i + 1]; return [a.x + (b.x - a.x) * f + a.tz * o, a.z + (b.z - a.z) * f - a.tx * o]; };   // o: metres to the left
  function locate(x, z, from, to) { let b = 0, bd = 1e9; for (let i = clamp(Math.floor(from / STEP), 0, T.S.length - 1), e = clamp(Math.ceil(to / STEP), 0, T.S.length - 1); i <= e; i++) { const q = T.S[i], d = (x - q.x) ** 2 + (z - q.z) ** 2; if (d < bd) { bd = d; b = i; } } const q = T.S[b]; return { s: b * STEP + (x - q.x) * q.tx + (z - q.z) * q.tz, o: (x - q.x) * q.tz - (z - q.z) * q.tx, d: Math.sqrt(bd) }; }
  const curve = (side, dirt) => q => Math.sqrt(side * (q.on ? 1 : dirt) / Math.max(q.k, 1e-3));
  // what a car can do: the speed that a bend allows, the pull at a speed, the braking
  function able(c) {
    const P = Math.max(...(c.tc || [[c.red * .7, c.tq]]).map(([n, q]) => n * q)) / 9.549 * (c.eff || .88) * .87, grip = c.mu * 9.81, side = grip * (c.lat || .7) * (1 + ((c.bite || 1) - 1) * .9) * (1 + (c.pull || 0) * .5 + (c.tuck || 0) * .5) * 1.13, hold = grip * (c.awd === .5 ? .8 : .52), nos = (c.nos || 0) * .3;
    return { bend: curve(side, .8), pull: v => Math.min(hold, P / c.m / Math.max(v, 3)) + nos - .15 - c.drag * v * v / c.m, brake: Math.min(9, grip * .7) };
  }
  // and what he can do: the bike has its own numbers, a car those of its parts. k: how hard he tries
  const HE = C.car ? able(C.car) : { bend: curve(8.2, .85), pull: v => v < 12 ? 6.2 : 4.6, brake: 6.5 }, limit = (q, k) => Math.min(TOP, HE.bend(q)) * k;
  // how long a lap takes at speeds v (one for every sample), with this pull at each speed and this braking. Fills at with the time at every sample, if given
  function lapTime(v, pull, brake, at) { v = [...v]; const end = T.end / STEP | 0; for (let i = v.length - 2; i >= 0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] ** 2 + 2 * brake * STEP)); let u = 0, t = 0, e = 0; for (let i = 0; i < v.length; i++) { if (i * STEP > GRID + (at ? 8 : 0)) { u = Math.min(v[i], Math.sqrt(u * u + 2 * Math.max(0, pull(u)) * STEP)); t += STEP / Math.max(u, 1); } if (at) at.push(t); if (i === end) e = t; } return e; }
  const push = (v, k) => Math.max(0, HE.pull(v)) * k * k, his = (k, at) => lapTime(T.S.map(q => limit(q, k)), v => push(v, k), HE.brake * k, at);
  // a clean, fast lap in a car, from its power, weight, grip and nitrous. Fits test laps that an autopilot drove with the real physics, within 3 % for thirteen cars (tests/pellap.js)
  const clean = c => { const a = able(c); return C.fit[0] + C.fit[1] * lapTime(T.S.map(a.bend), a.pull, a.brake); };
  function paceFor(t) { let a = .7, b = 2; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (his(m) > t) a = m; else b = m; } return (a + b) / 2; }   // how hard he has to ride for a lap of t seconds
  // his lap when nobody is in the way: used in a race with friends, so that everybody sees him in the same place
  function clock() { if (!T.at) his(paceFor(C.FRIENDS), T.at = []); return T.at; }

  // ---- he and what he rides
  function build() {
    Q.build(); const m = C.make(G, HOME); B = { m, s: newState(C.state || C.kind, PARK.x, PARK.z, PARK.th), g: m.ride, kind: C.kind, rival: true, id: C.id, mode: 'home', at: 0, o: 0, v: 0, roll: 0, wob: 0, slow: 0, t: 0, home: 0, turn: 0 }; park();
    if (G.places) G.places.push([C.name, [HOME.x, HOME.z]]);
    panel = makeBubble(G, C.short, C.name);
  }
  const floor = (x, z) => { const r = nearRoad(x, z, 9); return groundH(x, z) + (W.up(x, z, r && r.e.c <= 7 ? r : null) || C.up) + (r && r.k < 0 && r.e.c <= 7 ? 0 : C.up2); };   // up: how high his model stands above the ground
  function show(on) { const i = W.rivals.indexOf(B); if (on && i < 0) W.rivals.push(B); if (!on && i >= 0) W.rivals.splice(i, 1); }
  function park() { B.mode = 'home'; show(false); Object.assign(B.s, { x: PARK.x, z: PARK.z, y: floor(PARK.x, PARK.z), th: PARK.th, pitch: 0, roll: 0, steer: 0, wx: 0, wz: 0, vx: 0, speed: 0, rpm: 0, load: 0 }); B.v = B.roll = B.wob = 0; B.m.mount(false); B.m.him.position.set(HOME.x, HOME.y ?? floor(HOME.x, HOME.z), HOME.z); B.turn = Math.atan2(HOME.x - HOME.face[0], HOME.z - HOME.face[1]); B.m.him.rotation.y = B.turn; pose(0); }
  function mount(s, o) { B.mode = 'ride'; B.at = s; B.o = o; B.v = B.roll = B.wob = B.slow = 0; B.home = 0; B.m.mount(true); const q = smp(s); B.s.th = Math.atan2(-q.tx, -q.tz); put(0); show(true); }
  function put(dt) {                                                       // from the place on the track to the place in the world
    const s = B.s, [x, z] = spot(B.at, B.o), px = s.x, pz = s.z, q = smp(B.at + 1.5), side = dt ? clamp(((B.o - (B.po ?? B.o)) / dt) / Math.max(4, B.v), -.5, .5) : 0; B.po = B.o; const want = Math.atan2(-q.tx, -q.tz) + side, dth = wrap(want - s.th) * (dt ? Math.min(1, dt * 9) : 1); s.th = wrap(s.th + dth);
    s.x = x; s.z = z; s.y = dt ? s.y + (floor(x, z) - s.y) * Math.min(1, dt * 18) : floor(x, z); s.speed = s.vx = B.v; s.wx = -Math.sin(s.th) * B.v; s.wz = -Math.cos(s.th) * B.v; if (dt) { const lean = clamp(Math.atan(B.v * dth / dt / 9.81), -.92, .92); B.roll += (lean - B.roll) * Math.min(1, dt * 6); s.steer = clamp(dth / dt / Math.max(3, B.v) * 1.5, -.5, .5); s.spin += B.v / C.wheel * dt; const h = C.half, f = floor(x - Math.sin(s.th) * h, z - Math.cos(s.th) * h), b = floor(x + Math.sin(s.th) * h, z + Math.cos(s.th) * h); s.pitch += (Math.atan2(f - b, 2 * h) - s.pitch) * Math.min(1, dt * 12); if (hyp(px - x, pz - z) > 6) s.y = floor(x, z); }
  }
  function pose(dt) { const s = B.s; B.t += dt; s.bp += (clamp(-(B.acc || 0) * .006, -.05, .06) - s.bp) * Math.min(1, dt * 6); B.g.position.set(s.x, s.y, s.z); B.m.pose(dt, B, B.mode !== 'home', uni.night.value > .45); }

  // a gate across the road, as wide as the room there is: two posts, a beam and a coloured pane that fades towards the top. No argument: no gate
  function gate(g) {
    if (!arch) { if (!g) return; const pane = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { c: { value: new THREE.Color(C.colour) } }, vertexShader: 'varying float y;void main(){y=position.y+.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float y;uniform vec3 c;void main(){gl_FragColor=vec4(c,.12+.42*(1.-y)*(1.-y));}' }), post = new THREE.MeshBasicMaterial({ color: C.colour }), box = new THREE.BoxGeometry(1, 1, 1); arch = new THREE.Group(); arch.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), pane), ...[0, 1, 2].map(() => new THREE.Mesh(box, post))); G.scene.add(arch); }
    arch.visible = !!g; if (!g || arch.g === g) return; arch.g = g; const w = g.l + g.r, m = (g.l - g.r) / 2, H = g === T.goal ? 6.5 : 5, [pane, a, b, top] = arch.children; arch.position.set(g.x + g.tz * m, 0, g.z - g.tx * m); arch.rotation.y = Math.atan2(-g.tx, -g.tz);
    const y = o => groundH(g.x + g.tz * o, g.z - g.tx * o), y0 = Math.min(y(g.l), y(0), y(-g.r)), h = Math.max(y(g.l), y(0), y(-g.r)) + H; pane.scale.set(w, h - y0, 1); pane.position.y = (h + y0) / 2; for (const [q, x] of [[a, -w / 2], [b, w / 2]]) { q.scale.set(.22, h - y0 + .5, .22); q.position.set(x, (h + y0) / 2 - .25, 0); } top.scale.set(w + .22, .3, .22); top.position.y = h;
  }

  // ---- how he rides: as fast as the next bends allow, round everything that is in the way
  function ride(dt, me) {
    const s = B.s, racing = !!R, pull = racing ? clamp((R.s - B.at) / (R.s < B.at ? 3000 : 1200), C.pull[0], C.pull[1]) : 0, k = racing ? R.pace * (1 + pull) : .5, brk = HE.brake * Math.max(1, k); let lim = 60;
    for (let u = 0; u < 16 + B.v * B.v / 2 / brk; u += STEP * 2) lim = Math.min(lim, Math.sqrt(limit(smp(B.at + u), k) ** 2 + 2 * brk * Math.max(0, u - 3)));
    if (!racing || B.at > T.end) lim = Math.min(lim, Math.sqrt(2 * 5 * Math.max(0, T.tail - B.at - .4)) + .25); B.o += clamp(lane(dt, me, l => lim = Math.min(lim, l)) - B.o, -dt * side(), dt * side());
    if (me) { const c = locate(me.s.x, me.s.z, B.at - 6, B.at + 8), g = c.s - B.at, o = B.o - c.o; if (c.d < 6 && Math.abs(g) < 4 + wide && Math.abs(o) < 2.1 + wide * .5) { const q = smp(B.at); B.o = clamp(B.o + (o >= 0 ? 1 : -1) * dt * 5, Math.min(B.o, q.lo), Math.max(B.o, q.hi)); if (g > .3 && Math.abs(o) < 1.7 + wide * .2) lim = Math.min(lim, Math.max(2, me.s.speed - 1.5)); } }   // side by side with the player: he gives room, and lets go if he is the one behind
    if (wide) scrape(dt);
    if (B.wob > 0) { lim = Math.min(lim, B.v * .985 + .5); B.wob = Math.max(0, B.wob - dt); } const a = clamp((lim - B.v) * 5, -8.5 * Math.max(1, k), push(B.v, k)), v = Math.max(0, B.v + a * dt); B.acc = (v - B.v) / Math.max(dt, .001); B.v = v; B.at += B.v * dt; put(dt);
    B.slow = B.v < .8 && B.at < T.end ? B.slow + dt : 0; if (B.slow > 4) { B.slow = 0; const p = spot(B.at + 9, 0); if (!traffic.some(t => t.e && hyp(t.x - p[0], t.z - p[1]) < 5)) B.at += 9; }   // stuck behind something: he hops past it
    if (B.at >= T.tail - .8) { if (C.stay) B.v = 0; else park(); }          // stay: he waits at the finish until you have gone
  }
  // a car against the traffic: he shoves past and loses speed, and the other driver stops for a moment
  function scrape(dt) {
    const s = B.s, f = [-Math.sin(s.th), -Math.cos(s.th)], q = smp(B.at);
    for (const t of traffic) { if (!t.e) continue; const dx = t.x - s.x, dz = t.z - s.z, a = dx * f[0] + dz * f[1], l = -dx * f[1] + dz * f[0]; if (Math.abs(a) > (t.k === 'bus' ? 7.4 : 4.1) || Math.abs(l) > 1.8 || Math.abs(t.g.position.y - s.y) > 2.5) continue; B.o = clamp(B.o + Math.sign(l || 1) * dt * 9, q.lo - .5, q.hi + .5); B.v *= 1 - dt * 1.6; B.wob = Math.max(B.wob, .15); t.stun = Math.max(t.stun || 0, 1.2); t.v *= 1 - dt * 4; }
  }
  const side = () => Math.min(4.5, .5 + B.v * .3);                         // metres a second he can move across the road
  function lane(dt, me, cap) {
    const s = B.s, near = []; if (B.at > T.end + 20) return C.stay ? clamp(smp(B.at + 10).hi, 0, C.stay) : 0; let E = 6, F = -6; for (let u = 0; u < 6 + B.v * .8; u += STEP * 2) { const q = smp(B.at + u); E = Math.min(E, q.hi); F = Math.max(F, q.lo); }
    const see = (x, z, vx, vz, half, broad) => { const dx = x - s.x, dz = z - s.z; if (dx * dx + dz * dz > 19600) return; const c = locate(x, z, B.at - 10, B.at + 140); if (c.d > 9) return; const w = smp(c.s); const g = c.s - B.at - half - 1.1, v = vx * w.tx + vz * w.tz, t = clamp(g / Math.max(3, B.v - v), 0, 1.3); near.push({ g: g - wide, o: c.o + clamp((vx * w.tz - vz * w.tx) * t, -3, 3), v, w: broad + wide, car: broad > 1, bus: broad > 1.9, me: broad === 1.7 }); };
    for (const t of traffic) if (t.e) see(t.x, t.z, -Math.sin(t.th) * t.v, -Math.cos(t.th) * t.v, t.k === 'bus' ? 5.6 : 2.2, t.k === 'bus' ? 1.95 : 1.65); if (me) see(me.s.x, me.s.z, me.s.wx, me.s.wz, 2.2, 1.7); for (const r of W.rivals) if (r !== B) see(r.s.x, r.s.z, r.s.wx, r.s.wz, 2.2, 1.7); for (const p of people) if (p.L || p.lead?.L) see(p.x + (p.dx || 0), p.z + (p.dz || 0), p.vx || 0, p.vz || 0, .4, .95);
    for (const n of near) if (n.car && !n.me) { const o = B.o - n.o, long = n.bus ? 8.5 : 4; if (n.g > -2 * long + 2 && n.g < .6 && Math.abs(o) < n.w + .15) B.o = clamp(B.o + (o >= 0 ? 1 : -1) * dt * 5, Math.min(B.o, F), Math.max(B.o, E)); }   // beside a car: keep clear of its doors
    let best = 0, cost = 1e9, stop = 60;
    const O = [0, 1, -1, 2, -2, 3, -3, 4.2, -4.2, 5.5, -5.5, E, F]; for (const n of near) if (n.g < 60) O.push(n.o + n.w + .35, n.o - n.w - .35);
    for (const w of O) { const o = clamp(w, F, E); let c = Math.abs(o) * .5, m = 60; for (const n of near) { if (n.g < -5.4) continue; const gap = Math.abs(n.o - o); if (gap > n.w) { if (gap < n.w + .6 && n.g > 0 && n.g < 70) c += .4; if (n.v < -2 && o < n.o && B.o > n.o && n.g < 90) c += 6; if ((B.o - n.o) * (o - n.o) < 0 && n.g > -1 && n.g < (B.v - n.v) * (n.w + gap) / side()) c += 30; continue; } if (n.g < 0) { c += Math.abs(B.o - n.o) < n.w ? 0 : 40; continue; } const close = B.v - n.v; if (close > .4 && n.g < 5 + close * 2.5) { c += 8 + 20 / (1 + n.g * .15); m = Math.min(m, Math.max(0, n.v) + Math.max(0, n.g - 2) * (n.v < 0 ? .4 : .5)); } } if (Math.abs(o - B.o) > .8) c += .6; if (c < cost) { cost = c; best = o; stop = m; } }
    // still in the way while he moves over: he brakes when there is no time left for it
    for (const n of near) { const d = B.o - n.o, close = B.v - n.v; if (n.g < -.5 || close < .4 || Math.abs(d) > n.w) continue; const move = best > B.o ? n.w - d : best < B.o ? n.w + d : 9; if (n.g / close < move / side() + .15) stop = Math.min(stop, Math.max(0, n.v) + Math.max(0, n.g) * .8); }
    cap(stop); return best;
  }
  // the player's car against him: he wobbles, loses time and complains
  function bump(me) {
    const a = me.s, s = B.s; if (Math.abs(a.x - s.x) > 5 || Math.abs(a.z - s.z) > 5 || Math.abs(a.y - s.y) > 2) return; const f = [-Math.sin(a.th), -Math.cos(a.th)], g = [-Math.sin(s.th), -Math.cos(s.th)];
    for (const u of [-1.2, 0, 1.2]) for (const w of C.touch.at) { const dx = a.x + f[0] * u - s.x - g[0] * w, dz = a.z + f[1] * u - s.z - g[1] * w, d = hyp(dx, dz) || .01; if (d >= C.touch.r) continue; const nx = dx / d, nz = dz / d, p = C.touch.r - d; a.x += nx * p * .7; a.z += nz * p * .7; const v = (a.wx - s.wx) * nx + (a.wz - s.wz) * nz;
      if (v < 0) { a.wx -= nx * v * .5; a.wz -= nz * v * .5; if (v < -1.5) a.hit = Math.max(a.hit, -v / 10); if (B.mode === 'ride') { const q = smp(B.at), along = nx * q.tx + nz * q.tz; B.v = Math.max(0, B.v + clamp(v * along * .3, -3, 3)); B.o = clamp(B.o - (nx * q.tz - nz * q.tx) * Math.min(.8, -v * .12) * C.touch.give, Math.min(B.o, q.lo), Math.max(B.o, q.hi)); if (v < -2) { B.wob = Math.max(B.wob, Math.min(.8, -v * .12) * C.touch.give); if (G.now() - squawk > 5) { squawk = G.now(); G.toast(C.BUMP[talks++ % C.BUMP.length], 2); G.beep(210, .18); } } } } return; }
  }

  // ---- talking
  const free = () => B && B.mode === 'home' && !R && !lap;
  function talk() {
    const first = !rec.n, say = first ? C.HELLO[talks ? 1 : 0] : (rec.last ? C.WON : C.LOST)[talks % 2]; talks++; track(); B.m.greet(); G.beep(C.voice || 240, .12);
    panel.show(`${say.slice(1, -1)} ${C.DEAL}`, `${((T?.len || 0) / 1000).toFixed(1)} km. ${rec.n ? `You won ${rec.won} of ${rec.n}, your best ${fmt(rec.best)}` : 'You have not raced him yet'}`, { buttons: [[C.short + 'Go', G.friends?.() ? 'Race him with friends' : 'Race him', accept]] });
  }
  function accept() { panel.close(); if (G.friends?.()) G.raceFriends(C.id); else start(); }
  function action(p, foot, inside, room) { if (free() && !inside && p && hyp(p.x - HOME.x, p.z - HOME.z) < (foot ? NEAR : NEARCAR) && (foot || (p.speed || 0) < 2)) return panel.open ? [G.friends?.() ? 'Race him with friends' : 'Race him', accept] : [`Talk to ${C.him}`, talk]; return Q.action(p, foot, inside, room); }

  // ---- the race
  function start() {
    if (G.friends?.()) return G.raceFriends(C.id); track(); Q.end(); stop(); G.stopOthers();
    const S = T.S, i = GRID / STEP; G.placeCar(S[i].x, S[i].z, S[i + 6].x, S[i + 6].z); for (const t of traffic) if (t.e && hyp(t.x - S[i].x, t.z - S[i].z) < 90) spawnTraffic(t, false);
    R = { cd: 4, t: 0, s: GRID, gate: 0, kind: null, birdT: 0 }; mount(GRID + 1, -1.5 - wide * .3); aim(); G.toast(C.go || 'Follow the blue line', 3);
  }
  function aim() { const g = T.gates[R.gate], f = g || T.goal, a = Math.max(0, ((R.gate ? T.gates[R.gate - 1].s : 0) - 20) / STEP | 0), b = Math.min(T.end, (g ? g.s : T.end) + (g ? 260 : 0)) / STEP | 0; G.setGuide(g ? 'the next gate' : 'the finish', f.x, f.z, 7, Object.assign(T.pts.slice(a, b + 1), { up: .34 }));   // up: high enough to be seen on the pavements that the line crosses
    G.mark(f.x, f.z, 0, 0); gate(f); }
  function race(dt, me) {
    const p = me.s, g = T.gates[R.gate], L = locate(p.x, p.z, R.s - 40, Math.min(R.s + 70, (g ? g.s : T.end) + 40)); if (L.d < 25) R.s = L.s;
    if (g && through(g, p.x, p.z)) { R.gate++; R.s = Math.max(R.s, g.s); G.gate(R.gate, T.gates.length); aim(); } else if (g && L.d < 25 && L.s > g.s + 14 && R.t - (R.miss || -9) > 6) { R.miss = R.t; G.toast('You missed the gate. Turn round and drive through it', 4); G.beep(300, .25); }
    if (!R.birdT && B.at >= T.end) { R.birdT = R.t; G.toast(C.home, 3); } if (R.gate >= T.gates.length && through(T.goal, p.x, p.z)) finish();
  }
  function finish() {
    const t = R.t, won = !R.birdT, gap = won ? 0 : t - R.birdT, behind = Math.round(T.end - B.at), first = !rec.best, best = first || t < rec.best, old = rec.best; rec.n++; if (won) rec.won++; rec.last = won ? 1 : 0; if (best) rec.best = t; G.store(); R = null; gate(); G.clearGuide(); count(''); if (won) G.win(); else G.beep(880, .5);
    const say = won ? C.beaten[rec.won === 1 ? 0 : 1] : C.wins[gap < 4 ? 0 : 1], him = C.him[0].toUpperCase() + C.him.slice(1);
    G.result({ title: won ? `You beat ${C.him}` : `${him} wins`, say, rows: [['Time', fmt(t) + (best ? first ? ', your first' : ', a new best' : `, best ${fmt(old)}`)], won ? ['He was behind by', `${behind} m`] : [`Behind ${C.him}`, `${gap.toFixed(1)} s`], ['Won so far', `${rec.won} of ${rec.n}`]], stars: [[C.made, 1], ['Within 4 seconds of him', won || gap < 4 ? 1 : 0], [`Beat ${C.him}`, won ? 1 : 0]], again: start });
  }
  const count = x => { const e = document.getElementById('count'); if (e) e.textContent = x; };
  function stop(msg) { if (!R) return; R = null; gate(); count(''); G.clearGuide(); park(); if (msg) G.toast(msg, 4); }
  function reset() { if (!R) return Q.reset(); if (R.cd > 1) return true; const w = smp(R.s), [x, z] = spot(R.s, 0); R.to = [x, z, Math.atan2(-w.tx, -w.tz)]; return true; }

  // in a race with friends he rides by the clock of the race
  function withFriends(dt, h) {
    if (!lap) { track(); lap = { h, off: 0, done: false }; clock(); const g = Object.values(h.c.grids || {}); mount(Math.max(GRID, ...g) + 8, 0); lap.s0 = B.at; } const A = T.at, t = h.cd > 0 ? 0 : h.t; let a = 0, b = A.length - 1; while (b - a > 1) { const m = a + b >> 1; if (A[m] <= t) a = m; else b = m; }
    const s = Math.max(lap.s0, (a + clamp((t - A[a]) / Math.max(.001, A[b] - A[a]), 0, 1)) * STEP), v = dt ? (s - B.at) / dt : 0; B.acc = (v - B.v) / Math.max(dt, .001); B.v += (clamp(v, 0, 70) - B.v) * Math.min(1, dt * 12); B.at = s; if (t > 0) B.o += clamp(lane(dt, null, () => { }) - B.o, -dt * side(), dt * side()); put(dt); if (!lap.done && s >= T.end) { lap.done = true; G.toast(`${C.name} finished in ${fmt(t)}`, 3); }
  }

  function update(dt, me, foot, inside) {
    Q.update(dt, me, foot, inside); if (!B) return;
    const h = G.chal?.(); if (h?.c.id === C.id) { if (R) stop(); if (!lap || lap.h !== h) { lap = null; withFriends(dt, h); } else withFriends(dt, h); gate(T.all[h.i]); } else if (lap) { lap = null; gate(); if (B.at < T.end) park(); }
    if (R) {
      if (!me) stop('Race cancelled: you left the car'); else if (!R.kind) { R.kind = me.kind; R.pace = paceFor(C.target(clean(me.s.spec || SPECS[me.s.kind]), clean)); const [x, z] = spot(GRID, 1.5), q = smp(GRID); Object.assign(me.s, newState(me.kind, x, z, Math.atan2(-q.tx, -q.tz))); } else if (R.kind !== me.kind) stop('Race cancelled: you changed cars');
      if (R && R.to) { Object.assign(me.s, newState(me.kind, ...R.to)); R.to = null; }
      if (R && R.cd > 0) { const o = Math.ceil(R.cd - 1); R.cd -= dt; const n = Math.ceil(R.cd - 1); if (n !== o && n < 4) G.beep(n > 0 ? 520 : 1040, n > 0 ? .15 : .45); count(n > 3 || R.cd <= 0 ? '' : n > 0 ? n : 'Go'); } if (R && R.cd <= 1) R.t += dt;
    }
    if (panel.open) { const u = inside ? null : me ? me.s : foot; if (!free() || !u || hyp(u.x - HOME.x, u.z - HOME.z) > (me ? NEARCAR : NEAR) + 1.5) panel.close(); else panel.update(dt, HOME.x, (HOME.y ?? groundH(HOME.x, HOME.z)) + C.head, HOME.z); }
    const p = me ? me.s : foot || { x: 1e6, z: 1e6 }, far = hyp(p.x - B.s.x, p.z - B.s.z);
    if (B.mode === 'ride' && !lap) { if (!R && far > 250) park(); else if (!R || R.cd <= 1) ride(dt, me); } if (B.mode === 'ride') show(true);
    if (me && far < 9) bump(me); if (R) race(dt, me);
    const c = G.cam.position, d = hyp(c.x - B.s.x, c.z - B.s.z), seen = d < 420 && !inside; B.g.visible = seen; B.m.board.visible = !inside && hyp(c.x - HOME.x, c.z - HOME.z) < 300; B.m.him.visible = seen || B.mode === 'home' && B.m.board.visible;
    const wait = R?.cd > 1 || h && h.cd > 1 && lap; if (C.revs && B.mode !== 'home') C.revs(B, dt, wait); else { B.s.rpm = B.mode === 'home' ? 0 : wait ? 1500 + 2200 * Math.max(0, Math.sin(B.t * 5)) : 2400 + (B.v * 420) % 5200; B.s.load = (B.acc || 0) > .5 ? 1 : .15; } if (seen) {
      if (B.mode === 'home') { const near = hyp(p.x - HOME.x, p.z - HOME.z) < 14, a = near ? wrap(Math.atan2(HOME.x - p.x, HOME.z - p.z) - B.turn) : 0; B.m.look(clamp(a, -1.5, 1.5), near); const body = Math.abs(a) > 1.2 ? Math.sign(a) * dt * .8 : 0; B.turn = wrap(B.turn + body); B.m.him.rotation.y = B.turn; } pose(dt); }
    G.hear?.();
  }
  // what the sound and the fire from the exhaust need to know about his engine
  function heard() {
    const L = Q.heard?.() || []; if (!B || B.mode === 'home' || G.paused?.()) return L; const c = G.cam.position, e = G.cam.matrixWorld.elements, dx = B.s.x - c.x, dz = B.s.z - c.z, d = hyp(dx, dz) || 1; if (d > 110) return L;
    return [...L, { id: C.id, kind: C.engine, exh: C.exh, d, rpm: B.s.rpm, load: B.s.load, pan: (dx * e[0] + dz * e[2]) / d, away: (B.s.wx * dx + B.s.wz * dz) / d, skid: 0, horn: false }];
  }
  function flames() { const L = Q.flames?.() || [], c = G.cam.position; if (C.red && B?.mode === 'ride' && B.g.visible) L.push({ id: C.id, kind: C.kind, s: B.s, rpm: B.s.rpm, load: B.s.load, red: C.red, al: true, nos: B.nos || 0, shift: B.s.shift > 0, d: hyp(B.s.x - c.x, B.s.z - c.z) }); return L; }
  function hud(left) {
    if (!R) return Q.hud(left); if (R.cd > 1) return ['Get ready', C.rule || 'Through every gate, first one back wins']; const m = Math.max(0, T.end - R.s), gap = Math.round(R.s - B.at), who = R.birdT ? 'He has finished' : Math.abs(gap) < 6 ? 'Side by side' : gap > 0 ? `You lead by ${gap} m` : `He leads by ${-gap} m`;
    return [fmt(R.t), `${who}, ${m > 950 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 10) * 10} m`} to go`];
  }
  const row = () => { track(); return [C.title, C.text, `${((T?.len || 0) / 1000).toFixed(1)} km. ${rec.n ? `Your best ${fmt(rec.best)}, won ${rec.won} of ${rec.n}` : 'Not finished yet'}`, start, { id: C.id, km: T?.len, best: rec.n ? `Your best ${fmt(rec.best)}, won ${rec.won} of ${rec.n}` : 'Not finished yet', badge: rec.won ? 'won' : '' }]; };
  return Object.create(Q, Object.getOwnPropertyDescriptors({ build, update, hud, reset, action, heard, flames, talk, rows: () => G.friends?.() ? Q.rows() : [...Q.rows(), row()], end(msg) { if (R) stop(msg === 'Quest cancelled' ? 'Race cancelled' : msg); else Q.end(msg); }, start(d, place) { return d === C.id ? start() : Q.start(d, place); }, get on() { return R || Q.on; }, get hold() { return !!R && R.cd > 1 || Q.hold; }, get [C.id]() { return { C, through, clean, his, paceFor, B, T: track(), R, lap, spot, smp, locate, HOME }; } }));
}

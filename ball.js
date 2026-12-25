// The beach ball on the pitch of the stadium. It is always there: cars push it, people on foot kick it, and when it leaves the pitch it
// comes back from the sky onto the centre spot. In a shared game whoever touched it last looks after it and tells the others where it is.
import * as THREE from 'three';
import { W, groundH, hitWalls, inPoly } from './world.js';
import { pitch, TRACK } from './pafiako.js';
import { num } from './net.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = v => Math.round(v * 100) / 100, hyp = Math.hypot;
export const R = 1.1;                                                     // metres: as big as a car's bonnet is long, and it still fits under the crossbar
const G9 = 9.81, DRAG = .022, GRASS = .17, H = 1 / 120, OUT = 1.3, SKY = 32, FAST = 40, BAR = 2.44;
// a car is two boxes, the body and the cabin: [half width, half length, from, to, how far back]
const BOXES = [[.88, 2.1, .1, .78, 0], [.66, 1, .78, 1.32, .25]], BUS = [[1.25, 5.4, .2, 3, 0]];
const C0 = pitch(36, 55.35), AX = pitch(37, 55.35).map((v, i) => v - C0[i]), AZ = pitch(36, 56.35).map((v, i) => v - C0[i]);
const onPitch = (x, z) => { const X = x - C0[0], Z = z - C0[1]; return [36 + X * AX[0] + Z * AX[1], 55.35 + X * AZ[0] + Z * AZ[1]]; };   // metres across and along
const lawn = (x, z) => groundH(x, z) + GRASS;

function skin() {                                                         // six panels in the classic colours, white caps and seams
  const c = document.createElement('canvas'); c.width = 768; c.height = 384; const g = c.getContext('2d'); ['#e8332f', '#fbfaf5', '#ffc91f', '#1f78d8', '#fbfaf5', '#25a65a'].forEach((k, i) => { g.fillStyle = k; g.fillRect(i * 128, 0, 129, 384); });
  g.fillStyle = 'rgba(40,40,60,.28)'; for (let i = 0; i < 6; i++) g.fillRect(i * 128 - 1, 0, 3, 384); g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, 768, 30); g.fillRect(0, 354, 768, 30); g.fillStyle = 'rgba(40,40,60,.35)'; g.fillRect(0, 29, 768, 2); g.fillRect(0, 353, 768, 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function shade() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), k = g.createRadialGradient(32, 32, 4, 32, 32, 31); k.addColorStop(0, 'rgba(0,0,0,.75)'); k.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }

// G: scene, me(), foot(), cars() (your own), multi(), night(), pos(), toast, beep, bonk
export function makeBall(G) {
  const map = skin(), mat = new THREE.MeshStandardMaterial({ map, roughness: .42, metalness: 0, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0 }), mesh = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28), mat); mesh.castShadow = mesh.receiveShadow = true; G.scene.add(mesh); mesh.rotation.set(.5, .4, .3);
  const spot = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shade(), transparent: true, depthWrite: false, fog: false, toneMapped: false })); spot.renderOrder = 6; G.scene.add(spot);   // a soft spot straight below shows where it will land
  // the wheels stand on the grass, which lies a little higher than the ground around it
  const up = W.up; W.up = (x, z, road) => { const dx = x - C0[0], dz = z - C0[1]; if (dx * dx + dz * dz < 9000) { const [a, b] = onPitch(x, z); if (a > 0 && a < 72 && b > 0 && b < 110.7) return GRASS; if (inPoly(TRACK, x, z)) return .13; } return up(x, z, road); };
  const B = { x: C0[0], y: lawn(...C0) + R, z: C0[1], vx: 0, vy: 0, vz: 0, out: 0, drops: 0, goals: 0, rest: true }, off = [0, 0, 0], w = new THREE.Vector3(), q = new THREE.Quaternion(), n = new THREE.Vector3(), posts = [2, 108.7].map(b => [32.3, 39.7].map(a => pitch(a, b)));
  let seq = 0, owner = null, net = null, saw = null, quiet = 0, drops = 0, goals = 0, scored = false;
  const mine = () => !net || owner === net.me, near = () => { const p = G.pos(); return hyp(p.x - B.x, p.z - B.z) < 160; };

  // ---------- physics
  function push(nx, ny, nz, depth, vx, vy, vz, e) {                       // out of something that moves at v; n points to the ball
    B.x += nx * depth; B.y += ny * depth; B.z += nz * depth; const v = (B.vx - vx) * nx + (B.vy - vy) * ny + (B.vz - vz) * nz; if (v >= 0) return 0; const j = -(1 + e) * v; B.vx += nx * j; B.vy += ny * j; B.vz += nz * j; B.rest = false; return -v;
  }
  function touchCar(s, kind) {                                            // the point of the car nearest to the ball
    const dx = B.x - s.x, dz = B.z - s.z; if (Math.abs(dx) > 7 || Math.abs(dz) > 7) return 0; const sn = Math.sin(s.th), cs = Math.cos(s.th), y0 = s.y - .17, u = dx * cs - dz * sn, f = dx * sn + dz * cs, h = B.y - y0; let hit = 0;      // u: to the right, f: backwards
    for (const [hw, hl, lo, hi, back] of kind === 'bus' ? BUS : BOXES) {
      const pu = clamp(u, -hw, hw), pf = clamp(f, back - hl, back + hl), ph = clamp(h, lo, hi); let a = u - pu, b = h - ph, c = f - pf, d = hyp(a, b, c); if (d >= R) continue; let depth = R - d; if (d < 1e-3) { a = c = 0; b = d = 1; depth = R + hi - h; } a /= d; b /= d; c /= d;
      hit = Math.max(hit, push(a * cs + c * sn, b, c * cs - a * sn, depth, s.wx || 0, 0, s.wz || 0, .4), .01);
    } return hit;
  }
  function touchFoot(f) {
    const y = clamp(B.y, f.y + .3, f.y + 1.6), dx = B.x - f.x, dy = B.y - y, dz = B.z - f.z, d = hyp(dx, dy, dz) || 1e-3; if (d >= R + .34) return 0; const k = f.dir ?? f.th, v = (f.v || 0) * 1.25, l = hyp(dx, dz) || 1; return Math.max(.01, push(dx / l * .97, .24, dz / l * .97, R + .34 - d, -Math.sin(k) * v, 0, -Math.cos(k) * v, .5));
  }
  function move(dt) {
    const sp = hyp(B.vx, B.vy, B.vz), k = 1 / (1 + DRAG * sp * dt); B.vy -= G9 * dt; B.vx *= k; B.vy *= k; B.vz *= k; if (sp > FAST) { B.vx *= FAST / sp; B.vy *= FAST / sp; B.vz *= FAST / sp; }
    B.x += B.vx * dt; B.y += B.vy * dt; B.z += B.vz * dt; const y = lawn(B.x, B.z) + R; let hard = 0;
    if (B.y <= y) {
      if (B.vy < -1.1) { hard = -B.vy; B.vy *= -.68; B.vx *= .93; B.vz *= .93; } else B.vy = 0; B.y = y;
      const v = hyp(B.vx, B.vz), f = v > .02 ? Math.max(0, v - (.55 + v * .3) * dt) / v : 0; B.vx *= f; B.vz *= f; w.set(B.vz / R, 0, -B.vx / R);   // rolling; the pitch slopes, but the ball stays where it is left
    }
    for (const P of posts) if (Math.abs(P[0][0] - B.x) < 12 && Math.abs(P[0][1] - B.z) < 12) { const g = lawn(...P[0]); for (const [px, pz] of P) { const d = hyp(B.x - px, B.z - pz) || 1; if (d < R + .07 && B.y < g + BAR + R * .5) hard = Math.max(hard, push((B.x - px) / d, 0, (B.z - pz) / d, R + .07 - d, 0, 0, 0, .55)); }
      const ex = P[1][0] - P[0][0], ez = P[1][1] - P[0][1], t = clamp(((B.x - P[0][0]) * ex + (B.z - P[0][1]) * ez) / (ex * ex + ez * ez), 0, 1), dx = B.x - P[0][0] - ex * t, dy = B.y - g - BAR, dz = B.z - P[0][1] - ez * t, d = hyp(dx, dy, dz) || 1; if (d < R + .07) hard = Math.max(hard, push(dx / d, dy / d, dz / d, R + .07 - d, 0, 0, 0, .55)); }
    if (B.y < y + 3) { const h = hitWalls(B.x, B.z, R); if (h) push(h.nx, 0, h.nz, h.push, 0, 0, 0, .5); }
    return hard;
  }
  function rules(dt) {                                                    // out when all of it is over the line, as in football
    if (B.out) { B.out += dt; if (B.out > OUT && mine()) drop(); return; }
    const [a, b] = onPitch(B.x, B.z), over = b < 2 - R || b > 108.7 + R; if (!over && a > 2 - R && a < 70 + R) return; B.out = .001; if (mine() && over && a > 32.3 && a < 39.7 && B.y < lawn(B.x, B.z) + BAR) B.goals++;
  }
  function drop() { Object.assign(B, { x: C0[0], y: lawn(...C0) + SKY, z: C0[1], vx: 0, vy: -4, vz: 0, out: 0, rest: false }); B.drops++; off.fill(0); }
  function run(t, hear) { for (let i = 0, k = Math.max(1, Math.ceil(t / H)); i < k; i++) { const h = move(t / k); if (hear && h > 1.5) bonk(h * .6); rules(t / k); } if (B.vy === 0 && !B.vx && !B.vz && !B.out && Math.abs(B.y - lawn(B.x, B.z) - R) < .01) B.rest = true; }
  function bonk(v) { if (quiet > 0) return; const p = G.pos(), d = hyp(p.x - B.x, p.z - B.z); if (d > 120) return; quiet = .09; G.bonk(clamp(v / 14, .08, 1) / (1 + (d / 18) ** 1.5)); }

  // ---------- shared game. b = [how many times it changed hands, when, x, y, z, vx, vy, vz, out for, drops, goals]
  function pack() { if (!net || owner !== net.me) return null; return [seq, Math.round(net.clk() * 1000) / 1000, r2(B.x), r2(B.y), r2(B.z), r2(B.vx), r2(B.vy), r2(B.vz), r2(B.out), B.drops, B.goals]; }
  function claim() { if (net && owner !== net.me) { owner = net.me; seq++; } }
  function listen(M) {
    if (M.net !== net) { net = M.net; owner = saw = null; seq = 0; } if (!net?.me) return;
    let b = null, id = null, at = -1; for (const p of M.remotes.values()) if (Array.isArray(p.b) && p.b.length > 10) { const s = num(p.b[0], 0, 1e9); if (s > at || s === at && p.id < id) { b = p.b; id = p.id; at = s; } }
    if (b && b !== saw && (at > seq || at === seq && (id === owner || owner === null || id < owner))) {
      saw = b; const X = B.x + off[0], Y = B.y + off[1], Z = B.z + off[2], joined = owner === null, fresh = joined || num(b[9], 0, 1e9) !== B.drops; seq = at; owner = id;
      Object.assign(B, { x: num(b[2], C0[0] - 200, C0[0] + 200, C0[0]), y: num(b[3], 0, 300, B.y), z: num(b[4], C0[1] - 200, C0[1] + 200, C0[1]), vx: num(b[5], -60, 60), vy: num(b[6], -60, 60), vz: num(b[7], -60, 60), out: num(b[8], 0, 9), drops: num(b[9], 0, 1e9), goals: num(b[10], 0, 1e9), rest: false }); if (joined) { drops = B.drops; goals = B.goals; }
      const age = clamp(net.clk() - num(b[1], 0, 1e9), 0, .5); if (age > .004) run(age, false); if (fresh) off.fill(0); else { off[0] = X - B.x; off[1] = Y - B.y; off[2] = Z - B.z; if (hyp(...off) > 14) off.fill(0); }
    }
    if (M.host && owner !== net.me && (owner === null || !M.awake(owner))) claim();   // nobody looks after it, or that player has gone
  }

  return { B, pack, mesh, get owner() { return owner; }, get seq() { return seq; }, dot: () => [B.x, B.z],
    update(dt) {
      const M = G.multi(), me = G.me(), f = G.foot(); quiet -= dt; listen(M); let hit = 0;
      if (me) { const h = touchCar(me.s, me.kind); if (h) { claim(); hit = h; } } else if (f && !f.ride && !G.inside()) { const h = touchFoot(f); if (h) { claim(); hit = h; } }
      for (const L of [G.cars(), M.cars(), W.rivals || []]) for (const c of L) if (c !== me && c.s) hit = Math.max(hit, touchCar(c.s, c.kind)); for (const t of M.walkers()) hit = Math.max(hit, touchFoot({ x: t.x, z: t.z, y: lawn(t.x, t.z), v: 0, th: 0 })); if (hit > .8) bonk(hit);
      if (!B.rest) run(dt, true); else w.set(0, 0, 0);
      if (B.drops !== drops || B.goals !== goals) { const g = B.goals > goals; drops = B.drops; goals = B.goals; if (near()) { if (g) { G.toast('Goal!'); G.beep(880, .14); setTimeout(() => G.beep(1175, .35), 150); } else if (!scored) G.toast('Out! The ball drops back in the middle'); } scored = g; }
      const e = Math.exp(-dt * 9); for (let i = 0; i < 3; i++) off[i] *= e; const a = w.length(); if (a > .01) mesh.quaternion.premultiply(q.setFromAxisAngle(n.copy(w).divideScalar(a), a * dt));
      const x = B.x + off[0], z = B.z + off[2], g = lawn(x, z), y = Math.max(g + R, B.y + off[1]), p = G.pos(), k = hyp(p.x - x, p.z - z) < (W.phone ? 450 : 800); mesh.position.set(x, y, z); mesh.visible = k; mat.emissiveIntensity = G.night() * .3; const h = y - g - R; spot.visible = k; spot.position.set(x, g + .06, z); spot.scale.setScalar(R * (1 + Math.min(h, 32) * .03)); spot.material.opacity = clamp(.62 - h * .012, .2, .62);
    } };
}

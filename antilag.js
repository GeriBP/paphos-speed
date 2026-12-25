// Anti-lag for the tuned Evo: when you lift off, fuel burns in the exhaust and keeps the turbo spinning, with bangs and flames from the pipe.
// It works the same for a friend's Evo, from the engine speed and throttle that arrive over the connection.
import * as THREE from 'three';
export const PIPE = { evo: [-.47, .315, 2.25] };                          // where the exhaust ends, in the car's own measurements
const HOLD = 2.4, cars = new Map(), flames = [], rnd = (a, b) => a + Math.random() * (b - a);
let scene, bang;
export function init(sc, onBang) {
  scene = sc; bang = onBang; const cone = (r, l, c, o) => { const g = new THREE.ConeGeometry(r, l, 10, 1, true).rotateX(Math.PI / 2).translate(0, 0, l / 2); g.deleteAttribute('uv'); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); };
  for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.add(cone(.085, .75, 0xff5a10, .75), cone(.055, .5, 0xffc040, .9), cone(.035, .26, 0x9fc4ff, .9)); const ball = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), g.children[0].material); ball.scale.z = 1.5; g.add(ball); g.visible = false; g.rotation.order = 'YXZ'; scene.add(g); flames.push({ g, t: 0, car: null }); }
}
function fire(c, size) { const f = flames.reduce((a, b) => a.t < b.t ? a : b); f.t = rnd(.05, .1); f.car = c; f.size = size; f.g.children.forEach(q => q.rotation.z = rnd(0, 6)); }
// list: { id, kind, s (x, y, z, th), rpm, load, red, d (metres away), shift }. Returns true while the pressure is being kept up for the car with id 'me'
export function update(dt, list) {
  let kept = false; const seen = new Set();
  for (const q of list) {
    if (!PIPE[q.kind]) continue; seen.add(q.id); let c = cars.get(q.id); if (!c) cars.set(q.id, c = { arm: 0, next: 0 }); c.q = q; const near = 1 / (1 + ((q.d || 0) / 14) ** 1.4), boom = v => { fire(c, v); bang(v * near); };
    if (q.load > .5 && q.rpm > 3300) c.arm = HOLD; c.next -= dt;
    if (q.id === 'me' && c.arm > 0 && q.load <= .5 && q.rpm > 2000) kept = true;
    if (q.shift && !c.shift && q.load > .5) boom(1); c.shift = q.shift;                                          // one hard bang at every gear change
    if (q.load < .15 && c.arm > 0 && q.rpm > 2000) { c.arm -= dt; if (c.next <= 0) { boom(rnd(.45, 1) * (.55 + .45 * c.arm / HOLD)); c.next = Math.random() < .35 ? rnd(.04, .07) : rnd(.09, .24); } }
    else if (q.load > .5 && q.rpm > q.red * .97 && c.next <= 0) { boom(rnd(.5, .9)); c.next = rnd(.07, .16); }     // on the limiter
  }
  for (const id of [...cars.keys()]) if (!seen.has(id)) cars.delete(id);
  for (const f of flames) {
    f.t -= dt; const s = f.car?.q.s; if (f.g.visible = f.t > 0 && !!s) { const [x, y, z] = PIPE[f.car.q.kind] || PIPE.evo, c = Math.cos(s.th), n = Math.sin(s.th); f.g.position.set(s.x + x * c + z * n, s.y + y, s.z - x * n + z * c); f.g.rotation.y = s.th; const k = f.size * rnd(.75, 1.15); f.g.scale.set(.8 + k * .5, .8 + k * .5, k * 1.1); }
  }
  return kept;
}
export const burning = () => flames.filter(f => f.g.visible).length;

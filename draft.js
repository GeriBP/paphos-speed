// Slipstream (rebufo): close behind another car at speed the air is already moving, so you gain speed and can pull out to overtake.
import * as THREE from 'three';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), N = 40, LONG = { bus: 1.35, van: 1.2, pickup: 1.1, suv: 1.1 };
let bar = null, fill, lines, pos, seed;
// It only starts from ON m/s, after WAIT seconds in a wake, and then holds until you have been out of the wake for HOLD seconds or fall below OFF m/s.
export const ON = 80 / 3.6, OFF = 65 / 3.6, WAIT = 1.2, HOLD = 1;
// how deep a car at s sits in the wake of a car at x, z that points to th and drives at v m/s: 0 none, 1 full
export function wake(s, x, z, y, th, v, kind) {
  if (v < 11 || s.vx < OFF || Math.abs(y - s.y) > 2) return 0; const fx = -Math.sin(th), fz = -Math.cos(th), dx = s.x - x, dz = s.z - z, back = -(dx * fx + dz * fz), k = LONG[kind] || 1; if (back < 2 || back > 34 * k) return 0;
  if (-Math.sin(s.th) * fx - Math.cos(s.th) * fz < .88) return 0; const side = Math.abs(dx * fz - dz * fx), w = 1 + back * .03;     // the wake gets wider and weaker with distance
  return clamp((34 * k - back) / (22 * k), 0, 1) * clamp((w + 1.1 - side) / 1.1, 0, 1);
}
function build(scene) {
  bar = document.createElement('em'); bar.id = 'tow'; bar.hidden = true; bar.append('Slipstream', fill = document.createElement('i')); document.getElementById('tach').append(bar);
  pos = new Float32Array(N * 6); seed = Array.from({ length: N }, (_, i) => { const a = Math.random() * 1.9 - .75; return [(i % 2 ? 1 : -1) * Math.cos(a) * (1.35 + Math.random() * .7), .75 + Math.sin(a) * (.8 + Math.random() * .4), Math.random() * 14, .7 + Math.random() * .6]; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })); lines.frustumCulled = false; lines.visible = false; scene.add(lines);
}
export function draft(dt, me, scene, calm, traffic, rivals, friends) {
  if (!bar) build(scene); const s = me?.s; let k = 0;
  if (s && s.vx > OFF) {
    for (const t of traffic) if (t.e && Math.abs(t.x - s.x) < 48 && Math.abs(t.z - s.z) < 48) k = Math.max(k, wake(s, t.x, t.z, t.g.position.y, t.th, t.v, t.k));
    for (const L of [rivals, friends]) for (const c of L) { const q = c.s; if (q !== s) k = Math.max(k, wake(s, q.x, q.z, q.y, q.th, Math.hypot(q.wx, q.wz), c.kind)); }
  }
  if (s) {
    if (s.towOn) { s.towOut = k > .06 ? 0 : s.towOut + dt; if (s.vx < OFF || s.towOut > HOLD) { s.towOn = false; s.towT = 0; } }
    else { s.towT = s.vx > ON && k > .2 ? (s.towT || 0) + dt : Math.max(0, (s.towT || 0) - dt * 2); if (s.towT >= WAIT) { s.towOn = true; s.towOut = 0; } }
  }
  const want = s?.towOn ? s.towOut ? s.tow : .5 + .5 * k : 0, v = s ? s.tow = (s.tow || 0) + clamp(want - (s.tow || 0), -dt * .7, dt * 1.4) : 0;      // keeps its strength while it holds, then fades
  bar.hidden = v < .05; fill.style.transform = `scaleX(${v.toFixed(2)})`; lines.visible = v > .05 && !calm; if (!lines.visible) return;
  lines.material.opacity = v * .42; lines.position.set(s.x, s.y, s.z); lines.rotation.y = s.th; const sp = s.vx * dt;
  for (let i = 0; i < N; i++) { const q = seed[i]; q[2] = (q[2] + sp * q[3] * .55) % 14; const z = q[2] - 9, j = i * 6; pos[j] = pos[j + 3] = q[0]; pos[j + 1] = pos[j + 4] = q[1]; pos[j + 2] = z; pos[j + 5] = z + 1.1 + q[3]; }
  lines.geometry.attributes.position.needsUpdate = true;
}

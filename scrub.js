// Dry grass on open plots: tufts of real blades round the player, straw with some green, moving a little in the wind.
// Kept in blocks of 12 m that are worked out once and then remembered; the blades shrink into the ground before the edge, so nothing pops up.
import * as THREE from 'three';
import { parkClear } from './park.js';
import { PITS } from './pits.js';
import { W, Near, patch, groundH, isLand, offRoad, rnd } from './world.js';
const B = 12, CELL = .8, FAR = 44;

// raised pavements reach further from the road than the map of the ground knows. W.up: .04 on open ground, .13 to .3 on pavements and medians; .25 m of room for the blades that lean over
const paved = (x, z) => W.up(x, z) > .06 || W.up(x + .25, z) > .06 || W.up(x - .25, z) > .06 || W.up(x, z + .25) > .06 || W.up(x, z - .25) > .06;

// café tables and their chairs, in squares of 1 m
const SET = new Set(), spot = (x, z) => Math.floor(x) * 100003 + Math.floor(z);

// paved by hand, so unknown to the maps: garages with their forecourts, the church yard in Konia, the letters at the harbour [x, z, radius]
const CLEAR = [parkClear, ...PITS.map(p => [p.x, p.z, 13]), [3518, -2092, 25], [-304, 1108, 17], [3606, -2103.4, 2.6], [3611, -2103.9, 2.8]], clear = (x, z) => CLEAR.some(c => (x - c[0]) ** 2 + (z - c[1]) ** 2 < c[2] * c[2]);

function tuft(seed) {
  const P = [], N = [], C = [], I = [], r = k => rnd(seed * 97 + k, 11 + k % 7);
  for (let b = 0; b < 26; b++) {
    const a = r(b * 5) * 6.283, d = .02 + r(b * 5 + 1) * .30, h = .12 + r(b * 5 + 2) ** 1.6 * .40, w = .006 + r(b * 5 + 3) * .007, out = .05 + r(b * 5 + 4) * .20, ca = Math.cos(a), sa = Math.sin(a), n = P.length / 3, g = r(b * 3 + 200), t = g < .28 ? [.24, .30, .09] : g < .72 ? [.55, .43, .20] : [.74, .63, .37];
    for (const [k, y, s] of [[0, 0, 1], [.35, .62, .8], [1, 1, 0]]) for (const e of s ? [-1, 1] : [0]) { P.push(ca * (d + out * k) - sa * w * s * e, h * y - .02, sa * (d + out * k) + ca * w * s * e); N.push(ca * .35, .94, sa * .35); const l = .26 + .74 * y; C.push(t[0] * l, t[1] * l, t[2] * l); }
    I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2, n + 2, n + 3, n + 4);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}

class Field extends Near {
  constructor(scene, geo, mat, cap, part, site) { super(scene, geo, mat, [], FAR, cap, null, null, false); this.crowd.show(false, true); this.m.receiveShadow = true; this.part = part; this.site = site; this.blocks = new Map(); }
  block(i, j) {
    const k = i * 65536 + j, had = this.blocks.get(k); if (had) return had; const L = [], n = Math.round(B / CELL), D = new THREE.Object3D();
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
      const id = (i * n + a) * 7919 + (j * n + b) * 104729; if ((a + b) % 2 !== this.part) continue; const x = i * B + (a + rnd(id, 1)) * CELL, z = j * B + (b + rnd(id, 2)) * CELL, thick = .5 + .5 * Math.sin(x * .19 + Math.sin(z * .13) * 2.1) * Math.sin(z * .23 + Math.sin(x * .11) * 1.7);
      if (rnd(id, 3) > .05 + thick * thick * 1.3) continue; const s = this.site(x, z); if (s & 11 || s & 4 && rnd(id, 4) > .35 || !isLand(x, z) || offRoad(x, z) < 1.3 || paved(x, z) || SET.has(spot(x, z)) || W.kept?.has(spot(x, z)) || clear(x, z)) continue;
      const q = .55 + rnd(id, 5) * .55 + thick * thick * .8; D.position.set(x, groundH(x, z), z); D.rotation.set(0, rnd(id, 6) * 6.283, 0); D.scale.set(q * 1.15, q, q * 1.15); D.updateMatrix(); L.push(D.matrix.clone());
    }
    if (this.blocks.size > 500) this.blocks.clear(); this.blocks.set(k, L); return L;
  }
  update(x, z, force) {
    if (!force && Math.hypot(x - this.x, z - this.z) < 5) return false; this.x = x; this.z = z; let n = 0;
    if ((W.quality ?? 1) >= 1) { const c = Math.ceil(FAR / B), X = Math.floor(x / B), Z = Math.floor(z / B), H = []; for (let i = -c; i <= c; i++) for (let j = -c; j <= c; j++) { const d = Math.hypot((X + i + .5) * B - x, (Z + j + .5) * B - z); if (d < FAR + 6) H.push([d, X + i, Z + j]); } H.sort((a, b) => a[0] - b[0]);
      for (const [, i, j] of H) for (const m of this.block(i, j)) if (n < this.cap) this.crowd.set(n++, m); }
    this.m.count = this.crowd.n = n; return true;
  }
}

export function buildScrub(scene, site) {
  if (W.phone) return;
  for (const [x, z] of W.tables || []) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) SET.add(spot(x + i, z + j));
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, userData: { keep: true } });
  patch(m, `{ vec3 o=instanceMatrix[3].xyz; float fd=1.-smoothstep(${(FAR - 16).toFixed(1)},${(FAR - 2).toFixed(1)},distance(cameraPosition.xz,o.xz)); float t=uTime*1.7+o.x*.35+o.z*.22; transformed.xz+=vec2(sin(t),cos(t*.83))*.035*transformed.y*(1.+.8*sin(t*.31)); transformed*=vec3(fd,fd,fd); vW=(instanceMatrix*vec4(transformed,1.)).xyz; vG=fract(o.x*.37+o.z*.71); }`, 'diffuseColor.rgb*=mix(vec3(.80,.86,.80),vec3(1.10,1.04,.96),vG);', 'uniform float uTime;varying float vG;', 'varying float vG;');
  for (const p of [0, 1]) W.near.push(new Field(scene, tuft(p + 1), m, 2600, p, site));
}

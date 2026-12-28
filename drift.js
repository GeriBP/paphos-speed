// What flies off the tyres in a slide: thick white-grey smoke, bits of rubber, dust and stones off the road, and black marks on the asphalt.
// It only reads the cars' states, so your own car, friends and race rivals all get it. Three draw calls, whatever the number of cars. The smoke itself is in smoke.js.
import * as THREE from 'three';
import { W, floorH, nearRoad } from './world.js';
import { SPECS } from './physics.js';
import * as smoke from './smoke.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const cars = new Map(), bits = [];
const eye = new THREE.Vector3(), eyeV = new THREE.Vector3(); let B, T, U, bi = 0, ti = 0, NT = 0, clock = 0;

const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
function quads(n, names, mat, order) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const o = { n };
  for (const k of names) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); o[k] = a; }
  g.instanceCount = 0; o.g = g; o.m = new THREE.Mesh(g, mat); o.m.frustumCulled = false; o.m.renderOrder = order; o.m.visible = false; return o;
}
export function init(scene, sun, sky, phone) {
  smoke.init(scene, sun, sky, phone); const nB = phone ? 90 : 360; NT = phone ? 500 : 1600;
  U = { time: { value: 0 }, ...smoke.shared() };
  const mat = (vertexShader, fragmentShader, more) => new THREE.ShaderMaterial({ uniforms: U, vertexShader, fragmentShader, transparent: true, depthWrite: false, ...more });
  // bits of rubber and stones: p = xyz and length, d = direction and width, c = colour
  B = quads(nB, ['p', 'd', 'c'], mat(`attribute vec4 p,d,c;varying vec4 k;varying vec2 u;varying float far;void main(){k=c;u=position.xy;vec4 v=viewMatrix*vec4(p.xyz,1.);vec3 e=mat3(viewMatrix)*d.xyz;vec2 t=length(e.xy)>1e-4?normalize(e.xy):vec2(1.,0.);float near=max(-v.z,.1),w=clamp(d.w,near*.0012,near*.006);k.a*=smoothstep(.8,2.2,near);v.xyz+=e*position.x*min(p.w,near*.035);v.xy+=vec2(-t.y,t.x)*position.y*w+t*position.x*w;far=-v.z;gl_Position=projectionMatrix*v;}`,
    `uniform sampler2D dep;uniform vec4 view;uniform float deep;varying vec4 k;varying vec2 u;varying float far;void main(){if(deep>.5){float z=texture2D(dep,gl_FragCoord.xy*view.xy).x;if(view.z*view.w/(view.w-z*(view.w-view.z))<far-.04)discard;}gl_FragColor=vec4(k.rgb,k.a*smoothstep(1.,.35,abs(u.y))*smoothstep(1.,.5,abs(u.x)));${OUT}}`), 10); smoke.air.also.push(B.m);
  // marks: four corners a piece, in a ring; m = time it was laid and how dark
  const g = new THREE.BufferGeometry(), I = new Uint32Array(NT * 6); for (let i = 0; i < NT; i++) I.set([0, 1, 2, 2, 1, 3].map(q => q + i * 4), i * 6); g.setIndex(new THREE.BufferAttribute(I, 1));
  T = { p: new THREE.BufferAttribute(new Float32Array(NT * 12), 3), m: new THREE.BufferAttribute(new Float32Array(NT * 12), 3) }; g.setAttribute('position', T.p); g.setAttribute('m', T.m);
  T.mesh = new THREE.Mesh(g, mat('attribute vec3 m;uniform float time;varying vec2 k;void main(){k=vec2(m.y*smoothstep(40.,22.,time-m.x),m.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', `varying vec2 k;void main(){float e=smoothstep(1.,.62,abs(k.y))*(.82+.18*cos(k.y*14.));gl_FragColor=vec4(vec3(.012),k.x*e);${OUT}}`, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -30 })); T.mesh.frustumCulled = false; T.mesh.renderOrder = 5; T.mesh.visible = false;
  for (let i = 0; i < nB; i++) bits.push({ l: 0 }); scene.add(T.mesh, B.m);
}
function bit(x, y, z, vx, vy, vz, o) { const p = bits[bi++ % B.n]; Object.assign(p, { l: 1, x, y, z, vx, vy, vz, g0: y - .06, lit: 0 }, o); }
function mark(q, x, y, z, dx, dz, dark) {                                  // one piece from where the wheel was to where it is
  const w = .105, l = Math.hypot(dx, dz) || 1, nx = -dz / l * w, nz = dx / l * w, e = [x + nx, y, z + nz, x - nx, y, z - nz]; if (!q.e) { q.e = e; q.d = 0; return; }
  const i = ti++ % NT; T.p.array.set([...q.e, ...e], i * 12); T.m.array.set([clock, q.d, 1, clock, q.d, -1, clock, dark, 1, clock, dark, -1], i * 12); T.p.addUpdateRange(i * 12, 12); T.m.addUpdateRange(i * 12, 12); T.p.needsUpdate = T.m.needsUpdate = true; q.e = e; q.d = dark;
}
// list: { id, kind, s (x, y, z, th, wx, wz), skid 0 to 1, load }. cam: the camera, for sorting. Smoke is lighter when quality is below 1
export function update(dt, list, cam, quality = 1) {
  if (!B) return; clock += dt; U.time.value = clock; const seen = new Set(), few = quality < 1 ? .5 : 1, share = 1 / Math.max(1, Math.sqrt(list.filter(q => q.skid > .3).length));
  for (const q of list) {
    const s = q.s; if (!isFinite(s.x + s.z + s.th)) continue; if (Math.hypot(s.x - cam.position.x, s.z - cam.position.z) > 160) continue; seen.add(q.id); let c = cars.get(q.id); if (!c) cars.set(q.id, c = { n: 0, g: 0, look: 0, w: [{}, {}, {}, {}], x: s.x, z: s.z });
    const jump = Math.hypot(s.x - c.x, s.z - c.z) > 6; if ((c.look -= dt) <= 0 || jump) { c.look = .1; const r = nearRoad(s.x, s.z, 9); c.dirt = !(r && r.k < .4 && r.e.c !== 8); c.up = W.up(s.x, s.z, r && r.e.c <= 7 ? r : null); }
    const sp = Math.hypot(s.wx, s.wz), sn = Math.sin(s.th), cs = Math.cos(s.th), S = SPECS[q.kind], bike = q.kind === 'bike', half = S ? (S.a + S.b) / 2 : 1.25, air = s.air || s.wet, fwd = S?.awd === 1 && !air, front = air ? 0 : Math.max(s.spinF || 0, fwd && s.spinF === undefined && q.load > .6 ? q.skid : 0), rear = air ? 0 : fwd && front > .2 ? clamp(((s.slip || 0) - .11) * 5, 0, 1) : Math.max(q.skid || 0, s.spinR || 0);   // skid counts front wheelspin too, so a front-wheel-drive car smokes at the front only
    const skid = Math.max(front, rear), on = skid > .3, roll = !air && c.dirt && sp > 5; const k = c.k = Math.max(on ? clamp((skid - .2) / .6, 0, 1) : 0, (c.k || 0) - dt * 3), smokes = k > .05;   // it thins out for a moment after the slide, so that a tyre on the edge of its grip doesn't puff
    c.n += (smokes ? dt * (18 + 26 * k + sp * 1.3) : roll ? dt * (9 + sp * 1.2) : 0) * few * share; const N = Math.min(6, c.n | 0); c.n -= N;
    if (smokes || roll || c.w[0].e || c.w[2].e) for (let i = 0; i < 4; i++) {
      const w = c.w[i], amt = i < 2 ? rear : front, side = bike ? 0 : i % 2 ? .72 : -.72, lz = i < 2 ? half : -half; w.x = s.x + sn * lz + cs * side; w.z = s.z + cs * lz - sn * side; if (jump || amt < .3 || c.dirt || bike && i % 2) { w.e = null; continue; }
      if (!w.e || Math.hypot(w.x - w.lx, w.z - w.lz) > .28) { mark(w, w.x, floorH(w.x, w.z, s.y) + c.up + .015, w.z, w.e ? w.x - w.lx : s.wx, w.e ? w.z - w.lz : s.wz, .3 + .5 * clamp((amt - .3) * 2, 0, 1)); w.lx = w.x; w.lz = w.z; }
    }
    const y0 = s.y; for (let n = 0; n < N; n++) {
      const f = front > .3 && (rear <= .3 || Math.random() < .5) ? 2 : 0, w = c.w[f + (Math.random() < .5 ? 0 : 1)], back = Math.random() * dt, x = w.x - s.wx * back, z = w.z - s.wz * back, vx = s.wx * .16 + sn * 1.2, vz = s.wz * .16 + cs * 1.2, ground = floorH(x, z, s.y) + c.up;
      if (c.dirt) {
        smoke.puff(x, y0 + .1, z, vx, vz, { r: .86, g: .7, b: .5, a: on ? .7 : .34 + Math.min(.26, sp * .012), life: rnd(1.1, 1.9) + Math.min(.7, sp * .03), grow: on ? 2 : 1.2 + Math.min(1.1, sp * .05), ground });
        if (on || Math.random() < .3) bit(x, y0 + .1, z, s.wx * .35 + sn * rnd(1, 4) + rnd(-1.5, 1.5), rnd(1.5, 4.5), s.wz * .35 + cs * rnd(1, 4) + rnd(-1.5, 1.5), { r: .07, g: .045, b: .025, w: rnd(.008, .024), len: 0, life: 1.1 });
      } else {
        const g = rnd(.84, .97); smoke.puff(x, y0 + .06, z, vx, vz, { r: g, g, b: g, a: .2 + .6 * k, life: rnd(1.4, 2.3) * (.7 + .3 * k), grow: rnd(1, 1.6) + .7 * k, s: rnd(.3, .48), ground });
        if (Math.random() < .3) bit(x, y0 + .06, z, s.wx * .3 + sn * rnd(1, 5) + rnd(-2, 2), rnd(1, 3.5), s.wz * .3 + cs * rnd(1, 5) + rnd(-2, 2), { r: .01, g: .01, b: .012, w: rnd(.007, .016), len: 0, life: .9 });
      }
    }
    // earth and stones that rolling tyres throw off the road. On asphalt they throw nothing: pale grit there looked like white specks
    if (roll && !jump) for (c.g = Math.min(8, c.g + dt * (30 + sp * 5) * few * share); c.g >= 1; c.g--) {
      const w = c.w[(Math.random() < .75 ? 0 : 2) + (Math.random() < .5 && !bike ? 1 : 0)], b = Math.random() * dt, q = rnd(.35, 1), v = rnd(.2, .72); bit(w.x - s.wx * b, y0 + .05, w.z - s.wz * b, s.wx * v + rnd(-1.8, 1.8), rnd(1.2, 4.6), s.wz * v + rnd(-1.8, 1.8), { r: .5 * q, g: .39 * q, b: .25 * q, w: rnd(.006, .018), len: .007, life: rnd(.5, 1), lit: 1 });
    }
    c.x = s.x; c.z = s.z;
  }
  for (const id of cars.keys()) if (!seen.has(id)) cars.delete(id);
  // move and draw
  smoke.update(dt, cam); const L = smoke.light; if (dt > 0) { eyeV.subVectors(cam.position, eye).divideScalar(dt); if (eyeV.length() > 110) eyeV.set(0, 0, 0); } eye.copy(cam.position);
  let n = 0; const e = B.p.array, f = B.d.array, h = B.c.array; for (const p of bits) if (p.l > 0) {
    p.l -= dt / p.life; if (p.l <= 0) continue; p.vy -= 9.8 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < p.g0 && p.vy < 0) { p.y = p.g0; p.vy *= -.42; p.vx *= .6; p.vz *= .6; }
    const j = n++ * 4, X = p.vx - (p.len ? eyeV.x : 0), Y = p.vy - (p.len ? eyeV.y : 0), Z = p.vz - (p.len ? eyeV.z : 0), v = Math.hypot(X, Y, Z) || 1; e[j] = p.x; e[j + 1] = p.y; e[j + 2] = p.z; e[j + 3] = p.len * v; f[j] = X / v; f[j + 1] = Y / v; f[j + 2] = Z / v; f[j + 3] = p.w; h[j] = p.r * (p.lit ? L.r : 1); h[j + 1] = p.g * (p.lit ? L.g : 1); h[j + 2] = p.b * (p.lit ? L.b : 1); h[j + 3] = p.lit ? Math.min(1, p.l * 3) : 1; }
  B.g.instanceCount = n; B.m.visible = n > 0; if (n) for (const q of [B.p, B.d, B.c]) { q.clearUpdateRanges(); q.addUpdateRange(0, n * 4); q.needsUpdate = true; }
  T.mesh.visible = ti > 0;
}
export const stats = () => ({ ...smoke.stats(), bits: bits.filter(p => p.l > 0).length, marks: Math.min(ti, NT) });

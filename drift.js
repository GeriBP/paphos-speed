// What flies off the tyres in a slide: thick smoke that takes on the car's colour when you hold the drift, sparks, bits of rubber, dust and stones off the road, and black marks on the asphalt.
// It only reads the cars' states, so your own car, friends and race rivals all get it. Three draw calls, whatever the number of cars.
import * as THREE from 'three';
import { W, floorH, nearRoad } from './world.js';
import { SPECS } from './physics.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a), HOT = 1.1;   // HOT: seconds of sliding before the colour and the sparks are there in full
const cars = new Map(), puffs = [], bits = [], order = [], C = new THREE.Color(), H = {}, V = new THREE.Vector3();
let P, B, T, U, pi = 0, bi = 0, ti = 0, NT = 0, clock = 0, sunL, skyL;

function puffTexture() {                                                  // a lumpy ball of smoke: red and green its slope (for the light), blue unused, alpha how thick it is
  const n = 128, d = new Uint8Array(n * n * 4), h = new Float32Array(n * n), a = new Float32Array(n * n), balls = []; let r = 7; const q = () => (r = r * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 34; i++) { const t = q() * 6.283, k = Math.sqrt(q()) * .29, s = .09 + q() * .11; balls.push([.5 + Math.cos(t) * k, .5 + Math.sin(t) * k, s]); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x + .5) / n, v = (y + .5) / n; let e = 0, w = 0; for (const [bx, by, s] of balls) { const k = 1 - ((u - bx) ** 2 + (v - by) ** 2) / (s * s); if (k > 0) { e += Math.exp(9 * Math.sqrt(k) * s * 5); w += k * k; } } const i = y * n + x; h[i] = Math.log(1 + e) * .16; a[i] = (1 - Math.exp(-w * 1.5)) * clamp((.5 - Math.hypot(u - .5, v - .5)) * 7, 0, 1); }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, at = (X, Y) => h[clamp(Y, 0, n - 1) * n + clamp(X, 0, n - 1)], gx = at(x - 2, y) - at(x + 2, y), gy = at(x, y - 2) - at(x, y + 2); d[i * 4] = clamp(128 + gx * 620, 0, 255); d[i * 4 + 1] = clamp(128 + gy * 620, 0, 255); d[i * 4 + 3] = a[i] * 255; }
  const t = new THREE.DataTexture(d, n, n); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
function quads(n, names, mat, order) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const o = { n };
  for (const k of names) { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); o[k] = a; }
  g.instanceCount = 0; o.g = g; o.m = new THREE.Mesh(g, mat); o.m.frustumCulled = false; o.m.renderOrder = order; o.m.visible = false; return o;
}
// sun and sky: the lights of the scene, so that the smoke is lit like everything else, by day, at sunset and at night
export function init(scene, sun, sky, phone) {
  sunL = sun; skyL = sky; const nP = phone ? 130 : 420, nB = phone ? 70 : 220; NT = phone ? 500 : 1600;
  U = { map: { value: puffTexture() }, sd: { value: new THREE.Vector3(0, 1, 0) }, sc: { value: new THREE.Color() }, ac: { value: new THREE.Color() }, time: { value: 0 } };
  const mat = (vertexShader, fragmentShader, more) => new THREE.ShaderMaterial({ uniforms: U, vertexShader, fragmentShader, transparent: true, depthWrite: false, ...more }), PRE = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  P = quads(nP, ['p', 'c'], mat(`attribute vec4 p,c;varying vec2 u;varying vec4 k;varying vec2 rot;void main(){u=position.xy*.5+.5;k=c;vec4 v=viewMatrix*vec4(p.xyz,1.);float s=p.w,t=floor(c.a)*.1;rot=vec2(cos(t),sin(t));k.a=fract(c.a);vec2 q=position.xy;v.xy+=q*s;
    k.a*=mix(.22,1.,smoothstep(1.5,5.5,-v.z))*smoothstep(.5,2.,-v.z);gl_Position=projectionMatrix*v;}`,
    `uniform sampler2D map;uniform vec3 sd,sc,ac;varying vec2 u,rot;varying vec4 k;void main(){vec2 q=u-.5;vec4 m=texture2D(map,vec2(q.x*rot.x+q.y*rot.y,q.y*rot.x-q.x*rot.y)+.5);float a=m.a*k.a;if(a<.004)discard;vec2 n=m.xy*2.-1.;n=vec2(n.x*rot.x-n.y*rot.y,n.y*rot.x+n.x*rot.y)+q*.7;vec3 N=normalize(vec3(n,.6));
    gl_FragColor=vec4(k.rgb*(ac*(.8+.4*N.y)+sc*(.1+1.05*max(0.,dot(N,sd)*.75+.25))),a);${OUT}}`), 9);
  // sparks (added to the picture) and bits (drawn over it): a = xyz and length, b = direction and width, c = colour and how solid
  B = quads(nB, ['p', 'd', 'c'], mat(`attribute vec4 p,d,c;varying vec4 k;varying vec2 u;void main(){k=c;u=position.xy;vec4 v=viewMatrix*vec4(p.xyz,1.);vec3 e=mat3(viewMatrix)*d.xyz;vec2 t=length(e.xy)>1e-4?normalize(e.xy):vec2(1.,0.);v.xyz+=e*position.x*p.w;v.xy+=vec2(-t.y,t.x)*position.y*max(d.w,-v.z*.0012)+t*position.x*d.w;gl_Position=projectionMatrix*v;}`,
    `varying vec4 k;varying vec2 u;void main(){float f=k.a>.0?1.:(1.-u.y*u.y)*(.35+.65*smoothstep(-1.,1.,u.x))*(1.-smoothstep(.8,1.,abs(u.x)));gl_FragColor=vec4(k.rgb*f,k.a);${OUT}}`, PRE), 10);
  // marks: four corners a piece, in a ring; m = time it was laid and how dark
  const g = new THREE.BufferGeometry(), I = new Uint32Array(NT * 6); for (let i = 0; i < NT; i++) I.set([0, 1, 2, 2, 1, 3].map(q => q + i * 4), i * 6); g.setIndex(new THREE.BufferAttribute(I, 1));
  T = { p: new THREE.BufferAttribute(new Float32Array(NT * 12), 3), m: new THREE.BufferAttribute(new Float32Array(NT * 12), 3) }; g.setAttribute('position', T.p); g.setAttribute('m', T.m);
  T.mesh = new THREE.Mesh(g, mat('attribute vec3 m;uniform float time;varying vec2 k;void main(){k=vec2(m.y*smoothstep(40.,22.,time-m.x),m.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', `varying vec2 k;void main(){float e=smoothstep(1.,.62,abs(k.y))*(.82+.18*cos(k.y*14.));gl_FragColor=vec4(vec3(.012),k.x*e);${OUT}}`, { side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -30 })); T.mesh.frustumCulled = false; T.mesh.renderOrder = 5; T.mesh.visible = false;
  for (let i = 0; i < nP; i++) { puffs.push({ l: 0 }); order.push(i); } for (let i = 0; i < nB; i++) bits.push({ l: 0 }); scene.add(T.mesh, P.m, B.m);
}
// the smoke's colour: the paint, made bright. Black, white and grey cars have no colour of their own and get violet
function smokeColour(c) { C.set(c ?? '#ffffff'); C.getHSL(H, THREE.SRGBColorSpace); if (H.s < .18 || H.l < .06) return C.setRGB(.42, .13, .95); return C.setHSL(H.h, Math.max(.92, H.s), .5, THREE.SRGBColorSpace); }
function puff(x, y, z, vx, vz, o) { const p = puffs[pi++ % P.n]; Object.assign(p, { l: 1, life: 1.9, x, y, z, vx: vx + rnd(-.9, .9), vy: rnd(.35, 1), vz: vz + rnd(-.9, .9), s: .3, grow: 1.5, a: .5, rot: rnd(0, 62) | 0, sp: 0, r: .9, g: .9, b: .9 }, o); }
function bit(x, y, z, vx, vy, vz, o) { const p = bits[bi++ % B.n]; Object.assign(p, { l: 1, x, y, z, vx, vy, vz, g0: y - .06 }, o); }
function mark(q, x, y, z, dx, dz, dark) {                                  // one piece from where the wheel was to where it is
  const w = .105, l = Math.hypot(dx, dz) || 1, nx = -dz / l * w, nz = dx / l * w, e = [x + nx, y, z + nz, x - nx, y, z - nz]; if (!q.e) { q.e = e; q.d = 0; return; }
  const i = ti++ % NT; T.p.array.set([...q.e, ...e], i * 12); T.m.array.set([clock, q.d, 1, clock, q.d, -1, clock, dark, 1, clock, dark, -1], i * 12); T.p.addUpdateRange(i * 12, 12); T.m.addUpdateRange(i * 12, 12); T.p.needsUpdate = T.m.needsUpdate = true; q.e = e; q.d = dark;
}
// list: { id, kind, s (x, y, z, th, wx, wz), skid 0 to 1, load, colour }. cam: the camera, for sorting. Smoke is lighter when quality is below 1
export function update(dt, list, cam, quality = 1) {
  if (!P) return; clock += dt; U.time.value = clock; const seen = new Set(), few = quality < 1 ? .5 : 1, share = 1 / Math.max(1, Math.sqrt(list.filter(q => q.skid > .3).length));
  for (const q of list) {
    const s = q.s; if (!isFinite(s.x + s.z + s.th)) continue; if (Math.hypot(s.x - cam.position.x, s.z - cam.position.z) > 160) continue; seen.add(q.id); let c = cars.get(q.id); if (!c) cars.set(q.id, c = { hot: 0, n: 0, look: 0, w: [{}, {}, {}, {}], x: s.x, z: s.z });
    const jump = Math.hypot(s.x - c.x, s.z - c.z) > 6; if ((c.look -= dt) <= 0 || jump) { c.look = .1; const r = nearRoad(s.x, s.z, 9); c.dirt = !(r && r.k < .4 && r.e.c !== 8); c.up = W.up(s.x, s.z, r && r.e.c <= 7 ? r : null); }
    const sp = Math.hypot(s.wx, s.wz), sn = Math.sin(s.th), cs = Math.cos(s.th), S = SPECS[q.kind], bike = q.kind === 'bike', half = S ? (S.a + S.b) / 2 : 1.25, air = s.air || s.wet, fwd = S?.awd === 1 && !air, front = air ? 0 : Math.max(s.spinF || 0, fwd && s.spinF === undefined && q.load > .6 ? q.skid : 0), rear = air ? 0 : fwd && front > .2 ? clamp(((s.slip || 0) - .11) * 5, 0, 1) : Math.max(q.skid || 0, s.spinR || 0);   // skid counts front wheelspin too, so a front-wheel-drive car smokes at the front only
    const skid = Math.max(front, rear), on = skid > .3, roll = !air && c.dirt && sp > 5; c.hot = clamp(c.hot + (on && !c.dirt ? dt : -dt * 1.6), 0, HOT * 1.3); const hot = clamp(c.hot / HOT - .15, 0, 1), k = clamp((skid - .2) / .6, 0, 1);
    c.n += on || roll ? dt * (on ? 16 + 34 * k : 11) * few * share : 0; const N = Math.min(6, c.n | 0); c.n -= N;
    if (on || roll || c.w[0].e || c.w[2].e) for (let i = 0; i < 4; i++) {
      const w = c.w[i], amt = i < 2 ? rear : front, side = bike ? 0 : i % 2 ? .72 : -.72, lz = i < 2 ? half : -half; w.x = s.x + sn * lz + cs * side; w.z = s.z + cs * lz - sn * side; if (jump || amt < .3 || c.dirt || bike && i % 2) { w.e = null; continue; }
      if (!w.e || Math.hypot(w.x - w.lx, w.z - w.lz) > .28) { mark(w, w.x, floorH(w.x, w.z, s.y) + c.up + .015, w.z, w.e ? w.x - w.lx : s.wx, w.e ? w.z - w.lz : s.wz, .3 + .5 * clamp((amt - .3) * 2, 0, 1)); w.lx = w.x; w.lz = w.z; }
    }
    if (N) smokeColour(q.colour); const y0 = s.y; for (let n = 0; n < N; n++) {
      const f = front > .3 && (rear <= .3 || Math.random() < .5) ? 2 : 0, w = c.w[f + (Math.random() < .5 ? 0 : 1)], back = Math.random() * dt, x = w.x - s.wx * back, z = w.z - s.wz * back, vx = s.wx * .16 + sn * 1.2, vz = s.wz * .16 + cs * 1.2;
      if (c.dirt) {
        puff(x, y0 + .2, z, vx, vz, { r: .86, g: .7, b: .5, a: on ? .72 : .4, life: rnd(1.1, 1.9), grow: on ? 1.7 : 1.1 });
        if (on || Math.random() < .3) bit(x, y0 + .1, z, s.wx * .35 + sn * rnd(1, 4) + rnd(-1.5, 1.5), rnd(1.5, 4.5), s.wz * .35 + cs * rnd(1, 4) + rnd(-1.5, 1.5), { r: .07, g: .045, b: .025, solid: 1, w: rnd(.008, .024), len: 0, life: 1.1 });
      } else {
        const m = hot * rnd(.75, 1), g = rnd(.86, .98); puff(x, y0 + .16, z, vx, vz, { r: g + (C.r - g) * m, g: g + (C.g - g) * m, b: g + (C.b - g) * m, a: .42 + .38 * k, life: rnd(1.5, 2.5) * (.7 + .3 * k), grow: rnd(.7, 1.15) + .55 * k, s: rnd(.22, .4) });
        if (Math.random() < .3) bit(x, y0 + .06, z, s.wx * .3 + sn * rnd(1, 5) + rnd(-2, 2), rnd(1, 3.5), s.wz * .3 + cs * rnd(1, 5) + rnd(-2, 2), { r: .01, g: .01, b: .012, solid: 1, w: rnd(.007, .016), len: 0, life: .9 });
        for (let j = 0; j < 3; j++) if (Math.random() < hot * .85) { const v = rnd(1.5, 6.5), a = rnd(-.7, .7), hx = sn * Math.cos(a) + cs * Math.sin(a), hz = cs * Math.cos(a) - sn * Math.sin(a), h = rnd(.6, 1.2); bit(x, y0 + .05, z, s.wx * .45 + hx * v, rnd(.8, 4.2), s.wz * .45 + hz * v, { r: 5 * h, g: 1.05 * h * rnd(.5, 1.3), b: .06 * h, solid: 0, w: rnd(.005, .01), len: .03, life: rnd(.35, .85) }); }
      }
    }
    c.x = s.x; c.z = s.z;
  }
  for (const id of cars.keys()) if (!seen.has(id)) cars.delete(id);
  // move and draw
  let n = 0; const cp = cam.position; for (const p of puffs) if (p.l > 0) { p.l -= dt / p.life; const t = 1 - Math.max(0, p.l), d = Math.exp(-dt * 1.5); p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= d; p.vz *= d; p.vy *= Math.exp(-dt * .5); p.R = p.s + p.grow * (1 - (1 - t) * (1 - t)); p.far = (p.x - cp.x) ** 2 + (p.y - cp.y) ** 2 + (p.z - cp.z) ** 2; } else p.far = -1;
  order.sort((a, b) => puffs[b].far - puffs[a].far); const a = P.p.array, b = P.c.array;
  for (const i of order) { const p = puffs[i]; if (p.l <= 0) break; const j = n++ * 4, t = 1 - p.l; a[j] = p.x; a[j + 1] = p.y + p.R * .55; a[j + 2] = p.z; a[j + 3] = p.R; b[j] = p.r; b[j + 1] = p.g; b[j + 2] = p.b; b[j + 3] = p.rot + Math.min(.99, p.a * Math.min(1, t * 14) * p.l ** 1.3); }
  P.g.instanceCount = n; P.m.visible = n > 0; if (n) { for (const q of [P.p, P.c]) { q.clearUpdateRanges(); q.addUpdateRange(0, n * 4); q.needsUpdate = true; } V.copy(sunL.position).sub(sunL.target.position).normalize().transformDirection(cam.matrixWorldInverse); U.sd.value.copy(V); U.sc.value.copy(sunL.color).multiplyScalar(sunL.intensity / Math.PI); U.ac.value.copy(skyL.color).multiplyScalar(skyL.intensity / Math.PI); }
  n = 0; const e = B.p.array, f = B.d.array, h = B.c.array; for (const p of bits) if (p.l > 0) {
    p.l -= dt / p.life; if (p.l <= 0) continue; p.vy -= 9.8 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.y < p.g0 && p.vy < 0) { p.y = p.g0; p.vy *= -.42; p.vx *= .6; p.vz *= .6; }
    const j = n++ * 4, v = Math.hypot(p.vx, p.vy, p.vz) || 1, k = p.solid ? 1 : Math.min(1, p.l * 1.6); e[j] = p.x; e[j + 1] = p.y; e[j + 2] = p.z; e[j + 3] = p.len * v; f[j] = p.vx / v; f[j + 1] = p.vy / v; f[j + 2] = p.vz / v; f[j + 3] = p.w; h[j] = p.r * k; h[j + 1] = p.g * k * (p.solid ? 1 : k); h[j + 2] = p.b * k; h[j + 3] = p.solid; }
  B.g.instanceCount = n; B.m.visible = n > 0; if (n) for (const q of [B.p, B.d, B.c]) { q.clearUpdateRanges(); q.addUpdateRange(0, n * 4); q.needsUpdate = true; }
  T.mesh.visible = ti > 0;
}
export const stats = () => ({ puffs: puffs.filter(p => p.l > 0).length, bits: bits.filter(p => p.l > 0).length, marks: Math.min(ti, NT), hot: cars.get('me')?.hot || 0 });

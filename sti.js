// 2002 Impreza WRX STI, modelled from reference photos: creased body panels, separate bumpers,
// see-through glass and a complete right-hand-drive interior with live gauges. Front points to -Z.
import * as THREE from 'three';
import { at } from './cars.js';

const V3 = THREE.Vector3, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const curve = K => z => { if (z <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (z <= K[i][0]) { const t = (z - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return lerp(K[i - 1][1], K[i][1], t); } return K[K.length - 1][1]; };
const smooth = K => { const f = curve(K); return z => (f(z - .05) + f(z) * 2 + f(z + .05)) / 4; };

// Split normals wherever two faces meet at more than `deg`: this is what gives panels a crisp edge.
// These helpers run hundreds of times for one car, so they work in typed arrays: with small objects one car left up to 1.7 GB of rubbish, and an iPhone closes the page for that.
export function crease(g, deg = 24) {
  g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position.array, n = g.attributes.position.count, nf = n / 3, F = new Float64Array(n), U = new Float64Array(n), id = new Int32Array(n), next = new Int32Array(n).fill(-1), head = new Int32Array(n), tail = new Int32Array(n), M = new Map(), c = Math.cos(deg * Math.PI / 180), N = new Float32Array(n * 3);
  for (let f = 0; f < nf; f++) {
    const o = f * 9, k = f * 3, bx = P[o + 3] - P[o], by = P[o + 4] - P[o + 1], bz = P[o + 5] - P[o + 2], dx = P[o + 6] - P[o], dy = P[o + 7] - P[o + 1], dz = P[o + 8] - P[o + 2], x = by * dz - bz * dy, y = bz * dx - bx * dz, z = bx * dy - by * dx, l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    F[k] = x; F[k + 1] = y; F[k + 2] = z; U[k] = x * l; U[k + 1] = y * l; U[k + 2] = z * l;
  }
  // corners in the same quarter of a millimetre belong together; the key holds up to 16 m either way
  for (let i = 0, m = 0; i < n; i++) { const o = i * 3, k = ((Math.round(P[o] * 4000) + 65536) * 131072 + Math.round(P[o + 1] * 4000) + 65536) * 131072 + Math.round(P[o + 2] * 4000) + 65536; let q = M.get(k); if (q === undefined) { M.set(k, q = m++); head[q] = i; } else next[tail[q]] = i; tail[q] = i; id[i] = q; }
  for (let i = 0; i < n; i++) {
    const k = i - i % 3, ux = U[k], uy = U[k + 1], uz = U[k + 2]; let x = 0, y = 0, z = 0; for (let j = head[id[i]]; j >= 0; j = next[j]) { const q = j - j % 3; if (U[q] * ux + U[q + 1] * uy + U[q + 2] * uz > c) { x += F[q]; y += F[q + 1]; z += F[q + 2]; } }
    const l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1), o = i * 3; N[o] = x * l; N[o + 1] = y * l; N[o + 2] = z * l;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.deleteAttribute('uv'); return g;
}
function sheet(rows, pick) {
  const n = rows[0].length, P = new Float32Array((rows.length - 1) * (n - 1) * 18); let o = 0; const put = q => { P[o++] = q[0]; P[o++] = q[1]; P[o++] = q[2]; };
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n - 1; j++) { if (pick && !pick(i, j)) continue; const a = rows[i][j], b = rows[i][j + 1], c = rows[i + 1][j], d = rows[i + 1][j + 1]; put(a); put(b); put(c); put(b); put(d); put(c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(o === P.length ? P : P.slice(0, o), 3)); g.computeVertexNormals(); return g;
}
// the arrays are copied, not spread into push(): Safari allows only about 65,000 arguments in one call
const join = L => { const G = L.map(([g, m]) => { g = g.index ? g.toNonIndexed() : g.clone(); if (m) g.applyMatrix4(m); return g.attributes; }), out = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) { const a = new Float32Array(G.reduce((n, q) => n + q[k].array.length, 0)); let o = 0; for (const q of G) { a.set(q[k].array, o); o += q[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, 3)); } return out; };
// a box with chamfered edges, so every trim part catches the light
function cbox(w, h, d, b = .012) { b = Math.min(b, w / 2.2, h / 2.2, d / 2.2); const s = new THREE.Shape(), x = w / 2 - b, y = h / 2 - b; s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: 1 }); g.translate(0, 0, -d / 2 + b); g.deleteAttribute('uv'); return g; }
function plate(pts, d, b = .008) { const s = new THREE.Shape(pts.map(q => new THREE.Vector2(...q))), g = new THREE.ExtrudeGeometry(s, { depth: d, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 10 }); g.translate(0, 0, -d / 2); g.deleteAttribute('uv'); return g; }
const canvasTex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

const AX = [-1.32, 1.205], ARCH = .362, WR = .318;
const top = smooth([[-2.04, .69], [-1.98, .73], [-1.6, .815], [-1.2, .885], [-.93, .925], [-.4, .935], [.6, .95], [1.38, .985], [1.9, .985], [2.06, .97], [2.12, .94]]);
const wid = smooth([[-2.04, .775], [-1.96, .806], [-1.8, .838], [-1.55, .86], [-1.32, .868], [-.95, .85], [-.8, .846], [0, .845], [.75, .85], [1.0, .862], [1.205, .87], [1.5, .858], [1.8, .84], [2.0, .818], [2.12, .79]]);
function section(z) {                                   // right half, from sill to centre line
  let b = z < -1.68 ? .5 : z > 1.57 ? .54 : .215, w = wid(z); const t = top(z);
  for (const a of AX) { const d = Math.abs(z - a); if (d < ARCH) b = Math.max(b, WR + Math.sqrt(ARCH * ARCH - d * d)); { const k = clamp(1 - Math.max(0, d - .22) / .42, 0, 1); w += .016 * k * k * (3 - 2 * k); } }
  b = Math.min(b, t - .13); const hood = clamp((-.93 - z) / .12, 0, 1), y = k => Math.max(b + .001 * k, k), s = t - .125;
  return [[w - .02, b], [w, Math.max(b + .004, Math.min(s - .1, .44))], [w + .004, Math.max(b + .008, Math.min(s - .05, .62))], [w - .004, Math.max(b + .012, s)], [w - .034, t - .05], [w - .075, t - .012], [w - .13, t], [w * .6, t + .014 + .004 * hood], [w * .555, t + .018 + .01 * hood], [w * .28, t + .024 + .015 * hood], [0, t + .026 + .017 * hood]].map(([x, yy]) => [x, yy, z]);
}
const sideX = (z, y) => { const s = section(z); for (let i = 1; i < 7; i++) if (y <= s[i][1]) { const a = s[i - 1], b = s[i], t = clamp((y - a[1]) / (b[1] - a[1] || 1), 0, 1); return lerp(a[0], b[0], t); } return s[6][0]; };
const topY = (z, x) => { const s = section(z); x = Math.abs(x); for (let i = 7; i < s.length; i++) if (x >= s[i][0]) return lerp(s[i][1], s[i - 1][1], (x - s[i][0]) / (s[i - 1][0] - s[i][0] || 1)); return s[10][1]; };

function sweep(plan, prof, pick) {                      // vertical profile carried round a plan curve (bumpers)
  const rows = plan.map((p, i) => { const a = plan[Math.max(0, i - 1)], b = plan[Math.min(plan.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l; return prof.map(([o, y]) => [p[0] + nx * o, y, p[1] + nz * o]); });
  return crease(sheet(rows, pick), 26);
}
const mirror = P => [...P, ...P.slice(0, -1).reverse().map(([x, z]) => [-x, z])];
const spline = (P, n) => new THREE.CatmullRomCurve3(P.map(([x, z]) => new V3(x, 0, z)), false, 'centripetal').getSpacedPoints(n).map(p => [p.x, p.z]);

// Lamps, grilles, plates and flaps are cut out of the finished surface instead of being placed over it.
// A frame F looks at the surface along its axis n; cut() splits a mesh along a convex outline in that view.
function frame(o, n) { const N = new V3(...n).normalize(), u = new V3(0, 1, 0).cross(N).normalize(), v = N.clone().cross(u); return { o: new V3(...o), u, v, n: N }; }
const into = (F, p) => { const x = p[0] - F.o.x, y = p[1] - F.o.y, z = p[2] - F.o.z; return [x * F.u.x + y * F.u.y + z * F.u.z, x * F.v.x + y * F.v.y + z * F.v.z, x * F.n.x + y * F.n.y + z * F.n.z]; };
const out = (F, [a, b, d]) => [F.o.x + F.u.x * a + F.v.x * b + F.n.x * d, F.o.y + F.u.y * a + F.v.y * b + F.n.y * d, F.o.z + F.u.z * a + F.v.z * b + F.n.z * d];
const ccw = P => { let a = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a < 0 ? [...P].reverse() : P; };
const outline = (F, pts) => ccw(pts.map(p => into(F, p).slice(0, 2)));
// room for the two halves of a cut, used again by every cut: corners of 6 numbers (place, normal)
const HALF = [0, 1].map(() => ({ a: new Float32Array(6 * 4096), n: 0 })), POLY = [0, 1, 2].map(() => new Float64Array(9 * 64));
const half = h => { const n = h.n / 6, P = new Float32Array(n * 3), N = new Float32Array(n * 3), a = h.a; for (let i = 0, o = 0, k = 0; i < n; i++, o += 3, k += 6) { P[o] = a[k]; P[o + 1] = a[k + 1]; P[o + 2] = a[k + 2]; N[o] = a[k + 3]; N[o + 1] = a[k + 4]; N[o + 2] = a[k + 5]; } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return q; };
function fan(h, S, n) {                                 // a convex piece of n corners as triangles
  if (h.n + (n - 2) * 18 > h.a.length) { const b = new Float32Array(h.a.length * 2); b.set(h.a.subarray(0, h.n)); h.a = b; }
  const a = h.a; let o = h.n; for (let k = 1; k < n - 1; k++) for (let e = 0; e < 3; e++) { const q = (e ? k + e - 1 : 0) * 9; for (let j = 3; j < 9; j++) a[o++] = S[q + j]; } h.n = o;
}
function cut(g, F, poly, range = .22) {
  const p = g.attributes.position, P = p.array, N = g.attributes.normal.array, [O, I] = HALF, m = poly.length, { o: fo, u, v, n: w } = F; O.n = I.n = 0; let x0 = 1e99, x1 = -1e99, y0 = 1e99, y1 = -1e99; for (const [x, y] of poly) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  for (let i = 0; i < p.count; i += 3) {
    let [S, A, B] = POLY, n = 3; for (let k = 0; k < 3; k++) { const q = (i + k) * 3, o = k * 9, x = P[q] - fo.x, y = P[q + 1] - fo.y, z = P[q + 2] - fo.z; S[o] = x * u.x + y * u.y + z * u.z; S[o + 1] = x * v.x + y * v.y + z * v.z; S[o + 2] = x * w.x + y * w.y + z * w.z; S[o + 3] = P[q]; S[o + 4] = P[q + 1]; S[o + 5] = P[q + 2]; S[o + 6] = N[q]; S[o + 7] = N[q + 1]; S[o + 8] = N[q + 2]; }
    if (S[0] < x0 && S[9] < x0 && S[18] < x0 || S[0] > x1 && S[9] > x1 && S[18] > x1 || S[1] < y0 && S[10] < y0 && S[19] < y0 || S[1] > y1 && S[10] > y1 && S[19] > y1 || Math.abs(S[2]) > range && Math.abs(S[11]) > range && Math.abs(S[20]) > range) { fan(O, S, 3); continue; }
    for (let e = 0; e < m && n > 2; e++) {
      const a = poly[e], b = poly[(e + 1) % m], ex = b[0] - a[0], ey = b[1] - a[1]; let na = 0, nb = 0;
      for (let k = 0; k < n; k++) {
        const q = k * 9, r = (k + 1) % n * 9, fq = ex * (S[q + 1] - a[1]) - ey * (S[q] - a[0]), fr = ex * (S[r + 1] - a[1]) - ey * (S[r] - a[0]); if (fq >= 0) { for (let j = 0; j < 9; j++) A[na * 9 + j] = S[q + j]; na++; } else { for (let j = 0; j < 9; j++) B[nb * 9 + j] = S[q + j]; nb++; }
        if (fq >= 0 !== fr >= 0) { const t = fq / (fq - fr); for (let j = 0; j < 9; j++) A[na * 9 + j] = B[nb * 9 + j] = S[q + j] + (S[r + j] - S[q + j]) * t; na++; nb++; }
      }
      if (nb > 2) fan(O, B, nb); const s = S; S = A; A = s; n = na;
    }
    if (n > 2) fan(I, S, n);
  }
  return [half(O), half(I)];
}
// depth of the surface below a point of the frame
function probe(g, F, range = .22) {
  const p = g.attributes.position, P = p.array, { o, u, v, n: w } = F, deep = i => Math.abs((P[i] - o.x) * w.x + (P[i + 1] - o.y) * w.y + (P[i + 2] - o.z) * w.z) < range; let n = 0; for (let i = 0; i < p.count * 3; i += 9) if (deep(i) || deep(i + 3) || deep(i + 6)) n++;
  const T = new Float64Array(n * 9); for (let i = 0, k = 0; i < p.count * 3; i += 9) if (deep(i) || deep(i + 3) || deep(i + 6)) for (let j = i; j < i + 9; j += 3) { const x = P[j] - o.x, y = P[j + 1] - o.y, z = P[j + 2] - o.z; T[k++] = x * u.x + y * u.y + z * u.z; T[k++] = x * v.x + y * v.y + z * v.z; T[k++] = x * w.x + y * w.y + z * w.z; }
  // the triangles sorted into squares, so that a point only looks at those above it. at[c]: where square c starts in L
  let x0 = 1e99, x1 = -1e99, y0 = 1e99, y1 = -1e99; for (let i = 0; i < T.length; i += 3) { x0 = Math.min(x0, T[i]); x1 = Math.max(x1, T[i]); y0 = Math.min(y0, T[i + 1]); y1 = Math.max(y1, T[i + 1]); } const Q = 48, sx = Q / (x1 - x0 + 1e-9), sy = Q / (y1 - y0 + 1e-9), at = new Int32Array(Q * Q + 1), sq = (v, o, k) => Math.max(0, Math.min(Q - 1, Math.floor((v - o) * k))); let L = null;
  const each = f => { for (let i = 0; i < T.length; i += 9) { const e = 1e-3, xa = sq(Math.min(T[i], T[i + 3], T[i + 6]) - e, x0, sx), xb = sq(Math.max(T[i], T[i + 3], T[i + 6]) + e, x0, sx), ya = sq(Math.min(T[i + 1], T[i + 4], T[i + 7]) - e, y0, sy), yb = sq(Math.max(T[i + 1], T[i + 4], T[i + 7]) + e, y0, sy); for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) f(y * Q + x, i); } };
  each(c => at[c + 1]++); for (let c = 0; c < Q * Q; c++) at[c + 1] += at[c]; L = new Int32Array(at[Q * Q]); { const w = at.slice(); each((c, i) => { L[w[c]++] = i; }); }
  return (a, b) => {
    let best = null, near = 1e9, nd = 0; const c = sq(b, y0, sy) * Q + sq(a, x0, sx); for (let all = 0; all < 2 && best === null; all++) for (let j = all ? 0 : at[c], end = all ? T.length / 9 : at[c + 1]; j < end; j++) {   // nothing above it: the nearest corner of all
      const i = all ? j * 9 : L[j], Ax = T[i], Ay = T[i + 1], Bx = T[i + 3], By = T[i + 4], Cx = T[i + 6], Cy = T[i + 7], D = (By - Cy) * (Ax - Cx) + (Cx - Bx) * (Ay - Cy); if (Math.abs(D) < 1e-10) continue; const U = ((By - Cy) * (a - Cx) + (Cx - Bx) * (b - Cy)) / D, V = ((Cy - Ay) * (a - Cx) + (Ax - Cx) * (b - Cy)) / D, W = 1 - U - V;
      if (U > -1e-4 && V > -1e-4 && W > -1e-4) { const d = U * T[i + 2] + V * T[i + 5] + W * T[i + 8]; if (best === null || d > best) best = d; } else if (all) { const e = (Ax - a) ** 2 + (Ay - b) ** 2; if (e < near) { near = e; nd = T[i + 2]; } }
    } return best === null ? nd : best;
  };
}
const subdiv = (P, l = .02) => P.flatMap((p, i) => { const q = P[(i + 1) % P.length], n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / l)); return Array.from({ length: n }, (_, k) => [lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n)]); });
const normals2 = P => P.map((p, i) => { const n = P.length, a = P[(i + n - 1) % n], b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
// closed moulding that follows a cut edge; prof = [outward offset, height above the surface]
function ring(F, loop, prof) { const N = normals2(loop), R = loop.map((p, i) => prof.map(([o, y]) => out(F, [p[0] + N[i][0] * o, p[1] + N[i][1] * o, p[2] + y]))); R.push(R[0]); return crease(sheet(R), 38); }
function fill(F, loop) { const c = [0, 1, 2].map(k => loop.reduce((s, p) => s + p[k], 0) / loop.length), P = []; loop.forEach((p, i) => P.push(...out(F, c), ...out(F, p), ...out(F, loop[(i + 1) % loop.length]))); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; }
// bar of rectangular section through a list of points on (or behind) a surface
function bar(pts, w, d, up = [0, 1, 0]) { const U = new V3(...up), R = pts.map((p, i) => { const a = new V3(...pts[Math.max(0, i - 1)]), b = new V3(...pts[Math.min(pts.length - 1, i + 1)]), t = b.sub(a).normalize(), n = t.clone().cross(U).normalize(), q = n.clone().cross(t), c = new V3(...p); return [[1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]].map(([x, y]) => c.clone().addScaledVector(q, x * w / 2).addScaledVector(n, y * d / 2).toArray()); }); return crease(sheet(R), 30); }

export function makeSTI() {
  const S = THREE.DoubleSide, phys = o => new THREE.MeshPhysicalMaterial(o), std = o => new THREE.MeshStandardMaterial(o);
  const M = {
    paint: phys({ color: 0x1c4590, metalness: .45, roughness: .32, clearcoat: 1, clearcoatRoughness: .04, side: S }),
    glass: phys({ color: 0x1b2a3a, metalness: 0, roughness: .03, transparent: true, opacity: .4, side: S, depthWrite: false, envMapIntensity: 1.6 }),
    tint: phys({ color: 0x0c1118, metalness: 0, roughness: .03, transparent: true, opacity: .8, side: S, depthWrite: false, envMapIntensity: 1.5 }),
    black: std({ color: 0x0d0e10, roughness: .7, side: S }), trim: std({ color: 0x17181b, roughness: .5, side: S }), mesh: std({ color: 0x1b1d20, roughness: .6, metalness: .3, side: S }),
    gold: std({ color: 0xc9a852, metalness: .7, roughness: .34, side: S }), bezel: std({ color: 0x0a0b0d, roughness: .55, side: S, envMapIntensity: .45 }), steel: std({ color: 0xb4b9be, metalness: .9, roughness: .28, side: S }), refl: std({ color: 0x9aa3aa, metalness: 1, roughness: .22, side: S }), mirror: std({ name: 'mirror', color: 0xd8dde0, metalness: 1, roughness: .06, side: S }), chrome: std({ color: 0xe6eaee, metalness: 1, roughness: .12, side: S }),
    rubber: std({ color: 0x17181b, roughness: .95 }), lens: phys({ color: 0x2a3036, roughness: .02, transparent: true, opacity: .14, clearcoat: 1, depthWrite: false, envMapIntensity: 1.4 }), bulb: std({ color: 0xb9c2c8, metalness: .6, roughness: .08, side: S, emissive: 0xfff0d0, emissiveIntensity: 0 }),
    amber: phys({ color: 0xf08a1e, roughness: .15, clearcoat: 1, side: S, emissive: 0xff7a00, emissiveIntensity: .12 }), tail: phys({ color: 0xc4121a, roughness: .12, clearcoat: 1, emissive: 0xff1010, emissiveIntensity: .12, side: S }), clear: phys({ color: 0xe9d6d8, roughness: .1, clearcoat: 1, side: S }),
    dash: std({ color: 0x2a2c30, roughness: .88, side: S }), dash2: std({ color: 0x3a3d42, roughness: .8, side: S }), silver: std({ color: 0x9a9ea3, metalness: .55, roughness: .42 }), blue: std({ color: 0x24509f, roughness: .95, side: S }), cloth: std({ color: 0x202226, roughness: 1, side: S }), carpet: std({ color: 0x121317, roughness: 1, side: S }), liner: std({ color: 0xa9abad, roughness: 1, side: S }), pink: std({ color: 0xe8397f, roughness: .4 }),
  };
  M.tail.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); s.fragmentShader = 'varying vec3 vO;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
   float rb=abs(fract(vO.y*110.)-.5)*2.,rx=abs(fract(abs(vO.x)*62.)-.5)*2.; diffuseColor.rgb*=.62+.5*smoothstep(.15,.6,rb)*(.75+.25*smoothstep(.1,.5,rx)); diffuseColor.rgb*=vO.y<.712?.82:(vO.y<.716?.5:1.);`).replace('#include <emissivemap_fragment>', '{ vec2 bq=vec2(abs(vO.x)-.70,vO.y-.68); float bl=dot(bq,bq); totalEmissiveRadiance*=(.30+2.1*exp(-bl*170.)+.5*exp(-bl*28.))*(.7+.5*smoothstep(.15,.6,abs(fract(vO.y*110.)-.5)*2.)); totalEmissiveRadiance.g+=totalEmissiveRadiance.r*.10*exp(-bl*260.); }'); };
  M.clear.onBeforeCompile = s => { s.vertexShader = 'varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;'); s.fragmentShader = 'varying vec3 vO;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
   float cx=abs(fract(abs(vO.x)*46.)-.5)*2.; diffuseColor.rgb*=(.74+.26*smoothstep(.12,.55,cx))*(.72+.28*smoothstep(.785,.86,vO.y)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.2,.22),.22*(1.-smoothstep(.785,.84,vO.y)));`); };
  const car = new THREE.Group(), body = new THREE.Group(), cab = new THREE.Group(), glassG = new THREE.Group(); car.add(body); body.add(cab, glassG);
  const add = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, p = body) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = p === body && !m.transparent; o.receiveShadow = p === cab; p.add(o); return o; };
  const sides = f => { for (const s of [-1, 1]) f(s); };

  // ---- body shell in one piece: the nose and the tail are lofted from the rounded bumper line to the first
  // and last section, so every reflection runs on from wing to front; the cabin opening is left out
  const ZF = -1.7, ZR = 1.98, K3 = 3, zs = new Set([ZF, ZR, -.93, 1.4]); for (let z = ZF; z < ZR; z += .07) zs.add(+z.toFixed(3)); for (const a of AX) for (let i = 0; i <= 16; i++) zs.add(+(a + Math.cos(i / 16 * Math.PI) * ARCH).toFixed(3)); for (const z of [1.57, 1.571]) zs.add(z);
  const fine = z => { const h = section(z), r = []; const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); for (let i = 0; i < h.length - 1; i++) for (let k = 0; k < K3; k++) r.push(i > 2 && i < 6 ? h[i].map((v, c) => cr(i === 3 ? 2 * v - h[i + 1][c] : h[i - 1][c], v, h[i + 1][c], h[i + 2][c], k / K3)) : h[i].map((v, c) => lerp(v, h[i + 1][c], k / K3))); r.push(h[h.length - 1]); return r; };
  const loft = (row, plan, y0, prof) => { const P = spline([[row[0][0], row[0][2]], ...plan], 240), k0 = 6 * K3, xe = row[k0][0] - .01, ie = P.findIndex(p => p[0] < xe), A = row.map((q, j) => { if (j <= k0) return P[Math.round(ie * Math.pow(j / k0, .85))]; const i = P.findIndex(p => p[0] <= q[0] + 1e-6); return P[i < 0 ? 240 : i]; }); return prof.map(([t, v]) => row.map((q, j) => { const f = j === 0 ? 0 : v, yb = Math.min(y0, q[1]); return [lerp(A[j][0], q[0], t), lerp(yb, q[1], j === 0 ? 1 : f), lerp(A[j][1], q[2], t)]; })); };
  const Z = [...zs].filter(z => z >= ZF && z <= ZR).sort((a, b) => a - b), half = Z.map(fine);
  const nose = loft(half[0], [[.836, -1.86], [.8, -1.98], [.73, -2.07], [.62, -2.128], [.45, -2.162], [.22, -2.176], [0, -2.18]], .53, [[0, 0], [.012, .19], [.035, .365], [.07, .5], [.115, .597], [.18, .675], [.27, .735], [.4, .79], [.56, .848], [.76, .917]]);
  const stern = loft(half[half.length - 1], [[.812, 2.05], [.775, 2.105], [.7, 2.133], [.5, 2.146], [.25, 2.152], [0, 2.154]], .56, [[0, 0], [.012, .3], [.026, .58], [.045, .8], [.075, .92], [.13, .975], [.3, .997], [.7, 1]]).reverse();
  const rows = [...nose, ...half, ...stern].map(h => [...h, ...h.slice(0, -1).reverse().map(q => [-q[0], q[1], q[2]])]), nn = rows[0].length - 1, z0 = nose.length;
  let shell = crease(sheet(rows, (i, j) => { const J = Math.min(j, nn - 1 - j), k = i - z0, z = k >= 0 && k < Z.length - 1 ? (Z[k] + Z[k + 1]) / 2 : 9; return !(J >= 6 * K3 && z > -.93 && z < 1.4); }), 17);
  // cuts an outline out of a painted part and returns its edge and the removed piece
  const opening = (g, F, poly, l) => { const d = probe(g, F), loop = subdiv(poly, l).map(([a, b]) => [a, b, d(a, b)]), [o, i] = cut(g, F, poly); return { g: o, piece: i, loop, d }; };
  const inset = (loop, o, z) => { const N = normals2(loop); return loop.map((p, i) => [p[0] + N[i][0] * o, p[1] + N[i][1] * o, p[2] + z]); };
  const recess = (F, loop, depth, m, o = -.004) => { add(ring(F, loop, [[0, 0], [o, -depth]]), m); add(fill(F, inset(loop, o, -depth)), m); };
  const decal = (g, F, w, h, tex) => { const d = probe(g, F), nx = 10, ny = 4, P = [], U = [], I = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = (i / nx - .5) * w, b = (j / ny - .5) * h; P.push(...out(F, [a, b, d(a, b) + .0025])); U.push(i / nx, j / ny); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; I.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); q.computeVertexNormals(); return add(q, std({ map: tex, transparent: true, roughness: .4, polygonOffset: true, polygonOffsetFactor: -2 })); };
  const seam = (g, F, pts, w = .0042, m = M.black) => { const d = probe(g, F), P = []; pts.map(p => into(F, p)).forEach((p, i, A) => { if (!i) return P.push(p); const q = A[i - 1], n = Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / .025); for (let k = 1; k <= n; k++) P.push([lerp(q[0], p[0], k / n), lerp(q[1], p[1], k / n)]); }); add(sheet(P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ox = -(b[1] - a[1]) / l * w, oy = (b[0] - a[0]) / l * w; return [1, -1].map(s => { const x = p[0] + ox * s, y = p[1] + oy * s; return out(F, [x, y, d(p[0], p[1]) + .0024]); }); })), m); };
  const stiTex = (col = '#ff5c9f') => canvasTex(256, 102, (c, w, h) => { c.font = `italic 900 ${h}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText('STI', w / 2, h * .54); });
  { const h = section(-.945), P = [...h, ...h.slice(0, -1).reverse().map(q => [-q[0], q[1], q[2]])].map(q => [q[0] * .995, q[1] - .004]); P.push([-.8, .22], [.8, .22]); const g = new THREE.ShapeGeometry(new THREE.Shape(P.map(q => new THREE.Vector2(...q)))); g.deleteAttribute('uv'); add(g, M.black, 0, 0, -.945); }   // bulkhead
  // arch lips
  for (const a of AX) sides(s => { const R = []; for (let i = 0; i <= 26; i++) { const t = i / 26 * Math.PI, c = Math.cos(t), n = Math.sin(t), z = a + c * ARCH, y = WR + n * ARCH, x = sideX(clamp(z, -2.03, 2.1), Math.max(y, .24)) + .001; R.push([[s * (x - .05), WR + n * (ARCH - .006), a + c * (ARCH - .006)], [s * (x + .012), WR + n * (ARCH - .004), a + c * (ARCH - .004)], [s * (x + .012), WR + n * (ARCH + .022), a + c * (ARCH + .022)], [s * (x - .004), WR + n * (ARCH + .04), a + c * (ARCH + .04)]]); } add(crease(sheet(R), 30), M.paint); });
  // wells
  for (const a of AX) sides(s => { const R = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * Math.PI; R.push([[s * .83, WR + Math.sin(t) * ARCH, a + Math.cos(t) * ARCH], [s * .5, WR + Math.sin(t) * ARCH, a + Math.cos(t) * ARCH]]); } add(sheet(R), M.black); add(new THREE.CircleGeometry(ARCH, 20), M.black, s * .5, WR, a, 0, s * Math.PI / 2); });
  add(cbox(1.3, .05, 3.9), M.black, 0, .2, 0);

  // ---- front bumper: one skin, with the intake and the two fog-lamp covers cut out of it
  const fp = mirror(spline([[.872, -1.675], [.872, -1.8], [.858, -1.92], [.815, -2.025], [.735, -2.1], [.62, -2.152], [.45, -2.186], [.22, -2.204], [0, -2.21]], 26));
  let nb = sweep(fp, [[-.06, .185], [0, .2], [.005, .235], [.005, .43], [.002, .488], [-.008, .52], [-.026, .533], [-.036, .534]]);
  { const F = frame([0, .335, -2.2], [0, 0, -1]), o = opening(nb, F, outline(F, [[-.43, .262, 0], [.43, .262, 0], [.45, .29, 0], [.44, .4, 0], [.415, .418, 0], [-.415, .418, 0], [-.44, .4, 0], [-.45, .29, 0]]), .04); nb = o.g;
    recess(F, o.loop, .085, M.black); add(ring(F, o.loop, [[.002, .0005], [-.004, .004], [-.012, -.004], [-.012, -.03]]), M.trim);
    for (let i = 1; i < 6; i++) { const y = -.073 + i * .0262; add(bar(Array.from({ length: 13 }, (_, k) => { const a = (k / 6 - 1) * .437; return out(F, [a, y, o.d(a, y) - .04]); }), .007, .014), M.mesh); }
    for (let i = -10; i <= 10; i++) { const a = i * .041; add(bar([out(F, [a, -.072, o.d(a, 0) - .046]), out(F, [a, .082, o.d(a, 0) - .046])], .006, .01, [1, 0, 0]), M.mesh); } }
  sides(s => {
    const F = frame([s * .635, .345, -2.15], [s * .3, 0, -1]), o = opening(nb, F, ccw([[-.1, -.072], [.1, -.072], [.108, -.06], [.108, .045], [.082, .072], [-.082, .072], [-.108, .045], [-.108, -.06]])); nb = o.g;
    add(o.piece, M.paint); add(ring(F, o.loop, [[.003, .0004], [.0015, .0025], [-.003, .0025], [-.0045, .0004]]), M.black); decal(o.piece, F, .15, .06, stiTex());
  });
  add(nb, M.paint);
  add(sweep(fp.filter(p => p[1] < -1.74), [[-.1, .172], [.014, .16], [.022, .172], [.012, .186], [-.02, .19]]), M.trim);     // splitter

  // ---- grille
  { const F = frame([0, .62, -2.17], [0, .06, -1]), o = opening(shell, F, outline(F, [[-.395, .567, -2.17], [.395, .567, -2.17], [.415, .58, -2.17], [.39, .662, -2.17], [.36, .678, -2.17], [-.36, .678, -2.17], [-.39, .662, -2.17], [-.415, .58, -2.17]]), .035); shell = o.g;
    recess(F, o.loop, .075, M.black); add(ring(F, o.loop, [[.016, .0003], [.012, .008], [.002, .011], [-.006, .007], [-.008, -.02]]), M.paint);
    for (let i = 0; i < 4; i++) { const y = -.03 + i * .023, W = .372 - i * .008; add(bar(Array.from({ length: 13 }, (_, k) => { const a = (k / 6 - 1) * W; return out(F, [a, y, o.d(a, y) - .028]); }), .007, .022), M.trim); }
    const z = o.d(0, .005), e = (r, d, m, k) => { const q = new THREE.SphereGeometry(1, 28, 16); const p = out(F, [0, .003, z + d]); const x = add(q, m, ...p); x.scale.set(r * 1.62, r, k); }; e(.036, -.006, M.chrome, .012); e(.031, -.0035, std({ color: 0x0b2d86, roughness: .25, side: S }), .0125); for (const [x, y, r] of [[-.024, .006, .0065], [-.004, .008, .004], [.012, .011, .004], [.024, .002, .004], [.004, -.012, .004], [-.012, -.007, .004]]) add(new THREE.SphereGeometry(r, 10, 8), M.chrome, ...out(F, [x, .003 + y, z + .0075])).scale.z = .35; }

  // ---- headlamps: the outline is cut out of the wing, then lined with a housing whose edge is the cut itself.
  // A flat bezel closes the housing and both reflectors sink into round holes in it, so nothing can poke through.
  sides(s => {
    const C = [s * .612, .661, -2.1]; let n = [s * .42, .42, -1], F, o;
    const egg = F => { const e = Math.sign(F.u.x * s) || 1; return ccw(Array.from({ length: 44 }, (_, i) => { const a = i / 44 * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); return [e * c * (c > 0 ? .163 : .137), q * .111 * (1 + .1 * c) + .012 * c]; })); };
    for (let k = 0; k < 3; k++) { F = frame(C, n); const d = probe(shell, F), L = egg(F).map(([a, b]) => new V3(...out(F, [a, b, d(a, b)]))), c = L.reduce((x, p) => x.add(p), new V3()).multiplyScalar(1 / L.length), m = new V3(); L.forEach((p, i) => m.add(p.clone().sub(c).cross(L[(i + 1) % L.length].clone().sub(c)))); m.normalize(); if (m.z > 0) m.negate(); n = m.toArray(); }
    F = frame(C, n); o = opening(shell, F, egg(F), .012); shell = o.g; const e = Math.sign(F.u.x * s) || 1, ds = o.loop.map(p => p[2]), mean = ds.reduce((a, b) => a + b) / ds.length, floor = Math.min(...ds) - .012;
    add(ring(F, o.loop, [[.0045, .0004], [.002, .002], [-.002, .0015], [-.005, -.004]]), M.black);
    const N = normals2(o.loop), I = o.loop.map((p, i) => [p[0] - N[i][0] * .011, p[1] - N[i][1] * .011, floor]); { const R = o.loop.map((p, i) => [out(F, [p[0] - N[i][0] * .004, p[1] - N[i][1] * .004, p[2] - .002]), out(F, I[i])]); R.push(R[0]); add(crease(sheet(R), 40), M.bezel); }
    const mat = new THREE.Matrix4().makeBasis(F.u, F.v, F.n).setPosition(F.o), put = (g, m, a, b, d) => { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(mat.clone().multiply(new THREE.Matrix4().makeTranslation(a, b, d))); return add(g, m); };
    const lamps = [[e * .064, .012, .068, 1], [e * -.071, -.012, .05, 0]], sh = new THREE.Shape(I.map(p => new THREE.Vector2(p[0], p[1]))); for (const [a, b, r] of lamps) sh.holes.push(new THREE.Path().absarc(a, b, r, 0, Math.PI * 2, true)); { const g = new THREE.ShapeGeometry(sh, 36); g.deleteAttribute('uv'); put(g, M.bezel, 0, 0, floor); }
    const lathe = (P, k = 40) => { const g = new THREE.LatheGeometry(P.map(q => new THREE.Vector2(...q)), k).rotateX(Math.PI / 2); g.deleteAttribute('uv'); return g; };
    for (const [a, b, r, low] of lamps) { put(lathe([[r + .0035, 0], [r + .002, .0035], [r - .002, .0035], [r - .003, 0]]), M.chrome, a, b, floor); put(lathe([[r, 0], [r * .93, -.016], [r * .74, -.034], [r * .5, -.046], [0, -.052]]), M.refl, a, b, floor);
      if (low) { put(lathe([[r * .56, -.042], [r * .56, -.014], [r * .5, -.01], [r * .47, -.014]]), M.steel, a, b, floor); put(lathe([[r * .5, -.014], [r * .4, -.004], [r * .2, .002], [0, .003]]), M.bulb, a, b, floor); } else { put(lathe([[r * .3, -.046], [r * .3, -.02], [r * .2, -.012], [0, -.01]]), M.bulb, a, b, floor); } }
    { const c = [0, 1].map(k => o.loop.reduce((q, p) => q + p[k], 0) / o.loop.length), R = [1, .94, .84, .7, .52, .3, .02].map(r => { const L = o.loop.map(p => out(F, [lerp(c[0], p[0], r), lerp(c[1], p[1], r), lerp(mean, p[2], r) + .03 * (1 - r * r)])); return [...L, L[0]]; }); const g = crease(sheet(R), 60); const dm = add(g, M.lens); dm.renderOrder = 3; }
    // side repeaters, let into the wing
    const G = frame([s * .85, .655, -1.79], [s, 0, -.12]), f = Math.sign(G.u.z), r = opening(shell, G, ccw([[-.07, -.024], [-.062, -.03], [.05, -.034], [.075, 0], [.05, .03], [-.055, .026], [-.066, .02]].map(([a, b]) => [a * f, b])), .015); shell = r.g; add(r.piece, M.amber); add(ring(G, r.loop, [[.004, .0003], [.002, .003], [-.003, .003], [-.005, .0003]]), M.amber);
  });
  // ---- panel gaps, handles, skirts
  const gT0 = frame([0, .8, -1.5], [0, 1, .0001]);
  sides(s => {
    const F = frame([s * .85, .6, 0], [s, 0, 0]), q = P => P.map(([z, y]) => [s * .85, y, z]);
    seam(shell, F, q([[-.86, .262], [-.865, .6], [-.88, .868]])); seam(shell, F, q([[.215, .262], [.215, .885]])); seam(shell, F, q([[.895, .885], [.885, .74], [.86, .66], [.82, .56], [.79, .45], [.775, .262]])); seam(shell, F, q([[-.86, .262], [.775, .262]]));
    for (const z of [.07, .75]) { const o = opening(shell, frame([s * .85, .79, z], [s, 0, 0]), ccw([[-.09, -.02], [-.075, -.028], [.075, -.028], [.09, -.02], [.09, .02], [.075, .028], [-.075, .028], [-.09, .02]])), G = frame([s * .85, .79, z], [s, 0, 0]); shell = o.g; recess(G, o.loop, .018, M.black, -.003); add(bar(Array.from({ length: 9 }, (_, k) => { const a = (k / 4 - 1) * .084, t = 1 - Math.pow(Math.abs(k / 4 - 1), 4); return out(G, [a, .006, o.d(a, .006) + .004 + .012 * t]); }), .026, .012), M.paint); add(new THREE.CylinderGeometry(.008, .008, .004, 12), M.steel, ...out(G, [Math.sign(G.u.z) * .075, -.016, o.d(0, 0) - .006]), 0, 0, Math.PI / 2); }
    if (s > 0) { const G = frame([s * .85, .77, 1.7], [s, 0, 0]), o = opening(shell, G, ccw([[-.066, -.06], [-.055, -.07], [.055, -.07], [.066, -.06], [.066, .06], [.055, .07], [-.055, .07], [-.066, .06]])); shell = o.g; add(o.piece, M.paint); add(ring(G, o.loop, [[.0025, -.001], [.0015, .0008], [-.0015, .0008], [-.0025, -.001]]), M.black); }
    { const G = frame([s * .85, .735, -.935], [s, 0, 0]), o = opening(shell, G, Array.from({ length: 18 }, (_, i) => [Math.cos(i / 9 * Math.PI) * .024, Math.sin(i / 9 * Math.PI) * .015])); shell = o.g; add(ring(G, o.loop, [[.003, 0], [.001, .004], [-.004, .005]]), M.amber); add(fill(G, inset(o.loop, -.004, .005)), M.amber); }
    decal(shell, frame([s * .85, .47, -.5], [s, 0, 0]), .36, .03, canvasTex(330, 32, c => { c.fillStyle = '#ff5c9f'; c.fillRect(0, 9, 18, 14); c.fillStyle = '#e9edf4'; c.font = 'italic 700 24px Arial'; c.fillText('WRX STI', 28, 24); }));
    seam(shell, gT0, new THREE.CatmullRomCurve3([[.7, -.95], [.695, -1.3], [.67, -1.6], [.628, -1.83], [.572, -2.0]].map(([x, z]) => new V3(s * x, .9, z))).getPoints(24).map(p => p.toArray()));           // bonnet edge down to the lamp
  });
  seam(shell, frame([0, .7, -2.15], [0, .9, -1]), Array.from({ length: 15 }, (_, i) => { const x = (i / 7 - 1) * .475, k = Math.abs(x) / .475; return [x, .708 - .01 * k * k, -2.135 + .03 * k * k]; }));   // front edge of the bonnet, above the grille
  sides(s => {
    const pr = [[.83, .33], [.868, .3], [.888, .245], [.88, .195], [.8, .185]], R = [-.925, -.86, .74, .815].map((z, i) => pr.map(([x, y]) => [s * (i === 0 || i === 3 ? x - .025 : x), y, z])); add(crease(sheet(R), 20), M.paint); });

  // ---- bonnet scoop
  { const K = [[-1.475, .262, .082], [-1.44, .268, .094], [-1.3, .272, .098], [-1.12, .262, .082], [-.97, .245, .05], [-.84, .225, .012]], sec = ([z, w, h], q = 0, dz = 0) => { const b = x => topY(z, x) - .003; return [[-w - .045, b(w + .045), z + dz], [-w - .012 + q, b(w) + h * .45, z + dz], [-w + .004 + q, b(w) + h * .8 - q * .5, z + dz], [-w + .04 + q, b(w) + h - q, z + dz], [-w * .5, b(w * .5) + h + .003 - q, z + dz], [0, b(0) + h + .004 - q, z + dz], [w * .5, b(w * .5) + h + .003 - q, z + dz], [w - .04 - q, b(w) + h - q, z + dz], [w - .004 - q, b(w) + h * .8 - q * .5, z + dz], [w + .012 - q, b(w) + h * .45, z + dz], [w + .045, b(w + .045), z + dz]]; };
    add(crease(sheet(K.map(k => sec(k))), 32), M.paint); const a = sec(K[0]), i0 = sec(K[0], .013), i1 = sec(K[0], .015, .11); add(crease(sheet([a, i0].map(r => r.slice(1, -1))), 20), M.paint); add(sheet([i0, i1]), M.black);
    { const z = -1.41, P = i0.map(p => [p[0], p[1], z]); add(fill(frame([0, .9, z], [0, 0, -1]), P.map(p => into(frame([0, .9, z], [0, 0, -1]), p))), M.black); }
    for (let i = 0; i < 4; i++) add(bar([-.252 + i * .002, -.12, 0, .12, .252 - i * .002].map(x => [x, topY(-1.45, x) + .016 + i * .0165, -1.447]), .005, .012), M.mesh); for (let i = -7; i <= 7; i++) { const x = i * .033, y = topY(-1.45, x); add(bar([[x, y + .014, -1.443], [x, y + .078, -1.443]], .004, .008, [1, 0, 0]), M.mesh); } }

  // ---- rear bumper, lamps, wing
  const rp = mirror(spline([[.87, 1.565], [.869, 1.75], [.856, 1.92], [.815, 2.05], [.735, 2.135], [.6, 2.175], [.4, 2.195], [.2, 2.203], [0, 2.206]], 26)).reverse();
  let rb = (() => {                                        // painted down to the lower edge, a crease at mid height, corners that drop behind the wheels
    const prof = [[-.075, .232], [-.01, .246], [.008, .275], [.014, .36], [.013, .47], [.008, .532], [-.006, .556], [-.03, .59], [-.052, .606], [-.11, .612]];
    return crease(sheet(rp.map((p, i) => { const a = rp[Math.max(0, i - 1)], b = rp[Math.min(rp.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), nx = -dz / l, nz = dx / l, k = clamp((Math.abs(p[0]) - .6) / .12, 0, 1), e = k * k * (3 - 2 * k); return prof.map(([o, y], j) => [p[0] + nx * (o + (j > 0 && j < 6 ? .012 * e : 0)), y - (j < 3 ? .034 * e : 0), p[1] + nz * (o + (j > 0 && j < 6 ? .012 * e : 0))]); })), 22); })();
  { const F = frame([0, .41, 2.21], [0, 0, 1]), o = opening(rb, F, outline(F, [[-.3, .315, 0], [.3, .315, 0], [.318, .33, 0], [.334, .47, 0], [.32, .492, 0], [-.32, .492, 0], [-.334, .47, 0], [-.318, .33, 0]]), .04); rb = o.g; recess(F, o.loop, .034, M.paint, -.012); add(ring(F, o.loop, [[.012, .0004], [.006, .003], [-.001, .001], [-.004, -.006]]), M.paint); }
  add(rb, M.paint); add(cbox(1.1, .02, .5), M.black, 0, .25, 1.92);
  // one large round tail pipe on the left, under the bumper
  { const x = -.36, y = .2, lathe = P => new THREE.LatheGeometry(P.map(q => new THREE.Vector2(...q)), 32).rotateX(Math.PI / 2); add(lathe([[.05, 1.75], [.05, 2.0], [.06, 2.02], [.06, 2.215], [.063, 2.22], [.063, 2.226], [.055, 2.226], [.054, 2.2], [.054, 2.02]]), M.chrome, x, y, 0); add(new THREE.CylinderGeometry(.054, .054, .02, 24), M.black, x, y, 2.06, Math.PI / 2); add(new THREE.CylinderGeometry(.095, .095, .5, 20), M.steel, x + .06, .26, 1.78, 0, 0, Math.PI / 2); }
  sides(s => {                                            // tail lamps: a slanting inner edge, clear above and red below, wrapped round the corner
    const F = frame([s * .7, .775, 2.12], [s * .75, 0, 1]), o = opening(shell, F, outline(F, [[s * .47, .634, 2.147], [s * .552, .832, 2.135], [s * .575, .848, 2.13], [s * .775, .908, 2.0], [s * .81, .9, 1.88], [s * .826, .79, 1.85], [s * .822, .655, 1.88], [s * .7, .632, 2.12]]), .02); shell = o.g;
    const lens = (g, m, lift) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const n = F.n; p.setXYZ(i, p.getX(i) + n.x * lift, p.getY(i), p.getZ(i) + n.z * lift); } add(g, m); }, [low, up] = cut(o.piece, F, [[-.5, .012], [.5, .012], [.5, .4], [-.5, .4]]); lens(low, M.tail, .003); lens(up, M.clear, .003);
    add(ring(F, o.loop, [[.004, .0002], [.002, .0045], [-.006, .005], [-.0075, .002]]), M.tail); add(ring(F, o.loop, [[.0065, .0004], [.0035, .0012]]), M.black);
    const X = o.loop.flatMap((p, i) => { const q = o.loop[(i + 1) % o.loop.length]; return (p[1] - .012) * (q[1] - .012) <= 0 && p[1] !== q[1] ? [lerp(p[0], q[0], (.012 - p[1]) / (q[1] - p[1]))] : []; }), L = Array.from({ length: 19 }, (_, i) => lerp(Math.min(...X) + .005, Math.max(...X) - .005, i / 18)); add(bar(L.map(a => out(F, [a, .012, o.d(a, .012) + .004])), .004, .004), M.tail);
  });
  { // the wing: one closed loop, the lower blade lying on the boot, the ends leaning in to a full-width upper blade
    const half = new THREE.CatmullRomCurve3([[0, 1.032], [.3, 1.032], [.58, 1.033], [.68, 1.046], [.745, 1.066], [.768, 1.1], [.752, 1.17], [.728, 1.24], [.708, 1.288], [.678, 1.306], [.57, 1.309], [.28, 1.31], [0, 1.31]].map(([x, y]) => new V3(x, y, 0)), false, 'centripetal').getSpacedPoints(60).map(p => [p.x, p.y]), loop = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])]; loop.push(loop[0]);
    const N = loop.length - 1, R = loop.map(([x, y], i) => { const a = loop[(i + N - 1) % N], b = loop[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, u = clamp((y - 1.05) / .24, 0, 1), z0 = lerp(1.9, 1.965, u), z1 = lerp(2.2, 2.215, u), th = lerp(.052, .036, u), up = u > .97 ? 1 : 0, c = z1 - z0;
      return [[0, 0], [.05, .5], [.2, .95], [.45, 1], [.8, .55], [.97, .3], [1, .18], [1, -.18], [.97, -.3], [.8, -.5], [.45, -.8], [.2, -.8], [.05, -.45], [0, 0]].map(([k, o]) => [x + nx * o * th / 2, y + ny * o * th / 2 + (k - .5) * .02 * up, z0 + c * k]); });
    add(crease(sheet(R), 32), M.paint); sides(s => add(cbox(.011, .25, .11, .003), M.black, s * .225, 1.175, 2.09, -.08)); add(cbox(.34, .017, .012, .004), M.trim, 0, 1.032, 2.2); add(cbox(.32, .01, .012, .003), M.tail, 0, 1.032, 2.203); }
  // boot lid gap, plate recess, plates and badges
  { const F = frame([0, .77, 2.15], [0, 0, 1]), line = (x0, y0, x1, y1) => seam(shell, F, [[x0, y0, 0], [x1, y1, 0]]); line(-.47, .616, .47, .616); sides(s => { seam(shell, F, [[s * .678, .955, 0], [s * .678, .885, 0]], .003); seam(shell, frame([0, .98, 1.7], [0, 1, .0001]), [[s * .7, .98, 1.47], [s * .705, .98, 1.8], [s * .685, .98, 2.05]]); }); seam(shell, frame([0, .98, 1.47], [0, 1, .0001]), [[-.7, .98, 1.47], [.7, .98, 1.47]]);
    seam(shell, F, [[-.44, .652, 0], [.44, .652, 0]], .0018, M.paint);
    const at2 = (x, y) => frame([x, y, 2.15], [0, 0, 1]), chrome = (c, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffffff'); g.addColorStop(.45, '#c9d0d8'); g.addColorStop(.55, '#8f98a4'); g.addColorStop(1, '#eef1f5'); c.fillStyle = g; };
    decal(shell, at2(0, .792), .5, .032, canvasTex(1000, 64, (c, w, h) => { c.font = '700 72px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; chrome(c, h); c.strokeStyle = c.fillStyle; c.lineWidth = 5; [...'SUBARU'].forEach((ch, i) => { c.save(); c.translate(66 + i * 173.5, h * .55); c.scale(1.75, .92); c.fillText(ch, 0, 0); c.strokeText(ch, 0, 0); c.restore(); }); }));
    decal(shell, at2(-.36, .706), .14, .038, canvasTex(368, 100, (c, w, h) => { c.font = '900 104px "Arial Black", Arial, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'center'; chrome(c, h); c.strokeStyle = c.fillStyle; c.lineWidth = 9; c.fillText('WRX', w / 2, h * .56, w - 24); c.strokeText('WRX', w / 2, h * .56, w - 24); }));
    decal(shell, at2(-.36, .675), .14, .019, canvasTex(368, 50, (c, w, h) => { chrome(c, h); c.fillRect(0, 0, w, h); c.fillStyle = '#1a3c86'; c.fillRect(5, 5, w - 10, h - 10); c.font = '700 40px Arial'; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = '#eef1f5'; c.fillText('IMPREZA', w / 2, h * .55, w - 30); }));
    decal(shell, at2(-.165, .642), .13, .028, canvasTex(260, 56, (c, w, h) => { c.fillStyle = '#c3c9d0'; c.fillRect(0, 0, w, h); c.fillStyle = '#15161a'; c.fillRect(4, 4, w - 8, h - 8); c.font = 'italic 900 34px Arial'; c.textBaseline = 'middle'; c.fillStyle = '#e8476f'; c.fillText('STI', 14, h * .55); c.fillStyle = '#c3c9d0'; c.fillRect(92, 18, 146, 5); c.fillRect(92, 32, 120, 5); }));
    decal(shell, at2(.4, .702), .115, .046, stiTex('#ff8fb4')); { const d = probe(shell, at2(.3, .702))(0, 0); add(new THREE.CylinderGeometry(.0165, .0165, .006, 24), M.chrome, .3, .702, 2.15 + d + .002, Math.PI / 2); add(new THREE.CylinderGeometry(.0105, .0105, .008, 20), M.steel, .3, .702, 2.15 + d + .003, Math.PI / 2); add(cbox(.004, .014, .004, .001), M.black, .3, .702, 2.15 + d + .007); } }
  const num = bg => canvasTex(512, 114, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = '#111'; c.lineWidth = 5; c.strokeRect(4, 4, w - 8, h - 8); c.fillStyle = '#143f9e'; c.fillRect(8, 8, 46, h - 16); c.fillStyle = '#111'; c.font = `700 ${h * .84}px Arial Narrow, Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PFO 047', w / 2 + 24, h * .55); });
  const pl = (bg, y, z, r) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.5, .11), std({ map: num(bg), roughness: .5 })); m.position.set(0, y, z); m.rotation.y = r; body.add(m); }; pl('#f4f4ef', .345, -2.2305, Math.PI); pl('#f2c81e', .408, 2.1995, 0); add(cbox(.52, .126, .012, .004), M.trim, 0, .345, -2.223); add(cbox(.524, .126, .012, .004), M.silver, 0, .408, 2.192); sides(s => add(cbox(.03, .04, .05), M.black, s * .15, .345, -2.195));
  add(shell, M.paint);
  function textMesh(w, h, f, W = 256, H = 64) { return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: canvasTex(W, H, f), transparent: true, roughness: .45, polygonOffset: true, polygonOffsetFactor: -2 })); }

  // ---- greenhouse: roof skin, pillars, glass, rubbers
  const RF = curve([[-.99, .925], [-.6, 1.17], [-.26, 1.365], [0, 1.41], [.3, 1.43], [.65, 1.415], [.9, 1.375], [1.18, 1.21], [1.5, .985]]), beltW = .772, roofW = .585, beltY = .93, xw = y => lerp(beltW, roofW, clamp((y - beltY) / .45, 0, 1));
  const gz = [...new Set([-.99, -.8, -.6, -.42, -.26, -.14, 0, .15, .185, .245, .3, .47, .65, .78, .9, 1.02, 1.1, 1.18, 1.3, 1.4, 1.5])];
  const sec = z => { const t = Math.max(RF(z), beltY + .004), h = t - beltY, r = Math.min(.055, h * .35), q = []; for (const k of [0, .06, .5, .94, 1]) { const y = beltY + (h - r) * k; q.push([xw(y), y, z]); } const e = q[4][0]; q.push([e - .022, t - r * .35, z], [e - .055, t, z], [e - .085, t + .004, z], [e * .45, t + .016 * Math.min(1, h * 3), z], [0, t + .02 * Math.min(1, h * 3), z]); return [...q, ...q.slice(0, -1).reverse().map(a => [-a[0], a[1], a[2]])]; };
  const gr = gz.map(sec), gn = gr[0].length - 1, kind = (i, j) => { const z = (gz[i] + gz[i + 1]) / 2, J = Math.min(j, gn - 1 - j); if (J >= 7) return z > -.26 && z < .9 ? 'roof' : 'glass'; if (J >= 4) return 'roof'; if (J === 0 || J === 3) return 'rub'; if (z > .185 && z < .245) return 'rub'; if (z > 1.02) return 'roof'; if (z < -.6) return 'rub'; if (z > .78 && z < .8) return 'rub'; return 'glass'; };
  add(crease(sheet(gr, (i, j) => kind(i, j) === 'roof'), 24), M.paint); add(crease(sheet(gr, (i, j) => kind(i, j) === 'rub'), 30), M.trim); const gl = add(crease(sheet(gr, (i, j) => kind(i, j) === 'glass' && gz[i] < .9), 30), M.glass, 0, 0, 0, 0, 0, 0, glassG); add(crease(sheet(gr, (i, j) => kind(i, j) === 'glass' && gz[i] >= .9), 30), M.tint, 0, 0, 0, 0, 0, 0, glassG); gl.castShadow = true;
  add(cbox(.018, .43, .03, .004), M.trim, .665, 1.14, .8, .08, 0, .4); add(cbox(.018, .43, .03, .004), M.trim, -.665, 1.14, .8, .08, 0, -.4);
  sides(s => { const g = new THREE.SphereGeometry(1, 28, 18), p = g.attributes.position, q = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.max(Math.abs(q(x, .55)), Math.abs(q(y, .6))); p.setXYZ(i, q(x, .55) * .102 * (1 - .12 * Math.max(0, -z)), q(y, .6) * .064 * (1 + .1 * x * s), z > 0 ? .028 : z * .075); } g.computeVertexNormals(); g.deleteAttribute('uv'); add(g, M.paint, s * .925, 1.0, -.55, 0, s * -.12); add(plate([[-.082, -.045], [.082, -.045], [.088, -.03], [.088, .038], [.07, .05], [-.078, .05], [-.088, .035], [-.088, -.034]], .002, .001), M.mirror, s * .928, 1.0, -.52, 0, s * -.12); add(plate([[-.05, -.02], [.04, -.02], [.05, .012], [-.05, .02]], .05, .006), M.trim, s * .81, .965, -.56);
    add(cbox(.5, .012, .016, .004), M.trim, s * .28 - .12, .95, -.98, -.5, .1); });

  // ---- interior (driver on the right, as sold in Cyprus)
  const I = (g, m, x, y, z, rx = 0, ry = 0, rz = 0) => add(g, m, x, y, z, rx, ry, rz, cab), D = .37;
  I(cbox(1.5, .03, 2.4), M.carpet, 0, .26, .25); I(cbox(1.5, .5, .04), M.carpet, 0, .48, -.95);
  sides(s => {                                            // door cards
    for (const [z, l] of [[-.32, 1.04], [.56, .64]]) { I(cbox(.05, .46, l), M.dash, s * .765, .5, z); I(cbox(.055, .2, l), M.dash2, s * .762, .83, z, 0, 0, s * .12); I(plate([[-l / 2 + .05, -.12], [l / 2 - .04, -.12], [l / 2 - .04, .1], [-l / 2 + .1, .13], [-l / 2 + .05, .06]], .02, .012), M.blue, s * .738, .62, z, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2); I(cbox(.075, .045, l * .55), M.dash, s * .71, .63, z + .08); I(cbox(.02, .016, .2, .006), M.silver, s * .7, .66, z + .02); I(cbox(.02, .05, .14), M.dash, s * .722, .745, z - l * .22); I(cbox(.012, .022, .1, .006), M.chrome, s * .71, .748, z - l * .22); for (let i = 0; i < 4; i++) I(cbox(.022, .008, .026, .003), M.black, s * .694, .656, z + .02 + i * .034); I(new THREE.CylinderGeometry(.075, .075, .02, 24), M.black, s * .738, .4, z - l * .28, 0, 0, Math.PI / 2); }
    I(cbox(.05, .04, 1.1), M.liner, s * .52, 1.34, .33); post([s * .745, .93, -.94], [s * .55, 1.325, -.27], .045, M.dash2); post([s * .72, .95, .215], [s * .575, 1.36, .215], .06, M.dash2); post([s * .68, .97, 1.3], [s * .5, 1.3, .95], .06, M.liner);
  });
  function post(a, b, w, m) { const A = new V3(...a), B = new V3(...b), o = new THREE.Mesh(cbox(w, w, A.distanceTo(B)), m); o.position.copy(A).add(B).multiplyScalar(.5); o.lookAt(B); cab.add(o); }
  I(cbox(1.02, .02, 1.0), M.liner, 0, 1.36, .36); I(cbox(1.0, .035, .07), M.liner, 0, 1.325, -.17); I(cbox(.24, .07, .03), M.black, 0, 1.265, -.21, .1); I(cbox(.22, .055, .004, .002), M.mirror, 0, 1.265, -.193, .1); sides(s => I(cbox(.4, .012, .12), M.liner, s * .28, 1.305, -.19, .5));
  { const prof = [[-.95, .9], [-.8, .925], [-.6, .915], [-.5, .885], [-.46, .82], [-.49, .74], [-.53, .62], [-.6, .5]], R = [-.74, -.6, -.2, .1, .4, .6, .74].map(x => prof.map(([z, y]) => [x, y, z + (Math.abs(x) > .7 ? -.02 : 0)])); I(crease(sheet(R), 40), M.dash, 0, 0, 0); }
  I(cbox(1.1, .012, .02, .005), M.silver, -.2, .795, -.468); I(cbox(.5, .15, .02), M.dash2, -.42, .69, -.5, -.3); I(cbox(.08, .012, .012, .004), M.chrome, -.42, .73, -.483);
  // instrument hood and live gauges
  { const R = []; for (let i = 0; i <= 14; i++) { const a = lerp(-.12, 1.12, i / 14) * Math.PI, x = D + Math.cos(a) * .225, y = .85 + Math.sin(a) * .105; R.push([[x, y - .02, -.7], [x, y, -.385], [D + Math.cos(a) * .21, .85 + Math.sin(a) * .09, -.385], [D + Math.cos(a) * .205, .85 + Math.sin(a) * .085, -.46]]); } I(crease(sheet(R), 40), M.dash2, 0, 0, 0); }
  const gc = document.createElement('canvas'); gc.width = 768; gc.height = 330; const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace; gt.anisotropy = 8; const gm = new THREE.Mesh(new THREE.PlaneGeometry(.4, .172), new THREE.MeshBasicMaterial({ map: gt, toneMapped: false })); gm.position.set(D, .848, -.445); gm.rotation.x = -.22; cab.add(gm);
  for (const [x, r] of [[-.128, .058], [0, .076], [.128, .058]]) I(new THREE.TorusGeometry(r, .005, 8, 36), M.silver, D + x, .85, -.438, -.22);
  // centre stack
  const cs = new THREE.Group(); cs.position.set(0, .7, -.475); cs.rotation.x = -.3; cab.add(cs); const C = (g, m, x, y, z = 0, rx = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.x = rx; cs.add(o); return o; };
  C(cbox(.3, .4, .06), M.dash2, 0, 0); sides(s => { C(cbox(.115, .075, .02), M.silver, s * .072, .148, .03); C(cbox(.1, .06, .02), M.black, s * .072, .148, .035); for (let i = 0; i < 5; i++) C(cbox(.096, .005, .016, .002), M.dash2, s * .072, .126 + i * .011, .042); }); C(cbox(.018, .05, .02), M.pink, 0, .148, .042);
  C(cbox(.26, .105, .02), M.silver, 0, .038, .032); const rad = new THREE.Mesh(new THREE.PlaneGeometry(.24, .09), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(480, 180, (c, w, h) => { c.fillStyle = '#23262a'; c.fillRect(0, 0, w, h); c.fillStyle = '#06100a'; c.fillRect(110, 56, 260, 84); c.fillStyle = '#58e08a'; c.font = '700 44px Consolas,monospace'; c.fillText('FM 100.5', 128, 114); c.fillStyle = '#0c0d0f'; c.fillRect(70, 14, 340, 14); for (const x of [54, 426]) { c.fillStyle = '#8b9096'; c.beginPath(); c.arc(x, 108, 30, 0, 7); c.fill(); c.fillStyle = '#1b1d20'; c.beginPath(); c.arc(x, 108, 20, 0, 7); c.fill(); } c.fillStyle = '#4c5157'; for (let i = 0; i < 6; i++) c.fillRect(112 + i * 43, 150, 36, 18); }) })); rad.position.set(0, .038, .0435); cs.add(rad);
  for (const x of [-.088, 0, .088]) { C(new THREE.CylinderGeometry(.034, .036, .02, 28).rotateX(Math.PI / 2), M.dash, x, -.07, .036); C(new THREE.CylinderGeometry(.024, .027, .03, 24).rotateX(Math.PI / 2), M.silver, x, -.07, .046); C(cbox(.004, .018, .006, .001), M.pink, x, -.058, .063); }
  C(cbox(.16, .04, .02), M.black, 0, -.14, .032);
  sides(s => { const o = new THREE.Group(); o.position.set(s * .665, .8, -.47); o.rotation.set(-.1, 0, 0); cab.add(o); o.add(new THREE.Mesh(new THREE.TorusGeometry(.052, .01, 10, 32), M.silver), new THREE.Mesh(new THREE.CircleGeometry(.05, 24), M.black)); for (let i = -2; i <= 2; i++) { const b = new THREE.Mesh(cbox(.088, .006, .012, .002), M.dash2); b.position.set(0, i * .017, .008); o.add(b); } });
  I(cbox(.09, .03, .02), M.black, 0, .945, -.7, -.3); { const m = new THREE.Mesh(new THREE.PlaneGeometry(.07, .022), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(140, 44, (c, w, h) => { c.fillStyle = '#04110a'; c.fillRect(0, 0, w, h); c.fillStyle = '#5bea92'; c.font = '700 36px Consolas,monospace'; c.fillText('20:47', 14, 34); }) })); m.position.set(0, .947, -.688); m.rotation.x = -.3; cab.add(m); }
  // console, gear lever, handbrake, pedals
  I(cbox(.22, .2, .95), M.dash, 0, .38, -.0); I(cbox(.17, .012, .22), M.silver, 0, .485, -.24, .08); { const g = new THREE.CylinderGeometry(.02, .062, .1, 4, 1); g.rotateY(Math.PI / 4); I(g, M.cloth, 0, .53, -.24); } const lever = new THREE.Group(); lever.position.set(0, .5, -.24); cab.add(lever); lever.add(new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .17, 10).translate(0, .085, 0), M.chrome), new THREE.Mesh(new THREE.SphereGeometry(.026, 20, 14).translate(0, .185, 0), M.pink)); const hb = new THREE.Group(); hb.position.set(.055, .49, .1); cab.add(hb); hb.add(new THREE.Mesh(cbox(.03, .032, .24, .012).translate(0, .0, -.11), M.cloth), new THREE.Mesh(cbox(.02, .02, .02).translate(0, 0, -.235), M.pink)); I(new THREE.CylinderGeometry(.042, .038, .02, 24), M.black, -.05, .49, .02); I(cbox(.2, .12, .34), M.cloth, 0, .53, .34);
  for (const [x, w] of [[D - .12, .06], [D, .06], [D + .11, .05]]) { I(cbox(w, .1, .012), M.steel, x, .42, -.78, -.5); for (let i = 0; i < 3; i++) I(cbox(w * .7, .01, .016, .002), M.black, x, .395 + i * .025, -.771 - i * .012, -.5); }
  // seats
  const seat = (x, z, w, back) => { const g = new THREE.Group(); g.position.set(x, .36, z); cab.add(g); const a = (q, m, X, Y, ZZ, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(q, m); o.position.set(X, Y, ZZ); o.rotation.set(rx, ry, rz); g.add(o); }; const T = back ? .24 : .2; a(cbox(w * .62, .13, .48, .035), M.blue, 0, .09, 0, .1); sides(s => a(cbox(w * .2, .17, .5, .04), M.cloth, s * w * .4, .11, 0, .1, 0, s * -.12)); a(cbox(w * .56, .5, .11, .035), M.blue, 0, .4, .24, T); sides(s => a(cbox(w * .19, .5, .17, .045), M.cloth, s * w * .37, .39, .215, T, s * -.2)); a(cbox(w * .74, .16, .12, .045), M.cloth, 0, .67, .305, T); if (!back) { a(cbox(.25, .15, .09, .04), M.cloth, 0, .83, .335, T); a(cbox(.16, .02, .02, .006), M.pink, 0, .7, .24, T); a(cbox(w * .8, .54, .04), M.cloth, 0, .4, .305, T); } }; seat(D, .16, .52); seat(-D, .22, .52); seat(-.34, 1.02, .6, 1); seat(.34, 1.02, .6, 1); I(cbox(1.3, .04, .3), M.cloth, 0, .955, 1.36);
  // steering wheel
  const col = new THREE.Group(); col.position.set(D, .805, -.245); col.rotation.x = -.42; cab.add(col); col.add(new THREE.Mesh(new THREE.CylinderGeometry(.035, .045, .16, 16).rotateX(Math.PI / 2).translate(0, 0, -.09), M.dash)); for (const s of [-1, 1]) { const b = new THREE.Mesh(cbox(.13, .014, .02, .005), M.black); b.position.set(s * .1, .015, -.07); b.rotation.z = s * .15; col.add(b); }
  const wheelS = new THREE.Group(); col.add(wheelS); wheelS.add(new THREE.Mesh(new THREE.TorusGeometry(.182, .0165, 14, 56), M.trim)); for (const a of [2.0, 2.9, 4.95, .1, .95]) { const t = new THREE.Mesh(new THREE.TorusGeometry(.182, .0182, 12, 8, .22), M.dash); t.rotation.z = a; wheelS.add(t); }
  wheelS.add(new THREE.Mesh(plate([[-.075, .028], [.075, .028], [.07, -.03], [.035, -.066], [-.035, -.066], [-.07, -.03]], .03, .014), M.dash)); for (const s of [-1, 1]) { const o = new THREE.Mesh(plate([[.06, .02], [.172, .014], [.172, -.012], [.06, -.022]].map(([x, y]) => [x * s, y]), .008, .005), M.dash2); wheelS.add(o); } const lo = new THREE.Mesh(plate([[-.036, -.06], [.036, -.06], [.024, -.175], [-.024, -.175]], .008, .005), M.dash2); wheelS.add(lo); const bd = new THREE.Mesh(new THREE.CylinderGeometry(.026, .026, .012, 28).rotateX(Math.PI / 2), M.black); bd.position.set(0, -.012, .03); wheelS.add(bd); const bt = textMesh(.036, .018, c => { c.fillStyle = '#ff5c9f'; c.font = 'italic 900 58px Arial'; c.textAlign = 'center'; c.fillText('STI', 128, 52); }); bt.position.set(0, -.012, .037); wheelS.add(bt);

  // ---- wheels: five pairs of spokes, gold, with calipers
  const L = (pts, s = 44) => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), s).rotateZ(-Math.PI / 2), h = .112, r = .224;
  const tyre = L([[r, -h * .9], [WR * .9, -h], [WR * .975, -h * .9], [WR, -h * .66], [WR, h * .66], [WR * .975, h * .9], [WR * .9, h], [r, h * .9]]), rim = crease(L([[r * .9, -h * .85], [r * .88, h * .3], [r * .95, h * .72], [r * .965, h * .95], [r * 1.02, h * .98], [r * 1.02, h * .8]]), 30), sp = [];
  for (let i = 0; i < 5; i++) for (const o of [-1, 1]) { const a = i / 5 * Math.PI * 2 + o * .2; sp.push([plate([[-.013, .045], [.013, .045], [.0115, r * .97], [-.0115, r * .97]], .02, .006), new THREE.Matrix4().makeRotationX(a).multiply(at(h * .7, 0, 0, 0, Math.PI / 2, 0, 1, 1, 1)).multiply(at(0, 0, 0, .05, 0, 0))]); }
  const spokes = join(sp), hub = L([[0, h * .88], [.024, h * .88], [.03, h * .8], [.058, h * .76], [.066, h * .5]], 20), disc = L([[.05, .0], [r * .8, 0], [r * .8, .024], [.05, .024]], 40), wheels = [];
  for (const [x, z, f] of [[-.752, AX[0], 1], [.752, AX[0], 1], [-.752, AX[1], 0], [.752, AX[1], 0]]) {
    const st = new THREE.Group(), side = new THREE.Group(), spin = new THREE.Group(); st.position.set(x, WR, z); st.add(side); side.add(spin); car.add(st); if (x < 0) side.rotation.y = Math.PI; const m = (g, q, p = spin) => { const o = new THREE.Mesh(g, q); o.castShadow = q === M.rubber; p.add(o); return o; };
    m(tyre, M.rubber); m(rim, M.gold); m(spokes, M.gold); m(hub, M.gold); m(disc, M.steel); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + .6; const o = m(new THREE.CylinderGeometry(.008, .008, .014, 6).rotateZ(Math.PI / 2), M.steel); o.position.set(h * .78, Math.cos(a) * .042, Math.sin(a) * .042); }
    const cal = m(cbox(.07, .2, .075, .015), M.gold, side); cal.position.set(.012, .02, (f ? 1 : -1) * (x < 0 ? -1 : 1) * .155); wheels.push({ steer: st, spin, front: !!f, dir: x < 0 ? -1 : 1 });
  }

  // everything that never moves is merged into one mesh per material, to keep drawing cheap
  body.updateMatrixWorld(true); { const inv = body.matrixWorld.clone().invert(), by = new Map(), live = new Set(); for (const g of [wheelS, lever, hb, glassG]) g.traverse(o => live.add(o)); const inCab = o => { for (; o; o = o.parent) if (o === cab) return true; return false; };
    body.traverse(o => { if (!o.isMesh || live.has(o) || o.material.map || o.material.transparent) return; const k = o.material.uuid + inCab(o); (by.get(k) || by.set(k, { m: o.material, c: inCab(o), l: [], o: [] }).get(k)).l.push([o.geometry, inv.clone().multiply(o.matrixWorld)]); by.get(k).o.push(o); });
    for (const q of by.values()) { const m = new THREE.Mesh(join(q.l), q.m); m.castShadow = !q.c; m.receiveShadow = q.c; for (const o of q.o) o.removeFromParent(); (q.c ? cab : body).add(m); } }

  let gT = 0;
  function gauges(rpm, kmh, boost, night) {
    if (gT++ % 2) return; const g = gc.getContext('2d'); g.fillStyle = '#0a0506'; g.fillRect(0, 0, 768, 330); const red = '#ff5a2a', dial = (x, y, r, n, max, v, lab, fs, step = 1, sub) => { const A = q => Math.PI * (.78 + 1.44 * q / max); const gr = g.createRadialGradient(x, y, 5, x, y, r); gr.addColorStop(0, '#2a0d0a'); gr.addColorStop(1, '#120507'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = red; for (let i = 0; i <= n * 2; i++) { const a = A(max * i / n / 2), k = i % 2 ? .93 : .88; g.lineWidth = i % 2 ? 2 : 4; g.beginPath(); g.moveTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k); g.lineTo(x + Math.cos(a) * r * .98, y + Math.sin(a) * r * .98); g.stroke(); } g.fillStyle = red; g.font = `700 ${fs}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 0; i <= n; i += step) { const a = A(max * i / n); g.fillText(sub ? sub[i] : Math.round(max * i / n), x + Math.cos(a) * r * .7, y + Math.sin(a) * r * .7); } g.font = `italic 700 ${fs * .8}px Arial`; g.fillStyle = lab === 'STI' ? '#ff5c9f' : '#d8734f'; g.fillText(lab, x, y + r * .45); const a = A(clamp(v, 0, max)); g.strokeStyle = '#ff2412'; g.lineWidth = 6; g.beginPath(); g.moveTo(x - Math.cos(a) * 14, y - Math.sin(a) * 14); g.lineTo(x + Math.cos(a) * r * .86, y + Math.sin(a) * r * .86); g.stroke(); g.fillStyle = '#1a1a1c'; g.beginPath(); g.arc(x, y, r * .13, 0, 7); g.fill(); };
    dial(138, 170, 104, 8, 8, 2 + boost * 4, 'boost', 15, 2, ['-1', '', '-.5', '', '0', '', '.5', '', '1']); dial(384, 165, 140, 9, 9, rpm / 1000, 'STI', 26); dial(630, 170, 104, 13, 260, kmh, 'km/h', 15, 2); g.strokeStyle = '#ff1f1f'; g.lineWidth = 9; g.beginPath(); g.arc(384, 165, 133, Math.PI * (.78 + 1.44 * 8 / 9), Math.PI * 2.22); g.stroke(); gt.needsUpdate = true;
  }
  gauges(0, 0, 0);
  function pose(s, o) {                                    // everything that moves on the car
    wheels.forEach(w => { w.spin.rotation.x = -s.spin * w.dir; if (w.front) w.steer.rotation.y = s.steer; }); wheelS.rotation.z = o.wheel ?? s.steer * 6; M.tail.emissiveIntensity = o.brake ? 2.6 : o.lights ? .8 : .12; M.bulb.emissiveIntensity = o.lights ? 3 : .05; const G = [[0, 0], [-1, -1], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 1]][o.gear] || [0, 0]; lever.rotation.set(G[1] * .16, 0, -G[0] * .16); hb.rotation.x = o.hand ? .42 : 0; glassG.visible = !o.inside; if (o.inside) gauges(s.rpm, s.speed * 3.6, s.boost);
  }
  return { group: car, body, cab, glassG, wheels, pose, mats: { paint: M.paint, tail: M.tail, bulb: M.bulb }, column: col, eye: [D, 1.17, .21], L: 2.525 };
}
export { curve, smooth, sheet, join, cbox, plate, canvasTex, spline, frame, into, out, ccw, outline, cut, probe, subdiv, normals2, ring, fill, bar };   // the panel tools, also used by coachwork.js

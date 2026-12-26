// Shared bodywork for the cars traced from blueprints (cayman.js, s2000.js, mx5.js, colt.js, prado.js). Metres, front points to -Z, driver on the right.
// The skin is one surface: a plan outline (nose, flank, tail) with rounded shoulders that run into a height map of bonnet, wings and boot.
// Wheel arches, lamps, intakes and windows are then cut out of it with the same tools as on the STI.
import * as THREE from 'three';
import { crease, curve, smooth, sheet, join, cbox, plate, canvasTex, spline, frame, into, out, ccw, outline, cut, probe, subdiv, normals2, ring, fill, bar } from './sti.js';
import { at } from './cars.js';
export { curve, smooth, frame, out, ccw, outline, cbox, plate, canvasTex, bar, at, sheet, crease };
export const V3 = THREE.Vector3, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), bell = (v, c, w) => Math.exp(-(((v - c) / w) ** 2));
// rounds the corners of an outline (points of any dimension) and keeps it convex
export const soft = (P, n = 2, k = .24) => { for (; n--;) P = P.flatMap((p, i) => { const q = P[(i + 1) % P.length]; return [p.map((v, c) => lerp(v, q[c], k)), p.map((v, c) => lerp(v, q[c], 1 - k))]; }); return P; };
export const lathe = (P, n = 36) => { const g = new THREE.LatheGeometry(P.map(q => new THREE.Vector2(...q)), n); g.deleteAttribute('uv'); return g; };

// the outline of a car seen from above, [x, z] from nose to tail: depth of the nose and tail at x, and points laid on them
export const ends = PLAN => {
  const fz = x => { x = Math.abs(x); let i = 1; while (PLAN[i][0] < x) i++; return lerp(PLAN[i - 1][1], PLAN[i][1], (x - PLAN[i - 1][0]) / (PLAN[i][0] - PLAN[i - 1][0])); }, rz = x => { x = Math.abs(x); let i = PLAN.length - 2; while (PLAN[i][0] < x) i--; return lerp(PLAN[i + 1][1], PLAN[i][1], (x - PLAN[i + 1][0]) / (PLAN[i][0] - PLAN[i + 1][0])); };
  return { fz, rz, F3: (P, s = 1) => P.map(([x, y]) => [s * x, y, fz(x)]), R3: (P, s = 1) => P.map(([x, y]) => [s * x, y, rz(x)]) };
};

export function materials(paint, extra = {}) {
  const S = THREE.DoubleSide, phys = o => new THREE.MeshPhysicalMaterial(o), std = o => new THREE.MeshStandardMaterial(o);
  return {
    paint: phys({ color: paint, metalness: .3, roughness: .32, clearcoat: 1, clearcoatRoughness: .04, side: S, ...extra }),
    glass: phys({ color: 0x1b2a30, roughness: .03, transparent: true, opacity: .4, side: S, depthWrite: false, envMapIntensity: 1.6 }), tint: phys({ color: 0x0c1118, roughness: .03, transparent: true, opacity: .75, side: S, depthWrite: false, envMapIntensity: 1.5 }),
    black: std({ color: 0x0d0e10, roughness: .75, side: S }), trim: std({ color: 0x17181b, roughness: .5, side: S }), mesh: std({ color: 0x1f2124, roughness: .6, metalness: .3, side: S }), rubber: std({ color: 0x17181b, roughness: .95 }),
    wheel: std({ color: 0xc3c7cb, metalness: .75, roughness: .3, side: S }), steel: std({ color: 0xa9aeb3, metalness: .9, roughness: .3, side: S }), mirror: std({ name: 'mirror', color: 0xd8dde0, metalness: 1, roughness: .06, side: S }), chrome: std({ color: 0xe6eaee, metalness: 1, roughness: .12, side: S }), refl: std({ color: 0xaab2b8, metalness: .95, roughness: .2, side: S }), caliper: std({ color: 0x24262a, roughness: .5, metalness: .3 }),
    lens: phys({ color: 0x9fb0ba, roughness: .02, transparent: true, opacity: .16, clearcoat: 1, side: S, depthWrite: false, envMapIntensity: 1.5 }), bulb: std({ color: 0xc9d2d8, metalness: .5, roughness: .08, side: S, emissive: 0xfff0d0, emissiveIntensity: .05 }),
    amber: phys({ color: 0xe8892a, roughness: .15, clearcoat: 1, side: S, emissive: 0xff7a00, emissiveIntensity: .1 }), tail: phys({ color: 0xb30f18, roughness: .12, clearcoat: 1, emissive: 0xff1010, emissiveIntensity: .12, side: S }), clear: phys({ color: 0xe3dcdd, roughness: .1, clearcoat: 1, side: S }),
    dash: std({ color: 0x232528, roughness: .88, side: S }), dash2: std({ color: 0x33363a, roughness: .8, side: S }), silver: std({ color: 0x9a9ea3, metalness: .55, roughness: .42 }), seat: std({ color: 0x1d1f22, roughness: .8, side: S }), seat2: std({ color: 0x2a2d31, roughness: .9, side: S }), carpet: std({ color: 0x121317, roughness: 1, side: S }), liner: std({ color: 0x85878a, roughness: 1, side: S }),
  };
}

// A car under construction: groups, and helpers that add parts to them.
export function workshop(M, AX, WR) {
  const car = new THREE.Group(), body = new THREE.Group(), cab = new THREE.Group(), glassG = new THREE.Group(); car.add(body); body.add(cab, glassG);
  const add = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, p = body) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = p === body && !m.transparent; o.receiveShadow = p === cab; p.add(o); return o; };
  const inside = (g, m, x, y, z, rx = 0, ry = 0, rz = 0) => add(g, m, x, y, z, rx, ry, rz, cab), sides = f => { for (const s of [-1, 1]) f(s); };
  const opening = (g, F, poly, l = .03, range) => { poly = ccw(poly); const d = probe(g, F, range), loop = subdiv(poly, l).map(([a, b]) => [a, b, d(a, b)]), [o, i] = cut(g, F, poly, range); return { g: o, piece: i, loop, d }; };
  const inset = (loop, o, z) => { const N = normals2(loop); return loop.map((p, i) => [p[0] + N[i][0] * o, p[1] + N[i][1] * o, p[2] + z]); };
  const recess = (F, loop, depth, m, o = -.004) => { add(ring(F, loop, [[0, 0], [o, -depth]]), m); add(fill(F, inset(loop, o, -depth)), m); };
  const edge = (F, loop, m, w = .004, h = .0025) => add(ring(F, loop, [[w, .0004], [w * .4, h], [-w * .6, h], [-w, .0004]]), m);
  const decal = (g, F, w, h, tex) => { const d = probe(g, F), nx = 10, ny = 4, P = [], U = [], I = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = (i / nx - .5) * w, b = (j / ny - .5) * h; P.push(...out(F, [a, b, d(a, b) + .0025])); U.push(i / nx, j / ny); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = j * (nx + 1) + i; I.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); q.computeVertexNormals(); return add(q, new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: .4, metalness: .2, polygonOffset: true, polygonOffsetFactor: -2 })); };
  const seam = (g, F, pts, w = .0036, m = M.black) => { const d = probe(g, F), P = []; pts.map(p => into(F, p)).forEach((p, i, A) => { if (!i) return P.push(p); const q = A[i - 1], n = Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / .025); for (let k = 1; k <= n; k++) P.push([lerp(q[0], p[0], k / n), lerp(q[1], p[1], k / n)]); }); add(sheet(P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ox = -(b[1] - a[1]) / l * w, oy = (b[0] - a[0]) / l * w; return [1, -1].map(s => { const x = p[0] + ox * s, y = p[1] + oy * s; return out(F, [x, y, d(p[0], p[1]) + .0022]); }); })), m); };
  const put = (F, g, m, a, b, d) => { g = g.index ? g.toNonIndexed() : g; g.applyMatrix4(new THREE.Matrix4().makeBasis(F.u, F.v, F.n).setPosition(F.o).multiply(new THREE.Matrix4().makeTranslation(a, b, d))); return add(g, m); };
  const curvePts = (P, n = 24) => new THREE.CatmullRomCurve3(P.map(p => new V3(...p)), false, 'centripetal').getPoints(n).map(p => p.toArray());

  // S: plan [[x, z] nose to tail], H(x, z) height, Rx(z), Ry(z) shoulder radius, low(z) lower edge, tuck(y, z) inward offset below the shoulder, hole(x, z), brk: sharpness of the shoulder line
  function skin(S) {
    const P = spline(S.plan, 300), n = P.length - 1, L = P.map((p, i) => i ? Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0).map((s => v => s += v)(0)), zn = P[0][1], zt = P[n][1];
    const iA = P.findIndex(p => p[1] > S.fan[0]), iB = P.findIndex(p => p[1] > S.fan[1]), nm = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }); nm[0] = [0, 1]; nm[n] = [0, -1];
    const idx = []; for (let i = 0; i <= n; i += i < iA || i >= iB ? 3 : 4) idx.push(i); if (idx[idx.length - 1] !== n) idx.push(n); const ph0 = S.brk || 0, NR = 9, NT = 11, NS = S.ns || 9;
    const half = idx.map(i => {
      const [px, pz] = P[i], [nx, nz] = nm[i], rx = S.Rx(pz), ry = S.Ry(pz), cz = i < iA ? lerp(zn + S.Rx(zn), S.fan[0], (L[i] / L[iA]) ** 1.3) : i > iB ? lerp(zt - S.Rx(zt), S.fan[1], ((L[n] - L[i]) / (L[n] - L[iB])) ** 1.3) : pz, ix = Math.max(0, px + nx * rx), iz = pz + nz * rx, row = [], ys = S.H(px, pz) - ry, yb = Math.min(S.low(pz), ys - .02);
      for (let k = 0; k < NS; k++) { const y = lerp(yb, ys, k / NS), o = S.tuck(y, pz); row.push([Math.max(0, px + nx * o), y, pz + nz * o]); }
      for (let k = 0; k <= NR; k++) { const f = lerp(ph0, Math.PI / 2, k / NR), d = rx * (1 - Math.cos(f)) / (1 - Math.cos(Math.PI / 2)) , t = (d - rx * (1 - Math.cos(ph0))) / (rx * Math.cos(ph0)), x = lerp(px, ix, t), z = lerp(pz, iz, t); row.push([x, S.H(x, z) - ry * (1 - (Math.sin(f) - Math.sin(ph0)) / (1 - Math.sin(ph0))), z]); }
      for (let k = 1; k <= NT; k++) { const t = k / NT, x = lerp(ix, 0, t), z = lerp(iz, cz, t); row.push([x, S.H(x, z), z]); } return row;
    });
    const rows = half.map(h => [...h, ...h.slice(0, -1).reverse().map(q => [-q[0], q[1], q[2]])]), c = (i, j) => [0, 2].map(k => (rows[i][j][k] + rows[i + 1][j][k] + rows[i][j + 1][k] + rows[i + 1][j + 1][k]) / 4), N = rows[0].length - 1;
    return crease(sheet(rows, (i, j) => { const J = Math.min(j, N - 1 - j); if (J < NS) return true; const [x, z] = c(i, j); return !S.hole(Math.abs(x), z); }), S.deg || 30);
  }
  // roof and glass: belt width bw(z), belt height yb(z), centre line yr(z); bow: how far the screen base curves forward, n: squareness of the section
  function canopy(C) {
    const Y = (x, z) => { const q = Math.min(1, Math.abs(x) / C.bw(z)); return C.yb(z) + (C.yr(z + C.bow(z) * q * q) - C.yb(z)) * (1 - q ** C.n); }, Q = Array.from({ length: 23 }, (_, k) => Math.sin(k / 22 * Math.PI / 2)), rows = []; for (let z = C.z[0]; z <= C.z[1] + 1e-6; z += .045) { const w = C.bw(z), r = Q.map(q => [w * q, Y(w * q, z), z]); rows.push([...r.slice(1).reverse().map(p => [-p[0], p[1], p[2]]), ...r]); }
    return { g: crease(sheet(rows), 40), Y };
  }
  // cabin of a hatchback or an off-roader: at each z the sides lean from the belt (bw, yb) towards the roof edge (tw at height top), then round over (r) into a roof line yr with crown cr.
  // screen and tailgate are the steep ends of yr; bow moves their edges back or forward
  function house(C) {
    const W = (z, y) => lerp(C.bw(z), C.tw(z), Math.max(0, (y - C.yb(z)) / (C.top - C.yb(z))) ** (C.lean || 1.35)), Y = (x, z) => { const q = Math.min(1, Math.abs(x) / C.tw(z)); return Math.max(C.yb(z) + .01, C.yr(z + C.bow(z) * q * q) - C.cr * q * q); };
    const zs = []; for (let z = C.z[0]; z <= C.z[1] + 1e-6; z += z > C.fine ? .02 : .04) zs.push(z);
    const rows = zs.map(z => { let e = C.yb(z) + .02; for (let k = 0; k < 6; k++) e = Y(W(z, e), z); const ye = Math.max(C.yb(z) + .012, e), rr = Math.min(C.r, (ye - C.yb(z)) * .8), P = [], we = W(z, ye), ya = ye - rr, wa = W(z, ya), wb = we - rr, yb = Y(wb, z); for (let k = 0; k <= 9; k++) { const y = lerp(C.yb(z), ya, k / 9); P.push([W(z, y), y, z]); } for (let k = 1; k <= 6; k++) { const t = k / 6, u = 1 - t; P.push([u * u * wa + 2 * u * t * we + t * t * wb, u * u * ya + 2 * u * t * ye + t * t * yb, z]); } for (let k = 1; k <= 10; k++) { const x = wb * (1 - k / 10); P.push([x, Y(x, z), z]); } return [...P.map(p => [-p[0], p[1], p[2]]), ...P.slice(0, -1).reverse()]; });
    const at = (x, y, a, b) => { let z = a; const d = Math.sign(b - a) * .004; while ((b - z) * d > 0 && Y(x, z) < y) z += d; return [x, y, z]; };     // point of a steep end at height y, searching from a to b
    return { g: crease(sheet(rows), C.deg || 34), W, Y, at };
  }
  // wheel arches: cut, rolled lip and dark well
  function arches(shell, A, x, lipM = M.paint) {
    for (const a of AX) sides(s => { const F = frame([s * x, WR, a], [s, 0, 0]), P = []; for (let i = 0; i <= 30; i++) { const t = i / 30 * Math.PI; P.push([Math.cos(t) * A, Math.sin(t) * A]); } P.push([-A, -.3], [A, -.3]); const o = opening(shell, F, P, .04, .3); shell = o.g; const L = o.loop.filter(p => p[1] > -.14), k = L.findIndex((p, i) => i && Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]) > .1), arc = k > 0 ? [...L.slice(k), ...L.slice(0, k)] : L;
      add(crease(sheet(arc.map(p => { const l = Math.hypot(p[0], Math.max(0, p[1])) || 1, ux = p[0] / l, uy = Math.max(0, p[1]) / l; return [[.012, .0005], [.003, .006], [-.006, .004], [-.008, -.05]].map(([o, h]) => out(F, [p[0] + ux * o, p[1] + uy * o, p[2] + h])); })), 40), lipM);
      const R = []; for (let i = 0; i <= 16; i++) { const t = i / 16 * Math.PI; R.push([[s * (x - .05), WR + Math.sin(t) * (A + .004), a + Math.cos(t) * (A + .004)], [s * .48, WR + Math.sin(t) * A, a + Math.cos(t) * A]]); } add(sheet(R), M.black); add(new THREE.CircleGeometry(A, 20), M.black, s * .48, WR, a, 0, s * Math.PI / 2); });
    return shell;
  }
  const wheels = [];
  // T: track front/rear, r rim radius, w tyre half width front/rear, spokes: list of [geometry, matrix] made once
  function wheelSet(T, r, w, spoke, col = M.wheel) {
    const L = (pts, s = 44) => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), s).rotateZ(-Math.PI / 2);
    for (const f of [1, 0]) { const h = w[1 - f], tyre = L([[r, -h * .9], [WR * .9, -h], [WR * .975, -h * .9], [WR, -h * .66], [WR, h * .66], [WR * .975, h * .9], [WR * .9, h], [r, h * .9]]), rim = crease(L([[r * .9, -h * .85], [r * .88, h * .3], [r * .95, h * .72], [r * .965, h * .95], [r * 1.02, h * .98], [r * 1.02, h * .8]]), 30), sp = spoke(r, h), hub = L([[0, h * .86], [.026, h * .86], [.031, h * .8], [.052, h * .76], [.06, h * .5]], 20), disc = L([[.05, 0], [r * .7, 0], [r * .7, .024], [.05, .024]], 40);
      for (const x of [-1, 1]) { const st = new THREE.Group(), side = new THREE.Group(), spin = new THREE.Group(); st.position.set(x * T[1 - f] / 2, WR, AX[1 - f]); st.add(side); side.add(spin); car.add(st); if (x < 0) side.rotation.y = Math.PI; const m = (g, q, p = spin) => { const o = new THREE.Mesh(g, q); o.castShadow = q === M.rubber; p.add(o); return o; };
        m(tyre, M.rubber); m(join([[rim], ...sp, [hub]]), col); m(disc, M.steel); m(join(Array.from({ length: 5 }, (_, i) => [new THREE.CylinderGeometry(.008, .008, .014, 6).rotateZ(Math.PI / 2), at(h * .78, Math.cos(i * 1.2566 + .6) * .04, Math.sin(i * 1.2566 + .6) * .04)])), M.steel); const cal = m(cbox(.06, .17, .07, .015), M.caliper, side); cal.position.set(.012, .02, (f ? 1 : -1) * (x < 0 ? -1 : 1) * r * .62); wheels.push({ steer: st, spin, front: !!f, dir: x < 0 ? -1 : 1 }); } }
  }
  const plates = (yF, zF, yR, zR, tiltR = 0, xR = 0) => { const num = bg => canvasTex(512, 114, (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.strokeStyle = '#111'; c.lineWidth = 5; c.strokeRect(4, 4, w - 8, h - 8); c.fillStyle = '#143f9e'; c.fillRect(8, 8, 46, h - 16); c.fillStyle = '#111'; c.font = `700 ${h * .84}px Arial Narrow, Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(M.reg || 'PFO 270', w / 2 + 24, h * .55); });
    const pl = (bg, y, z, ry, rx = 0, x = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.5, .11), new THREE.MeshStandardMaterial({ map: num(bg), roughness: .5 })); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); body.add(m); }; pl('#f4f4ef', yF, zF - .007, Math.PI); add(cbox(.52, .126, .012, .004), M.trim, 0, yF, zF); pl('#f2c81e', yR, zR + .0075, 0, tiltR, xR); add(cbox(.52, .126, .012, .004), M.trim, xR, yR, zR, tiltR); };
  // round lamp units sunk in a housing behind a clear cover; lamps: [across, up, radius, main]
  function headlamp(shell, F, poly, lamps, bez, depth = .075, extra) {
    const o = opening(shell, F, poly, .014), ds = o.loop.map(p => p[2]), floor = Math.min(...ds) - depth * .35, N = normals2(o.loop); edge(F, o.loop, M.black, .004, .002);
    const I = o.loop.map((p, i) => [p[0] - N[i][0] * .01, p[1] - N[i][1] * .01, floor]), R = o.loop.map((p, i) => [out(F, [p[0] - N[i][0] * .003, p[1] - N[i][1] * .003, p[2] - .002]), out(F, I[i])]); R.push(R[0]); add(crease(sheet(R), 40), bez);
    const sh = new THREE.Shape(I.map(p => new THREE.Vector2(p[0], p[1]))); for (const [a, b, r] of lamps) sh.holes.push(new THREE.Path().absarc(a, b, r, 0, Math.PI * 2, true)); { const g = new THREE.ShapeGeometry(sh, 30); g.deleteAttribute('uv'); put(F, g, bez, 0, 0, floor); }
    for (const [a, b, r, main] of lamps) { const l = P => lathe(P, 32).rotateX(Math.PI / 2); put(F, l([[r + .003, 0], [r + .0015, .003], [r - .002, .003], [r - .003, 0]]), M.chrome, a, b, floor); put(F, l([[r, 0], [r * .93, -.014], [r * .7, -.03], [r * .4, -.042], [0, -.046]]), M.refl, a, b, floor); put(F, l(main ? [[r * .62, -.036], [r * .62, -.01], [r * .5, .001], [r * .25, .008], [0, .01]] : [[r * .34, -.04], [r * .34, -.018], [r * .2, -.01], [0, -.008]]), M.bulb, a, b, floor); }
    extra?.(F, floor, o); const cover = o.piece; { const p = cover.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + F.n.x * .001, p.getY(i) + F.n.y * .001, p.getZ(i) + F.n.z * .001); } add(cover, M.lens).renderOrder = 3; return o.g;
  }
  // an opening in the bumper with bars behind it
  function grille(shell, F, poly, { bars = 4, depth = .07, m = M.mesh, frameM = M.trim } = {}) {
    const o = opening(shell, F, poly, .03), xs = o.loop.map(p => p[0]), ys = o.loop.map(p => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys); recess(F, o.loop, depth, M.black); if (frameM) edge(F, o.loop, frameM, .006, .003);
    for (let i = 1; i <= bars; i++) { const y = lerp(y0, y1, i / (bars + 1)), X = o.loop.flatMap((p, k) => { const q = o.loop[(k + 1) % o.loop.length]; return (p[1] - y) * (q[1] - y) <= 0 && p[1] !== q[1] ? [lerp(p[0], q[0], (y - p[1]) / (q[1] - p[1]))] : []; }); if (X.length > 1) { const a = Math.min(...X), b = Math.max(...X); add(bar(Array.from({ length: 9 }, (_, k) => { const x = lerp(a, b, k / 8); return out(F, [x, y, o.d(x, y) - .025]); }), .009, .014), m); } } return o.g;
  }
  function mirrorsAt(x, y, z, w = .1, h = .062) { sides(s => { const g = new THREE.SphereGeometry(1, 26, 16), p = g.attributes.position, q = (v, e) => Math.sign(v) * Math.abs(v) ** e; for (let i = 0; i < p.count; i++) p.setXYZ(i, q(p.getX(i), .7) * w * (1 - .15 * Math.max(0, -p.getZ(i))), q(p.getY(i), .75) * h * (1 + .12 * p.getX(i) * s), p.getZ(i) > 0 ? .026 : p.getZ(i) * .075); g.computeVertexNormals(); g.deleteAttribute('uv'); add(g, M.paint, s * x, y, z, 0, s * -.14); const e = Array.from({ length: 20 }, (_, i) => { const a = i / 10 * Math.PI, c = Math.cos(a), n = Math.sin(a); return [q(c, .7) * w * .88, q(n, .75) * h * .82]; }); add(plate(e, .002, .001), M.mirror, s * (x + .003), y, z + .029, 0, s * -.14); add(bar([[s * (x - .135), y - .08, z + .02], [s * (x - .11), y - .06, z], [s * (x - .06), y - .035, z - .01]], .05, .03), M.paint); }); }

  // ---- interior, common to all; dz moves everything that has a fixed place forward or back
  function cabin({ D = .36, hip = .42, seatZ = .34, dashZ = -.42, dashY = .8, floor = .2, wheel = [.8, -.12], back = .75, belt = .86, wide = .72, front = -.6, tunnel = .4, gear = -.02, hoops = false, sixty = 300, red = 7300, max = 8, needle = '#ff3a2a', face = '#e9edf0', bg = '#101214', style = 'round', dz = 0 }) {
    const I = inside; I(cbox(wide * 2, .03, back + .93 - dz), M.carpet, 0, floor, (back - .93 + dz) / 2); I(cbox(wide * 2, .5, .04), M.carpet, 0, floor + .25, -.9 + dz); I(cbox(wide * 2, belt - floor - .04, .06), M.carpet, 0, (belt + floor) / 2 - .02, back);
    sides(s => { I(cbox(.05, belt - floor - .06, back - front), M.dash, s * wide, (belt + floor) / 2 - .02, (back + front) / 2); I(cbox(.05, .44, .92 + front + .02 - dz), M.carpet, s * (wide - .02), floor + .22, (front - .9 + dz) / 2); I(cbox(.07, .05, .62), M.dash2, s * (wide - .05), belt - .22, .12 + dz); I(cbox(.03, .16, .7), M.seat2, s * (wide - .03), belt - .4, .1 + dz); I(cbox(.02, .02, .11, .006), M.chrome, s * (wide - .045), belt - .12, -.16 + dz); I(cbox(.1, .035, back - front), M.dash2, s * (wide - .005), belt - .02, (back + front) / 2, 0, 0, s * -.12); I(new THREE.CylinderGeometry(.07, .07, .02, 22), M.black, s * (wide - .03), floor + .18, -.42 + dz, 0, 0, Math.PI / 2); });
    I(cbox(.24, tunnel - floor + .02, 1.35), M.dash, 0, (tunnel + floor) / 2, .05 + dz); I(cbox(.2, .02, .5), M.dash2, 0, tunnel + .015, .02 + dz); I(cbox(.2, .09, .28, .03), M.seat2, 0, tunnel + .05, .42 + dz);
    // dashboard: a rolled top over a deep fascia with the centre stack
    { const P = [[-.36, .0], [-.2, .06], [-.02, .075], [.05, .035], [.055, -.03], [.02, -.1], [.045, -.2], [-.05, -.27]], R = [-wide, -wide + .03, -.2, .2, wide - .03, wide].map((x, i) => P.map(([z, y]) => [x, dashY + (y > 0 ? y * [.1, .3, 1, 1, .3, .1][i] : y), dashZ + z])); I(crease(sheet(R), 34), M.dash, 0, 0, 0); }
    I(cbox(.25, .3, .05), M.dash2, 0, dashY - .17, dashZ + .05, -.24); I(cbox(.19, .055, .02), M.black, 0, dashY - .1, dashZ + .075, -.24); I(cbox(.19, .075, .02), M.silver, 0, dashY - .175, dashZ + .09, -.24); for (let i = 0; i < 3; i++) I(new THREE.CylinderGeometry(.017, .019, .022, 18), M.dash, -.06 + i * .06, dashY - .25, dashZ + .105, Math.PI / 2 - .24);
    for (const x of [-.6, -.07, .07, .62]) { I(new THREE.CylinderGeometry(.04, .044, .02, 24), M.black, x, dashY - .02, dashZ + .058, Math.PI / 2 - .2); I(new THREE.TorusGeometry(.042, .004, 6, 24), M.silver, x, dashY - .02, dashZ + .068, -.2); }
    // seats
    const seat = x => { const g = (a, b, y, z, rx, d, w = .24) => I(plate([[-w, -a], [w, -a], [w * 1.02, 0], [w * .9, b], [-w * .9, b], [-w * 1.02, 0]], d, .03), M.seat, x, y, z, rx); g(.24, .22, hip - .1, seatZ - .06, -Math.PI / 2 + .12, .08); g(.26, .3, hip + .24, seatZ + .23, -.3, .07, .225); for (const s of [-1, 1]) { I(cbox(.07, .1, .42, .03), M.seat2, x + s * .215, hip - .055, seatZ - .08, .1); I(cbox(.07, .46, .11, .03), M.seat2, x + s * .205, hip + .24, seatZ + .19, -.3); I(cbox(.012, .1, .012), M.steel, x + s * .05, hip + .53, seatZ + .32, -.3); } I(cbox(.25, .16, .09, .035), M.seat, x, hip + .62, seatZ + .345, -.24); I(cbox(.38, .14, .4), M.dash, x, floor + .08, seatZ - .06); }; seat(D); seat(-D);
    if (hoops) for (const x of [-D, D]) { I(new THREE.TorusGeometry(.15, .024, 10, 26, Math.PI), M.trim, x, belt + .09, back - .02); for (const s of [-1, 1]) I(new THREE.CylinderGeometry(.024, .024, .2, 12), M.trim, x + s * .15, belt, back - .02); }
    // column, wheel, instruments
    const col = new THREE.Group(); col.position.set(D, wheel[0], wheel[1]); col.rotation.x = -.36; cab.add(col); const wheelS = new THREE.Group(); col.add(wheelS); const W = (g, m, x = 0, y = 0, z = 0, r = 0, p = wheelS) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.z = r; p.add(o); return o; };
    W(new THREE.TorusGeometry(.182, .0155, 12, 44), M.trim); W(lathe([[0, .022], [.045, .02], [.062, .008], [.064, -.03]], 28).rotateX(Math.PI / 2), M.dash2); for (const a of [0, Math.PI, -Math.PI / 2]) W(cbox(.13, .032, .014, .005), M.silver, Math.cos(a) * .115, Math.sin(a) * .115, -.008, a); W(new THREE.CylinderGeometry(.035, .045, .3, 16).rotateX(Math.PI / 2), M.dash, 0, 0, -.18, 0, col); for (const s of [-1, 1]) W(cbox(.13, .014, .018, .005), M.dash, s * .12, .025, -.075, s * .1, col);
    const gc = document.createElement('canvas'); gc.width = 768; gc.height = 330; const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace; const gm = new THREE.Mesh(new THREE.PlaneGeometry(.38, .163), new THREE.MeshBasicMaterial({ map: gt, color: new THREE.Color(2.1, 2.1, 2.1) })); gm.position.set(D, dashY - .012, dashZ + .092); gm.rotation.x = -.3; cab.add(gm); I(plate([[-.205, -.09], [.205, -.09], [.2, .06], [.13, .1], [-.13, .1], [-.2, .06]], .07, .01), M.dash, D, dashY - .004, dashZ + .03, -.3);
    let gT = 0; function gauges(rpm, kmh, gearN) {
      if (gT++ % 2) return; const g = gc.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 768, 330); g.textAlign = 'center'; g.textBaseline = 'middle';
      if (style === 'digital') {                           // S2000: an arc of bars for the engine speed over a large number
        const n = 42; for (let i = 0; i < n; i++) { const f = i / (n - 1), a = Math.PI * (1.09 + .82 * f), on = f * max * 1000 <= rpm, hot = f * max * 1000 > red - 900; g.strokeStyle = on ? hot ? '#ff3322' : needle : hot ? '#4a1712' : '#3a2412'; g.lineWidth = 10; g.beginPath(); g.moveTo(384 + Math.cos(a) * 300, 330 + Math.sin(a) * 250); g.lineTo(384 + Math.cos(a) * 350, 330 + Math.sin(a) * 300); g.stroke(); } g.fillStyle = needle; g.font = '700 24px Arial'; for (let i = 0; i <= max; i++) { const a = Math.PI * (1.09 + .82 * i / max); g.fillText(i, 384 + Math.cos(a) * 268, 330 + Math.sin(a) * 220); } g.font = 'italic 700 120px Arial'; g.fillText(Math.round(kmh), 384, 210); g.font = '700 24px Arial'; g.fillText('km/h', 384, 288);
      } else { const dial = (x, y, r, n, mx, v, lab, fs, st = 1) => { const A = q => Math.PI * (.78 + 1.44 * q / mx); g.fillStyle = '#17191c'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#7d8388'; g.lineWidth = 4; g.stroke(); g.strokeStyle = g.fillStyle = face; for (let i = 0; i <= n * 2; i++) { const a = A(mx * i / n / 2), k = i % 2 ? .92 : .86; g.lineWidth = i % 2 ? 2 : 4; g.beginPath(); g.moveTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k); g.lineTo(x + Math.cos(a) * r * .97, y + Math.sin(a) * r * .97); g.stroke(); } g.font = `700 ${fs}px Arial`; for (let i = 0; i <= n; i += st) { const a = A(mx * i / n); g.fillText(Math.round(mx * i / n), x + Math.cos(a) * r * .68, y + Math.sin(a) * r * .68); } g.font = `700 ${fs * .7}px Arial`; g.fillText(lab, x, y + r * .5); const a = A(clamp(v, 0, mx)); g.strokeStyle = needle; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r * .86, y + Math.sin(a) * r * .86); g.stroke(); g.fillStyle = '#0a0a0b'; g.beginPath(); g.arc(x, y, r * .12, 0, 7); g.fill(); }; dial(150, 185, 118, 10, sixty, kmh, 'km/h', 17, 2); dial(618, 185, 118, 6, 120, 82, '°C', 17); dial(384, 165, 152, max, max, rpm / 1000, '', 28); g.fillStyle = face; g.font = '700 26px Arial'; g.fillText(Math.round(kmh), 384, 262); }
      gt.needsUpdate = true;
    }
    // gear lever, handbrake, pedals
    const lever = new THREE.Group(); lever.position.set(0, tunnel + .02, gear); cab.add(lever); W(new THREE.CylinderGeometry(.007, .009, .13, 10), M.steel, 0, .065, 0, 0, lever); W(new THREE.SphereGeometry(.024, 18, 12), style === 'digital' ? M.steel : M.dash2, 0, .14, 0, 0, lever); W(lathe([[.012, .05], [.03, .02], [.055, 0]], 18), M.dash, 0, 0, 0, 0, lever);
    const hb = new THREE.Group(); hb.position.set(.07, tunnel + .02, .3 + dz); cab.add(hb); { const o = W(cbox(.028, .03, .24, .01), M.dash2, 0, .03, -.12, 0, hb); o.rotation.x = .1; } for (const [x, m] of [[-.11, M.steel], [0, M.steel], [.1, M.steel]]) I(cbox(.055, .075, .014, .004), m, D + x, floor + .13, -.52 + dz, .5);
    return { col, wheelS, lever, hb, gauges };
  }

  // rear bench for the cars with back doors
  function bench(y, z, w = 1.22) { inside(cbox(w, .16, .48, .04), M.seat, 0, y, z, .1); inside(cbox(w, .56, .13, .04), M.seat, 0, y + .32, z + .3, -.26); for (const x of [-.4, 0, .4]) inside(cbox(.25, .15, .09, .03), M.seat, x * w / 1.22, y + .7, z + .4, -.2); }

  // everything that never moves is merged into one mesh per material, to keep drawing cheap
  function finish(c, o) {
    const live = new Set(); for (const g of [c.wheelS, c.lever, c.hb, glassG, ...o.live || []]) g.traverse(q => live.add(q)); body.updateMatrixWorld(true); const inv = body.matrixWorld.clone().invert(), by = new Map(), inCab = q => { for (; q; q = q.parent) if (q === cab) return true; return false; };
    body.traverse(q => { if (!q.isMesh || live.has(q) || q.material.map || q.material.transparent) return; const k = q.material.uuid + inCab(q); (by.get(k) || by.set(k, { m: q.material, c: inCab(q), l: [], o: [] }).get(k)).l.push([q.geometry, inv.clone().multiply(q.matrixWorld)]); by.get(k).o.push(q); });
    for (const q of by.values()) { const m = new THREE.Mesh(join(q.l), q.m); m.castShadow = !q.c; m.receiveShadow = q.c; for (const x of q.o) x.removeFromParent(); (q.c ? cab : body).add(m); }
    c.gauges(0, 0, 0);
    const pose = (s, a) => { wheels.forEach(w => { w.spin.rotation.x = -s.spin * w.dir; if (w.front) w.steer.rotation.y = s.steer; }); c.wheelS.rotation.z = a.wheel ?? s.steer * 6; M.tail.emissiveIntensity = a.brake ? 3.6 : a.lights ? 1.7 : .12; M.bulb.emissiveIntensity = a.lights && !a.inside ? 3 : .05; M.bulb.color.setHex(a.inside ? 0x0c0d0f : 0xc9d2d8); M.refl.color.setHex(a.inside ? 0x0c0d0f : 0xaab2b8); const G = [[0, 0], [-1, -1], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 1]][a.gear] || [0, 0]; c.lever.rotation.set(G[1] * .16, 0, -G[0] * .16); c.hb.rotation.x = a.hand ? .42 : 0; glassG.visible = !a.inside; if (a.inside) c.gauges(s.rpm, s.speed * 3.6); o.move?.(s, a); };
    return { group: car, body, cab, glassG, wheels, pose, mats: { paint: M.paint, tail: M.tail, bulb: M.bulb }, column: c.col, ...o };
  }
  return { car, body, cab, glassG, add, inside, sides, opening, recess, edge, decal, seam, put, curvePts, skin, canopy, arches, wheelSet, plates, headlamp, grille, mirrorsAt, cabin, bench, house, finish };
}

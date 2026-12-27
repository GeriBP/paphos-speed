// The fine parts shared by all the player's cars: tyres with tread and lettering, real wheel designs, brakes, bevelled panel gaps, underbody and lamp units.
// Used by coachwork.js and sti.js. Everything here returns plain geometry with positions and normals, ready for join().
// Wheels stand with their axle along x, +x is the outside of the car.
import * as THREE from 'three';
import { crease, sheet, join, cbox, canvasTex } from './sti.js';

const lerp = (a, b, t) => a + (b - a) * t, TAU = Math.PI * 2;
export const PHONE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 900 || location.hostname === 'localhost' && location.search.includes('phone');
const N = (pc, ph) => PHONE ? ph : pc;
const turn = (P, n, deg = 30) => { const R = []; for (let i = 0; i <= n; i++) { const a = i === n ? 0 : i / n * TAU, c = Math.cos(a), s = Math.sin(a); R.push(P.map(([r, x]) => [x, r * c, r * s])); } return crease(sheet(R), deg); };     // [radius, x] turned round the axle
const X = a => new THREE.Matrix4().makeRotationX(a), move = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);

// ---------- tyres. r rim radius, R outer radius, h half width; rough: an off-road tyre with deeper blocks
export function tyre(r, R, h, rough = false) {
  const k = R - r, d = rough ? .011 : .007, n = N(rough ? 34 : 38, rough ? 22 : 24), side = [[r - .004, -.8], [r + k * .1, -.88], [r + k * .16, -.97], [r + k * .42, -1], [r + k * .7, -.985], [r + k * .73, -1], [r + k * .8, -.985], [R - k * .09, -.93]];
  // across the tread: x as part of the half width, and which part it belongs to: 0 groove, 1 shoulder blocks, 2 blocks in the middle
  const W = rough ? [[-.86, 1], [-.52, 1], [-.5, 0], [-.42, 0], [-.4, 2], [-.05, 2], [-.04, 0], [.04, 0], [.05, 2], [.4, 2], [.42, 0], [.5, 0], [.52, 1], [.86, 1]] : [[-.84, 1], [-.56, 1], [-.55, 0], [-.46, 0], [-.45, 2], [-.13, 2], [-.12, 0], [-.04, 0], [-.03, 3], [.03, 3], [.04, 0], [.12, 0], [.13, 2], [.45, 2], [.46, 0], [.55, 0], [.56, 1], [.84, 1]];
  const rows = []; for (let i = 0; i < n; i++) for (const [f, gap] of [[0, 0], [.8, 0], [.8, 1], [1, 1]]) {
    const a = (i + f) / n * TAU, c = Math.cos(a), s = Math.sin(a), edge = side[side.length - 1], P = [[edge[0], edge[1] * h], ...W.map(([x, t]) => [R - .0035 * Math.abs(x) - (t === 0 ? d : gap && t !== 3 ? d * (t === 1 ? .75 : .55) : 0), x * h]), [edge[0], -edge[1] * h]];
    rows.push(P.map(([q, x]) => [x, q * c, q * s]).reverse());
  }
  rows.push(rows[0]); const wall = s => turn((s < 0 ? side : side.slice().reverse()).map(([q, x]) => [q, s * x * h]), N(64, 36), 40); return join([[crease(sheet(rows), 32)], [wall(1)], [wall(-1)]]);
}
let letters = null;
// raised lettering on the outer side wall; one picture for all cars
export function lettering(r, R, h) {
  letters ||= new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: .75, polygonOffset: true, polygonOffsetFactor: -2, map: canvasTex(2048, 64, (c, w, H) => { c.clearRect(0, 0, w, H); c.fillStyle = 'rgba(96,98,102,.85)'; c.textBaseline = 'middle'; const T = (t, x, f) => { c.font = f; c.fillText(t, x, H / 2); }; for (const o of [0, 1024]) { T('PETRA', o + 60, '900 58px Arial Black, Arial'); T('SPORT R', o + 330, 'italic 700 40px Arial'); T('225/45 R17 94W', o + 700, '700 26px Arial'); } }) });
  const k = R - r, n = N(64, 40), P = [], U = [], I = []; for (let i = 0; i <= n; i++) { const a = -i / n * TAU; for (const [q, x, v] of [[r + k * .4, 1.0, 0], [r + k * .68, .987, 1]]) { P.push(x * h + .0012, q * Math.cos(a), q * Math.sin(a)); U.push(i / n, v); } if (i) { const b = i * 2; I.push(b - 2, b - 1, b, b - 1, b + 1, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return [g, letters];
}

// ---------- wheels
// a spoke lofted through stations [radius, x of its face, offset sideways, half width, depth]; b: width of the bevel, dome: how far the middle stands out
export function arm(S, b = .004, dome = 0) {
  return crease(sheet(S.map(([q, x, t, w, d]) => { const e = Math.min(b, w * .7), P = [[-w * .8, -d], [-w, -d * .55], [-w, -e], [-w + e, 0], [-w * .35, dome], [w * .35, dome], [w - e, 0], [w, -e], [w, -d * .55], [w * .8, -d]]; return P.map(([o, y]) => [x + y, q, t + o]); })), 26);
}
// smooth stations between the given ones
const dense = (S, m = 3) => S.flatMap((p, i) => { if (i === S.length - 1) return [p]; const a = S[Math.max(0, i - 1)], b = p, c = S[i + 1], e = S[Math.min(S.length - 1, i + 2)]; return Array.from({ length: m }, (_, k) => { const t = k / m; return b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t * t * t)); }); });
const each = (n, f, o = 0) => Array.from({ length: n }, (_, i) => f(X((i + o) / n * TAU), i)).flat();
// the barrel: outer lip, drop centre and inner flange
const barrel = (r, h, lip = .02, n = N(72, 40)) => turn([[r * .97, -h * .86], [r + .004, -h * .84], [r * .96, -h * .78], [r * .9, -h * .5], [r * .89, h * .3], [r * .935, h * .62], [r - lip, h * .76], [r - lip * .5, h * .86], [r - .002, h * .9], [r + .006, h * .89], [r + .007, h * .8]], n, 28);
// the part around the axle: P is its outline, with wells for the nuts drawn as dark rings
const nave = (rad, x, d) => turn([[0, x + .001], [rad * .62, x + .001], [rad * .9, x - .002], [rad, x - .007], [rad * 1.02, x - d]], 36, 28);
const nuts = (n, q, x, o = 0) => ({ m: each(n, M => [[turnY(.0085, .015, 6), M.clone().multiply(move(x + .002, q, 0))]], o), k: each(n, M => [[turnY(.0145, .003, 16), M.clone().multiply(move(x + .0006, q, 0))]], o) });
const turnY = (rad, l, n) => new THREE.CylinderGeometry(rad * .94, rad, l, n).rotateZ(-Math.PI / 2);
const cap = (rad, x) => turn([[0, x + .005], [rad * .8, x + .004], [rad, x], [rad, x - .006]], 28, 30);

// name → the parts of a wheel: main (its own colour), face (a second, polished colour), dark, metal, cap
const DESIGN = {
  // Impreza STI: five pairs of spokes that run almost side by side
  sti(r, h) { const x = h * .68; return { main: [[barrel(r, h, .016)], ...each(5, M => [-1, 1].map(s => [arm(dense([[.045, x - .004, s * .012, .016, .03], [.075, x - .001, s * .0185, .0105, .03], [r * .62, x + .004, s * .031, .0098, .028], [r * .84, x + .006, s * .042, .0108, .026], [r * .935, x + 0.011, s * .049, .017, .018]]), .003, .0008), M]), 0), [nave(.066, x, .04)]], cap: [[cap(.031, x + .002)]], nut: nuts(5, .05, x, .5) }; },
  // Enkei wheels of the Tommi Mäkinen Evo: ten thin spokes, a touch narrower in the middle
  evo(r, h) { const x = h * .66; return { main: [[barrel(r, h, .014)], ...each(10, M => [[arm(dense([[.04, x - .004, 0, .0165, .03], [.075, x, 0, .0135, .03], [r * .6, x + .006, 0, .0092, .028], [r * .84, x + .009, 0, .0098, .026], [r * .935, x + 0.014, 0, .017, .018]]), .003), M]]), [nave(.064, x, .04)]], cap: [[cap(.028, x + .002)]], nut: nuts(5, .049, x) }; },
  // rally wheels: six flat, solid spokes with windows between them
  rally(r, h) { const x = h * .66; return { main: [[barrel(r, h, .018)], ...each(6, M => [[arm(dense([[.045, x - .002, 0, .03, .03], [.085, x, 0, .0285, .03], [r * .62, x + .002, 0, .0215, .028], [r * .86, x + .002, 0, .021, .026], [r * .92, x, 0, .034, .03]]), .004), M]], .5), [nave(.078, x, .04)], [turn([[r * .87, x - .02], [r * .9, x - .004], [r * .915, x - .004]], N(72, 40))]], cap: [[turn([[.024, x + .006], [.03, x + .004], [.033, x - .002]], 28)]], nut: nuts(5, .052, x) }; },
  // Golf R "Estoril": five spokes that fork, black with polished faces
  golf(r, h) { const x = h * .7, up = f => q => f ? [q[0], q[1] + .0012, q[2], q[3] - .0016, .003] : q, G = f => each(5, M => [[arm(dense([[.05, x - .003, 0, .0165, .032], [r * .4, x + .001, 0, .013, .03], [r * .5, x + .003, 0, .0145, .03]].map(up(f))), .002), M], ...[-1, 1].map(s => [arm(dense([[r * .4, x + .002, s * .005, .0085, .028], [r * .62, x + .005, s * .031, .008, .026], [r * .935, x + .009, s * .062, .0115, .02]].map(up(f))), .002), M])]);
    return { main: [[barrel(r, h, .012)], ...G(0), [nave(.064, x, .04)]], face: [...G(1), [turn([[r - .005, h * .87], [r - .002, h * .905], [r + .003, h * .905]], N(72, 40))]], cap: [[cap(.033, x + .002)]], nut: nuts(5, .05, x, .5) }; },
  // Cayman 18 inch: five broad blades that lie on a stepped rim
  cayman(r, h) { const x = h * .7; return { main: [[barrel(r, h, .022)], ...each(5, M => [[arm(dense([[.03, x - .002, 0, .022, .03], [.07, x + .001, 0, .018, .032], [r * .5, x + .004, 0, .024, .03], [r * .74, x + .009, 0, .0275, .028], [r * .9, x + .013, 0, .0235, .03], [r * .935, x + .014, 0, .021, .02]], 4), .004, .0022), M]]), [nave(.068, x - .002, .04)]], cap: [[cap(.034, x + .002)]], nut: nuts(5, .053, x - .002, .5) }; },
  // S2000: five spokes with wide roots, turned slightly
  s2000(r, h) { const x = h * .7; return { main: [[barrel(r, h, .02)], ...each(5, M => [[arm(dense([[.035, x - .002, -.004, .03, .03], [.075, x, -.002, .019, .03], [r * .55, x + .003, .002, .0145, .028], [r * .8, x + .005, .008, .017, .026], [r * .935, x + 0.011, .015, .032, .018]], 4), .003, .001), M]]), [nave(.066, x, .04)]], cap: [[cap(.03, x + .001)]], nut: nuts(5, .05, x, .5) }; },
  // first MX-5: seven swollen petals round a large plain cap
  mx5(r, h) { const x = h * .66; return { main: [[barrel(r, h, .02)], ...each(7, M => [[arm(dense([[.045, x - .008, 0, .013, .02], [r * .48, x + .002, 0, .0195, .024], [r * .66, x + .006, 0, .021, .026], [r * .83, x + .002, 0, .0165, .024], [r * .915, x - .004, 0, .013, .02]], 4), .011, .007), M]]), [turn([[0, x + .012], [.04, x + .011], [.053, x + .008], [.06, x], [.061, x - .03]], 40, 30)]] }; },
  // Colt: a flat dish with eight oval windows
  colt(r, h) { const x = h * .7, s = new THREE.Shape(); s.absarc(0, 0, r * .925, 0, TAU, false); const n = 8; for (let i = 0; i < n; i++) { const a = i / n * TAU, o = [], q = r * .67, C = Math.cos(a), Z = Math.sin(a); for (let k = 0; k < 18; k++) { const b = -k / 18 * TAU, u = Math.cos(b) * r * .2, v = Math.sin(b) * r * .14 * (1 + .28 * Math.cos(b)); o.push(new THREE.Vector2((q + u) * C - v * Z, (q + u) * Z + v * C)); } s.holes.push(new THREE.Path(o)); }
    const g = new THREE.ExtrudeGeometry(s, { depth: .012, bevelThickness: .006, bevelSize: .005, bevelSegments: 2, curveSegments: N(64, 40) }); g.deleteAttribute('uv'); g.rotateY(Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { p.setX(i, p.getX(i) + x - .02); } const c = crease(g, 30);
    return { main: [[barrel(r, h, .016)], [c], [nave(.05, x + .002, .02)]], cap: [[cap(.027, x + .004)]], nut: nuts(4, .05, x) }; },
  // Prado: six broad spokes that open towards the rim
  prado(r, h) { const x = h * .62; return { main: [[barrel(r, h, .02)], ...each(6, M => [[arm(dense([[.05, x - .004, 0, .029, .03], [.095, x + .002, 0, .024, .034], [r * .62, x + .009, 0, .027, .032], [r * .82, x + .009, 0, .034, .03], [r * .935, x + 0.010, 0, .046, .018]], 3), .006, .003), M]]), [nave(.085, x, .04)]], cap: [[cap(.042, x + .004)]], nut: nuts(6, .066, x, .5) }; },
  // Note: ten spokes in pairs
  note(r, h) { const x = h * .7; return { main: [[barrel(r, h, .014)], ...each(5, M => [-1, 1].map(s => [arm(dense([[.035, x - .004, s * .01, .013, .028], [.07, x, s * .02, .012, .028], [r * .6, x + .006, s * .037, .0135, .026], [r * .84, x + .008, s * .05, .0155, .024], [r * .935, x + 0.012, s * .055, .021, .018]]), .003, .001), M])), [nave(.052, x, .035)]], cap: [[cap(.029, x + .002)]], nut: nuts(4, .04, x + .002) }; },
  // Hilux: six pairs of straight bars
  hilux(r, h) { const x = h * .6; return { main: [[barrel(r, h, .018)], ...each(6, M => [-1, 1].map(s => [arm(dense([[.05, x - .004, s * .015, .0145, .03], [.09, x + .002, s * .02, .0115, .032], [r * .65, x + .008, s * .03, .0125, .03], [r * .85, x + .008, s * .038, .0145, .028], [r * .935, x + 0.010, s * .043, .024, .018]]), .004, .001), M])), [nave(.082, x, .04)]], cap: [[cap(.045, x + .008)]], nut: nuts(6, .064, x, .5) }; },
};
export const wheel = (name, r, h) => { const d = typeof name === 'function' ? { main: [[barrel(r, h, .014)], ...name(r, h), [nave(.062, h * .74, .04)]], cap: [[cap(.031, h * .74 + .002)]], nut: nuts(5, .05, h * .74) } : DESIGN[name](r, h); d.dark = d.nut?.k || []; d.metal = [...d.nut?.m || [], [new THREE.CylinderGeometry(.003, .004, .022, 8).rotateZ(-Math.PI / 2 + .5), move(h * .62, r * .9, 0)]]; return d; };

// ---------- brakes. R radius of the disc, holes: drilled; the disc turns, the caliper does not
export function disc(R, holes = 0) {
  const k = [], q = R * .62; if (holes) each(holes, (M, i) => { for (let j = 0; j < 4; j++) { const rr = lerp(q + .012, R - .012, j / 3), a = j * .1; k.push([new THREE.CircleGeometry(.0034, 7).rotateY(Math.PI / 2), M.clone().multiply(X(a)).multiply(move(.0136, rr, 0))]); } });
  else each(6, M => k.push([new THREE.PlaneGeometry(.0025, R - q - .012).rotateY(Math.PI / 2).rotateX(.35), M.clone().multiply(move(.0136, (R + q) / 2, 0))]));
  k.push([turn([[R - .002, -.0045], [R - .001, .0045]], 40)], [turn([[.02, -.02], [R * .98, -.02], [R * .98, -.017]], 32)]);
  return { steel: [[turn([[q, .013], [R, .013], [R, .005], [R - .006, .005]], 56)], [turn([[R - .006, -.005], [R, -.005], [R, -.013], [q, -.013]], 56)]], hat: [[turn([[q, .012], [q - .004, .013], [q - .008, .03], [q - .014, .034], [.02, .034]], 36)]], dark: k };
}
// a caliper over the disc between the angles ±w: housing, bridge and the bulges of its pistons
export function caliper(R, w = .5, pots = 2, t = .036) {
  const r0 = R * .6, r1 = R + .016, n = 10, sec = [[r0, .018], [r0 + .004, t - .004], [r0 + .012, t], [r1 - .02, t], [r1 - .003, t - .009], [r1, .014], [r1, -.014], [r1 - .003, -t + .006], [r1 - .02, -t], [r0 + .01, -t], [r0, -.018]], G = [];
  const f = (a, k) => sec.map(([q, x]) => { const m = (r0 + r1) / 2, qq = lerp(m, q, k); return [x * lerp(.9, 1, k), qq * Math.cos(a), qq * Math.sin(a)]; }); const R0 = [f(-w, 0), f(-w, .86), f(-w * .94, 1)]; for (let i = 1; i < n; i++) R0.push(f(lerp(-w * .94, w * .94, i / n), 1)); R0.push(f(w * .94, 1), f(w, .86), f(w, 0)); G.push([crease(sheet(R0), 32)]);
  for (let i = 0; i < pots; i++) { const a = pots === 1 ? 0 : lerp(-w * .5, w * .5, i / (pots - 1)); G.push([turn([[0, t + .007], [.017, t + .006], [.021, t + .002], [.022, t - .004]], 20), X(a).multiply(move(0, (r0 + r1) / 2 - .002, 0))]); }
  for (const s of [-1, 1]) G.push([new THREE.CylinderGeometry(.0045, .0045, .012, 6).rotateZ(Math.PI / 2), X(s * w * .84).multiply(move(t + .003, (r0 + r1) / 2, 0))]); return G;
}
// the word on a caliper, or null
export function brand(text, colour, R) { const m = new THREE.MeshStandardMaterial({ transparent: true, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2, map: canvasTex(256, 48, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = colour; c.font = `700 ${h * .92}px Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, w / 2, h * .54, w); }) }); return [new THREE.PlaneGeometry(.105, .02), m]; }

// Puts a complete set on the car. o: { T: [front, rear] track, r, w: [front, rear] half width, WR, AX, name, col, face, cap, disc: part of the rim radius, holes, pots, mark: [text, colour], rough, M }
// Returns the list of wheels that pose() and the garage work with.
export function wheelSet(car, o) {
  const { M, r, WR, AX } = o, list = []; M.disc ||= new THREE.MeshStandardMaterial({ color: 0x8f8a86, metalness: .85, roughness: .38, side: THREE.DoubleSide });
  for (const f of [1, 0]) {
    const h = o.w[1 - f], d = wheel(o.name, r, h), R = r * (o.disc || .74) * (f ? 1 : .94), b = disc(R, o.holes || 0), T = tyre(r, WR, h, o.rough), [lg, lm] = lettering(r, WR, h), mk = o.mark && brand(...o.mark, R), P = [[d.main, o.col], [d.face, o.face], [d.cap, o.cap || o.col], [[...b.dark, ...d.dark], M.black], [[...b.steel], M.disc], [[...b.hat, ...d.metal], M.steel]].filter(q => q[0]?.length), G = new Map(); for (const [l, m] of P) G.set(m, [...G.get(m) || [], ...l]); const parts = [...G].map(([m, l]) => [join(l), m]), cal = join(caliper(R, f ? .5 : .42, f ? o.pots || 2 : 1));
    const capG = new THREE.CircleGeometry(o.logoR || .024, 24).rotateY(Math.PI / 2), capM = o.logo && !PHONE && new THREE.MeshStandardMaterial({ map: emblem(o.logo), transparent: true, roughness: .3, metalness: .4, polygonOffset: true, polygonOffsetFactor: -2 }); let capX = 0; if (d.cap) { const b = join(d.cap); b.computeBoundingBox(); capX = b.boundingBox.max.x + .0006; }
    for (const x of [-1, 1]) {
      const st = new THREE.Group(), side = new THREE.Group(), spin = new THREE.Group(); st.position.set(x * o.T[1 - f] / 2, WR, AX[1 - f]); st.add(side); side.add(spin); car.add(st); if (x < 0) side.rotation.y = Math.PI; const m = (g, q, p = spin, sh) => { const e = new THREE.Mesh(g, q); e.castShadow = !!sh; e.receiveShadow = true; p.add(e); return e; };
      m(T, M.rubber, spin, true); for (const [g, q] of parts) m(g, q); if (!PHONE) m(lg, lm).userData.tuned = true;   // the garage must not measure it as part of the rim
      const back = (f ? 1 : -1) * (x < 0 ? -1 : 1), a = back * Math.PI / 2 * .92, c = m(cal, M.caliper, side); c.rotation.x = a; if (mk) { const p = m(...mk, side), q = R * .6 + (R + .016 - R * .6) * .5; p.position.set(.0375 + .006, Math.cos(a) * q, Math.sin(a) * q); p.rotation.set(0, Math.PI / 2, 0); p.rotateZ(-a + (back > 0 ? Math.PI : 0)); }
      if (o.logo && !PHONE) { const e = m(capG, capM); e.position.x = capX; e.userData.tuned = true; }
      list.push({ steer: st, spin, front: !!f, dir: x < 0 ? -1 : 1 });
    }
  }
  return list;
}

// ---------- under the car: floor with ribs, exhaust, arms, springs and drive shafts. Seen from low behind and through the arches
export function underbody(add, { AX, WR, T, y = .19, w = .62, pipe = 0, M }) {
  const L = [], K = [], zf = AX[0] + .42, zr = AX[1] - .42; for (let i = -2; i <= 2; i++) K.push([cbox(.05, .02, zr - zf, .008), move(i * w * .42, y - .006, (zf + zr) / 2)]);
  L.push([new THREE.CylinderGeometry(.028, .028, zr - zf + .5, 14).rotateX(Math.PI / 2), move(pipe * .4, y - .02, (zf + zr) / 2 + .1)]); K.push([cbox(.22, .1, .4, .03), move(pipe * .4, y, lerp(zf, zr, .55))]);
  const rod = (a, b, q, G) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), g = new THREE.CylinderGeometry(q, q, A.distanceTo(B), 10); G.push([g, new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()), new THREE.Vector3(1, 1, 1))]); };
  AX.forEach((z, i) => { const t = T[i] / 2 - .13; for (const s of [-1, 1]) { rod([s * .22, y + .05, z - .14], [s * t, WR - .1, z], .016, K); rod([s * .22, y + .05, z + .14], [s * t, WR - .1, z], .016, K); rod([s * .12, WR, z], [s * t, WR, z], .017, L); rod([s * (t - .06), WR - .08, z + .03], [s * (t - .1), WR + .34, z + .03], .026, K); } K.push([cbox(.3, .13, .3, .04), move(0, WR - .02, z)]); });
  add(join(K), M.black); add(join(L), M.mesh);
}

// ---------- panel gaps: the rounded edges of two sheets beside a dark line. P: points [across, up] in the frame F, d: depth of the surface, w: half the gap
export function edges(F, P, d, w, out) {
  const e = .006, G = [], V = v => new THREE.Vector3(v[0], v[1], v[2]), L = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, z = d(p[0], p[1]), gx = (d(p[0] + e, p[1]) - d(p[0] - e, p[1])) / e / 2, gy = (d(p[0], p[1] + e) - d(p[0], p[1] - e)) / e / 2, k = Math.abs(gx) > 2 || Math.abs(gy) > 2 ? 0 : 1; return { p, z, gx: gx * k, gy: gy * k, ox: -(b[1] - a[1]) / l, oy: (b[0] - a[0]) / l }; });
  for (const s of [1, -1]) {
    const pos = new Float32Array((L.length - 1) * 18), nor = new Float32Array((L.length - 1) * 18); let o = 0; const at = (q, far) => { const a = s * w * (far ? 2.3 : .95), x = a * q.ox, y = a * q.oy, h = far ? .0004 : .0021, p = out(F, [q.p[0] + x, q.p[1] + y, q.z + q.gx * x + q.gy * y + h]), m = far ? 0 : .95, n = V([0, 0, 0]).addScaledVector(F.u, -q.gx - s * q.ox * m).addScaledVector(F.v, -q.gy - s * q.oy * m).add(F.n).normalize(); pos.set(p, o); nor.set([n.x, n.y, n.z], o); o += 3; };
    for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1]; if (s > 0) { at(a, 0); at(b, 0); at(a, 1); at(b, 0); at(b, 1); at(a, 1); } else { at(a, 0); at(a, 1); at(b, 0); at(b, 0); at(a, 1); at(b, 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.push([g]);
  }
  return join(G);
}

// ---------- interior
// A padded cushion: a closed ring of points for every step v along it. C(v) gives [y, z] of its face, dir the way it faces, W(v) half the width.
function pad({ C, dir, W, th = .09, bol = .05, inner = .56, flute = 6, nv = N(26, 16), x = 0, lines = .006 }) {
  const U = []; for (let i = 0; i <= 18; i++) U.push(-1 + i / 9); const face = [], shell = [], sm = (a, b, v) => { v = Math.max(0, Math.min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, i0 = U.findIndex(u => u >= -inner - .001), i1 = U.length - 1 - i0;
  for (let j = 0; j <= nv; j++) {
    const v = j / nv, e = Math.sqrt(Math.min(1, v / .09, (1 - v) / .09)), [cy, cz] = C(v), w = W(v), [dy, dz] = dir(v), at = (u, f) => [x + u * w * lerp(.93, 1, e), cy + dy * f * e, cz + dz * f * e];
    const f = u => { const a = Math.abs(u); let q = bol * sm(inner - .06, .82, a) - (bol + .025) * sm(.86, 1, a) + .012 * (1 - (a / inner) ** 2) * (a < inner ? 1 : 0); if (a < inner) q -= lines * Math.exp(-((((v * flute + .5) % 1 - .5) * 9) ** 2)); return q; };
    const row = U.map(u => at(u, f(u))); face.push(row.slice(i0, i1 + 1)); shell.push([row.slice(0, i0 + 1), row.slice(i1), [row[18], at(.98, -th * .6), at(.72, -th), at(0, -th * 1.05), at(-.72, -th), at(-.98, -th * .6), row[0]]]);
  }
  return { face: [[crease(sheet(face), 60)]], side: [0, 1, 2].map(k => [crease(sheet(shell.map(r => r[k])), 48)]) };
}
// a front seat; hip: height of its cushion, z: its place, x: across. Returns { face, side, frame } as lists for join()
export function seat({ hip, z, x = 0, floor, bucket = false, W = .25 }) {
  const B = v => { const y = hip - .07 + v * .62; return [y, z + .175 + .31 * (y - hip - .24) + (v < .3 ? .02 * (1 - v / .3) : 0)]; }, k = .3;
  const back = pad({ x, C: B, dir: () => [Math.sin(k), -Math.cos(k)], W: v => W * (.9 + .12 * Math.sin(Math.min(1, v / .75) * 1.57) - .28 * Math.max(0, (v - .72) / .28) ** 1.6), th: .085, bol: bucket ? .075 : .05, flute: 7 });
  const low = pad({ x, C: v => [hip - .055 - .012 * Math.sin(v * 3.1) + .012 * v, z + .2 - v * .52], dir: () => [1, 0], W: v => W * (1 - .06 * v), th: .12, bol: bucket ? .06 : .035, flute: 5, nv: N(20, 12) });
  const head = pad({ x, C: v => [hip + .56 + v * .17, z + .285 + v * .03], dir: () => [Math.sin(.2), -Math.cos(.2)], W: v => .13 * (1 - .22 * v * v), th: .075, bol: .008, inner: .7, flute: .5, nv: N(12, 8), lines: 0 });
  const bars = [-1, 1].map(s => [new THREE.CylinderGeometry(.006, .006, .12, 8), new THREE.Matrix4().makeRotationX(.3).setPosition(x + s * .05, hip + .54, z + .3)]);
  return { face: [...back.face, ...low.face], side: [...back.side, ...low.side, ...head.side, ...head.face], frame: bars, base: [[cbox(W * 1.5, Math.max(.05, hip - floor - .17), .4, .02), move(x, (hip - .17 + floor) / 2, z - .06)], ...[-1, 1].map(s => [cbox(.03, .07, .34, .012), move(x + s * W * .98, hip - .13, z - .04)])] };
}
// a rear seat for two or three; y, z as in coachwork's bench
export function rearSeat(y, z, w) {
  const f = [], s = []; for (const k of [-1, 1]) { const x = k * w * .25, B = pad({ x, C: v => [y + .04 + v * .56, z + .235 + v * .15], dir: () => [Math.sin(.26), -Math.cos(.26)], W: () => w * .25, th: .1, bol: .022, inner: .7, flute: 5 }), L = pad({ x, C: v => [y + .085, z + .24 - v * .5], dir: () => [1, 0], W: () => w * .25, th: .14, bol: .02, inner: .7, flute: 4, nv: N(18, 10) }); f.push(...B.face, ...L.face); s.push(...B.side, ...L.side); }
  for (const x of [-.4, 0, .4]) { const h = pad({ x: x * w / 1.22, C: v => [y + .62 + v * .15, z + .385 + v * .03], dir: () => [Math.sin(.2), -Math.cos(.2)], W: v => .12 * (1 - .2 * v * v), th: .07, bol: .006, inner: .7, flute: .5, nv: N(10, 6), lines: 0 }); s.push(...h.side, ...h.face); } return { face: f, side: s };
}
// drawings of the badges on steering wheels, on a square of 128
const LOGO = {
  mitsubishi(c) { c.fillStyle = '#dfe3e6'; const d = a => { c.save(); c.translate(64, 64); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.lineTo(15, -26); c.lineTo(0, -52); c.lineTo(-15, -26); c.fill(); c.restore(); }; d(0); d(TAU / 3); d(-TAU / 3); },
  subaru(c) { c.fillStyle = '#123a9c'; c.strokeStyle = '#dfe3e6'; c.lineWidth = 5; c.beginPath(); c.ellipse(64, 64, 56, 32, 0, 0, 7); c.fill(); c.stroke(); c.fillStyle = '#eef1f3'; for (const [x, y, r] of [[34, 56, 8], [62, 50, 4], [82, 56, 4], [94, 68, 4], [72, 76, 4], [52, 72, 4]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } },
  honda(c) { c.strokeStyle = '#d9dde0'; c.lineWidth = 6; c.strokeRect(20, 26, 88, 76); c.lineWidth = 11; c.beginPath(); c.moveTo(40, 34); c.quadraticCurveTo(50, 64, 42, 94); c.moveTo(88, 34); c.quadraticCurveTo(78, 64, 86, 94); c.moveTo(48, 66); c.lineTo(80, 66); c.stroke(); },
  toyota(c) { c.strokeStyle = '#dfe3e6'; c.lineWidth = 6; for (const [x, y, a, b] of [[64, 64, 54, 36], [64, 45, 30, 15], [64, 62, 13, 32]]) { c.beginPath(); c.ellipse(x, y, a, b, 0, 0, 7); c.stroke(); } },
  nissan(c) { c.strokeStyle = '#dfe3e6'; c.lineWidth = 8; c.beginPath(); c.arc(64, 64, 44, 0, 7); c.stroke(); c.fillStyle = '#e9edf0'; c.fillRect(6, 50, 116, 28); c.fillStyle = '#17191c'; c.font = '900 23px Arial'; c.textAlign = 'center'; c.fillText('NISSAN', 64, 73, 108); },
  mazda(c) { c.fillStyle = '#d5d9dc'; c.font = '700 34px Arial'; c.textAlign = 'center'; c.fillText('mazda', 64, 76); },
  vw(c) { c.strokeStyle = '#e6eaed'; c.lineWidth = 6; c.beginPath(); c.arc(64, 64, 50, 0, 7); c.stroke(); c.beginPath(); c.moveTo(42, 22); c.lineTo(64, 66); c.lineTo(86, 22); c.moveTo(18, 48); c.lineTo(44, 106); c.lineTo(64, 70); c.lineTo(84, 106); c.lineTo(110, 48); c.stroke(); },
  porsche(c) { c.fillStyle = '#c9a43a'; c.beginPath(); c.moveTo(26, 18); c.lineTo(102, 18); c.quadraticCurveTo(104, 88, 64, 114); c.quadraticCurveTo(24, 88, 26, 18); c.fill(); c.fillStyle = '#a5171c'; c.fillRect(32, 34, 26, 8); c.fillRect(32, 48, 26, 8); c.fillRect(72, 70, 24, 8); c.fillStyle = '#17181a'; c.fillRect(70, 34, 26, 8); c.fillRect(34, 72, 24, 8); c.beginPath(); c.moveTo(50, 46); c.lineTo(78, 46); c.lineTo(76, 76); c.lineTo(64, 86); c.lineTo(52, 76); c.fill(); c.font = '700 13px Arial'; c.textAlign = 'center'; c.fillText('PORSCHE', 64, 30); },
};
// a steering wheel of the size all cars use (radius .182) as lists by material; spokes 3 or 4
export function steering({ spokes = 3, flat = false, logo, sport = true }) {
  const rim = new THREE.TorusGeometry(.182, .0155, N(14, 10), N(64, 40)), p = rim.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i); const a = Math.atan2(y, x), q = .182, cx = Math.cos(a) * q, cy = Math.sin(a) * q; let k = 1; if (sport) for (const g of [.52, Math.PI - .52, 0, Math.PI]) { let d = Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))); k = Math.max(k, 1 + .26 * Math.exp(-((d / .17) ** 2))); } x = cx + (x - cx) * k; y = cy + (y - cy) * k; if (flat && y < -.14) y = -.14 + (y + .14) * .35; p.setXYZ(i, x, y, p.getZ(i) * k); } rim.computeVertexNormals(); rim.deleteAttribute('uv');
  const R = (P, d, b, z, m) => { const s = new THREE.Shape(new THREE.SplineCurve([...P, P[0]].map(q => new THREE.Vector2(...q))).getPoints(48)), g = new THREE.ExtrudeGeometry(s, { depth: d, bevelThickness: b, bevelSize: b, bevelSegments: 3 }); g.deleteAttribute('uv'); return [crease(g.translate(0, 0, z), 40), m]; }, A = [], S = [], K = [];
  A.push(R([[-.06, .036], [0, .044], [.06, .036], [.072, 0], [.05, -.044], [0, -.058], [-.05, -.044], [-.072, 0]], .012, .012, .002));
  const blade = (P, z = -.008) => S.push(R(P, .006, .004, z)); for (const s of [-1, 1]) { blade([[s * .06, .022], [s * .115, .02], [s * .174, .026], [s * .176, -.014], [s * .115, -.018], [s * .058, -.026]]); K.push([cbox(.034, .022, .012, .005), move(s * .102, .002, .004)]); if (spokes === 4) blade([[s * .034, -.044], [s * .08, -.11], [s * .1, -.146], [s * .124, -.128], [s * .1, -.082], [s * .056, -.03]]); }
  if (spokes === 3) blade([[-.03, -.05], [-.024, -.11], [-.03, flat ? -.146 : -.172], [.03, flat ? -.146 : -.172], [.024, -.11], [.03, -.05]]);
  let badge = null; if (logo) { badge = new THREE.Mesh(new THREE.PlaneGeometry(.044, .044), new THREE.MeshStandardMaterial({ transparent: true, roughness: .35, metalness: .3, polygonOffset: true, polygonOffsetFactor: -2, map: canvasTex(128, 128, LOGO[logo]) })); badge.position.z = .0268; badge.position.y = -.002; }
  return { rim: [[rim]], pad: A, spokes: S, buttons: K, badge };
}
// round or square air vent, centred at the origin, facing +z
export function vent(round = true, w = .046, h = .03) {
  const ring = round ? turn([[w, .004], [w - .003, .009], [w - .008, .008], [w - .01, -.004]], 32).rotateY(-Math.PI / 2) : null, F = [], B = [], S = [];
  if (round) { F.push([ring]); B.push([new THREE.CircleGeometry(w - .004, 28).translate(0, 0, -.006)]); } else { F.push([cbox(w * 2 + .012, .006, .014, .002), move(0, h, .002)], [cbox(w * 2 + .012, .006, .014, .002), move(0, -h, .002)], [cbox(.006, h * 2, .014, .002), move(w + .003, 0, .002)], [cbox(.006, h * 2, .014, .002), move(-w - .003, 0, .002)]); B.push([new THREE.PlaneGeometry(w * 2, h * 2).translate(0, 0, -.004)]); }
  const n = round ? 5 : 4, H = round ? w : h; for (let i = 1; i <= n; i++) { const y = lerp(-H, H, i / (n + 1)), l = round ? Math.sqrt(Math.max(0, w * w - y * y)) - .008 : w - .002; S.push([cbox(l * 2, .003, .014, .001).rotateX(.35), move(0, y, .001)]); } S.push([cbox(.012, .008, .012, .003), move(0, 0, .008)]); return { frame: F, back: B, slats: S };
}
// the middle of the dashboard as a picture: kind 'radio', 'nav' or 'wide' (a large screen)
export function stack(kind, tint = '#7fd4ff') {
  return new THREE.MeshStandardMaterial({ roughness: .5, emissive: 0xffffff, emissiveIntensity: .55, ...(m => ({ map: m, emissiveMap: m }))(canvasTex(384, 448, (c, w, h) => {
    const box = (x, y, a, b, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, a, b, r); c.fill(); }, T = (t, x, y, f, k, al = 'center') => { c.fillStyle = k; c.font = f; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(t, x, y); };
    box(0, 0, w, h, 0, '#17191c'); const row = (y, n, b = 26) => { const s = (w - 40) / n; for (let i = 0; i < n; i++) { box(22 + i * s, y, s - 6, b, 5, '#2b2e33'); box(22 + i * s + s * .25, y + b * .45, s * .4, 3, 1, '#8d949b'); } };
    if (kind === 'radio') { box(14, 14, w - 28, 190, 10, '#23262a'); box(84, 30, 216, 62, 6, '#081016'); T('FM1  100.5', 192, 52, '700 28px Arial', tint); T('20:47   24.5°', 192, 78, '18px Arial', tint); box(70, 104, 244, 10, 3, '#050607'); row(126, 6); row(162, 6); for (const x of [46, 338]) { box(x - 24, 38, 48, 48, 24, '#8b9096'); box(x - 17, 45, 34, 34, 17, '#1d1f22'); } }
    else { const H = kind === 'wide' ? 220 : 190; box(14, 14, w - 28, H, 12, '#050608'); const g = c.createLinearGradient(0, 24, 0, H); g.addColorStop(0, '#14324a'); g.addColorStop(1, '#0a1a28'); box(26, 26, w - 52, H - 24, 6, g); c.strokeStyle = '#e9e2c0'; c.lineWidth = 7; c.beginPath(); c.moveTo(60, H - 6); c.quadraticCurveTo(150, 130, 200, 100); c.quadraticCurveTo(260, 70, 330, 60); c.stroke(); c.strokeStyle = tint; c.lineWidth = 5; c.beginPath(); c.moveTo(150, H - 4); c.quadraticCurveTo(170, 150, 196, 104); c.stroke(); box(188, 92, 18, 18, 9, '#ff5a3c'); T('Pafos', 40, 46, '700 20px Arial', '#eef4f8', 'left'); T('20:47', w - 40, 46, '20px Arial', '#eef4f8', 'right'); }
    box(14, 246, w - 28, 188, 10, '#1f2226'); row(258, 5, 24); box(120, 294, 144, 34, 5, '#081016'); T('21.0°  AUTO', 192, 312, '20px Arial', tint);
  })) });
}
// a door card: a moulded panel along z, seen from inside at x = 0 facing -x (s = 1) ; y0 floor, y1 window sill
export function doorCard(z0, z1, y0, y1, s) {
  const H = y1 - y0, prof = [[.0, 0], [.028, .03], [.034, .16], [.026, .26], [.012, .34], [.02, .46], [.062, .5], [.07, .545], [.06, .575], [.018, .6], [.006, .7], [.01, .84], [.034, .92], [.036, .97], [.014, 1]], n = 10, R = [], arm = t => Math.min(1, Math.max(0, Math.sin(Math.min(1, Math.max(0, (t - .16) / .72)) * Math.PI) * 1.8));
  for (let i = 0; i <= n; i++) { const t = i / n, z = lerp(z0, z1, t), e = i === 0 || i === n ? .3 : 1; R.push(prof.map(([x, v]) => [-s * (x > .05 ? lerp(.02, x, arm(t)) : x) * e, y0 + v * H, z])); }
  const zm = lerp(z0, z1, .5), l = z1 - z0; return { panel: [[crease(sheet(R), 40)]], soft: [[cbox(.012, H * .22, l * .62, .005), move(-s * .012, y0 + H * .735, zm + l * .06)]], handle: [[cbox(.014, .022, .1, .006), move(-s * .03, y0 + H * .74, z0 + l * .2)]], black: [[cbox(.012, .05, .13, .005), move(-s * .02, y0 + H * .74, z0 + l * .2)], ...[0, 1, 2].map(i => [cbox(.03, .008, .024, .003), move(-s * .045, y0 + H * .58, z0 + l * .34 + i * .032)]), [turn([[0, .012], [.066, .01], [.076, .004], [.08, 0]], 28), new THREE.Matrix4().makeRotationY(s > 0 ? Math.PI : 0).setPosition(-s * .034, y0 + H * .2, z0 + l * .24)]] };
}

// ---------- lamps: one round unit facing +z with its edge at z = 0, as [geometry, name of the material]. main: a projector behind a glass dome, else a faceted reflector
export function lamp(r, main) {
  const l = (P, n = 40, deg = 30) => [crease(new THREE.LatheGeometry(P.map(q => new THREE.Vector2(...q)), n).rotateX(Math.PI / 2), deg)][0], rim = [l([[r + .003, 0], [r + .0015, .003], [r - .002, .003], [r - .0035, -.001]]), 'chrome'];
  if (main) return [rim, [l([[r, 0], [r * .95, -.012], [r * .8, -.022], [r * .78, -.036]]), 'refl'], [l([[r * .8, -.03], [r * .78, -.008], [r * .72, -.004], [r * .67, -.008], [r * .66, -.03]]), 'trim'], [l([[r * .665, -.016], [r * .665, -.004], [r * .635, -.001], [r * .61, -.006]]), 'chrome'], [l([[r * .62, -.02], [r * .6, -.008], [r * .5, .003], [r * .34, .011], [r * .16, .015], [0, .016]], 32, 50), 'bulb']];
  const G = [], n = 14, ring = [[r, 0], [r * .95, -.016], [r * .76, -.032], [r * .5, -.043], [r * .24, -.048]]; { const R = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU + .2; R.push(ring.map(([q, z], j) => [Math.cos(a) * q * (j ? 1 : 1.02), Math.sin(a) * q * (j ? 1 : 1.02), z])); } G.push([crease(sheet(R), 14), 'refl']); }
  G.push(rim, [l([[r * .3, -.046], [r * .27, -.02], [r * .2, -.012], [0, -.009]], 24, 40), 'bulb'], [l([[r * .33, -.047], [r * .33, -.034], [r * .28, -.032]], 24), 'chrome']); return G;
}

// the same emblems for the outside, larger; one picture each
const emblems = new Map();
export const emblem = name => { if (!emblems.has(name)) emblems.set(name, canvasTex(256, 256, c => { c.scale(2, 2); LOGO[name](c, 128, 128); })); return emblems.get(name); };
// lens ribs over a painted lamp
export const ribs = (c, x, y, w, h, dx = 9, dy = 7) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); for (let a = y; a < y + h; a += dy) { c.fillStyle = 'rgba(255,235,225,.13)'; c.fillRect(x, a, w, 2); c.fillStyle = 'rgba(30,0,0,.17)'; c.fillRect(x, a + 3, w, 2); } for (let a = x; a < x + w; a += dx) { c.fillStyle = 'rgba(30,0,0,.12)'; c.fillRect(a, y, 2.5, h); } c.restore(); };
// the mark of Subaru's works team: S, T and i in slanted strokes
export const stiMark = (col, line) => canvasTex(400, 192, c => {
  const q = (x, y) => [x * .47 + 10, (y + (x - 60) * .085) * .44 - 42], path = () => { c.beginPath(); const m = (x, y) => c.moveTo(...q(x, y)), l = (x, y) => c.lineTo(...q(x, y)), b = (...P) => c.bezierCurveTo(...P.flatMap(p => q(...p)));
    m(62, 462); l(285, 455); b([395, 450], [400, 302], [290, 303]); l(190, 306); m(290, 376); l(180, 386); b([85, 386], [85, 238], [195, 229]); l(655, 190); l(697, 116); l(790, 100); l(732, 200); m(300, 302); l(430, 286); l(415, 440); m(490, 436); l(505, 285); l(632, 262); l(536, 430); m(712, 250); l(616, 415); };
  c.lineJoin = 'miter'; path(); if (line) { c.strokeStyle = col; c.lineWidth = 27; c.stroke(); } c.strokeStyle = line || col; c.lineWidth = line ? 6 : 12; c.stroke(); });


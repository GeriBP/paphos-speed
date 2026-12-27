// Volkswagen Golf R (eighth generation, 2021), five doors, traced from side, front and rear drawings of the Golf 8, the parts of the R measured on photos: 4.290 m long, 1.789 m wide, 1.458 m high, 2.628 m between the axles.
import * as THREE from 'three';
import { join, into } from './sti.js';
import { smooth, frame, out, outline, cbox, plate, canvasTex, bar, at, sheet, crease, lerp, clamp, bell, lathe, soft, materials, workshop, ends } from './coachwork.js';

const AX = [-1.314, 1.314], WR = .322;
const PLAN = [[0, -2.185], [.2, -2.178], [.4, -2.148], [.56, -2.09], [.68, -2.005], [.77, -1.89], [.832, -1.74], [.87, -1.57], [.887, -1.38], [.887, -1.15], [.876, -.9], [.87, -.6], [.87, 0], [.873, .6], [.883, .95], [.893, 1.2], [.893, 1.45], [.875, 1.65], [.83, 1.8], [.755, 1.905], [.64, 1.98], [.45, 2.024], [.2, 2.049], [0, 2.056]];
const hc = smooth([[-2.2, .625], [-2.14, .69], [-2.05, .756], [-1.92, .832], [-1.77, .892], [-1.6, .937], [-1.39, .97], [-1.12, .985], [-.85, .955], [-.5, .938], [0, .958], [1, .995], [1.5, 1.01], [1.8, 1.0], [1.95, .97], [2.1, .92]]);
const drop = smooth([[-2.2, .01], [-2.0, .06], [-1.8, .12], [-1.6, .13], [-1.3, .095], [-1, .06], [-.6, .012], [0, 0], [2.1, 0]]);
const H = (x, z) => { const a = Math.abs(x), q = clamp((a - .1) / .7, 0, 1.1); return hc(z) - drop(z) * q ** 2.7 + (z < -1.0 ? .02 * (q => q * q * (3 - 2 * q))(clamp((lerp(.57, .37, clamp((-1.05 - z) / 1.0, 0, 1)) + .025 - a) / .05, 0, 1)) * clamp((z + 2.1) / .25, 0, 1) * clamp((-1.0 - z) / .15, 0, 1) : 0); };
const line = z => lerp(.805, .9, clamp((z + .85) / 2.6, 0, 1));             // the sharp line from the front wing to the rear lamp

export function makeGolfR() {
  const M = materials(0x0c3f9e, { metalness: .5, roughness: .27 }), S = workshop(M, AX, WR), { add, sides, opening, recess, edge, decal, seam, curvePts, headlamp, grille } = S, std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, ...o });
  M.reg = 'RKA 808'; M.gloss = std(0x08090b, { roughness: .12, metalness: .2 }); M.blue = std(0x1666e0, { roughness: .3, metalness: .4 }); M.seat2.color.set(0x25406e); M.smoke = std(0x3d060a, { roughness: .12, metalness: .1 }); M.matt = std(0xb7bbbf, { roughness: .42, metalness: .75 });
  let shell = S.skin({ plan: PLAN, fan: [-1.55, 1.6], H, ns: 26, deg: 50, Rx: smooth([[-2.2, .05], [-1.9, .1], [-1.4, .12], [-1, .09], [-.5, .06], [1.2, .07], [1.7, .09], [2.1, .05]]), Ry: smooth([[-2.2, .05], [-1.9, .1], [-1.4, .11], [-1, .08], [-.5, .06], [1.2, .07], [1.7, .07], [2.1, .05]]),
    low: smooth([[-2.2, .185], [-1.6, .185], [.9, .2], [1.6, .22], [2.1, .24]]), tuck: (y, z) => { const k = clamp((.4 - y) / .2, 0, 1), L = line(z), side = clamp((z + 1.05) / .2, 0, 1) * clamp((1.95 - z) / .15, 0, 1), re = clamp((z - 1.8) / .14, 0, 1);
      return k * k * .05 + side * (.008 * clamp((y - L) / .012, 0, 1) + .022 * clamp((y - L) / .13, 0, 1) + .011 * bell(y, L - .075, .05)) + re * (.018 * bell(y, .72, .06) - .046 * clamp((.63 - y) / .03, 0, 1) + .022 * bell(y, .48, .05)) - (z < -1.7 ? .012 * bell(y, .57, .05) : 0); }, hole: (x, z) => x < (z > 1.6 ? .66 : .73) && z > -1.0 && z < 1.79 });
  const { fz, rz, F3, R3 } = ends(PLAN); shell = S.arches(shell, .37, .888);

  // front: slim upper grille with the light strip and the blue line, wide lower grille with body-coloured blades at its corners
  { const F = frame([0, .645, -2.16], [0, .25, -1]); shell = grille(shell, F, outline(F, soft(F3([[-.45, .672], [-.44, .632], [-.2, .622], [.2, .622], [.44, .632], [.45, .672], [.2, .676], [-.2, .676]]), 1, .12)), { bars: 0, depth: .035, frameM: M.gloss });
    const strip = (y, h, d, m) => add(bar(Array.from({ length: 17 }, (_, i) => { const x = (i / 8 - 1) * .43; return [x, y, fz(x) + d]; }), h, .012), m); strip(.661, .009, .01, M.bulb); strip(.6735, .006, .006, M.blue); }
  // (the cutting tool needs outlines without inward corners, so the wide lower grille is made of pieces; the body-coloured blades are what is left between them)
  const G3 = (x, y, d) => [x, y, fz(x) + d], across = (y, X, h, dep, d, m) => add(bar(Array.from({ length: 25 }, (_, i) => G3((i / 12 - 1) * X, y, d)), h, dep), m);
  { const F = frame([0, .38, -2.17], [0, 0, -1]); shell = grille(shell, F, outline(F, F3([[-.445, .455], [-.445, .262], [.445, .262], [.445, .455]])), { bars: 0, depth: .085, frameM: null });
    across(.408, .79, .007, .03, .03, M.gloss); across(.37, .56, .007, .03, .03, M.gloss); across(.333, .5, .007, .03, .03, M.gloss); across(.296, .535, .007, .03, .03, M.gloss); across(.449, .5, .02, .012, .008, M.gloss);
    for (let i = -4; i <= 4; i++) add(cbox(.005, .17, .02, .002), M.gloss, i * .098, .36, fz(i * .098) + .05); for (const s of [-1, 1]) add(new THREE.CylinderGeometry(.011, .011, .02, 16).rotateX(Math.PI / 2), M.trim, s * .3, .425, fz(.3) + .02);
    const L = opening(shell, F, outline(F, F3([[-.63, .246], [.63, .246], [.6, .19], [-.6, .19]])), .04); shell = L.g; add(L.piece, M.gloss); }
  sides(s => { const F = frame([s * .63, .39, fz(.63)], [s * .35, 0, -1]), hole = (P, o) => { shell = grille(shell, F, outline(F, F3(P, s)), { bars: 0, depth: .075, frameM: null, ...o }); };
    hole([[.447, .381], [.447, .457], [.505, .492], [.56, .509], [.56, .384]]); hole([[.562, .384], [.562, .51], [.73, .543], [.768, .53], [.797, .46], [.803, .372], [.793, .336], [.72, .303]]); hole([[.447, .374], [.447, .262], [.6, .262]]);
    // gloss black surround, wide at the top, with slats at its outer end; a black rim along the blade
    const rim = (T, B, d = .004) => add(crease(sheet(T.map((p, i) => [0, .5, 1].map(k => { const x = lerp(p[0], B[i][0], k); return [s * (x - .012 * clamp((x - .7) / .08, 0, 1)), lerp(p[1], B[i][1], k), fz(x) + d + .012 * k]; }))), 34), M.gloss);
    rim([[.44, .457], [.505, .492], [.56, .509], [.645, .527], [.73, .543], [.768, .53], [.785, .49], [.797, .46], [.803, .372], [.793, .336]], [[.44, .437], [.505, .452], [.56, .463], [.645, .478], [.715, .487], [.735, .478], [.748, .455], [.754, .44], [.757, .372], [.75, .33]]);
    for (const y of [.375, .407, .44, .472]) add(bar([G3(s * .752, y, .022), G3(s * .784, y + .003, .02)], .007, .012), M.gloss);
    add(bar([[.783, .331], [.72, .303], [.64, .344], [.562, .384], [.5, .383], [.445, .381]].map(([x, y]) => G3(s * x, y, -.002)), .009, .012), M.gloss); add(bar([[.445, .379], [.52, .322], [.6, .262], [.63, .246]].map(([x, y]) => G3(s * x, y, -.001)), .006, .01), M.gloss);
    for (const [x, a, b] of [[.446, .262, .458], [.561, .386, .508]]) add(bar([G3(s * x, a, .002), G3(s * x, b, .002)], .008, .012, [1, 0, 0]), M.gloss);
    add(bar([[.75, .37], [.66, .37], [.63, .371]].map(([x, y]) => G3(s * x, y, .035)), .006, .03), M.gloss); add(new THREE.CylinderGeometry(.012, .012, .02, 16).rotateX(Math.PI / 2), M.trim, s * .715, .452, fz(.715) + .03);
    // lamps: a clear shape that runs back into the wing, two bright modules and a row of daylights
    const C = [[.425, .658, -2.125], [.5, .682, -2.075], [.62, .711, -1.975], [.75, .737, -1.8], [.84, .756, -1.6], [.845, .732, -1.625], [.828, .664, -1.755], [.778, .612, -1.88], [.7, .603, -1.985], [.55, .622, -2.09]].map(([x, y, z]) => [s * x, y, z]), G = frame([s * .64, .68, -1.97], [s * .6, .3, -.85]);
    // t runs from the grille to the wing, v from the lower to the upper edge
    const q = C.map(p => { const d = p.map((v, i) => v - G.o.getComponent(i)); return ['u', 'v'].map(k => d[0] * G[k].x + d[1] * G[k].y + d[2] * G[k].z); }), up = q.slice(0, 5), dn = [q[0], ...q.slice(5).reverse()], along = (P, a) => { let i = 1; while (i < P.length - 1 && Math.abs(P[i][0] - q[0][0]) < Math.abs(a - q[0][0])) i++; const A = P[i - 1], B = P[i]; return lerp(A[1], B[1], clamp((a - A[0]) / (B[0] - A[0]), 0, 1)); }, Q = (t, v) => { const a = lerp(q[0][0], q[5][0], t); return [a, lerp(along(dn, a), along(up, a), v)]; };
    const M1 = Q(.63, .56), M2 = Q(.31, .5);
    shell = headlamp(shell, G, soft(outline(G, C), 1, .1), [[...M1, .031, 1], [...M2, .025, 1]], M.black, .05, (F, fl, o) => {
      const line = (P, w, h, m, d = -.012) => add(bar(curvePts(P.map(([t, v]) => { const p = Q(t, v); return [...p, 0]; }), P.length * 5).map(([a, b]) => out(F, [a, b, o.d(a, b) + d])), w, h, F.n.toArray()), m);
      const strip = (P, w, d, m) => add(bar(P.map(([t, v]) => { const p = Q(t, v); return out(F, [...p, o.d(...p) + d]); }), .008, w, F.n.toArray()), m);
      strip([[.05, .8], [.2, .86], [.4, .89], [.6, .9], [.78, .9], [.93, .88]], .009, -.007, M.bulb);           // light line under the upper edge, in line with the one on the grille
      strip([[.925, .72], [.885, .42], [.83, .17], [.7, .13], [.58, .13], [.5, .15], [.46, .34], [.44, .5]], .013, -.009, M.bulb); strip([[.9, .68], [.862, .42], [.815, .25], [.7, .215], [.58, .215], [.52, .23], [.49, .36]], .004, -.013, M.chrome);
      strip([[.42, .46], [.43, .3], [.41, .15], [.3, .16], [.17, .22], [.08, .36]], .004, -.01, M.chrome);
      for (const [c, r] of [[M1, .044], [M2, .036]]) add(bar(Array.from({ length: 29 }, (_, i) => { const a = i / 14 * Math.PI, e = v => Math.sign(v) * Math.abs(v) ** .55; return out(F, [c[0] + e(Math.cos(a)) * r * 1.12, c[1] + e(Math.sin(a)) * r * .9, fl + .01]); }), .02, .004, F.n.toArray()), M.refl);
    });
    // R strip on the front wing
    { const F = frame([s * .885, .79, -.97], [s, 0, 0]), f = Math.sign(F.u.z), o = opening(shell, F, [[-.1, .0], [.095, -.013], [.095, .016], [-.03, .013]].map(([a, b]) => [a * f, b]), .02); shell = o.g; add(o.piece, M.gloss); edge(F, o.loop, M.matt, .003, .003); }
  });

  // cabin
  const bw = smooth([[-1.3, .76], [-1.0, .795], [-.7, .818], [-.2, .826], [.5, .822], [1.0, .806], [1.4, .776], [1.6, .748], [1.8, .7], [2.02, .6]]), yb = smooth([[-1.3, .9], [-1.0, .905], [-.7, .9], [0, .938], [1, .982], [1.5, .99], [1.8, .975], [2.02, .9]]);
  const yr = smooth([[-1.3, .92], [-1.12, .985], [-.94, 1.066], [-.72, 1.178], [-.49, 1.296], [-.27, 1.382], [-.09, 1.428], [.1, 1.45], [.35, 1.458], [.7, 1.45], [1.0, 1.43], [1.3, 1.4], [1.5, 1.372], [1.58, 1.342], [1.68, 1.248], [1.8, 1.122], [1.93, .99], [1.99, .91], [2.04, .84]]);
  const C = S.house({ bw, yb, yr, tw: smooth([[-1.3, .62], [-.4, .595], [.2, .575], [1.2, .55], [2.0, .53]]), top: 1.458, cr: .026, r: .075, bow: z => lerp(-.1, .07, clamp((z + .4) / 1.6, 0, 1)), z: [-1.14, 2.0], fine: 1.4 }); let roof = C.g;
  const top = P => [...P, ...P.filter(p => p[0]).reverse().map(([x, z]) => [-x, z])].map(([x, z]) => [x, C.Y(x, z), z]);
  { const F = frame([0, 1.2, -.68], [0, .87, -.5]), o = opening(roof, F, outline(F, soft(top([[0, -1.075], [.36, -1.055], [.665, -.96], [.68, -.92], [.62, -.62], [.555, -.29], [.51, -.24], [.25, -.27], [0, -.28]]), 1, .2)), .04, .3); roof = o.g; add(o.piece, M.glass, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .014, .003); }
  { const F = frame([0, 1.16, 1.77], [0, .7, 1]), B = (x, y) => { let z = 1.5; while (C.Y(x, z) > y && z < 2.0) z += .004; return [x, y, z]; }, P = [[0, 1.005], [.53, 1.005], [.565, 1.03], [.53, 1.2], [.48, 1.275], [0, 1.285]], o = opening(roof, F, outline(F, soft([...P, ...P.filter(p => p[0]).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => B(x, y)), 1, .18)), .04, .25); roof = o.g; add(o.piece, M.tint, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.gloss, .02, .003); add(bar([[-.06, .985, 1.955], [.04, 1.035, 1.91], [.36, 1.05, 1.895]], .014, .016), M.trim); }
  sides(s => {
    const F = frame([s * .74, 1.15, .2], [s, .32, 0]);
    for (const [P, m] of [[[[-.86, .9], [-.7, 1.04], [-.6, 1.098], [-.6, .915]], M.glass], [[[-.57, .917], [-.57, 1.115], [-.42, 1.205], [-.27, 1.275], [-.04, 1.33], [.255, 1.345], [.18, .965]], M.glass], [[[.38, .982], [.43, 1.345], [.7, 1.337], [1.0, 1.318], [.965, 1.005]], M.tint], [[[1.005, 1.006], [1.04, 1.314], [1.14, 1.29], [1.2, 1.235], [1.28, 1.085], [1.24, 1.012]], M.tint]]) { const o = opening(roof, F, outline(F, soft(P.map(([z, y]) => [s * C.W(z, y), y, z]), 2, .16)), .03, .2); roof = o.g; add(o.piece, m, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.gloss, .013, .003); }
    for (const [a, b] of [[[.262, .176], [.424, .386]], [[.995, .958], [1.045, 1.01]]]) add(crease(sheet([1.352, 1.28, 1.18, 1.07, .97].map(y => { const k = clamp((y - .97) / .375, 0, 1), y1 = a[0] > .9 ? lerp(.996, 1.325, k) : y; return [0, .33, .67, 1].map(t => { const z = lerp(lerp(a[1], a[0], k), lerp(b[1], b[0], k), t); return [s * (C.W(z, y1) + .0036), y1, z]; }); })), 30), M.gloss);
    seam(roof, frame([s * .56, 1.4, .4], [s * .15, 1, 0]), curvePts([[s * .58, 1.3, -.38], [s * .565, 1.41, 0], [s * .555, 1.42, .5], [s * .545, 1.39, 1.0], [s * .53, 1.34, 1.5]]), .004);
    add(bar([[s * .06, .985, -1.13], [s * .33, .995, -1.1], [s * .58, .99, -1.0]], .014, .016), M.trim);
    if (s > 0) add(crease(sheet([1.345, 1.315, 1.283].map((y, i) => Array.from({ length: 13 }, (_, k) => { const x = (k / 6 - 1) * [.5, .525, .552][i], Z = q => { let z = 1.3; while (C.Y(q, z) > y && z < 2.02) z += .003; return z; }; return [x, y + .003, Z(x) + .004]; }))), 40), M.gloss);
    // the black sides that make the rear screen look as wide as the car
    { const zat = (x, y) => { let z = 1.3; while (C.Y(x, z) > y && z < 2.02) z += .003; return z; }, Y = [1.29, 1.25, 1.2, 1.13, 1.06, 1.005]; add(crease(sheet(Y.map((y, i) => Array.from({ length: 6 }, (_, k) => { const x = lerp([.47, .497, .528, .547, .56, .555][i], [.55, .568, .59, .618, .645, .665][i], k / 5); return [s * x, y + .002, zat(x, y) + .006]; }))), 40), M.gloss); }
  });
  // roof spoiler of the R, brake light, shark fin
  { const g = [1.46, 1.58, 1.7, 1.765, 1.765, 1.7, 1.56].map((z, i) => Array.from({ length: 13 }, (_, k) => { const x = (k / 6 - 1), a = Math.abs(x); return [x * lerp(.55, .585, clamp((z - 1.46) / .3, 0, 1)), [1.384, 1.374, 1.352, 1.338, 1.322, 1.318, 1.335][i] - .035 * a ** 3, z - .05 * a ** 4]; })); add(crease(sheet(g), 34), M.gloss); add(cbox(.36, .012, .012, .003), M.tail, 0, 1.33, 1.768); }
  add(crease(sheet([[0, 0], [.35, .035], [.75, .062], [1, .058], [1.04, 0]].map(([t, h]) => [-1, -.55, 0, .55, 1].map(k => [k * .03 * (1 - h * 6) * Math.min(1, .3 + t), 1.392 + h * (1 - Math.abs(k)) , 1.18 + t * .16]))), 40), M.paint); S.cowl(C, [[0, -1.065], [.36, -1.045], [.6, -.975], [.7, -.93]], .925, -.8); S.lining(roof, C, { wide: .718, belt: .9, z0: -.98, z1: 1.76 }); add(roof, M.paint);

  // the rear lamps are one picture: the half on the tailgate (left) and the half on the wing (right), drawn in metres and measured from the middle of the car
  const lampTex = lit => canvasTex(1536, 384, (c, w, h) => {
    const half = (x0, x1, y0, y1, u) => { const X = x => (u + (x - x0) / (x1 - x0) * .5) * w, Y = y => (y1 - y) / (y1 - y0) * h, path = P => { c.beginPath(); P.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](X(x), Y(y))); c.closePath(); };
      return { fill(P, f) { path(P); c.fillStyle = f; c.fill(); }, line(P, f, k) { path(P); c.strokeStyle = f; c.lineWidth = k; c.stroke(); }, glow(P, a, b) { const g = c.createLinearGradient(0, Math.min(...P.map(p => Y(p[1]))), 0, Math.max(...P.map(p => Y(p[1])))); g.addColorStop(0, b); g.addColorStop(.45, a); g.addColorStop(1, b); path(P); c.fillStyle = g; c.fill(); }, rib(P, k) { c.save(); path(P); c.clip(); c.strokeStyle = lit ? 'rgba(0,0,0,.35)' : 'rgba(255,190,190,.2)'; c.lineWidth = 2; for (let x = 0; x < w; x += k) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); } c.restore(); } }; };
    c.fillStyle = lit ? '#000' : '#2c0407'; c.fillRect(0, 0, w, h);
    const A = half(.31, .602, .862, .95, 0), B = half(.608, .846, .802, .952, .5), hot = lit ? ['#ffffff', '#c04040'] : ['#e8202a', '#97101a'], dim = lit ? ['#5a5a5a', '#2a1010'] : ['#8c0f18', '#4d070d'];
    for (const [L, P, m] of [[A, [[.36, .941], [.602, .941], [.602, .918], [.374, .918]], hot], [A, [[.39, .906], [.602, .906], [.602, .874], [.424, .874]], dim], [B, [[.608, .941], [.765, .941], [.79, .918], [.608, .918]], hot], [B, [[.608, .906], [.752, .906], [.772, .876], [.608, .876]], dim], [B, [[.79, .943], [.823, .938], [.836, .872], [.824, .826], [.792, .82], [.802, .872], [.796, .91]], hot]]) { L.glow(P, ...m); L.rib(P, 13); if (!lit) L.line(P, 'rgba(255,120,120,.35)', 2.5); }
    if (!lit) { const P = [[.622, .864], [.776, .864], [.788, .83], [.775, .816], [.645, .813], [.622, .838]]; B.glow(P, '#f2f4f5', '#a9adb2'); B.rib(P, 9); B.line(P, 'rgba(20,20,24,.8)', 4); A.line([[.35, .9], [.6, .9], [.6, .911], [.34, .911]], 'rgba(0,0,0,.5)', 5); }
  }), lens = lampTex(false), shine = lampTex(true);

  // doors, handles, sills, filler flap
  const FT = frame([0, .9, 0], [0, 1, .0001]), band = (x, P) => P.map(([z, y]) => [x, y, z]);
  sides(s => {
    const X = s * .872, F = frame([X, .7, .1], [s, 0, 0]);
    seam(shell, F, band(X, [[-.835, .92], [-.852, .8], [-.858, .55], [-.85, .36], [-.82, .318], [.8, .322], [.87, .36], [.94, .47], [1.06, .66], [1.16, .8], [1.26, .985]])); seam(shell, F, band(X, [[.285, .95], [.262, .85], [.24, .55], [.248, .32]]));
    for (const [z, y] of [[.095, .848], [1.0, .878]]) { const G = frame([X, y, z], [s, 0, 0]), o = opening(shell, G, soft([[-.105, -.028], [.105, -.028], [.105, .03], [-.105, .03]], 2, .22), .02); shell = o.g; recess(G, o.loop, .02, M.black, -.005); add(bar(Array.from({ length: 9 }, (_, k) => { const a = (k / 4 - 1) * .11; return out(G, [a, .002, o.d(a * .9, .002) + .003 + .012 * (1 - (k / 4 - 1) ** 4)]); }), .03, .012), M.paint); }
    if (s > 0) seam(shell, frame([X, .8, 1.5], [s, 0, 0]), curvePts([[-.085, -.075], [-.085, .075], [.085, .075], [.085, -.075], [-.085, -.075]].map(([a, b]) => [X, .755 + b, 1.52 + a]), 48), .003);
    seam(shell, F, band(X, [[1.67, .5], [1.82, .6], [1.9, .61]]), .003);
    seam(shell, FT, curvePts([[s * .74, .95, -1.05], [s * .765, .95, -1.3], [s * .75, .9, -1.6], [s * .66, .8, -1.86], [s * .52, .75, -2.03], [s * .4, .7, -2.12]]), .0036);
    add(S.closed([-.94, -.9, -.6, 0, .6, .9, .94].map((z, i) => [[.84, .306], [.868, .296], [.884, .268], [.899, .24], [.9, .226], [.893, .214], [.868, .205], [.74, .2]].map(([x, y]) => [s * (x - (i % 6 ? 0 : .02)), y, z]))), M.paint); add(S.closed([-.93, .93].map(z => [[.72, .204], [.874, .204], [.88, .196], [.866, .184], [.74, .175]].map(([x, y]) => [s * x, y, z]))), M.gloss);
    // rear lamps: dark red with bright bars, half of each on the tailgate
    { const G = frame([s * .6, .9, 2.0], [s * .55, .1, 1]); for (const [P, u] of [[[[.31, .95], [.345, .915], [.42, .862], [.602, .862], [.602, .95]], 0], [[[.608, .95], [.608, .84], [.64, .802], [.8, .806], [.835, .82], [.846, .87], [.83, .94], [.8, .952]], .5]]) { const n = S.body.children.length; shell = S.picture(shell, G, soft(outline(G, R3(P, s)), 1, .06), s, lens, shine, { proud: .004, rim: .005 }); const uv = S.body.children[n].geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, u + .5 * uv.getX(i)); } }
  });

  // tailgate, bumper, diffuser, four pipes
  { const G = frame([0, .8, 2.1], [0, 0, 1]); seam(shell, G, R3([[-.69, .803], [-.695, .7], [-.685, .655], [-.64, .62], [-.4, .608], [0, .606], [.4, .608], [.64, .62], [.685, .655], [.695, .7], [.69, .803]]), .004); seam(shell, G, R3([[-.6, .72], [-.56, .69], [0, .687], [.56, .69], [.6, .72]]), .0024);
    const dark = P => { const o = opening(shell, G, outline(G, R3(P)), .03, .25); shell = o.g; add(o.piece, M.gloss); return o; }, m1 = P => P.map(([x, y]) => [-x, y]);
    dark([[-.385, .2], [-.385, .388], [0, .384], [.385, .388], [.385, .2]]); for (const f of [P => P, m1]) dark(f([[.387, .2], [.387, .389], [.45, .422], [.66, .422], [.73, .372], [.79, .262], [.75, .2]]));
    recess(frame([0, .28, rz(0) + .046], [0, 0, 1]), [[-.36, -.07], [.36, -.07], [.36, .055], [-.36, .055]].map(p => [...p, -.03 * (Math.abs(p[0]) / .36) ** 2 + .004]), .03, M.black);
    for (const x of [-.375, -.125, .125, .375]) { add(cbox(.01, .15, .075, .003), M.gloss, x, .285, rz(x) + .035); add(cbox(.009, .145, .004, .001), M.matt, x, .285, rz(x) + .0745); }
    sides(s => { const R = frame([s * .6, .56, rz(.6)], [s * .3, 0, 1]), q = opening(shell, R, outline(R, soft(R3([[.42, .553], [.44, .572], [.72, .568], [.72, .55]], s), 1, .1)), .02, .2); shell = q.g; add(q.piece, M.tail); edge(R, q.loop, M.gloss, .003, .002);
      const l = q => lathe(q, 26).rotateX(Math.PI / 2); for (const x of [.48, .605]) { const z = rz(x) + .045; add(l([[.05, -.2], [.054, -.01], [.056, .01], [.0535, .016], [.048, .013], [.045, -.02]]), M.chrome, s * x, .285, z); add(l([[.045, -.02], [.043, -.12], [0, -.13]]), M.black, s * x, .285, z); } }); }
  add(shell, M.paint); add(cbox(1.3, .04, 3.4), M.black, 0, .2, 0); add(cbox(1.2, .1, .2, .03), M.trim, 0, .27, 1.86); add(crease(sheet(Array.from({ length: 45 }, (_, i) => { const u = i / 22 - 1, s = Math.sign(u) || 1, a = Math.abs(u), z = a < .55 ? 0 : lerp(fz(.69), -1.7, (a - .55) / .45), x = a < .55 ? a / .55 * .69 : (() => { let q = .69; while (fz(q) < z && q < .86) q += .002; return q; })(), Z = fz(x), e = .016 * (1 - a ** 3), n = a < .55 ? 0 : (a - .55) / .45; return [[-.03, .2], [e, .198], [e, .186], [-.05, .18]].map(([d, y]) => [s * (x - .03 + (d + .02) * n), y, Z - d * (1 - n * .6)]); })), 30), M.gloss);
  { const p = M.paint; M.paint = M.matt; S.mirrorsAt(.955, 1.0, -.62, .105, .066); M.paint = p; } sides(s => add(cbox(.17, .018, .07, .008), M.gloss, s * .955, .947, -.64, 0, s * -.14));

  // badges: the round one front and back, the R on the grille, the wings and the tailgate
  const vw = canvasTex(200, 200, (c, w, h) => { c.fillStyle = '#0d1014'; c.beginPath(); c.arc(100, 100, 97, 0, 7); c.fill(); c.strokeStyle = '#eef1f3'; c.lineWidth = 11; c.beginPath(); c.arc(100, 100, 90, 0, 7); c.stroke(); c.save(); c.beginPath(); c.arc(100, 100, 88, 0, 7); c.clip(); c.lineWidth = 15; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(64, 14); c.lineTo(100, 92); c.lineTo(136, 14); c.stroke(); c.beginPath(); c.moveTo(22, 50); c.lineTo(66, 160); c.lineTo(100, 98); c.lineTo(134, 160); c.lineTo(178, 50); c.stroke(); c.restore(); });
  const R = canvasTex(200, 120, (c, w, h) => { c.strokeStyle = '#eef1f3'; c.lineWidth = 20; c.lineJoin = 'round'; c.lineWidth = 15; c.beginPath(); c.moveTo(14, 70); c.lineTo(34, 24); c.lineTo(162, 24); c.quadraticCurveTo(190, 24, 186, 46); c.quadraticCurveTo(182, 70, 150, 70); c.lineTo(78, 70); c.lineTo(178, 108); c.stroke(); });
  const badge = (tex, w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, metalness: .5, roughness: .25 })); m.position.set(x, y, z); m.rotation.y = ry; S.body.add(m); };
  add(new THREE.CylinderGeometry(.064, .067, .05, 32).rotateX(Math.PI / 2), M.gloss, 0, .65, -2.175); badge(vw, .125, .125, 0, .65, -2.202, Math.PI); badge(R, .056, .034, .35, .641, fz(.35) + .004, Math.PI - .16);
  add(new THREE.CylinderGeometry(.053, .055, .03, 32).rotateX(Math.PI / 2), M.gloss, 0, .885, 2.046); badge(vw, .104, .104, 0, .885, 2.063, 0); badge(R, .07, .042, 0, .772, 2.052, 0); sides(s => badge(R, .045, .027, s * .8925, .79, -.905, s * Math.PI / 2));
  S.plates(.42, -2.2, .5, 2.098);

  // 19-inch wheels: black with polished faces, five wide arms that each send a slim branch to the rim; blue calipers
  S.wheelSet([1.54, 1.515], .236, [.118, .118], 'golf', M.gloss, { logo: 'vw', logoR: .031, face: M.wheel, cap: M.chrome, disc: .78, holes: 16, mark: ['R', '#ffffff'] }); M.caliper.color.set(0x1150c8);
  const c = S.cabin({ logo: 'vw', flat: true, screen: 'wide', vents: 'square', bucket: true, bright: true, D: .37, hip: .52, seatZ: .14, dashZ: -.52, dashY: .9, floor: .25, wheel: [.885, -.22], back: 1.42, belt: .9, wide: .75, front: -.72, tunnel: .45, gear: -.12, dz: -.1, sixty: 320, red: 6800, max: 8, needle: '#3a8cff', bg: '#0a0f18' }); S.bench(.5, .86, 1.24);
  // the wide screen in the middle of the dashboard
  { const tex = canvasTex(640, 340, (c, w, h) => { const box = (x, y, a, b, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, a, b, r); c.fill(); }, T = (t, x, y, f, k = '#dfe6ec', al = 'left') => { c.fillStyle = k; c.font = f; c.textAlign = al; c.textBaseline = 'middle'; c.fillText(t, x, y); }; box(0, 0, w, h, 0, '#05070a'); const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#10233c'); g.addColorStop(1, '#070d16'); box(10, 10, w - 20, h - 20, 10, g); T('20:47', 34, 36, '600 24px Arial'); T('24.5°', w - 34, 36, '24px Arial', '#dfe6ec', 'right');
      box(30, 66, 330, 216, 12, '#17263a'); c.save(); c.beginPath(); c.roundRect(30, 66, 330, 216, 12); c.clip(); c.strokeStyle = '#31465f'; c.lineWidth = 7; for (const [a, b, d, e] of [[30, 120, 360, 90], [80, 66, 130, 290], [240, 66, 215, 290], [30, 230, 360, 200], [310, 66, 330, 290]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); } c.strokeStyle = '#4aa3ff'; c.lineWidth = 9; c.lineJoin = 'round'; c.beginPath(); c.moveTo(195, 284); c.lineTo(222, 214); c.lineTo(232, 105); c.lineTo(352, 92); c.stroke(); c.restore(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(222, 196); c.lineTo(236, 230); c.lineTo(222, 222); c.lineTo(208, 230); c.fill();
      box(376, 66, 234, 100, 12, '#17263a'); T('Radio Paphos', 394, 98, '600 25px Arial'); T('FM 100.5', 394, 132, '21px Arial', '#8fa3b8'); box(376, 182, 234, 100, 12, '#17263a'); T('Race', 394, 214, '600 25px Arial', '#5aa9ff'); T('4MOTION', 394, 248, '21px Arial', '#8fa3b8'); for (let i = 0; i < 5; i++) box(60 + i * 116, 298, 56, 7, 3, '#5d7186'); });
    S.inside(cbox(.268, .148, .016, .005), M.gloss, 0, .912, -.446, -.2); S.inside(new THREE.PlaneGeometry(.252, .134), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: .6, roughness: .2 }), 0, .9138, -.4372, -.2); }
  return S.finish(c, { eye: [.37, 1.165, .05], L: 2.628, seat: { hip: [.57, .17], pedal: [.35, -.53] } });
}

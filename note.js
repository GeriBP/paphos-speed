// Nissan Note (E12, 2012 to 2016), five doors, traced from side, top, front and rear blueprints, details measured on photos: 4.100 m long, 1.695 m wide, 1.535 m high, 2.600 m between the axles.
import * as THREE from 'three';
import { into } from './sti.js';
import { smooth, frame, out, outline, cbox, plate, canvasTex, bar, at, sheet, crease, lerp, clamp, bell, lathe, soft, materials, workshop, ends } from './coachwork.js';
import * as fine from './fine.js';

const AX = [-1.31, 1.29], WR = .313;
const PLAN = [[0, -2.13], [.2, -2.118], [.38, -2.075], [.54, -1.995], [.665, -1.885], [.755, -1.76], [.815, -1.61], [.843, -1.43], [.848, -1.1], [.844, -.8], [.844, 0], [.843, .7], [.844, .95], [.847, 1.15], [.845, 1.4], [.826, 1.555], [.77, 1.685], [.66, 1.79], [.5, 1.857], [.25, 1.9], [0, 1.914]];
const hc = smooth([[-2.14, .66], [-2.08, .755], [-2.0, .835], [-1.9, .885], [-1.7, .955], [-1.5, 1.022], [-1.35, 1.045], [-1.15, 1.06], [-1.0, 1.05], [-.6, 1.01], [0, 1.045], [1, 1.09], [1.5, 1.09], [1.75, 1.07], [1.88, 1.03], [1.97, .95]]);
const drop = smooth([[-2.14, .02], [-1.9, .075], [-1.6, .115], [-1.3, .11], [-1, .09], [-.6, .01], [0, 0], [1.97, 0]]);
const H = (x, z) => { const q = clamp((Math.abs(x) - .1) / .68, 0, 1.1); return hc(z) - drop(z) * q * q + (z < -1.1 ? .01 * bell(Math.abs(x), lerp(.4, .22, clamp((-1.4 - z) / .5, 0, 1)), .05) * clamp((z + 2.0) / .2, 0, 1) : 0); };
// the hollow that sweeps along the doors, between two lines that meet above the front wheel
const hiL = smooth([[-.78, .655], [-.5, .74], [0, .86], [.5, .925], [1.0, .975], [1.6, 1.0]]), loL = smooth([[-.78, .65], [-.5, .55], [-.15, .455], [.3, .475], [.95, .535], [1.6, .56]]);
const sweep = (y, z) => { const e = clamp((z + .78) / .25, 0, 1) * clamp((1.5 - z) / .45, 0, 1), u = t => t * t * (3 - 2 * t), a = u(clamp((hiL(z) + .02 - y) / .075, 0, 1)), b = u(clamp((y - loL(z)) / .16, 0, 1)); return .03 * u(e) * a * b; };

export function makeNote() {
  const M = materials(0x74bfe4, { metalness: .3, roughness: .28 }), S = workshop(M, AX, WR), { add, sides, opening, recess, edge, decal, seam, curvePts, headlamp, grille } = S; M.reg = 'NDE 217'; const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, ...o }); M.lamp2 = std(0x5a0a10, { roughness: .3 }); M.gloss = std(0x0a0b0d, { roughness: .16, metalness: .2 }); M.bowl = std(0xa3a7aa, { roughness: .42, metalness: .35 }); M.band = std(0x4b5055, { roughness: .3, metalness: .5 });
  let shell = S.skin({ plan: PLAN, fan: [-1.5, 1.45], H, ns: 34, Rx: smooth([[-2.14, .1], [-1.9, .16], [-1.4, .14], [-1, .09], [-.5, .07], [1.2, .08], [1.7, .1], [1.96, .05]]), Ry: smooth([[-2.14, .1], [-1.9, .15], [-1.4, .13], [-1, .1], [-.5, .07], [1.2, .08], [1.7, .07], [1.96, .05]]),
    low: smooth([[-2.13, .2], [-1.6, .2], [.9, .2], [1.68, .2], [1.8, .25], [1.92, .265]]), tuck: (y, z) => { const k = clamp((.42 - y) / .22, 0, 1), up = clamp((y - .68) / .38, 0, 1); return k * k * .055 + up * up * (z > -1.35 ? .03 * clamp((1.75 - z) / .3, 0, 1) : .01) - .046 * clamp((z - 1.5) / .25, 0, 1) * clamp((.665 - y) / .045, 0, 1) - .012 * clamp((z - 1.6) / .2, 0, 1) * bell(y, .97, .05) + sweep(y, z); }, hole: (x, z) => x < (z > 1.45 ? .6 : .74) && z > -1.115 && z < 1.66 });
  const { fz, rz, F3, R3 } = ends(PLAN); shell = S.arches(shell, .38, .84);

  // front: grille with a chrome V and the round badge, wide lower intake, fog lamps, long lamps that sweep into the wings
  const G3 = (x, y, d) => [x, y, fz(x) + d];
  { const F = frame([0, .67, -2.1], [0, .3, -1]); shell = grille(shell, F, outline(F, F3([[-.475, .768], [-.46, .708], [-.225, .605], [.225, .605], [.46, .708], [.475, .768]])), { bars: 0, depth: .05, frameM: null });
    for (let k = 1; k <= 5; k++) { const y = x => .61 + .025 * k + Math.max(0, Math.abs(x) - .2) * .43, X = Math.min(.462, .2 + (.752 - .61 - .025 * k) / .43); add(bar(Array.from({ length: 19 }, (_, i) => { const x = (i / 9 - 1) * X; return G3(x, y(x), .022 + .02 * (y(x) - .6)); }), .013, .03), M.gloss); }
    add(bar([[-.482, .775], [-.476, .735], [-.458, .702], [-.34, .648], [-.235, .601], [-.12, .592], [0, .59], [.12, .592], [.235, .601], [.34, .648], [.458, .702], [.476, .735], [.482, .775]].map(([x, y]) => G3(x, y, .004 - .02 * (y - .6))), .034, .026), M.chrome); add(bar([-.47, -.3, -.15, 0, .15, .3, .47].map(x => G3(x, .766, .014)), .012, .02), M.gloss); }
  { const F = frame([0, .36, -2.13], [0, 0, -1]); shell = grille(shell, F, outline(F, soft(F3([[-.29, .437], [-.4, .385], [-.51, .31], [-.49, .28], [.49, .28], [.51, .31], [.4, .385], [.29, .437]]), 1, .16)), { bars: 0, frameM: M.trim }); for (const [y, X] of [[.33, .47], [.383, .39]]) add(bar(Array.from({ length: 15 }, (_, i) => G3((i / 7 - 1) * X, y, .016)), .02, .035), M.paint); for (const x of [-.24, 0, .24]) add(cbox(.012, .14, .02, .003), M.trim, x, .36, fz(x) + .04); }
  // black valance under the bumper
  add(crease(sheet(Array.from({ length: 33 }, (_, i) => { const u = i / 16 - 1, x = u * .8, k = 1 - .3 * Math.abs(u) ** 3; return [[.02, .235], [.004, .215], [.0, .165], [.06, .15]].map(([d, y]) => [x * .985, y, fz(x) + .02 + d * k]); })), 30), M.trim);
  sides(s => {
    { const F = frame([s * .605, .385, fz(.605)], [s * .5, 0, -1]), ci = r => Array.from({ length: 24 }, (_, i) => [Math.cos(i / 12 * Math.PI) * r, Math.sin(i / 12 * Math.PI) * r]), o = opening(shell, F, ci(.062), .015); shell = o.g; recess(F, o.loop, .03, M.trim, -.006); edge(F, o.loop, M.chrome, .009, .005); const l = q => lathe(q, 24).rotateX(Math.PI / 2), d = o.d(0, 0); S.put(F, l([[.042, 0], [.03, -.014], [0, -.02]]), M.refl, 0, 0, d - .008); S.put(F, l([[.044, 0], [.03, .006], [0, .009]]), M.lens, 0, 0, d - .006); }
    const C = [[.375, .765, -2.04], [.47, .84, -1.95], [.6, .893, -1.79], [.71, .925, -1.58], [.745, .92, -1.5], [.768, .86, -1.6], [.75, .785, -1.71], [.62, .725, -1.9], [.5, .69, -2.0], [.455, .73, -2.03]].map(([x, y, z]) => [s * x, y, z]), G = frame([s * .6, .8, -1.86], [s * .5, .4, -.85]), on = P => outline(G, P)[0];
    // t runs from the grille to the wing, v from the lower to the upper edge
    const q = C.map(p => into(G, p)), up = q.slice(0, 5), dn = [q[0], ...q.slice(5).reverse()], along = (P, a) => { let i = 1; while (i < P.length - 1 && Math.abs(P[i][0] - q[0][0]) < Math.abs(a - q[0][0])) i++; const A = P[i - 1], B = P[i]; return lerp(A[1], B[1], clamp((a - A[0]) / (B[0] - A[0]), 0, 1)); }, aE = q[4][0] * .55 + q[5][0] * .45, Q = (t, v) => { const a = lerp(q[0][0], aE, t); return [a, lerp(along(dn, a), along(up, a), v)]; };
    shell = headlamp(shell, G, soft(outline(G, C), 1, .12), [[...Q(.62, .5), .054, 1], [...Q(.33, .52), .034, 0]], M.bowl, .06, (F, fl, o) => {
      const patch = (T, V0, V1, d, m) => add(crease(sheet(T.map((t, i) => [0, .33, .67, 1].map(k => { const p = Q(t, lerp(V0[i], V1[i], k)); return out(F, [...p, o.d(...p) + d]); }))), 40), m);
      patch([.06, .2, .35, .5, .65, .8, .97], [.72, .76, .79, .8, .8, .79, .78], [.99, .99, .99, .99, .99, .99, .99], -.006, M.band);       // grey band under the bonnet edge
      patch([.79, .85, .91, .975], [.42, .4, .4, .45], [.95, .95, .95, .95], -.004, M.amber); patch([.05, .16, .24], [.05, .05, .08], [.2, .16, .16], -.006, M.chrome);
      for (const t of [.46, .5, .76, .8]) { const a = Q(t, .1), b = Q(t + .012, .74); add(bar([out(F, [...a, fl + .008]), out(F, [...b, fl + .012])], .007, .012, F.n.toArray()), M.chrome); }
      add(bar([.26, .4, .55, .7, .85, .95].map(t => { const p = Q(t, .05); return out(F, [...p, o.d(...p) - .012]); }), .012, .008, F.n.toArray()), M.chrome); });
    { const F = frame([s * .845, .79, -.985], [s, 0, 0]), o = opening(shell, F, Array.from({ length: 18 }, (_, i) => [Math.cos(i / 9 * Math.PI) * .038, Math.sin(i / 9 * Math.PI) * .016]), .02); shell = o.g; add(o.piece, M.amber); edge(F, o.loop, M.trim, .003, .002); }
  });

  // the picture on the rear lamps: red with three dark grooves outside, clear window with two bulbs inside
  const lampTex = lit => canvasTex(512, 768, (c, w, h) => {
    c.fillStyle = lit ? '#000' : '#b30f1b'; c.fillRect(0, 0, w, h); const glow = (x, y, r, a, b) => { const g = c.createRadialGradient(w * x, h * y, 5, w * x, h * y, r); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h); };
    if (lit) { glow(.68, .62, 330, '#fff', '#200606'); c.fillStyle = '#000'; c.fillRect(0, h * .5, w * .42, h * .37); return; }
    glow(.7, .6, 260, '#dd2c37', 'rgba(170,12,24,0)'); glow(.5, .22, 200, '#c91d2a', 'rgba(170,12,24,0)'); fine.ribs(c, 0, 0, w, h, 13, 13);
    c.beginPath(); c.roundRect(w * .035, h * .5, w * .37, h * .36, 16); const g = c.createLinearGradient(0, h * .5, 0, h * .86); g.addColorStop(0, '#eeeae6'); g.addColorStop(.5, '#a8acaf'); g.addColorStop(1, '#e2e0dc'); c.fillStyle = g; c.fill(); c.save(); c.clip(); for (const [y, f] of [[.59, '#d79b66'], [.77, '#8f969b']]) { c.fillStyle = 'rgba(80,84,90,.4)'; c.beginPath(); c.arc(w * .22, h * y, 58, 0, 7); c.fill(); c.fillStyle = f; c.beginPath(); c.arc(w * .22, h * y, 30, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(w * .2, h * (y - .012), 9, 0, 7); c.fill(); } fine.ribs(c, 0, h * .5, w * .42, h * .36, 12, 200); c.restore();
    c.lineWidth = 7; c.lineJoin = 'round'; for (const x of [.45, .62, .78]) { c.beginPath(); c.moveTo(w * (x - .06), h * (x < .5 ? .1 : .42)); c.lineTo(w * x, h * .56); c.lineTo(w * (x - .1), h * .94); c.strokeStyle = '#4c050c'; c.stroke(); }
  });

  // cabin
  const bw = smooth([[-1.4, .735], [-1.1, .77], [-.8, .798], [-.3, .81], [.4, .807], [1.0, .787], [1.4, .757], [1.6, .72], [1.73, .665], [1.8, .6], [1.86, .47]]), yb = smooth([[-1.4, .93], [-1.0, .955], [0, 1.02], [1, 1.07], [1.5, 1.075], [1.88, 1.02]]);
  const yr = smooth([[-1.4, .97], [-1.2, 1.05], [-1.0, 1.165], [-.8, 1.268], [-.6, 1.362], [-.4, 1.447], [-.2, 1.5], [0, 1.523], [.3, 1.535], [.6, 1.531], [1.0, 1.512], [1.3, 1.488], [1.53, 1.462], [1.6, 1.4], [1.7, 1.265], [1.8, 1.125], [1.86, 1.03], [1.92, .9]]);
  const C = S.house({ bw, yb, yr, tw: smooth([[-1.4, .61], [-.4, .61], [.2, .605], [1.2, .57], [1.9, .53]]), top: 1.535, cr: .028, r: .085, bow: z => lerp(-.1, .075, clamp((z + .4) / 1.6, 0, 1)), z: [-1.22, 1.835], fine: 1.4 }); let roof = C.g;
  const top = P => [...P, ...P.filter(p => p[0]).reverse().map(([x, z]) => [-x, z])].map(([x, z]) => [x, C.Y(x, z), z]);
  { const F = frame([0, 1.25, -.75], [0, .87, -.5]), o = opening(roof, F, outline(F, soft(top([[0, -1.15], [.36, -1.13], [.655, -1.04], [.675, -1.0], [.61, -.7], [.55, -.4], [.5, -.35], [.25, -.385], [0, -.395]]), 1, .2)), .04, .3); roof = o.g; add(o.piece, M.glass, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .014, .003); }
  { const F = frame([0, 1.25, 1.71], [0, .6, 1]), B = (x, y) => { let z = 1.5; while (C.Y(x, z) > y && z < 1.88) z += .004; return [x, y, z]; }, P = [[0, 1.1], [.51, 1.1], [.545, 1.12], [.585, 1.22], [.54, 1.37], [.495, 1.402], [0, 1.415]], o = opening(roof, F, outline(F, soft([...P, ...P.filter(p => p[0]).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => B(x, y)), 1, .2)), .04, .25); roof = o.g; add(o.piece, M.tint, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .014, .003); add(bar([[-.08, 1.06, 1.865], [.02, 1.12, 1.822], [.34, 1.125, 1.812]], .014, .016), M.trim); }
  sides(s => {
    const F = frame([s * .72, 1.22, .2], [s, .32, 0]);
    for (const [P, m] of [[[[-1.03, .985], [-.92, 1.075], [-.76, 1.165], [-.725, 1.165], [-.75, 1.03], [-.79, 1.0], [-.88, .985]], M.glass], [[[-.69, 1.02], [-.675, 1.2], [-.64, 1.245], [-.45, 1.335], [-.25, 1.4], [0, 1.436], [.215, 1.444], [.155, 1.05], [-.4, 1.02]], M.glass], [[[.34, 1.065], [.355, 1.447], [.7, 1.437], [.915, 1.415], [.96, 1.3], [.95, 1.09]], M.glass], [[[1.0, 1.4], [1.2, 1.38], [1.4, 1.335], [1.45, 1.305], [1.43, 1.275], [1.3, 1.185], [1.18, 1.115], [1.09, 1.095]], M.tint]]) { const o = opening(roof, F, outline(F, soft(P.map(([z, y]) => [s * C.W(z, y), y, z]), 1, .18)), .03, .2); roof = o.g; add(o.piece, m, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .012, .003); }
    // black pillars that join the windows into one band
    for (const L of [[[1.436, .213, .357], [1.32, .195, .352], [1.2, .178, .347], [1.066, .158, .341]], [[1.402, .913, 1.003], [1.3, .958, 1.03], [1.2, .955, 1.058], [1.105, .95, 1.088]], [[1.168, -.733, -.69], [1.1, -.742, -.69], [1.032, -.753, -.69]]]) add(crease(sheet(L.map(([y, a, b]) => [-.004, .33, .67, 1.004].map(k => { const z = lerp(a, b, k); return [s * (C.W(z, y) + .0042), y, z]; }))), 30), M.gloss);
    { const zat = (x, y) => { let z = 1.3; while (C.Y(x, z) > y && z < 1.88) z += .003; return z; }, Y = [1.425, 1.39, 1.33, 1.24, 1.16, 1.1]; add(crease(sheet(Y.map((y, i) => Array.from({ length: 5 }, (_, k) => { const x = lerp([.45, .485, .515, .545, .53, .5][i], [.53, .545, .562, .588, .6, .6][i], k / 4); return [s * x, y + .002, zat(x, y) + .006]; }))), 40), M.gloss); }
    // dark cowl between bonnet and windscreen
    add(crease(sheet([0, .12, .24, .36, .48, .58, .65].map(x => { const z0 = -1.152 + (x / .655) ** 4 * .11; return [0, -.03, -.065].map(d => [s * x, Math.max(H(x, z0 + d), C.Y(x, z0 + d)) + .006, z0 + d]); })), 40), M.trim);
    seam(roof, frame([s * .56, 1.5, .4], [s * .15, 1, 0]), curvePts([[s * .59, 1.4, -.45], [s * .57, 1.5, 0], [s * .555, 1.51, .5], [s * .54, 1.49, 1.0], [s * .52, 1.46, 1.42]]), .009);
    add(bar([[s * .06, 1.075, -1.2], [s * .33, 1.085, -1.17], [s * .56, 1.085, -1.085]], .014, .016), M.trim);
  });
  { const g = [1.4, 1.5, 1.585, 1.618, 1.612, 1.56].map((z, i) => Array.from({ length: 13 }, (_, k) => { const x = k / 6 - 1, a = Math.abs(x); return [x * .535, [1.478, 1.472, 1.459, 1.446, 1.432, 1.43][i] - .03 * a ** 3, z - .055 * a ** 3]; })); add(crease(sheet(g), 34), M.paint); } add(cbox(.3, .012, .008, .003), M.tail, 0, 1.425, 1.613);
  add(new THREE.CylinderGeometry(.004, .006, .36, 6), M.trim, 0, 1.66, 1.3, .5); add(roof, M.paint);

  // doors, handles, rubbing strips, filler flap, tailgate
  const FT = frame([0, .9, 0], [0, 1, .0001]), band = (x, P) => P.map(([z, y]) => [x, y, z]);
  sides(s => {
    const X = s * .844, F = frame([X, .7, .1], [s, 0, 0]);
    seam(shell, F, band(X, [[-.86, .97], [-.9, .82], [-.905, .6], [-.89, .42], [-.86, .345], [-.8, .32], [.8, .32], [.87, .345], [.93, .47], [1.0, .61], [1.12, .72], [1.165, .85], [1.165, .98], [1.12, 1.08]])); seam(shell, F, band(X, [[.245, 1.05], [.225, .85], [.222, .5], [.24, .32]]));
    for (const [z, y] of [[.03, .925], [.97, .975]]) { const G = frame([X, y, z], [s, 0, 0]), o = opening(shell, G, soft([[-.085, -.03], [.085, -.03], [.085, .036], [-.085, .036]], 2, .22), .02); shell = o.g; recess(G, o.loop, .02, M.black, -.005); add(bar(Array.from({ length: 9 }, (_, k) => { const a = (k / 4 - 1) * .088; return out(G, [a, .004, o.d(a * .9, .004) + .001 + .008 * (1 - (k / 4 - 1) ** 4)]); }), .026, .012), M.paint); }
    if (s < 0) seam(shell, frame([X, .81, 1.47], [s, 0, 0]), curvePts(Array.from({ length: 17 }, (_, i) => [X, .8 + Math.sin(i / 8 * Math.PI) * .08, 1.46 + Math.cos(i / 8 * Math.PI) * .08]), 48), .003);
    seam(shell, F, band(X, [[-1.68, .775], [-1.5, .68]]), .003); seam(shell, F, band(X, [[1.5, .63], [1.66, .81]]), .003);
    seam(shell, FT, curvePts([[s * .72, .95, -1.14], [s * .7, .95, -1.35], [s * .66, .9, -1.55], [s * .5, .9, -1.86], [s * .37, .8, -2.0]]), .0036);
    add(S.closed([-.88, -.84, -.4, .4, .86, .9].map((z, i) => [[.79, .252], [.824, .245], [.838, .225], [.836, .2], [.82, .182], [.72, .18]].map(([x, y]) => [s * (x - (i % 5 ? 0 : .014)), y, z]))), M.paint);
  });
  { const G = frame([0, .8, 1.95], [0, 0, 1]); seam(shell, G, R3([[-.6, .83], [-.592, .79], [-.57, .73], [-.52, .672], [-.44, .648], [-.3, .64], [0, .638], [.3, .64], [.44, .648], [.52, .672], [.57, .73], [.592, .79], [.6, .83]]), .004);
    const o = opening(shell, G, outline(G, soft(R3([[-.35, .7], [.35, .7], [.35, .915], [-.35, .915]]), 3, .2)), .03, .2); shell = o.g; recess(G, o.loop, .022, M.paint, -.01); add(crease(sheet([.945, .925, .9, .892].map((y, i) => Array.from({ length: 11 }, (_, k) => { const u = k / 5 - 1, x = u * [.27, .29, .315, .315][i]; return [x, y, rz(x) - .024 + [0, .016, .02, -.01][i]]; }))), 40), M.paint);
    seam(shell, frame([0, .57, -2.13], [0, 0, -1]), F3([-.4, -.2, 0, .2, .4].map(x => [x, .775 - .1 * Math.abs(x) ** 3])), .003); }
  sides(s => {
    const G = frame([s * .72, 1.0, 1.66], [s * .9, .1, 1]), d1 = S.opening(roof, G, [[0, 0], [.001, 0], [0, .001]], .02, .3).d, d2 = S.opening(shell, G, [[0, 0], [.001, 0], [0, .001]], .02, .3).d, a = (x, y, z) => into(G, [s * x, y, z]);
    const E = [[1.228, .642, 1.6, .63, 1.625], [1.16, .69, 1.58, .612, 1.7], [1.09, .728, 1.545, .602, 1.762], [1.035, .772, 1.48, .6, 1.79], [1.0, .806, 1.415, .6, 1.8], [.95, .826, 1.475, .6, 1.806], [.89, .834, 1.55, .604, 1.81], [.83, .815, 1.632, .612, 1.81], [.805, .785, 1.68, .625, 1.805]].map(([y, x0, z0, x1, z1]) => [a(x0, y, z0), a(x1, y, z1)]);
    const NR = 34, NC = 16, g = Array.from({ length: NR + 1 }, (_, i) => { const u = i / NR * (E.length - 1), k = Math.min(E.length - 2, Math.floor(u)), f = u - k; return Array.from({ length: NC + 1 }, (_, j) => { const c = m => [0, 1].map(e => lerp(E[k][m][e], E[k + 1][m][e], f)), p = c(0), q = c(1), t = j / NC, A = lerp(p[0], q[0], t), B = lerp(p[1], q[1], t); return [A, B, Math.max(d1(A, B), d2(A, B))]; }); });
    for (let n = 0; n < 5; n++) { const o = g.map(r => r.map(p => p[2])); g.forEach((r, i) => r.forEach((p, j) => { const v = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([x, y]) => o[clamp(i + x, 0, NR)][clamp(j + y, 0, NC)]); p[2] = Math.max(o[i][j], (v[0] + v[1] + v[2] + v[3]) / 4); })); }
    const P = g.map((r, i) => r.map((p, j) => { const e = Math.min(i, NR - i, j, NC - j); return out(G, [p[0], p[1], p[2] + (e ? .009 + .004 * Math.min(e, 3) / 3 : -.004)]); })); S.lens(P.map(r => r.reverse()), lampTex(false), lampTex(true));
  });
  add(shell, M.paint); add(cbox(1.2, .04, 3.1), M.black, 0, .22, 0); add(cbox(1.2, .1, .2, .03), M.trim, 0, .3, 1.72); { const l = q => lathe(q, 22).rotateX(Math.PI / 2); add(l([[.02, -.2], [.024, 0], [.024, .03], [.02, .03], [.018, 0]]), M.steel, .4, .27, 1.9); }
  S.mirrorsAt(.915, 1.08, -.6, .098, .072); sides(s => { const g = new THREE.SphereGeometry(1, 26, 10, 0, Math.PI * 2, Math.PI * .57, Math.PI * .43), p = g.attributes.position, q = (v, e) => Math.sign(v) * Math.abs(v) ** e; for (let i = 0; i < p.count; i++) p.setXYZ(i, q(p.getX(i), .7) * .101, q(p.getY(i), .75) * .076, p.getZ(i) > 0 ? .027 : p.getZ(i) * .079); g.computeVertexNormals(); g.deleteAttribute('uv'); add(g, M.trim, s * .915, 1.08, -.6, 0, s * -.14); add(bar([[s * .79, .995, -.6], [s * .82, 1.02, -.605], [s * .87, 1.03, -.61]], .06, .04), M.trim); });

  // round badge with the name across it, front and back
  const mark = canvasTex(200, 160, (c, w, h) => { c.strokeStyle = '#eef1f3'; c.lineWidth = 13; c.beginPath(); c.ellipse(100, 80, 62, 60, 0, 0, 7); c.stroke(); c.fillStyle = '#eef1f3'; c.fillRect(8, 60, 184, 40); c.fillStyle = '#15171a'; c.font = '900 33px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('NISSAN', 100, 82, 172); });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(.165, .132), new THREE.MeshStandardMaterial({ map: mark, transparent: true, metalness: .5, roughness: .25 })); m.position.set(0, .668, -2.146); m.rotation.y = Math.PI; S.body.add(m); add(new THREE.CylinderGeometry(.053, .056, .06, 28).rotateX(Math.PI / 2), M.gloss, 0, .668, -2.113); decal(shell, frame([0, .99, 1.9], [0, .1, 1]), .125, .1, mark).position.z += .008; }
  decal(shell, frame([-.475, .872, 1.86], [-.12, .06, 1]), .175, .044, canvasTex(400, 104, (c, w, h) => { c.fillStyle = '#e9edf0'; c.strokeStyle = '#3c4246'; c.lineWidth = 6; c.font = '900 92px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('NOTE', w / 2, h * .54, w - 20); c.fillText('NOTE', w / 2, h * .54, w - 20); }));
  S.plates(.5, -2.15, .8, 1.897);

  S.cowl(C, [[0, -1.15], [.36, -1.13], [.655, -1.04], [.675, -1.0]], 1.015, -.88); S.lining(roof, C, { wide: .69, belt: .99, z0: -1.02, z1: 1.55 });
  S.wheelSet([1.48, 1.485], .205, [.1, .1], 'note', M.wheel, { logo: 'nissan', disc: .68 });
  const c = S.cabin({ logo: 'nissan', tint: '#ffb45a', D: .36, hip: .6, seatZ: .1, dashZ: -.6, dashY: .985, floor: .3, wheel: [.965, -.31], back: 1.36, belt: .99, wide: .735, front: -.78, tunnel: .5, gear: -.2, dz: -.18, sixty: 200, red: 6400, max: 8 }); S.bench(.6, .84);
  S.inside(cbox(1.3, .02, .4), M.trim, 0, 1.04, 1.42);
  return S.finish(c, { eye: [.36, 1.265, -.02], L: 2.6, seat: { hip: [.65, .13], pedal: [.4, -.6] } });
}

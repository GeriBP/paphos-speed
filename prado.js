// Toyota Land Cruiser Prado (J120, 2002 to 2009), five doors, traced from side, top, front and rear blueprints: 4.850 m long with the spare wheel, 1.875 m wide, 1.865 m high, 2.790 m between the axles.
import * as THREE from 'three';
import { smooth, frame, out, outline, cbox, plate, canvasTex, bar, at, sheet, crease, lerp, clamp, bell, lathe, soft, materials, workshop, ends } from './coachwork.js';
import * as fine from './fine.js';

const AX = [-1.395, 1.395], WR = .382;
const PLAN = [[0, -2.17], [.3, -2.162], [.5, -2.13], [.66, -2.06], [.77, -1.96], [.845, -1.81], [.88, -1.62], [.888, -1.35], [.882, -.9], [.88, 0], [.88, .9], [.888, 1.35], [.886, 1.85], [.868, 2.08], [.81, 2.21], [.68, 2.28], [.4, 2.31], [0, 2.318]];
const hc = smooth([[-2.2, 1.03], [-2.1, 1.065], [-2.0, 1.095], [-1.8, 1.135], [-1.4, 1.19], [-1.0, 1.24], [-.85, 1.245], [-.55, 1.175], [0, 1.19], [1, 1.225], [2, 1.265], [2.32, 1.26]]);
const drop = smooth([[-2.2, .01], [-2.0, .035], [-1.8, .055], [-1.4, .095], [-1.0, .12], [-.8, .1], [-.5, .005], [2.3, 0]]);
const H = (x, z) => { const a = Math.abs(x); return hc(z) - drop(z) * clamp((a - .4) / .42, 0, 1.1) ** 1.2 + (z < -.8 ? .014 * clamp((.5 - a) / .05, 0, 1) : 0); };
const DR = 1.25;                                                          // belt line of the cabin above the body

export function makePrado() {
  const M = materials(0x0c0d10, { metalness: .25, roughness: .28 }), S = workshop(M, AX, WR), { add, sides, opening, recess, edge, decal, seam, curvePts, headlamp, grille } = S; M.reg = 'LCA 120';
  const flare = (y, z) => { let f = 0; for (const a of AX) { const r = Math.hypot(z - a, Math.max(0, y - WR)); f = Math.max(f, bell(r, .5, .075)); } return f; };
  let shell = S.skin({ flow: true, plan: PLAN, fan: [-1.6, 1.8], H, ns: 24, Rx: smooth([[-2.2, .07], [-1.9, .09], [-1.4, .09], [-.8, .06], [2.1, .06], [2.32, .04]]), Ry: smooth([[-2.2, .06], [-1.9, .08], [-1.4, .08], [-.8, .055], [2.1, .06], [2.32, .05]]),
    low: smooth([[-2.2, .4], [-1.7, .4], [-.9, .43], [1, .43], [1.8, .43], [2.32, .45]]), tuck: (y, z) => { const low = clamp((.56 - y) / .16, 0, 1), fr = clamp((-z - 1.72) / .3, 0, 1), re = clamp((z - 1.98) / .22, 0, 1), up = clamp((y - .9) / .3, 0, 1); return low * low * (.05 + .05 * fr) + up * up * (.022 + .018 * re) - .15 * fr * clamp((.822 - y) / .05, 0, 1) - .13 * re * clamp((.6 - y) / .05, 0, 1) - .035 * flare(y, z) - .012 * bell(y, .67, .05) * (1 - fr) * (1 - re); }, hole: (x, z) => x < .77 && z > -.86 && z < 2.2 });
  const { fz, rz, F3, R3 } = ends(PLAN); shell = S.arches(shell, .468, .885);

  // front: upright chrome grille, stout bumper with intake and fog lamps, big corner lamps
  { const F = frame([0, .91, -2.16], [0, 0, -1]), P = outline(F, soft(F3([[-.462, .985], [-.44, .885], [-.38, .822], [.38, .822], [.44, .885], [.462, .985], [.44, 1.012], [-.44, 1.012]]), 1, .16)); shell = grille(shell, F, P, { bars: 6, depth: .075, m: M.black, frameM: null }); edge(F, P.map(([a, b]) => [a, b, .004]), M.chrome, .024, .013);
    for (const x of [-.365, -.262, -.155, .155, .262, .365]) { const y0 = Math.abs(x) > .36 ? .845 : .822, z = fz(x), n = Math.sign(x); add(S.closed([[y0, -.012, .7], [y0 + .02, .006, 1], [.93, .012, 1.05], [.99, .004, 1.1], [1.004, -.012, .9]].map(([y, d, k]) => [[-.02, .03], [-.017, .006], [-.006, -.008], [.006, -.008], [.017, .006], [.02, .03]].map(([a, b]) => [x + a * k + n * (y - .92) * .1, y, z + b - d])), 40), M.chrome); }
    add(S.closed([[.822, .03, -.004], [.85, .036, .012], [.9, .048, .018], [.94, .062, .012]].map(([y, w, d]) => [[-1, .03], [-.9, 0], [-.45, -.012], [.45, -.012], [.9, 0], [1, .03]].map(([a, b]) => [a * w, y, fz(0) + b - d])), 40), M.chrome); add(plate(Array.from({ length: 28 }, (_, i) => [Math.cos(i / 14 * Math.PI) * .088, Math.sin(i / 14 * Math.PI) * .062]), .016, .005), M.chrome, 0, .955, fz(0) - .02); add(plate(Array.from({ length: 28 }, (_, i) => [Math.cos(i / 14 * Math.PI) * .078, Math.sin(i / 14 * Math.PI) * .052]), .004, .001), M.trim, 0, .955, fz(0) - .031); S.badge(frame([0, .955, fz(0) - .034], [0, 0, -1]), 0, 0, .002, .175, 'toyota'); }
  { const F = frame([0, .575, -2.32], [0, 0, -1]); shell = grille(shell, F, soft([[-.425, .06], [-.41, -.045], [-.37, -.075], [.37, -.075], [.41, -.045], [.425, .06], [.4, .08], [-.4, .08]], 1, .16), { bars: 3, m: M.trim, frameM: M.paint }); }
  // covers of the towing eyes and the washers under the lamps
  sides(s => { for (const P of [[[.13, .475], [.15, .525], [.27, .525], [.29, .475]]]) seam(shell, frame([s * .2, .5, fz(.2) - .15], [0, 0, -1]), P.map(([x, y]) => [s * x, y, fz(x) - .15]), .003); add(S.closed([[.6, 0], [.605, .006], [.665, .006], [.67, 0]].map(([x, h]) => [[-.03, 0], [-.022, 1], [.012, 1], [.02, 0]].map(([d, k]) => [s * x, .814 + h * k, fz(x) - .055 + d])), 40), M.paint); });
  sides(s => {
    // clear fog lamp in the outer half of a dark intake
    { const F = frame([s * .71, .612, fz(.71) - .13], [s * .5, 0, -1]), f = Math.sign(F.u.x) * s, o = opening(shell, F, soft([[-.17 * f, -.045], [-.16 * f, .05], [.15 * f, .055], [.165 * f, .04], [.13 * f, -.05]], 1, .14), .02); shell = o.g; recess(F, o.loop, .07, M.black, -.006); edge(F, o.loop, M.paint, .008, .003); const q = [[-.02 * f, -.04], [-.03 * f, .042], [.138 * f, .046], [.15 * f, .034], [.12 * f, -.043]], L = opening(o.piece, F, q, .02), shift = (g, d) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + F.n.x * d, p.getY(i) + F.n.y * d, p.getZ(i) + F.n.z * d); return g; };
      const back = L.piece.clone(); add(shift(back, -.028), M.refl); recess(F, L.loop, .03, M.refl, -.006); for (const [g, m] of fine.lamp(.03, 1)) S.put(F, g, M[m], .05 * f, .002, L.d(.05 * f, 0) - .026); add(shift(L.piece, -.005), M.lens); edge(F, L.loop, M.chrome, .005, -.002); }
    const C = [[.535, .842, -2.12], [.535, .9, -2.118], [.565, .97, -2.09], [.625, 1.035, -2.03], [.7, 1.077, -1.94], [.775, 1.095, -1.8], [.815, 1.085, -1.72], [.85, 1.02, -1.76], [.86, .92, -1.83], [.85, .85, -1.86], [.7, .84, -2.03]].map(([x, y, z]) => [s * x, y, z]), G = frame([s * .68, .95, -2.03], [s * .55, .12, -.85]), on = P => outline(G, P)[0], [a0, a1] = [on([[s * .5, .9, -2.13]])[0], on([[s * .9, .9, -1.7]])[0]];
    shell = headlamp(shell, G, soft(outline(G, C), 1, .2), [[...on([[s * .665, .93, -2.045]]), .066, 1], [...on([[s * .795, .985, -1.9]]), .036, 0]], M.refl, .06, (F, fl) => S.put(F, lathe([[.03, .004], [.024, .012], [0, .017]], 24).rotateX(Math.PI / 2), M.amber, ...on([[s * .795, .985, -1.9]]), fl + .004), [[.026, .034, a0, a1]]);
    { const F = frame([s * .885, .978, -.9], [s, 0, 0]), o = opening(shell, F, soft([[-.036, -.017], [.036, -.017], [.036, .017], [-.036, .017]]), .02); shell = o.g; add(o.piece, M.amber); edge(F, o.loop, M.trim, .003, .002); }
  });
  add(cbox(1.0, .03, .3, .01), M.trim, 0, .4, -2.05, .25);

  // the picture on the rear lamps
  const lampRows = [], lampTex = lit => canvasTex(256, 768, (c, w, h) => {
    c.fillStyle = lit ? '#000' : '#6d0a12'; c.fillRect(0, 0, w, h); const g = c.createRadialGradient(w * .45, h * .28, 6, w * .45, h * .28, h * .3); g.addColorStop(0, lit ? '#fff' : '#e0343c'); g.addColorStop(1, lit ? '#280808' : '#a50e1a'); c.fillStyle = g; c.fillRect(0, 0, w, h * .53); if (lit) return;
    fine.ribs(c, 0, 0, w, h * .53, 13, 12); for (const [y, f] of [[.57, '#d9a06c'], [.77, '#aeb4b8']]) { c.beginPath(); c.roundRect(w * .05, h * y, w * .9, h * .165, 34); const q = c.createLinearGradient(0, h * y, 0, h * (y + .165)); q.addColorStop(0, '#f1efec'); q.addColorStop(.5, '#a9adb0'); q.addColorStop(1, '#e4e2df'); c.fillStyle = q; c.fill(); c.save(); c.clip(); c.fillStyle = f; c.beginPath(); c.arc(w * .42, h * (y + .083), 40, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(w * .39, h * (y + .07), 12, 0, 7); c.fill(); fine.ribs(c, 0, h * y, w, h * .17, 11, 200); c.restore(); }
  }), red = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#c0121e'; c.fillRect(0, 0, w, h); c.fillStyle = '#e0313a'; c.fillRect(0, 0, w, h * .5); fine.ribs(c, 0, 0, w, h, 11, 11); });
  M.red = new THREE.MeshPhysicalMaterial({ map: red, roughness: .14, clearcoat: 1, clearcoatRoughness: .03, side: THREE.DoubleSide });

  // cabin
  const bw = smooth([[-1.1, .79], [-.8, .828], [-.4, .842], [1.5, .842], [1.95, .825], [2.1, .79], [2.18, .735], [2.23, .65], [2.265, .5], [2.3, .25]]), yb = smooth([[-1.1, 1.1], [-.7, 1.14], [0, 1.165], [1, 1.2], [2, 1.235], [2.15, 1.2], [2.3, 1.1]]);
  const yr = smooth([[-1.15, 1.08], [-.98, 1.222], [-.8, 1.362], [-.6, 1.508], [-.4, 1.645], [-.3, 1.7], [-.1, 1.752], [.2, 1.785], [.8, 1.805], [1.6, 1.802], [1.95, 1.785], [2.05, 1.76], [2.11, 1.69], [2.18, 1.55], [2.24, 1.4], [2.268, 1.24], [2.275, 1.08]]);
  const C = S.house({ bw, yb, yr, tw: smooth([[-1.1, .665], [-.2, .66], [1.6, .64], [2.3, .6]]), top: 1.8, lean: 1.3, cr: .03, r: .07, bow: z => lerp(-.09, .05, clamp((z + .3) / 1.8, 0, 1)), z: [-1.02, 2.295], fine: 1.95 }); let roof = C.g;
  { const F = frame([0, 1.48, -.62], [0, .82, -.57]), P = [[0, -.925], [.4, -.9], [.7, -.83], [.715, -.79], [.655, -.55], [.6, -.35], [.56, -.31], [.3, -.345], [0, -.355]], o = opening(roof, F, outline(F, soft([...P, ...P.filter(p => p[0]).reverse().map(([x, z]) => [-x, z])].map(([x, z]) => [x, C.Y(x, z), z]), 1, .2)), .04, .3); roof = o.g; add(o.piece, M.glass, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .014, .003); }
  { const F = frame([0, 1.48, 2.2], [0, .4, 1]), B = (x, y) => { let z = 2.0; while (C.Y(x, z) > y && z < 2.3) z += .004; return [x, y, z]; }, P = [[0, 1.285], [.63, 1.285], [.65, 1.31], [.575, 1.64], [.54, 1.675], [0, 1.685]], o = opening(roof, F, outline(F, soft([...P, ...P.filter(p => p[0]).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => B(x, y)), 1, .2)), .04, .25); roof = o.g; add(o.piece, M.tint, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .014, .003); }
  sides(s => {
    const F = frame([s * .76, 1.45, .5], [s, .3, 0]);
    for (const [P, m] of [[[[-.73, 1.185], [-.62, 1.31], [-.47, 1.45], [-.3, 1.565], [-.1, 1.632], [.255, 1.662], [.205, 1.21]], M.glass], [[[.36, 1.22], [.392, 1.67], [1.06, 1.672], [1.14, 1.245]], M.glass], [[[1.235, 1.25], [1.16, 1.672], [1.7, 1.665], [1.77, 1.64], [1.875, 1.46], [1.86, 1.4], [1.72, 1.305], [1.6, 1.265]], M.tint]]) { const o = opening(roof, F, outline(F, soft(P.map(([z, y]) => [s * C.W(z, y), y, z]), 1, .15)), .03, .2); roof = o.g; add(o.piece, m, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .013, .003); }
    add(bar([[.322, 1.69], [.3, 1.45], [.283, 1.2]].map(([z, y]) => [s * (C.W(z, y) + .001), y, z]), .1, .006, [0, 0, 1]), M.trim); add(bar([[1.108, 1.69], [1.15, 1.45], [1.188, 1.23]].map(([z, y]) => [s * (C.W(z, y) + .001), y, z]), .07, .006, [0, 0, 1]), M.trim); add(bar([[.94, 1.665], [.965, 1.23]].map(([z, y]) => [s * (C.W(z, y) + .002), y, z]), .022, .006, [s, 0, 0]), M.trim);
    // roof rails
    add(bar([[.22, 1.8], [.42, 1.852], [.8, 1.866], [1.5, 1.864], [1.78, 1.848], [1.95, 1.79]].map(([z, y]) => [s * .565, y, z]), .034, .03, [s, 0, 0]), M.silver); for (const z of [.5, 1.12, 1.7]) add(cbox(.03, .08, .1, .008), M.silver, s * .565, 1.815, z);
    // rear lamps round the corners: red above, two clear units below
    lampRows.push([s, Array.from({ length: 29 }, (_, j) => { const t = j / 28, y = lerp(1.47, 1.045, t); return [s * (C.W(2.12, Math.max(y, 1.25)) - lerp(.065, .055, t) + .02 * clamp((.12 - t) / .12, 0, 1) ** 2), y, lerp(2.075, 2.02, t ** .8) + .03 * clamp((.12 - t) / .12, 0, 1) ** 2]; })]);
    // corners of the bumper, higher than the step in the middle, with the red reflectors
    { const P = [[.762, 2.2425], [.785, 2.229], [.812, 2.207], [.835, 2.172], [.853, 2.13], [.868, 2.08], [.876, 2.03], [.881, 1.985]], g = S.closed(P.map(([x, z], i) => { const [a, b] = [P[Math.max(0, i - 1)], P[Math.min(P.length - 1, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l, k = Math.max(.24, clamp((z - 1.98) / .22, 0, 1)); return [[-.03, .842], [.02, .842], [.075, .832], [.112, .806], [.128, .765], [.134, .7], [.136, .62], [.136, .55], [.12, .5]].map(([d, y]) => [s * (x + nx * d * k), y, z + nz * d * k]); }), 40), G = frame([s * .87, .64, 2.33], [s * .75, 0, 1]); add(S.picture(g, G, soft([[-.062, -.038], [.075, -.034], [.08, .04], [-.062, .038]].map(([a, b]) => [a * Math.sign(G.u.x) * s, b]), 1, .16), s, red, null, { mat: M.red, rim: .005 }), M.paint); }
  });
  for (const [s, P] of lampRows) S.lens(S.wrap([roof, shell], P, 17, s, .012), lampTex(false), lampTex(true));
  add(cbox(.36, .028, .012, .004), M.tail, 0, 1.712, 2.115, -.6); add(roof, M.paint);

  // doors, handles, mouldings, steps, filler flap
  const FT = frame([0, 1.1, 0], [0, 1, .0001]), band = (x, P) => P.map(([z, y]) => [x, y, z]);
  sides(s => {
    const X = s * .885, F = frame([X, .8, .2], [s, 0, 0]);
    seam(shell, F, band(X, [[-.74, 1.17], [-.815, 1.08], [-.838, .85], [-.832, .6], [-.8, .478], [.86, .478]])); seam(shell, F, band(X, [[1.19, 1.24], [1.212, 1.1], [1.21, .97]])); seam(shell, F, band(X, [[.29, 1.21], [.272, .95], [.275, .65], [.295, .478]]));
    for (const [z, y] of [[.1, 1.085], [1.0, 1.12]]) { const G = frame([X, y, z], [s, 0, 0]), o = opening(shell, G, soft([[-.075, -.045], [.075, -.045], [.075, .045], [-.075, .045]], 2, .25), .02); shell = o.g; recess(G, o.loop, .025, M.black, -.005); add(bar(Array.from({ length: 9 }, (_, k) => { const a = (k / 4 - 1) * .11; return out(G, [a, .0, o.d(0, 0) + .012 + .012 * (1 - (k / 4 - 1) ** 4)]); }), .03, .014), M.paint); }
    add(bar(Array.from({ length: 13 }, (_, k) => { const z = lerp(-.8, .82, k / 12); return [s * .898, .675, z]; }), .075, .02), M.paint);
    { const G = frame([X, 1.09, 1.81], [s, 0, 0]); if (s < 0) seam(shell, G, curvePts([[-.1, -.07], [-.1, .06], [-.07, .085], [.07, .085], [.1, .06], [.1, -.06], [.07, -.085], [-.07, -.085], [-.1, -.06]].map(([a, b]) => [X, 1.09 + b, 1.81 + a]), 40), .003); }
    add(bar([[s * .84, .39, -.9], [s * .9, .39, -.8], [s * .9, .39, .74], [s * .84, .39, .84]], .05, .11), M.trim); add(bar([[s * .9, .418, -.72], [s * .9, .418, .66]], .008, .075), M.steel); for (const z of [-.915, 1.88]) add(cbox(.24, .24, .014, .004), M.rubber, s * .78, .35, z, z > 0 ? .08 : -.05);
    seam(shell, FT, curvePts([[s * .52, 1.2, -.92], [s * .505, 1.18, -1.3], [s * .48, 1.12, -1.75], [s * .46, 1.06, -2.09]]), .004); seam(shell, F, band(X, [[-1.92, .845], [-1.83, .845]]), .003); seam(shell, F, band(X, [[1.88, .85], [2.2, .86]]), .003);
  });
  // tailgate: name, emblem, chrome bar over a sunken plate, handle at the left; step on the bumper
  { const G = frame([0, .9, 2.31], [0, 0, 1]), on = (P, d = 0) => R3(P).map(([x, y, z]) => [x, y, z - (y > .9 ? ((y - .9) / .3) ** 2 * .04 : 0) + d]); for (const s of [-1, 1]) seam(shell, G, on([[s * .738, 1.03], [s * .74, .95], [s * .742, .8], [s * .738, .64], [s * .7, .612]]), .004); seam(shell, G, R3([[-.7, .612], [-.35, .606], [0, .606], [.35, .606], [.7, .612]]), .004);
    let o = opening(shell, G, soft([[-.43, .145], [-.42, .12], [-.35, -.075], [-.31, -.095], [.31, -.095], [.35, -.075], [.42, .12], [.43, .145]], 1, .14), .025); shell = o.g; recess(G, o.loop, .022, M.paint, -.004);
    add(S.closed(Array.from({ length: 23 }, (_, i) => { const x = (i / 11 - 1) * .54, k = 1 - Math.abs(i / 11 - 1) ** 6 * .8, z = rz(x) - .012; return [[-.024, .004], [-.024, .022 * k], [-.006, .034 * k], [.012, .026 * k], [.018, 0]].map(([h, d]) => [x, 1.06 + h * k, z + d]); }), 40), M.chrome);
    o = opening(shell, G, soft([[-.69, -.06], [-.5, -.06], [-.5, .05], [-.69, .05]], 2, .16), .025); shell = o.g; recess(G, o.loop, .016, M.paint, -.002); S.put(G, plate(soft([[-.06, -.018], [.06, -.018], [.06, .018], [-.06, .018]], 1, .3), .004, .001), M.black, -.6, -.012, o.d(-.6, 0) - .012); S.put(G, cbox(.12, .02, .014, .005), M.paint, -.6, .014, o.d(-.6, 0) - .006);
    { const F = frame([0, 1.18, 2.28], [0, .12, 1]), q = opening(shell, F, [[-.06, -.05], [.06, -.05], [.06, .05], [-.06, .05]], .1); S.badge(F, 0, 0, q.d(0, 0) + .006, .17, 'toyota'); }
    const word = (t, x, y, w, h) => decal(shell, frame([x, y, 2.29], [0, .1, 1]), w, h, canvasTex(1000, 118, (c, W, H) => { c.fillStyle = '#e8ecef'; c.font = '900 92px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, W / 2, H * .54, W - 20); })); word('LAND CRUISER', -.53, 1.185, .28, .034); word('PRADO', .55, 1.185, .2, .034);
    { const B = (x, y) => { let z = 2.0; while (C.Y(x, z) > y && z < 2.3) z += .004; return [x, y, z + .02]; }; add(bar([B(-.02, 1.31), B(-.08, 1.335), B(-.25, 1.35), B(-.44, 1.345)], .016, .014), M.trim); add(new THREE.CylinderGeometry(.025, .032, .035, 16).rotateX(Math.PI / 2), M.trim, ...B(0, 1.303)); }
    add(S.closed([-.64, -.6, -.3, 0, .3, .6, .64].map((x, i) => [[-.06, .603], [-.05, .612], [.085, .612], [.105, .604], [.108, .59]].map(([d, y]) => [x, y - (i % 6 ? 0 : .008), rz(x) + d])), 40), M.trim); }
  add(shell, M.paint); add(cbox(1.3, .06, 3.7), M.black, 0, .44, .05); add(cbox(.3, .14, 3.0, .03), M.black, 0, .36, .1); for (const z of AX) add(new THREE.CylinderGeometry(.045, .045, 1.3, 12).rotateZ(Math.PI / 2), M.trim, 0, .36, z); { const l = q => lathe(q, 20).rotateX(Math.PI / 2); add(l([[.03, -.3], [.034, 0], [.034, .05], [.029, .05], [.027, 0]]), M.steel, .55, .4, 2.24); }
  S.mirrorsAt(.955, 1.27, -.6, .098, .092);
  // the front plate sits on the bumper
  S.plates(.575, -2.335, .955, 2.302);

  S.cowl(C, [[0, -.925], [.4, -.9], [.7, -.83], [.715, -.79]], 1.245, -.8); S.lining(roof, C, { wide: .74, belt: 1.16, z0: -.8, z1: 1.98 });
  S.wheelSet([1.575, 1.575], .225, [.125, .125], 'prado', M.wheel, { logo: 'toyota', logoR: .034, rough: true, disc: .72, under: { y: .4 } });
  const c = S.cabin({ logo: 'toyota', spokes: 4, screen: 'nav', vents: 'square', D: .39, hip: .86, seatZ: .15, dashZ: -.52, dashY: 1.215, floor: .55, wheel: [1.205, -.24], back: 1.75, belt: 1.16, wide: .79, front: -.75, tunnel: .76, gear: -.12, dz: -.12, sixty: 200, red: 4300, max: 6 }); M.seat.color.set(0x8d8574); M.seat2.color.set(0x7b7465); S.bench(.86, .95, 1.36);
  S.inside(cbox(1.36, .02, .44), M.trim, 0, 1.17, 1.94);
  return S.finish(c, { eye: [.39, 1.525, .05], L: 2.79, seat: { hip: [.905, .18], pedal: [.64, -.54] } });
}

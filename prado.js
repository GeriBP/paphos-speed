// Toyota Land Cruiser Prado (J120, 2002 to 2009), five doors, traced from side, top, front and rear blueprints: 4.850 m long with the spare wheel, 1.875 m wide, 1.865 m high, 2.790 m between the axles.
import * as THREE from 'three';
import { smooth, frame, out, outline, cbox, plate, canvasTex, bar, at, sheet, crease, lerp, clamp, bell, lathe, soft, materials, workshop, ends } from './coachwork.js';

const AX = [-1.395, 1.395], WR = .382;
const PLAN = [[0, -2.17], [.3, -2.162], [.5, -2.13], [.66, -2.06], [.77, -1.96], [.845, -1.81], [.88, -1.62], [.888, -1.35], [.882, -.9], [.88, 0], [.88, .9], [.888, 1.35], [.886, 1.85], [.868, 2.08], [.81, 2.21], [.68, 2.28], [.4, 2.31], [0, 2.318]];
const hc = smooth([[-2.2, 1.03], [-2.1, 1.065], [-2.0, 1.095], [-1.8, 1.135], [-1.4, 1.19], [-1.0, 1.24], [-.85, 1.245], [-.55, 1.175], [0, 1.19], [1, 1.225], [2, 1.265], [2.32, 1.26]]);
const drop = smooth([[-2.2, .01], [-2.0, .035], [-1.8, .055], [-1.4, .095], [-1.0, .12], [-.8, .1], [-.5, .005], [2.3, 0]]);
const H = (x, z) => { const a = Math.abs(x); return hc(z) - drop(z) * clamp((a - .4) / .42, 0, 1.1) ** 1.2 + (z < -.8 ? .014 * clamp((.5 - a) / .05, 0, 1) : 0); };
const DR = 1.25;                                                          // belt line of the cabin above the body

export function makePrado() {
  const M = materials(0x0c0d10, { metalness: .25, roughness: .28 }), S = workshop(M, AX, WR), { add, sides, opening, recess, edge, decal, seam, curvePts, headlamp, grille } = S; M.reg = 'LCA 120';
  const flare = (y, z) => { let f = 0; for (const a of AX) { const r = Math.hypot(z - a, Math.max(0, y - WR)); f = Math.max(f, bell(r, .5, .075)); } return f; };
  let shell = S.skin({ plan: PLAN, fan: [-1.6, 1.8], H, ns: 18, Rx: smooth([[-2.2, .07], [-1.9, .09], [-1.4, .09], [-.8, .06], [2.1, .06], [2.32, .04]]), Ry: smooth([[-2.2, .06], [-1.9, .08], [-1.4, .08], [-.8, .055], [2.1, .06], [2.32, .05]]),
    low: smooth([[-2.2, .4], [-1.7, .4], [-.9, .43], [1, .43], [1.8, .43], [2.32, .45]]), tuck: (y, z) => { const low = clamp((.56 - y) / .16, 0, 1), fr = clamp((-z - 1.72) / .3, 0, 1), re = clamp((z - 1.98) / .22, 0, 1), up = clamp((y - .9) / .3, 0, 1); return low * low * (.05 + .05 * fr) + up * up * .022 - .15 * fr * clamp((.835 - y) / .05, 0, 1) - .13 * re * clamp((.66 - y) / .05, 0, 1) - .035 * flare(y, z) - .012 * bell(y, .67, .05) * (1 - fr) * (1 - re); }, hole: (x, z) => x < .77 && z > -.86 && z < 2.2 });
  const { fz, rz, F3, R3 } = ends(PLAN); shell = S.arches(shell, .468, .885);

  // front: upright chrome grille, stout bumper with intake and fog lamps, big corner lamps
  { const F = frame([0, .93, -2.16], [0, 0, -1]); shell = grille(shell, F, outline(F, soft(F3([[-.445, 1.0], [-.43, .9], [-.385, .85], [.385, .85], [.43, .9], [.445, 1.0], [.4, 1.012], [-.4, 1.012]]), 1, .2)), { bars: 0, depth: .06, frameM: M.chrome });
    for (let i = 0; i < 9; i++) { const x = (i - 4) * .092; if (i !== 4) add(cbox(.052, .135, .03, .01), M.chrome, x, .93, fz(x) + .02, 0, 0, x * -.12); } add(bar([-.44, -.3, 0, .3, .44].map(x => [x, 1.012, fz(x) - .004]), .028, .024), M.chrome);
    const m = new THREE.TorusGeometry(.05, .008, 8, 28), e = (sx, sy, y = 0) => { const g = m.clone().scale(sx, sy, 1); g.deleteAttribute('uv'); add(g, M.chrome, 0, .935 + y, fz(0) - .01); }; add(plate(Array.from({ length: 24 }, (_, i) => [Math.cos(i / 12 * Math.PI) * .085, Math.sin(i / 12 * Math.PI) * .06]), .012, .004), M.trim, 0, .935, fz(0) + .006); e(1.6, 1.05); e(.55, .85, -.006); e(1.05, .42, .02); }
  { const F = frame([0, .59, -2.32], [0, 0, -1]); shell = grille(shell, F, soft([[-.36, .09], [-.34, -.06], [-.3, -.085], [.3, -.085], [.34, -.06], [.36, .09]], 1, .2), { bars: 4, frameM: M.trim }); }
  sides(s => {
    { const F = frame([s * .7, .635, fz(.7) - .13], [s * .55, 0, -1]), o = opening(shell, F, soft([[-.1, -.05], [.1, -.045], [.11, .05], [-.1, .05]], 2, .2), .02); shell = o.g; recess(F, o.loop, .04, M.trim, -.006); edge(F, o.loop, M.trim, .006, .003); const l = q => lathe(q, 24).rotateX(Math.PI / 2); S.put(F, l([[.043, 0], [.03, -.018], [0, -.024]]), M.refl, 0, 0, o.d(0, 0) - .01); S.put(F, l([[.045, .001], [.03, .007], [0, .01]]), M.lens, 0, 0, o.d(0, 0) - .008); }
    const C = [[.468, .848, -2.14], [.475, .95, -2.135], [.53, 1.02, -2.1], [.63, 1.062, -2.02], [.74, 1.075, -1.88], [.81, 1.065, -1.72], [.85, 1.03, -1.76], [.858, .92, -1.83], [.845, .858, -1.86], [.7, .85, -2.03]].map(([x, y, z]) => [s * x, y, z]), G = frame([s * .66, .95, -2.05], [s * .55, .12, -.85]), on = P => outline(G, P)[0];
    shell = headlamp(shell, G, soft(outline(G, C), 1, .2), [[...on([[s * .625, .94, -2.07]]), .056, 1], [...on([[s * .74, .955, -1.965]]), .053, 0]], M.refl, .06, (F, fl) => S.put(F, plate(soft([[-.03, -.055], [.03, -.05], [.028, .055], [-.028, .05]]), .008, .003), M.amber, ...on([[s * .822, .96, -1.86]]), fl + .006));
    { const F = frame([s * .885, .978, -.9], [s, 0, 0]), o = opening(shell, F, soft([[-.036, -.017], [.036, -.017], [.036, .017], [-.036, .017]]), .02); shell = o.g; add(o.piece, M.amber); edge(F, o.loop, M.trim, .003, .002); }
  });
  add(cbox(1.0, .03, .3), M.steel, 0, .4, -2.05, .25);

  // cabin
  const bw = smooth([[-1.1, .79], [-.8, .828], [-.4, .842], [1.5, .842], [1.95, .825], [2.15, .775], [2.3, .7]]), yb = smooth([[-1.1, 1.1], [-.7, 1.14], [0, 1.165], [1, 1.2], [2, 1.235], [2.3, 1.235]]);
  const yr = smooth([[-1.15, 1.08], [-.98, 1.222], [-.8, 1.362], [-.6, 1.508], [-.4, 1.645], [-.3, 1.7], [-.1, 1.752], [.2, 1.785], [.8, 1.805], [1.6, 1.802], [1.95, 1.785], [2.05, 1.76], [2.11, 1.69], [2.18, 1.55], [2.24, 1.4], [2.29, 1.24], [2.33, 1.1]]);
  const C = S.house({ bw, yb, yr, tw: smooth([[-1.1, .665], [-.2, .66], [1.6, .64], [2.3, .6]]), top: 1.8, lean: 1.3, cr: .03, r: .07, bow: z => lerp(-.09, .05, clamp((z + .3) / 1.8, 0, 1)), z: [-1.02, 2.3], fine: 1.95 }); let roof = C.g;
  { const F = frame([0, 1.48, -.62], [0, .82, -.57]), P = [[0, -.925], [.4, -.9], [.7, -.83], [.715, -.79], [.655, -.55], [.6, -.35], [.56, -.31], [.3, -.345], [0, -.355]], o = opening(roof, F, outline(F, soft([...P, ...P.filter(p => p[0]).reverse().map(([x, z]) => [-x, z])].map(([x, z]) => [x, C.Y(x, z), z]), 1, .2)), .04, .3); roof = o.g; add(o.piece, M.glass, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .014, .003); }
  { const F = frame([0, 1.48, 2.2], [0, .4, 1]), B = (x, y) => { let z = 2.0; while (C.Y(x, z) > y && z < 2.3) z += .004; return [x, y, z]; }, P = [[0, 1.3], [.56, 1.3], [.585, 1.33], [.545, 1.62], [.51, 1.66], [0, 1.668]], o = opening(roof, F, outline(F, soft([...P, ...P.filter(p => p[0]).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => B(x, y)), 1, .2)), .04, .25); roof = o.g; add(o.piece, M.tint, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .014, .003); }
  sides(s => {
    const F = frame([s * .76, 1.45, .5], [s, .3, 0]);
    for (const [P, m] of [[[[-.73, 1.185], [-.62, 1.31], [-.47, 1.45], [-.3, 1.565], [-.1, 1.632], [.255, 1.662], [.205, 1.21]], M.glass], [[[.36, 1.22], [.392, 1.67], [1.06, 1.672], [1.14, 1.245]], M.glass], [[[1.235, 1.25], [1.16, 1.672], [1.7, 1.665], [1.77, 1.64], [1.875, 1.46], [1.86, 1.4], [1.72, 1.305], [1.6, 1.265]], M.tint]]) { const o = opening(roof, F, outline(F, soft(P.map(([z, y]) => [s * C.W(z, y), y, z]), 1, .15)), .03, .2); roof = o.g; add(o.piece, m, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .013, .003); }
    add(bar([[.322, 1.69], [.3, 1.45], [.283, 1.2]].map(([z, y]) => [s * (C.W(z, y) + .001), y, z]), .1, .006, [s, 0, 0]), M.trim); add(bar([[1.108, 1.69], [1.15, 1.45], [1.188, 1.23]].map(([z, y]) => [s * (C.W(z, y) + .001), y, z]), .07, .006, [s, 0, 0]), M.trim); add(bar([[.94, 1.665], [.965, 1.23]].map(([z, y]) => [s * (C.W(z, y) + .002), y, z]), .022, .006, [s, 0, 0]), M.trim);
    // roof rails
    add(bar([[.22, 1.8], [.42, 1.852], [.8, 1.866], [1.5, 1.864], [1.78, 1.848], [1.95, 1.79]].map(([z, y]) => [s * .565, y, z]), .034, .03, [s, 0, 0]), M.silver); for (const z of [.5, 1.12, 1.7]) add(cbox(.03, .08, .1, .008), M.silver, s * .565, 1.815, z);
    // rear lamps on the corners, partly in the cabin
    const G = frame([s * .8, 1.2, 2.18], [s * .7, .05, 1]), L = P => outline(G, soft(P.map(([x, y, z]) => [s * x, y, z]), 1, .16)); { const o = opening(roof, G, L([[.665, 1.42, 2.2], [.755, 1.42, 2.1], [.83, 1.2, 2.08], [.7, 1.2, 2.28]]), .02, .18); roof = o.g; add(o.piece, M.tail); edge(G, o.loop, M.black, .004, .003); }
    { const o = opening(shell, G, L([[.7, 1.29, 2.28], [.86, 1.29, 2.1], [.872, 1.06, 2.07], [.72, 1.05, 2.27]]), .02, .18); shell = o.g; const q = S.opening(o.piece, G, [[-.4, -.11], [.4, -.11], [.4, -.055], [-.4, -.055]], .05, .3); add(q.g, M.tail); add(q.piece, M.clear); edge(G, o.loop, M.black, .004, .003); add(cbox(.1, .07, .1, .03), M.tail, s * .76, DR - .01, 2.14); }
    { const G = frame([s * .76, .72, 2.26], [s * .4, 0, 1]), o = opening(shell, G, soft([[-.075, -.026], [.075, -.026], [.075, .026], [-.075, .026]], 1, .2), .02, .2); shell = o.g; add(o.piece, M.tail); edge(G, o.loop, M.trim, .004, .003); }
    add(bar([[s * .06, 1.272, -.955], [s * .36, 1.285, -.925], [s * .62, 1.285, -.85]], .015, .018), M.trim);
  });
  add(cbox(.36, .028, .012, .004), M.tail, 0, 1.712, 2.115, -.6); add(roof, M.paint);

  // doors, handles, mouldings, steps, filler flap
  const FT = frame([0, 1.1, 0], [0, 1, .0001]), band = (x, P) => P.map(([z, y]) => [x, y, z]);
  sides(s => {
    const X = s * .885, F = frame([X, .8, .2], [s, 0, 0]);
    seam(shell, F, band(X, [[-.74, 1.17], [-.815, 1.08], [-.838, .85], [-.832, .6], [-.8, .478], [.86, .478]])); seam(shell, F, band(X, [[1.19, 1.24], [1.212, 1.1], [1.21, .97]])); seam(shell, F, band(X, [[.29, 1.21], [.272, .95], [.275, .65], [.295, .478]]));
    for (const [z, y] of [[.1, 1.085], [1.0, 1.12]]) { const G = frame([X, y, z], [s, 0, 0]), o = opening(shell, G, soft([[-.075, -.045], [.075, -.045], [.075, .045], [-.075, .045]], 2, .25), .02); shell = o.g; recess(G, o.loop, .025, M.black, -.005); add(bar(Array.from({ length: 9 }, (_, k) => { const a = (k / 4 - 1) * .11; return out(G, [a, .0, o.d(0, 0) + .012 + .012 * (1 - (k / 4 - 1) ** 4)]); }), .03, .014), M.chrome); }
    add(bar(Array.from({ length: 13 }, (_, k) => { const z = lerp(-.8, .82, k / 12); return [s * .898, .675, z]; }), .075, .02, [s, 0, 0]), M.paint);
    { const G = frame([X, 1.09, 1.81], [s, 0, 0]); if (s < 0) seam(shell, G, curvePts([[-.1, -.07], [-.1, .06], [-.07, .085], [.07, .085], [.1, .06], [.1, -.06], [.07, -.085], [-.07, -.085], [-.1, -.06]].map(([a, b]) => [X, 1.09 + b, 1.81 + a]), 40), .003); }
    add(bar([[s * .84, .39, -.9], [s * .9, .39, -.8], [s * .9, .39, .74], [s * .84, .39, .84]], .05, .11), M.trim); add(bar([[s * .9, .418, -.72], [s * .9, .418, .66]], .008, .075), M.steel); for (const z of [-.915, 1.88]) add(cbox(.24, .24, .014, .004), M.rubber, s * .78, .35, z, z > 0 ? .08 : -.05);
    seam(shell, FT, curvePts([[s * .52, 1.2, -.92], [s * .505, 1.18, -1.3], [s * .48, 1.12, -1.75], [s * .46, 1.06, -2.09]]), .004); seam(shell, F, band(X, [[-1.92, .845], [-1.83, .845]]), .003); seam(shell, F, band(X, [[1.88, .85], [2.2, .86]]), .003);
  });
  // back door with the covered spare wheel, step bumper
  { const G = frame([0, .9, 2.31], [0, 0, 1]); seam(shell, G, R3([[-.67, 1.24], [-.68, .95], [-.675, .7]]), .004); seam(shell, G, R3([[.67, 1.24], [.68, .95], [.675, .7]]), .004); seam(shell, G, R3([[-.675, .7], [-.3, .69], [.3, .69], [.675, .7]]), .004);
    const l = (q, n = 44) => lathe(q, n).rotateX(Math.PI / 2), X = .2, Y = 1.06; add(l([[.25, -.02], [.36, -.015], [.382, .02], [.385, .14], [.37, .185], [.3, .2]]), M.rubber, X, Y, 2.345); add(l([[.372, .03], [.392, .035], [.395, .15], [.375, .2], [.3, .222], [.29, .21], [.12, .218], [0, .222]]), M.paint, X, Y, 2.345); add(l([[.296, .218], [.29, .224], [.284, .216]]), M.chrome, X, Y, 2.345); add(cbox(.24, .24, .08, .02), M.trim, X, Y, 2.33);
    decal(new THREE.PlaneGeometry(.6, .6, 2, 2).translate(X, Y, 2.57), frame([X, Y, 2.57], [0, 0, 1]), .34, .04, canvasTex(1000, 118, (c, w, h) => { c.fillStyle = '#e8ecef'; c.font = '900 92px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('LAND CRUISER', w / 2, h * .54, w - 20); }));
    add(cbox(.3, .06, .03, .012), M.chrome, -.45, 1.13, 2.325); add(cbox(1.24, .05, .16, .02), M.trim, 0, .64, 2.37); decal(shell, frame([.565, .75, 2.3], [0, 0, 1]), .16, .028, canvasTex(600, 102, (c, w, h) => { c.fillStyle = '#e8ecef'; c.font = '900 96px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PRADO', w / 2, h * .54, w - 20); })); }
  add(shell, M.paint); add(cbox(1.3, .06, 3.7), M.black, 0, .44, .05); add(cbox(.3, .14, 3.0, .03), M.black, 0, .36, .1); for (const z of AX) add(new THREE.CylinderGeometry(.045, .045, 1.3, 12).rotateZ(Math.PI / 2), M.trim, 0, .36, z); { const l = q => lathe(q, 20).rotateX(Math.PI / 2); add(l([[.03, -.3], [.034, 0], [.034, .05], [.029, .05], [.027, 0]]), M.steel, .55, .4, 2.24); }
  S.mirrorsAt(.955, 1.27, -.6, .098, .092);
  // the front plate sits on the bumper, the rear one left of the spare wheel
  S.plates(.6, -2.335, .79, 2.325, 0, -.44);

  S.wheelSet([1.575, 1.575], .225, [.125, .125], (r, h) => Array.from({ length: 6 }, (_, i) => [plate([[-.04, .045], [.04, .045], [.03, r * .6], [.044, r * .97], [-.044, r * .97], [-.03, r * .6]], .034, .01), new THREE.Matrix4().makeRotationX(i / 6 * 6.2832).multiply(at(h * .72, 0, 0, 0, Math.PI / 2, 0)).multiply(at(0, 0, 0, .05, 0, 0))]));
  const c = S.cabin({ D: .39, hip: .86, seatZ: .15, dashZ: -.52, dashY: 1.215, floor: .55, wheel: [1.205, -.24], back: 1.75, belt: 1.16, wide: .79, front: -.75, tunnel: .76, gear: -.12, dz: -.12, sixty: 200, red: 4300, max: 6 }); M.seat.color.set(0x8d8574); M.seat2.color.set(0x7b7465); S.bench(.86, .95, 1.36);
  S.inside(cbox(1.12, .02, 2.1), M.liner, 0, 1.735, .85); S.inside(cbox(1.4, .02, .5), M.trim, 0, 1.17, 1.98);
  return S.finish(c, { eye: [.39, 1.525, .05], L: 2.79, seat: { hip: [.905, .18], pedal: [.64, -.54] } });
}

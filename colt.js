// Mitsubishi Colt (Z30, 2004 to 2008), five doors, traced from side, top, front and rear blueprints: 3.870 m long, 1.695 m wide, 1.550 m high, 2.500 m between the axles.
import * as THREE from 'three';
import { smooth, frame, out, outline, cbox, plate, canvasTex, bar, at, sheet, crease, lerp, clamp, bell, lathe, soft, materials, workshop, ends } from './coachwork.js';

const AX = [-1.24, 1.26], WR = .293;
const PLAN = [[0, -2.02], [.2, -2.01], [.38, -1.975], [.54, -1.895], [.665, -1.785], [.755, -1.66], [.815, -1.52], [.843, -1.35], [.847, -1.05], [.836, -.8], [.832, 0], [.826, .7], [.836, .92], [.847, 1.12], [.847, 1.42], [.828, 1.58], [.765, 1.7], [.64, 1.775], [.45, 1.82], [.2, 1.845], [0, 1.85]];
const hc = smooth([[-2.05, .66], [-1.98, .735], [-1.9, .81], [-1.8, .868], [-1.65, .925], [-1.4, 1.005], [-1.2, 1.05], [-1.0, 1.05], [-.6, 1.0], [0, 1.03], [1, 1.09], [1.5, 1.1], [1.7, 1.085], [1.86, 1.06]]);
const drop = smooth([[-2.05, .02], [-1.8, .09], [-1.5, .125], [-1.2, .11], [-1, .09], [-.6, .01], [0, 0], [1.9, 0]]);
const H = (x, z) => { const q = clamp((Math.abs(x) - .1) / .68, 0, 1.1); return hc(z) - drop(z) * q * q + (z < -1.1 ? .012 * clamp(1 - Math.abs(x) / lerp(.17, .05, clamp((z + 2) / .8, 0, 1)), 0, 1) ** .6 : 0); };

export function makeColt() {
  const M = materials(0xa9afb4, { metalness: .6, roughness: .3 }), S = workshop(M, AX, WR), { add, sides, opening, recess, edge, decal, seam, curvePts, headlamp, grille } = S; M.reg = 'KZB 904';
  let shell = S.skin({ plan: PLAN, fan: [-1.45, 1.45], H, ns: 11, Rx: smooth([[-2.05, .11], [-1.8, .17], [-1.4, .15], [-1, .09], [-.5, .07], [1.2, .08], [1.6, .1], [1.85, .05]]), Ry: smooth([[-2.05, .12], [-1.8, .17], [-1.4, .15], [-1, .1], [-.5, .07], [1.2, .08], [1.6, .07], [1.85, .05]]),
    low: smooth([[-2.02, .2], [-1.6, .2], [.9, .2], [1.6, .25], [1.86, .29]]), tuck: (y, z) => { const k = clamp((.42 - y) / .22, 0, 1), up = clamp((y - .68) / .38, 0, 1); return k * k * .055 + up * up * (z > 1.6 ? .062 : z > -1.3 ? .028 : .01) - .016 * bell(y, .6, .03) * (z < -1.62 || z > 1.6 ? 1 : .3); }, hole: (x, z) => x < .72 && z > -1.12 && z < 1.74 });
  const { fz, rz, F3, R3 } = ends(PLAN); shell = S.arches(shell, .362, .84);

  // front: V-shaped grille with the three diamonds, lower intakes, tall lamps that run back into the wings
  { const F = frame([0, .69, -2.0], [0, .25, -1]); shell = grille(shell, F, outline(F, soft(F3([[-.375, .735], [-.32, .69], [-.22, .652], [-.1, .645], [.1, .645], [.22, .652], [.32, .69], [.375, .735], [.2, .745], [-.2, .745]]), 1, .2)), { bars: 3, depth: .05, m: M.chrome, frameM: M.chrome }); }
  { const F = frame([0, .37, -2.02], [0, 0, -1]); shell = grille(shell, F, outline(F, soft(F3([[-.375, .41], [-.37, .36], [-.33, .325], [.33, .325], [.37, .36], [.375, .41]]), 1, .2)), { bars: 2, frameM: M.paint }); }
  sides(s => {
    { const F = frame([s * .6, .375, fz(.6)], [s * .6, 0, -1]); shell = grille(shell, F, outline(F, soft(F3([[.44, .425], [.745, .425], [.735, .38], [.69, .325], [.44, .325]], s), 1, .2)), { bars: 3, depth: .045, frameM: M.paint }); }
    const C = [[.45, .672, -1.915], [.475, .73, -1.905], [.54, .795, -1.84], [.63, .855, -1.72], [.72, .89, -1.5], [.755, .878, -1.44], [.775, .8, -1.56], [.765, .735, -1.65], [.71, .695, -1.75], [.6, .678, -1.85]].map(([x, y, z]) => [s * x, y, z]), G = frame([s * .62, .77, -1.75], [s * .5, .4, -.85]), on = P => outline(G, P)[0];
    shell = headlamp(shell, G, soft(outline(G, C), 1, .2), [[...on([[s * .67, .772, -1.7]]), .058, 1], [...on([[s * .545, .728, -1.83]]), .04, 0]], M.refl, .06, (F, fl) => S.put(F, plate(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.283; return [Math.cos(a) * .022, Math.sin(a) * .022]; }), .006, .003), M.amber, ...on([[s * .605, .705, -1.77]]), fl + .004));
    { const F = frame([s * .836, .83, -.92], [s, 0, 0]), f = Math.sign(F.u.z), o = opening(shell, F, [[-.03, 0], [.02, .03], [.03, .03], [.03, -.03], [.02, -.03]].map(([a, b]) => [a * f, b]), .02); shell = o.g; add(o.piece, M.amber); edge(F, o.loop, M.trim, .003, .002); }
  });

  // cabin
  const bw = smooth([[-1.4, .73], [-1.1, .765], [-.8, .792], [-.3, .8], [.4, .795], [1.0, .775], [1.4, .745], [1.6, .71], [1.72, .67], [1.82, .6]]), yb = smooth([[-1.4, .9], [-1.0, .945], [0, 1.005], [1, 1.07], [1.5, 1.08], [1.82, 1.03]]);
  const yr = smooth([[-1.4, .95], [-1.24, 1.035], [-1.0, 1.158], [-.8, 1.262], [-.6, 1.363], [-.4, 1.448], [-.2, 1.507], [0, 1.54], [.25, 1.553], [.6, 1.55], [.9, 1.54], [1.2, 1.522], [1.48, 1.492], [1.55, 1.466], [1.6, 1.39], [1.66, 1.275], [1.72, 1.17], [1.785, 1.06], [1.84, .92]]);
  const C = S.house({ bw, yb, yr, tw: smooth([[-1.4, .6], [-.4, .6], [.2, .59], [1.2, .56], [1.8, .52]]), top: 1.55, cr: .028, r: .085, bow: z => lerp(-.1, .075, clamp((z + .4) / 1.6, 0, 1)), z: [-1.26, 1.81], fine: 1.4 }); let roof = C.g;
  const top = P => [...P, ...P.filter(p => p[0]).reverse().map(([x, z]) => [-x, z])].map(([x, z]) => [x, C.Y(x, z), z]);
  { const F = frame([0, 1.25, -.75], [0, .87, -.5]), o = opening(roof, F, outline(F, soft(top([[0, -1.19], [.36, -1.17], [.655, -1.08], [.675, -1.04], [.605, -.7], [.545, -.36], [.5, -.31], [.25, -.34], [0, -.35]]), 1, .2)), .04, .3); roof = o.g; add(o.piece, M.glass, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .014, .003); }
  { const F = frame([0, 1.24, 1.67], [0, .45, 1]), B = (x, y) => { let z = 1.5; while (C.Y(x, z) > y && z < 1.82) z += .004; return [x, y, z]; }, P = [[0, 1.075], [.52, 1.075], [.545, 1.1], [.5, 1.38], [.46, 1.405], [0, 1.41]], o = opening(roof, F, outline(F, soft([...P, ...P.filter(p => p[0]).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => B(x, y)), 1, .2)), .04, .25); roof = o.g; add(o.piece, M.tint, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .014, .003); add(bar([[-.08, 1.03, 1.795], [.0, 1.075, 1.785], [.34, 1.09, 1.765]], .014, .016), M.trim); }
  sides(s => {
    const F = frame([s * .72, 1.22, .2], [s, .32, 0]);
    for (const [P, m] of [[[[-.985, .985], [-.62, 1.195], [-.585, 1.2], [-.665, 1.02], [-.74, .995]], M.glass], [[[-.63, 1.015], [-.52, 1.215], [-.44, 1.29], [-.25, 1.38], [0, 1.435], [.275, 1.45], [.205, 1.055]], M.glass], [[[.36, 1.065], [.385, 1.455], [.7, 1.45], [.91, 1.432], [.985, 1.28], [.985, 1.11]], M.glass], [[[1.02, 1.4], [1.23, 1.355], [1.275, 1.3], [1.24, 1.18], [1.19, 1.125], [1.13, 1.12]], M.tint]]) { const o = opening(roof, F, outline(F, soft(P.map(([z, y]) => [s * C.W(z, y), y, z]), 1, .18)), .03, .2); roof = o.g; add(o.piece, m, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .012, .003); }
    add(bar([[.3, 1.49], [.27, 1.25], [.262, 1.055]].map(([z, y]) => [s * (C.W(z, y) + .001), y, z]), .075, .006, [s, 0, 0]), M.trim);
    seam(roof, frame([s * .56, 1.5, .4], [s * .15, 1, 0]), curvePts([[s * .59, 1.4, -.45], [s * .56, 1.52, 0], [s * .545, 1.53, .5], [s * .53, 1.51, 1.0], [s * .515, 1.48, 1.45]]), .004);
    // tall rear lamps: one half in the cabin, one in the body
    const G = frame([s * .68, 1.1, 1.68], [s * .5, .1, 1]), L = P => outline(G, soft(P.map(([x, y, z]) => [s * x, y, z]), 1, .2)); { const o = opening(roof, G, L([[.545, 1.4, 1.58], [.6, 1.39, 1.5], [.7, 1.2, 1.55], [.76, 1.04, 1.58], [.625, 1.04, 1.76], [.59, 1.2, 1.68]]), .02, .16); roof = o.g; add(o.piece, M.tail); edge(G, o.loop, M.black, .004, .003); }
    { const o = opening(shell, G, L([[.625, 1.12, 1.76], [.77, 1.12, 1.6], [.785, .9, 1.63], [.755, .8, 1.68], [.66, .785, 1.74], [.64, .9, 1.76]]), .02, .16); shell = o.g; const q = S.opening(o.piece, G, [[-.3, -.3], [.3, -.3], [.3, -.17], [-.3, -.17]], .05, .3); add(q.g, M.tail); add(q.piece, M.clear); add(cbox(.13, .09, .1, .03), M.tail, s * .69, 1.065, 1.62); edge(G, o.loop, M.black, .004, .003); }
    add(bar([[s * .06, 1.075, -1.235], [s * .33, 1.085, -1.205], [s * .56, 1.085, -1.12]], .014, .016), M.trim);
  });
  add(cbox(.34, .03, .012, .004), M.tail, 0, 1.437, 1.592, -.5); add(cbox(1.06, .02, .14, .008), M.paint, 0, 1.468, 1.545, .3); add(new THREE.CylinderGeometry(.004, .006, .36, 6), M.trim, 0, 1.68, 1.32, .5); add(roof, M.paint);

  // doors, handles, rubbing strips, filler flap, tailgate
  const FT = frame([0, .9, 0], [0, 1, .0001]), band = (x, P) => P.map(([z, y]) => [x, y, z]);
  sides(s => {
    const X = s * .836, F = frame([X, .7, .1], [s, 0, 0]);
    seam(shell, F, band(X, [[-.745, .97], [-.782, .82], [-.795, .62], [-.785, .45], [-.75, .345], [-.69, .315], [.63, .315], [.7, .34], [.92, .55], [1.13, .765], [1.17, .85], [1.165, .96], [1.13, 1.08]])); seam(shell, F, band(X, [[.285, 1.05], [.262, .85], [.25, .6], [.26, .315]]));
    for (const [z, y] of [[.1, .885], [1.0, .925]]) { const G = frame([X, y, z], [s, 0, 0]), o = opening(shell, G, soft([[-.085, -.03], [.085, -.03], [.085, .036], [-.085, .036]], 2, .22), .02); shell = o.g; recess(G, o.loop, .02, M.black, -.005); add(bar(Array.from({ length: 9 }, (_, k) => { const a = (k / 4 - 1) * .088; return out(G, [a, .004, o.d(a * .9, .004) + .001 + .008 * (1 - (k / 4 - 1) ** 4)]); }), .026, .012), M.paint); }
    { const G = frame([X, .58, .06], [s, 0, 0]), d = new Map(), pts = Array.from({ length: 15 }, (_, k) => { const z = lerp(-.72, .84, k / 14), x = s * (lerp(.838, .832, clamp((z + .8) / 1.6, 0, 1)) + .002); return [x, .572 + .012 * k / 14, z]; }); add(bar(pts, .045, .016, [s, 0, 0]), M.paint); }
    if (s < 0) seam(shell, frame([X, .91, 1.41], [s, 0, 0]), curvePts(Array.from({ length: 17 }, (_, i) => [X, .905 + Math.sin(i / 8 * Math.PI) * .078, 1.4 + Math.cos(i / 8 * Math.PI) * .08]), 48), .003);
    seam(shell, F, band(X, [[-1.61, .745], [-1.45, .655]]), .003); seam(shell, F, band(X, [[1.46, .63], [1.62, .8]]), .003);
    seam(shell, FT, curvePts([[s * .725, .95, -1.16], [s * .69, .95, -1.35], [s * .56, .9, -1.65], [s * .44, .8, -1.88], [s * .38, .75, -1.94]]), .0036);
    add(crease(sheet([-.86, -.82, .86, .9].map((z, i) => [[.79, .27], [.832, .25], [.842, .21], [.825, .185], [.72, .18]].map(([x, y]) => [s * (i % 3 ? x : x - .02), y, z]))), 24), M.paint);
  });
  { const G = frame([0, .8, 1.85], [0, 0, 1]); seam(shell, G, R3([[-.64, .8], [-.625, .7], [-.59, .63], [-.53, .607], [-.3, .602], [0, .602], [.3, .602], [.53, .607], [.59, .63], [.625, .7], [.64, .8]]), .004);
    let o = opening(shell, G, outline(G, soft(R3([[-.095, .74], [.095, .74], [.095, .82], [-.095, .82]]), 2, .22)), .02, .2); shell = o.g; recess(G, o.loop, .025, M.trim, -.004);
    o = opening(shell, G, outline(G, soft(R3([[-.295, .385], [.295, .385], [.305, .55], [-.305, .55]]), 2, .12)), .03, .2); shell = o.g; recess(G, o.loop, .025, M.paint, -.008); add(cbox(.14, .012, .02), M.chrome, 0, .845, 1.852);
    seam(shell, frame([0, .57, -2.02], [0, 0, -1]), F3([-.72, -.55, -.28, 0, .28, .55, .72].map(x => [x, .632])), .003); }
  add(shell, M.paint); add(cbox(1.2, .04, 3.1), M.black, 0, .22, 0); add(cbox(1.2, .1, .2, .03), M.trim, 0, .3, 1.72); { const l = q => lathe(q, 22).rotateX(Math.PI / 2); add(l([[.02, -.2], [.024, 0], [.024, .03], [.02, .03], [.018, 0]]), M.steel, .35, .255, 1.8); }
  S.mirrorsAt(.905, 1.085, -.5, .095, .072);

  // three diamonds, front and back
  const mark = canvasTex(160, 140, (c, w, h) => { c.fillStyle = '#e8ecef'; for (const a of [-90, 30, 150]) { const t = a * Math.PI / 180, r = 34, q = (d, o) => [80 + Math.cos(t + o) * d, 82 + Math.sin(t + o) * d]; c.beginPath(); c.moveTo(80, 82); c.lineTo(...q(r, -.52)); c.lineTo(...q(r * 1.75, 0)); c.lineTo(...q(r, .52)); c.closePath(); c.fill(); } });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(.12, .105), new THREE.MeshStandardMaterial({ map: mark, transparent: true, metalness: .6, roughness: .25 })); m.position.set(0, .69, -2.03); m.rotation.y = Math.PI; S.body.add(m); const b = new THREE.Mesh(m.geometry, m.material); b.scale.setScalar(.75); b.position.set(0, .925, 1.858); S.body.add(b); add(cbox(.13, .085, .05, .02), M.trim, 0, .69, -2.0); }
  decal(shell, frame([.46, .7, 1.83], [0, 0, 1]), .13, .034, canvasTex(400, 104, (c, w, h) => { c.fillStyle = '#e8ecef'; c.font = '900 96px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('COLT', w / 2, h * .54, w - 20); }));
  S.plates(.515, -2.045, .468, 1.838);

  S.wheelSet([1.46, 1.445], .182, [.088, .088], (r, h) => Array.from({ length: 8 }, (_, i) => [plate([[-.022, .035], [.022, .035], [.03, r * .97], [-.03, r * .97]], .02, .006), new THREE.Matrix4().makeRotationX(i / 8 * 6.2832).multiply(at(h * .74, 0, 0, 0, Math.PI / 2, 0)).multiply(at(0, 0, 0, .04, 0, 0))]));
  const c = S.cabin({ D: .36, hip: .6, seatZ: .1, dashZ: -.6, dashY: .985, floor: .3, wheel: [.965, -.31], back: 1.36, belt: .99, wide: .735, front: -.78, tunnel: .5, gear: -.2, dz: -.18, sixty: 220, red: 6500, max: 8 }); S.bench(.6, .84);
  S.inside(cbox(1.02, .02, 1.5), M.liner, 0, 1.488, .55); S.inside(cbox(1.3, .02, .4), M.trim, 0, 1.04, 1.42);
  return S.finish(c, { eye: [.36, 1.265, .0], L: 2.5, seat: { hip: [.65, .13], pedal: [.4, -.6] } });
}

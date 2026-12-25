// Nissan Note (E12, 2012 to 2016), five doors, traced from side, top, front and rear blueprints: 4.100 m long, 1.695 m wide, 1.535 m high, 2.600 m between the axles.
import * as THREE from 'three';
import { smooth, frame, out, outline, cbox, plate, canvasTex, bar, at, sheet, crease, lerp, clamp, bell, lathe, soft, materials, workshop, ends } from './coachwork.js';

const AX = [-1.31, 1.29], WR = .313;
const PLAN = [[0, -2.13], [.2, -2.118], [.38, -2.075], [.54, -1.995], [.665, -1.885], [.755, -1.76], [.815, -1.61], [.843, -1.43], [.848, -1.1], [.844, -.8], [.844, 0], [.843, .7], [.844, .95], [.847, 1.15], [.845, 1.4], [.826, 1.58], [.77, 1.72], [.66, 1.83], [.5, 1.9], [.25, 1.945], [0, 1.96]];
const hc = smooth([[-2.14, .66], [-2.08, .755], [-2.0, .835], [-1.9, .885], [-1.7, .955], [-1.5, 1.022], [-1.35, 1.045], [-1.15, 1.06], [-1.0, 1.05], [-.6, 1.01], [0, 1.045], [1, 1.09], [1.5, 1.09], [1.75, 1.07], [1.88, 1.03], [1.97, .95]]);
const drop = smooth([[-2.14, .02], [-1.9, .075], [-1.6, .115], [-1.3, .11], [-1, .09], [-.6, .01], [0, 0], [1.97, 0]]);
const H = (x, z) => { const q = clamp((Math.abs(x) - .1) / .68, 0, 1.1); return hc(z) - drop(z) * q * q + (z < -1.1 ? .01 * bell(Math.abs(x), lerp(.4, .22, clamp((-1.4 - z) / .5, 0, 1)), .05) * clamp((z + 2.0) / .2, 0, 1) : 0); };
// the hollow that sweeps along the doors, between two lines that meet above the front wheel
const hiL = smooth([[-.78, .655], [-.5, .74], [0, .86], [.5, .925], [1.0, .975], [1.6, 1.0]]), loL = smooth([[-.78, .65], [-.5, .55], [-.15, .455], [.3, .475], [.95, .535], [1.6, .56]]);
const sweep = (y, z) => { const e = clamp((z + .78) / .25, 0, 1) * clamp((1.5 - z) / .45, 0, 1), u = t => t * t * (3 - 2 * t), a = u(clamp((hiL(z) + .02 - y) / .1, 0, 1)), b = u(clamp((y - loL(z)) / .16, 0, 1)); return .02 * u(e) * a * b; };

export function makeNote() {
  const M = materials(0xdfe3e4, { metalness: .25, roughness: .3 }), S = workshop(M, AX, WR), { add, sides, opening, recess, edge, decal, seam, curvePts, headlamp, grille } = S; M.reg = 'NDE 217';
  let shell = S.skin({ plan: PLAN, fan: [-1.5, 1.45], H, ns: 22, Rx: smooth([[-2.14, .1], [-1.9, .16], [-1.4, .14], [-1, .09], [-.5, .07], [1.2, .08], [1.7, .1], [1.96, .05]]), Ry: smooth([[-2.14, .1], [-1.9, .15], [-1.4, .13], [-1, .1], [-.5, .07], [1.2, .08], [1.7, .07], [1.96, .05]]),
    low: smooth([[-2.13, .2], [-1.6, .2], [.9, .2], [1.6, .25], [1.97, .29]]), tuck: (y, z) => { const k = clamp((.42 - y) / .22, 0, 1), up = clamp((y - .68) / .38, 0, 1); return k * k * .055 + up * up * (z > 1.6 ? .07 : z > -1.35 ? .03 : .01) + .03 * clamp((z - 1.72) / .1, 0, 1) * clamp((y - .62) / .05, 0, 1) + sweep(y, z); }, hole: (x, z) => x < .72 && z > -1.08 && z < 1.76 });
  const { fz, rz, F3, R3 } = ends(PLAN); shell = S.arches(shell, .38, .84);

  // front: grille with a chrome V and the round badge, wide lower intake, fog lamps, long lamps that sweep into the wings
  { const F = frame([0, .67, -2.1], [0, .3, -1]); shell = grille(shell, F, outline(F, soft(F3([[-.43, .742], [-.44, .7], [-.21, .612], [.21, .612], [.44, .7], [.43, .742], [.2, .735], [-.2, .735]]), 1, .15)), { bars: 4, depth: .05, frameM: M.trim }); add(bar([[-.45, .722], [-.33, .665], [-.215, .622], [-.12, .612], [0, .61], [.12, .612], [.215, .622], [.33, .665], [.45, .722]].map(([x, y]) => [x, y, fz(x) + .018 - .03 * (y - .6)]), .026, .022), M.chrome); }
  { const F = frame([0, .37, -2.13], [0, 0, -1]); shell = grille(shell, F, outline(F, soft(F3([[-.3, .44], [-.37, .4], [-.45, .335], [-.43, .3], [.43, .3], [.45, .335], [.37, .4], [.3, .44]]), 1, .2)), { bars: 3, frameM: M.trim }); }
  sides(s => {
    { const F = frame([s * .605, .385, fz(.605)], [s * .5, 0, -1]), ci = r => Array.from({ length: 24 }, (_, i) => [Math.cos(i / 12 * Math.PI) * r, Math.sin(i / 12 * Math.PI) * r]), o = opening(shell, F, ci(.062), .015); shell = o.g; recess(F, o.loop, .03, M.trim, -.006); edge(F, o.loop, M.trim, .006, .003); const l = q => lathe(q, 24).rotateX(Math.PI / 2), d = o.d(0, 0); S.put(F, l([[.042, 0], [.03, -.014], [0, -.02]]), M.refl, 0, 0, d - .008); S.put(F, l([[.044, 0], [.03, .006], [0, .009]]), M.lens, 0, 0, d - .006); }
    const C = [[.375, .765, -2.04], [.47, .84, -1.95], [.6, .893, -1.79], [.71, .925, -1.58], [.745, .92, -1.5], [.768, .86, -1.6], [.75, .785, -1.71], [.62, .725, -1.9], [.5, .69, -2.0], [.455, .73, -2.03]].map(([x, y, z]) => [s * x, y, z]), G = frame([s * .6, .8, -1.86], [s * .5, .4, -.85]), on = P => outline(G, P)[0];
    shell = headlamp(shell, G, soft(outline(G, C), 1, .2), [[...on([[s * .67, .85, -1.735]]), .054, 1], [...on([[s * .54, .805, -1.92]]), .042, 0]], M.refl, .06, (F, fl) => S.put(F, plate(soft([[-.03, -.018], [.03, -.018], [.03, .018], [-.03, .018]]), .006, .003), M.amber, ...on([[s * .735, .885, -1.6]]), fl + .004));
    { const F = frame([s * .845, .79, -.985], [s, 0, 0]), o = opening(shell, F, Array.from({ length: 18 }, (_, i) => [Math.cos(i / 9 * Math.PI) * .038, Math.sin(i / 9 * Math.PI) * .016]), .02); shell = o.g; add(o.piece, M.amber); edge(F, o.loop, M.trim, .003, .002); }
  });

  // cabin
  const bw = smooth([[-1.4, .735], [-1.1, .77], [-.8, .798], [-.3, .81], [.4, .807], [1.0, .787], [1.4, .757], [1.6, .72], [1.75, .67], [1.88, .59]]), yb = smooth([[-1.4, .93], [-1.0, .955], [0, 1.02], [1, 1.07], [1.5, 1.075], [1.88, 1.02]]);
  const yr = smooth([[-1.4, .97], [-1.2, 1.05], [-1.0, 1.165], [-.8, 1.268], [-.6, 1.362], [-.4, 1.447], [-.2, 1.5], [0, 1.523], [.3, 1.535], [.6, 1.531], [1.0, 1.512], [1.3, 1.488], [1.53, 1.462], [1.6, 1.4], [1.7, 1.265], [1.8, 1.125], [1.86, 1.03], [1.92, .9]]);
  const C = S.house({ bw, yb, yr, tw: smooth([[-1.4, .61], [-.4, .61], [.2, .605], [1.2, .57], [1.9, .53]]), top: 1.535, cr: .028, r: .085, bow: z => lerp(-.1, .075, clamp((z + .4) / 1.6, 0, 1)), z: [-1.22, 1.88], fine: 1.4 }); let roof = C.g;
  const top = P => [...P, ...P.filter(p => p[0]).reverse().map(([x, z]) => [-x, z])].map(([x, z]) => [x, C.Y(x, z), z]);
  { const F = frame([0, 1.25, -.75], [0, .87, -.5]), o = opening(roof, F, outline(F, soft(top([[0, -1.15], [.36, -1.13], [.655, -1.04], [.675, -1.0], [.61, -.7], [.55, -.4], [.5, -.35], [.25, -.385], [0, -.395]]), 1, .2)), .04, .3); roof = o.g; add(o.piece, M.glass, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .014, .003); }
  { const F = frame([0, 1.25, 1.71], [0, .6, 1]), B = (x, y) => { let z = 1.5; while (C.Y(x, z) > y && z < 1.88) z += .004; return [x, y, z]; }, P = [[0, 1.1], [.49, 1.1], [.525, 1.12], [.575, 1.22], [.525, 1.36], [.48, 1.395], [0, 1.41]], o = opening(roof, F, outline(F, soft([...P, ...P.filter(p => p[0]).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => B(x, y)), 1, .2)), .04, .25); roof = o.g; add(o.piece, M.tint, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .014, .003); add(bar([[-.08, 1.06, 1.865], [.02, 1.12, 1.822], [.34, 1.125, 1.812]], .014, .016), M.trim); }
  sides(s => {
    const F = frame([s * .72, 1.22, .2], [s, .32, 0]);
    for (const [P, m] of [[[[-1.03, .985], [-.92, 1.075], [-.76, 1.165], [-.725, 1.165], [-.75, 1.03], [-.79, 1.0], [-.88, .985]], M.glass], [[[-.69, 1.02], [-.675, 1.2], [-.64, 1.245], [-.45, 1.335], [-.25, 1.4], [0, 1.436], [.215, 1.444], [.155, 1.05], [-.4, 1.02]], M.glass], [[[.34, 1.065], [.355, 1.447], [.7, 1.437], [.915, 1.415], [.96, 1.3], [.95, 1.09]], M.glass], [[[1.0, 1.4], [1.2, 1.38], [1.4, 1.335], [1.45, 1.305], [1.43, 1.275], [1.3, 1.185], [1.18, 1.115], [1.09, 1.095]], M.tint]]) { const o = opening(roof, F, outline(F, soft(P.map(([z, y]) => [s * C.W(z, y), y, z]), 1, .18)), .03, .2); roof = o.g; add(o.piece, m, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .012, .003); }
    add(bar([[.29, 1.475], [.26, 1.25], [.245, 1.05]].map(([z, y]) => [s * (C.W(z, y) + .001), y, z]), .075, .006, [s, 0, 0]), M.trim);
    seam(roof, frame([s * .56, 1.5, .4], [s * .15, 1, 0]), curvePts([[s * .59, 1.4, -.45], [s * .57, 1.5, 0], [s * .555, 1.51, .5], [s * .54, 1.49, 1.0], [s * .52, 1.46, 1.42]]), .004);
    // tall rear lamps: one half in the cabin, one in the body
    const G = frame([s * .7, 1.0, 1.66], [s * .9, .1, 1]), L = P => outline(G, soft(P.map(([x, y, z]) => [s * x, y, z]), 1, .16)); { const o = opening(roof, G, L([[.655, 1.225, 1.6], [.735, 1.1, 1.52], [.755, 1.04, 1.52], [.6, 1.04, 1.8], [.6, 1.085, 1.77]]), .02, .16); roof = o.g; add(o.piece, M.tail); edge(G, o.loop, M.black, .004, .003); }
    { const o = opening(shell, G, L([[.6, 1.12, 1.78], [.765, 1.12, 1.56], [.8, 1.06, 1.47], [.828, 1.01, 1.42], [.82, .95, 1.5], [.79, .83, 1.65], [.655, .815, 1.79], [.6, .95, 1.8]]), .02, .2); shell = o.g; const q = S.opening(o.piece, G, L([[.5, .95, 1.9], [.9, .95, 1.4], [.9, .885, 1.4], [.5, .885, 1.9]]), .05, .3); add(q.g, M.tail); add(q.piece, M.clear); add(cbox(.13, .09, .1, .03), M.tail, s * .68, 1.055, 1.63, 0, s * .6); edge(G, o.loop, M.black, .004, .003); }
    add(bar([[s * .06, 1.075, -1.2], [s * .33, 1.085, -1.17], [s * .56, 1.085, -1.085]], .014, .016), M.trim);
  });
  add(cbox(.34, .03, .012, .004), M.tail, 0, 1.418, 1.612, -.6); add(cbox(1.06, .02, .14, .008), M.paint, 0, 1.452, 1.565, .28); add(new THREE.CylinderGeometry(.004, .006, .36, 6), M.trim, 0, 1.66, 1.3, .5); add(roof, M.paint);

  // doors, handles, rubbing strips, filler flap, tailgate
  const FT = frame([0, .9, 0], [0, 1, .0001]), band = (x, P) => P.map(([z, y]) => [x, y, z]);
  sides(s => {
    const X = s * .844, F = frame([X, .7, .1], [s, 0, 0]);
    seam(shell, F, band(X, [[-.86, .97], [-.9, .82], [-.905, .6], [-.89, .42], [-.86, .345], [-.8, .32], [.8, .32], [.87, .345], [.93, .47], [1.0, .61], [1.12, .72], [1.165, .85], [1.165, .98], [1.12, 1.08]])); seam(shell, F, band(X, [[.245, 1.05], [.225, .85], [.222, .5], [.24, .32]]));
    for (const [z, y] of [[.03, .925], [.97, .975]]) { const G = frame([X, y, z], [s, 0, 0]), o = opening(shell, G, soft([[-.085, -.03], [.085, -.03], [.085, .036], [-.085, .036]], 2, .22), .02); shell = o.g; recess(G, o.loop, .02, M.black, -.005); add(bar(Array.from({ length: 9 }, (_, k) => { const a = (k / 4 - 1) * .088; return out(G, [a, .004, o.d(a * .9, .004) + .001 + .008 * (1 - (k / 4 - 1) ** 4)]); }), .026, .012), M.paint); }
    if (s < 0) seam(shell, frame([X, .81, 1.47], [s, 0, 0]), curvePts(Array.from({ length: 17 }, (_, i) => [X, .8 + Math.sin(i / 8 * Math.PI) * .08, 1.46 + Math.cos(i / 8 * Math.PI) * .08]), 48), .003);
    seam(shell, F, band(X, [[-1.68, .775], [-1.5, .68]]), .003); seam(shell, F, band(X, [[1.5, .63], [1.66, .81]]), .003);
    seam(shell, FT, curvePts([[s * .72, .95, -1.14], [s * .7, .95, -1.35], [s * .66, .9, -1.55], [s * .5, .9, -1.86], [s * .37, .8, -2.0]]), .0036);
    add(crease(sheet([-.88, -.84, .86, .9].map((z, i) => [[.79, .27], [.832, .25], [.842, .21], [.825, .185], [.72, .18]].map(([x, y]) => [s * (i % 3 ? x : x - .02), y, z]))), 24), M.paint);
  });
  { const G = frame([0, .8, 1.95], [0, 0, 1]); seam(shell, G, R3([[-.59, 1.03], [-.585, .92], [-.55, .78], [-.5, .685], [-.44, .648], [-.3, .64], [0, .638], [.3, .64], [.44, .648], [.5, .685], [.55, .78], [.585, .92], [.59, 1.03]]), .004);
    const o = opening(shell, G, outline(G, soft(R3([[-.35, .7], [.35, .7], [.35, .915], [-.35, .915]]), 2, .22)), .03, .2); shell = o.g; recess(G, o.loop, .022, M.paint, -.01); add(cbox(.56, .032, .03, .01), M.chrome, 0, .908, 1.925);
    seam(shell, frame([0, .57, -2.13], [0, 0, -1]), F3([-.4, -.2, 0, .2, .4].map(x => [x, .775 - .1 * Math.abs(x) ** 3])), .003); }
  add(shell, M.paint); add(cbox(1.2, .04, 3.1), M.black, 0, .22, 0); add(cbox(1.2, .1, .2, .03), M.trim, 0, .3, 1.72); { const l = q => lathe(q, 22).rotateX(Math.PI / 2); add(l([[.02, -.2], [.024, 0], [.024, .03], [.02, .03], [.018, 0]]), M.steel, .4, .27, 1.9); }
  S.mirrorsAt(.915, 1.08, -.6, .098, .072);

  // round badge with the name across it, front and back
  const mark = canvasTex(200, 160, (c, w, h) => { c.strokeStyle = '#eef1f3'; c.lineWidth = 13; c.beginPath(); c.ellipse(100, 80, 62, 60, 0, 0, 7); c.stroke(); c.fillStyle = '#eef1f3'; c.fillRect(8, 60, 184, 40); c.fillStyle = '#15171a'; c.font = '900 33px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('NISSAN', 100, 82, 172); });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(.15, .12), new THREE.MeshStandardMaterial({ map: mark, transparent: true, metalness: .5, roughness: .25 })); m.position.set(0, .675, -2.142); m.rotation.y = Math.PI; S.body.add(m); add(new THREE.CylinderGeometry(.05, .05, .06, 28).rotateX(Math.PI / 2), M.trim, 0, .675, -2.105); decal(shell, frame([0, .975, 1.9], [0, .1, 1]), .125, .1, mark); }
  decal(shell, frame([.45, .97, 1.88], [0, .1, 1]), .13, .034, canvasTex(400, 104, (c, w, h) => { c.fillStyle = '#5c6165'; c.font = '900 96px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('NOTE', w / 2, h * .54, w - 20); }));
  S.plates(.5, -2.15, .8, 1.915);

  S.wheelSet([1.48, 1.485], .195, [.1, .1], (r, h) => Array.from({ length: 7 }, (_, i) => [plate([[-.028, .035], [.028, .035], [.024, r * .5], [.05, r * .97], [-.05, r * .97], [-.024, r * .5]], .022, .007), new THREE.Matrix4().makeRotationX(i / 7 * 6.2832).multiply(at(h * .74, 0, 0, 0, Math.PI / 2, 0)).multiply(at(0, 0, 0, .04, 0, 0))]));
  const c = S.cabin({ D: .36, hip: .6, seatZ: .1, dashZ: -.6, dashY: .985, floor: .3, wheel: [.965, -.31], back: 1.36, belt: .99, wide: .735, front: -.78, tunnel: .5, gear: -.2, dz: -.18, sixty: 200, red: 6400, max: 8 }); S.bench(.6, .84);
  S.inside(cbox(1.02, .02, 1.5), M.liner, 0, 1.468, .55); S.inside(cbox(1.3, .02, .4), M.trim, 0, 1.04, 1.42);
  return S.finish(c, { eye: [.36, 1.265, -.02], L: 2.6, seat: { hip: [.65, .13], pedal: [.4, -.6] } });
}

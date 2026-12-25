// Mitsubishi Lancer Evolution VI Tommi Mäkinen Edition (CP9A, 2000), traced from side, top, front and rear blueprints: 4.350 m long, 1.770 m wide, 1.415 m high, 2.510 m between the axles.
import * as THREE from 'three';
import { smooth, frame, out, outline, cbox, plate, canvasTex, bar, at, sheet, crease, lerp, clamp, bell, lathe, soft, materials, workshop, ends } from './coachwork.js';

const AX = [-1.255, 1.255], WR = .317;
const PLAN = [[0, -2.075], [.2, -2.071], [.4, -2.055], [.56, -2.022], [.67, -1.975], [.745, -1.905], [.795, -1.81], [.835, -1.71], [.866, -1.6], [.885, -1.45], [.885, -1.05], [.873, -.89], [.859, -.78], [.857, .3], [.861, .74], [.876, .88], [.885, 1.05], [.885, 1.45], [.87, 1.62], [.835, 1.82], [.79, 1.98], [.735, 2.065], [.62, 2.11], [.4, 2.14], [0, 2.155]];
const hc = smooth([[-2.14, .69], [-2.06, .725], [-1.95, .775], [-1.86, .81], [-1.6, .852], [-1.3, .892], [-1.05, .915], [-.8, .905], [-.4, .912], [0, .93], [.6, .955], [1.1, .982], [1.5, 1.01], [1.8, 1.02], [2.05, 1.01], [2.22, .995]]);
const drop = smooth([[-2.14, .02], [-1.9, .05], [-1.6, .07], [-1.2, .06], [-.9, .035], [-.6, .01], [0, 0], [1.4, .01], [1.8, .035], [2.22, .04]]);
const H = (x, z) => { const a = Math.abs(x), q = clamp((a - .15) / .62, 0, 1.1); return hc(z) - drop(z) * q * q + (z < -1 ? .016 * clamp((lerp(.56, .33, clamp((-1 - z) / 1, 0, 1)) - a) / .05, 0, 1) * clamp((z + 2.1) / .15, 0, 1) * clamp((-1 - z) / .15, 0, 1) : 0); };

export function makeEvo() {
  const M = materials(0xb3121a, { metalness: .15, roughness: .3 }), S = workshop(M, AX, WR), { add, sides, opening, recess, edge, decal, seam, curvePts, headlamp, grille } = S; M.reg = 'TME 006'; M.seat.color.set(0x9a161c); M.white = new THREE.MeshStandardMaterial({ color: 0xe9ebec, roughness: .4, metalness: .1, side: THREE.DoubleSide }); M.stripe = new THREE.MeshStandardMaterial({ color: 0xd4d8da, roughness: .4, metalness: .3, side: THREE.DoubleSide });
  const flare = (y, z) => { let f = 0; for (const a of AX) f = Math.max(f, bell(Math.hypot(z - a, Math.max(0, y - WR)), .43, .06)); return f; };
  let shell = S.skin({ plan: PLAN, fan: [-1.5, 1.6], H, ns: 22, Rx: smooth([[-2.08, .05], [-1.9, .09], [-1.4, .11], [-1, .08], [-.5, .06], [1.2, .08], [1.7, .08], [2.22, .035]]), Ry: smooth([[-2.08, .03], [-1.9, .06], [-1.4, .075], [-1, .06], [-.5, .05], [1.2, .06], [1.7, .06], [2.22, .035]]),
    low: smooth([[-2.13, .195], [-1.6, .195], [.9, .2], [1.6, .24], [2.0, .3], [2.22, .33]]), tuck: (y, z) => { const fr = clamp((-z - 1.62) / .2, 0, 1), re = clamp((z - 1.95) / .12, 0, 1), up = clamp((y - .7) / .14, 0, 1), side = 1 - Math.max(fr, re); return -fr * .055 * (1 - clamp((y - .535) / .025, 0, 1)) - re * .06 * (1 - clamp((y - .625) / .025, 0, 1)) + side * (.04 * up + .012 * clamp((.46 - y) / .1, 0, 1)) - .012 * flare(y, z) * side - .02 * bell(y, .215, .03) * (z < -1.6 ? 1 : 0) + .02 * bell(y, .29, .02) * fr; }, hole: (x, z) => x < .665 && z > -.8 && z < 1.62 });
  const { fz, rz, F3, R3 } = ends(PLAN); shell = S.arches(shell, .362, .882);

  // front: mesh grille with the three diamonds, wide lower mouth with the intercooler behind it, side ducts, lamps with a separate indicator
  { const F = frame([0, .61, -2.08], [0, .1, -1]); shell = grille(shell, F, outline(F, soft(F3([[-.285, .655], [-.255, .575], [-.225, .56], [.225, .56], [.255, .575], [.285, .655]]), 1, .15)), { bars: 4, depth: .05, frameM: M.trim }); }
  { const F = frame([0, .39, -2.13], [0, 0, -1]); shell = grille(shell, F, outline(F, soft(F3([[-.52, .488], [-.555, .465], [-.52, .305], [-.48, .285], [.48, .285], [.52, .305], [.555, .465], [.52, .488]]), 1, .2)), { bars: 0, depth: .1, frameM: M.trim }); add(cbox(.84, .15, .03, .004), M.silver, 0, .385, -2.03); for (let i = 0; i < 9; i++) add(cbox(.84, .004, .012), M.trim, 0, .32 + i * .0165, -2.048); for (const s of [-1, 1]) add(cbox(.045, .19, .06, .01), M.paint, s * .39, .386, fz(.39) - .012); }
  sides(s => {
    { const F = frame([s * .69, .4, fz(.69)], [s * .7, 0, -1]); shell = grille(shell, F, outline(F, soft(F3([[.615, .475], [.755, .48], [.785, .43], [.755, .33], [.615, .31]], s), 1, .2)), { bars: 2, depth: .05, frameM: M.trim }); }
    { const F = frame([s * .6, .24, fz(.6)], [s * .4, 0, -1]), o = opening(shell, F, outline(F, soft(F3([[.49, .225], [.7, .225], [.7, .262], [.47, .262]], s), 1, .2)), .02, .12); shell = o.g; add(o.piece, M.amber); edge(F, o.loop, M.trim, .005, .003); }
    const C = [[.335, .572, -2.09], [.36, .662, -2.06], [.52, .672, -2.03], [.68, .672, -1.95], [.775, .664, -1.8], [.822, .652, -1.68], [.828, .605, -1.68], [.8, .585, -1.77], [.7, .575, -1.95], [.52, .57, -2.05]].map(([x, y, z]) => [s * x, y, z]), G = frame([s * .6, .62, -1.98], [s * .5, .1, -1]), on = P => outline(G, P)[0];
    shell = headlamp(shell, G, soft(outline(G, C), 1, .18), [[...on([[s * .47, .62, -2.045]]), .042, 1], [...on([[s * .615, .622, -1.99]]), .038, 0]], M.refl, .055, (F, fl) => S.put(F, plate(soft([[-.05, -.032], [.05, -.03], [.05, .034], [-.05, .036]]), .01, .003), M.amber, ...on([[s * .745, .626, -1.84]]), fl + .008));
    { const F = frame([s * .862, .705, -.9], [s, 0, 0]), o = opening(shell, F, Array.from({ length: 18 }, (_, i) => [Math.cos(i / 9 * Math.PI) * .042, Math.sin(i / 9 * Math.PI) * .017]), .02); shell = o.g; add(o.piece, M.amber); edge(F, o.loop, M.trim, .003, .002); }
    // bonnet outlet, one half on each side of the rib
    { const F = frame([s * .17, .85, -1.67], [0, 1, .12]), o = opening(shell, F, outline(F, soft([[.045, -1.81], [.16, -1.81], [.27, -1.73], [.31, -1.55], [.045, -1.55]].map(([x, z]) => [s * x, H(x, z), z]), 1, .14)), .02, .12); shell = o.g; recess(F, o.loop, .035, M.black, -.003); edge(F, o.loop, M.trim, .006, .003); for (let i = 1; i < 6; i++) { const z = lerp(-1.81, -1.55, i / 6), x1 = lerp(.2, .3, i / 6); add(bar([[s * .05, H(.05, z) - .014, z], [s * x1, H(x1, z) - .014, z]], .006, .012), M.mesh); } }
  });
  { const F = frame([-.55, .85, -1.48], [0, 1, .12]), o = opening(shell, F, outline(F, soft([[-.5, -1.62], [-.5, -1.37], [-.63, -1.38], [-.64, -1.42], [-.52, -1.6]].map(([x, z]) => [x, H(x, z), z]), 1, .16)), .02, .12); shell = o.g; recess(F, o.loop, .03, M.black, -.004); edge(F, o.loop, M.trim, .003, .002); }

  // cabin
  const bw = smooth([[-1.05, .7], [-.85, .738], [-.5, .768], [0, .778], [.6, .774], [1.1, .755], [1.4, .725], [1.6, .69], [1.85, .63]]), yb = smooth([[-1.05, .885], [-.6, .9], [0, .925], [1, .97], [1.4, .99], [1.85, .985]]);
  const yr = smooth([[-1.05, .9], [-.93, .955], [-.7, 1.08], [-.5, 1.187], [-.3, 1.29], [-.2, 1.335], [-.05, 1.378], [.2, 1.407], [.5, 1.415], [.8, 1.405], [1.0, 1.383], [1.15, 1.34], [1.3, 1.275], [1.5, 1.175], [1.65, 1.09], [1.74, 1.035], [1.84, .975]]);
  const C = S.house({ bw, yb, yr, tw: smooth([[-1.05, .585], [-.3, .565], [.3, .555], [1.0, .55], [1.8, .56]]), top: 1.415, cr: .026, r: .07, bow: z => lerp(-.1, .06, clamp((z + .4) / 1.6, 0, 1)), z: [-.98, 1.83], fine: 1.02 }); let roof = C.g;
  const top = P => [...P, ...P.filter(p => p[0]).reverse().map(([x, z]) => [-x, z])].map(([x, z]) => [x, C.Y(x, z), z]);
  { const F = frame([0, 1.13, -.57], [0, .87, -.5]), o = opening(roof, F, outline(F, soft(top([[0, -.92], [.36, -.895], [.625, -.805], [.645, -.765], [.58, -.48], [.525, -.23], [.48, -.195], [.25, -.235], [0, -.25]]), 1, .2)), .04, .3); roof = o.g; add(o.piece, M.glass, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .014, .003); }
  { const F = frame([0, 1.21, 1.42], [0, .9, .45]), o = opening(roof, F, outline(F, soft(top([[0, 1.175], [.28, 1.165], [.455, 1.135], [.49, 1.165], [.54, 1.38], [.575, 1.56], [.555, 1.605], [.3, 1.655], [0, 1.67]]), 1, .2)), .04, .3); roof = o.g; add(o.piece, M.tint, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .014, .003); }
  sides(s => {
    const F = frame([s * .68, 1.12, .2], [s, .42, 0]);
    for (const [P, m] of [[[[-.7, .92], [-.5, 1.055], [-.28, 1.185], [-.13, 1.26], [.08, 1.302], [.305, 1.316], [.225, .94], [-.3, .925]], M.glass], [[[.37, .95], [.4, 1.317], [.68, 1.315], [.84, 1.293], [.945, 1.24], [.915, .975]], M.glass], [[[.965, 1.225], [1.08, 1.15], [1.16, 1.075], [1.195, .99], [.94, .977]], M.tint]]) { const o = opening(roof, F, outline(F, soft(P.map(([z, y]) => [s * C.W(z, y), y, z]), 1, .13)), .03, .2); roof = o.g; add(o.piece, m, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .012, .003); }
    add(bar([[.352, 1.33], [.315, 1.15], [.295, .935]].map(([z, y]) => [s * (C.W(z, y) + .001), y, z]), .09, .006, [s, 0, 0]), M.trim);
    seam(roof, frame([s * .53, 1.38, .4], [s * .15, 1, 0]), curvePts([[s * .54, 1.3, -.25], [s * .525, 1.39, .1], [s * .515, 1.4, .5], [s * .51, 1.38, .9], [s * .5, 1.34, 1.1]]), .004);
    add(bar([[s * .05, .935, -.985], [s * .33, .94, -.955], [s * .56, .935, -.87]], .014, .016), M.trim);
  });
  add(roof, M.paint);

  // doors, handles, rubbing strips, rally stripes, skirts
  const FT = frame([0, .9, 0], [0, 1, .0001]), band = (x, P) => P.map(([z, y]) => [x, y, z]);
  sides(s => {
    const X = s * .858, F = frame([X, .6, .1], [s, 0, 0]);
    const line = (d, w, m) => { const base = [[-1.5, .7], [-1.2, .752], [-.8, .772], [-.3, .785], [.4, .807], [1.1, .832], [1.7, .85], [1.98, .855]].map(([z, y]) => [X, y + d * clamp((z + 1.62) / .5, 0, 1), z]); seam(shell, F, curvePts(base, 60), w, m); }; line(0, .021, M.black); line(.03, .0045, M.stripe); line(-.03, .0045, M.stripe);
    seam(shell, F, band(X, [[-.8, .9], [-.822, .78], [-.82, .55], [-.8, .3], [.76, .3], [.8, .4], [.88, .56], [1.02, .67], [1.17, .72], [1.235, .82], [1.235, .97]])); seam(shell, F, band(X, [[.3, .93], [.28, .75], [.272, .5], [.29, .3]]));
    for (const [z, y] of [[.1, .775], [1.03, .815]]) { const G = frame([X, y, z], [s, 0, 0]), o = opening(shell, G, soft([[-.085, -.034], [.085, -.034], [.085, .036], [-.085, .036]], 2, .2), .02); shell = o.g; recess(G, o.loop, .02, M.black, -.004); add(bar(Array.from({ length: 9 }, (_, k) => { const a = (k / 4 - 1) * .07; return out(G, [a, .01, o.d(a, .01) + .002]); }), .034, .01), M.paint); }
    { const pts = Array.from({ length: 15 }, (_, k) => { const z = lerp(-.77, .76, k / 14); return [s * .861, .585, z]; }); add(bar(pts, .035, .014, [s, 0, 0]), M.paint); }
    add(crease(sheet([-.87, -.82, .8, .86].map((z, i) => [[.8, .285], [.862, .27], [.878, .22], [.86, .185], [.72, .18]].map(([x, y]) => [s * (i % 3 ? x : x - .02), y, z]))), 24), M.paint);
    seam(shell, FT, curvePts([[s * .7, .9, -.93], [s * .73, .9, -1.2], [s * .75, .85, -1.6], [s * .74, .8, -1.9]]), .0036); seam(shell, F, band(X, [[-1.72, .565], [-1.6, .565]]), .003); seam(shell, F, band(X, [[1.6, .64], [2.02, .645]]), .003);
    seam(shell, FT, curvePts([[s * .64, 1, 1.72], [s * .655, 1, 1.9], [s * .62, 1, 2.08]]), .0036);
    if (s > 0) seam(shell, frame([X, .8, 1.55], [s, 0, 0]), curvePts([[-.075, -.06], [-.075, .055], [.075, .06], [.075, -.055], [-.075, -.06]].map(([a, b]) => [X, .72 + b, 1.66 + a]), 40), .003);
    // rear lamps
    const G = frame([s * .64, .86, 2.1], [s * .5, .1, 1]); { const o = opening(shell, G, outline(G, soft([[.42, .752, 2.13], [.49, .865, 2.12], [.565, .965, 2.1], [.63, .962, 2.08], [.715, .9, 2.03], [.77, .8, 1.98], [.775, .752, 1.98], [.62, .75, 2.1]].map(([x, y, z]) => [s * x, y, z]), 1, .13)), .02, .2); shell = o.g; const c = outline(G, [[.45, .875, 2.12], [.8, .875, 1.98], [.8, .925, 1.98], [.45, .925, 2.12]].map(([x, y, z]) => [s * x, y, z])), q = S.opening(o.piece, G, c, .05, .3); add(q.g, M.tail); add(q.piece, M.clear); edge(G, o.loop, M.black, .005, .003); }
    // wing: end plate and the feet on the boot
    { const P = [[1.74, 1.0], [1.93, 1.275], [2.125, 1.285], [2.125, 1.05], [2.06, .985]], g = new THREE.ExtrudeGeometry(new THREE.Shape(P.map(p => new THREE.Vector2(...p))), { depth: .026, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2 }); g.deleteAttribute('uv'); g.rotateY(-Math.PI / 2); add(g, M.paint, s * .6 + .013, 0, 0); }
  });
  { const wing = (y, z0, z1, a) => { const q = [-.59, -.3, 0, .3, .59].map(x => [[z0, .0], [lerp(z0, z1, .3), .024], [z1, .018], [z1, .002], [lerp(z0, z1, .4), -.014], [z0, .0]].map(([z, h]) => [x, y + h + (z - z0) * a, z])); add(crease(sheet(q), 30), M.paint); }; wing(1.215, 1.92, 2.15, .2); wing(1.09, 2.0, 2.18, .28); add(cbox(.34, .02, .02, .004), M.tail, 0, 1.27, 2.15); }

  // boot, bumper, exhaust
  { const G = frame([0, .8, 2.2], [0, 0, 1]); seam(shell, G, R3([[-.48, .75], [-.4, .66], [-.38, .652], [.38, .652], [.4, .66], [.48, .75]]), .004); seam(shell, G, R3([-.75, -.5, -.42].map(x => [x, .648])), .003); seam(shell, G, R3([.42, .5, .75].map(x => [x, .648])), .003); seam(shell, FT, curvePts([[-.62, 1, 1.715], [-.3, 1, 1.755], [0, 1, 1.765], [.3, 1, 1.755], [.62, 1, 1.715]]), .004);
    add(cbox(1.15, .12, .2, .03), M.trim, 0, .33, 2.02); const l = q => lathe(q, 30).rotateX(Math.PI / 2); add(l([[.05, -.3], [.054, 0], [.058, .075], [.05, .078], [.045, .02], [.043, -.06], [0, -.065]]), M.steel, -.47, .315, 2.16);
    seam(shell, frame([0, .57, -2.13], [0, 0, -1]), F3([-.78, -.6, -.3, 0, .3, .6, .78].map(x => [x, .545])), .003); seam(shell, FT, curvePts([[-.3, .8, -2.06], [-.33, .8, -1.95], [-.42, .8, -1.6], [-.55, .9, -1.05]]), .003); seam(shell, FT, curvePts([[.3, .8, -2.06], [.33, .8, -1.95], [.42, .8, -1.6], [.55, .9, -1.05]]), .003); }
  add(shell, M.paint); add(cbox(1.3, .05, 3.5), M.black, 0, .22, 0);
  S.mirrorsAt(.89, .985, -.56, .092, .062);

  // three diamonds front and back, names on the boot
  const mark = canvasTex(160, 140, (c, w, h) => { c.fillStyle = '#eef1f3'; for (const a of [-90, 30, 150]) { const t = a * Math.PI / 180, r = 34, q = (d, o) => [80 + Math.cos(t + o) * d, 82 + Math.sin(t + o) * d]; c.beginPath(); c.moveTo(80, 82); c.lineTo(...q(r, -.52)); c.lineTo(...q(r * 1.75, 0)); c.lineTo(...q(r, .52)); c.closePath(); c.fill(); } });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(.1, .088), new THREE.MeshStandardMaterial({ map: mark, transparent: true, metalness: .6, roughness: .25 })); m.position.set(0, .612, -2.098); m.rotation.y = Math.PI; S.body.add(m); }
  decal(shell, frame([0, .945, 2.12], [0, 0, 1]), .085, .074, mark);
  const word = (t, w, col, font = 'italic 900') => canvasTex(w, 104, (c, W, h) => { c.fillStyle = col; c.font = font + ' 88px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, W / 2, h * .54, W - 20); });
  decal(shell, frame([.31, .7, 2.14], [0, 0, 1]), .22, .034, word('EVOLUTION VI', 680, '#eef1f3')); decal(shell, frame([-.29, .7, 2.14], [0, 0, 1]), .16, .034, word('LANCER', 480, '#eef1f3')); decal(shell, frame([.31, .93, 2.13], [0, 0, 1]), .2, .03, word('TOMMI MÄKINEN EDITION', 900, '#d8dcdf', 'italic 700'));
  S.plates(.385, -2.142, .815, 2.165);

  S.wheelSet([1.51, 1.505], .222, [.112, .112], (r, h) => Array.from({ length: 12 }, (_, i) => [plate([[-.011, .04], [.011, .04], [.013, r * .97], [-.013, r * .97]], .024, .004), new THREE.Matrix4().makeRotationX(i / 12 * 6.2832).multiply(at(h * .72, 0, 0, 0, Math.PI / 2, 0)).multiply(at(0, 0, 0, .05, 0, 0))]), M.white); M.caliper.color.set(0xb4161c);
  const c = S.cabin({ D: .36, hip: .475, seatZ: .16, dashZ: -.47, dashY: .885, floor: .24, wheel: [.865, -.18], back: 1.36, belt: .89, wide: .715, front: -.66, tunnel: .42, gear: -.08, dz: -.06, sixty: 280, red: 7600, max: 9 }); S.bench(.47, .88);
  S.inside(cbox(1.0, .02, 1.2), M.liner, 0, 1.352, .5); S.inside(cbox(1.24, .02, .42), M.trim, 0, .965, 1.5);
  return S.finish(c, { eye: [.36, 1.13, .1], L: 2.51, seat: { hip: [.525, .2], pedal: [.34, -.48] }, pipe: [-.47, .315, 2.25] });
}

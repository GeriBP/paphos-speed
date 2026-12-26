// Volkswagen Golf R (eighth generation, 2021), five doors, traced from side, front and rear drawings of the Golf 8, with the parts of the R: 4.290 m long, 1.789 m wide, 1.458 m high, 2.628 m between the axles.
import * as THREE from 'three';
import { smooth, frame, out, outline, cbox, plate, canvasTex, bar, at, sheet, crease, lerp, clamp, bell, lathe, soft, materials, workshop, ends } from './coachwork.js';

const AX = [-1.314, 1.314], WR = .322;
const PLAN = [[0, -2.185], [.2, -2.178], [.4, -2.148], [.56, -2.09], [.68, -2.005], [.77, -1.89], [.832, -1.74], [.87, -1.57], [.887, -1.38], [.887, -1.15], [.876, -.9], [.87, -.6], [.87, 0], [.873, .6], [.883, .95], [.893, 1.2], [.893, 1.45], [.875, 1.65], [.83, 1.8], [.755, 1.905], [.64, 1.98], [.45, 2.024], [.2, 2.049], [0, 2.056]];
const hc = smooth([[-2.2, .625], [-2.14, .672], [-2.05, .738], [-1.92, .822], [-1.77, .888], [-1.6, .936], [-1.39, .97], [-1.12, .985], [-.85, .955], [-.5, .938], [0, .958], [1, .995], [1.5, 1.01], [1.8, 1.0], [1.95, .97], [2.1, .92]]);
const drop = smooth([[-2.2, .01], [-2.0, .06], [-1.8, .12], [-1.6, .13], [-1.3, .095], [-1, .06], [-.6, .012], [0, 0], [2.1, 0]]);
const H = (x, z) => { const a = Math.abs(x), q = clamp((a - .1) / .7, 0, 1.1); return hc(z) - drop(z) * q * q + (z < -1.0 ? .011 * bell(a, lerp(.52, .33, clamp((-1.05 - z) / 1.0, 0, 1)), .045) * clamp((z + 2.1) / .25, 0, 1) * clamp((-1.0 - z) / .15, 0, 1) : 0); };
const line = z => lerp(.805, .9, clamp((z + .85) / 2.6, 0, 1));             // the sharp line from the front wing to the rear lamp

export function makeGolfR() {
  const M = materials(0x0c3f9e, { metalness: .5, roughness: .27 }), S = workshop(M, AX, WR), { add, sides, opening, recess, edge, decal, seam, curvePts, headlamp, grille } = S, std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, ...o });
  M.reg = 'RKA 808'; M.gloss = std(0x08090b, { roughness: .12, metalness: .2 }); M.blue = std(0x1666e0, { roughness: .3, metalness: .4 }); M.seat2.color.set(0x25406e); M.smoke = std(0x3d060a, { roughness: .12, metalness: .1 }); M.matt = std(0xb7bbbf, { roughness: .42, metalness: .75 });
  let shell = S.skin({ plan: PLAN, fan: [-1.55, 1.6], H, ns: 26, deg: 50, Rx: smooth([[-2.2, .05], [-1.9, .1], [-1.4, .12], [-1, .09], [-.5, .06], [1.2, .07], [1.7, .09], [2.1, .05]]), Ry: smooth([[-2.2, .05], [-1.9, .1], [-1.4, .11], [-1, .08], [-.5, .06], [1.2, .07], [1.7, .07], [2.1, .05]]),
    low: smooth([[-2.2, .185], [-1.6, .185], [.9, .2], [1.6, .22], [2.1, .24]]), tuck: (y, z) => { const k = clamp((.4 - y) / .2, 0, 1), L = line(z), side = clamp((z + 1.05) / .2, 0, 1) * clamp((1.95 - z) / .15, 0, 1), re = clamp((z - 1.8) / .14, 0, 1);
      return k * k * .05 + side * (.008 * clamp((y - L) / .012, 0, 1) + .022 * clamp((y - L) / .13, 0, 1) + .011 * bell(y, L - .075, .05)) + re * (.018 * bell(y, .72, .06) - .046 * clamp((.63 - y) / .03, 0, 1) + .022 * bell(y, .48, .05)) - (z < -1.7 ? .012 * bell(y, .57, .05) : 0); }, hole: (x, z) => x < .73 && z > -1.0 && z < 1.88 });
  const { fz, rz, F3, R3 } = ends(PLAN); shell = S.arches(shell, .37, .888);

  // front: slim upper grille with the light strip and the blue line, wide lower grille with body-coloured blades at its corners
  { const F = frame([0, .645, -2.16], [0, .25, -1]); shell = grille(shell, F, outline(F, soft(F3([[-.45, .672], [-.44, .632], [-.2, .622], [.2, .622], [.44, .632], [.45, .672], [.2, .676], [-.2, .676]]), 1, .12)), { bars: 0, depth: .035, frameM: M.gloss });
    const strip = (y, h, d, m) => add(bar(Array.from({ length: 17 }, (_, i) => { const x = (i / 8 - 1) * .43; return [x, y, fz(x) + d]; }), h, .012), m); strip(.65, .011, .012, M.bulb); strip(.674, .007, .006, M.blue); }
  // (the cutting tool needs outlines without inward corners, so the lower grille is made of three pieces)
  { const F = frame([0, .38, -2.17], [0, 0, -1]); shell = grille(shell, F, outline(F, F3([[-.44, .46], [-.44, .275], [.44, .275], [.44, .46]])), { bars: 5, depth: .08, m: M.gloss, frameM: M.gloss });
    for (let i = -4; i <= 4; i++) add(cbox(.008, .15, .03, .003), M.gloss, i * .085, .365, fz(i * .085) + .035); }
  sides(s => { const F = frame([s * .63, .39, fz(.63)], [s * .35, 0, -1]); shell = grille(shell, F, outline(F, F3([[.445, .462], [.67, .505], [.72, .49], [.765, .4], [.79, .29], [.775, .275], [.445, .275]], s)), { bars: 0, depth: .07, frameM: M.gloss });
    // the blades
    { const P = (x, y, d) => [s * x, y, fz(x) + d], T = [[.762, .392, .012], [.7, .375, .004], [.62, .35, .012], [.53, .322, .045]], w = [.05, .055, .04, .012]; for (const [dy, k] of [[.012, 1], [-.062, .8]]) add(crease(sheet(T.map(([x, y, d], i) => [[y + dy + w[i] * k * .5, d + .012], [y + dy + w[i] * k * .1, d - .006], [y + dy - w[i] * k * .5, d + .02]].map(([yy, dd]) => P(x, yy, dd)))), 30), M.paint); }
    // lamps: a clear shape that runs back into the wing, two bright modules and a row of daylights
    const C = [[.425, .655, -2.125], [.5, .688, -2.075], [.62, .728, -1.975], [.75, .762, -1.8], [.822, .775, -1.66], [.83, .745, -1.685], [.81, .67, -1.79], [.765, .615, -1.895], [.7, .598, -1.985], [.55, .608, -2.09]].map(([x, y, z]) => [s * x, y, z]), G = frame([s * .64, .68, -1.97], [s * .6, .3, -.85]), on = P => outline(G, P)[0];
    shell = headlamp(shell, G, soft(outline(G, C), 1, .14), [[...on([[s * .72, .672, -1.93]]), .036, 1], [...on([[s * .61, .66, -2.03]]), .031, 1]], M.gloss, .05, (F, fl) => { for (let i = 0; i < 7; i++) S.put(F, plate([[-.012, -.0045], [.012, -.0045], [.012, .0045], [-.012, .0045]], .006, .002), M.bulb, ...on([[s * lerp(.5, .79, i / 6), lerp(.628, .7, (i / 6) ** 2), lerp(-2.1, -1.8, i / 6)]]), fl + .012); });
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
    for (const [P, m] of [[[[-.86, .9], [-.7, 1.04], [-.6, 1.098], [-.6, .915]], M.glass], [[[-.57, .917], [-.57, 1.115], [-.42, 1.205], [-.27, 1.275], [-.04, 1.33], [.255, 1.345], [.18, .965]], M.glass], [[[.38, .982], [.43, 1.345], [.7, 1.337], [1.0, 1.318], [.965, 1.005]], M.tint], [[[1.005, 1.006], [1.04, 1.314], [1.14, 1.29], [1.2, 1.235], [1.28, 1.085], [1.24, 1.012]], M.tint]]) { const o = opening(roof, F, outline(F, soft(P.map(([z, y]) => [s * C.W(z, y), y, z]), 1, .12)), .03, .2); roof = o.g; add(o.piece, m, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.gloss, .013, .003); }
    add(bar([[.34, 1.36], [.29, 1.17], [.272, .965]].map(([z, y]) => [s * (C.W(z, y) + .001), y, z]), .09, .006, [s, 0, 0]), M.gloss);
    seam(roof, frame([s * .56, 1.4, .4], [s * .15, 1, 0]), curvePts([[s * .58, 1.3, -.38], [s * .565, 1.41, 0], [s * .555, 1.42, .5], [s * .545, 1.39, 1.0], [s * .53, 1.34, 1.5]]), .004);
    add(bar([[s * .06, .985, -1.13], [s * .33, .995, -1.1], [s * .58, .99, -1.0]], .014, .016), M.trim);
    // glossy blades beside the rear screen
    add(crease(sheet([[1.6, 1.32, .545], [1.7, 1.2, .59], [1.84, 1.04, .635]].map(([z, y, x]) => [[x - .03, .012], [x + .012, .02], [x + .03, -.02]].map(([a, d]) => [s * a, y + d * .4, z + d]))), 30), M.gloss);
  });
  // roof spoiler of the R, brake light, shark fin
  { const g = [1.46, 1.58, 1.7, 1.765, 1.765, 1.7, 1.56].map((z, i) => Array.from({ length: 13 }, (_, k) => { const x = (k / 6 - 1), a = Math.abs(x); return [x * lerp(.55, .585, clamp((z - 1.46) / .3, 0, 1)), [1.384, 1.374, 1.352, 1.338, 1.322, 1.318, 1.335][i] - .035 * a ** 3, z - .05 * a ** 4]; })); add(crease(sheet(g), 34), M.gloss); add(cbox(.36, .012, .012, .003), M.tail, 0, 1.33, 1.768); }
  add(crease(sheet([[0, 0], [.35, .035], [.75, .062], [1, .058], [1.04, 0]].map(([t, h]) => [-1, -.55, 0, .55, 1].map(k => [k * .03 * (1 - h * 6) * Math.min(1, .3 + t), 1.392 + h * (1 - Math.abs(k)) , 1.18 + t * .16]))), 40), M.paint); add(roof, M.paint);

  // doors, handles, sills, filler flap
  const FT = frame([0, .9, 0], [0, 1, .0001]), band = (x, P) => P.map(([z, y]) => [x, y, z]);
  sides(s => {
    const X = s * .872, F = frame([X, .7, .1], [s, 0, 0]);
    seam(shell, F, band(X, [[-.835, .92], [-.852, .8], [-.858, .55], [-.85, .36], [-.82, .318], [.8, .322], [.87, .36], [.94, .47], [1.06, .66], [1.16, .8], [1.26, .985]])); seam(shell, F, band(X, [[.285, .95], [.262, .85], [.24, .55], [.248, .32]]));
    for (const [z, y] of [[.095, .848], [1.0, .878]]) { const G = frame([X, y, z], [s, 0, 0]), o = opening(shell, G, soft([[-.105, -.028], [.105, -.028], [.105, .03], [-.105, .03]], 2, .22), .02); shell = o.g; recess(G, o.loop, .02, M.black, -.005); add(bar(Array.from({ length: 9 }, (_, k) => { const a = (k / 4 - 1) * .11; return out(G, [a, .002, o.d(a * .9, .002) + .003 + .012 * (1 - (k / 4 - 1) ** 4)]); }), .03, .012), M.paint); }
    if (s > 0) seam(shell, frame([X, .8, 1.5], [s, 0, 0]), curvePts([[-.085, -.075], [-.085, .075], [.085, .075], [.085, -.075], [-.085, -.075]].map(([a, b]) => [X, .755 + b, 1.52 + a]), 48), .003);
    seam(shell, F, band(X, [[-1.76, .6], [-1.62, .605]]), .003); seam(shell, F, band(X, [[1.67, .5], [1.82, .6], [1.9, .61]]), .003);
    seam(shell, FT, curvePts([[s * .74, .95, -1.05], [s * .765, .95, -1.3], [s * .75, .9, -1.6], [s * .66, .8, -1.86], [s * .52, .75, -2.03], [s * .4, .7, -2.12]]), .0036);
    add(crease(sheet([-.93, -.88, .9, .95].map((z, i) => [[.83, .262], [.875, .245], [.893, .215], [.875, .175], [.74, .165]].map(([x, y]) => [s * (i % 3 ? x : x - .02), y, z]))), 24), M.gloss);
    // rear lamps: dark red with bright bars, half of each on the tailgate
    { const G = frame([s * .6, .9, 2.0], [s * .55, .1, 1]), o = opening(shell, G, outline(G, R3([[.31, .95], [.345, .915], [.42, .862], [.602, .862], [.602, .95]], s)), .02, .3), k = opening(o.g, G, outline(G, R3([[.608, .95], [.608, .84], [.64, .802], [.8, .806], [.835, .82], [.846, .87], [.83, .94], [.8, .952]], s)), .02, .3); shell = k.g; for (const q of [o, k]) { add(q.piece, M.smoke); edge(G, q.loop, M.gloss, .004, .003); }
      const on = (x, y, w, h, m) => { const p = outline(G, R3([[x, y]], s))[0]; S.put(G, plate([[-w, -h], [w, -h], [w * 1.0, h], [-w, h]], .004, .0015), m, p[0], p[1], o.d(...p) + .002); }; for (const x of [.44, .53, .66]) { on(x, .915, .032, .018, M.tail); on(x, .915, .021, .009, M.clear); } on(.7, .87, .055, .006, M.tail); on(.71, .835, .055, .01, M.tail); on(.76, .912, .026, .02, M.tail); }
  });

  // tailgate, bumper, diffuser, four pipes
  { const G = frame([0, .8, 2.1], [0, 0, 1]); seam(shell, G, R3([[-.775, .95], [-.77, .8], [-.74, .68], [-.66, .615], [-.4, .607], [0, .605], [.4, .607], [.66, .615], [.74, .68], [.77, .8], [.775, .95]]), .004); seam(shell, G, R3([[-.6, .72], [-.56, .69], [0, .687], [.56, .69], [.6, .72]]), .0024);
    let o = opening(shell, G, outline(G, soft(R3([[-.35, .435], [.35, .435], [.4, .49], [.33, .565], [-.33, .565], [-.4, .49]]), 1, .16)), .03, .2); shell = o.g; recess(G, o.loop, .022, M.paint, -.01);
    o = opening(shell, G, outline(G, soft(R3([[-.79, .265], [-.69, .39], [-.45, .405], [.45, .405], [.69, .39], [.79, .265], [.74, .2], [-.74, .2]]), 1, .1)), .03, .25); shell = o.g; add(o.piece, M.gloss);
    for (const x of [-.3, -.18, -.06, .06, .18, .3]) add(cbox(.012, .09, .12, .004), M.gloss, x, .25, rz(x) + .006);
    sides(s => { const R = frame([s * .6, .56, rz(.6)], [s * .3, 0, 1]), q = opening(shell, R, outline(R, soft(R3([[.42, .553], [.44, .572], [.72, .568], [.72, .55]], s), 1, .1)), .02, .2); shell = q.g; add(q.piece, M.tail); edge(R, q.loop, M.gloss, .003, .002);
      const l = q => lathe(q, 26).rotateX(Math.PI / 2); for (const x of [.47, .6]) { const z = rz(x) + .055; add(l([[.043, -.2], [.046, -.01], [.047, .012], [.043, .014], [.039, -.03], [.037, -.12], [0, -.13]]), M.chrome, s * x, .285, z); add(new THREE.CircleGeometry(.037, 24), M.black, s * x, .285, z - .1); } }); }
  add(shell, M.paint); add(cbox(1.3, .04, 3.4), M.black, 0, .2, 0); add(cbox(1.2, .1, .2, .03), M.trim, 0, .27, 1.86); add(bar(Array.from({ length: 13 }, (_, i) => { const x = (i / 6 - 1) * .66; return [x, .195, fz(x) + .03 + .05 * (i / 6 - 1) ** 6]; }), .03, .05), M.gloss);
  S.mirrorsAt(.955, 1.0, -.62, .105, .066); sides(s => add(cbox(.17, .02, .07, .008), M.matt, s * .955, .957, -.64, 0, s * -.14));

  // badges: the round one front and back, the R on the grille, the wings and the tailgate
  const vw = canvasTex(200, 200, (c, w, h) => { c.fillStyle = '#0d1014'; c.beginPath(); c.arc(100, 100, 97, 0, 7); c.fill(); c.strokeStyle = '#eef1f3'; c.lineWidth = 11; c.beginPath(); c.arc(100, 100, 90, 0, 7); c.stroke(); c.save(); c.beginPath(); c.arc(100, 100, 88, 0, 7); c.clip(); c.lineWidth = 15; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(64, 14); c.lineTo(100, 92); c.lineTo(136, 14); c.stroke(); c.beginPath(); c.moveTo(22, 50); c.lineTo(66, 160); c.lineTo(100, 98); c.lineTo(134, 160); c.lineTo(178, 50); c.stroke(); c.restore(); });
  const R = canvasTex(200, 120, (c, w, h) => { c.strokeStyle = '#eef1f3'; c.lineWidth = 20; c.lineJoin = 'round'; c.beginPath(); c.moveTo(26, 112); c.lineTo(26, 62); c.lineTo(150, 62); c.quadraticCurveTo(182, 62, 182, 40); c.quadraticCurveTo(182, 18, 150, 18); c.lineTo(16, 18); c.stroke(); c.beginPath(); c.moveTo(110, 64); c.lineTo(180, 112); c.stroke(); });
  const badge = (tex, w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, metalness: .5, roughness: .25 })); m.position.set(x, y, z); m.rotation.y = ry; S.body.add(m); };
  add(new THREE.CylinderGeometry(.064, .067, .05, 32).rotateX(Math.PI / 2), M.gloss, 0, .65, -2.175); badge(vw, .125, .125, 0, .65, -2.202, Math.PI); badge(R, .06, .036, .27, .647, fz(.27) - .012, Math.PI - .12);
  add(new THREE.CylinderGeometry(.053, .055, .03, 32).rotateX(Math.PI / 2), M.gloss, 0, .885, 2.046); badge(vw, .104, .104, 0, .885, 2.063, 0); badge(R, .095, .057, 0, .775, 2.052, 0); sides(s => badge(R, .045, .027, s * .8925, .79, -.905, s * Math.PI / 2));
  S.plates(.42, -2.2, .5, 2.098);

  // 19-inch wheels: five pairs of slim spokes, blue calipers
  S.wheelSet([1.54, 1.515], .236, [.118, .118], (r, h) => Array.from({ length: 10 }, (_, i) => { const e = i % 2 ? 1 : -1; return [plate([[-.011, .035], [.011, .035], [.009 + e * .004, r * .55], [.012 + e * .01, r * .985], [-.01 + e * .01, r * .985], [-.009 + e * .004, r * .55]], .024, .004), new THREE.Matrix4().makeRotationX(((i >> 1) / 5 + e * .036) * 6.2832).multiply(at(h * .72, 0, 0, 0, Math.PI / 2, 0)).multiply(at(0, 0, 0, .045, 0, 0))]; })); M.caliper.color.set(0x1150c8);
  const c = S.cabin({ D: .37, hip: .52, seatZ: .14, dashZ: -.52, dashY: .9, floor: .25, wheel: [.885, -.22], back: 1.42, belt: .9, wide: .75, front: -.72, tunnel: .45, gear: -.12, dz: -.1, sixty: 320, red: 6800, max: 8, needle: '#3a8cff', bg: '#0a0f18' }); S.bench(.5, .86, 1.24);
  S.inside(cbox(.96, .02, 1.2), M.trim, 0, 1.345, .52); S.inside(cbox(1.3, .02, .4), M.trim, 0, .96, 1.5); S.inside(cbox(.3, .14, .015, .004), M.gloss, 0, .905, -.44, -.2);
  return S.finish(c, { eye: [.37, 1.165, .05], L: 2.628, seat: { hip: [.57, .17], pedal: [.35, -.53] } });
}

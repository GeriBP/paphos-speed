// Subaru Impreza 22B STI (GC8 wide body, 1998) in a rally livery, traced from side, top, front and rear drawings of the rally car it was based on and compared with photos of two real cars: 4.365 m long, 1.770 m wide, 1.390 m high, 2.520 m between the axles.
import * as THREE from 'three';
import { smooth, frame, out, outline, cbox, plate, canvasTex, bar, at, sheet, crease, lerp, clamp, bell, lathe, soft, materials, workshop, ends } from './coachwork.js';

const AX = [-1.26, 1.26], WR = .31;
const PLAN = [[0, -2.085], [.2, -2.08], [.4, -2.062], [.56, -2.025], [.67, -1.975], [.75, -1.9], [.8, -1.81], [.838, -1.7], [.868, -1.57], [.885, -1.44], [.885, -1.06], [.873, -.93], [.848, -.8], [.835, -.65], [.831, 0], [.835, .4], [.85, .61], [.872, .82], [.885, 1.0], [.885, 1.5], [.87, 1.69], [.838, 1.85], [.79, 1.98], [.725, 2.055], [.6, 2.095], [.4, 2.115], [0, 2.125]];
const hc = smooth([[-2.15, .67], [-2.06, .702], [-1.95, .745], [-1.8, .785], [-1.6, .828], [-1.3, .873], [-1.0, .902], [-.85, .9], [-.5, .875], [0, .882], [.5, .9], [.9, .925], [1.2, .95], [1.5, .98], [1.8, .985], [2.0, .982], [2.2, .965]]);
const front = smooth([[-2.15, .015], [-1.95, .035], [-1.6, .05], [-1.2, .045], [-.9, .03], [-.5, 0], [2.2, 0]]), haunch = smooth([[-2.2, 0], [.1, 0], [.5, .03], [.9, .075], [1.3, .11], [1.8, .125], [2.2, .1]]);
const step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const H = (x, z) => { const a = Math.abs(x), q = clamp((a - .15) / .62, 0, 1.1); return hc(z) - front(z) * q * q - haunch(z) * step(.54, .84, a) + (z < -.95 ? .012 * clamp((lerp(.6, .34, clamp((-.95 - z) / 1.1, 0, 1)) - a) / .05, 0, 1) * clamp((z + 2.08) / .15, 0, 1) * clamp((-.95 - z) / .15, 0, 1) : 0); };

export function makeGC8() {
  const M = materials(0x1240a8, { metalness: .35, roughness: .3 }), S = workshop(M, AX, WR), { add, sides, opening, recess, edge, decal, seam, curvePts, headlamp, grille } = S, flat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: .35, metalness: .1, side: THREE.DoubleSide, ...o });
  M.reg = 'WRC 022'; M.seat.color.set(0x1d3f8e); M.tail.color.set(0x8c0b12); M.gold = flat(0xc39a3c, { metalness: .65, roughness: .32 }); M.turn = flat(0xe07a12, { roughness: .15 }); M.flap = flat(0x15171a, { roughness: .7 }); M.deco = flat(0x131417);

  // the livery: a comet and six stars in yellow, number panels, and names in white
  const YEL = '#f4cf12', star = (c, x, y, r) => { c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * .2 : r; c.lineTo(x + Math.sin(a) * q * (i % 4 ? .8 : 1), y - Math.cos(a) * q); } c.closePath(); c.fill(); };
  const comet = (c, w, h) => {                                             // open to the right
    const X = x => x * w, Y = y => y * h; c.fillStyle = YEL; c.beginPath(); c.moveTo(X(1), Y(.02)); c.bezierCurveTo(X(.62), Y(.02), X(0), Y(.18), X(0), Y(.56)); c.bezierCurveTo(X(0), Y(.84), X(.24), Y(.97), X(.44), Y(.99)); c.bezierCurveTo(X(.26), Y(.86), X(.17), Y(.72), X(.19), Y(.56)); c.bezierCurveTo(X(.22), Y(.3), X(.6), Y(.12), X(1), Y(.02)); c.fill();
    for (const [x0, y0, x1, y1, t] of [[.5, .3, .97, .1, .07], [.6, .43, .94, .2, .06]]) { c.beginPath(); c.moveTo(X(x1), Y(y1)); c.quadraticCurveTo(X((x0 + x1) / 2), Y((y0 + y1) / 2 - .03), X(x0), Y(y0)); c.lineTo(X(x0 + .05), Y(y0 + t)); c.quadraticCurveTo(X((x0 + x1) / 2 + .04), Y((y0 + y1) / 2 + .02), X(x1), Y(y1)); c.fill(); }
    for (const [x, y, r] of [[.56, .53, .13], [.33, .5, .07], [.3, .64, .06], [.42, .63, .065], [.37, .77, .06], [.5, .78, .06]]) star(c, X(x), Y(y), h * r); };
  const text = (c, t, x, y, size, col, max, font = '900', align = 'center') => { c.fillStyle = col; c.font = `${font} ${size}px Arial`; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(t, x, y, max); };
  const flank = s => canvasTex(1024, 440, (c, w, h) => { c.save(); if (s > 0) { c.translate(w, 0); c.scale(-1, 1); } comet(c, w, h); c.restore(); text(c, 'SUBARU', s > 0 ? w * .27 : w * .73, h * .88, 84, YEL, 420); });
  const boot = canvasTex(720, 360, (c, w, h) => { comet(c, w * .94, h * .84); text(c, 'SUBARU', w * .66, h * .82, 72, YEL, 330); }), nose = canvasTex(512, 256, (c, w, h) => comet(c, w, h));
  const panel = canvasTex(400, 400, (c, w, h) => { c.fillStyle = '#f5f6f6'; c.fillRect(0, 0, w, h); c.fillStyle = '#101318'; c.fillRect(0, 0, w, 96); text(c, 'PAPHOS', w / 2, 34, 50, YEL, 340); text(c, 'RALLY', w / 2, 74, 30, '#ffffff', 300, '700'); text(c, '22', w / 2, 254, 285, '#101318', 340); c.strokeStyle = '#101318'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8); });
  const banner = canvasTex(1024, 96, (c, w, h) => { c.fillStyle = '#0c2f86'; c.fillRect(0, 0, w, h); text(c, 'S U B A R U', w / 2, h * .54, 78, '#f5f6f6', 620); }), sti = col => canvasTex(200, 100, (c, w, h) => text(c, 'STi', w / 2, h * .54, 92, col, 180, 'italic 900')), pink = sti('#ee3f8f'), white = sti('#f5f6f6');
  // a sticker that follows the bodywork closely, however large it is
  const wrap = (g, F, w, h, tex, nx = 40, ny = 16, off = .0018) => { const { d } = opening(g, F, [[-.02, -.02], [.02, -.02], [0, .02]], .03, .3), P = [], U = [], I = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = (i / nx - .5) * w, b = (j / ny - .5) * h; P.push(...out(F, [a, b, d(a, b) + off])); U.push(i / nx, j / ny); if (i < nx && j < ny) { const k = j * (nx + 1) + i; I.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1); } } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); q.setIndex(I); q.computeVertexNormals(); add(q, new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: .4, metalness: .05, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); };

  let shell = S.skin({ plan: PLAN, fan: [-1.5, 1.6], H, ns: 22, deg: 62, Rx: smooth([[-2.09, .045], [-1.9, .08], [-1.4, .12], [-1, .1], [-.5, .06], [.6, .08], [1.1, .12], [1.7, .12], [2.0, .07], [2.2, .035]]), Ry: smooth([[-2.09, .028], [-1.9, .05], [-1.4, .08], [-1, .07], [-.5, .05], [.6, .06], [1.1, .09], [1.7, .09], [2.0, .05], [2.2, .03]]),
    low: smooth([[-2.13, .165], [-1.6, .165], [.9, .18], [1.6, .2], [2.2, .22]]), tuck: (y, z) => { const fr = clamp((-z - 1.66) / .2, 0, 1), re = step(1.85, 2.07, z), side = 1 - Math.max(fr, re), lowR = 1 - step(.55, .605, y); return -fr * .088 * (1 - clamp((y - .495) / .03, 0, 1)) + fr * .035 * bell(y, .36, .08) - re * (.064 * lowR - .05 * clamp((.36 - y) / .12, 0, 1)) + side * (.012 * clamp((y - .7) / .1, 0, 1) + .012 * clamp((.42 - y) / .12, 0, 1)) - .014 * lowR * step(1.6, 1.7, z); }, hole: (x, z) => x < .62 && z > -.78 && z < 1.5 });
  const { fz, rz, F3, R3 } = ends(PLAN); shell = S.arches(shell, .352, .882);

  // front: mesh grille, wide lower mouth, round covers over the lamps, indicators with a scoop below, headlamps
  { const F = frame([0, .59, -2.09], [0, .1, -1]); shell = grille(shell, F, outline(F, soft(F3([[-.335, .648], [-.33, .625], [-.305, .528], [-.28, .52], [.28, .52], [.305, .528], [.33, .625], [.335, .648]]), 1, .12)), { bars: 5, depth: .05, frameM: M.trim }); }
  { const F = frame([0, .36, -2.17], [0, 0, -1]); shell = grille(shell, F, outline(F, soft(F3([[-.415, .456], [-.43, .43], [-.335, .27], [-.3, .25], [.3, .25], [.335, .27], [.43, .43], [.415, .456]]), 1, .14)), { bars: 6, depth: .09, frameM: M.trim }); add(cbox(.6, .15, .03, .004), M.silver, 0, .355, -2.05); }
  sides(s => {
    { const z = fz(.515) - .088, F = frame([s * .515, .355, z], [s * .3, 0, -1]), l = q => lathe(q, 32).rotateX(Math.PI / 2); S.put(F, l([[.108, -.05], [.108, .006], [.1, .014], [.092, .012], [.088, .018], [0, .024]]), M.paint, 0, 0, -.004); const m = new THREE.Mesh(new THREE.PlaneGeometry(.12, .06), new THREE.MeshStandardMaterial({ map: white, transparent: true, roughness: .4 })); m.position.copy(F.o).addScaledVector(F.n, .0225); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(F.u, F.v, F.n)); S.body.add(m); }
    { const F = frame([s * .72, .43, fz(.72)], [s * .8, 0, -1]), o = opening(shell, F, outline(F, soft(F3([[.63, .456], [.8, .456], [.806, .4], [.645, .4]], s), 1, .12)), .02, .25); shell = o.g; add(o.piece, M.turn); edge(F, o.loop, M.trim, .005, .003); }
    { const F = frame([s * .7, .33, fz(.7)], [s * .8, 0, -1]); shell = grille(shell, F, outline(F, soft(F3([[.655, .38], [.795, .38], [.77, .325], [.72, .29], [.66, .28]], s), 1, .12)), { bars: 0, depth: .05, frameM: M.trim }); }
    const C = F3([[.372, .54], [.4, .635], [.43, .66], [.55, .674], [.7, .68], [.79, .676], [.835, .655], [.838, .58], [.79, .558], [.68, .546], [.5, .54]], s), G = frame([s * .6, .61, -2.0], [s * .55, .1, -1]), on = P => outline(G, P)[0];
    shell = headlamp(shell, G, soft(outline(G, C), 1, .16), [[...on([[s * .53, .607, -2.035]]), .052, 1], [...on([[s * .675, .61, -1.97]]), .046, 0]], M.refl, .055);
    { const F = frame([s * .872, .735, -.905], [s, 0, 0]), o = opening(shell, F, soft([[-.05, -.021], [.05, -.021], [.05, .021], [-.05, .021]], 2, .2), .02); shell = o.g; add(o.piece, M.turn); edge(F, o.loop, M.trim, .003, .002); }
    // bonnet vents behind the headlamps
    { const F = frame([s * .46, .85, -1.42], [0, 1, .1]), o = opening(shell, F, outline(F, soft([[.36, -1.5], [.56, -1.43], [.56, -1.34], [.42, -1.35]].map(([x, z]) => [s * x, H(x, z), z]), 1, .16)), .02, .12); shell = o.g; recess(F, o.loop, .03, M.black, -.003); edge(F, o.loop, M.trim, .004, .003); for (let i = 1; i < 4; i++) { const z = lerp(-1.49, -1.35, i / 4); add(bar([[s * (.37 + i * .02), H(.38, z) - .008, z], [s * .55, H(.55, z) - .008, z + .03]], .006, .012), M.mesh); } }
  });
  // bonnet scoop
  { const rows = Array.from({ length: 17 }, (_, i) => { const x = (i / 8 - 1) * .305, e = 1 - Math.abs(i / 8 - 1) ** 5, B = z => H(x, z); return [[-1.33, .002], [-1.345, .046], [-1.325, .053], [-1.24, .05], [-1.15, .034], [-1.06, -.004]].map(([z, h], k) => [x, B(z) + (k ? Math.max(-.004, h * lerp(.05, 1, e)) : .002), z]); }); add(crease(sheet(rows.map(r => r.slice(1))), 40), M.paint); add(cbox(.53, .036, .1, .012), M.black, 0, H(0, -1.3) + .022, -1.283); for (const x of [-.13, 0, .13]) add(cbox(.01, .04, .03, .003), M.trim, x, H(0, -1.33) + .024, -1.325); }

  // cabin
  const bw = smooth([[-1.0, .68], [-.8, .712], [-.4, .738], [.2, .742], [.8, .73], [1.1, .708], [1.4, .66], [1.75, .59]]), yb = smooth([[-1.0, .885], [-.7, .868], [0, .884], [.5, .902], [1.0, .928], [1.4, .958], [1.75, .965]]);
  const yr = smooth([[-1.0, .888], [-.92, .93], [-.7, 1.055], [-.5, 1.165], [-.3, 1.272], [-.2, 1.318], [-.05, 1.358], [.2, 1.382], [.5, 1.39], [.8, 1.38], [1.0, 1.352], [1.12, 1.312], [1.3, 1.2], [1.5, 1.07], [1.6, 1.01], [1.7, .97], [1.78, .95]]);
  const C = S.house({ bw, yb, yr, tw: smooth([[-1.0, .57], [-.3, .54], [.3, .522], [1.0, .525], [1.75, .54]]), top: 1.39, cr: .026, r: .075, bow: z => lerp(-.1, .1, clamp((z + .4) / 1.5, 0, 1)), z: [-.93, 1.76], fine: 1.0 }); let roof = C.g;
  const top = P => [...P, ...P.filter(p => p[0]).reverse().map(([x, z]) => [-x, z])].map(([x, z]) => [x, C.Y(x, z), z]);
  { const F = frame([0, 1.12, -.55], [0, .87, -.5]), o = opening(roof, F, outline(F, soft(top([[0, -.89], [.36, -.865], [.59, -.785], [.612, -.745], [.555, -.46], [.505, -.21], [.46, -.18], [.25, -.215], [0, -.23]]), 1, .2)), .04, .3); add(o.piece, M.glass, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .014, .003); wrap(roof, frame([0, 1.262, -.3], [0, .87, -.5]), .86, .085, banner, 24, 4, .004); roof = o.g; }
  { const F = frame([0, 1.18, 1.35], [0, .85, .5]), o = opening(roof, F, outline(F, soft(top([[0, 1.13], [.28, 1.11], [.43, 1.06], [.47, 1.085], [.52, 1.27], [.555, 1.4], [.53, 1.45], [.3, 1.55], [0, 1.58]]), 1, .2)), .04, .3); roof = o.g; add(o.piece, M.tint, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .014, .003); }
  sides(s => {
    const F = frame([s * .66, 1.1, .2], [s, .42, 0]);
    for (const [P, m] of [[[[-.7, .888], [-.45, 1.055], [-.22, 1.195], [-.05, 1.258], [.2, 1.286], [.435, 1.292], [.455, .915], [0, .9]], M.glass], [[[.5, .92], [.478, 1.29], [.68, 1.288], [.84, 1.25], [1.0, 1.15], [1.12, 1.02], [1.14, .965], [1.08, .945]], M.tint]]) { const o = opening(roof, F, outline(F, soft(P.map(([z, y]) => [s * C.W(z, y), y, z]), 2, .13)), .03, .2); roof = o.g; add(o.piece, m, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .014, .003); }
    add(bar([[.457, 1.325], [.47, 1.12], [.478, .912]].map(([z, y]) => [s * (C.W(z, y) + .001), y, z]), .034, .006, [s, 0, 0]), M.trim);
    seam(roof, frame([s * .5, 1.36, .4], [s * .15, 1, 0]), curvePts([[s * .51, 1.28, -.25], [s * .497, 1.36, .1], [s * .49, 1.375, .5], [s * .488, 1.35, .9], [s * .48, 1.32, 1.06]]), .004);
    add(bar([[s * .05, .918, -.965], [s * .33, .92, -.935], [s * .55, .912, -.85]], .014, .016), M.trim);
  });
  add(roof, M.paint);

  // doors, handles, crease, skirts, stickers
  const FT = frame([0, .9, 0], [0, 1, .0001]), band = (x, P) => P.map(([z, y]) => [x, y, z]);
  sides(s => {
    const X = s * .835, F = frame([X, .56, .1], [s, 0, 0]);
    for (const [z, y] of [[.335, .765]]) { const G = frame([X, y, z], [s, 0, 0]), o = opening(shell, G, soft([[-.09, -.036], [.09, -.036], [.09, .034], [-.09, .034]], 2, .2), .02); shell = o.g; recess(G, o.loop, .022, M.black, -.004); add(bar(Array.from({ length: 9 }, (_, k) => { const a = (k / 4 - 1) * .075; return out(G, [a, .008, o.d(a, .008) + .004]); }), .032, .012), M.paint); }
    wrap(shell, frame([X, .585, .41], [s, 0, 0]), 1.1, .47, flank(s), 64, 26); wrap(shell, frame([X, .525, -.455], [s, 0, 0]), .44, .44, panel, 14, 14);
    seam(shell, F, band(X, [[-.735, .875], [-.775, .7], [-.785, .5], [-.765, .33], [-.72, .268], [.42, .262], [.455, .3], [.5, .48], [.52, .68], [.505, .82], [.48, .91]])); add(bar(Array.from({ length: 15 }, (_, k) => [s * (lerp(.848, .834, Math.min(1, k / 3))), .555, lerp(-.76, .47, k / 14)]), .01, .006, [s, 0, 0]), M.paint);
    add(crease(sheet([-.9, -.85, -.6, .6, .84, .89].map((z, i) => [[.815, .27], [.838, .262], [.85, .235], [.872, .222], [.874, .185], [.85, .165], [.7, .16]].map(([x, y]) => [s * (x + (i === 0 || i === 5 ? .012 : i === 1 || i === 4 ? .02 : 0)), y, z]))), 24), M.paint);
    seam(shell, FT, curvePts([[s * .69, .9, -.88], [s * .69, .9, -1.2], [s * .675, .85, -1.6], [s * .65, .8, -1.96]]), .0034); seam(shell, frame([s * .85, .55, -1.7], [s, 0, -.3]), [[s * .868, .53, -1.57], [s * .82, .525, -1.76]], .003); seam(shell, F, band(X, [[1.62, .592], [2.0, .592]]), .003);
    seam(shell, FT, curvePts([[s * .575, 1, 1.56], [s * .6, 1, 1.8], [s * .605, 1, 2.08]]), .0036);
    if (s > 0) seam(shell, frame([X, .8, 1.5], [s, 0, 0]), curvePts([[-.08, -.065], [-.085, .06], [.085, .065], [.085, -.06], [-.08, -.065]].map(([a, b]) => [X, .765 + b, 1.47 + a]), 40), .003);
    decal(shell, frame([s * .83, .41, 1.86], [s, 0, .35]), .17, .085, pink); decal(shell, frame([s * .84, .41, -1.72], [s, 0, -.35]), .14, .07, pink);
    // rear lamps: red above, clear below, amber at the corner; they reach round the side
    { const G = frame([s * .62, .7, 2.08], [s * .55, .05, 1]), P = (Q, k = 0) => outline(G, R3(Q, s)), o = opening(shell, G, soft(P([[.36, .632], [.37, .73], [.415, .785], [.56, .792], [.7, .788], [.785, .768], [.838, .715], [.842, .665], [.815, .634]]), 1, .13), .02, .25); shell = o.g; edge(G, o.loop, M.black, .006, .003); const q = S.opening(o.piece, G, P([[.3, .6], [.3, .706], [.86, .706], [.86, .6]]), .03, .35); add(q.g, M.tail); const r = S.opening(q.piece, G, P([[.3, .6], [.3, .72], [.79, .72], [.79, .6]]), .03, .35); add(r.piece, M.clear); add(r.g, M.turn); }
    // wing ends: they lean in towards the top and sweep back
    { const Q = [[1.55, .985], [1.7, 1.078], [1.83, 1.196], [1.872, 1.216], [2.078, 1.224], [2.085, 1.212], [2.03, 1.12], [1.985, 1.02], [1.965, .985]], g = new THREE.ExtrudeGeometry(new THREE.Shape(Q.map(p => new THREE.Vector2(...p))), { depth: .016, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 2 }); g.deleteAttribute('uv'); g.rotateY(-Math.PI / 2); const v = g.attributes.position, lean = y => .672 - Math.max(0, y - 1.0) * .42; for (let k = 0; k < v.count; k++) v.setX(k, v.getX(k) + .008 + s * lean(v.getY(k))); g.computeVertexNormals(); add(g, M.paint); const m = new THREE.Mesh(new THREE.PlaneGeometry(.17, .085), new THREE.MeshStandardMaterial({ map: pink, transparent: true, roughness: .4 })); m.position.set(s * (lean(1.12) + .0165), 1.12, 1.92); m.rotation.set(0, s * Math.PI / 2, s * Math.atan(.42), 'ZYX'); S.body.add(m); }
    for (const [z, x, w, y0, y1] of [[1.65, .76, .235, .085, .3], [-.865, .78, .18, .1, .25]]) { add(cbox(w, y1 - y0, .006, .002), M.flap, s * x, (y0 + y1) / 2, z); const m = new THREE.Mesh(new THREE.PlaneGeometry(w * .62, w * .31), new THREE.MeshStandardMaterial({ map: pink, transparent: true, roughness: .5 })); m.position.set(s * x, y0 + .05, z + .0045); S.body.add(m); }
  });
  { const blade = (Y, z0, z1, half, a, t = 1) => { const q = Array.from({ length: 13 }, (_, i) => (i / 6 - 1) * half).map(x => [[z0, 0], [lerp(z0, z1, .3), .014 * t], [z1, .01 * t], [z1, -.002 * t], [lerp(z0, z1, .4), -.008 * t], [z0, 0]].map(([z, h]) => [x, Y(x) + h + (z - z0) * a, z])); add(crease(sheet(q), 34), M.paint); }; blade(() => 1.19, 1.885, 2.07, .575, .08); blade(x => .985 - .012 * (Math.abs(x) / .66) ** 3, 1.62, 1.985, .665, .06, 1.8); add(cbox(.4, .016, .014, .004), M.tail, 0, 1.012, 1.984); }

  // boot, bumper, exhaust
  { const G = frame([0, .8, 2.2], [0, 0, 1]); wrap(shell, frame([.0, .725, 2.12], [0, 0, 1]), .5, .23, boot, 20, 12);
    seam(shell, G, R3([[-.606, .955], [-.606, .796]]), .0036); seam(shell, G, R3([[.606, .955], [.606, .796]]), .0036); seam(shell, G, R3([[-.358, .632], [-.353, .598], [0, .596], [.353, .598], [.358, .632]]), .0036); for (const s of [-1, 1]) { seam(shell, G, R3([[.353, .596], [.6, .594], [.8, .592]], s), .003); seam(shell, G, R3([[.29, .497], [.55, .496], [.8, .49]], s), .0026); }
    seam(shell, FT, curvePts([[-.575, 1, 1.56], [-.3, 1, 1.62], [0, 1, 1.64], [.3, 1, 1.62], [.575, 1, 1.56]]), .004); add(lathe([[0, .006], [.013, .006], [.015, 0]], 18).rotateX(Math.PI / 2), M.steel, .3, .69, 2.122);
    { const o = opening(shell, G, soft(outline(G, R3([[-.285, .49], [.285, .49], [.268, .345], [-.268, .345]])), 1, .08), .03, .25); shell = o.g; recess(G, o.loop, .022, M.trim, -.004); }
    shell = opening(shell, G, soft(outline(G, R3([[-.43, .335], [.43, .335], [.5, .1], [-.5, .1]])), 1, .08), .03, .3).g;
    add(cbox(1.2, .15, .25, .04), M.trim, 0, .275, 1.93); add(cbox(.3, .1, .2, .04), M.black, .02, .24, 2.03); const l = q => lathe(q, 30).rotateX(Math.PI / 2); add(l([[.046, -.4], [.05, 0], [.058, .085], [.054, .089], [.048, .03], [.045, -.06], [0, -.065]]), M.steel, -.375, .262, 2.135); add(l([[.075, -.36], [.082, -.33], [.082, -.12], [.05, -.08]]), M.steel, -.375, .262, 2.13); add(new THREE.CircleGeometry(.049, 26), M.black, -.375, .262, 2.185);
    seam(shell, FT, curvePts([[-.34, .8, -2.06], [-.4, .8, -1.9], [-.5, .8, -1.5], [-.62, .9, -1.0]]), .0026); seam(shell, FT, curvePts([[.34, .8, -2.06], [.4, .8, -1.9], [.5, .8, -1.5], [.62, .9, -1.0]]), .0026); wrap(shell, frame([0, .78, -1.78], [0, 1, -.22]), .42, .21, nose, 14, 8, .0025); }
  add(shell, M.paint); add(cbox(1.3, .05, 3.5), M.black, 0, .2, 0);
  S.mirrorsAt(.875, .955, -.53, .09, .06);

  // six stars on the nose, the 22B plate on the boot
  { const badge = canvasTex(200, 110, (c, w, h) => { c.fillStyle = '#d6126b'; c.beginPath(); c.ellipse(w / 2, h / 2, 96, 50, 0, 0, 7); c.fill(); c.strokeStyle = '#eef1f3'; c.lineWidth = 7; c.stroke(); c.fillStyle = '#eef1f3'; for (const [x, y, r] of [[60, 50, 26], [100, 34, 13], [128, 46, 13], [96, 64, 13], [126, 76, 13], [152, 58, 13]]) star(c, x, y, r); }), m = new THREE.Mesh(new THREE.PlaneGeometry(.1, .055), new THREE.MeshStandardMaterial({ map: badge, transparent: true, metalness: .3, roughness: .3 })); m.position.set(0, .585, -2.1); m.rotation.y = Math.PI; S.body.add(m); }
  S.plates(.39, -2.185, .42, 2.196);

  // gold wheels: ten spokes that fork towards the rim
  S.wheelSet([1.5, 1.5], .218, [.114, .114], (r, h) => Array.from({ length: 10 }, (_, i) => [plate([[-.011, .035], [.011, .035], [.011, r * .5], [.036, r * .97], [.024, r * .985], [0, r * .62], [-.024, r * .985], [-.036, r * .97], [-.011, r * .5]], .022, .003), new THREE.Matrix4().makeRotationX(i / 10 * 6.2832).multiply(at(h * .72, 0, 0, 0, Math.PI / 2, 0)).multiply(at(0, 0, 0, .05, 0, 0))]), M.gold); M.caliper.color.set(0xb4161c);
  const c = S.cabin({ D: .355, hip: .455, seatZ: .16, dashZ: -.46, dashY: .855, floor: .22, wheel: [.838, -.17], back: 1.3, belt: .865, wide: .69, front: -.64, tunnel: .4, gear: -.07, dz: -.05, sixty: 280, red: 7400, max: 9, face: '#e9edf0' }); S.bench(.4, .7, 1.08);
  S.inside(cbox(.84, .02, .92), M.liner, 0, 1.318, .4); S.inside(cbox(1.16, .02, .4), M.trim, 0, .94, 1.4);
  const done = S.finish(c, { eye: [.355, 1.108, .1], L: 2.52, seat: { hip: [.505, .2], pedal: [.32, -.47] }, pipe: [-.375, .262, 2.23] });
  for (const w of done.wheels) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.024, .026, .012, 20).rotateZ(Math.PI / 2), M.deco); m.position.x = .1; w.spin.add(m); }
  return done;
}

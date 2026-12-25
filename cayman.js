// 2007 Porsche Cayman 2.7 (987), traced from side, top, front and rear blueprints: 4.341 m long, 1.801 m wide, 1.305 m high, 2.415 m between the axles.
import * as THREE from 'three';
import { curve, smooth, frame, out, ccw, outline, cbox, plate, canvasTex, bar, at, sheet, crease, lerp, clamp, bell, lathe, soft, materials, workshop } from './coachwork.js';

const AX = [-1.23, 1.185], WR = .328;
const PLAN = [[0, -2.245], [.2, -2.23], [.4, -2.175], [.56, -2.095], [.69, -1.985], [.775, -1.86], [.828, -1.68], [.858, -1.5], [.868, -1.23], [.862, -.95], [.852, -.7], [.848, 0], [.85, .3], [.862, .5], [.884, .74], [.898, .9], [.9, 1.18], [.893, 1.45], [.868, 1.66], [.815, 1.84], [.73, 1.965], [.6, 2.04], [.4, 2.085], [.2, 2.105], [0, 2.11]];
const hc = smooth([[-2.3, .6], [-2.15, .652], [-2.0, .69], [-1.8, .735], [-1.6, .782], [-1.3, .84], [-1.0, .886], [-.8, .9], [.5, .9], [1.5, .9], [1.65, .885], [1.8, .848], [1.95, .8], [2.11, .77]]);
const wing = smooth([[-2.1, 0], [-1.85, .03], [-1.6, .045], [-1.25, .045], [-.85, .005], [.5, 0], [.9, .035], [1.25, .045], [1.5, .025], [1.7, -.005], [2.1, 0]]);
const H = (x, z) => hc(z) - .02 * x * x + wing(z) * bell(Math.abs(x), .67, .2);
const bw = smooth([[-1, .8], [-.5, .768], [0, .752], [.4, .748], [.8, .705], [1.2, .625], [1.7, .525], [2.05, .47]]);
const yb = smooth([[-1, .84], [-.5, .87], [.3, .88], [.8, .885], [1.2, .87], [1.6, .79], [2.05, .68]]), yr = smooth([[-1.0, .8], [-.84, .9], [-.6, 1.035], [-.27, 1.212], [-.1, 1.268], [.1, 1.3], [.3, 1.307], [.5, 1.294], [.8, 1.222], [1.0, 1.15], [1.45, .982], [1.7, .89], [1.95, .79], [2.05, .74]]);

export function makeCayman() {
  const M = materials(0x08090b, { metalness: .2, roughness: .28 }), S = workshop(M, AX, WR), { add, sides, opening, recess, edge, decal, seam, curvePts, headlamp, grille } = S; M.reg = 'KVA 270';
  let shell = S.skin({ plan: PLAN, fan: [-1.35, 1.6], H, Rx: smooth([[-2.25, .1], [-2, .15], [-1.6, .21], [-1.2, .2], [-.7, .13], [.3, .12], [.9, .2], [1.5, .2], [1.9, .14], [2.1, .06]]), Ry: smooth([[-2.25, .11], [-2, .16], [-1.6, .25], [-1.2, .26], [-.7, .21], [.3, .21], [.9, .25], [1.5, .26], [1.9, .2], [2.1, .13]]),
    low: smooth([[-2.25, .2], [-1.6, .185], [.8, .19], [1.6, .22], [1.9, .27], [2.11, .3]]), tuck: (y, z) => { const k = clamp((.5 - y) / .3, 0, 1); return k * k * (z < -1.9 ? .03 : z > 1.6 ? .06 : .04) - (z < -1.6 ? .02 * bell(y, .22, .04) : 0); }, hole: (x, z) => x < bw(z) - .035 && z > -.6 && z < .98 });
  const px = z => { for (let i = 1; i < PLAN.length; i++) if (z <= PLAN[i][1]) return lerp(PLAN[i - 1][0], PLAN[i][0], (z - PLAN[i - 1][1]) / (PLAN[i][1] - PLAN[i - 1][1])); return 0; };
  const fz = x => { x = Math.abs(x); let i = 1; while (PLAN[i][0] < x) i++; return lerp(PLAN[i - 1][1], PLAN[i][1], (x - PLAN[i - 1][0]) / (PLAN[i][0] - PLAN[i - 1][0])); }, rz = x => { x = Math.abs(x); let i = PLAN.length - 2; while (PLAN[i][0] < x) i--; return lerp(PLAN[i + 1][1], PLAN[i][1], (x - PLAN[i + 1][0]) / (PLAN[i][0] - PLAN[i + 1][0])); };
  const F3 = (P, s = 1) => P.map(([x, y]) => [s * x, y, fz(x)]), R3 = (P, s = 1) => P.map(([x, y]) => [s * x, y, rz(x)]);
  shell = S.arches(shell, .365, .87);

  // front: two side intakes with fog lamps, a low centre intake, lamps set into the wings
  { const F = frame([0, .35, -2.23], [0, 0, -1]); shell = grille(shell, F, outline(F, soft(F3([[-.25, .285], [.25, .285], [.285, .33], [.275, .39], [-.275, .39], [-.285, .33]]))), { bars: 2 }); }
  sides(s => {
    const F = frame([s * .5, .4, fz(.5)], [s * .5, 0, -1]), P = F3([[.31, .325], [.34, .3], [.62, .305], [.69, .37], [.7, .455], [.66, .495], [.38, .495], [.31, .44]], s).map(p => p); shell = grille(shell, F, outline(F, soft(P)), { bars: 4 });
    { const p = [s * .54, .435, fz(.54) - .002], G = frame(p, [s * .3, 0, -1]); const L = q => lathe(q, 26).rotateX(Math.PI / 2); S.put(G, L([[.05, -.04], [.05, .0], [.044, .006], [.041, 0]]), M.trim, 0, 0, 0); S.put(G, L([[.041, -.002], [.03, -.02], [0, -.026]]), M.refl, 0, 0, 0); S.put(G, L([[.041, 0], [.02, .005], [0, .006]]), M.lens, 0, 0, 0); }
    // headlamp
    const C = [s * .625, H(.625, -1.79), -1.79], n = [s * .3, .8, -.62], G = frame(C, n), e = Math.sign(G.u.x * s) || 1, egg = Array.from({ length: 40 }, (_, i) => { const a = i / 40 * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), v = q * .175; return [e * (c * .135 + v * .28), v + c * .02]; });
    shell = headlamp(shell, G, egg, [[e * .02, .052, .066, 1], [e * -.035, -.075, .044, 0]], M.refl, .05, (F, fl) => { S.put(F, plate(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.283; return [Math.cos(a) * .03, Math.sin(a) * .018]; }), .006, .003), M.amber, e * .055, -.045, fl + .004); });
    { const G = frame([s * .85, .583, -1.6], [s, 0, -.12]), f = Math.sign(G.u.z), o = opening(shell, G, [[-.075, -.018], [.075, -.02], [.085, 0], [.075, .018], [-.06, .02]].map(([a, b]) => [a * f, b]), .02); shell = o.g; add(o.piece, M.amber); edge(G, o.loop, M.trim, .003, .002); }
  });
  // rear: lamps round the corner, plate recess, central tail pipe
  sides(s => { const F = frame([s * .69, .74, rz(.69)], [s * .75, .28, 1]), P = [[.465, .685, 2.05], [.5, .76, 2.0], [.57, .812, 1.9], [.68, .83, 1.78], [.78, .8, 1.68], [.85, .72, 1.66], [.856, .68, 1.7], [.6, .668, 2.04]].map(([x, y, z]) => [s * x, y, z]), o = opening(shell, F, outline(F, soft(P)), .02, .3); shell = o.g;
    const a = Math.max(...o.loop.map(p => p[1])), b = Math.min(...o.loop.map(p => p[1])), m = lerp(b, a, .5), piece = S.opening(o.piece, F, [[-.6, m], [.6, m], [.6, a + .1], [-.6, a + .1]], .05, .3); add(piece.g, M.tail); add(piece.piece, M.clear); edge(F, o.loop, M.black, .004, .003); });
  { const F = frame([0, .5, 2.11], [0, 0, 1]), o = opening(shell, F, outline(F, soft(R3([[-.31, .405], [.31, .405], [.36, .47], [.36, .54], [.31, .595], [-.31, .595], [-.36, .54], [-.36, .47]]))), .03); shell = o.g; recess(F, o.loop, .025, M.paint, -.012); edge(F, o.loop, M.paint, .007, .003); }
  { const F = frame([0, .32, 2.1], [0, -.1, 1]), o = opening(shell, F, outline(F, soft(R3([[-.58, .275], [.58, .275], [.53, .345], [.44, .37], [-.44, .37], [-.53, .345]]))), .04); shell = o.g; recess(F, o.loop, .06, M.black); edge(F, o.loop, M.trim, .005, .002); for (let i = 0; i < 12; i++) for (const s of [-1, 1]) add(cbox(.008, .06, .02, .002), M.mesh, s * (.17 + i * .03), .325, rz(.17 + i * .03) - .035); }
  add(cbox(1.0, .06, .3, .02), M.trim, 0, .25, 1.9); { const q = (r, z) => { const v = []; for (let i = 0; i <= 32; i++) { const a = i / 32 * 6.2832, c = Math.cos(a), n = Math.sin(a); v.push([Math.sign(c) * Math.abs(c) ** .7 * .072 * r, .292 + Math.sign(n) * Math.abs(n) ** .7 * .042 * r, z]); } return v; }; add(crease(sheet([q(.9, 1.9), q(1, 2.0), q(1, 2.125), q(.96, 2.13), q(.9, 2.125), q(.88, 2.02)]), 40), M.chrome); add(new THREE.PlaneGeometry(.12, .07).deleteAttribute('uv'), M.black, 0, .292, 2.03); }
  { const rows = [-.52, -.48, -.25, 0, .25, .48, .52].map((x, i) => { const z = 1.985 - .1 * x * x * 1.2, e = i % 6 ? 1 : .3; return [[x, .775, z - .11], [x, .775 + .03 * e, z - .03], [x, .775 + .036 * e, z + .045], [x, .775 + .02 * e, z + .055], [x, .745, z + .045]]; }); add(crease(sheet(rows), 40), M.paint); add(bar(rows.slice(1, -1).map(r => [r[4][0], r[4][1] + .004, r[4][2] + .006]), .006, .008), M.black); }

  // sides: intakes behind the doors, doors, handles, sills
  const FT = frame([0, .8, 0], [0, 1, .0001]);
  sides(s => {
    const F = frame([s * .85, .55, .3], [s, 0, 0]), q = P => P.map(([z, y]) => [s * .85, y, z]);
    shell = grille(shell, F, outline(F, soft(q([[.41, .41], [.45, .395], [.52, .395], [.77, .61], [.78, .65], [.75, .68], [.585, .68], [.555, .655]]))), { bars: 6, depth: .05, m: M.mesh, frameM: M.paint });
    seam(shell, F, q([[-.6, .865], [-.665, .81], [-.7, .72], [-.712, .6], [-.71, .45], [-.7, .3]])); seam(shell, F, q([[-.7, .3], [.17, .3], [.27, .325], [.36, .39], [.44, .49], [.52, .62], [.567, .72], [.574, .79], [.555, .845], [.51, .88]])); seam(shell, F, q([[-.86, .265], [.8, .265]]), .003);
    { const G = frame([s * .85, .712, .41], [s, 0, 0]), f = Math.sign(G.u.z), o = opening(shell, G, [[-.105, -.012], [-.08, -.038], [.09, -.038], [.108, -.01], [.1, .035], [-.06, .035]].map(([a, b]) => [a * f, b]), .02); shell = o.g; recess(G, o.loop, .02, M.paint, -.008); add(bar(Array.from({ length: 9 }, (_, k) => { const a = (k / 4 - 1) * .078, t = 1 - Math.abs(k / 4 - 1) ** 4; return out(G, [a, .004, o.d(a, .004) - .006 + .014 * t]); }), .03, .013), M.paint); }
    add(crease(sheet([-.86, -.8, .7, .8].map((z, i) => [[.8, .27], [.848, .255], [.862, .2], [.85, .165], [.74, .165]].map(([x, y]) => [s * (i % 3 ? x : x - .02), y, z]))), 24), M.paint);
    // bonnet shut lines, from the screen down past the lamp and round the nose
    seam(shell, FT, curvePts([[s * .655, .8, -.8], [s * .645, .8, -1.05], [s * .55, .8, -1.45], [s * .44, .8, -1.8], [s * .405, .8, -1.93], [s * .33, .8, -2.02], [s * .2, .8, -2.065], [0, .8, -2.078]]).map(p => p)); seam(shell, FT, curvePts([[s * .44, .8, 1.5], [s * .425, .8, 1.85], [s * .4, .8, 1.92]]));
    seam(shell, F, q([[1.575, .43], [1.7, .43], [1.8, .43]]), .003); seam(shell, frame([s * .7, .45, 2], [s * .7, 0, 1]), R3([[.83, .43], [.78, .43], [.7, .43], [.55, .43], [.37, .43]], s), .003);
  });
  seam(shell, frame([0, .57, -2.2], [0, 0, -1]), F3([-.68, -.6, -.4, -.2, 0, .2, .4, .6, .68].map(x => [x, .565])), .0028);
  add(shell, M.paint); add(cbox(1.24, .04, 3.2), M.black, 0, .22, 0); add(cbox(1.0, .03, .3), M.black, 0, .23, -1.75);

  // roof, screen, side and rear windows
  const C = S.canopy({ bw, yb, yr, n: 6, bow: z => -.2 * clamp((-z + .1) / .5, 0, 1), z: [-.98, 1.98] }); let roof = C.g; const on = P => P.map(([x, z]) => [x, C.Y(x, z), z]), both = P => [...P, ...P.filter(p => p[0]).reverse().map(([x, z]) => [-x, z])];
  { const F = frame([0, 1.05, -.55], [0, .87, -.5]), o = opening(roof, F, outline(F, soft(on(both([[.35, -.79], [.57, -.72], [.695, -.61], [.62, -.36], [.555, -.18], [.3, -.245]])), 2, .2)), .04, .3); roof = o.g; add(o.piece, M.glass, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .012, .003); }
  { const F = frame([0, 1.1, 1.1], [0, .92, .37]), o = opening(roof, F, outline(F, soft(on(both([[.4, .82], [.47, .84], [.42, 1.2], [.385, 1.37], [.3, 1.43]])), 2, .2)), .04, .3); roof = o.g; add(o.piece, M.tint, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .014, .003); }
  sides(s => { const F = frame([s * .66, 1.03, .1], [s, .3, 0]); for (const P of [[[-.52, .892], [-.4, .975], [-.25, 1.065], [-.1, 1.14], [.03, 1.185], [.2, 1.2], [.4, 1.187], [.575, 1.148], [.462, .892]], [[.485, .893], [.6, 1.142], [.74, 1.108], [.84, 1.066], [.862, 1.035], [.8, .975], [.71, .92], [.62, .895]]]) { const X = P.map(([z, y]) => { let x = bw(z); while (C.Y(x, z) < y && x > .3) x -= .002; return [s * x, y, z]; }), o = opening(roof, F, outline(F, soft(X, 1, .2)), .03, .2); roof = o.g; add(o.piece, M.glass, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .011, .003); }
    seam(roof, frame([s * .5, 1.2, .4], [0, 1, .0001]), curvePts([[s * .57, 1.2, -.2], [s * .535, 1.25, 0], [s * .515, 1.25, .4], [s * .51, 1.2, .75], [s * .49, 1.1, 1.2], [s * .455, 1, 1.5]]), .004);
    add(bar([[s * .1, .905, -.83], [s * .3, .915, -.8], [s * .52, .925, -.715]], .014, .016), M.trim); });
  seam(roof, frame([0, 1.25, .7], [0, 1, .3]), [-.5, -.25, 0, .25, .5].map(x => [x, C.Y(x, .7), .7])); add(roof, M.paint);
  S.mirrorsAt(.855, .945, -.4, .105, .062);

  // badges and plates
  const crest = canvasTex(128, 160, (c, w, h) => { c.beginPath(); c.moveTo(8, 8); c.lineTo(120, 8); c.lineTo(120, 90); c.quadraticCurveTo(112, 136, 64, 154); c.quadraticCurveTo(16, 136, 8, 90); c.closePath(); c.fillStyle = '#d9b24a'; c.fill(); c.lineWidth = 7; c.strokeStyle = '#8a6a1c'; c.stroke(); c.save(); c.clip(); c.fillStyle = '#b3202a'; for (const [x, y] of [[64, 34], [8, 88]]) for (let i = 0; i < 3; i++) c.fillRect(x, y + i * 18, 56, 9); c.restore(); c.fillStyle = '#e5c25a'; c.fillRect(42, 58, 44, 50); c.fillStyle = '#15120c'; c.beginPath(); c.ellipse(64, 84, 9, 18, .3, 0, 7); c.fill(); });
  decal(shell, frame([0, H(0, -1.99), -1.99], [0, .95, -.3]), .055, .068, crest);
  { const z = 1.74, G = frame([0, C.Y(0, z), z], [0, .9, .42]); decal(roof, G, .36, .066, canvasTex(720, 132, (c, w, h) => { c.fillStyle = '#d5dade'; c.font = 'italic 700 118px "Brush Script MT", "Snell Roundhand", "Segoe Script", cursive'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Cayman', w / 2, h * .5, w - 20); })); }
  S.plates(.345, -2.262, .49, 2.1); add(new THREE.PlaneGeometry(1.3, .5).rotateX(-1.2).deleteAttribute('uv'), M.carpet, 0, .92, .98);

  S.wheelSet([1.49, 1.534], .222, [.103, .118], (r, h) => { const L = []; for (let i = 0; i < 5; i++) for (const o of [-1, 1]) L.push([plate([[-.012, .04], [.012, .04], [.0125, r * .97], [-.0125, r * .97]], .022, .006), new THREE.Matrix4().makeRotationX(i * 1.2566 + o * .13).multiply(at(h * .72, 0, 0, 0, Math.PI / 2, 0)).multiply(at(0, 0, 0, .05, 0, 0))]); return L; });
  const c = S.cabin({ D: .36, hip: .4, seatZ: .27, dashZ: -.42, dashY: .81, wheel: [.79, -.13], back: .72, belt: .885, wide: .715, tunnel: .42, sixty: 300, red: 7300, max: 8 });
  S.inside(cbox(.9, .02, .6), M.liner, 0, 1.225, .24);
  return S.finish(c, { eye: [.36, 1.06, .17], L: 2.415, seat: { hip: [.445, .3], pedal: [.29, -.42] } });
}

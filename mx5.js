// Mazda MX-5, first generation (NA, 1989 to 1997), traced from side, top, front and rear blueprints: 3.975 m long, 1.675 m wide, 2.265 m between the axles. Roof down, headlights that pop up.
import * as THREE from 'three';
import { smooth, frame, out, outline, cbox, plate, canvasTex, bar, at, sheet, crease, lerp, clamp, bell, lathe, soft, materials, workshop, ends } from './coachwork.js';

const AX = [-1.14, 1.125], WR = .289;
const PLAN = [[0, -1.955], [.2, -1.945], [.33, -1.918], [.45, -1.872], [.57, -1.8], [.67, -1.705], [.745, -1.59], [.795, -1.44], [.825, -1.2], [.834, -.9], [.835, 0], [.838, .7], [.836, 1.1], [.812, 1.42], [.755, 1.68], [.69, 1.83], [.59, 1.93], [.42, 1.985], [.2, 2.012], [0, 2.02]];
const hc = smooth([[-2.0, .5], [-1.95, .52], [-1.85, .572], [-1.7, .632], [-1.5, .692], [-1.3, .745], [-1.1, .785], [-.9, .812], [-.6, .828], [-.3, .815], [.1, .803], [.6, .812], [.9, .84], [1.2, .87], [1.5, .858], [1.8, .825], [1.95, .8], [2.03, .782]]);
const drop = smooth([[-2.0, .0], [-1.8, .05], [-1.5, .055], [-1.1, .06], [-.7, .06], [-.3, .035], [.5, .03], [1.0, .065], [1.3, .085], [1.7, .07], [2.0, .04]]);
const H = (x, z) => { const q = clamp((Math.abs(x) - .08) / .7, 0, 1.1); return hc(z) - drop(z) * q * q + .018 * clamp(1.3 - Math.hypot(x / .19, (z + 1.02) / .34), 0, 1) ** .7 * (z < -.6 ? 1 : 0); };

export function makeMX5() {
  const M = materials(0xa50f17, { metalness: .08, roughness: .3 }), S = workshop(M, AX, WR), { add, sides, opening, recess, edge, decal, seam, curvePts, grille } = S; M.reg = 'MXA 516'; M.black2 = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 1, side: THREE.DoubleSide });
  let shell = S.skin({ plan: PLAN, fan: [-1.35, 1.5], H, Rx: smooth([[-1.96, .09], [-1.7, .14], [-1.3, .19], [-.9, .18], [-.4, .13], [.5, .12], [1.0, .17], [1.5, .17], [1.8, .11], [2.02, .04]]), Ry: smooth([[-1.96, .075], [-1.7, .11], [-1.3, .15], [-.9, .16], [-.4, .13], [.5, .13], [1.0, .16], [1.5, .15], [1.8, .08], [2.02, .035]]),
    low: smooth([[-1.96, .205], [-1.5, .2], [.8, .2], [1.4, .215], [1.8, .225], [2.02, .235]]), tuck: (y, z) => { const k = clamp((.4 - y) / .2, 0, 1), up = clamp((y - .5) / .3, 0, 1); return k * k * (z < -1.6 ? .1 : z > 1.6 ? .06 : .05) + up * up * (z > 1.7 ? .06 : .012) + .008 * bell(y, .458, .008) * (z < -1.3 || z > 1.2 ? 1 : 0); }, hole: (x, z) => x < .665 && z > -.5 && z < .74 });
  const { fz, rz, F3, R3 } = ends(PLAN); shell = S.arches(shell, .335, .815);

  // front: the oval mouth, combined lamps, lids of the pop-up headlights
  { const F = frame([0, .3, -1.95], [0, 0, -1]); shell = grille(shell, F, Array.from({ length: 36 }, (_, i) => { const a = i / 36 * 6.2832, c = Math.cos(a), n = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** .72 * .39, Math.sign(n) * Math.abs(n) ** .8 * .06 + .006]; }), { bars: 1, depth: .1, frameM: M.paint }); }
  const pods = [], lamps = [], TH = .66;
  sides(s => {
    { const F = frame([s * .5, .532, fz(.5)], [s * .55, .3, -1]), o = opening(shell, F, soft(outline(F, F3([[.345, .505], [.36, .56], [.52, .565], [.655, .545], [.67, .512], [.6, .503]], s)), 2, .2), .015, .3); shell = o.g; const m = Math.sign(F.u.x) * s > 0 ? 1 : -1, cutX = m * .02, q = S.opening(o.piece, F, [[cutX, -.2], [m * .4, -.2], [m * .4, .2], [cutX, .2]], .05, .3); add(q.piece, M.amber); add(q.g, M.clear); edge(F, o.loop, M.black, .004, .003); }
    { const F = frame([s * .815, .525, -.64], [s, 0, 0]), o = opening(shell, F, Array.from({ length: 16 }, (_, i) => [Math.cos(i / 8 * Math.PI) * .024, Math.sin(i / 8 * Math.PI) * .024]), .02); shell = o.g; add(o.piece, M.amber); edge(F, o.loop, M.trim, .003, .002); }
    const zb = -1.435, F = frame([0, .68, 0], [0, 1, .0001]), P = soft([[.37, -1.725], [.5, -1.71], [.645, -1.672], [.672, -1.55], [.68, zb], [.42, zb], [.375, -1.47]].map(([x, z]) => [s * x, .7, z]), 1, .12), o = opening(shell, F, outline(F, P), .03, .13); shell = o.g; recess(F, o.loop, .1, M.black, -.002);
    const pod = new THREE.Group(), y0 = H(.52, zb) - .012; pod.position.set(0, y0, zb); S.body.add(pod); o.piece.translate(0, -y0, -zb); add(o.piece, M.paint, 0, 0, 0, 0, 0, 0, pod);
    { const g = new THREE.Group(); g.position.set(s * .525, -.092, -.14); g.rotation.x = -TH; pod.add(g); const l = q => lathe(q, 30).rotateX(-Math.PI / 2), p = (a, m, z = 0) => add(a, m, 0, 0, z, 0, 0, 0, g); p(cbox(.24, .165, .08, .02), M.trim, .05); p(l([[.086, -.004], [.09, .008], [.083, .012], [.08, 0]]), M.chrome); p(l([[.082, 0], [.07, -.02], [.03, -.035], [0, -.036]]), M.refl); p(l([[.045, -.026], [.036, -.008], [0, -.002]]), M.bulb); p(l([[.082, .003], [.05, .013], [0, .017]]), M.lens); }
    pods.push(pod); lamps.push(pod.children[1]);
  });
  // rear: oval lamps round the corner, plate between them, one pipe on the right
  sides(s => { const F = frame([s * .55, .642, rz(.55)], [s * .5, .05, 1]), P = [[.335, .6, 0], [.33, .655, 0], [.37, .7, 0], [.46, .717, 0], [.6, .717, 0], [.7, .7, 0], [.735, .65, 0], [.725, .585, 0], [.66, .567, 0], [.42, .565, 0]].map(([x, y]) => [s * x, y, rz(x)]), o = opening(shell, F, soft(outline(F, P), 2, .2), .02, .3); shell = o.g; add(o.piece, M.tail); edge(F, o.loop, M.black, .006, .004);
    const e = Math.sign(F.u.x * s) || 1; for (const [a, r, m] of [[-.105, .042, M.clear], [.035, .05, M.amber]]) { S.put(F, lathe([[r, 0], [r * .8, .008], [0, .011]], 26).rotateX(Math.PI / 2), m, e * a, .0, o.d(e * a, 0) + .001); S.put(F, lathe([[r + .006, 0], [r + .004, .006], [r, .006]], 26).rotateX(Math.PI / 2), M.tail, e * a, 0, o.d(e * a, 0) + .002); } });
  { const F = frame([0, .61, 2.02], [0, 0, 1]), o = opening(shell, F, outline(F, soft(R3([[-.29, .53], [.29, .53], [.29, .685], [-.29, .685]]), 2, .1)), .03); shell = o.g; recess(F, o.loop, .022, M.paint, -.008); }
  { const l = q => lathe(q, 26).rotateX(Math.PI / 2); add(l([[.03, -.2], [.034, 0], [.034, .05], [.029, .052], [.027, 0]]), M.chrome, .5, .235, 1.95); add(cbox(.7, .1, .24, .04), M.trim, .12, .235, 1.72); }
  add(cbox(1.1, .04, 3.0), M.black, 0, .215, 0);

  // panel gaps, chrome handles, sills
  const FT = frame([0, .8, 0], [0, 1, .0001]), band = (x, P) => P.map(([z, y]) => [x, y, z]);
  sides(s => {
    const X = s * .835, F = frame([X, .5, .1], [s, 0, 0]);
    seam(shell, F, band(X, [[-.445, .79], [-.49, .69], [-.515, .56], [-.522, .45], [-.512, .34], [-.49, .255]])); seam(shell, F, band(X, [[-.49, .255], [.52, .255], [.585, .38], [.625, .5], [.637, .62], [.622, .74], [.6, .8]])); for (const [a, b] of [[-1.72, -1.49], [1.47, 1.8]]) seam(shell, F, band(X, [[a, .457], [b, .457]]), .004);
    { const G = frame([X, .665, .5], [s, 0, 0]), pill = (a, b) => Array.from({ length: 28 }, (_, i) => { const t = i / 28 * 6.2832, c = Math.cos(t); return [Math.sign(c) * Math.abs(c) ** .5 * a, Math.sin(t) * b]; }), o = opening(shell, G, pill(.066, .024), .015); shell = o.g; recess(G, o.loop, .016, M.black, -.003); edge(G, o.loop, M.chrome, .006, .004); add(bar(Array.from({ length: 7 }, (_, k) => { const a = (k / 3 - 1) * .05; return out(G, [a, -.004, o.d(a, 0) + .003 + .005 * (1 - (k / 3 - 1) ** 2)]); }), .022, .008), M.chrome); }
    add(crease(sheet([-.8, -.74, .7, .765].map((z, i) => [[.78, .25], [.822, .235], [.832, .195], [.815, .16], [.7, .155]].map(([x, y]) => [s * (i % 3 ? x : x - .02), y, z]))), 24), M.paint);
    seam(shell, FT, curvePts([[s * .635, .8, -1.68], [s * .66, .8, -1.5], [s * .69, .8, -1.1], [s * .7, .8, -.75], [s * .69, .8, -.5]])); seam(shell, FT, curvePts([[s * .565, .8, 1.36], [s * .565, .8, 1.6], [s * .55, .8, 1.83]]));
  });
  seam(shell, FT, curvePts([[-.64, .8, -1.69], [-.4, .8, -1.735], [0, .8, -1.75], [.4, .8, -1.735], [.64, .8, -1.69]])); seam(shell, FT, curvePts([[-.565, .8, 1.36], [-.3, .8, 1.395], [0, .8, 1.405], [.3, .8, 1.395], [.565, .8, 1.36]])); seam(shell, FT, curvePts(Array.from({ length: 13 }, (_, i) => [-.655 + Math.cos(i / 6 * Math.PI) * .07, .8, 1.42 + Math.sin(i / 6 * Math.PI) * .07]), 40), .0028);
  seam(shell, frame([0, .457, -1.95], [0, 0, -1]), F3([-.66, -.55, -.35, -.15, .15, .35, .55, .66].map(x => [x, .457])), .004); seam(shell, frame([0, .5, 2.0], [0, 0, 1]), R3([-.68, -.5, -.25, 0, .25, .5, .68].map(x => [x, .5])), .0045);
  add(shell, M.paint);

  // windscreen in its black frame
  { const base = t => { const x = t * .7; return [x, H(x, -.6) - .014 - .02 * t * t, -.655 + .27 * t * t]; }, head = t => { const x = t * .56, e = Math.max(0, Math.abs(t) - .8) / .2; return [x, 1.185 - .025 * t * t - .015 * e * e, -.055 + .09 * t * t]; }, N = 16, rows = Array.from({ length: 9 }, (_, i) => Array.from({ length: N + 1 }, (_, j) => { const t = j / N * 2 - 1, a = base(t), b = head(t), k = i / 8; return a.map((v, c) => lerp(v, b[c], k) + (c === 1 ? .012 * Math.sin(k * Math.PI) : 0)); }));
    add(crease(sheet(rows), 60), M.glass, 0, 0, 0, 0, 0, 0, S.glassG); for (const p of [rows.map(r => r[N]), rows.map(r => r[0])]) add(bar(p, .03, .04, [1, 0, 0]), M.trim); add(bar(rows[8], .036, .036), M.trim); add(bar(rows[0].slice(1, -1).map(p => [p[0], p[1] + .006, p[2] - .004]), .014, .02), M.trim);
    sides(s => add(bar([[s * .06, .845, -.7], [s * .28, .85, -.65], [s * .5, .838, -.54]], .012, .014), M.trim)); add(cbox(.2, .055, .03, .014), M.dash, 0, 1.115, -.02); }
  // small windows behind the frame, folded roof
  sides(s => add(sheet([[[s * .665, .8, -.3], [s * .665, .8, -.12]], [[s * .56, 1.13, .02], [s * .565, 1.12, .045]]]), M.glass, 0, 0, 0, 0, 0, 0, S.glassG));
  { const R = [.7, .75, .85, 1.0, 1.14, 1.25].map((z, i) => Array.from({ length: 13 }, (_, j) => { const t = j / 6 - 1, x = t * lerp(.67, .56, (i / 5) ** 2); return [x, H(x, z) + [-.03, .035, .05, .04, .02, -.004][i] * (1 - t ** 6), z]; })); add(crease(sheet(R), 40), M.black2); }
  S.mirrorsAt(.86, .872, -.06, .088, .058);

  const word = (t, f = 'italic 900 100px Arial') => canvasTex(600, 120, (c, w, h) => { c.fillStyle = '#eef1f4'; c.font = f; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, h * .54, w - 20); });
  decal(shell, frame([-.45, .535, 1.99], [0, 0, 1]), .13, .028, word('mazda', '900 110px Arial')); decal(shell, frame([.45, .535, 1.99], [0, 0, 1]), .12, .026, word('MX-5'));
  decal(shell, frame([0, H(0, -1.84), -1.84], [0, .85, -.5]), .07, .042, canvasTex(160, 96, (c, w, h) => { c.lineWidth = 9; c.strokeStyle = '#e9edf0'; c.beginPath(); c.ellipse(80, 48, 70, 40, 0, 0, 7); c.stroke(); c.beginPath(); c.ellipse(80, 48, 26, 26, 0, 0, 7); c.stroke(); }));
  S.plates(.405, -1.968, .61, 2.012);

  S.wheelSet([1.41, 1.43], .18, [.09, .09], (r, h) => Array.from({ length: 7 }, (_, i) => [plate([[-.03, .035], [.03, .035], [.019, r * .6], [.026, r * .97], [-.026, r * .97], [-.019, r * .6]], .024, .008), new THREE.Matrix4().makeRotationX(i / 7 * 6.2832).multiply(at(h * .7, 0, 0, 0, Math.PI / 2, 0)).multiply(at(0, 0, 0, .05, 0, 0))]));
  const c = S.cabin({ D: .35, hip: .34, seatZ: .33, dashZ: -.36, dashY: .765, floor: .17, wheel: [.725, -.08], back: .72, belt: .79, wide: .69, front: -.45, tunnel: .4, gear: .04, sixty: 220, red: 7200, max: 8, needle: '#ff6a2a' });
  let up = 0; const move = (_, a) => { up += ((a.lights ? 1 : 0) - up) * (a.still ? 1 : .14); for (const p of pods) p.rotation.x = up * TH; for (const l of lamps) l.visible = up > .12; };
  return Object.assign(S.finish(c, { eye: [.35, 1.01, .24], L: 2.265, seat: { hip: [.385, .36], pedal: [.26, -.38] }, live: pods, move }), { pop: { pods, lamps, angle: TH } });   // pop: multi.js lifts the lamps of a friend's car
}

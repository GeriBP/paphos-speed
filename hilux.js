// Toyota Hilux 3.0 D-4D Double Cab (2011 to 2015), traced from side, front and rear blueprints and photos: 5.260 m long, 1.835 m wide, 1.860 m high, 3.085 m between the axles.
// The cargo bed is really open: friends can ride in it. The places are listed in `bed` at the end of this file.
import * as THREE from 'three';
import { smooth, frame, out, outline, cbox, plate, canvasTex, bar, at, sheet, crease, lerp, clamp, bell, lathe, soft, materials, workshop, ends } from './coachwork.js';
import * as fine from './fine.js';

const AX = [-1.5425, 1.5425], WR = .384, TOP = 1.355, FLOOR = .8;          // TOP: upper edge of the bed's walls, FLOOR: its floor
const PLAN = [[0, -2.3], [.3, -2.29], [.5, -2.25], [.65, -2.165], [.74, -2.04], [.785, -1.88], [.805, -1.65], [.815, -1.2], [.815, -.4], [.815, .4], [.815, 1.2], [.815, 2.0], [.814, 2.5], [.805, 2.64], [.775, 2.69], [.7, 2.71], [.4, 2.716], [0, 2.718]];
const hc = smooth([[-2.36, 1.17], [-2.25, 1.23], [-2.12, 1.285], [-1.9, 1.33], [-1.65, 1.362], [-1.2, 1.38], [-1.05, 1.355], [-.8, 1.3], [0, 1.3], [.95, 1.32], [1.1, TOP], [2.8, TOP]]);
const drop = smooth([[-2.36, .0], [-2.1, .025], [-1.8, .05], [-1.2, .07], [-.9, .05], [-.6, 0], [2.8, 0]]);
const H = (x, z) => { const a = Math.abs(x); return hc(z) - drop(z) * clamp((a - .42) / .36, 0, 1.1) ** 1.3 + (z < -1 ? .012 * clamp((.52 - a) / .06, 0, 1) : 0); };
const step = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export function makeHilux() {
  const M = materials(0xdfe2e4, { metalness: .06, roughness: .3 }), S = workshop(M, AX, WR), { add, sides, opening, recess, edge, decal, seam, curvePts, headlamp, grille } = S; M.reg = 'KXH 384';
  const liner = new THREE.MeshStandardMaterial({ color: 0x1b1d20, roughness: .82, side: THREE.DoubleSide });
  const flare = (y, z) => { let f = 0; for (const a of AX) f = Math.max(f, 1 - step(.54, .72, Math.hypot(z - a, Math.max(0, y - WR)))); return f; };
  let shell = S.skin({ plan: PLAN, fan: [-1.75, 2.45], H, ns: 26, Rx: smooth([[-2.36, .07], [-2.0, .09], [-1.5, .09], [-.9, .05], [1.0, .045], [2.5, .04], [2.72, .025]]), Ry: smooth([[-2.36, .06], [-2.0, .08], [-1.5, .08], [-.9, .05], [1.0, .045], [2.5, .04], [2.72, .025]]),
    low: smooth([[-2.4, .42], [-2.0, .41], [-1.0, .45], [1.0, .45], [2.1, .46], [2.45, .5], [2.72, .56]]),
    tuck: (y, z) => { const fr = clamp((-z - 1.86) / .3, 0, 1), re = step(2.5, 2.68, z), low = clamp((.58 - y) / .15, 0, 1); return -.06 * (1 - step(1.02, 1.29, y)) * (1 - re) - .043 * flare(y, z) * (1 - re) + low * low * (.035 + .05 * fr) - .1 * fr * step(.94, .885, y) - .008 * step(.745, .72, y) * (1 - fr) * (1 - re) * (1 - flare(y, z)); },
    hole: (x, z) => x < .72 && z > -.98 && z < 2.63 });
  const { fz, rz, F3, R3 } = ends(PLAN); shell = S.arches(shell, .49, .915, M.trim);
  const zf = (x, y) => fz(x) - .06 - .1 * step(.94, .885, y);              // depth of the nose at a point

  // the picture on the rear lamps, u from the tailgate to the side: red, a silver strip, clear indicator, red
  const lampTex = lit => canvasTex(320, 768, (c, w, h) => {
    c.fillStyle = lit ? '#000' : '#a80d19'; c.fillRect(0, 0, w, h); const box = (x, y, a, b, f) => { c.beginPath(); c.roundRect(w * x, h * y, w * a, h * b, 16); c.fillStyle = f; c.fill(); }, glow = (x, y, r, a, b) => { const g = c.createRadialGradient(w * x, h * y, 5, w * x, h * y, r); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
    box(.06, .03, .86, .19, glow(.5, .12, 170, lit ? '#fff' : '#e23640', lit ? '#381010' : '#a90e1a')); box(.06, .245, .86, .165, glow(.5, .33, 170, lit ? '#fff' : '#ea4048', lit ? '#381010' : '#b01220')); box(.06, .79, .86, .18, glow(.5, .88, 160, lit ? '#a55' : '#d92a35', lit ? '#200808' : '#a50d19')); if (lit) return;
    { const g = c.createLinearGradient(0, h * .43, 0, h * .49); g.addColorStop(0, '#f2f4f5'); g.addColorStop(1, '#969ca1'); c.fillStyle = g; c.fillRect(0, h * .435, w, h * .05); } { const g = c.createLinearGradient(0, h * .52, 0, h * .76); g.addColorStop(0, '#eceae8'); g.addColorStop(.5, '#a5a9ac'); g.addColorStop(1, '#dddbd8'); box(.06, .515, .86, .25, g); }
    c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) if ((i + j) % 2) c.fillRect(w * (.08 + i * .092), h * (.525 + j * .046), w * .09, h * .044); c.fillStyle = 'rgba(80,84,88,.45)'; c.beginPath(); c.arc(w * .45, h * .64, 52, 0, 7); c.fill(); c.fillStyle = '#d68f55'; c.beginPath(); c.arc(w * .45, h * .64, 26, 0, 7); c.fill();
    fine.ribs(c, 0, 0, w, h * .42, 12, 12); fine.ribs(c, 0, h * .78, w, h * .22, 12, 12);
  }), lens = lampTex(false), shine = lampTex(true);

  // front: a wide chrome frame with four bars and the badge, a lower intake, fog lamps
  { const F = frame([0, 1.03, -2.34], [0, .1, -1]), P = [[-.475, 1.135], [-.455, 1.03], [-.4, .93], [-.34, .915], [.34, .915], [.4, .93], [.455, 1.03], [.475, 1.135], [.3, 1.15], [0, 1.155], [-.3, 1.15]], o = opening(shell, F, soft(outline(F, P.map(([x, y]) => [x, y, zf(x, y)])), 1, .16), .025, .3); shell = o.g; recess(F, o.loop, .07, M.black); edge(F, o.loop, M.chrome, .03, .012); for (let k = -10; k <= 10; k++) { const a = k * .041, Y = o.loop.flatMap((p, i) => { const q = o.loop[(i + 1) % o.loop.length]; return (p[0] - a) * (q[0] - a) <= 0 && p[0] !== q[0] ? [lerp(p[1], q[1], (a - p[0]) / (q[0] - p[0]))] : []; }); if (Y.length > 1) add(bar([Math.min(...Y), Math.max(...Y)].map(b => out(F, [a, b, o.d(a, b) - .045])), .005, .01, [1, 0, 0]), M.mesh); }
    const ys = o.loop.map(p => p[1]), a = Math.min(...ys), b = Math.max(...ys); for (let i = 1; i <= 4; i++) { const y = lerp(a, b, i / 4.9), X = o.loop.flatMap((p, k) => { const q = o.loop[(k + 1) % o.loop.length]; return (p[1] - y) * (q[1] - y) <= 0 && p[1] !== q[1] ? [lerp(p[0], q[0], (y - p[1]) / (q[1] - p[1]))] : []; }), l = Math.min(...X), r = Math.max(...X); add(bar(Array.from({ length: 13 }, (_, k) => { const x = lerp(l, r, k / 12); return out(F, [x, y, o.d(x, y) - .02]); }), .024, .02), M.silver); }
    const T = (sx, sy, y = 0) => { const g = new THREE.TorusGeometry(.05, .008, 8, 28).scale(sx, sy, 1); g.deleteAttribute('uv'); S.put(F, g, M.chrome, 0, .012 + y, o.d(0, .012) + .012); }; S.put(F, plate(Array.from({ length: 24 }, (_, i) => [Math.cos(i / 12 * Math.PI) * .094, Math.sin(i / 12 * Math.PI) * .066]), .012, .004), M.trim, 0, .012, o.d(0, .012)); T(1.75, 1.2); T(.6, .95, -.006); T(1.15, .46, .024); }
  { const F = frame([0, .62, -2.46], [0, 0, -1]); shell = grille(shell, F, soft([[-.46, .07], [-.43, -.055], [-.38, -.075], [.38, -.075], [.43, -.055], [.46, .07]], 1, .2), { bars: 5, frameM: M.trim }); for (let k = -5; k <= 5; k++) add(cbox(.006, .13, .01, .002), M.mesh, k * .078, .617, fz(k * .078) - .125); }
  add(cbox(1.2, .035, .3, .01), M.trim, 0, .405, -2.15, .25);
  sides(s => {
    { const F = frame([s * .68, .61, zf(.68, .6)], [s * .55, 0, -1]), o = opening(shell, F, soft([[-.13, -.05], [.09, -.062], [.12, 0], [.09, .062], [-.13, .05]], 2, .2), .02); shell = o.g; recess(F, o.loop, .04, M.trim, -.006); edge(F, o.loop, M.trim, .006, .003); const l = q => lathe(q, 24).rotateX(Math.PI / 2), x = .03, d = o.d(x, 0); S.put(F, l([[.062, 0], [.056, .008], [.047, .004], [.046, -.01]]), M.chrome, x, 0, d - .012); for (const [g, m] of fine.lamp(.042, 1)) S.put(F, g, M[m], x, 0, d - .03); S.put(F, l([[.046, .001], [.03, .007], [0, .01]]), M.lens, x, 0, d - .01); for (const b of [-.026, 0, .026]) S.put(F, cbox(.085, .005, .02, .002), M.trim, -.085 * Math.sign(F.u.x) * s, b, d - .025); }
    const C = [[.5, .955, -2.31], [.497, 1.15, -2.28], [.6, 1.185, -2.21], [.76, 1.2, -2.0], [.85, 1.185, -1.84], [.872, 1.12, -1.86], [.868, 1.0, -1.97], [.8, .945, -2.1], [.66, .935, -2.24]].map(([x, y, z]) => [s * x, y, z]), G = frame([s * .7, 1.06, -2.15], [s * .6, .1, -.8]), on = P => outline(G, P)[0];
    { const [a0, a1] = [on([[s * .46, 1.05, -2.3]])[0], on([[s * .9, 1.05, -1.85]])[0]]; shell = headlamp(shell, G, soft(outline(G, C), 1, .1), [[...on([[s * .655, 1.055, -2.175]]), .078, 1], [...on([[s * .8, 1.08, -2.01]]), .046, 0]], M.refl, .06, (F, fl) => { S.put(F, plate(soft([[-.028, -.05], [.028, -.045], [.03, .05], [-.026, .045]]), .008, .003), M.amber, ...on([[s * .855, 1.095, -1.945]]), fl + .01); }, [[.03, .032, a0, a1]]); }
    add(plate(soft([[-.055, -.012], [.055, -.012], [.055, .012], [-.055, .012]]), .012, .003), M.trim, s * .66, .885, zf(.66, .87) - .004, 0, s * -.5);
  });

  // bonnet: intake for the intercooler, shut lines, wipers
  { const X = Array.from({ length: 21 }, (_, i) => (i / 10 - 1) * .27), R = []; for (let k = 0; k <= 16; k++) { const t = k / 16, z = lerp(-1.86, -1.24, t); R.push(X.map(x => { const e = 1 - step(.19, .27, Math.abs(x)); return [x, H(x, z) - .003 + .052 * e * (k ? 1 - step(.35, 1, t) : .96), z + (k ? 0 : .012)]; })); } add(crease(sheet(R), 40), M.paint); add(cbox(.4, .034, .012, .005), M.black, 0, H(0, -1.86) + .024, -1.862); add(bar([-.2, 0, .2].map(x => [x, H(0, -1.86) + .024, -1.87]), .007, .006), M.trim); }
  const FT = frame([0, 1.3, 0], [0, 1, .0001]);
  sides(s => { seam(shell, FT, curvePts([[s * .715, 1.33, -1.08], [s * .725, 1.31, -1.5], [s * .7, 1.27, -1.85], [s * .6, 1.23, -2.1], [s * .4, 1.2, -2.24], [0, 1.2, -2.262]], 40), .004); add(bar([[s * .06, 1.402, -1.13], [s * .34, 1.41, -1.1], [s * .6, 1.4, -1.02]], .015, .016), M.trim); });

  // cabin
  const bw = smooth([[-1.2, .72], [-1.0, .765], [-.6, .782], [1.0, .782], [1.12, .77]]), yb = smooth([[-1.2, 1.29], [-.9, 1.285], [0, 1.275], [1.0, 1.29], [1.12, 1.29]]);
  const yr = smooth([[-1.24, 1.3], [-1.16, 1.375], [-1.0, 1.478], [-.8, 1.603], [-.6, 1.722], [-.46, 1.798], [-.33, 1.832], [-.1, 1.85], [.3, 1.86], [.8, 1.858], [.94, 1.848], [.985, 1.82], [1.01, 1.765], [1.045, 1.62], [1.08, 1.45], [1.115, 1.28]]);
  const C = S.house({ bw, yb, yr, tw: smooth([[-1.2, .63], [-.3, .62], [.8, .605], [1.12, .6]]), top: 1.85, lean: 1.35, cr: .02, r: .06, bow: z => lerp(-.09, .02, clamp((z + .4) / 1.2, 0, 1)), z: [-1.16, 1.105], fine: .9 }); let roof = C.g;
  { const F = frame([0, 1.58, -.8], [0, .856, -.517]), P = [[0, -1.115], [.38, -1.09], [.645, -1.0], [.66, -.96], [.62, -.72], [.58, -.52], [.54, -.475], [.3, -.5], [0, -.51]], o = opening(roof, F, outline(F, soft([...P, ...P.filter(p => p[0]).reverse().map(([x, z]) => [-x, z])].map(([x, z]) => [x, C.Y(x, z), z]), 1, .2)), .04, .3); roof = o.g; add(o.piece, M.glass, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .014, .003); }
  { const F = frame([0, 1.57, 1.05], [0, .2, 1]), P = [[0, 1.4], [.6, 1.4], [.63, 1.43], [.565, 1.735], [.53, 1.765], [0, 1.775]], o = opening(roof, F, outline(F, soft([...P, ...P.filter(p => p[0]).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => C.at(x, y, .96, 1.11)), 1, .2)), .03, .2); roof = o.g; add(o.piece, M.tint, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .014, .003); }
  sides(s => {
    const F = frame([s * .74, 1.55, .1], [s, .28, 0]), on = (z, y, o = 0) => [s * (C.W(z, y) + o), y, z];
    for (const [P, m] of [[[[-.9, 1.33], [-.82, 1.42], [-.68, 1.53], [-.5, 1.635], [-.34, 1.7], [-.15, 1.742], [.03, 1.752], [-.012, 1.345]], M.glass], [[[.145, 1.352], [.165, 1.758], [.86, 1.768], [.885, 1.745], [.862, 1.4], [.8, 1.372]], M.tint]]) { const o = opening(roof, F, outline(F, soft(P.map(([z, y]) => on(z, y)), 1, .13)), .03, .2); roof = o.g; add(o.piece, m, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .013, .003); }
    add(bar([[.098, 1.77], [.078, 1.55], [.066, 1.33]].map(([z, y]) => on(z, y, .001)), .085, .006, [0, 0, 1]), M.trim);
    seam(roof, F, [on(.94, 1.3), on(.952, 1.5), on(.958, 1.7), on(.93, 1.79), on(.5, 1.795), on(.1, 1.79), on(-.2, 1.775), on(-.42, 1.72)], .004);
    add(bar([[-.4, 1.84], [.2, 1.866], [.85, 1.862]].map(([z, y]) => [s * .53, y - .004, z]), .014, .008), M.trim);
  });
  add(roof, M.paint);
  { const g = new THREE.CylinderGeometry(.0025, .0035, .55, 6); g.deleteAttribute('uv'); add(g, M.trim, -.66, 1.6, -.93, -.5); }

  // doors, handles, side steps, mud flaps, badges
  const band = (x, P) => P.map(([z, y]) => [x, y, z]);
  sides(s => {
    const X = s * .875, F = frame([X, .9, 0], [s, 0, 0]);
    seam(shell, F, band(X, [[-1.0, 1.31], [-1.016, 1.2], [-1.016, .9], [-.99, .7], [-.95, .565], [-.9, .555], [.86, .555], [.905, .6], [.95, .74], [.965, .95], [.955, 1.3]])); seam(shell, F, band(X, [[.072, 1.31], [.07, .9], [.082, .555]])); seam(shell, F, band(X, [[1.098, 1.35], [1.1, .9]]), .009);
    for (const [z, y] of [[-.09, 1.155], [.79, 1.185]]) { const G = frame([X, y, z], [s, 0, 0]), o = opening(shell, G, soft([[-.07, -.043], [.07, -.043], [.07, .043], [-.07, .043]], 2, .25), .02); shell = o.g; recess(G, o.loop, .022, M.black, -.005); add(bar(Array.from({ length: 9 }, (_, k) => { const a = (k / 4 - 1) * .11; return out(G, [a, 0, o.d(0, 0) + .012 + .012 * (1 - (k / 4 - 1) ** 4)]); }), .032, .015), M.chrome); }
    if (s < 0) { const G = frame([X, 1.09, 1.26], [s, 0, 0]); seam(shell, G, curvePts([[-.09, -.07], [-.09, .06], [-.065, .085], [.065, .085], [.09, .06], [.09, -.06], [.065, -.085], [-.065, -.085], [-.09, -.055]].map(([a, b]) => [X, 1.09 + b, 1.26 + a]), 40), .003); }
    decal(shell, frame([X, 1.085, -.88], [s, 0, 0]), .2, .04, canvasTex(600, 120, (c, w, h) => { c.fillStyle = '#3a3f45'; c.font = 'italic 900 104px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('HILUX', w / 2, h * .54, w - 20); }));
    { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.7, .4, -.95], [.86, .41, -.9], [.915, .415, -.78], [.92, .415, 0], [.915, .415, .78], [.86, .41, .92], [.7, .4, .97]].map(p => new THREE.Vector3(s * p[0], p[1], p[2])), false, 'centripetal'), 40, .036, 14); g.deleteAttribute('uv'); add(g, M.chrome); for (const z of [-.5, .5]) add(cbox(.1, .012, .5, .005), M.trim, s * .918, .447, z); }
    for (const z of [-1.035, 2.055]) add(cbox(.26, z > 0 ? .34 : .24, .014, .004), M.rubber, s * .775, z > 0 ? .35 : .36, z, z > 0 ? .1 : -.05);
  });
  { const q = M.paint; M.paint = M.chrome; S.mirrorsAt(.985, 1.37, -.79, .108, .085); M.paint = q; }

  // the bed: ribbed floor, liner with wheel boxes, caps on the edges
  const z0 = 1.15, z1 = 2.63, W = .71, len = z1 - z0, mid = (z0 + z1) / 2;
  add(cbox(W * 2, .04, len, .008), liner, 0, FLOOR - .02, mid); for (let i = 0; i < 15; i++) add(cbox(.032, .012, len - .12, .005), liner, (i - 7) * .076, FLOOR + .003, mid);
  add(cbox(W * 2, TOP - FLOOR + .03, .045, .01), liner, 0, (TOP + FLOOR) / 2, z0); add(cbox(W * 2 - .3, .3, .02, .008), liner, 0, 1.08, z0 + .028); add(cbox(W * 2 + .06, .03, .11, .01), liner, 0, TOP + .004, z0 - .03);
  sides(s => {
    add(cbox(.03, TOP - FLOOR + .01, len, .008), liner, s * W, (TOP + FLOOR) / 2, mid); add(cbox(.105, .026, len + .02, .011), liner, s * .75, TOP + .002, mid);
    { const n = 20, P = Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [AX[1] + Math.cos(a) * .47, FLOOR - .02 + Math.sin(a) ** .7 * .235]; }), R = [[W, 1], [.56, 1], [.53, .97], [.515, .88]].map(([x, k]) => P.map(([z, y]) => [s * x, FLOOR - .02 + (y - FLOOR + .02) * k, AX[1] + (z - AX[1]) * k])); R.push(P.map(() => [s * .515, FLOOR, AX[1]])); add(crease(sheet(R), 35), liner); }
    for (const z of [1.28, 2.08, 2.45]) add(cbox(.02, .3, .05, .008), liner, s * (W - .018), 1.16, z);
    for (const z of [1.24, 2.5]) { const g = new THREE.TorusGeometry(.028, .006, 8, 20).rotateY(Math.PI / 2); g.deleteAttribute('uv'); add(g, M.steel, s * (W - .025), .93, z); }
  });
  add(cbox(W * 2, TOP - FLOOR + .01, .03, .008), liner, 0, (TOP + FLOOR) / 2, z1 + .005); for (let i = 0; i < 3; i++) add(cbox(1.2, .03, .012, .005), liner, 0, .95 + i * .13, z1 - .013); add(cbox(1.52, .024, .1, .01), liner, 0, TOP + .002, 2.665);
  // roll bar: a hoop to hold on to, with a stay down to each side
  { const tube = (P, r, n = 60) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p)), false, 'centripetal'), n, r, 16); g.deleteAttribute('uv'); add(g, M.chrome); }; tube([[-.735, TOP, 1.3], [-.725, 1.45, 1.3], [-.665, 1.72, 1.3], [-.625, 1.84, 1.3], [-.54, 1.905, 1.3], [-.4, 1.915, 1.3], [0, 1.915, 1.3], [.4, 1.915, 1.3], [.54, 1.905, 1.3], [.625, 1.84, 1.3], [.665, 1.72, 1.3], [.725, 1.45, 1.3], [.735, TOP, 1.3]], .032, 90); tube([[-.68, 1.66, 1.3], [0, 1.66, 1.3], [.68, 1.66, 1.3]], .02, 12);
    sides(s => { tube([[s * .645, 1.8, 1.31], [s * .69, 1.62, 1.55], [s * .735, 1.4, 1.95], [s * .74, TOP, 2.02]], .024, 30); for (const z of [1.3, 2.02]) add(cbox(.1, .014, .13, .005), M.steel, s * .75, TOP + .02, z); }); }

  // tail: lamps, tailgate, chrome step bumper
  sides(s => {
    const G = frame([s * .79, 1.03, 2.66], [s * .75, 0, 1]), P = [[.665, 1.215, 2.712], [.74, 1.235, 2.7], [.825, 1.225, 2.58], [.862, 1.12, 2.54], [.868, .9, 2.54], [.85, .82, 2.57], [.74, .81, 2.7], [.665, .825, 2.712]].map(([x, y, z]) => [s * x, y, z]); shell = S.picture(shell, G, soft(outline(G, P), 1, .16), s, lens, shine, { proud: .006, rim: .005 });
  });
  { const G = frame([0, 1, 2.72], [0, 0, 1]); seam(shell, G, R3([[-.65, 1.34], [-.652, 1.05], [-.65, .775], [-.3, .765], [.3, .765], [.65, .775], [.652, 1.05], [.65, 1.34]]), .0045);
    const o = opening(shell, frame([0, 1.13, 2.72], [0, 0, 1]), soft([[-.09, -.045], [.09, -.045], [.09, .045], [-.09, .045]], 2, .2), .02); shell = o.g; recess(frame([0, 1.13, 2.72], [0, 0, 1]), o.loop, .03, M.black, -.004); add(cbox(.15, .055, .03, .014), M.chrome, 0, 1.13, 2.722); add(cbox(.24, .03, .02, .007), M.tail, 0, 1.275, 2.72);
    const word = (t, x, w, h, col = '#8f959b') => decal(shell, frame([x, 1.265, 2.72], [0, 0, 1]), w, h, canvasTex(640, 120, (c, W2, H2) => { c.fillStyle = col; c.font = '900 108px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, W2 / 2, H2 * .54, W2 - 16); })); word('TOYOTA', -.49, .24, .038, '#6d737a'); word('HILUX', .49, .27, .05, '#6d737a'); }
  // step bumper: chrome round the corners, a ribbed black tread on top, the plate in a dark hollow
  { const Q = curvePts([[0, 0, 2.8], [.3, 0, 2.8], [.55, 0, 2.795], [.7, 0, 2.776], [.81, 0, 2.738], [.872, 0, 2.685], [.895, 0, 2.62], [.899, 0, 2.54]], 22).map(p => [p.x ?? p[0], p.z ?? p[2]]), path = [...Q.slice(1).reverse().map(([x, z]) => [-x, z]), ...Q], row = P => path.map(([x, z], i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; return P.map(([y, d]) => [x + nx * d, y, z + nz * d]); });
    add(S.closed(row([[.728, -.09], [.735, -.03], [.733, -.008], [.72, .002], [.66, .008], [.6, .008], [.55, -.002], [.505, -.04], [.49, -.09]]), 40), M.chrome); add(S.closed(row([[.73, -.12], [.745, -.115], [.745, -.03], [.738, -.022]]), 30), M.trim); for (let i = 0; i < 23; i++) add(cbox(.034, .006, .07, .002), M.black, (i - 11) * .058, .747, 2.725 - .02 * clamp((Math.abs(i - 11) - 9) / 2, 0, 1));
    add(plate(soft([[-.33, .06], [-.29, -.075], [.29, -.075], [.33, .06]], 1, .16), .014, .005), M.trim, 0, .632, 2.803); add(cbox(1.6, .16, .1, .02), M.black, 0, .62, 2.66); }
  add(shell, M.paint); add(cbox(1.35, .06, 3.9), M.black, 0, .47, .2); for (const s of [-1, 1]) add(cbox(.08, .13, 4.5, .02), M.black, s * .42, .43, .15); for (const z of AX) { const g = new THREE.CylinderGeometry(.045, .045, 1.4, 12).rotateZ(Math.PI / 2); g.deleteAttribute('uv'); add(g, M.trim, 0, .384, z); const b = new THREE.SphereGeometry(.13, 18, 12); b.deleteAttribute('uv'); add(b, M.trim, z < 0 ? .15 : 0, .384, z); } add(cbox(.4, .2, .9, .05), M.black, -.05, .4, -.1);
  { const l = q => lathe(q, 20).rotateX(Math.PI / 2); add(l([[.03, -.4], [.034, 0], [.034, .05], [.029, .05], [.027, 0]]), M.steel, .55, .42, 2.62); }
  S.plates(.8, zf(0, .8) - .012, .625, 2.812, 0, 0);

  S.wheelSet([1.55, 1.55], .222, [.13, .13], 'hilux', M.wheel, { logo: 'toyota', logoR: .034, rough: true, disc: .72, under: { y: .42 } });
  const c = S.cabin({ logo: 'toyota', spokes: 4, screen: 'nav', vents: 'square', bright: true, D: .37, hip: .93, seatZ: -.12, dashZ: -.78, dashY: 1.27, floor: .6, wheel: [1.262, -.5], back: .98, belt: 1.27, wide: .74, front: -.95, tunnel: .82, gear: -.38, dz: -.3, sixty: 200, red: 4300, max: 6, needle: '#ff6a2a' }); M.seat.color.set(0x2c2e31); M.seat2.color.set(0x24262a); S.bench(.93, .56, 1.3);
  S.lining(roof, C, { belt: 1.29, z0: -.95 });
  S.inside(sheet(Array.from({ length: 7 }, (_, j) => Array.from({ length: 15 }, (_, i) => { const z = lerp(-1.125, -.8, j / 6), x = (i / 7 - 1) * .755; return [x, H(x, z) + .012, z]; }))), M.dash, 0, 0, 0); sides(s => S.inside(cbox(.1, .03, 1.95, .008), M.dash2, s * .727, 1.305, .02));   // over the bodywork inside the windows
  // riding in the bed: y floor, x free half width, z front and back wall, rail height of the side walls. at: feet (stand) or seat (sit); th: turn about Y, 0 looks ahead; hold: where a hand goes
  const bed = { y: FLOOR + .01, x: W - .015, z: [z0 + .04, z1 - .02], rail: TOP + .015, spots: [
    { at: [.3, FLOOR + .01, 1.6], th: 0, pose: 'stand', hold: [.3, 1.915, 1.3] }, { at: [-.3, FLOOR + .01, 1.6], th: 0, pose: 'stand', hold: [-.3, 1.915, 1.3] },
    { at: [.53, FLOOR + .01, 2.08], th: Math.PI / 2, pose: 'sit', hold: [.75, TOP + .015, 2.2] }, { at: [-.53, FLOOR + .01, 2.3], th: -Math.PI / 2, pose: 'sit', hold: [-.75, TOP + .015, 2.05] } ] };
  return S.finish(c, { eye: [.37, 1.595, -.22], L: 3.085, seat: { hip: [.975, -.09], pedal: [.71, -.72] }, bed });
}

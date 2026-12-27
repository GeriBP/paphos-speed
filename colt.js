// Mitsubishi Colt (Z30, 2004 to 2008), five doors, traced from side, top, front and rear blueprints: 3.870 m long, 1.695 m wide, 1.550 m high, 2.500 m between the axles.
import * as THREE from 'three';
import { smooth, frame, out, outline, cbox, plate, canvasTex, bar, at, sheet, crease, lerp, clamp, bell, lathe, soft, materials, workshop, ends } from './coachwork.js';
import * as fine from './fine.js';

const AX = [-1.24, 1.26], WR = .293;
const PLAN = [[0, -2.02], [.2, -2.01], [.38, -1.975], [.54, -1.895], [.665, -1.785], [.755, -1.66], [.815, -1.52], [.843, -1.35], [.847, -1.05], [.836, -.8], [.832, 0], [.826, .7], [.836, .92], [.847, 1.12], [.847, 1.42], [.828, 1.58], [.765, 1.7], [.64, 1.775], [.45, 1.82], [.2, 1.845], [0, 1.85]];
const hc = smooth([[-2.05, .66], [-1.98, .735], [-1.9, .81], [-1.8, .868], [-1.65, .925], [-1.4, 1.005], [-1.2, 1.05], [-1.0, 1.05], [-.6, 1.0], [0, 1.03], [1, 1.09], [1.5, 1.1], [1.7, 1.085], [1.86, 1.06]]);
const drop = smooth([[-2.05, .02], [-1.8, .09], [-1.5, .125], [-1.2, .11], [-1, .09], [-.6, .01], [0, 0], [1.9, 0]]);
const H = (x, z) => { const q = clamp((Math.abs(x) - .1) / .68, 0, 1.1); return hc(z) - drop(z) * q * q + (z < -1.1 ? .012 * clamp(1 - Math.abs(x) / lerp(.17, .05, clamp((z + 2) / .8, 0, 1)), 0, 1) ** .6 : 0); };

export function makeColt() {
  const M = materials(0xa9afb4, { metalness: .6, roughness: .3 }), S = workshop(M, AX, WR), { add, sides, opening, recess, edge, decal, seam, curvePts, headlamp, grille } = S; M.reg = 'KZB 904';
  let shell = S.skin({ flow: true, plan: PLAN, fan: [-1.45, 1.45], H, ns: 11, Rx: smooth([[-2.05, .11], [-1.8, .17], [-1.4, .15], [-1, .09], [-.5, .07], [1.2, .08], [1.6, .1], [1.85, .05]]), Ry: smooth([[-2.05, .12], [-1.8, .17], [-1.4, .15], [-1, .1], [-.5, .07], [1.2, .08], [1.6, .05], [1.85, .03]]),
    low: smooth([[-2.02, .2], [-1.6, .2], [.9, .2], [1.6, .25], [1.86, .29]]), tuck: (y, z) => { const k = clamp((.42 - y) / .22, 0, 1), up = clamp((y - .68) / .38, 0, 1); return k * k * .055 + up * up * (z > 1.6 ? .045 : z > -1.3 ? .028 : .01); }, hole: (x, z) => x < .74 && z > -1.12 && z < 1.74 });
  const { fz, rz, F3, R3 } = ends(PLAN); shell = S.arches(shell, .362, .84);

  // front: V-shaped grille with the three diamonds, lower intakes, tall lamps that run back into the wings
  sides(s => { const F = frame([s * .26, .69, -2.0], [0, .2, -1]), P = soft(outline(F, F3([[.44, .737], [.42, .708], [.35, .668], [.26, .65], [.165, .645], [.095, .739], [.26, .743]], s)), 1, .12), o = opening(shell, F, P, .02); shell = o.g; recess(F, o.loop, .055, M.black); edge(F, o.loop, M.trim, .004, .002);
    for (let k = -8; k < 9; k++) { const a = k * .0215, Y = o.loop.flatMap((p, i) => { const q = o.loop[(i + 1) % o.loop.length]; return (p[0] - a) * (q[0] - a) <= 0 && p[0] !== q[0] ? [lerp(p[1], q[1], (a - p[0]) / (q[0] - p[0]))] : []; }); if (Y.length > 1) { const lo = Math.min(...Y), hi = Math.max(...Y); add(bar([lo, (lo + hi) / 2, hi].map(b => out(F, [a, b, o.d(a, (lo + hi) / 2) - .016])), .006, .02, [1, 0, 0]), M.mesh); } } });
  { const F = frame([0, .37, -2.02], [0, 0, -1]); shell = grille(shell, F, outline(F, soft(F3([[-.43, .412], [-.425, .36], [-.38, .315], [.38, .315], [.425, .36], [.43, .412]]), 1, .16)), { bars: 4, m: M.black, frameM: M.paint }); shell = grille(shell, F, outline(F, soft(F3([[-.41, .278], [-.38, .258], [.38, .258], [.41, .278]]), 1, .1)), { bars: 0, depth: .03, frameM: null }); for (let k = -5; k < 6; k++) add(cbox(.006, .02, .02, .001), M.paint, k * .07, .268, fz(k * .07) + .04); }
  seam(shell, frame([-.6, .515, fz(.6)], [-.3, 0, -1]), Array.from({ length: 25 }, (_, i) => { const a = i / 12 * Math.PI, x = -.6 + .032 * Math.cos(a); return [x, .5 + .032 * Math.sin(a), fz(x)]; }), .002);
  const strip = (side, z, y, P) => { const X = P.map((x, i) => [x, i ? i < P.length - 1 ? 1 : .55 : .8]); return S.closed(X.map(([x, k]) => [[.0, .036], [.013, .03], [.018, .01], [.018, -.012], [.012, -.032], [0, -.036]].map(([d, h]) => { const e = .004, zz = z(x), t = z(x + e) - z(x - e), l = Math.hypot(t, 2 * e), f = zz < 0 ? -1 : 1; return [side * (x + (f < 0 ? t : -t) / l * (d * k - .004)), y + h * k, zz + f * 2 * e / l * (d * k - .004)]; }).sort((a, b) => (b[1] - a[1]) * side * (z(0) < 0 ? 1 : -1))), 40); };
  sides(s => { for (const [z, y, x0] of [[fz, .607, .285], [rz, .566, 0]]) { add(strip(s, z, y, Array.from({ length: 15 }, (_, i) => lerp(x0, .808, (i / 14) ** .8))), M.paint); } });
  sides(s => {
    { const F = frame([s * .64, .375, fz(.64)], [s * .55, 0, -1]); shell = grille(shell, F, outline(F, soft(F3([[.505, .425], [.765, .438], [.75, .385], [.71, .332], [.505, .322]], s), 1, .16)), { bars: 4, depth: .045, m: M.black, frameM: M.paint }); }
    const C = [[.45, .672, -1.915], [.475, .73, -1.905], [.54, .795, -1.84], [.63, .855, -1.72], [.72, .89, -1.5], [.755, .878, -1.44], [.775, .8, -1.56], [.765, .735, -1.65], [.71, .695, -1.75], [.6, .678, -1.85]].map(([x, y, z]) => [s * x, y, z]), G = frame([s * .62, .77, -1.75], [s * .5, .4, -.85]), on = P => outline(G, P)[0];
    { const [a0, a1] = [on([[s * .44, .75, -1.93]])[0], on([[s * .8, .75, -1.5]])[0]]; shell = headlamp(shell, G, soft(outline(G, C), 1, .2), [[...on([[s * .672, .79, -1.69]]), .064, 1], [...on([[s * .555, .742, -1.82]]), .043, 0]], M.refl, .06, (F, fl) => { for (const [g, m] of fine.lamp(.026, 0)) S.put(F, g, M[m] === M.bulb ? M.amber : M[m], ...on([[s * .612, .706, -1.765]]), fl + .008); }, [[.03, .024, a0, a1]]); }
    { const F = frame([s * .836, .83, -.92], [s, 0, 0]), f = Math.sign(F.u.z), o = opening(shell, F, [[-.03, 0], [.02, .03], [.03, .03], [.03, -.03], [.02, -.03]].map(([a, b]) => [a * f, b]), .02); shell = o.g; add(o.piece, M.amber); edge(F, o.loop, M.trim, .003, .002); }
  });

  // the picture on the rear lamps: red, a clear part with two bulbs, red again with the round fog lamp
  const lampTex = lit => canvasTex(256, 1024, (c, w, h) => {
    c.fillStyle = lit ? '#000' : '#b80f1b'; c.fillRect(0, 0, w, h); const glow = (y, r, a) => { const g = c.createRadialGradient(w * .5, h * y, 4, w * .5, h * y, h * r); g.addColorStop(0, a); g.addColorStop(1, lit ? '#300c0c' : 'rgba(150,8,18,0)'); c.fillStyle = g; c.fillRect(0, h * (y - r), w, h * r * 2); };
    if (lit) { glow(.22, .19, '#fff'); glow(.83, .16, '#d88'); c.fillStyle = '#000'; c.fillRect(0, h * .395, w, h * .245); return; }
    glow(.22, .16, '#e2333c'); glow(.84, .13, '#d02530'); { const g = c.createLinearGradient(0, h * .4, 0, h * .63); g.addColorStop(0, '#e9e4e2'); g.addColorStop(.5, '#b9b6b6'); g.addColorStop(1, '#efe9e6'); c.fillStyle = g; c.fillRect(0, h * .395, w, h * .24); }
    for (const [y, f] of [[.46, '#c98b52'], [.57, '#8d9499']]) { c.fillStyle = 'rgba(70,74,80,.5)'; c.beginPath(); c.arc(w * .5, h * y, 46, 0, 7); c.fill(); c.fillStyle = f; c.beginPath(); c.arc(w * .5, h * y, 24, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(w * .46, h * (y - .008), 8, 0, 7); c.fill(); }
    fine.ribs(c, 0, 0, w, h, 14, 11); c.fillStyle = 'rgba(60,0,4,.75)'; for (const y of [.39, .635]) c.fillRect(0, h * y, w, 6); c.strokeStyle = '#6a0710'; c.lineWidth = 7; c.fillStyle = '#c21f2b'; c.beginPath(); c.arc(w * .5, h * .7, 52, 0, 7); c.fill(); c.stroke();
  });

  // cabin
  const lampRows = [];
  const bw = smooth([[-1.4, .73], [-1.1, .765], [-.8, .792], [-.3, .8], [.4, .795], [1.0, .775], [1.4, .745], [1.6, .715], [1.69, .635], [1.74, .53], [1.78, .36], [1.81, .2]]), yb = smooth([[-1.4, .9], [-1.0, .945], [0, 1.005], [1, 1.07], [1.5, 1.08], [1.68, 1.045], [1.82, .95]]);
  const yr = smooth([[-1.4, .95], [-1.24, 1.035], [-1.0, 1.158], [-.8, 1.262], [-.6, 1.363], [-.4, 1.448], [-.2, 1.507], [0, 1.54], [.25, 1.553], [.6, 1.55], [.9, 1.54], [1.2, 1.522], [1.48, 1.492], [1.56, 1.462], [1.625, 1.39], [1.69, 1.275], [1.745, 1.17], [1.795, 1.06], [1.81, .9]]);
  const C = S.house({ bw, yb, yr, tw: smooth([[-1.4, .6], [-.4, .6], [.2, .59], [1.2, .56], [1.8, .52]]), top: 1.55, cr: .028, r: .085, bow: z => lerp(-.1, .075, clamp((z + .4) / 1.6, 0, 1)), z: [-1.26, 1.805], fine: 1.4 }); let roof = C.g;
  const top = P => [...P, ...P.filter(p => p[0]).reverse().map(([x, z]) => [-x, z])].map(([x, z]) => [x, C.Y(x, z), z]);
  { const F = frame([0, 1.25, -.75], [0, .87, -.5]), o = opening(roof, F, outline(F, soft(top([[0, -1.19], [.36, -1.17], [.655, -1.08], [.675, -1.04], [.605, -.7], [.545, -.36], [.5, -.31], [.25, -.34], [0, -.35]]), 1, .2)), .04, .3); roof = o.g; add(o.piece, M.glass, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .014, .003); }
  { const F = frame([0, 1.24, 1.67], [0, .45, 1]), B = (x, y) => { let z = 1.5; while (C.Y(x, z) > y && z < 1.82) z += .004; return [x, y, z]; }, P = [[0, 1.088], [.565, 1.088], [.582, 1.105], [.52, 1.385], [.49, 1.405], [0, 1.412]], o = opening(roof, F, outline(F, soft([...P, ...P.filter(p => p[0]).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => B(x, y)), 1, .2)), .04, .25); roof = o.g; add(o.piece, M.tint, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .014, .003); { const q = (x, y) => { const p = B(x, y); return [x, y, p[2] + .02]; }; add(bar([q(-.1, 1.05), q(-.06, 1.1), q(0, 1.115), q(.2, 1.125), q(.36, 1.125)], .016, .014), M.trim); add(new THREE.CylinderGeometry(.024, .03, .03, 16).rotateX(Math.PI / 2), M.trim, ...q(-.1, 1.045)); } }
  sides(s => {
    const F = frame([s * .72, 1.22, .2], [s, .32, 0]);
    for (const [P, m] of [[[[-.985, .985], [-.62, 1.195], [-.585, 1.2], [-.665, 1.02], [-.74, .995]], M.glass], [[[-.63, 1.015], [-.52, 1.215], [-.44, 1.29], [-.25, 1.38], [0, 1.435], [.275, 1.45], [.205, 1.055]], M.glass], [[[.36, 1.065], [.385, 1.455], [.7, 1.45], [.91, 1.432], [.985, 1.28], [.985, 1.11]], M.glass], [[[1.02, 1.4], [1.23, 1.355], [1.275, 1.3], [1.24, 1.18], [1.19, 1.125], [1.13, 1.12]], M.tint]]) { const o = opening(roof, F, outline(F, soft(P.map(([z, y]) => [s * C.W(z, y), y, z]), 1, .18)), .03, .2); roof = o.g; add(o.piece, m, 0, 0, 0, 0, 0, 0, S.glassG); edge(F, o.loop, M.trim, .012, .003); }
    for (const P of [[[.265, 1.04], [.29, 1.2], [.33, 1.46], [.3, 1.488], [0, 1.474], [-.2, 1.44], [-.42, 1.345], [-.56, 1.25]], [[1.145, 1.06], [1.1, 1.14], [1.03, 1.3], [.985, 1.44], [.93, 1.47], [.7, 1.485], [.34, 1.49]]]) seam(roof, F, curvePts(P.map(([z, y]) => [s * C.W(z, y), y, z]), 40), .0035);
    seam(roof, frame([s * .56, 1.5, .4], [s * .15, 1, 0]), curvePts([[s * .59, 1.4, -.45], [s * .56, 1.52, 0], [s * .545, 1.53, .5], [s * .53, 1.51, 1.0], [s * .515, 1.48, 1.45]]), .004);
    // tall rear lamps, one glass from the roof down to the bumper
    lampRows.push([s, Array.from({ length: 25 }, (_, j) => { const t = j / 24, y = lerp(1.43, .775, t); return [s * lerp(.53, .672, clamp((1.43 - y) / .5, 0, 1) ** .85), y, lerp(1.45, 1.6, t ** 1.6) + .012 * clamp((t - .88) / .12, 0, 1) ** 2]; })]);
    add(bar([[s * .06, 1.075, -1.235], [s * .33, 1.085, -1.205], [s * .56, 1.085, -1.12]], .014, .016), M.trim);
  });
  add(cbox(.34, .03, .012, .004), M.tail, 0, 1.434, 1.607, -.35); add(S.closed(Array.from({ length: 15 }, (_, i) => { const x = (i / 7 - 1) * .5, q = (x / .5) ** 2, b = -.05 * q, y = z => C.Y(x, z); return [[1.44, y(1.44) + .001], [1.5, lerp(y(1.44), y(1.5), .55) + .002], [1.6 + b, 1.462 - .014 * q], [1.612 + b, 1.452 - .014 * q], [1.6 + b, 1.444 - .014 * q], [1.54, 1.436 - .012 * q], [1.45, y(1.45) - .02]].map(([z, h]) => [x, h, z]); })), M.paint); add(new THREE.CylinderGeometry(.004, .006, .36, 6), M.trim, 0, 1.68, 1.32, .5); add(roof, M.paint);

  // doors, handles, rubbing strips, filler flap, tailgate
  const FT = frame([0, .9, 0], [0, 1, .0001]), band = (x, P) => P.map(([z, y]) => [x, y, z]);
  sides(s => {
    const X = s * .836, F = frame([X, .7, .1], [s, 0, 0]);
    seam(shell, F, band(X, [[-.745, .97], [-.782, .82], [-.795, .62], [-.785, .45], [-.75, .345], [-.69, .315], [.63, .315], [.7, .34], [.92, .55], [1.13, .765], [1.17, .85], [1.165, .96], [1.13, 1.08]])); seam(shell, F, band(X, [[.285, 1.05], [.262, .85], [.25, .6], [.26, .315]]));
    for (const [z, y] of [[.1, .885], [1.0, .925]]) { const G = frame([X, y, z], [s, 0, 0]), o = opening(shell, G, soft([[-.085, -.03], [.085, -.03], [.085, .036], [-.085, .036]], 2, .22), .02); shell = o.g; recess(G, o.loop, .02, M.black, -.005); add(bar(Array.from({ length: 9 }, (_, k) => { const a = (k / 4 - 1) * .088; return out(G, [a, .004, o.d(a * .9, .004) + .001 + .008 * (1 - (k / 4 - 1) ** 4)]); }), .026, .012), M.paint); }
    { const G = frame([X, .58, .06], [s, 0, 0]), d = new Map(), pts = Array.from({ length: 15 }, (_, k) => { const z = lerp(-.72, .84, k / 14), x = s * (lerp(.838, .832, clamp((z + .8) / 1.6, 0, 1)) + .008); return [x, .572 + .012 * k / 14, z]; }); add(bar(pts, .045, .016), M.paint); }
    if (s < 0) seam(shell, frame([X, .91, 1.41], [s, 0, 0]), curvePts(Array.from({ length: 17 }, (_, i) => [X, .905 + Math.sin(i / 8 * Math.PI) * .078, 1.4 + Math.cos(i / 8 * Math.PI) * .08]), 48), .003);
    seam(shell, F, band(X, [[-1.61, .745], [-1.45, .655]]), .003); seam(shell, F, band(X, [[1.46, .63], [1.62, .8]]), .003);
    seam(shell, FT, curvePts([[s * .725, .95, -1.16], [s * .69, .95, -1.35], [s * .56, .9, -1.65], [s * .44, .8, -1.88], [s * .38, .75, -1.94]]), .0036);
    add(S.closed([-.86, -.82, -.4, .4, .86, .9].map((z, i) => [[.79, .252], [.822, .245], [.836, .225], [.834, .2], [.818, .182], [.72, .18]].map(([x, y]) => [s * (x - (i % 5 ? 0 : .014)), y, z]))), M.paint);
  });
  { const G = frame([0, .8, 1.85], [0, 0, 1]); seam(shell, G, R3([[-.64, .8], [-.625, .7], [-.59, .63], [-.53, .607], [-.3, .602], [0, .602], [.3, .602], [.53, .607], [.59, .63], [.625, .7], [.64, .8]]), .004);
    let o = opening(shell, G, outline(G, soft(R3([[-.095, .74], [.095, .74], [.095, .82], [-.095, .82]]), 2, .22)), .02, .2); shell = o.g; recess(G, o.loop, .02, M.black, -.004); { const d = o.d(0, -.02); S.put(G, plate(soft([[-.088, -.03], [.088, -.03], [.088, .03], [-.088, .03]], 2, .3), .014, .006), M.paint, 0, -.02, d - .001); S.put(G, lathe([[0, .004], [.008, .004], [.01, 0]], 16).rotateX(Math.PI / 2), M.steel, .066, -.02, d + .012); }
    o = opening(shell, G, outline(G, soft(R3([[-.295, .385], [.295, .385], [.305, .55], [-.305, .55]]), 2, .12)), .03, .2); shell = o.g; recess(G, o.loop, .025, M.paint, -.008); 
    seam(shell, frame([0, .57, -2.02], [0, 0, -1]), F3([-.29, -.15, 0, .15, .29].map(x => [x, .634])), .003); }
  for (const [s, P] of lampRows) S.lens(S.wrap([roof, shell], P, 12, s, .009), lampTex(false), lampTex(true));
  add(shell, M.paint); add(cbox(1.2, .04, 3.1), M.black, 0, .22, 0); add(cbox(1.1, .1, .16, .03), M.trim, 0, .275, 1.68); { const l = q => lathe(q, 22).rotateX(Math.PI / 2); add(l([[.02, -.2], [.024, 0], [.024, .03], [.02, .03], [.018, 0]]), M.steel, .35, .255, 1.8); }
  S.mirrorsAt(.905, 1.085, -.5, .095, .072);

  // three diamonds, front and back
  { const F = frame([0, .7, -2.0], [0, .16, -1]), G = frame([0, .93, 1.8], [0, .12, 1]), oF = opening(shell, F, [[-.06, -.05], [.06, -.05], [.06, .05], [-.06, .05]], .1), oG = opening(shell, G, [[-.06, -.05], [.06, -.05], [.06, .05], [-.06, .05]], .1); for (const [A, o, w] of [[F, oF, .15], [G, oG, .12]]) { S.badge(A, 0, -.001, o.d(0, 0) + .004, w * 1.1, 'mitsubishi').material.color.set(0x23272b); S.badge(A, 0, 0, o.d(0, 0) + .007, w, 'mitsubishi'); } }
  decal(shell, frame([-.5, .775, 1.81], [0, .08, 1]), .15, .039, canvasTex(400, 104, (c, w, h) => { c.fillStyle = '#e8ecef'; c.strokeStyle = '#2a2e33'; c.lineWidth = 9; c.font = '900 88px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText('COLT', w / 2, h * .54, w - 20); c.fillText('COLT', w / 2, h * .54, w - 20); }));
  S.plates(.515, -2.045, .468, 1.838);

  S.cowl(C, [[0, -1.19], [.36, -1.17], [.655, -1.08], [.675, -1.04]], 1.015, -.88); S.lining(roof, C, { wide: .69, belt: .99, z0: -1.05, z1: 1.6 });
  S.wheelSet([1.46, 1.445], .182, [.088, .088], 'colt', M.wheel, { logo: 'mitsubishi', disc: .7 });
  const c = S.cabin({ logo: 'mitsubishi', tint: '#ffb45a', D: .36, hip: .6, seatZ: .1, dashZ: -.6, dashY: .985, floor: .3, wheel: [.965, -.31], back: 1.36, belt: .99, wide: .735, front: -.78, tunnel: .5, gear: -.2, dz: -.18, sixty: 220, red: 6500, max: 8 }); S.bench(.6, .84);
  S.inside(cbox(1.3, .02, .4), M.trim, 0, 1.04, 1.42);
  return S.finish(c, { eye: [.36, 1.265, .0], L: 2.5, seat: { hip: [.65, .13], pedal: [.4, -.6] } });
}

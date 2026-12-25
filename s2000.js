// Honda S2000 (AP1), traced from side, top and front blueprints: 4.135 m long, 1.750 m wide, 2.400 m between the axles. Roof down.
import * as THREE from 'three';
import { curve, smooth, frame, out, ccw, outline, cbox, plate, canvasTex, bar, at, sheet, crease, lerp, clamp, bell, lathe, soft, materials, workshop } from './coachwork.js';

const AX = [-1.26, 1.14], WR = .315;
const PLAN = [[0, -2.045], [.2, -2.035], [.37, -1.995], [.5, -1.9], [.64, -1.765], [.755, -1.665], [.815, -1.58], [.838, -1.42], [.845, -1.15], [.832, -.95], [.826, -.8], [.832, -.31], [.842, .3], [.85, .7], [.872, .95], [.875, 1.25], [.862, 1.45], [.815, 1.68], [.755, 1.85], [.68, 1.955], [.53, 2.02], [.3, 2.055], [0, 2.07]];
const hc = smooth([[-2.1, .52], [-2.0, .575], [-1.9, .625], [-1.72, .695], [-1.4, .775], [-1.0, .84], [-.63, .885], [-.3, .89], [.6, .9], [1.0, .925], [1.3, .945], [1.6, .93], [1.97, .885], [2.1, .87]]);
const drop = smooth([[-2.1, .02], [-1.8, .1], [-1.4, .12], [-1.0, .09], [-.4, .045], [.6, .015], [1.1, .05], [1.4, .08], [1.9, .1], [2.1, .08]]);
const H = (x, z) => { const q = clamp((Math.abs(x) - .1) / .7, 0, 1.1); return hc(z) - drop(z) * q * q + (z < -.7 ? .02 * bell(Math.abs(x), .66, .13) * bell(z, -1.25, .4) : 0); };

export function makeS2000() {
  const M = materials(0x5b6167, { metalness: .55, roughness: .32 }), S = workshop(M, AX, WR), { add, sides, opening, recess, edge, decal, seam, curvePts, headlamp, grille } = S; M.reg = 'JDM 200'; M.seat.color.set(0x8c1a1e); M.black2 = new THREE.MeshStandardMaterial({ color: 0x141517, roughness: 1, side: THREE.DoubleSide });
  let shell = S.skin({ plan: PLAN, fan: [-1.45, 1.55], H, brk: .32, Rx: smooth([[-2.05, .1], [-1.8, .13], [-1.4, .15], [-1, .13], [-.5, .1], [.5, .1], [1.1, .15], [1.5, .13], [1.8, .08], [2.07, .03]]), Ry: smooth([[-2.05, .06], [-1.8, .1], [-1.4, .12], [-1, .11], [-.5, .12], [.5, .115], [1.1, .11], [1.5, .08], [1.8, .05], [2.07, .02]]), deg: 21,
    low: smooth([[-2.05, .2], [-1.6, .2], [.8, .2], [1.5, .25], [1.85, .3], [2.07, .36]]), tuck: (y, z) => { const k = clamp((.42 - y) / .24, 0, 1), up = clamp((y - .62) / .2, 0, 1); return k * k * (z > 1.6 ? .05 : z < -1.7 ? .0 : .045) + (z > 1.75 ? .05 * clamp((y - .62) / .05, 0, 1) : .012 * up * up) - (z < -1.6 ? .012 * bell(y, .21, .03) : 0); }, hole: (x, z) => x < .665 && z > -.46 && z < .73 });
  const fz = x => { x = Math.abs(x); let i = 1; while (PLAN[i][0] < x) i++; return lerp(PLAN[i - 1][1], PLAN[i][1], (x - PLAN[i - 1][0]) / (PLAN[i][0] - PLAN[i - 1][0])); }, rz = x => { x = Math.abs(x); let i = PLAN.length - 2; while (PLAN[i][0] < x) i--; return lerp(PLAN[i + 1][1], PLAN[i][1], (x - PLAN[i + 1][0]) / (PLAN[i][0] - PLAN[i + 1][0])); };
  const F3 = (P, s = 1) => P.map(([x, y]) => [s * x, y, fz(x)]), R3 = (P, s = 1) => P.map(([x, y]) => [s * x, y, rz(x)]);
  shell = S.arches(shell, .362, .842);

  // front: wide centre intake, slim outer lamps' recesses, long swept headlamps
  { const F = frame([0, .33, -2.04], [0, 0, -1]); shell = grille(shell, F, outline(F, soft(F3([[-.3, .255], [.3, .255], [.4, .32], [.41, .4], [.37, .425], [-.37, .425], [-.41, .4], [-.4, .32]]))), { bars: 3, frameM: M.paint }); }
  sides(s => {
    { const F = frame([s * .57, .31, fz(.57)], [s * .8, 0, -1]), o = opening(shell, F, outline(F, soft(F3([[.47, .262], [.65, .262], [.7, .35], [.69, .368], [.47, .368]], s))), .03); shell = o.g; recess(F, o.loop, .03, M.trim, -.006); edge(F, o.loop, M.paint, .005, .002); S.put(F, plate(soft([[-.055, -.03], [.055, -.03], [.05, .03], [-.05, .03]]), .012, .004), M.amber, 0, .0, o.d(0, 0) - .02); }
    const P = [[.385, .53, -1.965], [.52, .52, -1.86], [.68, .535, -1.74], [.75, .6, -1.63], [.735, .665, -1.57], [.66, .672, -1.6], [.52, .645, -1.72], [.41, .59, -1.89]].map(([x, y, z]) => [s * x, y, z]), G = frame([s * .59, .6, -1.77], [s * .62, .62, -.75]), poly = soft(outline(G, P)), c = P.map(p => outline(G, [p])[0]), e = Math.sign(G.u.x * s) || 1, mid = (a, b, t) => [lerp(c[a][0], c[b][0], t), lerp(c[a][1], c[b][1], t)], p1 = mid(1, 6, .47), p2 = mid(2, 5, .5);
    shell = headlamp(shell, G, poly, [[...p1, .05, 0], [...p2, .058, 1]], M.trim, .06, (F, fl) => { S.put(F, plate(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.283; return [Math.cos(a) * .02, Math.sin(a) * .014]; }), .006, .003), M.amber, ...mid(3, 4, .3).map((v, i) => i ? v : v - e * .022), fl + .004); });
    { const F = frame([s * .84, .632, -.8], [s, 0, 0]), o = opening(shell, F, soft([[-.032, -.013], [.032, -.013], [.032, .013], [-.032, .013]]), .02); shell = o.g; add(o.piece, M.amber); edge(F, o.loop, M.trim, .003, .002); }
  });
  // rear: lamps with round lenses inside, a full-width bumper, a pipe on each side
  sides(s => {
    const P = [[.5, .665, 1.985], [.49, .795, 1.985], [.53, .822, 1.97], [.68, .825, 1.89], [.745, .822, 1.79], [.79, .8, 1.71], [.77, .72, 1.76], [.735, .665, 1.86]].map(([x, y, z]) => [s * x, y, z]), F = frame([s * .64, .745, 1.94], [s * .62, 0, 1]), o = opening(shell, F, soft(outline(F, P), 2, .2), .02, .3); shell = o.g; add(o.piece, M.trim); edge(F, o.loop, M.black, .005, .004);
    const L = (r, m, a, b) => { const g = lathe([[r, -.004], [r, .008], [r * .9, .013], [r * .5, .017], [0, .018]], 30).rotateX(Math.PI / 2); S.put(F, g, m, a, b, o.d(a, b)); S.put(F, lathe([[r + .005, -.002], [r + .004, .008], [r, .009]], 30).rotateX(Math.PI / 2), M.chrome, a, b, o.d(a, b)); }, e = Math.sign(F.u.x * s) || 1; L(.056, M.tail, -e * .085, .002); L(.05, M.tail, e * .035, .002); L(.026, M.amber, e * .125, .03); L(.024, M.clear, e * .115, -.034);
    { const l = q => lathe(q, 30).rotateX(Math.PI / 2); const g = l([[.05, -.22], [.055, 0], [.055, .06], [.05, .064], [.047, .06], [.046, -.05]]); add(g, M.chrome, s * .5, .262, 1.985); add(new THREE.CircleGeometry(.046, 20).deleteAttribute('uv'), M.black, s * .5, .262, 1.95); add(new THREE.CylinderGeometry(.08, .08, .42, 18), M.trim, s * .5, .29, 1.66, Math.PI / 2); }
  });
  { const F = frame([0, .545, 2.07], [0, 0, 1]), o = opening(shell, F, outline(F, soft(R3([[-.29, .47], [.29, .47], [.3, .6], [-.3, .6]]), 2, .12)), .03); shell = o.g; recess(F, o.loop, .02, M.paint, -.01); }
  { const T = [-.7, -.55, -.3, 0, .3, .55, .7].map((x, i) => { const z = 1.955 - .09 * x * x, e = i % 6 ? 1 : .2, y = H(x, z); return [[x, y - .006, z - .16], [x, y + .012 * e, z - .06], [x, y + .022 * e, z + .02], [x, y + .008 * e, z + .035], [x, y - .035, z + .02]]; }); add(crease(sheet(T), 34), M.paint); add(cbox(.3, .012, .012, .003), M.tail, 0, H(0, 1.95) - .002, 1.99); }
  add(cbox(1.1, .05, .3, .015), M.black, 0, .27, 1.86); add(cbox(1.22, .04, 3.1), M.black, 0, .22, 0);

  // panel gaps, handles, sills, filler flap
  const FT = frame([0, .8, 0], [0, 1, .0001]);
  sides(s => {
    const F = frame([s * .84, .55, .1], [s, 0, 0]), q = P => P.map(([z, y]) => [s * .84, y, z]);
    seam(shell, F, q([[-.33, .845], [-.385, .78], [-.41, .7], [-.418, .55], [-.41, .4], [-.395, .29]])); seam(shell, F, q([[-.395, .287], [.55, .315], [.605, .35], [.65, .45], [.7, .6], [.735, .75], [.735, .82], [.705, .895]])); seam(shell, F, q([[1.56, .415], [1.68, .418], [1.76, .42]]), .003);
    { const G = frame([s * .84, .768, .54], [s, 0, 0]), f = Math.sign(G.u.z), o = opening(shell, G, soft([[-.105, -.03], [.075, -.028], [.108, .0], [.095, .036], [-.05, .034], [-.105, -.002]].map(([a, b]) => [a * f, b])), .02); shell = o.g; recess(G, o.loop, .018, M.black, -.004); add(bar(Array.from({ length: 9 }, (_, k) => { const a = (k / 4 - 1) * .088, t = 1 - Math.abs(k / 4 - 1) ** 4; return out(G, [a, .004, o.d(a, .004) + .002 + .01 * t]); }), .03, .012), M.paint); }
    add(crease(sheet([-.88, -.8, .72, .775].map((z, i) => [[.8, .275], [.838, .25], [.85, .205], [.838, .17], [.74, .165]].map(([x, y]) => [s * (i % 3 ? x : x - .02), y, z]))), 24), M.paint);
    seam(shell, FT, curvePts([[s * .66, .8, -.46], [s * .635, .8, -.75], [s * .57, .8, -1.2], [s * .48, .8, -1.55], [s * .39, .8, -1.82], [s * .32, .8, -1.905], [s * .15, .8, -1.93], [0, .8, -1.933]])); seam(shell, FT, curvePts([[s * .59, .9, 1.22], [s * .565, .9, 1.5], [s * .52, .9, 1.8]])); if (s < 0) seam(shell, FT, curvePts([[s * .72, .9, 1.4], [s * .72, .9, 1.55], [s * .62, .9, 1.56], [s * .62, .9, 1.39], [s * .72, .9, 1.4]], 30), .0028);
  });
  seam(shell, FT, curvePts([[-.59, .9, 1.22], [-.3, .9, 1.3], [0, .9, 1.32], [.3, .9, 1.3], [.59, .9, 1.22]]));
  seam(shell, frame([0, .62, 2.0], [0, 0, 1]), R3([-.68, -.45, -.2, 0, .2, .45, .68].map(x => [x, .622])), .004);
  add(shell, M.paint);

  // windscreen in its frame
  { const base = t => { const x = t * .69; return [x, H(x, -.6) - .012 - .02 * t * t, -.63 + .27 * t * t]; }, head = t => { const x = t * .535, e = Math.max(0, Math.abs(t) - .8) / .2; return [x, 1.205 - .012 * t * t - .02 * e * e, -.03 + .085 * t * t]; }, N = 16, rows = Array.from({ length: 9 }, (_, i) => Array.from({ length: N + 1 }, (_, j) => { const t = j / N * 2 - 1, a = base(t), b = head(t), k = i / 8; return a.map((v, c) => lerp(v, b[c], k) + (c === 1 ? .016 * Math.sin(k * Math.PI) : 0)); }));
    add(crease(sheet(rows), 60), M.glass, 0, 0, 0, 0, 0, 0, S.glassG); const side = [1, -1].map(s => rows.map(r => r[s > 0 ? N : 0])); for (const p of side) add(bar(p, .034, .044, [1, 0, 0]), M.trim); add(bar(rows[8], .04, .04), M.trim); add(bar(rows[0].slice(1, -1).map(p => [p[0], p[1] + .006, p[2] - .004]), .014, .02), M.trim); add(bar([-.9, -.5, 0, .5, .9].map(t => { const p = head(t); return [p[0], p[1] - .004, p[2] + .03]; }), .03, .03), M.trim);
    sides(s => { add(bar([[s * .06, .895, -.66], [s * .28, .9, -.61], [s * .5, .895, -.5]], .012, .014), M.trim); }); add(cbox(.17, .05, .03, .012), M.dash, 0, 1.135, .0); }
  // folded roof under its cover, behind the seats
  { const R = [.68, .74, .85, 1.0, 1.14, 1.23].map((z, i) => Array.from({ length: 13 }, (_, j) => { const t = j / 6 - 1, w = lerp(.68, .6, i / 5), x = t * w; return [x, H(x, z) + [-.03, .035, .052, .045, .022, -.004][i] * (1 - t ** 6), z]; })); add(crease(sheet(R), 40), M.black2); }
  S.mirrorsAt(.835, .925, -.13, .092, .062);

  // badges and plates
  const badge = canvasTex(160, 128, (c, w, h) => { c.lineWidth = 10; c.strokeStyle = '#f2f5f8'; c.beginPath(); c.moveTo(20, 14); c.quadraticCurveTo(80, 4, 140, 14); c.lineTo(126, 106); c.quadraticCurveTo(80, 124, 34, 106); c.closePath(); c.fillStyle = '#c0101a'; c.fill(); c.stroke(); c.fillStyle = '#f2f5f8'; c.fillRect(48, 26, 16, 74); c.fillRect(96, 26, 16, 74); c.fillRect(48, 56, 64, 15); });
  decal(shell, frame([0, .545, -2.03], [0, .4, -1]), .085, .068, badge); decal(shell, frame([0, .75, 2.0], [0, 0, 1]), .085, .068, badge); decal(shell, frame([.33, .74, 2.0], [0, 0, 1]), .2, .034, canvasTex(600, 102, (c, w, h) => { c.fillStyle = '#eef1f4'; c.font = 'italic 900 104px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('S2000', w / 2, h * .54, w - 20); }));
  S.plates(.42, -2.058, .535, 2.058);

  S.wheelSet([1.47, 1.51], .216, [.105, .12], (r, h) => Array.from({ length: 6 }, (_, i) => [plate([[-.022, .04], [.022, .04], [.0125, r * .7], [.02, r * .97], [-.02, r * .97], [-.0125, r * .7]], .024, .007), new THREE.Matrix4().makeRotationX(i / 6 * 6.2832).multiply(at(h * .72, 0, 0, 0, Math.PI / 2, 0)).multiply(at(0, 0, 0, .05, 0, 0))]));
  const c = S.cabin({ D: .36, hip: .4, seatZ: .3, dashZ: -.36, dashY: .8, wheel: [.77, -.08], back: .7, belt: .875, wide: .69, front: -.45, tunnel: .45, gear: .02, hoops: true, red: 9000, max: 9, needle: '#ff9a2e', bg: '#0b0a08', style: 'digital' });
  return S.finish(c, { eye: [.36, 1.045, .21], L: 2.4, seat: { hip: [.445, .33], pedal: [.29, -.4] } });
}

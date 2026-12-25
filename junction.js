// The roundabout where the A6 begins, on the way to Konia: a tilted concrete bowl on a round floor, with an opening cut through its high side,
// on a lawn inside the ring. Built from a street picture; the side turned away from it is a guess.
import { W, groundH, offRoad, hashWall } from './world.js';
import { C, inset, ccw } from './kit.js';
import { lawn, cyp } from './custom.js';
import { plant } from './konia.js';

const RING = [7660, 7677, 7678, 7679, 7689, 7690, 7676], hyp = Math.hypot, PI = Math.PI;
const P0 = [2393, -1911], N = [-.82, .572], R = [.572, .82];                // the middle of the floor; N looks at the picture's viewpoint, R is that viewer's right
const at = (r, n) => [P0[0] + R[0] * r + N[0] * n, P0[1] + R[1] * r + N[1] * n];
const post = (x, z, r = .15) => { hashWall([x - r, z], [x + r, z]); hashWall([x, z - r], [x, z + r]); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t)));

let LOOP;
// the line d metres inside the middle of the ring road, cut into short pieces
function line(d, step = 2) {
  const far = p => { let m = 1e9; LOOP.forEach((a, i) => { const b = LOOP[(i + 1) % LOOP.length], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz))); m = Math.min(m, hyp(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t)); }); return m; };
  const P = inset(LOOP, d).filter(p => far(p) > d - .12), O = []; P.forEach((a, i) => { const b = P[(i + 1) % P.length], n = Math.max(1, Math.round(hyp(b[0] - a[0], b[1] - a[1]) / step)); for (let j = 0; j < n; j++) O.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); }); return O;
}

export function junction(kit) {
  LOOP = []; for (const i of RING) LOOP.push(...W.edges[i].p.slice(0, -1)); LOOP = ccw(LOOP);
  const inside = (x, z) => { let c = false; for (let i = 0, j = LOOP.length - 1; i < LOOP.length; j = i++) { const a = LOOP[i], b = LOOP[j]; if (a[1] > z !== b[1] > z && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  W.trees = W.trees.filter(t => !inside(t[0] / 10, t[1] / 10));
  const K = kit({ cx: P0[0], cz: P0[1] }); K.sd = .4;
  island(K); shell(K); signs(K);
  for (const [r, n] of [[12.4, 20.5], [17.2, 18], [18.9, 17], [-26.5, 3], [-24.6, 1], [-22.4, 5]]) cyp(...at(r, n));
}

// ---- black and white kerb, a strip of slabs, guard rail, low shrubs, lawn
function island(K) {
  const E = line(4.7, 1), G = line(4.85);
  lawn(K, G, .3, C['#bdb5a4'], 51, 5); lawn(K, line(6.5, 3), .315, C['#76694a'], 54, 5); lawn(K, line(10.6, 4), .33, C['#7ba244'], 54, 5);
  E.forEach((a, i) => { const b = E[(i + 1) % E.length], F = K.F(b, a, Math.min(groundH(...a), groundH(...b))); const G = K.F(a, b, F.y), o = hyp(a[0] + G.nx - P0[0], a[1] + G.nz - P0[1]) > hyp(a[0] - P0[0], a[1] - P0[1]) ? G : F; K.box(o, 0, o.l, -.3, .38, -.35, 0, C[i % 2 ? '#f0efe9' : '#26272a'], 15, 'bs'); });
  const RL = line(6.9, 4), v = (p, m, y, w, up) => K.B.v(p[0] + m[0] * w, groundH(...p) + .3 + y, p[1] + m[1] * w, up ? 0 : m[0], up ? 1 : 0, up ? 0 : m[1], C['#aab0b5'], [0, y, 42, .4], [1, 3, 1]);
  RL.forEach((a, i) => {
    const b = RL[(i + 1) % RL.length], l = hyp(b[0] - a[0], b[1] - a[1]) || 1; if (l < .3) return; let m = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; if ((a[0] - P0[0]) * m[0] + (a[1] - P0[1]) * m[1] < 0) m = [-m[0], -m[1]];
    for (const [y0, y1] of [[.4, .54], [.6, .74]]) K.B.quad(v(a, m, y0, .07), v(a, m, y1, .07), v(b, m, y1, .07), v(b, m, y0, .07)); K.B.quad(v(a, m, .54, .02), v(a, m, .6, .02), v(b, m, .6, .02), v(b, m, .54, .02)); K.B.quad(v(a, m, .74, .07, 1), v(a, m, .74, -.04, 1), v(b, m, .74, -.04, 1), v(b, m, .74, .07, 1)); K.B.quad(v(a, m, .4, -.04), v(a, m, .74, -.04), v(b, m, .74, -.04), v(b, m, .4, -.04));
    K.box(K.at(a[0] - m[0] * .1, a[1] - m[1] * .1, Math.atan2(m[0], -m[1]), .12, groundH(...a) + .3), 0, .12, -.4, .72, -.1, 0, C['#9aa0a4'], 15, 'b+'); hashWall(a, b, groundH(...a) - 1, groundH(...a) + 2.5);
  });
  for (const [d, st, s] of [[7.8, 1.7, .34], [9.2, 1.8, .36]]) line(d, st).forEach((p, i) => plant(p[0] + Math.sin(i * 7.1) * .4, p[1] + Math.cos(i * 5.3) * .4, s * (.85 + .3 * Math.abs(Math.sin(i * 3.7))), .12, i % 5 ? 'hedge' : 'bush', 2.1));
}

// ---- the bowl (heights before BIG). Angle 0 looks at the viewer, + to the right; the wall is highest a little to the left and runs down to the floor on the right
const HGT = [[-180, 1.45], [-150, 1.7], [-125, 2.8], [-105, 4.1], [-90, 5.2], [-75, 6.4], [-60, 7.4], [-45, 8.0], [-30, 8.1], [-15, 7.7], [0, 6.8], [12, 5.6], [24, 4.1], [35, 2.65], [44, 1.6], [50, 1.4], [180, 1.45]], RB = 17.4, BIG = 1.19;
const hgt = a => { let i = 1; while (i < HGT.length - 1 && HGT[i][0] < a) i++; const p = HGT[Math.max(0, i - 2)], q = HGT[i - 1], r = HGT[i], s = HGT[Math.min(HGT.length - 1, i + 1)], w = r[0] - q[0], t = (a - q[0]) / w, m0 = i > 1 ? (r[1] - p[1]) / (r[0] - p[0]) * w : 0, m1 = i < HGT.length - 1 ? (s[1] - q[1]) / (s[0] - q[0]) * w : 0; return (2 * t ** 3 - 3 * t * t + 1) * q[1] + (t ** 3 - 2 * t * t + t) * m0 + (3 * t * t - 2 * t ** 3) * r[1] + (t ** 3 - t * t) * m1; };
function shell(K) {
  const y0 = groundH(...at(0, RB)) + .2, TOP = 1.55, B = K.B, dark = C['#42423f'], pale = C['#b3ab9d'], inn = C['#8b857a'], rimC = C['#a8a396'], cut = C['#cdc6b7'];
  const T = [-.25, 0, .165, .3, .43, .56, .68, .78, .88, 1], A = []; for (let a = -180; a <= 180; a += 4) A.push(a); const iL = A.indexOf(-20), iR = A.indexOf(-16); A.splice(iL, 2, -20.6, -14); const i0 = A.indexOf(-20.6), i1 = i0 + 1, j0 = 2, j1 = 6; void iR;
  // a point of the wall: s = 0 outside, 1 inside
  const pt = (a, t, s) => {
    const an = a + (a > -60 && a < 30 ? -3.4 * Math.sin(PI * Math.min(1, Math.max(0, t) / .68) / 2) * Math.cos((a + 17.3) / 45 * PI / 2) ** 2 * (Math.abs(a + 17.3) < 45 ? 1 : 0) : 0), h = hgt(an) * BIG, y = t < 0 ? t * 8 : h * t, rise = Math.max(0, h - 1.75), out = rise * .42 * Math.sin(Math.max(0, t) * 1.45), r = RB + out - s * .55, q = an * PI / 180; const [x, z] = at(Math.sin(q) * r, Math.cos(q) * r); return [x, y0 + y, z];
  };
  const nor = (a, t, s) => { const p = pt(a, t, s), u = pt(a + 1, t, s), w = pt(a, t + .03, s), d1 = u.map((v, i) => v - p[i]), d2 = w.map((v, i) => v - p[i]); let n = [d1[1] * d2[2] - d1[2] * d2[1], d1[2] * d2[0] - d1[0] * d2[2], d1[0] * d2[1] - d1[1] * d2[0]]; const l = hyp(...n) || 1, o = (n[0] * (p[0] - P0[0]) + n[2] * (p[2] - P0[1])) > 0 ? 1 : -1, k = (s ? -o : o) / l; return n.map(v => v * k); };
  const tone = (a, t, s) => { const w = .93 + .1 * Math.sin(a * .9 + t * 5) + .06 * Math.sin(a * 2.3 - t * 9), c = s ? mix(inn, pale, .3) : a > 0 || a < -120 ? mix(dark, pale, a > 0 ? (a - 34) / 12 : (-120 - a) / 20) : dark; return c.map(v => v * w); };
  for (const s of [0, 1]) { const V = A.map(a => T.map(t => { const p = pt(a, t, s); return B.v(...p, ...nor(a, t, s), tone(a, t, s), [a * .27, p[1], 40, .4], [1, 3, 1]); })); for (let i = 0; i < A.length - 1; i++) for (let j = 0; j < T.length - 1; j++) if (!(i === i0 && j >= j0 && j < j1)) B.quad(V[i][j], V[i][j + 1], V[i + 1][j + 1], V[i + 1][j]); }
  const face = (P, n, c) => B.quad(...P.map(p => B.v(...p, ...n, c, [p[0], p[1], 15, .4], [1, 3, 1])));
  for (let i = 0; i < A.length - 1; i++) { const q = pt(A[i], 1, 0), r = pt(A[i], 1, 1), l = [0, 1, 0]; face([q, r, pt(A[i + 1], 1, 1), pt(A[i + 1], 1, 0)], l, rimC); if (hgt(A[i]) > 1.7) { const o = nor(A[i], .98, 0), e = p => [p[0] + o[0] * .05, p[1], p[2] + o[2] * .05], d = p => [p[0], p[1] - .5, p[2]], a = e(pt(A[i], 1, 0)), b = e(pt(A[i + 1], 1, 0)); face([d(a), a, b, d(b)], [o[0], .15, o[2]], C['#7f7a70']); face([q, a, b, pt(A[i + 1], 1, 0)], l, rimC); } }
  // the sides of the opening
  for (let j = j0; j < j1; j++) for (const [i, d] of [[i0, 1], [i1, -1]]) face([pt(A[i], T[j], 0), pt(A[i], T[j + 1], 0), pt(A[i], T[j + 1], 1), pt(A[i], T[j], 1)], [R[0] * d, 0, R[1] * d], cut);
  face([pt(A[i0], T[j0], 0), pt(A[i1], T[j0], 0), pt(A[i1], T[j0], 1), pt(A[i0], T[j0], 1)], [0, 1, 0], cut); face([pt(A[i0], T[j1], 0), pt(A[i1], T[j1], 0), pt(A[i1], T[j1], 1), pt(A[i0], T[j1], 1)], [N[0] * .4, -.9, N[1] * .4], cut);
  // the floor inside
  const D = Array.from({ length: 48 }, (_, i) => at(Math.sin(i / 48 * PI * 2) * (RB - .3), Math.cos(i / 48 * PI * 2) * (RB - .3))); K.cap(ccw(D), y0 + TOP, C['#c9c1b1'], 51);
  // nothing drives or walks through it
  for (let i = 0; i < 40; i++) { const p = k => at(Math.sin(k / 40 * PI * 2) * (RB + .25), Math.cos(k / 40 * PI * 2) * (RB + .25)); hashWall(p(i), p(i + 1), y0 - 3, y0 + 7); }
}

// ---- the signs at the edge of the island; a frame's s runs from the reader's right to the left
const GAL = '#a3a8ab', BLUE = '#1c55b0';
function chevrons(K, x, z, f, w, n) { const g = groundH(x, z) + .3, F = K.at(x, z, f, w, g); for (const s of [w * .15, w * .85]) { K.box(F, s - .04, s + .04, -.3, 1.3, -.12, -.04, C[GAL], 15, 'b+'); } post(x, z); K.box(F, 0, w, 1.3, 2.1, -.05, 0, C['#d3e021'], 15, '+'); K.front(F, .06, w - .06, 1.36, 2.04, .012, C['#e9ebea'], 15); const s = (w - .12) / n; for (let i = 0; i < n; i++) { const a = w - .1 - i * s, b = -s * .42, e = -s * .4; for (const [y0, y1] of [[1.7, 2.04], [1.7, 1.36]]) K.q(F, [[a, y0, .02], [a + b, y0, .02], [a + b + e, y1, .02], [a + e, y1, .02]], [0, 0, 1], C['#17181a']); } }
function round(K, x, z, f) { const g = groundH(x, z) + .3, F = K.at(x, z, f, 1, g), Y = 2.1; K.box(F, .46, .54, -.3, Y, -.12, -.04, C[GAL], 15, 'b+'); post(x, z); const disc = (r, o, c) => { for (let i = 0; i < 24; i++) { const p = k => [.5 + Math.cos(k / 24 * PI * 2) * r, Y + Math.sin(k / 24 * PI * 2) * r, o]; K.q(F, [[.5, Y, o], p(i), p(i + 1)], [0, 0, 1], c); } }; disc(.48, -.03, C[GAL]); disc(.48, 0, C['#f2f3f2']); disc(.455, .01, C[BLUE]); K.front(F, .2, .66, Y - .05, Y + .05, .02, C['#ffffff']); K.q(F, [[.82, Y, .02], [.6, Y + .17, .02], [.6, Y - .17, .02]], [0, 0, 1], C['#ffffff']); }
function directions(K, x, z, f) {
  const w = 2.3, g = groundH(x, z) + .3, F = K.at(x, z, f, w, g), y0 = 1.15, y1 = 2.75, m = (y0 + y1) / 2; for (const s of [.5, 1.05, 1.55]) K.box(F, s - .04, s + .04, -.3, 2.9, -.14, -.05, C[GAL], 15, 'b+'); post(x, z, .5);
  const plate = (e, o, c, N1 = 1) => { K.q(F, [[w - .35 - e, y0 + e, o], [w - .35 - e, y1 - e, o], [e, y1 - e, o], [e, y0 + e, o]], [0, 0, N1], c); K.q(F, [[w - e * 1.6, m, o], [w - .35 - e, y1 - e, o], [w - .35 - e, y0 + e, o]], [0, 0, N1], c); }; plate(0, -.04, C[GAL], -1); plate(0, 0, C['#f2f3f2']); plate(.05, .012, C[BLUE]);
  K.box(F, w - 1.72, w - 1.42, y0 + .12, y0 + .5, .012, .02, C['#0a7a45'], 15);
  [['ΚΟΝΙΑ', 'Konia', '2 km'], ['Κ. ΠΑΦΟΣ', 'K. Pafos', '6 km'], ['ΛΕΜΕΣΟΣ', 'Lemesos', '66 km']].forEach(([a, b, d], i) => { const y = y1 - .2 - i * .5; K.text(F, w - .42 - a.length * .062, y, .04, .24, a, { c: '#f0c83a', w: a.length * .125 }); K.text(F, w - .42 - b.length * .055, y - .23, .04, .24, b, { c: '#ffffff', w: b.length * .11 }); K.text(F, w - 2, y - .12, .04, .24, d, { c: '#ffffff', w: d.length * .1 }); }); K.text(F, w - 1.57, y0 + .31, .04, .2, 'A6', { c: '#ffffff', w: .22 });
}
function lights(K, x, z, f) { const g = groundH(x, z) + .3, F = K.at(x, z, f, 1.2, g); K.box(F, .54, .66, -.3, 4.4, -.12, 0, C[GAL], 15, 'b+'); post(x, z); for (const s of [.27, .93]) { K.box(F, s - .16, s + .16, 2.75, 4.05, -.1, .12, C['#1d1f21'], 15, '+'); ['#5a1512', '#5a4312', '#12401f', '#12401f'].forEach((c, i) => { const y = 3.88 - i * .31; for (let k = 0; k < 10; k++) { const p = j => [s + Math.cos(j / 10 * PI * 2) * .11, y + Math.sin(j / 10 * PI * 2) * .11, .13]; K.q(F, [[s, y, .13], p(k), p(k + 1)], [0, 0, 1], C[c]); } K.box(F, s - .13, s + .13, y + .11, y + .13, .12, .27, C['#1d1f21'], 15); }); K.box(F, Math.min(s, .6), Math.max(s, .6), 3.95, 4, -.08, -.03, C[GAL], 15); } }
function signs(K) {
  const L = line(7.5, .5), near = (x, z) => L.reduce((b, p) => hyp(p[0] - x, p[1] - z) < hyp(b[0] - x, b[1] - z) ? p : b), f0 = Math.atan2(N[0], -N[1]);
  // the group in the picture, facing the main road: r = metres to the right of the middle
  const on = r => { let b = null; for (const p of L) { const n = (p[0] - P0[0]) * N[0] + (p[1] - P0[1]) * N[1], q = (p[0] - P0[0]) * R[0] + (p[1] - P0[1]) * R[1]; if (n > 0 && (!b || Math.abs(q - r) < b[1])) b = [p, Math.abs(q - r)]; } return b[0]; };
  chevrons(K, ...on(-8.6), f0, 1.9, 4); directions(K, ...on(-5.2), f0); lights(K, ...on(-3.4), f0); chevrons(K, ...on(-.6), f0, 3.3, 4); round(K, ...on(3), f0);
  // the other ways in: from the motorway, from Mesogi and from the west
  for (const [n, e] of [[5645, 9621], [5628, 7751], [5643, 7674]]) { const E = W.edges[e], q = E.p[E.p.length - 1], b = E.p[E.p.length - 3], l = hyp(q[0] - b[0], q[1] - b[1]), d = [(q[0] - b[0]) / l, (q[1] - b[1]) / l], p = near(q[0] + d[0] * 9, q[1] + d[1] * 9), f = Math.atan2(-d[0], d[1]); void n; chevrons(K, p[0], p[1], f, 3.3, 4); const s = near(p[0] - d[1] * 3, p[1] + d[0] * 3); round(K, ...s, f); }
}

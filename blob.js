// Smooth bodies from a distance field: s(x, y, z) is negative inside. Gives one mesh with shared points (naive surface nets).
export const cap = (x, y, z, a, b, ra, rb) => { const u = b[0] - a[0], v = b[1] - a[1], w = b[2] - a[2], X = x - a[0], Y = y - a[1], Z = z - a[2], t = Math.max(0, Math.min(1, (X * u + Y * v + Z * w) / (u * u + v * v + w * w))); return Math.hypot(X - u * t, Y - v * t, Z - w * t) - (ra + (rb - ra) * t); };
export const join = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const rbox = (x, y, z, a, b, c, r) => { const X = Math.abs(x) - a + r, Y = Math.abs(y) - b + r, Z = Math.abs(z) - c + r; return Math.hypot(Math.max(X, 0), Math.max(Y, 0), Math.max(Z, 0)) + Math.min(Math.max(X, Y, Z), 0) - r; };
export function surface(s, lo, hi, h) {
  const n = [0, 1, 2].map(k => Math.ceil((hi[k] - lo[k]) / h) + 1), [A, B] = n, F = new Float32Array(n[0] * n[1] * n[2]), id = (i, j, k) => i + A * (j + B * k), P = [], N = [], I = [], at = new Int32Array(F.length).fill(-1);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) F[id(i, j, k)] = s(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < B - 1; j++) for (let i = 0; i < A - 1; i++) {
    let x = 0, y = 0, z = 0, c = 0; const f = q => F[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) if (!(q & b)) { const u = f(q), v = f(q | b); if (u < 0 !== v < 0) { const t = u / (u - v); x += (q & 1) + (b === 1 ? t : 0); y += (q >> 1 & 1) + (b === 2 ? t : 0); z += (q >> 2) + (b === 4 ? t : 0); c++; } }
    if (!c) continue; const p = [lo[0] + (i + x / c) * h, lo[1] + (j + y / c) * h, lo[2] + (k + z / c) * h], e = h * .4, g = [s(p[0] + e, p[1], p[2]) - s(p[0] - e, p[1], p[2]), s(p[0], p[1] + e, p[2]) - s(p[0], p[1] - e, p[2]), s(p[0], p[1], p[2] + e) - s(p[0], p[1], p[2] - e)], l = Math.hypot(...g) || 1, d = s(...p); for (let q = 0; q < 3; q++) p[q] -= g[q] / l * d; at[id(i, j, k)] = P.length; P.push(p); N.push(g.map(v => v / l));
  }
  const S = [1, A, A * B]; for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < B - 1; j++) for (let i = 1; i < A - 1; i++) { const o = id(i, j, k); for (let a = 0; a < 3; a++) { const u = F[o] < 0; if (u === F[o + S[a]] < 0) continue; const p = S[(a + 1) % 3], q = S[(a + 2) % 3], v = [at[o], at[o - p], at[o - p - q], at[o - q]]; if (v.some(w => w < 0)) continue; u ? I.push(v[0], v[1], v[2], v[0], v[2], v[3]) : I.push(v[0], v[2], v[1], v[0], v[3], v[2]); } }
  return { P, N, I };
}
// a right hand; x away from the body, y towards the wrist, z across the fingers with the thumb at -z. 0,0,0 is the middle of the fist
const F4 = [[-.031, .0092, .96], [-.0102, .0096, 1.04], [.0104, .0092, 1], [.0298, .0082, .86]], memo = {};
export function hand(fist) {
  return memo[fist] ||= (() => {
    const sm = join, fing = F4.map(([z, r, l]) => fist ? [[.0215, .021, z, r * 1.12], [.0262, -.006, z, r * 1.06], [.0085, -.0265 * l, z * .98, r], [-.0145, -.0215 * l, z * .95, r * .95], [-.0215, -.003, z * .93, r * .86]] : [[.0195, .012, z, r * 1.08], [.0175, -.012 * l, z * 1.02, r], [.008, -.036 * l, z * 1.03, r * .94], [-.004, -.055 * l, z * 1.02, r * .84]]);
    const th = fist ? [[.012, .056, -.026, .0125], [.004, .029, -.0465, .0122], [-.0085, .008, -.0525, .0106], [-.0225, -.009, -.0475, .0092]] : [[.012, .056, -.024, .0125], [.003, .03, -.043, .0118], [-.003, .008, -.053, .0098], [-.006, -.011, -.055, .0084]];
    const s = (x, y, z) => {
      let d = cap(x, y, z / 1.32, [.019, .15, 0], [.018, .083, 0], .0265, .0205); d = sm(d, rbox(x - .0178 - (z * z) * -2.2, y - .042, z * (1 - (y - .02) * 1.6) + .001, .0128, .035, .0405, .0125), .022);
      const chain = (c, k, e) => { for (let i = 0; i < c.length - 1; i++) { const a = c[i], b = c[i + 1]; e = i ? sm(e, cap(x, y, z, a, b, a[3], b[3]), fist ? .009 : .003) : cap(x, y, z, a, b, a[3], b[3]); } return e; };
      let f = 1; for (const c of fing) { const e = chain(c); f = f === 1 ? e : sm(f, e, fist ? .0045 : .0022); } d = sm(d, f, .009); d = sm(d, chain(th), .012); d = sm(d, cap(x, y, z, [.008, .06, -.018], [.006, .03, -.034], .0125, .011), .014);                          // the ball of the thumb
      for (const [z0] of F4) { const q = Math.hypot(x - (fist ? .031 : .0275), y - .0185, z - z0) - .0035; d = sm(d, q, .007); } return d; };                       // knuckles
    const m = surface(s, [-.045, -.075, -.075], [.06, .125, .062], fist ? .0044 : .0066), tips = [...fing, th].map(c => c.at(-1));
    // how light each point is: nails a little lighter, folds between the fingers and at the joints a little darker and redder
    m.k = m.P.map(p => { let k = 0; for (const [i, t] of tips.entries()) if (Math.hypot(p[0] - t[0], p[1] - t[1], p[2] - t[2]) < .0135) k = Math.max(k, .35); for (const c of [...fing, th]) for (let i = 1; i < c.length - 1; i++) { const q = Math.hypot(p[0] - c[i][0], p[1] - c[i][1], p[2] - c[i][2]); if (q < c[i][3] * 1.3) k = Math.min(k, -.3); } return k; }); return m;
  })();
}

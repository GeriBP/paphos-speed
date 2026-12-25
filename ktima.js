// Where the old town is, and what its ordinary houses look like.
import { rnd, inPoly } from './world.js';

// 28 October Square, and the two halves of Kennedy Square
export const SQ = [[326.6, -977.6], [325.9, -976.6], [314.3, -959.3], [310.8, -951.5], [305.8, -947.2], [288.2, -932.2], [285.7, -929.9], [273.7, -920.2], [236.3, -887.8], [234.7, -884.9], [230.5, -877.1], [225.9, -854.6], [228, -851.3], [239.7, -844.7], [250.9, -839.7], [271.6, -830.7], [278.6, -833.8], [270.5, -840.5], [264.9, -846.1], [262.7, -849.5], [261.4, -852.6], [260.8, -855.2], [260.4, -858.1], [260.4, -860.5], [260.6, -862.7], [261.6, -866.9], [264.7, -871.1], [317.6, -916.8], [334.1, -905.3], [338.4, -904.4], [342, -906], [365.8, -933.9], [371.5, -940], [335, -970.7]];
export const KENNEDY = [[226.7, -1046], [228.2, -1038], [232.7, -1036.6], [237.7, -1037.1], [241.7, -1039.4], [250.7, -1045.1], [252.8, -1046.6], [254.5, -1051.1], [254.7, -1055.5], [254.3, -1065.5], [255.4, -1082.3], [256.4, -1093.4], [258.3, -1104.9], [263.5, -1115.9], [264.8, -1120.8], [263.7, -1124.8], [257.3, -1132.7], [220.7, -1110.5], [219.2, -1108], [217.2, -1102.2], [220.3, -1087.2], [223, -1075]];
export const KEN2 = [[269.2, -1067.8], [266, -1069.2], [266.3, -1060.5], [268.6, -1045.8], [272.1, -1037.1], [275.2, -1030.4], [283.5, -1021.3], [292, -1015.4], [308.2, -1040.4]];
// the shopping streets that are paved in dark and light slabs
export const CORE = [[-60, -1450], [60, -1450], [150, -1430], [330, -1330], [400, -1260], [330, -1190], [320, -1010], [240, -1000], [90, -1040], [20, -1140], [20, -1300], [-60, -1340]];


// footpaths give way to the paving of the squares: the parts of a path that lie outside
export const paved = (x, z) => [SQ, KENNEDY, KEN2].some(P => inPoly(P, x, z));
export function outside(p) { const o = []; let run = []; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2)); for (let j = 0; j < n; j++) { const f = j / n, g = (j + 1) / n, q = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f], r = [a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g]; if (paved((q[0] + r[0]) / 2, (q[1] + r[1]) / 2)) { if (run.length > 1) o.push(run); run = []; } else { if (!run.length) run.push(q); run.push(r); } } } if (run.length > 1) o.push(run); return o; }

// ---- the ordinary houses of Ktima
export const KTIMA = [[-70, -1470], [70, -1560], [170, -1440], [360, -1400], [560, -1260], [600, -1060], [560, -860], [420, -720], [60, -690], [-60, -800], [-60, -1040], [-40, -1300]];
const pick = (a, r) => a[Math.min(a.length - 1, Math.floor(r * a.length))];
export function oldStyle(bi, kind, fl, shop, A, x, z) {
  const mk = x < 75 && z < -1290, r0 = rnd(bi, 401), r = mk && r0 > .34 && r0 < .56 ? r0 + .19 : r0, a = rnd(bi, 402), b = rnd(bi, 403), c = rnd(bi, 404), SH = ['#2f5a48', '#2f5a48', '#3f6f9a', '#6b4630', '#7d8a8c', '#a8432f'], n = A < 420 ? Math.min(fl, r < .8 ? 2 : 3) : Math.min(fl, 4), sh = pick(SH, b);
  const G = shop ? { t: c < .55 ? 'arch' : 'glass', w: 2.1, h: 2.9, rise: .85, fc: sh, awn: a > .72 ? pick(['#a5332b', '#2f6b4a', '#e9e2d0', '#c9862f'], b) : 0 } : { t: c < .5 ? 'arch' : 'win', w: c < .5 ? 1.5 : 1.1, h: c < .5 ? 2.6 : 1.6, rise: .7, sh: c < .5 ? null : sh, fc: '#5a4636' };
  if (r < .34) { const w = pick(['#f7f4ec', '#f3ead3', '#efe2c2', '#f6f3ea'], a); return { fl: n, gh: 4.1, fh: 3.6, wc: w, bay: 3.8, par: .55, cor: '#ece3cc', co: .26, ct: .24, band: { c: '#e6d9b9' }, t: (i, m) => i % 2 === (m > 2 ? 1 : 0) ? { t: 'bal', w: 1.15, h: 2.45, d: .95, gap: .9, rail: 12, railc: '#1d1f22', slab: '#d9c8a2', sh, fc: '#e9e2d0' } : { t: 'win', w: 1.05, h: 1.75, sill: .7, sh, frame: '#dccaa2', fc: '#e9e2d0' }, g: { ...G, wc: b < .4 ? '#d5bf95' : w, wk: b < .4 ? 41 : 40 } }; }
  if (r < .56) { const w = pick(['#d8c096', '#dcc79f', '#cdb488'], a); return { fl: n, gh: 4, fh: 3.5, wc: w, wk: 41, bay: 3.7, par: .2, t: (i, m) => i === m >> 1 && m > 1 ? { t: 'bal', w: 1.2, h: 2.4, d: 1, gap: .8, rail: 12, railc: '#1d1f22', sh, fc: '#ece4d0', wk: 41 } : { t: 'win', w: 1.05, h: 1.7, sill: .75, sh, fc: '#ece4d0', rc: '#e6d8b6' }, g: { ...G, wc: w, wk: 41 }, tile: A < 700 ? { d: 4, r: 1.6, e: .55, c: pick(['#b5603c', '#a9583a', '#bf6f47'], c) } : null }; }
  if (r < .74) { const w = pick(['#e3a06e', '#e8b98c', '#dfae62', '#e59a78', '#b9cfe0', '#e8d29a'], a); return { fl: n, gh: 4, fh: 3.5, wc: w, bay: 3.7, par: .5, cor: '#f6f1e4', co: .3, ct: .28, band: { c: '#f6f1e4' }, t: (i, m) => i % 3 === 1 ? { t: 'bal', w: 1.2, h: 2.4, d: 1, gap: .7, rail: b < .5 ? 12 : 49, railc: b < .5 ? '#1d1f22' : '#f6f1e4', sh, fc: '#f0ebdf' } : { t: 'win', w: 1.05, h: 1.7, sill: .75, sh, frame: '#f6f1e4', fc: '#f0ebdf' }, g: G }; }
  const w = pick(['#f4f2ec', '#e9e2d2', '#f0ead9', '#dfe1de'], a); return { fl: n, gh: 3.9, fh: 3.1, wc: w, bay: 3.9, par: .8, t: (i, m, f) => b < .5 ? { t: 'bal', rail: a < .5 ? 'solid' : 12, railc: a < .5 ? '#f6f4ee' : '#2b2d30', gap: .1, d: 1.2, fc: '#d9d6cc' } : { t: 'ribbon', fc: '#d5d3cc', sill: .9, beam: .5 }, g: shop ? { t: 'glass', band: '#e6dfcf', awn: c > .6 ? pick(['#a5332b', '#2f6b4a', '#e9e2d0'], a) : 0 } : { t: 'win', w: 1.5, h: 1.4 } };
}

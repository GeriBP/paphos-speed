# Paints the seamless ground and wall textures of the game. usage: textures.py <out folder> [name...]
import numpy as np, sys
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter
from PIL import Image, ImageDraw
out = sys.argv[1]; want = sys.argv[2:]; S = 1024; rng = np.random.default_rng(7)
def G(a, s): return gaussian_filter(a, s, mode='wrap')
def noise(s, seed=0, n=S):  # seamless noise with features of about s pixels, mean 0, deviation 1
    a = np.random.default_rng(seed).standard_normal((n, n)).astype('f4'); a = G(a, s); return (a - a.mean()) / a.std()
def fbm(s, seed, k=5): return sum(noise(max(.6, s / 2 ** i), seed + i) * .55 ** i for i in range(k)) / 1.6
def cells(n, seed, n2=S):  # distance to the nearest and second nearest of n points, and its number
    r = np.random.default_rng(seed); p = r.random((n, 2)) * n2; q = np.concatenate([p + [a * n2, b * n2] for a in (-1, 0, 1) for b in (-1, 0, 1)]); keep = ((q > -60) & (q < n2 + 60)).all(1); ids = np.tile(np.arange(n), 9)[keep]
    y, x = np.mgrid[0:n2, 0:n2]; d, i = cKDTree(q[keep]).query(np.stack([y, x], -1).reshape(-1, 2) + .5, k=2, workers=-1); return d[:, 0].reshape(n2, n2).astype('f4'), d[:, 1].reshape(n2, n2).astype('f4'), ids[i[:, 0]].reshape(n2, n2)
def normal(h, k): gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; return .5 - gx * .5, .5 - gy * .5
def save(n, *ch): a = np.stack(ch, -1) if ch[0].ndim == 2 else ch[0]; Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype('u1')).save(f'{out}/{n}.webp', quality=90, method=5)
def on(n): return not want or n in want
if on('asphalt'):   # 2.4 m; red: brightness (mean .5), green and blue: slope
    d, e, i = cells(30000, 1); r = np.random.default_rng(3); g = r.normal(0, 1, 30000)[i]; edge = np.clip((e - d) / 2.6, 0, 1); d2, e2, i2 = cells(5200, 2); big = np.clip((e2 - d2) / 4, 0, 1) * (r.random(5200)[i2] < .45); g2 = r.normal(0, 1, 5200)[i2]
    h = edge * (.6 + .25 * g) * (1 - big) + big * (1 + .2 * g2); a = .5 + .085 * (h - h.mean()) / h.std() + .05 * g * edge + .05 * g2 * big + .018 * noise(30, 5) + .012 * noise(8, 6); a = G(a, .6); nx, ny = normal(G(h, .8), .55); save('asphalt', a - a.mean() + .5, nx, ny)
if on('soil'):      # 5 m of dry earth: dust, pebbles, dead stalks
    h = fbm(60, 10) * .5; a = np.stack([.60 + .045 * fbm(70, 20), .515 + .042 * fbm(70, 20), .395 + .038 * fbm(70, 20)], -1); a *= (1 + .05 * noise(1.1, 30) + .05 * noise(3, 31))[..., None]
    for n, lo, hi, s in ((9000, .1, 2.2, 1), (1500, .5, 5.5, 2), (260, 2, 11, 3)):
        d, e, i = cells(n, 40 + s); r = np.random.default_rng(50 + s); R = (lo + (hi - lo) * r.random(n) ** 3)[i]; m = np.clip((R - d) / 1.2, 0, 1) * np.clip((e - d) / 1.5, 0, 1); dome = np.sqrt(np.clip(1 - (d / np.maximum(R, .1)) ** 2, 0, 1)); c = np.array([[.70, .66, .58], [.55, .50, .43], [.78, .74, .66], [.48, .42, .34]])[r.integers(0, 4, n)][i] * (.72 + .36 * dome)[..., None]
        sh = np.roll(G(m, 1.2), (3 * s // 2, 2 * s), (0, 1)); a *= (1 - .28 * sh * (1 - m))[..., None]; a = a * (1 - m[..., None]) + c * m[..., None]; h = np.maximum(h, h * (1 - m) + (h.mean() + dome * R * .16) * m)
    im = Image.new('L', (S * 2, S * 2), 0); dr = ImageDraw.Draw(im); r = np.random.default_rng(9)
    for k in range(5200):
        x, y, an, L = r.random() * S * 2, r.random() * S * 2, r.random() * 6.28, 14 + r.random() * 46; an2 = an + r.normal(0, .5); p = [(x, y), (x + np.cos(an) * L, y + np.sin(an) * L), (x + np.cos(an) * L + np.cos(an2) * L, y + np.sin(an) * L + np.sin(an2) * L)]; v = int(90 + 165 * r.random())
        for ox in (-2 * S, 0, 2 * S):
            for oy in (-2 * S, 0, 2 * S): dr.line([(q[0] + ox, q[1] + oy) for q in p], fill=v, width=2)
    m = np.asarray(im.resize((S, S), 1), 'f4') / 255 * np.clip(.55 + .5 * fbm(110, 70), 0, 1); a = a * (1 - np.roll(m, (2, 2), (0, 1))[..., None] * .35); a = a * (1 - m[..., None]) + np.array([.80, .70, .46]) * m[..., None]; save('soil', a); nx, ny = normal(G(h + m * .6, .8), .5); save('soil_n', nx, ny, np.clip(.5 + h * .15, 0, 1))
if on('grass'):     # 3 m of lawn from above, thousands of blades
    im = Image.new('RGB', (S * 2, S * 2), (40, 52, 18)); dr = ImageDraw.Draw(im); r = np.random.default_rng(12); K = 60000
    for k in range(K):
        t = k / K; x, y, an, L = r.random() * S * 2, r.random() * S * 2, r.random() * 6.28, 12 + r.random() * 26; b = .42 + .62 * t + r.normal(0, .07); dry = r.random() < .07; c = np.array([.66, .60, .34] if dry else [.36 + r.normal(0, .035), .50 + r.normal(0, .03), .17]) * b * 255; w = 2.6; x2, y2 = x + np.cos(an) * L, y + np.sin(an) * L; px, py = -np.sin(an) * w, np.cos(an) * w
        for ox in ((0,) if 45 < x < S * 2 - 45 else (-2 * S, 0, 2 * S)):
            for oy in ((0,) if 45 < y < S * 2 - 45 else (-2 * S, 0, 2 * S)): dr.polygon([(x + px + ox, y + py + oy), (x2 + ox, y2 + oy), (x - px + ox, y - py + oy)], fill=tuple(int(np.clip(q, 0, 255)) for q in c))
    a = np.asarray(im.resize((S, S), 1), 'f4') / 255; a *= (1 + .07 * noise(26, 80) + .05 * noise(80, 81))[..., None]; save('grass', a)
if on('wall'):      # 2.5 m of rendered wall; red: brightness, green and blue: slope of the plaster; also used as general roughness of stone and concrete
    n1, n2, n3 = noise(1.2, 90), noise(3.4, 91), fbm(40, 92); d, e, i = cells(2600, 93); pit = np.clip(1.6 - d, 0, 1) * (np.random.default_rng(4).random(2600) < .35)[i]; h = n2 * .5 + n1 * .35 + n3 * .5 - pit * 2.2; a = .5 + .022 * n1 + .022 * n2 + .035 * n3 - .16 * pit; nx, ny = normal(h, .16); save('wall', a, nx, ny)
if on('noise'):     # four kinds of cloudy noise in one picture, used at many sizes in place of computed noise
    n = 512; f = lambda s, k: np.clip(.5 + .2 * sum(noise(s / 2 ** i, k + i, n) * .5 ** i for i in range(5)) / 1.2, 0, 1); a = np.stack([f(40, 200), f(24, 210), f(60, 220)], -1); Image.fromarray((a * 255).astype('u1')).save(f'{out}/noise.webp', quality=92, method=5)
if on('water'):     # slopes of small sea waves, seamless; built from many wave trains with the energy of a light breeze
    n = 512; kx = np.fft.fftfreq(n, 1 / n)[None]; ky = np.fft.fftfreq(n, 1 / n)[:, None]; k = np.hypot(kx, ky); k[0, 0] = 1; an = np.arctan2(ky, kx); amp = k ** -1.72 * np.exp(-(3.2 / k) ** 2) * (.25 + np.abs(np.cos((an - .6) / 1)) ** 2) * np.exp(-(k / 150) ** 2); amp[0, 0] = 0; r = np.random.default_rng(5); H = amp * np.exp(2j * np.pi * r.random((n, n))); sx = np.fft.ifft2(H * 1j * kx).real; sy = np.fft.ifft2(H * 1j * ky).real; hh = np.fft.ifft2(H).real; sx /= sx.std() * 6.5; sy /= sy.std() * 6.5; hh /= hh.std() * 6.5; save('water', .5 + sx * .5 * 1.6, .5 + sy * .5 * 1.6, .5 + hh * .5 * 1.6)

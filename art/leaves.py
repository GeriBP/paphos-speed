# Paints the leaf and bark sheet of all plants (2048 x 2048, colour + alpha). usage: leaves.py <out folder>
# Every leaf is a small lit shape: turned out of the plane, folded along its rib, lighter and yellower towards the front.
import numpy as np, sys, math
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, distance_transform_edt
out = sys.argv[1]; Q = 2; N = 2048; R = np.random.default_rng(11)
sheet = Image.new('RGBA', (N, N), (0, 0, 0, 0))
class Cell:
    def __init__(s, x, y, w, h): s.x, s.y, s.w, s.h = x, y, w, h; s.i = Image.new('RGBA', (w * Q, h * Q), (0, 0, 0, 0)); s.d = ImageDraw.Draw(s.i)
    def poly(s, P, c): s.d.polygon([(p[0] * Q, p[1] * Q) for p in P], fill=tuple(int(max(0, min(255, v))) for v in c) + (255,))
    def line(s, P, c, w): s.d.line([(p[0] * Q, p[1] * Q) for p in P], fill=tuple(int(max(0, min(255, v))) for v in c) + (255,), width=max(1, int(w * Q)), joint='curve')
    def leaf(s, x, y, a, l, w, c, v, fold=.16, shape=.42, rib=True):
        ca, sa = math.cos(a), math.sin(a); f = lambda u, t: (x + ca * u - sa * t, y + sa * u + ca * t); up, lo = [], []
        for k in range(0, 9): t = k / 8; b = w * math.sin(math.pi * t ** (shape / .5 * .72 + .28)) ** .85; up.append(f(l * t, -b)); lo.append(f(l * t, b))
        s.poly(up + [f(0, 0)], [q * v * (1 + fold) for q in c]); s.poly(lo + [f(0, 0)], [q * v * (1 - fold) for q in c])
        if rib: s.line([f(0, 0), f(l * .92, 0)], [min(255, q * v * 1.28 + 10) for q in c], .7)
    def done(s, soft=0):
        # colour bleeds out under the transparent part, so that small copies have no dark rims
        i = s.i.resize((s.w, s.h), Image.LANCZOS); a = np.asarray(i).astype('f4'); A = np.asarray(s.i).astype('f4'); w = A[..., 3:] / 255; c = (A[..., :3] * w).reshape(s.h, Q, s.w, Q, 3).sum((1, 3)); q = w.reshape(s.h, Q, s.w, Q, 1).sum((1, 3)); rgb = np.where(q > .01, c / np.maximum(q, .01), 0)
        ix = distance_transform_edt(q[..., 0] <= .01, return_distances=False, return_indices=True); rgb = rgb[ix[0], ix[1]]; sheet.paste(Image.fromarray(np.dstack([np.clip(rgb, 0, 255), a[..., 3]]).astype('u1'), 'RGBA'), (s.x, s.y))
def branch(C, n_side, leafl, leafw, cols, spread=1., per=11, twig=(96, 82, 64), pair=False, layers=3, bend=.25, droop=0., dens=1., shape=.42, rib=True):
    # a spray of leaves: main twig from the bottom middle, side twigs, three layers from dark (behind) to light (in front)
    w, h = C.w, C.h
    for L in range(layers):
        br = [.50, .78, 1.05][L] if layers == 3 else 1; tw = []
        a0 = -math.pi / 2 + R.normal(0, .12); x, y = w * .5 + R.normal(0, w * .03), h * .97; pts = [(x, y)]
        for k in range(12): a0 += R.normal(0, bend * .3); x += math.cos(a0) * h * .068; y += math.sin(a0) * h * .068; pts.append((x, y))
        tw.append(pts)
        for i in range(n_side):
            t = .10 + .86 * (i + R.random() * .8) / n_side; p = pts[min(11, int(t * 12))]; sd = 1 if (i + L) % 2 else -1; a = -math.pi / 2 + sd * (1.25 - .75 * t + R.normal(0, .16)) * spread; ln = h * (.40 * math.sin(math.pi * (.22 + .72 * t)) + .06); q = [p]; X, Y = p
            for k in range(7): a += R.normal(0, bend * .4) - sd * .05 + droop * .06; X += math.cos(a) * ln / 7; Y += math.sin(a) * ln / 7; q.append((X, Y))
            tw.append(q)
        for q in tw: C.line(q, [v * (.6 + .3 * L) for v in twig], 1.6 if q is not pts else 3)
        for q in tw:
            m = int(per * dens * (1.5 if q is pts else 1))
            for j in range(m):
                t = (j + R.random()) / m; k = min(len(q) - 2, int(t * (len(q) - 1))); u = t * (len(q) - 1) - k; X = q[k][0] + (q[k + 1][0] - q[k][0]) * u; Y = q[k][1] + (q[k + 1][1] - q[k][1]) * u; ta = math.atan2(q[k + 1][1] - q[k][1], q[k + 1][0] - q[k][0])
                for sd in ((-1, 1) if pair else (R.choice((-1, 1)),)):
                    a = ta + sd * R.uniform(.45, 1.15) + droop * .3; turn = R.random(); f = .35 + .65 * turn; l = leafl * R.uniform(.7, 1.15) * (.72 + .28 * R.random()); c = cols[R.integers(len(cols))]
                    v = br * (.72 + .5 * R.random()) * (.82 + .3 * turn); mg = 5; ex, ey = X + math.cos(a) * l, Y + math.sin(a) * l
                    if mg < ex < w - mg and mg < ey < h - mg and mg < X < w - mg: C.leaf(X, Y, a, l, leafw * f * l / leafl, c, v, .10 + .16 * R.random(), shape, rib)
C = Cell(0, 0, 512, 512); branch(C, 15, 34, 10, [(74, 98, 44), (86, 108, 48), (66, 88, 42), (104, 122, 56)], per=13); C.done()                                   # ficus, carob
C = Cell(512, 0, 512, 512); branch(C, 13, 40, 13, [(80, 106, 46), (92, 116, 50), (70, 94, 42), (118, 134, 60)], per=11, spread=1.1); C.done()                   # broad leaves
C = Cell(1024, 0, 512, 512); branch(C, 14, 31, 3.6, [(118, 128, 98), (132, 141, 112), (98, 110, 80), (158, 164, 140)], per=14, pair=True, droop=.4, rib=False); C.done()   # olive
def needles(C, cols, n=64):
    # Paphos pine: bare twigs that end in round tufts of fine needles, dark ones behind, light ones in front
    w, h = C.w, C.h; T = []
    for i in range(n):
        t = (i + .5) / n; a = -math.pi / 2 + (R.random() - .5) * 2.5; r = h * .425 * math.sqrt(R.uniform(.04, 1.)); T.append((w * .5 + math.cos(a) * r * 1.12, h * .56 + math.sin(a) * r + (h * .16 if i % 3 == 0 else 0), a, t))
    C.line([(w * .5, h * .97), (w * .503, h * .75), (w * .5, h * .45)], (62, 50, 38), 3)
    for x, y, a, t in T: q = h * (.94 - .44 * R.random() ** .8); q = max(q, min(h * .9, y + h * .06)); C.line([(w * .5, q), (w * .5 + (x - w * .5) * .5, q + (y - q) * .38), (x, y)], [v * (.5 + .4 * t) for v in (104, 84, 64)], 1.6)   # twigs leave the stem at different heights
    for x, y, a, t in T:
        sz = R.uniform(30, 52); up = R.uniform(-.35, .35) + a; m = 46;   # open tufts: from afar a full one melts into a solid blob
        tone = R.uniform(.86, 1.12)
        for j in range(m):
            q = j / m; b = up + R.normal(0, .72); l = sz * R.uniform(.55, 1.15); k = R.uniform(0, .5); px, py = x - math.cos(up) * 22 * k, y - math.sin(up) * 22 * k; c = cols[R.integers(len(cols))]; v = (.42 + .62 * t) * (.62 + .55 * q) * tone; ex, ey = px + math.cos(b) * l, py + math.sin(b) * l + l * .06
            if 4 < ex < w - 4 and 4 < ey < h - 4: mx, my = px + (ex - px) * .5, py + (ey - py) * .5; C.line([(px, py), (mx, my)], [g * v * .82 for g in c], 1.7); C.line([(mx, my), (ex, ey)], [g * v * 1.12 for g in c], 1.25)
C = Cell(1536, 0, 512, 512); needles(C, [(82, 97, 60), (95, 109, 70), (72, 86, 56), (112, 121, 82)]); C.done()                                                     # pine
C = Cell(0, 512, 512, 512)                                                                                                                                          # cypress: scaly upright sprays
for L in range(3):
    for i in range(26):
        x = 512 * R.uniform(.16, .84); y = 512 * R.uniform(.5, .98); a = -math.pi / 2 + (x / 512 - .5) * .9; ln = R.uniform(120, 250) * (1.1 - abs(x / 512 - .5)); c = [(58, 76, 42), (68, 88, 48), (50, 66, 38), (84, 102, 56)][R.integers(4)]
        for k in range(34):
            t = k / 34; X = x + math.cos(a) * ln * t + R.normal(0, 1.5); Y = y + math.sin(a) * ln * t
            for sd in (-1, 1):
                l = 34 * (1 - t) + 7; b = a + sd * R.uniform(.35, .75); f = 4
                if 6 < X + math.cos(b) * l < 506 and 6 < Y + math.sin(b) * l < 506: C.leaf(X, Y, b, l, f, c, [.5, .8, 1.08][L] * R.uniform(.75, 1.2), .15, rib=False)
C.done()
C = Cell(512, 512, 512, 512); branch(C, 12, 27, 9, [(84, 112, 50), (74, 98, 46)], per=5, layers=2)                                                                # bougainvillea: three papery bracts round a small flower
for i in range(330):
    r = 235 * math.sqrt(R.random()); a = R.random() * 6.283; x, y = 256 + math.cos(a) * r, 246 + math.sin(a) * r * .95; t = i / 330; c = [(206, 44, 126), (186, 34, 112), (224, 72, 146), (200, 50, 138)][R.integers(4)]; b = R.random() * 6.28; s = R.uniform(10, 17); v = .55 + .55 * t
    if 24 < x < 488 and 24 < y < 488:
        for k in range(3): C.leaf(x, y, b + k * 2.094 + R.normal(0, .2), s * R.uniform(.8, 1.15), s * .42 * R.uniform(.6, 1.1), c, v * R.uniform(.8, 1.15), .10, .4)
        if i % 3 == 0: C.leaf(x, y, b, 4, 1.4, (244, 232, 190), 1, 0, rib=False)
C.done()
def fan(X0, Y0, cols, rib, dry=0):                                                                                                                                    # Washingtonia: a folded fan, its tips split and hanging
    C = Cell(X0, Y0, 512, 512); n = 40
    for L in range(2):
        for i in range(n):
            a = -math.pi / 2 + (i - (n - 1) / 2) / n * 4.3 + (.04 if L else 0) + R.normal(0, .02 + dry * .06); l = 238 * (1 - .12 * abs(i - n / 2) / n * 2) * R.uniform(.88, 1.04); c = cols[i % 3]; w = 11.5; x, y = 256, 262; ca, sa = math.cos(a), math.sin(a); P = lambda u, t: (x + ca * u - sa * t, y + sa * u + ca * t)
            v = (.60 if L == 0 else 1) * R.uniform(.86, 1.14); k = .46 if L else .52; C.poly([P(6, 0), P(l * k, -w), P(l * .97, -1.2), P(l * k, 0)], [q * v * 1.14 for q in c]); C.poly([P(6, 0), P(l * k, w), P(l * .97, 1.2), P(l * k, 0)], [q * v * .78 for q in c]); C.line([P(6, 0), P(l * .9, 0)], [q * v * 1.3 + 8 for q in c], .9)
            if R.random() < .6: C.line([P(l * .6, w * .7), P(l * R.uniform(.8, 1.0), w * R.uniform(.8, 2))], (176, 160, 112), .8)
    C.leaf(256, 500, -math.pi / 2, 250, 5, rib, 1, .2); C.done()
fan(1024, 512, [(98, 114, 68), (110, 126, 76), (90, 104, 62)], (124, 128, 74)); fan(1024, 1536, [(164, 134, 92), (142, 114, 78), (182, 154, 108)], (150, 122, 84), 1)
C = Cell(1536, 512, 512, 512)                                                                                                                                       # hedge and shrub: small dense leaves
for i in range(1350):
    a = R.random() * 6.283; r = 238 * R.random() ** .62 * (.80 + .20 * math.sin(a * 9) * math.sin(a * 4 + 1)); x, y = 256 + math.cos(a) * r, 256 + math.sin(a) * r; t = i / 1350; c = [(82, 108, 46), (70, 94, 42), (96, 120, 54), (112, 132, 60)][R.integers(4)]; l = R.uniform(17, 27); b = a + R.normal(0, .9)
    if 6 < x + math.cos(b) * l < 506 and 6 < y + math.sin(b) * l < 506: C.leaf(x, y, b, l, l * .25 * R.uniform(.5, 1), c, (.42 + .66 * t) * R.uniform(.8, 1.18), .15)
C.done()
def frond(y0, cols, dry=0):                                                                                                                                         # date palm: stiff grey-green leaflets on a pale rib, tip to the right
    C = Cell(0, y0, 1024, 256); n = 118
    for L in range(2):
        for i in range(n):
            t = (i + .5 * L) / n; x = 14 + t * 985; l = 128 * min(1, (.30 + 2.6 * t)) * (1 - .62 * max(0, t - .45) / .55) * R.uniform(.88, 1.06); l = min(l, 122 / math.sin(1.08 - .55 * t))
            for sd in (-1, 1):
                a = sd * (1.08 - .62 * t + R.normal(0, .07 + dry * .16)); c = cols[R.integers(len(cols))]; v = (.66 if L == 0 else 1.02) * R.uniform(.84, 1.16) * (1.06 if sd < 0 else .94); ex = x + math.cos(a) * l
                if ex < 1021 and (not dry or R.random() < .8): C.leaf(x, 128, a, l, 4.6 - 1.4 * t, c, v, .20, .30, False)
    C.poly([(0, 122), (0, 134), (1000, 129.4), (1000, 126.6)], (150, 146, 96) if not dry else (150, 122, 80)); C.line([(0, 125), (1000, 127)], (186, 180, 128) if not dry else (180, 150, 104), 1); C.done()
frond(1024, [(108, 124, 78), (120, 136, 88), (96, 112, 70), (134, 148, 100)]); frond(1280, [(158, 128, 84), (138, 108, 70), (176, 148, 100)], 1)
# ---- bark, 256 wide and 512 high; mirrored up the trunk
def noise(w, h, s, k): a = np.random.default_rng(k).standard_normal((h, w)); a = gaussian_filter(a, s, mode='wrap'); return (a - a.mean()) / a.std()
def put(x, y, a): sheet.paste(Image.fromarray(np.dstack([np.clip(a, 0, 255), np.full(a.shape[:2], 255.)]).astype('u1'), 'RGBA'), (x, y))
yy, xx = np.mgrid[0:512, 0:256].astype('f4')
# date palm: cut leaf bases in slanted rows
u = xx / 256 * 8; v = yy / 512 * 11; row = np.floor(v); f = v - row; s = u + row * .5; g = s - np.floor(s) - .5; id_ = np.floor(s) * 7.3 + row * 13.7; rn = np.abs(np.sin(id_ * 12.9898) * 43758.5) % 1; w = .46 * np.sqrt(np.clip(1.05 - (f - .08) ** 2, 0, 1)); ins = np.clip((w - np.abs(g)) * 14, 0, 1); b = (.42 + .45 * (1 - f) + .2 * rn) * (.35 + .65 * ins) * (1 + .10 * noise(256, 512, (5, 1), 1)); b *= .74 + .26 * np.clip(f * 7, 0, 1); put(1024, 1024, b[..., None] * np.array([168, 146, 118]))
# Washingtonia: grey, fine rings and upright cracks
b = .80 + .05 * noise(256, 512, (2.2, 26), 3) + .06 * noise(256, 512, (30, 2), 4) + .05 * noise(256, 512, 1.2, 5) + .04 * noise(256, 512, 40, 6); ck = noise(256, 512, (24, 1.5), 7); b *= 1 - .42 * np.clip(ck - 1.35, 0, 1); rg = np.sin(yy / 512 * 2 * np.pi * 22 + 1.2 * noise(256, 512, (6, 40), 8)); b *= 1 - .09 * np.clip(rg - .5, 0, 1) * 2; put(1280, 1024, b[..., None] * np.array([158, 145, 130]))
# olive, pine: deep furrows
f1 = noise(256, 512, (20, 5), 9) + .5 * noise(256, 512, (8, 2.4), 10); b = .60 + .26 * np.tanh(f1 * 1.1) + .07 * noise(256, 512, 1.1, 11); put(1536, 1024, b[..., None] * np.array([150, 130, 108]))
# ficus and young street trees: smooth, blotched
b = .84 + .07 * noise(256, 512, 18, 12) + .05 * noise(256, 512, (3, 14), 13) + .04 * noise(256, 512, 1.2, 14); put(1792, 1024, b[..., None] * np.array([148, 138, 122]))
# ---- grass blades and dry stalks in tufts, 512 x 256 each
def tuft(x0, y0, cols, dry):
    C = Cell(x0, y0, 512, 256)
    for i in range(150 if not dry else 120):
        x = 256 + R.normal(0, 95 if not dry else 80); x = min(500, max(12, x)); a = -math.pi / 2 + (x - 256) / 330 + R.normal(0, .22); l = R.uniform(90, 235) * (1 - .35 * abs(x - 256) / 256); k = R.normal(0, .55); p = []; X, Y = x, 255
        for j in range(8): p.append((X, Y)); a += k / 8; X += math.cos(a) * l / 7; Y += math.sin(a) * l / 7
        if any(not (3 < q[0] < 509 and q[1] > 3) for q in p): continue
        c = cols[R.integers(len(cols))]; v0 = (.5 + .55 * i / 130) * R.uniform(.85, 1.15); w = 2.6 if not dry else 1.5
        for j in range(7): t = j / 7; ww = w * (1 - t * .8); C.poly([(p[j][0] - ww, p[j][1]), (p[j][0] + ww, p[j][1]), (p[j + 1][0] + ww * .85, p[j + 1][1]), (p[j + 1][0] - ww * .85, p[j + 1][1])], [q * v0 * (.62 + .45 * t) for q in c])
        if dry and i % 3 == 0:
            for j in range(9): C.leaf(p[7][0] + R.normal(0, 2.5), p[7][1] + j * 3.2 - 4, -math.pi / 2 + R.normal(0, .8), 8, 1.6, (196, 172, 118), v0, .1, rib=False)
    C.done()
tuft(0, 1536, [(98, 128, 52), (84, 112, 44), (118, 140, 64)], 0); tuft(512, 1536, [(186, 160, 106), (170, 142, 90), (150, 136, 84), (204, 182, 130)], 1)
sheet.paste((255, 255, 255, 255), (2016, 2016, 2048, 2048)); sheet.save(out + '/leaves.webp', quality=88, alpha_quality=95, method=5); bg = Image.new('RGB', (N, N), (150, 175, 205)); bg.paste(sheet, (0, 0), sheet); bg.save('/tmp/work/leaf/s.jpg', quality=90)

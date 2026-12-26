"""Pulls every building off the asphalt. Run by hand after buildings.json or roads.json change:

    python3 art/clear_roads.py [game folder]          (needs shapely and numpy)

The map's outlines are right, but the streets are drawn with one width per class, wider than many real ones,
so walls stood up to 3 m inside the carriageway. For each such building this script
  - slides it back, when it is small and has room behind it (keeps its shape), or
  - pulls the wall on that side back, or cuts the corner that sticks out;
and it moves the shop signs with their wall and paves and kerbs the strip that comes free.
Service lanes that run right through a building (a car park below it, a covered passage) now stop at the wall.
Every index in buildings.json and roads.json stays the same; cut lanes add their second half at the end.
Running it again changes nothing that is already clear.
"""
import json, math, sys, os, collections
import shapely
from shapely.geometry import Polygon, LineString, Point, box
from shapely.affinity import translate
from shapely.ops import substring

ROOT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
HC, HR = (-686, 1154), 2050                      # the district with real pavements (street.json)
# hand-modelled squares of the old town: their outlines and paving must stay as mapped
KEEP = {3405, 1972, 3410, 3733, 3728, 3597, 3730, 3729, 3768, 3927, 3748}
KEEP_PAVE = [(20, -1262, 75, -1182), (216, -1136, 312, -1012)]


def load(n): return json.load(open(f'{ROOT}/{n}.json'))


def dump(n, rows):
    with open(f'{ROOT}/{n}.json', 'w') as f:
        f.write('[\n' + ',\n'.join(json.dumps(r, separators=(',', ':'), ensure_ascii=False) for r in rows) + '\n]')


def ring(a, s=10):
    x, z = a[0], a[1]; o = [(x / s, z / s)]
    for i in range(2, len(a), 2): x += a[i]; z += a[i + 1]; o.append((x / s, z / s))
    return o


def unring(c, s=10):
    q = [(round(x * s), round(z * s)) for x, z in c]; o = [*q[0]]
    for a, b in zip(q, q[1:]): o += [b[0] - a[0], b[1] - a[1]]
    return o


def polys(g): return [p for p in shapely.get_parts(g) if p.geom_type == 'Polygon']


in_dist = lambda x, z: (x - HC[0]) ** 2 + (z - HC[1]) ** 2 < 2040 ** 2
B, R, T, PL, ST, PR = (load(n) for n in ('buildings', 'roads', 'terrain', 'places', 'street', 'props'))
N, rows = R[1], R[2:]
G0 = []                                          # outlines as they are now
for b in B:
    q = ring(b[3:]); g = Polygon(q) if len(q) > 2 else Polygon(); G0.append(g if g.is_valid else g.buffer(0))
G = list(G0); btree = shapely.STRtree(G0)


def line(r):
    a, b = r[0], r[1]
    return LineString([(N[a * 2] / 10, N[a * 2 + 1] / 10)] + (ring(r[6:]) if len(r) > 6 else []) + [(N[b * 2] / 10, N[b * 2 + 1] / 10)])


# ---------- service lanes that run through buildings
cut_lanes = 0
for i in range(len(rows)):
    r = rows[i]
    if r[2] != 7: continue
    l = line(r); hit = [j for j in btree.query(l, 'intersects') if B[j][0] != 6 and G0[j].buffer(-2.6).intersection(l).length > 1.5]
    if not hit: continue
    gone = []                                    # stretches of the lane, in metres along it
    for j in hit:
        for p in shapely.get_parts(l.intersection(G0[j].buffer(r[3] / 20 + .4, join_style='mitre'))):
            if p.geom_type == 'LineString' and p.intersection(G0[j]).length > .5:
                gone.append(sorted((l.project(Point(p.coords[0])), l.project(Point(p.coords[-1])))))
    gone.sort(); parts = []; at = 0
    for a, b in gone:
        if a - at > 5: parts.append((at, a))
        at = max(at, b)
    if l.length - at > 5: parts.append((at, l.length))
    cut_lanes += 1
    if not parts: r[2], r[3] = 10, 2; continue   # nothing left outside: only a hidden footway, so that the index stays
    for k, (a, b) in enumerate(parts):
        c = list(substring(l, a, b).coords); ends = []
        for end, own, p in ((a <= 0, r[0], c[0]), (b >= l.length, r[1], c[-1])):
            if not end: own = len(N) // 2; N += [round(p[0] * 10), round(p[1] * 10)]
            ends.append(own)
        new = [*ends, 7, r[3], r[4], r[5]] + (unring(c[1:-1]) if len(c) > 2 else [])
        if k: rows.append(new)
        else: first = new
    rows[i] = first

# ---------- how much room each street needs
E = []
for i, r in enumerate(rows):
    if r[2] > 7: continue
    l = line(r)
    if l.length < .05: continue
    c, w = r[2], r[3] / 20
    E.append((c, w, l, i))
road = [l.buffer(w, quad_segs=6) for c, w, l, _ in E]
touch = [l.buffer(w + (.2 if c <= 5 else .1), quad_segs=6) for c, w, l, _ in E]
want = [l.buffer(w + (1.0 if c <= 5 else .6 if c == 6 else .35), quad_segs=6) for c, w, l, _ in E]
least = [l.buffer(w + (.3 if c <= 5 else .15), quad_segs=6) for c, w, l, _ in E]
rtree = shapely.STRtree(want)


def zone(S, g, main_only=False, reach=0):
    q = g.buffer(reach) if reach else g; I = [j for j in rtree.query(q, 'intersects') if not (main_only and E[j][0] == 7)]
    return shapely.union_all([S[j] for j in I])


def pull(g, Z):
    """The outline without the part that lies in Z, with straight walls."""
    for _ in range(6):
        bad = [p for p in polys(g.intersection(Z)) if p.area > .03]
        if not bad: return g
        p = max(bad, key=lambda p: p.area); c = list(g.exterior.coords); s = 1 if g.exterior.is_ccw else -1; best = None
        for a, b in zip(c, c[1:]):               # move one whole wall back, parallel to itself
            L = math.dist(a, b)
            if L < 1.2: continue
            nx, nz = -(b[1] - a[1]) / L * s, (b[0] - a[0]) / L * s
            dd = [(x - a[0]) * nx + (z - a[1]) * nz for x, z in p.exterior.coords]
            if min(dd) > .6: continue
            d = max(dd) + .02; f = 500; u = ((b[0] - a[0]) / L, (b[1] - a[1]) / L)
            half = Polygon([(a[0] - u[0] * f + nx * d, a[1] - u[1] * f + nz * d), (a[0] + u[0] * f + nx * d, a[1] + u[1] * f + nz * d), (a[0] + u[0] * f + nx * f, a[1] + u[1] * f + nz * f), (a[0] - u[0] * f + nx * f, a[1] - u[1] * f + nz * f)])
            q = polys(g.intersection(half))
            if not q: continue
            q = max(q, key=lambda t: t.area); loss = g.area - q.area
            if best is None or loss < best[0]: best = (loss, q)
        if best and best[0] <= p.area * 1.5 + 5: g = best[1]; continue
        q = polys(g.difference(p.buffer(.06, join_style='mitre').simplify(.25)))   # a corner or a curve: cut just that
        if not q: return Polygon()
        g = max(q, key=lambda t: t.area)
    return g


def tidy(g, first):
    """No splinters of wall, and the ring starts at the same corner as before (styles count walls from there)."""
    c = list(g.simplify(.12).exterior.coords)[:-1]; k = 0
    while len(c) > 4 and k < len(c):
        a, b = c[k], c[(k + 1) % len(c)]
        if math.dist(a, b) < .45: c[k] = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); c.pop((k + 1) % len(c)); k = 0
        else: k += 1
    p = Polygon([(round(x, 1), round(z, 1)) for x, z in c])
    if not p.is_valid: p = max(polys(p.buffer(0)), key=lambda t: t.area)
    c = list(p.exterior.coords)[:-1]
    if p.exterior.is_ccw != first[1]: c.reverse()
    s = min(range(len(c)), key=lambda i: math.dist(c[i], first[0])); return c[s:] + c[:s]


# ---------- the buildings
done = {}; hard = []
for bi, g in enumerate(G0):
    if g.is_empty or bi in KEEP: 
        if bi in KEEP and zone(touch, g).intersection(g).area > .2: hard.append((bi, 'kept', round(zone(road, g).intersection(g).area, 1)))
        continue
    roof = B[bi][0] == 6                         # canopies: lanes run below them
    if zone(touch, g, roof).intersection(g).area < .05: continue
    Zw, Zl = zone(want, g, roof, 8), zone(least, g, roof, 8); others = [j for j in btree.query(g.buffer(5), 'intersects') if j != bi]
    new = how = None
    if g.area < 260:
        rest = shapely.union_all([G[j] for j in others]).buffer(-.05); was = g.intersection(rest).area
        def slide(Z, far):
            for d in [k * .2 for k in range(1, far)]:
                for k in range(24):
                    q = translate(g, math.cos(k * math.pi / 12) * d, math.sin(k * math.pi / 12) * d)
                    if q.intersection(Z).area < .02 and q.intersection(rest).area <= was + .02: return q
        new = slide(Zw, 17)
        if new: how = 'moved'
    if not new:
        for Z, part in ((Zw, .62), (Zl, .62), (None, 0), (Zl, .35)):
            if part:
                q = pull(g, Z)
                if q.area > max(16, g.area * part): new = q; how = 'pulled'; break
            elif g.area < 260 and (new := slide(zone(least, g, roof, 14), 41)): how = 'moved'; break   # boxed in: up to 8 m
        if not new and g.area < 45:              # a hut boxed in between two streets: an outline of two points draws nothing
            G[bi] = Polygon(); done[bi] = 'removed'; B[bi] = B[bi][:7]; continue
        if not new: hard.append((bi, 'too much', round(g.area), round(zone(road, g).intersection(g).area))); continue
        if how == 'pulled': c = tidy(new, (list(g.exterior.coords)[0], Polygon(ring(B[bi][3:])).exterior.is_ccw))
    if how == 'moved':
        q0 = ring(B[bi][3:]); c0 = list(g.exterior.coords)[0]; c1 = list(new.exterior.coords)[0]; c = [(x + c1[0] - c0[0], z + c1[1] - c0[1]) for x, z in q0]
    out = unring(c); G[bi] = Polygon(ring(out)); done[bi] = how; B[bi] = B[bi][:3] + out

# ---------- shop signs stay on their wall, each in the middle of its own shop front (facade.js splits a wall the same way)
moved_signs = lost = 0; taken = set()
for s in PL[0]:
    p = Point(s[1] / 10, s[2] / 10); near = [j for j in btree.query(p.buffer(.4), 'intersects') if j in done and not G[j].is_empty]
    if not near: continue
    j = min(near, key=lambda j: G0[j].exterior.distance(p)); nx, nz = math.sin(s[3] / 100), math.cos(s[3] / 100); spots = []; c = ring(B[j][3:]); o = 1 if G[j].exterior.is_ccw else -1
    for i, (a, b) in enumerate(zip(c, c[1:] + c[:1])):
        L = math.dist(a, b)
        if L < 3.6: continue
        ux, uz = (b[0] - a[0]) / L, (b[1] - a[1]) / L; f = (uz * nx - ux * nz) * o   # 1: the wall looks the way the sign does
        cap = max(1, int((L + .15) / 6)); t0 = (p.x - a[0]) * ux + (p.y - a[1]) * uz
        for u in range(cap):
            t = (u + .5) * L / cap; same = -.1 < t0 < L + .1 and int(min(cap - 1, max(0, t0 * cap / L))) == u
            q = (a[0] + ux * t, a[1] + uz * t); spots.append((math.dist(q, (p.x, p.y)) * (.3 if same else 1) + (1 - f) * 25 + (12 if (j, i, u) in taken else 0), (j, i, u), q, f, uz * o, -ux * o))
    best = min(spots, default=None)
    if not best or best[0] > 14 or best[3] < .7: lost += 1; s[0] = None; continue
    taken.add(best[1]); new = [round(best[2][0] * 10), round(best[2][1] * 10)]
    if math.dist(new, s[1:3]) > 1.5: s[1], s[2], s[3] = *new, round(math.atan2(best[4], best[5]) * 100); moved_signs += 1
PL[0] = [s for s in PL[0] if s[0] is not None]

# ---------- plants, cars and tables that a moved building would now stand on
new_tree = shapely.STRtree([G[j] for j in done if not G[j].is_empty] or [Polygon()])
clear = lambda x, z, m: not len(new_tree.query(Point(x / 10, z / 10), 'dwithin', m))
old_clear = lambda x, z: not len(btree.query(Point(x / 10, z / 10), 'intersects'))
n0 = [len(PR[0]), len(PR[1])]
PR[0] = [t for t in PR[0] if clear(t[0], t[1], .6) or not old_clear(t[0], t[1])]; PR[1] = [t for t in PR[1] if clear(t[0], t[1], 1.0) or not old_clear(t[0], t[1])]

# ---------- pavement and kerb on the strips that came free
gx0, gz0, GS = T[0]['gx0'], T[0]['gz0'], T[0]['G']


def drape(p):                                    # cut along the triangles of the terrain, so that it lies flat on them
    a, b, c, d = p.bounds; out = []
    for j in range(int((b - gz0) // GS), int((d - gz0) // GS) + 1):
        for i in range(int((a - gx0) // GS), int((c - gx0) // GS) + 1):
            x, z = gx0 + i * GS, gz0 + j * GS
            for tri in (((x, z), (x + GS, z), (x, z + GS)), ((x + GS, z), (x + GS, z + GS), (x, z + GS))):
                for q in polys(Polygon(tri).intersection(p)):
                    if q.area < .02: continue
                    for t in shapely.get_parts(shapely.constrained_delaunay_triangles(q)):
                        co = [tuple(v) for v in shapely.get_coordinates(t)[:3]]
                        cr = (co[1][0] - co[0][0]) * (co[2][1] - co[0][1]) - (co[1][1] - co[0][1]) * (co[2][0] - co[0][0])
                        if abs(cr) > .01: out.append(co[::-1] if cr > 0 else co)
    return out


pt = [];                                         # what is paved now
for k, V, I in ST[0]:
    P = [(V[i] / 20 + HC[0], V[i + 1] / 20 + HC[1]) for i in range(0, len(V), 2)]; pt += [Polygon([P[a], P[b], P[c]]) for a, b, c in zip(I[::3], I[1::3], I[2::3])]
ptree = shapely.STRtree(pt); tiles = collections.defaultdict(list); paved = 0; WALK = 2.4
for bi in done:
    g, h = G0[bi], G[bi]; x, z = g.centroid.coords[0]
    if not in_dist(x, z) or any(g.intersects(box(*r)) for r in KEEP_PAVE): continue
    J = [j for j in rtree.query(g.buffer(6), 'intersects')]; M = [j for j in J if E[j][0] <= 5]
    if not M: continue
    asph = shapely.union_all([road[j] for j in J]).buffer(2.2, quad_segs=4).buffer(-2.2, quad_segs=4); walk = shapely.union_all([E[j][2].buffer(E[j][1] + WALK, quad_segs=4) for j in M])
    now = shapely.union_all([G[j].buffer(.02) for j in btree.query(g.buffer(5), 'intersects')]); have = shapely.union_all([pt[j] for j in ptree.query(g.buffer(2), 'intersects')])
    free = g.buffer(.35, join_style='mitre').intersection(walk).difference(asph).difference(now).difference(have.buffer(-.04)).buffer(-.05).buffer(.05)
    for p in polys(free):
        if p.area < .4: continue
        p = p.simplify(.04); paved += p.area
        for t in drape(p): tiles[(int(t[0][0] // 350), int(t[0][1] // 350))].append(t)
        e = p.boundary.intersection(asph.boundary.buffer(.12))
        for q in shapely.get_parts(shapely.line_merge(e) if e.geom_type == 'MultiLineString' else e):
            if q.geom_type == 'LineString' and q.length > .8: ST[1].append([0] + unring(q.simplify(.05).coords, 20))
for v in tiles.values():
    vi = {}; V = []; I = []
    for t in v:
        for x, z in t:
            k = (round(x * 20 - HC[0] * 20), round(z * 20 - HC[1] * 20))
            if k not in vi: vi[k] = len(V) // 2; V += k
            I.append(vi[k])
    ST[0].append([0, V, I])

# ---------- walls, fences and hedges: none on the asphalt, none across a pavement or a path; one that ran along
# the kerb now runs behind the pavement
FOOT = [(line(r), r[3] / 20) for r in rows if 8 <= r[2] <= 13 and line(r).length > .3]
ftree = shapely.STRtree([l for l, _ in FOOT]); ltree = shapely.STRtree([l for _, _, l, _ in E]); BAND = {0: 2.4, 1: 2.4, 2: 2.4, 3: 2.2, 4: 1.6, 5: 1.5, 6: .15, 7: .15}


def beside(p, tree, items, reach):               # the nearest edge of a street or path: (metres from it, point on its middle line, direction, item)
    best = None
    for j in tree.query(p.buffer(reach), 'intersects'):
        l, w = items(j); s = l.project(p); q = l.interpolate(s); k = p.distance(q) - w
        if best is None or k < best[0]:
            a, b = l.interpolate(max(0, s - .5)), l.interpolate(min(l.length, s + .5)); d = math.dist((a.x, a.y), (b.x, b.y)) or 1
            best = (k, q, ((b.x - a.x) / d, (b.y - a.y) / d), j)
    return best


clipped = 0
for turn in range(8):                            # a shifted end can come near the next street: again until nothing changes
    walls = []; was = clipped
    for q in ST[3]:
        if len(q) < 5: walls.append(q); continue
        l = LineString(ring(q[1:])); n = max(1, round(l.length / .5)); pts = [l.interpolate(i / n, normalized=True) for i in range(n + 1)]
        corners = [(l.project(Point(c)), Point(c)) for c in l.coords[1:-1]]; pts = [p for _, p in sorted([(i * l.length / n, p) for i, p in enumerate(pts)] + corners, key=lambda t: t[0])]
        out = [[]]; changed = False
        for i, p in enumerate(pts):
            a, b = pts[max(0, i - 1)], pts[min(len(pts) - 1, i + 1)]; d = a.distance(b) or 1; ux, uz = (b.x - a.x) / d, (b.y - a.y) / d; r = beside(p, ltree, lambda j: (E[j][2], E[j][1]), 9); keep = p
            if r:
                c = E[r[3]][0]; along = abs(ux * r[2][0] + uz * r[2][1]) > .75
                if along and c <= 5 and r[0] < 1.45:
                    m = p.distance(r[1])
                    if m < .3: keep = None
                    else:
                        f = (E[r[3]][1] + 1.6) / m; keep = Point(r[1].x + (p.x - r[1].x) * f, r[1].y + (p.y - r[1].y) * f); o = beside(keep, ltree, lambda j: (E[j][2], E[j][1]), 9)
                        if o[0] < 1.45 or any(G[j].contains(keep) for j in btree.query(keep.buffer(4), 'intersects')): keep = None
                elif not along and r[0] < BAND[c] or r[0] < .1: keep = None
            f = keep and beside(keep, ftree, lambda j: FOOT[j], 5)
            if f and f[0] < .3 and abs(ux * f[2][0] + uz * f[2][1]) < .75: keep = None
            if keep is not p: changed = True
            if keep is None: out.append([])
            else: out[-1].append((keep.x, keep.y))
        if not changed: walls.append(q); continue
        clipped += 1; walls += [[q[0]] + unring(LineString(o).simplify(.08).coords) for o in out if len(o) > 1 and LineString(o).length > 1.2]
    ST[3] = walls
    if clipped == was: break

if done or clipped: dump('buildings', B); dump('places', PL); dump('street', ST); dump('props', PR)
if cut_lanes: dump('roads', [R[0], N, *rows])
left = [(bi, round(a, 1)) for bi, g in enumerate(G) if not g.is_empty and B[bi][0] != 6 and (a := zone(road, g).intersection(g).area) > .3]
print('buildings', collections.Counter(done.values()), '| lanes cut', cut_lanes, '| signs moved', moved_signs, 'dropped', lost, '| plants, cars removed', n0[0] - len(PR[0]), n0[1] - len(PR[1]), '| garden walls cut', clipped, '| new pavement', round(paved), 'm2')
print('needs a look:', hard); print('still on asphalt:', left)

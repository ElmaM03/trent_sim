"""OpenStreetMap + HRDEM 1 m LiDAR surfaces -> data/world.json, data/core.bin, data/outer.bin."""
import json, os, sys, time, urllib.parse, urllib.request
import numpy as np, rasterio
from rasterio import features
from rasterio.windows import from_bounds
from scipy import ndimage as nd
from shapely import contains_xy
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union
from common import *
sys.path.insert(0, os.path.join(ROOT, 'campus-toolkit', 'tools'))
import fetch_campus as fc
URL = '/vsicurl/https://canelevation-dem.s3.ca-central-1.amazonaws.com/hrdem-lidar/ON-Central_East_2025-1m-%s.tif'
os.environ.setdefault('GDAL_DISABLE_READDIR_ON_OPEN', 'EMPTY_DIR')

def raster(kind, tag, xs, zs, dec):
    """HRDEM sampled at local points; the source window is cached in data-raw."""
    f = f'{RAW}/{tag}-{kind}.npz'; X, Z = np.meshgrid(xs, zs); px, py = to_hrdem(X, Z)
    if not os.path.exists(f):
        with rasterio.open(URL % kind) as s:
            w = from_bounds(px.min() - 50, py.min() - 50, px.max() + 50, py.max() + 50, s.transform).round_offsets().round_lengths()
            sh = (int(w.height // dec), int(w.width // dec))
            a = s.read(1, window=w, out_shape=sh, masked=True, boundless=True).filled(np.nan).astype('f4')
            t = s.window_transform(w); sx, sy = w.width / sh[1], w.height / sh[0]
            np.savez_compressed(f, a=a, t=[t.a * sx, t.c, t.e * sy, t.f])
    d = np.load(f); a, t = d['a'], d['t']; a = np.where(a < -100, np.nan, a)
    if np.isnan(a).any(): a = a[tuple(nd.distance_transform_edt(np.isnan(a), return_distances=False, return_indices=True))]
    return nd.map_coordinates(a, [(py - t[3]) / t[2] - .5, (px - t[1]) / t[0] - .5], order=1, mode='nearest')

def osm():
    f = RAW + '/osm.json'
    if not os.path.exists(f):
        s, w = unproj(X0, Z1); n, e = unproj(X1, Z0)
        json.dump(fc.overpass(s, w, n, e), open(f, 'w'))
    return json.load(open(f))['elements']

xs, zs = np.arange(X0, X1 + 1.0), np.arange(Z0, Z1 + 1.0)
dtm, dsm = raster('dtm', 'core', xs, zs, 1), raster('dsm', 'core', xs, zs, 1)
y0 = float(dtm[int(-Z0), int(-X0)]); dtm -= y0; dsm -= y0; chm = dsm - dtm
STEP, OS, PAD = 4, 32, 75
core = nd.gaussian_filter(dtm, .8)[::STEP, ::STEP]
ox, oz = np.arange(X0 - OS * PAD, X1 + OS * PAD + 1.0, OS), np.arange(Z0 - OS * PAD, Z1 + OS * PAD + 1.0, OS)
odt = raster('dtm', 'outer', ox, oz, 16) - y0; oca = np.clip(raster('dsm', 'outer', ox, oz, 16) - y0 - odt, 0, 25)
# Gzowski College: the 4 m grid turns the courtyard's retaining walls into slopes, so the ground under its terraces is lowered to the court (the terraces are decks)
for x0, x1, z0, z1, y in ((110, 177, 87, 93, 2.35), (175, 186, 103, 125, 2.2)):
    s = np.s_[int(np.ceil((z0 - Z0) / STEP)):int((z1 - Z0) // STEP) + 1, int(np.ceil((x0 - X0) / STEP)):int((x1 - X0) // STEP) + 1]; core[s] = np.minimum(core[s], y)
# Environmental Sciences Building: open ground under its two raised walkways and its brick terrace, which the scan's ground model fills in
from shapely.geometry import Point as _pt, Polygon as _pg
for q, y in (([(71.5, -22), (74.5, -14.5), (105, -52), (119, -53), (118, -62), (97, -62)], 2.45), ([(94, -110), (102, -110), (109, -76), (101, -72)], 2.4)):
    q = _pg(q)
    for i in range(core.shape[0]):
        for j in range(core.shape[1]):
            if q.contains(_pt(X0 + j * STEP, Z0 + i * STEP)): core[i, j] = min(core[i, j], y)
# The plaza in front of it (tools/forecourt.py): the ground drops below the brick, the steps and the walk past the chimney
from forecourt import OUTLINE as FC_OUT, FLOORS as FC_FLOORS
_q = _pg(FC_OUT).buffer(1.2)
for i in range(core.shape[0]):
    for j in range(core.shape[1]):
        x, z = X0 + j * STEP, Z0 + i * STEP
        if _q.contains(_pt(x, z)): core[i, j] = min(core[i, j], 2.85 if x > 47 and z > -16 else 1.2 if z > -8 and x < 47 else 1.7)
# Chemical Sciences Building: its planted deck, walks and courtyard are drawn by src/landmarks/chem.js, so the ground below drops to the level of the labs. x, z are aerial-view positions; _O moves them onto the scan
_O = lambda q: [(x + .85, z + 1.15) for x, z in q]
for q, y in (([(68, -5.5), (98, -5.8), (124, -3.5), (130, -1.5), (130, -5), (177.5, -5.5), (177.5, 39.4), (139.3, 39.4), (139.3, 35.4), (122, 35.4), (121, 24), (84, 24), (84, 14.5), (62, 14.5), (62, 8.5), (68, 6)], 2.45), ([(140, 11), (180, 11), (180, 24), (140, 21)], 2.2)):
    q = _pg(_O(q))
    for i in range(core.shape[0]):
        for j in range(core.shape[1]):
            if q.contains(_pt(X0 + j * STEP, Z0 + i * STEP)): core[i, j] = min(core[i, j], y)
# Justin Chiu Stadium: the track and turf are one flat surface (FLATS) drawn by src/landmarks/stadium.js. A knee-high stone wall
# runs along its south side, so the hidden ground behind that wall is raised to the walk's level. (u, v): metres along and behind the wall
SO, SD, SN = (-406, 424.2), (.9265, -.3763), (.3763, .9265)
ST = lambda u, v: (SO[0] + SD[0] * u + SN[0] * v, SO[1] + SD[1] * u + SN[1] * v)
TRACK = [(-340, 304), (-332, 303.2), (-316, 303.8), (-313.5, 311), (-305, 333), (-297, 352), (-295.4, 358), (-296.2, 367), (-300.5, 375.5), (-306.5, 381.5), ST(98, 0), ST(1, 0), (-412, 425.6), (-419, 424.8), (-428, 420), (-436.5, 412), (-440.5, 405),
         (-453.5, 373), (-454.7, 369), (-454, 365), (-451, 359), (-446, 351.5), (-440, 345.5), (-433, 342), (-425, 338.5)]
HOLE = list(_pg(TRACK).buffer(-.7).union(_pg([ST(-1.5, -3), ST(100, -3), ST(100, 1.1), ST(-1.5, 1.1)])).exterior.coords)[:-1]
FLATS = [{'y': 2.63, 'ring': [round(v, 2) for q in TRACK for v in q], 'hole': [round(v, 2) for q in HOLE for v in q]}]
for i in range(core.shape[0]):
    for j in range(core.shape[1]):
        dx, dz = X0 + j * STEP - SO[0], Z0 + i * STEP - SO[1]; u, v = dx * SD[0] + dz * SD[1], dx * SN[0] + dz * SN[1]
        if 1.5 < u < 97.5 and -6.5 < v < 3.5: core[i, j] = 3.4
# Stan Adamson Power House: the 4 m grid turns the dam into one long slope. Below it the ground drops to the lower river, above it
# it stays at the upper river, and under the intake deck and yard it sinks below the slabs drawn by src/landmarks/powerhouse.js.
# (u, v): metres across the dam (upstream +) and along it (south +)
PW = lambda u, v: (-410 + .92205 * u + .38703 * v, 682 - .38703 * u + .92205 * v)
for i in range(core.shape[0]):
    for j in range(core.shape[1]):
        dx, dz = X0 + j * STEP + 410, Z0 + i * STEP - 682; u, v = dx * .92205 - dz * .38703, dx * .38703 + dz * .92205
        if 22.7 <= u < 34 and -82 < v < 15: core[i, j] = max(core[i, j], -.55)
        if 10 < u < 22.7 and -80 < v < -17: core[i, j] = min(core[i, j], -3.75)
        if -9 < u < 22.7 and -17 <= v < 16: core[i, j] = min(core[i, j], -3.6 if u < 5 and v < 11 else -1.6)
        if -4.8 < u < 3 and 11 <= v < 26: core[i, j] = min(core[i, j], .3 + .128 * (v - 14.7) - .3)
        if 3 <= u < 28.6 and 16 <= v < 26: core[i, j] = min(core[i, j], 1.3)
(core * 100).round().astype('<i2').tofile(OUT + '/core.bin')
np.concatenate([(odt * 100).round().ravel(), (oca * 100).round().ravel()]).astype('<i2').tofile(OUT + '/outer.bin')

E = osm(); nodes = {e['id']: proj(e['lat'], e['lon']) for e in E if e['type'] == 'node'}
ways = {e['id']: e for e in E if e['type'] == 'way'}; BOX = box(X0, Z0, X1, Z1)
xy = lambda w: [nodes[i] for i in w['nodes'] if i in nodes]
def rings_of(rel):
    ids = lambda ro: [ways[m['ref']]['nodes'] for m in rel['members'] if m['type'] == 'way' and m.get('role') in ro and m['ref'] in ways]
    o = [[nodes[i] for i in r if i in nodes] for r in fc.stitch(ids(('outer', '')))]; i = [[nodes[i] for i in r if i in nodes] for r in fc.stitch(ids(('inner',)))]
    if not o: return Polygon()
    return unary_union([Polygon(r).buffer(0) for r in o]).difference(unary_union([Polygon(r).buffer(0) for r in i]))
def polys(g): return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and p.area > 12]
def flat(p, tol):
    p = p.simplify(tol); R = [list(p.exterior.coords)[:-1]] + [list(h.coords)[:-1] for h in p.interiors if Polygon(h).area > 12]
    return [fc.flat(r if (fc.signed_area(r) > 0) == (k == 0) else r[::-1]) for k, r in enumerate(R)]
def sl(p):
    a, b, c, d = p.bounds; return np.s_[max(0, int(b - Z0) - 1):int(d - Z0) + 2, max(0, int(a - X0) - 1):int(c - X0) + 2]
def within(p):
    s = sl(p); X, Z = np.meshgrid(xs[s[1]], zs[s[0]]); return s, contains_xy(p, X, Z)

blds, areas, paths, decks, foot, gone, plazas = [], [], [], [], [], [], []
layer = lambda t: (fc.num(t.get('layer')) or 0) if not str(t.get('layer', '')).startswith('-') else 0
def add_building(fid, p, t):
    inn = p.buffer(-1.2); s, m = within(inn if inn.area > 10 else p); v = chm[s][m]
    if not m.any(): return
    L = np.linspace(0, p.exterior.length, max(8, int(p.exterior.length / 3))); q = np.array([p.exterior.interpolate(k).coords[0] for k in L])
    base = np.median(dtm[(q[:, 1] - Z0).astype(int).clip(0, len(zs) - 1), (q[:, 0] - X0).astype(int).clip(0, len(xs) - 1)])
    if np.median(v) < 1.8: gone.append((fid, t.get('name'), round(p.area), round(float(np.median(v)), 1))); return
    roof = dsm[s][m] - base; lo, mid, hi = np.percentile(roof, [15, 50, 96]); rect = p.area / p.minimum_rotated_rectangle.area
    b = {'id': fid, 'rings': flat(p, .4), 'h': round(float(mid), 1)}
    gz, gx = np.gradient(dsm[s]); up = roof > .7 * mid; calm = (np.hypot(gz, gx)[m] < .12) & up; peak = np.median(roof[calm]) if calm.any() else mid
    flat_roof = calm.sum() > (.2 if fid[0] == 'l' else .33) * up.sum() and peak > mid - .5   # most of it does not slope: a flat roof, even if the outline catches some ground
    if p.area < 60 and hi > 10: b['h'] = round(float(hi), 1)   # a tower: use its top, not its middle
    elif p.area < 500 and rect > .7 and hi - lo > 1.3 and flat_roof: b['h'] = round(float(peak), 1)
    elif p.area < 500 and rect > .7 and hi - lo > 1.3: b.update(h=round(float(hi), 1), roof='gabled')   # measured slope, so a pitched roof
    if fc.num(t.get('building:levels')): b['lv'] = int(fc.num(t['building:levels']))
    if t.get('name'): b['name'] = t['name'].replace('Universty', 'University')
    if p.area < 260: b['kind'] = 'house'
    blds.append(b); foot.append(p)
def add(fid, t, g):
    if t.get('building') and t['building'] not in ('no', 'roof', 'construction', 'ruins'):
        for k, p in enumerate(sorted(polys(g.difference(CUT).buffer(-.4).buffer(.4) if g.intersects(CUT) else g), key=lambda p: -p.area)):
            if BOX.contains(p): add_building(fid + (f'_{k}' if k else ''), p, t)
        return
    k = fc.area_kind(t)
    if k:
        for p in polys(g.intersection(BOX)): areas.append({'k': 'marsh' if '77717289' in str(fid) else k, 'rings': flat(p, .6), **({'name': t['name']} if t.get('name') else {})})
# raised plazas first (OSM highway areas on layer 1+): walkable platforms, cut out of the buildings they sit on
for w in ways.values():
    t = w.get('tags') or {}; p = xy(w)
    if t.get('highway') and t.get('area') == 'yes' and layer(t) > 0 and len(p) > 3:
        g = Polygon(p).buffer(0)
        if not BOX.contains(g): continue
        s, m = within(g.buffer(-.7) if g.buffer(-.7).area > 4 else g); v = dsm[s][m]
        if v.size: # the median surface, nudged up where the real paving under part of it is a little higher (else grass shows through)
            h = float(np.median(v)); plazas.append((g, round(max(h, min(h + .25, float(np.percentile(dtm[s][m], 90)) + .05)), 2)))
def deck_line(ln, t):
    n = max(2, int(ln.length / 2) + 1); q = np.array([ln.interpolate(i / (n - 1), normalized=True).coords[0] for i in range(n)])
    i, j = (q[:, 1] - Z0).round().astype(int).clip(2, len(zs) - 3), (q[:, 0] - X0).round().astype(int).clip(2, len(xs) - 3)
    y = np.array([np.percentile(dsm[a - 1:a + 2, b - 1:b + 2], 30) for a, b in zip(i, j)]); y = nd.gaussian_filter1d(nd.median_filter(y, 5, mode='nearest'), .7)
    # beside a wall the scan catches the roof edge: a walkway that suddenly climbs there stays on the measured ground
    near = np.array([WALLS.distance(Point(*c)) < 3.5 for c in q]); step = np.hypot(*np.diff(q, axis=0).T).mean() if n > 1 else 1
    if t['highway'] != 'steps' and near.any() and not near.all():
        v = nd.gaussian_filter1d(np.array([np.median(dtm[a - 1:a + 2, b - 1:b + 2]) for a, b in zip(i, j)]), 1.5, mode='nearest') + .35; lab, c = nd.label(near & (y - v > .6))
        for r in range(1, c + 1):
            m = nd.binary_dilation(lab == r, iterations=2)
            if (y - v)[m].max() > 1.2 and np.abs(np.gradient(y))[m].max() / step > .2: print('walkway put back on the ground beside a wall at', q[m][0].round(), 'to', q[m][-1].round(), 'from', y[m].max().round(1), 'to', v[m].max().round(1)); y[m] = np.minimum(y, v)[m]
    # a walkway that never rises 2 m above the ground is a paved terrace: shrubs and walls beside it made it look higher
    if t['highway'] != 'steps':
        v = nd.gaussian_filter1d(np.array([np.median(dtm[a - 1:a + 2, b - 1:b + 2]) for a, b in zip(i, j)]), .7, mode='nearest') + .06
        lab, c = nd.label(y - v > 2.5)   # the scan can also catch a roof over the walkway: it jumps up a storey between two points
        for r in range(1, c + 1):
            m = nd.binary_dilation(lab == r, iterations=1)
            if np.abs(np.diff(y))[m[1:] & m[:-1]].max() > 2.2: print('walkway passes under a roof at', q[m][0].round(), 'to', q[m][-1].round(), y[m].max().round(1), '->', v[m].max().round(1)); y[m] = np.minimum(y, v)[m]
        if (y - v).max() < 2 and (y - v).max() > .5: print('walkway laid on the ground at', q[0].round(), 'to', q[-1].round(), 'was up to', (y - v).max().round(1), 'm too high'); y = np.minimum(y, v)
    for k, (x, z) in enumerate(q):       # on a plaza the plaza decides
        for g, h in plazas:
            if g.buffer(.3).contains(Point(x, z)) and (k in (0, n - 1) or t['highway'] != 'steps'): y[k] = h
    if t['highway'] == 'steps': y = np.linspace(y[0], y[-1], n)
    return q, y
WALLS = unary_union([Polygon(xy(w)).buffer(0) for w in ways.values() if (w.get('tags') or {}).get('building') not in (None, 'no', 'roof') and len(xy(w)) > 3])
raised = {}
hi_nodes = {n for w in ways.values() if (w.get('tags') or {}).get('highway') and layer(w['tags']) > 0 for n in w['nodes']}
lifts = lambda w, t: layer(t) > 0 or (t['highway'] == 'steps' and (w['nodes'][0] in hi_nodes) != (w['nodes'][-1] in hi_nodes))  # stairs down from a raised walkway
for w in ways.values():
    t = w.get('tags') or {}; p = xy(w)
    if t.get('highway') in fc.ROAD_W and t.get('area') != 'yes' and lifts(w, t) and t.get('bridge', 'no') == 'no' and len(p) > 1 and BOX.contains(LineString(p)):
        raised[w['id']] = True; q, y = deck_line(LineString(p), t)
        decks.append({'k': 'steps' if t['highway'] == 'steps' else 'path', 'w': 3, 'p': [round(float(v), 2) for a in zip(q[:, 0], y, q[:, 1]) for v in a]})
# where stairs meet a walkway, the stairs start and end at the walkway's height
flatends = [(d['p'][k], d['p'][k + 2], d['p'][k + 1]) for d in decks if d['k'] != 'steps' for k in (0, len(d['p']) - 3)]
for d in decks:
    if d['k'] == 'steps':
        q = np.array(d['p']).reshape(-1, 3); ends = [q[0, 1], q[-1, 1]]
        for e, i in ((0, 0), (1, -1)):
            m = [h for x, z, h in flatends if np.hypot(x - q[i, 0], z - q[i, 2]) < .3]
            if m: ends[e] = m[0]
            elif not any(g.buffer(.3).contains(Point(q[i, 0], q[i, 2])) for g, _ in plazas):   # the foot of the stairs is on the ground
                a, b = int(round(q[i, 2] - Z0)), int(round(q[i, 0] - X0)); ends[e] = float(np.median(dtm[a - 1:a + 2, b - 1:b + 2]))
        q[:, 1] = np.linspace(*ends, len(q)); d['p'] = [round(float(v), 2) for v in q.ravel()]
CUT = unary_union([g for g, _ in plazas] + [LineString(np.array(d['p']).reshape(-1, 3)[:, [0, 2]]).buffer(2) for d in decks])
for w in ways.values():
    t = w.get('tags'); p = xy(w)
    if t and (w['id'] in raised or (t.get('highway') and t.get('area') == 'yes' and layer(t) > 0)): continue
    if not t or len(p) < 2: continue
    if t.get('highway') and t.get('area') != 'yes':
        hw = t['highway']
        if hw not in fc.ROAD_W: continue
        g = LineString(p).intersection(BOX); wd = fc.num(t.get('width')) or fc.ROAD_W[hw]
        for ln in getattr(g, 'geoms', [g]):
            if ln.geom_type != 'LineString' or ln.length < 1: continue
            kind = 'steps' if hw == 'steps' else 'road' if wd >= 4.5 and hw != 'pedestrian' else 'path'
            if t.get('bridge', 'no') != 'no':
                n = max(2, int(ln.length / 3) + 1); q = np.array([ln.interpolate(i / (n - 1), normalized=True).coords[0] for i in range(n)])
                i, j = (q[:, 1] - Z0).round().astype(int).clip(1, len(zs) - 2), (q[:, 0] - X0).round().astype(int).clip(1, len(xs) - 2)
                y = np.array([np.median(dsm[a - 1:a + 2, b - 1:b + 2]) for a, b in zip(i, j)]); y = nd.median_filter(y, 7, mode='nearest'); y = nd.gaussian_filter1d(y, 1)
                ge = [np.median(dtm[a - 1:a + 2, b - 1:b + 2]) for a, b in ((i[0], j[0]), (i[-1], j[-1]))]
                if not t.get('name') and (np.ptp(y) > 3 or y.max() > max(ge) + 5): y = np.linspace(*ge, n)   # the scan saw treetops, not the deck
                decks.append({'k': kind, 'w': round(max(wd, 3), 1), 'p': [round(float(v), 2) for a in zip(q[:, 0], y, q[:, 1]) for v in a], **({'name': t['name']} if t.get('name') else {})})
            else: paths.append({'k': kind, 'w': round(wd, 1), 'p': fc.flat(list(ln.simplify(.3).coords))})
    elif len(p) > 3 and w['nodes'][0] == w['nodes'][-1]: add(f'w{w["id"]}', t, Polygon(p).buffer(0))
for e in E:
    if e['type'] == 'relation' and e.get('tags'): add(f'r{e["id"]}', e['tags'], rings_of(e))

# buildings the scan sees but OSM lacks: the scan's own "building" points (class 6)
f6 = RAW + '/class6.npz'
if not os.path.exists(f6):
    import glob, laspy
    M = np.zeros((len(zs), len(xs)), 'u1')
    for f in glob.glob(RAW + '/lidar-2025/*.laz'):
        l = laspy.read(f); m = np.asarray(l.classification) == 6; X, Z = from_utm(np.asarray(l.x)[m], np.asarray(l.y)[m])
        k = (X > X0) & (X < X1) & (Z > Z0) & (Z < Z1); M[(Z[k] - Z0).astype(int), (X[k] - X0).astype(int)] = 1
    np.savez_compressed(f6, M=M)
M = nd.binary_closing(np.load(f6)['M'] > 0, iterations=1); known = unary_union(foot + [CUT]).buffer(2.5)
from affine import Affine
extra = 0
for g, v in features.shapes(nd.binary_opening(M, iterations=2).astype('u1'), transform=Affine(1, 0, X0, 0, 1, Z0)):
    if not v: continue
    p = Polygon(g['coordinates'][0]).difference(known).buffer(-1.2).buffer(1.2)
    for q in polys(p):
        if q.area < 40: continue
        o = q.minimum_rotated_rectangle; q = o if q.area / o.area > .72 else q.simplify(1.5)
        c = q.centroid; add_building(f'l{int(c.x)}_{int(c.y)}', q, {}); extra += 1
NAMES = {'Chemical Sciences Building': (44.35821, -78.28814), 'Camp Kawartha Environment Centre': (44.35244, -78.2852), 'Archaeological Research Centre': (44.35574, -78.28609), 'Mackenzie House': (44.35483, -78.28582),
         'Peterborough Rowing Club': (44.35257, -78.29168), 'Stan Adamson Power House': (44.35244, -78.29478), 'Nozhem First Peoples Performance Space': (44.35764, -78.28851),
         'Benedict Gathering Space': (44.35745, -78.2881)}
from shapely.geometry import Point
for n, ll in NAMES.items():
    i = min(range(len(foot)), key=lambda k: foot[k].distance(Point(*proj(*ll)))); d = foot[i].distance(Point(*proj(*ll)))
    print(f'{n}: {blds[i]["id"]} {d:.0f} m away, h {blds[i]["h"]}, existing name {blds[i].get("name")}')
    if d < 15 and not blds[i].get('name'): blds[i]['name'] = n
# Lady Eaton: the south end of the "raised plaza" is really a ramp (scan: 4.85 m at x -195.8 rising to 6.2 m at x -184.5)
from shapely.geometry import box as _box
RAMP = [(-196.6, 4.8), (-193.5, 4.92), (-190.5, 5.27), (-187.5, 5.68), (-184.3, 6.27)]; _rx, _ry = zip(*RAMP)
plazas = [(max(polys(g.difference(_box(-200, 43, -184.4, 52))), key=lambda q: q.area), h) if g.intersects(_box(-195, 45, -186, 48)) else (g, h) for g, h in plazas]
for d in decks:
    for i in range(0, len(d['p']), 3):
        if -200 < d['p'][i] < -184.4 and 44 < d['p'][i + 2] < 49: d['p'][i + 1] = round(float(np.interp(d['p'][i], _rx, _ry)), 2)
decks.append({'k': 'path', 'w': 5.4, 'p': [round(v, 2) for x, y in RAMP for v in (x, y, 46.3)]})
# Gzowski College terraces, landing and stairs, measured in the raw scan; drawn by src/landmarks/gzowski.js (own)
decks += [{'own': 1, 'k': 'path', 'w': 4.5, 'p': [107, 6.86, 90.55, 142, 6.86, 89.45, 178, 6.86, 88.2]}, {'own': 1, 'k': 'path', 'w': 6, 'p': [184, 6.88, 96.6, 173.4, 6.88, 98.6]}, {'own': 1, 'k': 'path', 'w': 7.4, 'p': [180.1, 6.88, 88, 180.1, 6.88, 98]},
          {'own': 1, 'k': 'path', 'w': 6, 'p': [170.4, 6.86, 98.6, 165.1, 3.42, 99.1]}, {'own': 1, 'k': 'path', 'w': 10, 'p': [183.3, 6.91, 99, 185.5, 6.91, 126.6]}]
# Science Complex: steps up to the plaza doors, drawn by src/landmarks/science.js
decks += [{'own': 1, 'k': 'path', 'w': 3, 'p': [145, 5.72, -62.4, 144.9, 6.5, -64.3, 144.9, 6.5, -65.6]}, {'own': 1, 'k': 'path', 'w': 2.7, 'p': [148.5, 5.72, -56.9, 149.6, 6.4, -56.9, 150.7, 6.4, -56.9]}]
# Environmental Sciences Building: walkways and stairs measured in the raw scan, drawn by src/landmarks/enviro.js. The promenade is cut where the south walkway and the terrace replace it
def _cut(d):
    P = [d['p'][i:i + 3] for i in range(0, len(d['p']), 3)]
    a, b = (next((i for i, q in enumerate(P) if math.hypot(q[0] - x, q[2] - z) < 1.2), None) for x, z in ((120.46, -56.15), (71.76, -17.43)))
    if a is None or b is None: return [d]
    return [{**d, 'p': [v for q in part for v in q]} for part in (P[:a + 1], P[b:])]
decks = [e for d in decks for e in _cut(d)]
decks += [{'own': 1, 'k': 'path', 'w': 3.7, 'p': [102.6, 6.45, -57.6, 71.2, 6.45, -15.7]}, {'own': 1, 'k': 'path', 'w': 2.6, 'p': [99.3, 6.45, -107.6, 105.5, 6.45, -78.5]},
          {'own': 1, 'k': 'path', 'w': 4, 'p': [104.6, 2.45, -118, 101.2, 4.5, -114.8]}, {'own': 1, 'k': 'path', 'w': 2.6, 'p': [101.2, 4.5, -114.8, 100, 4.5, -112.2, 99.6, 6.45, -108]},
          {'own': 1, 'k': 'path', 'w': 2, 'p': [57.3, 7, -26.9, 60.5, 7, -18.4]}]  # the last one is the porch floor behind the glass, so the plaza gets no railing across the doors
plazas.append((Polygon([(120.6, -61.5), (120.6, -55), (109, -54.8), (104.6, -56.2), (102.2, -53.9), (97, -61), (104, -64)]), 6.45))
# Chemical Sciences Building: the deck over the labs (with the courtyard cut out), courtyard floor, its stairs and the ramp replace the map's walkways
def _keep(d):
    if not d.get('own') and abs(d['p'][0] - 126.73) < .1 and abs(d['p'][2] - 13.2) < .1: return []
    if not d.get('own') and abs(d['p'][-3] - 126.73) < .1 and abs(d['p'][-1] - 13.2) < .1:
        k = next(i for i in range(0, len(d['p']), 3) if d['p'][i] > 69 and d['p'][i + 2] > -4); return [{**d, 'p': d['p'][:k + 3]}]
    if abs(d['p'][0] - 124.9) < .1 and abs(d['p'][2] - 41.09) < .1:
        k = next(i for i in range(0, len(d['p']), 3) if d['p'][i + 2] < -2.5); return [{**d, 'p': d['p'][k:]}]
    return [d]
decks = [e for d in decks for e in _keep(d)]
_hole = [(140.2, 14), (174.5, 12.7), (174.2, 18.3), (182.3, 20.7), (183, 22.7), (174, 21.6), (146.7, 19), (140.2, 18.3)]
_deck = [(67.9, -3.4), (70.15, -5.45), (70.5, -6), (98.9, -3.7), (123.4, -2.1), (123.4, -4), (127.9, -4.3), (130.3, -4.3), (130.3, -2), (156, -3.6), (184, -3.5), (184, 37.9), (152, 35.8), (138.2, 37.4), (138.05, 45), (133, 45.3), (133, 41), (126.2, 41), (122.6, 40), (124.5, 28), (125.2, 17.3), (122.8, 18), (122.6, 15.8), (120.8, 15.7), (120.8, 14.6), (108, 13.1), (95, 11.6), (83, 10.2), (66.9, 9.2)]
_fc = Polygon(FC_OUT).buffer(.6)
plazas = [(g, h) for g, h in plazas if not (abs(h - 7.13) < .1 and g.centroid.within(_fc))]
decks = [d for d in decks if not (not d.get('own') and not d.get('name') and 29 < d['p'][0] < 73 and all(_fc.buffer(1.5).contains(_pt(d['p'][i], d['p'][i + 2])) for i in range(0, len(d['p']), 3))) and not (d.get('own') and d['p'][:3] == [57.3, 7, -26.9])]
# wide steps the map only has as narrow strips (tools/widesteps.py)
import widesteps as WS
_low = next(i for i, (g, h) in enumerate(plazas) if g.contains(_pt(-56, 65))); _g, _h = plazas.pop(_low)
_ext = lambda a, b, k: [(a[0] - (b[0] - a[0]) * k, a[1] - (b[1] - a[1]) * k), (b[0] + (b[0] - a[0]) * k, b[1] + (b[1] - a[1]) * k)]
_n, _s = _ext(*WS.SPLIT[:2], 6), _ext(*WS.SPLIT[2:], 6)
_north = _g.intersection(Polygon(_n + [(_n[1][0], -400), (_n[0][0], -400)])).difference(Polygon([(-90, 30), (-30, 30), (-44.6, 57), (-65.3, 52), (-64.4, 60.8), (-64.4, 64.4), (-67.7, 64.4), (-60.6, 92.2), (-90, 92.2)])).difference(_box(-90, 30, -30, 52))
plazas += [(max(polys(_north), key=lambda q: q.area), 5.42), (max(polys(_g.intersection(Polygon(_s + [(_s[1][0], 600), (_s[0][0], 600)]))), key=lambda q: q.area), _h)]
_up = next(i for i, (g, h) in enumerate(plazas) if g.contains(_pt(-60, 33))); _g, _h = plazas[_up]; _r = [tuple(p[:2]) for p in _g.exterior.coords[:-1]]
_near = lambda x, z: min(range(len(_r)), key=lambda i: (_r[i][0] - x) ** 2 + (_r[i][1] - z) ** 2)
_i, _j = _near(-49.8, 22.5), _near(-75, 50.1); _r = _r[_i:] + _r[:_i]; _j = (_j - _i) % len(_r)
_new = (WS.UPPER_EDGE + _r[_j + 1:]) if _j < len(_r) / 2 + 2 else ([_r[0]] and WS.UPPER_EDGE[::-1] + _r[1:_j]); plazas[_up] = (Polygon(_new).buffer(0), _h); print('upper plaza', round(_g.area), '->', round(plazas[_up][0].area))
decks = [d for d in decks if d.get('own') or d.get('name') or not (d['k'] == 'steps' and any(abs(d['p'][0] - x) < .6 and abs(d['p'][2] - z) < .6 for x, z in ((144.64, -11.36), (118.08, -9.97), (-64.14, 51.95))) or d['k'] == 'path' and any(abs(d['p'][0] - x) < .6 and abs(d['p'][2] - z) < .6 for x, z in ((141.79, -14.2), (121.18, -19.06), (-65.92, 70.91), (-64.58, 42.14), (-63.57, 64.62))))]
_ramp = _box(-46.6, 60, -43, 78.8); plazas = [((max(polys(g.difference(_ramp)), key=lambda q: q.area) if g.contains(_pt(-50, 90)) else g), h) for g, h in plazas]   # Bata: a brick ramp beside the diagonal steps
decks.append({'own': 1, 'k': 'path', 'w': 2.9, 'p': [-45.05, 5.44, 70.5, -45, 6.36, 79]})
_nr = lambda g, h: {'nr': 1} if _box(-76, 39, -27, 110).contains(g.centroid) and h < 7.9 or h in (9.3, 5.12, 1.72) else {}   # no metal rails there: court.js draws the real walls and curbs
decks = [d for d in decks if not (d['k'] == 'steps' and abs(d['p'][0] + 74.52) < .6 and abs(d['p'][2] - 73.78) < .6)]   # the narrow stair under Bata's walkway: widesteps.py has it full width
decks = [d for d in decks if not (abs(d['p'][0] + 85.4) < .4 and (abs(d['p'][2] + 20.25) < .6 or d['k'] == 'path' and abs(d['p'][2] - 7.24) < .6))]   # Champlain's broad stair and the brick walk beside the Great Hall: widesteps.py has them full width
for d in [d for d in decks if d['k'] == 'path' and abs(d['p'][0] - 125.6) < .6 and abs(d['p'][2] + 2.63) < .6]:   # the brick walk south to Chemical Sciences is wider than the rest of its route
    decks.append({**d, 'w': 4.8, 'p': d['p'][:27]}); d['p'] = d['p'][24:]
for q, y in WS.GROUND:
    q = _pg(q)
    for i in range(core.shape[0]):
        for j in range(core.shape[1]):
            if q.contains(_pt(X0 + j * STEP, Z0 + i * STEP)): core[i, j] = min(core[i, j], y)
for (x, z), y in WS.NODES.items(): core[round((z - Z0) / STEP), round((x - X0) / STEP)] = y
(core * 100).round().astype('<i2').tofile(OUT + '/core.bin')   # again, with the ground under the wide steps lowered
decks.append({'k': 'path', 'w': 3, 'p': [-46.4, 5.42, 69, -43.6, round(max(5.0, float(core[int(round((70 - Z0) / STEP)), int(round((-42 - X0) / STEP))])), 2), 69.8]})
_step = lambda s: [(Polygon(q).buffer(.02), h) for q, h in bands(*s)]
from forecourt import bands
own_plazas = [(Polygon([(-74.85, 50.2), (-65.5, 50.2), (-66.1, 54), (-66.7, 57), (-67.5, 59.7), (-72.1, 59.7), (-72.1, 81.5), (-74.85, 81.5)]), 7.42)]   # Bata: the upper landing and the walkway on columns, open underneath (court.js draws both)
_sw = round(float(core[round((146 - Z0) / STEP), round((-84 - X0) / STEP)]) + .8, 2); print('Bata south-west door', _sw)   # its south-west door: landing, five steps, ramp (bata.js)
own_plazas = own_plazas + [(Polygon([(-80, 142.9), (-76, 142.9), (-76, 145.4), (-78.7, 145.4), (-78.7, 148.6), (-80, 148.6)]), _sw)] + [(Polygon([(-80 - .3 * i, 145), (-80 - .3 * i, 148.6), (-80.3 - .3 * i, 148.6), (-80.3 - .3 * i, 145)]), round(_sw - .16 * (i + 1), 2)) for i in range(4)]
decks += [{'own': 1, 'k': 'path', 'w': 1.3, 'p': [-79.45, _sw, 148.4, -79.45, round(_sw - .35, 2), 156.5]}, {'own': 1, 'k': 'path', 'w': 1.5, 'p': [-76, 2.5, 81.5, -80.3, 1.9, 86.2]}, {'own': 1, 'k': 'path', 'w': 8.4, 'p': [-70.85, 8.11, 47.6, -71.3, 7.42, 50.4]}]
own_plazas = own_plazas + [(Polygon(q).buffer(.02), h) for q, h in FC_FLOORS] + [(Polygon(_O(_deck), [_O(_hole)]), 7.08), (Polygon(_O(_hole[:3] + [(173, 21.4)] + _hole[6:])), 2.35)]
_gz = lambda u, v: (110.3 + .99956 * u + .02967 * v, 90.3 - .02967 * u + .99956 * v)   # Gzowski College, north slab: the floor of the passage under it
own_plazas.append((Polygon([_gz(*p) for p in ((25.4, -13.55), (38.9, -13.55), (38.9, -1), (25.4, -1))]), 6.86))
own_plazas.append((Polygon([(185.4, 88.3), (200.4, 88), (200.4, 94.5), (185.4, 94.5)]), 6.96))   # and of the one under its east slab
for q in paths:   # the mapped path runs along that passage's south wall: move it to the middle
    if max(abs(a - b) for a, b in zip(q['p'][:2] + q['p'][-2:], [199.1, 93.6, 187.2, 94.1])) < .3 or q['p'][-2:] == [199.1, 93.6] or q['p'][:2] == [187.2, 94.1]: q['p'] = [91.6 if v in (93.6, 94.1) else v for v in q['p']]
own_plazas += [(Polygon(WS.TERRACE), 8.1), (Polygon([(126.5, -6.4), (129.2, -6.4), (129.2, -3.1), (126.5, -3.1)]), 7.2)] + [(Polygon(_O(q)), 7.24) for q in (   # Wenjack's terrace; the lawns of the roof garden
    [(70.5, -6), (98.9, -3.7), (123.7, -2.1), (123, 7.4), (117.2, 6.8), (117, 10), (72.2, 6.8), (75.3, -1)], [(127.9, -4.3), (130.3, -4.3), (130.3, -2), (156, -3.6), (184, -3.5), (184, 17), (171.7, 8.9), (126.8, 9.9)],
    [(127.1, 22.8), (139.2, 23.7), (184, 26.3), (184, 37.9), (152, 35.8), (138.2, 37.4), (138.05, 45), (133, 45.3), (133, 41), (126.2, 41)])]
decks += [{'own': 1, 'k': 'path', 'w': 2.6, 'p': [172.6, 2.35, 20.6, 183.4, 7.08, 22.85]}, {'own': 1, 'k': 'path', 'w': 2.3, 'p': [round(v, 2) for x, y, z in ((65.9, 2.95, 20.5), (84, 4.1, 18.75), (100, 5.4, 17), (106, 5.76, 16.95), (123.4, 7.08, 16.95)) for v in (x + .85, y, z + 1.15)]}]
# Justin Chiu Stadium: three flights of steps in the stone wall, and the grandstand's 14 rows (a foot tread, then a bench in three lengths between two aisles)
decks += [{'own': 1, 'k': 'path', 'w': 6, 'p': [round(q, 2) for v, y in ((-.3, 2.63), (1.4, 3.41)) for q in (ST(u, v)[0], y, ST(u, v)[1])]} for u in (19, 52.2, 85.5)]
_G = lambda u, v: (-373 + .9285 * u + .3714 * v, 414 - .3714 * u + .9285 * v)
_row = lambda u0, u1, v0, v1: Polygon([_G(u0, v0), _G(u1, v0), _G(u1, v1), _G(u0, v1)])
for r in range(14):
    v = .9 + .61 * r; y = 3.45 + .21 * r; own_plazas.append((_row(.2, 35.8, v, v + .63), round(y, 2)))
    own_plazas += [(_row(a, b, v + .32, v + .6), round(y + .42, 2)) for a, b in ((.2, 8), (9.3, 26.6), (27.9, 35.8)) if not (a == 9.3 and r > 7)]
for a in areas:
    if a['k'] == 'pitch' and abs(a['rings'][0][0] + 336.6) < 1.5 and abs(a['rings'][0][1] - 304.6) < 1.5 or (a['k'] == 'pitch' and Polygon(TRACK).contains(Polygon(list(zip(a['rings'][0][::2], a['rings'][0][1::2]))).centroid) and Polygon(list(zip(a['rings'][0][::2], a['rings'][0][1::2]))).area > 9000): a['name'] = 'Justin Chiu Stadium'
WIDE = {'Faryon Bridge': 5.5, 'Rotary Greenway Trail': 4, 'Nassau Mills Road': 11}   # measured across the LiDAR surface
for d in decks: d['w'] = WIDE.get(d.get('name'), d['w'])
# Rotary Greenway Trail bridge: walking surface from the raw scan (the 1 m surface caught the railings), and both ends carried on to the banks
for d in decks:
    if d.get('name') == 'Rotary Greenway Trail': d['p'] = [round(v, 2) for x, y in ((-284, 5.42), (-282, 5.51), (-276, 5.84), (-270, 6.21), (-264, 6.56), (-258, 6.84), (-252, 7.07), (-246, 7.21), (-240, 7.31), (-234, 7.36), (-228, 7.34), (-222, 7.23), (-216, 7.07), (-210, 6.86), (-204, 6.58), (-198, 6.23), (-192, 5.78), (-186, 5.35), (-180, 5.01)) for v in (x, y, 686.75 + (x + 270.69) * .2566)]
# Mackenzie House: the porch and side-door landings, drawn by src/landmarks/mackenzie.js (own)
_mk = lambda u0, v0, u1, v1: Polygon([(304 + .9565 * u + .2917 * v, 393 - .2917 * u + .9565 * v) for u, v in ((u0, v0), (u1, v0), (u1, v1), (u0, v1))])
own_plazas += [(_mk(-.6, 5.1, 1.8, 6.4), 7.72), (_mk(-.3, 6.4, 1.5, 6.75), 7.52), (_mk(5.1, 3.5, 6.65, 5.5), 7.45)]
# Rowing Club: the real bank runs along the river wall and the foot of the docks, a little outside the map's shoreline
_bank = Polygon([(-185, 607.9), (-195.2, 627.3), (-203.8, 644.2), (-212.8, 661.3), (-205, 668), (-172, 640), (-155, 590), (-140, 560), (-128, 536), (-140.4, 535.2), (-150.4, 552.9), (-171.2, 591), (-172.2, 592.8), (-174.5, 595.8), (-176.5, 599), (-178.8, 602.1), (-182.3, 606.1)])
for a in areas:
    if a['k'] == 'water' and Polygon(list(zip(a['rings'][0][::2], a['rings'][0][1::2]))).buffer(0).intersects(_bank):
        _g = max(polys(Polygon(list(zip(a['rings'][0][::2], a['rings'][0][1::2]))).buffer(0).difference(_bank)), key=lambda q: q.area); a['rings'][0] = [round(v, 1) for q in list(_g.exterior.coords)[:-1] for v in q]
# Rowing Club: the concrete river wall the launching dock and four finger docks, drawn by src/landmarks/rowing.js (own)
_rw = [(-185.5, 607.7), (-195.7, 627.1), (-204.3, 644), (-213.3, 661.1)]
own_plazas.append((LineString(_rw).buffer(-1.8, single_sided=True, cap_style=2), .97))
for _a, _b in (((-181.5, 600.4), (-177, 603)), ((-179.6, 597), (-174.9, 599.8)), ((-177.8, 593.7), (-172.9, 596.6)), ((-175.9, 590.6), (-170.6, 593.6))): own_plazas.append((LineString([_a, _b]).buffer(.55, cap_style=2), .1))
own_plazas.append((LineString([(-172.9, 590.2), (-152.1, 552.1), (-142.3, 534.3)]).buffer(3.2, single_sided=True, cap_style=2), .04))
# Stan Adamson Power House: river edges tight against the dam, then the intake deck, dam, yard and apron you walk on (own)
_pw = lambda q: Polygon([PW(u, v) for u, v in q])
for a in areas:
    if a['k'] == 'water':
        _g = Polygon(list(zip(a['rings'][0][::2], a['rings'][0][1::2]))).buffer(0)
        for _q, _r in ((_pw([(0, -60), (2, -60), (2, -58), (0, -58)]), _pw([(8, -80), (20, -80), (20, -15.5), (4, -15.5), (4, 13), (-4, 14.5), (-14, 14.5), (-14, -40)])), (_pw([(30, -40), (32, -40), (32, -38), (30, -38)]), _pw([(25.2, -83), (36, -83), (36, 14), (25.2, 15)]))):
            if _g.contains(_q): _g = max(polys(_g.union(_r).buffer(0)), key=lambda q: q.area); a['rings'][0] = [round(v, 1) for q in list(_g.exterior.coords)[:-1] for v in q]
_holes = [[(15.3, -12.8), (19.8, -12.8), (19.8, -7), (15.3, -7)], [(15.3, -5.2), (19.8, -5.2), (19.8, .6), (15.3, .6)], [(12.4, 5.4), (19.8, 3.4), (19.8, 14.4), (12.4, 12.3)]]
own_plazas += [(Polygon([PW(*p) for p in ((3, 14.6), (5, 14.6), (5, -15), (20, -15), (20, 16.1), (3, 16.1))], [[PW(*p) for p in h] for h in _holes]), .3),
               (_pw([(19.5, -84.2), (26.1, -84.2), (26.1, -18), (27.5, -18), (27.5, 16.1), (20, 16.1), (20, -15), (19.5, -18)]), 1.5), (_pw([(3, 16), (28.6, 16), (28.6, 26), (3, 26)]), 1.55)]
decks += [{'own': 1, 'k': 'path', 'w': 7.8, 'p': [round(q, 2) for u, v, y in ((-.9, 15, .34), (-.9, 25.8, 1.72)) for q in (PW(u, v)[0], y, PW(u, v)[1])]},
          {'own': 1, 'k': 'path', 'w': 5, 'p': [round(q, 2) for u, v, y in ((23, -83.6, 1.5), (23, -92, 1.1)) for q in (PW(u, v)[0], y, PW(u, v)[1])]}]
# the landing at the Athletics Centre's north doors and the old foundation by the Power House
own_plazas += [(Polygon([(-199.85, 276.94), (-209.76, 279.97), (-202.31, 273.92)]), 3.6), (Polygon([(-422.06, 600.3), (-433.12, 604.95), (-434.87, 600.8), (-423.8, 596.15)]), .9)]
# the shed east of Otonabee: the scan outline was turned about 40 degrees (corners from the aerial view)
for b in blds:
    if b['id'] == 'l286_-66': b['rings'] = [[v for p in [(285.5, -71.9), (290.9, -72.6), (291.7, -62.2), (286.6, -61.1)] for v in p]]
# the plain building between Champlain's south walk and the Great Hall: three blocks at three roof levels (raw scan), its west side 2 m further east than on the map
_r = lambda *p: [[round(v, 1) for q in p for v in q]]
_b = next(b for b in blds if b['id'] == 'w472430247'); _b['rings'] = _r((-93, -14.7), (-86, -14.7), (-86, -1), (-87.3, -1), (-87.3, 19), (-90, 19), (-90, 23.5), (-87.2, 23.5), (-87.2, 27.5), (-92, 27.5), (-92, 11.3), (-93, 11.3)); _b['top'] = 11.4
blds += [{**_b, 'id': 'w472430247_l', 'top': 5.3, 'lv': 1, 'rings': _r((-98, -20), (-90, -20), (-90, -14.7), (-93, -14.7), (-93, 4.6), (-97, 4.6), (-97, -3), (-98, -3))}, {**_b, 'id': 'w472430247_t', 'top': 13.1, 'rings': _r((-104, 11.5), (-92, 11.5), (-92, 28), (-101, 28), (-101, 24.5), (-104, 24.5))}]
own_plazas += [(Polygon([(-77.6, -32.6 - .35 * i), (-75.3, -32.6 - .35 * i), (-75.3, -31.6), (-77.6, -31.6)]), round(1.95 - .16 * i, 2)) for i in range(4)]   # steps up to Champlain's Great Hall doors
own_plazas += [(Polygon([(-109.3, -116.9), (-99.5, -116.9), (-99.5, -107.45), (-109.3, -107.45)]), 2.47)]   # Alumni House's garden terrace
own_plazas += [(LineString([(-151.8, -77.8), (-150.9, -75.2)]).buffer(1.2), 1.73)]   # the traffic island on West Bank Drive
# GO bus stop at Gzowski College: the scan had joined the shelter and a parked coach into one building; keep the shelter's roof
_bs = lambda s, t: (209.67 + .0384 * s + .9993 * t, 147.55 + .9993 * s - .0384 * t)
for b in blds:
    if b['id'] == 'l212_147': b['rings'] = [[round(v, 1) for p in ((5.6, -2.4), (5.6, 2.4), (-5.6, 2.4), (-5.6, -2.4)) for v in _bs(*p)]]
own_plazas += [(Polygon([_bs(*p) for p in ((-6, -2.6), (7.6, -2.6), (7.6, 2.45), (-6, 2.45))]), 6.8), (Polygon([_bs(*p) for p in ((7.6, 1), (9, 1), (9, 3.35), (7.6, 3.35))]), 6.62)]
# Student Centre: the outside stair and the balcony it leads to (drawn by studentcentre.js)
decks.append({'own': 1, 'k': 'steps', 'w': 1.6, 'p': [-75.3, 1.95, 188.2, -79.3, 4.35, 188.2, -80.7, 4.35, 188.2, -84.2, 6.75, 188.2]})
own_plazas.append((Polygon([(-84.4, 184.7), (-84.1, 189.1), (-127.1, 214.4), (-124.4, 209.8), (-90.6, 188.6)]), 6.75))
decks.append({'own': 1, 'k': 'path', 'w': 5.6, 'p': [199.2, 6.72, 34.6, 209.6, 7.42, 34.2]})   # the concrete apron up to Otonabee's main doors
# Lady Eaton: the scan's terrace, wide steps and parapets (widesteps.py) replace the map's single stair and path up from the lot
decks = [d for d in decks if d.get('own') or not any(abs(d['p'][0] - x) < .6 and abs(d['p'][2] - z) < .6 for x, z in ((-164.5, -6.5), (-164.16, 5.34)))]
_EB = [-185, -60, -155.5, 50]
W = {'v': 1, 'core': [X0, Z0, STEP, *core.shape[::-1]], 'outer': [float(ox[0]), float(oz[0]), OS, len(ox), len(oz)], 'buildings': blds, 'paths': paths, 'decks': decks, 'stairs': [[*a, *b, *c, *d, y0, y1, n] for a, b, c, d, y0, y1, n in WS.FLIGHTS], 'walls': [list(w) for w in WS.WALLS], 'plazas': [{'y': h, 'own': 1, 's': 1, 'rings': flat(g, .02)} for s in WS.FLIGHTS for g, h in _step(s)] + [{'y': h, 'rings': flat(p, .2), **_nr(p, h), **({'nb': [[-106.5, 33.6, -62, 51], [-54, 30, -46, 42.5]]} if g.contains(_pt(-60, 33)) else {'nb': [_EB]} if g.contains(_pt(-165, 20)) else {})} for g, h in plazas for p in polys(g)] + [{'y': h, 'c': 1 - k, 'rings': flat(Polygon(q).buffer(0), .02), **_nr(Polygon(q), h), **({'nb': [_EB]} if _EB[0] < q[0][0] < _EB[2] and _EB[1] < q[0][1] < _EB[3] else {})} for q, h, k in WS.FLOORS] + [{'own': 1, 'y': h, 'rings': flat(g, .02)} for g, h in own_plazas], 'areas': areas, 'flats': FLATS,
     'credits': ['© OpenStreetMap contributors', 'LiDAR and elevation: Natural Resources Canada and Ontario']}
json.dump(W, open(OUT + '/world.json', 'w'), separators=(',', ':'), ensure_ascii=False)
from collections import Counter
print(len(blds), 'buildings,', extra, 'only in LiDAR,', len(paths), 'paths,', len(decks), 'bridges,', Counter(a['k'] for a in areas), 'core', core.shape, 'y0', round(y0, 2))
print('named', [(b['name'], b['h'], b['id']) for b in blds if b.get('name')])
print('in OSM but flat in 2025 scan', [g for g in gone if g[2] > 100 or g[1]])
print('bridges', [(d.get('name'), d['k'], d['w'], len(d['p']) // 3, d['p'][1], max(d['p'][1::3]), d['p'][-2]) for d in decks if d.get('name')], len(raised), 'raised paths', [(round(g.area), h) for g, h in plazas])

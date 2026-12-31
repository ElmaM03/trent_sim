"""Real pavement shapes -> data/paving.png, a 0.5 m distance field the ground shader turns into crisp edges.
Each road and path keeps its OpenStreetMap route, but both edges are measured every 1.5 m along it from LiDAR brightness
(tools/bake_intensity.py: asphalt and brick are dark, grass is bright) and then smoothed along the way. Parking lots and
open paving come from the brightness picture itself.
R = distance to the edge of any pavement, G = roads and parking lots, B = brick; 128 = edge, 16 steps per metre, brighter = inside."""
import json, sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from common import *
R = 2; W, H = (X1 - X0) * R, (Z1 - Z0) * R; K = 2   # K: shapes are drawn K times finer, then averaged down
I = np.load(RAW + '/intensity.npz')['a']; world = json.load(open(OUT + '/world.json')); E = json.load(open(RAW + '/osm.json'))['elements']
d = {k: np.load(f'{RAW}/core-{k}.npz') for k in ('dtm', 'dsm')}
xs, zs = np.meshgrid(X0 + (np.arange(W) + .5) / R, Z0 + (np.arange(H) + .5) / R); px, py = to_hrdem(xs, zs)
s = {k: nd.map_coordinates(np.nan_to_num(v['a'], nan=200), [(py - v['t'][3]) / v['t'][2] - .5, (px - v['t'][1]) / v['t'][0] - .5], order=1) for k, v in d.items()}
tall = s['dsm'] - s['dtm'] > 2.2
nodes = {e['id']: proj(e['lat'], e['lon']) for e in E if e['type'] == 'node'}
P = lambda p, k=1: [((x - X0) * R * k, (z - Z0) * R * k) for x, z in p]
def layer(draw, k=1):
    im = Image.new('L', (W * k, H * k)); draw(ImageDraw.Draw(im)); return np.array(im) > 0
def stroke(D, p, w, k=1):
    q = P(p, k); D.line(q, fill=1, width=max(1, round(w * R * k)), joint='curve')
    for x, y in (q[0], q[-1]): r = w * R * k / 2; D.ellipse([x - r, y - r, x + r, y + r], fill=1)
pts = lambda f: list(zip(f[::2], f[1::2]))
roads = [p for p in world['paths'] if p['k'] == 'road']; walks = [p for p in world['paths'] if p['k'] != 'road']
def fill(k):
    def f(D):
        for a in world['areas']:
            if a['k'] == k:
                D.polygon(P(pts(a['rings'][0])), fill=1)
                for h in a['rings'][1:]: D.polygon(P(pts(h)), fill=0)
    return f
water = layer(fill('water')); lots = layer(fill('paving')); bld = layer(lambda D: [D.polygon(P(pts(b['rings'][0])), fill=1) for b in world['buildings']])
rl = layer(lambda D: [stroke(D, pts(p['p']), 1) for p in roads]); wl = layer(lambda D: [stroke(D, pts(p['p']), .6) for p in walks])
dist = lambda m: nd.distance_transform_edt(~m) / R
dr, dw, dl = dist(rl), dist(wl), dist(lots)

# 1. dark = pavement. The threshold sits between the grass and asphalt peaks.
known = np.isfinite(I); f = np.where(known, I, 0).astype('f4'); wt = np.maximum(nd.gaussian_filter(known.astype('f4'), .9), 1e-3)
sm = nd.gaussian_filter(f, .9) / wt; known2 = (wt > .12) & ~tall
a, b = np.median(I[known & (dr < 2) & ~tall]), np.median(I[known & (dr > 12) & (dw > 6) & (dl > 4) & ~tall & ~water & (np.minimum(dr, dw) < 40)])
T = a + (b - a) * float(os.environ.get('PAVE_T', .35)); dark = known2 & (sm < T) & ~water

# 2. roads and paths: walk each line and measure how far the pavement reaches on both sides
def strip(p, road):
    q = np.array(pts(p['p'])); L = np.r_[0, np.cumsum(np.hypot(*np.diff(q, axis=0).T))]
    if L[-1] < 1: return None
    t = np.linspace(0, L[-1], max(3, int(L[-1] / 1.5) + 1)); c = np.c_[np.interp(t, L, q[:, 0]), np.interp(t, L, q[:, 1])]
    c = np.c_[nd.gaussian_filter1d(c[:, 0], 1.2, mode='nearest'), nd.gaussian_filter1d(c[:, 1], 1.2, mode='nearest')]; c[0], c[-1] = q[0], q[-1]   # round off corners
    g = np.gradient(c, axis=0); g /= np.maximum(np.hypot(*g.T), 1e-6)[:, None]; n = np.c_[-g[:, 1], g[:, 0]]
    half = p['w'] / 2; lo, hi = (1.8, 6.5) if road else (.7, 2.6); cap = hi + (1.5 if road else 3.2); o = np.arange(-cap, cap + .01, .25)
    j = ((c[:, None, 0] + n[:, None, 0] * o - X0) * R).astype(int).clip(0, W - 1); i = ((c[:, None, 1] + n[:, None, 1] * o - Z0) * R).astype(int).clip(0, H - 1)
    # brightness across the way, averaged ~10 m along it; the edge is halfway between this pavement and the ground beside it
    N = known2[i, j].astype('f4'); den = nd.gaussian_filter1d(N, 3, axis=0, mode='nearest'); V = nd.gaussian_filter1d(np.where(N > 0, sm[i, j], 0), 3, axis=0, mode='nearest') / np.maximum(den, 1e-3)
    m = len(o) // 2; E2 = np.full((len(c), 2), np.nan); k0 = 10 if road else 14   # the map line may sit up to 3 m off the real path
    for r in range(len(c)):
        ok = den[r] > .25; mid = np.arange(m - k0, m + k0 + 1); mid = mid[ok[mid]]
        if len(mid) < 5: continue
        v = V[r]; core = mid[np.argmin(v[mid] + 60 * np.abs(o[mid]) ** 2 * (0 if road else 1))]
        for e, step in ((0, -1), (1, 1)):
            side = np.arange(core, m + step * m + step, step); side = side[(side >= 0) & (side < len(o))]; side = side[ok[side]]
            if len(side) < 6: continue
            top = v[side].max()
            if top - v[core] < 2600: continue                    # no clear edge on this side (another road, a wall, a tree)
            x = side[np.argmax(v[side] > (top + v[core]) / 2)]; E2[r, e] = o[x] - step * .12
    w = E2[:, 1] - E2[:, 0]; w = w[np.isfinite(w) & (w > lo) & (w < hi * 2)]; typ = float(np.median(w)) if len(w) > 4 else np.clip(2 * half, 2 * lo, 2 * hi)
    both = np.isfinite(E2).all(1) & (np.abs(E2[:, 1] - E2[:, 0] - typ) < max(1, typ * .35)); mid = np.where(both, E2.mean(1), np.nan)
    if both.sum() > 2: x = np.arange(len(c)); mid = np.interp(x, x[both], nd.median_filter(mid[both], min(7, both.sum() // 2 * 2 - 1), mode='nearest'))
    else: mid = np.zeros(len(c))
    out = []
    for e, sgn in ((E2[:, 0], -1), (E2[:, 1], 1)):
        other = E2[:, 1 if sgn < 0 else 0]; e = np.where(np.isfinite(e), e, np.where(np.isfinite(other), other + sgn * typ, mid + sgn * typ / 2)); e = np.where(np.abs(e - mid - sgn * typ / 2) > max(1, typ * .25), mid + sgn * typ / 2, e)      # junctions and driveways: keep the usual width
        k = min(len(e) // 2 * 2 - 1, 15); e = nd.median_filter(e, max(1, k), mode='nearest'); out.append(nd.gaussian_filter1d(e, 3, mode='nearest'))
    l, r = c + n * out[0][:, None], c + n * out[1][:, None]
    return l, r, typ, len(w) / len(c)
def paint(items, k):
    def f(D):
        for l, r, typ, _ in items:
            for a in range(len(l) - 1): D.polygon(P([l[a], l[a + 1], r[a + 1], r[a]], k), fill=1)
            for a in range(len(l)):
                (x, y), = P([(l[a] + r[a]) / 2], k); q = np.hypot(*(r[a] - l[a])) / 2 * R * k; D.ellipse([x - q, y - q, x + q, y + q], fill=1)
    return f
rs = [x for x in (strip(p, True) for p in roads) if x]; ws = [x for x in (strip(p, False) for p in walks) if x]
road2, walk2 = layer(paint(rs, K), K), layer(paint(ws, K), K); dn = lambda m: m.reshape(H, K, W, K).mean((1, 3)) > .5
print('roads', len(rs), 'typical width', round(float(np.median([x[2] for x in rs])), 1), '| paths', len(ws), 'typical width', round(float(np.median([x[2] for x in ws])), 1), '| share of points with both edges seen', round(float(np.average([x[3] for x in rs + ws], weights=[len(x[0]) for x in rs + ws])), 2))
R1, W1 = dn(road2), dn(walk2); lines = R1 | W1

# 3. parking lots and open paving: broad dark areas that the lines do not explain
cars = nd.binary_closing(dark, iterations=5) & ((dl < 1.5) | (dr < 8)) & ~water; area = dark | cars | (lots & (nd.binary_dilation(~known2, iterations=3)))
area = nd.binary_fill_holes(area) & (dl < 1) | area; rest = area & ~nd.binary_dilation(lines, iterations=2)
disk = lambda r: np.hypot(*np.mgrid[-r:r + 1, -r:r + 1]) <= r + .3
big = nd.binary_opening(rest, disk(4)); lab, n = nd.label(big); size = nd.sum(big, lab, range(1, n + 1)); ok = np.zeros(n + 1, bool)
for i, o in enumerate(nd.find_objects(lab), 1): m = lab[o] == i; ok[i] = size[i - 1] > 120 and (dl[o][m].min() < 2 or (dr[o][m].min() < 6 and size[i - 1] > 400) or (dw[o][m].min() < 4 and size[i - 1] > 130)) and np.median(np.minimum(np.minimum(dr[o][m], dw[o][m] + 4), dl[o][m] + 2)) < 16
big = ok[lab]; big = nd.binary_dilation(big, disk(3)) & (area | lines)                         # reach back to the road beside it
# mapped parking lots have straight edges, so use those, minus the grass islands the scan sees inside them
square = {e['id'] for e in E if e['type'] == 'way' and (e.get('tags') or {}).get('highway') == 'pedestrian' and e['tags'].get('area') == 'yes'}   # pale concrete terraces look as bright as grass, so trust the map there
terrace = layer(lambda D: [D.polygon(P([nodes[i] for i in e['nodes'] if i in nodes]), fill=1) for e in E if e['id'] in square])
islands = nd.binary_opening(known2 & (sm > a + (b - a) * .6) & lots, disk(3)); big = (big & ~((dl > 0) & (dl < 4))) | (lots & ~islands) | (terrace & lots)
big = nd.gaussian_filter((big & ~water).astype('f4'), 2) > .5
# 4. walkways the map misses: thin, dark, clearly seen, and joined to pavement or a building
rest = nd.binary_opening(dark & ~nd.binary_dilation(lines | big, iterations=3) & ~nd.binary_dilation(tall, iterations=6), iterations=1)
thin = rest & ~nd.binary_dilation(nd.binary_opening(rest, iterations=5), iterations=6); lab, n = nd.label(thin, np.ones((3, 3)))
touch = set(np.unique(lab[nd.binary_dilation(lines | big | bld, iterations=5)]).tolist()); size = nd.sum(thin, lab, range(1, n + 1)); keep = []
for i, o in enumerate(nd.find_objects(lab), 1):
    L = np.hypot(o[0].stop - o[0].start, o[1].stop - o[1].start)
    if i in touch and L > 24 and size[i - 1] / L < 9 and size[i - 1] / L > 2.4: keep.append(i)
beside = np.array([i for i in keep if np.median(dr[lab == i]) < 11 and np.median(dw[lab == i]) > 4] or [-1])   # lay-bys and paved shoulders belong to the road
extra = nd.gaussian_filter(nd.binary_closing(np.isin(lab, np.setdiff1d(keep, beside)), iterations=4).astype('f4'), 1.6) > .42
big |= nd.gaussian_filter(nd.binary_closing(np.isin(lab, beside) | (R1 & (dr < 8)), disk(5)).astype('f4'), 1.6) > .5

# 5. distance fields, drawn finer so edges have no steps
up = lambda m: np.kron(m, np.ones((K, K), bool)); hi_road = road2 | up(big)
full = hi_road | walk2 | up(extra); w2 = up(water); full &= ~w2
hole, n = nd.label(~full); sz = np.bincount(hole.ravel()); full |= (sz < 40 * (R * K) ** 2 / 4)[hole]    # no slivers of grass between road and path
only_walk = walk2 & ~road2; hi_road = (hi_road & ~(only_walk & ~up(big))) | (full & ~walk2 & ~up(extra))
def sdf(m):
    v = (nd.distance_transform_edt(m) - nd.distance_transform_edt(~m)) / (R * K); v = np.clip(v, -8, 8).reshape(H, K, W, K).mean((1, 3)); return np.clip(128 + 16 * nd.gaussian_filter(v, .8), 0, 255).astype('u1')
bw = [e for e in E if e['type'] == 'way' and e.get('tags', {}).get('surface') in ('paving_stones', 'bricks', 'sett') and e['tags'].get('highway')]
brick = layer(lambda D: [stroke(D, [nodes[i] for i in e['nodes'] if i in nodes], 5, K) for e in bw], K) & walk2 & ~road2
# the plaza between the Science Complex and Wenjack is for walking, not driving; its east part is brick (aerial view)
plaza = layer(lambda D: D.polygon(P([(120, -61), (131, -61), (143, -67), (147, -67), (151, -62), (152, -55), (157.5, -49), (151.5, -49.5), (142, -36), (143, -30), (139, -26), (126, -23), (121, -22), (119.5, -40)], K), fill=1), K)
full |= plaza; hi_road &= ~plaza; brick |= layer(lambda D: D.polygon(P([(139.3, -61), (143, -67), (147, -67), (151.5, -62), (151, -55.5), (157.5, -49), (151, -50.5), (141, -51)], K), fill=1), K)
# concrete forecourts of the DNA and Life & Health Sciences Buildings, beside the parking lot (aerial view)
court = layer(lambda D: [D.polygon(P(q, K), fill=1) for q in ([(359.8, -30.8), (362, -30.8), (364, -25.8), (368.5, -20.6), (372.5, -25.4), (377, -26), (378.4, -16), (369, -12), (365, -5), (364.5, 0.6), (362.6, 0.6), (361.4, -20)], [(342, -150), (344.2, -150), (347.4, -138), (358.6, -141), (362, -125), (352.6, -126), (349.9, -121), (349.6, -116), (347.8, -116.4)])], K)
# concrete forecourt at the foot of the Environmental Sciences Building's north stairs (aerial view)
court |= layer(lambda D: D.polygon(P([(100.5, -121.3), (113, -125.5), (118, -121), (116.5, -112), (117, -105), (112.5, -104.8), (110.3, -107.5), (109, -112), (105.5, -115.8)], K), fill=1), K)
# Chemical Sciences Building: concrete strip below the west retaining wall, brick terrace and walk along the south side (aerial view)
court |= layer(lambda D: D.polygon(P([(121.3, 24.4), (125.2, 24.4), (125.2, 29), (123.4, 41), (121.6, 42)], K), fill=1), K)
_br = layer(lambda D: [D.polygon(P(q, K), fill=1) for q in ([(62, 9), (66, 14), (85, 17), (86, 20), (67, 24.4), (63, 14)], [(67, 21.5), (100.5, 20.5), (102.5, 23.6), (124, 21.5), (125, 24), (102, 25.8), (99.5, 22), (67, 24.4)])], K)
full |= _br; hi_road &= ~_br; brick |= _br
full |= court; hi_road &= ~court
# Justin Chiu Stadium: the asphalt walk between the stone edge and the grandstand (aerial view); u along the wall, v behind it
_w = lambda u, v: (-406 + .9265 * u + .3763 * v, 424.2 - .3763 * u + .9265 * v)
walk = layer(lambda D: D.polygon(P([_w(*q) for q in ((33.5, 1.1), (102.5, 1.1), (109, 2.2), (108, 4.8), (100, 4.4), (74, 4.7), (71.5, 7.5), (34.5, 7.5))], K), fill=1), K); full |= walk; hi_road |= walk
# Alumni House: brick courtyard, terrace and walk to Champlain College; concrete forecourt, sidewalk and garden path (aerial view)
_c = layer(lambda D: [D.polygon(P(q, K), fill=1) for q in ([(-114.4, -125.6), (-111, -125.6), (-111, -99.6), (-99, -99.6), (-99, -90), (-114.4, -90)], [(-96.5, -114), (-87.6, -114), (-79.5, -124), (-77.8, -122.6), (-86.6, -111.9), (-96.5, -112.9)])], K)
_br = layer(lambda D: [D.polygon(P(q, K), fill=1) for q in ([(-108.4, -143.8), (-101.2, -143.8), (-101.2, -131.6), (-110.3, -131.6), (-110.3, -134.2), (-108.4, -134.2)], [(-102, -134.4), (-90, -134.4), (-90, -126), (-102, -126)], [(-99.6, -114), (-97.8, -114), (-97.8, -100), (-102.3, -100), (-102.3, -107.2), (-99.6, -107.2)])], K)
full |= _c | _br; hi_road &= ~(_c | _br); brick |= _br
# Mackenzie House: asphalt walk from the parking lot to both front doors (aerial view)
_m = layer(lambda D: D.polygon(P([(305.1, 416), (307.9, 416), (308.1, 404.5), (309.4, 401), (311.9, 397.6), (312.4, 395.6), (310.4, 394.6), (309.2, 397.6), (306.6, 398.4), (304.6, 398.8), (305, 404)], K), fill=1), K); full |= _m; hi_road |= _m
# Child Care Centre: concrete walks to the entrance, patios and the bare play yards (aerial view)
_c = layer(lambda D: [D.polygon(P(q, K), fill=1) for q in (
    [(-336, 237.5), (-328.5, 234.2), (-325.5, 233.8), (-314.2, 231.6), (-313.4, 233.3), (-321.8, 235.4), (-323, 237.5), (-322.6, 239.5), (-320.8, 241.1), (-312, 244.3), (-313.6, 246.6), (-326.2, 241.8), (-329, 241), (-334, 239.5)],
    [(-336, 214), (-338, 217), (-335.5, 219), (-329.5, 219.5), (-321, 221.5), (-318.7, 216), (-320.5, 212), (-323.5, 210), (-331, 207.5), (-331.5, 211)],
    [(-361, 221), (-353, 218), (-351, 223.5), (-358, 226), (-354.8, 236.5), (-360.3, 238), (-359.5, 236.2), (-356.6, 235)],
    [(-376, 238), (-369, 234), (-365, 237.5), (-367, 242), (-375, 242.5)])], K); full |= _c; hi_road &= ~_c
# Camp Kawartha Environment Centre: gravel drive from Pioneer Road, turning circle round the garden, flagstones to the porch (aerial view)
_c = layer(lambda D: [D.polygon(P([(328, 555.5), (339.5, 552.5), (340.5, 560), (342.8, 570), (346, 580), (351.5, 593), (355, 607), (359, 618), (361, 624), (362.3, 632), (360.8, 638), (358, 643), (353.5, 645.5), (347, 648.5), (342.5, 652), (341.5, 655), (336, 651), (332, 647), (327, 641), (325.7, 636), (325.7, 630), (328, 625), (334, 621.5), (333.5, 613.5), (343, 611.5), (348, 608.5), (348, 604), (344.5, 595), (341, 583), (337, 571), (334, 563), (331, 558)], K), fill=1),
    D.polygon(P([(346 + 8.2 * np.cos(t), 632.3 + 8.4 * np.sin(t)) for t in np.linspace(0, 6.2832, 40)], K), fill=0),
    D.polygon(P([(352.6, 646), (357, 643), (359, 651), (354.9, 652)], K), fill=1), D.polygon(P([(361.5 + 2.1 * np.cos(t), 645.6 + 2.2 * np.sin(t)) for t in np.linspace(0, 6.2832, 24)], K), fill=1)], K); full |= _c; hi_road &= ~_c
# Rowing Club: asphalt apron and walk on the north side, gravel track and parking lot (aerial view)
_c = layer(lambda D: [D.polygon(P(q, K), fill=1) for q in ([(-168.3, 590), (-166, 588), (-164, 588.5), (-165, 600), (-164.5, 612), (-162, 615), (-155, 613), (-153, 617), (-172, 622.5), (-171, 612), (-169.5, 602), (-169.5, 592)],
    [(-171, 659), (-170, 657), (-138, 648), (-134.5, 651), (-132.5, 660), (-129, 670), (-127, 682), (-125.5, 690), (-119, 694.5), (-120, 702), (-137, 702), (-146, 694), (-157.5, 681.5), (-164, 670), (-168, 662)])], K); full |= _c; hi_road &= ~_c
_m = layer(lambda D: [D.polygon(P(q, K), fill=1) for q in ([(-180, 625.8), (-177.8, 624), (-153.8, 616.4), (-157.5, 601), (-160.5, 591), (-164, 588.3), (-167.5, 589.5), (-149.6, 556.6), (-150, 555.4), (-147.1, 555), (-148.5, 560), (-159.6, 579.2), (-160.4, 583.3), (-157.9, 589.2), (-154.6, 601), (-151, 615), (-148.8, 624.8), (-147, 628), (-177, 637.5)],)], K); full |= _m; hi_road |= _m
# Archaeological Research Centre: paved court between the west wings and the path down to Gzowski Way (aerial view)
_c = layer(lambda D: [D.polygon(P([(274.3, 290.6), (283, 289.4), (283.4, 294.8), (276.2, 296.2)], K), fill=1), D.polygon(P([(265.8, 279.4), (269, 277.8), (286, 273.2), (296.5, 270.4), (299.5, 267.6), (305, 270), (296, 274), (284, 276.6), (276.4, 279.2), (274.2, 282.4), (274, 286.5), (275, 290.4), (277, 296), (278.8, 303), (281.8, 309.5), (286.5, 314), (293, 317.4), (299.5, 320), (297.5, 323), (290, 319.6), (283, 316), (279, 311.5), (276.4, 306), (274.4, 299), (272.4, 291), (270.3, 285.5)], K), fill=1)], K); full |= _c; hi_road &= ~_c
# Stan Adamson Power House: the long gravel lot beside the river and the drive in from Nassau Mills Road (aerial view)
_c = layer(lambda D: [D.polygon(P(q, K), fill=1) for q in ([(-519, 757), (-512, 749), (-498, 742), (-480, 737), (-462, 727), (-447, 722), (-425, 714), (-407, 707), (-390, 703), (-374, 698), (-364, 688), (-357, 680.5), (-342, 681.5), (-330, 677), (-318, 669), (-308, 659), (-304, 651), (-302, 644), (-296, 637), (-287, 625), (-279, 613), (-273, 608), (-270, 612), (-270, 630), (-280, 646), (-294, 659), (-309, 670), (-325, 683), (-341, 697), (-358, 707), (-380, 716), (-400, 726), (-425, 734), (-445, 742), (-470, 755), (-500, 767), (-520, 773), (-536, 773), (-534, 768), (-519, 764)],)], K); full |= _c; hi_road &= ~_c
# Forensics Crime Scene Facility: front walk, entrance pad, court paths and stone bed (pale), accessible parking and the drive to its garage (asphalt), from the aerial view
_fo = lambda q: [(305 + .98629 * u + .16505 * v, -80 - .16505 * u + .98629 * v) for u, v in q]
_m = layer(lambda D: [D.polygon(P(_fo(q), K), fill=1) for q in ([(8.4, -14.5), (17, -14.5), (17, -5.6), (8.4, -5.6)], [(-10.6, 7.4), (-3.6, 7.4), (-3.6, 9.6), (-2.2, 11), (1.5, 13), (7, 14), (18, 14), (18, 19), (-2, 18.5), (-6, 20), (-14.5, 19), (-14.5, 5.4), (-10.6, 5.4)])], K); full |= _m; hi_road |= _m
_c = layer(lambda D: [D.polygon(P(_fo(q), K), fill=1) for q in ([(10.6, -5.6), (15.9, -5.6), (15.9, -.4), (10.6, -.4)], [(15.9, -6.6), (17.7, -6.6), (17.7, 13.6), (15.9, 13.6)], [(-4.6, -18.2), (-3.6, -18.2), (-3.6, -9.2), (-1.4, -9.2), (-1.4, -5.6), (-10.5, -5.6), (-10.5, -9.2), (-4.6, -9.2)], [(-1.2, 7.4), (11, 7.4), (11.6, 8.6), (9.5, 10), (4, 10.4), (-.8, 9.9)])], K); full |= _c; hi_road &= ~_c
_c = layer(lambda D: [D.polygon(P(_fo([(-3.5, 7.8), (-1.3, 7.8), (-1.2, 10.2), (1, 11), (4, 12.2), (3, 13), (-1.4, 11.6), (-3.3, 10.9)]), K), fill=1)], K); full &= ~_c; hi_road &= ~_c
# Foot of the plaza steps by the Environmental Sciences Building: concrete walks along the wall and south, brick walk to Chemical Sciences (aerial view, ClassFind photos)
_c = layer(lambda D: D.polygon(P([(48.3, -4), (62.5, -9.5), (67, -5.5), (67, 8), (62.2, 8), (61.5, 18), (44, 18), (46, 12.5), (41, 9.2)], K), fill=1), K); full &= ~_c; hi_road &= ~_c; brick &= ~_c
_c = layer(lambda D: [D.polygon(P(q, K), fill=1) for q in ([(47.6, -3.4), (53.9, -5.6), (53.1, -3), (52.6, -1.2), (52.8, .8), (53.5, 2.9), (53.3, 5), (53.9, 8), (52, 12), (41.5, 18.5), (39.5, 16.5), (47, 12.5), (51.3, 8.4), (51.1, 6.8), (50.6, 3.8), (49.6, .8), (48.7, .7), (43.2, 9.4), (40.7, 9), (45.3, 1.6)],)], K); full |= _c; hi_road &= ~_c
_br = layer(lambda D: D.polygon(P([(53.4, 2.9), (61.8, 7.8), (63, 9.5), (66, 14), (63, 14.5), (60.5, 10.5), (59.3, 10.1), (58.1, 7.8), (53.3, 4.8)], K), fill=1), K); full |= _br; hi_road &= ~_br; brick |= _br
# Corrections from ClassFind's photos and the aerial view. _on: paving to add, as walk (0), road (1), brick (2) or worn grey-brown pavers (3: road and brick at once, see terrain.js)
def _on(kind, *qs):
    global full, hi_road, brick
    m = layer(lambda D: [D.polygon(P(q, K), fill=1) for q in qs], K); full |= m; hi_road = hi_road | m if kind in (1, 3) else hi_road & ~m; brick = brick | m if kind in (2, 3) else brick & ~m
_red = lambda *qs: layer(lambda D: [D.polygon(P(q, K), fill=1) for q in qs], K) & full
_m = _red([(160, 2), (186, 14), (199.5, 27), (203, 45), (206, 66), (198, 66), (196, 45), (190, 30), (175, 22), (160, 14)], [(-121, -72), (-88.6, -72), (-88.6, -40), (-121, -40)], [(120, -61), (147, -61), (147, -48), (124, -48), (124, -23), (119, -22)], [(146, -62), (151, -62), (151, -56), (158, -56), (158.5, -49), (154, -46), (146, -47), (139, -48), (139, -60)]); brick |= _m; hi_road &= ~_m   # brick walks: Otonabee, Champlain, Science/Wenjack courtyard
_on(0, [(197.8, 32), (201, 34), (209.7, 32.4), (209.9, 37.8), (201, 40.2), (199, 41)], [(205, 69.5), (219, 69.5), (219.5, 83), (213, 83), (206, 74)], [(214, 86), (217.5, 86), (218.5, 107), (215, 107)])   # Otonabee's front entrance and drop-off
_on(0, [(109.5, -14.5), (115.6, -12.4), (122.3, -6.6), (122.6, -3.4), (111, -4.4), (109.3, -8)])   # foot of the steps south-west of Wenjack
_on(1, [(-96, 63), (-82.5, 63), (-82, 96), (-87.5, 96), (-84.5, 80)]); _on(0, [(-84, 57), (-74.6, 57), (-74.6, 73), (-78.4, 77), (-80, 84), (-82.4, 84), (-83, 66), (-88, 62)])   # bus loop by Bata
_on(0, [(-85.4, 53), (-75, 53), (-75, 68.7), (-82.3, 68.7), (-88, 63)], [(-82.3, 68.7), (-80.6, 68.7), (-80.6, 97.2), (-81.2, 99), (-100.6, 120), (-102.4, 118.4), (-82.6, 97)]); _on(2, [(-80.6, 68.7), (-77.3, 68.7), (-77.3, 79.6), (-75, 81), (-75, 82.2), (-80.4, 88), (-80.6, 88)],
    [(-102.4, 118.4), (-100.8, 119.9), (-102.8, 122), (-103, 124.4), (-101.4, 127), (-97, 131), (-93.4, 133.6), (-90.6, 133.9), (-88.4, 137.6), (-87, 139.6), (-89.4, 139), (-92, 136.6), (-98.4, 132), (-103.4, 127.8), (-105.2, 124.4), (-105, 121)])   # Street View (2011, 2016, 2018) and the aerial view: front of the campus store, brick between Bata's west steps and the curb, the sidewalk round the lawn
_on(2, [(126.7, 40.1), (142.9, 69), (143.2, 76.9), (136.2, 77.2), (137, 71.6), (121.6, 42.9)]); _on(0, [(135, 74.9), (138, 74.9), (138, 77.4), (135, 77.5)], [(143, 74.7), (147.2, 74.6), (147.2, 77), (143, 77.2)])   # brick path from Otonabee to the passage under Gzowski
_m = layer(lambda D: D.polygon(P([(349, -99), (355.1, -99), (357, -71), (359.6, -40), (360.5, -32), (361, -9), (364.6, 14), (366, 47), (356, 47), (352, -40)], K), fill=1), K) & ~court; full |= _m; hi_road |= _m; brick &= ~_m   # east row of parking at the DNA Building
_on(1, [(213.2, 133), (217, 128), (217, 174), (213.6, 174)]); _on(2, [(211.5, 157), (213.8, 157), (214, 172.5), (211.7, 174)], [(212.6, 130), (215.2, 130), (213.9, 135), (213.5, 139), (211.2, 139), (211.2, 133)]); _on(0, [(206.9, 138.5), (213.5, 138.5), (213.8, 157.2), (207.2, 157.2)])   # GO bus stop: road up to the curb, brick sidewalk, concrete round the shelter
# Google Street View (looked at only): asphalt walk to the Athletics Centre's north doors, brick sidewalk round the Science Complex's north side, the lot east of Otonabee's hall
_on(1, [(-206.5, 252), (-202.5, 252), (-199, 268), (-200.5, 276.5), (-207, 285), (-211, 281)])
_sci = [(119, -96.5), (144, -92.5), (152, -93.5), (170, -98), (184, -98.5), (193, -92), (198.5, -80), (196, -78.5), (190, -88), (182.5, -94), (170, -94), (152, -89.5), (144, -89), (119, -93)]
_on(2, _sci, [(128, -93), (152, -92), (170, -96), (185, -97), (185, -102), (170, -102.5), (152, -99), (128, -99)]); _on(1, [(205, -52), (207, -58), (229, -56), (232, -60), (244, -58), (246, -44), (240, -28), (237.5, -30), (235.5, -53), (228, -54), (206, -51.5)], [(236.8, -59), (243.2, -65), (243, -72), (246, -84), (256, -84), (258, -66), (252, -52), (243, -44), (238.5, -50)])
_on(1, [(-283, 287), (-266, 284), (-264.5, 294), (-267.5, 296.5), (-278, 299.5), (-281, 299)])   # accessible stalls south of the lot by the Athletics Centre (aerial view)
# Champlain College (aerial view; Street View from the parking lot; ClassFind's photos for the pavers): clear the map's thin lines, then lay the real walks
_m = layer(lambda D: [D.polygon(P(q, K), fill=1) for q in ([(-113.6, -99.4), (-99.8, -99.4), (-96, -96), (-82, -96), (-82, -79), (-113.6, -86)], [(-122, -22), (-100, -27), (-97.6, -36), (-88.6, -36), (-88.6, -50), (-88.6, -79), (-68, -79), (-68, -72), (-74, -47), (-74, -33.8), (-80, -28), (-88, -19), (-96, -12), (-121.6, -9.5)], [(-68, -118.5), (-60.5, -118.5), (-60.5, -84.5), (-68, -84.5)])], K); full &= ~_m; hi_road &= ~_m; brick &= ~_m
_on(1, [(-122, -125.8), (-113.7, -125.8), (-113.7, -88), (-124, -88), (-139.6, -88), (-140.4, -95), (-122, -98)])   # the parking lot, up to the curb
_on(0, [(-113.7, -126), (-111, -126), (-110.9, -99.7), (-99.8, -99.7), (-99.4, -97), (-98.5, -94.7), (-96.4, -94), (-93.8, -93.2), (-91.6, -92), (-89.9, -91), (-89.4, -88.6), (-89, -85.6), (-88.7, -82), (-87.2, -79.5), (-87.2, -77), (-89.8, -79.8), (-91.2, -82), (-92.4, -84), (-95, -86.8), (-100.2, -88.2), (-113.7, -88.2)],   # north forecourt and the way through the Bell Tower
    [(-140.6, -94.9), (-152.2, -88), (-148.7, -82.6), (-139.7, -88)], [(-136.2, -88), (-132.8, -88), (-132.8, -80.2), (-136, -80.2)],   # raised crossing from West Bank Drive; the west door
    [(-122, -13.8), (-112, -17.4), (-104, -19.9), (-101.4, -21.3), (-101, -24.2), (-99.4, -24.3), (-98.2, -26.4), (-97.4, -27), (-97.2, -34.3), (-79.8, -34.3), (-79.8, -29.2), (-81.6, -26.2), (-88.4, -26.2), (-89, -29), (-91, -28.9), (-93, -27), (-94.6, -24.4), (-95.4, -20), (-97.8, -19.8), (-97.8, -10), (-101.2, -10), (-101.2, -18.2), (-102.6, -18.2), (-106, -17.7), (-112, -14.9), (-122, -11.3)],   # south walk, widening to the pergola and the broad stair
    [(-51.4, -61.8), (-50, -61.8), (-50, -50.8), (-51.4, -50.8)])   # top of the river steps
_on(2, [(-122, -22.6), (-120.1, -22.6), (-120.1, -14.4), (-122, -13.7)], [(-99.8, -10), (-97.2, -10), (-97, 4.6), (-99.6, 4.6)], [(-65.2, -118), (-63.2, -118), (-62.8, -103.2), (-61.9, -101.8), (-61.9, -100), (-62.9, -98.8), (-62.3, -85), (-64.2, -85), (-64.8, -98.8), (-65.4, -100), (-78.4, -100), (-78.4, -101.8), (-65.6, -101.8), (-64.8, -103.2)], [(-60.2, -32.8), (-50.7, -32.8), (-50.7, -22), (-53.6, -22), (-53.6, -30.2), (-60.2, -30.2)], [(-132.8, -86.4), (-129.2, -86.4), (-129.2, -80.4), (-132.8, -80.4)])
_on(3, [(-87.3, -92), (-83.2, -92), (-83.2, -79), (-82.6, -78.6), (-70.6, -78.6), (-68.4, -77.4), (-69.6, -76), (-81.2, -60.2), (-82.6, -57), (-79, -52.6), (-75.2, -48), (-75.2, -33.8), (-77, -33.8), (-77, -47.2), (-80.4, -51.4), (-82.7, -54), (-82.5, -34.2), (-87, -34.2), (-87.1, -55), (-88.8, -55.4), (-88.8, -58.4), (-87.1, -58.8), (-87.2, -79)])   # under the pergola and the walks east of it
_m = layer(lambda D: D.polygon(P([(-82.7, -76.8), (-71.4, -76.8), (-82.7, -61)], K), fill=1), K); full &= ~_m; hi_road &= ~_m; brick &= ~_m   # the lawn between them
# West Bank Drive beside Champlain: full width with the turning lane past the traffic island, and the grass triangle at the driveway (aerial view)
_on(1, [(-168.6, -102), (-159.4, -102), (-159.2, -97), (-158, -92), (-155, -89.5), (-152.2, -87.7), (-150.4, -85.2), (-148.6, -82.6), (-147, -78.5), (-144.8, -73.7), (-143.9, -70), (-143.4, -62), (-142.9, -52), (-151.6, -52), (-151.7, -60), (-153, -64), (-155.5, -67.5), (-158.5, -70), (-163.6, -72), (-163.4, -75), (-162.4, -77.2), (-165.5, -86), (-167, -88.5), (-168.3, -94)])
_m = layer(lambda D: D.polygon(P([(-160.5, -70), (-158.5, -70.1), (-155.5, -67.5), (-153, -64), (-151.7, -60), (-152.2, -57), (-155, -58.5), (-159.8, -54), (-161, -60), (-162, -66), (-161.7, -69)], K), fill=1), K); full &= ~_m; hi_road &= ~_m; brick &= ~_m
_on(1, [(-163.8, -75), (-160.4, -70.3), (-161.8, -68.8), (-162.1, -66), (-161.1, -60), (-170, -60), (-170.5, -67.6), (-168.5, -68.6), (-166, -71)])   # the driveway into the lot
# Student Centre (aerial view, the architects' plan): clear the map's thin lines, then lay the lot, the wide entrance walk, the patios and the river terrace
_m = layer(lambda D: [D.polygon(P(q, K), fill=1) for q in ([(-137, 157), (-110.5, 139.5), (-107, 141), (-90.6, 141), (-90.6, 160), (-84, 163), (-88, 172), (-130, 176)], [(-76, 170), (-66, 170), (-66, 187.2), (-80, 190.6), (-91, 196.5), (-108, 213), (-109, 232), (-116, 232), (-130, 217), (-136, 196)])], K); full &= ~_m; hi_road &= ~_m; brick &= ~_m
_on(1, [(-134.6, 158.8), (-122.5, 149.6), (-114.4, 144.4), (-109.7, 140), (-107.3, 137.4), (-106.9, 134.6), (-108, 131.8), (-109.6, 130), (-105, 125.5), (-101.5, 128.6), (-90, 137.5), (-83.5, 140.2), (-79, 140.4), (-79, 148), (-81.5, 153.4), (-84, 151.2), (-87, 154.6), (-90.7, 155), (-90.7, 145.4), (-98.5, 145), (-102.3, 142.6), (-103.6, 143.3), (-100.2, 148.3), (-125, 167.5)],   # the lot and the turning area by Bata
    [(-137, 191), (-144, 191), (-149.5, 190.7), (-155, 193.6), (-163, 200.5), (-171, 207), (-171, 214.5), (-165, 211.7), (-155, 212.5), (-150, 211), (-147.5, 206.8), (-137, 196.9)])   # loading area
_on(0, [(-103.6, 143.6), (-102.4, 142.7), (-100.4, 144.2), (-98.5, 145.1), (-90.9, 145.3), (-90.9, 172), (-97.4, 172), (-97.4, 150.1), (-99.6, 150.1), (-122.5, 167.7), (-125.2, 167.4), (-100.1, 148.2)],   # sidewalk along the stalls and the walk to the main doors
    [(-109.3, 157.9), (-104, 153.7), (-102.4, 156.2), (-100.4, 158.4), (-97.3, 159.9), (-97.3, 162.2), (-101, 160.9), (-105, 159.4)], [(-91, 160.8), (-85.5, 162.7), (-79.5, 165.3), (-74, 166.2), (-70.4, 165.2), (-70, 167.6), (-74.4, 168.9), (-80.5, 168), (-86.4, 165.4), (-91, 163.7)],   # walks either side of it
    [(-76, 171), (-67.4, 171.2), (-67.2, 183.2), (-61, 183), (-60.6, 186.2), (-67.4, 186.6), (-76, 188.9), (-86, 192.3), (-92.2, 195.2), (-109.8, 214.8), (-111.5, 215), (-110.4, 226), (-109, 238), (-109, 246), (-112.2, 246), (-113.4, 232), (-115.6, 212), (-116.4, 208.6), (-121, 212.4), (-127, 215.6), (-127.5, 212), (-114, 202), (-90, 187), (-86, 184), (-75, 184)],   # east patio, river terrace, the walk down to the river path
    [(-133.4, 196.7), (-128.6, 196.5), (-122.6, 202.2), (-126.6, 212), (-126.6, 215.9)], [(-142.7, 183.4), (-150, 189), (-136.6, 189.3), (-136.6, 186), (-139.6, 186)], [(-150, 189.4), (-137, 189.6), (-137, 191), (-144, 191), (-149.5, 190.7)], [(-161, 191.8), (-155.6, 190.5), (-160.6, 194.7)])   # west patio, west court, curb by the service doors
_on(3, [(-97.3, 145.4), (-95.8, 145.4), (-95.8, 171.6), (-97.3, 171.6)], [(-92.6, 145.4), (-91, 145.4), (-91, 171.6), (-92.6, 171.6)])   # darker bands beside the pale middle
# Champlain's passages and the walled court north of the tower (scan, ClassFind's photos)
_on(2, [(-86.2, -113), (-84, -112), (-84, -92), (-86.2, -92)], [(-76.4, -124.9), (-61.4, -124.9), (-61.4, -122.6), (-76.4, -122.6)], [(-70.4, -84.9), (-61.9, -84.9), (-61.9, -85.6), (-64.5, -85.6), (-64.5, -82.5), (-68, -82.5), (-68, -76.6), (-70.4, -76.6)],
    [(-98.6, -33), (-96.2, -33), (-96.2, -39.3), (-102.8, -39.3), (-102.8, -45), (-105.2, -45), (-105.2, -36.9), (-98.6, -36.9)])
_on(3, [(-97, -114.4), (-85, -114.4), (-83.6, -112.8), (-79, -121.4), (-76.4, -122.6), (-76.4, -124.7), (-79.6, -124.6), (-81.2, -121.8), (-85.8, -113.4), (-86.2, -112.9), (-97, -112.9)], [(-98.8, -34.6), (-88, -34.6), (-88, -31.6), (-98.8, -31.6)], [(-79.8, -34), (-75, -34), (-75, -31.4), (-79.8, -31.4)])
# Lady Eaton (aerial view, scan): brick on the north walk, the east and south terraces and under the covered walks; pale slabs across the quad
_m = layer(lambda D: D.polygon(P([(-258.5, 15.5), (-247.5, 15.5), (-243.5, 24), (-252, 28), (-258.5, 24)], K), fill=1), K); full &= ~_m; hi_road &= ~_m; brick &= ~_m
def _way(w, *p):
    o = []
    for (a, b), (c, d) in zip(p, p[1:]): L = np.hypot(c - a, d - b); u, v = (c - a) / L * w / 2, (d - b) / L * w / 2; o.append([(a - v - u * .5, b + u - v * .5), (c - v + u * .5, d + u + v * .5), (c + v + u * .5, d - u + v * .5), (a + v - u * .5, b - u - v * .5)])
    return o
_on(2, [(-184.2, -81), (-180, -81), (-179.6, -59), (-172.6, -58.4), (-171, -43), (-169, -38), (-169, -17), (-166, -15.6), (-166, 12), (-170, 12), (-171.8, -32), (-175, -32.4), (-175.8, -53.2), (-184, -53.2)], [(-196.6, 43.4), (-164.2, 43.4), (-164.2, 49.2), (-196.6, 49.2)],
    *_way(2.7, (-279.3, 50.6), (-259.6, 38.2), (-241, 25.9), (-191.4, 25)), *_way(2.7, (-248.2, 19.8), (-234.6, 5), (-220.6, -10.4), (-206, -27.6)), *_way(3, (-201.6, -34.4), (-195.6, -48.4)), *_way(4, (-204.6, -27.8), (-186, -27.8)), *_way(4, (-188.4, -69.6), (-188.2, -30.2)),
    *[q for a, b in (((-279.2, 50.2), (-275.8, 56.4)), ((-261.6, 38.6), (-257.7, 45)), ((-240.4, 26), (-238, 33)), ((-214.4, 25), (-214.4, 31.8)), ((-193, 17.6), (-193, 31)), ((-247.6, 19), (-252.6, 14.2)), ((-234.6, 4.6), (-238.8, .6)), ((-220.8, -10.2), (-225, -14.6)), ((-205.8, -28), (-209.6, -32)), ((-195, -48.6), (-199.8, -51.4)), ((-248.2, 19.8), (-243, 27.2)), ((-206, -27.6), (-201.6, -34.4)), ((-195.6, -48.4), (-188.4, -50)), ((-188.4, -69.6), (-184, -70))) for q in _way(3, a, b)])
_on(0, *[[(x - .75, z), (x, z - .75), (x + .75, z), (x, z + .75)] for i in range(9) for x, z in [(-232 + 1.9 * i, 7.6 + .55 * i + .9 * (i % 2))]])
# Otonabee College (aerial view, scan, Street View 2011): the science sidewalk on its real line, the accessible lot, the brick north plaza, the south side, the residences
_m = layer(lambda D: D.polygon(P([(150.85, -96.85), (160.85, -99.85), (175.85, -102.35), (190.85, -103.65), (196.85, -98.85), (196.85, -58.85), (180.85, -58.85), (150.85, -88.85)], K), fill=1), K); full &= ~_m; hi_road &= ~_m; brick &= ~_m
_on(1, [(195.35, -105.85), (200.85, -105.85), (201.15, -101.85), (202.85, -98.35), (206.85, -95.85), (210.85, -93.85), (214.35, -90.35), (216.35, -85.85), (216.65, -81.85), (215.35, -76.85), (212.85, -73.85), (214.85, -68.85), (208.85, -65.85), (203.55, -64.85), (201.15, -64.85), (201.15, -68.85), (199.85, -71.85), (196.35, -73.85), (195.85, -79.85), (190.85, -80.85), (191.85, -85.85), (194.35, -90.85), (195.65, -94.85), (195.35, -98.85), (193.35, -102.85)]); _on(2, [(150.85, -96.85), (160.85, -99.85), (175.85, -102.35), (190.85, -103.65), (193.35, -102.35), (195.35, -98.85), (195.65, -94.85), (194.35, -90.85), (191.85, -85.85), (190.85, -80.85), (186.85, -80.85), (188.85, -86.85), (189.85, -93.85), (188.85, -97.85), (186.35, -100.15), (180.85, -99.85), (170.85, -98.15), (160.85, -95.35), (155.85, -92.85), (150.85, -91.35)], [(186.85, -81.35), (190.85, -81.35), (195.85, -79.85), (196.35, -73.85), (199.85, -71.85), (201.15, -68.85), (201.15, -64.85), (203.55, -64.85), (203.55, -62.85), (201.35, -62.35), (201.35, -50.85), (184.85, -50.85), (184.85, -62.85), (187.85, -67.85), (192.35, -67.85), (189.85, -77.85)])
_on(0, [(196.65, -60.85), (201.35, -62.35), (201.35, -50.85), (194.85, -50.85), (196.35, -55.85)], [(203.55, -64.85), (208.85, -65.85), (213.85, -68.85), (219.85, -72.35), (225.85, -74.85), (225.85, -72.85), (219.85, -70.35), (214.85, -66.35), (208.85, -63.85), (203.55, -62.85)], [(214.35, -91.15), (224.35, -96.35), (224.85, -91.35), (216.15, -86.85)])
_on(0, [(199.2, 31.8), (209.9, 31.4), (209.9, 37), (199.2, 37.4)], [(212, 61.6), (231, 60.6), (231, 62), (212, 63.6)], [(231, 61.7), (240, 61.7), (240, 62.9), (231, 62.9)], [(238, 63.1), (243.8, 63.1), (243.7, 65), (238, 65)], [(244, 58), (255.2, 57.5), (255.2, 60.7), (251.4, 62.2), (244, 61)])
_on(0, *_way(2, (309, -12), (327.5, -12)), *_way(2.2, (313, 45.2), (327.4, 45.6))); _on(2, [(322, 62.8), (331, 62), (332, 67), (326, 70.5), (321.8, 71)]); _on(1, *_way(2.4, (322.8, 70.5), (323.2, 82), (326.8, 93), (331.6, 111)))
from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(3) as ex: ch = list(ex.map(sdf, [full, hi_road & full, brick]))
out = os.environ.get('PAVE_OUT', OUT + '/paving.png'); Image.fromarray(np.dstack(ch)).save(out, optimize=True); soft, road = ch[0] > 128, ch[1] > 128
print('paved ha', round(soft.sum() / R / R / 1e4, 1), '| walkways added', len(keep), '| png KB', os.path.getsize(out) // 1024)
if len(sys.argv) > 1:   # check against Trent's paved-surface survey (used for checking only: it states no licence)
    im = Image.new('L', (W, H)); D = ImageDraw.Draw(im); U = Image.new('L', (W, H)); DU = ImageDraw.Draw(U)
    for g in json.load(open(sys.argv[1]))['features']:
        G = g['geometry']; q = DU if g['properties'].get('Elevated') else D
        for poly in ([] if not G else G['coordinates'] if G['type'] == 'MultiPolygon' else [G['coordinates']]):
            q.polygon(P([proj(c[1], c[0]) for c in poly[0]]), fill=1)
            for h in poly[1:]: q.polygon(P([proj(c[1], c[0]) for c in h]), fill=0)
    t = np.array(im) > 0; old = layer(lambda D: [stroke(D, pts(p['p']), p['w']) for p in roads + walks]) | lots
    plaza = layer(lambda D: [D.polygon(P(pts(q['rings'][0])), fill=1) for q in world['plazas']]) | (np.array(U) > 0)
    zone = nd.binary_dilation(t, iterations=30) & ~bld & ~tall & ~plaza & (xs > -300) & (xs < 520) & (zs > -200) & (zs < 640)
    for n, m in (('before', old), ('now', soft)):
        td, md = nd.binary_dilation(t, iterations=2), nd.binary_dilation(m, iterations=2)
        print(n, 'overlap', round((m & t & zone).sum() / ((m | t) & zone).sum(), 3), '| survey pavement found', round((t & md & zone).sum() / (t & zone).sum(), 3), '| of mine that is real', round((m & td & zone).sum() / (m & zone).sum(), 3))
    v = np.full((H, W, 3), 255, 'u1'); v[t] = (255, 235, 120); v[soft] = (170, 170, 180); v[road & soft] = (90, 90, 100); v[soft & ~t] = (220, 60, 60); v[t & ~soft] = (60, 120, 255); v[plaza] = (240, 215, 200); v[(ch[2] > 128)] = (190, 100, 70); v[bld] = (225, 215, 205); v[water] = (170, 210, 235)
    Image.fromarray(v[int((-160 - Z0) * R):int((330 - Z0) * R), int((-260 - X0) * R):int((400 - X0) * R)]).resize((1980, 1470)).save(sys.argv[2])

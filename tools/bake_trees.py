"""Raw LiDAR tiles -> data/trees.bin: every tree crown found in the 2025 scan.
Int16 x5 per tree: x*10, z*10, height*10, crown radius*100, evergreen score*100."""
import glob, math, os
from concurrent.futures import ProcessPoolExecutor
import laspy, numpy as np
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from common import *
r, N = .5, 2000

def tile(f):
    l = laspy.read(f); c = np.asarray(l.classification); x, y, z = (np.asarray(v) for v in (l.x, l.y, l.z))
    ex, ny = math.floor(x.min() / 1000) * 1000, math.floor(y.min() / 1000) * 1000
    ok = (x >= ex) & (x < ex + 1000) & (y >= ny) & (y < ny + 1000); c, x, y, z = c[ok], x[ok], y[ok], z[ok]
    iy, ix = ((y - ny) / r).astype(int), ((x - ex) / r).astype(int)
    gr = np.full((N, N), np.inf); g = c == 2; np.minimum.at(gr, (iy[g], ix[g]), z[g])
    gr = gr[tuple(nd.distance_transform_edt(~np.isfinite(gr), return_distances=False, return_indices=True))]
    v = c == 1; h = z - gr[iy, ix]; v &= h < 42                      # class 1 = trees AND poles AND wires
    ch = np.zeros((N, N)); np.maximum.at(ch, (iy[v], ix[v]), h[v]); ch = np.maximum(ch, nd.median_filter(ch, 3))
    sm = nd.gaussian_filter(ch, 1.2); P = []
    for lo, hi, k in ((2.5, 8, 7), (8, 15, 11), (15, 45, 15)):       # taller trees have wider crowns
        P.append(np.argwhere((sm == nd.maximum_filter(sm, k)) & (sm >= lo) & (sm < hi)))
    P = np.vstack(P); H = ch[P[:, 0], P[:, 1]]
    solid = np.zeros((N, N), bool); m = np.isin(c, (6, 17)); solid[iy[m], ix[m]] = True
    dist = nd.distance_transform_edt(~solid)[P[:, 0], P[:, 1]] * r
    vox = np.zeros((500, 500, 42), bool); w = v & (h > 1); vox[iy[w] // 4, ix[w] // 4, h[w].astype(int)] = True
    fill = np.array([vox[a // 4, b // 4, 1:max(2, int(t)) + 1].sum() / max(2, int(t)) for (a, b), t in zip(P, H)])
    keep = (fill >= .3) & (dist >= 1); P, H = P[keep], H[keep]
    # leaf-off scan: bare broadleaves let pulses through to the ground, evergreens stop them
    up = np.zeros((N, N)); np.add.at(up, (iy[w], ix[w]), 1); dn = np.zeros((N, N)); np.add.at(dn, (iy[g], ix[g]), 1)
    up, dn = nd.uniform_filter(up, 5), nd.uniform_filter(dn, 5); ever = (up / (up + dn + 1e-6))[P[:, 0], P[:, 1]]
    X, Z = from_utm(ex + (P[:, 1] + .5) * r, ny + (P[:, 0] + .5) * r)
    return np.c_[X, Z, H, ever]

if __name__ == '__main__':
    with ProcessPoolExecutor(3) as p: T = np.vstack(list(p.map(tile, sorted(glob.glob(RAW + '/lidar-2025/*.laz')))))
    T = T[(T[:, 0] > X0) & (T[:, 0] < X1) & (T[:, 1] > Z0) & (T[:, 1] < Z1)]
    d = cKDTree(T[:, :2]).query(T[:, :2], k=4)[0][:, 1:].mean(1)
    rad = np.clip(np.minimum(.9 + .19 * T[:, 2], d * .75), .9, 6)    # allometry, capped by how close the neighbours are
    np.c_[T[:, 0] * 10, T[:, 1] * 10, T[:, 2] * 10, rad * 100, T[:, 3] * 100].round().astype('<i2').tofile(OUT + '/trees.bin')
    print(len(T), 'trees; evergreen score percentiles', np.percentile(T[:, 3], [5, 25, 50, 75, 95]).round(2), 'crown radius', np.percentile(rad, [5, 50, 95]).round(1))

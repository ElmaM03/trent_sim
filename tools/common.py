"""Shared projection. Local metres: +x east, +z south, origin at the west end of Faryon Bridge."""
import math, os
import numpy as np
from pyproj import Transformer
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
RAW = os.path.join(ROOT, 'data-raw'); OUT = os.path.join(ROOT, 'data')
LAT0, LON0 = 44.35835, -78.2897
_p = math.radians(LAT0)  # WGS84 series: true metres per degree here (the usual 111320 is 0.16 % short, 2 m per km)
KX = 111412.84 * math.cos(_p) - 93.5 * math.cos(3 * _p) + 0.118 * math.cos(5 * _p)
KZ = 111132.92 - 559.82 * math.cos(2 * _p) + 1.175 * math.cos(4 * _p)
# walkable core, a whole number of 32 m cells; the outer scenery grid shares its edges
X0, Z0, X1, Z1 = -1236, -608, 780, 1024
def proj(lat, lon): return (lon - LON0) * KX, -(lat - LAT0) * KZ
def unproj(x, z): return LAT0 - z / KZ, LON0 + x / KX
_h = Transformer.from_crs(4326, 3979, always_xy=True)   # HRDEM rasters
_u = Transformer.from_crs(2958, 4326, always_xy=True)   # LAZ tiles are NAD83(CSRS): 2958, NOT 26917 (1 m off)
def to_hrdem(x, z): la, lo = unproj(x, z); return _h.transform(lo, la)
def from_utm(e, n): lo, la = _u.transform(e, n); return proj(la, lo)

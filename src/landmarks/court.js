// University Court, the plaza in front of Bata Library. The map outlines look like small buildings, but the LiDAR and
// an early photo show a raised concrete walkway on fins, running from the upper plaza to the library's north wing, and
// a wedge-shaped wall at the river end. Heights: LiDAR (walkway 8.0, its side walls 8.8, wedge 6.3 to 9.0).
import { Kit, RUBBLE, BOARD } from './kit.js';

const STONE = '#c3b59d', SMOOTH = '#d2c6b1', DARK = '#57524a', BRICK = '#c07a58';

export function buildCourt({ building, material }) {
  const K = new Kit(), foot = 1, solid = r => { building.rings = [r]; building.base = 5; };
  if (building.id.endsWith('_6')) {
    const lo = [[-41.9, 84.9], [-41.7, 90.4]], hi = [[-36.9, 90.5], [-37.1, 84.9]], V = (p, y) => [p[0], y, p[1]];
    const ring = [lo[0], hi[1], hi[0], lo[1]], y = [6.4, 9, 9, 6.4]; // rising toward the river
    ring.forEach((a, i) => { const j = (i + 1) % 4, b = ring[j]; K.quad(V(a, foot), V(b, foot), V(b, y[j]), V(a, y[i]), [(a[0] + b[0]) / 2 + 39.4, 0, (a[1] + b[1]) / 2 - 87.7], STONE, RUBBLE); });
    K.quad(...ring.map((p, i) => V(p, y[i])), [0, 1, 0], SMOOTH); solid(ring); building.top = 9;
    return K.mesh(material);
  }
  const south = building.id.endsWith('_2'), ring = south ? [[-74.8, 75.6], [-69.2, 74], [-69.9, 81.4], [-75, 81.5]] : [[-74.4, 57.6], [-68.6, 57.6], [-67.8, 69], [-74.1, 71.5]];
  K.prism(ring, foot, 8, DARK, BRICK);
  const [nw, ne, se, sw] = ring;
  for (const [a, b] of [[ne, se], [sw, nw], ...(south ? [] : [[nw, ne]])]) { // solid side walls, with fins under them
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), o = Kit.out(a, b), n = Math.max(2, Math.round(L / 1.55)), P = [[0, 7.4], [L, 7.4], [L, 8.85], [0, 8.85]];
    K.panel(a, b, P, SMOOTH, BOARD, .5, .5); K.wall(a, b, foot, 5.7, STONE, RUBBLE, .05);
    for (let k = 0; k <= n; k++) { const u = Math.min(L - .16, Math.max(.16, L * k / n)), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], q = [a[0] + t[0] * u, a[1] + t[1] * u];
      K.prism([[q[0] - t[0] * .15, q[1] - t[1] * .15], [q[0] + t[0] * .15, q[1] + t[1] * .15], [q[0] + t[0] * .15 + o[0] * .75, q[1] + t[1] * .15 + o[2] * .75], [q[0] - t[0] * .15 + o[0] * .75, q[1] - t[1] * .15 + o[2] * .75]], foot, 7.45, STONE, STONE, RUBBLE); }
  }
  if (!south) { // the walkway bridges a gap you can walk through
    const g = [[-74.1, 71.5], [-67.8, 69], [-69.2, 74], [-74.8, 75.6]]; K.prism(g, 7.55, 8, SMOOTH, BRICK, BOARD);
    for (const [a, b] of [[g[1], g[2]], [g[3], g[0]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); K.panel(a, b, [[0, 7.4], [L, 7.4], [L, 8.85], [0, 8.85]], SMOOTH, BOARD, .5, .5); }
  }
  solid(ring); building.top = 8.9;
  return K.mesh(material);
}

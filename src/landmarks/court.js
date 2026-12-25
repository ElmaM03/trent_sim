// University Court, the plaza in front of Bata Library. The map outlines look like small buildings, but the LiDAR and
// an early photo show a raised concrete walkway on fins, running from the upper plaza to the library's north wing, and
// a wedge-shaped wall at the river end. This file also draws the walls, ledges and curbs around the wide steps. Lines and heights:
// raw 2025 LiDAR and the aerial view; materials, the sloping block, handrails and flagpoles: ClassFind's photos.
import { Kit, RUBBLE, BOARD, ringOut, offset } from './kit.js';
import { lamp } from './lamps.js';

const STONE = '#b1aea6', SMOOTH = '#c7c4bc', DARK = '#57524a', BRICK = '#c07a58', BLACK = '#2e3335';

export function buildCourt({ building, material }) {
  const K = new Kit(), foot = 1, solid = r => { building.rings = [r]; building.base = 5; };
  if (building.id.endsWith('_6')) {
    const lo = [[-41.9, 84.9], [-41.7, 90.4]], hi = [[-36.9, 90.5], [-37.1, 84.9]], V = (p, y) => [p[0], y, p[1]];
    const ring = [lo[0], hi[1], hi[0], lo[1]], y = [6.4, 9, 9, 6.4]; // rising toward the river
    ring.forEach((a, i) => { const j = (i + 1) % 4, b = ring[j]; K.quad(V(a, foot), V(b, foot), V(b, y[j]), V(a, y[i]), [(a[0] + b[0]) / 2 + 39.4, 0, (a[1] + b[1]) / 2 - 87.7], STONE, RUBBLE); });
    K.quad(...ring.map((p, i) => V(p, y[i])), [0, 1, 0], SMOOTH); solid(ring); building.top = 9;
    return K.mesh(material);
  }
  const solids = [], V = (p, y) => [p[0], y, p[1]], block = (ring, base, top) => solids.push({ rings: [ringOut(ring)], base, top }), box = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const finish = () => { const m = K.mesh(material); m.userData.solids = solids; return m; };
  if (building.id.endsWith('_2')) { // the covered walkway's south half, over the lower steps; the north half is part of _1
    part(K, 75.6, 81.5, block); building.rings = [box(-72.1, 75.6, -69.6, 81.5)]; building.base = 3; building.top = 8.9; return finish();
  }
  part(K, 64, 70.1, block); building.rings = [box(-72.1, 64, -69.6, 70.1)]; building.base = 3; building.top = 8.9;
  { // the walkway bridges a gap you can walk through
    K.prism(box(-75, 70.1, -69.6, 75.6), 6.9, 7.4, SMOOTH, BRICK, BOARD); K.prism(box(-72.1, 70.1, -69.6, 75.6), 7.4, 8.9, SMOOTH, SMOOTH, BOARD); K.prism(box(-75.05, 70.1, -74.65, 75.6), 7.4, 8.5, SMOOTH, SMOOTH, BOARD);
    for (const [z, n] of [[70.13, 1], [75.57, -1]]) K.quad([-75, 1, z], [-69.6, 1, z], [-69.6, 6.9, z], [-75, 6.9, z], [0, 0, n], STONE, RUBBLE); // the passage's side walls
    block(box(-72.1, 70.1, -69.6, 75.6), 8.4, 8.9); block(box(-75.05, 70.1, -74.65, 75.6), 8.1, 8.5);
  }
  for (const z of [66.6, 71.2, 75.8]) K.beam([-70.8, 8.8, z], [-70.8, 15, z], .1, .1, '#e8e8e4'); // flagpoles
  // a wall of constant thickness along a line of [x, height, z], standing on `foot`; solid all the way
  const wall = (line, foot, w = .4, col = STONE, kind = RUBBLE, cap = SMOOTH) => {
    const L = offset(line.map(p => [p[0], p[2]]), w / 2), R = offset(line.map(p => [p[0], p[2]]), -w / 2), e = line.length - 1;
    for (let i = 0; i < e; i++) { const [y0, y1] = [line[i][1], line[i + 1][1]], n = Kit.out([line[i][0], line[i][2]], [line[i + 1][0], line[i + 1][2]]), m = n.map(v => -v);
      K.quad(V(L[i], foot), V(L[i + 1], foot), V(L[i + 1], y1), V(L[i], y0), n, col, kind); K.quad(V(R[i], foot), V(R[i + 1], foot), V(R[i + 1], y1), V(R[i], y0), m, col, kind); K.quad(V(L[i], y0), V(L[i + 1], y1), V(R[i + 1], y1), V(R[i], y0), [0, 1, 0], cap);
      const k = Math.max(1, Math.ceil(Math.abs(y1 - y0) / .5)), mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; for (let j = 0; j < k; j++) block([mix(L[i], L[i + 1], j / k), mix(L[i], L[i + 1], (j + 1) / k), mix(R[i], R[i + 1], (j + 1) / k), mix(R[i], R[i + 1], j / k)], foot, Math.max(y0 + (y1 - y0) * j / k, y0 + (y1 - y0) * (j + 1) / k)); }
    for (const [i, j] of [[0, 1], [e, e - 1]]) K.quad(V(L[i], foot), V(R[i], foot), V(R[i], line[i][1]), V(L[i], line[i][1]), [line[i][0] - line[j][0], 0, line[i][2] - line[j][2]], col, kind);
  };
  // --- the wide steps: the raised east end inside its wall, and the wall down to the lower plaza
  wall([[-53.4, 9.4, 45.75], [-52.3, 10.35, 40.6], [-44.5, 10.55, 42.1], [-44.45, 9.45, 45.6], [-44.4, 8, 50.4], [-44.3, 5.75, 57.2]], 1, .45);
  // the west side: a wall, then a broad ledge as far as the great sloping block
  wall([[-64.75, 9.1, 42.35], [-66.7, 9.1, 50.1]], 1, .5);
  const led = [[-67.4, 49.9], [-64.95, 49.9], [-65.15, 52.7], [-65.5, 54.8], [-66.1, 57.3], [-66.7, 59.8], [-69, 59.8], [-68.7, 57.5], [-68.1, 55], [-67.5, 52.5]];
  K.prism(led, 6.5, 7.45, SMOOTH, SMOOTH, BOARD); K.prism(led.map(([x, z]) => [x * .8 + (-66.9 - (z - 54.8) * .22) * .2, z]), 1, 6.5, '#8a8478', SMOOTH, RUBBLE); block(led, 1, 7.45);
  { // the block: flat at the plaza end, sloping down to the walkway, with a flared foot
    const [x0, x1, x2, z0, z1] = [-73, -69.2, -68.05, 59.7, 64], top = [[x0, 9.35], [x1, 11.4], [x2, 11.4]];
    for (const [z, s] of [[z0, -1], [z1, 1]]) for (let i = 0; i < 2; i++) K.quad([top[i][0], foot, z], [top[i + 1][0], foot, z], [top[i + 1][0], top[i + 1][1], z], [top[i][0], top[i][1], z], [0, 0, s], STONE, RUBBLE);
    for (let i = 0; i < 2; i++) K.quad([top[i][0], top[i][1], z0], [top[i + 1][0], top[i + 1][1], z0], [top[i + 1][0], top[i + 1][1], z1], [top[i][0], top[i][1], z1], [-.5, 1, 0], SMOOTH);
    for (const [x, y, s] of [[x0, 9.35, -1], [x2, 11.4, 1]]) K.quad([x, foot, z0], [x, foot, z1], [x, y, z1], [x, y, z0], [s, 0, 0], STONE, RUBBLE);
    const F = [[0, 6.5], [.12, 6], [.38, 5.65], [.9, 5.43]]; for (let i = 0; i < 3; i++) { const [a, ya] = F[i], [b, yb] = F[i + 1]; K.quad([x2 + a, ya, z0], [x2 + a, ya, z1], [x2 + b, yb, z1], [x2 + b, yb, z0], [1, 1, 0], STONE, RUBBLE); for (const [z, s] of [[z0, -1], [z1, 1]]) K.quad([x2, foot, z], [x2 + a, ya, z], [x2 + b, yb, z], [x2 + b, foot, z], [0, 0, s], STONE); }
    block(box(x0, z0, x2 + .5, z1), foot, 11.4); K.prism(box(-67, 58.7, -66.1, 59.6), 5.4, 6.3, SMOOTH); block(box(-67, 58.7, -66.1, 59.6), 5, 6.3);
  }
  // beside the landing and the walkway: the parapet that runs from the upper plaza to the library
  wall([[-81.3, 9.05, 48.15], [-75, 9.05, 49.75], [-74.85, 8.5, 51.2], [-74.85, 8.5, 64.1]], 1, .4, SMOOTH, BOARD);
  // --- the diagonal steps: the wall at their river end, with a bin, and the brick ramp behind it
  wall([[-46.95, 6.92, 70.4], [-46.7, 6.92, 78.7]], 2, .42); K.prism(box(-47.3, 69.5, -46.4, 70.35), 5.4, 6.3, SMOOTH); block(box(-47.3, 69.5, -46.4, 70.35), 5, 6.3);
  K.quad([-46.6, 5.44, 70.5], [-43.75, 5.44, 70.5], [-43.55, 6.36, 79], [-46.5, 6.36, 79], [0, 1, 0], BRICK); K.quad([-43.75, 5.44, 70.5], [-43.55, 6.36, 79], [-43.55, 2, 79], [-43.75, 2, 70.5], [1, 0, 0], SMOOTH);
  // --- the river side: a pale curb along the lawn, a parapet past the wedge
  const curb = line => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]]; K.beam([a[0], a[1] - .14, a[2]], [b[0], b[1] - .14, b[2]], .42, .5, SMOOTH, BOARD); } };
  curb([[-44.3, 5.42, 57], [-43.65, 5.42, 72.3], [-43.45, 6.36, 79.4], [-41.6, 6.36, 84.7]]);
  wall([[-37.2, 7.5, 90.6], [-37.1, 7.5, 96.1], [-29, 7.5, 103.4], [-32.8, 7.5, 108]], 1, .35, SMOOTH, BOARD);
  // --- black handrails (photos): one on the wide steps, one on the way down to the landing, three on the steps by the library wing, two on down through the passage
  const rail = P => { for (let i = 0; i < P.length; i++) { const p = P[i], q = P[i + 1], h = 1; K.beam(p, [p[0], p[1] + h, p[2]], .07, .07, BLACK); if (q) K.beam([p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], .06, .06, BLACK); } };
  rail([[-62.9, 8.11, 42.7], [-62.9, 8.05, 43.4], [-62.9, 6.2, 48.8], [-62.9, 6.2, 51], [-62.9, 5.42, 52.8]]); rail([[-70.6, 8.11, 47.5], [-70.6, 6.35, 51.5]]); for (const z of [70, 75.5, 81]) { const u = (z - 68) / 24.5; rail([[-66.2 + 4 * u, 5.42, z], [-68.3 + 2.3 * u, 3.95, z]]); } for (const z of [70.6, 75.1]) rail([[-69.8, 3.95, z], [-74.2, 2.42, z]]);
  { // on the upper plaza: a twin lamp and the campus map
    const [x, z] = [-68, 43.9]; lamp(K, [x, 8.11, z], [1, 0], 3); lamp(K, [x, 8.11, z], [-1, 0], 3, false); block(box(x - .15, z - .15, x + .15, z + .15), 8, 9.5);
    K.beam([-68.4, 8.1, 46], [-68.4, 10.5, 46], .1, .1, BLACK); K.beam([-68.4, 9.75, 45.95], [-68.4, 9.75, 46.1], .8, 1.1, BLACK); K.beam([-68.4, 9.75, 45.9], [-68.4, 9.75, 46.15], .66, .94, '#7fa06a');
  }
  return finish();
}

// the walkway on fins from z0 to z1: a brick walk behind a parapet, beside the flat roof over the lower windows
function part(K, z0, z1, block) {
  const foot = 1, R = [[-75, z0], [-69.6, z0], [-69.6, z1], [-75, z1]];
  K.prism(R, foot, 7.4, DARK, BRICK); K.prism([[-72.1, z0], [-69.6, z0], [-69.6, z1], [-72.1, z1]], 7.4, 8.9, SMOOTH, SMOOTH, BOARD); K.prism([[-75.05, z0], [-74.65, z0], [-74.65, z1], [-75.05, z1]], 7.4, 8.5, SMOOTH, SMOOTH, BOARD);
  for (const [a, b, h] of [[R[1], R[2], 8.4], [R[3], R[0], 7.4]]) { const o = Kit.out(a, b), n = Math.max(2, Math.round((z1 - z0) / 1.55)); K.wall(a, b, foot, 5.2, STONE, RUBBLE, .05);
    for (let k = 0; k <= n; k++) { const x = a[0], z = Math.min(z1 - .16, Math.max(z0 + .16, z0 + (z1 - z0) * k / n)); K.prism([[x, z - .15], [x + o[0] * .75, z - .15], [x + o[0] * .75, z + .15], [x, z + .15]], foot, h, STONE, STONE, RUBBLE); } }
  block([[-75.05, z0], [-74.65, z0], [-74.65, z1], [-75.05, z1]], 3, 8.5); block([[-74.65, z0 + .2], [-72.1, z0 + .2], [-72.1, z1], [-74.65, z1]], 3, 7);
}

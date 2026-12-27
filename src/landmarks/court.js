// University Court, the plaza in front of Bata Library. The map outlines look like small buildings, but the LiDAR and
// an early photo show a raised concrete walkway on fins, running from the upper plaza to the library's north wing, and
// a wedge-shaped wall at the river end. This file also draws the walls, ledges and curbs around the wide steps. Lines and heights:
// raw 2025 LiDAR and the aerial view; materials, the sloping block, handrails and flagpoles: ClassFind's photos.
// The walkway stands on two rows of columns 3.4 m apart with open bays, and the west steps run down through it to the street;
// the landing north of it is a flat deck with an open space below (visitors' 360 photos of 2016 and 2018, Street View 2011). The
// 2025 scan shows that landing about 1 m lower and rough, as if under repair, so its height here follows the photos.
import { Kit, RUBBLE, BOARD, ringOut, offset } from './kit.js';
import { lamp } from './lamps.js';

const STONE = '#b1aea6', SMOOTH = '#c7c4bc', DARK = '#57524a', BRICK = '#c07a58', BLACK = '#2e3335';

export function buildCourt({ building, heightAt, material }) {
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
  if (building.id.endsWith('_2')) { building.rings = [box(-76, 77.2, -75, 77.6)]; building.base = 1; building.top = 8.9; return finish(); } // all drawn with _1
  building.rings = [box(-73, 59.7, -67.6, 64)]; building.base = 1; building.top = 11.4; building.clears = [[-88, 48, -64, 86, 40]];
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
  // the west side: a wall, then the landing's parapet beam as far as the great sloping block
  wall([[-64.75, 9.1, 42.35], [-66.4, 9.1, 50.5]], 1, .5);
  walkway();
  { // the block: flat at the plaza end, sloping down to the walkway, with a flared foot
    const [x0, x1, x2, z0, z1] = [-73, -69.2, -68.05, 59.7, 64], top = [[x0, 9.35], [x1, 11.4], [x2, 11.4]];
    for (const [z, s] of [[z0, -1], [z1, 1]]) for (let i = 0; i < 2; i++) K.quad([top[i][0], foot, z], [top[i + 1][0], foot, z], [top[i + 1][0], top[i + 1][1], z], [top[i][0], top[i][1], z], [0, 0, s], STONE, RUBBLE);
    for (let i = 0; i < 2; i++) K.quad([top[i][0], top[i][1], z0], [top[i + 1][0], top[i + 1][1], z0], [top[i + 1][0], top[i + 1][1], z1], [top[i][0], top[i][1], z1], [-.5, 1, 0], SMOOTH);
    for (const [x, y, s] of [[x0, 9.35, -1], [x2, 11.4, 1]]) K.quad([x, foot, z0], [x, foot, z1], [x, y, z1], [x, y, z0], [s, 0, 0], STONE, RUBBLE);
    const F = [[0, 6.5], [.12, 6], [.38, 5.65], [.9, 5.43]]; for (let i = 0; i < 3; i++) { const [a, ya] = F[i], [b, yb] = F[i + 1]; K.quad([x2 + a, ya, z0], [x2 + a, ya, z1], [x2 + b, yb, z1], [x2 + b, yb, z0], [1, 1, 0], STONE, RUBBLE); for (const [z, s] of [[z0, -1], [z1, 1]]) K.quad([x2, foot, z], [x2 + a, ya, z], [x2 + b, yb, z], [x2 + b, foot, z], [0, 0, s], STONE); }
    block(box(x0, z0, x2 + .5, z1), foot, 11.4); K.prism(box(-67, 58.7, -66.1, 59.6), 5.4, 6.3, SMOOTH); block(box(-67, 58.7, -66.1, 59.6), 5, 6.3);
  }
  // beside the landing and the walkway: the parapet that runs from the upper plaza to the library
  wall([[-81.35, 9.1, 48.1], [-75, 9.1, 49.75], [-74.85, 8.5, 50.5]], 1, .45);
  // --- the upper plaza's edge: concrete parapets, and a black picket fence with a bench along it
  wall([[-81.35, 9.1, 48.2], [-81.6, 9.1, 43.35], [-85, 9.1, 43.45]], 1, .45); wall([[-105.5, 9.1, 44.1], [-105.2, 9.1, 34.4]], 3, .45); wall([[-49.7, 9.1, 32.9], [-51.9, 9.1, 37], [-52.4, 9.1, 40.7]], 1, .45);
  { const a = [-85.1, 43.5], b = [-105.4, 44], n = 72, at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], Q = (t, y, d = 0) => { const p = at(t); return [p[0], y, p[1] - d]; };
    for (const y of [8.25, 9.2]) K.beam(Q(0, y), Q(1, y), .05, .06, BLACK); for (let i = 0; i <= n; i++) { const w = i % 12 ? .025 : .07; K.beam(Q(i / n, 8.1), Q(i / n, 9.22), w, w, BLACK); }
    block([[a[0], a[1] - .1], [a[0], a[1] + .1], [b[0], b[1] + .1], [b[0], b[1] - .1]], 5, 9.2);
    for (const d of [.55, .8]) K.beam(Q(.06, 8.55, d), Q(.94, 8.55, d), .2, .07, '#7b6f62'); for (let i = 0; i < 9; i++) K.beam(Q(.08 + i * .105, 8.1, .68), Q(.08 + i * .105, 8.52, .68), .3, .16, SMOOTH);
    block([[at(.06)[0], at(.06)[1] - .95], [at(.06)[0], at(.06)[1] - .4], [at(.94)[0], at(.94)[1] - .4], [at(.94)[0], at(.94)[1] - .95]], 6, 8.6);
    K.prism(box(-85.6, 42.3, -84.8, 43.1), 8.1, 9.1, SMOOTH); block(box(-85.6, 42.3, -84.8, 43.1), 6, 9.1); K.prism(box(-80.55, 43.95, -80.25, 44.25), 8.1, 10.7, '#e8c53a'); K.prism(box(-80.55, 43.95, -80.25, 44.25), 10.7, 10.9, '#3f6fb0'); block(box(-80.55, 43.95, -80.25, 44.25), 6, 10.8); // emergency phone
  }
  // --- the diagonal steps: the wall at their river end, with a bin, and the brick ramp behind it
  wall([[-46.95, 6.92, 70.4], [-46.7, 6.92, 78.7]], 2, .42); K.prism(box(-47.3, 69.5, -46.4, 70.35), 5.4, 6.3, SMOOTH); block(box(-47.3, 69.5, -46.4, 70.35), 5, 6.3);
  K.quad([-46.6, 5.44, 70.5], [-43.75, 5.44, 70.5], [-43.55, 6.36, 79], [-46.5, 6.36, 79], [0, 1, 0], BRICK); K.quad([-43.75, 5.44, 70.5], [-43.55, 6.36, 79], [-43.55, 2, 79], [-43.75, 2, 70.5], [1, 0, 0], SMOOTH);
  // --- the river side: a pale curb along the lawn, a parapet past the wedge
  const curb = line => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]]; K.beam([a[0], a[1] - .14, a[2]], [b[0], b[1] - .14, b[2]], .42, .5, SMOOTH, BOARD); } };
  curb([[-44.3, 5.42, 57], [-43.85, 5.42, 67.7]]); curb([[-43.7, 5.45, 70.7], [-43.45, 6.36, 79.2], [-41.6, 6.36, 84.7]]); // the gap: the path down to the river
  for (const [x, z] of [[-41.6, 66.6], [-39.2, 66.9]]) { const y = heightAt(x, z); for (const d of [-.5, .5]) K.beam([x + d, y - .3, z], [x + d, y + 1, z], .1, .1, '#5b3d2e'); K.beam([x, y + .98, z - .32], [x, y + 1.25, z + .32], 1.3, .08, '#5b3d2e'); block(box(x - .6, z - .2, x + .6, z + .2), y, y + 1.2); } // two sloping signs beside it
  for (const [z, w, h, y, c] of [[71.3, .8, .9, 6.2, '#8a8276'], [72.5, .5, .4, 6.35, '#6e4a35'], [73.4, .6, .45, 6.35, '#3c3f3e'], [74.7, .75, .7, 6.35, '#2f5a45']]) K.beam([-47.02, y - h / 2, z], [-47.02, y + h / 2, z], w, .08, c); // plaques (blank)
  wall([[-37.2, 7.5, 90.6], [-37.1, 7.5, 96.1], [-29, 7.5, 103.4], [-32.8, 7.5, 108]], 1, .35, SMOOTH, BOARD);
  // --- black handrails, each running from its first step to its last, with a bar half way down (photos)
  function rail(P, h = 1) {
    const up = (p, d) => [p[0], p[1] + d, p[2]]; P.forEach((p, i) => { K.beam(p, up(p, h), .07, .07, BLACK); const q = P[i + 1]; if (!q) return; for (const d of [h, h * .55]) K.beam(up(p, d), up(q, d), .06, .06, BLACK);
      const L = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(1, Math.ceil(L)), o = [-(q[2] - p[2]) / L * .06, (q[0] - p[0]) / L * .06], at = t => p.map((v, k) => v + (q[k] - v) * t);
      for (let j = 0; j < n; j++) { const a = at(j / n), b = at((j + 1) / n); block([[a[0] - o[0], a[2] - o[1]], [b[0] - o[0], b[2] - o[1]], [b[0] + o[0], b[2] + o[1]], [a[0] + o[0], a[2] + o[1]]], Math.min(a[1], b[1]) - 1, Math.max(a[1], b[1]) + h); } });
  }
  rail([[-60, 8.11, 43.1], [-60, 8.11, 43.75], [-60, 6.2, 49.4], [-60, 6.2, 51.6], [-60, 5.42, 53.4]]); rail([[-64.35, 8.11, 42.65], [-64.7, 6.2, 48.4], [-64.75, 6.2, 50.6], [-64.8, 5.42, 52.2]]); // the wide steps
  for (const x of [-52, -57]) { const t = (x + 63.4) / 16.8, z = 95.45 - 17.43 * t; rail([[x + .5, 6.36, z + .5], [x, 6.36, z - .02], [x - 1.45, 5.42, z - 1.5]]); } // the diagonal steps
  for (const z of [67.2, 70.6, 74, 77.4, 80.8]) { const u = (z - 64.4) / 27.8, t = -67.7 + 7.1 * u, f = -74 + 3.6 * u; rail([[t + .45, 5.42, z], [t, 5.42, z], [(t + f) / 2, 3.96, z], [f, 2.5, z]]); } // the west steps
  { // on the upper plaza: a twin lamp and the campus map
    const [x, z] = [-68, 43.9]; lamp(K, [x, 8.11, z], [1, 0], 3); lamp(K, [x, 8.11, z], [-1, 0], 3, false); block(box(x - .15, z - .15, x + .15, z + .15), 8, 9.5);
    K.beam([-68.4, 8.1, 46], [-68.4, 10.5, 46], .1, .1, BLACK); K.beam([-68.4, 9.75, 45.95], [-68.4, 9.75, 46.1], .8, 1.1, BLACK); K.beam([-68.4, 9.75, 45.9], [-68.4, 9.75, 46.15], .66, .94, '#7fa06a');
  }
  return finish();

  // the upper landing and the covered walkway: a deck on two rows of columns, open from the street to the plaza
  function walkway() {
    const D = 7.42, U = 7.12, H = 9.3, deck = [[-74.85, 50.3], [-65.6, 50.3], [-66.1, 54], [-66.7, 57], [-67.5, 59.7], [-73, 59.7], [-73, 64], [-69.3, 64], [-69.3, 81.4], [-74.85, 81.4]];
    K.prism(deck, U + .1, D, SMOOTH, '#cdc6b8', BOARD); K.quad([-75, 8.11, 46.9], [-66.6, 8.11, 48.3], [-65.6, D, 50.4], [-74.85, D, 50.4], [0, 1, 0], '#cdc6b8');
    K.quad([-75.2, 1, 50.42], [-66.2, 1, 50.42], [-66.2, 8, 50.42], [-75.2, 8, 50.42], [0, 0, 1], STONE, RUBBLE); block(box(-75.2, 48.6, -66, 50.4), 3, 7.2); // the back wall of the space below, with a door
    K.beam([-71.2, 5.42, 50.45], [-71.2, 7, 50.45], 1.1, .1, BLACK);
    const over = (line, w, y0, y1, kind = BOARD) => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]]; K.beam([a[0], (y0 + y1) / 2, a[1]], [b[0], (y0 + y1) / 2, b[1]], w, y1 - y0, SMOOTH, kind); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), o = [-(b[1] - a[1]) / L * w / 2, (b[0] - a[0]) / L * w / 2]; block([[a[0] - o[0], a[1] - o[1]], [b[0] - o[0], b[1] - o[1]], [b[0] + o[0], b[1] + o[1]], [a[0] + o[0], a[1] + o[1]]], H, y1); } };
    over([[-65.5, 50.4], [-66.1, 54], [-66.7, 57], [-67.6, 59.8]], .4, U, 8.5); // the beam you walk under from the plaza
    over([[-74.85, 50.3], [-74.85, 81.4]], .4, U, 8.5); over([[-69.4, 64], [-69.4, 79.4]], .35, U, 7.75);
    K.prism(box(-72.1, 64, -69.3, 79.4), 8.6, 8.9, SMOOTH, SMOOTH, BOARD); block(box(-72.1, 64, -69.3, 81.4), H, 8.9); // the thin slab over its east half
    for (const z of [53.6, 57, 60.4, 63.8, 67.2, 70.6, 74, 77.4]) { const q = box(-76, z - .2, -75, z + .2); K.prism(q, 1, 8.95, STONE, SMOOTH, RUBBLE); block(q, 1, 8.95); }
    for (const z of [67.2, 70.6, 74, 77.4, 80.8]) { const q = box(-70.3, z - .22, -69, z + .22); K.prism(q, 1, 8.6, STONE, SMOOTH, RUBBLE); block(q, 1, 8.6); }
    // west side: the wall under the open space with its railing, then a closed concrete room beside the block
    K.prism(box(-75.2, 50.4, -74.9, 57.4), 1, 5.42, SMOOTH, SMOOTH, BOARD); for (const y of [5.65, 5.9, 6.15, 6.42]) K.beam([-75.05, y, 50.4], [-75.05, y, 57.4], .05, .05, BLACK); for (const z of [50.5, 52.2, 53.9, 55.6, 57.3]) K.beam([-75.05, 5.42, z], [-75.05, 6.45, z], .06, .06, BLACK); block(box(-75.2, 50.4, -74.9, 57.4), 1, 6.5);
    const room = box(-75.2, 57.4, -73, 64); K.prism(room, 1, U + .1, SMOOTH, SMOOTH, BOARD); block(room, 1, 7.1); K.beam([-74.1, 2.5, 64.02], [-74.1, 4.75, 64.02], 1.1, .1, '#2f4a40'); K.beam([-74.1, 5, 64.02], [-74.1, 6.6, 64.02], 1.1, .08, '#3d4a4c');
    // the street side: a planter wall with a bench, a red mailbox and a bin
    K.prism(box(-77.6, 64.4, -76.1, 73.4), 1.4, 2.95, SMOOTH, SMOOTH, BOARD); block(box(-77.6, 64.4, -76.1, 73.4), 1, 2.95); K.prism(box(-77.35, 70, -76.3, 73.1), 2.95, 3.35, '#8e3b34', '#a8453a'); K.prism(box(-78.2, 69, -77.6, 73.4), 1.4, 2.35, SMOOTH, '#7b5a45'); block(box(-78.2, 69, -77.6, 73.4), 1, 2.35);
    K.prism(box(-78.2, 67.9, -77.7, 68.4), 1.5, 2.1, '#a83a30'); K.prism(box(-78.3, 67.8, -77.65, 68.5), 2.1, 3.1, '#b8392f'); K.prism(box(-78.4, 66.7, -77.7, 67.4), 1.5, 2.8, STONE, SMOOTH, RUBBLE); block(box(-78.4, 66.7, -77.6, 68.5), 1, 3);
    rail([[-76, 2.5, 64.6], [-76, 2.5, 66.9]]);
    // the brick ramp along the library's wall at the south end of the steps
    const R = [[-75.3, 2.5, 81.6], [-76.5, 2.5, 80.4], [-81.4, 1.9, 85.7], [-80.4, 1.9, 87]]; K.quad(...R, [0, 1, 0], BRICK); wall([[-76.4, 2.62, 80.45], [-80.9, 2, 85.35]], 1, .2, SMOOTH, BOARD); rail([[-76.4, 2.6, 80.5], [-78.6, 2.3, 82.9], [-80.9, 2, 85.35]], .95);
    // the campus store under the plaza: a glass front below a thin sloping roof
    K.wall([-76, 53.4], [-83.6, 53.4], 1.6, 6.1, SMOOTH, BOARD); K.glazing([-76.6, 53.4], [-83, 53.4], 1.85, 4.3, { glass: '#3d4a4c', frame: '#2c3330', bay: 1.6, push: .06 }); K.glazing([-76.6, 53.4], [-83, 53.4], 4.8, 5.4, { glass: '#3d4a4c', frame: '#2c3330', bay: 3.2, push: .06 });
    K.wall([-75.2, 50.3], [-75.2, 53.4], 1.6, 6.1, SMOOTH); block([[-83.6, 53.4], [-81, 49.6], [-75.2, 50], [-75.2, 53.4]], 1, 6.3);
    K.prism([[-85.6, 55.1], [-81, 49.6], [-75.2, 50.2], [-75.2, 55.1]], 6.1, 6.4, '#8b8378', '#dcd8cd'); wall([[-83.6, 3.9, 53.4], [-85.2, 3.1, 55.6], [-88.3, 2.6, 62.6]], 1, .4, SMOOTH, BOARD);
  }
}

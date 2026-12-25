// Alumni House (Ron Thom, 1967), built as the Master's Lodge of Champlain College: rubble-concrete slabs and chimneys with
// slate roofs folded between them, rising to a glass peak. Walls, roof planes and garden walls are traced from the 2025
// LiDAR points; glazing, rafters, timber and ivy follow photos from Trent. South side windows and garage door are guesses.
import { Kit, picnic, RUBBLE, BOARD, GLASS, PLAIN, PLANK } from './kit.js';
import { blocks } from './blocks.js';

const STONE = '#b5b0a4', COPING = '#7d6350', FLAT = '#8b7a6c', SLATE = '#77838f', EAVE = '#6b4133', WOOD = '#8a5240', BAND = '#70392f', FRAME = '#38302b', GLAZE = '#46585e', DOOR = '#5a3b28', LAWN = '#8fa23f', TEAK = '#a9683f';
const GREEN = ['#66803a', '#728a3d', '#5c7637', '#8a983f'], TURN = ['#6b7d3a', '#7f863a', '#a3703a', '#74803a', '#5f7437'], RED = ['#b03c30', '#bd4a30', '#9c3530', '#c46236'];
const F = -.4, UP = [0, 1, 0];

export function buildAlumni({ THREE, building, material }) {
  const K = new Kit(); let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const box = (x0, z0, x1, z1, y0, y1, c, top = c, kind = PLAIN) => K.prism([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, c, top, kind);
  const poly = (pts, n, c, kind) => { for (let i = 1; i < pts.length - 1; i++) K.tri(pts[0], pts[i], pts[i + 1], n, c, kind); };
  const slate = (...pts) => poly(pts, UP, SLATE);
  // roof edge: fascia, soffit and the row of rafter ends below it. a-b is the outer edge, `d` the overhang
  const eave = (a, b, y, d = .75) => {
    const o = Kit.out(a, b), L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], P = (u, k, h) => [a[0] + t[0] * u - o[0] * k, h, a[1] + t[1] * u - o[2] * k];
    K.wall(a, b, y - .2, y + .03, EAVE); K.quad(P(0, 0, y - .2), P(L, 0, y - .2), P(L, d, y - .2), P(0, d, y - .2), [0, -1, 0], EAVE);
    for (let i = 0, n = Math.round(L / .7); i <= n; i++) { const u = .1 + (L - .2) * i / n; K.beam(P(u, d, y - .3), P(u, -.12, y - .32), .11, .2, EAVE); }
  };
  // ivy: a soft-edged mat with small pointed leaves over it, thinning out toward the ragged edge
  const ivy = (a, b, y0, y1, cols, ragged = 'low') => {
    const o = Kit.out(a, b), L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], dark = '#' + new THREE.Color(cols[0]).multiplyScalar(.72).getHexString();
    const P = (x, y, d) => [a[0] + t[0] * Math.min(L, Math.max(0, x)) + o[0] * d, Math.min(y1 + .04, y), a[1] + t[1] * Math.min(L, Math.max(0, x)) + o[2] * d], keep = f => rnd() < (ragged === 'low' ? .3 + f * 1.6 : 1.7 - f);
    for (let u = .3; u < L + .2; u += .6) for (let y = y0 + .3; y < y1 + .2; y += .6) if (keep((y - y0) / (y1 - y0))) { const x = u + (rnd() - .5) * .2, r = .42 + rnd() * .1, w = rnd(), c = P(x, y, .05), R = Array.from({ length: 7 }, (_, i) => P(x + Math.cos(w + i * .8976) * r, y + Math.sin(w + i * .8976) * r, .05)); R.forEach((p, i) => K.tri(c, p, R[(i + 1) % 7], o, dark)); }
    for (let u = .12; u < L; u += .25) for (let y = y0 + .12; y < y1; y += .25) if (keep((y - y0) / (y1 - y0))) { // each leaf a kite hanging point down
      const x = u + (rnd() - .5) * .16, v = y + (rnd() - .5) * .16, r = .15 + rnd() * .08, k = (rnd() - .5) * .2; K.quad(P(x, v + r * .7, .06), P(x - r, v + r * .15, .1), P(x + k, v - r * 1.3, .17), P(x + r, v + r * .15, .1), [o[0], .3, o[2]], cols[Math.floor(rnd() * cols.length)]);
    }
  };
  const glass = (a, b, y0, y1, bay, bars = [], push = .06) => K.glazing(a, b, y0, y1, { glass: GLAZE, frame: FRAME, bay, bars, push });

  // walls: every block reaches the ground, the tallest wins. Heights under a sloped roof stop just below its eaves
  const B = blocks([
    [-116.3, -141, -108.4, -134.2, 4.45], [-116.3, -134.2, -110.3, -131.6, 4.45], [-118.8, -133, -114.5, -130, 4.45], // office and garage
    [-118.1, -130.6, -113.1, -127.6, 7.95], [-111.2, -124.4, -107.9, -121.4, 7.05], [-102.7, -132.9, -99.4, -121.5, 8.3], [-96.6, -126.1, -91.1, -124.5, 10.2], // slabs and the chimney
    [-115.2, -131.6, -102.7, -126.5, 6.1], [-111.2, -126.9, -107.9, -124.4, 6.1], [-107.9, -126.9, -102.7, -124.9, 5.2], // two-storey wing and glazed hall
    [-99.4, -132.6, -92.7, -125, 4.55], [-99.6, -125.5, -88.9, -114.2, 6.1], [-88.9, -122, -87.8, -114.2, 7.7], // sitting room, main hall
  ]);
  for (const { a, b, top, bottom } of B.walls) { K.wall(a, b, bottom || F, top, STONE, RUBBLE); if (![6.1, 5.2, 4.55].includes(top)) K.wall(a, b, top - .14, top + .02, COPING, PLAIN, .05); }
  for (const [x0, z0, x1, z1, h] of B.roofs) if (![6.1, 5.2, 4.55].includes(h)) K.quad([x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1], UP, h === 7.7 ? STONE : FLAT);

  // slate roofs. Two-storey wing: a low gable, its south side running on down over the hall, and a fold up over the entrance
  slate([-115.2, 6.55, -132.3], [-102.7, 6.55, -132.3], [-102.7, 7.42, -129.6], [-115.2, 7.42, -129.6]);
  slate([-115.2, 7.42, -129.6], [-102.7, 7.42, -129.6], [-102.7, 6.22, -125.9], [-115.2, 6.22, -125.9]); slate([-107.9, 6.22, -125.9], [-102.7, 6.22, -125.9], [-102.7, 5.42, -124.2], [-107.9, 5.42, -124.2]);
  slate([-112.2, 6.15, -124.4], [-107.9, 7, -124.4], [-107.9, 7, -128.3], [-112.2, 6.17, -125.9]); K.wall([-107.9, -128.3], [-107.9, -124.4], 5.3, 7, STONE, RUBBLE);
  poly([[-115.2, 6, -132.3], [-115.2, 6.55, -132.3], [-115.2, 7.42, -129.6], [-115.2, 6.22, -125.9], [-115.2, 6, -125.9]], [-1, 0, 0], STONE, RUBBLE);
  eave([-115.2, -132.3], [-102.7, -132.3], 6.55); eave([-112.2, -125.9], [-115.2, -125.9], 6.22, .6); eave([-102.7, -124.2], [-107.9, -124.2], 5.42); eave([-112.2, -124.4], [-112.2, -125.9], 6.15, 1);
  // sitting room: a quarter pyramid leaning on the slab and the chimney
  slate([-91.9, 4.8, -133.4], [-99.4, 4.8, -133.4], [-99.4, 8.05, -125.2]); slate([-91.9, 4.8, -133.4], [-99.4, 8.05, -125.2], [-99.4, 8.05, -121.95], [-95.46, 6.33, -126.1], [-91.9, 4.8, -126.1]);
  eave([-99.4, -133.4], [-91.9, -133.4], 4.8); eave([-91.9, -133.4], [-91.9, -126.1], 4.8);
  // main hall: two big slopes climbing to the glass peak in the south-west corner
  slate([-88.3, 6.4, -126.1], [-95.46, 6.33, -126.1], [-99.6, 8.07, -121.95], [-99.6, 10.23, -116.8], [-96.4, 10.2, -116.8], [-88.3, 6.7, -125.2]);
  slate([-88.3, 6.7, -125.2], [-96.4, 10.2, -116.8], [-96.4, 10.2, -114.2], [-88.3, 6.7, -114.2]);
  slate([-96.9, 7.1, -124.5], [-93.9, 8.15, -124.5], [-94, 8.15, -121.8]); slate([-93.9, 8.15, -124.5], [-91, 7.1, -124.5], [-94, 8.15, -121.8]); // cricket behind the chimney
  eave([-91.1, -126.1], [-88.3, -126.1], 6.4, .6); eave([-88.3, -126.1], [-88.3, -122], 6.55, .6);
  const apex = [-99.6, 12.1, -114.2], c0 = [-99.6, 10.26, -116.8], c1 = [-96.4, 10.24, -116.8], c2 = [-96.4, 10.24, -114.2], mix = (p, q, f) => p.map((v, i) => v + (q[i] - v) * f), PEAK = '#a9c3ca';
  K.tri(c0, c1, apex, UP, PEAK, GLASS); K.tri(c1, c2, apex, UP, PEAK, GLASS);
  for (const [p, q] of [[c0, c1], [c1, c2], [c1, apex], ...[.33, .66].flatMap(f => [[mix(c0, c1, f), mix(c0, apex, f)], [mix(c2, c1, f), mix(c2, apex, f)]])]) K.beam(p, q, .09, .09, '#e4e2da');
  poly([[-99.6, 6, -114.2], [-88.3, 6, -114.2], [-88.3, 6.95, -114.2], [-96.4, 10.4, -114.2], [-99.6, 12.3, -114.2]], [0, 0, 1], STONE, RUBBLE); // gable walls
  poly([[-99.62, 6, -114.2], [-99.62, 12.3, -114.2], [-99.62, 10.45, -116.8], [-99.62, 8.3, -121.6], [-99.62, 6, -121.6]], [-1, 0, 0], STONE, RUBBLE);
  for (const [p, q] of [[[-88.3, 6.95, -114.2], [-96.4, 10.4, -114.2]], [[-96.4, 10.4, -114.2], [-99.6, 12.3, -114.2]], [[-99.6, 12.3, -114.2], [-99.6, 10.45, -116.8]], [[-99.6, 10.45, -116.8], [-99.6, 8.3, -121.6]]]) K.beam(p, q, .28, .12, COPING);

  // windows. Sitting room: glass between concrete piers, wrapping the corner, on a low base
  for (const [a, b] of [[[-99.4, -132.6], [-92.7, -132.6]], [[-92.7, -132.6], [-92.7, -126.1]]]) { glass(a, b, 1.95, 4.5, 1.15, [3.6]); }
  for (const [x, z] of [[-94.2, -132.65], [-97.7, -132.65], [-92.65, -131.1], [-92.65, -127.6]]) box(x - .24, z - .24, x + .24, z + .24, F, 4.6, STONE, STONE, RUBBLE);
  glass([-91.1, -125.5], [-88.9, -125.5], 1.6, 6.15, .75, [2.4, 3.2, 4, 4.8, 5.6]); glass([-88.9, -125.5], [-88.9, -122], 1.6, 6.15, .9, [2.4, 3.2, 4, 4.8, 5.6]); // tall gridded corner of the dining room
  // two-storey wing over the brick courtyard: doors, a red-brown timber band, bedroom windows
  { const a = [-110.3, -131.6], b = [-102.7, -131.6]; glass(a, b, 1.5, 3.65, 1.25); K.wall(a, b, 3.65, 4.75, BAND, PLANK, .12); glass(a, b, 4.75, 6.1, 1.9); for (const x of [-109.9, -106.5, -103.3]) box(x - .22, -132.1, x + .22, -131.6, F, 6.3, STONE, STONE, RUBBLE); }
  glass([-115.1, -131.6], [-110.4, -131.6], 4.9, 6.05, 1.5);
  glass([-102.75, -124.9], [-107.85, -124.9], 1.5, 5.15, 1.25, [4]); // banner hall, facing the inner courtyard
  K.wall([-99.4, -131.8], [-99.4, -131.4], 5.9, 8.1, FRAME, GLASS, .04); // slot in the big slab
  for (const x of [-93.6, -91.6]) K.wall([x + .2, -114.2], [x - .2, -114.2], 2.4, 5.6, GLAZE, GLASS, .05);
  K.wall([-95.4, -114.2], [-96.5, -114.2], 1.3, 3.5, DOOR, PLANK, .05); for (const z of [-134.9, -137.5]) K.wall([-116.3, z], [-116.3, z - 2.3], 1.2, 3.6, '#2f4a3a', PLANK, .05); // two dark green garage doors (Street View) K.wall([-116.3, -135], [-116.3, -139.8], 3.7, 4, STONE, BOARD, .07);
  // front door: under its own little slate roof, between two concrete posts, a carved panel and a window above
  slate([-111.2, 4.4, -123.3], [-111.2, 4.4, -126.4], [-112.5, 3.92, -126.4], [-112.5, 3.92, -123.3]); eave([-112.5, -123.3], [-112.5, -126.4], 3.92, 1.2); K.tri([-111.2, 4.4, -123.3], [-112.5, 3.92, -123.3], [-111.2, 3.75, -123.3], [0, 0, 1], EAVE);
  K.wall([-111.2, -124.4], [-111.2, -126.4], 4.4, 6, BAND, PLANK, .04); glass([-111.2, -124.5], [-111.2, -126.3], 4.95, 5.85, .9, [], .08);
  K.wall([-111.2, -123.9], [-111.2, -126.4], 1, 3.8, FRAME, PLAIN, .04); K.wall([-111.2, -124.6], [-111.2, -125.6], 1.3, 3.55, DOOR, PLANK, .09); K.panel([-111.2, -124.6], [-111.2, -125.6], [[.22, 1.75], [.78, 1.75], [.78, 3.3], [.22, 3.3]], '#8f6a42', BOARD, .06, .13);
  for (const z of [-124.25, -125.95]) box(-111.75, z - .18, -111.35, z + .18, F, 3.75, STONE, STONE, RUBBLE);
  box(-112.2, -123, -111.7, -122.5, 1, 2, '#e3dccb'); ivy([-111.9, -122.45], [-112, -123.05], 1.95, 2.5, ['#d8b13c', '#7a5a8c', '#74893a']); box(-112.15, -122.95, -111.75, -122.55, 2, 2.25, '#7f8c3a');

  // garden walls, stepped beds and the raised lawn
  const low = [[-110.3, -144.2, -101, -143.8, 2.75], [-101.4, -143.8, -101, -139.4, 2.75], [-110.3, -143.8, -109.9, -141, 2.75], [-101.9, -134.6, -89.7, -134.2, 3.05], [-90.1, -134.2, -89.7, -128.4, 3.05], [-108.7, -121.4, -108.2, -116.9, 3.9], [-108.2, -117.4, -99.6, -116.9, 3.8], [-97.9, -113.9, -97, -104.1, 4], [-109.3, -121.4, -108.7, -113, 2.75], [-110.1, -121.4, -109.3, -113, 2.25], [-110.9, -121.4, -110.1, -113, 1.8]];
  for (const [x0, z0, x1, z1, h] of low) box(x0, z0, x1, z1, F, h, STONE, '#cfc3a8', RUBBLE);
  box(-109.3, -116.9, -99.5, -107.3, F, 2.45, STONE, STONE, RUBBLE); K.quad([-109, 2.47, -116.9], [-99.8, 2.47, -116.9], [-99.8, 2.47, -107.6], [-109, 2.47, -107.6], UP, LAWN); K.quad([-101.5, 2.49, -116.9], [-99.8, 2.49, -116.9], [-99.8, 2.49, -107.4], [-101.5, 2.49, -107.4], UP, '#c07a58');
  for (let z = -137.7; z < -134.6; z += .16) box(-101.35, z, -101.25, z + .09, 1.5, 2.5, TEAK); for (const y of [2.5, 3.15]) K.beam([-101.3, y, -137.8], [-101.3, y, -134.6], .12, .09, TEAK); for (const z of [-137.8, -136.2, -134.7]) box(-101.4, z - .07, -101.2, z + .07, 1, 3.2, TEAK);
  // ivy, turning with the season
  ivy([-96.6, -126.1], [-91.1, -126.1], 5.2, 10.2, TURN, 'high'); ivy([-91.1, -126.1], [-91.1, -124.5], 6.6, 10.2, TURN, 'high'); ivy([-113.1, -127.6], [-118.1, -127.6], 1.2, 7.95, GREEN, 'high'); ivy([-118.1, -127.6], [-118.1, -130.6], 1.2, 7.95, GREEN);
  ivy([-112.2, -126.5], [-115.2, -126.5], 1.6, 6, GREEN, 'low'); ivy([-111.2, -121.4], [-111.2, -124.3], 4.7, 7.05, GREEN); ivy([-107.9, -121.4], [-111.2, -121.4], 3.9, 7.05, GREEN); ivy([-108.4, -141], [-108.4, -134.2], 1.6, 4.45, TURN, 'high');
  ivy([-110.3, -144.2], [-101, -144.2], 1.7, 2.85, RED); ivy([-101, -144.2], [-101, -139.4], 1.7, 2.85, RED); ivy([-101.4, -143.8], [-109.9, -143.8], 1.7, 2.8, RED);
  // courtyard tables and chairs, benches by the screen, picnic tables on the lawn
  const oct = (x, z, r) => Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * Math.PI / 4 + .39) * r, z + Math.sin(i * Math.PI / 4 + .39) * r]), solids = [];
  for (const [x, z] of [[-105.2, -138.2], [-104, -134.6]]) { K.prism(oct(x, z, .6), 2.1, 2.17, TEAK); box(x - .06, z - .06, x + .06, z + .06, 1.3, 2.1, FRAME); solids.push(oct(x, z, .55)); for (let i = 0; i < 4; i++) { const w = i * Math.PI / 2 + .5, p = [x + Math.cos(w) * 1.1, z + Math.sin(w) * 1.1], q = [x + Math.cos(w) * 1.36, z + Math.sin(w) * 1.36]; K.beam([x + Math.cos(w) * .85, 1.86, z + Math.sin(w) * .85], [q[0], 1.84, q[1]], .5, .07, TEAK); K.beam([q[0], 1.84, q[1]], [q[0] + Math.cos(w) * .12, 2.4, q[1] + Math.sin(w) * .12], .5, .06, TEAK); for (const e of [.88, 1.3]) K.beam([x + Math.cos(w) * e, 1.35, z + Math.sin(w) * e], [x + Math.cos(w) * e, 1.84, z + Math.sin(w) * e], .4, .05, TEAK); } }
  for (const z of [-137, -135.4]) { box(-102.1, z - .7, -101.6, z + .7, 1.82, 1.9, TEAK); box(-101.62, z - .7, -101.55, z + .7, 1.9, 2.4, TEAK); for (const e of [-.6, .6]) box(-102.05, z + e - .04, -101.6, z + e + .04, 1.3, 1.82, TEAK); }
  for (const [x, z, w] of [[-95.5, -140, -.15], [-89.2, -140.2, 0], [-84.9, -136, .35], [-85, -129.3, -.5]]) solids.push(picnic(K, x, 1.33, z, w));

  const rect = (x0, z0, x1, z1) => [[x0, z0], [x0, z1], [x1, z1], [x1, z0]];
  building.rings = B.rings; building.base = 1.2; building.top = 8; building.clears = [[-119, -141.5, -87.5, -121.3, 99], [-102.9, -121.3, -87.5, -113.8, 99], [-110.6, -144.6, -100.6, -141, 3], [-102, -135, -89.3, -128, 4], [-98.3, -114.2, -96.6, -104, 5]];
  const m = K.mesh(material); m.userData.solids = [{ rings: B.rings, base: 1.2, top: 8, id: building.id }, ...low.map(([a, b, c, d, h]) => ({ rings: [rect(a, b, c, d)], base: 1.2, top: h })), ...[[-109.3, -116.9, -109, -107.3], [-99.8, -116.9, -99.5, -107.3], [-109.3, -107.6, -101.7, -107.3]].map(r => ({ rings: [rect(...r)], base: 1.2, top: 2.45 })), { rings: [rect(-101.45, -137.8, -101.2, -134.6)], base: 1.2, top: 3.2 }, ...solids.map(r => ({ rings: [r], base: 1, top: 2.1 }))];
  return m;
}

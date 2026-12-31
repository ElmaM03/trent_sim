// Lady Eaton College (Alastair Grant with Ron Thom, 1968): two zigzag residence wings of board-marked concrete around
// a quad, a low glazed commons block with clerestory and skylights, covered concrete walkways, and the entrance bridge.
// Outlines: OpenStreetMap (commons, south wing) and the 2025 LiDAR points (north wing, walkways). Heights: LiDAR.
// Windows, the glass-and-fascia fronts, skylights and bridge parapets follow photos; window counts are approximate.
import { Kit, PLANK as BOARD, GLASS, PLAIN, ringOut } from './kit.js';

const WALL = '#cfc5b2', PALE = '#ddd5c5', COPING = '#eee9df', ROOF = '#8f8b83', GLAZE = '#465660', FRAME = '#35302b', WOOD = '#6f4a34', BRACKET = '#24453c', GLOBE = '#fbf3da', DEEP = '#a79d8b';
const V = (p, y) => [p[0], y, p[1]], along = (a, b, u) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) * u / L, a[1] + (b[1] - a[1]) * u / L]; }, len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// a three-storey zigzag wing: narrow windows stacked at the steps, blank board-marked panels between
function wing(K, ring, foot, floor, top, { skip = () => false, special = {}, edge = COPING, blank = () => false } = {}) {
  const r = ringOut(ring); K.cap(r, top, ROOF);
  r.forEach((a, i) => {
    const b = r[(i + 1) % r.length], L = len(a, b); if (skip(a, b)) return;
    K.wall(a, b, foot, top, WALL, BOARD); K.wall(a, b, top - .13, top + .04, edge, PLAIN, .06);
    for (const y of [floor + 2.55, floor + 5.15]) K.wall(a, b, y - .03, y + .03, DEEP, PLAIN, .02); // joints between the pours
    const mode = Object.entries(special).find(([k]) => { const [x, z] = k.split(',').map(Number); return Math.hypot((a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - z) < .7; })?.[1];
    if (mode === 'blank' || L < .95 || blank(a, b)) return;
    if (mode === 'slit') { const m = L / 2; K.wall(along(a, b, m - .3), along(a, b, m + .3), floor + 2.4, top - .2, GLAZE, GLASS, .04); K.wall(along(a, b, m - .3), along(a, b, m + .3), floor + 5, floor + 5.12, FRAME, PLAIN, .06); return; }
    const w = Math.min(1.05, L - .25), spots = L < 2.5 ? [(L - w) / 2] : L < 4.6 ? [.3] : [.3, L - w - .3];
    for (const u of spots) for (let f = 0; f < 3; f++) {
      const y = floor + .45 + f * 2.6, p = along(a, b, u), q = along(a, b, u + w); if (y + 1.8 > top - .1) continue;
      K.wall(p, q, y, y + 1.8, FRAME, PLAIN, .03); K.wall(along(a, b, u + .08), along(a, b, u + w - .08), y + .5, y + 1.72, GLAZE, GLASS, .05); K.wall(along(a, b, u + .08), along(a, b, u + w - .08), y + .08, y + .42, GLAZE, GLASS, .05);
    }
  });
  return r;
}
// a dark glass front between concrete piers, under a deep pale fascia
function front(K, a, b, g, top, foot, lip = 1) {
  const L = len(a, b); K.wall(a, b, foot, g + .12, WALL, BOARD); K.wall(a, b, top - lip, top, PALE, BOARD, .14); K.wall(a, b, top - .1, top + .04, COPING, PLAIN, .18);
  const p = Math.min(.45, L * .18); K.wall(a, b, g, top - lip, GLAZE, GLASS);
  for (const [u, e] of [[0, p], [L - p, L]]) K.wall(along(a, b, u), along(a, b, e), foot, top - lip, WALL, BOARD, .1);
  if (L > 1.4) K.glazing(along(a, b, p), along(a, b, L - p), g + .1, top - lip, { glass: GLAZE, frame: FRAME, bay: .95, push: .02, bars: [g + .75], w: .1 });
}
function solid(K, a, b, foot, top, band) { // blank board-marked wall, optionally with a strip window under the roof
  const L = len(a, b); K.wall(a, b, foot, top, WALL, BOARD); K.wall(a, b, top - .12, top + .04, COPING, PLAIN, .06);
  if (band && L > 3) K.glazing(along(a, b, .6), along(a, b, L - .6), band[0], band[1], { glass: GLAZE, frame: FRAME, bay: 1.5, push: .03 });
}
// a timber-framed glass door in the wall edge nearest to p, at floor level y
function doorAt(K, ring, p, y, w = 1.5, h = 2.15) {
  let best = null; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length], L = len(a, b); if (L < 1.3) return; const m = Math.min(w, L - .2) / 2, u = Math.min(L - m - .1, Math.max(m + .1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L)), q = along(a, b, u), d = len(p, q); if (!best || d < best.d) best = { d, a, b, u, m }; });
  const { a, b, u, m } = best, P = v => along(a, b, u + v), n = m > .8 ? 2 : 1; K.wall(P(-m), P(m), y - .4, y + h + .55, WOOD, PLAIN, .17);
  for (let i = 0; i < n; i++) { const p0 = -m + 2 * m * i / n + .1, p1 = -m + 2 * m * (i + 1) / n - .1; K.wall(P(p0), P(p1), y + .25, y + .95, GLAZE, GLASS, .19); K.wall(P(p0), P(p1), y + 1.08, y + h, GLAZE, GLASS, .19); K.wall(P(p0), P(p1), y + h + .1, y + h + .45, GLAZE, GLASS, .19); }
}
// a low concrete planter with shrubs
export function planter(K, ring, y0, top, shrubs) {
  const r = ringOut(ring); K.prism(r, y0, top, WALL, '#6b5a3f', BOARD); K.ledge([...r, r[0]], -.22, .03, top, top + .08, PALE);
  for (const [x, z, s, c] of shrubs) { const up = top + s * 1.1, q = Array.from({ length: 6 }, (_, i) => [x + Math.cos(i * 1.047) * s, z + Math.sin(i * 1.047) * s]); q.forEach((a, i) => { const b = q[(i + 1) % 6], n = [(a[0] + b[0]) / 2 - x, .5, (a[1] + b[1]) / 2 - z], A = [x + (a[0] - x) * .72, top, z + (a[1] - z) * .72], B = [x + (b[0] - x) * .72, top, z + (b[1] - z) * .72]; K.quad(A, B, V(b, top + s * .5), V(a, top + s * .5), n, c); K.tri(V(a, top + s * .5), V(b, top + s * .5), [x, up, z], [n[0], 1, n[2]], c); }); }
  return { rings: [r], base: y0 + .6, top: top + .1 };
}
const finish = (K, building, rings, top, material, extra = []) => { building.rings = rings; building.base = 4.6; building.top = top; const m = K.mesh(material); m.userData.solids = [{ rings, base: 4.6, top }, ...extra]; return m; };

const NORTH = [[-261, 13.3], [-260, 14.7], [-254.9, 13.2], [-252, 14], [-247.7, 10.8], [-246.5, 10.7], [-243.3, 7.2], [-241.7, 3.1], [-238.8, .7], [-237.2, -2], [-234.4, -4.7], [-232.5, -4.5], [-229.3, -7.8], [-229, -10.4], [-223.5, -15.5], [-223.7, -16.2], [-215.3, -22.8], [-214.7, -24.7], [-213.3, -26], [-213, -27.9], [-209.3, -30.8], [-208, -34.9], [-204, -38.5], [-202, -42.3], [-201.8, -43.7], [-202.3, -44.9], [-201.3, -46], [-201.2, -47.7], [-199, -49.8], [-198, -53.4], [-195.8, -55], [-196, -55.9], [-194, -57.3], [-192, -60.8], [-192.5, -62.1], [-191.3, -64], [-191.7, -65.1], [-190.5, -67.2], [-192.2, -69.1], [-192.3, -72.7], [-193, -75.2], [-194.2, -75.5], [-196.1, -72.8], [-198.7, -73.2], [-200.3, -70.8], [-204.5, -66.7], [-206.2, -63.2], [-206, -61.3], [-207, -60.5], [-206.8, -58.6], [-207.7, -57.2], [-207.5, -55.6], [-214.2, -48.5], [-214.5, -47.1], [-216.2, -44.7], [-215.8, -43.6], [-216.7, -42], [-216.5, -40.1], [-217.5, -39], [-217.3, -37.3], [-221.3, -34.3], [-222, -34.5], [-223.6, -32.8], [-224.7, -32.7], [-228, -29.2], [-228, -27.8], [-231, -23.7], [-231, -22.5], [-233.1, -20.5], [-236.2, -19], [-237.3, -17.8], [-238.7, -17.5], [-242, -14.2], [-243.8, -9.8], [-245.2, -8.5], [-245.3, -7], [-246.8, -5.5], [-250.7, -3.7], [-252.1, -2.3], [-252.7, -2.5], [-256.5, 1.3], [-256.3, 2.4], [-258, 4], [-258, 5.4], [-260.2, 8], [-258.8, 10.9]];

export function buildEatonNorth({ building, material }) {
  const K = new Kit(), r = wing(K, NORTH, 3.6, 5.1, 13.2);
  for (const [x, z] of [[-243.2, .6], [-224.3, -24.4], [-220, -29], [-196.8, -55.6], [-201.5, -45.6]]) K.prism([[x - .6, z - .6], [x + .6, z - .6], [x + .6, z + .6], [x - .6, z + .6]], 13.2, 14, WALL, PALE, BOARD); // roof vents
  for (const p of [[-252.6, 14.2], [-238.8, .6], [-225, -14.6], [-209.6, -32], [-199.8, -51.4]]) doorAt(K, r, p, 5.15); // one at the end of each covered walk
  return finish(K, building, [r], 13.2, material);
}

export function buildEatonSouth({ building, material }) {
  const K = new Kit(), p = building.rings[0].map(q => [...q]), up = [0, 1, 0], foot = 1;
  // south wing: the east end stands on the entrance plaza and is a little taller
  const tower = [...p.slice(40, 42), ...p.slice(90, 117)], rest = [...p.slice(116), ...p.slice(0, 41)], seam = (a, b) => len(a, b) > 7 && Math.abs(a[0] - b[0]) < 1.5;
  const west = wing(K, rest, 3.4, 4.7, 12.8, { skip: seam, edge: '#4a6d94', blank: (a, b) => (a[0] + b[0]) / 2 < -262 && (a[1] + b[1]) / 2 > 59 }), east = wing(K, tower, foot, 6.3, 14.1, { skip: seam, special: { '-169.75,33.1': 'slit', '-168.1,34.25': 'blank', '-168.85,37.3': 'blank', '-166.6,35.7': 'blank', '-166.4,34.75': 'blank' } });
  K.wall(p[116], p[40], 12.8, 14.14, WALL, BOARD); K.prism([[-195, 39.9], [-190.3, 39.9], [-190.3, 41.2], [-195, 41.2]], foot, 16, WALL, PALE, BOARD); // lift shaft

  // commons
  const c = p.slice(43, 90), G = 4.6, T = 8.3; K.cap(c, T, ROOF);
  c.forEach((a, k) => {
    const i = k + 43, b = c[(k + 1) % c.length], L = len(a, b);
    if (i === 89) K.wall(a, b, foot, T, WALL, BOARD);
    else if (i >= 50 && i <= 67) (L > .9 ? front(K, a, b, G, T, 3.4) : solid(K, a, b, 3.4, T)); // dark glass onto the quad
    else if (i >= 85 && i <= 87) front(K, a, b, 6.2, T + .5, foot, .7); // entrance on the plaza
    else solid(K, a, b, foot, i >= 81 && i <= 84 ? 9.2 : T, i === 79 || i === 77 ? [6.6, 7.7] : i === 81 ? [7, 8.3] : i === 73 ? [6.4, 7.6] : null);
  });
  for (let k = 7; k <= 24; k++) if (len(c[k], c[(k + 1) % c.length]) > .9 || len(c[k], c[k - 1]) > .9) { // fill the fascia's outer corners
    const a = c[k - 1], p0 = c[k], b = c[k + 1], n = Kit.out(a, p0), m = Kit.out(p0, b); if (n[0] * (b[0] - p0[0]) + n[2] * (b[1] - p0[1]) > 0) continue;
    const w = [p0, [p0[0] + n[0] * .14, p0[1] + n[2] * .14], [p0[0] + (n[0] + m[0]) * .12, p0[1] + (n[2] + m[2]) * .12], [p0[0] + m[0] * .14, p0[1] + m[2] * .14]]; K.prism(w, G - 1.2, T + .03, PALE, COPING, BOARD);
  }
  const box = (x0, z0, x1, z1, y0, y1, side = WALL, top = ROOF) => { K.prism([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, side, top, BOARD); K.ledge(ringOut([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]).concat([ringOut([[x0, z0], [x1, z0], [x1, z1], [x0, z1]])[0]]), -.2, .06, y1, y1 + .1, COPING); };
  box(-178, 8, -170, 16.4, 8.2, 9.2); K.prism([[-178, 16.4], [-173.3, 16.4], [-173.3, 21.1], [-177.8, 21.3], [-181.5, 24.8]], 8.2, 9.1, WALL, ROOF, BOARD);
  box(-183.9, -1.4, -178, 11.8, 8.2, 10.15); box(-192.4, 12.2, -187.2, 17, 8.2, 10.1); // raised clerestories over the dining hall and foyer
  K.prism([[-187.2, 12], [-183.9, 8.6], [-178, 11.8], [-178.3, 16.6], [-182.6, 21.4], [-187.2, 17.1]], 8.2, 10.6, WALL, ROOF, BOARD); box(-184, 12.2, -182.3, 13.9, 10, 13.1); // chimney
  for (const [low, a, b] of [[[-179.4, -6], [-183.9, -1.45], [-178.6, -1.45]], [[-188.2, 3], [-183.95, 7.8], [-183.95, 2.6]]]) { // triangular roof lights leaning on the clerestory
    const lo = V(low, 8.4), A = V(a, 10.1), B = V(b, 10.1); K.tri(lo, A, B, up, '#7f97a0', GLASS);
    for (const t of [0, .25, .5, .75, 1]) K.beam(lo.map((v, q) => v + .04 * (q === 1)), A.map((v, q) => v + (B[q] - v) * t + .04 * (q === 1)), .1, .1, COPING);
    for (const [q, e] of [[a, 1], [b, -1]]) K.tri(lo, V(q, 8.3), V(q, 10.1), [(q[1] - low[1]) * e, 0, -(q[0] - low[0]) * e], WALL, BOARD), K.tri(lo, V(q, 8.3), V(q, 10.1), [-(q[1] - low[1]) * e, 0, (q[0] - low[0]) * e], WALL, BOARD);
  }
  for (const [x, z] of [[-182, -13.2], [-195.3, 5.7]]) { // square curbs with a glass pyramid set diagonally
    box(x - 2.6, z - 2.6, x + 2.6, z + 2.6, 8.2, 8.7, PALE, PALE); const q = [[x, z - 2.2], [x + 2.2, z], [x, z + 2.2], [x - 2.2, z]];
    q.forEach((a, i) => { const b = q[(i + 1) % 4]; K.tri(V(a, 8.75), V(b, 8.75), [x, 9.7, z], [a[0] + b[0] - 2 * x, 2, a[1] + b[1] - 2 * z], '#7f97a0', GLASS); K.beam(V(a, 8.78), [x, 9.73, z], .1, .08, COPING); });
  }
  // glazed link to the south wing, then the timber canopies over the entrance and along the east terrace
  const link = [[-186.2, 26.6], [-183.1, 26.4], [-183, 30.1], [-186.1, 31.2]]; K.prism(link, foot, 9.1, WALL, ROOF, BOARD); K.glazing([-183.05, 26.6], [-183, 29.9], 6.4, 8.5, { glass: GLAZE, frame: FRAME, bay: 1.1, push: -.08 });
  const canopy = [[-182.6, 26.8], [-177.4, 21.6], [-173, 21.4], [-169.6, 21.2], [-171.6, 24.8], [-176.4, 28.4]]; K.prism(canopy, 8.45, 8.85, WOOD, WOOD);
  for (let i = 0; i < 9; i++) { const t = i / 8; K.beam([-182.4 + 9 * t, 8.4, 27 - 5.4 * t], [-177 + 6 * t, 8.4, 28.6 - 5.8 * t], .12, .2, WOOD); }
  const posts = [[-176.6, 28], [-172, 24.6], [-170.1, 21.6]]; for (const q of posts) K.beam(V(q, 6), V(q, 8.5), .3, .3, WALL, BOARD);
  for (let z = -33; z <= -6; z += 2.7) { K.beam([-171.8, 8.1, z], [-169.7, 8.1, z], .16, .28, WOOD); } K.beam([-169.8, 8.1, -33.4], [-169.8, 8.1, -5.6], .2, .34, WOOD); K.beam([-169.8, 4.6, -33.2], [-169.8, 8, -33.2], .25, .25, WALL, BOARD);
  // doors: the main entrance, the ends of the commons corridor, and one at each covered walk
  doorAt(K, c, [-179.1, 22.9], 6.29, 3.2, 2); doorAt(K, c, [-191, 25], 4.8); doorAt(K, c, [-187.2, -28], 5.05); doorAt(K, c, [-185, -46], 5); for (const p of [[-275.8, 56.4], [-257.7, 45], [-238, 33], [-214.4, 31.8]]) doorAt(K, west, p, 4.8);
  const beds = [planter(K, [[-174, 17], [-169.4, 16.6], [-169.2, 21], [-172.9, 21.1]], 5.6, 6.95, [[-172.4, 18.8, .9, '#7d3b45'], [-170.7, 19.4, .8, '#7d3b45'], [-171, 17.7, .5, '#6f7a45']]), planter(K, [[-181.8, 28.4], [-181.6, 26.8], [-179.8, 25], [-178.2, 26.4], [-179, 28.6]], 5.6, 6.95, [[-180.2, 27.2, .75, '#6f7a45'], [-179.4, 26.2, .5, '#a0563f']])];
  const RAIL = '#2e3335'; for (const x of [-167.8, -166.2]) { K.beam([x, 6.3, 11.3], [x, 7.2, 14.9], .06, .06, RAIL); for (const [z, y] of [[11.4, 5.37], [14.8, 6.29]]) K.beam([x, y, z], [x, y + .92, z], .05, .05, RAIL); } // handrails on the wide steps
  const box4 = ([x, z], r) => [[x - r, z - r], [x - r, z + r], [x + r, z + r], [x + r, z - r]];
  return finish(K, building, [ringOut(c), west, east, ringOut(link)], T, material, [{ rings: [west], base: 4.7, top: 12.8 }, { rings: [east], base: 6.3, top: 14 }, ...posts.map(q => ({ rings: [box4(q, .15)], base: 6.2, top: 8.4 })), ...beds]);
}

// The covered walkways: flat concrete roofs with a raised edge, on pairs of wall-like piers, linking every entrance
export function buildEatonWalks({ building, material }) {
  const K = new Kit(), solids = [];
  const run = (a, b, w, y, { piers = true, col = PALE, t = .45 } = {}) => {
    const L = len(a, b), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], s = [-d[1], d[0]], at = (u, o) => [a[0] + d[0] * u + s[0] * o, a[1] + d[1] * u + s[1] * o];
    K.prism([at(0, -w / 2), at(L, -w / 2), at(L, w / 2), at(0, w / 2)], y - t, y - .12, col, ROOF, BOARD);
    for (const o of [-1, 1]) K.beam(V(at(0, o * (w / 2 - .1)), y - .1), V(at(L, o * (w / 2 - .1)), y - .1), .2, .3, col, BOARD);
    if (!piers) return; const n = Math.max(1, Math.round(L / 5.5));
    for (let i = 0; i < n; i++) for (const o of [-1, 1]) { const u = L * (i + .5) / n, h = .7, q = [at(u - h, o * (w / 2 - .32)), at(u + h, o * (w / 2 - .32)), at(u + h, o * (w / 2 - .02)), at(u - h, o * (w / 2 - .02))]; K.prism(q, 3.6, y - t, WALL, WALL, BOARD); solids.push({ rings: [ringOut(q)], base: 4.6, top: y - t }); }
  };
  const chain = (p, w, y) => { for (let i = 0; i + 1 < p.length; i++) run(p[i], p[i + 1], w, y); };
  chain([[-279.3, 50.6], [-259.6, 38.2], [-241, 25.9], [-191.4, 25]], 2.7, 7.35); // along the south wing
  for (const [a, b, w] of [[[-279.2, 50.2], [-275.8, 56.4], 3.2], [[-261.6, 38.6], [-257.7, 45], 4], [[-240.4, 26], [-238, 33], 4], [[-214.4, 25], [-214.4, 31.8], 4], [[-193, 17.6], [-193, 31], 3.8]]) run(a, b, w, 7.3, { piers: false, col: WOOD, t: .35 });
  chain([[-248.2, 19.8], [-234.6, 5], [-220.6, -10.4], [-206, -27.6]], 2.7, 7.7); // along the north wing
  for (const [a, b, w] of [[[-247.6, 19], [-252.6, 14.2], 4.4], [[-234.6, 4.6], [-238.8, .6], 4], [[-220.8, -10.2], [-225, -14.6], 3.8], [[-205.8, -28], [-209.6, -32], 4]]) run(a, b, w, 7.65, { piers: false, col: WOOD, t: .35 });
  run([-201.6, -34.4], [-195.6, -48.4], 2.8, 7.7); run([-195, -48.6], [-199.8, -51.4], 3.6, 7.65, { piers: false, col: WOOD, t: .35 });
  run([-204.6, -27.8], [-186, -27.8], 4.4, 8.3); run([-188.4, -69.6], [-188.2, -30.2], 4.6, 7.8, { col: WOOD, t: .35 }); // link to the commons, and the timber-edged walk from the north
  building.rings = []; building.top = 7.8; building.base = 4.6;
  building.clears = [[-206, -31, -184, -24, 4.2], [-192, -71, -185, -28, 4.2], [-242, 23, -190, 29, 4], [-196, 15, -185, 24, 4]];
  const m = K.mesh(material); m.userData.solids = solids; return m;
}

// The footbridge from the road side to the college: slanted board-marked parapets standing on dark green brackets
export function buildEatonBridge({ building, heightAt, material }) {
  const { p, w } = building.deck, K = new Kit(), q = []; for (let i = 0; i < p.length; i += 3) q.push([p[i], p[i + 1], p[i + 2]]);
  const A = q[0], B = q.at(-1), L = Math.hypot(B[0] - A[0], B[2] - A[2]), d = [(B[0] - A[0]) / L, (B[2] - A[2]) / L], s = [-d[1], d[0]], hw = w / 2;
  const y = u => { const t = Math.min(q.length - 1.001, Math.max(0, u / L * (q.length - 1))), i = Math.floor(t); return q[i][1] + (q[i + 1][1] - q[i][1]) * (t - i); }, at = (u, o, h) => [A[0] + d[0] * u + s[0] * o, h, A[2] + d[1] * u + s[1] * o];
  K.beam(at(0, 0, y(0) - .45), at(L, 0, y(L) - .45), w + .5, .9, WALL, BOARD); // girder, then the pale walking surface
  const n = 10; for (let i = 0; i < n; i++) { const a = L * i / n, b = L * (i + 1) / n; K.quad(at(a, -hw - .25, y(a) + .01), at(b, -hw - .25, y(b) + .01), at(b, hw + .25, y(b) + .01), at(a, hw + .25, y(a) + .01), [0, 1, 0], COPING); }
  for (const o of [-1, 1]) {
    const P = (u, e, h) => at(u, o * (hw + e), y(u) + h), out = [s[0] * o, .3, s[1] * o], inn = out.map(v => -v), a = .5, b = L - .5; // parapet leans outward: thin at the foot, wide at the top
    K.quad(P(a, -.02, .3), P(b, -.02, .3), P(b, .4, 1.02), P(a, .4, 1.02), [-s[0] * o, .5, -s[1] * o], WALL, BOARD); K.quad(P(a, .4, 1.02), P(b, .4, 1.02), P(b, .72, .84), P(a, .72, .84), [s[0] * o * .5, 1, s[1] * o * .5], PALE);
    K.quad(P(a, .3, .12), P(b, .3, .12), P(b, .72, .84), P(a, .72, .84), out, WALL, BOARD); K.quad(P(a, -.02, .3), P(b, -.02, .3), P(b, .3, .12), P(a, .3, .12), [0, -1, 0], WALL);
    for (const [u, k] of [[a, -1], [b, 1]]) K.quad(P(u, -.02, .3), P(u, .4, 1.02), P(u, .72, .84), P(u, .3, .12), [d[0] * k, 0, d[1] * k], PALE);
    for (let i = 0; i <= 14; i++) { const u = a + .3 + (b - a - .6) * i / 14; K.beam(P(u, -.05, .02), P(u, .22, .34), .12, .16, BRACKET); }
    for (const u of [.1, L - .1]) K.beam(at(u, o * (hw + .5), y(u) - .9), at(u, o * (hw + .5), y(u) + 1.05), .45, .6, WALL, BOARD);
  }
  const piers = [{ rings: [ringOut([[-1, -hw - .4], [2.2, -hw - .4], [2.2, hw + .4], [-1, hw + .4]].map(([u, o]) => { const p = at(u, o, 0); return [p[0], p[2]]; }))], base: 2, top: y(0) - .9 }]; for (const u of [L * .1, L * .7]) { const g = heightAt(at(u, 0, 0)[0], at(u, 0, 0)[2]); if (g < y(u) - 2.4) { K.beam(at(u, 0, g - .5), at(u, 0, y(u) - .8), 1.1, 2.6, WALL, BOARD); piers.push({ rings: [ringOut([[-1.35, -1.35], [1.35, -1.35], [1.35, 1.35], [-1.35, 1.35]].map(([e, o]) => { const p = at(u + e * .5, o, 0); return [p[0], p[2]]; }))], base: g - .5, top: y(u) - .9 }); } }
  for (const [u, o] of [[2.5, -1], [L - 3, -1]]) { // green lamps curling over the walk, white globes
    const x = hw + .95, b0 = y(u), arc = Array.from({ length: 9 }, (_, k) => { const t = Math.PI * k / 8; return at(u, o * (x - .55 + .55 * Math.cos(t)), b0 + 3.3 + .55 * Math.sin(t)); });
    K.beam(at(u, o * x, b0 - .6), at(u, o * x, b0 + 3.3), .12, .12, BRACKET); for (let k = 0; k < 8; k++) K.beam(arc[k], arc[k + 1], .09, .09, BRACKET);
    const c = at(u, o * (x - 1.1), b0 + 3), S = (i, j) => { const t = i / 8 * 6.2832, v = j / 5 * Math.PI; return [c[0] + .25 * Math.sin(v) * Math.cos(t), c[1] + .25 * Math.cos(v), c[2] + .25 * Math.sin(v) * Math.sin(t)]; };
    for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) { const m = S(i + .5, j + .5); K.quad(S(i, j), S(i + 1, j), S(i + 1, j + 1), S(i, j + 1), m.map((v, k) => v - c[k]), GLOBE, PLAIN); }
  }
  const m = K.mesh(material); m.userData.solids = piers; return m;
}

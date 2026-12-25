// DNA Building (Shore Tilbe Irwin, 2006), the Life & Health Sciences Building joined to its north end (2010) and the
// research greenhouse at its south end. Pale metal panels over a dark block base, long bands of windows, a frosted
// glass entrance hall, and roofs full of plant. Plan: OpenStreetMap; heights and roof plant: 2025 LiDAR and the aerial
// view. Walls, windows, entrances and greenhouse follow photos of the west and south sides; the east and north sides
// repeat them and are a guess.
import { Kit, PLAIN, GLASS, BOARD, RIB, ringOut } from './kit.js';

const PANEL = '#b4b9c6', SEAM = '#8f94a1', CAP = '#d5d8de', BLOCK = '#a8a59d', ROOF = '#c6c8c8', GLAZE = '#48626a', FROST = '#cbdad8', FRAME = '#dde0e2', UNIT = '#d9d0bc', DUCT = '#c3c8cc', DARK = '#3d4044', STEEL = '#8794a0';
const FOOT = 14.6, ONE = 21.15, TWO = 25.65, LOW = [17.05, 18.9], HIGH = [21.45, 23.25];
const V = (p, y) => [p[0], y, p[1]], len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), along = (a, b, u) => { const L = len(a, b); return [a[0] + (b[0] - a[0]) * u / L, a[1] + (b[1] - a[1]) * u / L]; };

function facade(K, a, b, { top = TWO, lo = FOOT, rows = lo > 16 ? [HIGH] : top > 22 ? [LOW, HIGH] : [LOW], doors = [] } = {}) {
  const L = len(a, b); K.wall(a, b, lo, top, PANEL, PLAIN); K.wall(a, b, top - .1, top + .06, CAP, PLAIN, .07);
  if (lo < 16) { K.wall(along(a, b, -.06), along(a, b, L + .06), lo, LOW[0], BLOCK, PLAIN, .06); for (const y of [16.25, 16.65]) K.wall(a, b, y - .015, y + .015, '#8b8880', PLAIN, .07); }
  for (const y of [19.95, 20.75, 24.05, 24.85]) if (y > lo + .2 && y < top - .35) K.wall(a, b, y - .02, y + .02, SEAM, PLAIN, .02);
  const n = Math.round(L / 6.2); for (let i = 1; i < n; i++) K.wall(along(a, b, L * i / n - .025), along(a, b, L * i / n + .025), Math.max(lo, LOW[0]), top - .1, SEAM, PLAIN, .02);
  if (L > 3) for (const [y0, y1] of rows) { // one long band, frosted where it meets the corners
    const m = .3, e = Math.min(1.1, L * .12), s = (y1 - y0) / 3; K.glazing(along(a, b, m), along(a, b, L - m), y0, y1, { glass: GLAZE, frame: FRAME, bay: 1.55, bars: [y0 + s, y0 + 2 * s], push: .04, w: .08 });
    for (const [u, w] of [[m, m + e], [L - m - e, L - m]]) K.wall(along(a, b, u), along(a, b, w), y0 + .06, y1 - .06, FROST, GLASS, .12);
  }
  for (const [u, w] of doors) { const p = along(a, b, u), q = along(a, b, u + w); K.wall(p, q, 15.6, 18.25, FRAME, PLAIN, .13); K.glazing(along(a, b, u + .1), along(a, b, u + w - .1), 16, 18.15, { glass: DARK, frame: FRAME, bay: 1, push: .15, w: .1 }); }
}
// roof plant. `t` is the unit direction the long side follows, c the centre
const plant = (K, c, l, w, y0, y1, t, col = UNIT, kind = RIB, top = '#ebe6da') => { const n = [-t[1], t[0]], q = (u, v) => [c[0] + t[0] * u + n[0] * v, c[1] + t[1] * u + n[1] * v]; K.prism([q(-l / 2, -w / 2), q(l / 2, -w / 2), q(l / 2, w / 2), q(-l / 2, w / 2)], y0, y1, col, top, kind); };
const duct = (K, y, pts) => pts.slice(1).forEach((q, i) => K.beam(V(pts[i], y), V(q, y), 1, .8, DUCT));
const round = (c, r, n = 10) => Array.from({ length: n }, (_, i) => [c[0] + Math.cos(i / n * 6.2832) * r, c[1] + Math.sin(i / n * 6.2832) * r]);
function fan(K, c, y, h) { K.prism(round(c, .42), y, y + h, CAP); K.prism(round(c, .8), y + h * .55, y + h * .95, CAP); K.prism(round(c, .75), y, y + .5, STEEL); }
function screen(K, ring, y0, y1) { const r = ringOut(ring); r.forEach((a, i) => { const b = r[(i + 1) % r.length]; K.wall(a, b, y0, y1, CAP, BOARD); K.wall(b, a, y0, y1, SEAM, BOARD); K.beam(V(a, y1), V(b, y1), .12, .12, CAP); }); }

export function buildDNA({ building, heightAt, material }) {
  const K = new Kit(), p = building.rings[0].map(q => [q[0] - .4, q[1]]), solids = [];
  const Q = along(p[6], p[7], 47.4), U = [[378.4, -65.3], p[3], p[4], p[5], p[6], Q, [386, -17], [386.7, -7.7], p[12], p[13], [380.9, -26.4]];
  K.cap([...p], ONE - .45, ROOF); K.cap(U, TWO - .4, ROOF);
  const S = (a, b, o) => facade(K, a, b, o), one = { top: ONE }, up = { lo: ONE - .5 };
  S(p[0], p[1], one); S(p[1], p[2], one); S(p[2], p[3], one); S(p[3], p[4]); S(p[4], p[5]); S(p[5], p[6]); S(p[6], Q, { doors: [[20, 2.2]] });
  S(Q, p[7], { ...one, doors: [[30, 2.2]] }); S(p[7], p[8], { ...one, rows: [], doors: [[3, 3.4]] }); S(p[8], p[9], { ...one, rows: [] });
  S(p[9], p[10], { ...one, rows: [] }); S(p[10], p[11], one); S(p[11], p[12], { ...one, rows: [] }); S(p[13], p[14], { ...one, rows: [] }); S(p[14], p[15], one);
  // the south wall is blank but for a corner window; so are the walls that frame the entrance court
  const corner = (a, b, u, w) => K.glazing(along(a, b, u), along(a, b, u + w), ...LOW, { glass: FROST, frame: FRAME, bay: 1.3, bars: [17.65, 18.3], push: .08 });
  corner(p[9], p[10], len(p[9], p[10]) - 4.6, 4.3); corner(p[11], p[12], .3, 5); corner(p[13], p[14], len(p[13], p[14]) - 3.4, 3.1);
  S(p[12], p[13], { doors: [[6, 1.1], [14.6, 2.3]] }); { const a = p[12], b = p[13], L = len(a, b); K.glazing(along(a, b, .3), along(a, b, L - .3), 16.1, 17.05, { glass: GLAZE, frame: FRAME, bay: 1.55, push: .1 }); }
  for (const [i, j] of [[0, 1], [5, 6], [6, 7], [7, 8], [9, 10], [10, 0]]) S(U[i], U[j], up); // walls standing on the lower roof
  // roof plant
  const t = [.073, .997], e = [.997, -.073], r1 = ONE - .45, r2 = TWO - .4;
  for (const [x, z, l] of [[377.6, 9.5, 16], [389.4, 6.5, 16], [382.6, 26.5, 16.5]]) plant(K, [x, z], l, 3.1, r1, 23.6, t); plant(K, [392.4, 29], 9.5, 3, r1, 23, e);
  plant(K, [389.8, -57.4], 14, 2.8, r2, 28.3, e); plant(K, [387, -29], 15.6, 2.9, r2, 28.2, t); plant(K, [393.6, -44.6], 4.4, 2.2, r2, 27.6, e); plant(K, [398, -37.9], 4.8, 2.2, r2, 27.6, e); plant(K, [385.4, -41.6], 5, 2.2, r2, 27.5, t);
  duct(K, r2 + .9, [[387.8, -55.4], [388, -52.6], [398.8, -53.4], [398.6, -57]]); duct(K, r2 + .9, [[393, -43], [393.6, -34.5]]); duct(K, r2 + .9, [[388, -43.4], [390, -41], [390.8, -34.6]]); duct(K, r1 + .7, [[391, 3.6], [397, 3.2]]); duct(K, r1 + .7, [[379.4, 7.4], [382.2, 7.2]]); duct(K, r1 + .7, [[384.6, -6.5], [383.4, -1.6]]);
  for (const [x, z] of [[382.4, -67.1], [383.6, -67.2]]) K.prism(round([x, z], .26, 8), r1, 31.5, CAP); // twin exhausts in a steel lattice
  for (const [x, z] of [[381.7, -67.9], [384.3, -68], [384.4, -66.3], [381.8, -66.2]]) K.beam([x, r1, z], [x, 28.8, z], .16, .16, STEEL);
  for (let y = 22; y < 28.6; y += 1.35) for (const [a, b] of [[[381.7, -67.9], [384.3, -68]], [[381.8, -66.2], [384.4, -66.3]], [[381.7, -67.9], [381.8, -66.2]], [[384.3, -68], [384.4, -66.3]]]) { K.beam(V(a, y), V(b, y), .1, .1, STEEL); K.beam(V(a, y), V(b, y + 1.3), .08, .08, STEEL); }
  // bicycle racks on the entrance court
  for (const [x0, z0] of [[374.6, -23.4], [375.2, -13.6]]) for (let i = 0; i < 6; i++) { const x = x0 - .1 * i * .07, z = z0 + i * .75, g = heightAt(x, z); K.beam([x - .7, g, z], [x - .7, g + .85, z], .07, .07, STEEL); K.beam([x, g, z], [x, g + .85, z], .07, .07, STEEL); K.beam([x - .7, g + .85, z], [x, g + .85, z], .07, .07, STEEL); }
  building.base = FOOT; building.top = ONE; building.clears = [[366, -72, 404, 40, 40]];
  solids.push({ rings: [ringOut(U)], base: FOOT, top: TWO }); const m = K.mesh(material); m.userData.solids = solids; return m;
}

export function buildHealth({ building, heightAt, material }) {
  const K = new Kit(), p = building.rings[0].map(q => [q[0] - .3, q[1]]), n0 = along(p[9], p[10], .1), n1 = along(p[11], p[12], 4.6), up = [0, 1, 0];
  const main = [...p.slice(0, 10), n1, p[12], p[13]]; K.cap(main, TWO - .4, ROOF);
  const S = (i, j, o) => facade(K, p[i], p[j], o);
  S(0, 1); S(1, 2); S(2, 3, { rows: [HIGH] }); S(4, 5, { doors: [[4.6, 1.3]] }); S(5, 6); S(6, 7); S(7, 8); S(8, 9); facade(K, n0, n1, { rows: [HIGH] }); facade(K, n1, p[12]); S(12, 13); S(13, 0, { doors: [[34, 2.4], [78, 2.4]] });
  { const a = p[2], b = p[3]; K.glazing(along(a, b, .3), along(a, b, 6), ...LOW, { glass: FROST, frame: FRAME, bay: 1.4, bars: [17.65, 18.3], push: .06 }); }
  // loading bay at the north end
  const bay = [n0, p[10], p[11], n1]; K.cap(bay, 19.1, DARK); for (const [a, b] of [[n0, p[10]], [p[10], p[11]], [p[11], n1]]) { K.wall(a, b, FOOT, 19.1, BLOCK, PLAIN); K.wall(a, b, 18.5, 19.15, PANEL, PLAIN, .06); }
  // the entrance hall between the two halves: clear and frosted glass in tall bays
  const a = p[3], b = p[4], L = len(a, b), k = 6; K.wall(a, b, FOOT, TWO, FROST, GLASS); K.wall(a, b, FOOT, 16.15, BLOCK, PLAIN, .04); K.wall(a, b, TWO - .15, TWO + .06, CAP, PLAIN, .1);
  for (const [y0, y1] of [[16.15, 19.7], [21.4, 23.15]]) K.wall(a, b, y0, y1, GLAZE, GLASS, .03);
  for (let i = 0; i <= k; i++) { const u = Math.min(L - .1, Math.max(.1, L * i / k)), w = i === 3 ? .16 : .06; K.wall(along(a, b, u - Math.min(w, u)), along(a, b, Math.min(L, u + w)), 16.1, TWO - .1, FRAME, PLAIN, .08); }
  for (const y of [16.2, 17.2, 18.35, 19.7, 21.4, 23.15]) K.wall(a, b, y - .05, y + .05, FRAME, PLAIN, .09);
  K.wall(along(a, b, L / 6 * 4 + .1), along(a, b, L / 6 * 5 - .1), 16.2, 19.7, FROST, GLASS, .05);
  for (const u of [.6, 4]) { K.wall(along(a, b, u), along(a, b, u + 2.1), 15.7, 18.4, FRAME, PLAIN, .12); K.glazing(along(a, b, u + .1), along(a, b, u + 2), 16.05, 18.3, { glass: DARK, frame: FRAME, bay: 1, push: .14, w: .12 }); }
  // louvred screens round the plant, air handlers, ducts, fans and stair heads
  const r = TWO - .4, t = [.21, .978], e = [.978, -.21];
  screen(K, [[343.2, -184.6], [357.8, -187.4], [360.3, -177], [377, -177.6], [384, -146], [352, -139.6]], r, 27.15); screen(K, [[359.4, -110.9], [370.7, -113.4], [368.8, -123.4], [385.5, -126.4], [393.8, -85.6], [365.2, -84]], r, 27.1);
  for (const [x, z, l] of [[350.3, -161.6, 14], [357.8, -155.9, 14], [363.3, -154.9, 14], [370.3, -155.6, 14], [375.6, -156.6, 14], [366, -99.9, 12], [373.9, -108, 12], [382.8, -110.6, 15], [386.5, -91.6, 13]]) { plant(K, [x, z], l, 2.7, r, 28.2, t); plant(K, [x - t[0] * l * .36, z - t[1] * l * .36], l * .22, 2.3, 28.2, 28.45, t, DARK, PLAIN, DARK); }
  const D = r + 1.1; duct(K, D, [[347.4, -169], [345.4, -183], [355.6, -184.6], [357.6, -176]]); duct(K, D, [[351.8, -154], [353.6, -142.6], [351.4, -142.4]]); duct(K, D, [[365, -160], [364.6, -168], [373, -169.6], [374, -164]]); duct(K, D, [[378.6, -154], [380.6, -147.6], [368.6, -146.4], [367, -152]]); duct(K, D, [[361.6, -103], [360.8, -109], [370.6, -109.6]]); duct(K, D, [[374.8, -101], [375.8, -97], [372, -95.6], [371.4, -92.4], [363.4, -92.4]]); duct(K, D, [[380.4, -119.8], [384.4, -121.6], [389.8, -95]]);
  plant(K, [360, -175.2], 6.4, 3, r, 28, e, CAP, PLAIN, CAP); for (const [x, z] of [[358.6, -173.6], [360.6, -173.9], [362.6, -174.2]]) fan(K, [x, z], 27.4, 3.2); plant(K, [379, -92], 5.6, 4, r, 28, e, CAP, PLAIN, CAP); for (const [x, z] of [[377.4, -95.4], [379.8, -95.8]]) fan(K, [x, z], 27.4, 3.8);
  for (const [x, z, l] of [[382.4, -81.9, 7], [359.6, -187.4, 5.8]]) { plant(K, [x, z], l, 3.2, r, 28.65, t, PANEL, PLAIN, ROOF); const c = [x + t[0] * (l / 2 + .03), z + t[1] * (l / 2 + .03)], h = w => [c[0] + e[0] * w, c[1] + e[1] * w]; K.wall(h(1.3), h(-1.3), r + .4, 28.3, GLAZE, GLASS, .04); K.wall(h(1.3), h(-1.3), 27.6, 28.3, FROST, GLASS, .06); }
  // benches by the doors
  for (const [x, z] of [[358.4, -127.2], [357.4, -131.6]]) { const g = heightAt(x, z); K.beam([x, g + .45, z - .8], [x, g + .45, z + .8], .5, .08, '#2f4b40'); K.beam([x + .25, g + .75, z - .8], [x + .25, g + .75, z + .8], .06, .4, '#2f4b40'); for (const d of [-.7, .7]) K.beam([x, g, z + d], [x, g + .43, z + d], .4, .06, DARK); }
  building.base = FOOT; building.top = TWO; building.clears = [[352, -120, 392, -84, 40], [342, -184, 378, -142, 40], [362, -140, 384, -120, 40]]; return K.mesh(material);
}

export function buildGreenhouse({ building, material }) {
  const K = new Kit(), up = [0, 1, 0], o = [387.6, 43.2], s = [.055, .9985], e = [.9985, -.055], P = (u, v, y) => [o[0] + e[0] * u + s[0] * v, y, o[1] + e[1] * u + s[1] * v], g = (u, v) => { const q = P(u, v, 0); return [q[0], q[2]]; };
  const WID = 6.6, prof = [[0, 18.6], [0, 19.9], [4.9, 22.35], [8.6, 20.35], [8.6, 17.1]], PALE = '#e3e6e6', CLEAR = '#a9c7c6';
  K.prism([g(-.12, -.1), g(WID + .12, -.1), g(WID + .12, 8.75), g(-.12, 8.75)], FOOT, 17.1, PALE, PALE, RIB); K.prism([g(-.3, -3.9), g(6, -3.9), g(6, 0), g(-.3, 0)], FOOT, 19.4, PANEL, CAP); // the lobby back to the building
  for (const [u, n] of [[0, -1], [WID, 1]]) { // gable sides, looking along the building
    const f = [[0, 17.1], [8.6, 17.1], [8.6, 20.35], [4.9, 22.35], [0, 19.9]], d = [e[0] * n, 0, e[1] * n]; for (let i = 1; i < 4; i++) K.tri(P(u, ...f[0]), P(u, ...f[i]), P(u, ...f[i + 1]), d, CLEAR, GLASS);
    const y = v => v < 4.9 ? 19.9 + v * .5 : 22.35 - (v - 4.9) * .54; for (const v of [.05, 1.8, 3.3, 4.9, 6.7, 8.55]) K.beam(P(u, v, 17.1), P(u, v, y(v)), .1, .1, PALE); for (const h of [18.8, 20.3]) K.beam(P(u, h > 20 ? .8 : 0, h), P(u, 8.6, h), .09, .09, PALE);
    K.beam(P(u, 0, 19.9), P(u, 4.9, 22.35), .14, .16, PALE); K.beam(P(u, 4.9, 22.35), P(u, 8.6, 20.35), .14, .16, PALE);
  }
  K.quad(P(0, 0, 19.9), P(WID, 0, 19.9), P(WID, 4.9, 22.35), P(0, 4.9, 22.35), up, CLEAR, GLASS); K.quad(P(0, 4.9, 22.35), P(WID, 4.9, 22.35), P(WID, 8.6, 20.35), P(0, 8.6, 20.35), up, CLEAR, GLASS); K.quad(P(0, 8.6, 17.1), P(WID, 8.6, 17.1), P(WID, 8.6, 20.35), P(0, 8.6, 20.35), [s[0], 0, s[1]], CLEAR, GLASS); K.quad(P(0, 0, 17.1), P(WID, 0, 17.1), P(WID, 0, 19.9), P(0, 0, 19.9), [-s[0], 0, -s[1]], CLEAR, GLASS);
  for (let i = 0; i <= 5; i++) { const u = WID * i / 5; K.beam(P(u, 0, 19.93), P(u, 4.9, 22.38), .09, .1, PALE); K.beam(P(u, 4.9, 22.38), P(u, 8.6, 20.38), .09, .1, PALE); K.beam(P(u, 8.6, 17.1), P(u, 8.6, 20.35), .1, .1, PALE); }
  for (const [v, h] of [[2.45, 21.15], [4.9, 22.38], [6.75, 21.4], [8.6, 20.35], [8.6, 18.8]]) K.beam(P(0, v, h), P(WID, v, h), .1, .1, PALE);
  for (const u of [1.4, 5]) K.wall(g(u + .7, 8.78), g(u - .7, 8.78), 16.3, 16.9, SEAM, BOARD, .03); // vents
  building.rings = [ringOut([g(-.3, -3.9), g(6, -3.9), g(WID + .1, 8.75), g(-.1, 8.75)])]; building.base = FOOT; building.top = 21; building.clears = [[385, 40, 396, 53, 12]]; return K.mesh(material);
}

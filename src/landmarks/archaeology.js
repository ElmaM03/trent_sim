// Archaeological Research Centre, Gzowski Way: three green gabled metal roofs round a low flat-roofed middle. Every roof edge,
// ridge, slope and step is measured in the 2025 LiDAR points and the aerial view (u across the ridges, v away from the
// parking lot; the big east wing stands about 3 degrees off the rest). Google Street View (2011, looked at only) shows the
// gabled wings are old squared-log buildings with pale chinking, small windows and board gables, and the flat middle
// has weathered grey-green boards. Window positions on the sides away from the road are inferred. No sign is drawn.
import { Kit, picnic, GLASS, PLAIN, PLANK, RIB } from './kit.js';

const WALL = '#8d9080', LOG = '#85786a', LOG2 = '#786c60', CHINK = '#c9c1b0', WOOD = '#8e8271', FOOT = '#9b978d', ROOF = '#4f8566', EDGE = '#35624a', FLAT = '#5a5856', WHITE = '#ece8dc', GLAZE = '#46585e', DARK = '#33363a', ROCK = '#b1aa9b';
const frame = deg => { const t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return (u, v) => [288 + c * u + s * v, 291 - s * u + c * v]; };
const M = frame(5.1), T = frame(8), F = 6.85, LOW = 9.55, HIGH = 10.42;

export function buildArchaeology({ building, material, heightAt: G }) {
  const K = new Kit(), rect = (W, u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(p => W(...p));
  const N = (W, v, a, b) => [W(a, v), W(b, v)], S = (W, v, a, b) => [W(b, v), W(a, v)], E = (W, u, a, b) => [W(u, a), W(u, b)], X = (W, u, a, b) => [W(u, b), W(u, a)];
  const win = (f, y0, y1, bay = .9) => K.glazing(...f, y0, y1, { glass: GLAZE, frame: WHITE, bay, push: .06, w: .1 });
  const door = f => { const [a, b] = f, m = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; K.wall(a, b, F - .5, F + 2.2, WHITE, PLAIN, .05); K.wall(m(.07), m(.93), F - .5, F + 2.1, EDGE, PLAIN, .08); K.wall(m(.24), m(.76), F + .95, F + 1.95, GLAZE, GLASS, .1); };

  // squared logs with pale chinking between them, their ends crossing at the corners
  const logs = ([a, b], top) => {
    K.wall(a, b, 5.9, top, CHINK); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = Kit.out(a, b);
    for (let y = F + .15, i = 0; y < top - .1; y += .36, i++) { const h = Math.min(.29, top - y), c = i % 3 === 1 ? LOG2 : LOG; K.wall(a, b, y, y + h, c, PLAIN, .05);
      if (i % 2) for (const [p, m] of [[a, -1], [b, 1]]) K.beam([p[0] - n[0] * .1, y + h / 2, p[1] - n[2] * .1], [p[0] + d[0] * m * .22 - n[0] * .1, y + h / 2, p[1] + d[1] * m * .22 - n[2] * .1], .26, h, c); }
  };

  // a gabled wing: walls [u0, v0, u1, v1], ridge at `r`, roof from v `a` to `b`, eaves `w` metres either side
  const wing = (W, [u0, v0, u1, v1], r, ridge, w, eave, a, b) => {
    const k = (ridge - eave) / w, at = u => ridge - Math.abs(u - r) * k, P = (u, y, v) => { const p = W(u, v); return [p[0], y, p[1]]; }, ns = [[-(W(0, 1)[0] - W(0, 0)[0]), 0, -(W(0, 1)[1] - W(0, 0)[1])]];
    for (const f of [N(W, v0, u0, u1), E(W, u1, v0, v1), S(W, v1, u0, u1), X(W, u0, v0, v1)]) { logs(f, Math.min(at(u0), at(u1)) - .08); K.wall(...f, 5.9, F + .15, FOOT, PLAIN, .04); }
    K.panel(...N(W, v0, u0, u1), [[0, eave - .25], [u1 - u0, eave - .25], [u1 - u0, at(u1) - .1], [r - u0, ridge - .1], [0, at(u0) - .1]], WOOD, PLANK, .1, .05);
    K.panel(...S(W, v1, u0, u1), [[0, eave - .25], [u1 - u0, eave - .25], [u1 - u0, at(u0) - .1], [u1 - r, ridge - .1], [0, at(u1) - .1]], WOOD, PLANK, .1, .05);
    for (const s of [-1, 1]) { const e = r + s * w; K.quad(P(r, ridge, a), P(e, eave, a), P(e, eave, b), P(r, ridge, b), [0, 1, 0], ROOF, RIB); K.quad(P(r, ridge - .2, a), P(e, eave - .2, a), P(e, eave - .2, b), P(r, ridge - .2, b), [0, -1, 0], '#d8d2c2');
      K.wall(...(s < 0 ? X(W, e, a, b) : E(W, e, a, b)), eave - .22, eave + .01, EDGE); for (const [v, d] of [[a, 1], [b, -1]]) K.quad(P(r, ridge - .24, v), P(e, eave - .24, v), P(e, eave + .02, v), P(r, ridge + .02, v), ns[0].map(q => q * d), EDGE); }
    K.beam(P(r, ridge + .03, a), P(r, ridge + .03, b), .34, .07, '#6fa486');
    return at;
  };
  wing(M, [-11.6, -9.75, -5.2, -2.35], -8.4, 12.97, 3.62, 10.3, -10.15, -1.95);
  wing(M, [-9.15, 3.2, -5.45, 8.2], -7.35, 10.94, 2.15, 9.36, 2.88, 8.58);
  wing(T, [.4, 1.1, 8, 8.55], 4.22, 13.99, 4.28, 10.68, .72, 8.92);

  // the flat middle: a taller part to the north-east, a lower strip along the west and south, pale roof edges
  const flat = (r, y) => { K.prism(r, 5.9, y, WALL, FLAT, PLANK); r.forEach((p, i) => { const q = r[(i + 1) % r.length]; K.wall(p, q, y - .28, y + .08, WHITE, PLAIN, .08); K.wall(p, q, 5.9, F + .15, FOOT, PLAIN, .04); K.wall(q, p, y, y + .08, WHITE, PLAIN, .02); const i0 = [(r[0][0] + r[2][0]) / 2, (r[0][1] + r[2][1]) / 2], inn = o => [o[0] + (i0[0] - o[0]) * .03, o[1] + (i0[1] - o[1]) * .03], a = inn(p), b = inn(q); K.quad([p[0], y + .08, p[1]], [q[0], y + .08, q[1]], [b[0], y + .08, b[1]], [a[0], y + .08, a[1]], [0, 1, 0], WHITE); }); };
  flat(rect(M, -5.35, -8.15, -2.75, 1.2), LOW); flat([[-5.35, 1.15], [1.4, 1.15], [1.4, 7.2], [-5.08, 7.2], [-5.08, 2.86], [-5.35, 2.86]].map(p => M(...p)), LOW - .03); flat(rect(M, -2.8, -8.2, 7.85, 1.2), HIGH);

  // doors and windows (inferred): the way in is off the paved court between the two west wings
  door(X(M, -5.35, .1, 1.15)); win(X(M, -5.35, 1.4, 2.7), F + .3, F + 2.1); win(X(M, -5.35, -1.8, -.2), F + .9, F + 2.1); { const r = rect(M, -6.75, -1.95, -5.35, 2.9); K.prism(r, F + 2.42, F + 2.62, EDGE); for (const v of [-1.8, 2.75]) { const p = M(-6.6, v); K.beam([p[0], 6.4, p[1]], [p[0], F + 2.42, p[1]], .12, .12, WOOD); } }
  // small, low openings in the log wings; a few brown ones and an air conditioner in the board siding between them
  const low = (f) => win(f, F + 1, F + 1.9, .6), brown = f => K.glazing(...f, F + 1.25, F + 2.15, { glass: GLAZE, frame: '#5b4636', bay: .6, push: .06, w: .1 });
  for (const v of [-8.2, -4.6]) low(X(M, -11.6, v, v + .9)); low(N(M, -9.75, -8.9, -8)); win(N(M, -9.75, -8.8, -8), 10.7, 11.5, .5); win(S(M, -2.35, -8.8, -8), 10.7, 11.5, .5);
  low(X(M, -9.15, 5.2, 6.1)); low(S(M, 8.2, -7.8, -6.9));
  for (const u of [-.8, 4.6]) brown(N(M, -8.2, u, u + 1)); brown(E(M, 7.85, -5.6, -4.6)); brown(S(M, 7.2, -3.4, -2.4)); door(S(M, 7.2, -.9, .1));
  { const [a, b] = N(M, -8.2, 2.4, 3.1); K.wall(a, b, F + 1.5, F + 1.95, '#d9d8d0', PLAIN, .3); K.prism([a, b, M(3.1, -8.5), M(2.4, -8.5)], F + 1.5, F + 1.95, '#d9d8d0'); }
  low(S(T, 8.55, 2.2, 3.1)); low(S(T, 8.55, 5.4, 6.3)); for (const v of [2.6, 6]) low(E(T, 8, v, v + .9)); for (const f of [N(T, 1.1, 3.8, 4.65), S(T, 8.55, 3.8, 4.65)]) win(f, 11.4, 12.3, .5);
  for (const [u, v] of [[-.6, -4.6], [4.4, -5.6]]) K.prism(rect(M, u, v, u + .8, v + .8), HIGH, HIGH + .35, '#8d8f8e');

  // grounds: boulders, picnic table, timber kerb along the parking lot, path lamps
  const flats = [], rock = (x, z, a, b, h, w) => { const g = G(x, z), R = (k, s) => Array.from({ length: 8 }, (_, i) => { const t = i / 8 * 6.2832, q = 1 + .12 * Math.sin(i * 5.3 + x); return [x + (Math.cos(t) * a * Math.cos(w) - Math.sin(t) * b * Math.sin(w)) * k * q, z + (Math.cos(t) * a * Math.sin(w) + Math.sin(t) * b * Math.cos(w)) * k * q]; }), lo = R(1), hi = R(.6);
    lo.forEach((p, i) => { const j = (i + 1) % 8, q = lo[j]; K.quad([p[0], g - .2, p[1]], [q[0], g - .2, q[1]], [hi[j][0], g + h, hi[j][1]], [hi[i][0], g + h, hi[i][1]], [p[0] + q[0] - 2 * x, .3, p[1] + q[1] - 2 * z], i % 2 ? ROCK : '#a8a193'); K.tri([hi[i][0], g + h, hi[i][1]], [hi[j][0], g + h, hi[j][1]], [x, g + h * 1.12, z], [0, 1, 0], '#bcb5a6'); }); flats.push(lo); };
  rock(292.6, 307.3, .45, .75, .62, .1); rock(276.6, 319.7, .5, .45, .5, .4); flats.push(picnic(K, 274.2, G(274.2, 305.2), 305.2, 1.25));
  for (const [a, b] of [[[269.1, 277.5], [281, 272.7]], [[281.3, 272.6], [293, 268]], [[298, 266.6], [300.7, 265.6]]]) for (let i = 0, n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.6)); i < n; i++) { const m = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], p = m((i + .02) / n), q = m((i + .98) / n); K.beam([p[0], G(...p) + .1, p[1]], [q[0], G(...q) + .1, q[1]], .2, .24, '#b9ab90'); }
  for (const [p, q, h] of [[[265.2, 282.7], [268.2, 280.9], 3.1], [[304.3, 263.8], [306.9, 262.8], 3.4]]) { const g = G(...p); K.beam([p[0], g - .2, p[1]], [p[0], g + h - .5, p[1]], .13, .13, DARK); K.beam([p[0], g + h - .52, p[1]], [q[0], g + h, q[1]], .09, .09, DARK); K.beam([q[0] - .3, g + h - .04, q[1]], [q[0] + .3, g + h - .04, q[1]], .28, .12, DARK); flats.push([[-.1, -.1], [.1, -.1], [.1, .1], [-.1, .1]].map(d => [p[0] + d[0], p[1] + d[1]])); }

  const blocks = [rect(M, -11.6, -9.75, -5.2, -2.35), rect(M, -9.15, 3.2, -5.3, 8.2), rect(T, .4, 1.1, 8, 8.55), rect(M, -5.35, -8.2, 7.85, 1.2), rect(M, -5.35, 1.1, 1.4, 7.2)];
  building.rings = [blocks[3]]; building.base = F; building.top = 13; building.clears = [[275, 280, 299.5, 301.5, 99], [291, 305.5, 294, 309, 9]];
  const m = K.mesh(material); m.userData.solids = [...blocks.map(r => ({ rings: [r], base: 5, top: 13, id: building.id })), ...flats.map(r => { const g = G(...r[0]); return { rings: [r], base: g - .5, top: g + 1.1 }; })]; return m;
}

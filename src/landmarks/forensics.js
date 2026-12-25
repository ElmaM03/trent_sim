// Forensics Crime Scene Facility (2021), Canada's first certified zero-carbon building: two wedge-roofed wings joined by a low
// red link, white boards over a band of charred black wood, red window frames, and 112 solar panels.
// Roof planes, heights, canopy, awnings, court fence: raw 2025 LiDAR. Panels, court, parking, stone bed: aerial view.
// East front, colours, entrance: Trent's drone photo. Guessed: the north and west windows, court doors, garage door details.
import { Kit, GLASS, RIB, PLANK, BOARD, ringOut } from './kit.js';

const WHITE = '#e6e5df', BLACK = '#2f2e2f', RED = '#a02a33', ROOF = '#474d4f', TRIM = '#2b2f31', GLAZE = '#41545c', PV = '#26333f', PVF = '#b9c1c4', CONC = '#cfc8ba', STONE = '#b4aea1', LINK = '#8b8d8a', YEL = '#e0b93c', BLUE = '#3f78b5', MULCH = '#8d7354', UNIT = '#d5d8d6';
const F = 15.25, B1 = 16.2, B2 = 18.45, UP = [0, 1, 0];
const W = (u, v) => [305 + .98629 * u + .16505 * v, -80 - .16505 * u + .98629 * v];

export function buildForensics({ building, material, heightAt }) {
  const K = new Kit(), solids = [], P = (u, v, y) => { const p = W(u, v); return [p[0], y, p[1]]; }, G = (u, v) => heightAt(...W(u, v));
  const rect = (u0, v0, u1, v1) => ringOut([W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)]), box = (u0, v0, u1, v1, y0, y1, side, top = side, kind) => K.prism(rect(u0, v0, u1, v1), y0, y1, side, top, kind);
  const decal = (u0, v0, u1, v1, col, h = .03) => { const q = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => P(u, v, G(u, v) + h)); K.quad(...q, UP, col); };

  // a wing: walls u0..u1, v0..v1 (north, high side to south, low side) under a roof y = at(v)
  const wing = (u0, v0, u1, v1, at) => {
    const runs = { n: [W(u0, v0), W(u1, v0)], e: [W(u1, v0), W(u1, v1)], s: [W(u1, v1), W(u0, v1)], w: [W(u0, v1), W(u0, v0)] }, L = v1 - v0, a = at(v0), b = at(v1);
    for (const k in runs) { K.wall(...runs[k], 14.2, B1, WHITE, BOARD); K.wall(...runs[k], B1, B2, BLACK, PLANK); }
    K.wall(...runs.n, B2, a, WHITE, BOARD); K.wall(...runs.s, B2, b, WHITE, BOARD);
    K.panel(...runs.e, [[0, B2], [L, B2], [L, b], [0, a]], WHITE, BOARD, .02, 0); K.panel(...runs.w, [[0, B2], [L, B2], [L, a], [0, b]], WHITE, BOARD, .02, 0);
    const o = .32, r = [[u0 - o, v0 - o], [u1 + o, v0 - o], [u1 + o, v1 + o], [u0 - o, v1 + o]], T = r.map(([u, v]) => P(u, v, at(v) + .02)), D = r.map(([u, v]) => P(u, v, at(v) - .26));
    K.quad(...T, UP, ROOF, RIB); K.quad(...D, [0, -1, 0], TRIM); [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([p, q], i) => { const j = (i + 1) % 4; K.quad(D[i], D[j], T[j], T[i], [.98629 * p + .16505 * q, 0, -.16505 * p + .98629 * q], TRIM); });
    solids.push({ rings: [rect(u0, v0, u1, v1)], base: 14.5, top: a }); return runs;
  };
  const sAt = v => 22.01 - .247 * v, nAt = v => 20.73 - .247 * (v + 9);
  const S = wing(-10.65, -5.55, 10.7, 7.6, sAt), N = wing(-1.8, -19.2, 8.4, -8.4, nAt);

  // red link with a flat roof
  box(-1.4, -8.5, 8.1, -5.5, 14.2, 19.6, RED, LINK, BOARD); for (const [u, v] of [[8.1, 0], [-1.4, 0]]) K.beam(P(u, -8.4, 19.66), P(u, -5.55, 19.66), .16, .2, TRIM);
  box(2.2, -7.6, 3.4, -6.5, 19.6, 20.6, UNIT); solids.push({ rings: [rect(-1.4, -8.5, 8.1, -5.5)], base: 14.5, top: 19.6 });

  // solar panels: 8 + 11 columns on the south wing, 9 on the north, four rows each = 112
  const array = (u0, n, v0, at) => { const w = 1.04, l = 2, u1 = u0 + n * w, v1 = v0 + 4 * l, q = (a, b, c, d, h, col, k) => K.quad(P(a, b, at(b) + h), P(c, b, at(b) + h), P(c, d, at(d) + h), P(a, d, at(d) + h), UP, col, k);
    q(u0 - .05, v0 - .05, u1 + .05, v1 + .05, .15, PVF); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) q(u0 + i * w + .035, v0 + j * l + .035, u0 + (i + 1) * w - .035, v0 + (j + 1) * l - .035, .18, PV, GLASS); };
  array(-10.35, 8, -5.55, sAt); array(-.95, 11, -5.55, sAt); array(-1.35, 9, -19.2, nAt);

  // red-framed openings, `s` metres along a wall
  const strip = (r, a, b, y0, y1, col, kind, push) => { const L = Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]), at = s => [r[0][0] + (r[1][0] - r[0][0]) * s / L, r[0][1] + (r[1][1] - r[0][1]) * s / L]; K.wall(at(a), at(b), y0, y1, col, kind, push); };
  const win = (r, s, w, y0, y1) => { const h = w / 2, L = Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]); K.panel(...r, [[s - h - .13, y0 - .13], [s + h + .13, y0 - .13], [s + h + .13, y1 + .13], [s - h - .13, y1 + .13]], RED, 0, .1, .07); strip(r, s - h, s + h, y0, y1, GLAZE, GLASS, .09); };
  for (const v of [-17, -13.4, -9.9]) win(N.e, v + 19.2, 1.2, 16.45, 17.5);                  // north wing, front
  win([W(8.1, -8.5), W(8.1, -5.5)], 1.5, 1.05, 16.4, 17.35); for (const v of [2.3, 5.3]) win(S.e, v + 5.55, 1.5, 16, 17.7);
  for (const u of [.7, 3.95, 7.25]) { win(S.s, 10.7 - u, 1.9, 15.95, 17.4); K.quad(P(u - 1.1, 7.6, 17.95), P(u + 1.1, 7.6, 17.95), P(u + 1.1, 8.45, 17.65), P(u - 1.1, 8.45, 17.65), UP, RED); K.beam(P(u - 1.1, 8.45, 17.62), P(u + 1.1, 8.45, 17.62), .07, .1, RED); for (const e of [-1.05, 1.05]) K.beam(P(u + e, 7.6, 17.4), P(u + e, 8.4, 17.6), .05, .05, RED); } // awnings
  K.panel(...S.s, [[15.4, 15.1], [18.5, 15.1], [18.5, 17.95], [15.4, 17.95]], RED, 0, .1, .07); strip(S.s, 15.55, 18.35, 15.1, 17.8, '#4b4f51', BOARD, .09); // garage
  strip(S.s, 13.4, 14.4, 15.15, 17.3, RED, 0, .06); for (const s of [2.5, 7.7]) win(N.n, s, 1.2, 16.45, 17.5); for (const s of [4, 9]) win(S.w, s, 1.2, 16.45, 17.5);
  for (const s of [3, 7.5]) win(N.w, s, 1.2, 16.45, 17.5); strip([W(-1.4, -5.6), W(-1.4, -8.4)], .8, 1.9, 15.2, 17.3, '#3c4144', 0, .05); strip(S.n, 5.2, 6.2, 15.2, 17.3, '#3c4144', 0, .05);

  // entrance: red double doors under a black sloping canopy on two posts
  strip(S.e, 1.5, 3.7, 15.2, 17.55, RED, 0, .06); for (const s of [2.15, 3.05]) strip(S.e, s - .2, s + .2, 15.9, 17.2, GLAZE, GLASS, .09); strip(S.e, 2.57, 2.63, 15.2, 17.55, BLACK, 0, .08);
  K.quad(P(10.7, -5.2, 18.62), P(13.25, -5.2, 17.83), P(13.25, -.5, 17.83), P(10.7, -.5, 18.62), UP, ROOF, RIB); K.quad(P(10.7, -5.2, 18.45), P(13.25, -5.2, 17.66), P(13.25, -.5, 17.66), P(10.7, -.5, 18.45), [0, -1, 0], TRIM);
  K.beam(P(13.25, -5.25, 17.72), P(13.25, -.45, 17.72), .12, .24, TRIM); for (const v of [-5.2, -.5]) K.beam(P(10.7, v, 18.5), P(13.25, v, 17.72), .1, .22, TRIM);
  for (const [v, col] of [[-4.95, BLACK], [-.75, RED]]) { K.beam(P(13, v, G(13, v) - .3), P(13, v, 17.7), .22, .22, col); solids.push({ rings: [rect(12.87, v - .13, 13.13, v + .13)], base: 15, top: 18 }); }

  // accessible parking, painted on the asphalt
  for (const [a, b] of [[-10.7, -9.2], [-6.6, -5.75]]) { decal(9.6, a, 15.6, a + .1, YEL); decal(9.6, b - .1, 15.6, b, YEL); for (let u = 9.8; u < 15; u += .8) { const q = [[u, b], [u + .16, b], [u + .76, a], [u + .6, a]].map(([p, v]) => P(p, v, G(p, v) + .035)); K.quad(...q, UP, YEL); } }
  for (const v of [-12.8, -7.9]) decal(14, v - .7, 15.3, v + .7, BLUE); for (const v of [-10, -6.2]) { K.beam(P(8.95, v, 15), P(8.95, v, 17.5), .06, .06, '#9da4a5'); K.beam(P(9.0, v - .17, 17.3), P(9.0, v + .17, 17.3), .04, .5, BLUE); }
  // stone bed and boulders by the south windows, two boulders under the red maple
  const rock = (u, v, s, h) => { const y = G(u, v) - .15, r = [0, 1, 2, 3, 4, 5].map(i => [u + Math.cos(i * 1.047 + s) * s * (i % 2 ? .85 : 1.1), v + Math.sin(i * 1.047 + s) * s * .8]), t = r.map(([a, b]) => P(u + (a - u) * .6, v + (b - v) * .6, y + h)); r.forEach((p, i) => { const j = (i + 1) % 6, q = r[j]; K.quad(P(...p, y), P(...q, y), t[j], t[i], [(p[0] + q[0]) / 2 - u, .6, (p[1] + q[1]) / 2 - v], STONE); }); K.cap(ringOut(t.map(p => [p[0], p[2]])), y + h, '#c4beb1'); if (s > .6) solids.push({ rings: [ringOut(r.map(p => W(...p)))], base: y, top: y + h }); };
  rock(12.8, 3.9, .95, 1.1); rock(13.2, 1.6, .7, .8); rock(1.2, 9.1, .4, .45); rock(6.1, 9, .4, .4); for (let i = 0; i < 9; i++) rock(-3.5 + i * .02 - (i > 4 ? -(i - 4) * .45 : 0), 8.2 + Math.min(i, 4) * .75 + (i > 4 ? (i - 4) * .1 : 0), .28, .35);

  // walled training court behind: boarded fence, paths, bench, heat pumps
  const fence = (a, b) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4)), p = W(...a), q = W(...b); K.beam(P(...a, 15.75), P(...b, 15.75), .1, 1.95, WHITE, BOARD); K.beam(P(...a, 16.77), P(...b, 16.77), .2, .08, TRIM);
    for (let i = 0; i <= n; i++) { const t = i / n; K.beam(P(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 14.3), P(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 16.78), .16, .16, TRIM); } const N1 = [(q[1] - p[1]), -(q[0] - p[0])], l = Math.hypot(...N1), e = N1.map(k => k / l * .12); solids.push({ rings: [ringOut([[p[0] + e[0], p[1] + e[1]], [q[0] + e[0], q[1] + e[1]], [q[0] - e[0], q[1] - e[1]], [p[0] - e[0], p[1] - e[1]]])], base: 14, top: 18.4 }); };
  fence([-10.65, -5.6], [-10.65, -18.4]); fence([-10.65, -18.4], [-1.8, -18.4]);
  for (const [a, b, c, d] of [[-10.4, -18, -4.8, -9.2]]) for (let v = b; v < d - .1; v += 2.2) for (let u = a; u < c - .1; u += 1.4) decal(u, v, u + 1.4, v + 2.2, MULCH, .06);
  K.beam(P(-5.4, -14.2, 15.62), P(-5.4, -12, 15.62), .5, .08, '#8f8778'); for (const v of [-13.9, -12.3]) K.beam(P(-5.4, v, 15), P(-5.4, v, 15.6), .4, .12, '#6f6a60');
  for (const u of [-9, -7.6]) { box(u - .5, -6.6, u + .5, -6.1, 15, 16.6, UNIT); } solids.push({ rings: [rect(-9.5, -6.7, -7.1, -5.6)], base: 15, top: 16.6 });

  building.rings = [rect(-10.65, -5.55, 10.7, 7.6)]; building.base = 14.5; building.top = 23; building.clears = [];
  for (const [u, v] of [[-7, 0], [0, 0], [7, 0], [-7, 5], [7, 5], [2, -8], [6, -8], [2, -13], [6, -13], [3, -17], [-7, -9], [-6, -13]]) { const [x, z] = W(u, v); building.clears.push([x - 2.8, z - 2.8, x + 2.8, z + 2.8, 10]); }
  const m = K.mesh(material); m.userData.solids = solids; return m;
}

// The plaza between Faryon Bridge and the Environmental Sciences Building: brick paving, the two wide flights of steps down
// to the garden, the sunken entrance court with its steps and ramp, the glass porch, and the walk past the chimney.
// Shapes and heights: raw 2025 LiDAR (the same numbers as tools/forecourt.py, which makes them walkable). Glass porch, walls,
// railings and chains: ClassFind's photos.
import { PLAIN, GLASS, BOARD, PLANK } from './kit.js';

const BRICK = '#c07a58', CONC = '#c9c1b1', STEP = '#cfc4ae', DARKRAIL = '#3f4b47', WHITE = '#e6ebea', CLEAR = '#8fb3b0', CAP = '#3b4146', WALL = '#bdb2a0', UP = [0, 1, 0];
const PLAZA = [[26.9, -15.7], [29.4, -17.1], [30.3, -16.6], [31.5, -17.4], [31, -20.8], [50.2, -24.7], [55.6, -25.7], [55.6, -23.9], [56, -21.2], [55.2, -19], [55.5, -16.9], [55.9, -14.95], [46.4, -13.15], [41, -6.75], [31.5, -6.6]];
const COURT = [[55.6, -25.7], [57, -24.2], [58.9, -22], [64.3, -16.3], [68.1, -20.2], [71.2, -20], [72.6, -17.2], [70, -14.3], [61.8, -14.2], [61.2, -15.95], [60.7, -17.6], [56.7, -17.1], [56.7, -19], [56, -21.2], [55.6, -23.9]];
const WEST = [[61.8, 6.43, -14.2], [62.5, 6.5, -11.6], [63.5, 6.72, -8.4], [64.7, 6.8, -6.8], [66.6, 6.86, -5.5], [68.2, 7.06, -3.2]], EAST = [[70, 6.43, -14.3], [68.4, 6.5, -11.6], [67.2, 6.72, -9], [67.6, 6.8, -7.5], [69.3, 6.86, -6.4], [71.1, 7.06, -4.7]];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), V = (p, y) => [p[0], y, p[1]];

export function forecourt(K, solids) {
  const floor = (ring, y, col = BRICK) => K.cap(ring, y, col);
  // a wall that stands on the ground, with a sloping top; also stops the player
  const wall = (a, b, foot, y0, y1, w = .3, col = CONC, kind = PLAIN) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L * w / 2, (b[0] - a[0]) / L * w / 2], p = [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], h = [y0, y1, y1, y0], N = [n[0], 0, n[1]], M = N.map(v => -v), d = [b[0] - a[0], 0, b[1] - a[1]];
    K.quad(V(p[0], foot), V(p[1], foot), V(p[1], h[1]), V(p[0], h[0]), N, col, kind); K.quad(V(p[3], foot), V(p[2], foot), V(p[2], h[2]), V(p[3], h[3]), M, col, kind);
    K.quad(V(p[0], foot), V(p[3], foot), V(p[3], h[3]), V(p[0], h[0]), d.map(v => -v), col); K.quad(V(p[1], foot), V(p[2], foot), V(p[2], h[2]), V(p[1], h[1]), d, col); K.quad(...p.map((q, i) => V(q, h[i])), UP, col);
    solids.push({ rings: [p], base: foot, top: Math.max(y0, y1) });
  };
  const rail = (a, b, h = 1.05, bars = 1.6) => { // a and b are [x, y, z] at the floor
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]), up = (p, d) => [p[0], p[1] + d, p[2]], k = Math.max(1, Math.round(L / bars)); for (const d of [h, h * .52, .12]) K.beam(up(a, d), up(b, d), .06, .06, DARKRAIL); for (let i = 0; i <= k; i++) K.beam(mix(a, b, i / k), up(mix(a, b, i / k), h), .07, .07, DARKRAIL);
    const w = [-(b[2] - a[2]) / L * .08, (b[0] - a[0]) / L * .08]; solids.push({ rings: [[[a[0] + w[0], a[2] + w[1]], [b[0] + w[0], b[2] + w[1]], [b[0] - w[0], b[2] - w[1]], [a[0] - w[0], a[2] - w[1]]]], base: Math.min(a[1], b[1]) - .2, top: Math.max(a[1], b[1]) + .4 });
  };
  const flight = (a0, a1, b0, b1, y0, y1, n, col) => { // treads fanning from the line a to the line b, with a riser in front of each
    for (let i = 0; i <= n; i++) {
      const p = mix(a0, b0, i / n), q = mix(a1, b1, i / n), h = y0 + (y1 - y0) * i / (n + 1), g = y0 + (y1 - y0) * (i + 1) / (n + 1); K.quad(V(p, g), V(q, g), V(q, h), V(p, h), [b0[0] - a0[0] + b1[0] - a1[0], 0, b0[1] - a0[1] + b1[1] - a1[1]], '#a99d88');
      if (i < n) K.quad(V(p, g), V(q, g), V(mix(a1, b1, (i + 1) / n), g), V(mix(a0, b0, (i + 1) / n), g), UP, col);
    }
  };
  // --- plaza, with the concrete band where the bridge arrives
  floor(PLAZA, 7.04); K.quad([26.55, 7.055, -15.5], [31.1, 7.055, -6.4], [32.5, 7.055, -6.65], [28.1, 7.055, -16.2], UP, CONC);
  wall([31.5, -17.4], [31, -20.8], .5, 8.15, 8.15); wall([31, -20.8], [36, -21.8], .8, 8.15, 8.15); wall([36, -21.8], [50.2, -24.7], .8, 7.25, 7.25); rail([36.2, 7.1, -21.7], [50, 7.1, -24.5]); wall([26.9, -15.7], [29.4, -17.1], .3, 8.15, 8.15); wall([29.4, -17.1], [31.4, -17.3], .3, 8.15, 8.15);
  wall([31.5, -6.6], [41, -6.65], .6, 8.15, 8.15, .35); wall([41, -6.65], [46.5, -6.1], .6, 8.05, 6.05, .35); wall([46.5, -6.1], [47.9, -2.95], .6, 6.05, 4.05, .35); wall([47.9, -2.95], [40.6, 9.1], .4, 3.15, 1.75, .35);
  // --- steps: 13 risers from the plaza to the landing, 12 more fanning out to the garden
  flight([41, -6.75], [46.4, -13.15], [46.3, -6.25], [53.6, -14.5], 7.05, 4.92, 12, STEP); floor([[46.3, -6.25], [53.6, -14.5], [61.2, -15.95], [60.9, -15.4], [46.8, -6.1]], 4.92, STEP); flight([46.8, -6.1], [60.9, -15.4], [47.9, -3], [62.4, -9.2], 4.92, 2.95, 11, STEP);
  for (let i = 0; i < 8; i++) { const e = t => [mix([46.8, -6.1], [47.9, -3], t), mix([60.9, -15.4], [62.4, -9.2], t)], [p, q] = e(i / 11), [r, t] = e((i + 1) / 11); solids.push({ rings: [[p, q, t, r]], base: 1, top: 4.92 - 1.97 * (i + 1) / 12 - .3 }); } // nobody walks in under them
  wall([46.5, -13.2], [61.2, -15.9], 2.5, 8.15, 8.15, .3, CONC, PLANK); wall([61.3, -15.7], [61.8, -14.2], 2.5, 7.5, 7.5, .3, CONC); wall([61.8, -14.2], [62.5, -11.6], 2.5, 7.5, 7.5, .3); wall([62.5, -11.6], [63.4, -8.4], 2.5, 7.5, 7.5, .3);
  // --- sunken entrance court: curb, four risers, ramp with a rail
  floor(COURT, 6.43); for (const [a, b] of [[[49.8, -22.3], [55.3, -24]], [[55.3, -24], [56, -21.2]], [[56, -21.2], [55.3, -19]]]) wall(a, b, 6.2, 7.45, 7.45, .35);
  flight([55.2, -19], [55.5, -16.9], [56.7, -19], [56.7, -17.1], 7.05, 6.43, 3, CONC); wall([55.3, -19], [56.8, -19], 6.2, 7.2, 6.6, .25); K.quad([55.5, 7.05, -16.9], [55.9, 7.05, -14.95], [61.2, 6.44, -15.95], [60.7, 6.44, -17.6], UP, BRICK); wall([55.6, -17], [60.6, -17.65], 6.2, 7.07, 6.47, .15); rail([55.7, 7.05, -17], [60.5, 6.45, -17.65], .95);
  // --- the walk past the chimney up to the roof garden of Chemical Sciences: concrete beams on blocks, chains by the chimney
  for (let i = 0; i < 5; i++) K.quad(WEST[i], EAST[i], EAST[i + 1], WEST[i + 1], UP, BRICK);
  K.quad(WEST[5], EAST[5], [71.4, 7.075, -4.2], [68.7, 7.075, -2.1], UP, BRICK);
  const beamRail = (a, b) => { const p = [a[0], a[2]], q = [b[0], b[2]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.max(1, Math.round(L / 2.6)), at = (t, h) => { const m = mix(a, b, t); return [m[0], m[1] + h, m[2]]; }; wall(p, q, Math.min(a[1], b[1]) - 1.1, a[1] + .08, b[1] + .08, .3); K.beam(at(0, .95), at(1, .95), .3, .5, CONC, BOARD); for (let i = 0; i <= k; i++) K.beam(at(i / k, 0), at(i / k, .5), .4, .4, CONC); solids.at(-1).top = Math.max(a[1], b[1]) + .4; };
  beamRail([71.7, 6.44, -16.2], EAST[0]); for (let i = 0; i < 5; i++) beamRail(EAST[i], EAST[i + 1]); for (const i of [3, 4]) beamRail(WEST[i], WEST[i + 1]); wall([63.4, -8.4], [64.7, -6.8], 2.5, 7.75, 7.9, .3);
  // --- glass porch: white panels over clear and frosted glass, dark cap, doors at the left
  const F = [[58.9, -22], [64.3, -16.3], [68.1, -20.2], [66.8, -21.8], [59.5, -22.6]], y0 = 6.43, y1 = 9.78, sides = [[F[0], F[1], 8], [F[1], F[2], 5]];
  floor(F, y1, CAP); for (const [a, b, n] of sides) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], N = [-d[1], 0, d[0]], P = (u, y, o = 0) => [a[0] + d[0] * u + N[0] * o, y, a[1] + d[1] * u + N[2] * o], face = (u, v, h, g, col, kind = PLAIN, o = 0) => K.quad(P(u, h, o), P(v, h, o), P(v, g, o), P(u, g, o), N, col, kind);
    face(0, L, y0 - .4, y0 + .16, CONC); face(0, L, y0 + .16, 8.9, CLEAR, GLASS); face(0, L, 8.9, y1 - .1, WHITE, PLAIN, .03); K.beam(P(-.1, y1 + .02, .05), P(L + .1, y1 + .02, .05), .3, .2, CAP);
    for (let i = 0; i <= n; i++) K.beam(P(L * i / n, y0, .04), P(L * i / n, y1 - .1, .04), .09, .09, WHITE); for (const h of [y0 + .2, 8.25, 8.88]) K.beam(P(0, h, .04), P(L, h, .04), .08, .09, WHITE); if (n === 8) face(0, .55, y0, y1 - .1, WHITE, PLAIN, .08);
    const [s, e] = n === 8 ? [1.05, 2.95] : [3.2, 4.2]; face(s, e, y0 + .03, 8.2, '#5f7f80', GLASS, .06); const k = n === 8 ? [s, (s + e) / 2, e] : [s, e]; for (const u of k) K.beam(P(u, y0, .1), P(u, 8.22, .1), .11, .1, WHITE); K.beam(P(s, 7.45, .12), P(e, 7.45, .12), .05, .05, DARKRAIL);
  }
  solids.push({ rings: [F], base: 6, top: y1 });
  K.beam([54.6, 7.05, -14.2 - 1.2], [54.6, 8.05, -14.2 - 1.2], .75, .75, '#2f5a4a'); // the green bin by the wall
}

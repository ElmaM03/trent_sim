// Peter Gzowski College / Enwayaang (Two Row + Dunlop, 2004): two long slabs around a sunken courtyard. Yellow walls
// with scattered dark windows float over a band of glass, above open terraces; white metal penthouse and theatre.
// Plan, heights, terrace edges and stairs: 2025 LiDAR points. Windows on the courtyard sides follow the order in
// Trent's photos, row by row; the road sides repeat the same family of windows and are a guess.
import { Kit, PLAIN, RUBBLE, GLASS, RIB, ringOut } from './kit.js';

const YELLOW = '#e6c680', DARK = '#565a63', GLAZE = '#6f9099', FROST = '#b7d0d4', PANE = '#141b22', FRAME = '#22262b', MULL = '#c9d2d4', WHITE = '#dfe1de', METAL = '#c3c7c9';
const SLAB = '#ddd7ca', CONC = '#c4bdb0', ROOF = '#a3a39e', RUST = '#8a3f2a', RUST2 = '#6f3020', RAIL = '#8f979b', TURF = '#8fa948', INNER = '#39464d';
const MAIN = 6.86, SOFFIT = 10.2, BAND = 14.2, EAVE = 23.05, TOP = 23.8, LOW = 2.3;
const V = (p, y) => [p[0], y, p[1]], len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), along = (a, b, u) => { const L = len(a, b); return [a[0] + (b[0] - a[0]) * u / L, a[1] + (b[1] - a[1]) * u / L]; };
// a local frame: u runs along the slab, v points out of its courtyard side
const frame = (o, deg, flip = 1) => { const t = deg * Math.PI / 180, e = [Math.cos(t), Math.sin(t)], n = [-e[1] * flip, e[0] * flip]; return (u, v) => [o[0] + e[0] * u + n[0] * v, o[1] + e[1] * u + n[1] * v]; };
const N = frame([110.3, 90.3], -1.7), E = frame([187.05, 97.3], 88.9); // north slab (u east, v south); east slab (u south, v west)
const quad = (F, u0, u1, v0, v1) => ringOut([F(u0, v0), F(u1, v0), F(u1, v1), F(u0, v1)]);

// windows as [width, height, sill above the floor]; each floor is 2.93 m
const W = { W: [2.9, 1.0, 1.25], X: [4.2, 1.0, 1.2], M: [1.9, 1.2, 1.0], S: [1.2, 1.25, 1.0], T: [1.15, 2.1, .45], B: [2.1, 2.3, .35], I: [.42, 2.1, .45], n: [1.0, .5, 1.3], w: [1.9, .5, 1.3] };
const ROWS = { // left to right as you face the wall, top floor first
  northW: ['nBnTSITMWInTnW', 'ISMISXnTnTSSISI', 'WnBnMnTTMSIMnTnM'], northE: ['MWITnTnWSn', 'TInISMSInM', 'nSnBnWTSIMSI'],
  eastN: ['TwTMMSIIWTwTMW', 'nITwTMnTMTnSWMTn', 'TTwTMnMWSInT'], eastS: ['WIMTwBnXTwT', 'MTnISWIWIMSIWTn', 'TnMnBnMMSITnMSI'],
};
function yellow(K, right, left, rows) { // the outside runs right -> left as you face it
  const L = len(left, right); K.wall(right, left, BAND, EAVE, YELLOW, PLAIN); K.wall(right, left, EAVE, TOP, DARK, PLAIN, .06); K.wall(right, left, TOP - .12, TOP + .06, '#33363b', PLAIN, .1);
  for (const f of [1, 2]) K.wall(right, left, BAND + f * 2.95 - .02, BAND + f * 2.95 + .02, '#cfae69', PLAIN, .02);
  const n = Math.round(L / 6); for (let i = 1; i < n; i++) K.wall(along(left, right, L * i / n + .02), along(left, right, L * i / n - .02), BAND, EAVE, '#cfae69', PLAIN, .02);
  rows.forEach((row, r) => {
    let c = [...row], sum = () => c.reduce((s, k) => s + W[k][0], 0); while (c.length > 2 && sum() + c.length * .7 > L - 1) c.pop();
    while (L - sum() > c.length * 2.4 + 4) c = c.concat([...row].slice(0, 3)); // stretch short rows by starting the pattern again
    const gap = (L - 1 - sum()) / c.length; let u = .5 + gap / 2;
    for (const k of c) {
      const [w, h, s] = W[k], y = EAVE - .1 - (r + 1) * 2.93 + s - .1, at = q => along(left, right, q); if (y + h < EAVE) {
        K.wall(at(u + w), at(u), y, y + h, FRAME, PLAIN, .03); K.wall(at(u + w - .07), at(u + .07), y + .07, y + h - .07, PANE, GLASS, .05);
        const bars = w > 2.5 ? [.33, .66] : w > 1.8 ? [.5] : []; for (const b of bars) K.wall(at(u + w * b + .03), at(u + w * b - .03), y, y + h, FRAME, PLAIN, .07);
        if (h > 2) K.wall(at(u + w), at(u), y + .62, y + .7, FRAME, PLAIN, .07);
      } u += w + gap;
    }
  });
}
function band(K, right, left, y0 = SOFFIT) { // the glazed floor: clear above, frosted below, on a grey metal edge
  const L = len(left, right), n = Math.max(1, Math.round(L / 1.35));
  K.wall(right, left, y0, y0 + .5, METAL, PLAIN, .1); K.wall(right, left, y0 + .5, y0 + 1.45, FROST, GLASS, .05); K.wall(right, left, y0 + 1.45, BAND, GLAZE, GLASS);
  for (let i = 0; i <= n; i++) { const w = i % 4 ? .05 : .13, u = Math.min(L - w, Math.max(w, L * i / n)); K.wall(along(left, right, u + w), along(left, right, u - w), y0 + .5, BAND, MULL, PLAIN, .08); }
  K.wall(right, left, y0 + 1.42, y0 + 1.5, MULL, PLAIN, .08);
}
const curtain = (K, a, b, y0, y1, bay = 1.4, floors = 2.93) => K.glazing(a, b, y0, y1, { glass: GLAZE, frame: MULL, bay, bars: Array.from({ length: Math.max(0, Math.ceil((y1 - y0) / floors) - 1) }, (_, i) => y0 + (i + 1) * floors), push: .02, w: .1 });
function rail(K, a, b, y0, y1 = y0) { // upright bars between two rails, seen from both sides
  const L = len(a, b), n = Math.max(1, Math.round(L / .32)), y = u => y0 + (y1 - y0) * u / L;
  for (const h of [1.08, .14]) K.beam(V(a, y0 + h), V(b, y1 + h), .06, .06, RAIL);
  for (let i = 0; i <= n; i++) { const u = L * i / n, w = i % 5 ? .02 : .045, p = along(a, b, Math.max(0, u - w)), q = along(a, b, Math.min(L, u + w)); for (const [s, t] of [[p, q], [q, p]]) K.wall(s, t, y(u) + .02, y(u) + 1.08, RAIL, PLAIN, .01); }
}
const flat = (K, ring, y, col, up = 1) => K.cap(ring, y, col, PLAIN, up);

export function buildGzowski({ building, heightAt, material }) {
  const K = new Kit(), D = -13.05, solids = [], solid = (r, base, top) => solids.push({ rings: [ringOut(r)], base, top });
  // ---- north slab: two yellow blocks with a glass gap and a balcony between them
  const parts = [[0, 35.6, 'northW'], [43, 75.1, 'northE']];
  for (const [u0, u1, key] of parts) {
    yellow(K, N(u1, 0), N(u0, 0), ROWS[key]); yellow(K, N(u0, D), N(u1, D), [...ROWS[key]].reverse());
    for (const [a, b] of [[N(u0, 0), N(u0, D)], [N(u1, D), N(u1, 0)]]) { K.wall(a, b, BAND, TOP, DARK, PLAIN); for (const f of [1, 2]) K.wall(a, b, BAND + f * 2.95 - .03, BAND + f * 2.95 + .03, '#474b53', PLAIN, .02); }
    flat(K, quad(N, u0, u1, D, 0), TOP, ROOF);
  }
  band(K, N(75.1, 0), N(0, 0)); band(K, N(0, D), N(75.1, D)); K.wall(N(0, 0), N(0, D), SOFFIT, BAND, METAL, PLAIN); K.wall(N(75.1, D), N(75.1, 0), SOFFIT, BAND, METAL, PLAIN);
  flat(K, quad(N, 0, 75.1, -2, 0), SOFFIT, CONC, -1);
  flat(K, quad(N, 35.6, 43, D, -7), TOP, ROOF); curtain(K, N(43, -7), N(35.6, -7), BAND, TOP); yellow(K, N(35.6, D), N(43, D), ['MS', 'TM', 'WI']); // the gap is only open to the courtyard
  flat(K, quad(N, 35.6, 43, -7, 0), BAND + .02, SLAB);
  const balc = (F, u0, u1, v) => { K.prism(quad(F, u0, u1, -.1, v), BAND - .25, BAND + .15, SLAB, SLAB); rail(K, F(u0, v - .1), F(u1, v - .1), BAND + .15); rail(K, F(u0, 0), F(u0, v - .1), BAND + .15); rail(K, F(u1, 0), F(u1, v - .1), BAND + .15); };
  balc(N, 34.6, 43.4, 1.9);
  // under the band: recessed glass on two levels, columns standing in front
  const dim = (F, u0, u1, v, y0, y1) => K.glazing(F(u1, v), F(u0, v), y0, y1, { glass: INNER, frame: METAL, bay: 2.3, bars: [y0 + 2.2], w: .09 });
  dim(N, 0, 75.1, -2, MAIN, SOFFIT); dim(N, 0, 66, -1.2, LOW - .5, 6.35);
  K.wall(N(75.1, D), N(75.1, -2), MAIN - 3, SOFFIT, METAL, RIB); K.wall(N(0, -2), N(0, D), LOW, SOFFIT, SLAB, PLAIN);
  K.wall(N(0, D), N(75.1, D), 3.5, 7.4, CONC, PLAIN); K.glazing(N(0, D), N(75.1, D), 7.4, SOFFIT, { glass: GLAZE, frame: METAL, bay: 2.3 });
  for (let u = 1; u < 75; u += 7.35) K.beam(V(N(u, -.5), 1.6), V(N(u, -.5), SOFFIT), .5, .5, SLAB);
  solid(quad(N, 0, 75.1, D, -1.6), LOW, TOP);
  // glass stair at the west end, a little taller, and the rooftop machine room
  const st = quad(N, -1.7, 6, -13.2, -7.7); flat(K, st, 24.4, WHITE); K.prism(quad(N, -2.1, 0, -7.75, -7.35), 4, 24.6, WHITE, WHITE); curtain(K, N(-1.6, -7.7), N(-1.6, -13.2), 4.8, 24.2, 1.3); K.wall(N(-1.6, -7.7), N(-1.6, -13.2), 24.1, 24.45, WHITE, PLAIN, .1); curtain(K, N(-1.6, -13.2), N(6, -13.2), BAND, 24.4, 1.3);
  curtain(K, N(-1.6, -13.2), N(0, -13.2), 4.8, BAND, .9); solid(quad(N, -1.7, 0, -13.2, -7.7), LOW, 24.4); K.prism(quad(N, 42.5, 53.6, -10, -6.7), TOP, 26.1, METAL, WHITE, RIB);
  for (const [z0, z1, y] of [[75.5, 79.3, 10.1], [79.3, 83, 23.9], [83, 86.8, 9.5]]) K.prism([[184.8, z0], [187, z0], [187, z1], [184.8, z1]], 5.5, y, y > 20 ? DARK : METAL, ROOF); // the link to the east slab
  solid([[184.8, 75.5], [187, 75.5], [187, 86.8], [184.8, 86.8]], 6, 10);

  // ---- east slab: u = 0 at z 97.3; the north end carries the tall white penthouse
  const X = -12.65, U0 = -25.6; // u at the slab's north end
  yellow(K, E(23.6, 0), E(-9, 0), ROWS.eastN); yellow(K, E(58.7, 0), E(28.1, 0), ROWS.eastS); K.wall(E(-9, 0), E(U0, 0), MAIN - 1, TOP, METAL, RIB);
  yellow(K, E(U0, X), E(58.7, X), [ROWS.eastS[0] + ROWS.eastN[0], ROWS.eastN[1] + ROWS.eastS[1], ROWS.eastS[2] + ROWS.eastN[2]]);
  band(K, E(58.7, 0), E(-9, 0)); band(K, E(U0, X), E(58.7, X));
  for (const [a, b] of [[E(23.6, 0), E(23.6, -6)], [E(28.1, -6), E(28.1, 0)]]) K.wall(b, a, BAND, TOP, DARK, PLAIN);
  curtain(K, E(28.1, -6), E(23.6, -6), BAND, TOP, 1.1); flat(K, quad(E, 23.6, 28.1, -6, 0), BAND + .02, SLAB); balc(E, 21.7, 30, 2.6);
  flat(K, quad(E, U0, 23.6, X, 0), TOP, ROOF); flat(K, quad(E, 28.1, 58.7, X, 0), TOP, ROOF); flat(K, quad(E, 23.6, 28.1, X, -6), TOP, ROOF);
  K.wall(E(U0, 0), E(U0, X), 5.5, TOP, METAL, RIB); K.wall(E(58.7, X), E(58.7, 0), BAND, TOP, DARK, PLAIN); K.wall(E(58.7, X), E(58.7, 0), SOFFIT, BAND, METAL, PLAIN);
  K.prism(quad(E, U0 + .1, -1, X + .2, -.6), TOP, 28.85, WHITE, ROOF, RIB); K.prism(quad(E, -27.1, -22.2, -5, 0), 5.5, 27.3, WHITE, ROOF, RIB); // penthouse and lift tower
  K.wall(E(-8, -.6), E(-12, -.6), 25.6, 27.2, '#7d8388', PLAIN, .05); for (const [u, v, h] of [[-3, -3, 32], [-20, -8, 31.5], [-18, -4, 31]]) K.beam(V(E(u, v), 28.8), V(E(u, v), h), .1, .1, RAIL);
  K.prism(quad(E, 1, 6.2, -7.5, -3), TOP, 27, METAL, METAL, RIB); K.prism(quad(E, 25, 38.8, -9.7, -6.2), TOP, 26, WHITE, WHITE, RIB);
  dim(E, -9, 58.7, -2, MAIN, SOFFIT); flat(K, quad(E, -9, 58.7, -2, 0), SOFFIT, CONC, -1); K.wall(E(58.7, X), E(58.7, -2), 6, SOFFIT, METAL, RIB); K.wall(E(U0, X), E(58.7, X), 5.6, 7.3, CONC, PLAIN); K.glazing(E(U0, X), E(58.7, X), 7.3, SOFFIT, { glass: GLAZE, frame: METAL, bay: 2.3 });
  for (let u = -5; u < 58; u += 7.35) if (u < 0 || u > 17) K.beam(V(E(u, -.5), 5), V(E(u, -.5), SOFFIT), .5, .5, SLAB);
  solid(quad(E, U0, 58.7, X, -1.6), 6, TOP); solid(quad(E, -27.1, U0, -5, 0), 6, 27);
  // glass stair at the south end
  const se = [E(63.2, X - .1), E(63.2, X + 7), E(58.7, X + 7)]; flat(K, quad(E, 58.7, 63.2, X - .1, X + 7), TOP, WHITE); curtain(K, se[0], se[1], 6.3, TOP, 1.4); curtain(K, se[1], se[2], 6.3, TOP, 1.4); curtain(K, E(58.7, X - .1), se[0], 6.3, TOP, 1.4);
  for (let y = 8.8; y < TOP; y += 2.95) K.prism(quad(E, 58.7, 63.3, X - .2, X + 7.1), y, y + .35, WHITE, WHITE); for (const v of [X - .2, X + 6.8]) K.prism(quad(E, 63, 63.4, v, v + .3), 5.5, TOP + .15, WHITE, WHITE); K.prism(quad(E, 58.7, 63.4, X - .2, X + 7.1), TOP - .1, TOP + .15, WHITE, WHITE); solid(quad(E, 58.7, 63.3, X - .1, X + 7), 6, TOP);
  // the glass lounge box in front, half ribbed metal, half glass, with its balcony
  const bx = quad(E, .8, 16.1, 0, 4.2); flat(K, bx, 14.75, WHITE); K.wall(E(.8, 4.2), E(.8, 0), MAIN - .5, 14.75, METAL, RIB); K.wall(E(3.4, 4.2), E(.8, 4.2), MAIN - .5, 14.75, METAL, RIB);
  curtain(K, E(16.1, 4.2), E(8.9, 4.2), MAIN, 14.6, 1.05, 1.9); curtain(K, E(16.1, 0), E(16.1, 4.2), MAIN, 14.6, 1.05, 1.9); curtain(K, E(8.9, 3), E(3.4, 3), MAIN, 14.6, 1.4, 3.9); K.wall(E(8.9, 4.2), E(3.4, 4.2), 14.1, 14.75, WHITE, PLAIN);
  K.wall(E(16.1, 4.2), E(8.9, 4.2), 14.55, 14.78, WHITE, PLAIN, .06); K.prism(quad(E, 1, 9.8, 3, 7.2), 10.35, 10.8, SLAB, SLAB); for (const [a, b] of [[E(1, 7.1), E(9.8, 7.1)], [E(1, 4.2), E(1, 7.1)], [E(9.8, 4.2), E(9.8, 7.1)]]) rail(K, a, b, 10.8);
  solid(bx, 7, 14.7);

  // ---- low wings: the dining hall to the north, classrooms to the east
  const low = (r, h, y0, roof) => { flat(K, r, h, roof); r.forEach((a, i) => { const b = r[(i + 1) % r.length]; K.wall(a, b, y0, h, CONC, PLAIN); K.wall(a, b, h - .7, h + .1, DARK, PLAIN, .08); K.glazing(along(a, b, .5), along(a, b, len(a, b) - .5), 7.1, h - .75, { glass: GLAZE, frame: METAL, bay: 1.8, push: .04 }); }); solid(r, 6, h); };
  low(quad(N, 34.9, 61.6, -23.7, D + .1), 10.5, 5.5, WHITE); low(quad(E, -.1, 23.1, -24.9, X - .05), 9.5, 5.4, ROOF);

  // ---- terraces: concrete along the north side, a landing with stairs down, turf along the east side
  const edge = (a, b, y0, y1, h0 = null) => { const L = len(a, b), n = Math.ceil(L / 4); for (let i = 0; i < n; i++) { const p = along(a, b, L * i / n), q = along(a, b, L * (i + 1) / n), t = y0 + (y1 - y0) * i / n, s = y0 + (y1 - y0) * (i + 1) / n; K.beam(V(p, t - .28), V(q, s - .28), .3, .56, SLAB); if (h0 !== null) K.prism(ringOut([p, q, [q[0] + .02, q[1] - .25], [p[0] + .02, p[1] - .25]]), h0, Math.min(t, s) - .4, CONC, CONC); } };
  const lip = u => 2.45 - u * .0085, nt = ringOut([N(-3.2, -2), N(66.4, -2), N(66.4, lip(66.4)), N(-3.2, lip(-3.2))]);
  flat(K, nt, MAIN, SLAB); flat(K, nt, MAIN - .5, CONC, -1); edge(N(-3.2, lip(0)), N(66.4, lip(66.4)), MAIN + .02, MAIN + .02); rail(K, N(-3.2, 2.3), N(66.4, 1.75), MAIN);
  for (let u = 2; u < 66; u += 7.35) K.beam(V(N(u, 2), 1.4), V(N(u, 2), 6.4), .45, .45, SLAB); K.wall(N(-3.2, 2.4), N(-3.2, -2), 2, MAIN, CONC, PLAIN); K.wall(N(-.2, -1.2), N(-.2, 2.4), 2, 6.4, CONC, PLAIN);
  const lt = [[176.4, 88], [189.2, 88], [189.2, 101.7], [170.3, 101.7], [170.3, 95.6], [176.4, 94.3]]; K.prism(lt, MAIN - .5, MAIN + .02, SLAB, SLAB); // landing
  const et = [[178.2, 101.6], [189.6, 101.6], [190, 126.6], [180.5, 126.6]]; K.prism(et, MAIN - .5, MAIN + .05, SLAB, TURF);
  K.wall([183.4, 126.2], [182.6, 101.8], 1.6, 6.4, INNER, GLASS); K.glazing([183.4, 126.2], [182.6, 101.8], LOW, 6.36, { glass: INNER, frame: METAL, bay: 2.2, bars: [4.5], push: .03 }); K.glazing([182.6, 101.8], [170.8, 101.2], LOW, 6.36, { glass: INNER, frame: METAL, bay: 2.2, bars: [4.5] });
  for (const z of [103.5, 109, 114.5, 120, 125]) K.beam([178.75 + (z - 101.6) * .092, 1.5, z], [178.75 + (z - 101.6) * .092, 6.4, z], .45, .45, SLAB);
  solid([[182.6, 101.8], [188, 101.8], [188, 126.2], [183.4, 126.2]], LOW, 6.4);
  edge([178.25, 101.6], [180.5, 126.6], MAIN + .06, MAIN + .06); rail(K, [178.4, 101.7], [180.6, 126.4], MAIN + .05); rail(K, [170.5, 101.6], [178.3, 101.6], MAIN);
  rail(K, [176.5, 92], [176.5, 94.4], MAIN); rail(K, [176.4, 94.5], [170.5, 95.7], MAIN);
  // stairs down to the lawn, 24 broad steps with a solid sloping side
  const S0 = [170.3, 98.6], S1 = [165.2, 99.1], n = 22; for (let i = 0; i < n; i++) { const a = along(S0, S1, len(S0, S1) * i / n), b = along(S0, S1, len(S0, S1) * (i + 1) / n), y = MAIN - (MAIN - 3.45) * (i + .5) / n; K.beam(V(a, y - .2), V(b, y - .2), 6, .4, i % 2 ? SLAB : '#cbc3b4'); }
  for (const o of [-3, 3]) { K.beam([170.3, 6.4, 98.6 + o], [165, 3, 99.1 + o], .25, 1.1, SLAB); rail(K, [170.3, 98.6 + o], [165.2, 99.1 + o], MAIN, 3.5); }
  // retaining walls: along the ramp west of the terrace, beside the stairs, and the long wedge closing the court to the south
  const ret = (a, b, ya, yb, top = 0) => { const L = len(a, b), k = Math.ceil(L / 3); for (let i = 0; i < k; i++) { const p = along(a, b, L * i / k), q = along(a, b, L * (i + 1) / k), t = f => ya + (yb - ya) * f / k, d = [-(b[1] - a[1]) / L * .15, (b[0] - a[0]) / L * .15], c = s => [p, q].map(w => [w[0] + d[0] * s, w[1] + d[1] * s]), [A, B] = c(1), [C, Dd] = c(-1);
    for (const [u, v, m] of [[A, B, 1], [C, Dd, -1]]) K.quad(V(u, .8), V(v, .8), V(v, t(i + 1)), V(u, t(i)), [d[0] * m, 0, d[1] * m], CONC, PLAIN); K.quad(V(A, t(i)), V(B, t(i + 1)), V(Dd, t(i + 1)), V(C, t(i)), [0, 1, 0], SLAB); }
    if (top) rail(K, a, b, ya, yb); const e = [(b[0] - a[0]) / L, 0, (b[1] - a[1]) / L]; for (const [w, y, m] of [[a, ya, -1], [b, yb, 1]]) { const d = [-e[2] * .15, e[0] * .15]; K.quad([w[0] + d[0], .8, w[1] + d[1]], [w[0] - d[0], .8, w[1] - d[1]], [w[0] - d[0], y, w[1] - d[1]], [w[0] + d[0], y, w[1] + d[1]], e.map(v => v * m), CONC, PLAIN); } };
  ret([82, 93], [107, 92.8], 2.7, 6.9); ret([180.6, 126.6], [147, 131.2], 7.2, 5, 1); ret([170.3, 95.5], [153.2, 96.5], 6.5, 3.6);

  building.rings = [quad(N, 0, 75.1, D, -1.6)]; building.base = LOW; building.top = TOP; building.clears = [[106, 74, 190, 128, 12], [186, 66, 214, 162, 12]];
  const m = K.mesh(material); m.userData.solids = solids.slice(1); return m;
}

// Nozhem: the white metal wedge of the First Peoples Performance Space, its roof one tilted plane
export function buildNozhem({ building, material }) {
  const K = new Kit(), r = ringOut([[108.7, 86.6], [81.9, 86], [80, 74], [87, 71.2], [93, 69.6], [99, 68.8], [105.9, 68.2]]), y = p => 11.4 + .19 * (p[0] - 94.4) + .055 * (p[1] - 76), P = (p, d = 0) => V(p, y(p) + d);
  r.forEach((a, i) => {
    const b = r[(i + 1) % r.length], n = Kit.out(a, b), o = (p, d) => [p[0] + n[0] * d, p[1] + n[2] * d];
    K.quad(V(a, 1), V(b, 1), P(b), P(a), n, WHITE, RIB); K.quad(P(o(a, .08), -.35), P(o(b, .08), -.35), P(o(b, .08), .08), P(o(a, .08), .08), n, '#f0f0ec');
  });
  for (let i = 1; i + 1 < r.length; i++) K.tri(P(r[0]), P(r[i]), P(r[i + 1]), [0, 1, 0], '#eeeeea', PLAIN);
  building.rings = [r]; building.top = 11; building.base = 2; return K.mesh(material);
}

// The Benedict Gathering Space: a glass pentagon held between slabs of rusting steel
export function buildGathering({ building, material }) {
  const K = new Kit(), g = ringOut([[121, 95.4], [136, 99.4], [136.1, 103], [126.8, 106.3], [121, 104.6]]), solids = [];
  K.cap(g, 7.55, WHITE); g.forEach((a, i) => { const b = g[(i + 1) % g.length]; K.wall(a, b, 6.75, 7.6, '#e6e4dc', PLAIN, .1); K.wall(a, b, 1.6, 6.75, INNER, GLASS); K.glazing(a, b, 2.3, 6.75, { glass: GLAZE, frame: WHITE, bay: 1.3, bars: [3.4, 5], push: .03, w: .1 }); });
  // a steel slab from a to b with its own top heights; `lean` moves the foot out from under the top
  const fin = (a, b, ha, hb, lean, [ox, oz], t = .55) => {
    const L = Math.hypot(ox, oz), o = [ox / L, oz / L], at = (p, y, d) => [p[0] + o[0] * (d + lean * (1 - (y - 2) / 6.5)), y, p[1] + o[1] * (d + lean * (1 - (y - 2) / 6.5))], e = [b[0] - a[0], 0, b[1] - a[1]];
    const n = Math.round(len(a, b) / 1.6);
    for (let i = 0; i < n; i++) { const p = along(a, b, len(a, b) * i / n), q = along(a, b, len(a, b) * (i + 1) / n), h = f => ha + (hb - ha) * f / n, col = i % 3 === 1 ? '#84402b' : i % 3 ? '#8f452e' : RUST;
      for (const [d, m] of [[t, 1], [0, -1]]) K.quad(at(p, 1.4, d), at(q, 1.4, d), at(q, h(i + 1), d), at(p, h(i), d), [o[0] * m, .1, o[1] * m], col, RUBBLE); K.quad(at(p, h(i), 0), at(q, h(i + 1), 0), at(q, h(i + 1), t), at(p, h(i), t), [0, 1, 0], RUST2); }
    for (const [p, h, m] of [[a, ha, -1], [b, hb, 1]]) K.quad(at(p, 1.4, 0), at(p, 1.4, t), at(p, h, t), at(p, h, 0), e.map(v => v * m), RUST2);
    solids.push({ rings: [ringOut([[0, a], [0, b], [1, b], [1, a]].map(([k, p]) => [p[0] + o[0] * (k ? t + lean * .9 : 0), p[1] + o[1] * (k ? t + lean * .9 : 0)]))], base: 2.3, top: 8 });
  };
  fin([117.6, 97.2], [124.7, 94], 9, 9, .5, [-.4, -1]); fin([124.9, 96], [139.2, 99.6], 8.2, 8.4, .1, [.25, -1]);
  fin([137.2, 102.4], [126.4, 106.6], 9.05, 9.05, 1.5, [.36, 1]); fin([126.2, 106.2], [119.8, 104.4], 8.3, 8.3, .5, [-.27, 1]);
  // the glass passage back under the terrace
  const p = [[125.1, 91.2], [129, 91.2], [129.3, 96.9], [125.1, 95.9]]; K.prism(p, 4.7, 5.25, '#e6e4dc', WHITE); K.glazing([129, 91.2], [129.3, 96.9], 2.2, 4.7, { glass: GLAZE, frame: WHITE, bay: 1.3, bars: [3.4] }); K.glazing([125.1, 95.9], [125.1, 91.2], 2.2, 4.7, { glass: GLAZE, frame: WHITE, bay: 1.3, bars: [3.4] });
  solids.push({ rings: [ringOut(p)], base: 2.3, top: 5.2 });
  building.rings = [g]; building.base = 2.3; building.top = 7.5; const m = K.mesh(material); m.userData.solids = solids; return m;
}
export const buildNothing = ({ building }) => { building.rings = []; return new Kit().mesh(); }; // drawn by its neighbour

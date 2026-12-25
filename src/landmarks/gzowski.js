// Peter Gzowski College / Enwayaang (Two Row + Dunlop, 2004): two long slabs around a sunken courtyard. Yellow walls
// with scattered dark windows float over a band of glass, above open terraces; white metal penthouse and theatre.
// Plan, heights, terrace edges and stairs: 2025 LiDAR points. Windows on the courtyard sides follow the order in
// Trent's photos, row by row; the road sides repeat the same family of windows. Google Street View (looked at only) gave
// the road side's white north tower, the full-height glass joint, the blank white low wing and the open ground floor.
// The open passage under the north slab, its doors, louvres, columns and the lamps follow ClassFind's photos; the column
// grid (5.9 m) and the passage's width are from the scan. The residence door on its west side is a guess.
import { Kit, PLAIN, RUBBLE, GLASS, RIB, ringOut } from './kit.js';

const YELLOW = '#e6c680', DARK = '#565a63', GLAZE = '#6f9099', FROST = '#b7d0d4', PANE = '#141b22', FRAME = '#22262b', MULL = '#c9d2d4', WHITE = '#dfe1de', METAL = '#c3c7c9';
const SLAB = '#ddd7ca', CONC = '#c4bdb0', ROOF = '#a3a39e', RUST = '#8a3f2a', RUST2 = '#6f3020', RAIL = '#8f979b', TURF = '#8fa948', INNER = '#39464d', NAVY = '#5d6676', CEIL = '#45474c', WOOD = '#d8a050', GRAVEL = '#8d8a86', KERB = '#b3a996', LAMP = '#2c3833', BLUE = '#66779c';
const P0 = 25.5, P1 = 37.3; // the open passage under the north slab, along u
const W1 = 35.6; // its east wall, with the college doors, stands in front of the column line
const Q0 = -8.9, Q1 = -3; // the second one, under the east slab beside the low classroom wing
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
function doors(K, a, b, y0, h, col, pane, frame) { // two leaves with windows and pull handles, a to b as the wall runs
  const L = len(a, b), at = u => along(a, b, u); K.wall(a, b, y0, y0 + h + .1, frame, PLAIN, .05);
  for (const i of [0, 1]) { const u0 = .07 + i * L / 2, u1 = (i + 1) * L / 2 - (i ? .07 : .02); K.wall(at(u0), at(u1), y0 + .04, y0 + h, col, PLAIN, .07); K.wall(at(u0 + .17), at(u1 - .17), y0 + (col === WOOD ? 1.05 : .25), y0 + h - .2, pane, GLASS, .09); const g = L / 2 + (i ? .1 : -.1); K.wall(at(g - .025), at(g + .025), y0 + .85, y0 + 1.25, '#dfe2e0', PLAIN, .16); }
}
// The passage: you walk in from Otonabee College under the building and out onto the terrace. On the east side are the
// wooden doors to the college, a glazed nook with bicycles and a glass corner; on the west side the residence door.
function passage(K, solid, heightAt) {
  const D = -13.05, y = MAIN, wall = (a, b) => corrugated(K, a, b, y, SOFFIT), glass = { glass: GLAZE, frame: MULL, bay: 1.1 };
  flat(K, quad(N, P0 - .1, P1 + 1.7, D - .5, -1.95), y, '#cdc7ba'); K.wall(N(P0, D - .5), N(P1, D - .5), 5.8, y, CONC, PLAIN);
  // louvred wall west of the passage, between columns, and the glass bay set back beyond it
  K.wall(N(7.6, D + .4), N(P0, D + .4), 5.5, y, CONC, PLAIN); for (const [a, b] of [[13.5, 19.5], [19.5, P0]]) { K.wall(N(a, D + .4), N(b, D + .4), y, SOFFIT, '#6d7279', PLAIN); for (let h = y + .06; h < SOFFIT - .1; h += .21) K.wall(N(a, D + .4), N(b, D + .4), h, h + .12, '#a3a8ad', PLAIN, .06); }
  K.wall(N(7.6, D + 2.4), N(13.5, D + 2.4), 5.5, y, CONC, PLAIN); K.glazing(N(7.6, D + 2.4), N(13.5, D + 2.4), y, SOFFIT, { ...glass, glass: INNER }); wall(N(7.6, D), N(7.6, D + 2.4)); K.wall(N(13.5, D + 2.4), N(13.5, D), 5.5, SOFFIT, METAL, RIB); flat(K, quad(N, 7.6, 13.5, D, D + 2.4), SOFFIT, CEIL, -1); flat(K, quad(N, 7.6, 13.5, D, D + 2.4), y - .02, SLAB);
  for (const u of [7.6, 13.5, 19.5, P0, 31.4, P1]) K.beam(V(N(u, D + .25), 5.6), V(N(u, D + .25), SOFFIT + .1), .55, .5, SLAB);
  for (const v of [D + .25]) solid(quad(N, 31.1, 31.7, v - .28, v + .28), 6, SOFFIT);
  solid(quad(N, 31.15, 31.75, -2.15, -1.55), 6, SOFFIT);
  flat(K, quad(N, 13.5, P0, D - .15, D + .45), SOFFIT, CEIL, -1);
  // west side (faces east): ribbed metal with the residence door
  const w = v => N(P0, v); wall(w(D + .4), w(-6.2)); wall(w(-3.4), w(-2)); K.glazing(w(-6.2), w(-3.4), y, SOFFIT, { ...glass, bay: .93, bars: [y + 2.35] }); doors(K, w(-5.7), w(-3.9), y, 2.2, '#4a4f55', GLAZE, FRAME);
  dimEnd(K, P0 - 2, P0);
  // east side (faces west), north to south: corrugated metal over a gravel bed, then one run of glass with the college's
  // golden doors; measured from ClassFind's bridgetogzowski, whose camera stood near N(26.3, -14.4)
  const e = v => N(W1, v), S = -3;
  wall(e(-8.8), e(D + .3)); wall(N(W1, D + .3), N(P1, D + .3)); K.glazing(e(S), e(-8.8), y, SOFFIT, { ...glass, bay: 1.16, bars: [y + 2.6] }); wall(N(P1, S), e(S)); K.glazing(N(P1, -2), N(P1, S), y, SOFFIT, { ...glass, bay: 1 }); dimEnd(K, P1, P1 + 1.4);
  doors(K, e(-4.4), e(-6.8), y, 2.5, WOOD, GLAZE, MULL); K.wall(e(-5.4), e(-5.8), y + 2.85, y + 3.05, '#b8483c', PLAIN, .1);
  const bed = (u0, u1, v0, v1) => { K.cap(quad(N, u0, u1, v0, v1), y + .04, GRAVEL, RUBBLE); K.beam(V(N(u0, v0), y + .04), V(N(u0, v1), y + .04), .14, .14, KERB); K.beam(V(N(u0, v1), y + .04), V(N(u1, v1), y + .04), .14, .14, KERB); };
  bed(33.9, W1, D + .3, -8.5); bed(32.9, W1 - .1, -3.5, -2.5);
  // the glass screen from the wall to the column: only its frame is drawn, so you see the bicycles and terrace through it
  const scr = u => N(u, -2.35), us = [31.7, 33, 34.3, W1]; for (const u of us) K.beam(V(scr(u), y), V(scr(u), y + 2.7), .07, .07, MULL); for (const h of [.06, 2.7]) K.beam(V(scr(us[0]), y + h), V(scr(W1), y + h), .07, .07, MULL);
  K.beam(V(scr(31.85), y + 1.75), V(scr(32.85), y + 1.75), .04, .42, '#26353a'); for (const h of [1.63, 1.75, 1.87]) K.wall(N(31.92, -2.38), N(32.78, -2.38), y + h, y + h + .015, '#7fa3a6', PLAIN); solid(quad(N, 31.6, W1, -2.45, -2.25), 6, SOFFIT);
  for (let i = 0; i < 6; i++) { const u = 33.1 + i * .4, a = N(u, -1.75), b = N(u, -.75); K.beam(V(a, y), V(a, y + .85), .05, .05, RAIL); K.beam(V(b, y), V(b, y + .6), .05, .05, RAIL); K.beam(V(a, y + .85), V(b, y + .6), .05, .05, RAIL); }
  solid(quad(N, 32.2, 35.3, -1.95, -.6), 6, y + 1);
  { const at = (q, h) => V(N(32.35 + q * .14, -1.95 + q), y + h), red = '#a8443c', bar = (a, b, w = .045, c = red) => K.beam(at(...a), at(...b), w, w, c); // a parked bicycle
    for (const q of [.35, 1.4]) for (let i = 0; i < 10; i++) { const t = i * Math.PI / 5, r = t + Math.PI / 5; bar([q + Math.cos(t) * .33, .34 + Math.sin(t) * .33], [q + Math.cos(r) * .33, .34 + Math.sin(r) * .33], .04, '#2b2d30'); }
    for (const [a, b] of [[[.35, .34], [.6, .78]], [[.35, .34], [.8, .32]], [[.8, .32], [.6, .78]], [[.8, .32], [1.22, .85]], [[.6, .78], [1.22, .85]], [[1.18, 1], [1.4, .34]]]) bar(a, b); bar([.6, .78], [.55, .95]); bar([.42, .97], [.7, .97], .08, '#2b2d30'); bar([1.1, 1.02], [1.32, 1.04], .05, '#2b2d30'); }
  // notices pinned to the front column, as blank coloured sheets
  for (const [a, h, w, t, c] of [[.24, 1.5, .25, .4, '#22262c'], [.03, 1.7, .19, .25, '#e9e8e2'], [.03, 1.36, .19, .31, '#4f9a68'], [.24, 1.2, .24, .24, '#3f8fa8']]) K.wall(N(31.4 - .275, D + .02 + a + w), N(31.4 - .275, D + .02 + a), y + h, y + h + t, c, PLAIN, .012);
  // ceiling: panel joints and square lamps
  const line = (u0, v0, u1, v1) => flat(K, quad(N, u0, u1, v0, v1), SOFFIT - .012, '#2c2d30', -1); for (let u = P0 + 1.97; u < W1; u += 1.97) line(u - .012, D, u + .012, 0); for (let v = D + 2.17; v < 0; v += 2.17) line(P0, v - .012, W1, v + .012);
  for (const u of [28.45, 33.4]) for (const v of [-11, -6.6, -2.2]) { flat(K, quad(N, u - .36, u + .36, v - .36, v + .36), SOFFIT - .02, '#8b8c8a', -1); flat(K, quad(N, u - .27, u + .27, v - .27, v + .27), SOFFIT - .03, '#f1ede0', -1); }
  // two lamps with round globes beside the brick path
  for (const [x, z] of [[136.6, 58.6], [142.9, 70.2]]) { const g = heightAt(x, z), t = [-.87, -.49], p = (s, h) => [x + t[0] * s, g + h, z + t[1] * s]; K.beam(p(0, -.3), p(0, .55), .34, .34, LAMP); K.beam(p(0, .5), p(0, 3.3), .11, .11, LAMP); let q = p(0, 3.3); for (let i = 1; i <= 6; i++) { const f = i / 6 * Math.PI, r = p(.55 - .55 * Math.cos(f), 3.3 + .55 * Math.sin(f)); K.beam(q, r, .08, .08, LAMP); q = r; }
    const c = (s, h) => Array.from({ length: 8 }, (_, i) => [q[0] + Math.cos(i * .785) * s, q[2] + Math.sin(i * .785) * s]); K.prism(c(.09), q[1] - .12, q[1], LAMP, LAMP); K.prism(c(.17), q[1] - .2, q[1] - .12, '#f6f1e2', '#f6f1e2'); K.prism(c(.23), q[1] - .42, q[1] - .2, '#f6f1e2', '#f6f1e2'); K.prism(c(.15), q[1] - .52, q[1] - .42, '#f6f1e2', '#f6f1e2'); solid(c(.17).map(v => [x + (v[0] - q[0]), z + (v[1] - q[2])]), g, g + 3); }
}
// metal sheet with its waves running sideways, on a low concrete foot
const corrugated = (K, a, b, y0, y1, col = METAL) => { K.wall(a, b, y0 - .1, y0 + .14, CONC, PLAIN, .02); K.wall(a, b, y0 + .14, y1, col, PLAIN); for (let h = y0 + .2; h < y1 - .06; h += .12) K.wall(a, b, h, h + .045, '#abafb2', PLAIN, .012); };
// The second passage runs from the road side to the landing: a glass lobby to the north, a glass corner and blue ribbed
// metal to the south, four columns. Seen from the terrace in ClassFind's bridgetogzowski5; the lobby's doors are a guess.
function eastPassage(K, E, X, solid) {
  const y = MAIN, glass = { glass: GLAZE, frame: MULL, bay: 1.15, bars: [y + 2.35] }, n = v => E(Q0, v), s = v => E(Q1, v);
  K.prism(quad(E, Q0 - .1, Q1 + .1, X - .6, 1.6), 5.8, y + .1, '#cdc7ba', '#cdc7ba'); flat(K, quad(E, -11.5, Q1, X - .12, .12), SOFFIT - .01, CEIL, -1);
  K.glazing(n(-.6), E(-11.5, -.6), y, SOFFIT, glass); K.wall(E(-11.5, -.6), E(-11.5, 0), y, SOFFIT, METAL, RIB);
  corrugated(K, n(X), n(-6.4), y, SOFFIT); K.glazing(n(-6.4), n(-.6), y, SOFFIT, glass); doors(K, n(-4.6), n(-2.8), y, 2.2, '#4a4f55', GLAZE, FRAME);
  K.glazing(s(-2), s(-5.6), y, SOFFIT, glass); corrugated(K, s(-5.6), s(X), y, SOFFIT, BLUE);
  for (const u of [Q0, Q1]) for (const v of [X + .27, -.55]) { K.beam(V(E(u, v), 5.6), V(E(u, v), SOFFIT + .1), .5, .5, SLAB); solid(quad(E, u - .25, u + .25, v - .25, v + .25), 6, SOFFIT); }
  for (const v of [-9.5, -4]) flat(K, quad(E, -6.1, -5.8, v - .5, v + .5), SOFFIT - .02, '#f1ede0', -1);
}
const dimEnd = (K, a, b) => K.glazing(N(b, -2), N(a, -2), MAIN, SOFFIT, { glass: INNER, frame: METAL, bay: 1.4, bars: [MAIN + 2.2] }); // glass round the passage's corners on the terrace

export function buildGzowski({ building, heightAt, material }) {
  const K = new Kit(), D = -13.05, solids = [], solid = (r, base, top) => solids.push({ rings: [ringOut(r)], base, top });
  // ---- north slab: two yellow blocks with a glass gap and a balcony between them
  const parts = [[0, 35.6, 'northW'], [43, 75.1, 'northE']];
  for (const [u0, u1, key] of parts) {
    yellow(K, N(u1, 0), N(u0, 0), ROWS[key]); yellow(K, N(u0 && 43.2, D), N(u0 ? u1 : P1, D), [...ROWS[key]].reverse());
    for (const [a, b] of [[N(u0, 0), N(u0, D)], [N(u1, D), N(u1, 0)]]) { K.wall(a, b, BAND, TOP, DARK, PLAIN); for (const f of [1, 2]) K.wall(a, b, BAND + f * 2.95 - .03, BAND + f * 2.95 + .03, '#474b53', PLAIN, .02); }
    flat(K, quad(N, u0, u1, D, 0), TOP, ROOF);
  }
  band(K, N(75.1, 0), N(0, 0)); band(K, N(0, D), N(75.1, D)); K.wall(N(0, 0), N(0, D), SOFFIT, BAND, METAL, PLAIN); K.wall(N(75.1, D), N(75.1, 0), SOFFIT, BAND, METAL, PLAIN);
  for (const [a, b] of [[0, P0], [P1 + 1.7, 75.1]]) flat(K, quad(N, a, b, -2, 0), SOFFIT, CEIL, -1); flat(K, quad(N, P0, P1 + 1.7, D - .15, 0), SOFFIT, CEIL, -1); K.wall(N(0, D), N(75.1, D), SOFFIT, SOFFIT + .5, NAVY, PLAIN, .13);
  flat(K, quad(N, 35.6, 43, D, -7), TOP, ROOF); curtain(K, N(43, -7), N(35.6, -7), BAND, TOP); K.wall(N(P1, D), N(43.2, D), BAND, TOP, METAL, PLAIN); curtain(K, N(P1, D), N(43.2, D), BAND, TOP, 1.45);
  flat(K, quad(N, 35.6, 43, -7, 0), BAND + .02, SLAB);
  const balc = (F, u0, u1, v) => { K.prism(quad(F, u0, u1, -.1, v), BAND - .25, BAND + .15, SLAB, SLAB); rail(K, F(u0, v - .1), F(u1, v - .1), BAND + .15); rail(K, F(u0, 0), F(u0, v - .1), BAND + .15); rail(K, F(u1, 0), F(u1, v - .1), BAND + .15); };
  balc(N, 34.6, 43.4, 1.9);
  // under the band: recessed glass on two levels, columns standing in front
  const dim = (F, u0, u1, v, y0, y1) => K.glazing(F(u1, v), F(u0, v), y0, y1, { glass: INNER, frame: METAL, bay: 2.3, bars: [y0 + 2.2], w: .09 });
  dim(N, 0, P0 - 2, -2, MAIN, SOFFIT); dim(N, P1 + 1.4, 75.1, -2, MAIN, SOFFIT); dim(N, 0, 66, -1.2, LOW - .5, 6.35);
  K.wall(N(75.1, D), N(75.1, -2), MAIN - 3, SOFFIT, METAL, RIB); K.wall(N(0, -2), N(0, D), LOW, SOFFIT, SLAB, PLAIN);
  for (const [a, b] of [[0, 7.6], [43, 75.1]]) { K.wall(N(a, D), N(b, D), 3.5, 7.4, CONC, PLAIN); K.glazing(N(a, D), N(b, D), 7.4, SOFFIT, { glass: GLAZE, frame: METAL, bay: 2.3 }); }
  passage(K, solid, heightAt);
  for (let u = 1.9; u < 75; u += 5.9) K.beam(V(N(u, -1.85), MAIN), V(N(u, -1.85), SOFFIT), .5, .5, SLAB);
  solid(quad(N, P1 - .1, 75.1, D, -1.6), LOW, TOP); solid(quad(N, W1, P1, D + .3, -3), LOW, TOP); solid(quad(N, P0, P1, D, -1.6), LOW, 6.5); solid(quad(N, P0, P1, D, -1.6), 14, TOP);
  // glass stair at the west end, a little taller, and the rooftop machine room
  const st = quad(N, -1.7, 6, -13.2, -7.7); flat(K, st, 24.4, WHITE); K.prism(quad(N, -2.1, 0, -7.75, -7.35), 4, 24.6, WHITE, WHITE); curtain(K, N(-1.6, -7.7), N(-1.6, -13.2), 4.8, 24.2, 1.3); K.wall(N(-1.6, -7.7), N(-1.6, -13.2), 24.1, 24.45, WHITE, PLAIN, .1); curtain(K, N(-1.6, -13.2), N(6, -13.2), BAND, 24.4, 1.3);
  curtain(K, N(-1.6, -13.2), N(0, -13.2), 4.8, BAND, .9); solid(quad(N, -1.7, 0, -13.2, -7.7), LOW, 24.4); K.prism(quad(N, 42.5, 53.6, -10, -6.7), TOP, 26.1, METAL, WHITE, RIB);
  for (const [z0, z1, y] of [[75.5, 79.3, 10.1], [79.3, 83, 23.9], [83, 86.8, 9.5]]) K.prism([[184.8, z0], [187, z0], [187, z1], [184.8, z1]], 5.5, y, y > 20 ? DARK : METAL, ROOF); // the link to the east slab
  solid([[184.8, 75.5], [187, 75.5], [187, 86.8], [184.8, 86.8]], 6, 10);

  // ---- east slab: u = 0 at z 97.3; the north end carries the tall white penthouse
  const X = -12.65, U0 = -25.6; // u at the slab's north end
  yellow(K, E(23.6, 0), E(-9, 0), ROWS.eastN); yellow(K, E(58.7, 0), E(28.1, 0), ROWS.eastS); K.wall(E(-9, 0), E(-11.5, 0), SOFFIT, TOP, METAL, RIB); K.wall(E(-11.5, 0), E(U0, 0), MAIN - 1, TOP, METAL, RIB);
  // the road side: a white ribbed tower to the ground, a thin glass strip, then yellow broken by a full-height glass joint
  const T1 = -19.5, G1 = -17.9, J0 = 23.6, J1 = 26.2; K.wall(E(U0, X), E(T1, X), 5.5, 27.2, WHITE, RIB, .05); K.wall(E(T1, X), E(T1, X + 4), TOP, 27.2, WHITE, RIB); K.cap(quad(E, U0, T1, X, X + 4), 27.2, ROOF); K.wall(E(T1, X + 4), E(U0, X + 4), TOP, 27.2, WHITE, RIB);
  for (const [u, y, w, h] of [[-23.6, 8.2, 1.1, 1.2], [-22, 11.2, .9, 2], [-24.2, 14.6, 1.8, 1], [-21.9, 17.4, 1, 1.3], [-24, 19.6, .6, 2], [-22.2, 22.2, 1.4, 1]]) { K.wall(E(u, X), E(u + w, X), y, y + h, FRAME, PLAIN, .08); K.wall(E(u + .07, X), E(u + w - .07, X), y + .07, y + h - .07, PANE, GLASS, .1); }
  curtain(K, E(T1, X), E(G1, X), 5.6, TOP, .8); curtain(K, E(J0, X), E(J1, X), BAND, TOP, 1.3);
  yellow(K, E(G1, X), E(J0, X), ROWS.eastN); yellow(K, E(J1, X), E(58.7, X), ROWS.eastS);
  band(K, E(58.7, 0), E(-9, 0)); band(K, E(G1, X), E(58.7, X));
  for (const [a, b] of [[E(23.6, 0), E(23.6, -6)], [E(28.1, -6), E(28.1, 0)]]) K.wall(b, a, BAND, TOP, DARK, PLAIN);
  curtain(K, E(28.1, -6), E(23.6, -6), BAND, TOP, 1.1); flat(K, quad(E, 23.6, 28.1, -6, 0), BAND + .02, SLAB); balc(E, 21.7, 30, 2.6);
  flat(K, quad(E, U0, 23.6, X, 0), TOP, ROOF); flat(K, quad(E, 28.1, 58.7, X, 0), TOP, ROOF); flat(K, quad(E, 23.6, 28.1, X, -6), TOP, ROOF);
  K.wall(E(U0, 0), E(U0, X), 5.5, TOP, METAL, RIB); K.wall(E(58.7, X), E(58.7, 0), BAND, TOP, DARK, PLAIN); K.wall(E(58.7, X), E(58.7, 0), SOFFIT, BAND, METAL, PLAIN);
  K.prism(quad(E, U0 + .1, -1, X + .2, -.6), TOP, 28.85, WHITE, ROOF, RIB); K.prism(quad(E, -27.1, -22.2, -5, 0), 5.5, 27.3, WHITE, ROOF, RIB); // penthouse and lift tower
  K.wall(E(-8, -.6), E(-12, -.6), 25.6, 27.2, '#7d8388', PLAIN, .05); for (const [u, v, h] of [[-3, -3, 32], [-20, -8, 31.5], [-18, -4, 31]]) K.beam(V(E(u, v), 28.8), V(E(u, v), h), .1, .1, RAIL);
  K.prism(quad(E, 1, 6.2, -7.5, -3), TOP, 27, METAL, METAL, RIB); K.prism(quad(E, 25, 38.8, -9.7, -6.2), TOP, 26, WHITE, WHITE, RIB);
  dim(E, Q1, 58.7, -2, MAIN, SOFFIT); flat(K, quad(E, Q1, 58.7, -2, 0), SOFFIT, CONC, -1); eastPassage(K, E, X, solid); K.wall(E(58.7, X), E(58.7, -2), 6, SOFFIT, METAL, RIB); for (const [a, b] of [[U0, Q0], [Q1, 58.7]]) { const c = Math.max(a, G1), v = X + 1.5; K.wall(E(c, v), E(b, v), 5.6, SOFFIT, '#7b8187', RIB); K.wall(E(c, v), E(b, v), 5.6, 7, CONC, PLAIN, .05); flat(K, quad(E, c, b, X, v), SOFFIT - .01, CEIL, -1); K.wall(E(c, X), E(c, v), 5.6, SOFFIT, METAL, RIB); K.wall(E(b, v), E(b, X), 5.6, SOFFIT, METAL, RIB);
    for (let u = c + 1.2; u < b - .6; u += 5.9) K.beam(V(E(u, X + .35), 5.4), V(E(u, X + .35), SOFFIT), .5, .5, SLAB); }
  for (let u = 17.05; u < 58; u += 7.35) K.beam(V(E(u, -.5), 5), V(E(u, -.5), SOFFIT), .5, .5, SLAB);
  solid(quad(E, U0, Q0, X, -.6), 6, TOP); solid(quad(E, Q1, 58.7, X, -1.6), 6, TOP); solid(quad(E, Q0, Q1, X, 0), 14, TOP); solid(quad(E, -27.1, U0, -5, 0), 6, 27);
  // glass stair at the south end
  const se = [E(63.2, X - .1), E(63.2, X + 7), E(58.7, X + 7)]; flat(K, quad(E, 58.7, 63.2, X - .1, X + 7), TOP, WHITE); curtain(K, se[0], se[1], 6.3, TOP, 1.4); curtain(K, se[1], se[2], 6.3, TOP, 1.4); curtain(K, E(58.7, X - .1), se[0], 6.3, TOP, 1.4);
  for (let y = 8.8; y < TOP; y += 2.95) K.prism(quad(E, 58.7, 63.3, X - .2, X + 7.1), y, y + .35, WHITE, WHITE); for (const v of [X - .2, X + 6.8]) K.prism(quad(E, 63, 63.4, v, v + .3), 5.5, TOP + .15, WHITE, WHITE); K.prism(quad(E, 58.7, 63.4, X - .2, X + 7.1), TOP - .1, TOP + .15, WHITE, WHITE); solid(quad(E, 58.7, 63.3, X - .1, X + 7), 6, TOP);
  // the glass lounge box in front, half ribbed metal, half glass, with its balcony
  const bx = quad(E, .8, 16.1, 0, 4.2); flat(K, bx, 14.75, WHITE); K.wall(E(.8, 4.2), E(.8, 0), MAIN - .5, 14.75, METAL, RIB); K.wall(E(3.4, 4.2), E(.8, 4.2), MAIN - .5, 14.75, METAL, RIB);
  curtain(K, E(16.1, 4.2), E(8.9, 4.2), MAIN, 14.6, 1.05, 1.9); curtain(K, E(16.1, 0), E(16.1, 4.2), MAIN, 14.6, 1.05, 1.9); curtain(K, E(8.9, 3), E(3.4, 3), MAIN, 14.6, 1.4, 3.9); K.wall(E(8.9, 4.2), E(3.4, 4.2), 14.1, 14.75, WHITE, PLAIN);
  K.wall(E(16.1, 4.2), E(8.9, 4.2), 14.55, 14.78, WHITE, PLAIN, .06); K.prism(quad(E, 1, 9.8, 3, 7.2), 10.35, 10.8, SLAB, SLAB); for (const [a, b] of [[E(1, 7.1), E(9.8, 7.1)], [E(1, 4.2), E(1, 7.1)], [E(9.8, 4.2), E(9.8, 7.1)]]) rail(K, a, b, 10.8);
  solid(bx, 7, 14.7);

  // ---- low wings: the dining hall to the north, classrooms to the east
  { // the dining hall: glass from floor to roof under a thin white edge
    const r = quad(N, P1, 61.6, -23.7, D + .1); flat(K, r, 10.3, WHITE); r.forEach((a, i) => { const b = r[(i + 1) % r.length]; K.wall(a, b, 5.5, 6.95, CONC, PLAIN); K.glazing(a, b, 6.95, 10, { glass: GLAZE, frame: MULL, bay: 1.3, bars: [9.1], push: .03 }); K.wall(a, b, 9.95, 10.35, WHITE, PLAIN, .12); }); solid(r, 6, 10.3); } { // the low classroom wing: blank white ribbed metal on a concrete foot
    const r = quad(E, -.1, 23.1, -24.9, X - .05); flat(K, r, 9.5, ROOF); r.forEach((a, i) => { const b = r[(i + 1) % r.length]; K.wall(a, b, 5.4, 9.5, WHITE, RIB); K.wall(a, b, 5.4, 6.95, CONC, PLAIN, .05); K.wall(a, b, 9.3, 9.6, METAL, PLAIN, .08); }); solid(r, 6, 9.5); }

  // ---- terraces: concrete along the north side, a landing with stairs down, turf along the east side
  const edge = (a, b, y0, y1, h0 = null) => { const L = len(a, b), n = Math.ceil(L / 4); for (let i = 0; i < n; i++) { const p = along(a, b, L * i / n), q = along(a, b, L * (i + 1) / n), t = y0 + (y1 - y0) * i / n, s = y0 + (y1 - y0) * (i + 1) / n; K.beam(V(p, t - .28), V(q, s - .28), .3, .56, SLAB); if (h0 !== null) K.prism(ringOut([p, q, [q[0] + .02, q[1] - .25], [p[0] + .02, p[1] - .25]]), h0, Math.min(t, s) - .4, CONC, CONC); } };
  const lip = u => 2.45 - u * .0085, nt = ringOut([N(-3.2, -2), N(66.4, -2), N(66.4, lip(66.4)), N(-3.2, lip(-3.2))]);
  flat(K, nt, MAIN, SLAB); flat(K, nt, MAIN - .5, CONC, -1); edge(N(-3.2, lip(0)), N(66.4, lip(66.4)), MAIN + .02, MAIN + .02); rail(K, N(-3.2, 2.3), N(66.4, 1.75), MAIN);
  for (let u = 2; u < 66; u += 7.35) K.beam(V(N(u, 2), 1.4), V(N(u, 2), 6.4), .45, .45, SLAB); K.wall(N(-3.2, 2.4), N(-3.2, -2), 2, MAIN, CONC, PLAIN); K.wall(N(-.2, -1.2), N(-.2, 2.4), 2, 6.4, CONC, PLAIN);
  const lt = [[176.4, 88], [189.2, 88], [189.2, 101.7], [170.3, 101.7], [170.3, 95.6], [176.4, 94.3]]; K.prism(lt, MAIN - .5, MAIN + .02, SLAB, SLAB); // landing
  solid(lt, 1, 6.5); solid(quad(N, -3.2, 0, -2, 2.4), 1, 6.5); // nobody walks in under the landing or the terrace's closed end
  const et = [[178.2, 101.6], [189.6, 101.6], [190, 126.6], [180.5, 126.6]]; K.prism(et, MAIN - .5, MAIN + .05, SLAB, TURF);
  K.wall([183.4, 126.2], [182.6, 101.8], 1.6, 6.4, INNER, GLASS); K.glazing([183.4, 126.2], [182.6, 101.8], LOW, 6.36, { glass: INNER, frame: METAL, bay: 2.2, bars: [4.5], push: .03 }); K.glazing([182.6, 101.8], [170.8, 101.2], LOW, 6.36, { glass: INNER, frame: METAL, bay: 2.2, bars: [4.5] });
  for (const z of [103.5, 109, 114.5, 120, 125]) K.beam([178.75 + (z - 101.6) * .092, 1.5, z], [178.75 + (z - 101.6) * .092, 6.4, z], .45, .45, SLAB);
  solid([[182.6, 101.8], [188, 101.8], [188, 126.2], [183.4, 126.2]], LOW, 6.4);
  edge([178.25, 101.6], [180.5, 126.6], MAIN + .06, MAIN + .06); rail(K, [178.4, 101.7], [180.6, 126.4], MAIN + .05); rail(K, [170.5, 101.6], [178.3, 101.6], MAIN);
  rail(K, [176.5, 92], [176.5, 94.4], MAIN); rail(K, [176.4, 94.5], [170.5, 95.7], MAIN);
  // stairs down to the lawn, 24 broad steps with a solid sloping side
  const S0 = [170.3, 98.6], S1 = [165.2, 99.1], n = 22; for (let i = 0; i < n; i++) { const a = along(S0, S1, len(S0, S1) * i / n), b = along(S0, S1, len(S0, S1) * (i + 1) / n), y = MAIN - (MAIN - 3.45) * (i + .5) / n; K.beam(V(a, y - .2), V(b, y - .2), 6, .4, i % 2 ? SLAB : '#cbc3b4'); }
  for (let i = 0; i < 6; i++) { const a = along(S0, S1, len(S0, S1) * i / 6), b = along(S0, S1, len(S0, S1) * (i + 1) / 6); solid([[a[0], a[1] - 3], [a[0], a[1] + 3], [b[0], b[1] + 3], [b[0], b[1] - 3]], 1, MAIN - 3.44 * (i + 1) / 6 - .3); }
  for (const o of [-3, 3]) { K.beam([170.3, 6.4, 98.6 + o], [165, 3, 99.1 + o], .25, 1.1, SLAB); rail(K, [170.3, 98.6 + o], [165.2, 99.1 + o], MAIN, 3.5); }
  // retaining walls: along the ramp west of the terrace, beside the stairs, and the long wedge closing the court to the south
  const ret = (a, b, ya, yb, top = 0) => { const L = len(a, b), k = Math.ceil(L / 3); for (let i = 0; i < k; i++) { const p = along(a, b, L * i / k), q = along(a, b, L * (i + 1) / k), t = f => ya + (yb - ya) * f / k, d = [-(b[1] - a[1]) / L * .15, (b[0] - a[0]) / L * .15], c = s => [p, q].map(w => [w[0] + d[0] * s, w[1] + d[1] * s]), [A, B] = c(1), [C, Dd] = c(-1); solid([A, B, Dd, C], 1, Math.min(t(i), t(i + 1)));
    for (const [u, v, m] of [[A, B, 1], [C, Dd, -1]]) K.quad(V(u, .8), V(v, .8), V(v, t(i + 1)), V(u, t(i)), [d[0] * m, 0, d[1] * m], CONC, PLAIN); K.quad(V(A, t(i)), V(B, t(i + 1)), V(Dd, t(i + 1)), V(C, t(i)), [0, 1, 0], SLAB); }
    if (top) rail(K, a, b, ya, yb); const e = [(b[0] - a[0]) / L, 0, (b[1] - a[1]) / L]; for (const [w, y, m] of [[a, ya, -1], [b, yb, 1]]) { const d = [-e[2] * .15, e[0] * .15]; K.quad([w[0] + d[0], .8, w[1] + d[1]], [w[0] - d[0], .8, w[1] - d[1]], [w[0] - d[0], y, w[1] - d[1]], [w[0] + d[0], y, w[1] + d[1]], e.map(v => v * m), CONC, PLAIN); } };
  ret([82, 93], [107, 92.8], 2.7, 6.9); ret([180.6, 126.6], [147, 131.2], 7.2, 5, 1); ret([170.3, 95.5], [153.2, 96.5], 6.5, 3.6);

  building.rings = [quad(N, 0, P0, D, -1.6)]; building.base = LOW; building.top = TOP; building.clears = [[106, 74, 190, 128, 12], [186, 66, 214, 162, 12]];
  const m = K.mesh(material); m.userData.solids = solids; return m;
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

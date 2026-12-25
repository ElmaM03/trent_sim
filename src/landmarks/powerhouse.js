// Stan Adamson Power House (1921) and the dam it belongs to: the yellow-brick turbine hall with its tall arched windows, the
// intake deck behind it, the nine-bay dam across the Otonabee, the fenced substation and the old foundation on the west bank.
// Outline, levels and roof: raw 2025 LiDAR. Layout: aerial view. Brick, arches, cornice, railings and deck: photos by the builder
// (Maple Reinders), Peterborough Utilities and Trent Heritage. Guessed: exact window sizes, the south door, substation details.
// The walkable surfaces are own plazas and decks in tools/bake_world.py.
import { Kit, GLASS, RIB, RUBBLE, BOARD, ringOut } from './kit.js';

const BRICK = '#cdb789', BRICK2 = '#dcc89d', BAND = '#4a4038', COPE = '#38393a', ROOF = '#e9e8e2', CONC = '#c3bcab', CONC2 = '#a9a292', WET = '#7f7a6d', GLAZE = '#3f5157', FRAME = '#2f3a3c', RAIL = '#aeb6b7', YEL = '#d8b64a', GRATE = '#6d787a', WATER = '#4d7f90', FOAM = '#dfebec', STEEL = '#8d989b', WHITE = '#e8e9e5', FENCE = '#858c8c', BLUE = '#4d78a8', LOG = '#6b5a45';
const DOWN = -3.7, UPPER = -.45, TERR = .3, DECK = 1.5, PAD = 1.55; // river below the dam, river above it, intake deck, dam deck, yard
const B = [-4.7, -14, 5.3, 14.7], TOP = 6.05, ARCH = [-6.9, -2.9, 1.1, 5.1, 9.1];
export const O = [-410, 682], W = (u, v) => [O[0] + .92205 * u + .38703 * v, O[1] - .38703 * u + .92205 * v];

export function buildPowerHouse({ building, material, heightAt }) {
  const K = new Kit(), solids = [], solid = (ring, base, top) => solids.push({ rings: [ringOut(ring)], base, top });
  const P = (u, v, y) => { const p = W(u, v); return [p[0], y, p[1]]; }, rect = (u0, v0, u1, v1) => [W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)];
  const box = (u0, v0, u1, v1, y0, y1, side, top = side, kind) => K.prism(rect(u0, v0, u1, v1), y0, y1, side, top, kind);
  const flat = (u0, v0, u1, v1, y, col, kind) => K.cap(ringOut(rect(u0, v0, u1, v1)), y, col, kind);

  // ---- the turbine hall
  const [u0, v0, u1, v1] = B, runs = { w: [W(u0, v1), W(u0, v0)], e: [W(u1, v0), W(u1, v1)], n: [W(u0, v0), W(u1, v0)], s: [W(u1, v1), W(u0, v1)] };
  const strip = (r, s0, s1, y0, y1, col, kind, push) => { const [a, b] = r, L = Math.hypot(b[0] - a[0], b[1] - a[1]), at = s => [a[0] + (b[0] - a[0]) * s / L, a[1] + (b[1] - a[1]) * s / L]; K.wall(at(s0), at(s1), y0, y1, col, kind, push); };
  const arch = (r, s, w, y0, y1) => {
    const shape = (h, sill, top) => { const q = [[s - h, sill], [s + h, sill]]; for (let i = 0; i <= 10; i++) { const t = Math.PI * i / 10; q.push([s + h * Math.cos(t), top - h + h * Math.sin(t)]); } return q; };
    const h = w / 2, edge = d => y1 - h + Math.sqrt(Math.max(0, h * h - d * d));
    K.panel(...r, shape(h + .24, y0 - .02, y1 + .24), BRICK2, 0, .1, .05); K.panel(...r, shape(h, y0, y1), GLAZE, GLASS, .02, .07);
    for (const d of [-h * .6, -h * .2, h * .2, h * .6]) strip(r, s + d - .035, s + d + .035, y0, edge(d), FRAME, 0, .1);
    for (let y = y0 + .04; y < y1 - .3; y += .72) { const e = y > y1 - h ? Math.sqrt(Math.max(0, h * h - (y - y1 + h) ** 2)) : h; strip(r, s - e, s + e, y - .035, y + .035, FRAME, 0, .11); }
    strip(r, s - h - .25, s + h + .25, y0 - .2, y0, CONC, 0, .12);
  };
  for (const k in runs) { K.wall(...runs[k], k === 'e' || k === 's' ? TERR - .3 : -1.4, TOP, BRICK); }
  const loop = [W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)], line = [...loop, loop[0]];
  K.ledge(line, 0, .3, 4.85, 5.12, BAND); K.ledge(line, 0, .14, 4.68, 4.85, BAND); K.ledge(line, -.3, .1, TOP, TOP + .13, COPE);
  flat(u0 + .3, v0 + .3, u1 - .3, v1 - .3, 5.72, ROOF); { const i = [W(u0 + .3, v0 + .3), W(u0 + .3, v1 - .3), W(u1 - .3, v1 - .3), W(u1 - .3, v0 + .3)]; i.forEach((a, j) => K.wall(a, i[(j + 1) % 4], 5.7, TOP, COPE)); }
  for (const c of ARCH) { arch(runs.w, v1 - c, 2.5, -.95, 4.2); arch(runs.e, c - v0, 2.5, .75, 4.2); }
  arch(runs.n, 4.4, 2.5, -.6, 4.2); arch(runs.s, 5.4, 2.4, .8, 4.2);
  strip(runs.s, 1.6, 2.7, TERR, 2.5, FRAME, 0, .06); strip(runs.w, 24.7, 25.6, -1.2, .6, FRAME, 0, .06);
  for (const s of [.7, 27.9]) strip(runs.w, s, s + .12, -1.2, 4.7, BAND, 0, .1); strip(runs.e, 27.2, 27.32, TERR, 4.7, BAND, 0, .1);
  // concrete base standing in the river, with the narrow railed ledge under the windows
  box(u0 - .9, v0 - .9, u0, v1, -5, -1.4, CONC2, CONC); box(u0, v0 - .9, u1, v0, -5, -1.4, CONC2, CONC); box(u0 - .95, v0 - .95, u1, v1, -5, DOWN + .45, WET);
  for (const v of [-9.6, 0, 9.6]) strip([W(u0 - .9, v1), W(u0 - .9, v0)], v1 - v - 2.6, v1 - v + 2.6, -5, -2.6, '#2c3a3e', 0, .05); // draft tube mouths
  solid(rect(u0 - .9, v0 - .9, u1, v1), -5, TOP + 40);

  // ---- railings: posts every 2 m, two bars; each one also stops the player
  const rail = (a, b, y, col = RAIL, stop = true) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 2.2)), at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (const h of [1.06, .55]) K.beam(P(...a, y + h), P(...b, y + h), .07, .07, col);
    for (let i = 0; i <= n; i++) { const p = at(i / n); K.beam(P(...p, y), P(...p, y + 1.06), .07, .07, col); }
    if (stop) { const n1 = [(b[1] - a[1]) / L * .08, -(b[0] - a[0]) / L * .08]; solid([W(a[0] + n1[0], a[1] + n1[1]), W(b[0] + n1[0], b[1] + n1[1]), W(b[0] - n1[0], b[1] - n1[1]), W(a[0] - n1[0], a[1] - n1[1])], y, y + 2.6); }
  };
  rail([u0 - .8, v0 - .8], [u0 - .8, v1], -1.4, RAIL, false);

  // ---- intake deck behind the hall: three bays of dark water under grates
  const HOLES = [[[15.3, -12.8], [19.8, -12.8], [19.8, -7], [15.3, -7]], [[15.3, -5.2], [19.8, -5.2], [19.8, .6], [15.3, .6]], [[12.4, 5.4], [19.8, 3.4], [19.8, 14.4], [12.4, 12.3]]];
  const slab = (ring, y) => K.cap(ringOut(ring.map(p => W(...p))), y, CONC);
  slab([[5.3, -15], [15.3, -15], [15.3, 2.5], [12.4, 3.3], [12.4, 16.1], [5.3, 16.1]], TERR);
  slab([[15.3, -15], [20, -15], [20, -12.8], [15.3, -12.8]], TERR); slab([[15.3, -7], [20, -7], [20, -5.2], [15.3, -5.2]], TERR);
  slab([[15.3, .6], [20, .6], [20, 3.35], [15.3, 4.62]], TERR); slab([[12.4, 3.3], [15.3, 2.5], [15.3, 4.62], [12.4, 5.4]], TERR); slab([[12.4, 12.3], [20, 14.46], [20, 16.1], [12.4, 16.1]], TERR);
  K.wall(W(5.3, -15), W(20, -15), -5, TERR, CONC2);
  for (const h of HOLES) {
    const r = h.map(p => W(...p)); K.cap(ringOut(r), UPPER, WATER);
    const c = ringOut(r).reverse(); c.forEach((a, i) => K.wall(a, c[(i + 1) % c.length], UPPER - .1, TERR, WET));
    h.forEach((a, i) => { if (i !== 1) rail(a, h[(i + 1) % h.length], TERR, RAIL, false); }); solid(r, TERR, 4.2);
  }
  for (const [a, b, c, d] of [[10.7, -12.8, 15.2, -7], [10.7, -5.2, 15.2, .6], [8.6, 6.4, 12.3, 12]]) {
    flat(a, b, c, d, TERR + .03, GRATE, RIB); const m = [a + (c - a) * .65, (b + d) / 2]; box(m[0] - .6, m[1] - .6, m[0] + .6, m[1] + .6, TERR, TERR + .3, CONC, '#4c4a40');
    K.beam(P(m[0] - .45, m[1], TERR + .36), P(m[0] + .45, m[1], TERR + .36), .5, .12, YEL);
  }
  rail([5.4, -14.9], [20, -14.9], TERR);
  // the long wall that splits the tailrace from the spillway
  box(-9.4, -17.7, 19.6, -16.2, -5, -2.18, CONC2, CONC); box(15.1, -19, 19.6, -17.6, -5, .6, CONC2, CONC); box(-10.4, 14, -4.8, 15.2, -5, -.2, CONC2, CONC); rail([-10.3, 14.6], [-5.6, 14.6], -.2, YEL, false);

  // ---- the dam
  box(19.5, -84, 26.1, -18, .55, DECK, CONC2, CONC); box(20, -18, 27.5, 16.2, .2, DECK, CONC2, CONC); K.wall(W(26.1, -84), W(26.1, -18), -2, .55, WET);
  { const r = ringOut(rect(20.4, -84, 25.8, -18)); r.forEach((a, i) => K.wall(a, r[(i + 1) % 4], -5, .55, WET)); } box(20.3, -18, 27.2, 16.2, -5, .2, WET);
  const EDGE = [-83.2, -73.2, -65.5, -57.8, -49.9, -41.9, -34, -26, -18.3];
  for (const v of EDGE.slice(1, -1)) { // piers: tall at the deck, stepping down to a sheer face; rounded noses upstream
    const a = v - .95, b = v + .95, side = [[19.6, 1.05], [18.2, 1.0], [18.1, -.05], [15.6, -1.4], [15.6, -5], [19.6, -5]];
    for (const [q, n] of [[a, -1], [b, 1]]) { const d = [.38703 * n, 0, .92205 * n], S = side.map(([u, y]) => P(u, q, y)); for (let i = 1; i < 5; i++) K.tri(S[0], S[i], S[i + 1], d, CONC2); }
    for (let i = 0; i < 4; i++) { const [p, y] = side[i], [q, z] = side[i + 1]; K.quad(P(p, a, y), P(q, a, z), P(q, b, z), P(p, b, y), [-.92205 * .7, .7, .38703 * .7], i === 1 || i === 3 ? CONC2 : CONC); }
    K.prism([[26, a], [26.7, a + .12], [27.2, v], [26.7, b - .12], [26, b]].map(p => W(...p)), -2, 1.42, CONC2, CONC);
  }
  for (let i = 0; i < 8; i++) { // the bays: three are open and spilling, the rest are closed with timber logs
    const a = EDGE[i] + .95, b = EDGE[i + 1] - .95, r = [W(20.1, b), W(20.1, a)];
    if (i < 3) { let p = [20, .35]; for (const q of [[18.6, .1], [17.2, -1], [16, -2.7], [15, -3.55]]) { K.quad(P(p[0], a, p[1]), P(p[0], b, p[1]), P(q[0], b, q[1]), P(q[0], a, q[1]), [-.6, .8, .25], q[0] > 18 ? '#a9ccd0' : FOAM); p = q; } }
    else { K.wall(...r, -5, .55, LOG, BOARD); K.wall(...r, -5, -3.3, WET, 0, .1); }
  }
  let sd = 9; const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 80; i++) { // broken white water drifting off the open bays
    const d = rnd() ** 1.5, u = 14.6 - d * 30, v = -71 + d * 5 + (rnd() - .5) * (16 + d * 10), l = .5 + rnd() * 1.5, w = .1 + rnd() * .17, c = W(u, v), y = Math.max(...[[u - l, v], [u + l, v], [u, v - w], [u, v + w]].map(p => heightAt(...W(...p)))) + .07;
    if (v < -80 || c[0] < -455 && c[1] < 612) continue; K.cap(ringOut([0, 1, 2, 3, 4, 5, 6, 7].map(k => W(u + l * Math.cos(k * .785), v + w * Math.sin(k * .785) * (.8 + .4 * rnd())))), y, FOAM);
  }
  flat(22.4, -64.6, 23.1, -19.4, DECK + .02, '#3c4446'); for (const v of EDGE.slice(2, -1)) flat(22.3, v - .6, 23.2, v + .6, DECK + .03, CONC); flat(19.9, -65, 22.3, -19, DECK + .015, '#b2bdbf');
  for (const u of [23.4, 24.6]) K.beam(P(u, -83, DECK + .03), P(u, 16, DECK + .03), .09, .08, '#7b5a42'); // rails of the old log-lifter
  rail([19.6, -83.9], [19.6, -17.9], DECK, YEL); rail([26, -83.9], [26, -18.1], DECK); rail([27.4, -17.9], [27.4, 16.2], DECK); rail([20.1, -14.8], [20.1, 16], DECK); rail([19.6, -17.9], [20.1, -14.8], DECK);
  box(19.8, -71, 22.4, -65.8, DECK, 4.7, WHITE, '#f3f3ef', RIB); solid(rect(19.8, -71, 22.4, -65.8), DECK, 5);
  box(20.4, -4.9, 21.4, 2, DECK, 2.9, LOG, LOG, BOARD); box(20.4, 2.4, 21.4, 14.8, DECK, 2.95, LOG, LOG, BOARD); solid(rect(20.3, -5, 21.5, 14.9), DECK, 4.6); // stacked stop logs
  for (const [u, v] of [[26.2, -17.2], [26.2, -13.8]]) K.prism([[27.4, v - .9], [29, v - .7], [29.7, v], [29, v + .7], [27.4, v + .9]].map(p => W(...p)), -2, 1.45, CONC2, CONC);
  const lamp = (u, v, y) => { K.beam(P(u, v, y), P(u, v, y + 4.3), .13, .13, STEEL); K.beam(P(u, v, y + 4.3), P(u, v, y + 4.75), .34, .34, '#f0ead2'); };
  for (const v of [-80, -57.8, -34, -10, 14]) lamp(25.7, v, DECK);
  // floating safety boom upstream
  { const q = [[-383.6, 659.2], [-376, 660], [-366, 657.8], [-352, 652.6], [-338, 646.4], [-325, 640.4]]; for (let i = 0; i + 1 < q.length; i++) { const [a, b] = [q[i], q[i + 1]], y = p => Math.max(-.5, heightAt(...p)) + .1; K.beam([a[0], y(a), a[1]], [b[0], y(b), b[1]], .45, .3, i % 2 ? '#d98a3c' : '#e0a052'); } }

  // ---- fenced substation yard, and the concrete apron down to the hall
  box(3, 16, 28.6, 26, -1, PAD, CONC2, '#a8a497'); K.wall(W(3, 15.98), W(20, 15.98), TERR - .1, PAD, CONC);
  K.quad(P(-4.8, 14.7, TERR), P(3, 14.7, TERR), P(3, 25.8, 1.72), P(-4.8, 25.8, 1.72), [0, 1, 0], CONC); K.quad(P(-4.8, 14.7, -3), P(-4.8, 25.8, -1), P(-4.8, 25.8, 1.72), P(-4.8, 14.7, TERR), [-1, 0, .4], CONC2); flat(3, 14.7, 5.3, 16.05, TERR, CONC);
  box(10.6, 19.8, 18.3, 24.2, PAD, 5.9, WHITE, '#f1f1ed', RIB); box(14.8, 17.2, 18.2, 18.7, PAD, 3.6, BLUE);
  flat(4.6, 18.2, 10, 24.4, PAD + .04, '#cfc7b4'); box(6.2, 20.1, 8.9, 23.2, PAD, 3.3, STEEL); for (const v of [20.7, 21.4, 22.1, 22.8]) box(5.5, v - .2, 6.2, v + .2, PAD + .3, 3, '#a2abad');
  for (const v of [20.8, 21.65, 22.5]) K.beam(P(7.5, v, 3.3), P(7.5, v, 4), .16, .16, '#7a4a35');
  const fence = (a, b, y) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 2.6)), at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], N = [(b[1] - a[1]) / L * .08, -(b[0] - a[0]) / L * .08];
    for (let i = 0; i <= n; i++) K.beam(P(...at(i / n), y - .3), P(...at(i / n), y + 2.2), .07, .07, FENCE); for (const h of [.1, .8, 1.5, 2.15]) K.beam(P(...a, y + h), P(...b, y + h), .035, .035, FENCE);
    solid([W(a[0] + N[0], a[1] + N[1]), W(b[0] + N[0], b[1] + N[1]), W(b[0] - N[0], b[1] - N[1]), W(a[0] - N[0], a[1] - N[1])], y, y + 3.6); };
  fence([3.1, 16.1], [20.2, 16.1], PAD); fence([3.1, 16.1], [3.1, 25.8], PAD); fence([3.1, 25.8], [20.6, 25.8], PAD); fence([20.6, 25.8], [20.6, 16.3], PAD); fence([28.4, 16.3], [28.4, 25.8], PAD); fence([25.6, 25.8], [28.4, 25.8], PAD); fence([-4.9, 15.3], [-4.9, 25.8], 1);
  solid(rect(10.6, 17.2, 18.3, 24.2), PAD, 6);
  for (const [x, z] of [[-394.5, 724.8], [-368.7, 712.6], [-420.5, 734.6]]) { const y = heightAt(x, z), a = [Math.sin(.42), Math.cos(.42)]; K.beam([x, y - .3, z], [x, y + 11, z], .32, .32, '#7d6a52', 0, .2, .2); K.beam([x - a[0] * 1.3, y + 10.3, z - a[1] * 1.3], [x + a[0] * 1.3, y + 10.3, z + a[1] * 1.3], .12, .12, '#7d6a52'); solid([[x - .2, z - .2], [x + .2, z - .2], [x + .2, z + .2], [x - .2, z + .2]], y, y + 11); }

  // ---- west bank: abutment, and the old foundation with its two bays
  box(8.5, -84.5, 20.5, -80, -5, .9, CONC2, CONC, RUBBLE); box(-12.6, -89.4, 7.8, -87.9, -5, .1, CONC2, CONC); box(-13.2, -95, -12.1, -87.9, -5, .3, CONC2, CONC);
  for (const [a, b, e] of [[-10.2, -8.4, -82], [-.7, 1.4, -80.8]]) box(a, -87.9, b, e, -5, .1, CONC2, CONC);
  solid(rect(-13.2, -89.4, 7.8, -87.9), -3, 1.6);

  const clears = []; for (let v = -82; v < 27; v += 3) clears.push([20, v], [24.5, v]); for (let v = -17; v < 26; v += 4) for (const u of [-3, 1, 5, 9, 13, 17]) clears.push([u, v]);
  building.clears = clears.map(([u, v]) => { const [x, z] = W(u, v); return [x - 2.6, z - 2.6, x + 2.6, z + 2.6, 40]; });
  const m = K.mesh(material); m.userData.solids = solids; return m;
}

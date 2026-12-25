// Environmental Sciences Building (Richard Henriquez with Laszlo Nemeth, 1991). Trent says it is laid out as a dragon:
// a brick chimney and a long concrete beam breathing metal flames, three wings, exhaust stacks down its back and a drum
// with a leaning cone in the middle. Plan, roof levels, stepped eaves, walkways, cone, stacks, chimney: raw 2025 LiDAR and
// the aerial view. Chimney, beam, flames, triangular roof, drum and stack housings follow photos (architect, Trent Heritage,
// campus map, Carrot City). The north service blocks and
// stairs follow Google Street View (2011, looked at only); windows and doors elsewhere are a guess.
import { Kit, PLAIN, GLASS, BOARD, RIB, PLANK, ringOut } from './kit.js';
import { forecourt } from './forecourt.js';

const PALE = '#d6d1c5', CONC = '#c2bcae', BRICK = '#bdb2a0', PAVE = '#b8735a', DARK = '#3c4146', GLAZE = '#40565d', CLEAR = '#8fb3b0', FRAME = '#5d6568', SLATE = '#4d585f', WOOD = '#a48f70', METAL = '#c9d0d3', STEEL = '#7f8a90', ROOF = '#aaa69b', GRASS = '#8da24e', SEDUM = '#8d7f58', PATH = '#c9bb97', SOIL = '#8c8052';
const FOOT = 1, UP = [0, 1, 0], V = (p, y) => [p[0], y, p[1]], len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), at = (a, b, u) => { const L = len(a, b); return [a[0] + (b[0] - a[0]) * u / L, a[1] + (b[1] - a[1]) * u / L]; };
const S = (u, v) => [76 + .8 * u + .6 * v, -43 + .6 * u - .8 * v];                         // south wing: u across (+ is the garden side), v along (+ is the drum)
const DRUM = [94.45, -68.86], circle = (r, n = 48, c = DRUM) => Array.from({ length: n }, (_, i) => [c[0] + Math.cos(i / n * 6.28319) * r, c[1] + Math.sin(i / n * 6.28319) * r]);
const tilt = (x, z) => 12.7 - .1625 * (x - 62.5) + .23 * (z + 18.3);                       // the triangular roof

// a two-storey wing wall: brick with window bands, a concrete band at the upper floor, and the stepped concrete eaves above
function wing(K, a, b, top, { low = true, doors = [], eaves = true, from = 0 } = {}) {
  const L = len(a, b); K.wall(a, b, FOOT, top, BRICK, BOARD); K.wall(a, b, 6.05, 6.85, PALE, PLAIN, .06);
  const band = (y0, y1) => K.glazing(at(a, b, .5), at(a, b, L - .5), y0, y1, { glass: GLAZE, frame: FRAME, bay: 1.6, push: .05 });
  band(7.25, 8.6); if (low) band(3.5, 5.2);
  for (const [u, y] of doors) { K.wall(at(a, b, u), at(a, b, u + 2), y, y + 2.35, FRAME, PLAIN, .12); K.glazing(at(a, b, u + .1), at(a, b, u + 1.9), y + .05, y + 2.25, { glass: DARK, frame: FRAME, bay: 1, push: .14 }); }
  if (eaves) { const l = [at(a, b, from), b]; // two thin tiers of slats, high over the walk: the scan has their tops at 9.9 and 9.2 m, the floor at 6.45
    const n = Kit.out(...l), q = (p, d, h) => [p[0] + n[0] * d, h, p[1] + n[2] * d], M = len(...l);
    for (const [h, ds] of [[9.88, [.2, .55, .9, 1.25]], [9.16, [1.15, 1.45, 1.75, 2.05]]]) for (const d of ds) K.beam(q(l[0], d, h), q(l[1], d, h), .22, .07, FRAME);
    for (let i = 0, k = Math.round(M / 3.4); i <= k; i++) { const p = at(...l, .1 + (M - .2) * i / k); K.beam(q(p, 0, 9.8), q(p, 1.35, 9.8), .09, .1, FRAME); K.beam(q(p, 1.2, 9.8), q(p, 1.2, 9.12), .07, .07, FRAME); K.beam(q(p, 1.05, 9.12), q(p, 2.12, 9.12), .07, .07, FRAME); } }
}
function coping(K, ring, y, h = .5, col = PALE) { const r = ringOut(ring); r.forEach((a, i) => { const b = r[(i + 1) % r.length]; K.wall(a, b, y - .3, y + h, col, PLAIN, .05); K.wall(b, a, y - .1, y + h, col, PLAIN, .25); const n = Kit.out(a, b), P = (p, d) => [p[0] + n[0] * d, y + h, p[1] + n[2] * d]; K.quad(P(a, .05), P(b, .05), P(b, -.25), P(a, -.25), UP, col); }); }
function block(K, ring, top, wins = []) { // plain service block
  const r = ringOut(ring); r.forEach((a, i) => { const b = r[(i + 1) % r.length], L = len(a, b); K.wall(a, b, FOOT, top, BRICK, BOARD); if (L > 5) for (const [y0, y1] of wins) K.glazing(at(a, b, 1), at(a, b, L - 1), y0, y1, { glass: GLAZE, frame: FRAME, bay: 1.8, push: .05 }); });
  K.cap(r, top - .02, ROOF); coping(K, ring, top, .35);
}
// a raised walkway hanging off the wall a-b on battered piers
function walkway(K, heightAt, a, b, w, y, solids) {
  const n = Kit.out(a, b), L = len(a, b), P = (u, d, h) => { const p = at(a, b, u); return [p[0] + n[0] * d, h, p[1] + n[2] * d]; };
  K.quad(P(0, 0, y), P(L, 0, y), P(L, w, y), P(0, w, y), UP, PAVE); K.quad(P(0, 0, y - .5), P(L, 0, y - .5), P(L, w, y - .5), P(0, w, y - .5), [0, -1, 0], CONC); K.quad(P(0, w, y - .5), P(L, w, y - .5), P(L, w, y + .06), P(0, w, y + .06), n, CONC);
  const k = Math.round(L / 3.4), open = u => { const p = P(u, w + .4, 0); return Math.hypot(p[0] - 101.8, p[2] + 53.4) < 1.7; }; // a path to the garden passes under here
  for (let i = 0; i <= k; i++) { const u = L * i / k; if (open(u)) continue; const g = heightAt(P(u, w + .4, 0)[0], P(u, w + .4, 0)[2]) - .3; K.beam(P(u, w + .42, g), P(u, w + .3, y + 1.15), .8, 1.1, CONC, PLANK, .55, .6); }
  for (const h of [.45, .75, 1.05]) K.beam(P(0, w - .08, y + h), P(L, w - .08, y + h), .06, .06, STEEL);
  const box = (u0, u1, d0, d1, base, top) => solids.push({ rings: [ringOut([[u0, d0], [u1, d0], [u1, d1], [u0, d1]].map(([u, d]) => { const p = P(u, d, 0); return [p[0], p[2]]; }))], base, top });
  box(.5, L - .5, w - .12, w + .7, y + .1, y + 1.3); for (let i = 0; i <= k; i++) if (!open(L * i / k)) box(L * i / k - .45, L * i / k + .45, w - .15, w + 1, FOOT, y - .5); // the rail, and the piers for anyone walking below
}
function stacks(K, c, e, y) { // concrete wedge with a skylight on its low side and a cluster of steel exhausts in a lattice; e points to the high side
  const s = [-e[1], e[0]], P = (u, v, h) => [c[0] + e[0] * u + s[0] * v, h, c[1] + e[1] * u + s[1] * v], E = [e[0], 0, e[1]], N = [s[0], 0, s[1]];
  for (const v of [-2.2, 2.2]) for (const d of [-.15, .15]) { const f = [[-1.9, y], [3.8, y], [3.2, 13.6], [2.5, 13.6], [-1.9, 11.7]], q = N.map(k => k * Math.sign(d)); for (let i = 1; i < 4; i++) K.tri(P(f[0][0], v + d, f[0][1]), P(f[i][0], v + d, f[i][1]), P(f[i + 1][0], v + d, f[i + 1][1]), q, CONC, PLANK); }
  for (const v of [-2.2, 2.2]) { K.beam(P(-1.9, v, 11.65), P(2.6, v, 13.6), .34, .12, PALE); K.beam(P(3.25, v, 13.6), P(3.8, v, y), .34, .12, PALE); }
  K.quad(P(-1.9, -2.2, y), P(-1.9, 2.2, y), P(-1.9, 2.2, 11.7), P(-1.9, -2.2, 11.7), E.map(k => -k), CONC); K.quad(P(-1.9, -2.2, 11.3), P(3.4, -2.2, 11.3), P(3.4, 2.2, 11.3), P(-1.9, 2.2, 11.3), UP, STEEL);
  for (let i = 0; i < 7; i++) { const t = i / 6; K.beam(P(3.75 - .55 * t, -2.1, y + .2 + 2.5 * t), P(3.75 - .55 * t, 2.1, y + .2 + 2.5 * t), .12, .16, STEEL); }
  K.prism([P(-4.1, -1.3, 0), P(-1.9, -1.3, 0), P(-1.9, 1.3, 0), P(-4.1, 1.3, 0)].map(p => [p[0], p[2]]), y, 11.45, PALE); K.quad(P(-4, -1.15, 11.5), P(-1.95, -1.15, 11.9), P(-1.95, 1.15, 11.9), P(-4, 1.15, 11.5), UP, CLEAR, GLASS);
  for (const v of [-1.15, -.4, .4, 1.15]) K.beam(P(-4, v, 11.52), P(-1.95, v, 11.92), .07, .06, PALE);
  for (const [u, v] of [[-.5, -.6], [.35, -.75], [1.2, -.5], [-.5, .4], [.35, .55], [1.2, .5]]) { const p = P(u, v, 0); K.prism(circle(.27, 8, [p[0], p[2]]), 11.3, 19.05, METAL, DARK); }
  const Q = [[-1, -1.25], [1.7, -1.25], [1.7, 1.1], [-1, 1.1]]; Q.forEach(([u, v], i) => { const [p, q] = Q[(i + 1) % 4]; K.beam(P(u, v, 11.3), P(u, v, 16.2), .12, .12, STEEL); for (const h of [13.2, 14.7, 16.15]) K.beam(P(u, v, h), P(p, q, h), .1, .1, STEEL); K.beam(P(u, v, 13.2), P(p, q, 14.7), .07, .07, STEEL); });
}

export function buildEnviro({ building, heightAt, material }) {
  const K = new Kit(), solids = [], solid = (ring, top) => solids.push({ rings: [ringOut(ring)], base: FOOT, top });
  // --- south wing, with the vegetable garden on its roof
  const A = [48, -25.4], B = [56.4, -26.8], C = S(-12, -20.3), D = [58.9, -22.4], E = [71, -19.9], NW = S(-12, 25.2), SE = S(9.9, 28), y = 10.8;
  wing(K, C, NW, 11, { doors: [[40, 2.2]] }); wing(K, SE, E, 11, { doors: [[14, 6.5], [38, 6.5]] }); K.cap([C, NW, S(0, 27), SE, E, D, B], y, GRASS);
  K.wall(A, C, FOOT, 7.2, BRICK, BOARD); K.tri(V(A, 7), V(C, 7), V(C, 11.1), Kit.out(A, C), PALE); K.tri(V(A, 7.95), V(B, y), V(C, y), UP, GRASS); K.wall(B, A, FOOT, 7.95, PALE, PLANK); K.tri(V(A, 7.95), V(B, 7.95), V(B, 11.1), Kit.out(B, A), PALE, PLANK);
  for (const p of [B, C]) K.beam(V(A, 8), V(p, 11.1), .45, .5, PALE); for (const [p, q] of [[C, NW], [E, SE]]) { K.beam(V(p, 11.02), V(q, 11.02), .4, .4, PALE); const L = len(p, q); for (let u = 1; u < L; u += 2.4) K.beam(V(at(p, q, u), 11.1), V(at(p, q, u), 12), .05, .05, STEEL); K.beam(V(p, 12), V(q, 12), .05, .05, STEEL); }
  const patch = (u0, u1, v0, v1, h, col) => K.quad(V(S(u0, v0), y + h), V(S(u1, v0), y + h), V(S(u1, v1), y + h), V(S(u0, v1), y + h), UP, col);
  patch(-3.9, -3.2, -17, 20, .03, PATH); patch(5.1, 5.8, -21, 14, .03, PATH); for (const v of [-10.4, 2.6]) patch(-3.5, 5.5, v - .3, v + .3, .035, PATH); patch(-3.9, -3, 19, 25, .03, PATH);
  const crops = ['#6f8f3c', '#7c9644', '#94913f', '#648540', '#86893f']; // beds of rows either side of the paths
  for (const [u0, u1, v0, v1] of [[-10.8, -5, -16, -3], [-10.8, -5, -1, 11], [-10.4, -5, 13, 21], [6.6, 9, -19, -5], [6.6, 9, -3, 11]]) { patch(u0, u1, v0, v1, .05, SOIL); let i = 0; for (let v = v0 + .7; v < v1 - .3; v += 1.25) { const c = crops[(i * 3 + Math.round(u0 + v0 + 40)) % 5], p = S(u0 + .4, v), q = S(u1 - .4, v); K.beam(V(p, y + .22), V(q, y + .22), .55, .42, c, PLAIN, .55, .42); i++; } }
  for (const c of [[80.9, -48.8], [73.3, -38.6], [65.8, -28.6]]) stacks(K, c, [.8, .6], y);
  walkway(K, heightAt, S(9.9, 27.4), S(9.9, -24.4), 3.6, 6.44, solids);
  // --- the head: glass porch under the triangular slate roof, beam, chimney and flames
  const T = [[57.3, -23.7], [70, -21.2], [62.4, -10.9]], R = (p, d = 0) => [p[0], tilt(...p) + d, p[1]];
  K.tri(R(T[0]), R(T[1]), R(T[2]), UP, SLATE, BOARD); K.tri(R(T[0], -.35), R(T[1], -.35), R(T[2], -.35), [0, -1, 0], WOOD, RIB);
  T.forEach((p, i) => K.beam(R(p, -.18), R(T[(i + 1) % 3], -.18), .16, .5, SLATE)); for (const f of [.15, .32, .49, .66, .83]) { const l = (a, b) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; K.beam(R(l(T[0], T[2]), -.5), R(l(T[1], T[2]), -.5), .16, .32, SLATE); }
  K.quad(V(T[1], y), V(T[0], y), R(T[0], -.2), R(T[1], -.2), [.2, 0, -1], CLEAR, GLASS);
  K.wall(E, D, FOOT, y + .2, BRICK, BOARD); for (const [a, b] of [[D, B]]) { const L = len(a, b), h = u => tilt(...at(a, b, u)) - .4, n = Math.round(L / 1.7); K.wall(a, b, FOOT, 6.5, CONC, PLANK); K.panel(a, b, [[0, 6.5], [L, 6.5], [L, h(L)], [0, h(0)]], GLAZE, GLASS, .1, .02); for (let i = 0; i <= n; i++) { const p = at(a, b, L * i / n); K.beam(V(p, 6.5), V(p, h(L * i / n)), .14, .14, FRAME); } for (const v of [6.6, 8.8, 10.4]) K.beam(V(a, v), V(b, v), .12, .12, FRAME); const m = L / 2; K.wall(at(a, b, m - 1), at(a, b, m + 1), 6.5, 8.75, DARK, GLASS, .12); }
  { const q = [[56.4, -28], [59.3, -27.6], [57.6, -23.6]], top = [57.6, 12.75, -26.3]; q.forEach((p, i) => { const r = q[(i + 1) % 3]; K.tri(V(p, y), V(r, y), top, [(p[0] + r[0]) / 2 - 57.7, .4, (p[1] + r[1]) / 2 + 26.4], CLEAR, GLASS); K.beam(V(p, y), top, .1, .1, SLATE); }); } // glass pyramid by the porch
  const b0 = [57.4, 11.15, -23.4], b1 = [64.9, 14.5, -4.9]; K.beam(b0, b1, .45, .95, CONC, PLAIN); K.beam([64.35, heightAt(64.35, -6.2) - .3, -6.2], [64.35, 13.9, -6.2], .3, .6, PALE);
  const c = [63.25, -5.5], hex = r => circle(r, 6, c), shaft = (r0, y0, r1, y1, col, kind) => { const p = hex(r0), q = hex(r1); p.forEach((a, i) => { const j = (i + 1) % 6; K.quad(V(a, y0), V(p[j], y0), V(q[j], y1), V(q[i], y1), [a[0] + p[j][0] - 2 * c[0], 0, a[1] + p[j][1] - 2 * c[1]], col, kind); }); };
  shaft(1.75, 1.8, .98, 8, PALE, PLANK); shaft(.95, 8, .95, 18.6, BRICK, BOARD); K.prism(hex(.98), 18.6, 18.95, PALE);
  K.prism(circle(.46, 12, c), 18.9, 20.7, METAL); { const p = circle(.46, 12, c), h = q => 21 + (q[0] - c[0]) * .8; p.forEach((a, i) => { const b = p[(i + 1) % 12]; K.quad(V(a, 20.7), V(b, 20.7), V(b, h(b)), V(a, h(a)), [a[0] + b[0] - 2 * c[0], 0, a[1] + b[1] - 2 * c[1]], METAL); K.tri(V(a, h(a)), V(b, h(b)), [c[0], 21, c[1]], UP, DARK); }); }
  for (const p of circle(.66, 6, c)) K.beam(V(p, 18.9), V(p, 20.3), .09, .12, STEEL); for (const h of [19.3, 20]) { const p = circle(.62, 8, c); p.forEach((a, i) => K.beam(V(a, h), V(p[(i + 1) % 8], h), .07, .07, STEEL)); }
  const d = [.375, .927]; for (let k = 0; k < 7; k++) { let p = null; const l = [3.4, 2.4, 3.1, 1.7, 2.7, 3.3, 2][k]; for (let i = 0; i <= 9; i++) { const u = l * i / 9, q = [b1[0] + d[0] * u + .35 * ((k % 2) - .5), 14.1 + k * .13 + u * (.2 + .05 * k) + Math.sin(u * 3.1 + k * .5) * .16, b1[2] + d[1] * u]; if (p) K.beam(p, q, .07, .07, STEEL); p = q; } } // flames of knowledge
  for (const u of [.6, 1.3, 1.9]) K.beam([b1[0] + d[0] * u, 14.1 + u * .2, b1[2] + d[1] * u], [b1[0] + d[0] * u, 14.9 + u * .5, b1[2] + d[1] * u], .06, .06, STEEL);
  forecourt(K, solids);
  // --- the drum and its leaning cone
  const rim = (r, y0, y1, col, kind = PLAIN, inward = 0) => { const p = ringOut(circle(r)); p.forEach((a, i) => { const b = p[(i + 1) % 48]; inward ? K.wall(b, a, y0, y1, col, kind) : K.wall(a, b, y0, y1, col, kind); }); }, flat = (r0, r1, h, col, n = 1) => { const p = circle(r0), q = circle(r1); p.forEach((a, i) => { const j = (i + 1) % 48; K.quad(V(a, h), V(p[j], h), V(q[j], h), V(q[i], h), [0, n, 0], col); }); };
  rim(11.35, FOOT, 12.4, BRICK, BOARD); rim(13.8, 12.3, 12.72, PALE); flat(11.3, 13.8, 12.3, CONC, -1); flat(13, 13.8, 12.72, PALE); rim(13, 12.72, 13.5, PALE); flat(11.75, 13, 13.5, PALE); rim(11.75, 13.5, 15.72, PALE, PLANK); flat(11.4, 11.75, 15.72, PALE); rim(11.4, 14.2, 15.72, CONC, PLAIN, 1); K.cap(circle(11.45), 14.22, ROOF);
  { const p = ringOut(circle(11.4)); p.forEach((a, i) => { const b = p[(i + 1) % 48], m = Math.atan2((a[1] + b[1]) / 2 - DRUM[1], (a[0] + b[0]) / 2 - DRUM[0]); K.glazing(a, b, 10.95, 12.3, { glass: GLAZE, frame: FRAME, bay: 2 }); if (m > .45 && m < 1.12) K.glazing(a, b, 6.5, 9.6, { glass: m > .7 && m < .9 ? DARK : GLAZE, frame: FRAME, bay: .8, bars: [8.8], push: .02 }); }); }
  { const n = 32, base = circle(5.2, n), top = [90.95, 19, -69.6]; base.forEach((a, i) => { const b = base[(i + 1) % n], m = [(a[0] + b[0]) / 2 - DRUM[0], (a[1] + b[1]) / 2 - DRUM[1]], g = m[0] < -2.2, o = [m[0], 1.2, m[1]]; K.tri(V(a, 14.4), V(b, 14.4), top, o, g ? CLEAR : SLATE, g ? GLASS : PLAIN); if (g || i % 2) K.beam(V(a, 14.42), top, .1, .1, g ? PALE : STEEL, PLAIN, .03, .03); }); K.prism(circle(5.4, n), 14.2, 14.45, PALE); }
  // --- north wing with its sedum roof and walkway
  const w0 = [82.6, -74.5], w1 = [77.8, -97], w2 = [85.8, -101.5], w3 = [84.6, -109.6], e0 = [97.9, -107.4], e1 = [104.1, -78.3], ry = 10.5;
  wing(K, w0, w1, 10.9); wing(K, e0, e1, 10.9, { doors: [[4, 6.5], [22, 6.5]] }); for (const [a, b] of [[w1, w2], [w2, w3], [w3, e0]]) K.wall(a, b, 6, 10.9, PALE, PLANK); K.wall(e1, w0, 10, 10.9, PALE, PLAIN);
  K.cap([w0, w1, w2, w3, e0, e1], ry, SEDUM); for (const [a, b] of [[w0, w1], [w1, w2], [w2, w3], [w3, e0], [e0, e1]]) K.beam(V(a, 10.92), V(b, 10.92), .4, .36, PALE);
  stacks(K, [92, -96.3], [.978, -.21], ry); walkway(K, heightAt, e0, e1, 2.5, 6.44, solids);
  // stairs up to it from the plaza by the turning circle
  const flight = (a, b, w, c = '#a9604a') => { const n = Math.round((b[1] - a[1]) / .16), s = [-(b[2] - a[2]), b[0] - a[0]], l = Math.hypot(...s), q = s.map(v => v / l * w / 2); for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, h = a[1] + (b[1] - a[1]) * (i + 1) / n; K.beam([x - q[0], h - .12, z - q[1]], [x + q[0], h - .12, z + q[1]], l / n + .03, .24, i % 2 ? c : '#b56b53'); } for (const k of [-1, 1]) { K.beam([a[0] + q[0] * k, a[1] - .1, a[2] + q[1] * k], [b[0] + q[0] * k, b[1] - .1, b[2] + q[1] * k], .25, .7, CONC); K.beam([a[0] + q[0] * k, a[1] + 1, a[2] + q[1] * k], [b[0] + q[0] * k, b[1] + 1, b[2] + q[1] * k], .06, .06, STEEL); } };
  flight([104.6, 2.45, -118], [101.2, 4.5, -114.8], 4); K.prism([[98.6, -117], [101.2, -118.2], [102.9, -113.4], [101.6, -111.4], [98.5, -111.8]], FOOT, 4.5, CONC, PAVE); flight([100, 4.5, -112.2], [99.6, 6.45, -108], 2.6); K.quad([97.9, 6.44, -108.2], [101, 6.44, -108.2], [100.5, 6.44, -106.8], [98, 6.44, -107], UP, PAVE);
  // --- link to the Science Complex, with a glass lean-to between them
  const link = [[107.2, -76.2], [115.9, -74.3], [113.5, -59.4], [105, -61.4], [103.9, -63.5], [106, -70]]; block(K, link, 14.1, [[7.2, 9.4], [10.8, 12.6]]);
  { const x0 = 113.2, x1 = 118.9, q = [[-61, 6.4], [-61, 10.2], [-64.6, 16.2], [-66.6, 14.2], [-66.6, 6.4]]; for (let i = 0; i < 4; i++) { const [a, h] = q[i], [b, g] = q[i + 1]; K.quad([x0, h, a], [x1, h, a], [x1, g, b], [x0, g, b], [0, a === b ? 0 : 1, i < 2 ? 1 : -1], i === 2 ? SLATE : CLEAR, i === 2 ? PLAIN : GLASS); if (i < 2) for (let k = 0; k <= 4; k++) K.beam([x0 + k * 1.42, h, a], [x0 + k * 1.42, g, b], .1, .1, PALE); } for (const [x, n] of [[x0, -1], [x1, 1]]) for (let i = 1; i < 4; i++) K.tri([x, q[0][1], q[0][0]], [x, q[i][1], q[i][0]], [x, q[i + 1][1], q[i + 1][0]], [n, 0, 0], CLEAR, GLASS); K.beam([x0, 8.8, -61], [x1, 8.8, -61], .12, .12, PALE); K.beam([x0, 10.2, -61], [x1, 10.2, -61], .16, .2, PALE); K.wall([117.2, -61], [115, -61], 6.45, 8.7, DARK, GLASS, .06); K.quad([117.2, 6.45, -60.92], [115, 6.45, -60.92], [115, 8.7, -60.92], [117.2, 8.7, -60.92], [0, 0, 1], DARK, GLASS); }
  // --- service blocks and research greenhouse at the north end
  const mid = [[74.4, -125.9], [87.6, -123.2], [87.3, -120.7], [88.8, -120.2], [89.6, -124.5], [99.5, -118], e0, w3, w2, w1, [75.2, -111], [73.2, -111.4], [74, -116.9], [71.9, -117.3]], dock = [[80, -124.6], [81, -133.2], [83.2, -134.6], [86.3, -129.8], [84.5, -128.3], [83.7, -123.9]], shed = [[53.4, -118.6], [60.3, -142.2], [78.2, -136.9], [74.4, -125.9], [71.9, -117.3], [73.2, -111.4], [71, -113], [58.4, -113], [58.6, -116.9]], low = [[71, -113], [73.2, -111.4], [75.2, -111], w1, [77.2, -94.8], [66.8, -100.2], [68.6, -103.6], [71, -103.8]], glass = [[46, -113.9], [71, -113.4], [71, -103.6], [46, -104.4]];
  block(K, mid, 6.65); block(K, dock, 6.75); block(K, shed, 5.3);
  { // the lot side (Street View): a charcoal box with one window, a roll-up door, plain steel doors, a pale parapet
    const slab = (a, b, u, w, y0, y1, c, k = PLAIN) => K.wall(at(a, b, u), at(a, b, u + w), y0, y1, c, k, .08), a = [89.6, -124.5], b = [99.5, -118], G = 2.4; slab(a, b, .6, 3.6, FOOT, 6.9, '#494d51', RIB); K.glazing(at(a, b, 1.6), at(a, b, 3), 3.9, 5.2, { glass: GLAZE, frame: FRAME, bay: 1.4, push: .12 }); slab(a, b, 5.2, 1.05, G, 4.6, '#7d8285'); slab(a, b, 7.4, 3, G, 5.3, '#8f9598', RIB);
    const c = [60.3, -142.2], d = [78.2, -136.9]; for (const u of [4, 12.6]) slab(c, d, u, 1.1, 1.8, 4, '#7d8285'); K.wall(c, d, 4.7, 5.6, PALE, PLAIN, .1); } block(K, low, 5.7); block(K, glass, 5.7);
  for (const [x, z] of [[78, -120], [82.3, -119.2]]) K.prism([[x - .8, z - 2.3], [x + .9, z - 2.2], [x + .6, z + 2.4], [x - 1, z + 2.3]], 6.6, 7.8, METAL);
  const arch = [[-113.4, 5.7], [-113.2, 8.2], [-111.9, 9.7], [-109.6, 10.4], [-107.6, 10.5], [-105.5, 9.6], [-104, 8.2], [-103.8, 5.7]];
  for (let i = 0; i < 7; i++) { const [a, h] = arch[i], [b, g] = arch[i + 1]; K.quad([57.5, h, a], [71, h, a], [71, g, b], [57.5, g, b], [0, i === 0 || i === 6 ? 0 : 1, i < 3 ? -.6 : i > 3 ? .6 : 0], i === 0 || i === 6 ? CLEAR : i === 3 || i === 4 ? '#e4dfcf' : METAL, i === 0 || i === 6 ? GLASS : RIB); for (const x of [46.4, 50, 53.7, 57.5]) K.beam([x, h, a], [x, g, b], .13, .13, STEEL); K.beam([46.4, g, b], [57.5, g, b], .1, .1, STEEL); }
  for (const [x, n] of [[57.5, -1], [71, 1]]) for (let i = 1; i < 7; i++) K.tri([x, arch[0][1], arch[0][0]], [x, arch[i][1], arch[i][0]], [x, arch[i + 1][1], arch[i + 1][0]], [n, 0, 0], n < 0 ? CLEAR : METAL, n < 0 ? GLASS : RIB);
  { const q = [[66.8, -100.2, 4.95], [77.2, -94.8, 5], [74, -90, 4.5], [64, -96.7, 4.5]]; for (let i = 0; i < 4; i++) { const a = q[i], b = q[(i + 1) % 4]; K.beam([a[0], a[2], a[1]], [b[0], b[2], b[1]], .14, .14, WOOD); } for (let k = 0; k <= 4; k++) { const t = k / 4, m = (a, b) => [a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t, a[1] + (b[1] - a[1]) * t], a = m(q[0], q[1]), b = m(q[3], q[2]); K.beam(a, b, .1, .12, WOOD); K.beam([b[0], heightAt(b[0], b[2]) - .2, b[2]], b, .14, .14, WOOD); } } // fenced animal run
  building.rings = [ringOut([A, C, NW, S(0, 28), SE, E, D, B])]; building.base = FOOT; building.top = 11;
  solid(circle(11.5, 24), 15.7); solid([w0, w1, w2, w3, e0, e1], 10.9); solid([...link.slice(0, 2), [118.6, -73], [118.9, -61], [113.4, -61], ...link.slice(2)], 14.1); solid(mid, 6.65); solid(dock, 6.75); solid(shed, 5.3); solid(low, 5.7); solid(glass, 5.7); solid(hex(1.3), 19); solid(hex(1.7), 6.2);
  building.clears = [[27, -26, 72, -4, 40], [60, -10, 67, -1, 40], [98, -121, 107, -106, 9], [101, -108, 108.5, -77, 6]]; for (let v = -24; v < 28; v += 3) { const p = S(14.2, v); building.clears.push([p[0] - 2.2, p[1] - 2.2, p[0] + 2.2, p[1] + 2.2, 6.2]); }
  const mesh = K.mesh(material); mesh.userData.solids = solids; return mesh;
}

// the small glasshouse in the garden between the wings
export function buildGardenGlass({ building, heightAt, material }) {
  const K = new Kit(), o = [84.5, -30.9], e = [.988, -.156], s = [.156, .988], P = (u, v, y) => [o[0] + e[0] * u + s[0] * v, y, o[1] + e[1] * u + s[1] * v], g = (u, v) => { const p = P(u, v, 0); return [p[0], p[2]]; }, L = 10.2, W = 6.8, E = 5.7, R = 7.45, b = 2.9, G = Math.min(...[[0, 0], [L, 0], [0, W], [L, W]].map(q => heightAt(...g(...q)))) - .4;
  K.prism([g(0, 0), g(L, 0), g(L, W), g(0, W)], G, b, PALE); const N = [s[0], 0, s[1]], X = [e[0], 0, e[1]], neg = v => v.map(k => -k);
  K.quad(P(0, 0, b), P(L, 0, b), P(L, 0, E), P(0, 0, E), neg(N), CLEAR, GLASS); K.quad(P(0, W, b), P(L, W, b), P(L, W, E), P(0, W, E), N, CLEAR, GLASS); K.quad(P(0, 0, E), P(L, 0, E), P(L, W / 2, R), P(0, W / 2, R), UP, CLEAR, GLASS); K.quad(P(0, W, E), P(L, W, E), P(L, W / 2, R), P(0, W / 2, R), UP, CLEAR, GLASS);
  for (const [u, n] of [[0, neg(X)], [L, X]]) { K.quad(P(u, 0, b), P(u, W, b), P(u, W, E), P(u, 0, E), n, CLEAR, GLASS); K.tri(P(u, 0, E), P(u, W, E), P(u, W / 2, R), n, CLEAR, GLASS); for (const v of [1.7, 3.4, 5.1]) K.beam(P(u, v, b), P(u, v, v === 3.4 ? R : 6.5), .09, .09, PALE); }
  for (let i = 0; i <= 8; i++) { const u = L * i / 8; for (const v of [0, W]) { K.beam(P(u, v, b), P(u, v, E), .09, .09, PALE); K.beam(P(u, v, E), P(u, W / 2, R), .09, .09, PALE); } } for (const [v, h] of [[0, E], [W, E], [W / 2, R], [1.7, 6.58], [5.1, 6.58]]) K.beam(P(0, v, h), P(L, v, h), .12, .12, PALE);
  building.rings = [ringOut([g(0, 0), g(L, 0), g(L, W), g(0, W)])]; building.base = G; building.top = E; return K.mesh(material);
}

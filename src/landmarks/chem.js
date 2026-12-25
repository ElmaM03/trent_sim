// Chemical Sciences Building (Teeple Architects). Not one block but a planted deck over the labs: a glass hall under a folded
// roof, a folded metal wedge, three pale metal boxes with exhaust stacks, two long skylights and a sunken courtyard.
// Plan and heights: aerial view and raw 2025 LiDAR. Glass hall, ramp, metal folds over ribbon windows, boxes, courtyard and
// its stairs follow the architect's photos (ArchDaily) and Trent Heritage. Window spacing, doors and planting are a guess.
import { Kit, PLAIN, GLASS, BOARD, PLANK, ringOut } from './kit.js';

const CONC = '#cbc6ba', PALE = '#e3e0d6', METAL = '#c6ced0', BOX = '#d3dbda', ROOF = '#d5d3ca', DECK = '#b7b8b1', GLAZE = '#5f8486', RIBBON = '#48636b', FROST = '#b9cfcb', FRAME = '#e6e6df', DARK = '#3b444a', SOFFIT = '#6b7375', BRICK = '#b8735a', GRASS = '#8da24e', STRAW = '#a89f5c', GRAVEL = '#aaa69b', STEEL = '#a9b2b6';
const FOOT = 1, TOP = 7.08, UP = [0, 1, 0], DOWN = [0, -1, 0], V = (p, y) => [p[0], y, p[1]], len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), at = (a, b, u) => { const L = len(a, b); return [a[0] + (b[0] - a[0]) * u / L, a[1] + (b[1] - a[1]) * u / L]; };
const O = p => [p[0] + .85, p[1] + 1.15, ...p.slice(2)], R = l => l.map(O); // aerial view -> LiDAR position
const push = (a, b, u, d) => { const p = at(a, b, u), n = Kit.out(a, b); return [p[0] + n[0] * d, p[1] + n[2] * d]; };

// the folded roof: x, z, height
const [A, B, C, D, E, F, G, H, I, J] = R([[61.7, 7.6, 10.6], [83.5, 9.3, 10.25], [95, 10.7, 9.75], [121.5, 13.9, 8.55], [121.2, 16.3, 8.5], [102.9, 15.7, 9.3], [84.6, 19.1, 7.7], [84.1, 17.2, 9], [77.3, 13.9, 10.3], [63.9, 15.4, 10.45]]);
const FOLDS = [[A, B, I], [A, I, J], [B, H, I], [B, C, H], [C, F, H], [H, F, G], [C, D, F], [D, E, F]];
function under(x, z) { // height of the roof's underside
  let best = null; for (const [p, q, r] of FOLDS) { const d = (q[1] - r[1]) * (p[0] - r[0]) + (r[0] - q[0]) * (p[1] - r[1]), s = ((q[1] - r[1]) * (x - r[0]) + (r[0] - q[0]) * (z - r[1])) / d, t = ((r[1] - p[1]) * (x - r[0]) + (p[0] - r[0]) * (z - r[1])) / d, m = Math.min(s, t, 1 - s - t); if (!best || m > best[0]) best = [m, s * p[2] + t * q[2] + (1 - s - t) * r[2]]; }
  return best[1] - .42;
}
// glass from y0 up to the sloping roof; y0 may be a function of the point
function hall(K, a, b, y0, { glass = GLAZE, bay = 2.1, step = 1.45 } = {}) {
  const L = len(a, b), n = Math.max(1, Math.round(L / bay)), lo = p => typeof y0 === 'function' ? y0(p) : y0;
  for (let i = 0; i <= n; i++) {
    const p = at(a, b, L * i / n), hp = under(...p); K.beam(V(p, lo(p)), V(p, hp), .13, .2, FRAME); if (i === n) break;
    const q = at(a, b, L * (i + 1) / n), hq = under(...q); K.quad(V(p, lo(p)), V(q, lo(q)), V(q, hq), V(p, hp), Kit.out(a, b), glass, GLASS);
    for (let y = Math.max(lo(p), lo(q)) + .06; y < Math.min(hp, hq); y += step) K.beam(V(p, y), V(q, y), .16, .1, FRAME);
  }
}
// a concrete retaining wall with a parapet; `solid` stops the player on both sides
function retain(K, solid, a, b, { y0 = FOOT, top = 8, top1 = top, stop = true } = {}) {
  const n = Kit.out(a, b), P = (p, d) => [p[0] + n[0] * d, p[1] + n[2] * d], a1 = P(a, -.35), b1 = P(b, -.35);
  K.quad(V(a, y0), V(b, y0), V(b, top1), V(a, top), n, CONC, PLAIN); K.quad(V(a1, y0), V(b1, y0), V(b1, top1), V(a1, top), n.map(v => -v), CONC, PLAIN); K.quad(V(a, top), V(b, top1), V(b1, top1), V(a1, top), UP, PALE);
  for (const [p, q, h] of [[a, a1, top], [b, b1, top1]]) K.quad(V(p, y0), V(q, y0), V(q, h), V(p, h), p === a ? [a[0] - b[0], 0, a[1] - b[1]] : [b[0] - a[0], 0, b[1] - a[1]], CONC);
  if (stop) solid([P(a, .05), P(b, .05), P(b, -.55), P(a, -.55)], Math.max(top, top1));
}
// ribbon windows in a retaining wall under a band of ribbed metal that swells out of the wall. secs: [metres along, how far out, lower edge]
function fold(K, a, b, secs, { top = 8.06, sill = 3.5, head = 5.2, ribbon = null, glass = RIBBON } = {}) {
  const L = len(a, b), [r0, r1] = ribbon || [secs[0][0], secs.at(-1)[0]]; K.glazing(at(a, b, r0), at(a, b, r1), sill, head, { glass, frame: FRAME, bay: 1.5, bars: [(sill + head) / 2 + .15], push: .04 }); K.wall(at(a, b, r0), at(a, b, r1), sill - .14, sill, PALE, PLAIN, .16);
  const n = Kit.out(a, b);
  for (let i = 0; i + 1 < secs.length; i++) { const [u, d, y] = secs[i], [v, e, z] = secs[i + 1], p = push(a, b, u, d), q = push(a, b, v, e), p0 = at(a, b, u), q0 = at(a, b, v);
    K.quad(V(p, y), V(q, z), V(q, top), V(p, top), n, METAL, BOARD); K.quad(V(p, y), V(q, z), V(q0, z), V(p0, y), DOWN, SOFFIT); K.quad(V(p, top), V(q, top), V(q0, top), V(p0, top), UP, PALE); K.beam(V(p, top - .02), V(q, top - .02), .12, .16, PALE); K.beam(V(p, y), V(q, z), .1, .1, PALE); }
  for (const [s, k] of [[secs[0], -1], [secs.at(-1), 1]]) if (s[1] > .1) { const p = push(a, b, s[0], s[1]), q = at(a, b, s[0]); K.quad(V(p, s[2]), V(q, s[2]), V(q, top), V(p, top), [(b[0] - a[0]) * k, 0, (b[1] - a[1]) * k], METAL, BOARD); }
}
// a pale metal lab box that leans out toward the top; h gives a roof height per corner
function labBox(K, solid, ring, h, { open = false } = {}) {
  let r = ring.map((p, i) => [...p, h[i]]); if (ringOut(ring) !== ring) r = r.reverse();
  const c = r.reduce((s, p) => [s[0] + p[0] / r.length, s[1] + p[1] / r.length], [0, 0]), out = (p, d) => { const x = p[0] - c[0], z = p[1] - c[1], l = Math.hypot(x, z); return [p[0] + x / l * d, p[1] + z / l * d]; };
  r.forEach((a, i) => { const b = r[(i + 1) % r.length], n = Kit.out(a, b), L = len(a, b), t = d => [V(out(a, d), a[2]), V(out(b, d), b[2])], [p, q] = t(.35);
    K.wall(a, b, TOP, TOP + .3, CONC, PLAIN, .06); K.quad(V(a, TOP), V(b, TOP), q, p, n, BOX, BOARD); const dn = (v, d) => [v[0], v[1] - d, v[2]]; K.beam(dn(p, .2), dn(q, .2), .22, .42, PALE); K.beam(V(a, TOP), p, .16, .16, PALE);
    const k = Math.floor(L / 3.2); for (let j = 1; j < k; j++) { const m = j / k, u = at(a, b, L * m); K.beam(V(u, TOP + .3), p.map((v, x) => v + (q[x] - v) * m), .07, .07, PALE); }
    if (open) K.quad(V(a, 8), V(b, 8), q, p, n.map(v => -v), CONC); });
  const y = v => open ? 8 : v[2] - .02; for (let i = 1; i + 1 < r.length; i++) K.tri(V(out(r[0], .3), y(r[0])), V(out(r[i], .3), y(r[i])), V(out(r[i + 1], .3), y(r[i + 1])), UP, open ? GRAVEL : DECK);
  solid(r.map(p => out(p, .16)), Math.max(...h));
}
function stack(K, x, z, dx, dz, top = 18.9) { // exhaust stack with its elbow
  const ring = (r, n = 10) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * 6.283) * r, z + Math.sin(i / n * 6.283) * r]);
  K.prism(ring(.46), 11, top, STEEL, DARK); K.prism(ring(.54), 13.6, 13.75, FRAME); K.beam([x, 11.6, z], [x + dx, 9.4, z + dz], 1, 1, STEEL); K.beam([x + .75, 10.5, z], [x + .75, 13.7, z], .14, .14, DARK); K.beam([x, 13.4, z], [x + .75, 13.4, z], .1, .1, DARK);
}

// outline of the deck, the same as _deck in tools/bake_world.py
const DECK_EDGE = [[67.9, -3.4], [70.15, -5.45], [70.5, -6], [98.9, -3.7], [123.4, -2.1], [123.4, -4], [127.9, -4.3], [130.3, -4.3], [130.3, -2], [156, -3.6], [184, -3.5], [184, 37.9], [152, 35.8], [138.2, 37.4], [138.05, 45], [133, 45.3], [133, 41], [126.2, 41], [122.6, 40], [124.5, 28], [125.2, 17.3], [122.8, 18], [122.6, 15.8], [120.8, 15.7], [120.8, 14.6], [108, 13.1], [95, 11.6], [83, 10.2], [66.9, 9.2]];
export function buildChem({ building, material }) {
  const K = new Kit(), solids = [], solid = (ring, top) => solids.push({ rings: [ringOut(ring)], base: FOOT, top });
  const area = (ring, y, col) => K.cap(R(ring), y, col);
  // --- the planted deck: brick walks, lawns, gravel
  const hole = [[140.2, 14], [174.5, 12.7], [174.2, 18.3], [182.3, 20.7], [183, 22.7], [174, 21.6], [146.7, 19], [140.2, 18.3]];
  area([[67.9, -3.4], [70.15, -5.45], [75.3, -1], [72.2, 6.8], [117, 10], [117.2, 6.8], [123, 7.4], [123.4, -4], [127.9, -4], [126.8, 9.9], [126.8, 22.8], [126.2, 41], [122.6, 40], [124.5, 28], [125.2, 17.3], [122.8, 18], [122.6, 15.8], [120.8, 15.7], [120.8, 14.6], [95, 11.6], [83, 10.2], [66.9, 9.2]], TOP, BRICK);
  area([[126.8, 9.8], [171.7, 8.8], [184, 17], [184, 20.7], [182.3, 20.7], [174.2, 18.3], [174.5, 12.7], [140.2, 14], [140.2, 18.3], [126.8, 18.3]], TOP, BRICK); area([[126.8, 18.3], [140.2, 18.3], [146.7, 19], [174, 21.6], [183, 22.7], [182.3, 20.7], [184, 20.7], [184, 26.5], [139.2, 23.9], [126.8, 22.9]], TOP, BRICK);
  const LAWN = 7.24;
  area([[70.5, -6], [98.9, -3.7], [123.7, -2.1], [123, 7.4], [117.2, 6.8], [117, 10], [72.2, 6.8], [75.3, -1]], LAWN, GRASS);
  area([[127.9, -4.3], [130.3, -4.3], [130.3, -2], [156, -3.6], [184, -3.5], [184, 17], [171.7, 8.9], [126.8, 9.9]], LAWN, GRASS);
  area([[127.1, 22.8], [139.2, 23.7], [184, 26.3], [184, 37.9], [152, 35.8], [138.2, 37.4], [138.05, 45], [133, 45.3], [133, 41], [126.2, 41]], LAWN, GRASS);
  area([[167, 4.1], [171.7, 4.1], [171.7, 9], [167.5, 8.8]], LAWN + .03, BRICK); area([[139.2, 23.7], [141.3, 23.8], [141.3, 29], [139.2, 28.8]], LAWN + .03, BRICK);
  area([[81, 0], [88.2, 0], [88, 5], [80.5, 4.5]], LAWN + .03, GRAVEL); area([[168, 25.3], [184, 26.3], [180, 28.8], [168, 28.4]], LAWN + .03, GRAVEL); area([[164, 6], [167, 5.6], [169.5, 8.8], [167.5, 8.8]], LAWN + .03, GRAVEL);
  area([[76, .7], [80.8, .7], [80.3, 4.5], [73.6, 4.1]], LAWN + .03, STRAW);
  for (const [p, q] of [[[81, 0], [88.2, 0]], [[88.2, 0], [88, 5]], [[80.5, 4.5], [88, 5]], [[76, .3], [81, .3]], [[72.2, 6.8], [117, 10]], [[75.3, -1], [72.2, 6.8]], [[126.8, 9.9], [167.5, 9]], [[171.7, 8.9], [184, 17]], [[127.9, -4.3], [126.8, 9.9]], [[127.1, 22.8], [126.2, 41]], [[127.1, 22.8], [139.2, 23.7]]]) K.beam(V(O(p), 7.2), V(O(q), 7.2), .3, .32, PALE);
  for (const [p, q, h] of [[[70.6, -5.9], [75.3, -1], 7.6], [[75.3, -1], [72.2, 6.8], 7.75]]) { const a = O(p), b = O(q), n = Kit.out(a, b), P = (r, d) => [r[0] + n[0] * d, r[1] + n[2] * d], s = [P(a, .18), P(b, .18), P(b, -.18), P(a, -.18)]; K.prism(s, 6.9, h, CONC, PALE); solid(s, h); } // planter walls beside the walk
  for (const [p, q, c] of [[[184, -3.5], [184, 17], GRASS], [[184, 17], [184, 26.3], BRICK], [[184, 26.3], [184, 37.3], GRASS], [[138.05, 45], [133, 45.3], GRASS], [[133, 45.3], [133, 41], GRASS], [[133, 41], [126.2, 41], GRASS]]) K.wall(O(p), O(q), 5.4, c === GRASS ? LAWN : TOP, c);
  K.cap([[126.5, -6.4], [129.2, -6.4], [129.2, -3.1], [126.5, -3.1]], 7.2, GRASS); solid([[126.5, -6.4], [129.2, -6.4], [129.2, -3.1], [126.5, -3.1]], 6.6);
  // tufts of tall grass
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const tufts = (x0, z0, x1, z1, n, s = 1) => { for (let i = 0; i < n; i++) { const c = O([x0 + (x1 - x0) * rnd(), z0 + (z1 - z0) * rnd()]), col = ['#a9a054', '#8f9a4a', '#b9a562', '#7f9446'][i % 4]; for (let k = 0; k < 6; k++) { const t = k * 1.047 + rnd(), h = s * (.55 + rnd() * .5), w = .07, dx = Math.cos(t), dz = Math.sin(t), a = [c[0] - dz * w, LAWN, c[1] + dx * w], b = [c[0] + dz * w, LAWN, c[1] - dx * w], e = [c[0] + dx * .4 * s, LAWN + h, c[1] + dz * .4 * s]; K.tri(a, b, e, [dx, .4, dz], col); K.tri(a, b, e, [-dx, -.4, -dz], col); } } };
  tufts(76, 1, 80.4, 4.2, 34); tufts(89, 6.2, 116, 7.4, 26); tufts(74.5, 5.4, 88, 6.4, 16); tufts(141, 0, 155, 3.5, 16); tufts(158, 30, 183, 34.5, 24); tufts(128.5, 24, 138, 26.5, 12); tufts(174, 0, 183, 8, 16);
  // --- retaining walls. Outer faces first north, then south, west and the courtyard
  const N1 = R([[70.5, -6], [98.9, -3.7], [123.7, -2.1]]), N2 = R([[130.3, -2], [156, -3.6], [173.5, -3.6], [188, -3.4]]), S3 = R([[188, 38.2], [152, 35.8], [138.2, 37.4]]), W3 = R([[115.5, 43.6], [122.5, 40], [124.5, 28], [125.2, 17.3]]);
  retain(K, solid, N1[0], N1[1]); retain(K, solid, N1[1], N1[2], { top: 7.3 }); retain(K, solid, N2[0], N2[1]); retain(K, solid, N2[1], N2[2], { top: 7.3 }); retain(K, solid, N2[2], N2[3], { top: 8, top1: 7.4 }); retain(K, solid, O([130.3, -4.3]), N2[0]);
  retain(K, solid, S3[0], S3[1], { top: 7.4, top1: 8 }); retain(K, solid, S3[1], S3[2], { top: 7.3 }); retain(K, solid, S3[2], O([138, 46]), { top: 7.8, top1: 6.5 });
  retain(K, solid, W3[0], W3[1], { top: 5.6, top1: 7.9 }); retain(K, solid, W3[1], W3[2]); retain(K, solid, W3[2], W3[3]); retain(K, solid, O([66.9, 8.8]), O([67.8, -3]));
  K.wall(O([67.8, -3]), O([70.4, -5.8]), FOOT, 7, CONC); K.wall(O([123.7, -2.1]), O([127.9, -4.3]), FOOT, 7, CONC); retain(K, solid, O([125.2, 17.3]), O([122.9, 18]), { top: 8 }); // the faces below the walks
  // nobody gets in under the deck, the stairs or the ramp
  solids.push({ rings: [ringOut(R(DECK_EDGE)), ringOut(R(hole))], base: FOOT, top: 6.6 });
  const beneath = (a, b, w, n) => { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), s = [-(b[2] - a[2]) / L * w, (b[0] - a[0]) / L * w], P = t => a.map((v, i) => v + (b[i] - v) * t); for (let i = 0; i < n; i++) { const p = P(i / n), q = P((i + 1) / n); solid([[p[0] - s[0], p[2] - s[1]], [q[0] - s[0], q[2] - s[1]], [q[0] + s[0], q[2] + s[1]], [p[0] + s[0], p[2] + s[1]]], p[1] - .1); } };
  { const L = len(N1[0], N1[1]); fold(K, N1[0], N1[1], [[1.5, .05, 7.8], [9, 1, 5.25], [L, 1, 5.25]], { ribbon: [6, L] }); const M = len(N1[1], N1[2]); fold(K, N1[1], N1[2], [[0, 1, 5.25], [M - 1, .8, 5.25]], { top: 7.3 }); }
  { const L = len(N2[0], N2[1]); fold(K, N2[0], N2[1], [[4, .05, 7.8], [12, 1, 5.25], [L, 1, 5.25]], { ribbon: [9, L] }); const M = len(N2[1], N2[2]); fold(K, N2[1], N2[2], [[0, 1, 5.25], [M, .7, 5.6]], { top: 7.3 }); }
  { const L = len(S3[0], S3[1]); fold(K, S3[0], S3[1], [[11, .05, 7.8], [22, .8, 5.3], [L, 1, 5.2]], { ribbon: [18, L], top: 8.02 }); const M = len(S3[1], S3[2]); fold(K, S3[1], S3[2], [[0, 1, 5.2], [M - .6, .3, 6.4]], { top: 7.3 }); }
  // --- sunken courtyard: folded metal over ribbon windows on both long sides, stairs at the far end
  const h = R(hole), FLOOR = 2.35, court = (a, b, o) => retain(K, solid, a, b, { y0: FOOT, ...o });
  const cn = [h[1], h[0]], cs = [h[7], h[6]], cs2 = [h[6], h[5]]; // north side faces south: east to west; south side faces north: west to east
  court(...cn, { top: 8 }); court(...cs, { top: 8.05 }); court(...cs2, { top: 8.05 }); court(h[5], h[4], { top: 8.05 }); court(h[2], h[1], { top: 8 }); court(h[3], h[2], { top: 8 }); // the top of the stairs stays open
  { const L = len(...cn); fold(K, ...cn, [[3, .1, 6.9], [9, .7, 5.35], [22, .9, 5], [L, .5, 5.1]], { ribbon: [7, L - 1], glass: GLAZE }); const M = len(...cs2); fold(K, ...cs2, [[0, .3, 5.2], [12, .9, 5], [M - 3, .6, 5.4], [M, .1, 6.6]], { ribbon: [0, M - 4], top: 8.1, glass: GLAZE }); }
  K.cap(h, FLOOR, GRAVEL);
  for (const q of [[[146, 16.6], [174, 17.6], [174, 20.8], [146, 18.4]], [[167.5, 17.4], [173.9, 13.4], [174, 17.8]], [[153.5, 17], [157, 14.4], [159, 14.4], [156, 17]], [[158, 17], [161.5, 14.2], [163, 14.2], [160.5, 17.1]]]) area(q, FLOOR + .03, PALE);
  for (const [x, z, s] of [[165.8, 15.6, 1], [166.2, 16.9, .8]]) K.beam(V(O([x - s * .8, z]), FLOOR + .35), V(O([x + s * .8, z + .2]), FLOOR + .4), .9 * s, .8, '#b7b0a0', PLAIN, .6 * s, .6); for (const [x, z] of [[165.8, 15.6], [166.2, 16.9]]) { const p = O([x, z]); solid([[p[0] - .85, p[1] - .45], [p[0] + .85, p[1] - .25], [p[0] + .85, p[1] + .55], [p[0] - .85, p[1] + .4]], FLOOR + .8); }
  { const a = [172.6, FLOOR, 20.6], b = [183.4, TOP, 22.85], n = 30, s = [-.204, .979], w = 1, P = (t, k, y) => { const m = k * (1.75 - .7 * t); return [a[0] + (b[0] - a[0]) * t + s[0] * m, y, a[2] + (b[2] - a[2]) * t + s[1] * m]; }; // stairs
    for (let i = 0; i < n; i++) { const y = a[1] + (b[1] - a[1]) * (i + 1) / n; K.quad(P(i / n, -w, y), P((i + 1) / n, -w, y), P((i + 1) / n, w, y), P(i / n, w, y), UP, PALE); K.quad(P(i / n, -w, y - .17), P(i / n, w, y - .17), P(i / n, w, y), P(i / n, -w, y), [-1, 0, 0], CONC); }
    for (const k of [-w, w]) K.quad(P(0, k, FOOT), P(1, k, FOOT), P(1, k, b[1] - .1), P(0, k, a[1]), [s[0] * k, 0, s[1] * k], CONC); beneath(a, b, 1, 12);
    for (const k of [-.84, .8]) K.beam(P(.05, k, a[1] + 1.25), P(.93, k, b[1] + .67), .06, .06, STEEL); K.quad([183.2, TOP + .01, 21.7], [184.3, TOP + .01, 21.9], [184, TOP + .01, 24], [183, TOP + .01, 23.95], UP, PALE); }
  { const a = O([140.25, 14.2]), b = O([140.25, 18.2]); K.glazing(a, b, FLOOR, 6.9, { glass: GLAZE, frame: FRAME, bay: 1.3, bars: [4.7], push: .05 }); K.wall(at(a, b, 1.4), at(a, b, 3.2), FLOOR, 4.6, DARK, GLASS, .1); K.beam(V(O([140.2, 16.2]), 5.9), V(O([144.6, 16.4]), 5.8), 3.9, .22, PALE); K.beam(V(O([144.2, 15]), FLOOR), V(O([144.2, 15]), 5.8), .16, .16, STEEL); } // way in below the middle box
  // --- the glass hall
  for (const [p, q, r] of FOLDS) { K.tri(V(p, p[2]), V(q, q[2]), V(r, r[2]), UP, ROOF, PLAIN); K.tri(V(p, p[2] - .4), V(q, q[2] - .4), V(r, r[2] - .4), DOWN, PALE); }
  { const rim = [A, B, C, D, E, F, G, H, I, J]; rim.forEach((p, i) => { const q = rim[(i + 1) % rim.length]; K.beam(V(p, p[2] - .2), V(q, q[2] - .2), .14, .46, PALE); }); K.beam(V(H, H[2] + .02), V(F, F[2] + .02), .16, .1, PALE); }
  const ramp = R([[65.9, 20.5, 2.95], [84, 18.75, 4.1], [100, 17, 5.4], [106, 16.95, 5.76], [122.8, 16.95, TOP]]), slope = p => { for (let i = 0; i + 1 < ramp.length; i++) if (p[0] <= ramp[i + 1][0]) return ramp[i][2] + (ramp[i + 1][2] - ramp[i][2]) * Math.max(0, p[0] - ramp[i][0]) / (ramp[i + 1][0] - ramp[i][0]); return TOP; };
  const w = R([[63.8, 9], [83, 10.2], [95, 11.6], [108, 13.1], [120.8, 14.6], [120.8, 15.7], [102.9, 15], [84.3, 17.2], [77, 12.9], [65.8, 14.3]]);
  hall(K, w[9], w[0], 2.9); hall(K, w[8], w[9], 2.9); hall(K, w[7], w[8], 2.9); hall(K, w[6], w[7], p => slope(p) + .5); hall(K, w[5], w[6], p => slope(p) + .5, { step: 1.2 });
  for (let i = 5; i < 9; i++) K.wall(w[i], w[i + 1], FOOT, i > 6 ? 2.95 : 5, CONC); K.quad(V(w[5], 4.9), V(w[6], 4.9), V(w[6], slope(w[6]) + .5), V(w[5], slope(w[5]) + .5), [0, 0, 1], CONC); K.quad(V(w[6], 4.9), V(w[7], 4), V(w[7], slope(w[7]) + .5), V(w[6], slope(w[6]) + .5), [0, 0, 1], CONC); K.wall(w[9], w[0], FOOT, 2.95, CONC);
  { const a = w[0], b = w[1], L = len(a, b); K.wall(a, b, FOOT, TOP, CONC); K.panel(a, b, [[0, 7], [L * .8, 7], [L * .8, under(...at(a, b, L * .8))], [0, under(...a)]], CONC, PLAIN, .1, .02); const m = at(a, b, L * .8); hall(K, m, b, 7.7, { glass: FROST, bay: 1.3, step: 9 }); K.wall(m, b, 7, 7.7, CONC); // north side: concrete, then a frosted ribbon along the walk
    for (let i = 1; i < 4; i++) { K.wall(w[i], w[i + 1], FOOT, 7.7, CONC); hall(K, w[i], w[i + 1], 7.7, { glass: FROST, bay: 1.3, step: 9 }); } hall(K, w[4], w[5], TOP, { bay: 1.2, step: 9 }); }
  { const a = w[8], b = w[9], u = len(a, b) - 4.5; K.wall(at(a, b, u), at(a, b, u + 2.1), 2.9, 5.1, DARK, GLASS, .14); K.wall(at(a, b, u - .1), at(a, b, u + 2.2), 5.1, 5.25, FRAME, PLAIN, .2); } // doors off the brick terrace
  // ramp up to the deck, squeezed between the hall and the wedge
  for (let i = 0; i + 1 < ramp.length; i++) { const p = ramp[i], q = ramp[i + 1], n = Kit.out(q, p), S = (r, d, y) => [r[0] + n[0] * d, y, r[1] + n[2] * d];
    K.quad(S(p, -1.25, p[2]), S(q, -1.25, q[2]), S(q, 1.2, q[2]), S(p, 1.2, p[2]), UP, PALE); for (const d of [1.2, -1.25]) if (d > 0 || i < 1) { K.quad(S(p, d, FOOT), S(q, d, FOOT), S(q, d, q[2] + .15), S(p, d, p[2] + .15), n.map(v => v * d), CONC); K.quad(S(p, d - .02 * Math.sign(d), p[2]), S(q, d - .02 * Math.sign(d), q[2]), S(q, d - .02 * Math.sign(d), q[2] + .15), S(p, d - .02 * Math.sign(d), p[2] + .15), n.map(v => -v * d), CONC);
      if (d < 0 || i < 2) { const L = len(p, q), k = Math.round(L / 2); for (let j = 0; j <= k; j++) { const t = j / k, r = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], y = p[2] + (q[2] - p[2]) * t; K.beam(S(r, d * .97, y), S(r, d * .97, y + 1.1), .06, .06, STEEL); } for (const y of [.4, .75, 1.1]) K.beam(S(p, d * .97, p[2] + y), S(q, d * .97, q[2] + y), .05, .05, STEEL); }
      const f = r => [r[0] + n[0] * d, r[1] + n[2] * d], g = r => [r[0] + n[0] * (d + .5 * Math.sign(d)), r[1] + n[2] * (d + .5 * Math.sign(d))]; if (i < 2) solid([f(p), f(q), g(q), g(p)], q[2] + 1.1); } }
  for (let i = 0; i < 3; i++) { const v = p => [p[0], p[2], p[1]]; beneath(v(ramp[i]), v(ramp[i + 1]), 1.25, i === 2 ? 2 : 6); }
  solid(R([[107, 12.2], [121.5, 13.9], [121.2, 16.3], [116, 16.15], [107, 14]]), 8.6); // the low east end of the roof
  // --- the wedge: a concrete base and glass, wrapped in folded metal
  const r = R([[99.9, 18.15, 7.45], [123.7, 17.9, 9.1], [123.3, 20.9, 8.95], [101.6, 22.8, 7.3]]), i4 = R([[101, 18.3], [123.2, 18.05], [122.8, 20.1], [102.4, 21.7]]), hy = p => 7.35 + (p[0] - 101) / 23.5 * 1.6 - .3;
  K.quad(...r.map(p => V(p, p[2])), UP, ROOF); K.quad(...r.map(p => V(p, p[2] - .3)), DOWN, SOFFIT); r.forEach((p, i) => { const q = r[(i + 1) % 4]; K.beam(V(p, p[2] - .13), V(q, q[2] - .13), .14, .32, PALE); });
  const leaf = (a, b, y0, glass) => { const L = len(a, b), n = Math.max(1, Math.round(L / 1.7)); for (let i = 0; i <= n; i++) { const p = at(a, b, L * i / n); if (glass) K.beam(V(p, y0), V(p, hy(p)), .1, .16, FRAME); if (i < n) { const q = at(a, b, L * (i + 1) / n); K.quad(V(p, y0), V(q, y0), V(q, hy(q)), V(p, hy(p)), Kit.out(a, b), glass ? GLAZE : METAL, glass ? GLASS : BOARD); if (glass) for (const y of [4.6, 5.9]) K.beam(V(p, y), V(q, y), .12, .09, FRAME); } } };
  leaf(i4[2], i4[3], 3.4, true); leaf(i4[3], i4[0], 3.4, true); leaf(i4[0], i4[1], 5.3, false); leaf(i4[1], i4[2], 7, false); i4.forEach((p, i) => K.wall(p, i4[(i + 1) % 4], FOOT, i ? 3.5 : 5.4, CONC, PLAIN, .05)); K.wall(i4[1], i4[2], 3.4, 7.1, CONC);
  { const a = r[2], b = r[3], L = len(a, b), T = u => V(at(a, b, u), a[2] + (b[2] - a[2]) * u / L - .28), Q = (u, y) => { const p = push(a, b, u, -.35); return V(p, y); }, n = Kit.out(a, b); K.quad(T(0), T(L), Q(L * .72, 4.75), Q(L * .16, 4.75), [n[0], -.15, n[2]], METAL, BOARD); K.beam(T(0), Q(L * .16, 4.75), .1, .1, PALE); K.beam(Q(L * .16, 4.75), Q(L * .72, 4.75), .1, .1, PALE); K.beam(Q(L * .72, 4.75), T(L), .1, .1, PALE); K.quad(Q(L * .16, 4.75), Q(L * .72, 4.75), V(at(i4[2], i4[3], L * .7), 5), V(at(i4[2], i4[3], L * .16), 5), DOWN, SOFFIT); }
  // --- lab boxes, their plant yards and stacks
  labBox(K, solid, R([[106, -3.3], [123.7, -2.1], [123, 7.4], [107.3, 3.9]]), [11.75, 11.75, 11.5, 11.6]); labBox(K, solid, R([[98.9, -3.7], [105.8, -3.3], [107.1, 3.9], [99.8, 3.2]]), [11, 11.3, 11.2, 11], { open: true });
  labBox(K, solid, R([[127.8, 12.8], [139.7, 12.4], [139.9, 20.1], [128.5, 19.7]]), [11.35, 11, 10.8, 11.15]);
  labBox(K, solid, R([[129.6, 27.8], [151.6, 29.5], [150.6, 35.5], [129.8, 38.2]]), [11.3, 10.95, 10.8, 11.1]); labBox(K, solid, R([[152.2, 30], [157.5, 30.2], [157.3, 35.4], [151.2, 35.3]]), [10.3, 10.3, 10.3, 10.3], { open: true });
  labBox(K, solid, R([[157.7, -3.4], [173.5, -3.4], [173.5, 4.1], [161.2, 3.9]]), [11.35, 10.8, 10.7, 11.05]); labBox(K, solid, R([[156, -3.4], [157.4, -3.4], [160.9, 3.9], [156, 3.8]]), [9.8, 9.9, 9.9, 9.8], { open: true });
  const unit = (x, z, w, d, y, col) => K.prism(R([[x, z], [x + w, z], [x + w, z + d], [x, z + d]]), 8, y, col); unit(100.6, 1, 5.2, 1.7, 9.9, PALE); unit(100.8, -1, 1.4, 1.6, 9.4, '#4f9fb8'); unit(101.2, -2.4, 2, .8, 9.2, '#d6ab35'); unit(156.5, -1.5, 1.5, 4, 9.2, METAL); unit(153.3, 31.2, 3, 2.6, 9.5, METAL);
  stack(K, 107.15, 1.2, -2.6, -.4); stack(K, 160.5, 1.95, -1.8, .6, 18.7); stack(K, 151.6, 33.7, 2.4, .5, 18.7); { const u = R([[145, 27], [153.7, 27.3], [153.7, 28.9], [145, 28.4]]); K.prism(u, TOP, 8.6, METAL); solid(u, 8.6); }
  for (const [x, z] of [[111.5, 2.4], [116, -1], [133, 17.7], [167, 1.7], [130.8, 36], [141.6, 30.2]]) { const p = O([x, z]); K.beam([p[0], 11, p[1]], [p[0], 11.85, p[1]], .7, .7, PALE); }
  // --- long skylights
  for (const q of [[[139.2, 6.7], [164, 6], [167.5, 8.8], [139.2, 9.5]], [[141.7, 23.2], [168, 25], [167.9, 28], [141.5, 26]]]) { const s = ringOut(R(q)); s.forEach((a, i) => { const b = s[(i + 1) % 4]; K.wall(a, b, TOP, 7.5, CONC, PLAIN, .06); K.wall(a, b, 7.5, 8.35, FROST, GLASS); const L = len(a, b), n = Math.round(L / 1.6); for (let j = 0; j <= n; j++) { const p = at(a, b, L * j / n); K.beam(V(p, 7.5), V(p, 8.35), .08, .08, FRAME); } K.wall(a, b, 8.35, 8.62, PALE, PLAIN, .14); }); K.cap(s, 8.62, ROOF); K.cap(s, 8.36, PALE, PLAIN, -1); solid(s, 8.6); }

  building.rings = [ringOut(w)]; building.base = FOOT; building.top = 9.6; solid(i4, 8.6);
  building.clears = [[66, -4.2, 184, 12.5, 40], [61, 8, 126, 23.6, 40], [125.2, 12, 184, 41, 40], [118.5, 23.6, 126, 46, 40]];
  const mesh = K.mesh(material); mesh.userData.solids = solids; return mesh;
}

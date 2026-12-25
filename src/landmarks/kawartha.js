// Camp Kawartha Environment Centre (2009), 2505 Pioneer Road: a straw-bale teaching building by Fleming College students.
// Swept metal roof, living roof, thatched porch, curved bay, trackers and yard structures are measured in the 2025 LiDAR
// points and the aerial view, along the building's own axes (u along the front, v away from the road). Walls follow photos
// by the builders and the camp; the east and west sides are partly inferred. The camp's sign is left as a blank board.
import { Kit, picnic, GLASS, PLAIN, PLANK } from './kit.js';

const PLASTER = '#7d5f50', TRIM = '#5e2329', WHITE = '#ece8de', GLAZE = '#46585e', METAL = '#b4b8b8', EDGE = '#5c5f60', FOOT = '#a9adae', TIMBER = '#8d7a62', CEDAR = '#b57a4a', GREEN = '#2e6f5a', STONE = '#b8b1a2', DARK = '#33302e';
const W = (u, v) => [358 + .9652 * u + .2614 * v, 656 - .2614 * u + .9652 * v], F = 5.3;
const PROFILE = [[-8.4, 9.8], [-7.2, 10.05], [-5, 10.55], [-2.95, 11.15], [-2, 11.75], [-1, 12.55], [.25, 13.4], [1.5, 12.5], [2.5, 11.75], [3.45, 11.2], [5.4, 10.7], [7.6, 10.15], [8.8, 9.9]];
const roofAt = u => { const i = Math.max(1, PROFILE.findIndex(p => p[0] >= u)), [a, y] = PROFILE[i - 1], [b, z] = PROFILE[i]; return y + (z - y) * (u - a) / (b - a); };
const BANDS = [[8.86, '#4c4b50'], [9.02, '#6d302c'], [9.2, '#cdb987'], [11.05, '#ad6a42'], [11.22, '#6d302c'], [11.38, '#cdb987'], [12.25, '#ad6a42'], [12.4, '#cdb987'], [99, '#8c3f2e']];
const FRONT = [[8.86, '#4c4b50'], [9.2, '#cfae5c'], [99, '#8f4a34']];

export function buildKawartha({ building, material, heightAt }) {
  const K = new Kit(), solids = [], P = (u, y, v) => { const p = W(u, v); return [p[0], y, p[1]]; };
  const ring = r => r.map(p => W(...p)), rect = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const box = (u0, v0, u1, v1, y0, y1, c, top = c, kind = PLAIN) => K.prism(ring(rect(u0, v0, u1, v1)), y0, y1, c, top, kind);
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const shade = (c, k) => '#' + [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('');
  const both = (a, b, c, d, col, under = CEDAR) => { K.quad(a, b, c, d, [0, 1, 0], col); K.quad(...[a, b, c, d].map(p => [p[0], p[1] - .2, p[2]]), [0, -1, 0], under); };

  // cedar shingles laid in coloured bands between two points, stopping under `top(t)`
  const shingles = (a, b, y0, top, bands) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = t => [a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l];
    for (let y = y0; y < 13.4; y += .17) { const c = bands.find(q => y + .08 < q[0])[1]; for (let t = -rnd() * .2; t < l;) { const w = .2 + rnd() * .16, p = Math.max(0, t), q = Math.min(l, t + w), h = Math.min(y + .17, top(p) - .1, top(q) - .1); if (h > y + .02) K.wall(at(p), at(q), y, h, shade(c, .86 + rnd() * .26), PLAIN, .03); t += w; } } };
  // window with a rounded maroon surround
  const win = (a, b, y0, y1, bay = .6) => { const w = Math.hypot(b[0] - a[0], b[1] - a[1]);
    K.panel(a, b, [[-.18, y0 - .14], [w + .18, y0 - .14], [w + .18, y1 + .02], [w - .02, y1 + .2], [.02, y1 + .2], [-.18, y1 + .02]], TRIM, PLAIN, .05, .05); K.glazing(a, b, y0, y1, { glass: GLAZE, frame: WHITE, bay, push: .08, w: .09 }); };
  const S = (v, a, b) => [W(b, v), W(a, v)], N = (v, a, b) => [W(a, v), W(b, v)], E = (u, a, b) => [W(u, a), W(u, b)], Wt = (u, a, b) => [W(u, b), W(u, a)];

  // walls
  const main = rect(-7.9, -5.3, 8.3, 8), bay = []; for (let i = 0; i <= 16; i++) { const t = Math.PI * i / 16; bay.push([.75 + 3.4 * Math.cos(t), 8 + 2.35 * Math.sin(t)]); }
  for (const [p, q] of [N(-5.3, -7.9, 8.3), E(8.3, -5.3, 8), S(8, -7.9, 8.3), Wt(-7.9, -5.3, 8)]) { K.wall(p, q, F, 8.7, PLASTER); K.wall(p, q, F, 6.22, FOOT, PLAIN, .04); K.wall(p, q, 8.7, 9.75, '#7a4a34'); }
  for (let i = 0; i < 16; i++) { const p = W(...bay[i]), q = W(...bay[i + 1]); K.wall(p, q, F, 9.5, PLASTER); K.wall(p, q, F, 6.22, FOOT, PLAIN, .04); }
  shingles(...N(-5.3, -7.9, 8.3), 8.7, () => 9.85, FRONT); shingles(...E(8.3, -5.3, 8), 8.7, () => 9.85, FRONT); shingles(...Wt(-7.9, -5.3, 8), 8.7, () => 9.85, FRONT);
  const gable = (v, y0, dir) => { for (let i = 1; i < PROFILE.length; i++) { const [a, y] = [Math.max(-7.9, PROFILE[i - 1][0]), 0], b = Math.min(8.3, PROFILE[i][0]); K.quad(P(a, y0, v), P(b, y0, v), P(b, roofAt(b), v), P(a, roofAt(a), v), [.2614 * dir, 0, .9652 * dir], '#7a4a34'); } };
  gable(8, 8.7, 1); shingles(...S(8, -7.9, 8.3), 8.7, t => roofAt(8.3 - t), BANDS); gable(-1.95, 10, -1); shingles(...N(-1.95, -7.9, 8.3), 10.05, t => roofAt(t - 7.9), BANDS);

  // swept metal roof, its ends flaring out towards the peak
  const end = u => { const k = Math.max(0, 1 - Math.abs(u - .25) / 3.2); return [-2.2 - .5 * k, 8.5 + .55 * k]; };
  for (let i = 1; i < PROFILE.length; i++) { const [a, y] = PROFILE[i - 1], [b, z] = PROFILE[i], [a0, a1] = end(a), [b0, b1] = end(b);
    both(P(a, y, a0), P(b, z, b0), P(b, z, b1), P(a, y, a1), METAL); K.quad(P(a, y - .24, a1), P(b, z - .24, b1), P(b, z + .02, b1), P(a, y + .02, a1), [.26, 0, .96], EDGE); K.quad(P(a, y - .24, a0), P(b, z - .24, b0), P(b, z + .02, b0), P(a, y + .02, a0), [-.26, 0, -.96], EDGE); }
  K.wall(...Wt(-8.4, -2.2, 8.5), 9.56, 9.82, EDGE); K.wall(...E(8.8, -2.2, 8.5), 9.66, 9.92, EDGE); K.beam(P(.25, 13.42, -2.7), P(.25, 13.42, 9.05), .3, .06, '#c6c9c8');

  // living roof: a shallow tray of meadow grass and flowers
  K.prism(ring(rect(-8.4, -5.75, 8.7, -2)), 9.72, 10.12, EDGE, '#7f8a45');
  const tuft = (u, v, y, h, c) => { const a = rnd() * 6.3, d = .12 + rnd() * .16, l = [Math.cos(a) * d, Math.sin(a) * d], m = [rnd() * .16 - .08, rnd() * .16 - .08]; for (const s of [1, -1]) K.tri(P(u - l[0], y, v - l[1]), P(u + l[0], y, v + l[1]), P(u + m[0], y + h, v + m[1]), [s * -l[1], .3 * s, s * l[0]], c); };
  for (let i = 0; i < 420; i++) tuft(-8.1 + rnd() * 16.5, -5.5 + rnd() * 3.3, 10.1, .12 + rnd() * .2, ['#9aa24c', '#b5a653', '#80903f', '#c5a94e', '#a8894a'][rnd() * 5 | 0]);
  for (let i = 0; i < 40; i++) { const u = -8 + rnd() * 16.3, v = -5.5 + rnd() * 3; tuft(u, v, 10.26, .1, ['#e4c23e', '#c98ab0', '#efe6cf'][i % 3]); }

  // thatched porch on heavy posts, flagstones up to the glass doors
  const RY = 9.92, EY = 7.68, RU = .1, STRAW = ['#a8946a', '#b7a274', '#988560', '#c0ac7e', '#8e7c5a'];
  for (const s of [-1, 1]) { const u1 = s < 0 ? -2.65 : 2.85, n = 9; for (let r = 0; r < 5; r++) for (let j = 0; j < n * 2; j++) { const f = k => RU + (u1 - RU) * k, g = k => RY + (EY - RY) * k, k0 = r / 5, k1 = (r + 1) / 5 + .03, v0 = -10.25 + j * 4.5 / n / 2, v1 = v0 + 4.5 / n / 2, lift = .02 + rnd() * .05; K.quad(P(f(k0), g(k0), v0), P(f(k0), g(k0), v1), P(f(k1), g(k1) + lift, v1), P(f(k1), g(k1) + lift, v0), [0, 1, 0], STRAW[rnd() * 5 | 0]); }
    K.quad(P(RU, RY - .34, -10.2), P(RU, RY - .34, -5.75), P(u1, EY - .28, -5.75), P(u1, EY - .28, -10.2), [0, -1, 0], '#6e5a40');
    K.quad(P(RU, RY, -10.25), P(u1, EY, -10.25), P(u1, EY - .28, -10.2), P(RU, RY - .34, -10.2), [0, 0, -1], STRAW[2]); K.quad(P(u1, EY + .05, -10.25), P(u1, EY + .05, -5.75), P(u1, EY - .28, -5.75), P(u1, EY - .28, -10.2), [s, 0, 0], STRAW[0]);
    K.beam(P(RU, RY - .5, -10.05), P(RU + (u1 - RU) * .93, EY - .28, -10.05), .12, .24, TIMBER); for (const v of [-8.9, -7.8, -6.7]) K.beam(P(RU, RY - .42, v), P(RU + (u1 - RU) * .93, EY - .2, v), .1, .14, CEDAR);
    const pu = s < 0 ? -1.9 : 2.1; K.beam(P(pu, 7.78, -10.1), P(pu, 7.78, -5.4), .24, .26, TIMBER); for (const v of [-9.7, -7.8, -5.9]) { box(pu - .13, v - .13, pu + .13, v + .13, F, 7.7, TIMBER); box(pu - .28, v - .28, pu + .28, v + .28, F, 6.2, STONE); solids.push(rect(pu - .25, v - .25, pu + .25, v + .25)); K.beam(P(pu, 7.1, v), P(pu - s * .55, 7.75, v), .1, .12, TIMBER); } }
  K.beam(P(RU, RY + .03, -10.3), P(RU, RY + .03, -5.75), .34, .1, '#cfcabd'); K.beam(P(-1.4, 8.62, -10.05), P(1.6, 8.62, -10.05), .12, .18, TIMBER); box(-.75, -10.18, .95, -10.12, 8.02, 8.5, CEDAR);
  K.wall(...N(-5.3, -1.1, 1.3), 6.02, 8.42, DARK, PLAIN, .05); for (const u of [-.92, .16]) { K.wall(...N(-5.3, u, u + .88), 6.25, 7.1, GLAZE, GLASS, .08); K.wall(...N(-5.3, u, u + .88), 7.2, 8.25, GLAZE, GLASS, .08); }
  for (const u of [-.1, .3]) K.beam(P(u, 6.95, -5.45), P(u, 7.45, -5.45), .05, .05, '#b9b6ae');

  // windows: front, curved bay, south side and gable, ends
  for (const u of [-6.4, -3.9, 3.6, 6.1]) win(...N(-5.3, u, u + 1.05), 6.95, 8.2, .55);
  for (let k = 0; k < 5; k++) { const t = Math.PI * (.12 + .19 * k), e = d => [.75 + 3.42 * Math.cos(t + d), 8 + 2.37 * Math.sin(t + d)], d = .4 / Math.hypot(3.42 * Math.sin(t), 2.37 * Math.cos(t)); win(W(...e(-d)), W(...e(d)), 6.85, 8.5, 1); }
  win(...S(8, 5.2, 7), 6.85, 8.45, .6); win(...S(8, -5.7, -3.9), 6.85, 8.45, .6); K.glazing(...S(8, .3, 1), 10.1, 10.95, { glass: GLAZE, frame: WHITE, bay: 1, push: .09, w: .08 });
  for (const v of [-3.6, .4, 4.4]) win(...E(8.3, v, v + 1.6), 6.9, 8.5, .8); for (const v of [-3.6, 4.2]) win(...Wt(-7.9, v, v + 1.6), 6.9, 8.5, .8); K.wall(...Wt(-7.9, .6, 1.8), 6.02, 8.2, TRIM, PLAIN, .05); K.wall(...Wt(-7.9, .72, 1.68), 6.02, 8.08, '#7a7f5a', PLAIN, .07); K.wall(...Wt(-7.9, .95, 1.45), 7.1, 7.85, GLAZE, GLASS, .09);
  // bay roof with its scalloped edge
  { const e = [], c = P(.75, 9.86, 8); for (let i = 0; i <= 24; i++) { const t = Math.PI * i / 24; e.push([.75 + 3.95 * Math.cos(t), 8 + 2.95 * Math.sin(t)]); }
    for (let i = 0; i < 24; i++) { const a = e[i], b = e[i + 1], p = W(...a), q = W(...b); K.tri(P(a[0], 9.52, a[1]), P(b[0], 9.52, b[1]), c, [0, 1, 0], METAL); K.tri(P(a[0], 9.2, a[1]), P(b[0], 9.2, b[1]), P(.75, 9.2, 8), [0, -1, 0], CEDAR); K.wall(p, q, 9.2, 9.54, i % 2 ? TRIM : shade(TRIM, 1.18)); K.wall(p, q, 9.08, 9.24, i % 2 ? '#4c4b50' : '#5a585c', PLAIN, .02); K.wall(q, p, 9.08, 9.24, '#4c4b50', PLAIN, -.02); } }

  // south side: solar water panel, downspout, weather mast, buried tank lid
  K.quad(P(-7.7, 6.2, 8.75), P(-6.5, 6.2, 8.75), P(-6.5, 8.5, 8.2), P(-7.7, 8.5, 8.2), [.26, .2, .96], '#232a33', GLASS); K.quad(P(-7.7, 6.2, 8.75), P(-6.5, 6.2, 8.75), P(-6.5, 8.5, 8.2), P(-7.7, 8.5, 8.2), [-.26, -.2, -.96], EDGE);
  K.beam(P(8.45, 6, 8.15), P(8.45, 9.6, 8.15), .1, .1, WHITE); for (const u of [7.3, 7.6]) K.beam(P(u, 5.9, 8.75), P(u, 11, 8.75), .04, .04, '#a4a7a8'); for (let y = 6.3; y < 11; y += .4) K.beam(P(7.3, y, 8.75), P(7.6, y, 8.75), .03, .03, '#a4a7a8'); K.beam(P(7.45, 11, 8.75), P(7.45, 15.9, 8.75), .05, .05, '#a4a7a8'); solids.push(rect(7.2, 8.6, 7.7, 8.9));

  // two sun-tracking solar arrays on posts
  for (const [u0, v0, y0, y1] of [[7, 12, 10.85, 8.45], [11.6, 11.8, 10.9, 8.5]]) { const u1 = u0 + 3.5, v1 = v0 + 3.5, Q = (a, b, l) => P(u0 + (u1 - u0) * a, y0 + (y1 - y0) * b + l, v0 + (v1 - v0) * b), pan = (l, n, c, k) => K.quad(Q(0, 0, l), Q(1, 0, l), Q(1, 1, l), Q(0, 1, l), [0, n, 0], c, k);
    pan(0, 1, '#2b3a54', PLAIN); pan(-.1, -1, '#c5c8c8', PLAIN); for (let i = 0; i <= 6; i++) K.beam(Q(i / 6, 0, .01), Q(i / 6, 1, .01), i % 3 ? .03 : .07, .03, '#9fabb8'); for (let i = 0; i <= 6; i++) K.beam(Q(0, i / 6, .01), Q(1, i / 6, .01), i % 3 ? .03 : .07, .03, '#9fabb8');
    const c = [u0 + 1.75, v0 + 1.75], g = heightAt(...W(...c)); box(c[0] - .13, c[1] - .13, c[0] + .13, c[1] + .13, g - .3, (y0 + y1) / 2 - .05, EDGE); K.beam(Q(.1, .5, -.18), Q(.9, .5, -.18), .14, .14, EDGE); solids.push(rect(c[0] - .15, c[1] - .15, c[0] + .15, c[1] + .15)); }

  // yard, in map coordinates
  const flat = solids.map(ring), G = heightAt, poly = (c, r, n, f = 1, t = 0) => Array.from({ length: n }, (_, i) => { const a = t + i / n * 6.2832; return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r * f]; });
  { const c = [364.5, 669.2], r = poly(c, .55, 10); K.prism(r, G(...c) - .2, G(...c) + .35, GREEN); flat.push(r); }
  { const c = [385.5, 685.7], g = G(...c), r = poly(c, 3.5, 16), tip = [c[0], g + 3.9, c[1]]; K.prism(r, g - .4, g + 1.95, '#e6dfcb'); const e = poly(c, 3.62, 16); e.forEach((p, i) => { const q = e[(i + 1) % 16]; K.tri([p[0], g + 1.9, p[1]], [q[0], g + 1.9, q[1]], tip, [0, 1, 0], i % 2 ? '#efe9d8' : '#e2dac5'); }); // yurt
    K.prism(poly(c, .5, 8), g + 3.5, g + 4, '#cfc7b2'); const d = [c[0] - 3.1, c[1] - 1.75], h = [-.49, -.87], n = [d[0] - h[1] * .5, d[1] + h[0] * .5], m = [d[0] + h[1] * .5, d[1] - h[0] * .5]; K.prism([n, m, [m[0] + .35, m[1] + .2], [n[0] + .35, n[1] + .2]], g - .2, g + 1.85, CEDAR, CEDAR, PLANK); flat.push(r); }
  const shed = (r, lo, hi, roofc, wall = '#9a7a55') => { const g = Math.min(...r.map(p => G(...p))); const o = [r[0], r[1], r[2], r[3]], h = [hi, hi, lo, lo]; // r[0]-r[1] is the high edge
    o.forEach((p, i) => { const j = (i + 1) % 4, q = o[j]; for (const s of [1, -1]) K.quad([p[0], g - .3, p[1]], [q[0], g - .3, q[1]], [q[0], h[j] - .1, q[1]], [p[0], h[i] - .1, p[1]], [s * (q[1] - p[1]), 0, -s * (q[0] - p[0])], wall, PLANK); });
    const m = [0, 1].map(k => o.reduce((t, p) => t + p[k] / 4, 0)), x = o.map((p, i) => [m[0] + (p[0] - m[0]) * 1.12, h[i], m[1] + (p[1] - m[1]) * 1.12]); both(...x, roofc); flat.push(o); };
  shed([[363.4, 621.9], [366, 621], [367.1, 624.9], [364.3, 625.8]], 8.05, 8.75, GREEN); shed([[383.7, 677.3], [385, 678.2], [383.9, 680.1], [382.6, 679.2]], 6.7, 7.2, GREEN);
  { const a = [324.1, 621.2], b = [333, 618.4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], g = G(328.5, 619.8), A = (e, t) => [e[0] - d[1] * 2.75 * Math.cos(t), g + 3 * Math.sin(t), e[1] + d[0] * 2.75 * Math.cos(t)], at = k => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; // hoop greenhouse
    for (let i = 0; i < 10; i++) { const t = Math.PI * i / 10, s = t + Math.PI / 10, n = [-d[1] * Math.cos(t + .15), Math.sin(t + .15), d[0] * Math.cos(t + .15)]; K.quad(A(a, t), A(b, t), A(b, s), A(a, s), n, '#d3dad4', GLASS); for (const [e, k] of [[a, -1], [b, 1]]) K.tri([e[0], g - .2, e[1]], A(e, t), A(e, s), [d[0] * k, 0, d[1] * k], k > 0 ? '#a88a62' : '#cbd2cb'); for (let j = 0; j <= 6; j++) K.beam(A(at(j / 6), t).map((v, q) => v + n[q] * .03), A(at(j / 6), s).map((v, q) => v + n[q] * .03), .06, .05, WHITE); }
    flat.push([[-1, a], [1, a], [1, b], [-1, b]].map(([s, e]) => [e[0] - d[1] * 2.75 * s, e[1] + d[0] * 2.75 * s])); }
  // stone seats: four arcs of slabs, and the edging by the garden below
  const slabs = (pts, h) => { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.1)), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (let j = 0; j < n; j++) { const w = l / n * .47 * (.85 + rnd() * .15), t = l * (j + .5) / n, c = [a[0] + d[0] * t, a[1] + d[1] * t], k = .24 + rnd() * .06, g = G(...c), r = [[-w, -k], [w, -k], [w * .95, k], [-w * .92, k]].map(([x, y]) => [c[0] + d[0] * x - d[1] * y, c[1] + d[1] * x + d[0] * y]); K.prism(r, g - .3, g + h + rnd() * .06, shade(STONE, .85 + rnd() * .25)); flat.push(r); } } };
  slabs([[356.5, 673.7], [359, 672], [361.2, 671.7], [364, 672.2]], .42); slabs([[357, 675.5], [359.7, 673.6], [362, 673.4], [364, 674]], .42); slabs([[357.7, 676.9], [360, 675.3], [362, 674.9], [364, 675.4]], .42); slabs([[358.7, 678.1], [361, 676.6], [363.7, 677]], .42);
  slabs([[348.5, 683.2], [352.5, 681.9], [354.4, 680.4], [354.2, 677.6], [353.4, 675.8]], .3); slabs(poly([325.3, 696.2], 2.1, 9), .36);
  for (const [x, z, w] of [[379.7, 650.2, .55], [390.9, 654.1, 1.5], [317.7, 678.6, 1.4]]) flat.push(picnic(K, x, G(x, z), z, w));
  // split-rail fence beside the porch, garden on the turning circle
  { const p = [[-2.7, -10], [-5.4, -10.1], [-8.2, -10]], q = p.map(([u, v]) => [u, G(...W(u, v)), v]); q.forEach(([u, g, v], i) => { box(u - .08, v - .08, u + .08, v + .08, g - .2, g + 1, TIMBER); if (i) for (const h of [.4, .8]) K.beam(P(q[i - 1][0], q[i - 1][1] + h, q[i - 1][2]), P(u, g + h, v), .09, .11, TIMBER); }); flat.push(ring(rect(-8.3, -10.15, -2.6, -9.95))); }
  for (let i = 0; i < 34; i++) { const a = rnd() * 6.3, r = 1 + Math.sqrt(rnd()) * 4.4, x = 345.8 + Math.cos(a) * r, z = 632.6 + Math.sin(a) * r, g = G(x, z), w = .35 + rnd() * .4, h = .35 + rnd() * .5, c = ['#a8923f', '#8f9440', '#c09a48', '#a86f45', '#6f8a40'][rnd() * 5 | 0], o = poly([x, z], w, 7, 1, a), m = poly([x, z], w * .7, 7, 1, a + .3); // low rounded clumps
    o.forEach((p, k) => { const q = o[(k + 1) % 7], e = m[k], f = m[(k + 1) % 7], n = [p[0] + q[0] - 2 * x, w, p[1] + q[1] - 2 * z], d = shade(c, .9 + rnd() * .2); K.quad([p[0], g - .1, p[1]], [q[0], g - .1, q[1]], [f[0], g + h * .75, f[1]], [e[0], g + h * .75, e[1]], n, d); K.tri([e[0], g + h * .75, e[1]], [f[0], g + h * .75, f[1]], [x, g + h, z], [0, 1, 0], shade(d, 1.12)); }); }

  building.rings = [ring(main), ring([...bay])]; building.base = 6; building.top = 10; building.clears = [[351.5, 644.5, 359.8, 652.5, 99], [367, 663.5, 378, 670, 99], [349.5, 648, 369, 667.5, 99], [322.5, 614.5, 334.5, 625, 99], [381.8, 682, 389.2, 689.5, 9]];
  const m = K.mesh(material); m.userData.solids = [...building.rings.map(r => ({ rings: [r], base: 5, top: 10, id: building.id })), ...flat.map(r => { const g = G(...r[0]); return { rings: [r], base: g - .5, top: g + 2.6 }; })]; return m;
}

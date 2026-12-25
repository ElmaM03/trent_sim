// The GO bus stop outside Gzowski College: a long glass shelter under a wide flat roof, with a coach waiting beside it.
// From the 2025 scan: the roof's size, angle and height, and the parked coach's length, width, height and position. The
// aerial view shows both, the concrete pad and the lamp. The scan met no solid walls under the roof, so the sides are
// taken to be glass; the shelter's frame, benches and doorways are a guess. The coach carries no logo.
import { Kit, PLAIN, GLASS, ringOut } from './kit.js';

const STEEL = '#8d959a', TRIM = '#b4b9ba', ROOF = '#a7aaa8', CONC = '#c9c3b6', FROST = '#c3d9da', WOOD = '#b98b57', GREEN = '#5fae3e', DEEP = '#2f7a43', WHITE = '#f2f3ee', DARK = '#23282c', PANE = '#33434c', LAMP = '#2c3833';
const frame = (o, d) => (s, t) => [o[0] + d[0] * s + d[1] * t, o[1] + d[1] * s - d[0] * t]; // s southwards, t eastwards
const G = frame([209.67, 147.55], [.0384, .9993]), B = frame([214.91, 145.72], [-.0695, .9976]);
const V = (p, y) => [p[0], y, p[1]], quad = (F, s0, s1, t0, t1) => ringOut([F(s0, t0), F(s1, t0), F(s1, t1), F(s0, t1)]);

function coach(K, y) { // s = 6.7 is the front, t = -1.3 the door side, next to the shelter
  const L = 6.7, P = (s, t, h) => V(B(s, t), y + h), n = (s, t, h = 0) => { const a = B(0, 0), b = B(s, t); return [b[0] - a[0], h, b[1] - a[1]]; };
  // half of the body's outline, bottom to top: [half width, height, colour of the strip above it]
  const O = [[1.24, .32, DARK], [1.27, .5, WHITE], [1.3, .95, WHITE], [1.3, 1.3, WHITE], [1.3, 3.1, WHITE], [1.27, 3.3, GREEN], [1.12, 3.55, WHITE], [0, 3.66]];
  const nose = h => L - (h < 1.3 ? .12 * (1.3 - h) : .3 * (h - 1.3) / 2.3), tail = h => -L + .06 * Math.max(0, h - 1.3);
  for (const m of [1, -1]) for (let i = 0; i + 1 < O.length; i++) { const [a, h, c] = O[i], [b, g] = O[i + 1];
    K.quad(P(tail(h), a * m, h), P(nose(h), a * m, h), P(nose(g), b * m, g), P(tail(g), b * m, g), n(0, m * (g - h + .01), (a - b) * 1), c);
    K.quad(P(nose(h), 0, h), P(nose(h), a * m, h), P(nose(g), b * m, g), P(nose(g), 0, g), n(1, 0, .1), c); K.quad(P(tail(h), 0, h), P(tail(h), a * m, h), P(tail(g), b * m, g), P(tail(g), 0, g), n(-1, 0), c === GREEN ? WHITE : c); }
  K.cap(quad(B, -L + .2, L - .3, -1.2, 1.2), y + .32, DARK, PLAIN, -1);
  const side = (m, s0, s1, h0, h1, c, k = PLAIN, o = .012) => K.quad(P(s0, (1.3 + o) * m, h0), P(s1, (1.3 + o) * m, h0), P(s1, (1.3 + o) * m, h1), P(s0, (1.3 + o) * m, h1), n(0, m), c, k);
  const front = (t0, t1, h0, h1, c, k = PLAIN, o = .02) => K.quad(P(nose(h0) + o, t0, h0), P(nose(h0) + o, t1, h0), P(nose(h1) + o, t1, h1), P(nose(h1) + o, t0, h1), n(1, 0, .1), c, k);
  const back = (t0, t1, h0, h1, c, k = PLAIN) => K.quad(P(tail(h0) - .015, t0, h0), P(tail(h0) - .015, t1, h0), P(tail(h1) - .015, t1, h1), P(tail(h1) - .015, t0, h1), n(-1, 0), c, k);
  for (const m of [1, -1]) {
    const e = m < 0 ? 5.05 : 6.3; side(m, -6.1, e, 1.75, 2.95, DARK); for (let s = -6; s + 1.4 < e; s += 1.55) side(m, s, s + 1.48, 1.82, 2.88, PANE, GLASS, .02);
    side(m, -6.6, e, 1.02, 1.12, GREEN); side(m, -6.6, e, .84, 1.02, DEEP); // two greens along the side, rising towards the tail
    K.tri(P(-6.6, 1.314 * m, 1.12), P(-3.2, 1.314 * m, 1.12), P(-6.6, 1.314 * m, 1.74), n(0, m), GREEN);
    for (const s of [-3.8, -2.2, -.6, 1, 2.4]) side(m, s - .01, s + .01, .5, 1.3, '#c9ccc8', PLAIN, .018); // luggage doors
    for (const s of [4.05, -3.95, -5.2]) { const w = (r, d, c) => { const at = i => [s + Math.cos(i * Math.PI / 6) * r, Math.max(.02, .5 + Math.sin(i * Math.PI / 6) * r)]; for (let i = 0; i < 12; i++) { const [a, b] = [at(i), at(i + 1)]; K.tri(P(s, d * m, .5), P(a[0], d * m, a[1]), P(b[0], d * m, b[1]), n(0, m), c); } }; w(.6, 1.316, '#3a3f42'); w(.5, 1.325, '#1c1f21'); w(.29, 1.335, '#b9bdbd'); w(.1, 1.34, '#6e7476'); }
  }
  side(-1, 5.2, 6.3, .42, 2.95, DARK); for (const s of [5.26, 5.78]) side(-1, s, s + .46, .52, 2.85, PANE, GLASS, .02); // the door
  front(-1.2, 1.2, 1.35, 2.85, DARK); front(-1.14, -.03, 1.42, 2.8, PANE, GLASS, .03); front(.03, 1.14, 1.42, 2.8, PANE, GLASS, .03);
  front(-.95, .95, 2.93, 3.2, DARK); front(-.8, .8, 2.99, 3.14, '#e0a13a', PLAIN, .03); // the lit route sign, left without words
  front(-1.24, 1.24, .95, 1.1, GREEN); front(-1.22, 1.22, .33, .6, DARK); for (const m of [1, -1]) { front(m * .72, m * 1.16, .68, .88, '#cdd6d8', PLAIN, .03); back(m * .95, m * 1.18, .8, 1.35, '#a83a31'); K.beam(P(6.5, 1.25 * m, 3), P(6.95, 1.5 * m, 2.8), .05, .05, DARK); K.beam(P(6.95, 1.5 * m, 2.85), P(6.95, 1.5 * m, 2.3), .2, .1, DARK); }
  back(-1.05, 1.05, 1.9, 2.9, PANE, GLASS); back(-.8, .8, .6, 1.5, '#d5d8d4'); for (let h = .7; h < 1.45; h += .12) back(-.75, .75, h, h + .05, '#8d9290'); back(-1.2, 1.2, .33, .52, DARK);
  K.prism(quad(B, -3.4, -.8, -.75, .75), y + 3.6, y + 3.78, '#dcdedb', WHITE); for (const s of [-4.6, 2.6]) K.prism(quad(B, s, s + .6, -.3, .3), y + 3.6, y + 3.72, DARK);
}

export function buildBusStop({ building, heightAt, material }) {
  const K = new Kit(), solids = [], y = 6.8, R = 9.35, solid = (r, base, top) => solids.push({ rings: [r], base, top });
  K.prism(quad(G, -6, 7.6, -2.6, 2.45), 6, y, CONC); K.prism(quad(G, 5.4, 9, 1, 3.35), 5.9, 6.62, CONC); // the pad you walk on
  // roof: a thin slab with a pale edge, sheet metal on top and a small gutter box over the road side
  K.prism(quad(G, -5.6, 5.6, -2.4, 2.4), R, R + .32, TRIM); K.cap(quad(G, -5.4, 5.4, -2.2, 2.2), R + .33, ROOF); for (let s = -5; s < 5.3; s += .8) K.cap(quad(G, s, s + .05, -2.2, 2.2), R + .34, '#8f9391');
  K.prism(quad(G, -.8, .8, 2.38, 2.5), R + .04, R + .26, TRIM); K.prism(quad(G, -5.62, 5.62, 2.39, 2.43), R + .02, R + .1, DEEP);
  // glass sides, drawn as frames with a frosted band so you can see through them
  const pane = (a, b) => { // [s, t] to [s, t]
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.45)), at = i => G(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n);
    for (let i = 0; i <= n; i++) K.beam(V(at(i), y), V(at(i), R), .07, .07, STEEL); for (const h of [.1, 2.2]) K.beam(V(at(0), y + h), V(at(n), y + h), .06, .06, STEEL);
    for (const [p, q] of [[at(0), at(n)], [at(n), at(0)]]) { K.wall(p, q, y + .95, y + 1.12, FROST, GLASS); K.wall(p, q, y + 1.45, y + 1.5, FROST, GLASS); }
    const e = [(b[1] - a[1]) / L * .06, (b[0] - a[0]) / L * .06]; solid(ringOut([G(a[0] - e[0], a[1] - e[1]), G(b[0] - e[0], b[1] - e[1]), G(b[0] + e[0], b[1] + e[1]), G(a[0] + e[0], a[1] + e[1])]), 6, R);
  };
  const S = 4.9, W = -1.75, F = 1.05; pane([-S, W], [S, W]); for (const h of [.75, 1.3]) K.beam(V(G(-S, W + .05), y + h), V(G(S, W + .05), y + h), .05, .07, '#b9703c'); K.prism(quad(G, 5, 5.12, -.9, .7), y + .5, y + 2.1, DARK, DARK); K.wall(G(5.12, .6), G(5.12, -.8), y + .7, y + 2, '#e9e8e0', PLAIN, .02); for (const s of [-S, S]) pane([s, W], [s, F]); for (const [a, b] of [[-S, -3.1], [-1.4, 1.4], [3.1, S]]) pane([a, F], [b, F]);
  for (const [a, b] of [[-4.4, -1.9], [-1.2, 1.2], [1.9, 4.4]]) { // benches
    for (const t of [-1.5, -1.34, -1.18]) K.beam(V(G(a, t), y + .46), V(G(b, t), y + .46), .13, .05, WOOD); for (const s of [a + .25, b - .25]) K.beam(V(G(s, -1.34), y), V(G(s, -1.34), y + .44), .38, .07, STEEL); solid(quad(G, a, b, -1.6, -1.1), 6, y + .5); }
  for (const [s, c] of [[-.65, '#f1efe6'], [.1, '#dfe9dc']]) { K.wall(G(s + .55, F + .05), G(s, F + .05), y + 1.2, y + 2, c, PLAIN); K.wall(G(s, F + .05), G(s + .55, F + .05), y + 1.2, y + 2, c, PLAIN); K.wall(G(s, F - .05), G(s + .55, F - .05), y + 1.2, y + 2, c, PLAIN); K.wall(G(s + .55, F - .05), G(s, F - .05), y + 1.2, y + 2, c, PLAIN); } // timetables, blank
  for (const s of [-3, 0, 3]) K.cap(quad(G, s - .6, s + .6, -.45, -.25), R - .01, '#f4efdc', PLAIN, -1);
  K.prism(quad(G, 5.2, 5.75, -.6, -.05), y, y + .95, DEEP, DARK); solid(quad(G, 5.2, 5.75, -.6, -.05), 6, y + 1); // bin
  // the stop's pole and flag
  const p = G(6.6, 1.9); K.beam(V(p, 6.3), V(p, 9.5), .08, .08, STEEL); const f = [p[0], p[1] + .62]; K.beam([p[0], 9.05, p[1] + .33], [p[0], 9.05, f[1]], .06, .75, GREEN); K.beam([p[0], 9.05, p[1] + .06], [p[0], 9.05, p[1] + .33], .06, .75, WHITE); solid(ringOut([[p[0] - .06, p[1] - .06], [p[0] + .06, p[1] - .06], [p[0] + .06, p[1] + .06], [p[0] - .06, p[1] + .06]]), 6, 9.5);
  { // the campus lamp south of the pad: a pole that curls over the road to a round globe
    const x = 211.8, z = 157.2, g = heightAt(x, z), at = (s, h) => [x + s, g + h, z + .05 * s]; K.beam(at(0, -.3), at(0, .55), .34, .34, LAMP); K.beam(at(0, .5), at(0, 3.6), .11, .11, LAMP); let q = at(0, 3.6);
    for (let i = 1; i <= 7; i++) { const a = i / 7 * Math.PI, r = at(1.05 - 1.05 * Math.cos(a), 3.6 + 1.05 * Math.sin(a)); K.beam(q, r, .08, .08, LAMP); q = r; }
    const c = r => Array.from({ length: 8 }, (_, i) => [q[0] + Math.cos(i * .785) * r, q[2] + Math.sin(i * .785) * r]); for (const [r, a, b, k] of [[.1, .12, 0, LAMP], [.17, .2, .12, WHITE], [.23, .42, .2, WHITE], [.15, .52, .42, WHITE]]) K.prism(c(r), q[1] - a, q[1] - b, k); solid(quad((s, t) => [x + t, z + s], -.17, .17, -.17, .17), g, g + 4); }
  coach(K, 6.42);
  building.rings = [quad(B, -6.7, 6.72, -1.32, 1.32)]; building.base = 6; building.top = 10.1; building.clears = [[204, 138, 219, 158, 12]];
  const m = K.mesh(material); m.userData.solids = solids; return m;
}

// Peterborough Rowing Club boathouse, on the Otonabee River. The gabled roof, river wall, finger docks and everything lying
// about the yard are measured in the 2025 LiDAR points and the aerial view, along the building's own axes (u along the ridge,
// v away from the campus). No photo of the outside was found: the concrete-block walls and the oars come from the club's own
// indoor photo, while doors, windows, siding and colours are inferred. No crest or sign is drawn.
import { Kit, GLASS, PLAIN, PLANK } from './kit.js';

const BLOCK = '#a9a599', FOOT = '#8d8a82', SIDING = '#d9d6ca', GREEN = '#2f6b45', LEAF = '#4c8a3a', WHITE = '#ece9e0', GLAZE = '#46585e', SHINGLE = '#83867b', TIMBER = '#a58a66', GREY = '#8a8d8e', DARK = '#33363a', CONC = '#cfcabd';
const W = (u, v) => [-158 + .9537 * u + .30075 * v, 643.5 - .30075 * u + .9537 * v], F = 1.45, EAVE = 4.95, RIDGE = 9.98;
const roofAt = v => RIDGE - (v < -.1 ? (-.1 - v) * .401 : (v + .1) * .405);
export const WALL = [[-185.5, 607.7], [-195.7, 627.1], [-204.3, 644], [-213.3, 661.1]]; // river edge of the concrete wall; also a walkable strip in tools/bake_world.py
export const DOCKS = [[[-181.5, 600.4], [-177, 603]], [[-179.6, 597], [-174.9, 599.8]], [[-177.8, 593.7], [-172.9, 596.6]], [[-175.9, 590.6], [-170.6, 593.6]]];
export const LAUNCH = [[-172.9, 590.2], [-152.1, 552.1], [-142.3, 534.3]]; // river edge

export function buildRowing({ building, material, heightAt: G }) {
  const K = new Kit(), flat = [], P = (u, y, v) => { const p = W(u, v); return [p[0], y, p[1]]; };
  const rect = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(p => W(...p));
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const shade = (c, k) => '#' + [1, 3, 5].map(i => Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('');
  const S = (v, a, b) => [W(b, v), W(a, v)], N = (v, a, b) => [W(a, v), W(b, v)], E = (u, a, b) => [W(u, a), W(u, b)], X = (u, a, b) => [W(u, b), W(u, a)];
  const U0 = -16.1, U1 = 15.95, V0 = -12.4, V1 = 11.8;

  // block walls with a scatter of lighter and darker blocks, siding in the gables
  for (const [a, b] of [N(V0, U0, U1), E(U1, V0, V1), S(V1, U0, U1), X(U0, V0, V1)]) {
    K.wall(a, b, .3, EAVE + .15, BLOCK); K.wall(a, b, .3, F + .2, FOOT, PLAIN, .03);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = t => [a[0] + (b[0] - a[0]) * t / l, a[1] + (b[1] - a[1]) * t / l];
    for (let r = 0; r < 16; r++) for (let t = r % 2 * .2; t < l - .4; t += .4) if (rnd() < .2) K.wall(at(t), at(t + .385), F + .2 + r * .2, F + .385 + r * .2, shade(BLOCK, .88 + rnd() * .22), PLAIN, .008);
  }
  for (const [f, k] of [[E(U1, V0, V1), 0], [X(U0, V0, V1), 1]]) { const m = k ? V1 + .1 : -.1 - V0, L = V1 - V0; K.panel(...f, [[0, EAVE], [L, EAVE], [L, roofAt(k ? V0 : V1) - .1], [m, RIDGE - .1], [0, roofAt(k ? V1 : V0) - .1]], SIDING, PLANK, .1, .06); K.wall(...f, EAVE - .08, EAVE + .14, GREEN, PLAIN, .1); }

  // shingle roof: courses of slightly uneven colour, green fascia, ridge cap, vents
  const R0 = -16.6, R1 = 16.45;
  for (const [ve, s] of [[-13, -1], [12.4, 1]]) {
    const n = 20, m = 18, base = s < 0 ? shade(SHINGLE, .94) : SHINGLE;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = -.1 + (ve + .1) * i / n, b = -.1 + (ve + .1) * (i + 1) / n, p = R0 + (R1 - R0) * j / m, q = R0 + (R1 - R0) * (j + 1) / m; K.quad(P(p, roofAt(a), a), P(q, roofAt(a), a), P(q, roofAt(b), b), P(p, roofAt(b), b), [0, 1, 0], shade(base, .97 + rnd() * .06)); }
    const y = roofAt(ve); K.quad(P(R0, y - .22, ve), P(R1, y - .22, ve), P(R1, RIDGE - .22, -.1), P(R0, RIDGE - .22, -.1), [0, -1, 0], '#c9c3b4');
    K.wall(...(s < 0 ? N(ve, R0, R1) : S(ve, R0, R1)), y - .24, y + .03, GREEN);
    for (const [u, d] of [[R0, -1], [R1, 1]]) K.quad(P(u, y - .24, ve), P(u, RIDGE - .24, -.1), P(u, RIDGE + .01, -.1), P(u, y + .03, ve), [d * .95, 0, d * -.3], GREEN);
    const g = [ve + s * .07, y - .1]; K.beam(P(R0 + .1, g[1], g[0]), P(R1 - .1, g[1], g[0]), .13, .13, WHITE); for (const u of [U0 + .25, U1 - .25]) { const v = s < 0 ? V0 - .07 : V1 + .07; K.beam(P(u, F - .1, v), P(u, y - .15, v), .09, .09, WHITE); }
  }
  K.beam(P(R0, RIDGE + .02, -.1), P(R1, RIDGE + .02, -.1), .36, .06, shade(SHINGLE, .86));
  for (const [u, v] of [...[-13.4, -11.2, -8.4, -6, -3.4, -1.1, 1.5, 3.9, 6.2, 8.9, 11.4, 13.7].map(u => [u, 1.3]), ...[-11.2, -5, -.2, 5.6, 10.5].map(u => [u, 3]), [3.2, 6.9]]) K.prism(rect(u - .16, v - .16, u + .16, v + .16), roofAt(v) - .1, roofAt(v) + .2, DARK);

  // doors and windows (inferred)
  const bay = (a, b, h = 3) => { const w = Math.hypot(b[0] - a[0], b[1] - a[1]); K.wall(a, b, F - .5, F + h + .14, WHITE, PLAIN, .05); const at = t => [a[0] + (b[0] - a[0]) * t / w, a[1] + (b[1] - a[1]) * t / w], c = at(.14), d = at(w - .14);
    for (let i = 0; i < 5; i++) K.wall(c, d, F + h * i / 5 + .02, F + h * (i + 1) / 5 - .02, i % 2 ? GREEN : shade(GREEN, 1.07), PLAIN, .09); K.wall(c, d, F - .5, F + h, shade(GREEN, .7), PLAIN, .07);
    for (let i = 0; i < 4; i++) K.wall(at(w * (i + .5) / 4 - .3), at(w * (i + .5) / 4 + .3), F + h * .66, F + h * .75, GLAZE, GLASS, .11); };
  const door = (a, b) => { const m = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; K.wall(a, b, F - .4, F + 2.2, WHITE, PLAIN, .05); K.wall(m(.09), m(.91), F - .4, F + 2.1, GREEN, PLAIN, .08); K.wall(m(.28), m(.72), F + 1.2, F + 1.85, GLAZE, GLASS, .1); };
  const win = (a, b, y0, y1, push = .05) => K.glazing(a, b, y0, y1, { glass: GLAZE, frame: WHITE, bay: .8, push, w: .1 });
  const wheel = (c, ax, rad, w) => { const q = Array.from({ length: 12 }, (_, i) => [Math.cos(i * Math.PI / 6) * rad, Math.sin(i * Math.PI / 6) * rad]), V = ([t, y], s) => [c[0] + ax[0] * s * w / 2 - ax[1] * t, c[1] + y, c[2] + ax[1] * s * w / 2 + ax[0] * t]; // round tyre, `ax` its axle
    q.forEach((a, i) => { const b = q[(i + 1) % 12]; K.quad(V(a, -1), V(b, -1), V(b, 1), V(a, 1), [-ax[1] * a[0], a[1], ax[0] * a[0]], DARK); for (const s of [-1, 1]) { K.tri(V(a, s), V(b, s), V([0, 0], s), [ax[0] * s, 0, ax[1] * s], DARK); K.tri(V(a.map(v => v * .5), s * 1.06), V(b.map(v => v * .5), s * 1.06), V([0, 0], s * 1.06), [ax[0] * s, 0, ax[1] * s], '#b9bcbb'); } }); };
  for (const u of [-12.4, -7.8, -3.2, 7.4, 12]) bay(...N(V0, u - 1.9, u + 1.9)); door(...N(V0, 4.15, 5.1)); win(...N(V0, -.7, 1.1), F + 1.3, F + 2.5); K.prism(rect(3.9, V0 - 1, 5.35, V0), F + 2.38, F + 2.5, GREEN);
  bay(...S(V1, -10.4, -6.6)); door(...S(V1, -4.6, -3.65)); for (const u of [-2.2, .6, 8.6, 11.6]) win(...S(V1, u, u + 1.7), F + 1.3, F + 2.5);
  door(...E(U1, 5, 5.95)); for (const v of [-9, -4.5, 0, 8]) win(...E(U1, v, v + 1.6), F + 1.6, F + 2.6); for (const f of [E(U1, -1.1, .9), X(U0, -1.1, .9)]) win(...f, 6.5, 7.8, .11);

  // oars leaning on the river-side wall: white and green blades, black shafts, red or green collars
  for (let i = 0; i < 22; i++) { const v = -7.6 + i * .52 + rnd() * .2, c = i % 5 < 3 ? WHITE : LEAF, y = G(...W(-17, v)), h = 2.9 + rnd() * .3, a = P(-16.75 - rnd() * .2, y, v + rnd() * .3 - .15), b = P(-16.2, y + h, v), m = k => a.map((p, j) => p + (b[j] - p) * k); K.beam(a, m(.82), .05, .05, DARK); K.beam(m(.8), m(.83), .07, .07, i % 2 ? '#b23a32' : '#2b7a63'); K.beam(m(.83), b, .09, .04, c, PLAIN, .25, .04); }
  K.beam(P(-16.22, 4.1, -7.9), P(-16.22, 4.1, 4.4), .12, .12, TIMBER); flat.push(rect(-17.1, -7.9, -16, 4.3));

  // green bins, white box trailer
  for (const [u, v] of [[-15.9, -14.6], [3, -14.2]]) { const g = G(...W(u, v)); K.prism(rect(u - .95, v - .6, u + .95, v + .6), g - .1, g + 1.15, GREEN); K.prism(rect(u - 1, v - .65, u + 1, v + .65), g + 1.15, g + 1.27, shade(GREEN, 1.25)); flat.push(rect(u - .95, v - .6, u + .95, v + .6)); }
  { const g = G(...W(5.8, 14)); K.prism(rect(4.8, 12.6, 6.8, 15.8), g + .45, g + 2.45, '#e4e4de'); K.beam(P(5.8, g + .5, 15.7), P(5.8, g + .45, 17), .1, .1, DARK); for (const u of [4.7, 6.9]) wheel(P(u, g + .33, 14.2), [.9537, -.30075], .33, .2); flat.push(rect(4.7, 12.4, 6.9, 15.8)); }

  // a racing shell lying upside down from a to b: a long tapered hull, `h` above the ground, on low trestles
  const shell = (a, b, h, col, w = .58, legs = true) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], y = (G(...a) + G(...b)) / 2 + h, n = 12, SEC = [[-1, 0], [-.75, .62], [0, 1], [.75, .62], [1, 0]];
    const Q = (i, j) => { const t = i / n, k = Math.max(.04, Math.sin(Math.PI * t) ** .55), c = [a[0] + d[0] * l * t, a[1] + d[1] * l * t], s = SEC[j][0] * w / 2 * k; return [c[0] - d[1] * s, y + SEC[j][1] * .34 * (.35 + .65 * k), c[1] + d[0] * s]; };
    for (let i = 0; i < n; i++) { for (let j = 0; j < 4; j++) { const s = (SEC[j][0] + SEC[j + 1][0]) / 2; K.quad(Q(i, j), Q(i + 1, j), Q(i + 1, j + 1), Q(i, j + 1), [-d[1] * s, .6, d[0] * s], col); } K.quad(Q(i, 0), Q(i + 1, 0), Q(i + 1, 4), Q(i, 4), [0, -1, 0], shade(col, .72)); }
    if (legs) for (const t of [.25, .75]) { const c = [a[0] + d[0] * l * t, a[1] + d[1] * l * t], g = G(...c), o = s => [c[0] - d[1] * s, c[1] + d[0] * s]; K.beam([o(-.5)[0], y - .04, o(-.5)[1]], [o(.5)[0], y - .04, o(.5)[1]], .08, .08, TIMBER); for (const s of [-.42, .42]) K.beam([o(s)[0], g - .1, o(s)[1]], [o(s)[0], y - .04, o(s)[1]], .07, .07, TIMBER); }
    flat.push([[a, -.3], [b, -.3], [b, .3], [a, .3]].map(([p, s]) => [p[0] - d[1] * s, p[1] + d[0] * s])); };
  shell([-183.6, 617.3], [-192.1, 630.8], .8, WHITE); shell([-181.7, 618.2], [-190.8, 632.6], .8, '#e9dfb4');
  for (const [a, b] of [[[-180.4, 662.8], [-174.4, 679]], [[-179.6, 663.2], [-173.9, 678]], [[-178.6, 663.4], [-173.7, 676.6]], [[-182.6, 665], [-178.9, 674.7]]]) shell(a, b, .75, WHITE);
  shell([-182.6, 667.6], [-180, 675.4], .5, '#9ba19e'); shell([-137.7, 614.2], [-138.2, 622.9], .8, WHITE, .55); shell([-135.9, 613.8], [-136.2, 623.6], .8, '#dde4e6', .5); shell([-134.3, 620.9], [-129, 620.2], .7, WHITE, .45);

  // boat trailer: a long rack of bars carrying shells
  { const a = [-195.9, 655], b = [-198.4, 664.2], g = G(...a), l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], T = (t, s, y) => [a[0] + d[0] * t - d[1] * s, g + y, a[1] + d[1] * t + d[0] * s];
    for (const s of [-.5, .5]) K.beam(T(0, s, .55), T(l, s, .55), .1, .14, GREY); K.beam(T(0, 0, .55), T(-1.6, 0, .5), .1, .1, GREY); for (const t of [4.3, 5.3]) for (const s of [-.75, .75]) wheel(T(t, s, .33), [-d[1], d[0]], .33, .2);
    for (const t of [.8, 3.4, 6, 8.6]) { K.beam(T(t, 0, .5), T(t, 0, 2.5), .1, .1, GREY); for (const y of [1.2, 1.85, 2.5]) K.beam(T(t, -1.15, y), T(t, 1.15, y), .07, .07, GREY); }
    for (const [s, y, c] of [[-.75, 2.54, WHITE], [0, 2.54, '#dfe3df'], [.75, 2.54, WHITE], [-.7, 1.89, '#e9dfb4'], [.7, 1.89, WHITE]]) { const p = T(-.3, s, 0), q = T(l + .4, s, 0); shell([p[0], p[2]], [q[0], q[2]], y, c, .55, false); flat.pop(); }
    flat.push([[0, -1.2], [l, -1.2], [l, 1.2], [0, 1.2]].map(([t, s]) => { const p = T(t, s, 0); return [p[0], p[2]]; })); }

  // open aluminium boats: upturned in a row on the bank, and two moored between the docks
  const skiff = (c, dir, y, up, col) => { const n = [-dir[1], dir[0]], L = [[-2, .62], [-1, .74], [.2, .74], [1.2, .52], [2.1, 0]], s0 = up ? 1 : -1, V = (i, s, k, h) => [c[0] + dir[0] * L[i][0] + n[0] * s * L[i][1] * k, y + h, c[1] + dir[1] * L[i][0] + n[1] * s * L[i][1] * k];
    for (let i = 0; i < 4; i++) { for (const s of [-1, 1]) for (const f of [1, -1]) K.quad(V(i, s, 1, up ? .55 : 0), V(i + 1, s, 1, up ? .62 : 0), V(i + 1, s, .7, up ? .02 : .5), V(i, s, .7, up ? .02 : .5), [n[0] * s * f, 0, n[1] * s * f], f > 0 ? col : shade(col, .85)); K.quad(V(i, -1, .7, up ? .04 : .5), V(i + 1, -1, .7, up ? .04 : .5), V(i + 1, 1, .7, up ? .04 : .5), V(i, 1, .7, up ? .04 : .5), [0, 1, 0], up ? shade(col, .8) : col); }
    for (const f of [1, -1]) K.quad(V(0, -1, 1, up ? .55 : 0), V(0, 1, 1, up ? .55 : 0), V(0, 1, .7, up ? .02 : .5), V(0, -1, .7, up ? .02 : .5), [dir[0] * -f, 0, dir[1] * -f], shade(col, .92));
    if (!up) K.beam([c[0] - dir[0] * 2, y + .52, c[1] - dir[1] * 2], [c[0] + dir[0] * 1.9, y + .52, c[1] + dir[1] * 1.9], .1, .1, shade(col, .8));
    if (up) { for (const i of [1, 2]) K.beam(V(i, -.95, 1, .4), V(i, .95, 1, .4), .28, .05, '#c9ccca'); const m = [c[0] - dir[0] * 2.15, c[1] - dir[1] * 2.15]; K.beam([m[0], y + .1, m[1]], [m[0], y + .95, m[1]], .28, .3, DARK); } };
  for (let i = 0; i < 4; i++) { const c = [-179.9 + i * 1.33, 608.7 + i * .66]; skiff(c, [-.44, -.9], G(...c) + .1, false, i % 2 ? '#dfe1dc' : '#eceae2'); } flat.push([[-181.8, 610.2], [-180, 606.2], [-174.6, 608.8], [-176.6, 613]]);
  for (const c of [[-177.2, 596.35], [-175.2, 593.1]]) skiff(c, [-.85, -.52], G(...c) + .06, true, '#e6e7e3');

  // river wall and wooden finger docks
  const back = WALL.map((p, i) => { const q = WALL[Math.min(i + 1, WALL.length - 1)], o = WALL[Math.max(i - 1, 0)], l = Math.hypot(q[0] - o[0], q[1] - o[1]); return [p[0] - (q[1] - o[1]) / l * -1.8, p[1] - (q[0] - o[0]) / l * 1.8]; });
  for (let i = 0; i < WALL.length - 1; i++) { const l = Math.hypot(WALL[i + 1][0] - WALL[i][0], WALL[i + 1][1] - WALL[i][1]), n = Math.round(l / 3), m = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    for (let j = 0; j < n; j++) K.prism([m(WALL[i], WALL[i + 1], j / n), m(WALL[i], WALL[i + 1], (j + .985) / n), m(back[i], back[i + 1], (j + .985) / n), m(back[i], back[i + 1], j / n)], -.6, .97, shade(CONC, .86), shade(CONC, .95 + rnd() * .08)); }
  for (const [a, b] of DOCKS) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = Math.round(l / .2), o = (t, s) => [a[0] + d[0] * t - d[1] * s, a[1] + d[1] * t + d[0] * s];
    for (let i = 0; i < n; i++) K.prism([o(i * l / n, -.55), o((i + .9) * l / n, -.55), o((i + .9) * l / n, .55), o(i * l / n, .55)], .02, .1, shade(TIMBER, .9 + rnd() * .22));
    for (const s of [-.5, .5]) { const p = o(0, s), q = o(l, s); K.beam([p[0], -.06, p[1]], [q[0], -.06, q[1]], .08, .18, shade(TIMBER, .75)); } for (const [t, s] of [[.2, -.62], [.2, .62], [l * .6, -.62], [l * .6, .62]]) { const p = o(t, s); K.beam([p[0], -.8, p[1]], [p[0], .42, p[1]], .13, .13, shade(TIMBER, .7)); } }

  // the long launching dock, only a hand above the water: pale new boards, then the older grey part; stones along its foot
  const [LA, LB, LC] = LAUNCH, boards = (a, b, w, col, step) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], o = (t, v) => [a[0] + d[0] * t - d[1] * v, a[1] + d[1] * t + d[0] * v], n = Math.round(l / step);
    for (let i = 0; i < n; i++) { const q = [o(i * l / n, 0), o((i + .94) * l / n, 0), o((i + .94) * l / n, w), o(i * l / n, w)]; K.quad(...q.map(p => [p[0], .04, p[1]]), [0, 1, 0], shade(col, .9 + rnd() * .16)); }
    const q = [o(0, 0), o(l, 0), o(l, w), o(0, w)]; q.forEach((p, i) => { const e = q[(i + 1) % 4], n = [p[0] + e[0] - q[0][0] - q[2][0], 0, p[1] + e[1] - q[0][1] - q[2][1]]; K.quad([p[0], -.5, p[1]], [e[0], -.5, e[1]], [e[0], .02, e[1]], [p[0], .02, p[1]], n, shade(col, .68)); }); K.quad(...q.map(p => [p[0], .015, p[1]]), [0, 1, 0], shade(col, .55)); };
  boards(LA, LB, 3.2, '#d2b68c', .3); boards(LB, LC, 3.2, '#a39c8e', .3);
  for (let i = 0; i < 34; i++) { const t = (i + .5) / 34, c = [LA[0] + (LB[0] - LA[0]) * t + 3.35 + rnd() * .25, LA[1] + (LB[1] - LA[1]) * t + 1.85 + rnd() * .15], w = .42 + rnd() * .2, g = G(...c), q = [[.88, .48], [-.48, .88]]; K.prism([[-.4, -w], [.42, -w * .9], [.36, w], [-.42, w * .85]].map(([a, b]) => [c[0] + q[0][0] * a - q[0][1] * b, c[1] + q[0][1] * a + q[0][0] * b]), g - .3, g + .2 + rnd() * .1, shade('#a7a196', .88 + rnd() * .24)); }
  shell([-144.6, 565], [-146.7, 570.4], .45, '#c9d4d2', .55); shell([-143.2, 565.4], [-145.7, 571.7], .45, WHITE, .55); shell([-152.9, 585.4], [-147.3, 589.2], .5, '#4f7fae', .6); shell([-154.6, 586.6], [-148.4, 590.7], .5, WHITE, .5);

  // small grey shed, and the fire pit with its log benches
  { const r = [[-148, 609.3], [-146.1, 609.1], [-145.9, 613], [-147.7, 613.1]], g = G(-147, 611); K.prism(r, g - .2, g + 2.1, '#b9b5a8', '#9aa0a0', PLANK); const h = [[-148.2, 609], [-145.9, 608.8], [-145.7, 613.2], [-147.9, 613.4]]; K.prism(h, g + 2.1, g + 2.25, '#9aa0a0'); flat.push(r); }
  { const c = [-161.7, 605.9], g = G(...c); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, x = c[0] + Math.cos(a) * .6, z = c[1] + Math.sin(a) * .6; K.prism([[x - .16, z - .13], [x + .17, z - .16], [x + .14, z + .16], [x - .15, z + .14]], g - .1, g + .24, shade('#9a948a', .85 + rnd() * .3)); }
    for (const [a, b] of [[[-163.9, 605.2], [-163.6, 606.9]], [[-159.2, 604.6], [-159.4, 607]], [[-162.4, 608.4], [-159.3, 608.1]]]) { K.beam([a[0], G(...a) + .3, a[1]], [b[0], G(...b) + .3, b[1]], .3, .22, '#b7a27e'); } }

  const main = rect(U0, V0, U1, V1); building.rings = [main]; building.base = F; building.top = RIDGE;
  building.clears = [[-201, 652.5, -193.5, 666, 99], [-184.5, 661.5, -172.8, 680, 99], [-194, 615.8, -180, 634, 5], [-183, 604.5, -173.5, 614, 99], [-183, 589, -170, 604, 6], [-140, 612, -134.8, 624.5, 99]];
  const m = K.mesh(material); m.userData.solids = [{ rings: [main], base: 0, top: RIDGE, id: building.id }, ...flat.map(r => { const g = G(...r[0]); return { rings: [r], base: g - .5, top: g + 1.3 }; })]; return m;
}

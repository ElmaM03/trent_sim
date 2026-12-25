// Trent University Student Centre (Teeple Architects, 2017). Glass toward the river, folded slabs of rough precast
// concrete toward the hill, and a dark-edged top floor that points west. Outline: OpenStreetMap; roof levels: LiDAR
// (11.1 and 15.9); wall shapes: read off the architects' published elevations.
import { Kit, RUBBLE, PLAIN } from './kit.js';

const STONE = '#aeaaa3', CUT = '#918c85', FASCIA = '#4c4e54', PALE = '#d9d9d6', SOFFIT = '#c9c6be', ROOF = '#bcc2c1', GLAZE = '#5f7071', FRAME = '#33363a', LOUVRE = '#55585e';
const G = 2.3, R1 = 11.1, R2 = 15.9, F1 = 6.75; // ground, main roof, top roof, first floor

export function buildStudentCentre({ material }) {
  const K = new Kit(), h = y => y <= 0 ? -1 : G + y, pts = l => l.map(([u, y]) => [u, h(y)]);
  const glass = { glass: GLAZE, frame: FRAME, bay: 1.55 };
  const A = [-90.3, 171.6], B = [-75.7, 171.1], C = [-75.1, 184.2], D = [-84.4, 184.7], E = [-84.1, 189.1], T = [-127.1, 214.4], H = [-122.9, 202.3], I = [-128.7, 196.8], J = [-136.4, 196.9], M = [-136.9, 189.4], W = [-142.7, 183.6], N = [-128.3, 172.9], O = [-119.9, 172.6], Q = [-111.1, 166.2], S = [-90.7, 165.5];
  const ring = [A, B, C, D, E, T, H, I, J, M, W, N, O, Q, S];
  K.cap(ring, R1 + .1, ROOF);

  // hill side: a full glass wall behind, thick concrete slabs in front, cut away where the windows and doors show.
  // Each shape is [metres along the wall, height above the ground].
  const slab = (a, b, list) => { K.glazing(a, b, h(0), R1 - .35, { ...glass, bars: [F1 - .4, G + 2.6] }); for (const l of list) K.panel(a, b, pts(l), STONE, RUBBLE, .75, .45); K.wall(a, b, R1 - .4, R1 + .25, FASCIA, PLAIN, .5); };
  const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  { const L = len(S, A); slab(S, A, [[[-.45, 3], [L - .5, 3.2], [L - .5, 4.8], [-.45, 4.8]]]); }
  { const L = len(A, B); slab(A, B, [[[.6, 0], [2, 3], [0, 4.8], [3.6, 8.8], [L - 1.7, 8.8], [L - .7, 0]]]); }
  { const L = len(Q, S); slab(Q, S, [[[0, 0], [L - 6.2, 0], [L - 5.7, 2.4], [L + .45, 3], [L + .45, 4.8], [L - 6.6, 8.8], [1.6, 8.8], [0, 4.8]]]); }
  { const L = len(O, Q); slab(O, Q, [[[0, 3.3], [L * .43, 0], [L, 0], [L, 4.8], [0, 7.4]]]); }
  { const L = len(N, O); slab(N, O, [[[0, 0], [L * .33, 0], [L, 3.3], [L, 7.4], [0, 6.5]]]); }
  { const L = len(W, N); slab(W, N, [[[0, 0], [L, 0], [L, 6.5], [0, 4.6]]]); }
  { const L = len(J, M); slab(J, M, [[[0, 0], [L, 0], [L, 8], [0, 7.2]]]); }
  { const L = len(I, J); slab(I, J, [[[0, 0], [L, 0], [L, 7.2], [0, 5.6]]]); }
  slab(M, W, []);
  // the low wall that carries the same slope on past the building and down into the hill
  const X = [-163.7, 199.2], o = Kit.out(W, X), solid = [W, X, [X[0] + o[0] * .5, X[1] + o[2] * .5], [W[0] + o[0] * .5, W[1] + o[2] * .5]], wl = len(X, W);
  K.panel(X, W, pts([[0, 0], [wl, 0], [wl, 4.6], [0, 1.2]]), STONE, RUBBLE, .5, .45);

  // river side: two storeys of glass set back under a balcony and a long roof edge
  const inE = [-90.6, 188.6], inT = [-124.4, 209.8];
  for (const [y0, y1, bars] of [[-1, F1 - .55, [G + 2.7]], [F1, R1 - .7, [R1 - 1.6]]]) { K.glazing(inE, inT, y0, y1, { ...glass, bars }); K.glazing(inT, H, y0, y1, { ...glass, bars }); K.glazing(H, I, y0, y1, { ...glass, bars }); K.glazing(D, inE, y0, y1, { ...glass, bars }); }
  const deck = [D, E, T, H, inT, inE];
  for (const [y0, y1, c] of [[F1 - .55, F1, PALE], [R1 - .75, R1 + .1, PALE]]) K.prism(deck, y0, y1, c, y1 > R1 ? ROOF : SOFFIT);
  const n = 90; for (let i = 0; i <= n; i++) { const t = i / n, p = [E[0] + (T[0] - E[0]) * t, E[1] + (T[1] - E[1]) * t]; K.wall([p[0] + .034, p[1] - .02], [p[0] - .034, p[1] + .02], F1, F1 + 1.05, FRAME, PLAIN, -.1); K.wall([p[0] - .034, p[1] + .02], [p[0] + .034, p[1] - .02], F1, F1 + 1.05, FRAME, PLAIN, .1); }
  K.beam([E[0], F1 + 1.08, E[1]], [T[0], F1 + 1.08, T[1]], .1, .07, FRAME);
  // library side
  for (const [a, b] of [[B, C], [C, D]]) { K.glazing(a, b, -1, F1 - .5, { ...glass, bars: [G + 2.7] }); K.wall(a, b, F1 - .5, F1, FASCIA, PLAIN, .12); K.glazing(a, b, F1, R1 - .5, { ...glass, bars: [R1 - 1.5] }); K.wall(a, b, R1 - .5, R1 + .25, FASCIA, PLAIN, .25); }

  // top floor: a long wedge of glass with a deep dark edge, and louvred machinery behind it
  const up = [W, [-84.4, 183.4], [-84.1, 189.1], H].map((p, i) => i ? p : [-141.5, 183.6]);
  up.forEach((a, i) => { const b = up[(i + 1) % 4]; K.wall(a, b, R1, R1 + .7, PALE, PLAIN, .04); K.glazing(a, b, R1 + .7, R2 - .75, { ...glass, bars: [R1 + 2.9] }); });
  const r = ring4(up), edge = [...r, r[0]]; K.ledge(edge, -.5, .55, R2 - .75, R2, FASCIA, { top: FASCIA, under: SOFFIT }); K.cap(up, R2 + .02, ROOF);
  K.prism([[-131, 176.2], [-86.4, 174.8], [-86.2, 183], [-139, 183]], R1, R2 - .3, LOUVRE, '#8d9293');
  for (let y = R1 + .5; y < R2 - .6; y += .55) for (const [a, b] of [[[-131, 176.2], [-86.4, 174.8]], [[-86.4, 174.8], [-86.2, 183]], [[-139, 183], [-131, 176.2]]]) K.wall(a, b, y, y + .12, '#3d4045', PLAIN, .05);
  for (const x of [-119, -108, -97]) K.prism([[x, 177.2], [x + 6.5, 177.1], [x + 6.5, 180.6], [x, 180.7]], R2 - .3, R2 + .35, '#c4c8c8');
  const m = K.mesh(material); m.userData.solids = [{ rings: [solid], base: G, top: 4.5 }];
  return m;
  function ring4(q) { return Kit.out(q[0], q[1])[2] < 0 ? q : [...q].reverse(); } // north edge must face north
}

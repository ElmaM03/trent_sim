// Trent University Student Centre (Teeple Architects, 2017). Glass toward the river, folded slabs of rough precast
// concrete toward the hill, and a dark-edged top floor that points west. Outline: OpenStreetMap; roof levels: LiDAR
// (11.1 and 15.9); wall shapes: read off the architects' published elevations; doors, recesses, porch and outside stair: the
// architects' ground floor plan and photos on ArchDaily (looked at only). The fins' spacing and the door handles are a guess.
import { Kit, RUBBLE, PLAIN, GLASS, PLANK, ringOut, picnic } from './kit.js';

const STONE = '#aeaaa3', CUT = '#918c85', FASCIA = '#4c4e54', PALE = '#d9d9d6', SOFFIT = '#c9c6be', ROOF = '#bcc2c1', GLAZE = '#5f7071', FRAME = '#33363a', LOUVRE = '#55585e', WARM = '#b98f55', PANE = '#7f9290', STEEL = '#c9ccca';
const G = 2.3, R1 = 11.1, R2 = 15.9, F1 = 6.75; // ground, main roof, top roof, first floor

export function buildStudentCentre({ building, material }) {
  const K = new Kit(), h = y => y <= 0 ? -1 : G + y, pts = l => l.map(([u, y]) => [u, h(y)]);
  const glass = { glass: GLAZE, frame: FRAME, bay: 1.55 };
  const A = [-90.3, 171.6], B = [-75.7, 171.1], C = [-75.1, 184.2], D = [-84.4, 184.7], E = [-84.1, 189.1], T = [-127.1, 214.4], H = [-122.9, 202.3], I = [-128.7, 196.8], J = [-136.4, 196.9], M = [-136.9, 189.4], W = [-142.7, 183.6], N = [-128.3, 172.9], O = [-119.9, 172.6], Q = [-111.1, 166.2], S = [-90.7, 165.5];
  const ring = [A, B, C, D, E, T, H, I, J, M, W, N, O, Q, S];
  K.cap(ring, R1 + .1, ROOF);

  // the ground floor steps back from the walls above at the main entrance (P), the west court (U) and along the river (V, G, R)
  const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const FL = 2.05, P1 = [-96.7, 165.89], P2 = [-96.5, 171.8], U1 = [-136.85, 186.1], U2 = [-140.2, 186.1], V1 = [-86.9, 184.85], V2 = [-86.75, 189.4], G1 = [-92.2, 189.5], R1e = [-113, 204.6], R1w = [-115.1, 204.1], T1 = [-124.6, 212.2], T2 = [-125.3, 210.6];
  const at = (a, b, u) => { const L = len(a, b); return [a[0] + (b[0] - a[0]) * u / L, a[1] + (b[1] - a[1]) * u / L]; };
  const door = (a, b, u0, u1, n = 2, push = .08) => { // dark frame, a pane over the leaves, steel pulls
    const w = (p, q, y0, y1, c, k, d) => K.wall(at(a, b, p), at(a, b, q), FL + y0, FL + y1, c, k, push + d);
    w(u0 - .1, u1 + .1, -.3, 2.75, FRAME, PLAIN, 0); w(u0, u1, 2.28, 2.65, PANE, GLASS, .02);
    for (let i = 0; i < n; i++) { const p = u0 + (u1 - u0) * i / n, q = u0 + (u1 - u0) * (i + 1) / n; w(p + .09, q - .09, .22, 2.08, PANE, GLASS, .02); const g = n === 1 || i ? p + .13 : q - .17; w(g, g + .045, .85, 1.45, STEEL, PLAIN, .06); }
  };

  // hill side: a full glass wall behind, thick concrete slabs in front, cut away where the windows and doors show.
  // Each shape is [metres along the wall, height above the ground].
  const slab = (a, b, list, low = h(0)) => { K.glazing(a, b, low, R1 - .35, { ...glass, bars: [F1 - .4, G + 2.6].filter(y => y > low) }); for (const l of list) K.panel(a, b, pts(l), STONE, RUBBLE, .75, .45); K.wall(a, b, R1 - .4, R1 + .25, FASCIA, PLAIN, .5); };
  { const L = len(S, A); slab(S, A, [[[-.45, 3], [L - .5, 3.2], [L - .5, 4.8], [-.45, 4.8]]], h(3.4)); }
  { const L = len(A, B); slab(A, B, [[[.6, 0], [2, 3], [0, 4.8], [3.6, 8.8], [L - 1.7, 8.8], [L - .7, 0]]]); }
  { const L = len(Q, S); slab(Q, S, [[[0, 0], [L - 6.2, 0], [L - 5.7, 2.4], [L + .45, 3], [L + .45, 4.8], [L - 6.6, 8.8], [1.6, 8.8], [0, 4.8]]], h(3.4)); K.wall(Q, P1, -1, h(3.4), STONE, PLAIN, -.2); }
  { const L = len(O, Q); slab(O, Q, [[[0, 3.3], [L * .43, 0], [L, 0], [L, 4.8], [0, 7.4]]]); }
  { const L = len(N, O); slab(N, O, [[[0, 0], [L * .33, 0], [L, 3.3], [L, 7.4], [0, 6.5]]]); }
  { const L = len(W, N); slab(W, N, [[[0, 0], [L, 0], [L, 6.5], [0, 4.6]]]); }
  { const L = len(J, M); slab(J, M, [[[0, 0], [L, 0], [L, 8], [0, 7.2]]]); }
  { const L = len(I, J); slab(I, J, [[[0, 0], [L, 0], [L, 7.2], [0, 5.6]]]); }
  slab(M, W, [], h(3.7)); K.glazing(U2, W, -1, h(3.7), { ...glass, bars: [G + 2.6] });
  // main entrance, under the overhang: a warm concrete side wall, glass and double doors at the back
  K.wall(P1, P2, -1, h(3), WARM, RUBBLE); K.glazing(P2, A, -1, h(3.05), { ...glass, bars: [FL + 2.3] }); door(P2, A, 1.4, 3.4);
  K.quad([P1[0], h(2.4), P1[1] - .4], [S[0] + .4, h(3), S[1] - .4], [A[0] + .4, h(3.05), A[1]], [P2[0], h(2.75), P2[1]], [0, -1, 0], WARM, PLANK);
  door(N, O, len(N, O) - 1.7, len(N, O) - .7, 1); // the door in the triangular window by the parking lot
  // west court: doors at the end of the hallway, and the service doors round the corner
  K.glazing(M, U1, -1, h(3.7), { ...glass, bars: [FL + 2.3] }); door(M, U1, .5, 2.6); K.glazing(U1, U2, -1, h(3.7), { ...glass, bars: [G + 2.6] }); K.cap([M, U1, U2], h(3.7), SOFFIT, PLAIN, -1);
  { const a = at(J, M, 2.2), b = at(J, M, 4.4); K.wall(a, b, 1.7, 4.4, FRAME, PLAIN, .5); for (const t of [0, 1]) K.wall(at(a, b, .08 + t * 1.08), at(a, b, 1.04 + t * 1.08), 1.9, 4.28, LOUVRE, PLAIN, .53); }
  // the low wall that carries the same slope on past the building and down into the hill
  const X = [-163.7, 199.2], wl = len(X, W), gap = 7.3, o = Kit.out(W, X), G0 = at(W, X, gap), solid = [G0, X, [X[0] + o[0] * .5, X[1] + o[2] * .5], [G0[0] + o[0] * .5, G0[1] + o[2] * .5]];
  K.panel(X, W, pts([[0, 0], [wl - gap, 0], [wl - gap, 2.1], [wl, 3.1], [wl, 4.6], [0, 1.2]]), STONE, RUBBLE, .5, .45); // open below at the building end: the way into the court
  const Y = [-150, 189.1], court = [Y, [-136.9, 189.4], [-136.9, 189.75], [-150.3, 189.45]], cl = len(Y, M);
  K.panel(Y, M, pts([[0, 0], [cl, 0], [cl, 2.5], [0, 1.2]]), STONE, RUBBLE, .36, .0); K.panel(M, Y, pts([[0, 0], [cl, 0], [cl, 1.2], [0, 2.5]]), STONE, RUBBLE, .3, .36);

  // river side: two storeys of glass set back under a balcony and a long roof edge
  const inE = [-90.6, 188.6], inT = [-124.4, 209.8];
  for (const [y0, y1, bars] of [[F1, R1 - .7, [R1 - 1.6]]]) { K.glazing(inE, inT, y0, y1, { ...glass, bars }); K.glazing(inT, H, y0, y1, { ...glass, bars }); K.glazing(H, I, y0, y1, { ...glass, bars }); K.glazing(D, inE, y0, y1, { ...glass, bars }); }
  const river = [D, V1, V2, G1, R1e, R1w, T1, T2, H, I]; river.slice(1).forEach((b, i) => K.glazing(river[i], b, -1, F1 - .5, { ...glass, bars: [G + 2.7] }));
  K.cap([D, inE, [-92.2, 187.4], V1], F1 - .55, SOFFIT, PLAIN, -1);
  door(V1, V2, .7, 2.5); door(R1e, R1w, .35, 1.75, 1); door(H, I, 3, 5); // the porch by the stair, the river door, the west patio
  for (const y of [F1 - .55, R1 - .75]) K.wall(H, I, y, y + (y > F1 ? 1 : .6), FASCIA, PLAIN, .1); K.wall(inT, H, F1 - .55, F1, FASCIA, PLAIN, .02);
  const deck = [D, E, T, H, inT, inE];
  for (const [y0, y1, c] of [[F1 - .55, F1, PALE], [R1 - .75, R1 + .1, PALE]]) K.prism(deck, y0, y1, c, y1 > R1 ? ROOF : SOFFIT);
  const n = 90; for (let i = 0; i <= n; i++) { const t = i / n, p = [E[0] + (T[0] - E[0]) * t, E[1] + (T[1] - E[1]) * t]; K.wall([p[0] + .034, p[1] - .02], [p[0] - .034, p[1] + .02], F1, F1 + 1.05, FRAME, PLAIN, -.1); K.wall([p[0] - .034, p[1] + .02], [p[0] + .034, p[1] - .02], F1, F1 + 1.05, FRAME, PLAIN, .1); }
  K.beam([E[0], F1 + 1.08, E[1]], [T[0], F1 + 1.08, T[1]], .1, .07, FRAME);
  // outside stair from the east patio up to the balcony: two flights on a concrete pier, screened by dark steel fins
  const Z0 = 187.4, Z1 = 189, run = [[-75.3, 1.95], [-79.3, 4.35], [-80.7, 4.35], [-84.2, F1]], lift = x => { for (let i = 0; i < 3; i++) if (x >= run[i + 1][0]) return run[i][1] + (run[i + 1][1] - run[i][1]) * (run[i][0] - x) / (run[i][0] - run[i + 1][0]); return F1; };
  for (const i of [0, 2]) { const [a, b] = [run[i], run[i + 1]], n = 14; for (let k = 0; k < n; k++) { const x = t => a[0] + (b[0] - a[0]) * t / n, y = a[1] + (b[1] - a[1]) * (k + 1) / n; K.beam([x(k), y - .03, 188.2], [x(k + 1), y - .03, 188.2], Z1 - Z0, .06, '#8f8f8d'); } }
  K.beam([-79.3, 4.29, 188.2], [-80.7, 4.29, 188.2], Z1 - Z0, .12, '#8f8f8d');
  for (const z of [Z0, Z1]) { for (let i = 0; i < 3; i++) { const [a, b] = [run[i], run[i + 1]]; K.beam([a[0], a[1] - .14, z], [b[0], b[1] - .14, z], .08, .3, FRAME); K.beam([a[0], a[1] + 1.1, z], [b[0], b[1] + 1.1, z], .07, .07, FRAME); }
    for (let x = -75.5; x > -84.1; x -= .3) { const y = lift(x); K.beam([x, y - .3, z], [x, y + 1.1, z], .12, .03, FRAME); } }
  const pier = ringOut([[-80.6, 187.2], [-79.9, 187.2], [-79.9, 189.2], [-80.6, 189.2]]); K.prism(pier, 1.4, 4.15, '#aaa294', '#aaa294', RUBBLE);
  K.wall([D[0] + .1, D[1]], [E[0] - .02, 187.4], F1, F1 + 1.05, '#8d9293', PLAIN); K.wall([E[0] - .02, 187.4], [D[0] + .1, D[1]], F1, F1 + 1.05, '#8d9293', PLAIN);
  // library side
  for (const [a, b] of [[B, C], [C, D]]) { K.glazing(a, b, -1, F1 - .5, { ...glass, bars: [G + 2.7] }); if (a === B) door(B, C, 10.6, 12.6); K.wall(a, b, F1 - .5, F1, FASCIA, PLAIN, .12); K.glazing(a, b, F1, R1 - .5, { ...glass, bars: [R1 - 1.5] }); }
  K.ledge([B, C, D], -.1, .25, R1 - .5, R1 + .25, FASCIA);

  // top floor: a long wedge of glass with a deep dark edge, and louvred machinery behind it
  const up = [W, [-84.4, 183.4], [-84.1, 189.1], H].map((p, i) => i ? p : [-141.5, 183.6]);
  up.forEach((a, i) => { const b = up[(i + 1) % 4]; K.wall(a, b, R1, R1 + .7, PALE, PLAIN, .04); K.glazing(a, b, R1 + .7, R2 - .75, { ...glass, bars: [R1 + 2.9] }); });
  const r = ring4(up), edge = [...r, r[0]]; K.ledge(edge, -.5, .55, R2 - .75, R2, FASCIA, { top: FASCIA, under: SOFFIT }); K.cap(up, R2 + .02, ROOF);
  K.prism([[-131, 176.2], [-86.4, 174.8], [-86.2, 183], [-139, 183]], R1, R2 - .3, LOUVRE, '#8d9293');
  for (let y = R1 + .5; y < R2 - .6; y += .55) for (const [a, b] of [[[-131, 176.2], [-86.4, 174.8]], [[-86.4, 174.8], [-86.2, 183]], [[-139, 183], [-131, 176.2]]]) K.wall(a, b, y, y + .12, '#3d4045', PLAIN, .05);
  for (const x of [-119, -108, -97]) K.prism([[x, 177.2], [x + 6.5, 177.1], [x + 6.5, 180.6], [x, 180.7]], R2 - .3, R2 + .35, '#c4c8c8');
  for (const z of [146, 150, 153.7, 157.4]) K.prism([[-90.75, z], [-90.55, z], [-90.55, z + .2], [-90.75, z + .2]], 1.4, 3, '#d5d3cd'); // light posts along the walk
  const benches = [[-95.5, 196.6], [-99.5, 199.5], [-103, 202], [-107.3, 204.8], [-103.9, 206.2], [-107.7, 209.2], [-69.6, 179.4], [-128.2, 207]].map(([x, z]) => picnic(K, x, FL - .05, z, .53));
  // walls at ground level (with the recesses), and the upper floors, which only stop you up on the balcony
  building.rings = [[A, B, C, D, V1, V2, G1, R1e, R1w, T1, T2, H, I, J, M, U1, U2, W, N, O, Q, P1, P2]]; building.base = FL; building.top = 6; building.clears = [[-151, 183, -137, 190, 12], [-97.6, 143, -90.6, 172, 12], [-126, 171, -67.5, 190, 12]]; // no trees in the court, on the walk or under the overhangs
  const m = K.mesh(material); m.userData.solids = [{ rings: [solid], base: G, top: 4.5 }, { rings: [court], base: FL, top: 4 }, { rings: [pier], base: FL, top: 4.1 }, { rings: [[A, B, C, D, inE, inT, H, I, J, M, W, N, O, Q, S]], base: 7.2, top: R2 },
    ...[146, 150, 153.7, 157.4].map(z => ({ rings: [[[-90.75, z], [-90.55, z], [-90.55, z + .2], [-90.75, z + .2]]], base: FL, top: 3 })), ...benches.map(r => ({ rings: [ringOut(r)], base: FL, top: 2.9 }))];
  return m;
  function ring4(q) { return Kit.out(q[0], q[1])[2] < 0 ? q : [...q].reverse(); } // north edge must face north
}

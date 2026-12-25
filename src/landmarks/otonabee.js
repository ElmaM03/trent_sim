// Otonabee College (Macy DuBois, 1973-74), nicknamed "Superbarn": long shed roofs over grey block walls and cedar.
// Outlines: OpenStreetMap. Roof slopes, dormers and storeys: LiDAR. Skylights and roof colours: the aerial view.
// Faces: Trent's photos of the residences' back, the hall's river side (1970s) and its patio.
// The residences' three-storey west face was not in any photo found; its windows are a best guess.
import { Kit, RIB, BOARD, PLAIN, GLASS } from './kit.js';

const BLOCK = '#b5b3ad', PIER = '#a19f99', CEDAR = '#8f5a3b', DOOR = '#a43f2b', RED = '#c9583d', REDLIT = '#d8775c', DARK = '#565b5d', PALE = '#c3c4bf', CONC = '#cdc6b6', GREY = '#b4b6ba', GLAZE = '#48575a', FRAME = '#35322f', WHITE = '#e8e4da';

// a frame along a building: u metres across from its west wall, v metres along it from the north
function frame(a, b) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; return (u, v) => [a[0] + t[0] * v + t[1] * u, a[1] + t[1] * v - t[0] * u]; }
const V = (p, y) => [p[0], y, p[1]];
const yAt = (prof, u) => { for (let i = 1; i < prof.length; i++) if (u <= prof[i][0]) { const [a, b] = [prof[i - 1], prof[i]]; return a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0]); } return prof.at(-1)[1]; };

// a roof whose cross-section is `prof` ([u, y, colour of the strip that starts here]), from v0 to v1, with a trim edge
function roof(K, F, prof, v0, v1, trim, thick = .45) {
  for (let i = 0; i < prof.length - 1; i++) { const [a, ya, col] = prof[i], [b, yb] = prof[i + 1];
    K.quad(V(F(a, v0), ya), V(F(b, v0), yb), V(F(b, v1), yb), V(F(a, v1), ya), [0, 1, 0], col, RIB);
    K.quad(V(F(a, v0), ya - thick), V(F(b, v0), yb - thick), V(F(b, v1), yb - thick), V(F(a, v1), ya - thick), [0, -1, 0], CEDAR);
    for (const [v, s] of [[v0, -1], [v1, 1]]) { const p = F(a, v), q = F(a, v + s); K.quad(V(F(a, v), ya - thick), V(F(b, v), yb - thick), V(F(b, v), yb), V(F(a, v), ya), [q[0] - p[0], 0, q[1] - p[1]], trim); } }
  for (const [e, s] of [[prof[0], -1], [prof.at(-1), 1]]) { const p = F(e[0], v0), q = F(e[0] + s, v0); K.quad(V(p, e[1] - thick), V(F(e[0], v1), e[1] - thick), V(F(e[0], v1), e[1]), V(p, e[1]), [q[0] - p[0], 0, q[1] - p[1]], trim); }
}
// the end wall under such a roof
function gable(K, F, prof, u0, u1, v, s, foot, col, kind) {
  const us = [u0, ...prof.map(p => p[0]).filter(u => u > u0 && u < u1), u1], p = F(0, v), q = F(0, v + s), n = [q[0] - p[0], 0, q[1] - p[1]];
  for (let i = 0; i < us.length - 1; i++) K.quad(V(F(us[i], v), foot), V(F(us[i + 1], v), foot), V(F(us[i + 1], v), yAt(prof, us[i + 1]) - .3), V(F(us[i], v), yAt(prof, us[i]) - .3), n, col, kind);
}

export function buildOtonabeeRows({ material }) {
  const K = new Kit(), low = 12.5;
  const prof = [[-.1, 23.8, PALE], [7.7, 23.7, RED], [19.7, 18.6]];
  const row = (F, v0, v1, w, dorms) => {
    roof(K, F, prof, v0, v1, RED);
    gable(K, F, prof, .5, w, v0 + .5, -1, low, BLOCK, BOARD); gable(K, F, prof, .5, w, v1 - .5, 1, low, BLOCK, BOARD);
    const n = Math.round((v1 - v0 - 1) / 4.7), d = (v1 - v0 - 1) / n;
    // back, toward the road: one low storey, block piers, wide windows, a red door now and then
    const E = v => F(w, v); K.wall(E(v0 + .5), E(v1 - .5), low, 18.9, BLOCK, BOARD);
    // front, toward the cedars: three storeys, block piers with cedar between
    const W = v => F(.5, v); K.wall(W(v1 - .5), W(v0 + .5), low, 23.5, CEDAR, RIB);
    for (let i = 0; i <= n; i++) { const v = v0 + .5 + i * d;
      K.prism([F(w - .1, v - .35), F(w + .45, v - .35), F(w + .45, v + .35), F(w - .1, v + .35)], low, 18.6, PIER, PIER, BOARD);
      K.prism([F(.05, v - .4), F(.6, v - .4), F(.6, v + .4), F(.05, v + .4)], low, 23.35, PIER, PIER, BOARD);
      if (i === n) break;
      if (i % 5 === 2) K.wall(E(v + .6), E(v + 1.7), 15.4, 18.1, DOOR, PLAIN, .05);
      K.glazing(E(v + (i % 5 === 2 ? 2 : .6)), E(v + d - .6), 16.75, 18.15, { glass: GLAZE, frame: FRAME, bay: 1.3, push: .05 });
      for (const y of [15.35, 18.25, 21.15]) { K.glazing(W(v + d - .75), W(v + .75), y, y + 1.55, { glass: GLAZE, frame: FRAME, bay: 1.7, push: .06 }); K.wall(W(v + d - .4), W(v + .4), y - 1, y - .65, BLOCK, BOARD, .08); }
    }
    // box dormers rising out of the slope: blind ribbed faces to the road, glazed cheeks
    for (const [a, b] of dorms) { const u0 = 8.4, u1 = 13.4, y0 = yAt(prof, u0), y1 = 24.55, yr = yAt(prof, u1);
      K.quad(V(F(u0, a), y0), V(F(u1, a), y1), V(F(u1, b), y1), V(F(u0, b), y0), [0, 1, 0], REDLIT, RIB); K.wall(F(u1, a), F(u1, b), yr - .1, y1, GREY, RIB);
      for (const [v, s] of [[a, -1], [b, 1]]) { const p = F(0, v), q = F(0, v + s), o = [q[0] - p[0], 0, q[1] - p[1]]; K.tri(V(F(u0, v), y0), V(F(u1, v), yr), V(F(u1, v), y1), o, GLAZE, GLASS);
        K.beam(V(F(u0, v), y0), V(F(u1, v), y1), .18, .22, RED); K.beam(V(F(u1, v), yr), V(F(u1, v), y1), .2, .2, GREY); } }
  };
  row(frame([286.5, -48.6], [295.1, 65]), -1.8, 114.4, 18.7, [[7.4, 14.9], [35, 42.2], [62.6, 70], [91.7, 104.2]]);
  row(frame([301, 73.5], [309.9, 181.4]), -1.4, 109.2, 18.7, [[7.2, 14.7], [35, 42.5], [63.6, 71.3], [91.7, 99.2]]);
  // entrance hall between the two rows
  const hall = [[300.5, 66.4], [314, 64.5], [321.5, 64.6], [321.7, 69.8], [318, 70.6], [300.8, 73.6]]; K.prism(hall, low, 18.3, BLOCK, PALE, BOARD); K.ledge([...hall, hall[0]], -.4, .35, 17.9, 18.45, RED, { top: PALE });
  K.glazing([321.5, 65], [321.7, 69.4], 15.5, 17.8, { glass: GLAZE, frame: FRAME, bay: 1.1, push: .06 });
  // "the Link": a red-roofed corridor stepping down the ridge to the hall
  for (const [r, top, foot] of [[[[274.6, 67.2], [301.2, 66.5], [301.2, 73.6], [275, 75.9]], 17.2, 10.5], [[[271.4, 61.2], [277.7, 60.9], [283.9, 63.8], [284, 67.2], [274.3, 67.4]], 16.1, 9.5], [[[261.8, 58.3], [271.4, 57.8], [271.6, 65], [268.3, 65.1], [267.9, 61.6], [262.1, 62]], 14.4, 7]]) {
    K.prism(r, foot, top, BLOCK, RED, BOARD); K.ledge([...r, r[0]], -.5, .45, top - .15, top + .3, RED, { under: CEDAR });
    r.forEach((a, i) => { const b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 5) return; const at = u => [a[0] + (b[0] - a[0]) * u / L, a[1] + (b[1] - a[1]) * u / L]; K.glazing(at(.8), at(L - .8), top - 1.9, top - .4, { glass: GLAZE, frame: FRAME, bay: 1.8, push: .05 }); });
  }
  return K.mesh(material);
}

export function buildOtonabeeHall({ material }) {
  const K = new Kit(), F = frame([200.7, -60.1], [210.5, 61.3]), foot = 4.2;
  const prof = [[-.55, 9.7, DARK], [5.5, 15.5, DARK], [19.2, 12.85, DARK], [25.6, 12.8]], north = [[-.55, 9.7, DARK], [5.5, 15.5, DARK], [27.8, 11.7]], end = [[-.55, 9.7, DARK], [5.5, 15.5, DARK], [20.4, 12.8]];
  roof(K, F, north, -.3, 9.4, '#3f4345'); roof(K, F, [prof[0], [5.5, 15.5]], 9.4, 29.6, '#3f4345'); roof(K, F, prof, 29.6, 111.2, '#3f4345'); roof(K, F, end, 111.2, 122.1, '#3f4345');
  gable(K, F, north, .5, 27.3, .1, -1, foot, BLOCK, BOARD); gable(K, F, end, .5, 19.9, 121.7, 1, foot, BLOCK, BOARD);
  K.wall(F(27.4, .1), F(27.4, 9.4), foot, 11.6, BLOCK, BOARD);
  // west side: glass between block piers under the low eaves
  const W = v => F(.5, v); K.wall(W(121.7), W(.1), foot, 7.6, BLOCK, BOARD);
  for (let i = 0; i <= 22; i++) { const v = .4 + i * 5.5; K.prism([F(.1, v - .3), F(.7, v - .3), F(.7, v + .3), F(.1, v + .3)], foot, 10.2, PIER, PIER, BOARD); if (i < 22) K.glazing(W(v + 5.2), W(v + .3), 7.6, 10.35, { glass: GLAZE, frame: FRAME, bay: 1.65, bars: [9.6] }); }
  // river-valley side: pale concrete base with small windows, a planted terrace, then cedar and glass set back under the roof
  const E = (v, u = 25.1) => F(u, v); K.wall(E(31.4), E(111.1), foot, 8.7, CONC, BOARD); K.quad(V(E(31.4), 8.75), V(E(111.1), 8.75), V(E(111.1, 22.9), 8.75), V(E(31.4, 22.9), 8.75), [0, 1, 0], '#9a978e');
  K.beam(V(E(31.4), 9.1), V(E(111.1), 9.1), .45, .9, CONC, BOARD); K.wall(E(33, 25.1), E(110, 25.1), 7.75, 8, FRAME, PLAIN, .04);
  K.wall(E(31.4, 23), E(111.1, 23), 8.7, 12.6, CEDAR, RIB);
  for (let i = 0; i < 16; i++) { const v = 32.4 + i * 4.9; K.glazing(E(v + .5, 23), E(v + 4, 23), 9, 12.1, { glass: GLAZE, frame: FRAME, bay: 1.2, push: .06 }); K.glazing(E(v + 1.4, 25.1), E(v + 3, 25.1), 6, 7.1, { glass: GLAZE, frame: WHITE, bay: .8, push: .05 }); K.beam(V(E(v, 25), 9.4), V(E(v, 25), 12.4), .22, .22, CEDAR); }
  // the taller block that breaks through the roof
  const tall = [F(5.4, 9.3), F(30.1, 9.3), F(33.4, 12.3), F(34.6, 31.5), F(25, 31.4), F(24.9, 29.7), F(5.4, 29.7)]; K.prism(tall, foot, 17.6, CONC, PALE, BOARD); K.ledge([...tall, tall[0]], -.35, .1, 17.6, 17.95, WHITE); K.prism([F(12.5, 16), F(17.5, 16), F(17.5, 22), F(12.5, 22)], 17.6, 19.4, WHITE, WHITE);
  const T = v => F(33.4 + (v - 12.3) / 16, v); for (const y of [7.6, 11.2, 14.6]) K.glazing(T(14), T(29.5), y, y + 1.4, { glass: GLAZE, frame: FRAME, bay: 2.2, push: .06 });
  // wing toward the residences, its roof rising to the south
  const wing = (u, v) => F(u, v), wy = v => 11.9 + (v - 111) * .16; K.quad(V(wing(20.4, 110.7), wy(110.7)), V(wing(56, 110.7), wy(110.7)), V(wing(56, 123.3), wy(123.3)), V(wing(20.4, 123.3), wy(123.3)), [0, 1, 0], DARK, RIB);
  K.ledge([wing(56, 123.3), wing(56, 110.7), wing(24.9, 110.7)].reverse(), -.3, .05, 11.4, 11.9, '#3f4345');
  const n0 = wing(55.5, 111.1), n1 = wing(24.8, 111.1), s0 = wing(20, 122.8), s1 = wing(55.5, 122.8);
  K.wall(n1, n0, foot, 11.7, BLOCK, BOARD); K.wall(s1, s0, foot, 13.6, BLOCK, BOARD); K.quad(V(n0, foot), V(s1, foot), V(s1, 13.6), V(n0, 11.7), [1, 0, 0], BLOCK, BOARD);
  const on = (a, b, u) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) * u / L, a[1] + (b[1] - a[1]) * u / L]; };
  for (let u = 1.2; u < 28; u += 4.6) K.glazing(on(n1, n0, u), on(n1, n0, u + 3.4), 9, 11, { glass: GLAZE, frame: FRAME, bay: 1.2, push: .05 });
  for (let u = 1; u < 24; u += 4.6) { K.glazing(on(s1, s0, u), on(s1, s0, u + 3.6), 10.3, 12.5, { glass: GLAZE, frame: FRAME, bay: 1.2, push: .05 }); K.glazing(on(s1, s0, u), on(s1, s0, u + 3.6), 6.4, 8.6, { glass: GLAZE, frame: FRAME, bay: 1.2, push: .05 }); }
  const porch = [F(19.8, 122), F(30, 122), F(30.05, 124.9), F(19.8, 125)]; K.prism(porch, foot, 13.7, CONC, DARK, BOARD); K.glazing(F(28.6, 124.92), F(21.4, 124.98), foot + 1.5, 9, { glass: GLAZE, frame: FRAME, bay: 1.2, push: .06 });
  // skylights seen from the air: [u0, u1, v0, v1]
  const sky = (u0, u1, v0, v1) => { const us = [u0, ...(u0 < 5.5 && u1 > 5.5 ? [5.5] : []), u1], h = u => yAt(prof, u); for (let i = 0; i < us.length - 1; i++) { const [a, b] = [us[i], us[i + 1]];
    for (const [g, up, col, kind] of [[.2, .1, WHITE, PLAIN], [0, .2, '#6f8d97', GLASS]]) { const c = i ? a : a - g, d = i === us.length - 2 ? b + g : b; K.quad(V(F(c, v0 - g), h(c) + up), V(F(d, v0 - g), h(d) + up), V(F(d, v1 + g), h(d) + up), V(F(c, v1 + g), h(c) + up), [0, 1, 0], col, kind); } } };
  for (let v = 10.2; v < 28.5; v += 2.2) sky(3.4, 5.1, v, v + 1.8);
  for (const z of [-28.3, -22.1, -16.2, -3.9, 2.2, 8.4]) sky(6, 7.7, z + 59.5, z + 61.3);
  sky(1.2, 10, 49.5, 51); sky(1.2, 10, 86, 87.5); sky(6, 11, 91.8, 93.4);
  return K.mesh(material);
}

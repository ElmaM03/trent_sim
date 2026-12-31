// Otonabee College (Macy DuBois, 1973-74), nicknamed "Superbarn": long shed roofs over grey block walls and cedar.
// Outlines: OpenStreetMap. Roof slopes, dormers and storeys: LiDAR. Skylights and roof colours: the aerial view.
// Faces: Trent's photos of the residences' back, the hall's river side (1970s) and its patio.
// The hall's south and north-east ends follow Google Street View (2011, looked at only).
// The residences' three-storey west face was not in any photo found; its windows are a best guess.
import { Kit, RIB, BOARD, PLAIN, GLASS, ringOut } from './kit.js';
import { planter } from './eaton.js';

const BLOCK = '#b5b3ad', PIER = '#a19f99', CEDAR = '#8f5a3b', DOOR = '#a43f2b', RED = '#c9583d', REDLIT = '#d8775c', DARK = '#565b5d', BROWN = '#4b3d36', PALE = '#c3c4bf', CONC = '#cdc6b6', GREY = '#b4b6ba', GLAZE = '#48575a', FRAME = '#35322f', WHITE = '#e8e4da';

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
  K.prism([[321.6, 64], [325, 64], [325, 70.2], [321.6, 70.2]], 18, 18.35, '#7c3428', '#8e4032'); for (const z of [64.4, 69.8]) K.beam([324.7, low, z], [324.7, 18, z], .16, .16, FRAME); // the flat dark red canopy at the east doors (Street View)
  // "the Link": a red-roofed corridor stepping down the ridge to the hall
  for (const [r, top, foot] of [[[[274.6, 67.2], [301.2, 66.5], [301.2, 73.6], [275, 75.9]], 17.2, 10.5], [[[271.4, 61.2], [277.7, 60.9], [283.9, 63.8], [284, 67.2], [274.3, 67.4]], 16.1, 9.5], [[[261.8, 58.3], [271.4, 57.8], [271.6, 65], [268.3, 65.1], [267.9, 61.6], [262.1, 62]], 14.4, 7]]) {
    K.prism(r, foot, top, BLOCK, RED, BOARD); K.ledge([...r, r[0]], -.5, .45, top - .15, top + .3, RED, { under: CEDAR });
    r.forEach((a, i) => { const b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 5) return; const at = u => [a[0] + (b[0] - a[0]) * u / L, a[1] + (b[1] - a[1]) * u / L]; K.glazing(at(.8), at(L - .8), top - 1.9, top - .4, { glass: GLAZE, frame: FRAME, bay: 1.8, push: .05 }); });
  }
  return K.mesh(material);
}

export function buildOtonabeeHall({ building, material, heightAt }) {
  // the 2025 scan puts the south wing and the block beside it 1 m further north than the map does
  building.rings = building.rings.map(r => r.map(q => q[0] > 230.4 && q[1] > 57 && q[1] < 63.5 ? [q[0], q[1] - 1] : q)); building.clears = [[200.5, 27, 204, 31.5, 9]];
  const solids = [], K = new Kit(), F = frame([200.7, -60.1], [210.5, 61.3]), foot = 4.2;
  const prof = [[-.55, 9.7, DARK], [5.5, 15.5, DARK], [19.2, 12.85, DARK], [25.6, 12.8]], north = [[-.55, 9.7, DARK], [5.5, 15.5, DARK], [27.8, 11.7]], end = [[-.55, 9.7, DARK], [5.5, 15.5, DARK], [20.4, 12.8]];
  roof(K, F, north, -.3, 9.4, '#3f4345'); roof(K, F, [prof[0], [5.5, 15.5]], 9.4, 29.6, '#3f4345'); roof(K, F, prof, 29.6, 111.2, '#3f4345'); roof(K, F, end, 111.2, 122.1, BROWN);
  gable(K, F, north, .5, 27.3, .1, -1, foot, BLOCK, BOARD); gable(K, F, end, .5, 19.9, 121.7, 1, foot, BLOCK, BOARD);
  K.wall(F(27.4, .1), F(27.4, 9.4), foot, 11.6, BLOCK, BOARD);
  { // south end (Street View): brown ribbed metal under the eaves and four small square windows
    const g = u => F(u, 121.7); K.panel(g(19.4), g(.6), [[0, 10.65], [18.45, 10.65], [14.2, 14.6], [0, 12.4]], BROWN, RIB, .1, .12); for (const u of [4.7, 8.2, 11.7, 15.1]) K.glazing(g(u + 1.05), g(u), 9.4, 10.65, { glass: GLAZE, frame: FRAME, bay: 1, push: .06 });
    // beside the block: two storeys of glass with a door at the foot, then racks for bicycles along the wall
    K.glazing(g(19.35), g(17.7), 8.3, 10.6, { glass: GLAZE, frame: FRAME, bay: .85, push: .08, bars: [9.4] }); K.glazing(g(19.3), g(17.75), 6, 8.2, { glass: GLAZE, frame: '#5b6b72', bay: .8, push: .08, bars: [7] });
    for (const x of [213.2, 219.4, 225.2]) { const z = 62.7 - (x - 213) * .08, y = heightAt(x + 1.2, z); for (const [a, b] of [[[0, 0], [0, .8]], [[2.4, 0], [2.4, .8]], [[0, .8], [2.4, .8]], [[0, .25], [2.4, .25]], [[.6, .25], [.6, .8]], [[1.2, .25], [1.2, .8]], [[1.8, .25], [1.8, .8]]]) K.beam([x + a[0], y + a[1], z - a[0] * .08], [x + b[0], y + b[1], z - b[0] * .08], .05, .05, '#3a3d3f'); solids.push({ rings: [ringOut([[x, z - .06], [x + 2.4, z - .25], [x + 2.4, z - .13], [x, z + .06]])], base: 5, top: y + .8 }); } }
  { // the office end to the north-east (Street View): a white wall with a strip of glass above, dark ribs in the gable
    const e = v => F(27.4, v), n = u => F(u, .1); K.wall(e(.1), e(9.4), foot, 8.5, '#cfccc3', PLAIN, .05); K.glazing(e(.3), e(9.2), 8.6, 10.5, { glass: '#7f9a98', frame: '#d8d9d4', bay: 2.1, bars: [9.55], push: .05 });
    K.wall(e(.6), e(3.6), foot, 7.4, FRAME, PLAIN, .07);
    // the gable by the north entrance: glass under the steep slope, two pale panels, a strip of windows, dark ribs above
    const pale = '#d3cdc0', white = { glass: '#6f8a90', frame: '#e2e2dc' }; K.wall(n(.5), n(27.3), foot, 8.6, pale, PLAIN, .06); K.panel(n(.6), n(27.2), [[0, 8.6], [26.6, 8.6], [26.6, 11.3], [4.9, 15.05], [0, 10.35]], '#33302d', RIB, .1, .05);
    K.tri(V(n(.75), 8.6), V(n(4.6), 8.6), V(n(4.6), 14.1), [0, 0, -1], '#6f8a90', GLASS); { const g = [[.75, 8.6, 4.6, 8.6], [.75, 8.6, .75, 10.4], [.75, 10.4, 4.6, 14.1], [4.6, 8.6, 4.6, 14.1], [2.7, 8.6, 2.7, 12.25], ...[9.6, 10.6, 11.6, 12.6, 13.4].map(y => [Math.max(.75, .75 + (y - 10.4) * 1.04), y, 4.6, y])]; const o = p => [p[0] - .01, p[1], p[2] - .12]; for (const [a, y, b, y2] of g) K.beam(o(V(n(a), y)), o(V(n(b), y2)), .08, .08, '#e2e2dc'); }
    { const m = p => [p[0], p[1] - .12]; K.tri(V(m(n(.75)), 8.6), V(m(n(4.6)), 8.6), V(m(n(4.6)), 14.1), [0, 0, -1], '#6f8a90', GLASS); K.quad(V(m(n(.75)), 8.6), V(m(n(4.6)), 14.1), V(m(n(.75)), 10.4), V(m(n(.75)), 8.6), [0, 0, -1], '#6f8a90', GLASS); }
    for (const [a, b] of [[4.7, 8.3], [8.9, 11.9]]) { K.wall(n(a), n(b), 8.6, 13.1, pale, PLAIN, .16); K.wall(n(a), n(b), 11.05, 11.1, '#a8a294', PLAIN, .18); } K.glazing(n(8.3), n(8.9), 8.6, 13.1, { ...white, bay: .6, bars: [9.6, 10.6, 11.6], push: .1 });
    K.glazing(n(11.95), n(27.1), 9.4, 11.1, { ...white, bay: 2.5, bars: [9.95, 10.5], push: .12 }); K.wall(n(11.95), n(27.2), 8.55, 9.4, pale, PLAIN, .16);
    for (const [a, b] of [[1.5, 3.6], [5.9, 7], [9.2, 9.9], [12.3, 13.4], [15.3, 16.9], [19.4, 20.8], [23.6, 25]]) K.glazing(n(a), n(b), 6.2, 7.5, { ...white, bay: 1, push: .1 }); for (const [a, b] of [[7, 9.2], [13.4, 15.3], [20.8, 23.6]]) K.wall(n(a), n(b), 6.2, 7.5, '#85888c', PLAIN, .09); }
  // west side: glass between block piers under the low eaves
  const W = v => F(.5, v); K.wall(W(121.7), W(.1), foot, 7.6, BLOCK, BOARD);
  for (let i = 0; i <= 22; i++) { const v = .4 + i * 5.5; if (i !== 17) K.prism([F(.1, v - .3), F(.7, v - .3), F(.7, v + .3), F(.1, v + .3)], foot, 10.2, PIER, PIER, BOARD); if (i < 22 && i !== 17) K.glazing(W(i === 16 ? 90.8 : v + 5.2), W(v + .3), 7.6, 10.35, { glass: GLAZE, frame: FRAME, bay: 1.65, bars: [9.6] }); }
  { // the main entrance (ClassFind, Street View): glass doors in pale metal between block walls, behind a bed of cedars and a raised planter
    const o = '#d9dbd7', at = (a, b, y0, y1, q) => K.glazing(W(b), W(a), y0, y1, { glass: '#5f7f83', frame: o, bay: 1, push: .1, ...q }); K.wall(W(99.4), W(95.2), 7.6, 10.35, BLOCK, BOARD); K.wall(W(91.35), W(90.8), 7.3, 10.35, BLOCK, BOARD, .05);
    at(91.35, 91.8, 7.38, 9.75, { bay: .5 }); at(91.8, 93.8, 7.38, 9.75, { bars: [8.45], w: .13 }); at(93.8, 95.2, 7.38, 9.75, { bay: 1.4, bars: [7.85, 8.35, 8.85, 9.3] }); K.wall(W(95.2), W(91.3), 9.75, 10.35, o, PLAIN, .1);
    for (const v of [92.68, 92.92]) { const q = W(v); K.beam([q[0] - .24, 8.2, q[1]], [q[0] - .24, 8.75, q[1]], .05, .05, '#f1f1ec'); }
    at(46.1, 48, 7.44, 9.6, { bars: [8.4], w: .12, frame: FRAME }); // the smaller door at the end of the garden walk
    const bed = [[198.9, 25.8], [198, 29], [198.1, 31], [199.2, 32.2], [200.6, 32.7], [202, 32.6], [203.5, 32.1], [205, 31.8], [208.4, 31.7], [208.1, 28.5], [206.5, 26], [202, 24.8]];
    solids.push(planter(K, bed, 6, 7.4, [[199.7, 30.6, .55, '#8f7bb0'], [200.9, 31.7, .5, '#a7a045'], [203.2, 31.1, .6, '#7d8f48'], [204.7, 30.9, .5, '#a0563f'], [207.2, 30.9, .6, '#6f8840'], [200, 27, .7, '#a98f45']]));
    for (const [x, z, h, r] of [[201.4, 29.4, 4.2, 1.1], [203, 26.7, 3.8, 1], [205, 28.8, 3.4, .95], [206.6, 29.6, 2.3, .8]]) { K.beam([x, 7.4, z], [x, 7.4 + h * .55, z], r * .9, r * .9, '#4d6a38', PLAIN, r * 1.15, r * 1.15); K.beam([x, 7.4 + h * .55, z], [x, 7.4 + h, z], r * 1.15, r * 1.15, '#587640', PLAIN, .15, .15); }
    K.beam([200.1, 7.4, 31.9], [200.1, 10.1, 31.9], .14, .14, '#8b8f90'); K.prism([[200, 31.2], [200.12, 31.2], [200.12, 32.6], [200, 32.6]], 8.7, 9.6, '#6c7072'); K.prism([[200, 31.2], [200.12, 31.2], [200.12, 32.6], [200, 32.6]], 9.6, 10, '#2f8078'); // the sign, left blank
    for (const [x0, z0, x1, z1, top, g] of [[199.9, 38.4, 202.6, 39.6, 7.2, [[201.8, 39, .4]]], [202.6, 37.7, 205.4, 38.9, 7.4, [[203.4, 38.3, .45], [204.6, 38.3, .5]]], [205.4, 36.9, 208.8, 38.1, 7.6, [[206.3, 37.5, .5], [207.8, 37.5, .6]]]]) solids.push(planter(K, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 5.4, top, g.map(q => [...q, '#5f7a3c'])));
    const bin = [[204, 36.7], [204.7, 36.7], [204.7, 37.4], [204, 37.4]]; K.prism(bin, 6.6, 8, CONC, '#e6e4dc', BOARD); solids.push({ rings: [ringOut(bin)], base: 6, top: 8 }); }
  // river-valley side: pale concrete base with small windows, a planted terrace, then cedar and glass set back under the roof
  const E = (v, u = 25.1) => F(u, v); K.wall(E(31.4), E(111.1), foot, 8.7, CONC, BOARD); K.quad(V(E(31.4), 8.75), V(E(111.1), 8.75), V(E(111.1, 22.9), 8.75), V(E(31.4, 22.9), 8.75), [0, 1, 0], '#9a978e');
  K.beam(V(E(31.4), 9.1), V(E(111.1), 9.1), .45, .9, CONC, BOARD); K.wall(E(33, 25.1), E(110, 25.1), 7.75, 8, FRAME, PLAIN, .04);
  K.wall(E(31.4, 23), E(111.1, 23), 8.7, 12.6, CEDAR, RIB);
  for (let i = 0; i < 16; i++) { const v = 32.4 + i * 4.9; K.glazing(E(v + .5, 23), E(v + 4, 23), 9, 12.1, { glass: GLAZE, frame: FRAME, bay: 1.2, push: .06 }); K.glazing(E(v + 1.4, 25.1), E(v + 3, 25.1), 6, 7.1, { glass: GLAZE, frame: WHITE, bay: .8, push: .05 }); K.beam(V(E(v, 25), 9.4), V(E(v, 25), 12.4), .22, .22, CEDAR); }
  // the taller block that breaks through the roof
  const tall = [F(5.4, 9.3), F(30.1, 9.3), F(33.4, 12.3), F(34.6, 31.5), F(25, 31.4), F(24.9, 29.7), F(5.4, 29.7)]; K.prism(tall, foot, 17.6, CONC, PALE, BOARD); solids.push({ rings: [ringOut(tall)], base: foot, top: 17.6 }); K.ledge([...tall, tall[0]], -.35, .1, 17.6, 17.95, WHITE); K.prism([F(12.5, 16), F(17.5, 16), F(17.5, 22), F(12.5, 22)], 17.6, 19.4, WHITE, WHITE);
  // Street View: no windows but a basement row, pairs of tall louvres, and dark notches stepping down the south edge
  const T = v => F(33.4 + (v - 12.3) / 16, v), louvre = v => { K.wall(T(v), T(v + .9), 11.6, 17, '#6d6a63', PLAIN, .05); for (let y = 11.7; y < 16.9; y += .3) K.wall(T(v), T(v + .9), y, y + .13, '#a9a59b', PLAIN, .09); };
  for (const v of [13.3, 14.7, 22.6, 24]) louvre(v); for (let v = 15; v < 28; v += 3.2) K.glazing(T(v), T(v + 2.2), 5.7, 6.5, { glass: GLAZE, frame: FRAME, bay: 1.1, push: .05 });
  for (const [v, y0, y1] of [[29.4, 14.9, 17.5], [27.6, 11.6, 14.3], [26, 7, 11]]) K.wall(T(v), T(v + 1.8), y0, y1, '#57534c', PLAIN, .05);
  { // the way in on the north side, under a thick concrete porch, and the wall between the upper lot and the lower road
    const q = (u0, u1, v0, v1) => [F(u0, v0), F(u1, v0), F(u1, v1), F(u0, v1)]; K.prism(q(27.6, 31.8, 5.9, 10), 8.9, 9.5, CONC, PALE, BOARD); K.prism(q(27.5, 28, 5.9, 9.4), foot, 8.9, CONC, CONC, BOARD); K.prism(q(31.3, 31.7, 5.9, 6.3), foot, 8.9, CONC, CONC, BOARD);
    K.glazing(F(28.4, 9.25), F(31, 9.35), 5.6, 8.6, { glass: '#2f3638', frame: '#5b4636', bay: 1.2, push: .06 }); solids.push({ rings: [ringOut(q(27.5, 28, 5.9, 9.4))], base: foot, top: 8.9 });
    for (const [a, b] of [[F(27.8, 5.9), [236.2, -58.6]], [[236.2, -58.6], [242.6, -64.8]], [[242.6, -64.8], [242.4, -72]], [[242.4, -72], [240, -82]]]) { const n = Kit.out(a, b), o = d => [a, b].map(p => [p[0] + n[0] * d, p[1] + n[2] * d]), r = ringOut([...o(.18), ...o(-.18).reverse()]), y = Math.max(...[a, b].map(p => heightAt(p[0] + 1, p[1]))) + .75; K.prism(r, foot - .5, y, CONC, PALE, BOARD); solids.push({ rings: [r], base: foot - .5, top: y }); } }
  // wing toward the residences, its roof rising to the south
  const wing = (u, v) => F(u, v), wy = v => 11.9 + (v - 111) * .16; K.quad(V(wing(20.4, 110.7), wy(110.7)), V(wing(56, 110.7), wy(110.7)), V(wing(56, 122.3), wy(123.3)), V(wing(20.4, 122.3), wy(123.3)), [0, 1, 0], DARK, RIB);
  K.ledge([wing(56, 122.3), wing(56, 110.7), wing(24.9, 110.7)].reverse(), -.3, .05, 11.4, 11.9, '#3f4345');
  const n0 = wing(55.5, 111.1), n1 = wing(24.8, 111.1), s0 = wing(20, 121.8), s1 = wing(55.5, 121.8);
  K.wall(n1, n0, foot, 11.7, BLOCK, BOARD); K.wall(s1, s0, foot, 13.6, BLOCK, BOARD); K.quad(V(n0, foot), V(s1, foot), V(s1, 13.6), V(n0, 11.7), [1, 0, 0], BLOCK, BOARD);
  const on = (a, b, u) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) * u / L, a[1] + (b[1] - a[1]) * u / L]; };
  for (let u = 1.2; u < 28; u += 4.6) K.glazing(on(n1, n0, u), on(n1, n0, u + 3.4), 9, 11, { glass: GLAZE, frame: FRAME, bay: 1.2, push: .05 });
  K.wall(s1, s0, 12.6, 13.8, BROWN, RIB, .12); for (const u of [5, 8.3, 11.2, 15.1, 18.4]) K.wall(on(s1, s0, u), on(s1, s0, u + .35), foot, 12.6, '#3b3835', PLAIN, .05); for (const u of [6.3, 9.5, 13.2, 16.2, 19.6]) K.glazing(on(s1, s0, u), on(s1, s0, u + 1.25), 9.2, 10.6, { glass: GLAZE, frame: FRAME, bay: 1.25, push: .06 }); // Street View: blank bays between dark slots
  { // the blue door up the steps from the lot, and the walled stairwell down to the basement (closed off here: only its walls are drawn)
    K.wall(on(s1, s0, 11.75), on(s1, s0, 12.95), 7.6, 10, '#8f9498', PLAIN, .05); K.wall(on(s1, s0, 11.85), on(s1, s0, 12.85), 7.65, 9.9, '#54758f', PLAIN, .08); K.wall(on(s1, s0, 12.6), on(s1, s0, 12.68), 8.6, 9, '#d9dbd7', PLAIN, .13);
    const w = [[239.9, 60], [243.6, 60], [243.6, 63], [239.9, 63]]; K.cap(w, 6.62, '#5c5a55'); K.prism([[239.7, 62.9], [243.8, 62.9], [243.8, 63.2], [239.7, 63.2]], 5.4, 7.35, CONC, PALE, BOARD); K.prism([[243.5, 60.3], [243.8, 60.3], [243.8, 63], [243.5, 63]], 5.4, 8.25, CONC, PALE, BOARD);
    for (const y of [7, 7.5]) K.beam([239.8, y, 60.5], [239.8, y, 63], .06, .06, '#3a3d3f'); solids.push({ rings: [ringOut([[239.7, 60], [243.8, 60], [243.8, 63.2], [239.7, 63.2]])], base: 5, top: 8.4 }); }
  const porch = [F(19.8, 121), F(30, 121), F(30.05, 123.9), F(19.8, 124)]; K.prism(porch, foot, 13.7, CONC, DARK, BOARD); K.ledge(ringOut(porch).concat([ringOut(porch)[0]]), -.2, .1, 12.6, 13.8, BROWN, { kind: RIB });
  // skylights seen from the air: [u0, u1, v0, v1]
  const sky = (u0, u1, v0, v1) => { const us = [u0, ...(u0 < 5.5 && u1 > 5.5 ? [5.5] : []), u1], h = u => yAt(prof, u); for (let i = 0; i < us.length - 1; i++) { const [a, b] = [us[i], us[i + 1]];
    for (const [g, up, col, kind] of [[.2, .1, WHITE, PLAIN], [0, .2, '#6f8d97', GLASS]]) { const c = i ? a : a - g, d = i === us.length - 2 ? b + g : b; K.quad(V(F(c, v0 - g), h(c) + up), V(F(d, v0 - g), h(d) + up), V(F(d, v1 + g), h(d) + up), V(F(c, v1 + g), h(c) + up), [0, 1, 0], col, kind); } } };
  for (let v = 10.2; v < 28.5; v += 2.2) sky(3.4, 5.1, v, v + 1.8);
  for (const z of [-28.3, -22.1, -16.2, -3.9, 2.2, 8.4]) sky(6, 7.7, z + 59.5, z + 61.3);
  sky(1.2, 10, 49.5, 51); sky(1.2, 10, 86, 87.5); sky(6, 11, 91.8, 93.4);
  const m = K.mesh(material); m.userData.solids = solids; return m;
}

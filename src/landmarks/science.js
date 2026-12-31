// Science Complex (Paul Merrick with Ron Thom, 1968; extended by Richard Henriquez, 1992): blocks of board-marked
// concrete with cut corners, tall slit windows in the cuts, and sloped flue towers on the roofs.
// Plan and heights: 2025 LiDAR points, roof edges from the aerial view, ground outline from OpenStreetMap. The plaza
// entrance and the corner windows follow photos (one recent, three from 1968-69). The plaza doors,
// the side door and the 1992 part's entrance (Physics) follow ClassFind's photos. The north and east sides follow Google Street View (2011, looked at only).
import { Kit, PLANK, PLAIN, GLASS, RIB, ringOut } from './kit.js';

const WALL = '#c9bfa8', PALE = '#d9d0bd', COPING = '#ebe6da', ROOF = '#98948a', JOINT = '#a1967f', GLAZE = '#43525a', FRAME = '#2b2a27', STEEL = '#4f675f', SHED = '#e6e4dc', DUCT = '#a89b80', STEP = '#d8d0bf', GREY = '#7b797d', PLANKS = '#7a5b42', BLACK = '#24272a', PULL = '#d5d9d7';
const FOOT = 1.8, LAB = 14.1, TOP = 19.15;
const V = (p, y) => [p[0], y, p[1]], len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), along = (a, b, u) => { const L = len(a, b); return [a[0] + (b[0] - a[0]) * u / L, a[1] + (b[1] - a[1]) * u / L]; };

function slit(K, a, b, u, w, y0, y1) { // a tall window with a smooth concrete surround
  const at = d => along(a, b, u + d); K.wall(at(-w / 2 - .14), at(w / 2 + .14), y0 - .3, y1 + .3, PALE, PLAIN, .03);
  K.wall(at(-w / 2), at(w / 2), y0, y1, FRAME, PLAIN, .045); K.wall(at(-w / 2 + .07), at(w / 2 - .07), y0 + .07, y1 - .07, GLAZE, GLASS, .06);
}
// a concrete block: joints between pours, pale coping, slit windows in the cut corners and, where asked, along the walls
function block(K, ring, foot, top, { joints = [5.9, 9.4, 12.9, 16.4], floors = [], stacks = {}, skip = () => false, plain = () => false } = {}) {
  const r = ringOut(ring); K.cap(r, top, ROOF);
  r.forEach((a, i) => {
    const b = r[(i + 1) % r.length], L = len(a, b); if (skip(a, b)) return;
    K.wall(a, b, foot, top, WALL, PLANK); if (!plain(a, b)) K.wall(a, b, top - .2, top + .12, COPING, PLAIN, .06);
    for (const y of joints) if (y > foot + .5 && y < top - .8) K.wall(a, b, y - .035, y + .035, JOINT, PLAIN, .02);
    const m = Object.entries(stacks).find(([k]) => { const [x, z] = k.split(',').map(Number); return Math.hypot((a[0] + b[0]) / 2 - x, (a[1] + b[1]) / 2 - z) < 1; })?.[1];
    const at = m || (L > .75 && L < 1.7 ? [.5] : []);
    for (const f of at) for (const [y0, y1] of floors) if (y0 > foot && y1 < top - .3) slit(K, a, b, L * f, Math.min(.85, L - .3), y0, y1);
  });
}
function tower(K, a, b, pts, depth) { // a profile drawn on the wall a-b and carried `depth` metres back
  K.panel(a, b, pts, WALL, PLANK, depth, 0); const n = Kit.out(a, b), L = len(a, b), back = p => [p[0] - n[0] * depth, p[1] - n[2] * depth];
  K.panel(back(b), back(a), pts.map(([u, y]) => [L - u, y]).reverse(), WALL, PLANK, .01, 0);
}

// one glass door leaf with a dark frame and a bright pull handle; side 1 puts the handle near b
function leaf(K, a, b, y, h, side) { const L = len(a, b), p = u => along(a, b, u), g = side ? L - .16 : .16; K.wall(p(.02), p(L - .02), y, y + h, BLACK, PLAIN, .08); K.wall(p(.1), p(L - .1), y + .22, y + h - .1, '#5b6b72', GLASS, .1); K.wall(p(g - .025), p(g + .025), y + .85, y + 1.3, PULL, PLAIN, .17); }
const leaves = (K, a, b, y, h) => { const L = len(a, b); leaf(K, a, along(a, b, L / 2), y, h, 1); leaf(K, along(a, b, L / 2), b, y, h, 0); };
// The way into the 1992 part, where Physics is: metal steps up to black glass doors under a dark grey box
function physics(K, solids) {
  const w = z => [150.69 + (-54.9 - z) * .0294, z], F = 6.4, dark = { glass: '#3a4348', frame: BLACK, bay: 1.08, push: .08, w: .09 };
  K.wall(w(-55), w(-58.35), 9, 14, GREY, PLAIN, .03); K.glazing(w(-55.05), w(-58.35), F, 9.05, { ...dark, bars: [8.6] }); leaves(K, w(-56), w(-57.8), F, 2.15); K.wall(w(-55), w(-61.6), 5, F, '#5f5a58', PLAIN, .1);
  // left of the doors: louvred timber, a tall window above; the grey box over the doors, timber and glass at the corner
  K.wall(w(-59), w(-61.3), F, 9.6, PLANKS, PLAIN, .2); for (let y = F + .1; y < 9.5; y += .22) K.wall(w(-59.1), w(-60.8), y, y + .1, '#4d3a2c', PLAIN, .24); K.glazing(w(-60.1), w(-61.5), 9.7, 14, { glass: GLAZE, frame: BLACK, bay: 1.4, bars: [11.6], push: .2 });
  const box = [[149.75, -60.1], [151, -60.1], [151, -56.2], [149.75, -56.2]]; K.prism(box, 9.55, 13.9, GREY, '#8d8b8e'); K.cap(box, 9.55, '#5a4a3d', PLAIN, -1); const nk = [[150.2, -56.2], [151, -56.2], [151, -54.8], [150.2, -54.8]]; K.prism(nk, 9.55, 11.1, PLANKS, ROOF); K.cap(nk, 9.55, '#5a4a3d', PLAIN, -1); for (const y of [9.95, 10.35, 10.75]) K.wall([150.2, -54.8], [150.2, -56.2], y, y + .04, '#4d3a2c', PLAIN, .02);
  K.glazing(w(-55.05), w(-56.2), 11.1, 14, { glass: GLAZE, frame: BLACK, bay: 1.2, push: .06 });
  K.wall([155.4, -56.2], [150.9, -54.95], 5, F, '#5f5a58', PLAIN, .06); K.glazing([155.3, -56.2], [150.9, -55], F, 13.9, { glass: GLAZE, frame: BLACK, bay: 1.1, push: .08, bars: [8.6, 9.6, 11.4], w: .09 });
  // the grey wall toward Wenjack Theatre; its upper half stands forward over a timber corner
  const s = [157.9, -49.2], n = [155.55, -56.15], L = len(s, n), p = u => along(n, s, u), o = Kit.out(s, n), out = (q, d) => [q[0] + o[0] * d, q[1] + o[2] * d];
  K.wall(s, n, 5, 6.2, '#5f5a58', PLAIN, .06); K.wall(s, n, 6.2, 14, GREY, PLAIN, .04); K.glazing(p(.75), p(.05), 9.6, 13.4, { glass: GLAZE, frame: BLACK, bay: .8, push: .07 });
  const up = [p(.9), p(L), out(p(L), .75), out(p(.9), .75)]; K.prism(up, 9.9, 14, GREY, ROOF); K.cap(ringOut(up), 9.9, '#5a4a3d', PLAIN, -1); K.wall(out(p(2.9), .75), out(p(1), .75), 10.8, 13.5, PLANKS, PLAIN, .03); for (let y = 11; y < 13.4; y += .3) K.wall(out(p(2.9), .75), out(p(1), .75), y, y + .04, '#4d3a2c', PLAIN, .05);
  K.glazing(p(2.9), p(1.9), 7.3, 9.3, { glass: GLAZE, frame: BLACK, bay: 1.2, push: .07 }); K.wall(p(L - .1), p(L - 1.5), 6.2, 8.7, PLANKS, PLAIN, .07); K.glazing(p(L - .1), p(L - 1.5), 8.7, 9.7, { glass: GLAZE, frame: BLACK, bay: 1.5, push: .07 });
  // metal steps with a landing and handrails
  for (let i = 0; i < 4; i++) K.prism([[149.65 - i * .32, -58.3], [150.8, -58.3], [150.8, -55.5], [149.65 - i * .32, -55.5]], 5.2, F - i * .175, '#8b9194', '#a4aaac');
  for (const z of [-58.25, -55.55]) { const q = [[150.6, F, z], [149.65, F, z], [148.5, 5.7, z]]; for (const h of [.55, 1]) for (const i of [0, 1]) K.beam([q[i][0], q[i][1] + h, z], [q[i + 1][0], q[i + 1][1] + h, z], .055, .055, '#2f3a36'); for (const r of q) K.beam(r, [r[0], r[1] + 1, z], .055, .055, '#2f3a36'); solids.push({ rings: [ringOut([[148.5, z - .05], [150.7, z - .05], [150.7, z + .05], [148.5, z + .05]])], base: 5, top: 7.2 }); }
}

export function buildScience({ building, material }) {
  building.rings = building.rings.map(r => r.map(q => Math.hypot(q[0] - 187.1, q[1] + 60.8) < .4 ? [185.2, -61.1] : q)); // the 2025 scan has this corner 2 m further back, behind the landing
  const K = new Kit(), p = building.rings[0].map(q => [...q]), up = [0, 1, 0], solids = [];
  const FL = [[2.7, 4.9], [6.4, 8.7], [10, 12.4]];
  // the main body, two and three storeys on the slope, cut back behind the glass stair hall and the plaza doors
  const DOOR = [[143.35, -65.8], [146.55, -65.9]], cut = p.findIndex(q => Math.hypot(q[0] - 130.4, q[1] + 65.4) < .3), end = p.findIndex(q => Math.hypot(q[0] - 146.1, q[1] + 68.1) < .3);
  const a0 = Math.min(cut, end), a1 = Math.max(cut, end), fwd = end < cut, hole = [[146.1, -68.1], [143.2, -67.5], [137.6, -68], [130.6, -67.6]];
  const body = [...p.slice(0, a0), ...(fwd ? hole : [...hole].reverse()), ...p.slice(a1)];
  block(K, body, FOOT, LAB, { floors: FL, plain: (a, b) => { const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; return x > 145.9 && x < 151.2 && z > -69 && z < -56; }, // the tall block rises straight through here
    stacks: {
    '145.7,-87.25': [.42, .58], '169.1,-92.1': [.42, .58], '179.4,-85': [], '137.95,-81.5': [.3, .7], '190.05,-73.5': [.5], '184.7,-77.8': [], '185.45,-65.3': [.4], '120.5,-75.65': [.5], '126,-79.4': [.35, .7], '124.75,-59': [.3, .7], '172,-53.5': [], '153.1,-55.6': [], '156.7,-52.75': [], '150.8,-58.3': [] } });
  // the upper storey: a T of blocks
  const T = [[137.5, -79.2], [155.2, -82.5], [156.1, -81.9], [156.9, -78.1], [161, -79], [160.4, -82.6], [161.2, -83.5], [178.4, -86.8], [179.3, -86.1], [180.4, -80.8], [163.2, -77.6], [163.1, -76.5], [157.2, -75.3], [158.6, -62.9], [150.9, -61.7], [148.4, -61.2], [147.4, -61.6], [146.1, -68.1], [145.1, -72.1], [149.7, -73], [149.4, -74.8], [138.5, -72.6]];
  block(K, T, LAB, TOP, { joints: [15.9], floors: [[14.5, 17.9]], stacks: { '147.9,-61.4': [.5] } });
  slit(K, [148.4, -61.2], [147.4, -61.6], .54, .8, 13.4, 17.6);
  // fume towers on the lab roofs: tall at the back, sloping down toward the plaza, with steel flues
  for (const [x, z, w] of [[142.6, -82.4, 3.6], [147, -83.3, 3.9], [165.4, -86.7, 4.2], [170.2, -87.7, 3.8]]) {
    const e = [.98, -.2], s = [.2, .98], a = [x + e[0] * w, z + e[1] * w], b = [a[0] + s[0] * 3, a[1] + s[1] * 3]; tower(K, a, b, [[0, LAB], [0, 21.3], [.7, 21.4], [3, 19.2], [3, LAB]], w);
    for (const t of [.25, .5, .75]) { const c = [x + e[0] * w * t + s[0] * .4, z + e[1] * w * t + s[1] * .4]; K.beam(V(c, 21.2), V(c, 22.1), .22, .22, COPING); }
  }
  // the stair and flue tower beside the plaza, steep on its river side
  const tw = [[156, -58.8], [150.8, -58.6]]; tower(K, tw[0], tw[1], [[0, FOOT + 3], [0, 20.1], [4.1, 21.1], [5.15, 18.3], [5.15, FOOT + 3]], 4); for (const y of [9.4, 12.9, 16.4]) K.wall(...tw, y - .035, y + .035, JOINT, PLAIN, .03);
  for (const x of [152.6, 153.9, 155.1]) K.beam([x, 20, -60.4], [x, 21.9, -60.4], .32, .32, COPING);
  // plant on the roofs
  const box = (x0, z0, x1, z1, y0, y1, col, top = col, kind = RIB) => { const s = -.2, q = [[x0, z0], [x1, z0 + (x1 - x0) * s], [x1 - (z1 - z0) * s, z1 + (x1 - x0) * s], [x0 - (z1 - z0) * s, z1]]; K.prism(q, y0, y1, col, top, kind); };
  box(157.4, -75.6, 162.2, -72, LAB, 21, DUCT); box(163.9, -75.4, 167.6, -72.6, LAB, 16.6, '#a2654f', '#9a604c'); box(169.7, -71.8, 173, -67.9, LAB, 16.8, SHED); box(167.2, -76.4, 170, -75.2, LAB, 15.5, SHED); box(119.6, -76.6, 121.8, -74.6, LAB, 15, SHED);

  // the plaza entrance: steps, doors under a sloping concrete hood, a tall window above
  const [dl, dr] = DOOR, G = 6.5; K.cap([dl, dr, [146.1, -68.1], [143.2, -67.5]], 12.75, ROOF);
  K.wall(dr, dl, 5, 12.75, WALL, PLANK); K.wall(dr, dl, 12.45, 12.85, COPING, PLAIN, .06); K.glazing(along(dr, dl, .25), along(dr, dl, 2.95), 9.35, 12.4, { glass: GLAZE, frame: STEEL, bay: .7, push: .05, w: .09 });
  K.glazing(along(dr, dl, .25), along(dr, dl, 2.95), G, 8.85, { glass: '#3a4348', frame: BLACK, bay: .68, push: .05, w: .09, bars: [G + 2.05] });
  leaves(K, along(dr, dl, .93), along(dr, dl, 2.29), G, 2.02);
  const hood = [[143.35, 9.35, -65.75], [146.6, 9.35, -65.85], [147, 8.75, -63.4], [142.1, 8.75, -63.4]], low = hood.map((q, i) => [q[0], q[1] - (i < 2 ? .3 : .38), q[2]]);
  K.quad(...hood, up, PALE, PLANK); K.quad(...low, [0, -1, 0], JOINT); K.quad(hood[2], hood[3], low[3], low[2], [0, 0, 1], PALE); K.quad(hood[1], hood[2], low[2], low[1], [1, 0, 0], PALE); K.quad(hood[0], hood[3], low[3], low[0], [-1, 0, 0], PALE);
  for (let i = 0; i < 5; i++) { const z = -64.3 + i * .36, y = G - i * .16; K.prism([[142.4 - i * .28, -66], [146.75 + i * .06, -66], [146.8 + i * .06, z], [142.3 - i * .28, z]], 5, y, STEP, STEP); }
  // the two chamfered blocks either side of the glass stair hall
  const fin = [[137.5, -67.9], [143.2, -67.7], [143.5, -66], [140.6, -60.6], [138.7, -60.2]]; block(K, fin, FOOT + 3, 16.35, { joints: [9.4, 12.9], floors: [] }); { // the side door between two concrete piers, level with the brick, with a tall window above it
    const a = [140.6, -60.6], b = [138.7, -60.2], p = u => along(a, b, u); K.glazing(p(.35), p(1.6), 5.7, 9.2, { glass: '#3a4348', frame: BLACK, bay: .62, bars: [7.85], push: .05, w: .09 }); leaf(K, p(.4), p(1.35), 5.7, 2.1, 1); K.wall(p(.3), p(1.65), 9.2, 9.75, PALE, PLAIN, .08); K.glazing(p(.35), p(1.6), 9.75, 15.4, { glass: GLAZE, frame: BLACK, bay: 1.25, push: .05 });
    for (const u of [.12, 1.82]) { const q = p(u); K.beam(V(q, 5.4), V(q, 16.3), .3, .55, PALE); } }
  block(K, [[132.4, -67.7], [136.3, -67.7], [136.5, -64.8], [132.6, -64.4]], 9, 16.35, { joints: [12.9] });
  // glass stair hall: one lean-to of steel and glass down to the plaza
  const g0 = [[130.5, 12.7, -65.6], [137.8, 12.7, -65.8]], g1 = [[131.8, 7.4, -59.9], [138.6, 7.4, -60.7]], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  K.quad(g0[0], g0[1], g1[1], g1[0], [0, 1, .6], '#7f9da0', GLASS); K.glazing([138.6, -60.7], [131.8, -59.9], 5.6, 7.4, { glass: GLAZE, frame: STEEL, bay: 1.1 });
  for (let i = 0; i <= 6; i++) K.beam(mix(g0[0], g0[1], i / 6), mix(g1[0], g1[1], i / 6), .13, .16, i % 6 ? STEEL : FRAME); for (const t of [0, .25, .5, .75, 1]) K.beam(mix(g0[0], g1[0], t), mix(g0[1], g1[1], t), .12, .14, STEEL);
  K.tri(V([130.5, -65.6], 12.7), V([131.8, -59.9], 7.4), V([130.5, -65.6], 7.4), [-1, 0, 0], GLAZE, GLASS); K.quad(V([130.5, -65.6], 7.4), V([131.8, -59.9], 7.4), V([131.8, -59.9], 5.5), V([130.5, -65.6], 5.5), [-1, 0, 0], GLAZE, GLASS);

  // 1992: a long white roof tilting up to a south-facing row of windows, and its glazed end on the plaza
  const s = [[150.7, 15.05, -58.8], [150.7, 16, -54.5], [155.6, 15.95, -55.8], [178.3, 15.9, -62.4], [177.3, 14.2, -69], [158, 14.2, -64.7], [156, 15.05, -58.9]];
  for (const [i, j, k] of [[0, 1, 2], [0, 2, 6], [6, 2, 3], [6, 3, 5], [5, 3, 4]]) K.tri(s[i], s[j], s[k], up, '#f1efe8');
  s.forEach((a, i) => { const b = s[(i + 1) % s.length], q = [a[0], a[2]], r = [b[0], b[2]], n = Kit.out(r, q), y = i < 3 ? 14.05 : 14; if (i > 3) return; K.quad(V(q, y), V(r, y), b, a, n, i === 2 ? GLAZE : SHED, i === 2 ? GLASS : PLAIN); K.beam([a[0], a[1] - .08, a[2]], [b[0], b[1] - .08, b[2]], .5, .3, FRAME); });
  const S2 = [178.3, -62.4], S1 = [155.6, -55.8]; for (let i = 0; i <= 14; i++) { const c = along(S1, S2, len(S1, S2) * i / 14); K.beam(V(c, 14), V(c, 15.85), .12, .16, SHED); }
  physics(K, solids);
  leaves(K, along([185.1, -60.3], [186.1, -57.8], .4), along([185.1, -60.3], [186.1, -57.8], 2.3), 6.48, 2.2); // the door at the head of the steps by Otonabee's north entrance
  K.prism([[178.4, -69], [180.7, -69.3], [185.7, -58.1], [179.1, -56.2]], 14, 15.9, SHED, '#f1efe8', RIB);
  block(K, [[178.5, -75.5], [183.6, -76.8], [184.6, -70.2], [183, -69.6], [178.6, -73]], LAB, 16.45, { joints: [] });

  // service yard on the north side: a low terrace, a gas store and two tanks
  K.prism([[129.8, -79.9], [130.6, -82], [137.5, -83], [138.2, -78.2], [133.6, -77.2]], FOOT, 6.45, WALL, PALE, PLANK);
  const store = [[122.2, -92], [126.7, -92.6], [127.3, -88.6], [122.8, -87.8]]; K.prism(store, FOOT, 4.9, SHED, '#f1efe8', RIB); solids.push({ rings: [ringOut(store)], base: 2, top: 4.9 });
  for (const [x, z, h] of [[125.7, -85.8, 5.7], [126, -83, 5.2]]) { const c = Array.from({ length: 10 }, (_, i) => [x + Math.cos(i * .6283) * 1.1, z + Math.sin(i * .6283) * 1.1]); K.prism(c, FOOT, h, '#eceae3'); solids.push({ rings: [ringOut(c)], base: 2, top: h }); }
  solids.push({ rings: [ringOut([[129.8, -79.9], [130.6, -82], [137.5, -83], [138.2, -78.2]])], base: 2, top: 6.4 }, { rings: [ringOut([dl, dr, [146.1, -68.1], [143.2, -67.5]])], base: 5, top: 12.7 });

  building.base = 2; building.top = LAB; building.clears = [[128, -94, 184, -50, 14], [117, -80, 130, -58, 14], [121, -93, 128, -81, 8]];
  const m = K.mesh(material); m.userData.solids = solids; return m;
}

// Champlain College (Ron Thom, 1967): two residence quads of stepped rubble-concrete walls, the Bell Tower, the timber
// pergola and the buttressed Great Hall. Walls, roof levels, buttress and roof-light spacing are traced from the 2025
// LiDAR points. Window stacks, slits, buttress shape and tower ledges follow photos; window counts are approximate.
import { Kit, RUBBLE, BOARD, GLASS, PLAIN, ringOut } from './kit.js';
import { blocks } from './blocks.js';

const STONE = '#b6b1a6', PALE = '#cbc7bd', COPING = '#8d6f58', ROOF = '#8f8a80', GLAZE = '#4a5a60', FRAME = '#38332c', WOOD = '#7a5038', COPPER = '#7d978d', DOOR = '#4b3a2c';
const GARDEN = 3.3; // top of the walled gardens
const F = -.6, V = (p, y) => [p[0], y, p[1]];
const px = (ox, oz, s) => ([x0, z0, x1, z1, h]) => [ox + x0 / s, oz + z0 / s, ox + x1 / s, oz + z1 / s, h]; // traced in map-image pixels

const NORTH = [
  // stepped main wing, north to south
  [608, 350, 672, 395, 12.1], [864, 345, 925, 380, 12.1], [672, 272, 864, 424, 14.1], [548, 392, 1008, 450, 13], [548, 450, 728, 488, 13], [824, 450, 1056, 527, 13], [824, 527, 1000, 558, 13], [900, 527, 1000, 602, 13],
  [496, 488, 728, 566, 13], [470, 552, 680, 580, 13], [400, 580, 648, 626, 13], [400, 626, 616, 664, 13], [376, 655, 424, 712, 12.1], [424, 655, 600, 705, 13], [424, 705, 584, 748, 13], [296, 712, 448, 905, 14.1],
  [448, 748, 532, 858, 13], [448, 858, 592, 905, 13], [376, 905, 424, 940, 12.1], [424, 905, 608, 940, 13], [416, 940, 622, 962, 13], [416, 962, 648, 1012, 13], [416, 1012, 552, 1035, 13], [490, 1035, 552, 1082, 13],
  // lower south wing, by the bell tower and the river
  [528, 1012, 648, 1120, 10.4], [648, 1032, 728, 1120, 10.4], [728, 1052, 744, 1120, 10.4], [560, 1120, 1035, 1175, 10.4], [582, 1175, 1035, 1203, 10.4], [640, 1203, 712, 1246, 9.6], [840, 1036, 928, 1120, 10.4], [928, 985, 1014, 1120, 10.4], [1014, 1055, 1078, 1130, 10.4],
  [705, 1168, 950, 1240, 12.2], [705, 1240, 905, 1320, 12.2], [712, 1320, 848, 1424, 9.3], [848, 1320, 888, 1424, 7.2], [712, 1336, 744, 1392, 13.4], [888, 1250, 1000, 1365, 4.25], [848, 1365, 936, 1446, 4.25], [760, 1424, 880, 1552, 4.25],
  // seminar rooms to the west, common room to the north
  [248, 736, 296, 896, 11.8], [192, 768, 248, 896, 9.3], [232, 872, 296, 900, 15], [64, 738, 192, 860, 4.25], [160, 665, 338, 738, 4.25], [248, 618, 338, 665, 4.25],
  [680, 168, 808, 220, 9.3], [808, 180, 848, 220, 7.1], [704, 220, 848, 272, 11.8], [672, 208, 704, 264, 15], [712, 45, 846, 168, 4.25], [848, 140, 890, 272, 4.25], [848, 205, 950, 345, 4.25],
].map(px(-103, -141, 20));

const SOUTH = [
  [749, 144, 979, 325, 14.2], [757, 38, 848, 144, 11.8], [848, 78, 950, 144, 11.7], [682, 240, 749, 290, 12.1], [979, 230, 1056, 295, 12.1], [950, 68, 1163, 206, 4.3],
  [595, 288, 749, 400, 13], [749, 288, 1152, 356, 13], [595, 325, 815, 490, 13], [538, 400, 815, 490, 13], [815, 356, 940, 424, 13], [940, 356, 1210, 445, 13], [940, 445, 1141, 494, 13], [1045, 494, 1141, 546, 13],
  [518, 490, 760, 508, 13], [422, 508, 718, 540, 13], [422, 540, 692, 605, 13], [450, 605, 668, 660, 13], [385, 605, 450, 672, 12.1], [450, 660, 642, 724, 13], [298, 672, 480, 902, 14.2], [480, 724, 566, 840, 13],
  [480, 838, 652, 872, 13], [395, 902, 460, 976, 12.1], [460, 872, 662, 920, 13], [460, 920, 688, 950, 13], [442, 950, 712, 990, 13], [442, 990, 740, 1030, 13], [442, 1030, 768, 1064, 13], [535, 1052, 835, 1092, 13], [558, 1092, 835, 1125, 13], [558, 1125, 1060, 1170, 13], [590, 1170, 1168, 1196, 13], [625, 1196, 1168, 1275, 13],
  [950, 1045, 1060, 1125, 13], [1056, 990, 1162, 1172, 13], [1162, 1070, 1235, 1172, 13], [787, 1218, 1018, 1402, 14.2], [720, 1245, 787, 1315, 12.1], [1018, 1255, 1080, 1315, 12.1], [806, 1402, 980, 1468, 11.8], [855, 1468, 1018, 1525, 9.3], [826, 1468, 855, 1525, 7.2], [979, 1411, 1018, 1487, 15.2], [610, 1285, 787, 1535, 4.3],
  [240, 692, 298, 892, 11.7], [173, 692, 240, 872, 9.3], [211, 680, 278, 720, 15.2], [42, 630, 173, 822, 4.3], [144, 588, 385, 692, 4.3], [252, 545, 365, 588, 4.3],
  [112, 183, 749, 310, 4.3], [349, 150, 512, 185, 4.3], [112, 310, 485, 384, 4.3], [144, 384, 342, 505, 4.3],
].map(px(-141, -88, 24));

const LOW = [[350, 905, 455, 965, 4.3], [338, 965, 455, 1095, 4.3], [266, 1095, 480, 1280, 4.3], [180, 1280, 485, 1380, 4.3], [205, 1380, 485, 1445, 4.3], [360, 1445, 465, 1590, 4.35]].map(px(-141, -88, 24));

// covered passages through the ground floor [x0, z0, x1, z1]: gaps seen in the scan, routes and doors from ClassFind's photos
const TOP = 3.75, BRICK = '#a5705a', SIGN = '#3f8f8c';
const NORTH_CUTS = [[-86.1, -105.5, -84.2, -95.65], [-69.5, -124.9, -61.5, -122.7], [-70.2, -84.8, -68.1, -78.6], [-70.2, -84.8, -62, -82.6], [-64.4, -85.1, -62, -82.6]];
const SOUTH_CUTS = [[-98.5, -39.2, -96.3, -33.1], [-105.1, -39.2, -96.3, -37], [-105.1, -42.2, -102.9, -37]];

const lerp = (a, b, u, L) => [a[0] + (b[0] - a[0]) * u / L, a[1] + (b[1] - a[1]) * u / L];

// one storey-high column of windows, each on a pale concrete sill, between u0 and u1 along the wall a-b
function stack(K, a, b, L, u0, u1, lo, hi, h0) {
  const p = lerp(a, b, u0, L), q = lerp(a, b, u1, L), o = Kit.out(a, b), m = lerp(a, b, (u0 + u1) / 2, L), step = 2.9;
  for (let y = h0 + .75; y + 1.7 < hi; y += step) {
    if (y < lo + .3) continue;
    K.wall(p, q, y, y + 1.75, FRAME, PLAIN, .03); // dark frame, two panes, then the sill block under it
    for (const [s, e] of u1 - u0 > 1 ? [[.07, .62], [.67, .93]] : [[.1, .9]]) K.wall(lerp(p, q, s, 1), lerp(p, q, e, 1), y + .08, y + 1.67, GLAZE, GLASS, .05);
    K.beam([p[0] + o[0] * .12, y - .22, p[1] + o[2] * .12], [q[0] + o[0] * .12, y - .22, q[1] + o[2] * .12], .36, .42, PALE, BOARD);
  }
}
function slit(K, a, b, L, u, lo, hi) { // tall narrow window, broken at each floor by pale concrete
  const p = lerp(a, b, u - .17, L), q = lerp(a, b, u + .17, L);
  K.wall(p, q, lo, hi, GLAZE, GLASS, .04); for (let y = lo + 2.1; y < hi - .4; y += 2.9) K.wall(p, q, y, y + .6, PALE, PLAIN, .06);
}

// inside of a passage: walls, ceiling and round lights
function lining(K, rects, cuts) {
  const C = blocks(cuts.map(c => [...c, TOP])), within = (x, z) => rects.some(r => x > r[0] && x < r[2] && z > r[1] && z < r[3]);
  for (const { a, b } of C.walls) { const o = Kit.out(a, b); if (within((a[0] + b[0]) / 2 + o[0] * .3, (a[1] + b[1]) / 2 + o[2] * .3)) K.wall(b, a, F, TOP, STONE, RUBBLE); }
  for (const [x0, z0, x1, z1] of C.roofs) {
    K.quad([x0, TOP, z0], [x1, TOP, z0], [x1, TOP, z1], [x0, TOP, z1], [0, -1, 0], PALE); const X = x1 - x0 > z1 - z0, n = Math.max(1, Math.round((X ? x1 - x0 : z1 - z0) / 4));
    for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = X ? x0 + (x1 - x0) * t : (x0 + x1) / 2, z = X ? (z0 + z1) / 2 : z0 + (z1 - z0) * t; K.prism(ringOut([[x - .14, z - .14], [x + .14, z - .14], [x + .14, z + .14], [x - .14, z + .14]]), TOP - .05, TOP, '#fff1cf', '#fff1cf'); K.quad([x - .14, TOP - .05, z - .14], [x + .14, TOP - .05, z - .14], [x + .14, TOP - .05, z + .14], [x - .14, TOP - .05, z + .14], [0, -1, 0], '#fff1cf'); }
  }
}
// a glazed door between a and b (K.wall order: Kit.out points to where you stand)
const door = (K, a, b, y, h = 2.15) => { K.wall(a, b, y - .3, y + h + .1, FRAME, PLAIN, .03); const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.05)); for (let i = 0; i < n; i++) { const p = lerp(a, b, (i + .1) / n, 1), q = lerp(a, b, (i + .9) / n, 1); K.wall(p, q, y + .25, y + h, GLAZE, GLASS, .05); K.wall(p, q, y + .95, y + 1.05, '#9b8a63', PLAIN, .08); } };

function raise(K, rects, ground, { doors = [], cuts = [] } = {}) {
  const B = blocks(rects); lining(K, rects, cuts.length ? cuts : []);
  for (const { a, b, top, bottom, face } of B.walls) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); let lo = bottom || F, vis = Math.max(bottom, ground), tall = top - vis;
    const k = face === 'E' || face === 'W' ? 1 : 0, open = bottom ? [] : cuts.filter(c => a[1 - k] > c[1 - k] - .02 && a[1 - k] < c[3 - k] + .02 && Math.min(Math.max(a[k], b[k]), c[k + 2]) - Math.max(Math.min(a[k], b[k]), c[k]) > .5);
    if (open.length) { // leave the mouth of the passage open; windows start on the floor above
      const at = v => Math.min(1, Math.max(0, (v - a[k]) / (b[k] - a[k]))); let u = 0;
      for (const c of open.sort((p, q) => at(p[k]) - at(q[k]))) { const [s, e] = [at(c[k]), at(c[k + 2])].sort((p, q) => p - q); if (s - u > .01) K.wall(lerp(a, b, u, 1), lerp(a, b, s, 1), F, TOP, STONE, RUBBLE); u = e; }
      if (1 - u > .01) K.wall(lerp(a, b, u, 1), b, F, TOP, STONE, RUBBLE); lo = vis = TOP; tall = top - vis;
    }
    K.wall(a, b, lo, top, STONE, RUBBLE); K.wall(a, b, top - .16, top + .02, COPING, PLAIN, .05);
    if (doors.some(([x, z]) => Math.abs(x - (a[0] + b[0]) / 2) < 1 && Math.abs(z - (a[1] + b[1]) / 2) < 3)) { // recessed entrance under a tall stair window
      const m = L / 2, P = u => lerp(a, b, m + u, L); K.glazing(P(-1.4), P(1.4), ground + .2, ground + 2.7, { glass: DOOR, frame: FRAME, bay: 1.4, push: .05 }); for (const u of [-.55, .55]) slit(K, a, b, L, m + u, ground + 3.3, top - .7); continue;
    }
    if (top > 14.6) continue; // chimneys and lift tops stay solid
    if (top < 5) { if (face !== 'W' && L > 4 && tall > 2.4) for (let u = 2; u < L - 1; u += 4.2) stack(K, a, b, L, u - .8, u + .8, lo, vis + 2.9, vis); continue; }
    if (tall < 3.6 || L < .55) continue;
    if (top > 13.5 || top === 12.2) { if (L > 5) { slit(K, a, b, L, L * .5, vis + .9, top - .9); if (L > 8.5) stack(K, a, b, L, L - 1.7, L - .3, lo, top, ground); } continue; } // plain tower faces
    if (L < 2.3 && L > .85 && (face === 'N' || face === 'S')) continue; // each step: one glazed face, one solid
    if (L < 2.3) stack(K, a, b, L, L < 1 ? .05 : .15, L - (L < 1 ? .05 : .15), lo, top, ground);
    else if (face === 'N' || face === 'S' || L > 4.6) for (let u = .3; u + 1.5 < L; u += 3.4) stack(K, a, b, L, u, u + 1.45, lo, top, ground);
    else slit(K, a, b, L, L * .5, vis + 1.2, top - .9);
  }
  for (const [x0, z0, x1, z1, h] of B.roofs) K.quad([x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1], [0, 1, 0], ROOF);
  return cuts.length ? blocks(rects, cuts).rings : B.rings;
}
function finish(K, building, rings, material, extra = []) { // replace the map outline with the traced one, so walls stop you where you see them
  building.rings = rings; building.base = 1.2; const m = K.mesh(material); m.userData.solids = [{ rings, base: 1.2, top: building.top, id: building.id }, ...extra]; return m;
}

export function buildChamplainNorth({ building, material }) {
  const K = new Kit(); building.top = 13; const rings = raise(K, NORTH, 1.4, { doors: [[-76.4, -100.8]], cuts: NORTH_CUTS }), solids = [];
  door(K, [-86.1, -100.2], [-86.1, -99], 1.3); door(K, [-84.2, -100.4], [-84.2, -101.6], 1.3); door(K, [-61.5, -122.85], [-61.5, -124.75], 1.4); door(K, [-68.6, -84.8], [-69.7, -84.8], 1.4); // I and J; K and L; G
  for (const [a, b, y] of [[[-84.85, -95.75], [-85.45, -95.75], 4], [[-69.4, -123.5], [-69.4, -124.1], 4]]) K.wall(a, b, y, y + .45, SIGN, PLAIN, .05); // small teal signs over the passages
  for (const [x0, x1] of [[-70.25, -70.05], [-68.25, -68.05]]) K.prism([[x0, -78.75], [x1, -78.75], [x1, -78.55], [x0, -78.55]], .6, TOP, '#6f9d8c'); // green frame of the south opening
  // the walled court: its north wall with the gap, the wall beside the K and L passage, the timber-edged bed
  const low = (top, [x0, z0, x1, z1], c = STONE, t = PALE, k = RUBBLE) => { const q = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; K.prism(q, .3, top, c, t, k); solids.push({ rings: [ringOut(q)], base: 1.2, top }); };
  low(3.9, [-90, -122.7, -80.2, -122.35]); low(4.2, [-78, -125.3, -69.4, -124.95]); low(1.95, [-83.6, -112.6, -80.2, -108.6], WOOD, '#6d5a3c', BOARD); low(1.95, [-75.6, -122.9, -69.5, -121.4], WOOD, '#6d5a3c', BOARD);
  return finish(K, building, rings, material, solids);
}
export function buildChamplainLow({ building, material }) { const K = new Kit(); building.top = 4.3; return finish(K, building, raise(K, LOW, 1.3), material); }

export function buildChamplainSouth({ building, material }) {
  const K = new Kit(), solids = []; building.top = 13; building.clear = [-90, -80.5, -83, -24, 6]; const rings = raise(K, SOUTH, 1.2, { doors: [[-117.4, -55.4]], cuts: SOUTH_CUTS });
  door(K, [-98.5, -36.6], [-98.5, -35.4], 1.4); door(K, [-101.4, -37], [-100.2, -37], 1.4); // A and B
  K.wall([-96.9, -33.17], [-97.9, -33.17], 4, 4.4, SIGN, PLAIN, .05);
  // the pergola: concrete piers and a low wall carrying a wide timber roof, with a gap where the paths cross
  for (const [x, z0, z1] of [[-87.4, -79, -60.4], [-86.9, -54.6, -34]]) {
    const n = Math.round((z1 - z0) / 3.3);
    K.prism([[x - .15, z0], [x + .15, z0], [x + .15, z1], [x - .15, z1]], .4, 2.15, STONE, PALE, RUBBLE); K.beam([x + .45, 1.62, z0 + .5], [x + .45, 1.62, z1 - .5], .5, .1, WOOD); // bench
    for (let i = 0; i <= n; i++) { const z = z0 + (z1 - z0) * i / n; K.prism([[x - .5, z - .2], [x + .5, z - .2], [x + .5, z + .2], [x - .5, z + .2]], .4, 3.6, STONE, PALE, RUBBLE); K.beam([-89.4, 3.72, z], [-83.4, 3.72, z], .16, .26, WOOD); for (const [e, y] of [[-85, 3.62], [-88.9, 3.62]]) K.beam([x + (e > x ? .4 : -.4), 2.7, z], [e, y, z], .12, .14, WOOD); }
    solids.push({ rings: [[[x - .5, z0 - .2], [x - .5, z1 + .2], [x + .5, z1 + .2], [x + .5, z0 - .2]]], base: 1.2, top: 3.6 });
  }
  for (let i = 0; i < 9; i++) { const x = -89.2 + i * .7; K.beam([x, 3.94, -80], [x, 3.94, -29.5], .14, .16, WOOD); }
  for (const x of [-88.6, -86.4, -84.2]) K.beam([x, 4.2, -66], [x, 4.2, -50], .2, .24, WOOD); // the raised part over the crossing
  for (let i = 0; i <= 6; i++) K.beam([-89.3, 4.36, -65.5 + i * 2.5], [-83.5, 4.36, -65.5 + i * 2.5], .14, .12, WOOD);
  for (const z of [-59.9, -55.1]) K.beam([-84.2, .4, z], [-84.2, 3.7, z], .35, .35, STONE, RUBBLE);
  // low rubble walls beside the walks: the walled gardens, the planted bed by the Bell Tower, the wall between the south walk and the pergola, the river wall. Tops from the scan
  const low = (top, w, ...pts) => { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L * w / 2, (b[1] - a[1]) / L * w / 2], q = [[a[0] - t[0] + t[1], a[1] - t[1] - t[0]], [b[0] + t[0] + t[1], b[1] + t[1] - t[0]], [b[0] + t[0] - t[1], b[1] + t[1] + t[0]], [a[0] - t[0] - t[1], a[1] - t[1] + t[0]]], ring = ringOut(q); K.prism(ring, .2, top, STONE, PALE, RUBBLE); solids.push({ rings: [ring], base: 1.2, top }); } };
  low(GARDEN, .35, [-130, -81.2], [-130, -87.7], [-112.4, -87.7], [-112.4, -81.4]); low(GARDEN, .35, [-136.8, -79], [-141.5, -78.6], [-141.5, -66.2], [-132.6, -66.2]);
  low(2.4, .35, [-109, -88.4], [-100.2, -88.4], [-96.2, -87]); low(2.7, .35, [-95.1, -29.9], [-87.2, -29.9]); low(2.7, .35, [-101.4, -18.4], [-101.4, -9.9]); low(2.05, .3, [-110.4, -107.2], [-110.4, -99.8], [-101.9, -99.8], [-101.9, -107.2]);
  low(2, .3, [-99.5, -97], [-98.5, -94.5], [-96.4, -93.8], [-93.8, -93], [-91.6, -91.8], [-89.8, -90.8], [-89.2, -88.6], [-88.9, -86.2], [-86.4, -86.2]); low(2.9, .3, [-86.2, -95.6], [-86.2, -86]); low(2.5, .35, [-50.6, -33], [-50.6, -22]);
  for (const [z0, z1] of [[-58.4, -57], [-53.8, -52.4]]) { const q = [[-116.7, z0], [-113.4, z0], [-113.4, z1], [-116.7, z1]]; K.prism(q, .5, 2.45, '#8f8b83', '#6f7a45', RUBBLE); solids.push({ rings: [ringOut(q)], base: 1.2, top: 2.45 }); } // raised beds beside the quad's west door
  K.prism([[-89.8, -21.7], [-86.6, -21.7], [-86.6, -14.4], [-89.8, -14.4]], .5, 6.3, STONE, '#7f8f45', RUBBLE); solids.push({ rings: [[[-89.8, -21.7], [-89.8, -14.4], [-86.6, -14.4], [-86.6, -21.7]]], base: 1.2, top: 6.3 }); // planter beside the broad stair
  for (const [x0, x1, w] of [[-88.1, -86.7, .1], [-85.4, -84.4, .06], [-82.2, -82.2, .06]]) { // handrails, and the stair's west edge wall
    if (w === .1) { K.beam([x0 - .1, 2, -27.4], [x1 - .1, 5.7, -21.4], .3, 1.6, STONE, RUBBLE); solids.push({ rings: [ringOut([[x0 - .3, -27.4], [x0 + .05, -27.4], [x1 + .05, -21.4], [x1 - .3, -21.4]])], base: 1.2, top: 5.7 }); }
    K.beam([x0 + .2, 2.35, -27.4], [x1 + .2, 6.05, -20.3], .06, .06, '#2e3335'); for (const [t, y] of [[0, 1.35], [.5, 3.2], [1, 5.05]]) { const x = x0 + .2 + (x1 - x0) * t, z = -27.4 + 7.1 * t; K.beam([x, y, z], [x, y + 1, z], .05, .05, '#2e3335'); }
  }
  for (const [x, z] of [[-142, -91.4], [-141.9, -89.3], [-149.4, -87.5], [-147.6, -85.6]]) { K.prism([[x - .1, z - .1], [x + .1, z - .1], [x + .1, z + .1], [x - .1, z + .1]], .9, 2.2, '#4a4038'); solids.push({ rings: [ringOut([[x - .1, z - .1], [x + .1, z - .1], [x + .1, z + .1], [x - .1, z + .1]])], base: 1.1, top: 2.2 }); } // bollards on the raised crossing
  // the traffic island on West Bank Drive (outline: aerial view, kerb height: scan), with a low sign simplified to a blank panel
  const pill = Array.from({ length: 16 }, (_, i) => { const a = -2.8 + i * Math.PI / 7.5 * .9375, [cx, cz] = Math.sin(a - .33) < 0 ? [-151.8, -77.8] : [-150.9, -75.2]; return [cx + Math.cos(a) * 1.2, cz + Math.sin(a) * 1.2]; });
  K.prism(ringOut(pill), 1, 1.73, '#c9c5ba', '#d8d3c6', PLAIN);
  for (const x of [-151.65, -150.75]) K.beam([x, 1.7, -76.75], [x, 2.75, -76.75], .08, .08, '#4a4038'); K.prism([[-151.75, -76.8], [-150.65, -76.8], [-150.65, -76.7], [-151.75, -76.7]], 2.1, 2.72, '#e9e6dc');
  solids.push({ rings: [ringOut([[-151.75, -76.85], [-150.65, -76.85], [-150.65, -76.65], [-151.75, -76.65]])], base: 1.6, top: 2.72 });
  return finish(K, building, rings, material, solids);
}

export function buildBellTower({ building, material }) {
  const K = new Kit(), S = ([x0, z0, x1, z1, h], y0 = F, c = STONE) => K.prism([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, h, c, PALE, c === STONE ? RUBBLE : BOARD);
  // two clusters of upright slabs of different heights, joined by thin ledges: heights from the scan, ledges from photos
  const west = [[-90.95, -84.5, -90.15, -82, 25.7], [-92.8, -82.95, -90.95, -82.25, 20.2], [-91.2, -81.5, -89, -80.55, 22.9], [-89.4, -80.55, -88.75, -79.1, 18.7]], east = [[-88.75, -85.4, -87.9, -83, 21.7], [-87.9, -83.9, -86.2, -83.1, 17.2]];
  for (const r of [...west, ...east]) S(r);
  S([-90.15, -84, -87.5, -80.4, 15.85], 15.3, PALE); for (const y of [6.9, 7.8, 8.7]) S([-90.3, -84.2, -87.6, -81, y], y - .4, PALE);
  const rings = [...west, ...east].map(([x0, z0, x1, z1]) => [[x0, z0], [x0, z1], [x1, z1], [x1, z0]]);
  building.top = 25; building.base = 1.3; building.clear = [-94, -86.5, -85, -78, 99]; building.rings = rings; const m = K.mesh(material); m.userData.solids = rings.map(r => ({ rings: [r], base: 1.3, top: 20 })); return m;
}

export function buildGreatHall({ building, material }) {
  const K = new Kit(), R = px(-92, -44, 20), W = -81.6, E = -63.2, Z0 = -18.9, B = 3.64, z1 = Z0 + 5 * B, up = [0, 1, 0];
  const plain = [[232, 428, 536, 505, 11.2], [280, 880, 552, 1165, 11.2], [552, 905, 575, 1140, 5.3], [215, 1165, 645, 1360, 14], [455, 1120, 545, 1165, 14], [645, 1205, 688, 1345, 11.4], [624, 1160, 656, 1256, 16], [186, 1165, 215, 1290, 10.4], [190, 1290, 215, 1360, 13.7], [215, 1130, 280, 1165, 11.3],
    [360, 120, 448, 215, 8.7], [335, 215, 480, 250, 8.7], [288, 248, 480, 325, 8.7], [255, 325, 488, 428, 8.65], [200, 312, 255, 360, 9.7], [200, 360, 255, 428, 6.4], [440, 40, 624, 120, 5.2], [448, 120, 624, 375, 5.2], [600, 145, 624, 230, 8.8]].map(R);
  const hall = [W, Z0 - .6, E, z1 + .6, 10.4], G = blocks([...plain, hall]);
  const inHall = (a, b) => Math.abs(a[0] - b[0]) < .01 && (Math.abs(a[0] - W) < .1 || Math.abs(a[0] - E) < .1) && Math.min(a[1], b[1]) > Z0 - 1 && Math.max(a[1], b[1]) < z1 + 1;
  for (const { a, b, top, bottom, face } of G.walls) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, grd = face === 'E' ? 1.9 : z > 14 ? 8 : 5.1, vis = Math.max(bottom, grd), P = u => lerp(a, b, u, L);
    K.wall(a, b, bottom || F, top, STONE, RUBBLE); if (inHall(a, b)) continue;
    K.wall(a, b, top - .3, top + .02, PALE, PLAIN, .06);
    if (top > 15) continue;
    if (z > 14 && top > 11 && face === 'E' && L > 4) for (const y of [2.6, 5.4, 8.6, 11.3]) { if (y + 1.8 > top || y < bottom) continue; K.glazing(P(.4), P(L - .4), y, y + 1.8, { glass: GLAZE, frame: FRAME, bay: 1.5, push: .05 }); K.wall(P(.2), P(L - .2), y + 1.8, y + 2.3, PALE, BOARD, .25); } // dark glass between pale floor bands, on the river
    else if (face === 'S' && z > 20 && L > 6) { K.glazing(P(2), P(L - 5), 8.1, 10.9, { glass: GLAZE, frame: FRAME, bay: 1.4, push: .05 }); K.panel(a, b, [[1.6, 10.95], [L - 4.6, 10.95], [L - 4.6, 11.4], [1.6, 11.4]], PALE, BOARD, 1.2, 1.15); }
    else if (z < -20 && L > 3.2 && top - vis > 2.6) { const y = Math.max(vis + .3, top - 3); K.glazing(P(.5), P(L - .5), y, top - .55, { glass: GLAZE, frame: FRAME, bay: 1.3, push: .05 }); }
    else if (face === 'W' && z > 0 && L > 6) for (let u = 1.5; u < L - 1; u += 3) slit(K, a, b, L, u, vis + 1, top - .8);
  }
  for (const [x0, z0, x1, z2, h] of G.roofs) if (h !== 10.4) K.quad([x0, h, z0], [x1, h, z0], [x1, h, z2], [x0, h, z2], up, ROOF);
  K.prism([[-79.6, -33.6], [-74.8, -33.6], [-74.8, -30.8], [-79.6, -30.8]], 4.05, 4.4, PALE, ROOF, BOARD); // entrance canopy, with the double doors at the top of four steps
  door(K, [-77.5, -31.6], [-75.4, -31.6], 1.95, 2.05); for (let i = 3; i >= 0; i--) K.prism([[-77.6, -32.6 - .35 * i], [-75.3, -32.6 - .35 * i], [-75.3, -31.6], [-77.6, -31.6]], .6, 1.95 - .16 * i, PALE);
  // the hall: buttresses and paired slit windows on both long sides
  const solids = [];
  for (const [x, s, grd] of [[E, 1, 1.8], [W, -1, 5]]) {
    const wall = (z0, z2, y0, y1, c, k, p) => (s > 0 ? K.wall([x, z0], [x, z2], y0, y1, c, k, p) : K.wall([x, z2], [x, z0], y0, y1, c, k, p));
    for (let i = 0; i <= 5; i++) {
      const c = Z0 + i * B;
      if (s > 0) { // sloped foot leaning out toward the river
        const o = x + 2.5, t = .75, y = [6.1, 4.2]; for (const q of [-t, t]) K.quad([x, F, c + q], [o, F, c + q], [o, y[1], c + q], [x, y[0], c + q], [0, 0, q], STONE, RUBBLE);
        K.wall([o, c - t], [o, c + t], F, y[1], STONE, RUBBLE); K.quad([x, y[0], c - t], [o, y[1], c - t], [o, y[1], c + t], [x, y[0], c + t], up, PALE, BOARD);
        solids.push({ rings: [[[x - .1, c - t], [x - .1, c + t], [o, c + t], [o, c - t]]], base: 1.8, top: 6 });
      }
      if (i < 5) { // each bay: rubble panels with two dark slits, a small lamp box and a pale eave beam
        for (const f of [.24, .76]) { const m = c + B * f; wall(m - .2, m + .2, grd + (s > 0 ? 3.4 : 1.6), 10.2, GLAZE, GLASS, .05); }
        K.prism([[x + s * .02, c + B / 2 - .2], [x + s * .3, c + B / 2 - .2], [x + s * .3, c + B / 2 + .2], [x + s * .02, c + B / 2 + .2]], 8.6, 9.2, PALE);
      }
      K.prism([[x + s * .02, c - .28], [x + s * .5, c - .28], [x + s * .5, c + .28], [x + s * .02, c + .28]], grd + (s > 0 ? 3 : 0), 10.3, STONE, STONE, RUBBLE);
    }
  }
  // folded copper roof, one fold per bay, with a pair of tilted roof lights on the ridge
  const xm = (W + E) / 2, eave = 1.2, wx = W - eave * .5, ex = E + eave, ridge = 12.95;
  for (let i = 0; i < 5; i++) {
    const a = Z0 + i * B, b = a + B, m = (a + b) / 2;
    for (const [x, s] of [[wx, -1], [ex, 1]]) {
      const lo = 10.55, hi = 11.15, n = [s * .3, 1, 0];
      K.tri([x, lo, a], [x, hi, m], [xm, ridge, a], n, COPPER, PLAIN); K.tri([x, hi, m], [xm, ridge, m], [xm, ridge, a], n, COPPER, PLAIN); K.tri([x, hi, m], [x, lo, b], [xm, ridge, b], n, COPPER, PLAIN); K.tri([x, hi, m], [xm, ridge, b], [xm, ridge, m], n, COPPER, PLAIN);
      for (const [p, q, y0, y1] of [[a, m, lo, hi], [m, b, hi, lo]]) K.quad([x, y0 - .75, p], [x, y1 - .75, q], [x, y1, q], [x, y0, p], [s, 0, 0], PALE, BOARD); // pale eave beam
      K.quad([x, 9.85, a], [x, 9.85, b], [s > 0 ? E : W, 10.2, b], [s > 0 ? E : W, 10.2, a], [0, -1, 0], PALE);
      K.beam([x, lo + .06, a], [xm, ridge + .04, a], .16, .12, PALE);
      // roof light: vertical pale end to the south, glass sloping down to the north
      const x0 = xm + s * .15, x1 = xm + s * 2.7, h0 = 13.5, h1 = 14.35, zs = m + .75, zn = m - .95, yb = x => ridge - Math.abs(x - xm) * .19 - .1;
      K.quad([x0, yb(x0), zs], [x1, yb(x1), zs], [x1, h1, zs], [x0, h0, zs], [0, 0, 1], PALE, BOARD); K.quad([x0, yb(x0), zn], [x1, yb(x1), zn], [x1, h1, zs], [x0, h0, zs], [0, 1, -1], '#8fa9b3', GLASS);
      K.tri([x1, yb(x1), zn], [x1, yb(x1), zs], [x1, h1, zs], [s, 0, 0], PALE, BOARD); K.tri([x0, yb(x0), zn], [x0, yb(x0), zs], [x0, h0, zs], [-s, 0, 0], PALE, BOARD);
    }
  }
  for (const [z, n] of [[Z0, -1], [z1, 1]]) K.quad([wx, 9.8, z], [ex, 9.8, z], [ex, 10.55, z], [wx, 10.55, z], [0, 0, n], PALE, BOARD), K.tri([wx, 10.55, z], [ex, 10.55, z], [xm, ridge, z], [0, 0, n], STONE, RUBBLE);
  for (const z of [Z0 - .6, z1]) K.quad([W, 10.4, z], [E, 10.4, z], [E, 10.4, z + .6], [W, 10.4, z + .6], up, ROOF);
  building.top = 11; return finish(K, building, G.rings, material, solids);
}

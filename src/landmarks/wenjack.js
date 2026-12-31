// Wenjack Theatre, Trent's largest lecture hall: a fan-shaped hall with a taller stage side, joined by a glass link to
// a foyer under a folded grey roof with a triangular skylight. Outline: OpenStreetMap; roof heights and folds: LiDAR
// and the aerial view. The foyer, its vent tower and the board-marked concrete follow a 1969 photo (it was built with
// the Chemistry Building); the courtyard side with the doors follows ClassFind's photos.
import { Kit, RIB, BOARD, RUBBLE, PLAIN, GLASS, PLANK as BOARDS, ringOut } from './kit.js';

const WALL = '#c7bba6', CAP = '#e3dccd', STONE = '#b9ab94', ROOF = '#96958f', METAL = '#74797d', GLAZE = '#55625f', FRAME = '#3a3833', TIMBER = '#5e4636', CAP2 = '#4d5256';

export function buildWenjack({ building, heightAt, material }) {
  const K = new Kit(), F = Math.min(...building.rings[0].map(p => heightAt(...p))) - .6, glass = { glass: GLAZE, frame: FRAME, bay: 1.4 };
  const block = (r, top, kind, col = WALL) => { K.prism(r, F, top, col, ROOF, kind); K.ledge([...r, r[0]], -.35, .07, top, top + .35, CAP); };
  // the hall: seating fan (north), stage side (south, a little taller), service strip (east)
  const fan = [[161.5, -50.4], [185.8, -57.7], [194.6, -51.7], [196.6, -41.4], [187.3, -36.4], [161.6, -43]], stage = [[161.6, -43], [187.3, -36.4], [187.3, -24.6], [159.4, -28.8], [159.9, -35.6]];
  block(fan, 12.3, RIB); block(stage, 13.2, RIB);
  block([[194.6, -51.7], [201.2, -52], [203.5, -25.8], [187.3, -24.6], [187.3, -36.4], [196.6, -41.4]], 10.7, BOARD, STONE);
  for (const [x, z] of [[168, -40.2], [172.8, -38.9], [177.5, -37.6]]) K.prism([[x - 1.2, z - .9], [x + 1.2, z - .3], [x + .9, z + .9], [x - 1.5, z + .3]], 13.2, 13.75, CAP, '#8fa9b3');
  K.prism([[163.3, -46], [166.4, -45.2], [165.8, -42.8], [162.7, -43.6]], 12.3, 14.2, STONE, ROOF);
  // deep upright piers along the long south wall
  const a = stage[2], b = stage[3], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], o = Kit.out(a, b), piers = [];
  for (let i = 0; i <= 5; i++) { const u = .4 + (L - .8) * i / 5, q = [a[0] + t[0] * u, a[1] + t[1] * u]; piers.push([[q[0] - t[0] * .4, q[1] - t[1] * .4], [q[0] + t[0] * .4, q[1] + t[1] * .4], [q[0] + t[0] * .4 + o[0] * .7, q[1] + t[1] * .4 + o[2] * .7], [q[0] - t[0] * .4 + o[0] * .7, q[1] - t[1] * .4 + o[2] * .7]]); K.prism(piers.at(-1), F, 12.6, STONE, CAP, BOARD); }

  // foyer: a low folded roof sweeping from the terrace eaves up to the hall, dark glass set back beneath it (photo, 1969)
  const V = (p, y) => [p[0], y, p[1]], low = 8.1, up = [0, 1, 0], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const NW = [137.1, 10.4, -48], NE = [149.8, 11.45, -51.4], M = [150.8, 11.8, -47], E = [153.9, 15.8, -38.3], C = [148.8, 13.9, -41.4], S = [149.9, 14.1, -36.6], SW = [141.9, 10.5, -34.7];
  const top = (a, b, c, col = METAL, kind = PLAIN) => { K.tri(a, b, c, up, col, kind); K.tri(...[a, b, c].map(q => [q[0], q[1] - .32, q[2]]), [0, -1, 0], TIMBER); };
  top(NW, NE, M); top(NW, M, C); top(M, E, C); top(NW, C, S); top(NW, S, SW); top(C, E, S);
  for (const [a, b] of [[SW, NW], [NW, NE], [NE, M], [M, E]]) { K.beam([a[0], a[1] - .14, a[2]], [b[0], b[1] - .14, b[2]], .16, .36, CAP2); const n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / .9), o = Kit.out([b[0], b[2]], [a[0], a[2]]); for (let i = 1; i < n; i++) { const q = mix(a, b, i / n); K.beam([q[0], q[1] - .42, q[2]], [q[0] - o[0] * -1.1, q[1] - .36, q[2] - o[2] * -1.1], .12, .2, TIMBER); } }
  const lift = .08, sk = [mix(C, E, .1), mix(C, E, .95), mix(C, M, .55)].map(q => [q[0], q[1] + lift, q[2]]); K.tri(...sk, up, '#7f8a90', GLASS); for (let i = 0; i <= 5; i++) K.beam(mix(sk[0], sk[1], i / 5), mix(sk[2], sk[1], i / 5), .1, .1, CAP); // roof light
  const g = [[143.2, -35.5], [138.4, -47.2], [149.2, -49.9], [152.9, -38.9]], h = [[10.6, 10.55], [10.55, 11], [11, 15.1]];
  g.slice(0, 3).forEach((q, i) => { const r = g[i + 1], [a1, b1] = h[i], t = Math.min(a1, b1), f = Kit.out(q, r);
    const m = i === 1 ? mix(q, r, .68) : i === 2 ? q : r; // board-marked concrete round the pointed corner (ClassFind), glass elsewhere
    K.wall(q, r, F, low + .15, STONE, BOARDS); if (i < 2) { K.wall(q, m, low + .1, t, GLAZE, GLASS); K.glazing(q, m, low + .1, t, { ...glass, bay: 1.9, bars: [low + .7] }); } if (i) K.wall(m, r, low + .1, t, STONE, BOARDS, .06);
    K.tri(V(q, t), V(r, t), V(b1 > a1 ? r : q, Math.max(a1, b1)), f, i === 2 ? STONE : GLAZE, i === 2 ? BOARDS : GLASS); });
  // the vent tower: a louvred mouth facing the river, its top falling toward the hall
  const ta = [148.2, -34.7], tb = [142.5, -32.9], tl = Math.hypot(ta[0] - tb[0], ta[1] - tb[1]), prof = [[0, F], [0, 13.9], [tl - 1.6, 16.6], [tl, 16.9], [tl, F]], bk = p => [p[0] - .8, p[1] - 2.2];
  K.panel(ta, tb, prof, STONE, BOARDS, 2.35, 0); K.panel(bk(tb), bk(ta), prof.map(([u, y]) => [tl - u, y]).reverse(), STONE, BOARDS, .01, 0);
  const l0 = tb, l1 = bk(tb), w = t => l0.map((v, i) => v + (l1[i] - v) * t); K.wall(w(.12), w(.88), 12.9, 16.6, FRAME, PLAIN, .03); for (let y = 13.1; y < 16.5; y += .3) K.wall(w(.14), w(.86), y, y + .1, '#5a5850', PLAIN, .06);
  // south wing of the foyer: solid, pointed toward the lawn, doors opening west to the plaza
  const wing = [[142.6, -33], [153.6, -38.2], [155, -34], [155.4, -33], [146.4, -14.9], [144.7, -14.3], [143.9, -14.9], [143.3, -18], [142.5, -18.2], [140.7, -23.4], [142.9, -24.7], [141.5, -29.4], [145.2, -30.9], [144.6, -33.6]];
  block(wing, 12.1, BOARDS, STONE);
  K.glazing([140.9, -23.6], [142.3, -18.9], low - .2, 11, { ...glass, bay: 1.2, push: .06, bars: [10.4] });
  K.glazing([145.1, -31.2], [144.7, -33.2], low - .2, 10.6, { ...glass, bay: 1, push: .06 });
  // the glass link between foyer and hall
  const link = [[153.6, -38.2], [161.7, -40.4], [159.9, -35.6], [155, -34]];
  K.wall(link[2], link[3], F, 8.1, STONE, RUBBLE); K.glazing(link[2], link[3], 8, 12.6, glass);
  K.prism([[153.3, -38.8], [161.8, -41], [160.1, -35], [154.9, -33.4]], 12.6, 13, CAP, ROOF);
  // the way in from the science courtyard (ClassFind's photos, 2025 scan): a ribbed wall, then glass doors in the corner by the
  // hall, a concrete landing, a planter with a young tree, and the raised terrace with its parapet
  const solids = [], solid = (r, top) => solids.push({ rings: [ringOut(r)], base: 5, top }), y = 6.28, d0 = [158.8, -39.61], d1 = [160.98, -40.2];
  K.wall(link[0], d0, F, 12.7, WALL, RIB); K.wall(d0, d1, F, 12.7, STONE); K.glazing(d0, d1, y, 8.75, { glass: '#333a3d', frame: '#26282a', bay: 1.1, bars: [7.3], push: .04, w: .12 }); K.glazing(d0, d1, 9.35, 12.3, { glass: GLAZE, frame: '#26282a', bay: 1.1, bars: [10.8], push: .04 });
  for (const t of [.42, .58]) { const p = mix(d0, d1, t); K.beam([p[0] - .04, 7.05, p[1] - .16], [p[0] - .04, 7.6, p[1] - .16], .05, .05, '#c9cdca'); }
  const bed = [[150.9, -46.4], [153.3, -47], [155.6, -42.1], [158.4, -41.3], [158.6, -39.7], [153.6, -38.4], [152.6, -39.6]]; K.prism(bed, F, 7.05, STONE, '#6f6350'); K.ledge([...bed, bed[0]], -.25, .04, 7.05, 7.17, CAP); solid(bed, 7.17);
  for (const [x, z, s, c] of [[152.1, -45.4, .7, '#7d8f48'], [153.3, -44.2, .9, '#8f9a4a'], [153.2, -42.4, 1, '#6f8840'], [154.6, -40.7, .8, '#a98f45'], [156.9, -40.4, .6, '#7d8f48']]) K.beam([x - s * .6, 7.05 + s * .4, z], [x + s * .6, 7.05 + s * .45, z + .2], s, s * .8, c, PLAIN, s * .7, s * .55);
  K.beam([154.3, 7, -43.5], [154.45, 9.1, -43.5], .09, .09, TIMBER); for (const [dx, h, dz, s] of [[0, 9.2, 0, .9], [.45, 9.7, .2, .7], [-.4, 9.6, -.25, .75], [.05, 10.2, 0, .6]]) K.beam([154.45 + dx, h - s * .45, -43.5 + dz], [154.45 + dx, h + s * .5, -43.5 + dz], s * 1.1, s * 1.1, '#c79a3c', PLAIN, s * .5, s * .5);
  const terrace = [[123.8, -49.9], [132.3, -51.7], [132.6, -51], [138.1, -47.6], [141.5, -47], [146, -36], [144, -33.2], [140.5, -32.2], [134.5, -30], [130, -29.6], [130, -37.3], [123.8, -38.3]]; K.cap(terrace, 8.1, '#d2c7b0'); solid(terrace, 7.6);
  solid([link[0], d0, d1, [161.6, -43], [163, -43], [163, -36], link[3]], 12.6); for (const p of piers) solid(p, 12.6);
  for (const [p, q, h, g] of [[[123.6, -49.85], [128.4, -51.2], 8.75, 8.7], [[128.4, -51.2], [135.6, -52.45], 8.7, 8.6], [[123.85, -38.4], [123.85, -50], 8.65, 8.75], [[130, -37.45], [123.8, -38.45], 8.6, 8.6], [[134.6, -29.8], [130, -29.4], 8.6, 8.6], [[141, -32.2], [134.6, -29.8], 8.6, 8.6]]) {
    const n = Kit.out(p, q), P = (r, d) => [r[0] + n[0] * d, r[1] + n[2] * d], a2 = P(p, -.35), b2 = P(q, -.35); K.quad(V(p, F), V(q, F), V(q, g), V(p, h), n, STONE, BOARDS); K.quad(V(a2, F), V(b2, F), V(b2, g), V(a2, h), n.map(v => -v), STONE, BOARDS); K.quad(V(p, h), V(q, g), V(b2, g), V(a2, h), up, CAP);
    for (const [r, r2, k, w] of [[p, a2, h, -1], [q, b2, g, 1]]) K.quad(V(r, F), V(r2, F), V(r2, k), V(r, k), [(q[0] - p[0]) * w, 0, (q[1] - p[1]) * w], STONE); solid([p, q, b2, a2], Math.max(h, g)); }
  for (const [p, q] of [[[135.2, 7.45, -52.75], [136.2, 7.35, -53.1]], [[137.5, 7.35, -57.6], [139.4, 6.6, -57.6]]]) { K.beam(p, q, .06, .06, '#2f3a36'); for (const r of [p, q]) K.beam([r[0], r[1] - .95, r[2]], r, .06, .06, '#2f3a36'); } // handrails
  { // Otonabee's north entrance: a dark glass front under a flat brown canopy, at the head of a concrete ramp (Street View)
    const a = [194.75, -51.71], b = [201.1, -51.99]; K.glazing(a, b, 6.16, 9.3, { glass: '#3d484b', frame: '#4a3b30', bay: 1.05, bars: [8.45], push: .08, w: .13 }); K.prism([[194.3, -53], [201.6, -53.3], [201.6, -51.9], [194.3, -51.6]], 9.3, 10.75, '#4b3d36', ROOF, RIB); K.cap([[194.3, -53], [201.6, -53.3], [201.6, -51.9], [194.3, -51.6]], 9.3, '#6b5140', PLAIN, -1);
    for (const x of [196.72, 196.98, 198.82, 199.08]) K.beam([x, 6.95, -51.98], [x, 7.6, -51.98], .05, .05, '#c9cdca');
    // the plaza's board-marked concrete vent, its top falling south and its north face leaning (Street View; heights from the scan)
    const S = K.quad.bind(K), P = [[188.5, -59.5], [191, -61.1], [196.5, -62.5], [196.9, -59], [195.8, -56.3], [191.9, -56.2]], h = p => 7.86 + (p[1] + 60) * -.2; const r = ringOut(P); r.forEach((p, i) => { const q = r[(i + 1) % r.length]; S(V(p, 5.4), V(q, 5.4), V(q, h(q)), V(p, h(p)), Kit.out(p, q), STONE, BOARDS); });
    for (let i = 1; i + 1 < r.length; i++) K.tri(V(r[0], h(r[0])), V(r[i], h(r[i])), V(r[i + 1], h(r[i + 1])), up, '#8e8b82'); solids.push({ rings: [r], base: 5, top: 8 });
    const N0 = [190.8, -62.9], N1 = [195.6, -64.4], T0 = [191.2, -61.4], T1 = [195.9, -62.7], B0 = [191.3, -61], B1 = [196, -62.2]; S(V(N0, 5.4), V(N1, 5.4), V(T1, 8.75), V(T0, 8.75), [-.2, .6, -1], STONE, BOARDS); S(V(T0, 8.75), V(T1, 8.75), V(B1, 8.75), V(B0, 8.75), up, CAP); S(V(B0, 5.4), V(B1, 5.4), V(B1, 8.75), V(B0, 8.75), [.2, 0, 1], STONE, BOARDS);
    for (const [n, t, s, x] of [[N0, T0, B0, -1], [N1, T1, B1, 1]]) S(V(n, 5.4), V(s, 5.4), V(s, 8.75), V(t, 8.75), [x, 0, 0], STONE, BOARDS); solid([N0, N1, B1, B0], 8.75);
    const bins = [[193.2, -65.5], [195, -66.1], [195.3, -65.3], [193.5, -64.7]]; K.prism(bins, 5.5, 6.7, '#7d9a8f', '#39695c'); solid(bins, 6.7);
    solid([[187.5, -60.1], [188.6, -60.4], [188.9, -59.4], [187.9, -58.9]], 7); K.prism([[187.5, -60.1], [188.6, -60.4], [188.9, -59.4], [187.9, -58.9]], 5.4, 6.95, CAP, '#6f6350'); for (const [x, z] of [[188, -59.8], [188.5, -59.7]]) K.beam([x - .35, 7.05, z], [x + .35, 7.1, z], .7, .5, '#8a3f52', PLAIN, .5, .35);
    building.clears = [[186, -68, 201, -53, 99]]; }
  const mesh = K.mesh(material); mesh.userData.solids = solids; return mesh;
}

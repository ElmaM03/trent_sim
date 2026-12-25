// Wenjack Theatre, Trent's largest lecture hall: a fan-shaped hall with a taller stage side, joined by a glass link to
// a foyer under a folded grey roof with a triangular skylight. Outline: OpenStreetMap; roof heights and folds: LiDAR
// and the aerial view. The foyer, its vent tower and the board-marked concrete follow a 1969 photo (it was built with
// the Chemistry Building). No outside photo of the hall itself was found: its walls follow the ribbed ones inside.
import { Kit, RIB, BOARD, RUBBLE, PLAIN, GLASS, PLANK as BOARDS } from './kit.js';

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
  const a = stage[2], b = stage[3], L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], o = Kit.out(a, b);
  for (let i = 0; i <= 5; i++) { const u = .4 + (L - .8) * i / 5, q = [a[0] + t[0] * u, a[1] + t[1] * u]; K.prism([[q[0] - t[0] * .4, q[1] - t[1] * .4], [q[0] + t[0] * .4, q[1] + t[1] * .4], [q[0] + t[0] * .4 + o[0] * .7, q[1] + t[1] * .4 + o[2] * .7], [q[0] - t[0] * .4 + o[0] * .7, q[1] - t[1] * .4 + o[2] * .7]], F, 12.6, STONE, CAP, BOARD); }

  // foyer: a low folded roof sweeping from the terrace eaves up to the hall, dark glass set back beneath it (photo, 1969)
  const V = (p, y) => [p[0], y, p[1]], low = 8.1, up = [0, 1, 0], mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const NW = [137.1, 10.4, -48], NE = [149.8, 11.45, -51.4], M = [150.8, 11.8, -47], E = [153.9, 15.8, -38.3], C = [148.8, 13.9, -41.4], S = [149.9, 14.1, -36.6], SW = [141.9, 10.5, -34.7];
  const top = (a, b, c, col = METAL, kind = PLAIN) => { K.tri(a, b, c, up, col, kind); K.tri(...[a, b, c].map(q => [q[0], q[1] - .32, q[2]]), [0, -1, 0], TIMBER); };
  top(NW, NE, M); top(NW, M, C); top(M, E, C); top(NW, C, S); top(NW, S, SW); top(C, E, S);
  for (const [a, b] of [[SW, NW], [NW, NE], [NE, M], [M, E]]) { K.beam([a[0], a[1] - .14, a[2]], [b[0], b[1] - .14, b[2]], .16, .36, CAP2); const n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / .9), o = Kit.out([b[0], b[2]], [a[0], a[2]]); for (let i = 1; i < n; i++) { const q = mix(a, b, i / n); K.beam([q[0], q[1] - .42, q[2]], [q[0] - o[0] * -1.1, q[1] - .36, q[2] - o[2] * -1.1], .12, .2, TIMBER); } }
  const lift = .08, sk = [mix(C, E, .1), mix(C, E, .95), mix(C, M, .55)].map(q => [q[0], q[1] + lift, q[2]]); K.tri(...sk, up, '#7f8a90', GLASS); for (let i = 0; i <= 5; i++) K.beam(mix(sk[0], sk[1], i / 5), mix(sk[2], sk[1], i / 5), .1, .1, CAP); // roof light
  const g = [[143.2, -35.5], [138.4, -47.2], [149.2, -49.9], [152.9, -38.9]], h = [[10.6, 10.55], [10.55, 11], [11, 15.1]];
  g.slice(0, 3).forEach((q, i) => { const r = g[i + 1], [a1, b1] = h[i], t = Math.min(a1, b1), f = Kit.out(q, r);
    K.wall(q, r, F, low + .15, STONE, BOARDS); K.wall(q, r, low + .1, t, GLAZE, GLASS); K.glazing(q, r, low + .1, t, { ...glass, bay: 1.9, bars: [low + .7] }); K.tri(V(q, t), V(r, t), V(b1 > a1 ? r : q, Math.max(a1, b1)), f, GLAZE, GLASS); });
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
  K.wall(link[0], link[1], F, 8.1, STONE, RUBBLE); K.wall(link[2], link[3], F, 8.1, STONE, RUBBLE); K.glazing(link[0], link[1], 8, 12.6, glass); K.glazing(link[2], link[3], 8, 12.6, glass);
  K.prism([[153.3, -38.8], [161.8, -41], [160.1, -35], [154.9, -33.4]], 12.6, 13, CAP, ROOF);
  return K.mesh(material);
}

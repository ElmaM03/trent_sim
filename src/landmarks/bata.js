// Thomas J. Bata Library (Ron Thom, 1969). Two squares, one turned 45 degrees inside the other, so it shows eight
// corners. The turned square's four points are stacked bands of window under deep dark eaves; between them stand
// blind walls of rubble concrete. Fins on the plaza and river sides, a sloping skylight and a tower on the roof.
// Outline: OpenStreetMap, checked against LiDAR. Heights: LiDAR (roof 17.6, tower 25) and the original section (four 12 ft floors).
import { Kit, offset, RUBBLE, BOARD, GLASS, PLAIN } from './kit.js';

const STONE = '#c3b59d', SMOOTH = '#d2c6b1', EAVE = '#6d6257', EAVE_TOP = '#8b8378', GLAZE = '#4f5653', FRAME = '#4a4038', ROOF = '#b3ab9d', DARK = '#3a3d3b';
const ROOF_Y = 17.6, FLOORS = [2.95, 6.6, 10.25, 13.9];

export function buildBata({ heightAt, material }) {
  const K = new Kit(), foot = -1.2;
  // walking round the building: w = blind stone wall, b = banded windows, f = fins with dark glass between
  const ring = [
    [-54.5, 97, 'b'], [-46.2, 104.7, 'w'], [-43.7, 104.8, 'w'], [-43.5, 106.6, 'f'], [-37.9, 106.1, 'w'], [-37.5, 108.4, 'f'], [-32.9, 108.2, 'w'], [-32.5, 112.3, 'w'], [-29.8, 112.4, 'w'],
    [-29.5, 119.8, 'b'], [-20.4, 128.4, 'b'], [-28.8, 137.6, 'w'], [-29, 139.5, 'w'], [-30.6, 139.7, 'r'], [-30.3, 145.4, 'w'], [-34.6, 148.6, 'w'], [-34.7, 153.6, 'w'],
    [-43.9, 154.3, 'b'], [-52.7, 163.3, 'b'], [-61.8, 154.7, 'w'], [-63.5, 154.5, 'w'], [-63.8, 152.5, 'w'], [-69.5, 152.1, 'w'], [-69.9, 149.7, 'w'], [-78.8, 150.1, 'w'], [-78.9, 145.2, 'w'],
    [-76.3, 144.9, 'w'], [-76.2, 143, 'w'], [-78.4, 140.3, 'b'], [-87.7, 131.5, 'b'], [-78.6, 121.7, 'w'], [-78.7, 119.5, 'w'], [-76.3, 118, 'w'], [-76.3, 109.7, 'w'], [-66, 108.2, 'w'], [-63, 105.2, 'b'],
  ];
  const top = ROOF_Y + .9, n = ring.length, P = i => ring[(i + n) % n];
  K.cap(ring.map(p => [p[0], p[1]]), ROOF_Y, ROOF);
  for (let i = 0; i < n; i++) {
    const a = P(i), b = P(i + 1), L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], o = Kit.out(a, b);
    if (a[2] === 'w') { K.wall(a, b, foot, top, STONE, RUBBLE); if (L > 7) K.panel(a, b, [[L / 2 - .12, foot], [L / 2 + .12, foot], [L / 2 + .12, top - .3], [L / 2 - .12, top - .3]], SMOOTH, BOARD, .1, .07); }
    if (a[2] !== 'b') { K.wall(b, a, ROOF_Y, top, SMOOTH, PLAIN, .35); // back of the parapet, and its smooth cap
      K.quad([a[0], top, a[1]], [b[0], top, b[1]], [b[0] - o[0] * .35, top, b[1] - o[2] * .35], [a[0] - o[0] * .35, top, a[1] - o[2] * .35], [0, 1, 0], SMOOTH); }
    if (a[2] === 'f') { // plaza side: full-height dark slots between angled fins
      K.wall(a, b, foot, top, DARK, GLASS); K.wall(a, b, top - .8, top, STONE, RUBBLE, .06);
      const m = Math.round(L / 1.5);
      for (let k = 0; k <= m; k++) { const u = L * k / m, q = [a[0] + t[0] * u, a[1] + t[1] * u], e = [q[0] + (o[0] + t[0] * .55) * 1.35, q[1] + (o[2] + t[1] * .55) * 1.35]; fin(q, e, .42, top); }
    }
    if (a[2] === 'r') { K.glazing(a, b, foot, top - .6, { glass: GLAZE, frame: FRAME, bay: 1.4 }); K.wall(a, b, top - .6, top, STONE, RUBBLE, .03); for (const y of FLOORS.slice(1)) K.ledge([a, b], 0, .7, y - .45, y, SMOOTH); }
  }
  function fin(a, b, w, y) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), s = [-(b[1] - a[1]) / L * w / 2, (b[0] - a[0]) / L * w / 2]; K.prism([[a[0] - s[0], a[1] - s[1]], [b[0] - s[0], b[1] - s[1]], [b[0] + s[0], b[1] + s[1]], [a[0] + s[0], a[1] + s[1]]], foot, y, STONE, SMOOTH, RUBBLE); }
  fin([-30.5, 145.3], [-26.6, 149.4], .7, top + .5); // the long wall that reaches out toward the river

  // the four glazed points
  for (const c of [[P(-1), P(0), P(1)], [P(9), P(10), P(11)], [P(17), P(18), P(19)], [P(28), P(29), P(30)]]) {
    const line = c.map(p => [p[0], p[1]]), entry = c[1] === P(0);
    const base = entry ? 5.6 : foot;
    const G1 = offset(line, -.3), S1 = offset(line, .12); // mitred, so panes and sills meet at the corner
    line.slice(0, 2).forEach((a, i) => {
      const b = line[i + 1];
      K.wall(a, b, foot, entry ? 6.3 : FLOORS[0] + .9, STONE, RUBBLE);
      FLOORS.forEach((y, f) => {
        const s = y + .95, e = y + 3.0;
        if (!f && entry) return;
        if (entry && f === 1) K.glazing(G1[i], G1[i + 1], 6.2, e, { glass: GLAZE, frame: FRAME, bay: 1.2, bars: [8.4] }); // the way in from the plaza
        else { K.wall(S1[i], S1[i + 1], y - .2, s, SMOOTH, BOARD); K.glazing(G1[i], G1[i + 1], s, e, { glass: GLAZE, frame: FRAME, bay: 1.9 }); }
        K.wall(a, b, e, y + 3.65, SMOOTH, BOARD);
      });
    });
    for (const y of FLOORS.slice(entry ? 1 : 0)) {
      K.ledge(line, -.3, .12, y + .9, y + .96, SMOOTH);                                            // sill
      K.ledge(line, -.3, 1.7, y + 3.0, y + 3.22, EAVE, { top: EAVE_TOP, under: '#7d6a55' });       // deep wooden eave
      if (y > 13) K.ledge(line, -.5, 1.05, y + 3.5, y + 3.95, SMOOTH, { kind: BOARD, top: ROOF }); // roof slab
    }
    if (!entry && base < 0) K.ledge(line, 0, .5, 2.7, 3.15, SMOOTH, { kind: BOARD });
  }

  // roof: a long slope falling to the south-east (glass at its north end, solid behind), and the tower at its high corner
  const N = [-53, 124], E = [-43.5, 133.5], S = [-53.5, 143], W = [-62.5, 134], lo = ROOF_Y + .3, hi = 22.7, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), V = (p, y) => [p[0], y, p[1]];
  const M = mix(N, W, .5), Q = mix(E, S, .5), up = .05;
  K.quad(V(N, hi), V(E, lo), V(Q, lo), V(M, hi), [0, 1, 0], '#7f9ba6', GLASS); K.quad(V(M, hi), V(Q, lo), V(S, lo), V(W, hi), [0, 1, 0], ROOF);
  K.glazing(W, N, ROOF_Y + .6, hi, { glass: GLAZE, frame: FRAME, bay: 1.2 }); K.wall(W, N, ROOF_Y, ROOF_Y + .6, SMOOTH);
  for (const [a, b, d] of [[N, E, 1], [W, S, -1]]) K.tri(V(a, hi), V(a, ROOF_Y), V(b, ROOF_Y), [d, 0, -d], STONE, RUBBLE);
  for (let i = 0; i <= 5; i++) K.beam(mix(V(N, hi + up), V(M, hi + up), i / 5), mix(V(E, lo + up), V(Q, lo + up), i / 5), .12, .1, FRAME);
  for (let i = 1; i < 7; i++) K.beam(mix(V(N, hi + up), V(E, lo + up), i / 7), mix(V(M, hi + up), V(Q, lo + up), i / 7), .1, .08, FRAME);
  K.prism([[-59.6, 127.6], [-56.2, 131], [-60.8, 135.6], [-64.2, 132.2]], ROOF_Y, 25.1, STONE, SMOOTH, RUBBLE);

  // north-west wing under a wide thin roof, its plaza side a row of fins
  const wing = [[-76.3, 109.7], [-76.2, 107.2], [-80, 106.8], [-80.4, 87.2], [-75.2, 81.6], [-70.6, 81.4], [-70.1, 88.4], [-57.5, 99.9], [-63, 105.2], [-66, 108.2]], WY = 9.95;
  K.cap(wing, WY, ROOF);
  wing.slice(0, 7).forEach((a, i) => { const b = wing[i + 1];
    if (i < 5) { K.wall(a, b, foot, WY + .35, STONE, RUBBLE); K.wall(b, a, WY, WY + .35, SMOOTH, PLAIN, .02); return; }
    K.glazing(a, b, 4, WY - .4, { glass: DARK, frame: FRAME, bay: 1.5 }); K.wall(a, b, foot, 6.4, STONE, RUBBLE, .02);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), o = Kit.out(a, b), m = Math.round(L / 1.55);
    for (let k = 0; k <= m; k++) { const u = k / m, q = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; fin(q, [q[0] + o[0] * .95, q[1] + o[2] * .95], .3, WY - .3); }
  });
  K.ledge(wing.slice(5, 8), -.6, 1.5, WY - .35, WY + .15, SMOOTH, { kind: BOARD, top: ROOF });
  K.prism([[-76.3, 109.9], [-84.4, 110], [-84.5, 119.4], [-77, 119.5]], foot, 9.1, STONE, ROOF, RUBBLE);
  K.prism([[-90.2, 134.2], [-87.7, 131.5], [-80, 138.6], [-81.6, 137.1], [-87.1, 137.3]], foot, 6.8, STONE, ROOF, RUBBLE);
  return K.mesh(material);
}

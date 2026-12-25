// Mackenzie House, 2200 East Bank Drive: an older two-storey square house with a low hipped wing on each side. Outlines,
// roof planes, eaves, the glass skylight on the peak and both chimneys are measured in the 2025 LiDAR points. Brick,
// the tan stucco addition, the grey rear wing and its high strip of windows follow Google Street View (2011, looked at
// only); the south side, doors and porches are plausible guesses.
import { Kit, picnic, BOARD, GLASS, PLAIN, PLANK } from './kit.js';

const BRICK = '#b06a50', SIDING = '#e4dbc6', TRIM = '#f2ece0', ROOF = '#5d6064', GLAZE = '#46585e', DOOR = '#2f5d4a', FOOT = '#a59d90', IRON = '#33363a';
const F = 6, UP = [0, 1, 0];
const W = (u, v) => [304 + .9565 * u + .2917 * v, 393 - .2917 * u + .9565 * v]; // along the front, back to front

export function buildMackenzie({ building, material, heightAt }) {
  const K = new Kit(), V = ([u, y, v]) => { const p = W(u, v); return [p[0], y, p[1]]; }, solids = [];
  const roof = (...pts) => { const q = pts.map(V); for (let i = 1; i < q.length - 1; i++) K.tri(q[0], q[i], q[i + 1], UP, ROOF); };
  const box = (u0, v0, u1, v1, y0, y1, c, top = c, kind = PLAIN) => K.prism([W(u0, v0), W(u1, v0), W(u1, v1), W(u0, v1)], y0, y1, c, top, kind);
  const at = (a, b, u) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] + (b[0] - a[0]) * u / L, a[1] + (b[1] - a[1]) * u / L]; };
  const eaves = (u0, v0, u1, v1, y, d) => { // gutter board and soffit round a hipped roof
    const c = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], n = [[u0 + d, v0 + d], [u1 - d, v0 + d], [u1 - d, v1 - d], [u0 + d, v1 - d]];
    c.forEach((p, i) => { const q = c[(i + 1) % 4], r = n[(i + 1) % 4], s = n[i]; K.wall(W(...p), W(...q), y - .2, y + .02, TRIM); K.quad(...[p, q, r, s].map(e => V([e[0], y - .2, e[1]])), [0, -1, 0], TRIM); });
  };
  const sash = (a, b, u, y, w, h) => { // two-pane sash window: white frame, glass, meeting rail, stone sill
    K.wall(at(a, b, u - w / 2 - .1), at(a, b, u + w / 2 + .1), y - .06, y + h + .14, TRIM, PLAIN, .05); K.wall(at(a, b, u - w / 2), at(a, b, u + w / 2), y, y + h, GLAZE, GLASS, .07);
    K.wall(at(a, b, u - w / 2), at(a, b, u + w / 2), y + h * .5 - .03, y + h * .5 + .03, TRIM, PLAIN, .09); K.wall(at(a, b, u - .02), at(a, b, u + .02), y, y + h, TRIM, PLAIN, .09); K.panel(a, b, [[u - w / 2 - .16, y - .18], [u + w / 2 + .16, y - .18], [u + w / 2 + .16, y - .05], [u - w / 2 - .16, y - .05]], FOOT, PLAIN, .14, .14);
  };
  const door = (a, b, u, y, w = 1) => { K.wall(at(a, b, u - w / 2 - .14), at(a, b, u + w / 2 + .14), y, y + 2.5, TRIM, PLAIN, .05); K.wall(at(a, b, u - w / 2), at(a, b, u + w / 2), y, y + 2.05, DOOR, PLANK, .08); K.wall(at(a, b, u - w / 2), at(a, b, u + w / 2), y + 2.13, y + 2.42, GLAZE, GLASS, .08); K.wall(at(a, b, u - w * .3), at(a, b, u + w * .3), y + 1.1, y + 1.85, GLAZE, GLASS, .1); };

  // walls: main house, east wing with its shallow end bay and the recessed corner by the door, north-west wing
  const main = [[-5.15, -4.9], [4.95, -4.9], [4.95, 5.1], [-5.15, 5.1]], east = [[4.95, -3.95], [16.95, -3.95], [16.95, -2.55], [17.95, -2.55], [17.95, 1.6], [16.95, 1.6], [16.95, 4.95], [6.7, 4.95], [6.7, 3.5], [4.95, 3.5]], west = [[-4.1, -10.9], [1.4, -10.9], [1.4, -4.9], [-4.1, -4.9]];
  const ring = r => r.map(p => W(...p)), side = (r, i) => [W(...r[i]), W(...r[(i + 1) % r.length])];
  for (const [r, top, c] of [[main, 13.2, BRICK], [east, 9.95, '#b2b4ae'], [west, 9.6, '#cdb692']]) r.forEach((_, i) => { const [a, b] = side(r, i); K.wall(a, b, F, top, c, BOARD); const L = Math.hypot(b[0] - a[0], b[1] - a[1]); K.wall(at(a, b, -.05), at(a, b, L + .05), F, 7.62, FOOT, PLAIN, .05); });

  // main roof: a pyramid cut off by the square skylight
  const E = 13.35, A = [-5.6, -5.35], B = [5.4, 5.55], s0 = [-1, -.6], s1 = [.5, .9], Y = 15.7, corner = [[A[0], A[1]], [B[0], A[1]], [B[0], B[1]], [A[0], B[1]]], inner = [[s0[0], s0[1]], [s1[0], s0[1]], [s1[0], s1[1]], [s0[0], s1[1]]];
  corner.forEach((p, i) => { const j = (i + 1) % 4, q = corner[j]; roof([p[0], E, p[1]], [q[0], E, q[1]], [inner[j][0], Y, inner[j][1]], [inner[i][0], Y, inner[i][1]]); });
  eaves(A[0], A[1], B[0], B[1], E, .45); box(s0[0], s0[1], s1[0], s1[1], 15.5, 16, TRIM); const tip = V([-.25, 16.25, .15]);
  inner.forEach((p, i) => { const q = inner[(i + 1) % 4], m = f => -.25 + (f + .25) * .86, n = f => .15 + (f - .15) * .86; K.tri(V([m(p[0]), 16.02, n(p[1])]), V([m(q[0]), 16.02, n(q[1])]), tip, UP, '#b9d0d4', GLASS); });
  box(-4.35, .1, -3.75, .6, 13.5, 15.6, '#9a5a45', '#6e665c'); box(4.3, -3.4, 4.75, -2.95, 13.3, 15, '#9a5a45', '#6e665c');

  // east wing: long hipped roof running into the house, a small hip over the end bay
  const e = 10.05, R = 12;
  roof([4.95, e, 5.4], [17.4, e, 5.4], [12.6, R, .45], [4.95, R, .45]); roof([17.4, e, -4.4], [4.95, e, -4.4], [4.95, R, .45], [12.6, R, .45]); roof([17.4, e, 5.4], [17.4, e, -4.4], [12.6, R, .45]);
  roof([18.4, e, 2.05], [18.4, e, -3], [16.1, 11, -.48]); roof([15.6, e + .72, -3], [18.4, e, -3], [16.1, 11, -.48], [15.3, 11, -.48]); roof([18.4, e, 2.05], [15.6, e + .72, 2.05], [15.3, 11, -.48], [16.1, 11, -.48]);
  eaves(4.6, -4.4, 17.4, 5.4, e, .45); eaves(16.2, -3, 18.4, 2.05, e, .45);
  // north-west wing
  const w = 9.7; roof([-4.5, w, -11.3], [1.8, w, -11.3], [-1.35, 10.95, -8.1]); roof([1.8, w, -11.3], [1.8, w, -4.9], [-1.35, 10.95, -4.9], [-1.35, 10.95, -8.1]); roof([-4.5, w, -4.9], [-4.5, w, -11.3], [-1.35, 10.95, -8.1], [-1.35, 10.95, -4.9]); eaves(-4.5, -11.3, 1.8, -4.6, w, .4);

  // windows and doors
  const row = ([a, b], us, y, wd = 1, h = 1.7) => { for (const u of us) sash(a, b, u, y, wd, h); };
  const front = side(main, 2), back = side(main, 0), left = side(main, 3), right = side(main, 1); // front wall runs east to west
  row(front, [1.8, 8.3], 8.2, 1.15, 1.75); row(front, [1.8, 5.05, 8.3], 11); row(left, [2, 5, 8], 8.2); row(left, [2, 5, 8], 11); row(back, [6.6, 8.4], 8.2, .9, 1.5); row(back, [2, 5.05, 8.1], 11); row(right, [2.2, 7.8], 11, .9, 1.4);
  door(...front, 4.35, 7.72); // steps, posts and a flat porch roof on the landing seen in the scan
  box(-.6, 5.1, 1.8, 6.4, F, 7.72, FOOT, '#c9c2b4'); box(-.3, 6.4, 1.5, 6.75, F, 7.52, FOOT, '#c9c2b4'); for (const u of [-.4, 1.6]) box(u - .08, 6.1, u + .08, 6.26, 7.7, 10.35, TRIM); box(-.75, 5.1, 1.95, 6.5, 10.3, 10.52, TRIM, ROOF);
  const S = side(east, 6), N = side(east, 0); row(S, [1.6, 4, 6.4, 8.7], 8, 1.1, 1.45); K.glazing(at(...N, 1.4), at(...N, 10.6), 8.75, 9.5, { glass: GLAZE, frame: TRIM, bay: 1.15, push: .06 }); row(side(east, 3), [1.1, 3], 8, 1, 1.45); row(side(west, 0), [1.5, 4], 7.9, 1, 1.35); row(side(west, 3), [1.6, 4.2], 7.9, 1, 1.35); door(...side(west, 1), 3.2, 7.2);
  door(...side(east, 8), .88, 7.45); box(5.1, 3.5, 6.65, 5.5, F, 7.45, FOOT, '#c9c2b4'); box(6.45, 4.98, 6.6, 5.13, 7.4, 9.9, TRIM);

  // lamps along the path and picnic tables on the lawn (aerial view)
  for (const [x, z, t] of [[302.4, 368.8, -.7], [300.9, 407, -.7]]) { const y = heightAt(x, z), P = (k, h) => [x + Math.cos(t) * k, y + h, z + Math.sin(t) * k]; K.beam([x, y - .3, z], [x, y + 3.6, z], .12, .12, IRON); K.beam(P(0, 3.6), P(.35, 4.05), .08, .08, IRON); K.beam(P(.35, 4.05), P(1, 4.1), .08, .08, IRON); K.beam(P(.85, 4.02), P(1.4, 4.02), .3, .12, IRON); solids.push([[x - .1, z - .1], [x - .1, z + .1], [x + .1, z + .1], [x + .1, z - .1]]); }
  for (const [x, z, t] of [[311.3, 408.4, .05], [325, 414.2, .1]]) solids.push(picnic(K, x, heightAt(x, z), z, t));

  const rings = [ring(main), ring(east), ring(west)]; building.rings = rings; building.base = 6.8; building.top = 13; building.clears = [[299.5, 385.5, 320.5, 398, 99], [298, 384, 303, 389, 99]];
  const m = K.mesh(material);
  m.userData.solids = [...rings.map(r => ({ rings: [r], base: 6.8, top: 13, id: building.id })), ...solids.map(r => ({ rings: [r], base: 6, top: 8 }))]; return m;
}

// Blackburn Hall and its neighbour, the brick house by the Rowing Club: both from Google Street View (2011 and 2019,
// looked at only). Outlines: OpenStreetMap; heights: LiDAR. Blackburn is one long storey of grey textured block with a
// dark roof edge and narrow dark windows under white panels. Bays on the sides Street View does not reach are a guess.
import { STALLS, EDGES, LOTS, HATCHES, SYMBOLS, ARROWS, BARS, LINES } from './marks-data.js';
import { Kit, GLASS, PLAIN, RIB, BOARD, RUBBLE, ringOut } from './kit.js';

const BLOCK = '#98958c', WHITE = '#dedcd3', EDGE = '#3d3a37', ROOF = '#a09c93', PANE = '#3a4045', FRAME = '#2f3133', CONC = '#c2bcb0', RAIL = '#5f8f83', FOOT = '#85827a';
const len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]), at = (a, b, u) => { const L = len(a, b); return [a[0] + (b[0] - a[0]) * u / L, a[1] + (b[1] - a[1]) * u / L]; }, pairs = f => Array.from({ length: f.length / 2 }, (_, i) => [f[i * 2], f[i * 2 + 1]]);

export function buildBlackburn({ building, heightAt, material }) {
  const K = new Kit(), src = building.rings[0], r = ringOut(typeof src[0] === 'number' ? pairs(src) : src), g = Math.min(...r.map(p => heightAt(...p))), F = 3.95, T = 8.25, solids = [];
  K.cap(r, T, ROOF);
  const bay = (a, b, u, w) => { K.wall(at(a, b, u), at(a, b, u + w), F - .1, T - .3, WHITE, PLAIN, .05); K.wall(at(a, b, u + .1), at(a, b, u + w - .1), F + .35, F + 2.75, FRAME, PLAIN, .07); K.wall(at(a, b, u + .17), at(a, b, u + w - .17), F + .42, F + 2.68, PANE, GLASS, .09); };
  r.forEach((a, i) => { const b = r[(i + 1) % r.length], L = len(a, b);
    K.wall(a, b, g - .6, T, BLOCK, RUBBLE); K.wall(a, b, T - .28, T + .1, EDGE, PLAIN, .09); K.wall(a, b, g - .6, F, FOOT, PLAIN, .03);
    for (let y = F + .6; y < T - .4; y += .6) K.wall(a, b, y - .012, y + .012, '#827f77', PLAIN, .012); // block courses
    if (Math.hypot(a[0] + 357.5, a[1] - 556.4) < 1 && L > 15) { // the south end: white bays, loading dock, staff door
      for (const [u, w] of [[2.5, 1.2], [9.4, 3.6]]) { K.wall(at(a, b, u), at(a, b, u + w), F - .2, T - .3, WHITE, PLAIN, .05); K.wall(at(a, b, u), at(a, b, u + w), F + 2.6, F + 2.66, '#a9a79f', PLAIN, .07); }
      K.wall(at(a, b, 10.3), at(a, b, 12.1), F - .2, F + 2.1, '#c9c8c0', PLAIN, .08); K.wall(at(a, b, 11.18), at(a, b, 11.22), F - .2, F + 2.1, '#8f8d86', PLAIN, .1);
      K.wall(at(a, b, 14.9), at(a, b, 18.1), F - .5, F + 3, '#25272a', PLAIN, .3); K.wall(at(a, b, 15.4), at(a, b, 17.6), F - .1, F + 2.3, WHITE, RIB, .34); const n = Kit.out(a, b), o = (u, d) => { const p = at(a, b, u); return [p[0] + n[0] * d, p[1] + n[2] * d]; }; K.prism([o(14.9, 0), o(18.1, 0), o(18.1, .32), o(14.9, .32)], F + 2.95, F + 3.1, '#25272a');
      K.wall(at(a, b, 19.6), at(a, b, 22), F - .1, T - .3, WHITE, PLAIN, .05); K.glazing(at(a, b, 19.8), at(a, b, 21.8), F, F + 2.7, { glass: PANE, frame: FRAME, bay: 1, push: .08 });
      return; }
    if (L > 5) for (let u = 1.6, n = Math.max(1, Math.round((L - 2) / 5.4)), k = 0; k < n; k++) bay(a, b, (L - 2) * (k + .5) / n + 1 - .65, 1.3);
  });
  for (const [x, z, w, d] of [[-372, 512, 5, 3], [-396, 482, 4, 4], [-362, 480, 6, 3], [-392, 530, 3, 3]]) K.prism([[x, z], [x + w, z + w * .41], [x + w - d * .41, z + w * .41 + d], [x - d * .41, z + d]], T, T + 1.3, '#c4c5bf', '#d5d5cf', RIB);
  building.rings = [r]; building.base = g; building.top = T; return K.mesh(material);
}

// the older red-brick house south of the boathouse drive: a steep gable and one brick chimney
export function buildBrickHouse({ building, heightAt, material }) {
  const K = new Kit(), src = building.rings[0], q = ringOut(typeof src[0] === 'number' ? pairs(src) : src).slice(0, 4), k = len(q[0], q[1]) < len(q[1], q[2]) ? 0 : 1, [A, B, C, D] = [0, 1, 2, 3].map(i => q[(i + k) % 4]); // A-B and C-D are the gable ends
  const g = Math.min(...q.map(p => heightAt(...p))), F = g + .7, E = F + 4.1, R = F + 7.2, BR = '#a4604a', TR = '#efe9dc', RF = '#5c5b5a', V = (p, y) => [p[0], y, p[1]], L = len(A, B), m0 = at(A, B, L / 2), m1 = at(C, D, L / 2);
  for (const [a, b] of [[A, B], [B, C], [C, D], [D, A]]) { K.wall(a, b, g - .5, E, BR, BOARD); K.wall(a, b, g - .5, F, '#a59d90', PLAIN, .04); }
  for (const [a, b] of [[A, B], [C, D]]) { K.panel(a, b, [[0, E], [L, E], [L / 2, R]], BR, BOARD, .1, 0); win(a, b, L / 2, E + .5, 1, 1.3); for (const u of [L * .28, L * .72]) win(a, b, u, F + 1, 1, 1.7); }
  const S = len(B, C); for (const [a, b] of [[B, C], [D, A]]) for (const f of [.16, .4, .64, .86]) win(a, b, S * f, F + 1, 1, 1.7);
  function win(a, b, u, y, w, h) { K.wall(at(a, b, u - w / 2 - .1), at(a, b, u + w / 2 + .1), y - .12, y + h + .12, TR, PLAIN, .05); K.wall(at(a, b, u - w / 2), at(a, b, u + w / 2), y, y + h, '#46585e', GLASS, .08); K.wall(at(a, b, u - w / 2), at(a, b, u + w / 2), y + h / 2 - .03, y + h / 2 + .03, TR, PLAIN, .1); }
  { const [a, b] = [D, A], u = S * .52; K.wall(at(a, b, u - .55), at(a, b, u + .55), F, F + 2.4, TR, PLAIN, .06); K.wall(at(a, b, u - .42), at(a, b, u + .42), F, F + 2.1, '#3b5a49', BOARD, .09); }
  const d = [(m1[0] - m0[0]) / S, (m1[1] - m0[1]) / S], ex = (p, s, o, side) => [p[0] + d[0] * s + side[0] * o, p[1] + d[1] * s + side[1] * o], r0 = V(ex(m0, -.45, 0, [0, 0]), R + .12), r1 = V(ex(m1, .45, 0, [0, 0]), R + .12);
  for (const [p, q2, n] of [[A, D, 1], [B, C, 1]]) { const s = [(p[0] - m0[0]) / (L / 2), (p[1] - m0[1]) / (L / 2)], e0 = V(ex(p, -.45, .45, s), E - .22), e1 = V(ex(q2, .45, .45, s), E - .22); K.quad(r0, r1, e1, e0, [s[0] * .5, 1, s[1] * .5], RF); K.quad(...[r0, r1, e1, e0].map(v => [v[0], v[1] - .16, v[2]]), [0, -1, 0], TR); K.beam(e0, e1, .12, .22, TR); K.beam(r0, e0, .12, .22, TR); K.beam(r1, e1, .12, .22, TR); }
  const c = ex(m0, S * .7, 0, [0, 0]); K.prism([[-.45, -.45], [.45, -.45], [.45, .45], [-.45, .45]].map(o => [c[0] + o[0], c[1] + o[1]]), R - .6, R + 1.5, '#96543f', '#6e665c', BOARD);
  building.rings = [q]; building.base = g; building.top = E; return K.mesh(material);
}

// Yellow centre lines on the campus roads (Street View), laid on the ground along each mapped road
export function buildRoadLines({ heightAt, material, data, ground }) {
  const K = new Kit(), Y = '#d9b23c', W = '#e9e6dc', roads = data.paths.filter(p => p.k === 'road').map(p => ({ w: p.w, pts: pairs(p.p), p })), lots = LOTS.map(pairs), far = 700;
  const strip = (a, b, half, col, step = 2.5) => { // a painted line lying on the ground
    const L = len(a, b), n = Math.max(1, Math.ceil(L / step)); if (L < .05) return; const s = [-(b[1] - a[1]) / L * half, (b[0] - a[0]) / L * half], P = (q, m) => { const x = q[0] + s[0] * m, z = q[1] + s[1] * m; return [x, heightAt(x, z) + .05, z]; };
    for (let j = 0; j < n; j++) { const u = at(a, b, L * j / n), v = at(a, b, L * (j + 1) / n); K.quad(P(u, -1), P(v, -1), P(v, 1), P(u, 1), [0, 1, 0], col); }
  };
  const off = (r, x, z) => { let d = 1e9; for (let i = 0; i + 1 < r.pts.length; i++) { const [a, b] = [r.pts[i], r.pts[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t)); } return d - r.w / 2; };
  const inPoly = (g, x, z) => { let c = false; for (let i = 0, j = g.length - 1; i < g.length; j = i++) if ((g[i][1] > z) !== (g[j][1] > z) && x < (g[j][0] - g[i][0]) * (z - g[i][1]) / (g[j][1] - g[i][1]) + g[i][0]) c = !c; return c; };
  for (const r of roads) { if (r.w < 6) continue; let pts = r.pts;
    for (let k = 0; k < 3; k++) pts = pts.flatMap((q, i) => { const n = pts[i + 1]; if (!n) return [q]; const c = Math.min(.25, 5 / len(q, n)), m = t => [q[0] + (n[0] - q[0]) * t, q[1] + (n[1] - q[1]) * t]; return i ? [m(c), m(1 - c)] : [q, m(1 - c)]; }); // round the corners off
    const near = q => Math.abs(q[0]) < far && Math.abs(q[1]) < 800; for (let i = 0; i + 1 < pts.length; i++) if (near(pts[i]) && near(pts[i + 1])) strip(pts[i], pts[i + 1], .07, Y);
    const e = pts.at(-1), E = EDGES.find(e2 => [r.pts[0][0], r.pts[0][1], r.pts.at(-1)[0], r.pts.at(-1)[1]].every((v, i) => Math.abs(v - e2[i]) < 1)); if (!E) continue;
    const box = pts.reduce((b, q) => [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[0]), Math.max(b[3], q[1])], [1e9, 1e9, -1e9, -1e9]), others = roads.filter(o => o !== r && o.pts.some((q, i) => { const n = o.pts[i + 1] || q; return Math.min(q[0], n[0]) < box[2] + 12 && Math.max(q[0], n[0]) > box[0] - 12 && Math.min(q[1], n[1]) < box[3] + 12 && Math.max(q[1], n[1]) > box[1] - 12; }));
    const own = o => [r.pts[0], e].some(q => [o.pts[0], o.pts.at(-1)].some(p => len(p, q) < 1)) && o.w >= 6; // the same road carrying on under another number
    for (const side of [E[4], E[5]]) { let prev = null; const run = []; for (let i = 0; i + 1 < pts.length; i++) { const L = len(pts[i], pts[i + 1]), n = Math.max(1, Math.ceil(L / 2)); for (let j = 0; j < n; j++) run.push(at(pts[i], pts[i + 1], L * j / n)); } run.push(e);
      const sg = Math.sign(side), nrm = i => { const a = run[Math.max(0, i - 2)], b = run[Math.min(run.length - 1, i + 2)], L = len(a, b) || 1; return [-(b[1] - a[1]) / L * sg, (b[0] - a[0]) / L * sg]; };
      const room = run.map((q, i) => { const [nx, nz] = nrm(i); let d = Math.abs(side); while (d > 1.5 && !ground.isRoad(q[0] + nx * (d + .3), q[1] + nz * (d + .3))) d -= .1; return d > 1.6 ? d : null; }); // how far out the paving reaches here
      const span = (v, i, n, f) => { const w = []; for (let k = -n; k <= n; k++) { const u = v[i + k]; if (u != null) w.push(u); } return w.length ? f(w) : null; }, low = room.map((_, i) => span(room, i, 5, w => Math.min(...w))), soft = low.map((_, i) => span(low, i, 5, w => w.reduce((a, b) => a + b) / w.length));
      run.forEach((q, i) => { const [nx, nz] = nrm(i), d = soft[i], p = [q[0] + nx * d, q[1] + nz * d], open = room[i] !== null && near(p) && !others.some(o => off(o, ...p) < (own(o) ? -.6 : .5)) && !lots.some(g => inPoly(g, ...p)); if (open && prev) strip(prev, p, .06, W, 3); prev = open ? p : null; }); }
  }
  for (let i = 0; i < STALLS.length; i += 4) strip([STALLS[i], STALLS[i + 1]], [STALLS[i + 2], STALLS[i + 3]], .055, STALLS[i] > -298 && STALLS[i] < -255 && STALLS[i + 1] > 395 && STALLS[i + 1] < 470 ? W : Y, 3); // the east end of the visitor lot is painted white
  const col = c => c === 'w' ? W : Y;
  for (const [c, ...f] of HATCHES) { // an outline with slanted stripes, cut to its shape
    const R = pairs(f), n = R.length, m = R.reduce((o, p) => [o[0] + p[0] / n, o[1] + p[1] / n], [0, 0]); let e = [0, 1]; R.forEach((p, i) => { const q = R[(i + 1) % n]; strip(p, q, .05, col(c)); if (len(p, q) > len(R[e[0]], R[e[1]])) e = [i, (i + 1) % n]; });
    const L = len(R[e[0]], R[e[1]]), t = [(R[e[1]][0] - R[e[0]][0]) / L, (R[e[1]][1] - R[e[0]][1]) / L], s = Math.SQRT1_2, d = [(t[0] - t[1]) * s, (t[1] + t[0]) * s], o = [-d[1], d[0]];
    for (let k = -14; k <= 14; k++) { const hit = []; R.forEach((p, i) => { const q = R[(i + 1) % n], f0 = (p[0] - m[0]) * o[0] + (p[1] - m[1]) * o[1] - k * .8, f1 = (q[0] - m[0]) * o[0] + (q[1] - m[1]) * o[1] - k * .8; if (f0 * f1 < 0) hit.push(at(p, q, len(p, q) * f0 / (f0 - f1))); }); if (hit.length === 2) strip(hit[0], hit[1], .05, col(c)); }
  }
  for (const [x, z, dx, dz] of SYMBOLS) { // a blue square with the wheelchair symbol, upright as you drive in
    const P = (u, v, h) => { const X = x - dz * u + dx * v, Z = z + dx * u + dz * v; return [X, heightAt(X, Z) + h, Z]; }, sq = (r, h, c) => K.quad(P(-r, -r, h), P(r, -r, h), P(r, r, h), P(-r, r, h), [0, 1, 0], c); sq(.8, .055, W); sq(.71, .07, '#3f78b5');
    const ln = (a, b, w = .05) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L * w, (b[0] - a[0]) / L * w]; K.quad(P(a[0] - n[0], a[1] - n[1], .085), P(b[0] - n[0], b[1] - n[1], .085), P(b[0] + n[0], b[1] + n[1], .085), P(a[0] + n[0], a[1] + n[1], .085), [0, 1, 0], W); };
    ln([-.14, .44], [.02, .44], .08); ln([-.06, .32], [-.03, -.04]); ln([-.05, .14], [.2, .14]); ln([-.03, -.04], [.2, -.04]); ln([.2, -.04], [.31, -.38]); ln([.31, -.38], [.43, -.34]);
    for (let i = 0; i < 7; i++) { const w = j => { const a = (115 + j * 32) * Math.PI / 180; return [-.05 + Math.cos(a) * .32, -.2 + Math.sin(a) * .32]; }; ln(w(i), w(i + 1), .035); }
  }
  for (const [x, z, dx, dz, c] of ARROWS) { strip([x - dx, z - dz], [x + dx * .3, z + dz * .3], .12, col(c)); const P = (u, v) => { const X = x - dz * u + dx * v, Z = z + dx * u + dz * v; return [X, heightAt(X, Z) + .05, Z]; }; K.quad(P(-.45, .25), P(.45, .25), P(.02, 1.1), P(-.02, 1.1), [0, 1, 0], col(c)); }
  for (const [ax, az, bx, bz] of BARS) strip([ax, az], [bx, bz], .28, W);
  for (const [ax, az, bx, bz] of LINES) strip([ax, az], [bx, bz], .07, W);
  return K.mesh(material);
}

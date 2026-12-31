// Faryon Bridge (1968): one shallow leap over the Otonabee. A thin deck, deeper toward the banks, on pairs of slanted
// concrete legs, with slender columns behind them. Parapet panels in the deck's grey and curved lamps with white globes.
// Deck line and heights: LiDAR. Leg positions: the published 182 ft span, centred on the measured high point.
import { Kit, BOARD, PLAIN } from './kit.js';

const CONCRETE = '#cbbfac', PALE = '#cfcac0', SIDE = '#c6c2b9', EDGE = '#b0ada6', DARK = '#3f4347', GLOBE = '#fbf6e8';

export function buildFaryon({ building, heightAt, material }) {
  const { p, w } = building.deck, K = new Kit(), pts = [];
  for (let i = 0; i < p.length; i += 3) pts.push([p[i], p[i + 1], p[i + 2]]);
  const A = pts[0], B = pts.at(-1), L = Math.hypot(B[0] - A[0], B[2] - A[2]), d = [(B[0] - A[0]) / L, (B[2] - A[2]) / L], side = [-d[1], d[0]];
  const deck = s => { const t = Math.min(pts.length - 1.001, Math.max(0, s / L * (pts.length - 1))), i = Math.floor(t); return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * (t - i); };
  const at = (s, o, y) => [A[0] + d[0] * s + side[0] * o, y, A[2] + d[1] * s + side[1] * o];
  const MID = 38.5, HALF = 27.7, SPRING = 13.5, hw = w / 2 + .12;
  const depth = s => { const r = Math.abs(s - MID); return r < SPRING ? .62 + 1.0 * (r / SPRING) ** 2 : Math.max(.7, 1.62 - (r - SPRING) * .09); };

  const n = 44; // the deck and its curved underside
  for (let i = 0; i < n; i++) {
    const s = L * i / n, e = L * (i + 1) / n, y0 = deck(s), y1 = deck(e), b0 = y0 - depth(s), b1 = y1 - depth(e);
    K.quad(at(s, -hw, y0), at(e, -hw, y1), at(e, hw, y1), at(s, hw, y0), [0, 1, 0], PALE);
    for (const o of [-1, 1]) {
      K.quad(at(s, o * hw, y0), at(e, o * hw, y1), at(e, o * hw, y1 - .38), at(s, o * hw, y0 - .38), [side[0] * o, 0, side[1] * o], PALE, BOARD); // slab edge
      K.quad(at(s, o * hw, y0 - .38), at(e, o * hw, y1 - .38), at(e, o * 2.1, y1 - .5), at(s, o * 2.1, y0 - .5), [0, -1, 0], CONCRETE);
      K.quad(at(s, o * 2.1, y0 - .5), at(e, o * 2.1, y1 - .5), at(e, o * 1.95, b1), at(s, o * 1.95, b0), [side[0] * o, 0, side[1] * o], CONCRETE, BOARD); // girder
    }
    K.quad(at(s, -1.95, b0), at(e, -1.95, b1), at(e, 1.95, b1), at(s, 1.95, b0), [0, -1, 0], CONCRETE);
  }
  for (const e of [-1, 1]) {
    const foot = MID + e * HALF, top = MID + e * (SPRING - 2.5), land = heightAt(...[0, 2].map(i => at(foot, 0, 0)[i])), y = Math.max(.5, Math.min(land, 1.4));
    K.prism([[-2.7, -1.7], [2.7, -1.7], [2.7, 1.7], [-2.7, 1.7]].map(([o, q]) => { const v = at(foot + q, o, 0); return [v[0], v[2]]; }), -3, y + .25, CONCRETE, PALE, BOARD);
    for (const o of [-1.35, 1.35]) {
      K.beam(at(foot, o, y), at(top, o, deck(top) - depth(top) + .25), 1.05, 1.25, CONCRETE, BOARD, 1.05, .8);
      K.beam(at(foot + e * .9, o, y), at(foot + e * .9, o, deck(foot) - .6), .45, .45, CONCRETE, BOARD);
    }
  }
  const N = 10, gap = .16; // parapet: long folded steel panels standing just clear of the deck
  for (const o of [-1, 1]) for (let i = 0; i < N; i++) {
    const s = L * i / N + gap, e = L * (i + 1) / N - gap, y0 = deck(s), y1 = deck(e), out = [side[0] * o, .15, side[1] * o], P = (q, y, t, h) => at(q, o * (w / 2 - .1 + t), y + h);
    for (const [t, k] of [[.13, 1], [0, -1]]) {
      const f = out.map(v => v * k);
      K.quad(P(s, y0, t - .05, .1), P(e, y1, t - .05, .1), P(e, y1, t + .07, .62), P(s, y0, t + .07, .62), f, SIDE); K.quad(P(s, y0, t + .07, .62), P(e, y1, t + .07, .62), P(e, y1, t - .06, 1.12), P(s, y0, t - .06, 1.12), f, SIDE);
    }
    K.beam(P(s, y0, .01, 1.13), P(e, y1, .01, 1.13), .24, .05, EDGE);
    for (const q of [s, e]) K.quad(P(q, deck(q), -.05, .1), P(q, deck(q), .08, .1), P(q, deck(q), .07, 1.12), P(q, deck(q), -.06, 1.12), [d[0] * (q === s ? -1 : 1), 0, d[1] * (q === s ? -1 : 1)], EDGE);
    K.beam(P(s - gap, deck(s - gap), .02, 0), P(s - gap, deck(s - gap), .02, 1.16), .14, .14, EDGE);
  }
  for (let i = 0; i < 5; i++) { // lamps: a post that curls over the walkway, white globe at the end
    const s = L * (i + .5) / 5, y = deck(s), o = w / 2 + .12, arc = Array.from({ length: 9 }, (_, k) => { const a = Math.PI * k / 8; return at(s, o - .55 + .55 * Math.cos(a), y + 3.7 + .55 * Math.sin(a)); });
    K.beam(at(s, o, y - .3), at(s, o, y + 3.7), .13, .13, DARK); for (let k = 0; k < 8; k++) K.beam(arc[k], arc[k + 1], .09, .09, DARK);
    const c = at(s, o - 1.1, y + 3.42), g = 8, h = 5, S = (u, v) => { const a = u / g * 2 * Math.PI, b = v / h * Math.PI; return [c[0] + .24 * Math.sin(b) * Math.cos(a), c[1] + .24 * Math.cos(b), c[2] + .24 * Math.sin(b) * Math.sin(a)]; };
    K.beam(arc[8], [c[0], c[1] + .2, c[2]], .16, .16, DARK);
    for (let u = 0; u < g; u++) for (let v = 0; v < h; v++) { const m = S(u + .5, v + .5); K.quad(S(u, v), S(u + 1, v), S(u + 1, v + 1), S(u, v + 1), m.map((x, q) => x - c[q]), GLOBE, PLAIN); }
  }
  return K.mesh(material);
}

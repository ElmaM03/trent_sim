// Justin Chiu Stadium: turf field inside a paved running track, grandstand with a press box, scoreboard, four light masts,
// a stone edge with three flights of steps, fences, goals and a shed.
// Positions and markings: aerial view. Heights: raw 2025 LiDAR (which also gives the finished scoreboard's outline; the aerial
// shows it half built). Turf and line colours: Trent's own game photos. The scoreboard's face, press-box windows and fence
// posts are a guess. The team crest at midfield is left out on purpose: no official logos.
// The flat surface you walk on, the steps and the seat rows come from tools/bake_world.py (flats, decks, plazas).
import * as THREE from 'three';
import { Kit, GLASS, BOARD, RIB, RUBBLE, ringOut } from './kit.js';
import { U, LIGHT, FOG } from '../look.js';
import { toPts } from '../geom.js';

const ALU = '#e4e6e4', ALU2 = '#c3c8c8', STEEL = '#a9b0b1', DARK = '#3a4043', STONE = '#c2b5a0', STONE2 = '#b0a28d', STEP = '#cfc6b4', WHITE = '#f0efe9', NET = '#d9dcda', ORANGE = '#d9622b', FENCE = '#2f3436', GREEN = '#1f4d3a', SHED = '#a9bfa6', SHEDW = '#d5d0c2', LENS = '#f4f1dc';
const UP = [0, 1, 0], V = (p, y) => [p[0], y, p[1]], FIELD = 2.63, WALK = 3.4;
const frame = (o, a, b) => (u, v) => [o[0] + a[0] * u + b[0] * v, o[1] + a[1] * u + b[1] * v];
const F = frame([-374.2, 364.3], [.9253, -.3793], [.3793, .9253]);       // field: along (east goal +), across (south +)
const W = frame([-406, 424.2], [.9265, -.3763], [.3763, .9265]);         // stone edge: along, behind
const G = frame([-373, 414], [.9285, -.3714], [.3714, .9285]);           // grandstand: along, up the rows
const ROWS = 14, seatY = r => 3.87 + .21 * r, rowV = r => .9 + .61 * r, AISLES = [[8, 9.3], [26.6, 27.9]], BOX = [15.6, 21.4, 6.05, 9.4];

// turf outline (aerial view)
const TURF = [[-329, 308.2], [-321, 311.5], [-314, 320], [-307, 336], [-301, 350], [-299.5, 358], [-300, 364], [-303.5, 373], [-310, 379], [-320, 384], [-335.4, 390.3], [-387.4, 410.6], [-407.4, 419.1], [-419.4, 420.4], [-427.4, 417], [-434.4, 408.5],
  [-441.4, 392.6], [-447.4, 378.6], [-448.9, 370.6], [-448.4, 364.6], [-444.9, 355.6], [-438.4, 349.5], [-413, 338.3], [-361, 318], [-341, 309.5]];

const HALF = [84, 47], FACE = .13; // the picture covers the field frame +-84 x +-47 m; the strip below it holds the scoreboard's face
function picture(small) {
  const w = small ? 2048 : 4096, s = w / (HALF[0] * 2), h = Math.round(HALF[1] * 2 * s), c = document.createElement('canvas'); c.width = w; c.height = Math.round(h * (1 + FACE)); const g = c.getContext('2d');
  const inv = ([x, z]) => { const a = x + 374.2, b = z - 364.3; return [(a * .9253 - b * .3793 + HALF[0]) * s, (a * .3793 + b * .9253 + HALF[1]) * s]; };
  let seed = 5; const r = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
  g.fillStyle = '#8f8a86'; g.fillRect(0, 0, w, h);
  const spots = (n, cols, a, z) => { for (let i = 0; i < n; i++) { g.globalAlpha = a * (.4 + r()); g.fillStyle = cols[i % cols.length]; const q = z * (.5 + r()) * s; g.beginPath(); g.ellipse(r() * w, r() * h, q * 1.8, q, r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; };
  spots(260, ['#7f7b79', '#a09a92', '#989088'], .16, 2.2);
  const turf = () => { g.beginPath(); const p = TURF.map(inv), n = p.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; g.moveTo(...m(p[n - 1], p[0])); p.forEach((q, i) => g.quadraticCurveTo(...q, ...m(q, p[(i + 1) % n]))); g.closePath(); };
  g.save(); turf(); g.lineWidth = .3 * s; g.strokeStyle = '#d2ccbf'; g.stroke(); g.clip(); g.fillStyle = '#547a3f'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 37; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,190,.035)' : 'rgba(0,40,20,.05)'; g.fillRect(i * 4.57 * s, 0, 4.57 * s, h); } // the rolls the turf was laid in
  spots(220, ['#3f6a34', '#5d8743', '#49733a'], .13, 3);
  const X = u => (u + HALF[0]) * s, Z = v => (v + HALF[1]) * s, line = (...p) => { g.beginPath(); p.forEach(([u, v]) => g.lineTo(X(u), Z(v))); g.stroke(); }, arc = (u, v, q, a, b) => { g.beginPath(); g.arc(X(u), Z(v), q * s, a, b); g.stroke(); };
  const pen = (c, m) => { g.strokeStyle = c; g.lineWidth = Math.max(1, m * s); };
  pen('#2b4a68', .1); // lacrosse, dark blue
  line([-54.9, -29.9], [54.9, -29.9], [54.9, 29.9], [-54.9, 29.9], [-54.9, -29.9]); for (const u of [-18, 18]) line([u, -29.9], [u, 29.9]); for (const v of [-18, 18]) line([-9, v], [9, v]);
  for (const k of [-1, 1]) { arc(42.9 * k, 0, 3, 0, 7); const a0 = k > 0 ? Math.PI : 0; arc(42.9 * k, 0, 15, a0 - 1.2, a0 + 1.2); arc(42.9 * k, 0, 11, a0 - .75, a0 + .75); for (const t of [-.75, .75]) line([42.9 * k + Math.cos(a0 + t) * 3, Math.sin(a0 + t) * 3], [42.9 * k + Math.cos(a0 + t) * 11, Math.sin(a0 + t) * 11]); }
  pen('#e3c04a', .13); // rugby, yellow
  for (const k of [-1, 1]) { line([49.8 * k, -35], [62.5 * k, -35], [62.5 * k, 35], [49.8 * k, 35]); line([27.9 * k, -35], [27.9 * k, 35]); for (const v of [-11.3, 0, 11.3]) line([10 * k, v - 2.4], [10 * k, v + 2.4]); }
  for (const u of [-44.8, -27.9, -10, 0, 10, 27.9, 44.8]) for (const v of [-30, -20, 20, 30]) { line([u - 2.5, v], [u + 2.5, v]); if (Math.abs(u) === 10 || Math.abs(u) > 40) line([u, v - 2.5], [u, v + 2.5]); }
  pen('#f3f2ea', .13); // soccer, white
  line([-49.8, -35], [49.8, -35], [49.8, 35], [-49.8, 35], [-49.8, -35]); line([0, -35], [0, 35]); arc(0, 0, 9.15, 0, 7);
  for (const k of [-1, 1]) {
    line([49.8 * k, -20.15], [33.3 * k, -20.15], [33.3 * k, 20.15], [49.8 * k, 20.15]); line([49.8 * k, -9.16], [44.3 * k, -9.16], [44.3 * k, 9.16], [49.8 * k, 9.16]);
    const a = Math.acos(5.5 / 9.15), a0 = k > 0 ? Math.PI : 0; arc(38.8 * k, 0, 9.15, a0 - a, a0 + a); g.beginPath(); g.arc(X(38.8 * k), Z(0), .13 * s, 0, 7); g.fillStyle = '#f3f2ea'; g.fill();
    for (const j of [-1, 1]) { const q = k > 0 ? (j > 0 ? Math.PI : Math.PI / 2) : (j > 0 ? -Math.PI / 2 : 0); arc(49.8 * k, 35 * j, 1, q, q + Math.PI / 2); }
  }
  g.restore();
  for (let i = 0; i < (small ? 260 : 700); i++) { const a = r() * 6.283, q = 1 - Math.pow(r(), 2) * .28; g.fillStyle = ['#d9822b', '#c8502a', '#e0ac38', '#9c6a35'][i % 4]; const z = (.05 + r() * .06) * s; g.save(); g.translate(X(Math.cos(a) * 80 * q), Z(Math.sin(a) * 43 * q)); g.rotate(r() * 6); g.fillRect(-z, -z * .7, z * 2, z * 1.4); g.restore(); } // a few blown leaves
  // scoreboard face, 9.6 x 6 m squeezed into the strip
  const H = c.height - h, y = v => h + v * H, x = v => v * w * .5; g.fillStyle = '#16382b'; g.fillRect(0, h, w * .5, H); g.fillStyle = '#0f1512'; g.fillRect(x(.29), y(.2), x(.42), y(.72) - h); g.strokeStyle = '#e8e6da'; g.lineWidth = H * .012; g.strokeRect(x(.29), y(.2), x(.42), y(.72) - h);
  const text = (t, u, v, z, col, font = 'Arial Narrow, Arial, sans-serif') => { g.save(); g.translate(x(u), y(v)); g.scale(w * .5 / 9.6 / (H / 6), 1); g.font = `bold ${z * H}px ${font}`; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, 0); g.restore(); };
  text('JUSTIN CHIU STADIUM', .5, .1, .064, '#f3f0e2'); text('HOME', .145, .34, .085, '#f3f0e2'); text('GUEST', .855, .34, .085, '#f3f0e2');
  for (const u of [.145, .855]) { g.fillStyle = '#0f1512'; g.fillRect(x(u - .085), y(.44), x(.17), H * .3); text('0', u, .6, .27, '#ffb338', 'Courier New, monospace'); } text('45:00', .5, .5, .19, '#ffb338', 'Courier New, monospace'); text('1', .5, .78, .14, '#ffb338', 'Courier New, monospace');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false; return { t, cut: h / c.height };
}
const picMaterial = map => new THREE.ShaderMaterial({ uniforms: { ...U, uMap: { value: map } },
  vertexShader: 'varying vec3 vWorld, vN; varying vec2 vUv; void main() { vWorld = position; vN = normal; vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
  fragmentShader: `${LIGHT}${FOG} varying vec3 vWorld, vN; varying vec2 vUv; uniform sampler2D uMap; void main() { vec3 n = normalize(vN); gl_FragColor = vec4(fog(twoTone(texture2D(uMap, vUv).rgb, n, sunVis(vWorld, n)), vWorld), 1.0);\n#include <colorspace_fragment>\n}` });

export function buildStadium({ building, material, data, heightAt }) {
  const K = new Kit(), solids = [], solid = (ring, base, top) => solids.push({ rings: [ringOut(ring)], base, top }), rng = (() => { let s = 77; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
  const thin = (a, b, base, top, t = .3) => { const n = Kit.out(a, b), P = (p, d) => [p[0] + n[0] * d, p[1] + n[2] * d]; solid([P(a, t), P(b, t), P(b, -t), P(a, -t)], base, top); };
  const block = (C, u0, u1, v0, v1, y0, y1, col, top = col, kind) => K.prism([C(u0, v0), C(u1, v0), C(u1, v1), C(u0, v1)], y0, y1, col, top, kind);
  const post = (p, y0, y1, w, col, n = 6) => K.prism(Array.from({ length: n }, (_, i) => [p[0] + Math.cos(i / n * 6.283) * w / 2, p[1] + Math.sin(i / n * 6.283) * w / 2]), y0, y1, col);

  // ---- stone edge, broken by three flights of steps
  const GAPS = [[16, 22], [49.2, 55.2], [82.5, 88.5]];
  for (const [a, b] of [[-.5, 16], [22, 49.2], [55.2, 82.5], [88.5, 102]]) {
    for (let u = a; u < b - .05;) { let L = Math.min(b - u, 1.5 + rng() * 1.3); if (b - u - L < .8) L = b - u; const h = 3.44 + rng() * .07, f = -.06 + rng() * .1, k = 1.35 + rng() * .25; block(W, u + .02, u + L - .02, f, k, FIELD - .3, h, rng() < .5 ? STONE : STONE2, STONE, RUBBLE); u += L; }
    block(W, a + .03, b - .03, .12, 1.3, FIELD - .3, 3.41, STONE2); // fills the joints
    thin(W(a, .3), W(b, .3), FIELD, 3.5);
  }
  for (const [a, b, h] of [[-2.2, -.52, 3.22], [-3.6, -2.24, 2.95], [102.02, 103.6, 3.2]]) block(W, a, b, 0, 1.4, FIELD - .3, h, STONE2, STONE, RUBBLE); // the wall steps down into the bank at both ends
  for (const [a, b] of GAPS) for (let i = 0; i < 4; i++) block(W, a, b, -.35 + i * .42, i === 3 ? 1.7 : .12 + i * .42, FIELD - .2, FIELD + .195 * (i + 1), STEP, STEP, RUBBLE);

  // ---- grandstand: aluminium planks on an open frame
  const S = [[.2, AISLES[0][0]], [AISLES[0][1], AISLES[1][0]], [AISLES[1][1], 35.8]];
  for (let r = 0; r < ROWS; r++) {
    const v = rowV(r), y = seatY(r), t = y - .42; block(G, .2, 35.8, v, v + .6, t - .06, t, ALU2);
    if (r) { K.wall(G(.2, v + .01), G(35.8, v + .01), t - .22, t - .05, ALU2); K.wall(G(35.8, v + .04), G(.2, v + .04), t - .22, t - .05, ALU2); }
    for (const [a, b] of S) for (const [c, d] of a === AISLES[0][1] && r > 7 ? [[a, BOX[0] - .1], [BOX[1] + .1, b]] : [[a, b]]) block(G, c, d, v + .32, v + .58, y - .05, y, ALU);
    for (const [a, b] of AISLES) { block(G, a, b, v + .3, v + .6, t, t + .1, ALU2); K.beam(V(G(a, v + .3), t + .1), V(G(b, v + .3), t + .1), .05, .04, '#e0b63c'); }
  }
  for (let u = .4; u <= 35.7; u += 3.93) { // raking frames
    const a = V(G(u, 1), 3.35), b = V(G(u, 9.4), seatY(13) - .62); K.beam(a, b, .1, .16, STEEL);
    for (const v of [3.4, 6.2, 9.3]) K.beam(V(G(u, v), WALK - .3), V(G(u, v), 3.35 + (v - 1) * .333), .09, .09, STEEL);
    K.beam(V(G(u, 6.2), WALK + .1), V(G(u, 9.3), 5.9), .06, .06, STEEL);
  }
  const rail = (p, y0, q, y1, n) => { for (const h of [.45, .8, 1.12]) K.beam(V(p, y0 + h), V(q, y1 + h), .05, .05, ALU2); for (let i = 0; i <= n; i++) { const k = i / n, m = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k], y = y0 + (y1 - y0) * k; K.beam(V(m, y - .1), V(m, y + 1.12), .06, .06, ALU2); } };
  const topY = seatY(13) - .42; rail(G(.1, 9.5), topY, G(35.9, 9.5), topY, 18); thin(G(.1, 9.6), G(35.9, 9.6), 5.4, topY + 1.1, .15);
  for (const u of [.1, 35.9]) { rail(G(u, 2.2), 3.9, G(u, 9.5), topY, 4); for (const [a, b] of [[2.2, 4.6], [4.6, 7], [7, 9.5]]) thin(G(u, a), G(u, b), 3.4, 3.45 + (b - .9) * .344 + .6, .12); }
  // press box on the top rows, with a railed camera deck on its roof
  { const [a, b, c, d] = BOX, y = seatY(8) - .45, q = 9.27; block(G, a, b, c, d, y, q, '#5b6664', '#4a5250', RIB); block(G, a - .2, b + .2, c - .35, d + .15, q - .16, q, DARK, '#4a5250');
    K.glazing(G(a + .3, c), G(b - .3, c), 7.05, 8.75, { glass: '#4d6670', frame: DARK, bay: 1.05, push: .04 }); for (const [p, r] of [[G(a, d - 1.4), G(a, c + .3)], [G(b, c + .3), G(b, d - 1.4)]]) K.glazing(p, r, 7.05, 8.75, { glass: '#4d6670', frame: DARK, bay: 1, push: .04 });
    const R = [G(a, c - .2), G(b, c - .2), G(b, c + 1.6), G(a, c + 1.6)]; R.forEach((p, i) => { const n = R[(i + 1) % 4]; for (const h of [.6, 1.2]) K.beam(V(p, q + h), V(n, q + h), .05, .05, ALU2); K.beam(V(p, q), V(p, q + 1.2), .06, .06, ALU2); });
    block(G, b, b + 1.8, 7.4, 9.4, topY - .1, topY, ALU2); solid([G(a, c), G(b, c), G(b, d), G(a, d)], 5.2, q + .2); }
  // the small stand to the east
  { const C = frame([-326, 401.9], [.9285, -.3714], [.3714, .9285]); for (let r = 0; r < 4; r++) { block(C, 0, 4.4, r * .62, r * .62 + .3, 3.85 + r * .24 - .05, 3.85 + r * .24, ALU); if (r) block(C, 0, 4.4, r * .62 - .3, r * .62, 3.42 + r * .24 - .05, 3.42 + r * .24, ALU2); } for (const u of [.3, 2.2, 4.1]) { K.beam(V(C(u, .1), 3.6), V(C(u, 2.1), 4.45), .07, .07, STEEL); for (const v of [.15, 2.1]) K.beam(V(C(u, v), 3.2), V(C(u, v), v < 1 ? 3.8 : 4.52), .07, .07, STEEL); } solid([C(0, 0), C(4.4, 0), C(4.4, 2.2), C(0, 2.2)], 3.3, 4.6); }

  // ---- scoreboard: a broad panel with a raised middle (scan: 9.6 m wide, top 10.3 m and 11.5 m)
  const B = frame([-313, 295.5], [.927, .375], [-.375, .927]), gy = heightAt(-308, 297.4);
  block(B, 0, 9.7, -.15, .15, 5.5, 10.3, GREEN); block(B, 2.7, 7.2, -.95, .15, 10.3, 11.5, GREEN); block(B, 2.7, 7.2, -.6, -.15, 5.5, 10.3, GREEN);
  for (const u of [.9, 3.5, 6.2, 8.8]) { block(B, u - .17, u + .17, -.5, -.16, gy - .5, 10, '#55606a'); block(B, u - .45, u + .45, -.8, .15, gy - .4, gy + .25, '#cfc8ba'); } block(B, .5, 9.2, -.45, -.2, 5.1, 5.45, '#5f7f9a');
  solid([B(.4, -.8), B(9.3, -.8), B(9.3, .15), B(.4, .15)], gy, 5);
  // ---- light masts, about 24 m tall
  for (const [x, z, ax] of [[-356.5, 303, 1], [-430.2, 333, 1], [-390.3, 430.2, -1], [-316, 399.5, -1]]) {
    const y = heightAt(x, z); post([x, z], y - .4, y + .7, .62, STEP, 8); K.beam([x, y + .3, z], [x, 26.4, z], .34, .34, STEEL, 0, .18, .18); post([x, z], 5.4, 6.3, .5, STEEL);
    const E = frame([x, z], [.9253, -.3793], [.3793 * ax, .9253 * ax]);
    for (const [h, n] of [[26.4, 4], [25.1, 3]]) { K.beam(V(E(-n * .5, .15), h), V(E(n * .5, .15), h), .1, .12, STEEL); for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * .95, p = V(E(u, .2), h + .2), q = V(E(u, .75), h - .1); K.beam(p, q, .34, .34, DARK, 0, .66, .6); const r = V(E(u, .77), h - .11); K.beam(q, r, .56, .5, LENS); } }
    solid([[x - .3, z - .3], [x + .3, z - .3], [x + .3, z + .3], [x - .3, z + .3]], y, 27);
  }
  // ---- goals
  const goal = (p, along, back, w, h, d, col, t = .12, y = FIELD, net = 5) => { // p: middle of the goal line; back: which way the net goes
    const P = (a, b) => [p[0] + along[0] * a + back[0] * b, p[1] + along[1] * a + back[1] * b], bar = (a, b, k = t, c = col) => K.beam(a, b, k, k, c), L = -w / 2, R = w / 2, up = d * .38;
    bar(V(P(L, 0), y), V(P(L, 0), y + h)); bar(V(P(R, 0), y), V(P(R, 0), y + h)); bar(V(P(L, 0), y + h), V(P(R, 0), y + h));
    for (const s of [L, R]) { bar(V(P(s, 0), y + h), V(P(s, up), y + h), t * .6); bar(V(P(s, up), y + h), V(P(s, d), y + .05), t * .6); bar(V(P(s, 0), y + .05), V(P(s, d), y + .05), t * .7); } bar(V(P(L, d), y + .05), V(P(R, d), y + .05), t * .7); bar(V(P(L, up), y + h), V(P(R, up), y + h), t * .5);
    for (let i = 1; i < net * 2; i++) { const s = L + w * i / net / 2; bar(V(P(s, up), y + h), V(P(s, d), y + .05), .025, NET); } for (let i = 1; i < net; i++) { const k = i / net; bar(V(P(L, up + (d - up) * k), y + h * (1 - k)), V(P(R, up + (d - up) * k), y + h * (1 - k)), .025, NET); }
    for (const s of [L, R]) thin(P(s, 0), P(s, d), y, y + h, .06); thin(P(L, d), P(R, d), y, y + 1.4, .06);
  };
  const E = [.9253, -.3793], N = [.3793, .9253], neg = a => [-a[0], -a[1]];
  goal(F(49.95, 0), N, E, 7.32, 2.44, 2, WHITE); goal(F(-49.95, 0), N, neg(E), 7.32, 2.44, 2, WHITE);
  goal([-345.7, 330], E, neg(N), 3.2, 2, 1.4, WHITE, .09); goal([-329.5, 369.3], E, N, 3.2, 2, 1.4, WHITE, .09);
  goal([-327.2, 342.6], N, E, 1.83, 1.83, 1.9, ORANGE, .06, FIELD, 4); goal([-444, 380.5], N, neg(E), 1.83, 1.83, 1.9, ORANGE, .06, FIELD, 4);
  goal([-309.7, 339.5], N, E, 7.32, 2.44, 1.8, WHITE); for (const [x, z] of [[-307.8, 317], [-304.3, 328]]) goal([x, z], N, E, 7.32, 2.44, 1.8, WHITE, .12, heightAt(x + 1, z));
  // ---- team benches
  for (const [x, z] of [[-380.3, 326.5], [-413, 339]]) { const C = frame([x, z], E, N); block(C, -2.2, 2.2, -.18, .18, FIELD + .4, FIELD + .46, WHITE); for (const u of [-1.8, 0, 1.8]) block(C, u - .05, u + .05, -.15, .15, FIELD, FIELD + .4, ALU2); solid([C(-2.2, -.2), C(2.2, -.2), C(2.2, .2), C(-2.2, .2)], FIELD, FIELD + .6); }

  // ---- black chain-link fence, 1.15 m high
  for (const run of [[[-311, 304], [-337, 302.9], [-345, 305.1], [-361, 311.1], [-395, 325], [-432, 340.2], [-438, 343], [-444, 347], [-449.6, 353.7], [-453.8, 364.8], [-457, 377], [-453.5, 385], [-446, 404], [-442, 414], [-437, 423], [-425, 427.5], [-407, 432.3]], [[-309, 309.5], [-299, 333], [-286, 362]]]) {
    for (let i = 0; i + 1 < run.length; i++) { const a = run[i], b = run[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 3)), at = k => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n];
      for (let k = 0; k < n; k++) { const p = at(k), q = at(k + 1), y0 = heightAt(...p), y1 = heightAt(...q); K.beam(V(p, y0 - .2), V(p, y0 + 1.18), .07, .07, FENCE); K.beam(V(p, y0 + 1.13), V(q, y1 + 1.13), .05, .05, FENCE); for (const h of [.12, .37, .62, .87]) K.beam(V(p, y0 + h), V(q, y1 + h), .02, .02, FENCE); }
      thin(a, b, Math.min(heightAt(...a), heightAt(...b)), Math.max(heightAt(...a), heightAt(...b)) + 1.15, .12); }
    const e = run.at(-1); K.beam(V(e, heightAt(...e) - .2), V(e, heightAt(...e) + 1.18), .07, .07, FENCE);
  }
  // ---- equipment shed
  { const C = frame([-402.5, 432.9], [.95, .31], [-.31, .95]), y = 3, e = 5.15, t = 6.2, a = 3, b = 2.05; block(C, -a, a, -b, b, y - .4, e, SHEDW, SHEDW, BOARD);
    for (const k of [-1, 1]) K.quad(V(C(-a - .3, (b + .3) * k), e - .1), V(C(a + .3, (b + .3) * k), e - .1), V(C(a + .3, 0), t), V(C(-a - .3, 0), t), UP, SHED, RIB); for (const k of [-1, 1]) { K.tri(V(C(a * k, -b), e), V(C(a * k, b), e), V(C(a * k, 0), t - .1), [.95 * k, 0, .31 * k], SHEDW, BOARD); }
    K.wall(C(1.3, -b), C(-.9, -b), y, y + 1.95, '#6f7f74', RIB, .04); K.wall(C(-1.3, -b), C(1.3, -b), y, y + 1.95, '#6f7f74', RIB, .04); solid([C(-a, -b), C(a, -b), C(a, b), C(-a, b)], y, t); }

  // ---- the turf, track and scoreboard face: one picture, one draw call
  const small = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1 && innerWidth < 900, { t, cut } = picture(small), P = [], M = [], Q = [], ring = toPts(data.flats[0].ring);
  for (const f of THREE.ShapeUtils.triangulateShape(ring.map(p => new THREE.Vector2(...p)), [])) { const [a, b, c] = f.map(i => ring[i]), flip = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
    for (const p of flip ? [a, c, b] : [a, b, c]) { const x = p[0] + 374.2, z = p[1] - 364.3; P.push(p[0], FIELD, p[1]); M.push(0, 1, 0); Q.push((x * .9253 - z * .3793 + HALF[0]) / HALF[0] / 2, (x * .3793 + z * .9253 + HALF[1]) / HALF[1] / 2 * cut); } }
  const face = (u0, u1, y0, y1, s0, s1, t0, t1) => { for (const [u, y, s, v] of [[u0, y0, s0, t1], [u1, y0, s1, t1], [u1, y1, s1, t0], [u0, y0, s0, t1], [u1, y1, s1, t0], [u0, y1, s0, t0]]) { const p = B(u, .17); P.push(p[0], y, p[1]); M.push(-.375, 0, .927); Q.push(s / 2, cut + (1 - cut) * v); } };
  face(0, 9.7, 5.5, 10.3, 0, 1, .2, 1); face(2.7, 7.2, 10.3, 11.5, .27, .73, 0, .2);
  const g = new THREE.BufferGeometry(); for (const [n, a, k] of [['position', P, 3], ['normal', M, 3], ['uv', Q, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, k)); g.computeBoundingSphere();
  const group = new THREE.Group(); group.add(K.mesh(material), new THREE.Mesh(g, picMaterial(t))); group.userData.solids = solids;
  building.clears = [[-454, 305, -300, 421, 40], [-359, 300.5, -353.5, 306, 40], [-433, 330, -427, 336, 40], [-393, 427.5, -387.5, 433, 40], [-318.7, 397, -313.3, 402.5, 40], [-330, 398, -321, 406, 5], [-314, 294.4, -302.8, 300.4, 12.5], [-406.5, 429.5, -398.5, 436, 7], [-312, 312, -300, 343, 4]];
  for (let u = 0; u < 36; u += 4) { const q = [G(u, .5), G(u + 4, .5), G(u, 9.3), G(u + 4, 9.3)], x = q.map(p => p[0]), z = q.map(p => p[1]); building.clears.push([Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z), 9]); }
  return group;
}

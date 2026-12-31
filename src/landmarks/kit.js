// kit.js: the few shapes every hand-built landmark is made from. Points on the ground are [x, z] in local metres,
// heights are absolute. Everything lands in one merged mesh: one draw call per landmark.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const PANES = []; // every wall of glass, so reflect.js can turn the nearest one into a real mirror
export const PLAIN = 0, RUBBLE = 1, GLASS = 2, BOARD = 3, RIB = 4, PLANK = 5; // surface kinds, drawn by the LANDMARK part of look.js

export class Kit {
  constructor() { this.P = []; this.N = []; this.C = []; this.K = []; }
  tri(a, b, c, n, col, kind = PLAIN) { // n: any vector on the side that should face out
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const L = Math.hypot(...m); if (L < 1e-6) return;
    const s = (m[0] * n[0] + m[1] * n[1] + m[2] * n[2] < 0 ? -1 : 1) / L; m = m.map(v => v * s);
    const k = new THREE.Color(col);
    for (const p of s < 0 ? [a, c, b] : [a, b, c]) { this.P.push(...p); this.N.push(...m); this.C.push(k.r, k.g, k.b); this.K.push(kind); }
  }
  quad(a, b, c, d, n, col, kind) { this.tri(a, b, c, n, col, kind); this.tri(a, c, d, n, col, kind); }

  // a wall from a to b; the outside is on the same side as for map footprints
  static out(a, b) { const x = b[0] - a[0], z = b[1] - a[1], L = Math.hypot(x, z) || 1; return [z / L, 0, -x / L]; }
  wall(a, b, y0, y1, col, kind, push = 0) {
    const n = Kit.out(a, b), P = (p, y) => [p[0] + n[0] * push, y, p[1] + n[2] * push];
    this.quad(P(a, y0), P(b, y0), P(b, y1), P(a, y1), n, col, kind);
  }
  cap(ring, y, col, kind = PLAIN, up = 1) {
    const v = ring.map(p => new THREE.Vector2(p[0], p[1]));
    for (const t of THREE.ShapeUtils.triangulateShape(v, [])) this.tri(...t.map(i => [ring[i][0], y, ring[i][1]]), [0, up, 0], col, kind);
  }
  prism(ring, y0, y1, side, top = side, kind = PLAIN) {
    const r = ringOut(ring); r.forEach((a, i) => this.wall(a, r[(i + 1) % r.length], y0, y1, side, kind));
    this.cap(r, y1, top); this.cap(r, y0, side, PLAIN, -1);
  }
  // a box whose centre line runs from a to b (3D points), w wide, h tall, centred
  beam(a, b, w, h, col, kind = PLAIN, w1 = w, h1 = h) {
    const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
    const s = Math.abs(d.y) > .99 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(-d.z, 0, d.x).normalize(), u = new THREE.Vector3().crossVectors(s, d);
    const at = (p, i, j, W, H) => [0, 1, 2].map(k => p[k] + s.getComponent(k) * i * W / 2 + u.getComponent(k) * j * H / 2), Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const A = Q.map(q => at(a, ...q, w, h)), B = Q.map(q => at(b, ...q, w1, h1));
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, q = [Q[i][0] + Q[j][0], Q[i][1] + Q[j][1]]; this.quad(A[i], A[j], B[j], B[i], [0, 1, 2].map(k => s.getComponent(k) * q[0] + u.getComponent(k) * q[1]), col, kind); }
    this.quad(...A, [-d.x, -d.y, -d.z], col, kind); this.quad(...B, [d.x, d.y, d.z], col, kind);
  }
  // a flat polygon standing in the wall a-b, `pts` as [metres along, height], `thick` deep and `push` metres proud
  panel(a, b, pts, col, kind, thick = .4, push = .3) {
    const n = Kit.out(a, b), L = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
    const P = ([u, y], d) => [a[0] + t[0] * u + n[0] * d, y, a[1] + t[1] * u + n[2] * d], v = pts.map(p => new THREE.Vector2(...p));
    for (const f of THREE.ShapeUtils.triangulateShape(v, [])) this.tri(...f.map(i => P(pts[i], push)), n, col, kind);
    const cw = THREE.ShapeUtils.area(v) < 0;
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], du = q[0] - p[0], dy = q[1] - p[1], s = cw ? -1 : 1;
      this.quad(P(p, push), P(q, push), P(q, push - thick), P(p, push - thick), [t[0] * dy * s, -du * s, t[1] * dy * s], col, kind); });
  }
  // glass with thin mullions every `bay` metres and optional transoms (heights), standing `push` proud of a-b
  glazing(a, b, y0, y1, { glass = '#46606c', frame = '#3b3d40', bay = 1.6, bars = [], push = 0, w = .09 } = {}) {
    this.wall(a, b, y0, y1, glass, GLASS, push); PANES.push({ a, b, y0, y1, push });
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / bay)), at = u => [a[0] + (b[0] - a[0]) * u / L, a[1] + (b[1] - a[1]) * u / L];
    for (let i = 0; i <= n; i++) { const u = Math.min(L - w / 2, Math.max(w / 2, L * i / n)); this.wall(at(u - w / 2), at(u + w / 2), y0, y1, frame, PLAIN, push + .05); }
    for (const y of [y0 + w / 2, ...bars, y1 - w / 2]) this.wall(a, b, y - w / 2, y + w / 2, frame, PLAIN, push + .06);
  }
  // a slab hugging an open run of wall points, sticking out `o1` metres (from `o0`), corners mitred
  ledge(line, o0, o1, y0, y1, col, { top = col, under = col, kind = PLAIN } = {}) {
    const A = offset(line, o0), B = offset(line, o1), e = line.length - 1, V = (p, y) => [p[0], y, p[1]];
    for (let i = 0; i < e; i++) {
      this.quad(V(A[i], y1), V(A[i + 1], y1), V(B[i + 1], y1), V(B[i], y1), [0, 1, 0], top); this.quad(V(A[i], y0), V(A[i + 1], y0), V(B[i + 1], y0), V(B[i], y0), [0, -1, 0], under);
      this.wall(B[i], B[i + 1], y0, y1, col, kind);
    }
    for (const [i, j] of [[0, 1], [e, e - 1]]) this.quad(V(A[i], y0), V(B[i], y0), V(B[i], y1), V(A[i], y1), [line[i][0] - line[j][0], 0, line[i][1] - line[j][1]], col, kind);
  }
  mesh(material) {
    const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute;
    g.setAttribute('position', new F(this.P, 3)); g.setAttribute('normal', new F(this.N, 3)); g.setAttribute('color', new F(this.C, 3)); g.setAttribute('aKind', new F(this.K, 1));
    g.computeBoundingSphere(); return new THREE.Mesh(g, material);
  }
}

// wind a ring the way map footprints are wound, so Kit.out points away from the solid
export function ringOut(r) { let s = 0; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; s += p[0] * q[1] - q[0] * p[1]; }); return s > 0 ? r : [...r].reverse(); }

// shift an open line of points outward by d metres, mitred at the corners
export function offset(line, d) {
  return line.map((p, i) => {
    const n1 = Kit.out(line[Math.max(0, i - 1)], line[Math.max(1, i)]), n2 = i < line.length - 1 ? Kit.out(p, line[i + 1]) : n1;
    const m = [n1[0] + n2[0], n1[2] + n2[2]], L = Math.hypot(...m) || 1, k = d / Math.max(.4, (m[0] * n1[0] + m[1] * n1[2]) / L);
    return [p[0] + m[0] / L * k, p[1] + m[1] / L * k];
  });
}

// a weathered picnic table on the ground at height y, turned by w; returns its outline for collision
export function picnic(K, x, y, z, w) {
  const d = [Math.cos(w), -Math.sin(w)], n = [-d[1], d[0]], P = (u, v, h) => [x + d[0] * u + n[0] * v, y + h, z + d[1] * u + n[1] * v];
  K.beam(P(-.95, 0, .75), P(.95, 0, .75), .8, .07, '#b9b2a4'); for (const v of [-.72, .72]) K.beam(P(-.95, v, .45), P(.95, v, .45), .28, .06, '#b9b2a4');
  for (const u of [-.65, .65]) { K.beam(P(u, -.72, .39), P(u, .72, .39), .07, .1, '#8f8778'); for (const v of [-.42, .42]) K.beam(P(u, v * 1.5, -.18), P(u, v * .5, .72), .07, .09, '#8f8778'); }
  return [P(-.95, -.85, 0), P(-.95, .85, 0), P(.95, .85, 0), P(.95, -.85, 0)].map(p => [p[0], p[2]]);
}

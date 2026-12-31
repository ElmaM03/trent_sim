// crowd.js: the students. One low-poly body with every hairstyle in it, drawn many times in a single call; the vertex shader
// picks each person's hair, colours and pose and swings their limbs. Some walk the real mapped paths near you, some stand and talk.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, LIGHT, FOG } from './look.js';
import { rng, Grid } from './geom.js';
import { STUDENTS, HELLOS } from './students.js';

const SKIN = ['#f0c6a4', '#e3b08c', '#b97f57', '#6f4630', '#8d5a3b'], HAIR = ['#2b211c', '#4a3328', '#7a4f2c', '#b98a4a', '#1d1a1c', '#8c3f22'], TOPS = ['#b8452f', '#3d5a80', '#6a8f4e', '#d9a441', '#7a4b8c', '#2f6b4a', '#8c5637', '#46708a', '#c9bfa8', '#54585f'], LEGS = ['#3f556f', '#2e3440', '#5b5046', '#6d6f73', '#39445a'], BAGS = ['#8c5637', '#2f4a5a', '#7d2f2f', '#4d5a3a', '#3a3a3f'];
const POSE = { idle: 0, phone: 1, book: 2, wave: 3 };

// part: 0 body, 1/2 thighs, 3/4 shins, 5/6 upper arms, 7/8 forearms, 9 head. slot: 0 skin, 1 top, 2 legs, 3 hair, 4 bag and hat, 5 dark, 6 paper.
// only: 0 everyone, 1-4 that hairstyle, 5 toque, 6 no toque, 7 glasses, 8 phone, 9 book, 10 bag
function person() {
  const out = [], add = (g, part, slot, only = 0) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([part, slot, only], i * 3); g.setAttribute('aId', new THREE.BufferAttribute(a, 3)); out.push(g); };
  const cap = (r, h, x, y, z) => new THREE.CapsuleGeometry(r, h, 2, 8).translate(x, y, z), ball = (r, x, y, z, sy = 1, w = 10, h = 7) => new THREE.SphereGeometry(r, w, h).scale(1, sy, 1).translate(x, y, z), box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  add(new THREE.CylinderGeometry(.16, .195, .52, 12).scale(1, 1, .74).translate(0, 1.07, 0), 0, 1); add(ball(.165, 0, 1.32, 0, .55), 0, 1); add(new THREE.CylinderGeometry(.17, .165, .1, 12).scale(1, 1, .8).translate(0, .82, 0), 0, 2); add(new THREE.CylinderGeometry(.055, .06, .12, 8).translate(0, 1.42, 0), 0, 0);
  add(ball(.145, 0, 1.58, 0, 1.12, 14, 10), 9, 0); for (const s of [-1, 1]) { add(ball(.017, s * .052, 1.59, -.137, 1.25, 6, 5), 9, 5); add(ball(.028, s * .143, 1.575, .005, 1.2, 6, 5), 9, 0); add(box(.042, .008, .01, s * .053, 1.632, -.136), 9, 3); } add(ball(.019, 0, 1.56, -.15, 1, 6, 5), 9, 0); add(box(.045, .009, .01, 0, 1.512, -.137), 9, 5);
  add(new THREE.SphereGeometry(.158, 12, 7, 0, 6.2832, 0, 1.6).rotateX(.28).translate(0, 1.605, .012), 9, 3, 6); add(ball(.15, 0, 1.56, .032, 1.0), 9, 3); // the back of the head
  add(ball(.06, .05, 1.71, -.06, .7), 9, 3, 1); add(cap(.105, .16, 0, 1.45, .085).scale(1.15, 1, .8), 9, 3, 2); add(ball(.075, 0, 1.79, .05), 9, 3, 3); // short, long, bun
  add(new THREE.SphereGeometry(.172, 12, 9, 0, 6.2832, 0, 2.1).rotateX(.62).translate(0, 1.592, .012), 9, 4, 4); add(new THREE.CylinderGeometry(.09, .185, .2, 12).translate(0, 1.42, .01), 9, 4, 4); // headscarf
  add(new THREE.SphereGeometry(.166, 12, 7, 0, 6.2832, 0, 1.5).translate(0, 1.63, .005), 9, 4, 5); add(new THREE.CylinderGeometry(.169, .168, .055, 12).translate(0, 1.645, .005), 9, 6, 5); add(ball(.04, 0, 1.81, .005, 1, 6, 5), 9, 6, 5);
  for (const s of [-1, 1]) { add(new THREE.TorusGeometry(.034, .006, 4, 10).translate(s * .053, 1.592, -.15), 9, 5, 7); } add(box(.03, .007, .007, 0, 1.597, -.153), 9, 5, 7);
  add(cap(.12, .2, 0, 1.12, .2).scale(1.1, 1, .85), 0, 4, 10); for (const s of [-1, 1]) add(box(.035, .36, .012, s * .1, 1.17, -.128), 0, 4, 10);
  for (const s of [0, 1]) { const x = s ? .092 : -.092, X = s ? .205 : -.205;
    add(cap(.078, .3, x, .62, 0), 1 + s, 2); add(cap(.062, .28, x, .26, 0), 3 + s, 2); add(box(.11, .09, .25, x, .045, -.04), 3 + s, 5); add(box(.116, .025, .26, x, .012, -.04), 3 + s, 6);
    add(cap(.056, .2, X, 1.2, 0), 5 + s, 1); add(cap(.048, .16, X, .96, 0), 7 + s, 1); add(ball(.05, X, .82, 0, 1.15, 8, 6), 7 + s, 0); }
  add(box(.07, .15, .012, .205, .76, -.055).rotateX(0), 8, 5, 8); add(box(.2, .02, .15, .13, .78, -.05), 8, 4, 9); add(box(.18, .024, .13, .13, .78, -.052), 8, 6, 9);
  return mergeGeometries(out);
}
const material = () => new THREE.ShaderMaterial({ uniforms: { ...U },
  vertexShader: /* glsl */`
    attribute vec3 aId, iC0, iC1, iC2, iC3, iC4; attribute vec4 iA, iB, iV, iD; varying vec3 vCol, vN, vWorld; varying float vSkin;
    // iD: lean back, punch, flying, roll.
    // iA: x, y, z, turn. iB: step phase, step size, pose, size. iV: hair, extras (1 toque, 2 glasses, 4 bag), head turn, clock
    void rx(inout vec3 p, inout vec3 n, vec2 c, float a) { float s = sin(a), k = cos(a); p.yz = c + mat2(k, s, -s, k) * (p.yz - c); n.yz = mat2(k, s, -s, k) * n.yz; }
    void rz(inout vec3 p, inout vec3 n, vec2 c, float a) { float s = sin(a), k = cos(a); p.xy = c + mat2(k, s, -s, k) * (p.xy - c); n.xy = mat2(k, s, -s, k) * n.xy; }
    void ry(inout vec3 p, inout vec3 n, float a) { float s = sin(a), k = cos(a); p.xz = mat2(k, -s, s, k) * p.xz; n.xz = mat2(k, -s, s, k) * n.xz; }
    void main() {
      vec3 p = position, n = normal; float part = aId.x, slot = aId.y, only = aId.z, e = iV.y, toque = mod(e, 2.0), glasses = mod(floor(e / 2.0), 2.0), bag = floor(e / 4.0), pose = iB.z;
      bool show = only < 0.5 || (only < 4.5 && abs(only - iV.x) < 0.5 && !(toque > 0.5 && only < 3.5 && only != 2.0)) || (abs(only - 5.0) < 0.5 && toque > 0.5) || (abs(only - 6.0) < 0.5 && toque < 0.5 && iV.x < 3.5) || (abs(only - 7.0) < 0.5 && glasses > 0.5) || (abs(only - 8.0) < 0.5 && abs(pose - 1.0) < 0.5) || (abs(only - 9.0) < 0.5 && abs(pose - 2.0) < 0.5) || (abs(only - 10.0) < 0.5 && bag > 0.5);
      if (!show || iB.w < 0.01) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
      vSkin = slot < 0.5 ? 1.0 : 0.0; vCol = slot < 0.5 ? iC0 : slot < 1.5 ? iC1 : slot < 2.5 ? iC2 : slot < 3.5 ? iC3 : slot < 4.5 ? iC4 : slot < 5.5 ? vec3(0.03, 0.025, 0.02) : vec3(0.80, 0.74, 0.62);
      float t = iV.w, w = iB.y, side = mod(part, 2.0) > 0.5 ? -1.0 : 1.0, s = sin(iB.x * 6.2832) * w, sway = sin(t * 0.9) * (1.0 - min(1.0, w * 3.0));
      if (part > 0.5 && part < 4.5) { // legs: shins fold at the knee as they come forward
        float th = mix(side * s * 0.62, side * 0.10 - 0.08, iD.z), kn = (1.0 - iD.z) * w * 0.95 * max(0.0, sin(iB.x * 6.2832 * 1.0 + (side > 0.0 ? 1.1 : 4.24)));
        if (part > 2.5) rx(p, n, vec2(0.43, 0.0), -kn); rx(p, n, vec2(0.80, 0.0), th);
      } else if (part > 4.5 && part < 8.5) {
        float up = -side * s * 0.55, el = 0.18 + 0.5 * w, out2 = 0.10; bool right = side > 0.0;
        if (pose > 0.5 && pose < 1.5 && right) { up = 0.55; el = 1.45; out2 = 0.02; }
        if (pose > 1.5 && pose < 2.5) { up = 0.50; el = 1.10; out2 = right ? 0.02 : -0.12; }
        if (pose > 2.5 && right) { float hi = smoothstep(0.2, 0.6, sin(t * 0.55)); up = mix(up, 0.35, hi); el = mix(el, 0.5, hi); out2 = mix(out2, 2.35 + 0.25 * sin(t * 7.0), hi); }
        if (right) { up = mix(up, 1.55, iD.y); el = mix(el, 0.05, iD.y); out2 = mix(out2, -0.15, iD.y); }
        up = mix(up, right ? 3.0 : -0.25, iD.z); el = mix(el, 0.05, iD.z);
        if (part > 6.5) rx(p, n, vec2(1.07, 0.0), el); rx(p, n, vec2(1.32, 0.0), up); rz(p, n, vec2(side * 0.19, 1.32), side * out2);
      } else if (part > 8.5) { p.y -= 1.45; ry(p, n, iV.z); p.y += 1.45; rx(p, n, vec2(1.45, 0.0), (pose > 0.5 && pose < 2.5 ? -0.30 : 0.0) * step(abs(iV.z), 0.01) + 0.03 * sin(t * 1.3)); }
      if (part < 0.5 || part > 4.5) { p.y += sin(t * 1.7) * 0.004 - abs(s) * 0.03; p.x += sway * 0.012 * p.y; rx(p, n, vec2(0.82, 0.0), -0.06 * w); }
      rx(p, n, vec2(0.95, 0.0), -1.25 * iD.z); rz(p, n, vec2(0.0, 0.95), iD.w); rx(p, n, vec2(0.0), iD.x);
      p *= iB.w; ry(p, n, iA.w); vWorld = p + iA.xyz; vN = n; gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
    }`,
  fragmentShader: /* glsl */`${LIGHT}${FOG} varying vec3 vCol, vN, vWorld; varying float vSkin;
    void main() {
      vec3 n = normalize(vN); float h, r, sh = distance(cameraPosition, vWorld) < 60.0 ? sunVis(vWorld + n * 0.35, n) : 1.0, ao = canopy(vWorld); vec3 b = bump(n, vWorld, 3.0, 2.2, 0.08, h, r);
      vec3 c = vSkin > 0.5 ? skin(vCol, n, sh) : light(vCol, n, b, sh, ao) + through(vCol, n, vWorld, sh, 0.10); c += vCol * uSunTint * 0.35 * rim(n, vWorld) * sh;
      gl_FragColor = vec4(fog(c, vWorld), 1.0);
      #include <colorspace_fragment>
    }` });

export function createCrowd({ data, player, heightAt, small, guests = [], runners = 26 }) {
  const r = rng(2024), pick = a => a[Math.floor(r() * a.length)], WALKERS = small ? 12 : 30, all = [], T = Math.PI / 180;
  const make = (o, k = {}) => { const hair = k.hair ?? 1 + Math.floor(r() * 3.4), hat = k.hat ?? (r() < .3 ? 1 : 0), o2 = { x: 0, y: 0, z: 0, yaw: 0, want: 0, phase: r(), step: 0, pose: 0, size: .93 + r() * .12, hair, extra: (hair === 4 ? 0 : hat) + 2 * (k.glasses ?? (r() < .22 ? 1 : 0)) + 4 * (r() < .6 ? 1 : 0), head: 0, clock: r() * 60,
    cols: [SKIN[k.skin ?? Math.floor(r() * SKIN.length)], k.top ?? pick(TOPS), pick(LEGS), pick(HAIR), pick(BAGS)].map(c => new THREE.Color(c)), ...o }; all.push(o2); return o2; };
  // ---- the ones who stand and talk
  for (const s of STUDENTS) { const [x, z] = s.at; const p = make({ who: s, name: s.name, x, z, y: player.surface(x, z, Infinity), pose: POSE[s.pose] ?? 0, base: POSE[s.pose] ?? 0, home: -s.face * T, speed: 0 }, s.look); p.yaw = p.want = p.home; }
  // ---- the ones who walk: along the mapped footpaths, changing path where two meet
  const paths = [], ends = new Grid(8); const push = pts => { const L = pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0); if (L < 14) return; const p = { pts, L }; paths.push(p); pts.forEach((q, i) => ends.add([p, i, q], q[0] - 2.5, q[1] - 2.5, q[0] + 2.5, q[1] + 2.5)); };
  for (const p of data.paths) if (p.k === 'path') { const q = []; for (let i = 0; i < p.p.length; i += 2) q.push([p.p[i], p.p[i + 1]]); push(q); }
  for (const d of data.decks) if (d.k === 'path' && !d.own) { const q = []; for (let i = 0; i < d.p.length; i += 3) q.push([d.p[i], d.p[i + 2]]); push(q); }
  const spots = []; for (const p of paths) for (let i = 0; i + 1 < p.pts.length; i++) { const [a, b] = [p.pts[i], p.pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = 3; d < L; d += 8) spots.push([p, i, a[0] + (b[0] - a[0]) * d / L, a[1] + (b[1] - a[1]) * d / L]); }
  const walkers = Array.from({ length: WALKERS }, () => make({ walker: true, speed: 1.15 + r() * .55, off: true }));
  const f = new THREE.Vector3();
  function place(w, c, near) { // put a walker on a path somewhere near you, but not where you would see them appear
    for (let k = 0; k < 14; k++) { const s = spots[Math.floor(Math.random() * spots.length)], dx = s[2] - c.x, dz = s[3] - c.z, d = Math.hypot(dx, dz); if (d < (near ? 9 : 45) || d > 95) continue; if (!near && d < 75 && (dx * f.x + dz * f.z) / d > .45) continue;
      const y = player.surface(s[2], s[3], Infinity); if (!player.clear(s[2], s[3], y)) continue; Object.assign(w, { path: s[0], i: s[1], dir: Math.random() < .5 ? 1 : -1, x: s[2], z: s[3], y, off: false, turned: 0, pose: Math.random() < .18 ? 1 : 0 }); w.base = w.pose; const t = w.path.pts[w.dir > 0 ? w.i + 1 : w.i]; w.yaw = w.want = Math.atan2(-(t[0] - w.x), -(t[1] - w.z)); return true; }
    w.off = true; return false;
  }
  function walk(w, dt, p) {
    const pts = w.path.pts, ti = w.dir > 0 ? w.i + 1 : w.i, t = pts[ti]; let dx = t[0] - w.x, dz = t[1] - w.z, d = Math.hypot(dx, dz);
    if (d < .9) { const n = ti + w.dir; if (n >= 0 && n < pts.length) w.i = w.dir > 0 ? ti : ti - 1; else { const o = ends.at(t[0], t[1]).filter(e => e[0] !== w.path && Math.hypot(e[2][0] - t[0], e[2][1] - t[1]) < 2.6); if (o.length) { const e = o[Math.floor(Math.random() * o.length)]; w.path = e[0]; w.dir = e[1] === 0 ? 1 : e[1] === e[0].pts.length - 1 ? -1 : Math.random() < .5 ? 1 : -1; w.i = w.dir > 0 ? e[1] : e[1] - 1; } else w.dir *= -1; } return; }
    dx /= d; dz /= d; const px = p.x - w.x, pz = p.z - w.z, pd = Math.hypot(px, pz), ahead = pd < 1.5 && Math.abs(p.y - w.y) < 2 && (px * dx + pz * dz) > .2 * pd; // you are in the way: they stop and look at you
    let go = ahead ? 0 : w.speed; w.head = ahead || pd < 3.2 ? turn(Math.atan2(-px, -pz) - w.yaw) : 0; w.head = Math.max(-1.1, Math.min(1.1, w.head));
    let sx = 0, sz = 0; for (const o of near) if (o !== w) { const ax = w.x - o.x, az = w.z - o.z, q = Math.hypot(ax, az); if (q < 1.1 && q > .01) { sx += ax / q * (1.1 - q); sz += az / q * (1.1 - q); } }
    const x = w.x + (dx * go + sx * 1.6) * dt, z = w.z + (dz * go + sz * 1.6) * dt, y = player.surface(x, z, w.y); w.vel = go; w.want = Math.atan2(-dx, -dz);
    if (go && (!player.clear(x, z, y) || Math.abs(y - w.y) > 1.3)) { if (++w.turned > 3) { w.off = true; return; } w.dir *= -1; return; }
    if (go) { w.phase = (w.phase + go * dt / 1.45) % 1; w.x = x; w.z = z; } w.y += (y - w.y) * Math.min(1, dt * 12);
  }
  // ---- other players and the computer runners of Late for Class: late.js moves these
  const extra = Array.from({ length: runners }, () => make({ runner: true, off: true, speed: 0, lean: 0, punch: 0, fly: 0, roll: 0 }));
  const dress = (p, u) => { const q = rng(u), any = a => a[Math.floor(q() * a.length)]; p.hair = 1 + Math.floor(q() * 3.4); p.extra = (p.hair === 4 ? 0 : q() < .4 ? 1 : 0) + (q() < .2 ? 2 : 0) + 4; p.size = .95 + q() * .08; [any(SKIN), any(TOPS), any(LEGS), any(HAIR), any(BAGS)].forEach((c, i) => p.cols[i].set(c)); }; // the same person looks the same on every screen
  all.push(...guests); // the mascots: they turn, look and talk like anyone else here, but mascots.js draws them
  const turn = a => Math.atan2(Math.sin(a), Math.cos(a)); let near = [], seeded = false;

  // ---- drawing
  const g = new THREE.InstancedBufferGeometry(), src = person(), max = all.length, A = {}; for (const k of ['position', 'normal', 'aId']) g.setAttribute(k, src.attributes[k]);
  for (const [k, n] of [['iA', 4], ['iB', 4], ['iV', 4], ['iD', 4], ['iC0', 3], ['iC1', 3], ['iC2', 3], ['iC3', 3], ['iC4', 3]]) { A[k] = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, A[k]); }
  const mesh = new THREE.Mesh(g, material()); mesh.frustumCulled = false; g.instanceCount = 0;

  const api = { mesh, all, walkers, runners: extra, dress, talking: null, near: null, count: 0,
    hello: w => { w.said = HELLOS[Math.floor(Math.random() * HELLOS.length)]; return w.said; },
    update(dt, cam, focus, live) {
      dt = Math.min(dt, .05); cam.getWorldDirection(f); near = all.filter(p => !p.off && Math.hypot(p.x - focus.x, p.z - focus.z) < 60);
      for (const w of walkers) { const d = w.off ? 1e9 : Math.hypot(w.x - focus.x, w.z - focus.z); if (d > 118) place(w, focus, !seeded); }
      seeded = true; api.near = null; let best = 2.6; player.people.length = 0;
      for (const p of all) { if (p.off) continue; p.clock += dt; if (p.runner) { if (live && Math.abs(player.pos.y - p.y) < 1.8 && Math.hypot(player.pos.x - p.x, player.pos.z - p.z) < 3 && !p.fly) player.people.push(p); continue; } p.vel = 0; const dx = player.pos.x - p.x, dz = player.pos.z - p.z, d = Math.hypot(dx, dz), level = Math.abs(player.pos.y - p.y) < 1.8;
        if (api.talking === p) { p.want = Math.atan2(-dx, -dz); p.head = .10 * Math.sin(p.clock * 2.3); p.pose = 0; } else if (p.walker) walk(p, dt, live ? player.pos : FAR);
        else { p.pose = p.base; const a = turn(Math.atan2(-dx, -dz) - p.yaw), see = live && d < 5 && level; p.want = see && d < 3.4 ? Math.atan2(-dx, -dz) : p.home; const h = see && Math.abs(a) < 1.9 ? Math.max(-1.1, Math.min(1.1, a)) : 0; p.head += (h - p.head) * Math.min(1, dt * 5); if (see && d < 3.4 && p.base !== 3) p.pose = 0; }
        p.yaw += turn(p.want - p.yaw) * Math.min(1, dt * 6); p.step += ((p.vel ? .75 : 0) - p.step) * Math.min(1, dt * 8);
        if (live && level && d < 3) player.people.push(p); if (live && level && d < best) { best = d; api.near = p; } }
      let n = 0; const men = []; for (const p of all) { if (p.off) continue; const d = Math.hypot(p.x - cam.position.x, p.z - cam.position.z); if (d > 170 || (d < 1.9 && Math.abs(p.y + 1.2 - cam.position.y) < 1.8)) continue; // out of sight, or right against the camera
         if (d < 48) men.push([d, p]); if (p.guest) continue;
        A.iA.setXYZW(n, p.x, p.y, p.z, p.yaw); A.iB.setXYZW(n, p.phase, p.step, p.pose, p.size); A.iV.setXYZW(n, p.hair, p.extra, p.head, p.clock); if (p.runner) A.iD.setXYZW(n, p.lean, p.punch, p.fly, p.roll); else A.iD.setXYZW(n, 0, 0, 0, 0); p.cols.forEach((c, i) => A[`iC${i}`].setXYZ(n, c.r, c.g, c.b)); n++; }
      g.instanceCount = api.count = n; for (const k in A) A[k].needsUpdate = true; men.sort((a, b) => a[0] - b[0]); const m = Math.min(small ? 4 : 8, men.length); U.uMenN.value = m; for (let i = 0; i < m; i++) U.uMen.value[i].set(men[i][1].x, men[i][1].y, men[i][1].z);
    } };
  return api;
}
const FAR = { x: 1e9, y: 0, z: 1e9 };

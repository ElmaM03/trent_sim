// materials.js: what buildings are made of. Nine seamless materials and one sheet of decals, all drawn by the graphics card, no image files.
//   uAlb: red, green, blue = colour relative to the wall's own measured colour (0.5 = unchanged), alpha = height
//   uNrm: red, green = normal map, blue = roughness, alpha = how open the spot is (crevices are dark)
// Loading is meant to go unnoticed. A small copy is ready before the first frame; the sharp one is then drawn in thin strips, one per
// frame, and the walls slowly sharpen from one to the other. Both come from the same formula, so nothing moves or changes colour.
import * as THREE from 'three';
import { U } from './look.js';

export const MAT = { concrete: 0, rubble: 1, boards: 2, brick: 3, wood: 4, metal: 5, gravel: 6, block: 7, shingle: 8, clean: 10 };
const LAYERS = 14; // 9 is the decal sheet; 10 turf, 11 fallen leaves (true colours; alpha = which leaf), 12 asphalt, 13 bark

const MAKE = /* glsl */`varying vec2 vUv; uniform int uLayer, uPass; uniform float uE;
  float h1(vec2 p, vec2 w) { p = mod(p, w); vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec2 h2(vec2 p, vec2 w) { p = mod(p, w); vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
  float vn(vec2 u, vec2 w) { vec2 p = u * w, i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i, w), h1(i + vec2(1, 0), w), f.x), mix(h1(i + vec2(0, 1), w), h1(i + vec2(1, 1), w), f.x), f.y); }
  float vn(vec2 u, float w) { return vn(u, vec2(w)); }
  float fbm(vec2 u, float w) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vn(u + float(i) * 0.171, w); w *= 2.0; a *= 0.5; } return s / 0.97; }
  vec3 voro(vec2 u, float w) { vec2 p = u * w, i = floor(p), f = fract(p); float a = 9.0, b = 9.0, id = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), r = g + 0.1 + 0.8 * h2(i + g, vec2(w)) - f; float d = length(r); if (d < a) { b = a; a = d; id = h1(i + g + 7.0, vec2(w)); } else b = min(b, d); } return vec3(a, b, id); }
  // rows of units laid half over each other: returns distance to the joint in metres and the unit's own number
  vec2 bond(vec2 u, vec2 n, float tile) { float row = floor(u.y * n.y); vec2 q = vec2(u.x * n.x + 0.5 * mod(row, 2.0), u.y * n.y), f = fract(q); vec2 e = min(f, 1.0 - f) * tile / n; return vec2(min(e.x, e.y), h1(vec2(floor(q.x), row), n)); }
  // short curved strokes lying every way, seen from above: height, the blade's own number
  vec2 strokes(vec2 u, float w, float seed) { vec2 W = vec2(w), p = u * w, i = floor(p), f = fract(p), best = vec2(0.0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), id = i + g + seed, d = f - g - h2(id, W); float a = 6.2832 * h1(id + 3.0, W), k = h1(id + 5.0, W), s = d.x * cos(a) + d.y * sin(a), t = d.y * cos(a) - d.x * sin(a) + (k - 0.5) * 0.7 * s * s, wd = 0.13 * (1.0 - abs(s) / 0.95);
      if (abs(t) < wd) { float v = (0.45 + 0.55 * k) * (0.72 + 0.28 * s) * (1.0 - 0.45 * abs(t) / wd); if (v > best.x) best = vec2(v, h1(id + 9.0, W)); } } return best; }
  void M(vec2 u, out vec3 c, out float h, out float r) {
    float f = fbm(u, 6.0) - 0.5, g = vn(u, 256.0) - 0.5, m = vn(u, 3.0); vec3 tint = mix(vec3(1.03, 1.0, 0.96), vec3(0.97, 1.0, 1.03), m);
    if (uLayer == 0) { // smooth concrete and stucco: clouds, air bubbles, fine sand
      vec3 v = voro(u, 46.0); float pit = (1.0 - smoothstep(0.04, 0.05 + 0.10 * fract(v.z * 9.0), v.x)) * step(0.80, v.z) * smoothstep(0.45, 0.62, vn(u + 0.3, 7.0));
      h = 0.62 + 0.30 * f + 0.10 * g - 0.42 * pit; c = tint * (1.0 + 0.34 * f + 0.10 * g - 0.26 * pit); r = 0.80 + 0.25 * f;
    } else if (uLayer == 1) { // rubble-aggregate concrete: broken stones of several colours standing out of the cement
      vec2 w = u + 0.012 * (vec2(vn(u, 14.0), vn(u + 0.5, 14.0)) - 0.5); vec3 a = voro(w, 25.0), b = voro(w + 0.21, 58.0);
      float A = smoothstep(0.10, 0.26, a.y - a.x) * step(0.36, a.z), B = smoothstep(0.06, 0.20, b.y - b.x) * step(0.45, b.z) * (1.0 - A), id = A > 0.0 ? fract(a.z * 7.3) : fract(b.z * 7.3);
      vec3 s = id < 0.4 ? vec3(1.02, 1.0, 0.98) : id < 0.62 ? vec3(1.07, 1.0, 0.92) : id < 0.80 ? vec3(0.89, 0.91, 0.94) : id < 0.92 ? vec3(1.10, 1.09, 1.06) : vec3(1.05, 0.93, 0.87);
      h = 0.40 + 0.22 * f + 0.10 * g + A * (0.26 + 0.22 * fract(a.z * 3.7) + 0.10 * f) + B * 0.22; c = mix(tint * (1.0 + 0.28 * f + 0.10 * g), s * (1.01 + 0.18 * f + 0.10 * g), max(A, B * 0.85)); r = 0.88 - 0.16 * A;
    } else if (uLayer == 2) { // concrete poured against boards: grain, a fin at each joint, tie holes
      float row = floor(u.y * 10.0), fy = fract(u.y * 10.0), e = min(fy, 1.0 - fy) * 0.25, id = h1(vec2(row, 3.0), vec2(10.0)), x = abs(fract(u.x - id + 0.5) - 0.5) * 2.5, gr = vn(u + vec2(id, 0.0), vec2(10.0, 210.0)) * 0.6 + vn(u, vec2(24.0, 420.0)) * 0.4 - 0.5;
      float lip = max(1.0 - smoothstep(0.002, 0.010, e), 1.0 - smoothstep(0.002, 0.008, x)); vec2 q = vec2(fract(u.x * 2.0) - 0.5, fract(u.y * 2.0) - 0.45) * 1.25; float hole = 1.0 - smoothstep(0.013, 0.019, length(q));
      h = 0.60 + 0.14 * (id - 0.5) + 0.15 * gr + 0.18 * f - 0.20 * lip - 0.50 * hole; c = tint * (1.0 + 0.09 * (id - 0.5) + 0.10 * gr + 0.30 * f + 0.08 * g - 0.08 * lip - 0.30 * hole); r = 0.80 + 0.2 * gr;
    } else if (uLayer == 3) { // brick in running bond, 20 x 6.7 cm, each fired a little differently
      vec2 b = bond(u, vec2(10.0, 30.0), 2.0); float on = smoothstep(0.0028, 0.0075, b.x + 0.004 * (vn(u, 90.0) - 0.5)), id = b.y, hot = step(0.90, fract(id * 9.1)), face = vn(u, vec2(60.0, 150.0)) - 0.5;
      h = mix(0.26 + 0.12 * g, 0.72 + 0.16 * (fract(id * 5.3) - 0.5) + 0.16 * f + 0.14 * face, on); c = mix(vec3(1.05, 1.17, 1.24) * (0.94 + 0.2 * f), mix(vec3(1.06, 0.98, 0.94), vec3(0.95, 0.97, 0.98), fract(id * 3.1)) * (0.99 + 0.32 * (id - 0.5) - 0.24 * hot + 0.22 * f + 0.14 * face), on); r = mix(0.95, 0.80 - 0.12 * hot, on);
    } else if (uLayer == 4) { // wood: grain running along x, a few knots
      vec2 q = u; vec3 k = voro(u * vec2(1.0, 1.0), 5.0); float kn = (1.0 - smoothstep(0.0, 0.34, k.x)) * step(0.72, k.z); q.y += 0.006 * (vn(u, vec2(5.0, 24.0)) - 0.5) + 0.010 * kn * sign(fract(u.y * 5.0) - 0.5);
      float gr = 0.5 * vn(q, vec2(6.0, 120.0)) + 0.3 * vn(q, vec2(12.0, 260.0)) + 0.2 * vn(q, vec2(3.0, 40.0)) - 0.5; float eye = (1.0 - smoothstep(0.03, 0.12, k.x)) * step(0.72, k.z);
      h = 0.6 + 0.6 * gr - 0.2 * eye; c = mix(vec3(1.04, 1.0, 0.95), vec3(0.96, 1.0, 1.05), m) * (1.0 + 0.40 * gr + 0.14 * f - 0.22 * eye); r = 0.70 + 0.3 * gr;
    } else if (uLayer == 5) { // painted or galvanised metal: slight ripples, dust, hairline scratches
      float sc = smoothstep(0.80, 0.86, vn(u + 0.03 * vn(u, 4.0), vec2(9.0, 300.0))) * step(0.6, vn(u, 7.0)); h = 0.78 + 0.20 * (vn(u, 5.0) - 0.5) + 0.05 * g - 0.12 * sc; c = vec3(1.0 + 0.06 * f + 0.04 * g + 0.06 * sc); r = 0.46 + 0.05 * f + 0.06 * sc;
    } else if (uLayer == 6) { // roof gravel
      vec3 a = voro(u, 58.0), b = voro(u + 0.37, 110.0); float s = 1.0 - smoothstep(0.1, 0.62, a.x), id = a.z; h = 0.18 + 0.66 * s * (0.6 + 0.4 * id) + 0.12 * (1.0 - b.x); c = mix(vec3(1.05, 1.0, 0.93), vec3(0.96, 1.0, 1.04), fract(id * 5.0)) * (0.72 + 0.30 * s + 0.36 * (id - 0.35) * s + 0.3 * f); c += 0.10; r = 0.95;
    } else if (uLayer == 7) { // concrete block, 40 x 20 cm, porous face and tooled joints
      vec2 b = bond(u, vec2(6.0, 12.0), 2.4); float on = smoothstep(0.004, 0.0095, b.x + 0.003 * (vn(u, 80.0) - 0.5)), id = b.y, po = smoothstep(0.62, 0.80, vn(u, 150.0) * 0.6 + vn(u + 0.4, 300.0) * 0.4);
      h = mix(0.24, 0.70 + 0.08 * (id - 0.5) + 0.16 * f + 0.10 * g - 0.30 * po, on); c = mix(vec3(0.86, 0.855, 0.85), tint * (1.015 + 0.15 * (id - 0.5) + 0.20 * f + 0.10 * g - 0.17 * po), on); r = mix(0.95, 0.88, on);
    } else if (uLayer == 10) { // turf from above: blades over thatch and soil
      vec2 a = strokes(u, 42.0, 0.0), b = strokes(u, 58.0, 11.0) * vec2(0.82, 1.0), d = strokes(u, 80.0, 23.0) * vec2(0.62, 1.0), s = a.x > b.x ? a : b; s = s.x > d.x ? s : d; h = 0.12 + 0.80 * s.x + 0.10 * f;
      vec3 k = mix(vec3(0.84, 0.96, 0.70), vec3(1.22, 1.16, 0.98), s.y); if (s.y > 0.88) k = vec3(1.62, 1.28, 1.05); c = mix(vec3(0.62, 0.56, 0.50), k, smoothstep(0.05, 0.50, s.x)) * (0.86 + 0.45 * s.x + 0.4 * f); r = 0.9;
    } else if (uLayer == 11) { // fallen leaves, one per 13 cm square
      vec2 W = vec2(18.0), p = u * W, i = floor(p), q = fract(p); h = 0.0; c = vec3(0.45, 0.20, 0.05); r = 0.75;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 e = vec2(x, y), id = i + e, d = q - e - 0.15 - 0.7 * h2(id, W); float a = 6.2832 * h1(id + 2.0, W), k = h1(id + 4.0, W), l = length(d), an = atan(d.y, d.x) - a, m = (0.30 + 0.14 * k) * (0.70 + 0.22 * cos(5.0 * an) + 0.16 * cos(an) + 0.05 * cos(15.0 * an)) - l;
        if (m > 0.0 && 0.3 + 0.7 * k > h) { h = 0.3 + 0.7 * k; float t = h1(id + 6.0, W), vein = 1.0 - smoothstep(0.0, 0.05, abs(sin(2.5 * an)) * l); c = (t < 0.3 ? vec3(0.68, 0.23, 0.03) : t < 0.5 ? vec3(0.52, 0.09, 0.03) : t < 0.75 ? vec3(0.72, 0.40, 0.05) : vec3(0.31, 0.15, 0.05)) * (0.72 + 0.5 * vn(u + k, 120.0)) * (1.0 - 0.25 * vein) * (0.75 + 0.25 * smoothstep(0.0, 0.05, m)); } }
    } else if (uLayer == 12) { // asphalt: small stones worn flush with the tar
      vec3 a = voro(u, 120.0); float s = 1.0 - smoothstep(0.15, 0.5, a.x); h = 0.45 + 0.30 * s * a.z + 0.25 * f + 0.10 * g; c = mix(vec3(1.03, 1.0, 0.97), vec3(0.97, 1.0, 1.03), a.z) * (0.90 + 0.34 * (a.z - 0.4) * s + 0.10 * s + 0.12 * f); r = 0.86 - 0.12 * s;
    } else if (uLayer == 13) { // bark: plates split by long upright cracks
      vec2 q = u + 0.05 * vec2(vn(u, vec2(5.0, 4.0)) - 0.5, 0.0); float a = vn(q, vec2(22.0, 3.0)), b = vn(q + 0.3, vec2(46.0, 8.0)), k = smoothstep(0.22, 0.62, 0.62 * a + 0.38 * b);
      h = 0.15 + 0.62 * k + 0.2 * f + 0.1 * g; c = mix(vec3(0.66, 0.62, 0.58), vec3(1.14, 1.10, 1.05), k) * (1.0 + 0.4 * f + 0.15 * g); r = 0.95;
    } else { // shingles: each course lifts at its lower edge
      vec2 n = vec2(7.0, 14.0); float row = floor(u.y * n.y), off = h1(vec2(3.0, row), n); vec2 q = vec2((u.x + off / 7.0) * n.x, u.y * n.y), k = fract(q); float id = h1(vec2(floor(q.x), row), n), gap = 1.0 - smoothstep(0.004, 0.010, min(k.x, 1.0 - k.x) * 0.286), lip = 1.0 - smoothstep(0.02, 0.10, 1.0 - k.y);
      h = 0.32 + 0.46 * (1.0 - k.y) + 0.10 * (id - 0.5) + 0.10 * g - 0.3 * gap; c = tint * (1.03 + 0.30 * (id - 0.5) + 0.20 * f + 0.18 * g - 0.32 * lip - 0.24 * gap); r = 0.93;
    }
  }
  vec4 decals(vec2 u) { // red: a crack, green: a rust or water run, blue: lichen, alpha: a patched repair
    vec2 q = u - 0.5; float edge = smoothstep(0.5, 0.40, max(abs(q.x), abs(q.y))), y = u.y;
    float x = q.x - 0.34 * (vn(vec2(0.13, y), 5.0) - 0.5) - 0.07 * (vn(vec2(0.4, y), 23.0) - 0.5) - 0.02 * (vn(vec2(0.7, y), 90.0) - 0.5), wd = 0.0008 + 0.0030 * vn(vec2(0.2, y), 9.0);
    float fork = abs(x - max(0.0, y - 0.52) * 0.62 - 0.03 * (vn(vec2(0.9, y), 31.0) - vn(vec2(0.9, 0.52), 31.0))), crack = max(1.0 - smoothstep(wd, wd + 0.0035, abs(x)), (1.0 - smoothstep(wd * 0.6, wd * 0.6 + 0.003, fork)) * step(0.52, y) * step(y, 0.84)) * edge;
    float run = smoothstep(0.30, 0.62, vn(u, vec2(46.0, 3.0)) * 0.6 + vn(u, vec2(110.0, 5.0)) * 0.4) * smoothstep(0.17, 0.02, abs(q.x)) * smoothstep(0.06, 0.45, y) * smoothstep(0.95, 0.90, y);
    vec3 v = voro(u + 0.02 * (vec2(vn(u, 40.0), vn(u + 0.5, 40.0)) - 0.5), 15.0); float li = (1.0 - smoothstep(0.26 * v.z, 0.26 * v.z + 0.10, v.x)) * smoothstep(0.46, 0.12, length(q) + 0.20 * vn(u, 6.0)) * (0.65 + 0.35 * vn(u, 90.0));
    vec2 b = abs(q) - vec2(0.17, 0.11); float d = max(b.x, b.y) + 0.030 * (vn(u, 16.0) - 0.5) + 0.010 * (vn(u, 70.0) - 0.5), pa = (1.0 - smoothstep(-0.003, 0.003, d)) * 0.55 + (1.0 - smoothstep(0.002, 0.007, abs(d))) * 0.45;
    return vec4(crack, run, li, pa);
  }
  void main() {
    if (uLayer == 9) { gl_FragColor = uPass == 0 ? decals(vUv) : vec4(0.5, 0.5, 0.8, 1.0); return; }
    vec3 c; float h, r; M(vUv, c, h, r); if (uPass == 0) { gl_FragColor = vec4(clamp(c * 0.5, 0.0, 1.0), clamp(h, 0.0, 1.0)); return; }
    const float D[14] = float[14](0.005, 0.024, 0.009, 0.010, 0.004, 0.003, 0.012, 0.009, 0.013, 0.0, 0.016, 0.006, 0.005, 0.022), S[14] = float[14](2.4, 2.4, 2.5, 2.0, 2.4, 2.0, 2.0, 2.4, 2.0, 1.0, 2.0, 2.4, 2.0, 1.0);
    vec3 k; float a, b, z; M(vUv + vec2(uE, 0.0), k, a, z); M(vUv + vec2(0.0, uE), k, b, z);
    vec2 s = vec2(h - a, h - b) / uE * D[uLayer] / S[uLayer]; s /= sqrt(1.0 + dot(s, s));
    gl_FragColor = vec4(s * 0.5 + 0.5, clamp(r, 0.05, 1.0), mix(0.50, 1.0, smoothstep(0.18, 0.60, h)));
  }`;

export function createMaterials(renderer, small) {
  const u = { uLayer: { value: 0 }, uPass: { value: 0 }, uE: { value: 0 } }, scene = new THREE.Scene(), cam = new THREE.Camera(), clear = new THREE.Color();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: MAKE })); quad.frustumCulled = false; scene.add(quad);
  const target = N => { const t = new THREE.WebGLArrayRenderTarget(N, N, LAYERS, { depthBuffer: false }); Object.assign(t.texture, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, anisotropy: small ? 2 : 4 }); return t; };
  const draw = (t, pass, layer, y, rows, last) => { const N = t.width; u.uLayer.value = layer; u.uPass.value = pass; u.uE.value = 1 / N; t.scissorTest = true; t.scissor.set(0, y, N, rows); t.texture.generateMipmaps = last; renderer.setRenderTarget(t, layer); renderer.render(scene, cam); renderer.setRenderTarget(null); };
  const low = [target(128), target(128)]; low.forEach((t, pass) => { for (let l = 0; l < LAYERS; l++) draw(t, pass, l, 0, 128, l === LAYERS - 1); });
  U.uAlb.value = U.uAlbHi.value = low[0].texture; U.uNrm.value = U.uNrmHi.value = low[1].texture; U.uSharp.value = 0; U.uRich.value = small ? 0 : 1;
  const N = small ? 512 : 1024, rows = 128, hi = [target(N), target(N)], jobs = []; for (const pass of [0, 1]) for (let l = 0; l < LAYERS; l++) for (let y = 0; y < N; y += rows) jobs.push([pass, l, y, l === LAYERS - 1 && y + rows >= N]);
  let done = 0, fade = -1;
  return { get progress() { return fade < 0 ? done / jobs.length * .9 : fade >= 1 ? 1 : .9 + fade * .1; }, step(dt) { // call once a frame
    if (fade >= 1) return;
    if (done < jobs.length) { const [pass, l, y, last] = jobs[done++]; draw(hi[pass], pass, l, y, rows, last); return; }
    if (fade < 0) { fade = 0; U.uAlbHi.value = hi[0].texture; U.uNrmHi.value = hi[1].texture; }
    fade = Math.min(1, fade + Math.min(dt, .05) / 3); U.uSharp.value = fade * fade * (3 - 2 * fade);
    if (fade >= 1) { U.uAlb.value = hi[0].texture; U.uNrm.value = hi[1].texture; U.uSharp.value = 0; low.forEach(t => t.dispose()); quad.geometry.dispose(); quad.material.dispose(); }
  } };
}

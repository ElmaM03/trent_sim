// grass.js: swaying blades around the walker, over the turf painted on the ground (materials.js). The lawn is laid in square
// patches: patches behind you or with no grass are never drawn, and close patches get extra, finer, curved blades.
// The vertex shader reads the real ground height and skips paving, water, buildings and plazas. Lawns are short, meadows are long.
import * as THREE from 'three';
import { U, LIGHT, TURF, FOG } from './look.js';
import { rng } from './geom.js';

const C = 5.5; // patch size in metres
function tuft(blades, bent, seed) { // position: x, z = offset from the root line, y = 0..1 up the blade; aB = across the blade, facing
  const r = rng(seed), P = [], B = [], I = [];
  for (let b = 0; b < blades; b++) {
    const a = b * 2.4 + r(), q = b ? .05 + r() * .13 : 0, x = Math.cos(a) * q, z = Math.sin(a) * q, f = r() * 6.283, cx = Math.cos(f), cz = Math.sin(f), top = .62 + r() * .5, lean = .10 + r() * .26, n = P.length / 3;
    const row = (t, w) => { const l = lean * (bent ? t * t : t); for (const s of w ? [-1, 1] : [0]) { P.push(x - cz * l, t * top, z + cx * l); B.push(cx * s * w, cz * s * w); } };
    if (bent) { row(0, 1); row(.5, .8); row(1, 0); I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2, n + 2, n + 3, n + 4); } else { row(0, 1); row(1, 0); I.push(n, n + 1, n + 2); }
  }
  return { P, B, I };
}
export function buildGrass(field, ground, small) {
  const S = small ? 30 : 66, r = rng(9), group = new THREE.Group(), height = new THREE.DataTexture(field.h, field.nx, field.nz, THREE.RedFormat, THREE.FloatType); height.needsUpdate = true;
  const make = (count, t) => { const g = new THREE.InstancedBufferGeometry(), O = new Float32Array(count * 4); for (let i = 0; i < O.length; i++) O[i] = r();
    g.setAttribute('position', new THREE.Float32BufferAttribute(t.P, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(t.B, 2)); g.setIndex(t.I); g.setAttribute('aO', new THREE.InstancedBufferAttribute(O, 4)); g.instanceCount = count; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(C / 2, .3, C / 2), C * .72 + 1.6); return g; };
  const u = { uCam: { value: new THREE.Vector2() }, uTime: { value: 0 }, uMap: { value: ground.texture }, uMask: { value: ground.water }, uPave: { value: ground.paving }, uH: { value: height },
    uRect: { value: new THREE.Vector4(field.x0, field.z0, field.W, field.D) }, uGrid: { value: new THREE.Vector4(field.x0, field.z0, field.step, S) } };
  const material = reach => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, ...u, uReach: { value: reach } },
    vertexShader: /* glsl */`
      attribute vec4 aO; attribute vec2 aB; uniform vec2 uCam, uReach; uniform float uTime; uniform vec4 uRect, uGrid; uniform highp sampler2D uH; uniform sampler2D uMap, uMask, uPave;
      varying vec3 vCol, vWorld; varying vec3 vLight;
      #define QUICK
      ${LIGHT}${TURF}
      float ground(vec2 p) { vec2 f = (p - uGrid.xy) / uGrid.z; ivec2 i = ivec2(floor(f)); vec2 u = f - vec2(i); // same triangles as terrain.js
        float a = texelFetch(uH, i, 0).r, b = texelFetch(uH, i + ivec2(1, 0), 0).r, c = texelFetch(uH, i + ivec2(0, 1), 0).r, d = texelFetch(uH, i + ivec2(1, 1), 0).r;
        return u.x + u.y <= 1.0 ? a + (b - a) * u.x + (c - a) * u.y : d + (c - d) * (1.0 - u.x) + (b - d) * (1.0 - u.y); }
      void main() {
        vec2 cell = modelMatrix[3].xz, k = fract(floor(cell / ${C.toFixed(1)} + 0.5) * vec2(0.618034, 0.754878)); // every patch shuffles the same tufts its own way
        vec4 o = vec4(fract(aO.xy + k), fract(aO.z + k.x * 3.7), fract(aO.w + k.y * 5.3)); vec2 p = cell + o.xy * ${C.toFixed(1)}, q = (p - uRect.xy) / uRect.zw, uv = vec2(q.x, 1.0 - q.y);
        float dist = length(p - uCam), keep = 1.0 - 0.5 * smoothstep(12.0, 30.0, dist); if (dist > uReach.y || fract(o.z * 5.3 + o.w) > keep) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } // far tufts hide each other: draw fewer, each a little wider
        vec4 m = textureLod(uMask, uv, 0.0); float sd = (textureLod(uPave, q, 0.0).r * 255.0 - 128.0) / 16.0, lawn = smoothstep(0.2, 0.6, m.g);
        float clump = textureLod(uDetail, vec3(p * 0.16, 1.0), 1.0).b, h = mix(0.52, 0.17, lawn) * (0.55 + 0.6 * o.z + 0.75 * clump) * (1.0 - smoothstep(uReach.x, uReach.y, dist));
        if (sd > -0.10 || m.r > 0.3 || m.b > 0.2 || q.x < 0.002 || q.y < 0.002 || q.x > 0.998 || q.y > 0.998 || h < 0.025) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float a = o.w * 6.2832, t = position.y, wide = (0.0065 + 0.006 * (1.0 - lawn)) * (1.0 + 0.16 * dist) / keep; mat2 R = mat2(cos(a), -sin(a), sin(a), cos(a)); vec3 v = position; v.xz = R * (position.xz * vec2(0.55 + h) * (1.0 - 0.3 * lawn) + aB * wide); v.y *= h; // far blades are drawn wider, so the lawn stays as full
        float gust = 0.6 + 0.4 * sin(dot(p, vec2(0.05, 0.035)) - uTime * 0.9), w = sin(dot(p, vec2(0.55, 0.4)) - uTime * 2.1 + o.z * 2.0) * gust;
        v.xz += vec2(0.8, 0.45) * w * h * 0.30 * t * t;
        vec2 e = p - uMan.xz; float near = 1.0 - smoothstep(0.25, 0.85, length(e)); v.xz += normalize(e + 1e-4) * near * h * 0.7 * t; v.y *= 1.0 - 0.55 * near; // parts around your legs
        vec3 root = vec3(p.x, ground(p), p.y); vWorld = root + v; vLight = vec3(sunVis(root, vec3(0.0, 1.0, 0.0)), canopy(root) * mix(0.62, 1.06, t), t); // shade is worked out at the root; roots sit darker than tips
        vec3 c = turf(textureLod(uMap, uv, 1.0).rgb, p); float dry = step(0.86 - 0.10 * (1.0 - lawn), fract(o.z * 7.3 + position.x * 31.0)), tone = fract(o.w * 9.1 + position.z * 23.0);
        c = mix(c, luma(c) * vec3(1.75, 1.22, 0.52), dry * 0.75); vCol = c * mix(vec3(0.62, 0.64, 0.55), mix(vec3(1.02, 1.10, 0.90), vec3(1.34, 1.26, 1.0), tone) + 0.10 * max(w, 0.0), smoothstep(0.0, 0.85, t));
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
      }`,
    fragmentShader: /* glsl */`${LIGHT}${FOG}
      varying vec3 vCol, vWorld, vLight;
      void main() { vec3 up = vec3(0.0, 1.0, 0.0); gl_FragColor = vec4(fog(light(vCol, up, up, vLight.x, vLight.y) + through(vCol, up, vWorld, vLight.x, 0.75 * vLight.z), vWorld), 1.0);
        #include <colorspace_fragment>
      }` });
  const N = S / C + 1, per = Math.round(C * C * (small ? 16 : 24)), sets = [{ geo: make(per, tuft(5, false, 3)), mat: material(new THREE.Vector2(S * .31, S * .49)), far: S * .49 }];
  sets.push({ geo: make(Math.round(C * C * (small ? 14 : 44)), tuft(6, true, 5)), mat: material(small ? new THREE.Vector2(4, 7) : new THREE.Vector2(9, 15)), far: small ? 7 : 15 });
  const bare = new Map(), grows = (i, j) => { const key = i * 4096 + j; let v = bare.get(key); if (v === undefined) { v = false; for (let a = 0; a <= 8 && !v; a++) for (let b = 0; b <= 8 && !v; b++) { const x = (i + a / 8) * C, z = (j + b / 8) * C; v = !ground.isPaved(x, z) && !ground.isWater(x, z) && !ground.isBare(x, z); } bare.set(key, v); } return v; };
  for (const s of sets) { s.pool = []; const n = Math.ceil(s.far * 2 / C) + 1; for (let k = 0; k < n * n; k++) { const m = new THREE.Mesh(s.geo, s.mat); m.matrixAutoUpdate = false; m.visible = false; group.add(m); s.pool.push(m); } }
  let at = '';
  return { mesh: group, height: u.uH, grid: u.uGrid, update(p, t) {
    u.uCam.value.set(p.x, p.z); u.uTime.value = t; const now = `${Math.floor(p.x * 2)},${Math.floor(p.z * 2)}`; if (now === at) return; at = now;
    for (const s of sets) { let k = 0; const f = s.far + .8; for (let i = Math.floor((p.x - f) / C); i <= Math.floor((p.x + f) / C); i++) for (let j = Math.floor((p.z - f) / C); j <= Math.floor((p.z + f) / C); j++) {
      const dx = Math.max(i * C - p.x, 0, p.x - (i + 1) * C), dz = Math.max(j * C - p.z, 0, p.z - (j + 1) * C); if (dx * dx + dz * dz > f * f || !grows(i, j)) continue;
      const m = s.pool[k++]; if (!m) break; m.visible = true; m.matrix.makeTranslation(i * C, field.heightAt((i + .5) * C, (j + .5) * C), j * C); m.matrixWorld.copy(m.matrix); m.matrixWorldNeedsUpdate = false; }
    for (; k < s.pool.length; k++) s.pool[k].visible = false; }
  } };
}

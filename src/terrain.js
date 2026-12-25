// terrain.js: LiDAR ground. A 4 m core grid you walk on, plus a 32 m outer grid for the hills beyond.
// heightAt() repeats the exact triangles the GPU draws, so nothing floats or sinks.
import * as THREE from 'three';
import { U, LIGHT, FOG, palette } from './look.js';
import { toPts, inside } from './geom.js';

export function makeHeightField([x0, z0, step, nx, nz], raw, flats = []) { // flats: level surfaces drawn by landmarks/ (the stadium's track and turf)
  const F = flats.map(f => { const r = toPts(f.ring), xs = r.map(p => p[0]), zs = r.map(p => p[1]); return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), [r], f.y]; });
  const h = Float32Array.from(raw, v => v / 100), sx = nx - 1, sz = nz - 1;
  const heightAt = (x, z) => {
    for (const f of F) if (x > f[0] && z > f[1] && x < f[2] && z < f[3] && inside(f[4], x, z)) return f[5];
    const fx = Math.min(Math.max((x - x0) / step, 0), sx - 1e-4), fz = Math.min(Math.max((z - z0) / step, 0), sz - 1e-4);
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * nx + i, a = h[k], b = h[k + 1], c = h[k + nx], d = h[k + nx + 1];
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  };
  return { heightAt, h, x0, z0, nx, nz, step, W: sx * step, D: sz * step };
}

const material = (extra, defs = {}) => new THREE.ShaderMaterial({
  uniforms: { ...U, ...extra }, defines: defs,
  vertexShader: /* glsl */`
    varying vec3 vWorld, vN;
    #ifdef OUTER
    attribute float aWood; varying float vWood;
    #endif
    void main() {
      vWorld = position; vN = normal;
      #ifdef OUTER
      vWood = aWood;
      #endif
      gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */`${LIGHT}${FOG}
    varying vec3 vWorld, vN;
    #ifdef OUTER
    varying float vWood; uniform vec3 uGround, uWood;
    #else
    uniform sampler2D uMap, uWaterMap; uniform vec4 uRect; uniform vec3 uWater, uSkyMid; uniform float uTime; uniform sampler2D uPave, uHole; uniform vec4 uHoleRect; uniform vec3 uPath, uDirt, uRoad, uBrick;
    #endif
    void main() {
      vec3 n = normalize(vN);
      #ifdef OUTER
      float m = smoothstep(0.35, 0.5, vWood + 0.12 * sin(vWorld.x * 0.021) * sin(vWorld.z * 0.027));
      vec3 c = twoTone(mix(uGround, uWood, m), n, 1.0);
      #else
      vec2 hq = (vWorld.xz - uHoleRect.xy) / uHoleRect.zw; if (all(greaterThan(hq, vec2(0.0))) && all(lessThan(hq, vec2(1.0))) && texture2D(uHole, hq).r > 0.5) discard; // a landmark draws the ground here
      vec2 pv = (vWorld.xz - uRect.xy) / uRect.zw, uv = vec2(pv.x, 1.0 - pv.y);
      vec4 mask = texture2D(uWaterMap, uv); vec3 g = texture2D(uMap, uv).rgb;
      // paving.png is a distance field in metres (tools/bake_paving.py), so edges stay crisp at any zoom
      vec3 d = (texture2D(uPave, pv).rgb * 255.0 - 128.0) / 16.0, w3 = max(fwidth(d), vec3(0.03));
      float pave = smoothstep(-w3.r, w3.r, d.r), road = smoothstep(-w3.g, w3.g, d.g), brick = smoothstep(-w3.b, w3.b, d.b);
      vec3 p3 = mix(mix(uDirt, uPath, smoothstep(0.15, 0.5, mask.g)), uRoad, road);
      if (brick > 0.0) { vec2 b = vWorld.xz * vec2(2.0, 4.0); b.x += 0.5 * mod(floor(b.y), 2.0); float j = max(step(0.93, fract(b.x)), step(0.88, fract(b.y))) * (1.0 - smoothstep(8.0, 30.0, distance(cameraPosition, vWorld))); p3 = mix(p3, mix(uBrick, uPath * vec3(0.74, 0.68, 0.64), road) * (1.0 - 0.18 * j), brick); }
      p3 *= 0.97 + 0.5 * (g.g - 0.33) * 0.2;
      g *= 1.0 - 0.18 * (1.0 - pave) * smoothstep(-0.45, 0.0, d.r); // grass darkens right at the edge
      vec3 c = twoTone(mix(g, p3, pave), n, sunVis(vWorld, n));
      float w = smoothstep(0.35, 0.65, mask.r);
      if (w > 0.0) { // river: its own colour looking down, the sky at a glancing angle, slow ripples
        vec3 v = normalize(cameraPosition - vWorld); vec2 p = vWorld.xz;
        float near = 1.0 - smoothstep(20.0, 220.0, distance(cameraPosition, vWorld));
        p += 1.7 * vec2(sin(p.y * 0.21 + uTime * 0.3), sin(p.x * 0.17 - uTime * 0.2)); // bend the waves so no grid shows
        float r = sin(p.x * 0.31 + p.y * 1.1 + uTime * 0.9) * 0.6 + sin(p.y * 0.73 - p.x * 0.47 - uTime * 0.6) * 0.4;
        float f = pow(1.0 - clamp(v.y, 0.0, 1.0), 3.0);
        c = mix(c, mix(uWater, uSkyMid, 0.15 + 0.75 * f) * (1.0 + 0.05 * r * near) * uSunTint, w);
      }
      #endif
      gl_FragColor = vec4(fog(c, vWorld), 1.0);
      #include <colorspace_fragment>
    }`,
});

export function buildTerrain(field, ground, outer, rawOuter) {
  const { h, x0, z0, nx, nz, step, W, D } = field, group = new THREE.Group(), time = { value: 0 };
  const mat = material({ uMap: { value: ground.texture }, uWaterMap: { value: ground.water }, uTime: time, uPave: { value: ground.paving }, uHole: { value: ground.hole.texture }, uHoleRect: { value: ground.hole.rect }, uPath: { value: new THREE.Color(palette.path) }, uDirt: { value: new THREE.Color(palette.dirt) }, uRoad: { value: new THREE.Color(palette.road) }, uBrick: { value: new THREE.Color(palette.brick) }, uWater: { value: new THREE.Color(palette.water) },
    uRect: { value: new THREE.Vector4(x0, z0, W, D) } });
  const H = (i, j) => h[Math.min(Math.max(j, 0), nz - 1) * nx + Math.min(Math.max(i, 0), nx - 1)];
  const TX = 126, TZ = 102; // tiles, so the half behind you is not drawn
  for (let tj = 0; tj < nz - 1; tj += TZ) for (let ti = 0; ti < nx - 1; ti += TX) {
    const w = Math.min(TX, nx - 1 - ti), d = Math.min(TZ, nz - 1 - tj), P = new Float32Array((w + 1) * (d + 1) * 3), N = new Float32Array(P.length), I = new Uint32Array(w * d * 6);
    for (let j = 0, k = 0; j <= d; j++) for (let i = 0; i <= w; i++, k += 3) {
      const a = ti + i, b = tj + j, gx = (H(a - 1, b) - H(a + 1, b)) / (2 * step), gz = (H(a, b - 1) - H(a, b + 1)) / (2 * step), L = Math.hypot(gx, 1, gz);
      P[k] = x0 + a * step; P[k + 1] = H(a, b); P[k + 2] = z0 + b * step; N[k] = gx / L; N[k + 1] = 1 / L; N[k + 2] = gz / L;
    }
    for (let j = 0, k = 0; j < d; j++) for (let i = 0; i < w; i++) { const a = j * (w + 1) + i, b = a + 1, c = a + w + 1; I.set([a, c, b, c, c + 1, b], k); k += 6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setIndex(new THREE.BufferAttribute(I, 1));
    group.add(new THREE.Mesh(g, mat));
  }
  // outer hills: ground plus tree-canopy height, so distant woods stand up; a hole where the core is, and a skirt to hide the join
  const [ox, oz, os, onx, onz] = outer, n = onx * onz, P = [], C = [], I = [], x1 = x0 + W, z1 = z0 + D;
  for (let j = 0; j < onz; j++) for (let i = 0; i < onx; i++) {
    const k = j * onx + i, x = ox + i * os, z = oz + j * os, edge = x >= x0 && x <= x1 && z >= z0 && z <= z1, c = rawOuter[n + k] / 100;
    P.push(x, rawOuter[k] / 100 + (edge ? 0 : c), z); C.push(Math.min(1, c / 5));
  }
  for (let j = 0; j < onz - 1; j++) for (let i = 0; i < onx - 1; i++) {
    const x = ox + (i + .5) * os, z = oz + (j + .5) * os; if (x > x0 && x < x1 && z > z0 && z < z1) continue;
    const a = j * onx + i, c = a + onx; I.push(a, c, a + 1, c, c + 1, a + 1);
  }
  const rim = []; for (let i = 0; i < nx; i++) rim.push([i, 0]); for (let j = 1; j < nz; j++) rim.push([nx - 1, j]); for (let i = nx - 2; i >= 0; i--) rim.push([i, nz - 1]); for (let j = nz - 2; j >= 0; j--) rim.push([0, j]);
  rim.forEach(([i, j], k) => { const b = P.length / 3; P.push(x0 + i * step, H(i, j), z0 + j * step, x0 + i * step, H(i, j) - 25, z0 + j * step); C.push(0, 0); if (k) I.push(b - 2, b - 1, b, b - 1, b + 1, b); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aWood', new THREE.Float32BufferAttribute(C, 1)); g.setIndex(I); g.computeVertexNormals();
  const om = material({ uGround: { value: new THREE.Color(palette.ground) }, uWood: { value: new THREE.Color(palette.wood) } }, { OUTER: 1 }); om.side = THREE.DoubleSide;
  group.add(new THREE.Mesh(g, om));
  return { group, update: t => { time.value = t; } };
}

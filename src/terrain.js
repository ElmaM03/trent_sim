// terrain.js: LiDAR ground. A 4 m core grid you walk on, plus a 32 m outer grid for the hills beyond.
// heightAt() repeats the exact triangles the GPU draws, so nothing floats or sinks.
import * as THREE from 'three';
import { U, LIGHT, WALL, TURF, FOG, palette } from './look.js';
import { toPts, inside } from './geom.js';

export function makeHeightField([x0, z0, step, nx, nz], raw, flats = [], plazas = []) { // flats: level surfaces drawn by landmarks/ (the stadium's track and turf)
  const F = flats.map(f => { const r = toPts(f.ring), xs = r.map(p => p[0]), zs = r.map(p => p[1]); return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), [r], f.y]; });
  const h = Float32Array.from(raw, v => v / 100), sx = nx - 1, sz = nz - 1;
  const heightAt = (x, z) => {
    for (const f of F) if (x > f[0] && z > f[1] && x < f[2] && z < f[3] && inside(f[4], x, z)) return f[5];
    const fx = Math.min(Math.max((x - x0) / step, 0), sx - 1e-4), fz = Math.min(Math.max((z - z0) / step, 0), sz - 1e-4);
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * nx + i, a = h[k], b = h[k + 1], c = h[k + nx], d = h[k + nx + 1];
    return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  };
  // Where the 4 m ground grid breaks a little way up through a floor laid over it, press the ground just under the floor. Floors mostly below
  // the ground, and steps, are set into the slope on purpose: leave those.
  for (const p of plazas) {
    if (p.s) continue; const rings = p.rings.map(toPts), xs = rings[0].map(q => q[0]), zs = rings[0].map(q => q[1]), at = []; let buried = 0, n = 0;
    const from = (v, o) => o + Math.ceil((v - o) / .5) * .5; // in step with the grid: its ridges are thin
    for (let x = from(Math.min(...xs), x0); x <= Math.max(...xs); x += .5) for (let z = from(Math.min(...zs), z0); z <= Math.max(...zs); z += .5) if (inside(rings, x, z)) { n++; const e = heightAt(x, z) - p.y; if (e > 0) buried++; if (e > -.03) at.push([x, z]); }
    if (!at.length || buried > n * .5) continue;
    for (let go = 0; go < 3; go++) for (const [x, z] of at) { const e = heightAt(x, z) - p.y + .05; if (e <= 0 || e > .65) continue; const k = Math.floor((z - z0) / step) * nx + Math.floor((x - x0) / step); for (const o of [k, k + 1, k + nx, k + nx + 1]) h[o] -= e; }
  }
  return { heightAt, h, x0, z0, nx, nz, step, W: sx * step, D: sz * step };
}

// What lies underfoot, from the same maps as the walls (materials.js): 0 concrete, 3 brick, 6 gravel, 10 turf, 12 asphalt
const GROUND = /* glsl */`
void floorOf(int L, vec2 p, vec2 dx, vec2 dy, float dist, out vec4 A, out vec4 N) {
  float s = L == 0 ? 0.4167 : 0.5, l = float(L), k = textureLod(uDetail, vec3(p * 0.021, 1.0), 4.0).b * 15.0, i = floor(k), w = smoothstep(0.42, 0.58, fract(k)); vec2 unit = L == 3 ? vec2(10.0, 15.0) : vec2(0.0), a = p * s + shift(i, unit), b = p * s + shift(i + 1.0, unit); dx *= s; dy *= s;
  N = vec4(0.5, 0.5, 0.8, 0.92); if (dist > 38.0) { A = pick(uAlb, uAlbHi, w < 0.5 ? a : b, dx, dy, l); return; }
  if (w < 1.0) { A = pick(uAlb, uAlbHi, a, dx, dy, l); N = pick(uNrm, uNrmHi, a, dx, dy, l); }
  if (w > 0.0) { vec4 A2 = pick(uAlb, uAlbHi, b, dx, dy, l), N2 = pick(uNrm, uNrmHi, b, dx, dy, l); A = w < 1.0 ? mix(A, A2, w) : A2; N = w < 1.0 ? mix(N, N2, w) : N2; }
  N = mix(N, vec4(0.5, 0.5, 0.8, 0.92), smoothstep(22.0, 38.0, dist));
}`;

const material = (extra, defs = {}) => new THREE.ShaderMaterial({
  uniforms: { ...U, ...extra }, defines: { ...defs, ...(defs.OUTER ? {} : { CROWD: 1 }) },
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
  fragmentShader: /* glsl */`${LIGHT}${FOG}${defs.OUTER ? '' : WALL + TURF + GROUND}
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
      float pave = smoothstep(-w3.r, w3.r, d.r), road = smoothstep(-w3.g, w3.g, d.g), brick = smoothstep(-w3.b, w3.b, d.b + 0.15);
      vec3 p3 = mix(mix(uDirt, uPath, smoothstep(0.15, 0.5, mask.g)), uRoad, road);
      p3 = mix(p3, mix(uBrick, uPath * vec3(0.74, 0.68, 0.64), road), brick);
      vec2 X = vWorld.xz, dx = dFdx(X), dy = dFdy(X); float away = distance(cameraPosition, vWorld), soil = 1.0 - pave, sh = sunVis(vWorld, n), w = smoothstep(0.35, 0.65, mask.r); vec4 A, N; vec3 c = vec3(0.0);
      if (w < 1.0) { // under open river there is no ground to work out
      float ao = canopy(vWorld);
      int L = pave < 0.5 ? 10 : brick > 0.5 ? 3 : road > 0.5 ? 12 : mask.g < 0.3 ? 6 : 0; floorOf(L, X, dx, dy, away, A, N);
      vec3 alb; float relief = 0.8;
      if (pave > 0.5) { alb = mix(g, p3, pave) * A.rgb * 2.0; float grime = textureLod(uDetail, vec3(X * 0.06, 0.0), 2.0).b; alb *= mix(0.90 + 0.22 * grime, 0.97 + 0.07 * grime, road); alb *= 1.0 - 0.22 * (1.0 - smoothstep(0.0, 0.35, d.r + 0.5 * (grime - 0.5))); } // dirt gathers along the edges
      else {
        float edge = textureLod(uDetail, vec3(X * 0.35, 1.0), 1.0).b, bare = smoothstep(-0.34 + 0.4 * (edge - 0.4), -0.02, d.r); alb = turf(g, X) * A.rgb * 2.0; alb = mix(alb, vec3(0.17, 0.115, 0.065) * (0.7 + 0.7 * A.a), bare * 0.75 * (1.0 - 0.5 * A.a)); alb = mix(alb, p3, pave);
        float cover = texture(uCanopy, (X - uCanopyR.xy) / uCanopyR.zw).r;
        if (cover > 0.04 && away < 45.0 && mask.r < 0.2) { // real leaf shapes, thicker under the crowns; further off the painted litter takes over
          vec4 leaf = pick(uAlb, uAlbHi, X * 0.4167, dx * 0.4167, dy * 0.4167, 11.0); float T = 1.0 - 0.72 * smoothstep(0.0, 0.75, cover + 0.5 * (edge - 0.42)), on = smoothstep(T, T + 0.06, leaf.a) * (1.0 - smoothstep(25.0, 45.0, away)); alb = mix(alb, leaf.rgb * 2.0, on * 0.92); N = mix(N, vec4(0.5, 0.5, 0.7, 1.0), on * 0.7); }
      }
      vec2 tilt = (N.xy * 2.0 - 1.0) * relief; vec3 bn = normalize(n + vec3(tilt.x, 0.0, tilt.y));
      c = light(alb, n, bn, sh, ao * mix(1.0, N.a, 0.7)) * mix(1.0, N.a, soil > 0.5 ? 0.35 : 0.5); if (pave > 0.01) c += gloss(bn, vWorld, N.b, sh) * 0.28 * pave * N.a;
      }
      if (w > 0.0) { // river: two sheets of ripples sliding over each other, a mirror of the banks and sky, sun sparkle
        float dist = distance(cameraPosition, vWorld), calm = 1.0 / (1.0 + dist * 0.012); vec2 p = vWorld.xz;
        vec2 r1 = texture(uDetail, vec3(p * 0.045 + vec2(0.011, 0.017) * uTime, 2.0)).xy - 0.5, r2 = texture(uDetail, vec3(p.yx * 0.13 - vec2(0.021, 0.013) * uTime, 2.0)).xy - 0.5;
        vec2 rip = (r1 * 0.7 + r2 * 0.5) * calm; vec3 wn = normalize(vec3(rip.x * 0.55, 1.0, rip.y * 0.55)), v = normalize(cameraPosition - vWorld);
        float f = 0.04 + 0.90 * pow(1.0 - clamp(dot(wn, v), 0.0, 1.0), 3.6); vec3 r = reflect(-v, wn); r.y = abs(r.y); vec3 s = min(textureLod(uEnv, r, 1.5).rgb, vec3(0.85));
        if (abs(vWorld.y - uMirP.w) < 3.0) s = mirrored(uMir, uMirM, vec3(p.x, uMirP.w, p.y), rip * vec2(0.10, 0.16), s);
        vec3 deep = uWater * (0.72 + 0.10 * (r1.x + r2.y)) * mix(uShadeMul, uSunTint, sh); deep += uWater * vec3(0.5, 1.0, 0.7) * max(rip.x + rip.y, 0.0) * 0.5 * sh; // sun carried through the crests
        vec3 hv = normalize(v + uSunDir); float g2 = pow(max(dot(wn, hv), 0.0), 260.0);
        c = mix(c, deep * (1.0 - f) + s * f + uSunTint * g2 * 1.6 * sh, w);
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

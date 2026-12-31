// grass.js: swaying blades around the walker. One instanced mesh that wraps around you as you move; the vertex shader
// reads the real ground height and skips paving, water, buildings and plazas. Lawns are short, meadows are long.
import * as THREE from 'three';
import { U, LIGHT, FOG } from './look.js';
import { rng } from './geom.js';

export function buildGrass(field, ground, small) {
  const N = small ? 15000 : 95000, S = small ? 30 : 66, r = rng(9), g = new THREE.InstancedBufferGeometry(), P = [], O = new Float32Array(N * 4);
  for (let b = 0; b < 5; b++) { const a = b * 2.4, x = Math.cos(a) * .13 * (b ? 1 : 0), z = Math.sin(a) * .13 * (b ? 1 : 0), c = Math.cos(a * 1.7) * .034, s = Math.sin(a * 1.7) * .034, h = .7 + (b * 37 % 10) / 28, l = .12 + b * .02;
    P.push(x - c, 0, z - s, x + c, 0, z + s, x + Math.cos(a) * l, h, z + Math.sin(a) * l); }
  for (let i = 0; i < N * 4; i++) O[i] = r();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aO', new THREE.InstancedBufferAttribute(O, 4)); g.instanceCount = N;
  const height = new THREE.DataTexture(field.h, field.nx, field.nz, THREE.RedFormat, THREE.FloatType); height.needsUpdate = true;
  const u = { uCam: { value: new THREE.Vector2() }, uTime: { value: 0 }, uMap: { value: ground.texture }, uMask: { value: ground.water }, uPave: { value: ground.paving }, uH: { value: height },
    uRect: { value: new THREE.Vector4(field.x0, field.z0, field.W, field.D) }, uGrid: { value: new THREE.Vector4(field.x0, field.z0, field.step, S) } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, ...u },
    vertexShader: /* glsl */`
      attribute vec4 aO; uniform vec2 uCam; uniform float uTime; uniform vec4 uRect, uGrid; uniform highp sampler2D uH; uniform sampler2D uMap, uMask, uPave;
      varying vec3 vCol, vWorld; varying vec3 vLight;
      #define QUICK
      ${LIGHT}
      float ground(vec2 p) { vec2 f = (p - uGrid.xy) / uGrid.z; ivec2 i = ivec2(floor(f)); vec2 u = f - vec2(i); // same triangles as terrain.js
        float a = texelFetch(uH, i, 0).r, b = texelFetch(uH, i + ivec2(1, 0), 0).r, c = texelFetch(uH, i + ivec2(0, 1), 0).r, d = texelFetch(uH, i + ivec2(1, 1), 0).r;
        return u.x + u.y <= 1.0 ? a + (b - a) * u.x + (c - a) * u.y : d + (c - d) * (1.0 - u.x) + (b - d) * (1.0 - u.y); }
      void main() {
        float S = uGrid.w; vec2 p = mod(aO.xy * S - uCam, S) - 0.5 * S + uCam, q = (p - uRect.xy) / uRect.zw; vec2 uv = vec2(q.x, 1.0 - q.y);
        vec4 m = textureLod(uMask, uv, 0.0); float sd = (textureLod(uPave, q, 0.0).r * 255.0 - 128.0) / 16.0, far = length(p - uCam) / (0.5 * S);
        float h = mix(0.66, 0.26, smoothstep(0.2, 0.6, m.g)) * (0.65 + 0.7 * aO.z) * (1.0 - smoothstep(0.62, 0.98, far));
        if (sd > -0.12 || m.r > 0.3 || m.b > 0.2 || q.x < 0.002 || q.y < 0.002 || q.x > 0.998 || q.y > 0.998 || h < 0.03) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
        float a = aO.w * 6.2832; mat2 R = mat2(cos(a), -sin(a), sin(a), cos(a)); vec3 v = position; v.xz = R * v.xz * (0.8 + h); v.y *= h;
        float t = position.y, gust = 0.6 + 0.4 * sin(dot(p, vec2(0.05, 0.035)) - uTime * 0.9), w = sin(dot(p, vec2(0.55, 0.4)) - uTime * 2.1 + aO.z * 2.0) * gust;
        v.xz += vec2(0.8, 0.45) * w * h * 0.32 * t;
        vec2 e = p - uMan.xz; float near = 1.0 - smoothstep(0.25, 0.85, length(e)); v.xz += normalize(e + 1e-4) * near * h * 0.7 * t; v.y *= 1.0 - 0.55 * near; // parts around your legs
        vec3 root = vec3(p.x, ground(p), p.y); vWorld = root + v; vLight = vec3(sunVis(root, vec3(0.0, 1.0, 0.0)), canopy(root) * mix(0.80, 1.06, t), t); // shade is worked out once per blade; roots sit darker than tips
        vec3 c = textureLod(uMap, uv, 1.0).rgb; vCol = c * mix(0.97, 1.26 + 0.16 * (aO.z - 0.5) + 0.10 * max(w, 0.0), t);
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
      }`,
    fragmentShader: /* glsl */`${LIGHT}${FOG}
      varying vec3 vCol, vWorld, vLight;
      void main() { vec3 up = vec3(0.0, 1.0, 0.0); gl_FragColor = vec4(fog(light(vCol, up, up, vLight.x, vLight.y) + through(vCol, up, vWorld, vLight.x, 0.75 * vLight.z), vWorld), 1.0);
        #include <colorspace_fragment>
      }` }));
  mesh.frustumCulled = false;
  return { mesh, height: u.uH, grid: u.uGrid, update(p, t) { u.uCam.value.set(p.x, p.z); u.uTime.value = t; } };
}

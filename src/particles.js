// particles.js: leaves drifting down under real tree crowns, dust that only shows in sunbeams, and leaves kicked up as you sprint.
// Everything moves in the vertex shader; the kicked leaves are a small ring buffer written from here.
import * as THREE from 'three';
import { U, LIGHT, FOG, palette } from './look.js';
import { rng } from './geom.js';

const HEAD = /* glsl */`uniform sampler2D uH; uniform vec4 uGrid; uniform float uTime; uniform vec3 uCam;
  float ground(vec2 p) { vec2 f = clamp((p - uGrid.xy) / uGrid.z, vec2(0.0), vec2(textureSize(uH, 0)) - 2.0); ivec2 i = ivec2(f); vec2 u = f - vec2(i); return mix(mix(texelFetch(uH, i, 0).r, texelFetch(uH, i + ivec2(1, 0), 0).r, u.x), mix(texelFetch(uH, i + ivec2(0, 1), 0).r, texelFetch(uH, i + ivec2(1, 1), 0).r, u.x), u.y); }`;
export function createParticles({ grass, canopyAt, ground, small }) {
  const group = new THREE.Group(), r = rng(77), u = { uH: grass.height, uGrid: grass.grid, uTime: { value: 0 }, uCam: { value: new THREE.Vector3() } };
  const cols = palette.litter.map(c => new THREE.Color(c)), pack = (n, extra) => { const g = new THREE.InstancedBufferGeometry(), base = new THREE.PlaneGeometry(1, 1); g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv); for (const [k, s, f] of extra) { const a = new Float32Array(n * s); for (let i = 0; i < n * s; i++) a[i] = f ? f(i) : r(); g.setAttribute(k, new THREE.InstancedBufferAttribute(a, s)); } g.instanceCount = n; return g; };
  const tint = n => { const c = Array.from({ length: n }, () => cols[Math.floor(r() * cols.length)]); return i => c[Math.floor(i / 3)].toArray()[i % 3]; };
  const leafMat = kick => new THREE.ShaderMaterial({ side: THREE.DoubleSide, defines: kick ? { KICK: 1 } : {}, uniforms: { ...U, ...u },
    vertexShader: /* glsl */`
#define QUICK
${LIGHT}${HEAD} attribute vec4 aR; attribute vec3 aC;
      #ifdef KICK
      attribute vec4 aP; attribute vec3 aV;
      #endif
      varying vec3 vC, vW, vNn; varying vec2 vU; varying float vS;
      void main() {
        vU = uv * 2.0 - 1.0; vC = aC; float size = 0.045 + 0.035 * aR.z, a = aR.w * 6.2832; vec3 c;
        #ifdef KICK
        float t = uTime - aP.w; if (t < 0.0 || t > 2.6) { gl_Position = vec4(2.0); return; }
        c = aP.xyz + aV * (1.0 - exp(-t * 2.2)) / 2.2 + vec3(sin(t * 5.0 + a) * 0.06, -0.55 * t * t * 0.9, cos(t * 4.0 + a) * 0.06); c.y = max(c.y, aP.y + 0.02); size *= 1.0 - smoothstep(2.0, 2.6, t); float spin = t * (6.0 + 5.0 * aR.x) * step(aP.y + 0.03, c.y);
        #else
        vec2 S = vec2(46.0), p = mod(aR.xy * S - uCam.xz, S) - 0.5 * S + uCam.xz; float leaf = texture(uCanopy, (p - uCanopyR.xy) / uCanopyR.zw).r; if (leaf < 0.22) { gl_Position = vec4(2.0); return; }
        float H = 7.0 + 3.0 * aR.z, k = fract(uTime * (0.055 + 0.03 * aR.w) + aR.z * 7.0), t = uTime; float y = H * (1.0 - k * 1.12); p += vec2(0.8, 0.45) * k * 2.4 + vec2(sin(t * 1.3 + a), cos(t * 1.1 + a * 2.0)) * 0.5 * step(0.0, y);
        c = vec3(p.x, ground(p) + max(y, 0.03), p.y); size *= smoothstep(0.0, 0.05, k) * (1.0 - smoothstep(0.96, 1.0, k)); float spin = max(y, 0.0) * (1.6 + aR.x);
        #endif
        size *= smoothstep(1.2, 3.0, distance(c, uCam)); // never a giant leaf across the lens
        vec3 q = vec3(position.x * size * 2.0, 0.0, position.y * size * 1.3); q.y += abs(position.x) * size * 0.5; float s1 = sin(spin + a), c1 = cos(spin + a), tilt = sin(spin * 0.7 + a) * 0.9; vec3 nn = vec3(0.0, 1.0, 0.0);
        q = vec3(q.x, q.y * cos(tilt) - q.z * sin(tilt), q.y * sin(tilt) + q.z * cos(tilt)); nn = vec3(0.0, cos(tilt), sin(tilt)); q.xz = mat2(c1, s1, -s1, c1) * q.xz; nn.xz = mat2(c1, s1, -s1, c1) * nn.xz;
        vW = c + q; vNn = nn.y < 0.0 ? -nn : nn; vS = sunVis(c, vec3(0.0, 1.0, 0.0)); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
      }`,
    fragmentShader: /* glsl */`${LIGHT}${FOG} varying vec3 vC, vW, vNn; varying vec2 vU; varying float vS;
      void main() { if (abs(vU.y) > (1.0 - vU.x * vU.x) * 0.95) discard; vec3 n = normalize(vNn); gl_FragColor = vec4(fog(light(vC * (1.0 - 0.25 * step(abs(vU.y), 0.06)), n, n, vS, 1.0) + through(vC, n, vW, vS, 1.0), vW), 1.0);
        #include <colorspace_fragment>
      }` });
  const N = small ? 110 : 460, falling = new THREE.Mesh(pack(N, [['aR', 4], ['aC', 3, tint(N)]]), leafMat(false));
  const M = small ? 24 : 72, kg = pack(M, [['aR', 4], ['aC', 3, tint(M)], ['aP', 4, () => -99], ['aV', 3, () => 0]]), kicked = new THREE.Mesh(kg, leafMat(true));
  const dust = new THREE.Mesh(pack(small ? 90 : 340, [['aR', 4]]), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, ...u },
    vertexShader: /* glsl */`
#define QUICK
${LIGHT}${HEAD} attribute vec4 aR; varying vec2 vU; varying float vA;
      void main() { vec3 S = vec3(18.0, 7.0, 18.0), o = vec3(sin(uTime * 0.23 + aR.w * 40.0), sin(uTime * 0.31 + aR.x * 50.0) * 0.5, cos(uTime * 0.19 + aR.y * 40.0)) * 0.7 + vec3(0.16, 0.02, 0.09) * uTime;
        vec3 p = mod(aR.xyz * S + o - uCam, S) - 0.5 * S + uCam, v = p - uCam; float d = length(v); vU = uv * 2.0 - 1.0; vA = sunVis(p, uSunDir) * smoothstep(0.6, 2.0, d) * (1.0 - smoothstep(5.0, 8.5, d)) * (0.10 + 0.8 * pow(max(dot(v / d, uSunDir), 0.0), 3.0)) * (0.6 + 0.4 * sin(uTime * 2.0 + aR.w * 60.0));
        vec4 q = viewMatrix * vec4(p, 1.0); q.xy += position.xy * (0.010 + 0.012 * aR.w); gl_Position = projectionMatrix * q; }`,
    fragmentShader: 'uniform vec3 uSunColor; varying vec2 vU; varying float vA; void main() { float a = 1.0 - smoothstep(0.1, 1.0, length(vU)); gl_FragColor = vec4(uSunColor * a * vA, 1.0); }' }));
  dust.renderOrder = 5; for (const m of [falling, kicked, dust]) { m.frustumCulled = false; group.add(m); }
  let next = 0, gone = 0; const last = new THREE.Vector3();
  return { group, update(cam, player, t, active) {
    u.uTime.value = t; u.uCam.value.copy(cam); if (!active) return; const p = player.pos, d = Math.hypot(p.x - last.x, p.z - last.z), st = player.state; if (d > 3) { last.copy(p); return; } if (d < .02) return;
    gone += d; if (gone > .32 && st.sprint && st.ground) { gone = 0; const grassy = !ground.isPaved(p.x, p.z), n = canopyAt(p.x, p.z) > .15 ? 3 : grassy ? 1 : 0, dx = (p.x - last.x) / d, dz = (p.z - last.z) / d;
      for (let i = 0; i < n; i++) { const A = kg.attributes.aP, V = kg.attributes.aV; A.setXYZW(next, p.x - dx * .3 + (Math.random() - .5) * .6, p.y + .05, p.z - dz * .3 + (Math.random() - .5) * .6, t); V.setXYZ(next, dx * 2.2 + (Math.random() - .5) * 2.4, 1.6 + Math.random() * 1.8, dz * 2.2 + (Math.random() - .5) * 2.4); A.needsUpdate = V.needsUpdate = true; next = (next + 1) % M; } }
    last.copy(p);
  } };
}

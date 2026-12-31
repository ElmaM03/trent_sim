// sky.js: a painted autumn sky. Clouds are drawn once into a panorama with two tones (sunlit tops, soft blue bellies),
// then drift slowly. The horizon matches the fog, so hills melt into the sky.
import * as THREE from 'three';
import { U, LIGHT, FOG } from './look.js';

function clouds(renderer) {
  const rt = new THREE.WebGLRenderTarget(2048, 512, { wrapS: THREE.RepeatWrapping, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */`varying vec2 vUv;
      float h(vec2 p, float w) { p.x = mod(p.x, w); vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float n(vec2 p, float w) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i, w), h(i + vec2(1, 0), w), f.x), mix(h(i + vec2(0, 1), w), h(i + vec2(1, 1), w), f.x), f.y); }
      float puff(vec2 uv) { float s = 0.0, a = 0.5, w = 14.0; vec2 p = uv * vec2(14.0, 7.0); for (int i = 0; i < 6; i++) { float v = n(p + float(i) * 7.0, w); s += a * (i > 1 ? 1.0 - abs(2.0 * v - 1.0) : v); p *= 2.0; w *= 2.0; a *= 0.5; } return s; }
      float dens(vec2 uv) { float band = smoothstep(0.04, 0.16, uv.y) * (1.0 - smoothstep(0.42, 0.85, uv.y)); return puff(uv) - mix(0.98, 0.575, band); }
      void main() { float d = dens(vUv), a = smoothstep(0.0, 0.035, d), l = d - dens(vUv + vec2(0.004, 0.028)); gl_FragColor = vec4(smoothstep(-0.05, 0.06, l + 0.25 * (0.08 - d)), a, 0.0, 1.0); }` }));
  const s = new THREE.Scene(); s.add(m); renderer.setRenderTarget(rt); renderer.render(s, new THREE.Camera()); renderer.setRenderTarget(null); m.geometry.dispose(); m.material.dispose();
  return rt.texture;
}
export function buildSky(renderer) {
  const drift = { value: 0 }, hdr = { value: 0 }, mesh = new THREE.Mesh(new THREE.SphereGeometry(7000, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { ...U, uClouds: { value: clouds(renderer) }, uDrift: drift, uHdr: hdr },
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */`${LIGHT}${FOG}
      uniform vec3 uSkyTop, uSkyMid, uSunColor; uniform sampler2D uClouds; uniform float uDrift, uHdr; varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir); float h = clamp(d.y, 0.0, 1.0), sd = max(dot(d, uSunDir), 0.0); vec3 hor = horizonColor(d);
        vec3 sky = mix(mix(hor, uSkyMid, smoothstep(0.0, 0.2, h)), uSkyTop, smoothstep(0.12, 0.8, h));
        sky += uSunColor * (0.10 * pow(sd, 8.0) + 0.22 * pow(sd, 90.0));
        float u = atan(d.z, d.x) / 6.28318; vec2 uv = vec2(u + uDrift, h); vec2 gx = vec2(dFdx(fract(u)), dFdy(fract(u))); vec2 gx2 = vec2(dFdx(fract(u + 0.5)), dFdy(fract(u + 0.5))); // no seam where the angle wraps
        gx = abs(gx.x) + abs(gx.y) < abs(gx2.x) + abs(gx2.y) ? gx : gx2;
        vec4 c = textureGrad(uClouds, uv, vec2(gx.x, dFdx(h)), vec2(gx.y, dFdy(h)));
        vec3 cloud = mix(mix(uSkyMid, vec3(0.62, 0.74, 0.88), 0.7), vec3(1.0, 0.985, 0.94), c.r); cloud = mix(cloud, hor, 1.0 - smoothstep(0.03, 0.25, h));
        sky = mix(sky, cloud, c.g * 0.93 * smoothstep(0.02, 0.08, h)); sky += uSunColor * smoothstep(0.9990, 0.9994, sd) * mix(1.0, 40.0, uHdr); sky = mix(sky, sky * (1.0 + 0.9 * pow(sd, 6.0)), uHdr);
        if (uHdr > 0.5) sky = mix(sky, vec3(0.20, 0.19, 0.09), smoothstep(0.0, 0.12, -d.y)); // seen from below the horizon: sunlit lawn
        gl_FragColor = vec4(sky, 1.0);
        #include <colorspace_fragment>
      }` }));
  mesh.renderOrder = -1; mesh.frustumCulled = false;
  // The sky as an HDR light probe: every direction in real brightness, blurred copies in its smaller levels. It colours the shade and feeds reflections.
  const cube = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), probe = new THREE.CubeCamera(1, 9000, cube), room = new THREE.Scene();
  U.uEnv.value = null; room.add(mesh); hdr.value = 1; probe.update(renderer, room); hdr.value = 0; room.remove(mesh); U.uEnv.value = cube.texture;
  return { mesh, update: cam => { mesh.position.copy(cam); drift.value = performance.now() / 4e6 % 1; } };
}

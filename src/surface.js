// surface.js: procedural surface detail, made on the graphics card at start-up. No image files.
// uDetail is a stack of four seamless 512 px tiles: red/green = normal map, blue = height, alpha = roughness.
//   layer 0 grain (concrete, asphalt, brick), 1 soil and grass, 2 water ripples, 3 long fibres (wood, brushed metal)
// uCanopy is a soft map of the whole campus: red = how closely tree crowns cover the ground, green = how near a wall is.
import * as THREE from 'three';
import { toPts } from './geom.js';
import { U } from './look.js';

const NOISE = /* glsl */`
  float h1(vec2 p, float w) { p = mod(p, w); vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  vec2 h2(vec2 p, float w) { p = mod(p, w); vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
  float vn(vec2 p, float w) { vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); return mix(mix(h1(i, w), h1(i + vec2(1, 0), w), f.x), mix(h1(i + vec2(0, 1), w), h1(i + vec2(1, 1), w), f.x), f.y); }
  float fbm(vec2 u, float w) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vn(u * w + float(i) * 3.0, w); w *= 2.0; a *= 0.5; } return s; }
  float cells(vec2 u, float w) { vec2 p = u * w, i = floor(p), f = fract(p); float d = 1.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 g = vec2(x, y), r = g + h2(i + g, w) - f; d = min(d, dot(r, r)); } return sqrt(d); }`;

export function makeDetail(renderer) {
  const N = 512, rt = new THREE.WebGLArrayRenderTarget(N, N, 4, { depthBuffer: false });
  Object.assign(rt.texture, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: Math.min(2, renderer.capabilities.getMaxAnisotropy()) });
  const layer = { value: 0 }, quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uLayer: layer },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */`varying vec2 vUv; uniform int uLayer; ${NOISE}
      float height(vec2 u) {
        if (uLayer == 0) return 0.45 * fbm(u, 8.0) + 0.35 * (1.0 - smoothstep(0.1, 0.6, cells(u, 48.0))) * step(0.35, h1(floor(u * 48.0), 48.0)) + 0.2 * vn(u * 128.0, 128.0);
        if (uLayer == 1) return 0.7 * fbm(u, 6.0) + 0.3 * vn(u * 96.0 + 2.0 * fbm(u, 4.0), 96.0);
        if (uLayer == 2) return 0.5 * (1.0 - abs(2.0 * vn(u * 6.0 + 0.7 * vn(u * 4.0, 4.0), 6.0) - 1.0)) + 0.3 * vn(u * 13.0, 13.0) + 0.14 * vn(u * 29.0, 29.0);
        return 0.6 * vn(u * vec2(64.0, 4.0), 64.0) + 0.4 * vn(u * vec2(160.0, 8.0), 160.0);
      }
      void main() {
        float e = 1.0 / 512.0, h = height(vUv), k = uLayer == 2 ? 26.0 : uLayer == 1 ? 11.0 : 9.0;
        vec2 g = vec2(height(vUv - vec2(e, 0)) - height(vUv + vec2(e, 0)), height(vUv - vec2(0, e)) - height(vUv + vec2(0, e))) * k;
        vec3 n = normalize(vec3(g, 1.0)); float r = clamp(0.35 + 0.5 * fbm(vUv + 0.37, 5.0) + 0.3 * (0.5 - h), 0.0, 1.0);
        gl_FragColor = vec4(n.xy * 0.5 + 0.5, h, r);
      }` })), scene = new THREE.Scene(), cam = new THREE.Camera(); quad.frustumCulled = false; scene.add(quad);
  for (let i = 0; i < 4; i++) { layer.value = i; renderer.setRenderTarget(rt, i); renderer.render(scene, cam); }
  renderer.setRenderTarget(null); quad.geometry.dispose(); quad.material.dispose();
  U.uDetail.value = rt.texture;
}

export function makeCanopy(data, field, trees, small) {
  const s = small ? .5 : 1, c = document.createElement('canvas'); c.width = Math.round(field.W * s); c.height = Math.round(field.D * s);
  const g = c.getContext('2d', { willReadFrequently: true }), X = x => (x - field.x0) * s, Z = z => (z - field.z0) * s;
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round';
  // walls: a few widening strokes add up to a soft falloff over about 2.5 m
  for (const b of data.buildings) { g.beginPath(); for (const r of b.rings) { toPts(r).forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](X(x), Z(z))); g.closePath(); }
    for (const w of [1.2, 2.4, 3.8, 5.4]) { g.strokeStyle = 'rgb(0,58,0)'; g.lineWidth = w * s; g.stroke(); } }
  const spot = document.createElement('canvas'); spot.width = spot.height = 64; const q = spot.getContext('2d'), a = q.createRadialGradient(32, 32, 0, 32, 32, 32);
  a.addColorStop(0, 'rgba(255,0,0,.62)'); a.addColorStop(.45, 'rgba(255,0,0,.42)'); a.addColorStop(1, 'rgba(255,0,0,0)'); q.fillStyle = a; q.fillRect(0, 0, 64, 64);
  for (let i = 0; i < trees.length; i += 5) { const h = trees[i + 2] / 10; if (h < 2.5) continue; const R = (trees[i + 3] / 100 * 1.35 + .5) * s; g.globalAlpha = Math.min(1, .45 + h / 18); g.drawImage(spot, X(trees[i] / 10) - R, Z(trees[i + 1] / 10) - R, R * 2, R * 2); }
  const t = new THREE.CanvasTexture(c); t.flipY = false; U.uCanopy.value = t; U.uCanopyR.value.set(field.x0, field.z0, field.W, field.D);
  const d = g.getImageData(0, 0, c.width, c.height).data; // the falling leaves ask for it too
  return (x, z) => { const i = Math.floor(X(x)), j = Math.floor(Z(z)); return i >= 0 && j >= 0 && i < c.width && j < c.height ? d[(j * c.width + i) * 4] / 255 : 0; };
}

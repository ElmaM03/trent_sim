// post.js: what happens after the scene is drawn. Ambient occlusion in corners, light shafts marched through the sun's
// shadow map, motion blur when you sprint, then a gentle roll-off for the brightest glints.
//   quality 2: everything; 1: no corner occlusion, fewer shaft steps (phones); 0: straight to the screen (slow machines)
import * as THREE from 'three';
import { U } from './look.js';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export function createPost(renderer, small) {
  const size = new THREE.Vector2(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const main = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const half = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false }), fx = half(), fy = half();
  const u = { uDepth: { value: main.depthTexture }, uColor: { value: main.texture }, uFx: { value: fx.texture }, uInv: { value: new THREE.Matrix4() }, uPrev: { value: new THREE.Matrix4() }, uEye: { value: new THREE.Vector3() }, uPx: { value: new THREE.Vector2() }, uProj: { value: 1 },
    uBlur: { value: 0 }, uAO: { value: 1 }, uSteps: { value: small ? 7 : 10 }, uShaft: { value: 1.6 }, uGrade: { value: 1 }, uBoat: { value: new THREE.Vector4(1e6, 0, 0, 1) }, uBoatY: { value: 0 }, uCap: { value: .045 }, uKeep: { value: .75 }, uMan: U.uMan, uSunDir: U.uSunDir, uSunColor: U.uSunColor, uShadow: U.uShadow, uShadowM: U.uShadowM, uShadowC: U.uShadowC };
  const WORLD = /* glsl */`varying vec2 vUv; uniform sampler2D uDepth, uColor, uFx; uniform mat4 uInv, uPrev; uniform vec3 uEye, uMan, uSunDir, uSunColor; uniform vec2 uPx; uniform float uProj, uBlur, uAO, uShaft, uGrade, uBoatY, uCap, uKeep; uniform vec4 uBoat; uniform int uSteps;
    vec3 world(vec2 uv) { vec4 p = uInv * vec4(vec3(uv, texture2D(uDepth, uv).r) * 2.0 - 1.0, 1.0); return p.xyz / p.w; }`;
  const mat = f => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: VERT, fragmentShader: WORLD + f });
  const shade = mat(/* glsl */`uniform sampler2DShadow uShadow; uniform mat4 uShadowM; uniform vec4 uShadowC;
    void main() {
      vec3 P = world(vUv), E = P - uEye; float dist = length(E), ao = 0.0, noise = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
      if (uAO > 0.5 && dist < 120.0) {
        vec3 a = world(vUv + vec2(uPx.x, 0)) - P, b = P - world(vUv - vec2(uPx.x, 0)), c = world(vUv + vec2(0, uPx.y)) - P, d = P - world(vUv - vec2(0, uPx.y));
        vec3 N = normalize(cross(dot(a, a) < dot(b, b) ? a : b, dot(c, c) < dot(d, d) ? c : d)); float R = 1.1, s = clamp(R * uProj / dist, 0.006, 0.11);
        for (int i = 0; i < 8; i++) { float t = (float(i) + noise) / 8.0, g = float(i) * 2.4 + noise * 6.2832; vec3 v = world(vUv + vec2(cos(g) * uPx.x / uPx.y, sin(g)) * s * t) - P; float q = dot(v, v); ao += max(dot(v, N) - 0.012 * dist * 0.2 - 0.03, 0.0) / (q + 0.06) * step(q, R * R * 2.0); }
        ao = clamp(ao / 8.0 * 1.5, 0.0, 1.0) * (1.0 - smoothstep(45.0, 120.0, dist));
      }
      vec3 dir = E / max(dist, 1e-3); float L = min(dist, 95.0), st = L / float(uSteps), sum = 0.0, all = 0.0;
      for (int i = 0; i < uSteps; i++) { float t = (float(i) + noise) * st; vec3 p = uEye + dir * t; float lit = 1.0; if (distance(p.xz, uShadowC.xy) < uShadowC.z * 0.98) lit = texture(uShadow, (uShadowM * vec4(p, 1.0)).xyz); float w = exp(-t * 0.018) * (0.45 + 0.75 * exp(-max(p.y - uEye.y + 1.5, 0.0) * 0.10)); sum += lit * w; all += w; } // the haze hangs low
      sum *= 0.45 + 2.9 * (1.0 - sum / max(all, 1e-4)); // beams stand out where light breaks through shade; open ground gets only a thin veil
      gl_FragColor = vec4(1.0 - ao, sum * st * 0.018 , min(dist, 6000.0), 1.0);
    }`);
  const soft = mat(/* glsl */`void main() { vec4 c = texture2D(uFx, vUv); vec2 s = vec2(0.0); float w = 0.0; for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec4 t = texture2D(uFx, vUv + (vec2(x, y) + 0.5) * uPx); float k = 1.0 / (1.0 + 40.0 * abs(t.b - c.b) / c.b); s += t.rg * k; w += k; } gl_FragColor = vec4(s / w, c.b, 1.0); }`);
  const out = mat(/* glsl */`
    bool walker(vec3 p) { // you, or your boat, rower and oars: what moves along with the camera
      if (length(p.xz - uMan.xz) < uKeep && p.y > uMan.y - 0.05 && p.y < uMan.y + 2.0) return true;
      vec2 d = p.xz - uBoat.xy; if (dot(d, d) > 24.0) return false; float a = abs(dot(d, uBoat.zw)), o = abs(d.x * uBoat.w - d.y * uBoat.z), y = p.y - uBoatY; return y > 0.08 && y < 2.0 && a < 4.4 && o < (a < 2.6 ? 3.1 : 0.5);
    }
    vec3 grade(vec3 c) { // autumn noon: cool, slightly lifted shade; warm light; richer colour; a soft shoulder and a faint vignette
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722)), hi = smoothstep(0.12, 0.75, l); c *= mix(vec3(0.94, 1.0, 1.07), vec3(1.05, 1.01, 0.93), hi);
      float sat = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)); c = max(vec3(0.0), mix(vec3(l), c, 1.0 + 0.20 * (1.0 - smoothstep(0.2, 0.7, sat)))); // muted colours gain most, vivid leaves stay put
      vec3 s = sqrt(min(c, 1.0)); s = mix(s, s * s * (3.0 - 2.0 * s), 0.22); c = mix(s * s, c, step(1.0, c));
      vec2 v = vUv - 0.5; return c * (1.0 - 0.32 * smoothstep(0.18, 0.62, dot(v, v) * 1.25));
    }
    void main() {
      vec3 P = world(vUv), E = P - uEye, col = texture2D(uColor, vUv).rgb; float dist = length(E); vec3 dir = E / max(dist, 1e-3);
      if (uBlur > 0.01 && !walker(P)) { // smear along the way each point moved since the last frame; you stay sharp
        vec4 q = uPrev * vec4(P, 1.0); vec2 vel = (vUv - (q.xy / q.w * 0.5 + 0.5)) * uBlur; float l = length(vel); vel *= min(1.0, uCap / max(l, 1e-5));
        if (q.w > 0.0 && l > 0.0004) { float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), w = 1.0; for (int i = 0; i < 9; i++) { vec2 t = vUv + vel * ((float(i) + n) / 9.0 - 0.5); if (t.x < 0.0 || t.y < 0.0 || t.x > 1.0 || t.y > 1.0 || walker(world(t))) continue; col += texture2D(uColor, t).rgb; w += 1.0; } col /= w; }
      }
      vec4 f = texture2D(uFx, vUv); if (uAO > 0.5) col *= mix(vec3(0.42, 0.45, 0.55), vec3(1.0), f.r);
      float c = dot(dir, uSunDir), phase = 0.03 + 0.14 * pow(max(c, 0.0), 2.0) + 0.50 * pow(max(c, 0.0), 5.0) + 0.55 * pow(max(c, 0.0), 24.0); col += uSunColor * vec3(1.0, 0.93, 0.76) * f.g * phase * uShaft; // sunbeams
      col = mix(col, grade(col), uGrade);
      col = mix(col, 0.9 + 0.1 * (1.0 - exp(-(col - 0.9) / 0.1)), step(0.9, col)); // glints roll off instead of clipping
      gl_FragColor = vec4(col, 1.0);
      #include <colorspace_fragment>
      gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
    }`);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shade), qs = new THREE.Scene(), qc = new THREE.Camera(); quad.frustumCulled = false; qs.add(quad);
  const pass = (m, rt) => { quad.material = m; renderer.setRenderTarget(rt); renderer.render(qs, qc); }, vp = new THREE.Matrix4(), old = new THREE.Vector3(); let blur = 0, first = true;
  return { quality: small ? 1 : 2, u, render(scene, camera, rush, dt, boat) { // rush: how hard to blur, 0 when still, 1 at a sprint
    if (this.quality < 1) { renderer.setRenderTarget(null); renderer.render(scene, camera); first = true; return; }
    renderer.getDrawingBufferSize(size); if (main.width !== size.x || main.height !== size.y) { main.setSize(size.x, size.y); const k = small ? 3 : 2; fx.setSize(Math.ceil(size.x / k), Math.ceil(size.y / k)); fy.setSize(fx.width, fx.height); }
    renderer.setRenderTarget(main); renderer.clear(); renderer.render(scene, camera);
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); u.uInv.value.copy(vp).invert(); u.uEye.value.copy(camera.position); u.uPx.value.set(1 / fx.width, 1 / fx.height); u.uProj.value = camera.projectionMatrix.elements[5] / 2; u.uAO.value = this.quality > 1 ? 1 : 0;
    if (boat) { u.uBoat.value.set(boat.x, boat.z, -Math.sin(boat.h), -Math.cos(boat.h)); u.uBoatY.value = boat.y; } else u.uBoat.value.set(1e6, 0, 0, 1); u.uCap.value = boat ? .075 : .045;
    blur += ((still ? 0 : +rush) - blur) * Math.min(1, dt * 6); if (first || old.distanceTo(camera.position) > 3) u.uPrev.value.copy(vp); old.copy(camera.position); first = false; // no smear after a jump cut
    u.uBlur.value = blur * 1.5 * Math.min(1, 1 / 60 / Math.max(dt, .004));
    u.uFx.value = null; pass(shade, fx); u.uFx.value = fx.texture; pass(soft, fy); u.uFx.value = fy.texture; pass(out, null); u.uPrev.value.copy(vp);
  } };
}

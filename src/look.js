// look.js: the whole look in one place. Midday in mid-October, cozy but accurate: soft two-tone (cel) light, cool
// blue shade, hazy distance, autumn leaves. Every material uses the same light and fog, so change it here.
import * as THREE from 'three';

export const palette = {
  wall: '#d9cfbf', wallJitter: 0.035, roof: '#a9a59d', roofPitched: '#8d857b', trim: '#ebe3d3', base: '#b5aa98', glass: '#4f6470',
  ground: '#b9a55a', lawn: '#8fa948', wood: '#a8743a', pitch: '#86a844', litter: ['#d9822b', '#c8502a', '#e0ac38', '#9c6a35'],
  water: '#2f6f86', path: '#bcb6a9', dirt: '#b08d5f', road: '#8b8a8c', brick: '#c07a58', concrete: '#d3cabb', steps: '#c9bfae',
  marsh: '#b58e48',
  crowns: ['#e08a2a', '#d4632a', '#e8b43a', '#c9472c', '#dd9d34', '#b9a13c', '#a8662f'], conifer: '#4d7347', trunk: '#75604d',
  skyTop: '#3f8fd6', skyMid: '#8cc4ea', horizon: '#d8e8ec', horizonSun: '#f6ecd2', sun: '#fff3cf',
  sunElevation: 38, sunAzimuth: 200,       // where the midday sun really is here in October (degrees, from north)
  sunTint: [1.10, 1.02, 0.86], shadeMul: [0.50, 0.60, 0.80], bounce: [0.10, 0.07, 0.03],
  fog: [0.00034, 0.00010, 1 / 40, 0.86], fogDesat: 0.08,
};

const v3 = a => new THREE.Vector3(...a);
const lin = hex => new THREE.Color(hex);
const sunDir = () => {
  const e = THREE.MathUtils.degToRad(palette.sunElevation), a = THREE.MathUtils.degToRad(palette.sunAzimuth);
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); // -z is north
};

// Shared uniforms: every material spreads these in, so changing one value here changes the whole world.
export const U = {
  uSunDir: { value: sunDir() }, uSunTint: { value: v3(palette.sunTint) }, uShadeMul: { value: v3(palette.shadeMul) },
  uBounce: { value: v3(palette.bounce) }, uHorizon: { value: lin(palette.horizon) }, uHorizonSun: { value: lin(palette.horizonSun) },
  uFog: { value: new THREE.Vector4(...palette.fog) }, uFogDesat: { value: palette.fogDesat },
  uMan: { value: new THREE.Vector3(0, -999, 0) }, uShadow: { value: null }, uShadowM: { value: new THREE.Matrix4() }, uShadowC: { value: new THREE.Vector4(0, 0, 0.001, 0.1) },
  uSkyTop: { value: lin(palette.skyTop) }, uSkyMid: { value: lin(palette.skyMid) }, uSunColor: { value: lin(palette.sun) },
};

// Cel light: lit or shade with a tight painted edge, plus one brighter step where a surface faces the sun squarely.
// Shade multiplies the surface's own colour, so red leaves stay red. sunVis() is the cast shadow (shadow.js).
export const LIGHT = /* glsl */`
uniform vec3 uSunDir, uSunTint, uShadeMul, uBounce, uMan;
uniform sampler2DShadow uShadow; uniform mat4 uShadowM; uniform vec4 uShadowC; // C: centre x, z, radius, texel in metres
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float sunVis(vec3 p, vec3 n) {
  float v = 1.0, edge = distance(p.xz, uShadowC.xy) / uShadowC.z;
  if (edge < 1.0) {
    vec3 q = (uShadowM * vec4(p + n * (0.06 + uShadowC.w * 1.5), 1.0)).xyz; float t = 0.7 / float(textureSize(uShadow, 0).x);
    v = 0.25 * (texture(uShadow, q + vec3(-t, -t, 0.0)) + texture(uShadow, q + vec3(t, -t, 0.0)) + texture(uShadow, q + vec3(-t, t, 0.0)) + texture(uShadow, q + vec3(t, t, 0.0)));
    v = mix(smoothstep(0.2, 0.8, v), 1.0, smoothstep(0.8, 1.0, edge));
  }
  vec2 m = uMan.xz - p.xz; float k = dot(m, uSunDir.xz) / dot(uSunDir.xz, uSunDir.xz), y = p.y + k * uSunDir.y - uMan.y; // the walker's own shadow
  if (k > 0.02 && k < 6.0 && y > -0.1 && y < 1.84) { // legs, body, then a round head
    float h = (y - 1.62) / 0.23, w = y > 1.42 ? 0.18 * sqrt(max(0.0, 1.0 - h * h)) : mix(0.13, 0.25, smoothstep(0.6, 0.95, y)) - 0.1 * smoothstep(1.28, 1.42, y);
    v *= smoothstep(w - 0.02, w + 0.02, length(m - k * uSunDir.xz));
  }
  return v;
}
vec3 twoTone(vec3 albedo, vec3 n, float shadow) {
  float ndl = dot(n, uSunDir), lit = smoothstep(0.0, 0.09, ndl) * shadow, wall = 1.0 - abs(n.y);
  vec3 sun = albedo * uSunTint * (0.93 + 0.13 * smoothstep(0.62, 0.70, ndl));
  vec3 shade = albedo * uShadeMul * (0.94 + 0.14 * smoothstep(-0.2, 0.9, n.y)) + albedo * uBounce * wall;
  return mix(shade, sun, lit);
}
float rim(vec3 n, vec3 p) { float f = 1.0 - max(dot(n, normalize(cameraPosition - p)), 0.0); return smoothstep(0.62, 0.70, f) * smoothstep(-0.3, 0.5, dot(n, uSunDir)); }`;

// Fog to the horizon colour: exponential distance fog plus analytic height fog, capped so far silhouettes survive.
// The fog colour is the sky's horizon colour in the view direction, so terrain melts into the sky dome (sky.js).
export const FOG = /* glsl */`
uniform vec3 uHorizon, uHorizonSun; uniform vec4 uFog; uniform float uFogDesat;
vec3 horizonColor(vec3 dir) {
  vec2 d = normalize(dir.xz + 1e-5), s = normalize(uSunDir.xz + 1e-5);
  return mix(uHorizon, uHorizonSun, pow(max(dot(d, s), 0.0), 4.0));
}
vec3 fog(vec3 col, vec3 wp) {
  vec3 v = wp - cameraPosition; float d = length(v), k = uFog.z;
  float fd = 1.0 - exp(-uFog.x * d);
  float hi = abs(v.y) > 0.01 ? (exp(-k * cameraPosition.y) - exp(-k * wp.y)) / (k * v.y) * d : exp(-k * cameraPosition.y) * d;
  float f = min(1.0 - (1.0 - fd) * exp(-uFog.y * max(hi, 0.0)), uFog.w);
  col = mix(col, vec3(dot(col, vec3(0.299, 0.587, 0.114))), uFogDesat * f);
  return mix(col, horizonColor(v / max(d, 1e-3)), f);
}`;

// One shared material for anything coloured per vertex (trees, the player, hand-built landmarks). Instanced meshes
// with instance colours multiply them in where the vertex attribute aTint says so. Share it: a new ShaderMaterial
// per object costs a program switch.
export function solidMaterial(defines = {}) {
  return new THREE.ShaderMaterial({
    defines, uniforms: { ...U },
    vertexColors: true,
    vertexShader: /* glsl */`
      varying vec3 vCol, vN, vWorld;
      #ifdef USE_INSTANCING_COLOR
      attribute float aTint; // how much the per-instance colour applies (trees: crown 1, trunk 0)
      #endif
      #ifdef LANDMARK
      attribute float aKind; varying float vKind;
      #endif
      void main() {
        #ifdef LANDMARK
        vKind = aKind;
        #endif
        mat4 m = modelMatrix;
        #ifdef USE_INSTANCING
        m = m * instanceMatrix;
        #endif
        vCol = color;
        #ifdef USE_INSTANCING_COLOR
        vCol *= mix(vec3(1.0), instanceColor, aTint);
        #endif
        vec4 wp = m * vec4(position, 1.0); vWorld = wp.xyz;
        vN = normalize(mat3(m) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */`${LIGHT}${FOG}
      varying vec3 vCol, vN, vWorld;
      #ifdef LANDMARK
      // aKind: 0 plain, 1 rubble-aggregate concrete, 2 glass, 3 board-marked concrete, 4 upright ribs, 5 upright boards (landmarks/kit.js sets it)
      varying float vKind; uniform vec3 uSkyMid, uSkyTop;
      float cell(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float blot(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(cell(i), cell(i + vec2(1, 0)), f.x), mix(cell(i + vec2(0, 1)), cell(i + vec2(1, 1)), f.x), f.y); }
      vec3 surface(vec3 col, vec3 n) {
        if (vKind < 0.5 || abs(n.y) > (vKind > 3.5 ? 0.997 : 0.7) && vKind != 2.0) return col;
        vec2 uv = vec2(dot(vWorld.xz, normalize(vec2(-n.z, n.x) + 1e-5)), vWorld.y); float w = max(fwidth(uv.x), fwidth(uv.y));
        if (vKind < 1.5) { // painted stone chips up close, soft stains far away
          vec2 q = mat2(0.82, 0.57, -0.57, 0.82) * uv; float near = 1.0 - smoothstep(0.02, 0.09, w);
          float chip = blot(q * vec2(4.2, 7.5) + 2.2 * blot(q * 2.1 + 5.0)), mott = blot(q * 0.9 + 1.5 * blot(q * 0.6));
          return col * (0.94 + 0.09 * mott + 0.05 * blot(uv * 0.24 + 9.0)) * mix(1.0, 0.97 + 0.07 * smoothstep(0.62, 0.72, chip) - 0.08 * (1.0 - smoothstep(0.22, 0.32, chip)), near);
        }
        if (vKind < 2.5) { // glass: darker looking straight in, sky at a glancing angle, soft diagonal streaks
          vec3 v = normalize(cameraPosition - vWorld); float f = pow(1.0 - abs(dot(n, v)), 2.0), s = smoothstep(0.55, 0.6, blot(vec2(uv.x * 0.22 + uv.y * 0.35, 3.0)));
          return mix(col, mix(uSkyMid, uSkyTop, 0.35), 0.06 + 0.5 * f + 0.10 * s);
        }
        if (vKind > 4.5) { // concrete poured against rough upright planks about 18 cm wide, each its own tone, streaked by rain
          float k = uv.x / 0.18, far = 1.0 - smoothstep(0.05, 0.16, w), line = 1.0 - smoothstep(0.008, 0.008 + w, abs(fract(k) - 0.5) * 0.18);
          return col * (0.95 + 0.10 * mix(0.5, cell(vec2(floor(k + 0.5), 3.0)), far)) * (1.0 - 0.10 * line * far) * (0.94 + 0.10 * blot(uv * vec2(1.1, 0.16)));
        }
        if (vKind > 3.5) { // standing-seam metal or ribbed block: a thin dark line every 60 cm, each strip slightly its own tone
          float k = uv.x / 0.6, line = 1.0 - smoothstep(0.03, 0.03 + w + 0.01, abs(fract(k) - 0.5) * 0.6);
          return col * (0.94 + 0.12 * mix(0.5, cell(vec2(floor(k + 0.5), 7.0)), 1.0 - smoothstep(0.1, 0.4, w)) ) * (1.0 - 0.22 * line * (1.0 - smoothstep(0.03, 0.14, w))) * (0.97 + 0.06 * blot(uv * vec2(0.9, 0.35)));
        }
        float near = 1.0 - smoothstep(0.02, 0.09, w); // the grain of the wooden boards it was poured against
        return col * (0.96 + 0.08 * blot(uv * vec2(0.5, 1.3))) * (1.0 - 0.07 * near * (1.0 - smoothstep(0.02, 0.02 + w + 0.01, abs(fract(uv.y * 4.0) - 0.5) / 4.0)));
      }
      #endif
      void main() {
        vec3 n = normalize(vN), c;
        #ifdef LANDMARK
        c = twoTone(surface(vCol, n), n, sunVis(vWorld, n));
        #elif defined(HERO)
        c = twoTone(vCol, n, 1.0) + vCol * uSunTint * 0.55 * rim(n, vWorld); // the walker catches a bright sunny rim
        #else
        c = twoTone(vCol, n, sunVis(vWorld, n));
        #endif
        gl_FragColor = vec4(fog(c, vWorld), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

// Paint a geometry with one colour as a vertex attribute (so differently coloured parts can be merged into one mesh).
export function paint(geo, hex) {
  const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}

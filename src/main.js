// main.js: loads the baked campus, builds the world in stages, runs the loop.
import * as THREE from 'three';
import { makeHeightField, buildTerrain } from './terrain.js';
import { paintGround } from './ground.js';
import { buildBuildings } from './buildings.js';
import { buildTrees } from './trees.js';
import { buildDecks } from './decks.js';
import { buildSky } from './sky.js';
import { createPlayer } from './player.js';
import { buildGrass } from './grass.js';
import { createShadow } from './shadow.js';
import { installDebug } from './debug.js';
import { LANDMARKS, BRIDGES, buildLandmarks } from './landmarks/index.js';
import { toPts, inside, area } from './geom.js';

const $ = id => document.getElementById(id);
const bar = (p, text) => { $('bar').style.transform = `scaleX(${p})`; if (text) $('status').textContent = text; };
const tick = () => new Promise(r => setTimeout(r, 0));
const fail = msg => { $('status').textContent = msg; $('loading').classList.add('error'); throw new Error(msg); };
const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1 && innerWidth < 900;
let got = 0;
const get = async (f, as) => { const r = await fetch(`data/${f}`).catch(() => null); if (!r?.ok) fail(`Could not load the campus (${f}). Check your connection and reload.`); const v = await r[as](); bar(.02 + .1 * ++got); return v; };

async function main() {
  const canvas = $('view'); if (touch) document.body.classList.add('touch');
  if (!canvas.getContext('webgl2')) fail('This needs WebGL 2. Try a recent Chrome, Firefox or Safari.');
  bar(.02, 'Loading the campus');
  const slow = setTimeout(() => bar(.6, 'Still building the campus'), 12000);
  const [data, pave, core, outer, trees16] = await Promise.all([get('world.json', 'json'), get('paving.png', 'blob').then(b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })), ...['core', 'outer', 'trees'].map(n => get(n + '.bin', 'arrayBuffer').then(b => new Int16Array(b)))]);
  $('credit').textContent = data.credits.join(' · ');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, .3, 9000);
  const shadow = createShadow(touch ? 1536 : 3072, touch ? 75 : 140);
  bar(.45, 'Shaping the ground'); await tick();
  const field = makeHeightField(data.core, core, data.flats), { heightAt } = field, ground = paintGround(data, field, trees16, pave, renderer, touch);
  const terrain = buildTerrain(field, ground, data.outer, outer), decks = buildDecks(data, heightAt, BRIDGES);
  bar(.6, 'Raising the buildings'); await tick();
  const buildings = buildBuildings(data, heightAt, new Set(Object.keys(LANDMARKS))), landmarks = buildLandmarks(buildings, heightAt, data);
  bar(.8, 'Planting the trees'); await tick();
  const trees = buildTrees(trees16, data, heightAt, buildings, ground, landmarks.clear), sky = buildSky(renderer), grass = buildGrass(field, ground, touch); if (touch) trees.range = 30;
  const player = createPlayer({ camera, dom: canvas, heightAt, deckAt: decks.deckAt, isWater: ground.isWater, trunks: trees.trunks, field, buildings });
  scene.add(terrain.group, decks.mesh, buildings.group, landmarks.group, trees.group, sky.mesh, player.rig, grass.mesh);
  const hide = [terrain.group, sky.mesh, player.rig, grass.mesh];
  const home = data.decks.find(d => d.name === 'Faryon Bridge')?.p; // start on the bridge between the two banks
  player.go(home ? home[66] : 0, home ? home[68] : 0); player.look(2.05, -.12); player.state.yaw = 2.05; // on the east half, looking along the bridge to the West Bank and Bata Library

  const named = data.areas.filter(a => a.name).map(a => ({ name: a.name, rings: a.rings.map(toPts) })).map(a => ({ ...a, size: Math.abs(area(a.rings[0])) })).sort((a, b) => a.size - b.size);
  const labels = buildings.records.filter(b => b.name); let placeAt = 0;
  const place = t => { // the named building within 8 m, else the smallest named area
    if (t - placeAt < 250) return; placeAt = t; const { x, z } = player.pos; let best = null, bd = 64;
    for (const b of labels) { const [a, c, d, e] = b.box, dx = Math.max(a - x, 0, x - d), dz = Math.max(c - z, 0, z - e), s = dx * dx + dz * dz; if (s < bd) { bd = s; best = b; } }
    const s = best?.name || named.find(a => inside(a.rings, x, z))?.name || ''; if ($('place').textContent !== s) $('place').textContent = s;
  };
  const resize = () => {
    const w = innerWidth || 1280, h = innerHeight || 800, cap = touch ? 1.6e6 : 3.7e6;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(cap / (w * h)))); renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize); resize();
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); $('loading').classList.remove('done'); $('status').textContent = 'The graphics stopped. Reload the page to continue.'; });

  const frame = dt => {
    player.update(dt);
    const fc = window.toolkit?.freeCam; if (fc) { camera.position.set(...fc.pos); camera.lookAt(...fc.at); }
    sky.update(camera.position); const now = performance.now() / 1000 % 3600; terrain.update(now); grass.update(player.pos, now); trees.time.value = now;
    shadow.update(renderer, scene, camera, hide, trees); trees.update(camera.position); place(performance.now());
    renderer.render(scene, camera);
  };
  const info = { buildings: buildings.stats, landmarks: landmarks.stats, trees: trees.stats };
  installDebug({ renderer, frame, player, heightAt, info }); console.info('built', info);
  let last = performance.now(); renderer.setAnimationLoop(t => { frame(Math.min(.1, Math.max(0, t - last) / 1000)); last = t; });
  clearTimeout(slow); bar(1, ''); $('loading').classList.add('done');
}
main().catch(e => { console.error(e); if (!$('loading').classList.contains('error')) fail(`Something went wrong: ${e.message}`); });

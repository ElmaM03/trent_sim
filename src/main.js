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
import { findPlaces, placeAt, areaAt } from './places.js';
import { createMap } from './map.js';
import { createTitle } from './title.js';

const $ = id => document.getElementById(id);
const bar = (p, text) => { $('bar').style.transform = `scaleX(${p})`; if (text) $('status').textContent = text; };
const tick = () => new Promise(r => setTimeout(r, 0));
const fail = msg => { $('status').textContent = msg; $('title').classList.remove('ready', 'done'); $('title').inert = false; $('title').classList.add('error'); throw new Error(msg); };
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
  const buildings = buildBuildings(data, heightAt, new Set(Object.keys(LANDMARKS))), landmarks = buildLandmarks(buildings, heightAt, data, ground);
  bar(.8, 'Planting the trees'); await tick();
  const trees = buildTrees(trees16, data, heightAt, buildings, ground, landmarks.clear), sky = buildSky(renderer), grass = buildGrass(field, ground, touch); if (touch) trees.range = 30;
  const player = createPlayer({ camera, dom: canvas, heightAt, deckAt: decks.deckAt, under: decks.under, isWater: ground.isWater, trunks: trees.trunks, field, buildings });
  scene.add(terrain.group, decks.mesh, buildings.group, landmarks.group, trees.group, sky.mesh, player.rig, grass.mesh);
  const hide = [terrain.group, sky.mesh, player.rig, grass.mesh];
  const home = data.decks.find(d => d.name === 'Faryon Bridge')?.p; // start on the bridge between the two banks
  player.go(home ? home[66] : 0, home ? home[68] : 0); player.look(2.05, -.12); player.state.yaw = 2.05; // on the east half, looking along the bridge to the West Bank and Bata Library

  // ---- names: the label under the minimap always says where you are; the banner greets you once at each new place
  const places = findPlaces(data), seen = new Map(); let nameAt = 0, bannerOff = 0;
  const name = t => {
    if (bannerOff && t > bannerOff) { bannerOff = 0; $('banner').classList.remove('on'); }
    if (t - nameAt < 250) return; nameAt = t; const { x, z } = player.pos, p = placeAt(places, x, z), s = p?.name || areaAt(data, x, z);
    if ($('where').textContent !== s) $('where').textContent = s;
    if (p) { if (t - (seen.get(p) ?? -1e9) > 90000) { $('banner').firstElementChild.textContent = p.name; $('banner').lastElementChild.textContent = p.bank; $('banner').classList.add('on'); bannerOff = t + 3600; } seen.set(p, t); }
  };
  const map = createMap({ data, field, trees: trees16, pave, places, player, small: touch, onToggle: on => { player.pause(on); if (on) document.exitPointerLock?.(); else canvas.focus({ preventScroll: true }); } });
  const title = createTitle({ camera, places, heightAt, onStart: () => { document.body.classList.add('playing'); player.pause(false); canvas.focus({ preventScroll: true }); setTimeout(() => $('hint').classList.add('gone'), 14000); } });
  player.pause(true); player.update(0);
  addEventListener('keydown', e => { if (title.on || e.repeat || e.metaKey || e.ctrlKey) return; if (e.code === 'KeyM') map.show(!map.open); else if (e.code === 'Escape' && map.open) map.show(false); });
  const resize = () => {
    const w = innerWidth || 1280, h = innerHeight || 800, cap = touch ? 1.6e6 : 3.7e6;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(cap / (w * h)))); renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize); resize();
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); $('title').inert = false; $('title').classList.remove('ready', 'done'); $('title').classList.add('error'); $('status').textContent = 'The graphics stopped. Reload the page to continue.'; });

  const frame = dt => {
    if (title.on) title.update(dt); else player.update(dt);
    const fc = window.toolkit?.freeCam; if (fc) { if (fc.fov) { camera.fov = fc.fov; camera.updateProjectionMatrix(); } camera.position.set(...fc.pos); camera.lookAt(...fc.at); }
    sky.update(camera.position); const now = performance.now() / 1000 % 3600; terrain.update(now); grass.update(player.pos, now); trees.time.value = now;
    shadow.update(renderer, scene, camera, hide, trees); trees.update(camera.position); if (!title.on) { name(performance.now()); map.draw(); }
    renderer.render(scene, camera);
  };
  const info = { buildings: buildings.stats, landmarks: landmarks.stats, trees: trees.stats };
  installDebug({ renderer, frame, player, heightAt, info }); Object.assign(window.toolkit, { title, map, places }); console.info('built', info);
  let last = performance.now(); renderer.setAnimationLoop(t => { frame(Math.min(.1, Math.max(0, t - last) / 1000)); last = t; });
  clearTimeout(slow); bar(1, ''); title.ready(); if (new URLSearchParams(location.search).has('play')) title.start(); // ?play skips the title while testing
}
main().catch(e => { console.error(e); if (!$('title').classList.contains('error')) fail(`Something went wrong: ${e.message}`); });

// landmarks/index.js: the registry of hand-built landmarks. One builder file per landmark, keyed here by the id of
// the map building it replaces (OSM "w<way id>" / "r<relation id>", or "s<n>" in the offline sample). The extruded
// building with that id is skipped (buildings.js), its footprint still blocks the player, and the builder's merged
// mesh stands in its place. See README.md in this folder for the workflow and the budget.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { palette, paint, solidMaterial } from '../look.js';

import { Kit } from './kit.js';
import { buildBata } from './bata.js';
import { buildStudentCentre } from './studentcentre.js';
import { buildAthletics } from './athletics.js';
import { buildWenjack } from './wenjack.js';
import { buildOtonabeeHall, buildOtonabeeRows } from './otonabee.js';
import { buildChamplainNorth, buildChamplainSouth, buildChamplainLow, buildBellTower, buildGreatHall } from './champlain.js';
import { buildEatonNorth, buildEatonSouth, buildEatonWalks, buildEatonBridge } from './eaton.js';
import { buildGzowski, buildNozhem, buildGathering, buildNothing } from './gzowski.js';
import { buildScience } from './science.js';
import { buildDNA, buildHealth, buildGreenhouse } from './dna.js';
import { buildEnviro, buildGardenGlass } from './enviro.js';
import { buildChem } from './chem.js';
import { buildStadium } from './stadium.js';
import { buildCourt } from './court.js';
import { buildAlumni } from './alumni.js';
import { buildMackenzie } from './mackenzie.js';
import { buildChildCare } from './childcare.js';
import { buildKawartha } from './kawartha.js';
import { buildRowing } from './rowing.js';
import { buildArchaeology } from './archaeology.js';
import { buildPowerHouse } from './powerhouse.js';
import { buildForensics } from './forensics.js';
import { buildBusStop } from './busstop.js';
import { buildBlackburn, buildBrickHouse, buildRoadLines } from './blackburn.js';
import { buildLamps } from './lamps.js';
import { buildFaryon } from './faryon.js';

export const LANDMARKS = {
  w294800007: buildBata, w77716615: buildBlackburn, w173343782: buildBrickHouse,
  w713036564: buildStudentCentre,
  w77716286: buildAthletics,
  w755551483: buildWenjack,
  w755552779: buildOtonabeeHall,
  w755552771: buildOtonabeeRows,
  w755549710: buildChamplainNorth, w755549711: buildChamplainSouth, w1301079309: buildChamplainLow, w1301082907: buildBellTower, w755549712: buildGreatHall,
  w77716059: buildEatonSouth, w1024957815: buildEatonNorth, 'l-191_-42': buildEatonWalks,
  w173715651: buildGzowski, w1227062622: buildNozhem, w173715653: buildGathering, w852063458: buildNothing,
  w755551482: buildScience,
  w173715451: buildDNA, w755552770: buildHealth, l391_47: buildGreenhouse,
  w755551488: buildEnviro, 'l90_-27': buildGardenGlass,
  w755551487_2: buildChem, l111_2: buildNothing, l165_1: buildNothing, l144_34: buildNothing,
  w755549709: buildAlumni, w472431544: buildMackenzie, w176975287: buildChildCare, l358_657: buildKawartha, w173343686: buildRowing, w173715572: buildArchaeology, w1301085427: buildForensics, l212_147: buildBusStop,
  w755549714_1: buildCourt, w755549714_2: buildCourt, w755549714_6: buildCourt,
};
// Landmarks with no building on the map
const PLACES = { stadium: buildStadium, powerhouse: buildPowerHouse, roadlines: buildRoadLines, lamps: buildLamps };
// Modelled bridges, by name, or by the rounded x,z of their first point when the map gives no name: decks.js keeps their walking surface but does not draw them.
export const BRIDGES = { 'Faryon Bridge': buildFaryon, '-157,32': buildEatonBridge };
export const bridgeKey = d => d.name || `${Math.round(d.p[0])},${Math.round(d.p[2])}`;

export function buildLandmarks(buildings, heightAt, data, ground) {
  const records = [...buildings.records, ...data.decks.filter(d => BRIDGES[bridgeKey(d)]).map(d => ({ id: bridgeKey(d), deck: d })), ...Object.keys(PLACES).map(id => ({ id }))];
  const material = solidMaterial({ LANDMARK: 1, CROWD: 1 }), group = new THREE.Group(), built = [], clear = []; Kit.ground = heightAt;
  for (const rec of records) {
    const build = LANDMARKS[rec.id] || BRIDGES[rec.id] || PLACES[rec.id];
    if (!build) continue;
    try {
      const obj = build({ THREE, building: rec, heightAt, palette, paint, mergeGeometries, material, data, ground });
      obj.name = `landmark:${rec.id}`;
      group.add(obj);
      for (const s of obj.userData.solids || []) { // walls outside the map footprint that should still stop the player
        const xs = s.rings[0].map(p => p[0]), zs = s.rings[0].map(p => p[1]);
        buildings.grid.add(s, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs));
      }
      if (rec.clear) clear.push(rec.clear); clear.push(...rec.clears || []);
      built.push(rec.id);
    } catch (e) { console.warn(`landmark ${rec.id} failed to build:`, e); } // a silent failure is easy to miss: check toolkit.info.landmarks
  }
  let triangles = 0, drawCalls = 0;
  group.traverse(o => { if (o.isMesh) { drawCalls++; const g = o.geometry; triangles += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
  return { group, clear, stats: { landmarks: built, drawCalls, triangles } };
}

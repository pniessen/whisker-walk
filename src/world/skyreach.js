// Skyreach, slice 1 (the glide prototype, behind ?skyreach=1 only): two cloud islands to WALK, a soft sea of clouds far below, and the sky.
// Its plan is skyreachplan.js (pure data the never-stuck sweep reads); this file draws it; the glide is skyglide.js (rules) and skyglidelive.js (the walk's hook). Nothing is saved,
// and no catalog row, map circle or gate offers the place.
//
// THE LOOK. Flat grass on each island, a short packed-earth path to the updraft pad, a pale disc for each pad, and a rim of soft cloud puffs
// all the way round (the rim is also the collider: no edge, no drop). Under each island a pale cloud body tapers away; below everything one
// big flat cloud plane that fades into the horizon, so the camera never sees ground and never looks at a void.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as b from './builder.js';
import { litMaterial } from '../render/materials.js';
import * as P from './skyreachplan.js';
import { createGlideLive } from './skyglidelive.js';

const SKY = { top: 0x7fb4e8, horizon: 0xf6ead0 }; // a bright morning, warm at the horizon
const SKY_DUSK = { top: 0x4a4478, horizon: 0xe0a080 };
const GRASS = 0x79ad57;
const CLOUD = 0xfbf8f2;
const CLOUD_SHADE = 0xdfe6f0;
const PAD = 0xe9f4ff;
const EARTH = 0xb69a74;

// Cloud stuff glows a little by itself, so a cloud's underside is pale too, never a dark grey belly.
const glow = (/** @type {THREE.ColorRepresentation} */ color) => litMaterial(color, { roughness: 1, emissive: color, emissiveIntensity: 0.45 });

/** One merged mesh of squashed puffs. @param {{ x: number, y: number, z: number, r: number, sy?: number }[]} puffs @param {THREE.ColorRepresentation} color @param {string} name */
function puffMesh(puffs, color, name) {
  const geos = puffs.map((p) => {
    const g = new THREE.SphereGeometry(1, 7, 5);
    g.scale(p.r, p.r * (p.sy ?? 0.8), p.r);
    g.translate(p.x, p.y, p.z);
    return g;
  });
  const m = new THREE.Mesh(mergeGeometries(geos, false), glow(color));
  m.name = name;
  m.userData.noCast = true;
  return m;
}

/** An island's grass, its cloud underside and its rim. @param {THREE.Scene} scene @param {P.Island} isl */
function island(scene, isl) {
  const top = new THREE.Mesh(new THREE.CircleGeometry(1, 36), litMaterial(GRASS, { roughness: 1 }));
  top.rotation.x = -Math.PI / 2;
  top.scale.set(isl.rx, isl.rz, 1);
  top.position.set(isl.x, 0, isl.z);
  top.name = `skyreach:grass-${isl.id}`;
  top.userData.ground = true;
  top.userData.noCast = true;
  scene.add(top);
  // the cloud body under it: an inverted cone, opened at the top, never seen from above
  const body = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 16, 1, true), glow(CLOUD_SHADE));
  body.rotation.x = Math.PI;
  body.scale.set(isl.rx * 0.98, 7, isl.rz * 0.98);
  body.position.set(isl.x, -3.5, isl.z);
  body.name = `skyreach:body-${isl.id}`;
  body.userData.noCast = true;
  scene.add(body);
  // the rim: every second collider puff is drawn, bigger and softer, over the ring the colliders make
  const rim = P.rimPuffs(isl).filter((_, i) => i % 2 === 0).map((p, i) => ({ x: p.x, y: 0.15 + (i % 3) * 0.06, z: p.z, r: 1.0 + (i % 4) * 0.1 }));
  scene.add(puffMesh(rim, CLOUD, `skyreach:rim-${isl.id}`));
}

/** A pad: a pale disc on the grass (the rising column is slice 2's). @param {THREE.Scene} scene @param {{ id: string, x: number, z: number, r: number }} pad */
function pad(scene, pad) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(pad.r, 24), glow(PAD));
  m.rotation.x = -Math.PI / 2;
  m.position.set(pad.x, 0.03, pad.z);
  m.name = `skyreach:${pad.id}`;
  m.userData.noCast = true;
  scene.add(m);
}

/** The short packed-earth path from the spawn to the pad. @param {THREE.Scene} scene */
function path(scene) {
  const len = P.PAD_A.x - P.SKYREACH_SPAWN.x;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.6), litMaterial(EARTH, { roughness: 1 }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(P.SKYREACH_SPAWN.x + len / 2, 0.02, 0);
  m.name = 'skyreach:path';
  m.userData.noCast = true;
  scene.add(m);
}

/** The one soft sea of clouds below both islands: a flat plane and a scatter of big puffs that fade into the horizon. Scenery only. @param {THREE.Scene} scene */
function sea(scene) {
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), glow(CLOUD));
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(20, P.SEA_Y, 0);
  plane.name = 'skyreach:sea';
  plane.userData.noCast = true;
  scene.add(plane);
  const puffs = [];
  for (let i = 0; i < 70; i++) {
    const a = i * 2.399963; // a spiral of puffs round the islands, none under them
    const d = 30 + Math.sqrt(i) * 14;
    const x = 20 + Math.cos(a) * d * 1.3;
    const z = Math.sin(a) * d;
    puffs.push({ x, y: P.SEA_Y + 0.6, z, r: 6 + (i % 5) * 1.6, sy: 0.35 });
  }
  scene.add(puffMesh(puffs, CLOUD, 'skyreach:sea-puffs'));
}

/** @param {THREE.Scene} scene */
export function build(scene) {
  b.applySky(scene, SKY.top, SKY.horizon);
  for (const isl of P.ISLANDS) island(scene, isl);
  path(scene);
  for (const p of P.PADS) pad(scene, p);
  sea(scene);
  return {
    name: 'Skyreach',
    colliders: P.SKYREACH_COLLIDERS.map((c) => ({ ...c })),
    bounds: { ...P.SKYREACH_BOUNDS },
    spawn: { ...P.SKYREACH_SPAWN },
    boxes: [],
    pois: [],
    collectibles: [],
    scenics: [],
    critterSpawns: [],
    moments: [],
    puddles: [],
    tippables: [],
    perches: [],
    strays: false, // two small islands in open air: no loners, colony cats or visitor (they would walk on the cloud sea, and a greet would outrank Glide)
    groundBounce: 0x79ad57,
    skyDusk: SKY_DUSK,
    // slice 2: the wind glide from either pad (world/skyglidelive.js)
    life: (/** @type {Parameters<typeof createGlideLive>[0]} */ ctx) => createGlideLive(ctx),
  };
}

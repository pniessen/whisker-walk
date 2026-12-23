// Skyreach: two cloud islands to walk, a soft sea of clouds far below, and the sky.
// Its plan is skyreachplan.js (pure data the never-stuck sweep reads); this file draws the still scenery; what moves and what can be used is skyreachlife.js
// (its meshes: skyreachparts.js), the glide is skyglide.js (rules) and skyglidelive.js (the walk's hook). Nothing is saved.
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
import { createSkyreachLife } from './skyreachlife.js'; import { addSkyreachTrees } from './skyreachtrees.js'; import { addSkyreachWeather } from './skyreachweather.js'; import { addFirstView } from './skyreachfirst.js'; import { paintSkyreachGround } from './skyreachground.js'; import { skychuteOn } from '../skychuteflag.js'; import { withSkychute } from './skychutewrap.js'; import { CLOUD_C_COLLIDERS, CLOUD_C_FLOOR } from './skychuteplan.js';
import { archGeometry, cushionPuffs } from './skyreachparts.js';

const SKY = { top: 0x7fb4e8, horizon: 0xf6ead0 }; // a bright morning, warm at the horizon
const SKY_DUSK = { top: 0x4a4478, horizon: 0xe0a080 };
const GRASS = 0x79ad57;
const CLOUD = 0xfbf8f2;
const RIM = 0xe6ebf5; // the near clouds and the pads are a shade down, or the cat washes out against them
const CLOUD_SHADE = 0xdfe6f0;
const PAD = 0x9fd0f2;
const EARTH = 0xb69a74;
const WOOD = 0x9a7552;

// Cloud stuff glows a little by itself, so a cloud's underside is pale too, never a dark grey belly.
const glow = (/** @type {THREE.ColorRepresentation} */ color, intensity = 0.45) => litMaterial(color, { roughness: 1, emissive: color, emissiveIntensity: intensity });

/** Add a mesh that casts no shadow. @param {THREE.Scene} scene @param {THREE.BufferGeometry} geo @param {THREE.Material} mat @param {string} name */
function still(scene, geo, mat, name) {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  m.userData.noCast = true;
  scene.add(m);
  return m;
}

/** One merged geometry of squashed puffs, `seg` sides round. @param {{ x: number, y: number, z: number, r: number, sy?: number }[]} puffs @param {number} seg */
function puffGeometry(puffs, seg) {
  return mergeGeometries(puffs.map((p) => {
    const g = new THREE.SphereGeometry(1, seg, 4);
    g.scale(p.r, p.r * (p.sy ?? 0.8), p.r);
    g.translate(p.x, p.y, p.z);
    return g;
  }), false);
}

/** The islands: both grass tops in one mesh, both cloud bellies in one, both rims in one. @param {THREE.Scene} scene */
function islands(scene) {
  const tops = P.ISLANDS.map((isl) => new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2).scale(isl.rx, 1, isl.rz).translate(isl.x, 0, isl.z));
  still(scene, mergeGeometries(tops, false), litMaterial(GRASS, { roughness: 1 }), 'skyreach:grass').userData.ground = true;
  // the cloud body under each: an inverted cone, opened at the top, never seen from above
  const bodies = P.ISLANDS.map((isl) => new THREE.ConeGeometry(1, 1, 16, 1, true).rotateX(Math.PI).scale(isl.rx * 0.98, 7, isl.rz * 0.98).translate(isl.x, -3.5, isl.z));
  still(scene, mergeGeometries(bodies, false), glow(CLOUD_SHADE), 'skyreach:bodies');
  // the rim: every second collider puff is drawn, bigger and softer, over the ring the colliders make
  const rim = P.ISLANDS.flatMap((isl) => P.rimPuffs(isl).filter((_, i) => i % 2 === 0).map((p, i) => ({ x: p.x, y: 0.15 + (i % 3) * 0.06, z: p.z, r: 1.0 + (i % 4) * 0.1 })));
  still(scene, puffGeometry(rim, 7), glow(RIM, 0.18), 'skyreach:rim');
}

/** The pads (pale discs on the grass) and the short packed-earth path from the spawn to the first one. @param {THREE.Scene} scene */
function padsAndPath(scene) {
  const discs = P.PADS.map((p) => new THREE.CircleGeometry(p.r, 24).rotateX(-Math.PI / 2).translate(p.x, 0.03, p.z));
  still(scene, mergeGeometries(discs, false), glow(PAD, 0.1), 'skyreach:pads');
  const len = P.PAD_A.x - P.SKYREACH_SPAWN.x;
  const path = new THREE.PlaneGeometry(len, 1.6).rotateX(-Math.PI / 2).translate(P.SKYREACH_SPAWN.x + len / 2, 0.02, 0);
  still(scene, path, litMaterial(EARTH, { roughness: 1 }), 'skyreach:path');
}

/** The bell's arch and the cloud cushion on ledge B. @param {THREE.Scene} scene */
function furniture(scene) {
  still(scene, archGeometry(), litMaterial(WOOD, { roughness: 1 }), 'skyreach:arch');
  still(scene, puffGeometry(cushionPuffs(), 7), glow(0xd9c8f5, 0.2), 'skyreach:cushion');
}

/** The one soft sea of clouds below both islands: a flat plane and a scatter of big puffs that fade into the horizon. Scenery only. @param {THREE.Scene} scene */
function sea(scene) {
  still(scene, new THREE.PlaneGeometry(500, 500).rotateX(-Math.PI / 2), glow(CLOUD), 'skyreach:sea').position.set(20, P.SEA_Y, 0);
  const puffs = [];
  for (let i = 0; i < 70; i++) {
    const a = i * 2.399963; // a spiral of puffs round the islands, none under them
    const d = 30 + Math.sqrt(i) * 14;
    const x = 20 + Math.cos(a) * d * 1.3;
    const z = Math.sin(a) * d;
    puffs.push({ x, y: P.SEA_Y + 0.6, z, r: 6 + (i % 5) * 1.6, sy: 0.35 });
  }
  // every second puff first, so the lite rung can draw just the first half and still have them all round (skyreachlife.js)
  still(scene, puffGeometry([...puffs.filter((_, i) => i % 2 === 0), ...puffs.filter((_, i) => i % 2 === 1)], 6), glow(CLOUD), 'skyreach:sea-puffs');
}

/** @param {THREE.Scene} scene */
export function build(scene) {
  b.applySky(scene, SKY.top, SKY.horizon);
  islands(scene);
  padsAndPath(scene);
  furniture(scene);
  sea(scene);
  return {
    name: 'Skyreach',
    colliders: [...P.SKYREACH_COLLIDERS, ...(skychuteOn() ? CLOUD_C_COLLIDERS : [])].map((c) => ({ ...c })), ...(skychuteOn() ? { floors: [{ ...CLOUD_C_FLOOR }] } : {}), // the third cloud (on unless ?skychute=0): its rim and its floor 30 m up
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
    groundBounce: 0x79ad57,
    strays: false, // two small islands over open air: no strays, wanderer or ghost (they would stand on the cloud sea and take the pad's button)
    skyDusk: SKY_DUSK,
    // the glide from either pad (skyglidelive.js) inside the place's life (skyreachlife.js): Wisp, the sky-flowers, the bell, the rainbow
    life: (/** @type {Parameters<typeof createSkyreachLife>[0]} */ ctx) => withSkychute(ctx, paintSkyreachGround(ctx).ride(addFirstView(ctx, addSkyreachWeather(ctx, addSkyreachTrees(ctx, createSkyreachLife(ctx, createGlideLive)))))), // the painted ground first, so the far view's cloud shadows reach it; the parachute (on unless ?skychute=0) outermost
  };
}

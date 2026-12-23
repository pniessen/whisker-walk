// The Island (the meeting place in the Pines' lake): the painted ground (the shared nature kit's ground, src/world/natureground*.js; docs/nature-kit/ground.md). The island's grass is part of the Pines' one
// ground mesh, which the Pines does not paint here (its island is "plain"), so this lays the kit's own surface as a round patch over just the island, a hair above it and polygon-offset (one draw, 48 triangles,
// no gap, no flicker), cut to the shore's own circle so it never covers the lake. It is painted edge to edge: sunny meadow turf with clover-green and dry-straw drifts, moss and a wet edge at the shore, a bed
// of fallen leaves round the Old Ash, and a trodden desire line from the bridge's landing in through the Meeting Ring's gap to the Ash and on to the Watch Rock. Then one merged mesh of tufts, half-sunk
// granite stones and pebbles. Seeded, no light, no collider, nothing moves (reduced motion is the same picture); LOW keeps the pattern with less grain and half the dressing, LITE the colours only.
// Never start-up: it is imported by island.js, which only the Pines' own download carries. Nothing is built when this file is imported, only inside paintIslandGround.
import * as THREE from 'three';
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';
import { withLocalUuids } from './localuuids.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
/** @typedef {{ x: number, z: number }} Spot */
/** @typedef {{ land: { x: number, z: number, r: number }, deck: { x1: number, z1: number, x2: number, z2: number }, ring: readonly Spot[], ash: Spot, watch: Spot, records: readonly Spot[], solid: readonly { x: number, z: number, r: number }[] }} IslandGroundWorld */

/** How far in from the shore's circle the painted patch stops (negative: it runs a hand past the circle, under the water's own edge, so no strip of plain ground shows). */
const RIM_IN = -0.15;
/** The dressing keeps this far in from the shore: the reeds stand on rings of 11.8 and 12.6 m. */
const DRESS_R = 10.9;
/** The base meadow: the plain grass's colour (0x56603e, lifted for the grass material) in four close tones, so each view stays as bright as before. */
const COLOURS = [0x525e3a, 0x57633a, 0x4d5a35, 0x5d6638];
export const ISLAND_STONES = Object.freeze([0x918b80, 0x8a8884, 0x9c9888, 0x78766d]);
export const ISLAND_TUFTS = Object.freeze([0x6b7a42, 0x7a8a4a, 0x5f7040, 0x8c8f52, 0xa09a5c]);

/** The desire line: landing, through the Ring's gap, to the Old Ash's south side, and east through the Ring to the Watch Rock. @param {IslandGroundWorld} w */
export function islandPaths(w) {
  const { deck, ring, ash, watch } = w;
  const gap = { x: (ring[3].x + ring[4].x) / 2, z: (ring[3].z + ring[4].z) / 2 }; // between the two north-west stones, where the bridge comes in
  const east = { x: (ring[0].x + ring[5].x) / 2, z: (ring[0].z + ring[5].z) / 2 }; // between the two east stones
  const north = { x: ash.x, z: ash.z - 2.6 }; // the Ash's north side, 2.6 m off its trunk
  return [{ w: 1.3, segs: [[deck.x1, deck.z1, gap.x, gap.z], [gap.x, gap.z, north.x, north.z], [north.x, north.z, east.x, east.z], [east.x, east.z, watch.x - 1.4, watch.z + 0.4]] }];
}

/** The recipe: the shore's circle, edge to edge. @param {IslandGroundWorld} w */
export function islandGroundRecipe(w) {
  const { land, ash } = w, R = land.r;
  return {
    ground: /** @type {const} */ ('meadow'),
    box: { minX: land.x - R - 0.5, maxX: land.x + R + 0.5, minZ: land.z - R - 0.5, maxZ: land.z + R + 0.5 },
    size: 512, // 5 cm a texel: the desire line's edges and the drifts are fine; the blades and grain are the repeating tile's
    seed: 71,
    colours: COLOURS,
    paths: islandPaths(w),
    water: (/** @type {number} */ x, /** @type {number} */ z) => R - Math.hypot(x - land.x, z - land.z), // distance to the lake: the shore is the island's own circle
    trees: [{ x: ash.x, z: ash.z, r: 1.0 }],
    zones: /** @type {Zone[]} */ ([
      { near: 'noise', scale: 9, within: 0.6, colour: 0x6f7c44, amount: 0.35, modeAmount: 0, wobble: 3 }, // broad clover-green sweeps
      { near: 'noise', scale: 6.5, within: 0.58, colour: 0x8c8c52, amount: 0.3, modeAmount: 0, wobble: 2.5 }, // dry, sun-bleached straw drifts
      { near: 'noise', scale: 3.2, within: 0.62, colour: 0x4d5c36, amount: 0.26, modeAmount: 0, wobble: 1.2 }, // darker, damper tussock hollows
      { near: (x, z) => Math.hypot(x - land.x, z - land.z) - (R - 3.2), from: 0, within: 3, colour: 0x4f6a38, amount: 0.3, modeAmount: 0, wobble: 1.5 }, // lusher, greener grass in the shore's last metres
      { near: (x, z) => Math.hypot(x - ash.x, z - ash.z) - 3.2, from: 0, within: 4.5, ground: 'litter', amount: 0.28, modeAmount: 0.3, wobble: 1.8 }, // the Ash's fallen leaves, thinning out under its crown
      { near: 'water', within: 2.4, ground: 'moss', amount: 0.45, modeAmount: 0, wobble: 1.3 }, // damp moss along the shore
      { near: 'water', within: 0.7, colour: 0x45502f, amount: 0.7, modeAmount: 0.1, wobble: 0.4 }, // dark wet turf at the water's lip
      { near: 'path', from: 0.15, within: 1.6, colour: 0x858048, amount: 0.4, modeAmount: 0.3, wobble: 0.9 }, // a dry, scuffed verge to the desire line
      { near: 'path', from: -0.25, within: 0.5, colour: 0x7f6234, amount: 0.9, mode: 0.1, wobble: 0.35 }, // the trodden line itself: calm and the clearest strip
      { near: (x, z) => w.ring.reduce((m, s) => Math.min(m, Math.hypot(x - s.x, z - s.z)), 99) - 0.65, within: 0.6, colour: 0x4b5a35, amount: 0.4, modeAmount: 0.2, wobble: 0.3 }, // trodden, damp round each sitting stone's foot
    ]),
    defaults: false, // this place's own zones, in its own colours: a grassy lake shore (no grey shingle), the Ash's leaves, and the desire line
    key: 'island',
  };
}

/** The seeded places for the dressing: off the desire line and the water, 1 m off anything a kid looks for, climbs or walks round, and in from the reeds. Same every time. @param {IslandGroundWorld} w */
export function islandDressingPlacements(w) {
  const { land } = w;
  return dressingPlacements({
    box: { minX: land.x - DRESS_R, maxX: land.x + DRESS_R, minZ: land.z - DRESS_R, maxZ: land.z + DRESS_R },
    seed: 73, tufts: 16, stones: 14, pebbles: 44, edge: 0.7,
    paths: islandPaths(w),
    water: (x, z) => DRESS_R - Math.hypot(x - land.x, z - land.z) + 0.5,
    trees: [{ x: w.ash.x, z: w.ash.z, r: 1.0 }],
    avoid: (x, z, r) => w.solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.5)
      || w.records.some((p) => Math.hypot(x - p.x, z - p.z) < 1.3 + r)
      || segGapDeck(w.deck, x, z) < 1.4 + r,
  });
}
const segGapDeck = (/** @type {IslandGroundWorld['deck']} */ d, /** @type {number} */ x, /** @type {number} */ z) => {
  const dx = d.x2 - d.x1, dz = d.z2 - d.z1, t = Math.max(0, Math.min(1, ((x - d.x1) * dx + (z - d.z1) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - d.x1 - dx * t, z - d.z1 - dz * t);
};

/**
 * Paints the island (the round patch and its dressing) into the scene, for the tier the walk builds at. Returns both handles (the walk takes the scene down at its end).
 * @param {import('three').Scene} scene @param {IslandGroundWorld} w @param {unknown} [tier]
 */
export function paintIslandGround(scene, w, tier) {
  return withLocalUuids('island-ground', () => {
    const t = /** @type {import('./naturegroundmat.js').TierLike} */ (tier);
    const floor = makePaintedGround({ ...islandGroundRecipe(w), cell: 100, grain: 0.5, tier: t });
    const disc = new THREE.CircleGeometry(w.land.r - RIM_IN, 48);
    disc.rotateX(-Math.PI / 2);
    disc.translate(w.land.x, 0.004, w.land.z);
    floor.object.geometry.dispose();
    floor.object.geometry = disc;
    floor.object.name = 'island:ground';
    floor.object.userData.ground = true; // rain and dusk darken it with the lawn it lies on (walklook.js)
    scene.add(floor.object);
    const dress = makeGroundDressing({ placements: islandDressingPlacements(w), colours: ISLAND_STONES, tuftColours: ISLAND_TUFTS, seed: 79, tier: t });
    dress.object.name = 'island:dressing';
    scene.add(dress.object);
    return { floor, dress };
  });
}

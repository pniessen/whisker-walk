// Fjord Harbour beauty pass: THE UNDERGROWTH. The banks beside the shelf path's foot and the east shore path were bare lawn with a few lone blades. Now two drifts of meadow, one on each bank, made with the nature kit
// (makeMeadow, docs/nature-kit/plants.md): soft-edged patches of broad arching grass tufts with buttercup (yellow), red campion (pink) and harebell (blue-violet) on stalks among them, thick enough to carpet the bank
// where it grows instead of dotting it. Grass with those three flowers is what a Norwegian fjord's thin coastal bank grows, beside spruce. The kit's willow, shrub, fern and vine are left out (being remade).
// Nothing on a path, the water's edge, a collider, a house, a story or an animal's spot (standOk, fjordground.js). Seeded only (the kit's own seeded streams). One draw (one meadow over both banks), no light, no collider.
// Wind and the cat's parting come from the kit's clock (`update(t, cat)`); reduced motion holds one still frame. LOW draws about half, LITE nothing (the kit's meadow keeps a seventh on LITE; this world draws none).
// Nothing at start-up: the fjord's lazy stage (fjordstageb.js) calls drawFjordUndergrowth and withFjordUndergrowth.
import { Group } from 'three';
import { makeMeadow } from './natureplantmeadow.js';
import { groundScale, standOk } from './fjordground.js';

/** @typedef {{ x: number, z: number, rx: number, rz: number, tufts: number }} Drift */
/** The two drifts, one on each bank where the paths run beside the spruce groves: a centre, the half-widths of the patch (x, z) and how many tufts are asked for. */
export const DRIFTS = /** @type {readonly Drift[]} */ (Object.freeze([
  { x: -24.0, z: 39.5, rx: 2.7, rz: 5.2, tufts: 32 }, { x: 24.4, z: 39.5, rx: 2.7, rz: 5.0, tufts: 30 },
]));
export const UNDERGROWTH_CAPS = Object.freeze({ tufts: 64, triangles: 2500 });
const GREEN = 0x6c9a4a;
const BLOOM = /** @type {readonly number[]} */ ([0xf2d23c, 0xd8689a, 0x8f7fc4]); // buttercup, red campion, harebell

const inDrift = (/** @type {Drift} */ d, /** @type {number} */ x, /** @type {number} */ z) => ((x - d.x) / d.rx) ** 2 + ((z - d.z) / d.rz) ** 2 <= 1;
/** May a plant of radius r stand here: inside the drift, and clear of everything the ground pass keeps clear (paths, water, colliders, houses, story and life spots). */
export function undergrowthOk(/** @type {Drift} */ d, /** @type {number} */ x, /** @type {number} */ z, r = 0.4) {
  return inDrift(d, x, z) && standOk(x, z, r);
}
/** The options of the one meadow over both drifts (shared by the build and the tests, so both see the same places): its area is the two drifts' box, and the drifts' own shapes say where a tuft may stand. */
export const meadowOptions = () => ({
  area: { minX: Math.min(...DRIFTS.map((d) => d.x - d.rx)), maxX: Math.max(...DRIFTS.map((d) => d.x + d.rx)), minZ: Math.min(...DRIFTS.map((d) => d.z - d.rz)), maxZ: Math.max(...DRIFTS.map((d) => d.z + d.rz)) },
  ok: (/** @type {number} */ x, /** @type {number} */ z) => DRIFTS.some((d) => undergrowthOk(d, x, z)), count: DRIFTS.reduce((n, d) => n + d.tufts, 0), edge: 0.9, flowers: 0.5, colours: BLOOM.slice(), grass: GREEN, seedColours: [0x8f9a58, 0xa3a262, 0x7f9a52], seed: 11,
});

/** The undergrowth's one draw in a group, hung on the place's own mesh (the scene's child count has a ceiling). The tier and reduced motion come from the build's water options, as the trees' do. */
export function drawFjordUndergrowth(/** @type {import('three').Scene} */ scene, /** @type {{ water?: { quality?: Parameters<typeof makeMeadow>[0]['tier'], reducedMotion?: boolean } } | undefined} */ ctx) {
  const tier = ctx?.water?.quality, reducedMotion = !!ctx?.water?.reducedMotion;
  const group = new Group();
  group.name = 'fjord:undergrowth';
  /** @type {ReturnType<typeof makeMeadow>[]} */ const parts = [];
  if (groundScale(/** @type {import('./fjordground.js').Tier} */ (/** @type {unknown} */ (tier))) > 0) parts.push(makeMeadow({ ...meadowOptions(), tier, reducedMotion }));
  for (const p of parts) group.add(p.object);
  const host = scene.getObjectByName('fjordb:village') ?? scene;
  host.add(group);
  return {
    object: group,
    parts,
    update: (/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) => { for (const p of parts) p.update(t, cat); },
    dispose() { host.remove(group); for (const p of parts) p.dispose(); },
  };
}

/** The fjord's life, moving the undergrowth with the same clock. */
export function withFjordUndergrowth(/** @type {ReturnType<typeof import('./fjordlife.js').createFjordLife>} */ life, /** @type {ReturnType<typeof drawFjordUndergrowth> | null} */ ug) {
  return {
    ...life,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update(dt, t, cat); ug?.update(t, cat); },
  };
}

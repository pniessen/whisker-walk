// THE REEF: THE PAINTED SEABED (beauty pass: ground texture; the shared nature kit's ground, src/world/natureground*.js, docs/nature-kit/ground.md). The sea floor keeps its own mesh, its dunes, its
// vertex-colour ripples and its live caustics; the kit's painted material is laid over them as a RELATIVE tint (the map's colours are near white, so each view is as bright as the plain sand was):
// the fine wind-and-wave ripples and grit of sand at the cat's feet, pale broken coral rubble (bedded stones) round every big coral head, a greenish silt film where the seagrass beds already
// darken the sand, soft swept patches and silty hollows drifting across the open floor. Then ONE merged mesh of small half-sunk stones, pebbles and a few short eelgrass tufts on the dunes.
// Seeded, no light, no collider, nothing moves (clock-free: reduced motion is the same picture). Lazy: only the story stage imports it.
import * as P from './reefplan.js';
import { causticGround } from './reefparts.js';
import { sandPatch } from './reefdecor.js';
import { storyColliders } from './reefstory.js';
import { makePaintedGround } from './naturegroundmat.js';
import { makeGroundDressing, dressingPlacements } from './naturegrounddress.js';

/** @typedef {import('./naturegroundpaint.js').Zone} Zone */
const B = P.REEF_BOUNDS;
const CORALS = P.coralColliders().map((c) => ({ x: c.x, z: c.z, r: c.r }));

/** The recipe: the whole seabed, edge to edge, as a tint over the sand's own colours. */
export const REEF_GROUND_RECIPE = Object.freeze({
  ground: /** @type {const} */ ('sand'),
  box: Object.freeze({ minX: B.minX - 2, maxX: B.maxX + 2, minZ: B.minZ - 2, maxZ: B.maxZ + 2 }),
  size: 512,
  seed: 77,
  colours: [0xfbf6ea, 0xf3ecdc, 0xfffaf0, 0xeee6d4], // near white: the ground's own vertex colour is the sand; these only vary it
  trees: CORALS,
  defaults: false,
  zones: /** @type {Zone[]} */ ([
    { near: 'noise', scale: 7, within: 0.62, colour: 0xd9d8c4, amount: 0.55, modeAmount: 0.3 }, // silty hollows, a touch grey-green
    { near: 'noise', scale: 11, within: 0.7, colour: 0xfffcf4, amount: 0.5, modeAmount: 0.6 }, // clean swept sand, rippled
    { near: (x, z) => 1 - sandPatch(x, z).dark, from: 0.25, within: 0.9, colour: 0xb9c7a9, amount: 0.5, modeAmount: 0.2, wobble: 1.4 }, // the green film under the seagrass beds
    { near: 'tree', from: 0.2, within: 3.0, colour: 0xcdc3ac, amount: 0.9, wobble: 1.3, modeAmount: 0 }, // pale broken coral rubble round each big head
    { near: 'tree', from: 0, within: 0.9, colour: 0xb3a98f, amount: 0.7, wobble: 0.6, modeAmount: 0 }, // and darker, packed, right at its foot
  ]),
  key: 'reef',
});

/** The dressing's places: never on a coral, a story collider, the spawn, or ground a building lifted or lowered. Same every time. */
export function reefDressingPlacements() {
  const solid = [...P.reefColliders(), ...storyColliders()];
  const shifted = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([dx, dz]) => Math.abs(P.reefY(x + dx, z + dz) - P.reefBaseY(x + dx, z + dz)) > 0.005);
  return dressingPlacements({
    box: { minX: B.minX + 2, maxX: B.maxX - 2, minZ: B.minZ + 2, maxZ: B.maxZ - 2 },
    seed: 79, tufts: 22, stones: 26, pebbles: 70, edge: 0.7, // about 2,290 triangles on HIGH (cap 2,500)
    trees: CORALS,
    avoid: (x, z, r) => solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.4) || shifted(x, z, r + 0.5) || Math.hypot(x - P.REEF_SPAWN.x, z - P.REEF_SPAWN.z) < 3 || Math.hypot(x - P.ARCH.x, z - P.ARCH.z) < 3,
  });
}

export const GAIN = 1.21; // the painted tint's own lift, so each view is as bright as the plain sand was (the zones' tints and the grain only darken)
const RUBBLE = [0xc9bea2, 0xb8ae94, 0xd6cbb0, 0x9d9a88, 0xaea58e, 0x8e8e82]; // pale coral rubble and worn shell, a grey pebble or two (darker than the sand, so none shines white)
const GRASS = [0x5f9a72, 0x72a97a, 0x4f8a6a, 0x86b684]; // eelgrass, a little blue-green in the water's tint

/** Uneven ripples (second round): the lookup is bent by a slow field (the crests fork, bend and change direction in patches) and a patch mask fades them out: smooth sand on about three fifths of the floor. */
export function ripplePatch(/** @type {string} */ src) {
  const bend = 'vec2 ngW = vNgXZ + 3.2 * vec2( sin( vNgXZ.y * 0.23 + sin( vNgXZ.x * 0.17 ) * 1.7 ), cos( vNgXZ.x * 0.19 + sin( vNgXZ.y * 0.13 ) * 1.5 ) ); float ngM = sin( vNgXZ.x * 0.09 + 1.3 * sin( vNgXZ.y * 0.07 + 0.5 ) ) + 0.8 * sin( vNgXZ.y * 0.1 + 1.1 * sin( vNgXZ.x * 0.06 ) ); float ngSm = smoothstep( 0.2, 0.9, ngM ); ';
  return src.replace('vec4 ngT =', bend + 'vec4 ngT =').replace('vec2( dot( vNgXZ, ngRot.xy ), dot( vNgXZ, ngRot.zw ) )', 'vec2( dot( ngW, ngRot.xy ), dot( ngW, ngRot.zw ) )').replace('ngAmt.x * ngOwn', 'ngAmt.x * ngOwn * ngSm');
}

/** Paints the seabed and strews it, on the Reef's life; returns the pieces' dispose. */
export function paintReefGround(/** @type {{ scene: import('three').Scene, reducedMotion?: boolean, tier?: unknown }} */ ctx) {
  const mesh = /** @type {import('three').Mesh<import('three').BufferGeometry, import('three').MeshStandardMaterial> | undefined} */ (ctx.scene.getObjectByName('reef:ground'));
  if (!mesh || mesh.userData.painted) return { dispose() {} };
  const tier = /** @type {import('./naturegroundmat.js').TierLike} */ (ctx.tier);
  const time = mesh.material.userData.causticTime;
  const paint = makePaintedGround({ ...REEF_GROUND_RECIPE, onto: mesh, grain: 0.55, tier, reducedMotion: !!ctx.reducedMotion });
  const mat = paint.material;
  mat.ngUniforms.ngAmt.value.x = 0; // no ripples at all (HQ, second round, again); grain, silt colours, rubble, stones and tufts stay
  mat.ngUniforms.ngTile.value.x *= 1.6; // and 1.6 times wider
  mat.vertexColors = true; // the dunes' own colour (ripples, hollows, silt, the Deep's cooler sand) stays under the paint
  mat.userData.causticTime = time; // the walk's clock for the live caustics, the same object as before
  const own = mat.onBeforeCompile.bind(mat);
  causticGround(mat, time); // sets its own hook and cache key: chain the kit's patch in front of it
  const caustic = mat.onBeforeCompile;
  mat.onBeforeCompile = (/** @type {import('three').WebGLProgramParametersWithUniforms} */ sh) => { own(sh); sh.fragmentShader = ripplePatch(sh.fragmentShader).replace('diffuseColor.rgb *= ngC;', `diffuseColor.rgb *= ngC * ${GAIN.toFixed(3)};`); caustic.call(mat, sh); };
  mat.customProgramCacheKey = () => `reef-ground-caustic+natureground-v1-${GAIN}-r2`;
  mat.needsUpdate = true;
  mesh.userData.painted = true;
  const dress = makeGroundDressing({ placements: reefDressingPlacements(), seed: 79, tier, reducedMotion: !!ctx.reducedMotion, colours: RUBBLE, tuftColours: GRASS, heightAt: P.reefY });
  ctx.scene.add(dress.object);
  return { paint, dress, dispose() { dress.dispose(); paint.dispose(); mesh.userData.painted = false; } };
}

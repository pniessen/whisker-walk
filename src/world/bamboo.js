// =============================================================================
// BAMBOO MIST (slice 1: the place). Behind ?bamboo=1 only: no catalog row, no map place, no gate, no walk count, no save key (the id is reserved already, src/reservedplaces.js). The landing (this file) holds the cool sky
// and fog, the damp ground, the stream and the pond; the boards, the bridge rails, the lookout, the tea hut, the chime posts and the bamboo are the lazy stage (bamboostageb.js). Walkable and quiet: nothing alive,
// no story, no jobs. Draws no random number and reads no clock; builds in withLocalUuids. The plan's numbers are bamboomistplan.js (via bambooplan.js).
// Design: docs/superpowers/specs/2026-12-10-bamboo-mist-design.md.
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { tintGround, ribbon, smoothstep } from './dressing.js';
import * as K from './hollowkit.js';
import * as P from './bambooplan.js';
import { ST } from './bamboostages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { BAMBOO_NAME, BAMBOO_BOUNDS, BAMBOO_SPAWN } from './bambooplan.js';

const GRASS = 0x5d7d52; // damp, cool green
const dim = (/** @type {number} */ hex, /** @type {number} */ k) => new THREE.Color(hex).multiplyScalar(k).getHex(); // lit water reads paler than its plan colour: a touch darker
const _g = [1, 1, 1];
/** The ground's tint at (x, z): a soft mottle, darker and wetter the nearer the stream and the pond. */
function bambooGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.93 + 0.07 * Math.sin(x * 0.21 + Math.sin(z * 0.17) * 2) * Math.cos(z * 0.19 - x * 0.1);
  const wet = 1 - smoothstep(0, 5, Math.min(P.streamGap(x, z), Math.hypot(x - P.POND.x, z - P.POND.z) - P.POND.r));
  const k = m * (1 - 0.22 * wet);
  _g[0] = k; _g[1] = k; _g[2] = k * (1 + 0.04 * wet);
  return _g;
}

function drawWater(/** @type {import('three').Scene} */ scene) {
  const M = K.hollowMaterials();
  const kit = K.createKit('bamboo-water');
  const pts = P.STREAM.points.map((p) => [...p]);
  kit.put('water', M.paint, K.paint(K.place(ribbon(pts, P.STREAM.width / 2, { salt: 5, wobble: 0.08 }), 0, 0.04, 0), dim(P.LOOK.water, 0.62)), { noCast: true });
  kit.put('water', M.paint, K.paint(K.place(new THREE.CircleGeometry(P.POND.r + 0.5, 24, 0, Math.PI * 2), P.POND.x, 0.035, P.POND.z, { pitch: -Math.PI / 2 }), 0x4f6a60), { noCast: true }); // the muddy shallows
  kit.put('water', M.paint, K.paint(K.place(new THREE.CircleGeometry(P.POND.r, 24, 0, Math.PI * 2), P.POND.x, 0.045, P.POND.z, { pitch: -Math.PI / 2 }), dim(P.LOOK.water, 0.62)), { noCast: true });
  for (const m of kit.meshes()) { m.userData.noCast = true; scene.add(m); }
}

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('bamboo-build', () => {
    b.applySky(scene, P.LOOK.top, P.FOG.colour); // the sky's horizon stop is the fog colour (render/sky.js contract)
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = P.FOG.near; scene.fog.far = P.FOG.far; } // a cool fixed fog: the bamboo wall dissolves before she can see it end
    const lawn = b.ground(120, GRASS, { surface: 'grass' });
    lawn.updateMatrix();
    tintGround(lawn, bambooGroundTint);
    scene.add(lawn);
    drawWater(scene);
    ST.b?.draw?.(scene);
    const area = {
      name: P.BAMBOO_NAME,
      bounds: { ...P.BAMBOO_BOUNDS },
      spawn: { ...P.BAMBOO_SPAWN },
      ground: P.BAMBOOMIST_GROUND, // the boards: a low raised deck she steps on and off freely
      colliders: [...P.bambooMistColliders(), ...(ST.b?.colliders?.() ?? [])], // the tea hut's room and its stilt feet, and the stream's boulders
      waters: [], // the stream and the pond are shallow and wadeable: no swimming
      waterFx: [],
      perches: [],
      pois: P.BAMBOO_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): nothing alive yet; widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: GRASS,
      skyDusk: { top: 0x2b3a5c, horizon: 0x8a6a70 },
      strayCap: 0,
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, tier: ctx?.tier, audio: ctx?.audio ?? null }) ?? { update() {}, dispose() {} },
    };
    return ST.b?.lively?.(scene, area) ?? area;
  });
}

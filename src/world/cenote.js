// =============================================================================
// CENOTE PUEBLO (slice 1: the place). A small hill village at noon, 90 x 100 m: a single ochre lane climbs a hillside from a round swimming sinkhole (the cenote) to a small paved plaza with a well and a bell post,
// between fourteen whitewashed houses. Behind ?cenote=1 only: no catalog row, no map place, no gate, no walk count. Slice 2 adds the animals only (cenotelife.js, lazy; no people: the spec's care rules); story and jobs are later slices. Every number is the plan's
// (cenotepuebloplan.js, with the world's own layer in cenoteplan.js); the drawn village is the lazy stage (cenotestageb.js). Always a bright warm day (the walk's "evening" switch: no weather). Draws no random number
// and reads no clock; builds in withLocalUuids.
// =============================================================================

import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { tintGround, smoothstep, lerp3, lin } from './dressing.js';
import * as P from './cenoteplan.js';
import { ST } from './cenotestages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { CENOTE_NAME, CENOTE_BOUNDS, CENOTE_SPAWN } from './cenoteplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
const GRASS = 0xa3ab58; // dry warm grass
const CENOTE_LIGHT = Object.freeze({
  sunColor: 0xfff1da, sunIntensity: 1.1, hemiSky: 0xe3edf2, hemiIntensity: 0.78, groundDim: 0.95,
  envScale: 0.7, fogNear: 70, fogFar: 230,
  lawnTint: Object.freeze({ desat: 0, dark: 1, cool: Object.freeze([1, 1, 1]) }),
});
const OCHRE = lin(P.LOOK.ochre).map((v, i) => v / lin(GRASS)[i]); // what the grass colour is multiplied by to read as the lane's earth
const _g = [1, 1, 1];

/** The ground's tint at (x, z): a mottle of dry grass and the ochre of the lane, its landings and the terraces' paths. */
export function cenoteGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.92 + 0.08 * Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) * Math.cos(z * 0.27 - x * 0.11) + 0.04 * Math.sin(x * 0.9 + z * 0.7);
  const e = 1 - smoothstep(-0.3, 0.5, P.pathGap(x, z));
  const c = lerp3([m, m, m * 0.97], [m * OCHRE[0] * 1.05, m * OCHRE[1] * 1.0, m * OCHRE[2] * 0.9], e);
  _g[0] = c[0]; _g[1] = c[1]; _g[2] = c[2];
  return _g;
}

/** The lawn raised to the hill: every vertex lifted to the ground's height (the plane is turned flat, so its local z is up). */
function raiseHill(/** @type {import('three').Mesh} */ lawn) {
  const g = lawn.geometry, pos = g.attributes.position, e = lawn.matrix.elements;
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i), ly = pos.getY(i), lz = pos.getZ(i);
    pos.setZ(i, P.hillY(e[2] * lx + e[6] * ly + e[10] * lz + e[14]));
  }
  pos.needsUpdate = true;
  g.computeVertexNormals();
  g.computeBoundingSphere();
  g.computeBoundingBox();
}

export function build(/** @type {import('three').Scene} */ scene, { water = {} } = /** @type {{ water?: { quality?: string, reducedMotion?: boolean } }} */ ({})) {
  return withLocalUuids('cenote-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    const lawn = b.ground(120, GRASS, { surface: 'grass', segs: 60 }); // 2 m cells: the hill's corners all fall on a vertex
    lawn.updateMatrix();
    tintGround(lawn, cenoteGroundTint);
    raiseHill(lawn);
    scene.add(lawn);
    const pond = ST.b?.draw?.(scene, water);
    const area = {
      name: P.CENOTE_NAME,
      bounds: { ...P.CENOTE_BOUNDS },
      spawn: { ...P.CENOTE_SPAWN },
      ground: P.createCenoteGround(),
      colliders: P.cenoteColliders(),
      waters: [P.CENOTE_WATER],
      waterFx: pond ? [pond] : [],
      perches: [],
      pois: P.CENOTE_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: GRASS,
      skyDusk: { ...SKY },
      skySunset: { ...SKY },
      duskLight: { ...CENOTE_LIGHT },
      evening: true, // the walk's one switch for "no weather": a bright warm noon is the place's own light
      strayCap: 0,
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, audio: ctx?.audio, tier: ctx?.tier }) ?? { update() {}, dispose() {} },
    };
    return ST.b?.lively?.(scene, area) ?? area;
  });
}

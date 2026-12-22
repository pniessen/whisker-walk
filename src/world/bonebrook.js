// =============================================================================
// BONEBROOK VALLEY (slice 1: the place). A warm valley of pale stone, 68 x 64 m: she comes in by the lakeside trail from the south, steps over a shallow brook and finds the
// crossroads: the tall dig cliff with great bones in it to the north-west, the dig tent and the museum frame to the east, the walk-through ribs on the way to the pass and a nest to
// the west. The landing (this file) holds the sky, the ground, the paths, the brook and the cliffs; the bones, the tent, the ribs, the nest and the ferns are the lazy stage
// (bonebrookstageb.js). On for everyone (?bonebrook=0 turns it off): no gate, no walk count, no save key. Draws no random number and reads no clock; builds in
// withLocalUuids. The plan's numbers are bonebrookplan.js. Slice 2 adds the life (the herd and Digby: stage b, bonebrookherd.js and bonebrooklife.js); the story and the jobs are later slices.
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import { tintGround, smoothstep, lerp3, lin, ribbon } from './dressing.js';
import * as P from './bonebrookplan.js';
import * as K from './hollowkit.js'; // the painted-and-merged drawing kit (shared with the Hollow)
import { ST } from './bonebrookstages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { BONEBROOK_NAME, BONEBROOK_BOUNDS, BONEBROOK_SPAWN } from './bonebrookplan.js';

const SKY = Object.freeze({ top: P.LOOK.top, horizon: P.LOOK.horizon });
const SOIL = lin(P.LOOK.soil).map((v, i) => v / lin(P.LOOK.grass)[i]); // what the grass colour is multiplied by to read as dusty earth
const MUD = lin(P.LOOK.mud).map((v, i) => v / lin(P.LOOK.grass)[i]);
const _g = [1, 1, 1];

/** The ground's tint at (x, z): a mottle of green, dust under the cliffs and round the tent, damp banks by the brook, mud where the footprints go. */
export function bonebrookGroundTint(/** @type {number} */ x, /** @type {number} */ z) {
  const m = 0.9 + 0.1 * Math.sin(x * 0.29 + Math.sin(z * 0.21) * 2) * Math.cos(z * 0.25 - x * 0.13) + 0.05 * Math.sin(x * 0.8 + z * 0.65);
  let c = [m, m, m * 0.96];
  const dust = Math.max(1 - smoothstep(-26, -17, z), 1 - smoothstep(3, 8, Math.hypot(x - 18, z + 2)));
  if (dust > 0) c = lerp3(c, [m * SOIL[0], m * SOIL[1], m * SOIL[2]], dust * 0.85);
  const bank = 1 - smoothstep(0, 1.6, P.brookGap(x, z));
  if (bank > 0) c = lerp3(c, [m * MUD[0], m * MUD[1], m * MUD[2]], bank * 0.65);
  const prints = 1 - smoothstep(0.8, 2.4, Math.min(...P.FOOTPRINTS.map((f) => Math.hypot(x - f.x, z - f.z))));
  if (prints > 0) c = lerp3(c, [m * MUD[0], m * MUD[1], m * MUD[2]], prints * 0.55);
  _g[0] = c[0]; _g[1] = c[1]; _g[2] = c[2];
  return _g;
}

function drawBrook(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const pts = P.BROOK.points.map((p) => [...p]);
  pts[0][0] -= 8; pts[pts.length - 1][0] += 8; // out under the walls
  kit.put('brook', M.paint, K.paint(K.place(ribbon(pts, P.BROOK.half, { salt: 17, wobble: 0.16 }), 0, 0.045, 0), P.LOOK.water), { noCast: true });
  kit.put('brook', M.paint, K.paint(K.place(ribbon(pts, P.BROOK.half * 0.45, { salt: 23, wobble: 0.4 }), 0, 0.052, 0), 0x7cc4c4), { noCast: true });
  for (const s of P.STEPPING_STONES) kit.put('stones', M.paint, K.paint(K.place(new THREE.CylinderGeometry(s.r * 0.85, s.r, 0.2, 9), s.x, 0.08, s.z), 0xa89478, s.x));
}

/** The cliffs: each column a six-sided prism of stone in three strata (the bands run level along a whole wall), a grassy cap and a little rubble at its foot; far mesas behind. */
function drawCliffs(/** @type {K.Kit} */ kit, /** @type {K.Mats} */ M) {
  const prism = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {boolean} */ alongX, /** @type {number} */ turn) => {
    const round = new THREE.CylinderGeometry(0.56, 0.6, h, 6, 1);
    const g = round.toNonIndexed(); // its own points per face, so each face is flat: broken rock, not a pillar
    round.dispose();
    g.rotateY(Math.PI / 6 + turn);
    g.scale(alongX ? w * 1.04 : d, 1, alongX ? d : w * 1.04);
    g.computeVertexNormals();
    return g;
  };
  P.wallColumns().forEach((c, i) => {
    const w = P.WALLS.find((q) => q.id === c.wall) ?? P.WALLS[0];
    const bands = [0, w.h * 0.34, w.h * 0.62, c.h], turn = (c.tone - 0.5) * 0.18;
    for (let k = 0; k < 3; k++) {
      const h = bands[k + 1] - bands[k];
      kit.put('cliffs', M.paint, K.paint(K.place(prism(c.w, h, c.d - k * 0.25, c.alongX, turn), c.x, bands[k] + h / 2, c.z), P.LOOK.stone[k], c.tone - 0.5));
    }
    kit.put('caps', M.paint, K.paint(K.place(prism(c.w, 0.28, c.d - 0.45, c.alongX, turn), c.x, c.h + 0.14, c.z), 0x8da64e, c.tone * 2 - 1));
  });
  for (const p of P.rubblePiles()) kit.put('rubble', M.paint, K.paint(K.blob(p.x, 0.1, p.z, p.r, p.seed, { detail: 0 }), 0xb89a72, p.tone - 0.5));
  for (const [x, z, w, h] of [[16, -58, 20, 12], [-14, -52, 14, 16], [40, -48, 16, 13], [-46, -40, 12, 11]]) { // the valley goes on, through the pass
    kit.put('mesas', M.paint, K.paint(K.place(new THREE.CylinderGeometry(w * 0.34, w * 0.5, h, 9), x, h / 2, z), 0xd5b78e, 0), { noCast: true });
    kit.put('mesas', M.paint, K.paint(K.place(new THREE.CylinderGeometry(w * 0.35, w * 0.35, 0.7, 9), x, h + 0.3, z), 0x93a85a, 0), { noCast: true });
  }
}

export function build(/** @type {import('three').Scene} */ scene) {
  return withLocalUuids('bonebrook-build', () => {
    b.applySky(scene, SKY.top, SKY.horizon);
    const lawn = b.ground(120, P.LOOK.grass, { surface: 'grass' });
    lawn.updateMatrix();
    tintGround(lawn, bonebrookGroundTint);
    scene.add(lawn);
    addTrails(scene, P.PATHS.map((g) => ({ w: g.w, segs: g.segs })), { surface: 'sand', color: P.LOOK.path }, 'bonebrook', { edge: P.BONEBROOK_BOUNDS.maxZ, extend: 12 });
    const M = K.hollowMaterials();
    const kit = K.createKit('bonebrook');
    drawBrook(kit, M);
    drawCliffs(kit, M);
    for (const m of kit.meshes()) scene.add(m);
    ST.b?.draw?.(scene);
    return {
      name: P.BONEBROOK_NAME,
      bounds: { ...P.BONEBROOK_BOUNDS },
      spawn: { ...P.BONEBROOK_SPAWN },
      colliders: P.bonebrookColliders(),
      waters: [], // no swimming: the brook is shallow
      waterFx: [],
      perches: [],
      pois: P.BONEBROOK_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.grass,
      skyDusk: { top: 0x2b3a5c, horizon: 0x8a6a70 },
<<<<<<< HEAD
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, tier: /** @type {{ bare?: boolean, rung?: number } | null} */ (ctx?.tier ?? null), audio: /** @type {{ landThump?: () => void } | null} */ (ctx?.audio ?? null) }) ?? { update() {}, dispose() {} },
=======
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, tier: /** @type {{ rung?: number } | null} */ (ctx?.tier ?? null), audio: /** @type {{ landThump?: () => void } | null} */ (ctx?.audio ?? null) }) ?? { update() {}, dispose() {} },
>>>>>>> origin/main
    };
  });
}

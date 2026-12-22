// THE GORGE'S UNDERGROWTH (beauty pass; lazy: it lives in the Gorge's own chunk, never at start-up). Four tight drifts of the shared nature kit's meadow grass and harebells, where such plants really root
// in a dry sandstone canyon: in the angle of the wall and its floor, and at the stream's edge. Two on the Narrows' banks beside the arrival path, two where the Narrows meets the water. Nothing on a path,
// a find, a cave, a den or a collider. The grass takes its colour from the sand it stands on (olive, not lawn green); the meadow's own little flower heads (gold, lilac, cream) run through it, and a
// few harebells (kit `bell`, kit size, in twos and threes) stand in the thickest part. Two draws in all (one meadow, one flower builder), about 2,000 triangles on HIGH; the kit halves its own count
// on LOW and LITE draws nothing here. No collider, no light. The kit's wind and parting follow the cat's clock; reduced motion holds the kit's still frame (no update at all).
import { makeMeadow } from './natureplantmeadow.js';
import { makeFlowers } from './natureplantflora.js';
import { tierName } from './natureplantbase.js';
import { hash01 } from './hashmath.js';

/** The drifts: centre, half-width and half-depth (m), and which way is "back" (toward the wall or the water's far side). */
export const DRIFTS = Object.freeze([
  Object.freeze({ cx: -42.0, cz: -7.7, rx: 7.5, rz: 1.05 }), // the Narrows' south bank beside the arrival, in the angle of the wall
  Object.freeze({ cx: -27.0, cz: -14.1, rx: 6.5, rz: 1.0 }), // the north bank, at the foot of the other wall, in view from the arrival
  Object.freeze({ cx: -10.9, cz: -6.4, rx: 0.95, rz: 3.0 }), // the west bank, along the stream's edge south of the stones
]);
const AREA = Object.freeze({ minX: -50, maxX: -9.8, minZ: -15.4, maxZ: -3.2 });
export const GRASS = 0x82884a; // olive: a canyon grass on sand, never a lawn green
const WILD = Object.freeze([0xe2b83c, 0x9a78c4, 0xf0ead8]); // the same gold, lilac and cream as the Gorge's other wildflowers
const HAREBELL = 0x8c7cc4;

/** Is (x, z) inside a drift's ellipse? @param {number} x @param {number} z */
export const inDrift = (x, z) => DRIFTS.some((d) => ((x - d.cx) / d.rx) ** 2 + ((z - d.cz) / d.rz) ** 2 <= 1);

/**
 * Where the harebells stand: a pair at a seeded spot in the arrival drift, kept to its thick middle.
 * @param {(x: number, z: number) => boolean} ok @returns {{ x: number, z: number, scale: number }[]}
 */
export function harebellSpots(ok) {
  const out = /** @type {{ x: number, z: number, scale: number }[]} */ ([]);
  DRIFTS.slice(0, 1).forEach((d, di) => { // one clump of three, in the arrival drift: harebells cost 216 triangles each, and the pass has 2,500
    for (let c = 0; c < 1; c++) {
      const hx = d.cx + (hash01(di, c, 41) - 0.5) * d.rx * 1.1, hz = d.cz + (hash01(di, c, 43) - 0.5) * d.rz * 0.8;
      for (let k = 0; k < 2; k++) {
        const a = hash01(di * 7 + c, k, 47) * 6.283, r = 0.12 + 0.14 * hash01(di, c * 3 + k, 53);
        const x = hx + Math.cos(a) * r, z = hz + Math.sin(a) * r;
        if (ok(x, z) && ((x - d.cx) / d.rx) ** 2 + ((z - d.cz) / d.rz) ** 2 <= 0.6) out.push({ x, z, scale: 0.85 + 0.15 * hash01(x, z, 59) });
      }
    }
  });
  return out;
}

/**
 * Builds the undergrowth and joins it to the Gorge's life: update follows the walk's clock, dispose removes it.
 * @template {{ update: Function, dispose?: Function }} L
 * @param {L} life
 * @param {{ scene: import('three').Object3D, tier?: unknown, reducedMotion?: boolean }} ctx
 * @param {{ ok: (x: number, z: number) => boolean, groundY?: (x: number, z: number) => number }} world ok: the world's own keep-clear rule (paths, finds, caves, colliders)
 * @returns {L}
 */
export function withUndergrowth(life, ctx, world) {
  const tier = tierName(/** @type {never} */ (ctx.tier));
  if (tier === 'lite') return life;
  const ok = (/** @type {number} */ x, /** @type {number} */ z) => inDrift(x, z) && world.ok(x, z);
  const reducedMotion = !!ctx.reducedMotion, y = world.groundY ?? (() => 0);
  const grass = makeMeadow({ area: AREA, ok, count: 53, edge: 0.35, flowers: 0.3, colours: [...WILD], grass: GRASS, back: [0, 1], y, seed: 5, tier, reducedMotion });
  const bells = makeFlowers({ head: 'bell', placements: harebellSpots(ok).map((p) => ({ ...p, y: y(p.x, p.z) })), colours: [HAREBELL], seed: 9, tier, reducedMotion });
  ctx.scene.add(grass.object, bells.object);
  const update = life.update, dispose = life.dispose;
  if (!reducedMotion) {
    life.update = (/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat, /** @type {unknown[]} */ ...rest) => {
      grass.update(t, cat); bells.update(t, cat);
      return update.call(life, dt, t, cat, ...rest);
    };
  }
  life.dispose = (/** @type {unknown[]} */ ...a) => {
    ctx.scene.remove(grass.object, bells.object);
    grass.dispose(); bells.dispose();
    return dispose?.apply(life, a);
  };
  return life;
}

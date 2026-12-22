// =============================================================================
// THE NATURE KIT, ANIMALS: makeAnimals(options) -> { object, update(t, cat), dispose(), info, animals }.
//
//   makeAnimals({ animals: [{ kind: 'marmot', x: 4, z: 9, yaw: 0, scale: 1 }], seed: 3, quality: 'high', reducedMotion: false, ground: (x, z) => 0 })
//
// ONE merged, vertex-coloured, smooth-shaded mesh for the whole group, whatever the kinds and however many: one draw call, no shadow pass, no light, no collider,
// nothing see-through. Each body is natureanimalbody.js's (one lofted skin from a kind's recipe in natureanimalkinds.js); each frame natureanimalmove.js says
// what every animal is doing and natureanimalpose.js bends its body with eleven bones, written straight into the group's buffers (no allocation).
// The feet stay on the ground: the body's pitch and roll follow `ground(x, z)` under its fore and hind feet. LOW draws about half the animals with leaner
// bodies, LITE none. An animal far from the cat (`far`, 40 m) is not re-posed. Same seed, same animals; clock-driven from the walk's own time `t`; the
// pose at t 0 is the held frame under reduced motion.
// =============================================================================
import { BufferGeometry, BufferAttribute, DynamicDrawUsage, Mesh, Group, Color, DoubleSide } from 'three';
import { litMaterial } from '../render/materials.js';
import { withLocalUuids } from './localuuids.js';
import { animalSpec } from './natureanimalkinds.js';
import { buildBody } from './natureanimalbody.js';
import { normalsOf } from './natureanimalskin.js';
import { newAnimal, stepAnimals, poseAnimal } from './natureanimalmove.js';
import { newPose, boneScratch, bonesOf, skinInto } from './natureanimalpose.js';

/** @typedef {import('./natureanimalkinds.js').Look} Look */
/** @typedef {import('./natureanimalmove.js').Animal} Animal */
/** @typedef {{ kind?: string, x: number, z: number, y?: number, yaw?: number, scale?: number, look?: Look, den?: readonly number[] }} AnimalPlace */
/** @typedef {'high' | 'low' | 'lite'} Tier */
/** @typedef {{ animals: AnimalPlace[], seed?: number, quality?: Tier, reducedMotion?: boolean, ground?: ((x: number, z: number) => number) | null, ok?: ((x: number, z: number) => boolean) | null, look?: Look, name?: string, far?: number }} AnimalOptions */

/** How many animals each tier draws at most. */
export const ANIMAL_CAPS = Object.freeze({ high: 12, low: 6, lite: 0 });
/** The quality tier for one of the game's rungs (src/render/quality.js: 0-2 high, 3-5 low, 6 and 7 lite). */
export const animalTier = (/** @type {number} */ rung) => /** @type {Tier} */ (rung >= 6 ? 'lite' : rung >= 3 ? 'low' : 'high');

/** One kind (with its look) built once: the template with its normals. */
function template(/** @type {string} */ kind, /** @type {Look} */ look, /** @type {boolean} */ low) {
  const { body, act } = animalSpec(kind, look), t = buildBody(body, { low });
  return { ...t, nor: normalsOf(Array.from(t.pos), t.index), act, form: body.form };
}
/** @typedef {ReturnType<typeof template>} Built */

/**
 * @param {AnimalOptions} options
 */
export function makeAnimals(options) {
  const { seed = 1, quality = 'high', reducedMotion = false, ground = null, ok = null, look = {}, name = 'natureAnimals', far = 40 } = options;
  const all = options.animals ?? [];
  const wanted = quality === 'lite' ? [] : quality === 'low' ? all.filter((_, i) => i % 2 === 0) : all;
  const places = wanted.slice(0, ANIMAL_CAPS[quality] ?? 0);
  const object = new Group();
  object.name = name;
  if (!places.length) return { object, update() {}, dispose() {}, info: Object.freeze({ count: 0, triangles: 0, drawCalls: 0 }), animals: /** @type {Animal[]} */ ([]) };
  return withLocalUuids(`nature-animals-${name}-${seed}`, () => build(places, { seed, low: quality === 'low', reducedMotion, ground, ok, look, name, far }, object));
}

function build(/** @type {AnimalPlace[]} */ places, /** @type {{ seed: number, low: boolean, reducedMotion: boolean, ground: ((x: number, z: number) => number) | null, ok: ((x: number, z: number) => boolean) | null, look: Look, name: string, far: number }} */ o, /** @type {Group} */ object) {
  const cache = /** @type {Map<string, Built>} */ (new Map());
  const list = places.map((p, i) => {
    const kind = p.kind ?? 'marmot', lk = { ...o.look, ...p.look }, key = `${kind}|${JSON.stringify(lk)}`;
    if (!cache.has(key)) cache.set(key, template(kind, lk, o.low));
    const t = /** @type {Built} */ (cache.get(key)), pose = newPose();
    pose.scale = p.scale ?? 1;
    const size = { ...t.size };
    for (const k of /** @type {const} */ (['len', 'height', 'hipY', 'chestY', 'legLen', 'hindLen', 'frontZ', 'hindZ', 'spread', 'headY'])) size[k] *= pose.scale;
    return { t, s: newAnimal(t.act, size, t.form, p, o.seed, i, o.reducedMotion, pose), off: 0, lastCat: 0 };
  });
  let verts = 0, tris = 0;
  for (const b of list) { b.off = verts; verts += b.t.pos.length / 3; tris += b.t.triangles; }
  const pos = new Float32Array(verts * 3), nrm = new Float32Array(verts * 3), col = new Float32Array(verts * 3), index = verts > 65535 ? new Uint32Array(tris * 3) : new Uint16Array(tris * 3), c = new Color();
  let at = 0;
  for (const b of list) {
    for (let v = 0; v < b.t.hex.length; v++) { c.setHex(b.t.hex[v]); col[(b.off + v) * 3] = c.r; col[(b.off + v) * 3 + 1] = c.g; col[(b.off + v) * 3 + 2] = c.b; }
    for (const v of b.t.index) index[at++] = b.off + v;
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3).setUsage(DynamicDrawUsage));
  geo.setAttribute('normal', new BufferAttribute(nrm, 3).setUsage(DynamicDrawUsage));
  geo.setAttribute('color', new BufferAttribute(col, 3));
  geo.setIndex(new BufferAttribute(index, 1));
  const mesh = new Mesh(geo, litMaterial(0xffffff, { vertexColors: true, roughness: 0.88, side: DoubleSide }));
  mesh.name = `${o.name}:mesh`;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  Object.assign(mesh.userData, { noCast: true, noMerge: true, noContactShadow: true });
  object.add(mesh);

  const sc = boneScratch(), env = { ground: o.ground, ok: o.ok }, states = list.map((b) => b.s);
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => (o.ground ? o.ground(x, z) : (places[0].y ?? 0));
  /** Lay one animal on the ground (its fore and hind feet, its left and right) and write its bent body. */
  function write(/** @type {typeof list[number]} */ b) {
    const s = b.s, p = s.pose, Z = s.size, fx = Math.sin(p.yaw), fz = Math.cos(p.yaw);
    const yf = gy(p.x + fx * Z.frontZ, p.z + fz * Z.frontZ), yh = gy(p.x + fx * Z.hindZ, p.z + fz * Z.hindZ);
    const span = Math.max(0.02, Z.frontZ - Z.hindZ), w = Math.max(0.02, Z.spread);
    const yl = gy(p.x - fz * w, p.z + fx * w), yr = gy(p.x + fz * w, p.z - fx * w);
    p.pitch = -Math.atan2(yf - yh, span); p.roll = Math.atan2(yr - yl, 2 * w) * 0.7;
    p.y = yh + ((yf - yh) * -Z.hindZ) / span;
    skinInto(b.t, bonesOf(p, b.t.pivots, b.t.axes, b.t.form === 'bird', sc), pos, nrm, b.off);
  }

  let last = -1, disposed = false;
  function frame(/** @type {number} */ t, /** @type {number} */ dt, /** @type {{ x: number, z: number } | null} */ cat) {
    stepAnimals(states, t, dt, cat, env);
    for (const b of list) {
      if (cat && last >= 0 && Math.hypot(cat.x - b.s.x, cat.z - b.s.z) > o.far * (b.s.pose.scale || 1) && b.lastCat > 0) continue; // far off: last frame's pose stands
      b.lastCat = 1;
      poseAnimal(b.s, t);
      write(b);
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.normal.needsUpdate = true;
  }
  frame(0, 0, null); // the first frame is already drawn; under reduced motion it is the only one
  return {
    object, animals: states,
    info: Object.freeze({ count: list.length, triangles: tris, drawCalls: 1 }),
    /** One frame: `t` the walk's clock in seconds, `cat` her spot ({ x, z }) or null. */
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) {
      if (disposed || o.reducedMotion) return;
      const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, t - last));
      last = t;
      frame(t, dt, cat ?? null);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      object.removeFromParent();
      object.remove(mesh);
      geo.dispose();
      mesh.material.dispose();
    },
  };
}

// Slice 2's three small parts that mochi/index.js hangs on her (they live here so that createMochi stays short):
//   createPreyWatch   the nearest prey, and whether it has bolted since the cat began to creep up on it (the Hush show's "clean")
//   createHayHost     fetches the Hayloft (its own lazy chunk) on a Farm walk while it waits, and holds what it needs of her
//   createShelf       the den: her corner (a basket and a shelf) and the keepsakes she puts on it
import * as THREE from 'three';
import { createCorner } from './corner.js';
import { HAYLOFT, SLOT_SHELF } from './next.js';

/** @typedef {import('three').Object3D} Obj */
/** @typedef {{ id: string, type: string, fleeing?: boolean, hidden?: boolean, group?: Obj }} Prey */
export const PREY = new Set(['mouse', 'rat', 'bird', 'squirrel', 'rabbit']); // what a Hush show is made on (critters.js)

/** @param {{ critters?: { list: unknown[] } }} walk */
export function createPreyWatch(walk) {
  const stalk = { id: '', bolted: false };
  return {
    stalk,
    /** @param {{ x: number, z: number }} cat @returns {{ c: Prey, d: number } | null} */
    near(cat) {
      /** @type {{ c: Prey | null, d: number }} */ const hit = { c: null, d: 1e9 };
      for (const c of /** @type {Prey[]} */ (walk.critters?.list ?? [])) {
        if (!PREY.has(c.type) || c.hidden || !c.group) continue;
        const d = Math.hypot(c.group.position.x - cat.x, c.group.position.z - cat.z);
        if (d < hit.d) { hit.d = d; hit.c = c; }
      }
      const best = hit.c;
      if (best && best.id !== stalk.id) { stalk.id = best.id; stalk.bolted = false; }
      if (best && hit.d < 7 && best.fleeing) stalk.bolted = true;
      if (!best || hit.d > 12) stalk.bolted = false;
      return best ? { c: best, d: hit.d } : null;
    },
  };
}

/**
 * @typedef {{ place: string, note: (where: string, err: unknown) => void }} Extra
 * @param {{ extra: Extra, kit: object, upLearned: () => boolean, flags: () => number }} c
 */
export function createHayHost({ extra, kit, upLearned, flags }) {
  let hay = /** @type {ReturnType<typeof import('./hayloft.js').createHayloft> | null} */ (null);
  let loading = false;
  let gone = false;
  return {
    get hay() { return hay; },
    // fetch the Hayloft once, on a Farm walk, while Up is learned and it is not done
    want() {
      if (hay || loading || gone || extra.place !== 'farm' || !upLearned() || (flags() & HAYLOFT.done)) return;
      loading = true;
      import('./hayloft.js').then((m) => { if (!gone) hay = m.createHayloft(/** @type {never} */ (kit), { seen: (flags() & HAYLOFT.seen) !== 0 }); }, (err) => extra.note('area', err));
    },
    dispose() { gone = true; hay?.dispose(); },
  };
}

/** @param {{ scene: unknown, areaData: unknown }} walk @param {number} shelved the keepsakes already on the shelf @param {() => { keeps: number, slot: number[] }} record @param {(c: Record<string, unknown>) => void} write */
export function createShelf(walk, shelved, record, write) {
  const corner = createCorner(/** @type {never} */ (walk), shelved);
  return {
    // she puts every keepsake that is hers and not yet there on the shelf, and the record says so
    put() {
      const rec = record();
      let mask = rec.slot[SLOT_SHELF];
      for (let n = 0; n < 3; n++) if ((rec.keeps & (1 << n)) && !(mask & (1 << n))) { corner.shelve(n); mask |= 1 << n; }
      write({ slot: [SLOT_SHELF, mask] });
    },
    dispose: () => corner.dispose(),
  };
}

// ---- lifted out of createMochi (index.js) so that it stays under the function-length limit ---------------------------------

import * as P from './pose.js';

/** @typedef {{ x: number, y: number, z: number }} V3 */
/**
 * Her drawn pose from the lesson's phase (Up or Hush); the try also moves her from `base` to `land`.
 * @param {{ s: { phase: string, t: number, kind: import('./lesson.js').TryKind } }} lesson @param {boolean} hush @param {{ base: V3 | null, land: V3 | null }} at
 * @param {{ y(x: number, z: number): number }} ground @param {Obj} k
 */
export function lessonPose(lesson, hush, at, ground, k) {
  const s = lesson.s;
  const { base, land } = at;
  if (s.phase === 'cant') return hush ? P.rush(s.t) : P.cant(s.t);
  if (s.phase === 'watch') return P.sit();
  if (s.phase === 'delay') return P.watching(s.t);
  if (s.phase === 'try' && base && land) {
    const p = hush ? P.hushTry(s.kind, s.t) : P.tryPose(s.kind, s.t);
    k.position.x = base.x + (land.x - base.x) * p.u; k.position.z = base.z + (land.z - base.z) * p.u;
    k.position.y = ground.y(k.position.x, k.position.z) + land.y * p.h + p.y;
    return p;
  }
  if (s.phase === 'payoff' && land) { k.position.set(land.x, ground.y(land.x, land.z) + land.y, land.z); return P.didIt(s.t); }
  return P.rest();
}

// A small find lying about that the cat has not taken: the nearest between 5 and 30 m off.
/** @param {{ id: string, onGround?: boolean, job?: boolean, story?: boolean, mesh: Obj }[]} list @param {{ x: number, z: number }} cat */
export function findThing(list, cat) {
  /** @type {{ it: (typeof list)[number] | null, d: number }} */ const hit = { it: null, d: 30 };
  for (const it of list) {
    if (!it.onGround || it.job || it.story) continue;
    const d = Math.hypot(it.mesh.position.x - cat.x, it.mesh.position.z - cat.z);
    if (d >= 5 && d < hit.d) { hit.it = it; hit.d = d; }
  }
  return hit.it ? { id: hit.it.id, x: hit.it.mesh.position.x, z: hit.it.mesh.position.z } : null;
}

// Where she tries from and lands, for a Hush show: from where she stands, to half a metre short of the prey.
// With `sight` (createSight's view and the cat) the whole path must be in the camera: when it is not, the start is drawn in toward the cat (always in frame).
/** @param {{ x: number, z: number }} from @param {{ x: number, z: number }} prey @param {{ view: (x: number, y: number, z: number) => boolean, cat: { x: number, y?: number, z: number } }} [sight] @returns {{ base: V3, land: V3 }} */
export function hushTryPath(from, prey, sight) {
  const path = (/** @type {{ x: number, z: number }} */ a) => {
    const d = Math.hypot(prey.x - a.x, prey.z - a.z) || 1;
    const k = Math.max(0, (d - 0.5) / d);
    return { base: { x: a.x, y: 0, z: a.z }, land: { x: a.x + (prey.x - a.x) * k, y: 0, z: a.z + (prey.z - a.z) * k } };
  };
  if (!sight) return path(from);
  const y = sight.cat.y ?? 0;
  const seen = (/** @type {{ base: V3, land: V3 }} */ q) => [0, 0.5, 1].every((u) => sight.view(q.base.x + (q.land.x - q.base.x) * u, y, q.base.z + (q.land.z - q.base.z) * u));
  for (let w = 0; w < 1; w += 0.25) { // w: how far the start is drawn in toward the cat
    const q = path({ x: from.x + (sight.cat.x - from.x) * w, z: from.z + (sight.cat.z - from.z) * w });
    if (seen(q)) return q;
  }
  return path({ x: sight.cat.x, z: sight.cat.z });
}

// The mark for the next Hush show: once one is done and the lesson is idle again, the prey in reach that has not bolted (else null).
/** @param {{ learned: boolean, halves: number, phase: string }} s @param {{ c: { fleeing?: boolean, group?: unknown } } | null} p @returns {{ n: number, at: { x: number, z: number } } | null} */
export function hushAsk(s, p) {
  const g = /** @type {Obj | undefined} */ (p?.c.group);
  return p && g && !p.c.fleeing && !s.learned && s.halves > 0 && s.phase === 'idle' ? { n: s.halves, at: { x: g.position.x, z: g.position.z } } : null;
}

// What the camera sees: a frustum, set once a frame, for "out of view" (follow.js puts her back when she has been out of it).
/** @param {{ camera?: { projectionMatrix: THREE.Matrix4, matrixWorldInverse: THREE.Matrix4 } }} walk */
export function createSight(walk) {
  const frustum = new THREE.Frustum(); const pv = new THREE.Matrix4(); const ball = new THREE.Sphere(new THREE.Vector3(), 0.5);
  let on = false;
  return {
    get on() { return on; },
    update() {
      const cam = walk.camera;
      on = !!cam;
      if (cam) { pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.setFromProjectionMatrix(pv); }
    },
    view: (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => { ball.center.set(x, y + 0.2, z); return frustum.intersectsSphere(ball); },
  };
}

// The cat's track tag: 'hop' on a perch above a kerb, 'swim' in water, else 'walk'.
/** @param {{ perched?: { y: number } | null }} session @param {{ player?: { inWater?: boolean, swimming?: boolean } }} walk @param {number} minHop */
export const tagOf = (session, walk, minHop) => {
  const p = session.perched;
  if (p && p.y >= minHop) return 'hop';
  return walk.player?.inWater === true || walk.player?.swimming === true ? 'swim' : 'walk';
};

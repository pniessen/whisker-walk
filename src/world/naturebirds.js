// =============================================================================
// THE NATURE KIT, BIRDS: makeBirds(options) -> { object, update(t, cat), dispose(), info }.
//
//   makeBirds({ birds: [{ kind: 'crow', x: 4, y: 0, z: 9, yaw: 0, scale: 1 }], seed: 3, quality: 'high', reducedMotion: false, ground: (x, z) => 0 })
//
// ONE merged, vertex-coloured, smooth-shaded mesh for the whole group: one draw call, no shadow pass, no skeleton, no light, no collider, nothing see-through.
// The bird is naturebirdshape.js's (kinds songbird, crow, duck, wader, soarer; `look` changes size, beak, tail, legs, neck and the four colour zones); how it
// moves and notices the cat is naturebirdmove.js's. Each frame the template's vertices are written into the group's buffers through each piece's own joint (head at
// the neck, wings at the shoulders, legs at the hips); a wing is first blended between gullshape.js's open and folded shapes (the pattern the Seaside's gulls use).
//
// Placement: x, z; y is the height of the ground there (a soarer: how high it flies); yaw; scale (all optional). `ground(x, z)` follows a slope, `water` is the
// level a duck floats on, `ok(x, z)` says where a bird may land (otherwise it will not fly out of a pen). Same seed, same flock; clock-driven from the walk's own
// time `t`; the pose at t 0 is the held frame under reduced motion; LOW draws half, picked kind by kind (lowPick), LITE none. A group of
// three or more draws the first of each kind with the full body and the rest with the lean one. No Math.random, no Date.now, no allocation per frame.
// =============================================================================
import { BufferGeometry, BufferAttribute, DynamicDrawUsage, Mesh, Group, Matrix4, Quaternion, Euler, Vector3, Color, DoubleSide } from 'three';
import { litMaterial } from '../render/materials.js';
import { withLocalUuids } from './localuuids.js';
import { birdSpec, birdPieces } from './naturebirdshape.js';
import { newBird, stepBirds } from './naturebirdmove.js';

/** @typedef {import('./naturebirdshape.js').Look} Look */
/** @typedef {{ kind?: string, x: number, z: number, y?: number, yaw?: number, scale?: number, look?: Look }} BirdPlace */
/** @typedef {'high' | 'low' | 'lite'} Tier */
/** @typedef {{ birds: BirdPlace[], seed?: number, quality?: Tier, reducedMotion?: boolean, ground?: ((x: number, z: number) => number) | null, water?: number | null, ok?: ((x: number, z: number) => boolean) | null, look?: Look, name?: string }} BirdOptions */

/** How many birds each tier draws at most. */
export const BIRD_CAPS = Object.freeze({ high: 16, low: 8, lite: 0 });
/** The quality tier for one of the game's rungs (src/render/quality.js: 0-2 high, 3-5 low, 6 and 7 lite). */
export const birdTier = (/** @type {number} */ rung) => /** @type {Tier} */ (rung >= 6 ? 'lite' : rung >= 3 ? 'low' : 'high');

const WINGS = [2, 3];

/** The wing's open and folded shapes (gullshape.js's pattern: the same vertices twice) mixed `fold` 0 open .. 1 folded, from vertex `at`. (gullBlend() makes an options object and an array per call: not once a frame per wing.) */
function blend(/** @type {import('./naturebirdshape.js').Piece} */ w, /** @type {number} */ fold, /** @type {Float32Array} */ pos, /** @type {Float32Array} */ nor, /** @type {number} */ at) {
  const shut = /** @type {NonNullable<typeof w.shut>} */ (w.shut);
  for (let i = 0, o = at * 3; i < w.pos.length; i++, o++) {
    pos[o] = w.pos[i] + (shut.pos[i] - w.pos[i]) * fold;
    nor[o] = w.nor[i] + (shut.nor[i] - w.nor[i]) * fold;
  }
}

/** One kind of bird, built once: its pieces joined into flat arrays. */
function flatten(/** @type {ReturnType<typeof birdPieces>} */ tpl) {
  const all = tpl.wake ? [...tpl.pieces, tpl.wake] : tpl.pieces;
  let per = 0; const starts = /** @type {number[]} */ ([]);
  for (const p of all) { starts.push(per); per += p.pos.length / 3; }
  const pos = new Float32Array(per * 3), nor = new Float32Array(per * 3), col = new Float32Array(per * 3), index = /** @type {number[]} */ ([]), c = new Color();
  all.forEach((p, k) => {
    pos.set(p.pos, starts[k] * 3); nor.set(p.nor, starts[k] * 3);
    for (let i = 0; i < p.hex.length; i++) { c.setHex(p.hex[i]); col.set([c.r, c.g, c.b], (starts[k] + i) * 3); }
    for (const v of p.index) index.push(starts[k] + v);
  });
  const pivot = [[0, 0, 0], tpl.joints.head, tpl.joints.wingR, tpl.joints.wingL, tpl.joints.legR, tpl.joints.legL];
  return { tpl, all, per, starts, pos, nor, col, index, pivot, pieces: tpl.pieces };
}

/** A kind as the eye sees it: the kind and its look (a chough and a crow are two kinds). */
const kindKey = (/** @type {BirdPlace} */ p, /** @type {Look} */ look) => `${p.kind ?? 'songbird'}|${JSON.stringify({ ...look, ...p.look })}`;

/** LOW: half the group (rounded up: a group of one keeps its one), chosen kind by kind (the first of every kind, then the second, ...; each kind at most half
 *  of its own, rounded up), so no kind goes missing while there is room; in placement order. (Every world's contract holds LOW to half: a kind can still go
 *  missing when there are more kinds than half the group, e.g. one duck and one heron keep one.) */
export function lowPick(/** @type {BirdPlace[]} */ all, /** @type {Look} */ look = {}) {
  /** @type {Map<string, number[]>} */
  const kinds = new Map();
  all.forEach((p, i) => { const k = kindKey(p, look), at = kinds.get(k); if (at) at.push(i); else kinds.set(k, [i]); });
  const keep = new Set(), budget = Math.ceil(all.length / 2);
  for (let r = 0; keep.size < budget; r++) {
    let any = false;
    for (const at of kinds.values()) if (r < Math.ceil(at.length / 2) && keep.size < budget) { keep.add(at[r * 2 < at.length ? r * 2 : r]); any = true; }
    if (!any) break;
  }
  return all.filter((_, i) => keep.has(i));
}

/** Which birds get the full body: all of a group of one or two; in a group of three or more, the first of each kind (the rest wear the lean body, the same bird from 3 m). */
export function fullBodies(/** @type {BirdPlace[]} */ places, /** @type {Look} */ look = {}) {
  if (places.length < 3) return places.map(() => true);
  const seen = new Set();
  return places.map((p) => { const k = kindKey(p, look), first = !seen.has(k); seen.add(k); return first; });
}

/**
 * @param {BirdOptions} options
 */
export function makeBirds(options) {
  const { seed = 1, quality = 'high', reducedMotion = false, ground = null, water = null, ok = null, look = {}, name = 'natureBirds' } = options;
  const all = options.birds ?? [];
  const wanted = quality === 'lite' ? [] : quality === 'low' ? lowPick(all, look) : all;
  const places = wanted.slice(0, BIRD_CAPS[quality] ?? 0);
  const object = new Group();
  object.name = name;
  if (!places.length) return { object, update() {}, dispose() {}, info: Object.freeze({ count: 0, triangles: 0, drawCalls: 0 }), birds: /** @type {import('./naturebirdmove.js').Bird[]} */ ([]) };
  return withLocalUuids(`nature-birds-${name}-${seed}`, () => build(places, { seed, quality, reducedMotion, ground, water, ok, look, name }, object));
}

function build(/** @type {BirdPlace[]} */ places, /** @type {{ seed: number, quality: Tier, reducedMotion: boolean, ground: ((x: number, z: number) => number) | null, water: number | null, ok: ((x: number, z: number) => boolean) | null, look: Look, name: string }} */ o, /** @type {Group} */ object) {
  const full = fullBodies(places, o.look);
  const cache = new Map();
  const birds = places.map((p, i) => {
    const kind = p.kind ?? 'songbird', lk = { ...o.look, ...p.look }, low = o.quality === 'low' || !full[i];
    const sp = birdSpec(kind, lk), key = `${kind}|${JSON.stringify(lk)}|${low}`;
    if (!cache.has(key)) cache.set(key, flatten(birdPieces(sp, { low })));
    return { s: newBird(sp, p, o.seed, i, o.reducedMotion), f: cache.get(key), sc: p.scale ?? 1, off: 0, at: 0 };
  });
  let verts = 0, tris = 0;
  for (const b of birds) { b.off = verts; verts += b.f.per; tris += b.f.tpl.triangles; }
  const pos = new Float32Array(verts * 3), nrm = new Float32Array(verts * 3), col = new Float32Array(verts * 3), index = /** @type {number[]} */ ([]);
  for (const b of birds) {
    col.set(b.f.col, b.off * 3);
    for (const v of b.f.index) index.push(b.off + v);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(pos, 3).setUsage(DynamicDrawUsage));
  geo.setAttribute('normal', new BufferAttribute(nrm, 3).setUsage(DynamicDrawUsage));
  geo.setAttribute('color', new BufferAttribute(col, 3));
  geo.setIndex(index);
  const mesh = new Mesh(geo, litMaterial(0xffffff, { vertexColors: true, side: DoubleSide }));
  mesh.name = `${o.name}:mesh`;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  Object.assign(mesh.userData, { noCast: true, noMerge: true, noContactShadow: true });
  object.add(mesh);

  const _q = new Quaternion(), _e = new Euler(), _m = new Matrix4(), _pm = new Matrix4(), _v = new Vector3(), _p = new Vector3(), _s = new Vector3(), _z = new Vector3(0, 0, 1), _x = new Vector3(1, 0, 0);
  const fulls = Array.from({ length: 7 }, () => new Matrix4());
  const part = (/** @type {number} */ k, /** @type {number[]} */ pv, /** @type {Quaternion} */ q) => {
    _pm.makeRotationFromQuaternion(q);
    _v.set(pv[0], pv[1], pv[2]).applyQuaternion(q);
    _pm.setPosition(pv[0] - _v.x, pv[1] - _v.y, pv[2] - _v.z);
    fulls[k].multiplyMatrices(_m, _pm);
  };
  function write(/** @type {typeof birds[number]} */ b) {
    const s = b.s, f = b.f;
    _p.set(s.x, s.y, s.z); _s.setScalar(b.sc);
    _q.setFromEuler(_e.set(s.pitch, s.yaw, s.roll, 'YXZ'));
    if (s.piv) { _v.set(0, s.piv, 0).applyQuaternion(_q); _p.x -= _v.x; _p.y += s.piv - _v.y; _p.z -= _v.z; } // (afloat: it tips about its water line)
    _m.compose(_p, _q, _s);
    fulls[0].copy(_m);
    part(1, f.pivot[1], _q.setFromEuler(_e.set(s.hp, s.hy, 0, 'YXZ')));
    for (let w = 0; w < 2; w++) {
      const k = WINGS[w];
      blend(f.pieces[k], s.fold, f.pos, f.nor, f.starts[k]);
      part(k, f.pivot[k], _q.setFromAxisAngle(_z, (w ? -1 : 1) * s.flap * (1 - s.fold)));
    }
    for (let l = 0; l < 2; l++) part(4 + l, f.pivot[4 + l], _q.setFromAxisAngle(_x, s.tuck * 1.4 + (l ? -1 : 1) * s.step));
    if (f.tpl.wake) {
      const wk = Math.max(0.0001, s.wake) * s.sp.len * b.sc;
      _m.compose(_p.set(s.x, (o.water ?? s.y) + 0.006, s.z), _q.setFromAxisAngle(_v.set(0, 1, 0), s.yaw), _s.set(wk, 1, wk));
      fulls[6].copy(_m);
    }
    const n = f.tpl.wake ? 7 : 6;
    for (let k = 0, v = 0; k < n; k++) {
      const e = fulls[k].elements, end = k < n - 1 ? f.starts[k + 1] : f.per;
      for (v = f.starts[k]; v < end; v++) {
        const j = v * 3, d = (b.off + v) * 3, x = f.pos[j], y = f.pos[j + 1], z = f.pos[j + 2], a = f.nor[j], c = f.nor[j + 1], g = f.nor[j + 2];
        pos[d] = e[0] * x + e[4] * y + e[8] * z + e[12];
        pos[d + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
        pos[d + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
        nrm[d] = e[0] * a + e[4] * c + e[8] * g;
        nrm[d + 1] = e[1] * a + e[5] * c + e[9] * g;
        nrm[d + 2] = e[2] * a + e[6] * c + e[10] * g;
      }
    }
  }

  const states = birds.map((b) => b.s);
  const env = { ground: o.ground, water: o.water, ok: o.ok };
  let last = -1, disposed = false;
  function frame(/** @type {number} */ t, /** @type {number} */ dt, /** @type {{ x: number, z: number } | null} */ cat) {
    stepBirds(states, t, dt, cat, env);
    for (let i = 0; i < birds.length; i++) write(birds[i]);
    geo.attributes.position.needsUpdate = true;
    geo.attributes.normal.needsUpdate = true;
  }
  frame(0, 0, null); // the first frame is already drawn; under reduced motion it is the only one
  return {
    object, birds: states,
    info: Object.freeze({ count: birds.length, triangles: tris, drawCalls: 1 }),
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

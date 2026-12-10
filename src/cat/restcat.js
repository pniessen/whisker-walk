import * as THREE from 'three';
import { buildCat } from './model.js';
import { animateCat } from './animator.js';
import { decimate } from './decimate.js';

// =============================================================================
// A RESTING CAT FOR SCENERY: the walk's own jointed cat (cat/model.js, the stray build), put in one pose and baked into ONE vertex-coloured geometry, so a place that wants a cat sitting
// on a wall, curled on a cushion or lying on a sill draws the same cat as everywhere else (head, ears, eyes, legs, tail, coat markings) for the price of a single mesh. Poses: 'sit',
// 'nap' (lying, the loaf), 'groom' (washing). Made facing -z with its lowest point at y 0, 0.7 m tall when sitting, like the cats it replaces. `tris` asks for the lighter level of detail
// for a cat seen from a few metres and beyond (or in a place whose triangle row is tight): the same cat, its mesh decimated to at most about that many triangles (cat/decimate.js); under
// about 300 it breaks up, so a place that cannot afford that keeps its own drawing and says so. Pure: no random number, no clock.
// A place never builds a cat out of boxes and spheres of its own (test/restcat.test.js).
// =============================================================================

/** @typedef {{ base: number, belly: number, accent: number, patch?: number, patches?: boolean, stripes?: boolean, points?: boolean, fluffy?: boolean }} RestLook */
/** @typedef {'sit' | 'nap' | 'groom'} RestPose */
/** @typedef {{ tris?: number | null, flick?: boolean, tip?: number | null }} RestOpts */

const STATE = /** @type {const} */ ({ sit: 'requestPet', nap: 'nap', groom: 'groom' });
const SMALL_PART = 60; // triangles: a part this small (an ear, the nose) is left whole unless the budget is tiny
const MIN_PART = 4; // triangles: the least a decimated part keeps
const SETTLE = 12; // steps the pose eases for before it is read (the nap and the sit ease in)
const FIT = 0.74; // the sitting cat is 0.7 m tall, the size the scenery cats stood (the walk's own cat sits a little over 0.9 m)

/** The cat's coat as the model's own style row. */
const styleOf = (/** @type {RestLook} */ look) => Object.freeze({
  base: look.base, belly: look.belly, accent: look.accent, scale: 1,
  ...(look.stripes ? { stripes: true, headStripes: 'M' } : {}),
  ...(look.points ? { points: true } : {}),
  ...(look.patches ? { patches: true, patch2: look.patch ?? look.accent } : {}),
  ...(look.fluffy ? { fluffy: true } : {}),
});

/** @param {THREE.Object3D} o */
const shown = (o) => { for (let p = /** @type {THREE.Object3D | null} */ (o); p; p = p.parent) if (!p.visible) return false; return true; };

/** The lighter level: the big parts (torso, head, legs, paws, tail) are decimated, the small ones (ears, nose) are left whole so the face keeps its ears, until the cat is at most about `tris` triangles. */
function lighten(/** @type {THREE.BufferGeometry[]} */ parts, /** @type {number} */ tris) {
  const count = (/** @type {THREE.BufferGeometry} */ p) => p.attributes.position.count / 3;
  let whole = SMALL_PART; // parts up to this many triangles are left whole, unless the budget is so small that even the smallest share cannot fit beside them: then every part gives something up
  let small = 0; let big = 0; let roots = 0; let bigParts = 0;
  const tally = () => { small = 0; big = 0; roots = 0; bigParts = 0; for (const p of parts) if (count(p) <= whole) small += count(p); else { big += count(p); roots += Math.sqrt(count(p)); bigParts++; } };
  tally();
  if (small + MIN_PART * bigParts > tris) { whole = 0; tally(); }
  if (big <= tris - small) return;
  // each big part gets a share in proportion to the root of its size: the torso (the biggest, a smooth blob) gives up the most, the legs and paws keep their shape
  const room = Math.max(0, tris - small);
  parts.forEach((p, i) => {
    if (count(p) <= whole) return;
    const lite = decimate(p, Math.min(count(p), Math.max(MIN_PART, Math.floor(room * Math.sqrt(count(p)) / roots))));
    parts[i] = lite.toNonIndexed();
    lite.dispose(); p.dispose();
  });
}

/** Every shown mesh of the posed cat, in world space (a flat material's colour painted in), merged into one non-indexed geometry, scaled by FIT and set on y 0. */
function bake(/** @type {THREE.Object3D} */ cat, /** @type {RestOpts} */ { tris = null, tip = null } = {}) {
  cat.updateMatrixWorld(true);
  const tipPivot = tip === null ? null : cat.userData.parts?.tailPivots?.at(-1);
  const tipBox = tipPivot ? new THREE.Box3().setFromObject(tipPivot).expandByScalar(0.004) : null;
  const tipColour = new THREE.Color(tip ?? 0);
  const probe = new THREE.Vector3();
  /** @type {THREE.BufferGeometry[]} */ const parts = [];
  cat.traverse((o) => {
    const m = /** @type {THREE.Mesh} */ (o);
    if (!m.isMesh || !shown(m)) return;
    const mat = /** @type {THREE.MeshStandardMaterial} */ (m.material);
    const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone());
    g.applyMatrix4(m.matrixWorld);
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3);
    const src = g.attributes.color;
    for (let i = 0; i < n; i++) {
      col[i * 3] = (src ? src.getX(i) : 1) * mat.color.r;
      col[i * 3 + 1] = (src ? src.getY(i) : 1) * mat.color.g;
      col[i * 3 + 2] = (src ? src.getZ(i) : 1) * mat.color.b;
    }
    if (tipBox) for (let i = 0; i < n; i++) if (tipBox.containsPoint(probe.fromBufferAttribute(g.attributes.position, i))) col.set([tipColour.r, tipColour.g, tipColour.b], i * 3);
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', g.attributes.position);
    out.setAttribute('normal', g.attributes.normal);
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.dispose();
    parts.push(out);
  });
  if (tris !== null) lighten(parts, tris);
  let total = 0;
  for (const p of parts) total += p.attributes.position.count;
  const pos = new Float32Array(total * 3); const nor = new Float32Array(total * 3); const col = new Float32Array(total * 3);
  let at = 0;
  for (const p of parts) {
    pos.set(/** @type {Float32Array} */ (p.attributes.position.array), at * 3);
    nor.set(/** @type {Float32Array} */ (p.attributes.normal.array), at * 3);
    col.set(/** @type {Float32Array} */ (p.attributes.color.array), at * 3);
    at += p.attributes.position.count;
    p.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.scale(FIT, FIT, FIT);
  geo.computeBoundingBox();
  geo.translate(0, -/** @type {THREE.Box3} */ (geo.boundingBox).min.y, 0);
  return geo;
}

/** @type {Map<string, THREE.BufferGeometry>} */ const made = new Map(); // a walk builds the same few cats again and again: one geometry for each, kept (a place may dispose it; three uploads it again)

/** The geometry of a cat of `look` in `pose`, facing -z, feet at y 0, non-indexed. { tris: 1500 } the lighter level; { flick: true } the tail swung up (for a cat that flicks it); { tip: 0xffffff } paints the tail's last link that colour. The same arguments give the same geometry object: never change it (copy it first). */
export function restCatGeometry(/** @type {RestLook} */ look, /** @type {RestPose} */ pose = 'sit', /** @type {RestOpts} */ opts = {}) {
  const key = JSON.stringify([look, pose, opts.tris ?? null, !!opts.flick, opts.tip ?? null]);
  const kept = made.get(key);
  if (kept) return kept;
  const cat = buildCat('tabby', undefined, { simple: true, style: styleOf(look) });
  for (let i = 0; i < SETTLE; i++) animateCat(cat, STATE[pose], i * 0.1, 0, true);
  if (opts.flick) { const tail = cat.userData.parts?.tail; if (tail) tail.rotation.z += 0.45; }
  const geo = bake(cat, opts);
  cat.traverse((o) => { const m = /** @type {THREE.Mesh} */ (o); if (m.isMesh) { m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose?.(); } });
  made.set(key, geo);
  return geo;
}

/** Triangles in a geometry, indexed or not. */
export const restTriCount = (/** @type {THREE.BufferGeometry} */ geo) => (geo.index ? geo.index.count : geo.attributes.position.count) / 3;

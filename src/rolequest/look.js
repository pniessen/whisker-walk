// The elder's look (docs/superpowers/specs/2026-12-06-role-quests-design.md, section 5.2): a grey muzzle and chin. Colour only: no mesh is added,
// so no triangle is: the chin's own material is given a copy tinted grey, and the skull's snout vertices (the front of the face, under the eyes)
// are tinted in a copy of the colour attribute. Both are put back by the function this returns. Lazy, with the role quests' chunk.
import * as THREE from 'three';
import { setDeputyMark } from '../cat/scarmark.js';
import { lookScars, SCARS_MAX } from '../customcats.js';

const GREY = new THREE.Color(0x8e8c89);
const MIX = 0.85; // how far toward grey
// The front of the face in the head's own frame (the nose is at -z): further forward than the eyes, below them.
const FRONT_Z = -0.1, TOP_Y = 0.02;

/** @param {THREE.Object3D} head the cat's head group @returns {() => void} the way back (always safe to call, more than once) */
export function greyMuzzle(head) {
  /** @type {(() => void)[]} */ const undo = [];
  const meshes = head.children.filter((c) => /** @type {THREE.Mesh} */ (c).isMesh);
  const skull = /** @type {THREE.Mesh | undefined} */ (meshes[0]);
  // the chin and the whisker pads: the plain-coloured balls on the front of the face (the eyes, nose and ears are painted by vertex)
  for (const m of /** @type {THREE.Mesh[]} */ (meshes.slice(1))) {
    const mat = /** @type {THREE.MeshStandardMaterial} */ (m.material);
    if (!mat?.color || mat.vertexColors || m.position.z > FRONT_Z || m.position.y > TOP_Y) continue;
    const own = mat.clone();
    own.color.lerp(GREY, MIX);
    const was = m.material;
    m.material = own;
    undo.push(() => { m.material = was; own.dispose(); });
  }
  const geo = skull?.geometry;
  const col = geo?.getAttribute('color');
  const pos = geo?.getAttribute('position');
  if (geo && col && pos && col.count === pos.count && /** @type {THREE.MeshStandardMaterial} */ (skull.material).vertexColors) {
    const was = geo;
    const copy = geo.clone();
    const c = /** @type {THREE.BufferAttribute} */ (copy.getAttribute('color'));
    const p = copy.getAttribute('position');
    const k = skull.scale;
    const tint = new THREE.Color();
    for (let i = 0; i < c.count; i++) {
      if (p.getZ(i) * k.z > FRONT_Z || p.getY(i) * k.y > TOP_Y) continue;
      tint.setRGB(c.getX(i), c.getY(i), c.getZ(i)).lerp(GREY, MIX);
      c.setXYZ(i, tint.r, tint.g, tint.b);
    }
    skull.geometry = copy;
    undo.push(() => { skull.geometry = was; copy.dispose(); });
  }
  return () => { while (undo.length) /** @type {() => void} */ (undo.pop())(); };
}

// The queen's look (section 5.3), without a mesh (no new triangles): the front of the chest, where a collar of moss would sit, is tinted moss green in a
// copy of the body's colour attribute. Put back by the function this returns.
const MOSS = new THREE.Color(0x6b9a45);
const COLLAR_Z = -0.17; // the body's own frame: the chest front, under the head (the nose is at -z)
/** @param {THREE.Object3D} body the cat's body mesh @returns {() => void} the way back (always safe to call, more than once) */
export function mossCollar(body) {
  const mesh = /** @type {THREE.Mesh} */ (body);
  const geo = mesh.geometry;
  const col = geo?.getAttribute('color');
  const pos = geo?.getAttribute('position');
  if (!geo || !col || !pos || col.count !== pos.count || !/** @type {THREE.MeshStandardMaterial} */ (mesh.material).vertexColors) return () => {};
  const copy = geo.clone();
  const c = /** @type {THREE.BufferAttribute} */ (copy.getAttribute('color'));
  const p = copy.getAttribute('position');
  const tint = new THREE.Color();
  for (let i = 0; i < c.count; i++) {
    if (p.getZ(i) > COLLAR_Z) continue;
    tint.setRGB(c.getX(i), c.getY(i), c.getZ(i)).lerp(MOSS, MIX);
    c.setXYZ(i, tint.r, tint.g, tint.b);
  }
  mesh.geometry = copy;
  return () => { if (mesh.geometry === copy) mesh.geometry = geo; copy.dispose(); };
}

// The deputy's look (section 5.4): one healed stroke across the shoulder, a builder's-style scar mark of its own (src/cat/scarmark.js
// setDeputyMark: at most 8 triangles), drawn only while the role is worn and only when her look has a free scar place (fewer than the
// three the builder allows). A ready-made cat has no look, so no scar of the builder's: the place is free.
/** @param {{ scar?: string, moreScars?: readonly string[] } | null | undefined} look @returns {boolean} */
export const deputyMarkFits = (look) => lookScars(look).length < SCARS_MAX;
/** @param {import('three').Object3D} cat @param {{ scar?: string, moreScars?: readonly string[] } | null | undefined} look @returns {() => void} the way back (always safe to call) */
export function deputyScar(cat, look) {
  return deputyMarkFits(look) ? setDeputyMark(cat) : () => {};
}

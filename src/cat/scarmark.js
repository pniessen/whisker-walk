/** @import { ScarLines, ParamMesh } from '../types/catparts.js' */ import { HEAD, SKULL } from './torso.js';
import * as THREE from 'three';
import { layScar, layNick, skullSurface, coatBase, fullColour, hangMesh, fitScars, torsoHit, SCAR_LAYOUT, UP, FWD, OUT } from './scarmesh.js';

// The builder's scar mark (builder-scars, 2026-11-27): ONE small healed stroke
// on the cat's right, chosen in the cat builder (customcats.js SCARS) and
// permanent. It is its own mesh, 'marks' (kept apart so a fight scar's
// setCatScars never wipes it), built once with the cat and fitted with it
// (fitScars). At most 8 triangles and 10 vertices; 'none' or an unknown id
// builds nothing. Head marks sit on the skull, ear marks on the right ear.
/** @type {Readonly<Record<'nose' | 'brow' | 'cheek' | 'nick' | 'tip', Readonly<Omit<ScarLines, 'gap'> & { ear?: undefined }> | Readonly<{ ear: number[][] }>>>} */ export const SCAR_MARKS = Object.freeze({
  nose: Object.freeze({ dir: [0, 0.06, -0.2], ref: [1, 0, 0], toward: UP, slant: 0.4, length: 0.05, width: 0.013 }),
  brow: Object.freeze({ dir: [0.1, 0.12, -0.155], ref: UP, toward: OUT, slant: 0.5, length: 0.08, width: 0.012 }),
  cheek: Object.freeze({ dir: [0.2, -0.06, -0.12], ref: [0, -1, 0], toward: FWD, slant: 0.5, length: 0.09, width: 0.015 }),
  nick: Object.freeze({ ear: [[0.08, 0.62], [0.55, 0.46], [0.95, 0.62]] }),
  tip: Object.freeze({ ear: [[0.1, 0.84], [0.5, 0.68], [0.9, 0.84]] }),
});

// Called once, after build (model.js loads this file on first use, so it stays
// out of start-up), so nothing is removed first. `ids` is one id or a list of up
// to three (multi-scars): every mark goes into the SAME 'marks' mesh, the head
// marks first, then the ear marks (the layout fitScars expects). Unknown ids,
// repeats and anything past three are skipped.
/** @param {import('three').Object3D} cat @param {string | readonly string[]} ids */ export function setCatMark(cat, ids) {
  const list = /** @type {(keyof typeof SCAR_MARKS)[]} */ ([...new Set(Array.isArray(ids) ? ids : [ids])].filter((id) => typeof id === 'string' && Object.hasOwn(SCAR_MARKS, id)).slice(0, 3));
  if (list.length === 0) return;
  const { head, body, earR } = cat.userData.parts;
  const base = coatBase(body.geometry);
  const mk = () => ({ points: /** @type {import('three').Vector3[]} */ ([]), normals: /** @type {import('three').Vector3[]} */ ([]), under: /** @type {import('three').Color[]} */ ([]), strips: [], units: HEAD.SCALE });
  const onHead = mk(), onEar = mk();
  const skull = head.children.find((/** @type {ParamMesh} */ c) => c.isMesh && c.geometry.parameters?.radius === SKULL.R);
  const skin = skullSurface(skull ? skull.material.color.clone() : base);
  for (const id of list.filter((i) => !SCAR_MARKS[i].ear)) layScar(/** @type {ScarLines} */ ({ ...SCAR_MARKS[id], gap: 0, single: true }), 1, skin, onHead);
  for (const id of list.filter((i) => SCAR_MARKS[i].ear)) if (earR?.isMesh) layNick(earR, 1, onEar, SCAR_MARKS[id].ear, /** @type {any} */ (0.02));
  const points = [...onHead.points, ...onEar.points];
  if (points.length === 0) return;
  const unders = [...onHead.under, ...onEar.under];
  const full = fullColour(unders, base);
  // head marks: [0, split) ride the head; ear marks: [split, earSplit) ride the ear
  cat.userData.parts.marks = hangMesh(cat, 'marks', {
    rest: points.flatMap((p) => p.toArray()), restNormal: [...onHead.normals, ...onEar.normals].flatMap((v) => v.toArray()),
    colours: points.flatMap(() => full.toArray()), under: unders.flatMap((u) => u.toArray()),
    strips: [...onHead.strips, ...onEar.strips], split: onHead.points.length, earSplit: points.length, earKey: onEar.points.length ? 'earR' : null,
  });
  fitScars(cat);
}

// The deputy's scar (role quests, docs/superpowers/specs/2026-12-06-role-quests-design.md section 5.4): ONE healed stroke across the right
// shoulder, in its own mesh 'deputymark' (so neither the builder's marks nor a fight's scars are touched), laid on the torso like a body scar.
// 4 segments: at most 8 triangles and 10 vertices. Drawn only while the role is worn (src/rolequest/look.js). Returns the way back.
// A long stroke, running diagonally over the top of the shoulder (across the back's ridge toward the right flank) so part of it shows from either side.
export const DEPUTY_MARK = Object.freeze({ ...SCAR_LAYOUT.shoulder, dir: [0.18, 1, -0.45], ref: FWD, toward: OUT, slant: 0.75, length: 0.3, width: 0.03, gap: 0, single: true });
const CREAM = 0xece3cf, GREY_BROWN = 0x5e544c;
export function setDeputyMark(/** @type {import('three').Object3D} */ cat) {
  const parts = cat.userData.parts;
  if (!parts?.body || parts.deputyMark || cat.userData.breed === 'hagrid') return () => {};
  const { body } = parts;
  const S = cat.userData.base?.bodyScale ?? body.scale.toArray();
  const out = /** @type {{ points: import('three').Vector3[], normals: import('three').Vector3[], under: import('three').Color[], strips: number[], units: number }} */ ({ points: [], normals: [], under: [], strips: [], units: 1 });
  if (!layScar(DEPUTY_MARK, 1, torsoHit(body.geometry, S), out) || out.points.length === 0) return () => {};
  // pale cream on a dark or middling coat, a dark grey-brown on a pale one: always against the coat, never pink
  const base = coatBase(body.geometry);
  const full = new THREE.Color(base.r * 0.299 + base.g * 0.587 + base.b * 0.114 > 0.5 ? GREY_BROWN : CREAM);
  const colours = out.under.flatMap(() => [full.r, full.g, full.b]);
  const mesh = hangMesh(cat, 'deputymark', {
    rest: out.points.flatMap((p) => [p.x / S[0], p.y / S[1], p.z / S[2]]), restNormal: out.normals.flatMap((v) => v.toArray()),
    colours, under: out.under.flatMap((u) => u.toArray()), strips: out.strips, split: 0, earSplit: 0, earKey: null,
  });
  parts.deputyMark = mesh;
  fitScars(cat);
  return () => { if (parts.deputyMark !== mesh) return; mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); delete parts.deputyMark; };
}

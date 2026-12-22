// Harvest Hollow beauty pass: light and colour. The low orange sun stands in the north-west (rig.js SUN_POSITION), so every solid thing gets a warm lit side toward it and a cool deep side away from it, painted into the
// vertex colours it already has (no new triangles): crowns brighter on top and deep underneath, trunks, stones, piles, pumpkins and the mound dark where they meet the ground. On the ground, ONE shared soft mesh (a fan of
// twelve sides per patch, dark or warm at its middle and clear at its rim, so the edge is soft): a faint shade at each tree's foot that trails away from the sun, a few leaf shades and warm sun patches on the paths.
// No light, no shadow map, no collider, no motion (reduced motion is the same still frame). Seeded only (hash01); no random number, no clock. Part of the lazy stage: hollowstageb.js calls draw and thin.
import * as THREE from 'three';
import * as P from './hollowplan.js';
import { hash01 } from './hashmath.js';

export const LC = Object.freeze({ trees: 26, sunPatches: 8, pathShades: 6, sides: 12, name: 'hollow-lc:shade' });
const SUN = new THREE.Vector3(-36, 15, -24).normalize(); // toward the sun (rig.js SUN_POSITION)
const AWAY = Math.hypot(SUN.x, SUN.z), AX = -SUN.x / AWAY, AZ = -SUN.z / AWAY; // the ground direction the shade trails in

/** The trees that get a shade: the great oak, then the orchard's and the ring's trees nearest the paths (they fill the picture from the walk). */
export function treeShades() {
  const all = [...P.orchardTrees(), ...P.ringTrees()].map((t) => ({ x: t.x, z: t.z, s: t.s }));
  all.sort((a, b) => P.pathGap(a.x, a.z) - P.pathGap(b.x, b.z));
  return [{ x: P.GREAT_OAK.x, z: P.GREAT_OAK.z, s: P.GREAT_OAK.s }, ...all.slice(0, LC.trees - 1)];
}

/** Sun patches and leaf shades on the paths: seeded spots along the cart lane and the west path, off the colliders (they lie flat; nothing stands on them). */
export function pathPatches() {
  const cs = P.hollowColliders();
  /** @type {{ x: number, z: number, kind: 'sun' | 'shade' }[]} */ const out = [];
  const lane = (/** @type {number} */ k) => ({ x: (hash01(k, 1, 601) - 0.5) * 1.2, z: 6 + hash01(k, 2, 602) * 22 });
  const west = (/** @type {number} */ k) => ({ x: -4 - hash01(k, 3, 603) * 22, z: (hash01(k, 4, 604) - 0.5) * 0.9 });
  for (let k = 0; out.length < LC.sunPatches + LC.pathShades && k < 80; k++) {
    const p = k % 2 ? west(k) : lane(k);
    if (P.pathGap(p.x, p.z) > -0.3 || cs.some((c) => Math.hypot(c.x - p.x, c.z - p.z) < c.r + 0.8) || out.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < 2.2)) continue;
    const kind = out.filter((o) => o.kind === 'sun').length < LC.sunPatches && (out.length % 7 < 4 || out.filter((o) => o.kind === 'shade').length >= LC.pathShades) ? 'sun' : 'shade';
    out.push({ x: Math.round(p.x * 100) / 100, z: Math.round(p.z * 100) / 100, kind });
  }
  return out;
}

const keep = (/** @type {number} */ i, /** @type {number} */ level) => level >= 1 || (i % 2 === 0 && level > 0);
const SHADE = new THREE.Color(0x3a3418), SUNLIT = new THREE.Color(0xffd890), LEAFSH = new THREE.Color(0x34301c);

/** One soft patch as a fan: the apex (cx, cz) at `a` alpha, the rim an ellipse (rx along yaw, rz across) centred at (ox, oz) clear. */
function fan(/** @type {number[]} */ pos, /** @type {number[]} */ col, /** @type {THREE.Color} */ c, /** @type {number} */ a, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ ox, /** @type {number} */ oz, /** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ yaw, /** @type {number} */ y) {
  const sy = Math.sin(yaw), cy = Math.cos(yaw);
  for (let i = 0; i < LC.sides; i++) {
    const t0 = (i / LC.sides) * Math.PI * 2, t1 = ((i + 1) / LC.sides) * Math.PI * 2;
    const rim = (/** @type {number} */ t) => { const u = Math.cos(t) * rx, v = Math.sin(t) * rz; return [ox + u * cy - v * sy, oz + u * sy + v * cy]; };
    const [x0, z0] = rim(t0), [x1, z1] = rim(t1);
    pos.push(cx, y, cz, x1, y, z1, x0, y, z0); // wound so the face looks up
    col.push(c.r, c.g, c.b, a, c.r, c.g, c.b, 0, c.r, c.g, c.b, 0);
  }
}

/** @param {number} level */
function makeShade(level) {
  if (level <= 0) return null;
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
  const yaw = Math.atan2(AZ, AX);
  treeShades().forEach((t, i) => { // the foot is darkest; the shade trails away from the sun under and beyond the crown
    if (i > 0 && !keep(i, level)) return;
    fan(pos, col, SHADE, 0.62, t.x, t.z, t.x + AX * 0.8 * t.s, t.z + AZ * 0.8 * t.s, 2.3 * t.s, 1.6 * t.s, yaw, 0.045);
  });
  pathPatches().forEach((p, i) => {
    if (!keep(i, level)) return;
    const salt = hash01(p.x, p.z, 610);
    if (p.kind === 'sun') fan(pos, col, SUNLIT, 0.4, p.x, p.z, p.x, p.z, 0.95 + salt * 0.4, 0.55 + salt * 0.2, yaw, 0.05);
    else fan(pos, col, LEAFSH, 0.26, p.x, p.z, p.x, p.z, 1.0 + salt * 0.5, 0.6 + salt * 0.2, yaw, 0.05);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.name = LC.name; m.castShadow = false; m.receiveShadow = false; m.renderOrder = 2;
  Object.assign(m.userData, { noCast: true, noContactShadow: true, noMerge: true });
  return m;
}

const _c = new THREE.Color();
const WARM = [1.1, 1.0, 0.84], COOL = [0.86, 0.94, 1.08];
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const GRADED = /** @type {Record<string, { crown?: boolean, foot?: number, lift?: number }>} */ ({
  'hollow:leaves': { crown: true, lift: 0.52 }, 'hollowb:leaves': { crown: true, lift: 0.52 },
  'hollow:bark': { foot: 0.45, lift: 0.9 }, 'hollowb:bark': { foot: 0.45, lift: 0.9 }, 'hollow-rb:bark': { foot: 0.5, lift: 1.0 }, 'hollow-rb:stones': { foot: 0.35, lift: 1.05 },
  'hollowb:piles': { foot: 0.35 }, 'hollowb:pumpkins': { foot: 0.45 }, 'hollowb:mound': { foot: 0.5 },
});

/** Paints the sun into one mesh's vertex colours: a warm lit side toward the sun, a cool deep side away from it, a brighter top and a deeper underside; where `foot` is set, a dark touch where it meets the ground. Once per mesh. */
function grade(/** @type {THREE.Mesh} */ m, /** @type {{ crown?: boolean, foot?: number, lift?: number }} */ how) {
  const g = m.geometry, col = g.attributes.color, nor = g.attributes.normal, pos = g.attributes.position;
  if (!col || !nor || m.userData.lcGraded) return;
  for (let i = 0; i < col.count; i++) {
    const ny = nor.getY(i), lit = smooth(-0.15, 0.75, nor.getX(i) * SUN.x + ny * SUN.y + nor.getZ(i) * SUN.z), y = pos.getY(i);
    let f = (how.lift ?? 0.7) + (how.crown ? 0.72 : 0.5) * lit + 0.1 * Math.max(ny, 0) - 0.18 * Math.max(-ny, 0);
    if (how.crown) f *= 0.9 + 0.2 * smooth(2.2, 6.5, y);
    if (how.foot) f *= 1 - how.foot * (1 - smooth(0.02, 0.9, y)) * (how.crown ? 0 : 1);
    _c.setRGB(col.getX(i), col.getY(i), col.getZ(i));
    col.setXYZ(i, _c.r * f * (COOL[0] + (WARM[0] - COOL[0]) * lit), _c.g * f * (COOL[1] + (WARM[1] - COOL[1]) * lit), _c.b * f * (COOL[2] + (WARM[2] - COOL[2]) * lit));
  }
  col.needsUpdate = true;
  m.userData.lcGraded = true;
}

/** Grades every piece of the place that has a recipe (the base chunk's crowns and trunks, the stage's, the rock and bark pass's). */
export function gradeAll(/** @type {THREE.Scene} */ scene) {
  for (const o of scene.children) { const how = GRADED[o.name]; if (how && /** @type {THREE.Mesh} */ (o).isMesh) grade(/** @type {THREE.Mesh} */ (o), how); }
}

/** Adds the light and colour mesh (full) and paints the sun into the place. */
export function draw(/** @type {THREE.Scene} */ scene) {
  gradeAll(scene);
  const m = makeShade(1);
  if (m) scene.add(m);
}

/** The tier's share of the ground mesh: LITE none, LOW about half. The colours stay on every tier (they cost nothing). The life hook calls it once, after the rock-and-bark pass has re-drawn its own. */
export function thin(/** @type {THREE.Scene} */ scene, /** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  gradeAll(scene); // the rock-and-bark meshes may have been re-made
  const rung = tier?.rung ?? 0;
  const level = !tier ? 1 : tier.bare === true || tier.name === 'lite' || rung >= 7 ? 0 : tier.name === 'low' || tier.shadows === false || rung >= 3 ? 0.5 : 1;
  if (level >= 1) return;
  for (const o of [...scene.children]) if (o.name === LC.name) { scene.remove(o); const m = /** @type {THREE.Mesh} */ (o); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); }
  const m = makeShade(level);
  if (m) scene.add(m);
}

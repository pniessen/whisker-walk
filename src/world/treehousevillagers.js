// THE TREEHOUSE VILLAGE: THE VILLAGERS IN THE ROUND (owner, 2026-12-10: the painted ones looked pasted-on up close). The little people the cat can walk up to, the baker, the two swing kids,
// the lantern-lighter and the firefly keeper, are cats with real bodies and clothes: ONE vertex-coloured mesh ('treehouse:folk', a single draw call) whose vertices are rewritten in place as they move, turn and wave.
// Their heads are the village cats' heads (treehousecatbody.js). Each is built facing -z with the soles (the kids: the swing seat) at y 0. A villager who is away is folded to one point out of sight.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { kit, catHead, tail, paintBy } from './treehousecatbody.js';
import { placed } from './shapekit.js';

const APRON = 0xfbefd6; const APRON_ROSE = 0xf0d9d4; const WOOD = 0x8a6240; const HAT = 0x5a4a3a;
const FUR = Object.freeze({ base: 0xe9a052, belly: 0xfff0d6, accent: 0xc87a30, eye: 0x5a8c30 });
const PALE = Object.freeze({ base: 0xcfc3b0, belly: 0xfaf4ea, accent: 0x8a7460, eye: 0x4a80c0 });
/** who: the coat's colour, the fur, whether sitting (a swing kid) and whether aproned, hat, hat tilt */
const PEOPLE = Object.freeze([
  { coat: 0x2f68b8, look: FUR, sit: false, apron: APRON, size: 1, hood: false, hat: null, hatTilt: 0 }, // the baker
  { coat: 0xc85a8c, look: PALE, sit: true, apron: null, size: 0.84, hood: false, hat: 0xe85a8c, hatTilt: 0.15 }, // a kid in pink with a rose hat
  { coat: 0x3f9266, look: FUR, sit: true, apron: null, size: 0.84, hood: false, hat: 0x5a9266, hatTilt: -0.15 }, // a kid in green with a dark green hat
  { coat: 0x4c4f86, look: PALE, sit: false, apron: APRON_ROSE, size: 0.98, hood: false, hat: null, hatTilt: 0 }, // the lantern-lighter with rose apron
  { coat: 0x2e6a78, look: PALE, sit: false, apron: null, size: 0.96, hood: true, hat: null, hatTilt: 0 }, // the firefly keeper, hooded in teal (treehousenook.js)
]);
const SHOULDER = Object.freeze({ x: 0.14, y: 0.55 });
const DETAIL = 0.55;

/** a sleeve with a paw, hanging from the shoulder on side s */
function arm(/** @type {number} */ s, /** @type {number} */ coat, /** @type {number} */ fur) {
  const k = kit(DETAIL);
  k.list.push(paintBy(placed(new THREE.CylinderGeometry(0.036, 0.046, 0.23, 5, 1, true).rotateZ(0.24 * s), SHOULDER.x * s + 0.028 * s, SHOULDER.y - 0.1, 0), coat));
  k.ball(0.046, 0.05, 0.046, SHOULDER.x * s + 0.06 * s, SHOULDER.y - 0.235, 0, fur, 7, 5);
  return k.list;
}

/** one villager: the body (head, coat, legs, left arm, tail) and the right arm apart, so it can wave */
function villager(/** @type {typeof PEOPLE[number]} */ who) {
  const k = kit(DETAIL); const { base, belly } = who.look;
  const head = kit(DETAIL); catHead(head, who.look, { whiskers: false });
  for (const g of head.list) { g.translate(0, -0.578, 0.092); g.scale(1.12, 1.12, 1.12); g.translate(0, 0.755, -0.01); k.list.push(g); }
  if (who.hat) k.list.push(paintBy(placed(new THREE.ConeGeometry(0.16, 0.22, 8, 1), 0, 0.84, 0, { pitch: who.hatTilt }), who.hat)); // a simple peaked hat
  k.list.push(paintBy(placed(new THREE.CylinderGeometry(0.095, 0.185, 0.4, 8, 1, true), 0, 0.42, 0), who.coat)); // the coat, wider at the hem
  k.ball(0.11, 0.06, 0.11, 0, 0.6, 0, who.coat, 8, 5); // its shoulders
  k.ball(0.1, 0.025, 0.1, 0, 0.628, -0.005, belly, 8, 4); // a collar of chest fur
  k.ball(0.17, 0.045, 0.17, 0, 0.23, 0, who.coat, 8, 4); // the hem, closed underneath
  if (who.apron) {
    k.list.push(paintBy(placed(new THREE.CylinderGeometry(0.128, 0.19, 0.28, 8, 1, true, Math.PI * 0.68, Math.PI * 0.64), 0, 0.37, -0.006), who.apron));
    k.ball(0.075, 0.022, 0.03, 0, 0.51, -0.126, who.apron, 6, 3); // the apron's band
  }
  for (const s of [-1, 1]) {
    if (who.sit) { // legs out in front, over the edge of the seat
      k.list.push(paintBy(placed(new THREE.CylinderGeometry(0.047, 0.047, 0.2, 5, 1, true), 0.07 * s, 0.23, -0.17, { pitch: Math.PI / 2 }), base));
      k.ball(0.052, 0.05, 0.062, 0.07 * s, 0.22, -0.29, belly, 7, 5);
    } else {
      k.list.push(paintBy(placed(new THREE.CylinderGeometry(0.05, 0.042, 0.21, 5, 1, true), 0.072 * s, 0.13, 0), base));
      k.ball(0.056, 0.038, 0.083, 0.072 * s, 0.037, -0.025, belly, 7, 5);
    }
  }
  if (who.sit) k.list.push(paintBy(placed(new THREE.BoxGeometry(0.42, 0.045, 0.2), 0, 0.16, 0), WOOD)); // the swing's seat
  if (who.hood) k.list.push(paintBy(placed(new THREE.SphereGeometry(0.19, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.56), 0, 0.76, 0.03, { pitch: 0.85 }), who.coat)); // the hood, thrown over the back of the head
  k.list.push(...arm(-1, who.coat, base));
  k.list.push(...tail([[0, 0.27, 0.13], [0.04, 0.2, 0.27], [0.13, 0.27, 0.31], [0.17, 0.43, 0.27]], 0.042, 0.027, 6, 4, () => base));
  const loose = mergeGeometries(k.list); const bare = mergeGeometries(arm(1, who.coat, base));
  const body = mergeVertices(loose); const right = mergeVertices(bare); loose.dispose(); bare.dispose(); // (shared corners once: a third of the vertices to rewrite)
  for (const g of [...k.list]) g.dispose();
  return { body, right };
}

/** createVillagers(scene) -> { mesh, set(i, x, y, z, yaw, wave, swing), hide(i), commit(), dispose() }. i: 0 baker, 1 and 2 the kids, 3 the lighter, 4 the keeper; wave 0..1 raises the right arm */
export function createVillagers(/** @type {THREE.Scene} */ scene) {
  const parts = PEOPLE.map(villager);
  const geo = mergeGeometries(parts.flatMap((p) => [p.body, p.right]));
  const pos = /** @type {THREE.BufferAttribute} */ (geo.attributes.position); const nor = /** @type {THREE.BufferAttribute} */ (geo.attributes.normal);
  let at = 0;
  const people = parts.map((p, i) => {
    const start = at; const armAt = start + p.body.attributes.position.count; at = armAt + p.right.attributes.position.count;
    const rest = Float32Array.from(/** @type {Float32Array} */ (pos.array).subarray(start * 3, at * 3)); const normals = Float32Array.from(/** @type {Float32Array} */ (nor.array).subarray(start * 3, at * 3));
    p.body.dispose(); p.right.dispose();
    return { start, arm: armAt, end: at, rest, normals, size: PEOPLE[i].size, shown: true, wave: 0, key: '' };
  });
  const mesh = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 }));
  mesh.name = 'treehouse:folk'; mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false;
  Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true, people });
  scene.add(mesh);
  let dirty = false;
  function set(/** @type {number} */ i, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ yaw, wave = 0, tilt = 0, headTilt = 0) {
    const v = people[i]; const key = `${x},${y},${z},${yaw},${wave},${tilt},${headTilt}`;
    if (v.shown && v.key === key) return;
    v.shown = true; v.key = key; v.wave = wave; dirty = true;
    const P = /** @type {Float32Array} */ (pos.array); const N = /** @type {Float32Array} */ (nor.array); const c = Math.cos(yaw); const s = Math.sin(yaw); const k = v.size;
    const ct = Math.cos(tilt); const st = Math.sin(tilt); const lift = 2.5 * wave; const ca = Math.cos(lift); const sa = Math.sin(lift); const armFrom = v.arm - v.start;
    const cht = Math.cos(headTilt); const sht = Math.sin(headTilt); const headCenter = 0.78;
    for (let n = 0, q = v.start * 3; n < v.rest.length; n += 3, q += 3) {
      let px = v.rest[n]; let py = v.rest[n + 1]; let pz = v.rest[n + 2]; let nx = v.normals[n]; let ny = v.normals[n + 1]; let nz = v.normals[n + 2];
      if (n >= armFrom * 3 && wave > 0) { const dx = px - SHOULDER.x; const dy = py - SHOULDER.y; px = SHOULDER.x + dx * ca - dy * sa; py = SHOULDER.y + dx * sa + dy * ca; const ax = nx; nx = ax * ca - ny * sa; ny = ax * sa + ny * ca; }
      if (headTilt && py > 0.6) { const pz0 = pz; pz = (pz0 - 0) * cht - (py - headCenter) * sht; py = (pz0 - 0) * sht + (py - headCenter) * cht + headCenter; const nz0 = nz; nz = nz0 * cht - ny * sht; ny = nz0 * sht + ny * cht; } // tilt head
      if (tilt) { const py0 = py; py = py0 * ct - pz * st; pz = py0 * st + pz * ct; const ny0 = ny; ny = ny0 * ct - nz * st; nz = ny0 * st + nz * ct; } // lean forward or back about the feet (the swing)
      P[q] = x + k * (px * c + pz * s); P[q + 1] = y + k * py; P[q + 2] = z + k * (pz * c - px * s);
      N[q] = nx * c + nz * s; N[q + 1] = ny; N[q + 2] = nz * c - nx * s;
    }
  }
  function hide(/** @type {number} */ i) {
    const v = people[i]; if (!v.shown) return; v.shown = false; v.wave = 0; dirty = true;
    const P = /** @type {Float32Array} */ (pos.array);
    for (let q = v.start * 3; q < v.end * 3; q += 3) { P[q] = 0; P[q + 1] = -200; P[q + 2] = 0; }
  }
  for (let i = 0; i < people.length; i++) hide(i);
  return {
    mesh, set, hide,
    commit() { if (!dirty) return; dirty = false; pos.needsUpdate = true; nor.needsUpdate = true; },
    dispose() { scene.remove(mesh); geo.dispose(); /** @type {THREE.Material} */ (mesh.material).dispose(); },
  };
}

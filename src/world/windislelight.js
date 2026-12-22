// GULL CRATER ISLE: LIGHT AND COLOR (a beauty pass on how the near world is lit). Look only: no light, no shadow map, no collider, no random draw (hash01 of the place), nothing moves, so reduced motion shows the same frame.
//  - every drawn thing near the path (the windy hill, the crown and trunk of each little tree, the coast rocks, the hut, the jetty, the crater's rock and weatherboards) has its vertex colours re-lit by the sun's own side
//    (render/rig.js SUN_POSITION, low in the north-west): warm and clear on the sunlit faces, cool blue-green on the shaded ones, and a soft dark touch at the foot where each meets the ground; the tree crowns are
//    brighter on top and deeper underneath, the hill has a lit shoulder and a cool hollow. This costs no triangle and no draw;
//  - ONE soft shade mesh (one draw, faint, 12-sided or more, fading to nothing at its edge, never over a path): a pool of shade on the lee side of each tree and of the boat hut, where the low sun would cast it.
// Part of the lazy stage (windislestageb.js wraps the life slot); nothing here runs at start-up. LOW keeps the re-lighting and half the shade, LITE (bare, rung 7+) none.
import * as THREE from 'three';
import { SUN_POSITION } from '../render/rig.js';
import * as P from './windisleplan.js';
import { hash01 } from './hashmath.js';
import { rockBarkLevel } from './windislerock.js';

const SUN = new THREE.Vector3(...SUN_POSITION).normalize();
const LEE = new THREE.Vector2(-SUN.x, -SUN.z).normalize(); // the way a shadow falls on the ground
const WARM = [1.1, 1.04, 0.86], COOL = [0.76, 0.9, 1.08]; // the lit side and the shaded side (multiplies)
const SHADE = [0.1, 0.16, 0.14]; // the pool of shade on the lawn: a deep green-blue
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const LIT = ['windisleb:leaves', 'windisleb:bark', 'windisleb:hut', 'windisleb:roof', 'windisleb:stone', 'windisleb:posts', 'windisleb:pole', 'windisleb:deck', 'windisle:coast', 'windisle:hill', 'windisle:rockbark'];

/**
 * Re-lights a geometry's colours in place by the side each vertex faces. `foot` is how high (m) the soft dark at the ground reaches (0 for the hill, which is the ground);
 * `crowns` lets a tree crown be brighter on top. Keeps the mean lightness; returns the factor it took.
 * @param {THREE.BufferGeometry} g
 * @param {{ foot?: number, crowns?: boolean, hill?: boolean }} [o]
 */
export function relight(g, { foot = 0, crowns = false, hill = false } = {}) {
  const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
  if (!p || !n || !c) return 1;
  const trees = crowns ? P.trees() : [];
  let before = 0, after = 0;
  const lum = (/** @type {number} */ i) => 0.299 * c.getX(i) + 0.587 * c.getY(i) + 0.114 * c.getZ(i);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const l = n.getX(i) * SUN.x + n.getY(i) * SUN.y + n.getZ(i) * SUN.z;
    const lit = smooth(hill ? -0.1 : -0.45, hill ? 0.7 : 0.65, l);
    let k = 1;
    if (foot) k *= 0.66 + 0.34 * smooth(0, foot, y); // a soft dark touch where it meets the ground
    if (hill) k *= 0.95 + 0.1 * smooth(0, P.HILL.h, y) - 0.04 * smooth(4, 0, Math.hypot(x - P.HILL.x, z - P.HILL.z) - P.HILL.r + 4); // a brighter crest, a deeper hollow at the toe
    if (crowns) {
      /** @type {{ x: number, z: number, s: number } | null} */ let best = null;
      let bd = 1e9;
      for (const t of trees) { const d = Math.hypot(x - t.x, z - t.z) / t.s; if (d < bd) { bd = d; best = t; } }
      if (best && bd < 2.6) k *= 0.76 + 0.38 * smooth(-1, 1, (y - 1.8 * best.s) / best.s); // brighter tops, deeper underneath
    }
    before += lum(i);
    const kk = hill ? 1.5 * (0.25 + 0.75 * smooth(-0.2, 0.9, P.pathGap(x, z))) : 1; // the hill takes the sun more strongly on its grass than on its worn earth
    for (let j = 0; j < 3; j++) {
      const tone = (COOL[j] + (WARM[j] - COOL[j]) * lit - 1) * kk + 1;
      c.setComponent(i, j, Math.min(1, c.getComponent(i, j) * tone * k));
    }
    after += lum(i);
  }
  const keep = after > 0 ? before / after : 1; // the mean lightness stays what it was: the sunny side brightens at the shaded side's cost
  for (let i = 0; i < c.count; i++) for (let j = 0; j < 3; j++) c.setComponent(i, j, Math.min(1, c.getComponent(i, j) * keep));
  c.needsUpdate = true;
  return keep;
}

/** One pool of shade as a fan (and an optional middle ring), its colour's alpha falling to nothing at the edge; its points pulled in until each is off every path. */
function pool(/** @type {number[]} */ pos, /** @type {number[]} */ col, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ sides, /** @type {number} */ alpha, rings = 1) {
  const rot = Math.atan2(LEE.y, LEE.x);
  const at = (/** @type {number} */ q, /** @type {number} */ f) => {
    const t = (q / sides) * Math.PI * 2, ex = Math.cos(t) * a, ez = Math.sin(t) * b;
    for (let s = 1; s >= 0; s -= 0.1) { // off the path: shrink toward the middle until clear
      const x = cx + (ex * Math.cos(rot) - ez * Math.sin(rot)) * f * s, z = cz + (ex * Math.sin(rot) + ez * Math.cos(rot)) * f * s;
      if (P.pathGap(x, z) > 0.05 || s < 0.05) return [x, z];
    }
    return [cx, cz];
  };
  const v = (/** @type {number[]} */ xz, /** @type {number} */ al) => { pos.push(xz[0], 0.03, xz[1]); col.push(SHADE[0], SHADE[1], SHADE[2], al); };
  const mid = rings > 1 ? 0.55 : 1;
  for (let q = 0; q < sides; q++) {
    const r0 = at(q, mid), r1 = at(q + 1, mid);
    v([cx, cz], alpha); v(r1, rings > 1 ? alpha * 0.92 : 0); v(r0, rings > 1 ? alpha * 0.92 : 0);
    if (rings > 1) { const o0 = at(q, 1), o1 = at(q + 1, 1); v(r0, alpha * 0.92); v(r1, alpha * 0.92); v(o1, 0); v(r0, alpha * 0.92); v(o1, 0); v(o0, 0); }
  }
}

/** The shade mesh's geometry for a level ('high' or 'low'): a pool on the lee of each tree and of the hut. Triangles: 12 per tree, 48 for the hut (LOW: every other tree, 12 for the hut). */
export function lightGeometry(/** @type {string} */ level) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  if (level !== 'lite') {
    const full = level === 'high', H = P.HUT;
    P.trees().forEach((t, i) => {
      if (!full && i % 2) return;
      const k = hash01(t.x, t.z, 21);
      pool(pos, col, t.x + LEE.x * 0.9 * t.s, t.z + LEE.y * 0.9 * t.s, (1.75 + k * 0.3) * t.s, 1.2 * t.s, 12, 0.52);
    });
    if (full) pool(pos, col, H.x + LEE.x * 1.3, H.z + LEE.y * 1.3, 3.5, 2.6, 16, 0.55, 2);
    else pool(pos, col, H.x + LEE.x * 1.3, H.z + LEE.y * 1.3, 3.2, 2.4, 12, 0.46);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 4));
  return g;
}

/** Adds the light to a life object (windislelife.js's, already wrapped by the rock and bark) by chaining dispose onto it. LITE adds nothing. */
export function addLight(/** @type {{ group?: THREE.Object3D, dispose(): void }} */ life, /** @type {{ tier?: import('./windislerock.js').Tier } | undefined} */ ctx) {
  const level = rockBarkLevel(ctx?.tier);
  const scene = life?.group?.parent;
  if (level === 'lite' || !scene) return life;
  scene.traverse((o) => {
    const m = /** @type {THREE.Mesh} */ (o);
    if (!m.isMesh || !LIT.includes(m.name) || m.userData.relit) return;
    m.userData.relit = true;
    relight(m.geometry, { foot: m.name === 'windisle:hill' || m.name === 'windisleb:leaves' ? 0 : m.name === 'windisle:rockbark' ? 0.3 : 0.5, crowns: m.name === 'windisleb:leaves', hill: m.name === 'windisle:hill' });
  });
  const geo = lightGeometry(level);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'windisle:lightshade';
  mesh.renderOrder = 1;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  scene.add(mesh);
  let done = false;
  return {
    ...life,
    lightshade: mesh,
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
}

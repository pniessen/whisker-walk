// The Chimney Valley story's things, drawn plain (primitives and one lit or basic material each; the host frees them when the walk ends): the loose red line, the warm bun, the yellow bow, a glowing stake, the step stool,
// the basket with its balloon (a lathed envelope that lies in a soft heap and then fills), its ropes and the three tethers to the stakes, the morning mist and the icon bubble (a bun, a line, a bow, a basket).
// Warm pastel colours, round shapes, woven sides; nothing sharp, no writing, no symbol: a young reader's place.
import * as THREE from 'three';
import { RIM_H } from './beats.js';

const lit = (/** @type {number} */ color, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness });
const glow = (/** @type {number} */ color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: false });
const mesh = (/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Material} */ m, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Object3D} */ into) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = false;
  o.userData.noCast = true;
  into.add(o);
  return o;
};
const RED = 0xd0452f, YELLOW = 0xf2c230, WOOD = 0x8a5a30, WEAVE = 0x9a7a4e, PINK = 0xf0a0a8, PINK2 = 0xe27f90;
const LOOP_R = 0.2, LOOP_Y = 0.05;
const smooth = (/** @type {number} */ u) => { const c = Math.max(0, Math.min(1, u)); return c * c * (3 - 2 * c); };

/** One loose red line lying in a loop with a tail that flutters (`flutter(a)` swings the tail; still when 0). About 0.5 m across. */
export function redLine() {
  const g = new THREE.Group();
  g.name = 'chimneyvale-story:line';
  const m = lit(RED, 0.8);
  mesh(new THREE.TorusGeometry(LOOP_R, 0.04, 5, 14).rotateX(Math.PI / 2), m, 0, LOOP_Y, 0, g);
  const tail = new THREE.Group();
  tail.position.set(LOOP_R, LOOP_Y, 0); // (the loop's right edge, where the tail leaves it)
  mesh(new THREE.BoxGeometry(0.4, 0.03, 0.05), m, LOOP_R, 0, 0, tail);
  g.add(tail);
  return Object.assign(g, { flutter(/** @type {number} */ a) { tail.rotation.y = a * 0.7; tail.rotation.z = Math.abs(a) * 0.35; } });
}

/** A warm round bun with a cross-less top: a plain golden roll, about 0.3 m. */
export function bun() {
  const g = new THREE.Group();
  g.name = 'chimneyvale-story:bun';
  mesh(new THREE.SphereGeometry(0.17, 10, 8).scale(1.1, 0.75, 1.1), lit(0xd9a45a), 0, 0.14, 0, g);
  mesh(new THREE.TorusGeometry(0.1, 0.02, 4, 10).rotateX(Math.PI / 2), lit(0xf0d090), 0, 0.2, 0, g);
  return g;
}

/** A yellow bow on a stake: two loops and a knot, 0.25 m wide. */
export function bow() {
  const g = new THREE.Group();
  g.name = 'chimneyvale-story:bow';
  const m = lit(YELLOW, 0.7);
  for (const s of [-1, 1]) mesh(new THREE.ConeGeometry(0.1, 0.22, 6).rotateZ(s * Math.PI / 2), m, 0.11 * s, 0, 0, g);
  mesh(new THREE.SphereGeometry(0.06, 6, 5), m, 0, 0, 0, g);
  g.visible = false;
  return g;
}

/** A soft warm halo (an additive ball) that pulses: `pulse(t, still)`. */
export function halo(/** @type {number} */ r = 0.5, color = 0xffd79a) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }));
  o.castShadow = false; o.userData.noCast = true; o.name = 'chimneyvale-story:halo';
  return Object.assign(o, { pulse(/** @type {number} */ t, /** @type {boolean} */ still) { const k = still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.6); o.scale.setScalar(0.85 + 0.25 * k); /** @type {THREE.MeshBasicMaterial} */ (o.material).opacity = 0.28 + 0.2 * k; } });
}

/** The step stool: a low 0.4 m round step. */
export function stool() {
  const g = new THREE.Group();
  g.name = 'chimneyvale-story:stool';
  mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.4, 10), lit(WOOD), 0, 0.2, 0, g);
  mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.04, 10), lit(0xb08850), 0, 0.41, 0, g);
  return g;
}

/** The envelope: a lathed balloon in pink gores about 4.6 m tall, its skirt at the origin. */
function envelope() {
  const pts = Array.from({ length: 14 }, (_, i) => { const u = i / 13, y = u * 4.6, r = 0.55 + 1.85 * Math.sin(Math.pow(u, 0.7) * Math.PI * 0.92) * (1 - 0.12 * u); return new THREE.Vector2(i === 13 ? 0.01 : r, y); });
  const geo = new THREE.LatheGeometry(pts, 12);
  const cols = new Float32Array(geo.attributes.position.count * 3), a = new THREE.Color(PINK), b = new THREE.Color(PINK2);
  for (let i = 0; i < geo.attributes.position.count; i++) { const c = Math.floor(i / pts.length) % 2 ? a : b; cols.set([c.r, c.g, c.b], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }));
  o.castShadow = false; o.userData.noCast = true;
  return o;
}

const UP = new THREE.Vector3(0, 1, 0);
/** A thin rope between two world points, redrawn by `between`. */
function rope(/** @type {number} */ color, /** @type {number} */ r = 0.028) {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 5), lit(color, 0.8));
  o.castShadow = false; o.userData.noCast = true; o.visible = false;
  const a = new THREE.Vector3(), d = new THREE.Vector3();
  return Object.assign(o, {
    between(/** @type {{ x: number, y: number, z: number }} */ p, /** @type {{ x: number, y: number, z: number }} */ q) {
      d.set(q.x - p.x, q.y - p.y, q.z - p.z);
      const len = d.length();
      a.set((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2);
      o.position.copy(a); o.scale.set(1, Math.max(len, 1e-3), 1); o.quaternion.setFromUnitVectors(UP, d.normalize());
    },
  });
}

/**
 * The basket on its ring. `group` stands at the basket floor (world x, y, z) and holds the woven basket, its four ropes and the envelope. `fill(k)`: 0 the envelope lies in a soft heap on the ground to the `side` (+1 south, -1 north),
 * 1 it stands over the basket (ropes drawn from 0.5). `tether(from)`: the three red tethers from the stakes' tops to the rim (visible once tied). `mist` is the pale disc under the loop.
 * @param {1 | -1} side
 */
export function basket(side) {
  const group = new THREE.Group();
  group.name = 'chimneyvale-story:basket';
  mesh(new THREE.CylinderGeometry(0.72, 0.62, RIM_H, 14, 1, true), new THREE.MeshStandardMaterial({ color: WEAVE, roughness: 0.95, side: THREE.DoubleSide }), 0, RIM_H / 2, 0, group);
  mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 14), lit(0x7a5a38), 0, 0.02, 0, group);
  mesh(new THREE.TorusGeometry(0.72, 0.045, 5, 18).rotateX(Math.PI / 2), lit(0xc8a068), 0, RIM_H, 0, group);
  for (let k = 0; k < 3; k++) mesh(new THREE.TorusGeometry(0.67 - k * 0.03, 0.012, 4, 18).rotateX(Math.PI / 2), lit(0x6a4a2a), 0, 0.15 + k * 0.17, 0, group); // the weave's bands
  const env = envelope();
  group.add(env);
  const ropes = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => {
    const r = rope(0x6b4a2e, 0.022);
    r.between({ x: sx * 0.5, y: RIM_H, z: sz * 0.5 }, { x: sx * 0.42, y: 1.9, z: sz * 0.42 });
    group.add(r);
    return r;
  });
  const tethers = [0, 1, 2].map(() => rope(RED, 0.03));
  const mist = new THREE.Mesh(new THREE.CircleGeometry(15, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf4eee2, transparent: true, opacity: 0, depthWrite: false }));
  mist.visible = false; mist.castShadow = false; mist.userData.noCast = true;
  let k = -1;
  /** @param {number} f 0..1 */
  function fill(f) {
    if (f === k) return;
    k = f;
    const e = smooth(f);
    env.position.set(0, -0.3 + (1.9 + 0.3) * e, side * 3.6 * (1 - e));
    env.scale.set(0.8 + 0.2 * e, 0.1 + 0.9 * e, 0.8 + 0.2 * e);
    for (const r of ropes) r.visible = f >= 0.5;
  }
  fill(0);
  return { group, tethers, mist, fill, dispose() { /* freed by the host with the rest */ } };
}

/** The icon bubble over what Berrin and the baker point at: a pale ball with a small picture (a bun, a line, a bow, a basket). `show(name)`; null hides it. */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'chimneyvale-story:bubble';
  mesh(new THREE.SphereGeometry(0.3, 12, 10), glow(0xffffff, 0.55), 0, 0, 0, g);
  const pics = {
    bun: mesh(new THREE.SphereGeometry(0.12, 8, 6).scale(1.2, 0.8, 1.2), glow(0xd9a45a), 0, 0, 0, g),
    line: mesh(new THREE.TorusGeometry(0.1, 0.035, 6, 14), glow(RED), 0, 0, 0, g),
    bow: mesh(new THREE.ConeGeometry(0.12, 0.22, 6).rotateZ(Math.PI / 2), glow(YELLOW), 0, 0, 0, g),
    basket: mesh(new THREE.SphereGeometry(0.14, 10, 8), glow(PINK2), 0, 0.04, 0, g),
  };
  g.scale.setScalar(1.6); // (seen from across the field)
  g.visible = false;
  return { group: g, show(/** @type {keyof typeof pics | null} */ name) { g.visible = name !== null; for (const [n, m] of Object.entries(pics)) m.visible = n === name; } };
}

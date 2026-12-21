// The Silverleaf story's things, drawn plain (primitives and one lit or basic material each; the host frees them when the walk ends): Saffron the cream harbour cat, the little clay oil jar, the stone lamp on the stage,
// Saffron's icon bubble and the blue thread (one instanced ribbon of flat dashes). Warm colours, round shapes; nothing sharp: a young reader's place.
import * as THREE from 'three';
import { THREAD_MAX } from './beats.js';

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
const move = (/** @type {THREE.Object3D} */ o, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => { o.position.set(x, y, z); };
const CREAM = 0xf0dfba, SAFFRON = 0xe8a317, CLAY = 0xc2703a, STONE = 0xcfc7b4, DARK = 0x6e6656, BLUE = 0x6495ed, OIL = 0xe6b422;

/** Saffron, a cream harbour cat sitting: about 0.55 m high, a saffron-yellow collar. Faces +z at yaw 0. `look(a)` turns the head, `tail(a)` swings the tail. */
export function saffronCat() {
  const g = new THREE.Group();
  g.name = 'silverleaf-story:saffron';
  const fur = lit(CREAM);
  mesh(new THREE.SphereGeometry(0.26, 12, 10).scale(1, 1.15, 1.1), fur, 0, 0.3, -0.05, g); // body
  const head = new THREE.Group();
  move(head, 0, 0.62, 0.1);
  mesh(new THREE.SphereGeometry(0.17, 12, 10), fur, 0, 0, 0, head);
  for (const s of [-1, 1]) {
    mesh(new THREE.ConeGeometry(0.06, 0.13, 4), fur, 0.1 * s, 0.15, 0, head);
    mesh(new THREE.SphereGeometry(0.022, 6, 5), glow(0x2c2a24), 0.065 * s, 0.03, 0.15, head);
  }
  mesh(new THREE.SphereGeometry(0.03, 6, 5), glow(0xd78a8a), 0, -0.03, 0.17, head);
  g.add(head);
  mesh(new THREE.TorusGeometry(0.16, 0.025, 5, 14).rotateX(Math.PI / 2), lit(SAFFRON, 0.6), 0, 0.5, 0.02, g); // the collar
  mesh(new THREE.SphereGeometry(0.07, 8, 6).scale(1, 1, 0.8), fur, -0.11, 0.07, 0.2, g); // front paws
  mesh(new THREE.SphereGeometry(0.07, 8, 6).scale(1, 1, 0.8), fur, 0.11, 0.07, 0.2, g);
  const tail = new THREE.Group();
  move(tail, 0, 0.1, -0.28);
  mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.55, 6).rotateZ(Math.PI / 2), fur, 0.27, 0, 0, tail);
  g.add(tail);
  g.scale.setScalar(1.15);
  return { group: g, look(/** @type {number} */ a) { head.rotation.y = a; }, tail(/** @type {number} */ a) { tail.rotation.y = a; } };
}

/** The little clay oil jar, about 0.4 m: a round belly, a short neck, two handles, a gold glint on top. */
export function jar() {
  const g = new THREE.Group();
  g.name = 'silverleaf-story:jar';
  const m = lit(CLAY, 0.7);
  mesh(new THREE.SphereGeometry(0.2, 12, 10).scale(1, 1.1, 1), m, 0, 0.22, 0, g);
  mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.12, 10), m, 0, 0.47, 0, g);
  mesh(new THREE.TorusGeometry(0.09, 0.02, 5, 12).rotateX(Math.PI / 2), m, 0, 0.54, 0, g);
  for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(0.07, 0.016, 5, 10, Math.PI), m, 0.14 * s, 0.4, 0, g).rotation.z = s * Math.PI / 2 + (s < 0 ? Math.PI : 0);
  mesh(new THREE.SphereGeometry(0.34, 10, 8), glow(0xffd070, 0.2), 0, 0.28, 0, g).userData.halo = true; // a faint gold glint so a small jar is seen
  g.scale.setScalar(1.3);
  return g;
}

/** The stone lamp on the stage: a round plinth, a wide shallow bowl and a wick; `light(k)` grows the flame and its glow (k 0..1). Dark until it is lit. */
export function lamp() {
  const g = new THREE.Group();
  g.name = 'silverleaf-story:lamp';
  const stone = lit(STONE, 0.95);
  mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.5, 14), stone, 0, 0.25, 0, g);
  mesh(new THREE.CylinderGeometry(0.62, 0.42, 0.28, 14), lit(0xb9b09b, 0.95), 0, 0.64, 0, g);
  mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.04, 14), glow(DARK), 0, 0.77, 0, g); // the dark oil-bowl
  const oil = mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.02, 14), glow(OIL), 0, 0.79, 0, g);
  oil.visible = false;
  const flame = mesh(new THREE.SphereGeometry(0.16, 10, 8).scale(0.8, 1.5, 0.8), glow(0xffe08a, 0.95), 0, 1.0, 0, g);
  const halo = mesh(new THREE.SphereGeometry(1.4, 14, 10), glow(0xffc05a, 0.16), 0, 1.0, 0, g);
  flame.visible = false; halo.visible = false;
  return {
    group: g,
    light(/** @type {number} */ k, /** @type {number} */ flicker = 0) {
      oil.visible = k > 0; flame.visible = k > 0; halo.visible = k > 0;
      flame.scale.set(0.8 * k, (1.5 + flicker) * k, 0.8 * k);
      /** @type {THREE.MeshBasicMaterial} */ (halo.material).opacity = 0.16 * k;
      halo.scale.setScalar(0.5 + 0.5 * k);
    },
  };
}

/** Saffron's bubble: a pale ball with a small picture inside it (a jar, an up-arrow, a flame), floating over what she points at. `show(name)`; null hides it. */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'silverleaf-story:bubble';
  mesh(new THREE.SphereGeometry(0.3, 12, 10), glow(0xffffff, 0.55), 0, 0, 0, g);
  const pics = {
    jar: mesh(new THREE.SphereGeometry(0.13, 10, 8).scale(1, 1.15, 1), glow(CLAY), 0, -0.02, 0, g),
    up: mesh(new THREE.ConeGeometry(0.12, 0.3, 5), glow(0x3f8fc4), 0, 0, 0, g),
    flame: mesh(new THREE.SphereGeometry(0.1, 8, 6).scale(0.8, 1.5, 0.8), glow(0xff9a2e), 0, 0, 0, g),
  };
  g.scale.setScalar(1.6); // (seen from across the hill)
  g.visible = false;
  return {
    group: g,
    show(/** @type {keyof typeof pics | null} */ name) { g.visible = name !== null; for (const [k, m] of Object.entries(pics)) m.visible = k === name; },
  };
}

/** The thread: flat cornflower dashes laid end to end on the ground (one instanced mesh). `set(points, groundY)` redraws from the list. */
export function threadRibbon() {
  const geo = new THREE.BoxGeometry(0.17, 0.03, 1).translate(0, 0, 0.5);
  const im = new THREE.InstancedMesh(geo, glow(BLUE), THREAD_MAX);
  im.name = 'silverleaf-story:thread';
  im.count = 0;
  im.frustumCulled = false;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pos = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  return {
    mesh: im,
    set(/** @type {readonly { x: number, z: number }[]} */ pts, /** @type {(x: number, z: number) => number} */ gy) {
      const n = Math.max(0, pts.length - 1);
      for (let i = 0; i < n; i++) {
        const a = pts[i], b = pts[i + 1], len = Math.hypot(b.x - a.x, b.z - a.z) + 0.04;
        q.setFromAxisAngle(up, Math.atan2(b.x - a.x, b.z - a.z));
        pos.set(a.x, gy(a.x, a.z) + 0.05, a.z);
        s.set(1, 1, len);
        im.setMatrixAt(i, m.compose(pos, q, s));
      }
      im.count = n;
      im.instanceMatrix.needsUpdate = true;
    },
  };
}

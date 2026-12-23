// The Kettle Quay story's one small thing, drawn plain (primitives, one lit-free material each; the host frees them when the walk ends): the ferry's kitten, a small cream-and-ginger kitten that sleeps curled up
// on the tea garden's wall, then wakes and trots after her. `pose(asleep, t)` curls it up or stands it; nothing casts a shadow.
import * as THREE from 'three';

const flat = (/** @type {number} */ color) => new THREE.MeshBasicMaterial({ color });
const mark = (/** @type {THREE.Object3D} */ o) => { o.userData.noCast = true; o.castShadow = false; return o; };
const part = (/** @type {THREE.Group} */ g, /** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ color, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => {
  const m = mark(new THREE.Mesh(geo, flat(color)));
  m.position.set(x, y, z);
  g.add(m);
  return m;
};

/** A soft glow that marks a thing of the story in the world (the plate, the kitten, the deck's end). `pulse(t, still)` breathes it (still: no motion). */
export function halo(/** @type {number} */ r = 0.5, color = 0xffd79a) {
  const o = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }));
  o.castShadow = false; o.userData.noCast = true; o.name = 'kettlequay-story:halo';
  return Object.assign(o, { pulse(/** @type {number} */ t, /** @type {boolean} */ still) { const k = still ? 0.5 : 0.5 + 0.5 * Math.sin(t * 2.6); o.scale.setScalar(0.85 + 0.25 * k); /** @type {THREE.MeshBasicMaterial} */ (o.material).opacity = 0.28 + 0.2 * k; } });
}

/** The ferry's kitten: a loaf of cream with a ginger back, a head, two ears, a tail. Faces +z. `pose(asleep, t, go)` loafs it (asleep: head down, breathing) or stands it (awake: head up, tail up, a small trot bob when `go`). */
export function kitten() {
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group();
  root.name = 'kettlequay-story:kitten';
  root.add(body);
  part(body, new THREE.SphereGeometry(0.2, 10, 8).scale(1, 0.8, 1.3), 0xf3e3c6, 0, 0.16, 0);
  part(body, new THREE.SphereGeometry(0.17, 10, 8).scale(1, 0.55, 1.1), 0xd88a4a, 0, 0.26, -0.03); // the ginger back
  head.position.set(0, 0.24, 0.24);
  body.add(head);
  part(head, new THREE.SphereGeometry(0.12, 10, 8), 0xf3e3c6, 0, 0, 0);
  part(head, new THREE.SphereGeometry(0.045, 8, 6), 0xf7c9b8, 0, -0.04, 0.1);
  for (const sx of [-1, 1]) {
    part(head, new THREE.ConeGeometry(0.045, 0.1, 4), 0xd88a4a, sx * 0.075, 0.115, -0.01);
    part(head, new THREE.SphereGeometry(0.016, 6, 5), 0x1c1410, sx * 0.05, 0.02, 0.1);
  }
  tail.position.set(0, 0.2, -0.24);
  body.add(tail);
  part(tail, new THREE.CylinderGeometry(0.025, 0.035, 0.32, 5), 0xd88a4a, 0, 0.02, -0.1).rotation.x = Math.PI / 2 - 0.4;
  root.scale.setScalar(1.25); // (a little larger than life, so it can be seen across the garden)
  return {
    group: root,
    pose(/** @type {boolean} */ asleep, /** @type {number} */ t, /** @type {boolean} */ go, /** @type {boolean} */ still) {
      const breathe = still ? 0 : Math.sin(t * 1.6) * 0.012;
      body.scale.set(1, asleep ? 0.9 + breathe : 1.15, 1);
      body.position.y = go && !still ? Math.abs(Math.sin(t * 9)) * 0.03 : 0;
      head.position.set(0, asleep ? 0.17 : 0.34, asleep ? 0.2 : 0.22);
      head.rotation.x = asleep ? 0.5 : -0.1;
      tail.rotation.x = asleep ? 0.5 : -0.35;
      tail.rotation.y = asleep ? 1.1 : still ? 0 : Math.sin(t * 2.2) * 0.35; // (asleep: the tail curls round beside it)
    },
  };
}

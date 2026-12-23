// The Fjord story's things, drawn plain (primitives and one lit or basic material each; the host frees them when the walk ends): a silver fish, a rack's three hung fish, a green glass float, the boathouse rail,
// Tangle's icon bubble (a fish, a float, an up-arrow, a ring) and the rings of the splash. Cool and round; nothing sharp: a young reader's place.
import * as THREE from 'three';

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
const SILVER = 0xc9d6dc, FIN = 0x8fa4ae, GREEN = 0x4fb59a, WOOD = 0x7a5a3a, BLUE = 0x3f8fc4;

/** A silver fish about 0.45 m long, lying on its side (faces +x). `scale` makes a hung one smaller. */
export function fish(scale = 1) {
  const g = new THREE.Group();
  g.name = 'fjord-story:fish';
  const m = lit(SILVER, 0.5);
  mesh(new THREE.SphereGeometry(0.12, 8, 6).scale(2.1, 0.8, 0.55), m, 0, 0.1, 0, g);
  mesh(new THREE.ConeGeometry(0.1, 0.16, 4).rotateZ(Math.PI / 2), lit(FIN, 0.6), -0.3, 0.1, 0, g); // the tail
  mesh(new THREE.SphereGeometry(0.02, 5, 4), glow(0x20262a), 0.17, 0.13, 0.06, g); // an eye
  g.scale.setScalar(1.5 * scale); // a child must see it across the village
  return g;
}

/** Three small silver fish hung on a rack's three hooks (the group's origin is the bar's middle on the ground; they dangle from `top`). Hidden until the rack is filled. */
export function hungFish(/** @type {number} */ top) {
  const g = new THREE.Group();
  g.name = 'fjord-story:hung';
  for (const dx of [-0.9, 0, 0.9]) {
    const f = fish(0.9);
    f.rotation.z = Math.PI / 2; // nose up, tail down
    f.position.set(dx, top - 0.3, 0.05);
    g.add(f);
  }
  g.visible = false;
  return g;
}

/** A green glass net float, a ball about 0.3 m with a pale glint. Rounded, never sharp. */
export function glassFloat(/** @type {boolean} */ glint = true) {
  const g = new THREE.Group();
  g.name = 'fjord-story:float';
  mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: GREEN, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.9 }), 0, 0.18, 0, g);
  mesh(new THREE.SphereGeometry(0.04, 6, 5), glow(0xffffff, 0.9), -0.06, 0.25, 0.1, g);
  if (glint) mesh(new THREE.SphereGeometry(0.55, 10, 8), glow(0xbff5e0, 0.4), 0, 0.2, 0, g).userData.halo = true;
  g.scale.setScalar(glint ? 2.2 : 1.3); // (play-fix 17: the one on the bank is bigger and brighter, to be seen from the path)
  return g;
}

/** The boathouse rail: a wooden bar on two posts, 1.5 m along z, with a peg for each of three floats. The origin is its south end on the ground. */
export function rail() {
  const g = new THREE.Group();
  g.name = 'fjord-story:rail';
  const m = lit(WOOD);
  mesh(new THREE.BoxGeometry(0.08, 0.08, 1.7), m, 0, 1.1, 0.35, g);
  for (const z of [-0.45, 1.15]) mesh(new THREE.BoxGeometry(0.1, 1.1, 0.1), m, 0, 0.55, z, g);
  return g;
}

/** Tangle's bubble: a pale ball with a small picture inside (a fish, a float, an up-arrow, a ring), floating over what Tangle points at. `show(name)`; null hides it. */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'fjord-story:bubble';
  mesh(new THREE.SphereGeometry(0.3, 12, 10), glow(0xffffff, 0.55), 0, 0, 0, g);
  const fishPic = mesh(new THREE.SphereGeometry(0.1, 8, 6).scale(1.9, 0.9, 0.5), glow(SILVER), 0, 0, 0, g);
  const floatPic = mesh(new THREE.SphereGeometry(0.13, 10, 8), glow(GREEN), 0, 0, 0, g);
  const upPic = mesh(new THREE.ConeGeometry(0.12, 0.3, 5), glow(BLUE), 0, 0, 0, g);
  const ringPic = mesh(new THREE.TorusGeometry(0.12, 0.03, 6, 14), glow(BLUE), 0, 0, 0, g);
  const pics = { fish: fishPic, float: floatPic, up: upPic, ring: ringPic };
  g.scale.setScalar(1.6); // (seen from across the harbour)
  g.visible = false;
  return {
    group: g,
    show(/** @type {keyof typeof pics | null} */ name) { g.visible = name !== null; for (const [k, m] of Object.entries(pics)) m.visible = k === name; },
  };
}

/** Three rings on the water where the splash fell. `spread(k)` grows them (k 0..1; 0 hides them). Flat, pale, never a wall of spray. */
export function splashRings() {
  const g = new THREE.Group();
  g.name = 'fjord-story:rings';
  const rings = [0, 1, 2].map(() => mesh(new THREE.RingGeometry(0.8, 1.0, 28).rotateX(-Math.PI / 2), glow(0xeaf6ff, 0.8), 0, 0, 0, g));
  g.visible = false;
  return {
    group: g,
    spread(/** @type {number} */ k) {
      g.visible = k > 0;
      rings.forEach((r, i) => {
        const a = Math.min(1, Math.max(0, k * 1.3 - i * 0.2));
        r.scale.setScalar(0.4 + a * (1.4 + i * 0.9));
        /** @type {THREE.MeshBasicMaterial} */ (r.material).opacity = 0.8 * (1 - a * 0.7);
      });
    },
  };
}

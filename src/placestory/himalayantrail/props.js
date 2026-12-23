// The Himalayan Trail story's things, drawn plain (primitives and one material each; the host frees them when the walk ends): a vacuum flask, a little stone stove with its steam, a short wool line, hanks of wool,
// the icon bubble (a cup, a bridge, wool, a heart) and a soft ring where she stands to call. Daylight only, nothing glows, no writing and no flag on anything (spec section 3).
import * as THREE from 'three';

const lit = (/** @type {number} */ color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness });
const flat = (/** @type {number} */ color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: false });
const mesh = (/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.Material} */ m, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Object3D} */ into) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = false;
  o.userData.noCast = true;
  into.add(o);
  return o;
};
const group = (/** @type {string} */ name) => { const g = new THREE.Group(); g.name = `himalayantrail-story:${name}`; return g; };
const WOOD = 0x7a5f44, STONE = 0x8d8076, DARK = 0x3a2c22, STEEL = 0x4f8a86, CREAM = 0xf1e8d4, ROPE = 0x8a7a5a, HEART = 0xe8607a;

/** A plain vacuum flask with a cup-shaped cap and a handle, its underside on y 0. */
export function flask() {
  const g = group('flask');
  mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.38, 14), lit(STEEL, 0.55), 0, 0.19, 0, g);
  mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.07, 14), lit(CREAM, 0.6), 0, 0.3, 0, g); // a pale band
  mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.12, 12), lit(CREAM, 0.6), 0, 0.44, 0, g); // the cap
  mesh(new THREE.TorusGeometry(0.1, 0.022, 6, 12, Math.PI), lit(DARK), 0.13, 0.22, 0, g).rotation.z = -Math.PI / 2;
  g.scale.setScalar(1.1); // a child must see it from the gateway, and it must not hide her face when she carries it
  return g;
}

/** A little stone stove with a dark top and a mouth, and its steam (`steam(t)`: null hides it). */
export function stove() {
  const g = group('stove');
  mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.45, 8), lit(STONE, 0.95), 0, 0.22, 0, g);
  mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 12), lit(DARK, 0.6), 0, 0.48, 0, g);
  mesh(new THREE.BoxGeometry(0.2, 0.18, 0.06), flat(0xe0803a), 0, 0.2, 0.31, g); // the little fire behind its door
  const puffs = [0, 1, 2].map((i) => { const p = mesh(new THREE.SphereGeometry(0.11, 8, 6), flat(0xffffff, 0.6), 0, 1.1 + i * 0.25, 0, g); p.visible = false; return p; });
  return {
    group: g,
    /** `tall`: the lit stove's smoke while the tea is on its way, a column that rises well above the yard so it is seen from the bridge (play-test r2e: newcomers walked past the stove) */
    steam(/** @type {number | null} */ t, tall = false) {
      puffs.forEach((p, i) => {
        p.visible = t !== null;
        if (t === null) return;
        const k = (t * 0.45 + i / 3) % 1;
        p.position.set(Math.sin(k * 6 + i) * 0.08, 1.0 + k * (tall ? 2.6 : 0.9), 0);
        p.scale.setScalar(tall ? 1 + 2.4 * k : 0.6 + k);
      });
    },
  };
}

/** A hank of wool: a thick twisted loop tied in the middle, standing on y 0. */
export function hank(/** @type {number} */ hex) {
  const g = group('hank');
  const loop = mesh(new THREE.TorusGeometry(0.14, 0.075, 8, 16), lit(hex, 1), 0, 0.2, 0, g);
  loop.scale.set(0.8, 1.25, 1);
  mesh(new THREE.TorusGeometry(0.08, 0.028, 6, 10), lit(CREAM, 1), 0, 0.2, 0, g).rotation.x = Math.PI / 2;
  g.scale.setScalar(1.3);
  return g;
}

export const LINE_HALF = 1.1, LINE_Y = 1.15;
/** A short wool line: two posts and a rope, along x. */
export function woolLine() {
  const g = group('line');
  for (const sx of [-1, 1]) mesh(new THREE.CylinderGeometry(0.06, 0.07, LINE_Y + 0.1, 8), lit(WOOD), sx * LINE_HALF, (LINE_Y + 0.1) / 2, 0, g);
  mesh(new THREE.CylinderGeometry(0.022, 0.022, LINE_HALF * 2, 6), lit(ROPE), 0, LINE_Y, 0, g).rotation.z = Math.PI / 2;
  return g;
}
/** Where hank `i` hangs, from the line's foot. */
export const hangSpot = (/** @type {number} */ i) => ({ x: (i - 1) * 0.65, y: LINE_Y - 0.5 });

/** The icon bubble: a pale ball with a small picture inside (a cup, a bridge, wool, a heart). `show(name)`; null hides it. */
export function bubble() {
  const g = group('bubble');
  const ball = flat(0xffffff, 0.85);
  ball.side = THREE.BackSide; // (only its far side is drawn, so the picture inside stands out clear against it)
  mesh(new THREE.SphereGeometry(0.3, 14, 10), ball, 0, 0, 0, g);
  const pics = { cup: new THREE.Group(), bridge: new THREE.Group(), wool: new THREE.Group(), heart: new THREE.Group() };
  mesh(new THREE.CylinderGeometry(0.1, 0.07, 0.14, 10), flat(STEEL), 0, -0.04, 0, pics.cup);
  mesh(new THREE.TorusGeometry(0.05, 0.015, 6, 10), flat(STEEL), 0.11, -0.03, 0, pics.cup);
  mesh(new THREE.SphereGeometry(0.035, 6, 4), flat(0xb8c8d8), -0.03, 0.09, 0, pics.cup);
  mesh(new THREE.TorusGeometry(0.17, 0.025, 6, 14, Math.PI), flat(DARK), 0, 0.09, 0, pics.bridge).rotation.z = Math.PI; // the sagging deck
  for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(0.04, 0.2, 0.04), flat(WOOD), sx * 0.17, 0.1, 0, pics.bridge);
  [0xd0413a, 0xe8b032, 0x3f6fc0].forEach((c, i) => mesh(new THREE.TorusGeometry(0.06, 0.03, 6, 10), flat(c), (i - 1) * 0.14, i === 1 ? 0.05 : -0.05, 0, pics.wool));
  for (const sx of [-1, 1]) mesh(new THREE.SphereGeometry(0.075, 10, 8), flat(HEART), sx * 0.055, 0.035, 0, pics.heart);
  mesh(new THREE.ConeGeometry(0.12, 0.16, 10), flat(HEART), 0, -0.07, 0, pics.heart).rotation.z = Math.PI;
  for (const p of Object.values(pics)) {
    p.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh) /** @type {THREE.Material} */ (/** @type {THREE.Mesh} */ (o).material).depthWrite = true; }); // (so the ball behind never paints over its own picture)
    g.add(p);
  }
  g.scale.setScalar(1.5); // seen from across the bridge
  g.visible = false;
  return {
    group: g,
    show(/** @type {keyof typeof pics | null} */ name) { g.visible = name !== null; for (const [key, m] of Object.entries(pics)) m.visible = key === name; },
  };
}

/** A soft ring on the ground where she stands to call him. */
export function callRing() {
  const g = group('ring');
  mesh(new THREE.RingGeometry(0.55, 0.75, 24).rotateX(-Math.PI / 2), flat(0xfff2b8, 0.85), 0, 0, 0, g);
  g.visible = false;
  return g;
}

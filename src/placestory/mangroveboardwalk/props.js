// The Lantern Walk's things, drawn plain (primitives; the host frees them when the walk ends): a lantern on its post (dark, then glowing), Brine the keeper cat with her icon bubble, and the fireflies (one pooled Points).
// Lit and soft, nothing sharp: a young reader's place. The lantern's warm light is the world's own lantern colour, never the cue marks' golds (src/cues.js), so a glow never reads as "take this".
import * as THREE from 'three';
import { FIREFLY_MAX } from './spots.js';

export const GLOW = 0xffd9a0; // the world's lantern colour (world/mangroveboardwalkplan.js LOOK.lantern)
const WOOD = 0x6e5236, METAL = 0x4a4038, HEAD_Y = 0.5, TAIL_Y = 0.3; // (Brine's head and tail heights on her own body)
const noShadow = (/** @type {THREE.Object3D} */ o) => { o.castShadow = false; o.receiveShadow = false; o.userData.noCast = true; o.userData.noMerge = true; return o; };
const mesh = (/** @type {THREE.BufferGeometry} */ g, /** @type {THREE.Material} */ m, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {THREE.Object3D} */ into) => {
  const o = noShadow(new THREE.Mesh(g, m));
  o.position.set(x, y, z);
  into.add(o);
  return o;
};
const lit = (/** @type {number} */ color, roughness = 0.85) => new THREE.MeshStandardMaterial({ color, roughness });

/**
 * A lantern: a post (`post` false: only the lamp and its glow, for the hut's own drawn post) and a lamp that is dark until `set(k)` brings its glow up (k 0 .. 1). `y` is the lamp's height above the group's origin.
 * @param {boolean} post @param {number} y
 */
export function lantern(post, y) {
  const g = new THREE.Group();
  g.name = 'mangroveboardwalk-story:lantern';
  if (post) {
    mesh(new THREE.CylinderGeometry(0.06, 0.08, y + 0.1, 6), lit(WOOD), 0, (y + 0.1) / 2, 0, g);
    mesh(new THREE.BoxGeometry(0.34, 0.05, 0.05), lit(WOOD), 0.12, y + 0.12, 0, g); // the arm the lamp hangs from
  }
  const lx = post ? 0.26 : 0;
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xcdbb98, emissive: GLOW, emissiveIntensity: 0, roughness: 0.4 });
  mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 6), lit(METAL), lx, y + 0.17, 0, g); // the cap
  mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.05, 6), lit(METAL), lx, y - 0.14, 0, g); // the foot
  mesh(new THREE.SphereGeometry(0.13, 10, 8), glassMat, lx, y, 0, g).scale.set(1, 1.15, 1); // the glass
  const map = dotTexture(); // a soft round glow (a sprite); with no canvas a plain faint ball
  const haloMat = map ? new THREE.SpriteMaterial({ color: GLOW, map, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }) : new THREE.MeshBasicMaterial({ color: GLOW, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const halo = map ? noShadow(new THREE.Sprite(/** @type {THREE.SpriteMaterial} */ (haloMat))) : new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 8), haloMat);
  halo.position.set(lx, y, 0);
  g.add(halo);
  halo.visible = false;
  return {
    group: g,
    /** @param {number} k 0 dark .. 1 glowing */
    set(k) {
      glassMat.emissiveIntensity = 2.2 * k;
      haloMat.opacity = (map ? 0.55 : 0.2) * k;
      halo.visible = k > 0.01;
      halo.scale.setScalar((map ? 1.7 : 1) * (0.85 + 0.15 * k));
    },
  };
}

/** Brine, the keeper cat: a slate-blue cat with a cream chest, a little scarf and a bell, about the cat's own size. Faces +z. `bob(t)` is her hum; `look(k)` tips her head toward what she points at. */
export function brine() {
  const g = new THREE.Group();
  g.name = 'mangroveboardwalk-story:brine';
  const body = new THREE.Group();
  g.add(body);
  mesh(new THREE.SphereGeometry(0.2, 10, 8), lit(0x7e8fa0), 0, 0.28, 0, body).scale.set(0.9, 0.95, 1.5);
  mesh(new THREE.SphereGeometry(0.12, 8, 6), lit(0xf0e6d2), 0, 0.26, 0.2, body).scale.set(0.85, 0.9, 0.6); // the chest
  const head = new THREE.Group();
  head.position.set(0, HEAD_Y, 0.3);
  body.add(head);
  mesh(new THREE.SphereGeometry(0.15, 10, 8), lit(0x7e8fa0), 0, 0, 0, head).scale.set(1.1, 1, 1);
  for (const sx of [-1, 1]) {
    mesh(new THREE.ConeGeometry(0.06, 0.12, 4), lit(0x6c7c8c), sx * 0.09, 0.14, -0.01, head);
    mesh(new THREE.SphereGeometry(0.018, 5, 4), lit(0x1c1410), sx * 0.06, 0.02, 0.13, head);
  }
  mesh(new THREE.SphereGeometry(0.03, 6, 4), lit(0xd98a8a), 0, -0.03, 0.15, head); // the nose
  mesh(new THREE.TorusGeometry(0.13, 0.025, 5, 12), lit(0xc85a3c), 0, -0.1, 0.02, head).rotation.x = Math.PI / 2; // the scarf
  mesh(new THREE.SphereGeometry(0.03, 6, 5), lit(0xd8c07a), 0, -0.14, 0.14, head); // the bell
  const tail = new THREE.Group();
  tail.position.set(0, TAIL_Y, -0.3);
  body.add(tail);
  mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.4, 6), lit(0x6c7c8c), 0, 0.15, -0.05, tail).rotation.x = -0.6;
  for (const [sx, sz] of [[-1, 0.12], [1, 0.12], [-1, -0.12], [1, -0.12]]) mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.2, 5), lit(0x6c7c8c), sx * 0.1, 0.1, sz, body);
  return {
    group: g,
    /** her hum: a little bob and a swish of the tail (still when `reduced`) */
    bob(/** @type {number} */ t, reduced = false) {
      body.position.y = reduced ? 0 : Math.sin(t * 2.4) * 0.012;
      tail.rotation.z = reduced ? 0 : Math.sin(t * 1.7) * 0.25;
      head.rotation.z = reduced ? 0 : Math.sin(t * 1.2) * 0.06;
    },
    /** lies down in the hammock (k 1) or stands (0) */
    lie(/** @type {number} */ k) { body.scale.y = 1 - 0.35 * k; head.position.y = HEAD_Y - 0.17 * k; },
  };
}

/** Brine's icon bubble: a round white bubble with a tiny lantern in it, floating over her head (the same look as the other places' icon bubbles: a picture, never a word). */
export function bubble() {
  const g = new THREE.Group();
  g.name = 'mangroveboardwalk-story:bubble';
  const m = new THREE.MeshBasicMaterial({ color: 0xfff4e0, transparent: true, opacity: 0.95, depthWrite: false });
  mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.02, 16), new THREE.MeshBasicMaterial({ color: 0x9a7a52 }), 0, 0, 0.12, g).rotation.x = Math.PI / 2; // a darker rim, so the bubble reads against a pale sky
  mesh(new THREE.SphereGeometry(0.3, 14, 10), m, 0, 0, 0, g);
  const dark = new THREE.MeshBasicMaterial({ color: 0x4a3a2a });
  mesh(new THREE.BoxGeometry(0.2, 0.04, 0.04), dark, 0, 0.17, 0.27, g); // the handle
  mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 6), dark, 0, 0.1, 0.27, g).rotation.x = Math.PI / 2; // the cap
  mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xf0a040 }), 0, -0.02, 0.27, g).scale.set(1, 1.15, 0.6); // the glass
  mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 6), dark, 0, -0.17, 0.27, g).rotation.x = Math.PI / 2; // the foot
  return g;
}

/** A soft round dot for the fireflies (without a canvas, a test or a headless run, the points stay square and plain). */
let dot = /** @type {THREE.CanvasTexture | null} */ (null);
function dotTexture() {
  if (dot) return dot;
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d');
  if (!x) return null;
  const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  dot = new THREE.CanvasTexture(c);
  return dot;
}

/** The fireflies: one pooled Points of `FIREFLY_MAX` soft yellow-green lights. `place(i, x, y, z)` moves one; `show(n)` draws the first n. No allocation after this. */
export function fireflies() {
  const pos = new Float32Array(FIREFLY_MAX * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setDrawRange(0, 0);
  const mat = new THREE.PointsMaterial({ color: 0xd8f07a, size: 0.6, sizeAttenuation: true, map: dotTexture(), transparent: true, opacity: 1, depthWrite: false, blending: THREE.AdditiveBlending });
  const pts = noShadow(new THREE.Points(geo, mat));
  pts.name = 'mangroveboardwalk-story:fireflies';
  pts.frustumCulled = false;
  return {
    object: pts,
    place(/** @type {number} */ i, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; },
    show(/** @type {number} */ n) { geo.setDrawRange(0, n); geo.attributes.position.needsUpdate = true; },
    pos,
  };
}

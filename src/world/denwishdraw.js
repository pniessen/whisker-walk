// What the den cats' wishes put in the room (src/denwishes.js): a keepsake beside each cat for every wish given (a blue bowl,
// a toy mouse, a cushion), a thought bubble above a cat whose next wish is ready, and, once a feast is held, a plate at every
// cat, strings of lights on the back wall and a cloth on the floor. All new drawing lives here, apart from the den's own
// files; the cats never move (src/dencats.js), so each thing is placed from the cat's own spot and yaw.
//
// attachDenWishes(denCats, scene, state) wraps the den cats' object (update, dispose) and adds refreshWishes(state): the
// den shop calls it after a wish is given, so the bowl is there as the child closes the sheet. Nothing here is saved.
import * as THREE from 'three';
import { wishState, wishesGranted, bubbleKind } from '../denwishrules.js';
import { WISH_KINDS } from '../denwishes.js';
import { totalWalks } from '../catrole.js';
import { stillMotion } from '../reducedmotion.js';

const BOWL = 0x4a86c8;
const TOY = 0xc9a07a;
const CUSHION = 0xd9708a;
const PLATE = 0xf3ecd8;
const CLOTH = 0xb8453f;
const STRANDS = [-6, -2.4, 1.2, 4.8]; // one string of lights per feast held, across the room under the beams (z of each)
const BULBS = [0xffd36b, 0xff9db0, 0x9bd6ff, 0xb8f0a0];

const lambert = (/** @type {number} */ c) => new THREE.MeshLambertMaterial({ color: c });
const glow = (/** @type {number} */ c) => new THREE.MeshBasicMaterial({ color: c });

/** @param {THREE.Object3D} root */
function dispose(root) {
  const seen = new Set();
  root.traverse((o) => {
    const m = /** @type {THREE.Mesh} */ (o);
    if (m.geometry) m.geometry.dispose();
    const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
    for (const x of mats) if (!seen.has(x)) { seen.add(x); x.dispose(); }
  });
}

/** @param {THREE.Group} g @param {THREE.BufferGeometry} geo @param {THREE.Material} mat @param {number} x @param {number} y @param {number} z */
function put(g, geo, mat, x, y, z) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  g.add(m);
  return m;
}

// The three keepsakes, each at the origin of its own small group, lying on the floor.
function bowl() {
  const g = new THREE.Group();
  put(g, new THREE.CylinderGeometry(0.2, 0.15, 0.11, 10), lambert(BOWL), 0, 0.055, 0);
  put(g, new THREE.CylinderGeometry(0.16, 0.16, 0.02, 10), lambert(0xe8d9a8), 0, 0.105, 0); // the supper inside
  return g;
}
function toy() {
  const g = new THREE.Group();
  const body = put(g, new THREE.SphereGeometry(0.13, 8, 6), lambert(TOY), 0, 0.1, 0);
  body.scale.set(1, 0.8, 1.5);
  put(g, new THREE.SphereGeometry(0.045, 6, 5), lambert(0xe9a3a3), 0.07, 0.17, -0.1); // an ear
  put(g, new THREE.SphereGeometry(0.045, 6, 5), lambert(0xe9a3a3), -0.07, 0.17, -0.1);
  const tail = put(g, new THREE.CylinderGeometry(0.012, 0.012, 0.28, 4), lambert(0xe9a3a3), 0, 0.06, 0.3);
  tail.rotation.x = Math.PI / 2;
  return g;
}
function cushion() {
  const g = new THREE.Group();
  put(g, new THREE.BoxGeometry(0.62, 0.12, 0.62), lambert(CUSHION), 0, 0.06, 0);
  put(g, new THREE.CylinderGeometry(0.04, 0.04, 0.02, 6), lambert(0xf6d3dc), 0, 0.125, 0); // the button
  return g;
}
const BUILD = [bowl, toy, cushion];

// The thought bubble: a white disc with a dark rim and, inside, a flat picture of the wish (a bowl, a toy mouse, a cushion,
// in the keepsake's own colours), bobbing above the cat. The pictures are a handful of triangles each.
const flat = (/** @type {number} */ c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide });
/** @param {THREE.Group} g @param {THREE.BufferGeometry} geo @param {number} c @param {number} x @param {number} y @param {number} z @param {number} sx @param {number} sy */
function piece(g, geo, c, x, y, z, sx = 1, sy = 1) {
  const m = put(g, geo, flat(c), x, y, z);
  m.scale.set(sx, sy, 1);
  m.rotation.x = -0.35;
  return m;
}
const disc = (/** @type {number} */ r, /** @type {number} */ seg = 14) => new THREE.CircleGeometry(r, seg);
/** @param {THREE.Group} g @param {string} kind */
function icon(g, kind) {
  if (kind === 'bowl') {
    piece(g, disc(0.2, 14), BOWL, 0, -0.03, 0.04, 1, 0.75); // the blue dish
    piece(g, disc(0.15, 12), 0xe8d9a8, 0, 0.04, 0.05, 1, 0.45); // the supper heaped in it
    piece(g, disc(0.04, 6), 0x9a6b3c, 0.05, 0.07, 0.06); // a bit of sardine
  } else if (kind === 'toy') {
    piece(g, disc(0.2, 14), TOY, 0, -0.02, 0.04, 1.1, 0.8); // the mouse's body
    piece(g, disc(0.07, 8), 0xe9a3a3, -0.1, 0.12, 0.05); // ears
    piece(g, disc(0.07, 8), 0xe9a3a3, 0.06, 0.14, 0.05);
    piece(g, new THREE.PlaneGeometry(0.2, 0.025), 0xe9a3a3, -0.27, -0.12, 0.05); // the tail
    piece(g, disc(0.025, 6), 0x303030, 0.14, 0.0, 0.06); // an eye
  } else if (kind === 'cushion') {
    piece(g, new THREE.PlaneGeometry(0.4, 0.3), CUSHION, 0, 0, 0.04);
    piece(g, disc(0.05, 6), 0xf6d3dc, 0, 0, 0.05); // the button
    for (const [x, y] of [[-0.2, 0.15], [0.2, 0.15], [-0.2, -0.15], [0.2, -0.15]]) piece(g, disc(0.04, 6), 0xf6d3dc, x, y, 0.05); // the tassels
  }
}
function bubble(/** @type {string} */ kind) {
  const g = new THREE.Group();
  piece(g, disc(0.34, 16), 0x3d5f94, 0, 0, 0); // a dark rim, so the bubble reads against the sky and the floor
  piece(g, disc(0.29, 16), 0xffffff, 0, 0, 0.02);
  icon(g, kind);
  put(g, new THREE.SphereGeometry(0.07, 8, 6), glow(0xffffff), 0.05, -0.42, 0);
  put(g, new THREE.SphereGeometry(0.04, 8, 6), glow(0xffffff), 0.1, -0.56, 0);
  return g;
}

// The feast: a cloth on the floor and, per feast held, a string of lights from the east wall top to the west one.
function feastRoom(/** @type {number} */ held) {
  const g = new THREE.Group();
  put(g, new THREE.PlaneGeometry(2.4, 1.6), lambert(CLOTH), 0, 0.015, 2).rotation.x = -Math.PI / 2;
  const bulb = new THREE.SphereGeometry(0.13, 8, 6);
  const wire = new THREE.BoxGeometry(0.34, 0.02, 0.02);
  const wireMat = lambert(0x303030);
  const mats = BULBS.map(glow);
  for (let s = 0; s < Math.min(held, STRANDS.length); s++) {
    for (let i = 0; i <= 20; i++) {
      const u = i / 20;
      const x = -7.7 + 15.4 * u; const y = 3.05 - 0.45 * Math.sin(Math.PI * u);
      put(g, bulb, mats[(s + i) % mats.length], x, y, STRANDS[s]);
      if (i < 20) put(g, wire, wireMat, x + 0.37, y, STRANDS[s]);
    }
  }
  return g;
}

/**
 * @param {{ list: Array<{ name: string, yaw: number, group: THREE.Group }>, update: (dt: number, t: number, catPos?: { x: number, z: number }) => void, dispose: () => void }} denCats
 * @param {THREE.Scene} scene
 * @param {Partial<import('../types/save.js').State>} state
 * @param {boolean} [reducedMotion] the game's switch (the device's setting is read here too): the bubble does not bob
 */
export function attachDenWishes(denCats, scene, state, reducedMotion = false) {
  const bob = stillMotion(reducedMotion) ? 0 : 0.06;
  let root = /** @type {THREE.Group | null} */ (null);
  const bubbles = /** @type {Array<{ g: THREE.Group, y: number, phase: number }>} */ ([]);

  function refreshWishes(/** @type {Partial<import('../types/save.js').State>} */ st) {
    if (root) { scene.remove(root); dispose(root); root = null; }
    bubbles.length = 0;
    const w = st?.denWishes;
    if (!w) return;
    const walks = totalWalks(st.walks);
    root = new THREE.Group();
    for (const e of denCats.list) {
      const { x, z } = e.group.position;
      const fx = Math.sin(e.yaw); const fz = Math.cos(e.yaw); // where the cat looks
      const rx = fz; const rz = -fx; // its right
      const n = wishesGranted(w, e.name);
      const spots = [[0.62, 0.0], [0.4, 0.55], [-0.15, -0.7]]; // [forward, right] for the bowl, the toy, the cushion
      for (let k = 0; k < Math.min(n, WISH_KINDS.length); k++) {
        const item = BUILD[k]();
        item.position.set(x + fx * spots[k][0] + rx * spots[k][1], 0, z + fz * spots[k][0] + rz * spots[k][1]);
        item.rotation.y = e.yaw + k;
        root.add(item);
      }
      if (w.feasts.length) {
        const plate = new THREE.Group();
        put(plate, new THREE.CylinderGeometry(0.17, 0.17, 0.025, 10), lambert(PLATE), 0, 0.02, 0);
        put(plate, new THREE.SphereGeometry(0.07, 6, 5), lambert(0xd98a5a), 0, 0.07, 0);
        plate.position.set(x + fx * 0.9 + rx * -0.45, 0, z + fz * 0.9 + rz * -0.45);
        root.add(plate);
      }
      const kind = bubbleKind(w, e.name, walks);
      if (kind) {
        const b = bubble(kind);
        b.position.set(x, 2.05, z);
        root.add(b);
        bubbles.push({ g: b, y: 2.05, phase: x + z });
      }
    }
    if (w.feasts.length) root.add(feastRoom(w.feasts.length));
    scene.add(root);
  }

  const update = denCats.update.bind(denCats);
  const off = denCats.dispose.bind(denCats);
  denCats.update = (dt, t, catPos) => {
    update(dt, t, catPos);
    for (const b of bubbles) {
      b.g.position.y = b.y + bob * Math.sin(t * 2 + b.phase);
      b.g.rotation.y = Math.atan2((catPos?.x ?? 0) - b.g.position.x, (catPos?.z ?? 4) - b.g.position.z); // turned toward the player's cat
    }
  };
  denCats.dispose = () => { off(); if (root) { scene.remove(root); dispose(root); root = null; } bubbles.length = 0; };
  Object.assign(denCats, { refreshWishes });
  refreshWishes(state);
  return denCats;
}

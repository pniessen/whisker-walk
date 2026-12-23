/** @import { CatNode } from '../types/catmodel.js' */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { hasEntry } from './wearkind.js';
import { suitPiece, suitKit } from '../suithook.js';
import { FOUND_COLLARS } from './foundneck.js'; import { shopEntry } from '../shophook.js';
import { faceWarp } from './face.js';
import { mat, ball } from './catball.js';

// Cat Couture: palette for the twelve new per-slot accessory items (plus the
// four re-homed ones, which keep their original colors inline below).
export const NECKTIE_COLOR = 0x7a2436;    // maroon
export const BOWTIE_COLOR = 0x2c3e6b;     // navy
export const SCARF_COLOR = 0xd6602f;      // cozy rust knit, matches beanie
export const HOODIE_COLOR = 0x6a4c93;     // purple hoodie
export const CAPE_COLOR = 0xd8303c;       // superhero red
export const CAPE_ACCENT = 0xf2c14e;      // gold clasp
// The clasp is at the throat (owner, 2026-11-04; cape.js CAPE_TIE): where a
// collar's charm hangs, carried on the neck. A collar charm (wearkind.js
// isCharmed) or a neck-slot item already sits there: then the gold clasp is
// left off and the cape's front edges meet under that piece.
export const CAPE_DOTS = [[-0.5, 0.25], [0.3, 0.2], [0.75, 0.45], [-0.15, 0.45], [-0.8, 0.6], [0.45, 0.65], [0.1, 0.8], [-0.45, 0.85]];
export const SNEAKER_WHITE = 0xf2f2f2;
export const SNEAKER_ACCENT = 0xd8303c;
export const RAINBOOT_COLOR = 0x3a6ea5;
// Wave-2 catalog balance: every slot gets 4 choices
// `tag` is not in the shop: it is the built-in collar of a cat whose STYLE row
// sets `tagCollar` — a plain black band with a round silver name tag.
// The neck rings (collar, cozy scarf, the streamer scarf's band and stripe)
// lie square to the cat's resting neck, which leans ~19° forward of upright
// from the chest to the head (animator.js fitNeck): front low at the throat,
// back high at the nape. They were tilted the other way (front up 0.32-0.35),
// and from the side the ring's front ran forward under the jaw like a stick
// held in the mouth, with the bell or tag dangling 10 cm below it
// (accessories polish Task 4). Hagrid's rings are re-set round his own neck
// (ringTheNeck; the chicken's collar ring is zeroed), so he never reads this.
export const NECK_RING_TILT = 0.33;
// ...and set back (+z, head frame) so the ring's front lies on the throat
// rather than 8-10 cm out in the air ahead of it: the collar's ring and the
// scarf's and streamer scarf's bands. The scarf's tail and the streamers stay
// where they hung; the collar's charm (bell, heart, tag, sparkle star) hangs
// just under the ring's front, on the chest (COLLAR_CHARM, head frame less
// the collar's seat).
export const COLLAR_CHARM = [0, -0.095, -0.10];
export const NECK_RING_BACK = { collar: 0.065, scarf: 0.085, streamer: 0.1 };
export const COLLAR_COLORS = { glow: 0x7ef2c0, heart: 0xf27ab0, studded: 0x2c2c34, tag: 0x1c1c22, sparklecollar: 0x8a5cf0 }; // default red below
export const TAG_SILVER = 0xc8ccd4;
export const HEART_CHARM = 0xe0447a;
export const RAINCOAT_COLOR = 0xf2c94e;
export const SWEATER_BASE = 0x2c6e63;
export const SWEATER_STRIPE = 0xf2ead9;
export const SWEATER_STRIPE_Z = [-0.324, 0.093, 0.509]; // the old rings' centres, legacy unit z
// The Striped Sweater's knit, by a shell vertex's unit direction (coatShell).
export function sweaterStripes(/** @type {number} */ ux, /** @type {number} */ uy, /** @type {number} */ uz) {
  return SWEATER_STRIPE_Z.some((zi) => Math.abs(uz - zi) < 0.088) ? SWEATER_STRIPE : SWEATER_BASE;
}
export const BALLOON_COLOR = 0xf25c8a;
// Visit prizes (src/visits.js): bright and a little magical, so they read as
// earned rather than bought.
export const PRIZE_GOLD = 0xf5c518;
export const PRIZE_RIBBON = 0xe0405a;
export const PRIZE_LEAF = [0x3f9e4d, 0x6cc070, 0x2f7d3e];
export const PRIZE_CONFETTI = [0xf25c8a, 0xf2c14e, 0x4ec9d4, 0x8a6cf2, 0x7ad06a];
export const PRIZE_CAPE = 0x5b3fa8;       // confetti cape base: purple, nothing like the red superhero cape
export const PRIZE_STAR_LENS = 0xf25cb4;
export const PRIZE_WARPAINT = 0x2b5fb8;
export const PRIZE_CAKE = 0xf2a0c0;
export const PRIZE_FROSTING = 0xfff4e0;
export const PRIZE_FLAME = 0xffb02e;
export const PRIZE_BALLOONS = [0xf25c8a, 0x4ec9d4, 0xf2c14e];
export const PRIZE_STREAMERS = [0xe0405a, 0xf2c14e, 0x4ec9d4, 0x8a6cf2];
// The Fairground's prizes (src/fairprizes.js): a cracker's paper crown, a
// first-prize rosette, and a balloon tied on at the root of the tail.
export const FAIR_PAPER = [0xe2433a, 0xf7c93b, 0x2f6fc0, 0x4eb86a, 0xf08a2c, 0x9a5cc8];
export const FAIR_ROSETTE = 0x2f6fc0;
export const FAIR_ROSETTE_PALE = 0x6fa6e6;
export const FAIR_BALLOON = 0xf7c93b;
export const FAIR_BALLOON_BAND = 0xe2433a;
export const SOCK_COLORS = [0xf27ab0, 0x7ec9b8, 0xf2c14e, 0xf5f5f5]; // mismatched on purpose

// Collar ring + per-style extras, shared by cat and chicken (which wear the
// same collars at different sizes). `scale` shrinks the whole thing for the
// chicken; the ring/charm anchor points are passed in by the caller.
// A found collar (foundneck.js FOUND_COLLARS) takes its own ring colour and
// is dressed after the shop's styles; the whole group is tagged as found.
/** @param {string} style @param {number} ringR @param {number} tubeR @param {THREE.Vector3} charmPos */ export function buildCollar(style, ringR, tubeR, charmPos) {
  const found = hasEntry(FOUND_COLLARS, style) ? FOUND_COLLARS[/** @type {keyof typeof FOUND_COLLARS} */ (style)] : shopEntry('COLLARS', style);
  const group = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(ringR, tubeR, 6, 12), mat(/** @type {Record<string, number | undefined>} */ (COLLAR_COLORS)[style] ?? found?.ring ?? 0xd84040));
  ring.rotation.x = Math.PI / 2 - NECK_RING_TILT;
  ring.name = 'collarRing';
  group.add(ring);
  if (style === 'bell') {
    const bell = ball(tubeR * 1.35, 0xf2c14e, 1, 1, 1, 8, 6);
    bell.position.copy(charmPos);
    group.add(bell);
  } else if (style === 'heart') {
    const charm = ball(tubeR * 1.1, HEART_CHARM, 1, 0.85, 0.6, 8, 6);
    charm.position.copy(charmPos);
    group.add(charm);
    for (const side of [-1, 1]) {
      const lobe = ball(tubeR * 0.6, HEART_CHARM, 1, 1, 0.6, 6, 5);
      lobe.position.set(charmPos.x + side * tubeR * 0.55, charmPos.y + tubeR * 0.7, charmPos.z);
      group.add(lobe);
    }
  } else if (style === 'tag') {
    // A flat disc hanging at the throat, faced forward (-z) so it reads as a
    // coin rather than a bead.
    const tag = new THREE.Mesh(new THREE.CylinderGeometry(tubeR * 1.1, tubeR * 1.1, tubeR * 0.3, 10), mat(TAG_SILVER));
    tag.rotation.x = Math.PI / 2;
    tag.position.copy(charmPos);
    group.add(tag);
  } else if (style === 'studded') {
    // studs live in the ring's local XY plane so they follow its tilt
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const stud = ball(tubeR * 0.55, 0xf2c14e, 1, 1, 1, 5, 4);
      stud.position.set(Math.cos(a) * ringR, Math.sin(a) * ringR, tubeR * 0.7);
      ring.add(stud);
    }
  } else if (style === 'sparklecollar') {
    // small bright beads all round the ring, in its local plane so they follow its tilt
    const beadColors = [0xffffff, PRIZE_GOLD, 0x7ef2e8, 0xf27ab0];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const bead = ball(tubeR * 0.9, beadColors[i % beadColors.length], 1, 1, 1, 6, 5);
      bead.position.set(Math.cos(a) * ringR, Math.sin(a) * ringR, tubeR * 0.9);
      ring.add(bead);
    }
    // a big gold sparkle charm at the throat to catch the eye
    const charm = new THREE.Mesh(starGeometry(tubeR * 2.2, tubeR * 1.0, tubeR * 0.6), mat(PRIZE_GOLD));
    charm.position.copy(charmPos);
    group.add(charm);
  }
  if (found) {
    found.dress(group, ring, { ringR, tubeR, charmPos });
    tagFound([group], style);
  }
  return group;
}

// The birthday kitten's ribbon bow, head-local: two loops and a knot, tipped
// forward on the skull beside the right ear, one vertex-coloured mesh.
export const KIT_BOW = 0xe0405a, KIT_BOW_DARK = 0xb02c44;
export function kitBow() {
  const paint = (/** @type {THREE.BufferGeometry} */ geo, /** @type {THREE.ColorRepresentation} */ hex) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute('uv');
    const c = new THREE.Color(hex), arr = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < arr.length; i += 3) c.toArray(arr, i);
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    return g;
  };
  const parts = [];
  for (const side of [-1, 1]) {
    parts.push(paint(new THREE.ConeGeometry(0.03, 0.05, 6, 1).scale(1, 1, 0.45).rotateZ(side * Math.PI / 2).translate(side * 0.026, 0, 0), KIT_BOW));
    parts.push(paint(new THREE.BoxGeometry(0.014, 0.034, 0.006).rotateZ(side * 0.35).translate(side * 0.012, -0.022, 0.002), KIT_BOW_DARK));
  }
  parts.push(paint(new THREE.SphereGeometry(0.013, 6, 4), KIT_BOW_DARK));
  const bow = new THREE.Mesh(mergeGeometries(parts), litMaterial(0xffffff, { vertexColors: true }));
  bow.name = 'kitBow';
  bow.scale.setScalar(1.4);
  bow.position.set(-0.1, 0.17, -0.06);
  bow.rotation.set(-0.5, 0.35, 0.35);
  return bow;
}

// Marks every mesh in `objs` (and under them) as found outfit `id`'s, so its
// ground look can be made from the pieces the cat wears (src/foundwear/
// display.js wornPieces). The hooks below call it on what they added.
/** @param {THREE.Object3D[]} objs @param {string | null | undefined} id */ export function tagFound(objs, id) {
  for (const obj of objs) obj.traverse((/** @type {CatNode} */ o) => { if (o.isMesh) o.userData.foundWear = id; });
}

// A suit piece (src/suithook.js; the kit is a lazy file a suit place registers):
// runs `make(kit, look)` when `id` names `piece` and the kit is loaded, else
// draws nothing.
/** @param {string | null | undefined} id @param {string} piece @param {(kit: NonNullable<ReturnType<typeof suitKit>>, look: string) => void} make */ export function addSuit(id, piece, make) {
  const s = suitPiece(id), kit = suitKit();
  if (s && s.piece === piece && kit) make(kit, s.look);
}

// A flat five-point star, extruded a hair so it has a face to catch light.
export function starGeometry(/** @type {number} */ outer, /** @type {number} */ inner, /** @type {number} */ depth) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = Math.PI / 2 + (i / 10) * Math.PI * 2;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

// Visit-prize head, face and neck items, shared by the cat and Hagrid. Each
// takes the same anchors the shop items of that slot use, so the prize sits
// where its neighbours do: `k` scales size, the rest are the slot's anchors.
// `ringY` is where the two rings (Party Crown, Leaf Crown) sit; it defaults to
// `y`. Hagrid needs his lower: his hats rest on top of the comb at `y`, but a
// ring that wide hung there floats round the comb, clear of his small skull.
/** @param {THREE.Object3D} head @param {string | null | undefined} id */ export function addPrizeHead(head, id, /** @type {{ k: number, y: number, rx: number, rz: number, ringY?: number }} */ { k, y, rx, rz, ringY = y }) {
  if (id === 'partycrown') {
    y = ringY;
    // a gold band with five tall points (the Flower Crown is soft petals)
    const band = new THREE.Mesh(new THREE.TorusGeometry(rx * 0.95, 0.011 * k, 5, 12), mat(PRIZE_GOLD));
    band.rotation.x = Math.PI / 2;
    band.scale.set(1, rz / rx, 1);
    band.position.set(0, y - 0.005, 0);
    head.add(band);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const point = new THREE.Mesh(new THREE.ConeGeometry(0.03 * k, 0.1 * k, 4), mat(PRIZE_GOLD));
      point.position.set(Math.cos(a) * rx * 0.95, y + 0.045 * k, Math.sin(a) * rz * 0.95);
      head.add(point);
      const jewel = ball(0.014 * k, i % 2 ? 0x4ec9d4 : PRIZE_RIBBON, 1, 1, 1, 5, 4);
      jewel.position.set(Math.cos(a) * rx * 0.95, y + 0.1 * k, Math.sin(a) * rz * 0.95);
      head.add(jewel);
    }
  } else if (id === 'papercrown') {
    // the Fairground's paper crown: a thin band and six flat paper points, each its own colour
    y = ringY;
    const band = new THREE.Mesh(new THREE.TorusGeometry(rx * 0.95, 0.008 * k, 4, 12), mat(FAIR_PAPER[1]));
    band.rotation.x = Math.PI / 2;
    band.scale.set(1, rz / rx, 1);
    band.position.set(0, y - 0.005, 0);
    head.add(band);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const point = new THREE.Mesh(new THREE.ConeGeometry(0.034 * k, 0.085 * k, 3), mat(FAIR_PAPER[i % FAIR_PAPER.length]));
      point.position.set(Math.cos(a) * rx * 0.95, y + 0.038 * k, Math.sin(a) * rz * 0.95);
      point.scale.z = 0.35;
      point.rotation.y = -a + Math.PI / 2;
      head.add(point);
    }
  } else if (id === 'leafcrown') {
    // a ring of green leaves, each tipped outward
    y = ringY;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const leaf = ball(0.032 * k, PRIZE_LEAF[i % PRIZE_LEAF.length], 0.55, 0.3, 1.5, 5, 4);
      leaf.position.set(Math.cos(a) * rx, y, Math.sin(a) * rz);
      leaf.rotation.y = -a + Math.PI / 2;
      leaf.rotation.x = -0.5;
      head.add(leaf);
    }
    const twig = new THREE.Mesh(new THREE.TorusGeometry(rx, 0.006 * k, 4, 12), mat(0x6b4a2a));
    twig.rotation.x = Math.PI / 2;
    twig.scale.set(1, rz / rx, 1);
    twig.position.set(0, y - 0.01, 0);
    head.add(twig);
  } else if (id === 'candlehat') {
    // a tiny pink cake with frosting, one candle and a flame. Scaled to 0.65 and
    // sunk into the fur so the flame tops out near the Party Crown's points and
    // the head close-up frames the whole thing.
    const c = k * 0.65;
    y -= 0.045;
    const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * c, 0.085 * c, 0.06 * c, 10), mat(PRIZE_CAKE));
    cake.position.set(0, y + 0.03 * c, 0);
    head.add(cake);
    const frosting = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * c, 0.08 * c, 0.018 * c, 10), mat(PRIZE_FROSTING));
    frosting.position.set(0, y + 0.067 * c, 0);
    head.add(frosting);
    const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.01 * c, 0.01 * c, 0.07 * c, 6), mat(0x4ec9d4));
    candle.position.set(0, y + 0.11 * c, 0);
    head.add(candle);
    const flame = ball(0.014 * c, PRIZE_FLAME, 0.8, 1.5, 0.8, 5, 4);
    flame.position.set(0, y + 0.16 * c, 0);
    head.add(flame);
  }
}

/** @param {THREE.Object3D} head @param {string | null | undefined} id */ export function addPrizeFace(head, id, /** @type {{ k: number, x: number, y: number, z: number, starZ: number, skull: readonly number[] }} */ { k, x, y, z, starZ, skull }) {
  if (id === 'starshades') {
    // big star lenses (the Sunglasses are round and dark): a pink star on a
    // slightly larger gold star, yawed to follow the cheek, plus a gold bridge
    for (const side of [-1, 1]) {
      const lens = new THREE.Group();
      const back = new THREE.Mesh(starGeometry(0.082 * k, 0.04 * k, 0.012 * k), mat(PRIZE_GOLD));
      back.position.z = 0.007 * k;
      const front = new THREE.Mesh(starGeometry(0.066 * k, 0.03 * k, 0.014 * k), mat(PRIZE_STAR_LENS));
      lens.add(back, front);
      lens.position.set(side * x, y, starZ);
      lens.rotation.y = -side * 0.4;
      head.add(lens);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(x * 0.5, 0.01 * k, 0.01 * k), mat(PRIZE_GOLD));
    bridge.position.set(0, y, starZ + 0.004);
    head.add(bridge);
  } else if (id === 'warpaint') {
    // three blue stripes on each cheek, each placed ON the skull ellipsoid and
    // turned to lie along its tangent there, slanting down toward the chin
    const [ax, ay, az] = skull;
    const cx = x * 1.5;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const sy = y - (0.03 + i * 0.032) * k;
        const ux = cx / ax, uy = sy / ay;
        const sz = -az * Math.sqrt(Math.max(0.05, 1 - ux * ux - uy * uy));
        const yaw = Math.atan2(cx / (ax * ax), -sz / (az * az));
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.08 * k, 0.012 * k, 0.012 * k), mat(PRIZE_WARPAINT));
        stripe.position.set(side * cx, sy, sz - 0.003 * k);
        if (k === 1) faceWarp(stripe.position); // the cat's shaped cheek (B5; Hagrid's k is 0.75)
        stripe.rotation.y = -side * yaw;
        stripe.rotation.z = -side * 0.3;
        head.add(stripe);
      }
    }
  }
}

/** @param {THREE.Object3D} head @param {string | null | undefined} id */ export function addPrizeNeck(head, id, /** @type {{ k: number, y: number, z: number, ringR: number, ringBack?: number }} */ { k, y, z, ringR, ringBack = 0 }) {
  if (id === 'prizerosette') {
    // The Fairground's prize rosette (src/fairprizes.js): pinned at the throat
    // just under where a bow tie's knot sits. A blue disc with a gold button,
    // and two ribbon tails hanging down the chest. No ring round the neck.
    const disc = ball(0.058 * k, FAIR_ROSETTE, 1, 1, 0.3, 10, 6);
    disc.position.set(0, y - 0.075 * k, z - 0.058 * k);
    head.add(disc);
    const button = ball(0.026 * k, PRIZE_GOLD, 1, 1, 0.5, 6, 5);
    button.position.set(0, y - 0.075 * k, z - 0.074 * k);
    head.add(button);
    for (const side of [-1, 1]) {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.034 * k, 0.11 * k, 0.012 * k), mat(side < 0 ? FAIR_ROSETTE : FAIR_ROSETTE_PALE));
      tail.position.set(side * 0.024 * k, y - 0.155 * k, z - 0.058 * k);
      tail.rotation.set(-0.3, 0, side * 0.22);
      head.add(tail);
    }
  }
  if (id === 'streamerscarf') {
    // a fat red wrap with a gold stripe, and four fanned streamers hanging at the front
    const band = new THREE.Mesh(new THREE.TorusGeometry(ringR, 0.05 * k, 6, 12), mat(PRIZE_STREAMERS[0]));
    band.rotation.x = Math.PI / 2 - NECK_RING_TILT;
    band.position.set(0, y, z + ringBack);
    head.add(band);
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(ringR + 0.02 * k, 0.018 * k, 5, 12), mat(PRIZE_STREAMERS[1]));
    stripe.rotation.x = Math.PI / 2 - NECK_RING_TILT;
    stripe.position.set(0, y + 0.02 * k, z + ringBack);
    head.add(stripe);
    for (let i = 0; i < 4; i++) {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.055 * k, 0.22 * k, 0.014 * k), mat(PRIZE_STREAMERS[i]));
      tail.position.set((-0.075 + i * 0.05) * k, y - 0.17 * k, z - 0.07 * k - i * 0.004);
      tail.rotation.z = (i - 1.5) * 0.2;
      head.add(tail);
    }
  }
}


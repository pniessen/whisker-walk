import * as THREE from 'three';
import { litMaterial, surfaceProps } from '../render/materials.js';
import { mulberry32, seedFromCode } from '../rng.js';
import { plankTris, strandTone } from './gorgebridgegrain.js';
import { BRIDGE, BRIDGE_NODES, PLANKS, bridgeY } from './gorgehighlands.js';

// =============================================================================
// The Gorge's rope hanging bridge, drawn (its shape and the ground she walks are
// gorgehighlands.js). One merged, vertex-coloured mesh (one draw): the planks,
// their tops on the walked line, a rope under each side of them, two rope
// handrails with upright ties, a post each side on both cliffs and a stay from
// each post back to the rock. Under 1,000 triangles (the Gorge's budget is full).
//
// THE SWAY. While her cat walks the bridge it swings a little to the side and
// rolls about its middle line, most in mid-span and not at all at the posts, and
// settles when she stops. Only the drawing moves, and a plank under her paws
// rises and falls by under a centimetre. Under reduced motion it never moves.
// =============================================================================

export const SWAY = Object.freeze({ side: 0.04, roll: 0.022, rate: 2.6, rise: 4, settle: 1.2 });
export const HAND = Object.freeze({ height: 0.8, z: 0.9, ties: 13, postZ: 0.95, postBack: 0.2, postHeight: 1.2 });
const ROPE_Z = 0.72; // the two ropes the planks lie on
const PLANK_T = 0.07;

const WOOD_A = new THREE.Color(0xb08655);
const WOOD_B = new THREE.Color(0x82603c);
const ROPE = new THREE.Color(0xd2b784);
const KNOT = new THREE.Color(0xa08c62);
const POST = new THREE.Color(0x5f4429);

// Palette for worn planks: aged browns, greys, and two replacement planks
const PLANK_PALETTE = [
  0x9a7a4e, 0x8f7245, 0x85663c, 0x7a5e34, 0x8b6f47, 0x96845c, 0x7a6a52,
  0x6f5c48, 0x9b7d55, 0x87714a, 0x726050, 0x8c7a63, 0x9d8c72, 0x78684f,
  0x6b5a45, 0xa0896b, 0x85744c, 0x7d6d55, 0x91805f, 0x837057, // worn browns
  0x6e6e6e, 0x757575, 0x636363, 0x5a5a5a, 0x747474, 0x6a6a6a, 0x696969, // greys
  0xb5a897, 0xc4b9a0, // pale replacement planks
];

/** @param {number} idx plank index */
function plankColor(idx) {
  const color = new THREE.Color(PLANK_PALETTE[idx % PLANK_PALETTE.length]);
  return color;
}

/** Darken rope toward posts and where stays meet rock @param {number} x */
function ropeAtX(x) {
  const u = (x - BRIDGE.x0) / (BRIDGE.x1 - BRIDGE.x0);
  if (u < 0.15 || u > 0.85) return 0.65; // dark near posts
  if (Math.abs(u - 0.5) < 0.08) return 0.75; // slightly dark at mid-span
  return 1.0; // normal
}

/** Wet tone overlay for mid-span planks @param {number} u normalized position */
function wetTone(u) {
  if (Math.abs(u - 0.5) < 0.12) return 0.08; // slight brown tone at mid
  return 0;
}

/** @typedef {number[]} P3 */

function builder() {
  let length = 0; // ropes laid so far, for the strands' twist
  const pos = /** @type {number[]} */ ([]);
  const col = /** @type {number[]} */ ([]);
  /** @param {THREE.Color} c @param {P3[]} pts three corners per triangle */
  const tris = (c, ...pts) => {
    for (const p of pts) { pos.push(p[0], p[1], p[2]); col.push(c.r, c.g, c.b); }
  };
  // Eight corners, top then bottom, each ring (west north, east north, east south, west south).
  /** @param {THREE.Color} c @param {P3[]} top @param {P3[]} bot */
  const box = (c, [t0, t1, t2, t3], [b0, b1, b2, b3]) => tris(c,
    t0, t3, t2, t0, t2, t1, b0, b1, b2, b0, b2, b3,
    t0, t1, b1, t0, b1, b0, t2, t3, b3, t2, b3, b2,
    t1, t2, b2, t1, b2, b1, t3, t0, b0, t3, b0, b3);
  // A three-sided rope from p to q: six triangles, no ends (they are buried in a post, a plank or the next length).
  /** @param {THREE.Color} c @param {P3} p @param {P3} q @param {number} r */
  const rope = (c, p, q, r) => {
    const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize();
    const u = new THREE.Vector3().crossVectors(d, Math.abs(d.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize();
    const v = new THREE.Vector3().crossVectors(d, u);
    /** @param {P3} at @param {number} k */
    const ring = (at, k) => {
      const a = (k / 3) * Math.PI * 2;
      const cs = Math.cos(a) * r, sn = Math.sin(a) * r;
      return [at[0] + u.x * cs + v.x * sn, at[1] + u.y * cs + v.y * sn, at[2] + u.z * cs + v.z * sn];
    };
    const tone = new THREE.Color();
    length++;
    for (let k = 0; k < 3; k++) tris(strandTone(tone, c, k, length), ring(p, k), ring(q, k), ring(p, k + 1), ring(p, k + 1), ring(q, k), ring(q, k + 1));
  };
  return { pos, col, tris, box, rope };
}

export function bridgeGeometry() {
  const { pos, col, tris, box, rope } = builder();
  const Z = BRIDGE.z;
  const wood = new THREE.Color();
  for (let idx = 0; idx < PLANKS.length; idx++) {
    const { x, len } = PLANKS[idx];
    const w = x - len / 2, e = x + len / 2, half = 0.76;
    const yw = bridgeY(w), ye = bridgeY(e);
    const u = (x - BRIDGE.x0) / (BRIDGE.x1 - BRIDGE.x0);
    const pColor = plankColor(idx);
    const wet = wetTone(u);
    pColor.r += wet;
    pColor.g += wet * 0.5;
    pColor.b -= wet * 0.3;
    pColor.r = Math.min(pColor.r, 1);
    pColor.g = Math.min(pColor.g, 1);
    pColor.b = Math.max(pColor.b, 0);
    plankTris(tris, pColor, idx, w, e, yw, ye, Z - half, Z + half, PLANK_T);
  }
  const ends = [
    { x: BRIDGE.x0 - HAND.postBack, y: BRIDGE.yWest, back: -1 },
    { x: BRIDGE.x1 + HAND.postBack, y: BRIDGE.yEast, back: 1 },
  ];
  for (const side of [-1, 1]) {
    const under = BRIDGE_NODES.map((n) => [n.x, n.y - 0.09, Z + side * ROPE_Z]);
    const hand = BRIDGE_NODES.map((n) => [n.x, n.y + HAND.height, Z + side * HAND.z]);
    const zp = Z + side * HAND.postZ;
    const [west, east] = ends.map((p) => [p.x, p.y + HAND.postHeight - 0.15, zp]);
    // Under-deck ropes: darken toward posts
    const underRope = new THREE.Color();
    for (let i = 1; i < under.length; i++) {
      underRope.copy(ROPE).multiplyScalar(ropeAtX(under[i - 1][0]));
      rope(underRope, under[i - 1], under[i], 0.05);
    }
    // Handrails: darken toward posts
    const rail = [west, ...hand, east];
    const railRope = new THREE.Color();
    for (let i = 1; i < rail.length; i++) {
      railRope.copy(ROPE).multiplyScalar(ropeAtX((rail[i - 1][0] + rail[i][0]) / 2));
      rope(railRope, rail[i - 1], rail[i], 0.045);
    }
    // Ties
    for (let k = 1; k <= HAND.ties; k++) {
      const x = BRIDGE.x0 + ((BRIDGE.x1 - BRIDGE.x0) * k) / (HAND.ties + 1);
      rope(ROPE, [x, bridgeY(x) - 0.09, Z + side * ROPE_Z], [x, bridgeY(x) + HAND.height, Z + side * HAND.z], 0.025);
      rope(KNOT, [x, bridgeY(x) + HAND.height - 0.05, Z + side * HAND.z], [x, bridgeY(x) + HAND.height + 0.02, Z + side * HAND.z], 0.05); // the lashing where a tie meets the handrail
    }
    for (const p of ends) {
      /** @param {number} y */
      const ring = (y) => [[p.x - 0.09, y, zp - 0.09], [p.x + 0.09, y, zp - 0.09], [p.x + 0.09, y, zp + 0.09], [p.x - 0.09, y, zp + 0.09]];
      box(POST, ring(p.y + HAND.postHeight), ring(p.y - 0.4));
      // Stay rope from post to rock: very dark
      const stayRope = new THREE.Color(ROPE).multiplyScalar(0.5);
      rope(stayRope, [p.x, p.y + HAND.postHeight - 0.1, zp], [p.x + p.back, p.y, zp], 0.035);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

export function bridgeMesh() {
  const mesh = new THREE.Mesh(bridgeGeometry(), litMaterial(0xffffff, { vertexColors: true, ...surfaceProps('bark') }));
  mesh.name = 'gorgeBridge';
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// wrap(life, ctx) adds the sway to the walk's area life (nothing at all under reduced motion). update() allocates nothing.
export function swayBridge(/** @type {THREE.Mesh} */ mesh) {
  const attr = /** @type {THREE.BufferAttribute} */ (mesh.geometry.attributes.position);
  const at = /** @type {Float32Array} */ (attr.array);
  const rest = Float32Array.from(at);
  const weight = new Float32Array(attr.count);
  for (let i = 0; i < attr.count; i++) {
    const u = (rest[i * 3] - BRIDGE.x0) / (BRIDGE.x1 - BRIDGE.x0);
    weight[i] = u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0;
  }
  let amount = 0, lastX = 0, lastZ = 0;
  /** @param {number} s the swing now, -1..1 times the amount */
  const pose = (s) => {
    for (let i = 0; i < weight.length; i++) {
      const k = i * 3, w = weight[i] * s;
      at[k + 1] = rest[k + 1] - SWAY.roll * w * (rest[k + 2] - BRIDGE.z);
      at[k + 2] = rest[k + 2] + SWAY.side * w;
    }
    attr.needsUpdate = true;
  };
  /** @param {number} dt @param {number} t @param {{ x: number, y: number, z: number } | null | undefined} cat */
  const update = (dt, t, cat) => {
    if (!cat || !(dt > 0)) return;
    const walking = cat.x > BRIDGE.x0 && cat.x < BRIDGE.x1 && Math.abs(cat.z - BRIDGE.z) < 0.9 &&
      Math.abs(cat.y - bridgeY(cat.x)) < 1 && Math.hypot(cat.x - lastX, cat.z - lastZ) > 0.2 * dt;
    lastX = cat.x;
    lastZ = cat.z;
    if (!walking && amount === 0) return;
    amount += ((walking ? 1 : 0) - amount) * Math.min(1, dt * (walking ? SWAY.rise : SWAY.settle));
    if (!walking && amount < 0.01) amount = 0;
    pose(amount * Math.sin(t * SWAY.rate));
  };
  return {
    update,
    /** @template {{ update: Function }} L @param {L} life @param {{ reducedMotion?: boolean }} ctx @returns {L} */
    wrap(life, ctx = {}) {
      if (ctx.reducedMotion) return life;
      const inner = life.update;
      life.update = (/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, y: number, z: number }} */ cat, /** @type {unknown[]} */ ...more) => {
        update(dt, t, cat);
        return inner.call(life, dt, t, cat, ...more);
      };
      return life;
    },
  };
}

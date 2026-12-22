// SUNSET SAVANNA beauty pass "first view": what a child sees in the first ten seconds, from the arrival track to the first bend. The ground beside the track was bare, with lone orange spikes
// (two-sided cones) standing about, and the fallen log at the arrival was a plain six-sided pipe with flat ends. Here the verge of the first stretch of track grows real grass: clumps of many
// bent, tapering blades (dry olive at the foot, straw gold above, a pale tip, and one or two rusty seed blades in some, as red oat grass carries on the East African plains), and every fallen
// log is a weathered trunk with a sun-bleached top, a dark underside, cut ends of pale heartwood and two snapped branch stubs, sunk into the ground.
// Pure and seeded (a mulberry32 stream and hash01 of the place), no clock, no platform random number, nothing moves (so reduced motion is the same still frame), no collider, no light.
// The pieces go into the kit's own buckets ('tuft' and 'decor'), so no new draw call. Tiers: HIGH all of it, LOW half the clumps and plainer logs (about half the triangles added),
// LITE none (main's tufts and logs stay). Loaded with the lazy stage (savannastageb.js).
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import { hash01 } from './hashmath.js';
import { paint, place } from './hollowkit.js';
import * as P from './savannaplan.js';
import { SAVANNA_DECOR, SAVANNA_DECOR_PALETTE as C } from './savannadecor2plan.js';
import { decorColliders } from './savannadecor.js';

/** @typedef {import('./savannakit.js').Kit} Kit */
/** @typedef {import('./savannakit.js').Mats} Mats */
/** @typedef {{ x: number, z: number, h: number, n: number, face: number }} Clump */

const SPUR = P.TRAIL_PATHS[1].segs; // the arrival track: two pieces, from the west edge to the loop
/** The first stretch of the walk: the spur, then the loop's first few pieces. */
const FIRST_LEG = /** @type {readonly (readonly number[])[]} */ ([...SPUR, ...P.TRAIL_PATHS[0].segs.slice(0, 5)]);
const CLUMPS = 82; // clumps at the full tier

const segDist = (/** @type {number} */ x, /** @type {number} */ z, /** @type {readonly number[]} */ s) => {
  const [ax, az, bx, bz] = s;
  const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
  return Math.hypot(x - (ax + (bx - ax) * t), z - (az + (bz - az) * t));
};

/** The clumps of grass: seeded along the first stretch of the track, 2.4 to 11 m to either side, clear of the track, every collider, every decoration item and each other. */
function scatterClumps() {
  const rnd = mulberry32(0x7f1a57);
  const solids = [...P.savannaColliders(), ...decorColliders()];
  /** @type {Clump[]} */ const out = [];
  const lens = FIRST_LEG.map((s) => Math.hypot(s[2] - s[0], s[3] - s[1]));
  const total = lens.reduce((a, b) => a + b, 0);
  for (let tries = 0; out.length < CLUMPS && tries < 6000; tries++) {
    let u = rnd() * total, k = 0;
    while (k < lens.length - 1 && u > lens[k]) u -= lens[k++];
    const s = FIRST_LEG[k], f = u / lens[k];
    const nx = -(s[3] - s[1]) / lens[k], nz = (s[2] - s[0]) / lens[k], side = rnd() < 0.5 ? -1 : 1;
    const off = 2.4 + rnd() * rnd() * 8.6; // more of them near the track, fewer far off
    const x = Math.round((s[0] + (s[2] - s[0]) * f + nx * off * side) * 100) / 100, z = Math.round((s[1] + (s[3] - s[1]) * f + nz * off * side) * 100) / 100;
    const h = 0.6 + rnd() * 0.4, n = 7 + Math.floor(rnd() * 2), face = Math.atan2(-side * nz, -side * nx); // (every blade faces the track, where the child is, so each is seen from its front)
    if (x < P.SAVANNA_BOUNDS.minX + 3 || x > P.SAVANNA_BOUNDS.maxX - 3 || z < P.SAVANNA_BOUNDS.minZ + 3 || z > P.SAVANNA_BOUNDS.maxZ - 3) continue;
    if (P.trailDistance(x, z) < 2.4 || Math.hypot(x - P.HOLE.cx, z - P.HOLE.cz) < P.HOLE.mudR) continue;
    if (solids.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.7) || SAVANNA_DECOR.some((d) => Math.hypot(x - d.x, z - d.z) < 1.1)) continue;
    if (out.some((c) => Math.hypot(x - c.x, z - c.z) < 1.8)) continue;
    out.push(Object.freeze({ x, z, h, n, face }));
  }
  return Object.freeze(out);
}
export const FIRST_CLUMPS = scatterClumps();
/** The clumps a tier draws: all, every other one on LOW, none on LITE. */
export const clumpsFor = (/** @type {string} */ tier) => (tier === 'lite' ? [] : tier === 'low' ? FIRST_CLUMPS.filter((_, i) => i % 2 === 0) : FIRST_CLUMPS);

/** True for an old spike tuft in the first stretch's verge (within 11 m of its track): the clumps replace the lone orange spikes there (LITE never asks, and keeps them). */
export function skipTuft(/** @type {number} */ x, /** @type {number} */ z, tier = 'high') {
  return tier !== 'lite' && FIRST_LEG.some((s) => segDist(x, z, s) < 11);
}

const _a = new THREE.Color(), _b = new THREE.Color(), _o = new THREE.Color();
/** One bent, tapering blade standing at (cx, cz), facing out along `a`, `h` tall, with a colour at the foot, the middle and the tip. Two triangles of body and one of tip. */
function blade(/** @type {number[]} */ pos, /** @type {number[]} */ col, /** @type {number} */ cx, /** @type {number} */ cz, /** @type {number} */ a, /** @type {number} */ h, /** @type {number} */ w, /** @type {number} */ lean, /** @type {number[][]} */ tones) {
  const fx = Math.cos(a), fz = Math.sin(a), wx = -fz, wz = fx;
  /** @type {(u: number, y: number, f: number) => number[]} */
  const v = (u, y, f) => [cx + wx * u + fx * f, y, cz + wz * u + fz * f];
  const L = v(-w, 0, 0), R = v(w, 0, 0), ML = v(-w * 0.62, h * 0.5, lean * h * 0.3), MR = v(w * 0.62, h * 0.5, lean * h * 0.3), T = v(0, h, lean * h * 1.05);
  /** @type {[number[], number[], number[], number[]][]} */
  const tris = [[L, R, MR, tones[0]], [L, MR, ML, tones[0]], [ML, MR, T, tones[1]]];
  const cols = [[tones[0], tones[0], tones[1]], [tones[0], tones[1], tones[1]], [tones[1], tones[1], tones[2]]];
  tris.forEach(([p, q, r], i) => {
    const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
    const out = (uy * vz - uz * vy) * fx + (uz * vx - ux * vz) * 0.35 + (ux * vy - uy * vx) * fz; // faces outward (and up), away from the clump's middle
    const [A, B, D] = out >= 0 ? [p, q, r] : [p, r, q];
    const [ca, cb, cc] = out >= 0 ? cols[i] : [cols[i][0], cols[i][2], cols[i][1]];
    pos.push(...A, ...B, ...D);
    col.push(...ca, ...cb, ...cc);
  });
}

/** One clump as a geometry: `n` blades in a ring about its middle, leaning out, the tallest in the middle; one or two rusty seed blades in about a third of them. */
function clumpGeometry(/** @type {Clump} */ c) {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  const hue = hash01(c.x, c.z, 91) * 2 - 1;
  _a.setHex(0xb09c4c).offsetHSL(hue * 0.012, 0, hue * 0.03);
  _b.setHex(0xe4c868).offsetHSL(hue * 0.012, 0, hue * 0.04);
  _o.setHex(0xf6e8a8).offsetHSL(hue * 0.01, 0, hue * 0.03);
  const dry = [[_a.r, _a.g, _a.b], [_b.r, _b.g, _b.b], [_o.r, _o.g, _o.b]];
  const rusty = [[_a.r, _a.g, _a.b], [0xb8 / 255, 0x8a / 255, 0x46 / 255], [0xb0 / 255, 0x62 / 255, 0x38 / 255]];
  const seeds = hash01(c.x, c.z, 92) < 0.35 ? 2 : 0;
  for (let i = 0; i < c.n; i++) {
    const a = c.face + ((i + 0.5) / c.n - 0.5) * 2.6 + (hash01(c.x, c.z, 100 + i) - 0.5) * 0.5, ring = (i / c.n) * Math.PI * 2;
    const mid = i === 0 || i === 1, r = mid ? 0.04 : 0.1 + hash01(c.x, c.z, 110 + i) * 0.1;
    const h = Math.min(1.0, c.h * (mid ? 1.12 : 0.62 + hash01(c.x, c.z, 120 + i) * 0.4));
    const lean = mid ? 0.18 : 0.3 + hash01(c.x, c.z, 130 + i) * 0.3;
    blade(pos, col, c.x + Math.cos(ring) * r, c.z + Math.sin(ring) * r, a, h, 0.032 + hash01(c.x, c.z, 140 + i) * 0.016, lean, i < seeds ? rusty : dry);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  const n = g.attributes.normal; // grass takes its light from the sky as much as from the sun: lean every normal toward up, so both sides of the track read the same gold
  for (let i = 0; i < n.count; i++) {
    const nx = n.getX(i) * 0.4, ny = n.getY(i) * 0.4 + 1, nz = n.getZ(i) * 0.4, l = Math.hypot(nx, ny, nz);
    n.setXYZ(i, nx / l, ny / l, nz / l);
  }
  return g;
}

/** A fallen log of `s` (size) lying along `yaw`: a weathered trunk (8 round sides in 3 pieces, wobbled; bleached on top, dark underneath), cut ends of pale heartwood, two branch stubs. LOW: 6 sides, 1 piece, no stubs. */
function logParts(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s, /** @type {number} */ yaw, /** @type {boolean} */ low) {
  const sides = low ? 6 : 8, L = 1.7 * s, rb = 0.16 * s, rt = 0.12 * s;
  const g = new THREE.CylinderGeometry(rt, rb, L, sides, low ? 1 : 3);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { // the wobble belongs to the place on the trunk, so a seam and a cap corner move together
    const k = 0.9 + 0.2 * hash01(Math.round(p.getX(i) * 50) + Math.round(p.getZ(i) * 50) * 7, Math.round(p.getY(i) * 20), 140 + Math.round(x * 3 + z));
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  const cyl = place(g, x, rb * 0.72, z, { roll: Math.PI / 2, yaw });
  const trunk = paint(cyl, C.dryBark, 0);
  trunk.computeVertexNormals();
  const n = trunk.attributes.normal, q = trunk.attributes.position, col = trunk.attributes.color;
  const top = new THREE.Color(0x9a8a74), under = new THREE.Color(0x4a3a2c), heart = new THREE.Color(0xc0a07a), ring = new THREE.Color(0x7d6248), tmp = new THREE.Color();
  const ax = Math.cos(yaw), az = -Math.sin(yaw); // the trunk's axis on the ground (roll puts it along x, then the yaw turns it)
  for (let i = 0; i < q.count; i++) {
    const along = Math.abs(n.getX(i) * ax + n.getZ(i) * az);
    if (along > 0.85) { // a cut end: pale at the middle of the end, a darker ring at its rim
      const d = Math.hypot(q.getX(i) - (x + ax * Math.sign(n.getX(i) * ax + n.getZ(i) * az) * L / 2), q.getZ(i) - (z + az * Math.sign(n.getX(i) * ax + n.getZ(i) * az) * L / 2));
      tmp.copy(heart).lerp(ring, Math.min(1, d / (rb * 0.9)));
    } else tmp.copy(under).lerp(top, Math.max(0, Math.min(1, n.getY(i) * 0.5 + 0.5 + (hash01(Math.round(q.getX(i) * 9), Math.round(q.getZ(i) * 9), 150) - 0.5) * 0.25)));
    col.setXYZ(i, tmp.r, tmp.g, tmp.b);
  }
  /** @type {THREE.BufferGeometry[]} */ const parts = [trunk];
  if (!low) {
    for (let k = 0; k < 2; k++) { // two broken-off limb stubs, fat and short, leaning up and out, rooted inside the trunk
      const along = (k ? 0.22 : -0.3) * L, side = k ? 1 : -1;
      const stub = new THREE.CylinderGeometry(rt * 0.5, rt * 0.7, rt * 2.2, 5, 1);
      stub.translate(0, rt * 0.9, 0);
      parts.push(paint(place(stub, x + ax * along, rb * 0.72 + rb * 0.4, z + az * along, { pitch: 0.75 * side, yaw }), 0x6a5540, k));
    }
  }
  return parts;
}

/** True for a decoration item the first-view pass redraws itself: every fallen log, and the lone spike tufts in the first stretch's verge (the clumps stand there now). LITE never asks. */
export const skipDecor = (/** @type {string} */ kind, /** @type {number} */ x, /** @type {number} */ z) => kind === 'dry-log' || (kind === 'grass-tuft' && skipTuft(x, z));

/** Draws the grass clumps and the rebuilt logs into the kit's own buckets. Returns the triangles added. */
export function drawFirstView(/** @type {Kit} */ kit, /** @type {Mats} */ M, /** @type {string} */ tier) {
  if (tier === 'lite') return 0;
  let tris = 0;
  for (const c of clumpsFor(tier)) {
    const g = clumpGeometry(c);
    tris += g.attributes.position.count / 3;
    kit.put('tuft', M.paint, g, { noCast: true });
  }
  for (const d of SAVANNA_DECOR) {
    if (d.kind !== 'dry-log') continue;
    for (const g of logParts(d.x, d.z, d.size, hash01(d.x, d.z, 21) * 6.28, tier === 'low')) {
      tris += g.attributes.position.count / 3;
      kit.put('decor', M.paint, g);
    }
  }
  return tris;
}

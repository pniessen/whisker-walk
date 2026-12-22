// REDWOOD FOG: THE DRAWN PIECES (slice 1). Every number is redwoodfogplan.js's; the little shape jitter is hash01 of the piece's own place, so a trunk is the same trunk every walk.
// Plain geometry painted one colour a vertex and merged by bucket (hollowkit.js): a handful of meshes for the whole grove. No light, no clock, no Math.random.
import * as THREE from 'three';
import * as K from './hollowkit.js';
import * as P from './redwoodfogplan.js';
import { hash01 } from './hashmath.js';
import { mulberry32 } from '../rng.js';
import { ribbon, smoothstep } from './dressing.js';

const L = P.LOOK;
const TAU = Math.PI * 2;
const SIDES = 12; // a trunk's sides (a facet is a groove of the bark)
const _c = new THREE.Color();
const _f = new THREE.Color();

export function redwoodfogMaterials() {
  return { paint: K.hollowMaterials().paint, glow: new THREE.MeshBasicMaterial({ vertexColors: true }) }; // glow: the log's inside, its knot holes and the cabin's window (never dark)
}
/** @typedef {ReturnType<typeof redwoodfogMaterials>} Mats */

/** Recolours a painted column in place: grooves round it (when `groove`), and the colour easing into the fog's between heights y0 and y1. */
function tone(/** @type {THREE.BufferGeometry} */ geo, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ salt, /** @type {number} */ y0, /** @type {number} */ y1, groove = true) {
  const pos = geo.attributes.position, col = geo.attributes.color;
  _f.setHex(L.horizon);
  for (let i = 0; i < pos.count; i++) {
    const g = groove ? 0.78 + 0.27 * hash01(Math.round((Math.atan2(pos.getZ(i) - z, pos.getX(i) - x) * SIDES) / TAU), salt, 11) : 1;
    _c.setRGB(col.getX(i) * g, col.getY(i) * g, col.getZ(i) * g);
    _c.lerp(_f, smoothstep(y0, y1, pos.getY(i)));
    col.setXYZ(i, _c.r, _c.g, _c.b);
  }
}

/** A trunk of the grove: a tall column grooved like bark, easing into the fog above head height, a root flare and a few root lumps. Returns nothing; `lumps` off for the far trunks. */
function trunk(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ salt, lumps = true) {
  const h = 36;
  const shaft = K.paint(K.place(new THREE.CylinderGeometry(r * 0.8, r, h, SIDES, 6, true), x, h / 2, z), L.trunk, hash01(x, z, 5) * 2 - 1);
  tone(shaft, x, z, salt, 4, 24);
  kit.put('trunks', M.paint, shaft);
  const flare = K.paint(K.place(new THREE.CylinderGeometry(r * 0.98, r * 1.1, 1.8, SIDES, 1, true), x, 0.9, z), 0x7d5036, hash01(x, z, 6) * 2 - 1);
  tone(flare, x, z, salt + 1, 100, 101);
  kit.put('trunks', M.paint, flare);
  if (!lumps) return;
  for (let k = 0; k < 5; k++) { // buttress roots: low lumps hugging the foot, inside the trunk's collider so none is walkable
    const a = hash01(x, z, 20 + k) * TAU;
    kit.put('trunks', M.paint, K.paint(K.blob(x + Math.cos(a) * r * 0.85, 0.1, z + Math.sin(a) * r * 0.85, 0.4, salt + k, { detail: 0 }), 0x74482e, k - 2));
  }
}

/** The five Big Trees, the door tree, the two stumps, and a ring of far trunks past every edge (the grove goes on; none is inside the bounds, so none needs a collider). */
export function drawTrunks(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  P.BIG_TREES.spots.forEach((t, i) => trunk(kit, M, t.x, t.z, t.s, 100 + i * 7));
  trunk(kit, M, P.DOOR_TREE.x, P.DOOR_TREE.z, P.DOOR_TREE.s, 160);
  for (const s of P.STUMPS) {
    kit.put('trunks', M.paint, K.paint(K.place(new THREE.CylinderGeometry(s.r * 0.92, s.r, 0.75, 9, 1), s.x, 0.375, s.z), 0x7b5236, hash01(s.x, s.z, 4)));
    kit.put('trunks', M.paint, K.paint(K.blob(s.x, 0.78, s.z, s.r * 0.62, 61, { detail: 0, squash: 0.35 }), L.moss, 0.5)); // a moss cap
  }
  const B = P.REDWOODFOG_BOUNDS;
  for (let i = 0; i < 32; i++) {
    const side = i % 4, u = hash01(i, 3, 91), v = hash01(i, 5, 92);
    const x = side < 2 ? B.minX - 4 + (B.maxX - B.minX + 8) * u : (side === 2 ? B.minX - 5 - v * 9 : B.maxX + 5 + v * 9);
    const z = side === 0 ? B.minZ - 5 - v * 9 : side === 1 ? B.maxZ + 5 + v * 9 : B.minZ + (B.maxZ - B.minZ) * u;
    trunk(kit, M, K_round(x), K_round(z), 1.8 + hash01(i, 7, 93) * 1.6, 200 + i, false);
  }
}
const K_round = (/** @type {number} */ v) => Math.round(v * 10) / 10;

/** The far silhouettes (the plan's cards): tall flat cards the colour of the fog, a little darker at the foot. */
export function drawFarCards(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  for (const c of P.farCards()) {
    const g = K.paint(K.place(new THREE.PlaneGeometry(c.s * 1.5, 34, 1, 4), c.x, 17, c.z), L.trunk, 0);
    tone(g, c.x, c.z, 0, 2, 16, false);
    kit.put('cards', M.paint, g, { noCast: true });
  }
}

// ---- the creek, its ford and the footbridge ------------------------------------------------------------------------------------------------------------
export function drawCreek(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  const pts = P.CREEK.pts.map((p) => [...p]);
  kit.put('water', M.paint, K.paint(K.place(ribbon(pts, P.CREEK.w / 2 + 0.7, { salt: 3, wobble: 0.15 }), 0, 0.012, 0), L.moss, -0.6), { noCast: true }); // the damp, mossy bank
  kit.put('water', M.paint, K.paint(K.place(ribbon(pts, P.CREEK.w / 2, { salt: 5, wobble: 0.08 }), 0, 0.04, 0), 0x6f9a96), { noCast: true }); // (the plan's creek colour, one step deeper: the pale one read as ice)
  kit.put('water', M.paint, K.paint(K.place(ribbon(pts, P.CREEK.w / 5, { salt: 9, wobble: 0.35 }), 0, 0.046, 0), 0x9cc4bf), { noCast: true }); // a pale glint down the middle
  for (const g of P.PATHS) { // the ford: where a path crosses the shallows, a bed of earth and flat stepping stones
    for (const [ax, az, bx, bz] of g.segs) {
      const len = Math.hypot(bx - ax, bz - az), n = Math.ceil(len / 0.5);
      for (let k = 0; k <= n; k++) {
        const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n;
        if (!P.inWater(x, z)) continue;
        kit.put('water', M.paint, K.paint(K.place(new THREE.CircleGeometry(0.24 + hash01(x, z, 8) * 0.14, 7), x + (hash01(x, z, 9) - 0.5) * g.w * 0.6, 0.062, z + (hash01(x, z, 10) - 0.5) * 0.3, { pitch: -Math.PI / 2 }), 0xa9a79a, hash01(x, z, 11) * 2 - 1), { noCast: true });
        kit.put('water', M.paint, K.paint(K.place(new THREE.PlaneGeometry(g.w, 0.52), x, 0.056, z, { pitch: -Math.PI / 2, yaw: Math.atan2(bx - ax, bz - az) }), L.path, -0.8), { noCast: true });
      }
    }
  }
}

export function drawFootbridge(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  const d = P.DECKS.footbridge, cx = (d.minX + d.maxX) / 2, w = d.maxX - d.minX;
  for (let z = d.minZ + 0.2; z < d.maxZ; z += 0.42) kit.put('deck', M.paint, K.paint(K.place(new THREE.BoxGeometry(w, 0.06, 0.38), cx, P.DECK_Y - 0.03, z), L.deck, hash01(z, 1, 12) * 2 - 1), { noCast: true });
  for (const sx of [d.minX, d.maxX]) {
    kit.put('deck', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.1, 0.1, d.maxZ - d.minZ + 0.3, 6), sx, 0.62, (d.minZ + d.maxZ) / 2, { pitch: Math.PI / 2 }), 0x6b4a2e, 0), { noCast: true }); // the log rail
    for (let z = d.minZ + 0.1; z <= d.maxZ; z += 2) kit.put('deck', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.07, 0.08, 0.75, 6), sx, 0.37, z), 0x6b4a2e, 0), { noCast: true });
  }
  for (const sx of [cx - 0.5, cx + 0.5]) kit.put('deck', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.16, 0.14, d.maxZ - d.minZ + 0.6), sx, -0.02, (d.minZ + d.maxZ) / 2), 0x5a3f28, 0), { noCast: true }); // the beams under the planks
}

// ---- the four logs, the stairs of roots and the cabin ----------------------------------------------------------------------------------------------------------
const LOG_Y = 0.7; // the hollow logs' axis: the log sits half a metre into the fern floor, so her head clears a roof 1.9 m over the floor
const SEG = 2.8; // one view-fade piece of a hollow log
/** The pieces a hollow log is cut into (each fades alone when it is between the camera and her): { id, x, z, len, yaw }. */
export function tubeSegments() {
  /** @type {{ id: string, x: number, z: number, len: number, yaw: number }[]} */ const out = [];
  for (const l of P.LOGS) {
    if (!l.hollow) continue;
    const [ax, az] = l.from, [bx, bz] = l.to, total = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(total / SEG)), len = total / n;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      out.push({ id: `${l.id}:${i}`, x: ax + (bx - ax) * t, z: az + (bz - az) * t, len, yaw: Math.atan2(-(bz - az), bx - ax) });
    }
  }
  return out;
}

/** A geometry turned inside out (windings swapped, normals negated), painted: the inside of a hollow log. */
function insideOut(/** @type {THREE.BufferGeometry} */ geo, /** @type {(x: number, y: number, z: number) => number} */ shade) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const name of ['position', 'normal', 'uv']) {
    const a = g.attributes[name], n = a.itemSize;
    for (let t = 0; t + 2 < a.count; t += 3) for (let k = 0; k < n; k++) { const v = a.array[(t + 1) * n + k]; a.array[(t + 1) * n + k] = a.array[(t + 2) * n + k]; a.array[(t + 2) * n + k] = v; }
  }
  const nor = g.attributes.normal;
  for (let i = 0; i < nor.count; i++) nor.setXYZ(i, -nor.getX(i), -nor.getY(i), -nor.getZ(i));
  const pos = g.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { _c.setHex(0xe2bd86).multiplyScalar(shade(pos.getX(i), pos.getY(i), pos.getZ(i))); col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

function drawHollowLog(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {(typeof P.LOGS)[number]} */ l) {
  const [ax, az] = l.from, [bx, bz] = l.to, total = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
  const R = l.r, inner = R - 0.1;
  for (const s of tubeSegments().filter((q) => q.id.startsWith(l.id + ':'))) {
    kit.put('tube', M.paint, K.paint(K.place(new THREE.CylinderGeometry(R, R * 1.02, s.len, 12, 1, true), s.x, LOG_Y, s.z, { roll: Math.PI / 2, yaw }), L.trunk, hash01(s.x, s.z, 14) * 2 - 1));
    const along = (/** @type {number} */ wx, /** @type {number} */ wz) => Math.hypot(wx - ax, wz - az); // the way down the log, for the glow at its ends
    kit.put('inner', M.glow, insideOut(K.place(new THREE.CylinderGeometry(inner, inner, s.len, 12, 1, true), s.x, LOG_Y, s.z, { roll: Math.PI / 2, yaw }), (wx, wy, wz) => {
      const a = along(wx, wz), end = Math.min(a, total - a); // brightest at both mouths
      return 0.78 + 0.22 * (1 - Math.min(end, 7) / 7) + 0.08 * Math.min(1, Math.max(0, (LOG_Y - wy) / 0.9));
    }), { noCast: true });
  }
  const dx = (bx - ax) / total, dz = (bz - az) / total;
  for (const [ex, ez, face] of [[ax, az, Math.atan2(-dx, -dz)], [bx, bz, Math.atan2(dx, dz)]]) { // the cut ends: a pale ring of heartwood round each mouth
    kit.put('tube', M.paint, K.paint(K.place(new THREE.RingGeometry(inner, R * 1.02, 12), ex, LOG_Y, ez, { yaw: face }), L.heart, 0));
  }
  kit.put('floor', M.paint, K.paint(K.place(new THREE.PlaneGeometry(total, 1.7), (ax + bx) / 2, 0.02, (az + bz) / 2, { pitch: -Math.PI / 2, yaw }), 0xb89a6a, -0.4), { noCast: true }); // dry duff on the floor
  const px = -dz, pz = dx; // the log's side
  for (let k = 0; k < 3; k++) { // knot holes: pale lights in the wall, and a pool of light on the floor under each
    const t = (0.2 + 0.3 * k) * total, side = k % 2 ? 1 : -1, hy = 1.35 + 0.1 * k, cx = ax + dx * t, cz = az + dz * t;
    const lat = (/** @type {number} */ rr) => Math.sqrt(rr * rr - (hy - LOG_Y) ** 2);
    const face = Math.atan2(px * side, pz * side);
    kit.put('tube', M.paint, K.paint(K.place(new THREE.CircleGeometry(0.2, 8), cx + px * side * (lat(R) + 0.01), hy, cz + pz * side * (lat(R) + 0.01), { yaw: face }), 0xf3e6c0, 0)); // (in the log's own meshes, so each fades with its wall)
    kit.put('inner', M.glow, K.paint(K.place(new THREE.CircleGeometry(0.2, 8), cx + px * side * (lat(inner) - 0.01), hy, cz + pz * side * (lat(inner) - 0.01), { yaw: face + Math.PI }), 0xfff3c8, 0), { noCast: true });
    kit.put('glow', M.glow, K.paint(K.place(new THREE.CircleGeometry(0.28, 9), cx - px * side * 0.3, 0.035, cz - pz * side * 0.3, { pitch: -Math.PI / 2, sx: 1, sy: 1.5, yaw }), 0xdcc590, 0), { noCast: true });
  }
}

function drawWalkLog(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {(typeof P.LOGS)[number]} */ l) {
  const [ax, az] = l.from, [bx, bz] = l.to, total = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax), cx = (ax + bx) / 2, cz = (az + bz) / 2;
  kit.put('logs', M.paint, K.paint(K.place(new THREE.CylinderGeometry(l.r, l.r * 1.04, total, 10, 1, true), cx, P.LOG_TOP - l.r, cz, { roll: Math.PI / 2, yaw }), L.trunk, hash01(cx, cz, 15) * 2 - 1));
  kit.put('logs', M.paint, K.paint(K.place(new THREE.BoxGeometry(total, 0.4, 1.4), cx, P.LOG_TOP - 0.2, cz, { yaw }), L.moss, -0.5)); // the mossy back she walks on
  const dx = (bx - ax) / total, dz = (bz - az) / total;
  for (const [ex, ez, face] of [[ax, az, Math.atan2(-dx, -dz)], [bx, bz, Math.atan2(dx, dz)]]) kit.put('logs', M.paint, K.paint(K.place(new THREE.CircleGeometry(l.r, 10), ex, P.LOG_TOP - l.r, ez, { yaw: face }), L.heart, 0));
  for (let t = 1.5; t < total - 1; t += 1.9) { // branch stubs along the north edge: the rail at the drop-off
    const x = ax + dx * t + dz * 0.62, z = az + dz * t - dx * 0.62;
    kit.put('logs', M.paint, K.paint(K.place(new THREE.ConeGeometry(0.06, 0.5, 5), x, P.LOG_TOP + 0.22, z), 0x6b4a2e, hash01(x, z, 16)));
  }
}

function drawRamps(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  for (const k of P.LOG_RAMPS) {
    const dx = k.to.x - k.from.x, dz = k.to.z - k.from.z, run = Math.hypot(dx, dz), len = Math.hypot(run, k.rise) + 0.2, slope = Math.atan2(k.rise, run);
    const mx = (k.from.x + k.to.x) / 2, mz = (k.from.z + k.to.z) / 2;
    kit.put('ramp', M.paint, K.paint(K.place(new THREE.BoxGeometry(1.3, 0.3, len), mx, k.rise / 2 - 0.13, mz, { pitch: -slope, yaw: Math.atan2(dx, dz) }), 0x7b5236, 0)); // the stairs of roots
    for (let i = 1; i < 4; i++) { // a root across the way, above the first step (lower ones would be knee-high lumps on flat ground)
      const t = (i + 0.7) / 4.4, x = k.from.x + dx * t, z = k.from.z + dz * t;
      kit.put('ramp', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.1, 0.12, 1.45, 6), x, k.rise * t + 0.02, z, { roll: Math.PI / 2, yaw: Math.atan2(dx, dz) + Math.PI / 2 }), 0x5f3b25, i - 1)); // (a root lies across the way)
    }
    kit.put('ramp', M.paint, K.paint(K.blob(k.from.x, 0.05, k.from.z, 0.5, 77, { detail: 0, squash: 0.3 }), L.moss, 0.3)); // moss where the ramp meets the floor
  }
}

export function drawLogs(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  for (const l of P.LOGS) (l.hollow ? drawHollowLog : drawWalkLog)(kit, M, l);
  drawRamps(kit, M);
}

export function drawCabin(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  const c = P.CABIN, wallTop = 2.4, west = c.x - c.w / 2;
  kit.put('cabin', M.paint, K.paint(K.place(new THREE.BoxGeometry(c.w, wallTop, c.d), c.x, wallTop / 2, c.z), 0x8f6b45, 0)); // the shingled shell: no interior
  const r = 2.66; // a three-sided prism squashed to a low gable (apex 1.4 m over the wall, ridge along x)
  kit.put('cabin', M.paint, K.paint(K.place(new THREE.CylinderGeometry(r, r, c.w + 0.7, 3), c.x, wallTop + 0.47, c.z, { sz: 0.35, pitch: -Math.PI / 2, yaw: Math.PI / 2 }), 0x6e5a48, 0));
  kit.put('cabin', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.55, 1.6, 0.55), c.x + 1.3, wallTop + 0.9, c.z - 0.6), 0x8a8a80, 0)); // the chimney
  kit.put('cabin', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.08, 1.8, 0.95), west - 0.03, 0.9, c.porch.z), 0x4a3a28, 0)); // the door, on the porch
  kit.put('glow', M.glow, K.paint(K.place(new THREE.BoxGeometry(0.06, 0.6, 0.8), west - 0.03, 1.5, c.z - 1.15), 0xfff0c0, 0), { noCast: true }); // a lit window beside it
  kit.put('glow', M.glow, K.paint(K.place(new THREE.BoxGeometry(1.0, 0.6, 0.06), c.x, 1.5, c.z + c.d / 2 + 0.03), 0xfff0c0, 0), { noCast: true }); // and one on the south wall
  const p = c.porch;
  kit.put('cabin', M.paint, K.paint(K.place(new THREE.BoxGeometry(p.w, 0.08, p.d), p.x, 0.04, p.z), L.deck, -0.4), { noCast: true }); // the porch boards
  for (const dz of [-1.1, 1.1]) kit.put('cabin', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.06, 0.07, 2.3, 6), p.x - 0.5, 1.15, p.z + dz), 0x6b4a2e, 0)); // two posts under the porch roof
  kit.put('cabin', M.paint, K.paint(K.place(new THREE.BoxGeometry(p.w + 0.2, 0.1, p.d + 0.3), p.x, 2.35, p.z), 0x6e5a48, 0)); // the porch roof
  const h = c.lanternHook; // an empty iron hook beside the door: an arm out from the wall, a hook hanging from it
  kit.put('cabin', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.4, 0.04, 0.04), west - 0.2, 1.95, h.z), 0x2f2f2f, 0), { noCast: true });
  kit.put('cabin', M.paint, K.paint(K.place(new THREE.TorusGeometry(0.06, 0.012, 5, 8, Math.PI * 1.5), west - 0.38, 1.88, h.z, { yaw: Math.PI / 2 }), 0x2f2f2f, 0), { noCast: true });
}

// ---- the floor: ferns, and the plan's own tufts -------------------------------------------------------------------------------------------------------------------
/** One fern tuft: blades leaning out from a point. */
function tuft(/** @type {K.Kit} */ kit, /** @type {Mats} */ M, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ h, /** @type {number} */ lean, /** @type {number} */ colour, /** @type {number} */ yaw, /** @type {number} */ blades) {
  for (let k = 0; k < blades; k++) {
    const a = yaw + (k * TAU) / blades;
    const g = new THREE.ConeGeometry(0.06, h, 4, 1, true);
    g.translate(0, h / 2, 0);
    kit.put('ferns', M.paint, K.paint(K.place(g, x + Math.cos(a) * 0.04, 0, z + Math.sin(a) * 0.04, { roll: -lean, yaw: -a }), colour, hash01(x + k, z, 17) * 2 - 1), { noCast: true });
  }
}

export function drawFerns(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  for (const t of P.fernTufts()) tuft(kit, M, t.x, t.z, 0.6 * t.s, 0.5, t.colour, t.yaw, 7); // the plan's tufts: the ones that have a collider
  const cols = P.redwoodfogColliders(), B = P.REDWOODFOG_BOUNDS, rnd = mulberry32(0x7f31);
  const logs = P.LOGS.filter((l) => !l.hollow);
  const nearLog = (/** @type {number} */ x, /** @type {number} */ z) => logs.some((l) => { // the walk-along logs have no collider: keep the low ferns off them and their ramps
    const [ax, az] = l.from, [bx, bz] = l.to, t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax)) / (bx - ax) ** 2));
    return Math.hypot(x - (ax + (bx - ax) * t), z - az) < 1.8;
  }) || P.LOG_RAMPS.some((k) => Math.hypot(x - k.from.x, z - (k.from.z + k.to.z) / 2) < 3);
  let placed = 0;
  for (let tries = 0; placed < 420 && tries < 4200; tries++) { // low ground ferns: under paw height, soft, no collider (the floor's carpet)
    const x = B.minX + 1 + rnd() * (B.maxX - B.minX - 2), z = B.minZ + 1 + rnd() * (B.maxZ - B.minZ - 2), pick = rnd(), yaw = rnd() * TAU;
    if (P.pathGap(x, z) < 0.7 || P.creekDist(x, z) < 1.3 || cols.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.3) || nearLog(x, z)) continue;
    tuft(kit, M, x, z, 0.34, 0.95, pick < 0.4 ? 0x5f7a4a : pick < 0.75 ? 0x6a8a52 : 0x7f9a5a, yaw, 6);
    placed += 1;
  }
}

// ---- the landing: the picture-map post -----------------------------------------------------------------------------------------------------------------------------
export function drawLanding(/** @type {K.Kit} */ kit, /** @type {Mats} */ M) {
  const m = P.LANDING.mapPost;
  kit.put('logs', M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.08, 0.09, 1.7, 6), m.x, 0.85, m.z), 0x6b4a2e, 0));
  kit.put('logs', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.8, 0.6, 0.05), m.x, 1.55, m.z, { yaw: Math.atan2(P.REDWOODFOG_SPAWN.x - m.x, P.REDWOODFOG_SPAWN.z - m.z) }), 0xe8dcc0, 0)); // a faded picture, no words
  kit.put('logs', M.paint, K.paint(K.place(new THREE.BoxGeometry(0.5, 0.3, 0.06), m.x, 1.5, m.z, { yaw: Math.atan2(P.REDWOODFOG_SPAWN.x - m.x, P.REDWOODFOG_SPAWN.z - m.z) }), 0x9ab08a, 0)); // the grove, in green blocks
}

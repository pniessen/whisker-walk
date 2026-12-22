// The shapes of Skyreach's nature corners (skyreachcorners.js lays them out): a wind-felled spruce log with bracket fungi, a lichen boulder with a pink-flecked cushion plant at its foot,
// and a skylark's nest in a tussock. Each builder returns ONE geometry with positions, colours and normals (no uv), ready to merge. Everything is made from fixed numbers (hash01 and sines
// of the place, no Math.random), so it is the same every walk. Moss, lichen and flecks are PAINTED into the surface colours, never added as loose lumps; whatever rests on something is sunk in it.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hash01 } from './hashmath.js';

const SEED = 77;
const col = (/** @type {number} */ hex) => new THREE.Color(hex);
const mix = (/** @type {THREE.Color} */ a, /** @type {THREE.Color} */ b, /** @type {number} */ t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)));
const smooth = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** A smooth blotchy value 0 to 1 by place (a few sines), so paint patches are round-edged and never lines. */
export const blot = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ k) =>
  0.5 + 0.28 * Math.sin(x * 4.1 + k) * Math.cos(z * 3.7 + k * 1.7) + 0.2 * Math.sin(y * 5.3 + x * 2.9 + k * 2.3) + 0.12 * Math.sin(z * 8.9 - x * 7.3 + k);

const SUN_AWAY = new THREE.Vector3(36, 0, 24).normalize(); // the moss grows on the side the sun misses (render/rig.js: the sun is north-west)
const MOSS = [col(0x4f7d33), col(0x6c9640), col(0x5a8a3a)];

/** Drop uv and normals, weld the corners, so a displaced shape stays closed. @param {THREE.BufferGeometry} g */
function welded(g) {
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  return mergeVertices(g, 1e-4);
}

/** Paint by a function of each vertex (position, smooth normal), then give back a non-indexed geometry. @param {THREE.BufferGeometry} g @param {(p: THREE.Vector3, n: THREE.Vector3, i: number) => THREE.Color} f */
function painted(g, f) {
  g.computeVertexNormals();
  const pos = g.getAttribute('position');
  const nor = g.getAttribute('normal');
  const rgb = new Float32Array(pos.count * 3);
  const p = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) f(p.fromBufferAttribute(pos, i), n.fromBufferAttribute(nor, i), i).toArray(rgb, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
  const out = g.index ? g.toNonIndexed() : g;
  out.deleteAttribute('uv');
  return out;
}

// ---------------------------------------------------------------------------------------------------- the log
export const LOG = Object.freeze({ ax: -8.7, az: -2.8, bx: -5.7, bz: -2.25, r0: 0.36, r1: 0.25 }); // the butt (west) to the broken top (east); the radii in metres
const BARK = [col(0x5d4a3a), col(0x6e5a47), col(0x857a68)]; // dark furrows, brown plates, silvered wood

/** Where the log's surface is: t 0 to 1 along it, u the angle round it (0 up, then toward +z, the path's side). Returns the point and its outward unit normal (before any bark ridge). @param {number} t @param {number} u */
export function logSurface(t, u) {
  const L = LOG;
  const r = L.r0 + (L.r1 - L.r0) * t;
  const ang = Math.atan2(L.bz - L.az, L.bx - L.ax);
  const ax = Math.cos(ang), az = Math.sin(ang); // the log's own direction
  const nx = -az, nz = ax; // sideways, toward +z
  const side = Math.sin(u), up = Math.cos(u);
  const len = Math.hypot(L.bx - L.ax, L.bz - L.az) * t;
  const cy = r * 0.78; // sunk about a fifth into the ground: it touches the grass all the way round
  return {
    p: new THREE.Vector3(L.ax + ax * len + nx * side * r, cy + up * r, L.az + az * len + nz * side * r),
    n: new THREE.Vector3(nx * side, up, nz * side),
  };
}

/**
 * The fallen spruce: a tapering trunk with bark furrows, moss painted over its top and shaded side, a sawn butt with growth rings and a broken, splintered top.
 * @param {number} detail 1 full, 0.5 low
 */
export function logGeometry(detail) {
  const S = detail < 1 ? 7 : 12;
  const R = detail < 1 ? 5 : 9;
  const capRows = detail < 1 ? [0, 0.7] : [0, 0.35, 0.7, 0.93];
  /** @type {{ t: number, m: number, cap: number }[]} */ const rows = [];
  for (const m of capRows) rows.push({ t: 0, m, cap: -1 });
  for (let i = 0; i <= R; i++) rows.push({ t: i / R, m: 1, cap: 0 });
  for (const m of [...capRows].reverse()) rows.push({ t: 1, m, cap: 1 });
  const pos = [];
  const colours = [];
  /** @type {number[]} */ const dirs = [];
  for (let ri = 0; ri < rows.length; ri++) {
    const { t, m, cap } = rows[ri];
    for (let s = 0; s < S; s++) {
      const u = (s / S) * Math.PI * 2;
      const { p, n } = logSurface(t, u);
      const r = LOG.r0 + (LOG.r1 - LOG.r0) * t;
      const ridge = 1 + (cap === 0 ? 0.05 * Math.sin(u * 5 + t * 3) + 0.035 * Math.sin(u * 11 - t * 7) + 0.02 * (hash01(s % S, ri, SEED) - 0.5) : 0);
      const c = new THREE.Vector3(p.x - n.x * r, p.y - n.y * r, p.z - n.z * r); // the axis point
      const k = m * ridge;
      const q = new THREE.Vector3(c.x + n.x * r * k, c.y + n.y * r * k, c.z + n.z * r * k);
      if (cap !== 0) { // the end faces bow out a little (the butt) or rise in splinters (the broken top)
        const ang = Math.atan2(LOG.bz - LOG.az, LOG.bx - LOG.ax);
        const out = cap > 0 ? 1 : -1;
        const bow = cap > 0 ? (0.16 * (1 - m) + 0.1 * hash01(s % S, 3, SEED) * (1 - m * 0.5) * (s % 2 ? 1 : 0.3)) : 0.012 * (1 - m);
        q.x += Math.cos(ang) * out * bow;
        q.z += Math.sin(ang) * out * bow;
      }
      pos.push(q.x, q.y, q.z);
      colours.push(m, cap, t);
      dirs.push(u);
    }
  }
  const index = [];
  for (let ri = 0; ri < rows.length - 1; ri++) {
    for (let s = 0; s < S; s++) {
      const a = ri * S + s, b = ri * S + ((s + 1) % S), c = a + S, d = b + S;
      index.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  const meta = colours;
  const furrow = col(0x3c2f25);
  const wood = [col(0xe6cf9c), col(0xc9a56a), col(0xdcc08a), col(0xb88f58)];
  const out = painted(g, (p, n, i) => {
    const m = meta[i * 3], cap = meta[i * 3 + 1], t = meta[i * 3 + 2];
    if (cap !== 0 && m < 0.99) { // a cut or broken face: pale wood in rings (the butt), rusty and splintered (the top)
      const ring = Math.round(m * 3);
      return cap < 0 ? wood[ring % 4].clone() : mix(wood[(ring + 1) % 4], col(0x9a6a40), 0.35);
    }
    let c = mix(BARK[Math.floor(hash01(Math.round(p.x * 9), Math.round(p.z * 9), SEED) * 2.99)], BARK[1], 0.5);
    const furrowAmt = 0.5 + 0.5 * Math.sin(dirs[i] * 5 + t * 3) * Math.sin(dirs[i] * 11 - t * 7);
    c = mix(c, furrow, 0.45 * (1 - furrowAmt));
    c = mix(c, BARK[2], 0.35 * smooth(0.45, 0.8, blot(p.x, p.y, p.z, 2.1))); // silvered patches of weathered wood
    // moss, painted in: over the top and the side the sun misses, and thick at the foot where the trunk meets the damp grass
    const away = Math.max(0, n.x * SUN_AWAY.x + n.z * SUN_AWAY.z);
    const patch = blot(p.x * 1.1, p.y, p.z * 1.1, 5.3);
    const want = 0.3 + 0.55 * Math.max(0, n.y) + 0.35 * away - 0.2 * t;
    const mossy = smooth(0.55, 0.85, patch * 0.65 + want * 0.55) + smooth(0.2, 0.0, p.y) * 0.7;
    c = mix(c, MOSS[Math.floor(hash01(Math.round(p.x * 12), Math.round(p.z * 12), SEED + 1) * 2.99)], Math.min(0.92, mossy));
    return c;
  });
  return out;
}

/** A few short branch stubs standing out of the log, their feet inside the wood. @param {number} detail */
export function stubGeometries(detail) {
  const spots = detail < 1 ? [[0.42, 2.2]] : [[0.3, 2.4], [0.55, -2.1], [0.78, 1.6]];
  return spots.map(([t, u], k) => {
    const { p, n } = logSurface(t, u);
    const len = 0.13 + 0.05 * k;
    const g = new THREE.CylinderGeometry(0.018, 0.04, len, 6, 1, false);
    g.translate(0, len / 2 - 0.05, 0); // its foot 5 cm inside the trunk
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n.clone().add(new THREE.Vector3(0, 0.25, 0)).normalize());
    g.applyQuaternion(q);
    g.translate(p.x, p.y, p.z);
    return painted(welded(g), (v) => mix(BARK[0], col(0xc9b48a), smooth(len * 0.8, len, v.distanceTo(p)))); // a pale broken tip
  });
}

/** A bracket fungus: a half-round shelf, its flat underside level, its back sunk in the trunk. `at` is the point on the trunk. @param {THREE.Vector3} at @param {THREE.Vector3} out the horizontal outward direction @param {number} w half-width in metres @param {number} k a number for the colours */
export function bracket(at, out, w, k) {
  const dome = new THREE.SphereGeometry(1, 8, 2, 0, Math.PI * 2, 0, Math.PI / 2);
  const g = welded(dome);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, pos.getX(i) * w, pos.getY(i) * w * 0.3, pos.getZ(i) * w * 0.85);
  const base = new THREE.CircleGeometry(1, 8);
  base.rotateX(Math.PI / 2); // faces down
  const bp = base.getAttribute('position');
  for (let i = 0; i < bp.count; i++) bp.setXYZ(i, bp.getX(i) * w, -0.001, bp.getZ(i) * w * 0.85);
  const rust = col(k % 2 ? 0x8a4b24 : 0x9a5a2c), ochre = col(0xcf9040), cream = col(0xf0e4c0);
  const shelf = painted(g, (v) => {
    const rim = Math.hypot(v.x / w, v.z / (w * 0.85)); // 0 at the middle of the top, 1 at the edge
    return rim > 0.93 ? cream.clone() : mix(mix(rust, ochre, smooth(0.25, 0.65, rim)), cream, smooth(0.78, 0.95, rim));
  });
  const under = painted(welded(base), () => col(0xe9dcb4));
  const both = [shelf, under];
  const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0).cross(out).normalize(),new THREE.Vector3(0, 1, 0), out.clone().normalize());
  for (const geo of both) { geo.applyMatrix4(basis); geo.translate(at.x - out.x * 0.015, at.y, at.z - out.z * 0.015); }
  return both;
}

// ---------------------------------------------------------------------------------------------------- the boulder
export const BOULDER = Object.freeze({ x: -3.4, z: 2.9, w: 1.05, h: 0.62, d: 0.8 }); // half-extents in metres: a 1.6 m erratic of grey granite, half a metre high

/** One rounded boulder with a flattish top, grey granite speckled and stained, yellow and orange lichen painted on top, moss on the shaded side and a damp dark foot. @param {number} cx @param {number} cz @param {number} w @param {number} h @param {number} d @param {number} k @param {number} detail */
export function boulderGeometry(cx, cz, w, h, d, k, detail) {
  const g = welded(new THREE.IcosahedronGeometry(1, detail < 1 ? 1 : 2));
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const lump = 1 + 0.13 * Math.sin(x * 2.7 + k * 1.9) * Math.cos(z * 2.3 + k) + 0.08 * Math.sin(y * 3.1 + x * 2.2 + k * 3) + 0.04 * Math.sin(x * 7.3 + z * 6.1 + k);
    const yy = Math.tanh(Math.max(y, -0.35) * 1.4) / 1.4; // a flattish top, a flat sunk base
    pos.setXYZ(i, x * w * lump, yy * h * lump * 1.15, z * d * lump);
  }
  g.rotateY(0.5 + k);
  g.translate(cx, h * 0.28, cz);
  const granite = [col(0x8f8d88), col(0x7f7d79), col(0x9b978d)];
  const lichen = col(0xb9b36a), orange = col(0xd5953f), pale = col(0xcfcdc0), damp = col(0x4a4a3a);
  return painted(g, (p, n) => {
    const hh = p.y / (h * 0.9);
    const speck = hash01(Math.round(p.x * 14), Math.round(p.z * 14) + Math.round(p.y * 14), SEED + k);
    let c = mix(granite[Math.floor(Math.min(0.99, Math.max(0, blot(p.x, p.y, p.z, k))) * 3)], granite[1], 0.5).multiplyScalar(0.9 + 0.2 * speck);
    c = mix(c, col(0x6f6c68), 0.35 * smooth(0.55, 0.9, blot(p.x * 1.6, p.y, p.z * 1.6, k + 4))); // rain streaks and old stains
    const top = smooth(0.35, 0.8, n.y);
    c = mix(c, pale, 0.25 * smooth(0.6, 0.9, blot(p.x * 2.3, p.y, p.z * 2.3, k + 8)) * top);
    c = mix(c, lichen, 0.85 * smooth(0.6, 0.72, blot(p.x * 2.2, p.y * 2, p.z * 2.2, k + 2)) * (0.4 + 0.6 * top)); // map lichen: round yellow-green crusts
    c = mix(c, orange, 0.9 * smooth(0.76, 0.84, blot(p.x * 3.4, p.y, p.z * 3.4, k + 6)) * top);
    const away = Math.max(0, n.x * SUN_AWAY.x + n.z * SUN_AWAY.z);
    c = mix(c, MOSS[1], 0.85 * smooth(0.4, 0.75, 0.55 * away + 0.5 * blot(p.x * 1.7, p.y, p.z * 1.7, k + 11) - 0.45 * hh)); // moss thick on the shaded flank and low down
    c = mix(c, damp, 0.55 * smooth(0.22, 0.0, p.y)); // the damp dark foot
    return c;
  });
}

/** A small stone, round and sunk. @param {number} x @param {number} z @param {number} r @param {number} k */
export function pebbleAt(x, z, r, k) {
  const g = welded(new THREE.IcosahedronGeometry(1, 0));
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, pos.getX(i) * r * 1.25 * (0.9 + 0.2 * hash01(i, k, SEED)), Math.max(pos.getY(i), -0.2) * r * 0.62, pos.getZ(i) * r * (0.9 + 0.2 * hash01(i, k + 1, SEED)));
  g.translate(x, r * 0.18, z);
  const base = [col(0x8a8578), col(0x9a9082), col(0x77746c)][k % 3];
  return painted(g, (p) => mix(base, MOSS[0], 0.25 * smooth(0.1, 0.0, p.y)));
}

// ---------------------------------------------------------------------------------------------------- the cushion plant
/** A moss-campion cushion: a tight green dome, flecked with pink flowers painted into it. @param {number} x @param {number} z @param {number} r @param {number} k @param {number} detail */
export function cushionGeometry(x, z, r, k, detail) {
  const g = welded(new THREE.IcosahedronGeometry(1, detail < 1 ? 1 : 2));
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) {
    const py = Math.max(pos.getY(i), -0.1);
    const lump = 1 + 0.12 * Math.sin(pos.getX(i) * 6 + k) * Math.cos(pos.getZ(i) * 5 + k * 2);
    pos.setXYZ(i, pos.getX(i) * r * lump, py * r * 0.5 * lump, pos.getZ(i) * r * lump);
  }
  g.translate(x, 0.0, z);
  const pink = [col(0xe0709f), col(0xea8fb4), col(0xd4588c)];
  const deep = col(0x35602a), lush = [col(0x5f9440), col(0x72a649)];
  return painted(g, (p, _n, i) => {
    const hh = Math.max(0, p.y) / (r * 0.5);
    let c = mix(deep, lush[i % 2], smooth(0.0, 0.5, hh));
    const fleck = hash01(Math.round((p.x - x) * 40), Math.round((p.z - z) * 40) + Math.round(p.y * 40), SEED + k);
    if (hh > 0.25 && fleck > 0.68) c = mix(c, pink[Math.floor(fleck * 8.9) % 3], 0.85);
    return c;
  });
}

// ---------------------------------------------------------------------------------------------------- the nest
/** A skylark's nest: a woven cup of dry grass sunk in a scrape, three speckled eggs in it. The tussock round it is skyreachfirst.js's. @param {number} x @param {number} z @param {number} detail */
export function nestGeometries(x, z, detail) {
  const profile = [[0.0, -0.025], [0.05, -0.022], [0.075, 0.0], [0.088, 0.03], [0.085, 0.052], [0.072, 0.056], [0.062, 0.04], [0.045, 0.022], [0.0, 0.018]].map(([a, b]) => new THREE.Vector2(a, b));
  const cup = welded(new THREE.LatheGeometry(profile, detail < 1 ? 6 : 10));
  const dry = [col(0xb59a5a), col(0xa38748), col(0xc7ad6e)];
  cup.translate(x, 0.01, z);
  const cupPainted = painted(cup, (p, n, i) => {
    const inside = n.y > 0.35 && Math.hypot(p.x - x, p.z - z) < 0.065 ? 1 : 0;
    const strand = hash01(Math.round((p.x - x) * 70), Math.round((p.z - z) * 70) + Math.round(p.y * 70), SEED + 9 + (i % 3));
    return inside ? mix(col(0x8f7a55), col(0xb6a27a), strand) : mix(dry[Math.floor(strand * 2.99)], col(0x6f5a35), 0.25 * smooth(0.0, 0.5, 1 - p.y * 18));
  });
  const eggs = [[-0.02, -0.012, 0.6], [0.022, -0.01, -0.4], [0.0, 0.026, 2.2]].map(([ex, ez, yaw], i) => {
    const e = welded(new THREE.IcosahedronGeometry(1, detail < 1 ? 0 : 1));
    const ep = e.getAttribute('position');
    for (let v = 0; v < ep.count; v++) ep.setXYZ(v, ep.getX(v) * 0.019, ep.getY(v) * 0.014, ep.getZ(v) * 0.014); // 3.8 by 2.8 cm: a little over life size, so a child sees them
    e.rotateY(yaw);
    e.translate(x + ex, 0.056, z + ez);
    return painted(e, (p) => {
      const fleck = hash01(Math.round(p.x * 500) + i, Math.round(p.z * 500) + Math.round(p.y * 500), SEED + 3);
      return fleck > 0.62 ? col(0x7a5b3a) : mix(col(0xe0d7c0), col(0xc9bd9c), blot(p.x * 40, p.y * 40, p.z * 40, i));
    });
  });
  return [cupPainted, ...eggs];
}

/** A spruce cone lying on the grass: a ridged, scaled cone, brown, a little sunk. @param {number} x @param {number} z @param {number} yaw @param {number} k */
export function coneAt(x, z, yaw, k) {
  const g = welded(new THREE.CylinderGeometry(0.018, 0.034, 0.1, 7, 2, false));
  g.rotateZ(Math.PI / 2);
  const pos = g.getAttribute('position');
  for (let i = 0; i < pos.count; i++) { const s = 1 + 0.12 * Math.sin(pos.getX(i) * 90 + i); pos.setXYZ(i, pos.getX(i), pos.getY(i) * s, pos.getZ(i) * s); }
  g.rotateY(yaw);
  g.translate(x, 0.028, z);
  return painted(g, (p) => mix(col(k % 2 ? 0x6b4a2c : 0x7a5535), col(0x3f2c1c), 0.35 * (0.5 + 0.5 * Math.sin(p.x * 160 + p.z * 160))));
}

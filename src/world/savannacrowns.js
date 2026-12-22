// SUNSET SAVANNA, BIG PLANTS: the crowns of the 28 trees. Merged into the landing's own leaf mesh (no new draw call), seeded by each tree's own place, no light, no collider, nothing moves.
// The kit (natureplant*.js) has no flat-topped crown, so this is a small shape of its own: a "pad" is a scalloped, layered mat of leaves (a faceted dome with
// a ragged rim, a dark underside and a bright top), and a tree is two or three pads on limbs that grow out of the fork the landing already draws (savannakit.js).
// Real company: umbrella thorns (Vachellia tortilis) stand with rounder broad-leaved trees (marula, Sclerocarya) on African plains; both are here, in several ages.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './savannaplan.js';

const C = Object.freeze({ top: new THREE.Color(0x8c9140), mid: new THREE.Color(P.LOOK.leaf), under: new THREE.Color(0x5b672f), rim: new THREE.Color(0x7a8338), dry: new THREE.Color(0xa6a04c), limb: new THREE.Color(P.LOOK.bark) });

/** @typedef {{ x: number, z: number, s: number }} Tree */
/** The top of a tree's lean: where its fork ends (the landing's trunk leans by this much, savannakit.js). */
export function crownBase(/** @type {Tree} */ t) {
  const lean = (hash01(t.x, t.z, 5) - 0.5) * 0.3;
  return { x: t.x + Math.sin(lean) * 2.4 * t.s, y: 3.55 * t.s, z: t.z };
}

/** Collects triangles with a colour per vertex (flat shaded, so every facet catches the sun on its own). */
function sink() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  /** @type {(a: number[], b: number[], c: number[], ca: THREE.Color, cb: THREE.Color, cc: THREE.Color) => void} */
  const tri = (a, b, c, ca, cb, cc) => { pos.push(...a, ...b, ...c); col.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b); };
  return { pos, col, tri };
}

/** One pad: a ragged dome of `n` sectors, centre (cx, cy, cz), rim radius `R`, `up` high at the middle, `down` deep under it. Triangles: 4n. */
function pad(/** @type {ReturnType<typeof sink>} */ o, /** @type {number} */ cx, /** @type {number} */ cy, /** @type {number} */ cz, /** @type {number} */ R, /** @type {number} */ up, /** @type {number} */ down, /** @type {number} */ n, /** @type {number} */ salt, /** @type {THREE.Color} */ lit) {
  const rim = [], inner = [];
  const turn = hash01(cx, cz, salt) * 6.28;
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * 6.2832, j = 0.78 + 0.44 * hash01(cx + i, cz, salt + 1), k = 0.9 + 0.2 * hash01(cx, cz + i, salt + 2);
    rim.push([cx + Math.cos(a) * R * j, cy + (hash01(cx - i, cz, salt + 3) - 0.5) * 0.25 * up, cz + Math.sin(a) * R * j]);
    inner.push([cx + Math.cos(a + 0.2) * R * 0.55 * k, cy + up * (0.75 + 0.35 * hash01(cx + i, cz + 3, salt + 4)), cz + Math.sin(a + 0.2) * R * 0.55 * k]);
  }
  const top = [cx, cy + up * 1.15, cz], bot = [cx, cy - down, cz];
  const shade = (/** @type {number} */ i, /** @type {THREE.Color} */ a, /** @type {THREE.Color} */ b) => a.clone().lerp(b, hash01(cx + i * 3, cz, salt + 5));
  for (let i = 0; i < n; i++) {
    const m = (i + 1) % n;
    o.tri(top, inner[m], inner[i], lit, shade(m, lit, C.mid), shade(i, lit, C.mid)); // the lit top
    o.tri(inner[i], rim[m], rim[i], shade(i, C.mid, lit), shade(m, C.rim, C.mid), shade(i, C.rim, C.mid));
    o.tri(inner[i], inner[m], rim[m], shade(i, C.mid, lit), shade(m, C.mid, lit), shade(m, C.rim, C.mid));
    o.tri(bot, rim[i], rim[m], C.under, shade(i, C.under, C.rim), shade(m, C.under, C.rim)); // the shaded underside
  }
}

/** A limb: a thin four-sided prism from (x0,y0,z0) up to (x1,y1,z1). Triangles: 8. */
function limb(/** @type {ReturnType<typeof sink>} */ o, /** @type {number} */ x0, /** @type {number} */ y0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ y1, /** @type {number} */ z1, /** @type {number} */ r0, /** @type {number} */ r1) {
  const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz) || 1, px = -dz / len, pz = dx / len;
  const a = [[x0 + px * r0, y0, z0 + pz * r0], [x0 + pz * r0, y0, z0 - px * r0], [x0 - px * r0, y0, z0 - pz * r0], [x0 - pz * r0, y0, z0 + px * r0]];
  const b = [[x1 + px * r1, y1, z1 + pz * r1], [x1 + pz * r1, y1, z1 - px * r1], [x1 - px * r1, y1, z1 - pz * r1], [x1 - pz * r1, y1, z1 + px * r1]];
  for (let i = 0; i < 4; i++) {
    const m = (i + 1) % 4;
    o.tri(a[i], b[m], a[m], C.limb, C.limb, C.limb);
    o.tri(a[i], b[i], b[m], C.limb, C.limb, C.limb);
  }
}

/** The kind of crown a tree has, from its place: most are umbrella thorns, some rounder broad-leaved trees, some tall and narrow, some young. */
export function crownKind(/** @type {Tree} */ t) {
  const h = hash01(t.x, t.z, 11);
  return h < 0.18 ? 'broad' : h < 0.34 ? 'tall' : h < 0.5 ? 'young' : 'umbrella';
}

/** Draws every tree's crown into one geometry. `half` keeps every second secondary pad (LOW). Returns { geometry, triangles }. */
export function crownGeometry(/** @type {readonly Tree[]} */ trees, half = false) {
  const o = sink();
  for (const t of trees) {
    const b = crownBase(t), s = t.s, kind = crownKind(t), yaw = hash01(t.x, t.z, 6) * 6.28, dry = hash01(t.x, t.z, 9) < 0.3;
    const lit = dry ? C.dry : C.top;
    const spread = kind === 'tall' ? 0.9 : kind === 'young' ? 0.62 : kind === 'broad' ? 0.9 : 1.15;
    const lift = kind === 'tall' ? 1.15 : kind === 'young' ? 0.82 : 1;
    const R = 2.9 * s * spread * (kind === 'young' ? 0.8 : 1), cy = b.y * lift + (kind === 'broad' ? 0.35 : 0);
    const flat = kind === 'broad' ? 0.42 : kind === 'tall' ? 0.3 : 0.2; // how much the dome bulges: the umbrella is a flat mat, the broad tree a fuller dome
    pad(o, b.x, cy, b.z, R, flat * R, (kind === 'broad' ? 0.22 : 0.1) * R, 8, 21, lit);
    const extra = kind === 'young' ? 1 : kind === 'tall' ? 2 : 2;
    for (let k = 0; k < extra; k++) {
      if (half) break; // LOW: the main pad only
      const a = yaw + k * (2.1 + hash01(t.x, t.z, 30 + k) * 1.2), d = (1.2 + 0.6 * hash01(t.x, t.z, 33 + k)) * s * spread * (kind === 'broad' ? 0.6 : 1);
      const px = b.x + Math.cos(a) * d, pz = b.z + Math.sin(a) * d, py = cy + (hash01(t.x, t.z, 36 + k) - 0.3) * 0.9 * s;
      const r2 = R * (0.6 + 0.2 * hash01(t.x, t.z, 39 + k));
      limb(o, b.x + (px < b.x ? -0.55 : 0.55) * s, 3.2 * s, b.z, px, py - 0.25 * r2, pz, 0.14 * s, 0.12 * s); // grows out of the middle of a fork arm
      pad(o, px, py, pz, r2, flat * r2, (kind === 'broad' ? 0.2 : 0.09) * r2, 5, 50 + k * 7, hash01(t.x, t.z, 42 + k) > 0.5 ? lit : C.mid);
    }
    if (kind === 'tall') limb(o, b.x, 2.4 * s, b.z, b.x, cy, b.z, 0.2 * s, 0.1 * s); // a taller trunk reaches the lifted crown
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(o.col, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((o.pos.length / 3) * 2), 2)); // (the kit's merge wants the same attributes on every piece)
  geometry.computeVertexNormals();
  return { geometry, triangles: o.pos.length / 9 };
}

/** Hands the crowns to the landing's kit (the 'leaf' bucket, so no new draw call: its merged mesh carries them). None on LITE (the landing keeps its old lumps there); LOW drops every second secondary pad. */
export function putCrowns(/** @type {import('./savannakit.js').Kit} */ kit, /** @type {import('./savannakit.js').Mats} */ M, /** @type {string | undefined} */ quality) {
  if (quality === 'lite') return 0;
  const { geometry, triangles } = crownGeometry(P.ACACIAS, quality === 'low');
  kit.put('leaf', M.paint, geometry);
  return triangles;
}

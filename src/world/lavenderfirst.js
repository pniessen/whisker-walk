// LAVENDER VALLEY: THE FIRST VIEW (a beauty pass). What a child sees in the first ten seconds, from the spawn on the cart track to the first bend: the track's verge was bare lawn and a smooth round pad. Along both
// the track (to its first bend) and the valley-floor lane, a few real plants now stand where such tracks have them in the dry hill country of the south (the Luberon kind): English lavender clumps that
// have seeded themselves (a grey-green mound with thirteen tapering flower spikes, 55 to 75 cm), tufts of dry golden grass, sulphur-yellow immortelle (a flat head of many tiny florets on a stem) and pale limestone
// cobbles half sunk in the ground. One merged non-casting mesh, no collider, no light, no texture, no words; every piece is seeded by hash01 only, keeps clear of the paths (0.45 m), the spawn pad, the colliders and the
// drawn rows, and stands on the flat valley floor (nothing floats). Nothing moves, so reduced motion is the same still frame. LOW keeps half of the pieces, LITE (bare, rung 7 or more) none of it.
// Part of the lazy stage (lavenderstageb.js wraps the life slot with addFirstView); nothing here runs at start-up.
import * as THREE from 'three';
import { hash01 } from './hashmath.js';
import * as P from './lavenderplan.js';
import { farLevel } from './lavenderfar.js';
import { rowClear } from './lavenderland.js';

/** @typedef {Parameters<typeof farLevel>[0]} Tier */
export const CAPS = Object.freeze({ lavender: 17, tuft: 20, flowers: 4, cobble: 8 }); // pieces per kind, at most
export const MAX_TRIANGLES = 1450;
const SPACING = 2.0; // metres along a path between two sites
const SALT = 91;

/** Path legs the view covers: the track from the spawn to its first bend, and the lane west along the valley floor. [path index, last leg index]. */
const LEGS = Object.freeze([[0, 4], [5, 3]]);

/** One site of the verge: where, what kind, a seed. */
/** @typedef {{ x: number, z: number, kind: keyof typeof CAPS, s: number }} Site */

/** True where a row of the drawn lavender runs (the valley floor's rows, lavenderland.js: z0 = minZ + 2.4 + k * 3.6, a gentle curve): a clump must not stand on one. */
export function onRow(/** @type {number} */ x, /** @type {number} */ z, /** @type {Parameters<typeof rowClear>[2]} */ ground, /** @type {Parameters<typeof rowClear>[3]} */ solids) {
  const t = P.TERRACES[0];
  for (let k = 0, z0 = t.minZ + 2.4; z0 < t.maxZ - 1.5; k++, z0 += P.ROW_PITCH * 3) {
    const rz = z0 + (1.1 + 0.8 * hash01(k, t.y, 18)) * Math.sin(x * 0.06 + hash01(k, t.y, 17) * 6);
    if (Math.abs(z - rz) < 0.95 && rowClear(x, rz, ground, solids)) return true; // only where a row is really drawn
  }
  return false;
}

/** The verge's sites, in a fixed order: along each leg, one every 2.4 m, a side by hash, 0.5 to 0.9 m beyond the path's edge. Pure; the same every walk. */
export function firstViewSites() {
  const sol = P.lavenderColliders(), ground = P.createLavenderGround(), B = P.LAVENDER_BOUNDS, sp = P.LAVENDER_SPAWN;
  /** @type {Site[]} */ const out = [];
  const used = /** @type {Record<string, number>} */ ({ lavender: 0, tuft: 0, flowers: 0, cobble: 0 });
  let i = 0;
  for (const [pi, last] of LEGS) {
    const g = P.PATHS[pi];
    for (let li = 0; li <= last; li++) {
      const [ax, az, bx, bz] = g.segs[li], len = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / len, uz = (bz - az) / len;
      for (let d = 0.8; d < len; d += SPACING, i++) {
        const side = hash01(i, 1, SALT) < 0.5 ? -1 : 1, off = g.w / 2 + 0.5 + 0.45 * hash01(i, 2, SALT), along = d + (hash01(i, 3, SALT) - 0.5) * 1.2;
        const x = ax + ux * along - uz * off * side, z = az + uz * along + ux * off * side;
        const r = hash01(i, 4, SALT), kind = /** @type {keyof typeof CAPS} */ (r < 0.3 ? 'lavender' : r < 0.62 ? 'tuft' : r < 0.74 ? 'flowers' : 'cobble');
        if (used[kind] >= CAPS[kind] || (kind === 'lavender' && used.lavender >= 7)) continue; // the rest of the lavender is the drifts below
        if (x < B.minX + 2 || x > B.maxX - 2 || z < B.minZ + 2 || z > B.maxZ - 2) continue;
        if (P.terraceAt(x, z)?.id !== 'T1' || ground.y(x, z) !== 0 || Math.abs(x) < P.BED_HW + 1 || Math.abs(z - P.TERRACES[0].minZ) < 6) continue; // the flat valley floor only
        if (Math.hypot(x - sp.x, z - sp.z) < 3.4 || P.pathGap(x, z) < 0.42 || P.inStream(x, z) || onRow(x, z, ground, sol) || P.CROSSINGS.some((c) => Math.abs(c.x - x) < 2.4 && z < c.z + P.RAMP_RUN + 1.5)) continue;
        if (sol.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.8)) continue;
        used[kind] += 1;
        out.push({ x, z, kind, s: hash01(i, 5, SALT) });
      }
    }
  }
  // drifts: lavender that has seeded itself on the open lawn beside the track, where no row runs (the foreground a child first stands in)
  for (let n = 0; n < 240 && used.lavender < CAPS.lavender; n++) {
    const near = n % 2 === 0, x = near ? 26 + 23 * hash01(n, 11, SALT) : 1 + 15 * hash01(n, 11, SALT), z = near ? 30 + 14.5 * hash01(n, 12, SALT) : 19 + 11 * hash01(n, 12, SALT); // by the spawn, and by the ramp
    if (x > B.maxX - 2 || z > B.maxZ - 1.5 || P.terraceAt(x, z)?.id !== 'T1' || ground.y(x, z) !== 0 || Math.abs(x) < P.BED_HW + 1 || Math.hypot(x - sp.x, z - sp.z) < 3.4 || P.pathGap(x, z) < 1.1 || onRow(x, z, ground, sol) || P.CROSSINGS.some((c) => Math.abs(c.x - x) < 2.4 && z < c.z + P.RAMP_RUN + 1.5)) continue;
    if (sol.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.9) || out.some((o) => o.kind === 'lavender' && Math.hypot(x - o.x, z - o.z) < 1.5)) continue;
    used.lavender += 1;
    out.push({ x, z, kind: 'lavender', s: hash01(n, 13, SALT) });
  }
  return out;
}

const _c = new THREE.Color();
/** Collects flat-shaded triangles with a colour at each corner. */
export class Soup {
  /** @type {number[]} */ pos = [];
  /** @type {number[]} */ col = [];
  /** @param {number[]} a @param {number[]} b @param {number[]} c @param {number} ca @param {number} cb @param {number} cc */
  tri(a, b, c, ca, cb, cc) {
    this.pos.push(...a, ...b, ...c);
    for (const h of [ca, cb, cc]) { _c.setHex(h); this.col.push(_c.r, _c.g, _c.b); }
  }
  get triangles() { return this.pos.length / 9; }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    return g;
  }
}
export const mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => { _c.setHex(a).lerp(new THREE.Color(b), t); return _c.getHex(); };
const ring = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ n, /** @type {number} */ a0) =>
  Array.from({ length: n }, (_, k) => [x + Math.cos(a0 + (k / n) * Math.PI * 2) * r, y, z + Math.sin(a0 + (k / n) * Math.PI * 2) * r]);

/** A cone from a base ring to a tip: `n` sides, colours base and tip. */
function cone(/** @type {Soup} */ s, /** @type {number[]} */ at, /** @type {number[]} */ tip, /** @type {number} */ r, /** @type {number} */ n, /** @type {number} */ a0, /** @type {number} */ c0, /** @type {number} */ c1) {
  const R = ring(at[0], at[1], at[2], r, n, a0);
  for (let k = 0; k < n; k++) s.tri(R[k], R[(k + 1) % n], tip, c0, c0, c1);
}

/** A lavender plant: a low crown, fourteen narrow grey-green leaves arching out of it (19 triangles), and sixteen slender flower spikes of three sides rising from its middle, each leaning a little. */
function lavender(/** @type {Soup} */ s, /** @type {Site} */ p, /** @type {number} */ y) {
  const sz = 1.0 + 0.4 * p.s, R = 0.4 * sz, a0 = p.s * 6;
  cone(s, [p.x, y, p.z], [p.x, y + 0.11 * sz, p.z], R * 0.5, 5, a0, 0x4f6145, 0x6b7f5c);
  for (let k = 0; k < 14; k++) { // the leaves: each a long narrow triangle from the crown out and over
    const h = hash01(p.s * 1000 + k, 14, SALT), a = (k / 14) * Math.PI * 2 + h, r0 = R * 0.2, r1 = R * (0.8 + 0.35 * h), w = 0.035 * sz, hh = (0.1 + 0.06 * hash01(k, p.s * 9, SALT)) * sz;
    s.tri([p.x + Math.cos(a) * r0 - Math.sin(a) * w, y + 0.05 * sz, p.z + Math.sin(a) * r0 + Math.cos(a) * w], [p.x + Math.cos(a) * r0 + Math.sin(a) * w, y + 0.05 * sz, p.z + Math.sin(a) * r0 - Math.cos(a) * w], [p.x + Math.cos(a) * r1, y + hh, p.z + Math.sin(a) * r1], 0x6b7f5c, 0x6b7f5c, mix(0x7d8f6a, 0x9aab80, h));
  }
  for (let k = 0; k < 16; k++) {
    const h1 = hash01(p.s * 1000 + k, 6, SALT), h2 = hash01(p.s * 1000 + k, 7, SALT), h3 = hash01(p.s * 1000 + k, 8, SALT);
    const ang = (k / 16) * Math.PI * 2 + h1, rr = R * (0.1 + 0.5 * h2), len = (0.42 + 0.26 * h3) * sz, lean = 0.04 + 0.16 * h2;
    const bx = p.x + Math.cos(ang) * rr, bz = p.z + Math.sin(ang) * rr, by = y + 0.07 * sz;
    cone(s, [bx, by, bz], [bx + Math.cos(ang) * lean, by + len, bz + Math.sin(ang) * lean], 0.03 * sz, 3, h1 * 3, mix(0x6f5fa6, 0x7d6cb2, h3), mix(0x9885cc, 0xab97dc, h1));
  }
}
/** A tuft of dry golden grass: six curved blades, one triangle each. */
function tuft(/** @type {Soup} */ s, /** @type {Site} */ p, /** @type {number} */ y) {
  for (let k = 0; k < 6; k++) {
    const h = hash01(p.s * 1000 + k, 9, SALT), a = (k / 6) * Math.PI * 2 + p.s * 5, len = 0.4 + 0.3 * h, lean = 0.1 + 0.16 * hash01(k, p.s * 10, SALT);
    const bx = p.x + Math.cos(a) * 0.05, bz = p.z + Math.sin(a) * 0.05, tx = bx + Math.cos(a) * lean, tz = bz + Math.sin(a) * lean, w = 0.04;
    s.tri([bx - Math.sin(a) * w, y, bz + Math.cos(a) * w], [bx + Math.sin(a) * w, y, bz - Math.cos(a) * w], [tx, y + len, tz], 0xa89a62, 0xa89a62, mix(0xd8c98a, 0xe8dca8, h));
  }
}
/** Immortelle: three stems, each ending in a flat round head of eight tiny-floret facets (sulphur yellow, a darker rim). */
function flowers(/** @type {Soup} */ s, /** @type {Site} */ p, /** @type {number} */ y) {
  for (let k = 0; k < 3; k++) {
    const h = hash01(p.s * 1000 + k, 10, SALT), a = (k / 3) * Math.PI * 2 + p.s * 4, x = p.x + Math.cos(a) * 0.14, z = p.z + Math.sin(a) * 0.14, ht = 0.3 + 0.12 * h;
    const tipX = x + Math.cos(a) * 0.05, tipZ = z + Math.sin(a) * 0.05;
    cone(s, [x, y, z], [tipX, y + ht, tipZ], 0.012, 3, a, 0x7d8f6a, 0x8a9c76);
    const rim = ring(tipX, y + ht - 0.012, tipZ, 0.06 + 0.012 * h, 8, a), crown = [tipX, y + ht + 0.025, tipZ];
    for (let j = 0; j < 8; j++) s.tri(rim[j], rim[(j + 1) % 8], crown, 0xd9ab2e, 0xd9ab2e, j % 2 ? 0xf1d66a : 0xe8c64a);
  }
}
/** A limestone cobble, half sunk: a six-sided dome of two tones. */
function cobble(/** @type {Soup} */ s, /** @type {Site} */ p, /** @type {number} */ y) {
  const r = 0.09 + 0.1 * p.s, a0 = p.s * 7, lo = ring(p.x, y - 0.05, p.z, r, 6, a0), hi = ring(p.x, y + r * 0.45, p.z, r * 0.62, 6, a0 + 0.4), top = [p.x + r * 0.1, y + r * 0.62, p.z];
  const pale = p.s > 0.5 ? 0xded6c6 : 0xc9c0ae;
  for (let k = 0; k < 6; k++) { const k2 = (k + 1) % 6; s.tri(lo[k], lo[k2], hi[k], 0xa89f8c, 0xa89f8c, pale); s.tri(lo[k2], hi[k2], hi[k], 0xa89f8c, pale, pale); s.tri(hi[k], hi[k2], top, pale, pale, 0xece6d8); }
}
const DRAW = { lavender, tuft, flowers, cobble };

/** The sites a level draws: all on high, every other one on low, none on lite. */
export const sitesFor = (/** @type {string} */ level) => (level === 'lite' ? [] : level === 'low' ? firstViewSites().filter((_, i) => i % 2 === 0) : firstViewSites());

/** The verge as one geometry (vertex colours) and a count of what it holds. */
export function firstViewGeometry(/** @type {Site[]} */ sites) {
  const soup = new Soup(), ground = P.createLavenderGround();
  /** @type {Record<string, number>} */ const counts = { lavender: 0, tuft: 0, flowers: 0, cobble: 0 };
  for (const p of sites) { DRAW[p.kind](soup, p, ground.y(p.x, p.z) + 0.02); counts[p.kind] += 1; }
  return { geometry: soup.geometry(), counts, triangles: soup.triangles };
}

/** @typedef {{ update: (dt: number, t: number, cat: { x: number, z: number } | undefined) => void, dispose: () => void } & Record<string, any>} Life */
/** Adds the first view's verge to the valley's life: one mesh into the scene. Returns the same life, grown (`first` holds the level and the counts). */
export function addFirstView(/** @type {Life} */ life, /** @type {{ scene?: THREE.Scene, reducedMotion?: boolean, tier?: Tier }} */ ctx) {
  const scene = ctx?.scene, level = farLevel(ctx?.tier);
  const state = { level, triangles: 0, counts: /** @type {Record<string, number>} */ ({}), still: !!ctx?.reducedMotion };
  /** @type {THREE.Mesh | null} */ let mesh = null;
  const sites = sitesFor(level);
  if (scene && sites.length) {
    const { geometry, counts, triangles } = firstViewGeometry(sites);
    mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, side: THREE.DoubleSide }));
    mesh.name = 'lavender:first-view';
    mesh.castShadow = false; mesh.receiveShadow = true;
    Object.assign(mesh.userData, { noCast: true, noContactShadow: true });
    scene.add(mesh);
    state.counts = counts; state.triangles = triangles;
  }
  const dispose = life.dispose;
  return Object.assign(life, {
    first: state,
    dispose() { if (mesh) { scene?.remove(mesh); mesh.geometry.dispose(); /** @type {THREE.Material} */ (mesh.material).dispose(); mesh = null; } dispose(); },
  });
}

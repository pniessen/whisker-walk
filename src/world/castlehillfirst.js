// CASTLE HILL, BEAUTY PASS: THE FIRST VIEW. What a child sees in the first ten seconds (the arrival, the first bend, the second leg) was a tan slab of path with razor-straight edges, a bare green
// bank and an empty lawn. Now the path's edge is softened by drifts of wild flowers that really grow together on thin chalky turf under a hill castle: ox-eye daisy (white), lesser hawkbit (yellow)
// and common knapweed (magenta-purple, a spiky ruff round a dome), each in a clump with its own leaves and a ring of meadow-grass blades, along both edges of the winding path, in a few drifts out in the
// lawn (a clear colour a child can see from the spawn) and on the front of the bank, where the left half of the view was bare. Nothing sacred, nothing real, no words.
//   HOW: ONE merged mesh (one draw call) of at most 1,500 triangles on HIGH, half of that on LOW, none on LITE and the bare rung. Heads are real flowers: a ring of petals round a domed centre (daisy and
//   hawkbit), a ruff round a dome (knapweed), about 8 to 11 cm across, on stems 25 to 60 cm tall, so a child notices them from the path. Seeded (mulberry32 and hash01), clear of the paths, every
//   collider, the bench, the hop-downs, the spawn and the ditch; no collider, no light, nothing moves and no clock is read, so reduced motion is the same still frame.
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import { hash01 } from './hashmath.js';
import * as P from './castlehillplan.js';
import { groundRung } from './castlehillground.js';

export const FIRST_TRI_CAP = 1500, FIRST_CLUMPS = 20;
const GROUND = P.createCastleHillGround();
const COLLIDERS = P.castleHillColliders();
/** @typedef {{ pos: number[], col: number[] }} Out */
const _c = new THREE.Color();
const STEM = [0x4f7a38, 0x7aa04a], LEAF = [0x486f35, 0x8fb46a];
const DAISY = { petal: [0xf7f3e6, 0xfffdf4], centre: 0xe2b52a }, HAWK = { petal: [0xe9c02a, 0xf6dc4a], centre: 0xc98a1a };
const KNAP = { ruff: [0x8a2f78, 0xc2559c], dome: 0x6f2362 };

/** @param {Out} out @param {number[]} a @param {number[]} b @param {number[]} c @param {number} ca @param {number} cb @param {number} cc @param {number} k */
function tri(out, a, b, c, ca, cb, cc, k = 1) {
  out.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  for (const h of [ca, cb, cc]) { _c.setHex(h); out.col.push(_c.r * k, _c.g * k, _c.b * k); }
}
/** The colour between two hexes. @param {number} a @param {number} b @param {number} t */
const mix = (a, b, t) => { _c.setHex(a); const r = _c.r, g = _c.g, bl = _c.b; _c.setHex(b); _c.setRGB(r + (_c.r - r) * t, g + (_c.g - g) * t, bl + (_c.b - bl) * t); return _c.getHex(); };

/** A grass blade or leaf: two triangles, wide at the root and narrow at a leaning tip, dark at the foot and light at the tip. @param {Out} out @param {number} x @param {number} y @param {number} z @param {number} ang @param {number} h @param {number} lean @param {number} w @param {number[]} tones */
function blade(out, x, y, z, ang, h, lean, w, tones) {
  const px = -Math.sin(ang) * w, pz = Math.cos(ang) * w, tx = x + Math.cos(ang) * lean * h, tz = z + Math.sin(ang) * lean * h;
  const bl = [x - px, y, z - pz], br = [x + px, y, z + pz], tl = [tx - px * 0.2, y + h, tz - pz * 0.2], tr = [tx + px * 0.2, y + h, tz + pz * 0.2];
  tri(out, bl, br, tr, tones[0], tones[0], tones[1]); tri(out, bl, tr, tl, tones[0], tones[1], tones[1]);
}

/** Local head coordinates to the world: tilt about x (toward south, the camera), yaw about y, then the head's place. @param {number} cx @param {number} cy @param {number} cz @param {number} tilt @param {number} yaw */
function frame(cx, cy, cz, tilt, yaw) {
  const ct = Math.cos(tilt), st = Math.sin(tilt), cyw = Math.cos(yaw), syw = Math.sin(yaw);
  return (/** @type {number} */ lx, /** @type {number} */ ly, /** @type {number} */ lz) => {
    const y1 = ly * ct - lz * st, z1 = ly * st + lz * ct;
    return [cx + lx * cyw + z1 * syw, cy + y1, cz - lx * syw + z1 * cyw];
  };
}

/** A stem: a strip of ONE width from the root to the head (it keeps its width right up into the flower), leaning outward so the clump's stalks fan apart above a single root. Returns where the head sits. @param {Out} out @param {number} x @param {number} y @param {number} z @param {number} h @param {number} salt @param {number} a the lean's direction */
function stem(out, x, y, z, h, salt, a) {
  const lean = 0.1 + hash01(z, x, salt + 1) * 0.22, tx = x + Math.cos(a) * lean * h, tz = z + Math.sin(a) * lean * h;
  const mx = x + Math.cos(a) * lean * h * 0.3, mz = z + Math.sin(a) * lean * h * 0.3, w = 0.014, px = -Math.sin(a) * w, pz = Math.cos(a) * w;
  tri(out, [x - px, y, z - pz], [x + px, y, z + pz], [mx + px, y + h * 0.5, mz + pz], STEM[0], STEM[0], STEM[1]);
  tri(out, [x - px, y, z - pz], [mx + px, y + h * 0.5, mz + pz], [mx - px, y + h * 0.5, mz - pz], STEM[0], STEM[1], STEM[1]);
  tri(out, [mx - px, y + h * 0.5, mz - pz], [mx + px, y + h * 0.5, mz + pz], [tx + px, y + h, tz + pz], STEM[1], STEM[1], STEM[1]);
  tri(out, [mx - px, y + h * 0.5, mz - pz], [tx + px, y + h, tz + pz], [tx - px, y + h, tz - pz], STEM[1], STEM[1], STEM[1]);
  return [tx, y + h, tz];
}

/** A daisy-shaped head (ox-eye daisy, lesser hawkbit): a ring of kite petals round a domed centre, cupped a little upward. @param {Out} out @param {number[]} at @param {number} r @param {number} salt @param {typeof DAISY} kind @param {number} petals */
function daisyHead(out, at, r, salt, kind, petals) {
  const to = frame(at[0], at[1], at[2], 0.45 + hash01(at[0], at[2], salt) * 0.5, hash01(at[2], at[0], salt) * 6.283);
  const dome = to(0, r * 0.2, 0), ring = [];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; ring.push(to(Math.cos(a) * r * 0.2, 0, Math.sin(a) * r * 0.2)); }
  for (let i = 0; i < 6; i++) tri(out, ring[i], ring[(i + 1) % 6], dome, kind.centre, kind.centre, mix(kind.centre, 0xfff0a0, 0.3));
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * 6.283, ca = Math.cos(a), sa = Math.sin(a), hw = 0.19 * (6.283 / petals) * 0.5 * 1.1;
    const root = to(ca * r * 0.17, 0.004, sa * r * 0.17), tip = to(ca * r, r * 0.07, sa * r), mid = r * 0.58;
    const l = to(ca * mid - sa * r * hw, r * 0.03, sa * mid + ca * r * hw), rr = to(ca * mid + sa * r * hw, r * 0.03, sa * mid - ca * r * hw);
    const t = mix(kind.petal[0], kind.petal[1], hash01(i, at[0], salt));
    tri(out, root, rr, tip, kind.petal[0], t, t); tri(out, root, tip, l, kind.petal[0], t, t);
  }
}
/** A knapweed head: a domed purple bud inside a ruff of spiky florets. @param {Out} out @param {number[]} at @param {number} r @param {number} salt */
function knapHead(out, at, r, salt) {
  const to = frame(at[0], at[1], at[2], 0.35 + hash01(at[0], at[2], salt) * 0.5, hash01(at[2], at[0], salt) * 6.283);
  const apex = to(0, r * 0.75, 0), ring = [];
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; ring.push(to(Math.cos(a) * r * 0.42, 0, Math.sin(a) * r * 0.42)); }
  for (let i = 0; i < 6; i++) tri(out, ring[i], ring[(i + 1) % 6], apex, KNAP.dome, KNAP.dome, KNAP.ruff[0]);
  for (let i = 0; i < 8; i++) { // the florets: thin spikes fanning out and up from the dome's top
    const a = (i / 8) * 6.283 + 0.2, ca = Math.cos(a), sa = Math.sin(a), hw = 0.09 * r;
    const b0 = to(ca * r * 0.2 - sa * hw, r * 0.45, sa * r * 0.2 + ca * hw), b1 = to(ca * r * 0.2 + sa * hw, r * 0.45, sa * r * 0.2 - ca * hw), tip = to(ca * r * 0.7, r * 0.95, sa * r * 0.7);
    tri(out, b0, b1, tip, KNAP.ruff[0], KNAP.ruff[0], KNAP.ruff[1]);
  }
}

/** One clump: two to four stalks and a ring of blades, ALL starting within about 4 cm of one root, so the stalks fan out from a single tuft. @param {Out} out @param {number} x @param {number} y @param {number} z @param {number} kind @param {number} salt */
function clump(out, x, y, z, kind, salt) {
  const n = 2 + Math.floor(hash01(x, z, salt) * 2.99);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * 6.283 + hash01(x, z, salt + k) * 1.2, fx = x + Math.cos(a) * 0.03, fz = z + Math.sin(a) * 0.03; // the root: 3 cm off the clump's centre
    const h = (kind === 2 ? 0.6 : 0.5) + hash01(fx, fz, salt + 9) * (kind === 2 ? 0.5 : 0.45), at = stem(out, fx, y, fz, h, salt + k * 7, a);
    if (kind === 2) knapHead(out, at, 0.22 + hash01(fx, fz, salt + 11) * 0.05, salt + k);
    else daisyHead(out, at, (kind === 0 ? 0.23 : 0.19) + hash01(fx, fz, salt + 11) * 0.05, salt + k, kind === 0 ? DAISY : HAWK, kind === 0 ? 8 : 9);
  }
  for (let b = 0; b < 7; b++) { // grass and leaf blades from the same root, leaning outward
    const a = (b / 7) * 6.283 + hash01(x, z, salt + 20 + b) * 0.8, d = 0.02 + hash01(z, x, salt + 30 + b) * 0.025;
    blade(out, x + Math.cos(a) * d, y, z + Math.sin(a) * d, a, 0.35 + hash01(x + b, z, salt) * 0.55, 0.35 + hash01(z + b, x, salt) * 0.4, 0.05, b < 3 ? LEAF : [0x4f7a38, [0xc2cf7c, 0xa8c670, 0xd5d58a][b % 3]]);
  }
}

/** Where a clump may stand: inside the walk's bounds, off every path, collider, the bench, the spawn, the ditch and the hill's flat top; on the meadow or the bank. @param {number} x @param {number} z @param {number} gap */
function fits(x, z, gap) {
  const B = P.CASTLEHILL_BOUNDS;
  if (x < B.minX + 4 || x > B.maxX - 4 || z < P.DITCH.maxZ + 0.8 || z > B.maxZ - 3) return false;
  if (P.pathGap(x, z) < Math.max(gap, 0.9)) return false; // off the tan gravel, with room
  if (GROUND.y(x, z) > P.HILL.y - 0.5) return false;
  if (COLLIDERS.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 0.8)) return false;
  return Math.hypot(x - P.BENCH.x, z - P.BENCH.z) > 1.8 && Math.hypot(x - P.CASTLEHILL_SPAWN.x, z - P.CASTLEHILL_SPAWN.z) > 2.2;
}

/** The planned clumps, nearest the arrival first: along both edges of the winding path, in drifts on the lawn, and on the bank's front. Pure and seeded. @returns {{ x: number, z: number, y: number, kind: number }[]} */
export function firstPlan() {
  const rnd = mulberry32(0xf1a57), out = /** @type {{ x: number, z: number, y: number, kind: number }[]} */ ([]);
  const add = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ gap, /** @type {number} */ kind) => {
    if (!fits(x, z, gap) || out.some((o) => Math.hypot(o.x - x, o.z - z) < 1.6)) return false;
    out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, y: Math.round(GROUND.y(x, z) * 100) / 100, kind });
    return true;
  };
  const w = P.PATHS[0].w;
  let i = 0;
  for (const [ax, az, bx, bz, lo, hi] of [[0, 36, 18, 28, 0.06, 0.98], [18, 28, -14, 20, 0.04, 0.7]]) { // the path's edges: leg one then leg two
    const len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len, nz = (bx - ax) / len;
    for (let d = lo * len; d < hi * len; d += 3.4 + rnd() * 1.4) {
      const t = d / len, side = i % 2 ? 1 : -1, off = w / 2 + 1.0 + rnd() * 1.6; // the tan is the bank, 6 m wide: the clumps stand on its edge and at its foot
      if (add(ax + (bx - ax) * t + nx * off * side, az + (bz - az) * t + nz * off * side, 0.2, i % 3)) i++;
    }
  }
  for (let k = 0; k < 160 && out.length < FIRST_CLUMPS; k++) { // the lawn's drifts (z 14 to 34) and the bank's front (z 11.8 to 17)
    const onBank = k % 3 === 0, x = onBank ? (rnd() * 2 - 1) * 20 : -17 + rnd() * 28, z = onBank ? 11.8 + rnd() * 5.5 : 17 + rnd() * 16;
    if (add(x, z, onBank ? 0.9 : 1.4, k % 3)) i++;
  }
  return out;
}

/** The first-view flowers for a rung: { geometry, tris, plan }. 'lite' builds nothing; 'low' keeps every other clump. Pure and seeded. @param {string} rung */
export function buildFirstView(rung) {
  if (rung === 'lite') return { geometry: null, tris: 0, plan: /** @type {ReturnType<typeof firstPlan>} */ ([]) };
  const all = firstPlan(), made = all.map((c, i) => { const o = /** @type {Out} */ ({ pos: [], col: [] }); clump(o, c.x, c.y - 0.02, c.z, c.kind, 91 + i * 13); return o; });
  let high = 0; const fit = made.flatMap((o, i) => (high + o.pos.length / 9 <= FIRST_TRI_CAP ? ((high += o.pos.length / 9), [i]) : [])); // HIGH: every clump the cap allows (drawn: exactly these)
  const out = /** @type {Out} */ ({ pos: [], col: [] }), plan = /** @type {ReturnType<typeof firstPlan>} */ ([]);
  let used = 0;
  for (let k = 0; k < fit.length; k += rung === 'low' ? 2 : 1) { // LOW: every other clump, never more than half of HIGH's triangles
    const i = fit[k], n = made[i].pos.length / 9;
    if (rung === 'low' && used + n > high / 2) break;
    used += n; out.pos.push(...made[i].pos); out.col.push(...made[i].col); plan.push(all[i]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(out.col, 3));
  g.computeVertexNormals();
  return { geometry: g, tris: out.pos.length / 9, plan };
}

/** Adds the first-view flowers as one mesh (one draw call; none on LITE). Returns the meshes. @param {THREE.Scene} scene @param {unknown} tier */
export function addFirstView(scene, tier) {
  const { geometry } = buildFirstView(groundRung(tier));
  if (!geometry) return [];
  const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }));
  mesh.name = 'castlehill:firstview';
  mesh.castShadow = false; mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noCast: true, noContactShadow: true, noMerge: true });
  scene.add(mesh);
  return [mesh];
}

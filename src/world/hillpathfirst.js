// THE LONG HILL: THE FIRST VIEW (beauty pass). What a child sees in the first ten seconds: the foot of the climb, with the red gates leading in. The two banks beside it were plain green slopes and the tea house stood in bare grass.
// ONE merged non-casting mesh (vertex colours, one draw call) plus the kit's shrubs (one more draw), laid in the life slot:
//   two hydrangea shrubs (ajisai) on the verge of the first leg, made by the shared plant kit's makeShrub (leaf lumps under leaf shingles; the kit's blossom made loose pale triangles, so it is left off and the leaves carry the shape): nothing is modelled by hand (second round: the hand-made bushes with their flower balls are gone)
//   tufts of silver grass (susuki): arching blades that go from dark green at the foot to pale straw at the tip, beside the bushes and along the verge
//   stepping stones (tobi-ishi): six flat, sunk, six-sided stones from the tea house's yard to the path, so the yard is joined to the way in
// Why these: a Japanese hill village's tea house and cedar slope carry hydrangea hedges along the path edge (June to July), silver grass on the open banks and flat stepping stones in the garden; all grow and lie together there.
// Sizes are the real ones: a bush about a metre across, a tuft of grass 55 to 80 cm tall, a stone 55 to 75 cm across.
// Seeded placement only (hash01 of the place; no random draw), clear of the paths, the colliders, the groves, the spawn and the tea house; nothing is solid, lit, glowing or see-through, and nothing moves, so reduced motion shows the
// same frame. LOW keeps every other piece of each kind (under half), LITE (bare, rung 7 or more) none. Part of the lazy stage (hillpathstageb.js wraps the life slot with addFirstView); nothing here runs at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import * as P from './hillpathplan.js';
import { terrainY } from './hillpathground.js';
import { hash01 } from './hashmath.js';
import { rockBarkLevel } from './hillpathrock.js';
import { makeShrub } from './natureplant.js'; // the shared plant kit's shrub (docs/nature-kit/plants.md)

/** @typedef {{ name?: string, shadows?: boolean, rung?: number, bare?: boolean } | null | undefined} Tier */
/** @typedef {{ kind: 'bush' | 'tuft' | 'stone', x: number, z: number, size: number, hue: number }} Item */

export const firstViewLevel = rockBarkLevel;

const LEAVES = [0x4a7a43, 0x5a8a4b, 0x3f6b3c, 0x67944f]; // the shrubs' leaf greens
const STONE = 0x8f8a7c;
const B = P.HILLPATH_BOUNDS;
const blockers = () => P.hillPathColliders().filter((c) => c.r > 0.2);

/** Where a piece of radius r may stand: inside the hill, off every path with its gate feet, off every collider, the groves, the tea house's yard and the spawn. */
export function firstOk(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {{ x: number, z: number, r: number }[]} */ hard = blockers(), spawnClear = 3) {
  if (x < B.minX + 3 || x > B.maxX - 3 || z < B.minZ + 4 || z > B.maxZ - 3) return false;
  if (P.pathGap(x, z) < r + 0.9) return false;
  const G = P.VISIBLE_GROVE;
  if (x > G.minX - 1 - r && x < G.maxX + 1 + r && z > G.minZ - 1 - r && z < G.maxZ + 1 + r) return false;
  if (Math.hypot(x - P.HIDDEN_GROVE.x, z - P.HIDDEN_GROVE.z) < P.HIDDEN_GROVE.r + 1 + r) return false;
  if (Math.hypot(x - P.HILLPATH_SPAWN.x, z - P.HILLPATH_SPAWN.z) < spawnClear + r) return false;
  return !hard.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + r + 0.4);
}

/** The point `s` metres along the first two legs of the climb (the arrival and the first bend), and the unit step to the cat's right. */
function along(/** @type {number} */ s) {
  let left = s;
  for (const [ax, az, bx, bz] of P.PATHS[0].segs.slice(0, 2)) {
    const len = Math.hypot(bx - ax, bz - az);
    if (left <= len) { const t = left / len, dx = (bx - ax) / len, dz = (bz - az) / len; return { x: ax + dx * left, z: az + dz * left, rx: -dz, rz: dx, t }; }
    left -= len;
  }
  return null;
}

/** The pieces: where each bush, tuft and stone stands. Pure data; the same every time. LITE has none. */
export function firstViewPlan(/** @type {string} */ level = 'high') {
  if (level === 'lite') return { level, items: /** @type {Item[]} */ ([]) };
  const hard = blockers();
  /** @type {Item[]} */ const all = [];
  const taken = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ gap) => all.some((o) => Math.hypot(o.x - x, o.z - z) < gap);
  // the hydrangea bushes: alternate sides along the two legs, the first near the spawn so the very first picture holds one
  const SLOTS = [[8, 1], [15, -1], [24, 1], [33, -1], [43, 1], [55, -1], [62, 1], [4, -1]];
  SLOTS.slice(0, 5).forEach(([s, side], k) => {
    for (let a = 0; a < 14; a++) {
      const p = along(s + (hash01(k, a, 21) - 0.5) * 4), size = 0.62 + hash01(k, a, 22) * 0.16; // the mound's radius
      if (!p) break;
      const off = (3.1 + a * 0.22 + hash01(k, a, 23) * 0.8) * side, x = Math.round((p.x + p.rx * off) * 100) / 100, z = Math.round((p.z + p.rz * off) * 100) / 100;
      if (firstOk(x, z, size + 0.1, hard, 3.2) && !taken(x, z, 4)) { all.push({ kind: 'bush', x, z, size, hue: k % 3 }); break; }
    }
  });
  // the silver grass: beside each bush, and a few more along the verge
  const bushes = all.filter((o) => o.kind === 'bush');
  bushes.forEach((b, k) => {
    for (let a = 0; a < 16; a++) {
      const ang = hash01(k, a, 31) * Math.PI * 2, d = b.size + 0.5 + hash01(k, a, 32) * 0.5, x = Math.round((b.x + Math.cos(ang) * d) * 100) / 100, z = Math.round((b.z + Math.sin(ang) * d) * 100) / 100;
      if (firstOk(x, z, 0.35, hard, 2.5) && !taken(x, z, 1.4)) { all.push({ kind: 'tuft', x, z, size: 0.75 + hash01(k, a, 33) * 0.35, hue: 0 }); break; }
    }
  });
  for (let k = 0; k < 10 && all.filter((o) => o.kind === 'tuft').length < 12; k++) {
    const p = along(2 + k * 4.8 + hash01(k, 1, 41) * 2), side = k % 2 ? 1 : -1;
    if (!p) break;
    const off = (2.3 + hash01(k, 2, 42) * 1.2) * side, x = Math.round((p.x + p.rx * off) * 100) / 100, z = Math.round((p.z + p.rz * off) * 100) / 100;
    if (firstOk(x, z, 0.35, hard, 2.5) && !taken(x, z, 1.4)) all.push({ kind: 'tuft', x, z, size: 0.75 + hash01(k, 3, 43) * 0.35, hue: 0 });
  }
  // the stepping stones: from the tea house's yard toward the path, every metre or so, stopping short of the path's edge
  const from = [-6.4, 56.6], to = [2.6, 59.6], len = Math.hypot(to[0] - from[0], to[1] - from[1]);
  for (let i = 0; i < 6; i++) {
    const t = (i + 0.5) / 6, wob = (hash01(i, 5, 51) - 0.5) * 0.4, x = Math.round((from[0] + (to[0] - from[0]) * t + ((to[1] - from[1]) / len) * wob) * 100) / 100, z = Math.round((from[1] + (to[1] - from[1]) * t - ((to[0] - from[0]) / len) * wob) * 100) / 100;
    if (P.pathGap(x, z) >= 2.6 && firstOk(x, z, 0.3, hard, 2)) all.push({ kind: 'stone', x, z, size: 0.28 + hash01(i, 6, 52) * 0.1, hue: i });
  }
  /** @type {Record<string, number>} */ const n = {};
  let tufts = 0;
  const lead = all.find((o) => o.kind === 'bush'), at = [3.3, 54.6]; // the first shrub stands on the left verge ahead of the cat, so the phone's narrow arrival view holds one (the right verge is out of its frame)
  if (lead && firstOk(at[0], at[1], lead.size + 0.1, hard, 3.2) && !all.some((o) => o !== lead && Math.hypot(o.x - at[0], o.z - at[1]) < 1.4)) { lead.x = at[0]; lead.z = at[1]; }
  let shrubs = 0;
  const items = all.filter((o) => { if (o.kind === 'bush') return ++shrubs <= 2 && (level === 'high' || shrubs === 2); if (o.kind === 'tuft' && ++tufts > 10) return false; const i = (n[o.kind] = (n[o.kind] ?? -1) + 1); return level === 'high' || (level === 'low' && i % 2 === 1); });
  return { level, items };
}

// ---- the drawing: flat-shaded pieces, every face painted ------------------------------------------------------------------------------------------------------------------------------------
/** @type {(hex: number, d?: number) => number[]} */
const rgb = (hex, d = 0) => { const c = new THREE.Color(hex); if (d) c.offsetHSL(0, 0, d); return [c.r, c.g, c.b]; };

/** A builder of flat-shaded triangles with a colour each (or a colour a corner). */
function soup() {
  /** @type {number[]} */ const pos = [];
  /** @type {number[]} */ const col = [];
  return {
    tri(/** @type {number[]} */ a, /** @type {number[]} */ b, /** @type {number[]} */ c, /** @type {number[] | number[][]} */ colour) {
      const cs = /** @type {number[][]} */ (Array.isArray(colour[0]) ? colour : [colour, colour, colour]);
      pos.push(...a, ...b, ...c);
      for (const k of cs) col.push(...k);
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.computeVertexNormals();
      return g;
    },
  };
}

function tuft(/** @type {ReturnType<typeof soup>} */ s, /** @type {Item} */ o) {
  const y = terrainY(o.x, o.z) - 0.04, n = 9, seed = Math.round(o.x * 11 + o.z * 5);
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + hash01(seed, k, 71) * 0.7, len = (0.55 + hash01(seed, k, 72) * 0.25) * o.size, lean = 0.42 + hash01(seed, k, 73) * 0.3;
    const cx = Math.cos(a), cz = Math.sin(a), px = -cz, pz = cx, w = 0.022;
    const base = [o.x + cx * 0.04, y, o.z + cz * 0.04], mid = [o.x + cx * (0.04 + len * lean * 0.5), y + len * 0.62, o.z + cz * (0.04 + len * lean * 0.5)], tip = [o.x + cx * (0.04 + len * lean * 1.15), y + len * 0.86, o.z + cz * (0.04 + len * lean * 1.15)];
    const foot = rgb(0x4c6e3a), body = rgb(0x7f9a54, (hash01(seed, k, 74) - 0.5) * 0.06), top = rgb(0xc2bb7c);
    const L = (/** @type {number[]} */ q, /** @type {number} */ f) => [q[0] - px * w * f, q[1], q[2] - pz * w * f], R = (/** @type {number[]} */ q, /** @type {number} */ f) => [q[0] + px * w * f, q[1], q[2] + pz * w * f];
    s.tri(L(base, 1), R(base, 1), R(mid, 0.8), [foot, foot, body]);
    s.tri(L(base, 1), R(mid, 0.8), L(mid, 0.8), [foot, body, body]);
    s.tri(L(mid, 0.8), R(mid, 0.8), tip, [body, body, top]);
  }
}

function stone(/** @type {ReturnType<typeof soup>} */ s, /** @type {Item} */ o) {
  const y = terrainY(o.x, o.z), top = y + 0.045, seed = o.hue * 13 + 5, r = o.size + 0.16, rot = hash01(seed, 1, 81) * 6.28, squash = 0.78 + hash01(seed, 2, 82) * 0.2;
  const ring = (/** @type {number} */ dy) => Array.from({ length: 6 }, (_, k) => { const a = rot + (k / 6) * Math.PI * 2, rr = r * (0.88 + hash01(seed, k, 83) * 0.2), px = o.x + Math.cos(a) * rr, pz = o.z + Math.sin(a) * rr * squash; return [px, terrainY(px, pz) + dy, pz]; }); // every corner follows the ground under it
  const t = ring(0.045), b = ring(-0.09), lid = rgb(STONE, (hash01(seed, 3, 84) - 0.5) * 0.05), side = rgb(STONE, -0.05), mossy = rgb(0x78905a);
  const c = [o.x, top + 0.012, o.z];
  for (let k = 0; k < 6; k++) {
    const n = (k + 1) % 6;
    s.tri(c, t[n], t[k], k === 1 || k === 4 ? [lid, mossy, lid] : lid);
    s.tri(t[k], t[n], b[n], side);
    s.tri(t[k], b[n], b[k], side);
  }
}

/** The merged geometry of the plan (vertex colours, one mesh). */
export function firstViewGeometry(/** @type {ReturnType<typeof firstViewPlan>} */ plan) {
  const s = soup();
  for (const o of plan.items) if (o.kind !== 'bush') (o.kind === 'tuft' ? tuft : stone)(s, o); // (the shrubs are the shared kit's, in their own draw)
  return s.geometry();
}

/** Adds the first-view mesh to a life object (hillpathlife.js's) by chaining dispose onto it and keeping every other member. LITE adds nothing. */
export function addFirstView(/** @type {{ group: THREE.Group, dispose: () => void, update?: (dt: number, t: number, cat?: { x: number, z: number } | undefined) => void }} */ life, /** @type {{ tier?: Tier, reducedMotion?: boolean } | undefined} */ ctx) {
  const plan = firstViewPlan(firstViewLevel(ctx?.tier));
  if (!life.group || !plan.items.length) return life;
  const geo = firstViewGeometry(plan);
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.93, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'hillpath:firstview';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  life.group.add(mesh);
  const shr = plan.items.filter((o) => o.kind === 'bush');
  const shrubs = shr.length ? makeShrub({ placements: shr.map((o) => ({ x: o.x, z: o.z, y: terrainY(o.x, o.z) - 0.05, scale: Math.round(o.size * 190) / 100 })), colours: LEAVES, seed: 17, tier: ctx?.tier, reducedMotion: ctx?.reducedMotion }) : null;
  shrubs?.object.traverse((o) => { if (/** @type {THREE.Mesh} */ (o).isMesh) o.name = 'hillpath:firstview'; }); // (named like the pass's own mesh, so the other passes' counts leave both out)
  if (shrubs) life.group.add(shrubs.object);
  let done = false;
  return {
    ...life,
    firstView: mesh,
    firstShrubs: shrubs,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { life.update?.(dt, t, cat); shrubs?.update(t, cat); },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      life.group.remove(mesh);
      if (shrubs) { life.group.remove(shrubs.object); shrubs.dispose(); }
      geo.dispose();
      mat.dispose();
    },
  };
}

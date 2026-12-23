// HIMALAYAN TRAIL, THE LIVING GREEN: real shrubs where the round-one lumps stood (juniper, and red rhododendron in the gorge), blue gentians on the stream's banks, dry grass tufts on the
// shelf, the village edge and the gorge floor, the cleft's falling water and the mist (spray at the pool, a valley haze in the middle distance). All from the nature kit, each piece from
// its own module. On a bare tier only plain lumps stand for the bushes. Two cats or one: nothing here follows a player; the kit's sway is given whatever cat the life is given.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { makeShrub } from './natureplantwoody.js';
import { makeGrassClump, makeFlowers } from './natureplantflora.js';
import { makeFall } from './naturewaterfall.js';
import { makeMist } from './naturedriftmist.js';
import * as P from './himalayantrailplan.js';
import { hash01 } from './hashmath.js';
import { alpineSpots, lowJunipers } from './himalayantrailyard.js';
import { streamEdges } from './himalayantrailstream.js';
import { FALL } from './himalayantrailbrook.js';

const G = P.HIMALAYANTRAIL_GROUND;
const JUNIPER = Object.freeze([0x2f4a34, 0x3a5a3c, 0x45603f]); // dark, hardy, blue-green
const RHODO_LEAF = Object.freeze([0x33502f, 0x3f5e36, 0x2c4529]);
const RHODO_BLOOM = Object.freeze([0xc22a36, 0xd23c3c, 0xb02434]); // red, the gorge's one loud colour
const GENTIAN = Object.freeze([0x2c4cc0, 0x3558cc, 0x2a40a8]);
const ALPINE = Object.freeze([0xf2eee4, 0xf0d24a, 0xd87aa8, 0xe8e0f0]); // small alpine flowers: white, yellow, pink
const TUFT = Object.freeze([0xa8a068, 0x96905a, 0xb4a872, 0x8a8a52]);

/** Room for a plant in the gorge floor: low ground, off the paths and the water, clear of the landmarks the junipers already keep clear of. @param {number} x @param {number} z @param {number} gap */
function pitRoom(x, z, gap) {
  const S = P.STREAM;
  if (G.y(x, z) > P.PIT + 0.01 || P.pathGap(x, z) < gap) return false;
  if (x > S.minX - 0.8 && x < S.maxX + 0.8 && z > S.minZ - 1 && z < S.maxZ + 6) return false;
  if (x > -2 && z > -14) return false; // the bridge's ground and the village stay bare
  return Math.hypot(x - FALL.x, z - FALL.z) > 2.2;
}

/** Where every plant stands: junipers on the round-one spots, rhododendrons and tufts in the gorge, gentians on the banks, tufts on the shelf's rim and the village's edge. */
export function greenPlacements() {
  const junipers = [...P.junipersScatter().map((k) => ({ x: k.x, z: k.z, y: G.y(k.x, k.z), yaw: k.yaw, scale: 0.55 + 0.55 * k.s })), ...lowJunipers()]; // and the low ones at the rock's foot
  /** @type {{ x: number, z: number, y: number, yaw: number, scale: number, colour?: number }[]} */ const rhodos = [], tufts = [], gentians = [];
  for (let i = 0; i < 240 && rhodos.length < 12; i++) {
    const x = -40 + hash01(i, 1, 301) * 80, z = -34 + hash01(i, 2, 301) * 68;
    if (!pitRoom(x, z, 2.2) || [...junipers, ...rhodos].some((o) => Math.hypot(o.x - x, o.z - z) < 3)) continue;
    rhodos.push({ x, z, y: P.PIT, yaw: hash01(i, 3, 301) * 6.28, scale: 0.8 + 0.6 * hash01(i, 4, 301), colour: RHODO_BLOOM[i % 3] });
  }
  for (let i = 0; i < 400 && tufts.length < 34; i++) { // the gorge floor
    const x = -40 + hash01(i, 1, 311) * 80, z = -34 + hash01(i, 2, 311) * 68;
    if (pitRoom(x, z, 1.2)) tufts.push({ x, z, y: P.PIT, yaw: hash01(i, 3, 311) * 6.28, scale: 0.9 + 0.8 * hash01(i, 4, 311) });
  }
  const Sh = P.SHELF;
  for (let i = 0; i < 14; i++) { // the shelf's rim, where a cat steps off the trail's foot
    const a = (i / 14) * Math.PI * 2 + 0.3 * hash01(i, 1, 321), r = Sh.r - 0.5 - 0.6 * hash01(i, 2, 321), x = Sh.x + r * Math.cos(a), z = Sh.z + r * Math.sin(a);
    if (Math.hypot(x - P.HIMALAYANTRAIL_SPAWN.x, z - P.HIMALAYANTRAIL_SPAWN.z) > 2.5 && P.pathGap(x, z) > 1.1) tufts.push({ x, z, y: G.y(x, z), yaw: a, scale: 0.8 + 0.6 * hash01(i, 3, 321) });
  }
  const V = P.VILLAGE_FLAT;
  for (let i = 0; i < 16; i++) { // the village's south and north edges
    const x = V.x0 + 1 + (i / 15) * (V.x1 - V.x0 - 2), z = V.z0 + (i % 2 ? 1 : -1) * (V.width / 2 - 0.6 - 0.4 * hash01(i, 1, 331));
    if ([P.TEA_HOUSE, P.YAK_SHED, P.FIREWOOD, P.DRYING_LINE].every((k) => Math.hypot(k.x - x, k.z - z) > 3) && !(x > P.PEN.x - P.PEN.w / 2 - 1 && z > P.PEN.z - P.PEN.d / 2 - 1)) tufts.push({ x, z, y: G.y(x, z), yaw: i, scale: 0.8 + 0.5 * hash01(i, 2, 331) });
  }
  const S = P.STREAM;
  for (let z = S.minZ + 0.6; z < S.maxZ; z += 1.1) { // gentians in small knots on the banks, off the two crossings
    if ((z > 9 && z < 12.6) || (z > 15.3 && z < 18.9)) continue;
    const e = streamEdges(S, z), side = hash01(z * 10, 1, 341) < 0.5 ? -1 : 1, bx = side < 0 ? e.x0 - 0.5 : e.x1 + 0.5;
    for (let j = 0; j < 3; j++) gentians.push({ x: bx + side * 0.25 * j, z: z + 0.22 * (j - 1), y: P.PIT, yaw: j * 2.1 + z, scale: 0.45 + 0.15 * hash01(z, j, 342), colour: GENTIAN[j] });
  }
  const alpines = alpineSpots().map((s) => ({ x: s.x, z: s.z, y: s.y, yaw: s.yaw, scale: s.scale, colour: ALPINE[s.k % 4] }));
  return { junipers, rhodos, tufts, gentians, alpines };
}

/** Plain lumps for the bushes, one mesh, for a bare tier. @param {{ x: number, z: number, y: number, scale: number }[]} spots @param {number[]} hexes */
function plainBushes(spots, hexes) {
  const parts = spots.map((s, i) => {
    const g = new THREE.IcosahedronGeometry(0.6 * s.scale, 0).toNonIndexed();
    g.scale(1, 0.75, 1); g.translate(s.x, s.y + 0.42 * s.scale, s.z);
    const c = new THREE.Color(hexes[i % hexes.length]), n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let k = 0; k < n; k++) col.set([c.r, c.g, c.b], k * 3);
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.deleteAttribute('uv');
    return g;
  });
  const geo = /** @type {THREE.BufferGeometry} */ (mergeGeometries(parts));
  for (const p of parts) p.dispose();
  return geo;
}

/** The bushes the walk must not pass through: the two junipers on the arrival shelf (the rest stand in the gorge, off the walk). */
export function greenColliders() {
  return greenPlacements().junipers.filter((k) => k.y > P.PIT + 0.01).map((k) => ({ x: k.x, z: k.z, r: 0.55 * k.scale }));
}

/** Adds the green to the place's life; update and dispose come back wrapped. @template {{ update: Function, dispose: () => void }} T */
export function withTrailGreen(/** @type {T} */ life, /** @type {{ scene: THREE.Object3D, reducedMotion?: boolean, tier?: { name?: string, bare?: boolean, rung?: number } | null }} */ ctx) {
  const t0 = ctx.tier, bare = !!t0 && (t0.bare === true || (t0.rung ?? 0) >= 7), low = !!t0 && (t0.name === 'low' || (t0.rung ?? 0) >= 3);
  const tier = low ? 'low' : 'high', still = !!ctx.reducedMotion, at = greenPlacements();
  /** @type {{ object: THREE.Object3D, update: (t: number, cat?: { x: number, z: number } | null) => void, dispose: () => void }[]} */ const parts = [];
  /** @type {THREE.Mesh | null} */ let plain = null;
  if (bare) {
    const geo = plainBushes([...at.junipers, ...at.rhodos], [...JUNIPER, ...RHODO_LEAF]);
    plain = new THREE.Mesh(geo, litMaterial(0xffffff, { vertexColors: true, roughness: 0.9 }));
    plain.name = 'himalayantrail:plain-bushes'; plain.castShadow = false; plain.receiveShadow = false;
    Object.assign(plain.userData, { noMerge: true, noCast: true, noContactShadow: true });
    ctx.scene.add(plain);
  } else {
    const base = { tier, reducedMotion: still };
    parts.push(makeShrub({ ...base, placements: at.junipers, colours: [...JUNIPER], twig: 0x2a2a22, seed: 71, keep: 'all' }));
    parts.push(makeShrub({ ...base, placements: at.rhodos, colours: [...RHODO_LEAF], twig: 0x3a3026, blossom: true, seed: 73 }));
    parts.push(makeFlowers({ ...base, placements: at.gentians, colours: [...GENTIAN], head: 'bell', leaf: 0x3e6a36, seed: 75 }));
    parts.push(makeGrassClump({ ...base, placements: at.tufts, colours: [...TUFT], dry: 0.8, seed: 77 }));
    parts.push(makeFall({ ...base, seed: 79, x: FALL.x, z: FALL.z, y: FALL.y, height: FALL.height, width: FALL.width, yaw: 0, color: 0x9cc4c0, foam: 0xf2f6f2 }));
    parts.push(makeMist({ ...base, seed: 81, patches: [{ x: FALL.x, z: FALL.z + 1.2, r: 1.6 }], y: P.PIT + 0.1, height: 1.4, alpha: 0.3, color: 0xf0f4f4 })); // the fall's spray
    parts.push(makeMist({ ...base, seed: 83, patches: [{ x: -18, z: -46, r: 12 }, { x: 14, z: -50, r: 14 }, { x: 52, z: -18, r: 11 }, { x: -52, z: 6, r: 10 }], y: P.PIT + 2, height: 6, alpha: 0.26, color: 0xdfe6ea })); // the valley's haze
    parts.push(makeFlowers({ ...base, placements: at.alpines, colours: [...ALPINE], head: 'daisy', leaf: 0x4a6e3a, seed: 85 })); // small alpine flowers on the rims and at the rock's foot
    ['junipers', 'rhododendrons', 'gentians', 'tufts', 'fall', 'spray', 'valleymist', 'alpines'].forEach((n, i) => { parts[i].object.name = 'himalayantrail:' + n; ctx.scene.add(parts[i].object); });
  }
  const up = life.update, done = life.dispose;
  life.update = /** @type {T['update']} */ ((/** @type {unknown[]} */ ...a) => { up.apply(life, a); const t = /** @type {number} */ (a[1]), cat = /** @type {{ x: number, z: number } | undefined} */ (a[2]); for (const p of parts) p.update(t, cat); });
  life.dispose = () => {
    for (const p of parts) { ctx.scene.remove(p.object); p.dispose(); }
    if (plain) { ctx.scene.remove(plain); plain.geometry.dispose(); /** @type {THREE.Material} */ (plain.material).dispose(); }
    done.call(life);
  };
  return life;
}

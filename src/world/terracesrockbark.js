// Andean Terraces beauty pass: rock and bark. The TEXTURE of what stands there. One merged mesh ('terraces-rb:rock', about 2,000 triangles, one draw call, no collider, no light, no motion: reduced motion is the same still frame) and a re-colouring of
// what the stage already drew (no triangle):
//   the dry-stone faces, the low walls and the flights get a damp, mossy foot and moss on the shaded (south and east) faces, lichen, rain streaks, and a light-to-dark shading inside every block; the mountain's stone lumps get strata
//   (bands of warm and cool stone, with a dark lip under each); the maize store's plaster is stained and damp at the foot; its thatch is weathered; the bridge's planks are silvered by the sun; the pool's and the pen's stones are mossy at the water.
//   New shape: the store's whole wall in fieldstone courses, door frame and lintel, straw ribs and lashing on the roof. (Round 2: the cliff ledge strips are gone.) Plants and the story are others' work: this file only changes what stone and wood look like.
// Seeded only (hash01): the same stones every walk. Nothing is placed on walkable ground: the hut pieces stand on its own wall. Called by the stage's life hook with the tier
// (terracesstageb.js): LOW keeps about half of the hut's detail, LITE (bare) none, and takes none of the re-colouring either. No random number, no clock.
import * as THREE from 'three';
import * as P from './terracesplan.js';
import * as K from './hollowkit.js';
import { terraceMaterials } from './terracesparts.js';
import { hash01 } from './hashmath.js';

const L = P.LOOK;
export const RB = Object.freeze({ mesh: 'terraces-rb:rock', hills: 'terraces:hills', triangles: 2500 });

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sm = (/** @type {number} */ t) => t * t * (3 - 2 * t);
/** Smooth value noise in 0..1 (trilinear over hash01's lattice). */
export function noise(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = sm(x - ix), fy = sm(y - iy), fz = sm(z - iz);
  const h = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => hash01(ix + a, iz + c, (iy + b) * 7 + 3);
  const l = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;
  return l(l(l(h(0, 0, 0), h(1, 0, 0), fx), l(h(0, 0, 1), h(1, 0, 1), fx), fz), l(l(h(0, 1, 0), h(1, 1, 0), fx), l(h(0, 1, 1), h(1, 1, 1), fx), fz), fy);
}

/** The tier's share: LITE (bare) none, LOW about half, else all. */
export function tierLevel(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (!tier) return 1;
  const rung = tier.rung ?? 0;
  if (tier.bare === true || tier.name === 'lite' || rung >= 7) return 0;
  return tier.name === 'low' || tier.shadows === false || rung >= 3 ? 0.5 : 1;
}
const keep = (/** @type {number} */ i, /** @type {number} */ level) => level >= 1 || (i % 2 === 0 && level > 0);

// ---- the re-colouring (no triangle) ---------------------------------------------------------------------------------------------------------------------
const MOSS = 0x76804d, MOSS_DRY = 0x8a8a4a, LICHEN = 0xd3cc8e, LICHEN_ORANGE = 0xc79a45, SOOT = 0x3d3328;
const _c = new THREE.Color(), _t = new THREE.Color();
const mix = (/** @type {number} */ hex, /** @type {number} */ k) => { if (k > 0) _c.lerp(_t.setHex(hex), clamp01(k)); };
const levelUnder = (/** @type {number} */ y) => { let best = 0; for (const v of P.TERRACE_LEVELS) if (v <= y + 0.03) best = v; return best; };

/** @typedef {'blocks' | 'stone' | 'plaster' | 'thatch' | 'wood' | 'hills'} Kind */
/** Re-colours a merged mesh's vertex colours in place by where each vertex stands (world position and normal; the pieces were merged in world space). */
export function weather(/** @type {THREE.Mesh} */ mesh, /** @type {Kind} */ kind) {
  const g = mesh.geometry, pos = g.attributes.position, nor = g.attributes.normal, col = g.attributes.color;
  if (!pos || !nor || !col) return;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i);
    _c.setRGB(col.getX(i), col.getY(i), col.getZ(i));
    const side = ny < 0.5 && ny > -0.5;
    const shaded = clamp01(0.55 + 0.45 * Math.max(nz, nx)); // the sun stands in the north-west: south and east faces stay in the shade
    const h = y - levelUnder(y);
    const n1 = noise(x * 1.7, y * 2.3, z * 1.7), n2 = noise(x * 0.45 + 9, y * 0.8, z * 0.45 + 9);
    if (kind === 'blocks' || kind === 'stone') {
      if (kind === 'blocks') { const gr = ((y - levelUnder(y)) % 0.4) / 0.4; _c.multiplyScalar(0.84 + 0.26 * clamp01(gr)); } // each block darker at its foot, lighter at its head
      _c.multiplyScalar(0.9 + 0.2 * n2);
      if (kind === 'stone') _c.multiplyScalar(0.86 + 0.28 * noise(0.5, y * 3.4, 0.5)); // the bedding of the stone, in layers
      if (side) {
        const damp = clamp01((0.7 - h) / 0.7) * (0.5 + 0.5 * n2);
        _c.multiplyScalar(1 - 0.28 * damp);
        mix(MOSS, damp * shaded * 0.5 + clamp01((n2 - 0.6) / 0.4) * shaded * 0.35 * (kind === 'blocks' ? 1 : 0.6)); // moss at the foot, and in patches on the shaded faces
        const lich = clamp01((n1 - 0.7) / 0.18);
        if (lich > 0) mix(hash01(Math.floor(x * 1.7), Math.floor(z * 1.7), 5) < 0.3 ? LICHEN_ORANGE : LICHEN, lich * 0.5); // crusts of lichen
        const streak = clamp01((noise(x * 3.3 + z * 3.3, 0.5, 0) - 0.62) / 0.2);
        _c.multiplyScalar(1 - 0.2 * streak * (0.4 + 0.6 * (1 - clamp01(h / 1.2)))); // rain streaks darkest low down
      } else if (ny > 0.5) {
        _c.multiplyScalar(1.05);
        mix(LICHEN, clamp01((n1 - 0.75) / 0.2) * 0.35);
        mix(MOSS_DRY, clamp01((n2 - 0.55) / 0.45) * 0.3 * shaded);
      }
    } else if (kind === 'plaster') {
      const damp = clamp01((0.9 - h) / 0.9) * (0.55 + 0.45 * n2);
      _c.multiplyScalar(0.94 + 0.12 * n2 - 0.3 * damp);
      mix(MOSS, damp * 0.4);
      const streak = clamp01((noise(Math.atan2(x - P.STORE.x, z - P.STORE.z) * 9, 0.5, 2) - 0.58) / 0.22);
      _c.multiplyScalar(1 - 0.22 * streak * clamp01(h / 1.9 + 0.2)); // rain runs down from the eave
      const door = Math.hypot(x - (P.STORE.x - P.STORE.r), z - P.STORE.z);
      if (door < 1.4 && y > 2.2) mix(SOOT, (1.4 - door) / 1.4 * 0.35); // smoke above the door
    } else if (kind === 'thatch') {
      const t = clamp01((y - 3.1) / 1.5); // 0 at the eave, 1 at the apex
      _c.multiplyScalar(0.72 + 0.34 * t * t + 0.14 * n2);
      mix(MOSS, clamp01((n1 - 0.55) / 0.45) * (1 - t) * 0.55 * shaded);
      const streak = clamp01((noise(Math.atan2(x - P.STORE.x, z - P.STORE.z) * 11, 0.3, 4) - 0.55) / 0.25);
      _c.multiplyScalar(1 - 0.18 * streak);
    } else if (kind === 'wood') {
      mix(0x8d877a, 0.45 + 0.2 * n2); // sun-silvered
      _c.multiplyScalar(0.88 + 0.22 * noise(x * 6, 0.2, z * 1.5));
      if (ny > 0.5) mix(LICHEN, clamp01((n1 - 0.78) / 0.15) * 0.3);
    } else if (kind === 'hills') {
      if (_c.b / (_c.r + 1e-4) < 0.37) continue; // only the stone lumps get strata (the dry-grass lumps are yellower: their blue is under 0.37 of their red)
      const s = y * 0.34 + noise(x * 0.05, 0.3, z * 0.05) * 2.4, band = Math.floor(s), t = s - band;
      const tone = [0, -0.2, 0.1, -0.3, 0.05, -0.12, 0.14, -0.24][((band % 8) + 8) % 8] * (0.8 + 0.4 * hash01(band, 3, 9));
      _c.multiplyScalar(1 + tone);
      if (((band % 3) + 3) % 3 === 0) mix(0xa9825a, 0.28); // a warm band of iron-stained stone
      if (t < 0.18) _c.multiplyScalar(0.8 + 0.2 * (t / 0.18)); // the lip of a layer, in its own shadow
      mix(0x7d8148, clamp01((4.5 - y) / 5) * 0.4 * shaded); // scree and moss at the foot of the mountain
      _c.multiplyScalar(0.94 + 0.12 * n1);
    }
    col.setXYZ(i, _c.r, _c.g, _c.b);
  }
  col.needsUpdate = true;
}

// ---- the store ---------------------------------------------------------------------------------------------------------------------------------------------
/** The maize store's extra shape: a footing of stones, the door's frame, exposed stone where the plaster fell, straw ribs and lashing on the thatch. */
function drawStore(/** @type {K.Kit} */ kit, /** @type {{ paint: THREE.Material }} */ M, /** @type {number} */ level) {
  const S = P.STORE, y0 = 1.2, put = (/** @type {THREE.BufferGeometry} */ g) => kit.put('rock', M.paint, g);
  const STONES = [L.stone, L.stoneLight, L.stoneDark];
  const doorTh = (3 * Math.PI) / 2; // the door faces -x: the corner between facets 8 and 9 of the wall's twelve
  const ROWS = 6, PITCH = 1.9 / ROWS, HALF = 0.544; // six courses of fieldstone from the foot to the eave; a facet of the wall is 1.09 wide
  const plinth = (/** @type {number} */ facet, /** @type {number} */ row) => { // the whole wall in uneven fieldstone: 3 blocks to a facet on even courses, 2 on odd ones (a running bond), none left out but at the door
    const th = ((facet + 0.5) / 12) * Math.PI * 2, y = y0 + PITCH * (row + 0.5), rad = (2.1 - 0.1 * ((y - y0) / 1.9)) * 0.966 + 0.04;
    const n = row % 2 === 0 ? 3 : 2;
    const cuts = [-HALF - 0.03];
    for (let k = 1; k < n; k++) cuts.push(-HALF + (2 * HALF * k) / n + (hash01(facet, row * 3 + k, 71) - 0.5) * 0.22);
    cuts.push(HALF + 0.03);
    for (let c = 0; c < n; c++) {
      const u = (cuts[c] + cuts[c + 1]) / 2, wd = cuts[c + 1] - cuts[c] + 0.03, hh = PITCH + 0.03 + 0.04 * hash01(facet, row + c, 53), dp = 0.17 + 0.1 * hash01(facet + c, row, 72);
      const px = S.x + Math.sin(th) * rad + Math.cos(th) * u, pz = S.z + Math.cos(th) * rad - Math.sin(th) * u;
      if (y < y0 + 1.56 && Math.hypot(px - (S.x + Math.sin(doorTh) * 2.03), pz - (S.z + Math.cos(doorTh) * 2.03)) < 0.7) continue; // the door's jamb stones and lintel stand there
      const g = new THREE.BoxGeometry(wd, hh, dp);
      if (g.index) g.setIndex(Array.from(g.index.array).slice(0, 18).concat(Array.from(g.index.array).slice(24, 30))); // no bottom, no back: they are inside the wall
      put(K.paint(K.place(g, px, y + (hash01(c, facet + row, 73) - 0.5) * 0.03, pz, { yaw: th + (hash01(facet, c + row, 74) - 0.5) * 0.06 }), STONES[Math.floor(hash01(facet + row * 5, c, 50) * 3)], (hash01(row, c + facet, 51) * 2 - 1) * 0.55));
    }
  };
  for (let f = 0; f < 12; f++) for (let row = 0; row < ROWS; row++) if (level >= 1 || row === 0 || (keep(f, level) && row % 2 === 0)) plinth(f, row);
  const dx = S.x - S.r;
  put(K.paint(K.place(new THREE.BoxGeometry(0.34, 0.26, 1.42), dx - 0.04, y0 + 1.42, S.z), L.stoneDark, 0.3)); // the lintel
  for (const s of [-1, 1]) for (let j = 0; j < 3; j++) put(K.paint(K.place(new THREE.BoxGeometry(0.3, 0.44, 0.24 + hash01(s, j, 46) * 0.06), dx - 0.04, y0 + 0.24 + j * 0.44, S.z + s * (0.56 + 0.05 * hash01(j, s, 47))), STONES[(j + (s > 0 ? 1 : 0)) % 3], hash01(j, s, 48) * 2 - 1)); // the jambs
  // the thatch: ribs of straw from the eave to the apex, and the lashing
  const R = S.r + 0.6, eaveY = y0 + 1.9, apex = new THREE.Vector3(S.x, y0 + 3.4, S.z), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < 24; i++) {
    if (!keep(i, level)) continue;
    const th = (i / 24) * Math.PI * 2, r = i % 2 ? R * 0.966 : R, e = new THREE.Vector3(S.x + Math.sin(th) * r, eaveY, S.z + Math.cos(th) * r);
    const d = apex.clone().sub(e), len = d.length(), q = new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize());
    const g = new THREE.ConeGeometry(0.07, len, 3, 1, true).applyQuaternion(q);
    const mid = e.clone().add(apex).multiplyScalar(0.5);
    put(K.paint(g.translate(mid.x, mid.y + 0.015, mid.z), i % 3 === 0 ? 0xe3c97c : i % 3 === 1 ? 0x9a7a38 : 0xb5964c, hash01(i, 6, 52) - 0.5));
  }
  for (const t of [0.3, 0.62]) { // two lashings round the roof (a ring on the same twelve sides as the roof)
    const r1 = R * (1 - (t + 0.03)) * 1.03, r0 = R * (1 - (t - 0.03)) * 1.03;
    put(K.paint(K.place(new THREE.CylinderGeometry(r1, r0, 0.14, 12, 1, true), S.x, eaveY + 1.5 * t - 0.02, S.z), 0x7a5c30, 0));
  }
}

/** All the new shape for a tier level. */
function make(/** @type {THREE.Object3D | null | undefined} */ hills, /** @type {number} */ level) {
  if (level <= 0) return [];
  const M = terraceMaterials(), kit = K.createKit('terraces-rb');
  drawStore(kit, M, level);
  return kit.meshes().map((m) => { m.userData.noCast = true; m.castShadow = false; return m; });
}

/** The re-colouring: the meshes the stage drew, by name. */
const RECOLOUR = /** @type {[string, Kind][]} */ ([['terraces:courses', 'blocks'], ['terraces:coping', 'blocks'], ['terraces:steps', 'blocks'], ['terraces:rocks', 'stone'], ['terraces:hut', 'plaster'], ['terraces:thatch', 'thatch'], ['terraces:wood', 'wood'], ['terraces:hills', 'hills']]);

/** Adds the new shape to the scene and re-colours the old (once, when the walk starts); LITE does neither. Returns the meshes it added. */
export function apply(/** @type {THREE.Scene} */ scene, /** @type {Parameters<typeof tierLevel>[0]} */ tier) {
  const level = tierLevel(tier);
  if (level <= 0 || scene.getObjectByName(RB.mesh)) return [];
  for (const [name, kind] of RECOLOUR) { const m = /** @type {THREE.Mesh | undefined} */ (scene.getObjectByName(name)); if (m) weather(m, kind); }
  const meshes = make(scene.getObjectByName(RB.hills), level);
  for (const m of meshes) scene.add(m);
  return meshes;
}

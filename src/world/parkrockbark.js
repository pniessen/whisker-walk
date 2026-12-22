import * as THREE from 'three';
import { withLocalUuids } from './localuuids.js';
import { hash01 } from './hashmath.js';

// City Park beauty pass: rock and bark. The TEXTURE of what stands there, painted into the surfaces the park already draws (no new mesh, no
// collider, no light, nothing moves, so reduced motion is the same still frame):
//   * the big trees' trunks (not the birches, which already carry their marks) trade the smooth tapered tube for a furrowed one: bark ridges and
//     furrows that wind a little, a root flare at the foot, a damp dark foot, moss on the shaded (south-east) side and a few lichen crusts.
// (The fountain and the four seat-wall stones belong to the landmark-and-walls pass and are left as they were.)
// Seeded only (hash01), drawn in withLocalUuids: the same trunks every walk and no Math.random draw moves. Tiers: LOW keeps about half of the
// new shape (fewer sides and rings), LITE (bare) changes nothing at all.

export const RB = Object.freeze({ trunkRings: 6, trunkSides: 12, trianglesMax: 2500 });

const clamp01 = (/** @type {number} */ v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const sm = (/** @type {number} */ t) => t * t * (3 - 2 * t);
/** Smooth value noise in 0..1 over hash01's lattice. */
function noise(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = sm(x - ix), fy = sm(y - iy), fz = sm(z - iz);
  const h = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => hash01(ix + a, iz + c, (iy + b) * 7 + 3);
  const l = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;
  return l(l(l(h(0, 0, 0), h(1, 0, 0), fx), l(h(0, 0, 1), h(1, 0, 1), fx), fz), l(l(h(0, 1, 0), h(1, 1, 0), fx), l(h(0, 1, 1), h(1, 1, 1), fx), fz), fy);
}

/** The tier's share: LITE (bare) none, LOW about half, else all. */
export function tierLevel(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (!tier || typeof tier !== 'object') return 1;
  const rung = tier.rung ?? 0;
  if (tier.bare === true || tier.name === 'lite' || rung >= 7) return 0;
  return tier.name === 'low' || tier.shadows === false || rung >= 3 ? 0.5 : 1;
}

const MOSS = new THREE.Color(0x587a3a), LICHEN_GREY = new THREE.Color(0xaeb39a);
const SHADE = Object.freeze({ x: 0.83, z: 0.55 }); // away from the sun (the sun stands in the north-west, render/rig.js SUN_POSITION): these faces stay damp
const _c = new THREE.Color();
const mixTo = (/** @type {THREE.Color} */ c, /** @type {THREE.Color} */ to, /** @type {number} */ k) => { if (k > 0) c.lerp(to, clamp01(k)); };

// ---- the trunks ---------------------------------------------------------------------------------------------------------------------------------------
/** A furrowed trunk in the old one's own frame (a 2-unit tube centred at y 0, foot -1): same radii, so the collider and the fork math are untouched. */
export function trunkGeometry(/** @type {number} */ rTop, /** @type {number} */ rBottom, /** @type {number} */ barkHex, /** @type {number} */ seed, /** @type {number} */ level) {
  const sides = level >= 1 ? RB.trunkSides : 8;
  const ys = level >= 1 ? [-1.04, -0.8, -0.5, -0.1, 0.45, 1] : [-1.04, -0.55, 0.1, 1];
  const base = new THREE.Color(barkHex);
  const lobe0 = hash01(seed, 1, 5) * Math.PI * 2;
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), idx = /** @type {number[]} */ ([]);
  ys.forEach((y, j) => {
    const h = Math.max(0, y + 1); // height above the ground
    for (let i = 0; i < sides; i++) {
      const th = (i / sides) * Math.PI * 2 + 0.14 * h + (hash01(i, j, seed) - 0.5) * 0.12; // the ridges wind a little going up
      const ridge = i % 2 === 0;
      const drift = 0.6 + 0.4 * hash01(i, Math.floor(h * 1.3), seed + 2);
      const lobe = Math.max(0, Math.cos(3 * (th - lobe0))) ** 2; // three root buttresses
      const taper = rBottom + (rTop - rBottom) * clamp01((y + 1) / 2);
      const r = taper * (1 + (ridge ? 0.11 : -0.11) * drift + 0.03 * (hash01(i, j, seed + 3) - 0.5) + 0.12 * lobe * Math.exp(-h / 0.3) + 0.03 * Math.exp(-h / 0.2));
      pos.push(Math.cos(th) * r, y, Math.sin(th) * r);
      // colour: ridges pale, furrows dark; a damp dark foot; moss on the shade side, lichen crusts higher up; a little darker under the crown
      _c.copy(base).multiplyScalar((ridge ? 1.22 : 0.58) * (0.92 + 0.16 * hash01(i, j, seed + 4)) * (0.78 + 0.22 * clamp01(h / 0.5)) * (1 - 0.25 * clamp01((h - 1.5) / 0.5)));
      const facing = Math.cos(th) * SHADE.x + Math.sin(th) * SHADE.z, n = noise(th * 2.2 + seed, h * 2.5, seed);
      mixTo(_c, MOSS, clamp01((facing + 0.1) / 0.8) * clamp01(1 - h / (0.45 + 0.5 * n)) * (0.3 + 0.3 * n) * (ridge ? 0.8 : 1));
      mixTo(_c, LICHEN_GREY, clamp01((noise(th * 1.7 + 3, h * 2.1, seed + 9) - 0.72) / 0.14) * (ridge ? 0.16 : 0.06) * clamp01((h - 0.4) / 0.4));
      col.push(_c.r / base.r, _c.g / base.g, _c.b / base.b); // the colour is the material's own, times this: the render is the baked colour
    }
    if (j > 0) {
      const a = (j - 1) * sides, b = j * sides;
      for (let i = 0; i < sides; i++) { const i1 = (i + 1) % sides; idx.push(a + i, b + i, a + i1, a + i1, b + i, b + i1); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const flat = g.toNonIndexed(); // faceted, like the crowns above it: every ridge and furrow catches its own light
  g.dispose();
  flat.computeVertexNormals();
  return flat;
}

// ---- placing it -----------------------------------------------------------------------------------------------------------------------------------------------
const tris = (/** @type {THREE.BufferGeometry} */ g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
/** Swaps a mesh's geometry for a vertex-coloured one and its material to white (the colours carry the hex). Returns the triangles gained. */
function swap(/** @type {THREE.Mesh} */ mesh, /** @type {THREE.BufferGeometry} */ g) {
  const was = tris(mesh.geometry);
  mesh.geometry.dispose();
  mesh.geometry = g;
  const m = /** @type {THREE.MeshStandardMaterial} */ (mesh.material);
  m.vertexColors = true; m.needsUpdate = true;
  return tris(g) - was;
}

/**
 * Called once from park.js's build(), after the trees stand. `tier` is the walk's quality record (undefined in a bare
 * build: the high look); LITE returns at once with nothing changed. Returns the triangles it added (the tests read it).
 */
export function addParkRockBark(/** @type {THREE.Scene} */ scene, /** @type {{ name?: string, bare?: boolean, rung?: number, shadows?: boolean } | string | undefined} */ tier) {
  const level = tierLevel(typeof tier === 'object' ? tier : undefined);
  if (level <= 0) return 0;
  let added = 0;
  withLocalUuids('park-rock-and-bark', () => {
    for (const o of scene.children ?? []) {
      const trunk = /** @type {THREE.Mesh | undefined} */ (o.userData?.canopyKind && o.userData.canopyKind !== 'birch' ? o.children[0] : undefined);
      const prm = /** @type {{ radiusTop?: number, radiusBottom?: number } | undefined} */ (/** @type {THREE.CylinderGeometry | undefined} */ (trunk?.geometry)?.parameters);
      if (trunk && prm?.radiusTop !== undefined && prm.radiusBottom !== undefined) {
        const hex = /** @type {THREE.MeshStandardMaterial} */ (trunk.material).color.getHex();
        added += swap(trunk, trunkGeometry(prm.radiusTop, prm.radiusBottom, hex, Math.round(o.position.x * 3 + o.position.z * 7) + 1, level));
        const limb = /** @type {THREE.Mesh | undefined} */ (o.getObjectByName('oakLimb')); // the golden mouse's limb takes the trunk's layout so the two still merge into one draw
        if (limb) {
          const g = limb.geometry.toNonIndexed(), n = g.attributes.position.count;
          g.deleteAttribute('uv');
          g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => 0.92 + 0.16 * hash01(Math.floor(i / 9), 3, 41)), 3));
          limb.geometry.dispose(); limb.geometry = g;
          /** @type {THREE.MeshStandardMaterial} */ (limb.material).vertexColors = true;
          /** @type {THREE.MeshStandardMaterial} */ (limb.material).needsUpdate = true;
        }
      }
    }
  });
  if (scene.userData) scene.userData.rockBarkTris = added; // a tier's share, for the tests that compare tiers
  return added;
}

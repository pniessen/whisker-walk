// =============================================================================
// THE REEF: BIG PLANTS (beauty pass 8, "kelp that is a plant"). Lives in the lazy story stage; nothing here is in the landing chunk.
// The Reef's big plant is the giant kelp of its Kelp Garden. Each of the 114 plants used to be two crossed flat ribbons. Now each one is a real kelp:
//   * ONE holdfast, a small four-sided root knob (about 16 cm across at the foot) that every stalk grows from;
//   * a tall main STIPE and a shorter, leaning second one, three-sided tubes that keep their width (4 to 9 cm) right up to the tip;
//   * BLADES that start ON a stipe (a pale gold-green foot where the gas bladder sits, then a leaf blade 25 to 55 cm long), alternate sides, rise and curl out.
// The same mesh, instances and sway shader as before (reefparts.js drawKelp / kelpMaterial): only the geometry is swapped when the walk begins, so the
// build, the colliders and the plan's placement are untouched. No new draw call. The kit (docs/nature-kit) has no kelp, so this is a shape of its own.
//   HIGH  the whole plant (66 triangles, 7524 for the garden: net +4788 over the 2736 of the crossed ribbons)
//   LOW   the holdfast, the main stipe and two blades (34 triangles): about half
//   LITE  (and the bare rung) keeps the old crossed ribbons, so the kelp is still there on every setting
// Reduced motion: the same shader holds the still, mid-lean frame (the life never advances its clock). Draws no random number, reads no clock.
// =============================================================================

import { BufferGeometry, BufferAttribute, Color } from 'three';

const KELP_BASE = 0x2c8a4a; const KELP_TIP = 0xa4e27c; // the old ribbons' two ends (reefparts.js COL), so the garden keeps its overall colour
const STIPE_FOOT = 0x6a7a2c; const STIPE_TOP = 0x9ab04a; const HOLD = 0x4a3a22; const BLADDER = 0xa9b24c;

/** Which look this tier gets: 'high' | 'low' | 'lite' (lite keeps the old ribbons). @param {{ name?: string, rung?: number, bare?: boolean, shadows?: boolean } | null | undefined} tier */
export function kelpTier(tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 5) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** The stipes: rings of a three-sided tube, [height, radius, x offset, z offset] (unit height; offsets in metres). */
const STIPES = Object.freeze({
  main: Object.freeze([[0.045, 0.06, 0, 0], [0.36, 0.045, 0.05, -0.03], [0.69, 0.038, -0.03, 0.05], [1, 0.032, 0.04, 0.03]]),
  second: Object.freeze([[0.045, 0.055, 0, 0], [0.3, 0.042, -0.1, 0.07], [0.62, 0.034, -0.22, 0.13]]),
});
/** The blades: [stipe, ring index just below, fraction up that segment, facing (radians), reach (m), rise (unit height), width (m)]. In the order they are kept on LOW. */
const BLADES = /** @type {readonly (readonly [string, number, number, number, number, number, number])[]} */ (Object.freeze([
  ['main', 1, 0.5, 0.4, 0.3, 0.2, 0.2], ['main', 2, 0.35, 3.7, 0.32, 0.19, 0.19],
  ['second', 1, 0.6, 2.4, 0.28, 0.17, 0.17], ['main', 0, 0.8, 5.3, 0.26, 0.17, 0.16],
  ['second', 0, 0.85, 5.9, 0.24, 0.15, 0.15], ['main', 2, 0.85, 1.9, 0.28, 0.16, 0.15], ['second', 1, 0.2, 3.9, 0.22, 0.13, 0.13],
]));

/** @param {'high' | 'low'} look */
export function kelpPlantGeometry(look = 'high') {
  const pos = /** @type {number[]} */ ([]); const col = /** @type {number[]} */ ([]);
  const c = new Color(); const c2 = new Color();
  /** @param {number[]} p @param {number} hex @param {number} [hex2] @param {number} [k] */ const vert = (p, hex, hex2, k = 0) => {
    c.setHex(hex); if (hex2 !== undefined) c.lerp(c2.setHex(hex2), k);
    pos.push(p[0], p[1], p[2]); col.push(c.r, c.g, c.b);
  };
  /** One triangle (three points, three colours). @param {number[][]} p @param {number[]} hex */ const tri = (p, hex) => { for (let i = 0; i < 3; i++) vert(p[i], hex[i]); };
  const lerpHex = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => c.setHex(a).lerp(c2.setHex(b), k).getHex();
  const stipeHex = (/** @type {number} */ y) => lerpHex(STIPE_FOOT, STIPE_TOP, y);
  const bladeHex = (/** @type {number} */ y) => lerpHex(KELP_BASE, KELP_TIP, Math.min(1, 0.3 + y * 0.7)); // never darker than the old ribbons' lower third

  // the holdfast: a four-sided band, wide at the foot (8 cm each way from the root), buried a little
  const ring = (/** @type {number} */ y, /** @type {number} */ r, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ sides, /** @type {number} */ turn) => Array.from({ length: sides }, (_, i) => {
    const a = turn + (i / sides) * Math.PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
  });
  /** A band between two rings of the same sides. @param {number[][]} lo @param {number[][]} hi @param {number} hexLo @param {number} hexHi */ const band = (lo, hi, hexLo, hexHi) => {
    const n = lo.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      tri([lo[i], lo[j], hi[j]], [hexLo, hexLo, hexHi]); tri([lo[i], hi[j], hi[i]], [hexLo, hexHi, hexHi]);
    }
  };
  band(ring(-0.012, 0.085, 0, 0, 4, 0.4), ring(0.045, 0.045, 0, 0, 4, 0.4), HOLD, 0x5b4a28);

  const rings = /** @type {Record<string, number[][][]>} */ ({});
  /** @param {string} name @param {number} turn */ const stipe = (name, turn) => {
    const def = STIPES[/** @type {'main' | 'second'} */ (name)];
    const rs = def.map(([y, r, x, z]) => ring(y, r, x, z, 3, turn + y * 0.8));
    rings[name] = rs;
    for (let s = 0; s < rs.length - 1; s++) band(rs[s], rs[s + 1], stipeHex(def[s][0]), stipeHex(def[s + 1][0]));
  };
  stipe('main', 0.2);
  const bladeCount = look === 'low' ? 2 : BLADES.length;
  if (look === 'high') stipe('second', 1.5);
  for (let b = 0; b < bladeCount; b++) {
    const [name, seg, f, face, reach, rise, width] = BLADES[b];
    if (!rings[name]) continue;
    const def = STIPES[/** @type {'main' | 'second'} */ (name)];
    const y0 = def[seg][0] + (def[seg + 1][0] - def[seg][0]) * f;
    const cx = def[seg][2] + (def[seg + 1][2] - def[seg][2]) * f; const cz = def[seg][3] + (def[seg + 1][3] - def[seg][3]) * f;
    const rad = def[seg][1] + (def[seg + 1][1] - def[seg][1]) * f;
    const ox = Math.cos(face); const oz = Math.sin(face); const tx = -oz; const tz = ox; // out from the stalk, and across the blade
    // the foot sits in the stalk's skin (the gas bladder: pale gold-green), then the blade rises and curls out, widest at the middle, a soft rounded tip
    const at = (/** @type {number} */ t, /** @type {number} */ w, /** @type {number} */ side) => {
      const out = rad * 0.6 + reach * t * (1.15 - 0.45 * t);
      return [cx + ox * out + tx * w * side, y0 + rise * t, cz + oz * out + tz * w * side];
    };
    const rowsT = [0, 0.4, 1]; const rowsW = [0.02, width * 0.42, width * 0.14];
    const hexAt = (/** @type {number} */ i) => (i === 0 ? BLADDER : bladeHex(y0 + rise * rowsT[i]));
    for (let i = 0; i < 2; i++) {
      const a = at(rowsT[i], rowsW[i], -1); const bb = at(rowsT[i], rowsW[i], 1); const cc = at(rowsT[i + 1], rowsW[i + 1], 1); const d = at(rowsT[i + 1], rowsW[i + 1], -1);
      tri([a, bb, cc], [hexAt(i), hexAt(i), hexAt(i + 1)]); tri([a, cc, d], [hexAt(i), hexAt(i + 1), hexAt(i + 1)]);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('color', new BufferAttribute(new Float32Array(col), 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Swap the garden's crossed ribbons for kelp plants (the mesh, its instances and its shader stay). Called once, as the walk begins.
 * @param {{ scene: import('three').Object3D, tier?: Parameters<typeof kelpTier>[0] }} ctx
 */
export function dressKelp({ scene, tier }) {
  const look = kelpTier(tier);
  const kelp = /** @type {import('three').InstancedMesh | undefined} */ (scene.getObjectByName('reef:kelp'));
  if (look === 'lite' || !kelp || kelp.userData.kelpPlants) return null;
  const old = kelp.geometry;
  kelp.geometry = kelpPlantGeometry(look);
  kelp.userData.kelpPlants = look;
  old.dispose();
  return look;
}

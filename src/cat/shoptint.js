// The bigger shop's colours (2026-12-22, ?tints=1, off; docs/superpowers/specs/2026-12-22-shop-colours-design.md). Lazy: in
// the shop kit (src/cat/shopkit.js). tintPieces(cat, list) recolours the worn shop pieces a cat already has on: each piece's
// main colour (the commonest colour on it, by vertex) turns to the chosen one, its trims and buttons stay; on a coat, cape or
// scarf a pattern can lay stripes or a second tone over that main colour. Nothing is stored here and nothing is random.
import * as THREE from 'three';

// The eight colours on offer, in the order the colour screen shows them (index 1..8; 0 is "as it came").
export const TINT_COLOURS = Object.freeze([0xd84a3a, 0xe8862c, 0xf2c14e, 0x4a9a5a, 0x2fa0a0, 0x3a6ad8, 0x8a5ac8, 0xe87aa8]);
const GREY = 0.18; // under this saturation a colour counts as white, grey or black
/** @typedef {{ h: number, s: number, l: number }} Hsl */
const hsl = (/** @type {THREE.Color} */ c) => /** @type {Hsl} */ (c.getHSL({ h: 0, s: 0, l: 0 }));
const bucket = (/** @type {Hsl} */ c) => (c.s < GREY ? `g${Math.round(c.l * 5)}` : `c${Math.round(c.h * 12) % 12}`);
const hueGap = (/** @type {number} */ a, /** @type {number} */ b) => { const d = Math.abs(a - b) % 1; return Math.min(d, 1 - d); };
const meshesOf = (/** @type {THREE.Object3D} */ cat, /** @type {string} */ id) => {
  /** @type {THREE.Mesh[]} */ const out = [];
  cat.traverse((o) => { const u = o.userData; if (/** @type {THREE.Mesh} */ (o).isMesh && (u.foundWear === id || u.hat === id || u.backItem === id)) out.push(/** @type {THREE.Mesh} */ (o)); });
  return out;
};
const colourAttr = (/** @type {THREE.Mesh} */ m) => /** @type {THREE.BufferAttribute | undefined} */ (m.geometry?.attributes?.color);
const matsOf = (/** @type {THREE.Mesh} */ m) => (Array.isArray(m.material) ? m.material : [m.material]).filter((x) => /** @type {THREE.MeshStandardMaterial} */ (x)?.color);

// The piece's main colour: the commonest bucket over its vertex colours (or its materials', for a mesh painted one colour).
function mainOf(/** @type {THREE.Mesh[]} */ meshes) {
  /** @type {Map<string, { n: number, at: Hsl }>} */ const seen = new Map();
  const c = new THREE.Color();
  const add = (/** @type {Hsl} */ v, /** @type {number} */ n) => { const k = bucket(v), b = seen.get(k); if (b) b.n += n; else seen.set(k, { n, at: v }); };
  for (const m of meshes) {
    const a = colourAttr(m);
    if (a) for (let i = 0; i < a.count; i++) add(hsl(c.fromBufferAttribute(a, i)), 1);
    else for (const mat of matsOf(m)) add(hsl(/** @type {THREE.MeshStandardMaterial} */ (mat).color), m.geometry?.attributes?.position?.count ?? 1);
  }
  let best = /** @type {{ n: number, at: Hsl } | null} */ (null);
  for (const b of seen.values()) if (!best || b.n > best.n) best = b;
  return best?.at ?? null;
}
const isMain = (/** @type {Hsl} */ v, /** @type {Hsl} */ main) => (main.s < GREY ? v.s < GREY && Math.abs(v.l - main.l) < 0.16 : v.s >= GREY && hueGap(v.h, main.h) < 0.11);

// One colour of the main family, turned: the chosen hue, between its own saturation and the colour's, at the chosen colour's
// lightness with the piece's own shading kept round it (so a navy scarf turned purple reads purple, not near-navy, and a white
// coat turns a real colour). Pattern 1 stripes it across its height, pattern 2 gives its lower half a lighter second tone.
// `y` is 0 at the piece's bottom and 1 at its top.
/** @param {THREE.Color} c @param {Hsl} v @param {Hsl} main @param {Hsl} to @param {number} pattern @param {number} y */
function turn(c, v, main, to, pattern, y) {
  let l = Math.min(0.8, Math.max(0.24, to.l + (v.l - main.l) * 0.6));
  if (pattern === 1 && Math.floor(y * 7) % 2) l *= 0.62;
  if (pattern === 2 && y < 0.5) l = Math.min(0.88, l + 0.24);
  return c.setHSL(to.h, Math.max(0.42, (v.s + to.s) / 2), l);
}

/**
 * tintPieces(cat, list): recolour each listed worn piece. `list` is [id, colour 1..8, pattern 0..2] rows; a 0 colour or an
 * id the cat does not wear is skipped. Geometry and materials are cloned before they change (the builders may share them).
 * @param {THREE.Object3D} cat @param {ReadonlyArray<readonly [string, number, number]>} list
 */
export function tintPieces(cat, list) {
  cat.updateMatrixWorld(true);
  const toCat = new THREE.Matrix4().copy(cat.matrixWorld).invert(), p = new THREE.Vector3(), c = new THREE.Color();
  for (const [id, colour, pattern] of list) {
    const hex = TINT_COLOURS[colour - 1], meshes = meshesOf(cat, id), main = hex === undefined ? null : mainOf(meshes);
    if (!main || hex === undefined) continue;
    const to = hsl(new THREE.Color(hex));
    // the piece's height in the cat's own frame, for its pattern
    let lo = Infinity, hi = -Infinity;
    const yOf = (/** @type {THREE.Mesh} */ m, /** @type {number} */ i) => p.fromBufferAttribute(/** @type {THREE.BufferAttribute} */ (m.geometry.attributes.position), i).applyMatrix4(m.matrixWorld).applyMatrix4(toCat).y;
    if (pattern) for (const m of meshes) for (let i = 0; i < (m.geometry.attributes.position?.count ?? 0); i++) { const y = yOf(m, i); lo = Math.min(lo, y); hi = Math.max(hi, y); }
    const span = hi > lo ? hi - lo : 1;
    for (const m of meshes) {
      const a = colourAttr(m);
      if (a) {
        m.geometry = m.geometry.clone();
        const col = /** @type {THREE.BufferAttribute} */ (m.geometry.attributes.color);
        for (let i = 0; i < col.count; i++) {
          const v = hsl(c.fromBufferAttribute(col, i));
          if (isMain(v, main)) { turn(c, v, main, to, pattern, pattern ? (yOf(m, i) - lo) / span : 0); col.setXYZ(i, c.r, c.g, c.b); }
        }
        col.needsUpdate = true;
      } else {
        const mats = (Array.isArray(m.material) ? m.material : [m.material]).map((x) => {
          const v = /** @type {THREE.MeshStandardMaterial} */ (x)?.color ? hsl(/** @type {THREE.MeshStandardMaterial} */ (x).color) : null;
          if (!v || !isMain(v, main)) return x;
          const y = /** @type {THREE.MeshStandardMaterial} */ (x.clone());
          turn(y.color, v, main, to, 0, 0);
          return y;
        });
        m.material = Array.isArray(m.material) ? mats : mats[0];
      }
    }
  }
  return cat;
}

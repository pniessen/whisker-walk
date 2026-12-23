// The bigger shop's seven hats (2026-12-22; the rows are in src/shophook.js). Lazy: src/cat/shopkit.js loads this.
// Each is one vertex-coloured mesh made by hatfit's finish(), so it fits as the shop's own hats do: on every breed and a
// kitten (the head is scaled, the hat with it), on Hagrid through foundhead.js henHat (its HEN lift in shopkit.js).
// Head frame: +y up, -z forward; the skull is hatfit's ellipsoid SA x SB x SC. Nothing here reads the clock or throws dice.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SA, SB, SC, rgb, mix, shade, skullNormal, skullY, ringPoint, grid, blob, finish, backFace, tube } from './hatfit.js';
import { HAT_KIT } from './hats.js';

const { beanie, brimHat, peakedCap, rosette, BRIM_HATS } = HAT_KIT;
const UP = new THREE.Vector3(0, 1, 0);
// A small box, uv dropped and painted one colour, so it merges with the grids (sprinkles, gems' settings).
function box(/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {THREE.ColorRepresentation} */ hex) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.deleteAttribute('uv');
  const c = rgb(hex), n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(col, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
// A band standing round the head: its foot on the skull's ring at height y0, straight up `h` (out `lean` at its top),
// painted colour(i, j); `top(i)` lifts its top row per column (a crown's merlons). Two-sided.
/** @param {number} segs @param {number} y0 @param {number} h @param {(i: number, j: number) => THREE.ColorRepresentation} colour */ function standingBand(segs, y0, h, colour, lean = 0, top = (/** @type {number} */ i) => 0, rows = 3) {
  const outer = grid(segs, rows, { wrapU: true }, (i, j) => {
    const phi = (i / segs) * Math.PI * 2, foot = ringPoint(phi, y0), t = j / (rows - 1);
    const dir = new THREE.Vector3(Math.sin(phi), 0, -Math.cos(phi));
    const p = foot.clone().addScaledVector(skullNormal(foot), 0.004).addScaledVector(dir, lean * t);
    p.y = y0 + h * t + (j === rows - 1 ? top(i) : 0);
    return { p, c: colour(i, j), out: dir };
  });
  return [outer, backFace(outer)];
}

// Harbour Cap (250): the Keeper's rounded cap in sail white, a navy peak and stitching, a red button.
const harbourcap = (/** @type {boolean} */ simple) => peakedCap('harbourcap', simple, { panel: [0xf4f5f8, 0xe2e6ee], peak: 0x1f3a78, stitch: 0x1f3a78, button: 0xd8403a });

// Peak Bobble Hat (500): the knitted beanie in pine green, a cream cuff and a mustard pompom, and a white snowflake knitted
// on the cuff's front (a six-pointed rosette, a gold middle).
function peakbobble(/** @type {boolean} */ simple) {
  const m = beanie(simple, 'peakbobble', { body: 0x2f7a5a, cuff: 0xf2ede2, pom: 0xe8b83a });
  const at = ringPoint(0, 0.108), n = skullNormal(at);
  const flake = rosette(at.clone().addScaledVector(n, 0.027), n, UP, simple ? 6 : 12, (a, k) => (simple || k % 2 ? 0.016 : 0.007), () => 0xffffff, 0xf2c14e, 0.003);
  m.geometry = mergeGeometries([m.geometry, flake]);
  return m;
}

// Garden Bonnet (500): the gardener's hat in soft straw with a wide brim, a rose-pink band, and three little flowers pinned
// along it at the front left (pink, white, butter yellow) with a green leaf.
const BONNET = /** @type {import('../types/catwear.js').BrimSpec} */ ({
  ...BRIM_HATS.gardenerhat,
  crown: (/** @type {number} */ i, /** @type {number} */ j) => [0xf0d898, 0xe4c880][(i + j) % 2], brim: (/** @type {number} */ i, /** @type {number} */ j) => [0xf0d898, 0xe4c880][(i + j) % 2], edge: 0xd8b86a, brimW: 0.078,
  wall: [[0, 0xe87a9a], [0.3, 0xe87a9a], [0.33, 0xfdf3f6], [0.36, 0xe87a9a], [0.42, 0xe87a9a], [0.46, 0xf0d898], [1, 0xf0d898]],
  wallSimple: [[0, 0xe87a9a], [0.42, 0xe87a9a], [0.46, 0xf0d898], [1, 0xf0d898]],
  rings: [[0.5, 0xd8b86a, 1]],
  extra: (parts, { wallAt }, simple) => {
    [[-0.75, 0xf4a6c4, 0xf2c14e], [-0.4, 0xfdfdf5, 0xf2c14e], [-0.05, 0xf6dc6a, 0xe8902c]].forEach(([th, petal, mid], f) => {
      const [at, d] = wallAt(th, 0.25, 0.007), n = d.clone().add(new THREE.Vector3(0, 0.25, 0)).normalize();
      if (simple && f === 1) return;
      parts.push(rosette(at, n, UP, simple ? 6 : 10, (a, k) => (k % 2 ? 0.008 : 0.017), (k) => (k % 2 ? shade(petal, 0.88) : petal), mid, 0.004));
    });
    const [lat, ld] = wallAt(-1.05, 0.3, 0.006);
    parts.push(rosette(lat, ld, new THREE.Vector3(-0.6, 0.8, 0).normalize(), 6, (a) => 0.006 + 0.014 * Math.abs(Math.cos(a / 2)), (k) => (k % 3 ? 0x5a9a3c : 0x7cc04e), 0x4a8a32, 0.002));
  },
});
const gardenbonnet = (/** @type {boolean} */ simple, /** @type {boolean} */ centred) => brimHat('gardenbonnet', centred ? { ...BONNET, at: [0, 0] } : BONNET, simple);

// Chef's Hat (1,200): a pleated white band standing round the head and a tall puffed top in six soft lobes, a navy badge
// with a gold middle on the band's front and a thin blue line round its foot.
function bakerchef(/** @type {boolean} */ simple) {
  const segs = simple ? 12 : 24, y0 = 0.1, h = 0.05;
  const parts = standingBand(segs, y0, h, (i, j) => (j === 0 && !simple ? 0x3f6fb8 : i % 2 ? 0xf6f6f2 : 0xe6e6e0), 0.006, () => 0, simple ? 2 : 3);
  const r = ringPoint(0, y0).length() * 1.02, cy = y0 + h + 0.045;
  parts.push(blob(r, simple ? 10 : 16, simple ? 6 : 9, new THREE.Vector3(0, cy, 0), [1.12, 0.78, 1.1],
    (uy) => mix(0xfbfbf8, 0xd8d8d2, Math.max(0, -uy) * 0.7),
    (x, y, z) => { const lobe = 1 + 0.09 * Math.cos(6 * Math.atan2(z, x)) * (y > -0.4 * r ? 1 : 0.3), squash = y < -0.55 * r ? 0.9 : 1; return [x * lobe * squash, y, z * lobe * squash]; }));
  const at = ringPoint(0, y0 + h * 0.5), n = skullNormal(at).setY(0).normalize();
  parts.push(rosette(at.clone().addScaledVector(n, 0.012), n, UP, simple ? 6 : 10, () => 0.013, (k) => (k % 2 ? 0x24365c : 0x2f4a80), 0xf2c14e, 0.003));
  return finish('bakerchef', parts);
}

// Turret Crown (2,000): a gold band like a little castle's wall, eight merlons along its top each with a gold ball, a
// red velvet cap inside it over the crown of the head, and four gems round the band (ruby, emerald, sapphire, amethyst).
function castlehelm(/** @type {boolean} */ simple) {
  const segs = simple ? 16 : 32, y0 = 0.115, h = 0.032, per = segs / 8;
  const merlon = (/** @type {number} */ i) => ((i % per) > 0 && (i % per) <= per / 2 ? 0.018 : 0);
  const parts = standingBand(segs, y0, h, (i, j) => (j === 1 ? 0xe8b43a : (i % 2 ? 0xf2c14e : 0xdca838)), 0.006, merlon, simple ? 2 : 3);
  // the velvet: a dome on the skull's radii x 1.03 from the band's foot to the crown
  const vs = simple ? 10 : 18, vr = simple ? 3 : 5, th0 = Math.acos(Math.min(1, (y0 + 0.004) / SB));
  parts.push(grid(vs, vr, { wrapU: true }, (i, j) => {
    const phi = (i / vs) * Math.PI * 2, th = th0 * (1 - j / (vr - 1)) + 0.001;
    const u = new THREE.Vector3(Math.sin(th) * Math.sin(phi), Math.cos(th), -Math.sin(th) * Math.cos(phi));
    return { p: new THREE.Vector3(u.x * SA, u.y * SB, u.z * SC).multiplyScalar(1.03), c: (i % 2 ? 0xb02a3a : 0x98202f), out: u };
  }));
  [[0, 0xd8203a], [Math.PI / 2, 0x2fa84f], [Math.PI, 0x2f6fd8], [-Math.PI / 2, 0x9a4ad0]].forEach(([phi, hex]) => {
    const at = ringPoint(phi, y0 + h * 0.5), d = new THREE.Vector3(Math.sin(phi), 0, -Math.cos(phi));
    parts.push(blob(simple ? 0.008 : 0.009, simple ? 5 : 6, simple ? 3 : 4, at.addScaledVector(d, 0.014), [1, 1.25, 1], (uy) => mix(hex, 0xffffff, Math.max(0, uy) * 0.45)));
  });
  if (!simple) for (let m = 0; m < 8; m++) {
    const phi = ((m * per + per / 2 - 0.5 + 1) / segs) * Math.PI * 2, at = ringPoint(phi, y0).addScaledVector(new THREE.Vector3(Math.sin(phi), 0, -Math.cos(phi)), 0.009);
    parts.push(blob(0.0055, 5, 3, new THREE.Vector3(at.x, y0 + h + 0.018 + 0.004, at.z), [1, 1, 1], (uy) => mix(0xf6d468, 0xc8952a, Math.max(0, -uy))));
  }
  return finish('castlehelm', parts);
}

// Headphones (500): a plum headband over the head, just behind her ears, padded on top, and a round coral cup over each
// side with a soft dark cushion and a butter-yellow star on its face.
function tunephones(/** @type {boolean} */ simple) {
  const z0 = 0.04, s = Math.sqrt(1 - (z0 / SC) ** 2), n = simple ? 9 : 15, parts = [];
  const centres = [], normals = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI * 0.42 + (i / (n - 1)) * Math.PI * 0.84;
    const q = new THREE.Vector3(SA * s * Math.sin(a), SB * s * Math.cos(a), z0), nn = skullNormal(q);
    centres.push(q.clone().addScaledVector(nn, 0.013)); normals.push(nn);
  }
  parts.push(tube(centres, normals, { sides: simple ? 4 : 6, radius: (i) => (Math.abs(i - (n - 1) / 2) < n / 5 ? 0.011 : 0.0075), colour: (i, a) => (Math.abs(i - (n - 1) / 2) < n / 5 ? (Math.cos(a) > 0 ? 0x7a4a9a : 0x5a3478) : 0x4a2a68) }));
  for (const side of [-1, 1]) {
    const a = side * Math.PI * 0.42, q = new THREE.Vector3(SA * s * Math.sin(a), SB * s * Math.cos(a), z0), nn = skullNormal(q);
    const c = q.clone().addScaledVector(nn, 0.022), out = new THREE.Vector3(side, 0, 0);
    parts.push(blob(0.036, simple ? 8 : 12, simple ? 5 : 7, c, [0.55, 1, 1], (uy) => mix(0xf07a68, 0xc85048, Math.max(0, -uy) * 0.8),
      (x, y, z) => [x * (x * side < 0 ? 0.8 : 1), y, z]));
    parts.push(rosette(c.clone().addScaledVector(out, 0.021), out, UP, simple ? 5 : 10, (a2, k) => (simple || k % 2 ? 0.016 : 0.007), () => 0xf6d65a, 0xfbe68a, 0.002));
  }
  return finish('tunephones', parts);
}

// Cupcake Hat (1,100): a little cupcake seated on the crown: a pleated wrapper in pink and white stripes, a swirl of mint
// frosting in three soft tiers, sprinkles in five colours and a red cherry with its stalk on top.
function candycupcake(/** @type {boolean} */ simple) {
  const parts = [], r = 0.05, yBot = skullY(r, 0) + 0.002, yTop = yBot + 0.032, segs = simple ? 12 : 24;
  parts.push(grid(segs, 3, { wrapU: true }, (i, j) => {
    const th = (i / segs) * Math.PI * 2, rr = (j === 0 ? r - 0.006 : j === 1 ? r : r + 0.008) * (i % 2 ? 1 : 1.04);
    const x = Math.sin(th) * rr, z = -Math.cos(th) * rr, y = j === 0 ? skullY(x, z) + 0.002 : j === 1 ? yBot + 0.012 : yTop;
    return { p: new THREE.Vector3(x, y, z), c: i % 2 ? 0xf8f2f4 : 0xf08ab0, out: new THREE.Vector3(x, 0, z) };
  }));
  const prof = /** @type {[number, number][]} */ ([[r + 0.012, yTop - 0.004], [r + 0.014, yTop + 0.006], [r + 0.004, yTop + 0.014], [r + 0.002, yTop + 0.02], [r - 0.012, yTop + 0.03], [r - 0.016, yTop + 0.036], [r - 0.03, yTop + 0.046], [0.002, yTop + 0.06]]);
  const rows = simple ? [prof[0], prof[1], prof[3], prof[5], prof[7]] : prof, fs = simple ? 12 : 24;
  parts.push(grid(fs, rows.length, { wrapU: true }, (i, j) => {
    const th = (i / fs) * Math.PI * 2, [rr0, y0] = rows[j], rr = rr0 * (1 + 0.04 * Math.cos(3 * th + j)), x = Math.sin(th) * rr, z = -Math.cos(th) * rr;
    return { p: new THREE.Vector3(x, y0 + 0.003 * Math.sin(th + j), z), c: j % 2 ? 0xb8ecd4 : 0x98dcc0, out: j === rows.length - 1 ? UP : new THREE.Vector3(x, 0.4, z) };
  }));
  const SPRINKLE = [0xf6d65a, 0xf27060, 0xffffff, 0x9a6ad0, 0x4fb8e0];
  for (let k = 0; k < (simple ? 6 : 14); k++) {
    const th = k * 2.4, j = 1 + (k % 4), [rr, y] = prof[Math.min(prof.length - 2, j + 1)];
    const sp = box(0.0028, 0.0028, 0.009, SPRINKLE[k % 5]).rotateX(0.5 + k).rotateY(th + k * 0.7);
    parts.push(sp.translate(Math.sin(th) * (rr + 0.002), y + 0.002, -Math.cos(th) * (rr + 0.002)));
  }
  const cy = yTop + 0.06 + 0.012;
  parts.push(blob(0.013, simple ? 6 : 8, simple ? 4 : 6, new THREE.Vector3(0, cy, 0), [1, 0.95, 1], (uy) => mix(0xe82a3a, 0xa81a2a, Math.max(0, -uy))));
  parts.push(box(0.0025, 0.022, 0.0025, 0x5a8a32).rotateZ(-0.3).translate(0.003, cy + 0.017, 0));
  return finish('candycupcake', parts);
}

export const SHOP_HATS = Object.freeze({ harbourcap, peakbobble, gardenbonnet, bakerchef, castlehelm, tunephones, candycupcake });
// Hagrid's lift for each (foundhead.js henHat): [lift, dome].
export const SHOP_HEN_HATS = Object.freeze({ harbourcap: [0.056, true], peakbobble: [0.056, true], gardenbonnet: [0.025], bakerchef: [0.025], castlehelm: [0.025], tunephones: [0.025], candycupcake: [0.025] });

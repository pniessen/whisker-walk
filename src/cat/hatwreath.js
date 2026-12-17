import * as THREE from 'three';
import { rgb, shade, skullY, drape, orient, tube, grid, blob, finish } from './hatfit.js';

// THE TWO WREATH HATS, the Flower Crown ('crown') and the Leaf Crown
// ('leafcrown'), out of hats.js: the ring on top of the head, the flowers and
// the leaves. hats.js builds them through its BUILD table like any other hat.
const PRIZE_LEAF = [0x3f9e4d, 0x6cc070, 0x2f7d3e];
const TWIG = 0x6b4a2a;
const FLOWERS = [[0xf2a0c0, 0xf2c14e], [0xf2e04e, 0xe0862e], [0xffffff, 0xf2c14e]]; // [petal, centre]

// THE WREATH (polish-crown, 2026-11-06). The flower and leaf crowns used to
// ride a band round the head at the brow (front 0.12): on the home stage,
// whose camera looks down on a sitting cat, and at phone size the band and
// its leaves lay across the brow and the tops of the eyes and read as green
// goggles. They now sit ON TOP of the head like a wreath: a ring draped on the
// skull round (0, cz), WREATH.rx across (between the ears) and rz long, so its
// front is high on the forehead (y ~0.17, the eyes top out at 0.071) and its
// back tips down behind the ears, as a laurel is worn.
export const WREATH = { cz: 0.03, rx: 0.07, rz: 0.125 };
// The skull point under the wreath at parameter a (0 front, +pi/2 the +x side,
// pi the back), `out` along the skull normal there. Returns [point, normal].
function wreathAt(/** @type {number} */ a, out = 0) {
  const x = WREATH.rx * Math.sin(a), z = WREATH.cz - WREATH.rz * Math.cos(a);
  return drape(new THREE.Vector3(x, skullY(x, z), z), out);
}
// Even spacing along the ring: s in [0, 1) of the way round (0 the front,
// increasing toward +x) to the parameter a (a table of the draped ring's length).
const WREATH_ARC = (() => {
  const N = 720, len = [0];
  let prev = wreathAt(0)[0];
  for (let i = 1; i <= N; i++) {
    const p = wreathAt((i / N) * Math.PI * 2)[0];
    len.push(len[i - 1] + p.distanceTo(prev)); prev = p;
  }
  return { N, len, total: len[N] };
})();
function wreathParam(/** @type {number} */ s) {
  const { N, len, total } = WREATH_ARC;
  const want = (((s % 1) + 1) % 1) * total;
  let lo = 0, hi = N;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (len[m] <= want) lo = m; else hi = m; }
  const f = (want - len[lo]) / (len[hi] - len[lo] || 1);
  return ((lo + f) / N) * Math.PI * 2;
}
// A frame on the ring at s: the point, the skull normal, the ring's direction
// of travel (toward +x at the front) and `inward` (across the ring, toward its
// middle on top of the head).
function wreathFrame(/** @type {number} */ s, out = 0) {
  const a = wreathParam(s);
  const [p, n] = wreathAt(a, out);
  const t = wreathAt(a + 1e-3, out)[0].sub(wreathAt(a - 1e-3, out)[0]);
  t.addScaledVector(n, -t.dot(n)).normalize();
  const inward = new THREE.Vector3().crossVectors(n, t).normalize();
  const mid = new THREE.Vector3(0, p.y, WREATH.cz);
  if (inward.dot(mid.sub(p)) < 0) inward.negate();
  return { p, n, t, inward };
}
function wreathRing(/** @type {number} */ segs, /** @type {number} */ out) {
  const centres = [], normals = [];
  for (let i = 0; i < segs; i++) {
    const { p, n } = wreathFrame(i / segs, out);
    centres.push(p); normals.push(n);
  }
  return { centres, normals };
}

// One flower lying on the skull at s of the way round the wreath: five petals
// (each a low lens) round a domed centre, facing out of the head.
// polish-startpad: `tilt` (radians) turns the whole flower outward about the
// ring's direction, pivoting near its outer edge (which stays on the skull)
// so its inner edge rests up on the vine: from side-on it shows its face.
/** @param {number} s @param {readonly THREE.ColorRepresentation[]} colours @param {number} size @param {boolean} simple */ function flower(s, [petalHex, centreHex], size, simple, tilt = 0) {
  const { p: c, n, inward: up } = wreathFrame(s);
  const phi = s * Math.PI * 2;
  const side = new THREE.Vector3().crossVectors(up, n).normalize();
  const parts = [];
  const rim = simple ? 4 : 6;
  const petalDark = shade(petalHex, 0.85);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + phi * 0.7;
    const dir = up.clone().multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a));
    const across = new THREE.Vector3().crossVectors(n, dir);
    const mid = c.clone().addScaledVector(dir, size * 0.55);
    // a lens: rim on the skull at 7 mm, crest at 10 mm; the rim's points
    // round the petal's outline, each draped so the petal follows the head
    const pos = [], cols = [], idx = [];
    const [crest] = drape(mid, 0.0105);
    pos.push(crest); cols.push(rgb(petalHex));
    for (let m = 0; m < rim; m++) {
      const b = (m / rim) * Math.PI * 2;
      const q = mid.clone().addScaledVector(dir, Math.cos(b) * size * 0.5).addScaledVector(across, Math.sin(b) * size * 0.3);
      // polish-catlight: the petal tips cup up, so a flower lying on top of
      // the head still has some height from exactly side-on
      // (a petal pointing forward lifts less: it must not reach toward the face)
      const [pq] = drape(q, 0.0068 + FLOWER_CUP * Math.max(0, Math.cos(b)) * (dir.z < 0 ? 0.4 : 1));
      pos.push(pq); cols.push(Math.cos(b) < -0.3 ? petalDark : rgb(petalHex));
    }
    for (let m = 0; m < rim; m++) idx.push(0, 1 + m, 1 + ((m + 1) % rim));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos.flatMap((v) => [v.x, v.y, v.z])), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cols.flatMap((cc) => [cc.r, cc.g, cc.b])), 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    parts.push(orient(g, [[0, n]]));
  }
  const [cc] = drape(c, 0.009);
  const centre = blob(size * 0.32, simple ? 4 : 5, simple ? 2 : 3, new THREE.Vector3(), [1, 0.55, 1], centreHex);
  // turn the squashed ball to face out of the head
  centre.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n));
  centre.translate(cc.x, cc.y, cc.z);
  parts.push(centre);
  if (tilt) {
    // the turn that takes n toward the outside of the ring (-up)
    let q = new THREE.Quaternion().setFromAxisAngle(side, tilt);
    if (n.clone().applyQuaternion(q).dot(up) > 0) q = new THREE.Quaternion().setFromAxisAngle(side, -tilt);
    const pivot = c.clone().addScaledVector(up, -size * FLOWER_PIVOT);
    const m = new THREE.Matrix4().makeTranslation(pivot.x, pivot.y, pivot.z)
      .multiply(new THREE.Matrix4().makeRotationFromQuaternion(q))
      .multiply(new THREE.Matrix4().makeTranslation(-pivot.x, -pivot.y, -pivot.z));
    for (const g of parts) g.applyMatrix4(m);
  }
  return parts;
}

// Flower Crown: a twisted green vine round the wreath on top of the head,
// seven flowers along it: five across the front of the crown and two at the
// back, where the walk camera sees them (s: the share of the way round).
const FLOWER_AT = [0, 0.095, -0.095, 0.185, -0.185, 0.4, -0.4];
const FLOWER_SIZE = 0.044;
const FLOWER_CUP = 0.014; // how far a petal's tip lifts off the skull (polish-catlight 0.011; polish-startpad 0.014)
// polish-startpad: the two side flowers (s +-0.185) tilt 25 degrees outward so
// a side view sees a face, not an edge; the rest lie on the skull as before.
const FLOWER_TILT = [0, 0, 0, 0.44, 0.44, 0, 0];
const FLOWER_PIVOT = 0.8; // the tilt's hinge: this share of `size` out from the centre
export function crown(/** @type {boolean} */ simple) {
  const segs = simple ? 16 : 28, sides = simple ? 4 : 5, tubeR = 0.0068;
  const { centres, normals } = wreathRing(segs, 0.0064);
  const twists = 14;
  const vine = tube(centres, normals, {
    closed: true, sides,
    radius: (i, a) => tubeR * (1 + 0.18 * Math.cos(2 * (a + (twists * i * Math.PI * 2) / segs))),
    colour: (i, a) => (Math.cos(2 * (a + (twists * i * Math.PI * 2) / segs)) > 0 ? PRIZE_LEAF[0] : PRIZE_LEAF[2]),
  });
  const parts = [vine];
  FLOWER_AT.forEach((at, k) => parts.push(...flower(at, FLOWERS[k % 3], FLOWER_SIZE, simple, FLOWER_TILT[k])));
  return finish('crown', parts);
}

// Leaf Crown: laurel. A brown twig round the wreath on top of the head, and
// twenty pointed leaves lying on it in two overlapping rows, ten a side, each
// leaf's stem on the twig and the leaf running back from it toward the nape.
// The inner row lies on the top of the head, the outer row droops outward
// over the twig. (Before polish-crown it rode a band at the brow, front 0.12,
// and its lower leaves came down to the eyes: green goggles on the stage.) The
// leaves run all round: the last pair's stems a short V apart at the back.
// polish-catlight (Pass 10): from exactly side-on the leaves lay flat on the
// skull and the wreath read as a line. Each leaf now curls higher toward its
// tip (curl) and stands its far edge up off the twig (stand), so the wreath has
// a ~2.5 cm profile from the side. Same leaves, same triangles.
export const LAUREL = { perSide: 10, from: 0.01, step: 0.0485, len: 0.064, width: 0.028, rowOff: 0.003, slant: 0.42, curl: 0.019, stand: 0.007 };
/** @param {number} s @param {number} side @param {number} row @param {THREE.ColorRepresentation} hex @param {boolean} simple */ function leaf(s, side, row, hex, simple) {
  const { p: c0, n: n0, t, inward } = wreathFrame(s);
  // the ring's direction toward the back on this side
  const back = t.clone().multiplyScalar(side);
  const dir = back.clone().multiplyScalar(Math.cos(LAUREL.slant)).addScaledVector(inward, row * Math.sin(LAUREL.slant)).normalize();
  const across = new THREE.Vector3().crossVectors(n0, dir).normalize();
  // the stem on the twig, the leaf running back from it
  const mid = c0.clone().addScaledVector(inward, row * LAUREL.rowOff).addScaledVector(dir, LAUREL.len * 0.5);
  const nu = simple ? 4 : 6, lift = row > 0 ? 0.002 : 0;
  const light = shade(hex, 1.12), dark = shade(hex, 0.82);
  // the leaf's edge away from the twig (toward `inward` for the inner row,
  // away from it for the outer) is the one that stands up
  const far = Math.sign(across.dot(inward)) * row || 1;
  return grid(nu, 3, {}, (i, j) => {
    const u = (i / (nu - 1)) * 2 - 1;        // -1 stem .. 1 tip
    const w = j - 1;                          // -1, 0 (midrib), 1
    const half = (LAUREL.width / 2) * Math.max(0, 1 - u * u) ** 0.8 * (1 - 0.25 * u);
    const q = mid.clone().addScaledVector(dir, (u * LAUREL.len) / 2).addScaledVector(across, w * half);
    // each leaf curls up off the head toward its tip, so the wreath has some
    // height and reads from the front, not only from above
    const curl = LAUREL.curl * ((u + 1) / 2) ** 2;
    const stand = LAUREL.stand * Math.max(0, w * far) * (0.4 + 0.6 * (u + 1) / 2);
    const [p, n] = drape(q, (w === 0 ? 0.0075 : 0.004) + lift + curl + stand);
    return { p, c: w === 0 ? light : (w > 0 ? hex : dark), out: n };
  });
}
export function leafcrown(/** @type {boolean} */ simple) {
  const segs = simple ? 14 : 28, sides = simple ? 4 : 5;
  const { centres, normals } = wreathRing(segs, 0.006);
  const twig = tube(centres, normals, {
    closed: true, sides, radius: () => 0.0052,
    colour: (i, a) => (Math.cos(a) > 0 ? TWIG : shade(TWIG, 0.75)),
  });
  const parts = [twig];
  for (const side of [-1, 1]) {
    for (let k = 0; k < LAUREL.perSide; k++) {
      const at = side * (LAUREL.from + k * LAUREL.step);
      parts.push(leaf(at, side, k % 2 ? -1 : 1, PRIZE_LEAF[(k + (side > 0 ? 1 : 0)) % 3], simple));
    }
  }
  return finish('leafcrown', parts);
}


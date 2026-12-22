// Granite Valley: fur for Bramwell, second try. His coat is SMOOTH: round, soft-shaded body pieces whose fur is painted into the surface (a texture of many short fine strokes in lighter and darker brown, laid down
// the body: down the back, out along the arms, round the belly), a vertex-colour grade that makes the back darker and the belly lighter, and only a few soft real tufts (three-sided, drooping, blended into the body's
// shading) that break the outline at the cheeks, elbows, nape, crown and seat. Our own coat; no random number (hash01), no clock.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';

const _c = new THREE.Color(), _d = new THREE.Color();
const W = 1024, H = 512, PLAIN = 0.006, CALM = { x: 24, y: 2, w: 200, h: 80 }; // the stroke picture; its top-left corner stays plain white, where the eyes, pads and tufts point their uv

/** The fur picture: a warm pale-brown ground with very many fine, short and long strokes only a little lighter or darker than it (at most 12% below, about 8% on the upper part, the back and head), each fading out at both ends, most running down the picture (down the body); the poles of the picture fade to plain. A calm patch (calm()) holds the muzzle's even finer coat. Same every time. Null where there is no canvas (tests). */
export function furTexture() {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  if (!g || !g.createLinearGradient(0, 0, 1, 1)) return null; // (no canvas, or a stand-in with no gradients: the plain coat)
  const BASE = [222, 208, 196];
  g.fillStyle = `rgb(${BASE})`;
  g.fillRect(0, 0, W, H);
  g.lineCap = 'round';
  const stroke = (/** @type {number} */ i, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ len, /** @type {number} */ k, /** @type {number} */ wid) => {
    const lean = (hash01(i, 4, 14) - 0.5) * 0.5, bend = (hash01(i, 5, 15) - 0.5) * 8, light = hash01(i, 6, 16) < 0.5, tone = 0.5 + hash01(i, 7, 17) * 0.5;
    const edge = Math.min(1, Math.min(y, H - y) / 40), amt = k * tone * edge; // fades towards the poles of the picture
    const m = light ? 1 + amt : 1 - amt, rgb = BASE.map((v) => Math.min(255, v * m | 0)).join(',');
    for (const dx of [-W, 0, W]) { // wraps round the body
      const x0 = x + dx, x1 = x0 + lean * len;
      if (Math.max(x0, x1) < -4 || Math.min(x0, x1) > W + 4) continue;
      const gr = g.createLinearGradient(x0, y, x1, y + len); // fades out at both ends
      gr.addColorStop(0, `rgba(${rgb},0)`); gr.addColorStop(0.35, `rgba(${rgb},0.9)`); gr.addColorStop(0.7, `rgba(${rgb},0.9)`); gr.addColorStop(1, `rgba(${rgb},0)`);
      g.strokeStyle = gr; g.lineWidth = wid;
      g.beginPath(); g.moveTo(x0, y); g.quadraticCurveTo(x0 + bend, y + len / 2, x1, y + len); g.stroke();
    }
  };
  for (let i = 0; i < 18000; i++) { // twice as many, half as wide; lengths and gaps mixed
    const y = hash01(i, 2, 12) * H, len = hash01(i, 3, 13) < 0.3 ? 30 + hash01(i, 9, 19) * 30 : 8 + hash01(i, 9, 19) * 22;
    stroke(i, hash01(i, 1, 11) * W, y, len, 0.08 + 0.04 * Math.min(1, y / (H * 0.6)), 0.45 + hash01(i, 8, 18) * 0.85);
  }
  g.fillStyle = `rgb(${BASE})`; // the calm patch: the same ground, a few faint short strokes
  g.fillRect(CALM.x, CALM.y, CALM.w, CALM.h);
  g.save(); g.beginPath(); g.rect(CALM.x, CALM.y, CALM.w, CALM.h); g.clip();
  for (let i = 0; i < 260; i++) stroke(30000 + i, CALM.x + hash01(i, 1, 41) * CALM.w, CALM.y + 10 + hash01(i, 2, 42) * (CALM.h - 30), 6 + hash01(i, 3, 43) * 12, 0.05, 0.45 + hash01(i, 8, 48) * 0.5);
  g.restore();
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 14, 10);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = 4;
  return t;
}

let _mat = /** @type {THREE.Material | null} */ (null);
/** Bramwell's one lit material: vertex colours times the stroke picture (where there is a canvas). */
export const furMaterial = () => (_mat ??= litMaterial(0xffffff, { vertexColors: true, roughness: 0.95, map: furTexture() }));

/** Points every uv of a piece at the plain corner of the picture (eyes, pads, soles, nose, tufts): no strokes on them. Returns it. */
export function plain(/** @type {THREE.BufferGeometry} */ g) {
  const n = g.attributes.position.count, uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { uv[i * 2] = PLAIN; uv[i * 2 + 1] = 1 - PLAIN; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

/** Points a piece's uv into the calm patch of the picture (the muzzle and chin: an even, finer coat). In place; returns it. */
export function calm(/** @type {THREE.BufferGeometry} */ g) {
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (CALM.x + 6 + uv.getX(i) * (CALM.w - 12)) / W, 1 - (CALM.y + 4 + (1 - uv.getY(i)) * (CALM.h - 8)) / H);
  return g;
}

/** Grades a painted piece by where its surface faces: `top` where it faces up, `bottom` where it faces down (the belly), with a little of `bottom` forward as well (the chest). In place; returns it. */
export function grade(/** @type {THREE.BufferGeometry} */ g, /** @type {number} */ top, /** @type {number} */ bottom, fore = 0.25) {
  const nor = g.attributes.normal, col = g.attributes.color;
  _c.setHex(top); _d.setHex(bottom);
  for (let i = 0; i < col.count; i++) {
    const k = Math.min(1, Math.max(0, (nor.getY(i) * 0.9 - nor.getZ(i) * fore + 0.3) / 1.0)), s = k * k * (3 - 2 * k);
    col.setXYZ(i, _d.r + (_c.r - _d.r) * s, _d.g + (_c.g - _d.g) * s, _d.b + (_c.b - _d.b) * s);
  }
  return g;
}

/** @typedef {{ az: number, el: number, len: number, flow: number[], hex: number }} Tuft */
/** Soft tufts on an ellipsoid (centre c, radii r): each a three-sided, drooping lock of nine triangles, its root sunk in the body, its shading blended with the body's normal there so it melts into the surface.
 *  `az` 0 faces +z, 1.57 is +x; `el` is the elevation; `flow` is the way it leans (plus a little droop). One non-indexed geometry. */
export function tufts(/** @type {number[]} */ c, /** @type {number[]} */ r, /** @type {Tuft[]} */ list) {
  const /** @type {number[]} */ pos = [], /** @type {number[]} */ nor = [], /** @type {number[]} */ col = [], /** @type {number[]} */ uvs = [], tmp = new THREE.Vector3();
  list.forEach((t, k) => {
    const nx = Math.cos(t.el) * Math.sin(t.az), ny = Math.sin(t.el), nz = Math.cos(t.el) * Math.cos(t.az);
    const n = new THREE.Vector3(nx / r[0], ny / r[1], nz / r[2]).normalize();
    const p = new THREE.Vector3(c[0] + r[0] * nx, c[1] + r[1] * ny, c[2] + r[2] * nz).addScaledVector(n, -0.04);
    const d = new THREE.Vector3(...t.flow).normalize().addScaledVector(n, 0.45).normalize();
    const s = new THREE.Vector3().crossVectors(n, d); if (s.lengthSq() < 1e-6) s.set(1, 0, 0); s.normalize();
    const q = new THREE.Vector3().crossVectors(d, s).normalize(); // thickness axis
    const wid = t.len * (0.55 + hash01(k, 1, 31) * 0.15), len = t.len * (0.75 + hash01(k, 2, 32) * 0.25);
    const mid = p.clone().addScaledVector(d, len * 0.5), tip = p.clone().addScaledVector(d, len).addScaledVector(DROOP, len * 0.3);
    const ring = (/** @type {THREE.Vector3} */ o, /** @type {number} */ w) => [0, 1, 2].map((j) => { const a = j * 2.094 + 0.5; return o.clone().addScaledVector(s, Math.cos(a) * w).addScaledVector(q, Math.sin(a) * w * 0.55); });
    const V = [...ring(p, wid), ...ring(mid.addScaledVector(DROOP, len * 0.1), wid * 0.85)], T = tip;
    // 3 base verts (0-2) and 3 mid verts (3-5): a tapered tube whose mid ring closes into the tip
    const faces = [[0, 1, 4], [0, 4, 3], [1, 2, 5], [1, 5, 4], [2, 0, 3], [2, 3, 5]];
    _c.setHex(t.hex);
    const put = (/** @type {THREE.Vector3} */ v, /** @type {number} */ shade, /** @type {THREE.Vector3} */ rad, /** @type {number} */ u, /** @type {number} */ along) => {
      pos.push(v.x, v.y, v.z); uvs.push(0.3 + k * 0.013 + u * 0.05, 0.6 - along * 0.14); // strokes down the tuft, like the body next to it
      tmp.copy(rad).multiplyScalar(0.35).addScaledVector(n, 0.75).addScaledVector(d, 0.2).normalize(); nor.push(tmp.x, tmp.y, tmp.z);
      col.push(Math.min(1, _c.r * shade), Math.min(1, _c.g * shade), Math.min(1, _c.b * shade));
    };
    const radial = V.map((v, i) => v.clone().sub(i < 3 ? p : mid).normalize());
    const out = (/** @type {number[]} */ f) => { // wind each face to look outward (away from the root axis)
      const a = V[f[0]], b = V[f[1]], e = V[f[2]], cn = new THREE.Vector3().crossVectors(b.clone().sub(a), e.clone().sub(a)), ctr = a.clone().add(b).add(e).multiplyScalar(1 / 3).sub(p);
      return cn.dot(ctr) < 0 ? [f[0], f[2], f[1]] : f;
    };
    faces.forEach((f) => out(f).forEach((i) => put(V[i], i < 3 ? 0.9 : 1, radial[i], i % 3, i < 3 ? 0 : 0.5)));
    [[3, 4], [4, 5], [5, 3]].forEach(([a, b]) => {
      const cn = new THREE.Vector3().crossVectors(V[a].clone().sub(T), V[b].clone().sub(T)), flip = cn.dot(V[a].clone().add(V[b]).multiplyScalar(0.5).sub(mid)) < 0;
      [flip ? b : a, flip ? a : b].forEach((i) => put(V[i], 1, radial[i], i % 3, 0.5));
      put(T, 1, d, 1, 1);
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return g;
}
const DROOP = new THREE.Vector3(0, -1, 0);

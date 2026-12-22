// Granite Valley: real granite boulders. Each big rock is its own irregular rounded shape (a few flat-cut faces, bumps at three sizes), with long cracks cut into it and
// fine pale and dark grain and small lichen speckles painted INTO the rock's own surface (a shader reads a small tiling grain picture; the vertices say where the lichen is
// thick: on the shaded side and low down, thinning out towards the sunny top). One merged mesh, no extra light, no collider, no random number (hash01 of the rock's place only).
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { litMaterial } from '../render/materials.js';
import { hash01 } from './hashmath.js';

const TEX = 128;
/** One tile of grain: r = pale/dark grain, g = the lichen threshold (small blobs), b = which lichen (the rare high ones are rust orange). Pure arithmetic: the same picture every time. */
export function grainPixels() {
  const px = new Uint8Array(TEX * TEX * 4);
  const lat = (/** @type {number} */ i, /** @type {number} */ j, /** @type {number} */ P, /** @type {number} */ s) => hash01(((i % P) + P) % P, ((j % P) + P) % P, s);
  const tile = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ P, /** @type {number} */ s) => {
    const u = (x / TEX) * P, v = (y / TEX) * P, i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j;
    const a = fu * fu * (3 - 2 * fu), b = fv * fv * (3 - 2 * fv);
    return (lat(i, j, P, s) * (1 - a) + lat(i + 1, j, P, s) * a) * (1 - b) + (lat(i, j + 1, P, s) * (1 - a) + lat(i + 1, j + 1, P, s) * a) * b;
  };
  for (let y = 0; y < TEX; y++) for (let x = 0; x < TEX; x++) {
    const k = (y * TEX + x) * 4;
    const grain = 0.5 * hash01(x, y, 5) + 0.3 * tile(x, y, 48, 6) + 0.2 * tile(x, y, 16, 7);
    const blob = 0.35 * hash01(x, y, 8) + 0.4 * tile(x, y, 40, 9) + 0.25 * tile(x, y, 14, 10);
    px[k] = Math.round(grain * 255); px[k + 1] = Math.round(Math.min(1, blob * 1.25 - 0.05) * 255); px[k + 2] = Math.round(hash01(x, y, 11) * 255); px[k + 3] = 255;
  }
  return px;
}

/** The granite material: vertex colours for the rock's own tone, plus the grain, the cracks' dark and the lichen painted in the fragment shader. */
export function graniteRockMaterial() {
  const tex = new THREE.DataTexture(grainPixels(), TEX, TEX, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  const mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.92 });
  mat.userData.grain = tex;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.tGrain = { value: tex };
    sh.vertexShader = `attribute float aMark;\nattribute vec3 aCr;\nattribute vec3 aAl;\nvarying vec2 vGUv;\nvarying float vMark;\nvarying vec3 vCr;\nvarying vec3 vAl;\n${sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGUv = uv; vMark = aMark; vCr = aCr; vAl = aAl;')}`;
    sh.fragmentShader = `uniform sampler2D tGrain;\nvarying vec2 vGUv;\nvarying float vMark;\nvarying vec3 vCr;\nvarying vec3 vAl;\n${sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      vec4 gr = texture2D(tGrain, vGUv);
      float far = smoothstep(0.6, 2.2, fwidth(vGUv.x) * ${TEX}.0);
      float grain = mix(gr.r, 0.5, far);
      diffuseColor.rgb *= 0.78 + 0.44 * grain;
      diffuseColor.rgb *= mix(1.0 - 0.34 * step(gr.r, 0.17) + 0.26 * step(0.83, gr.r), 1.0, far);
      float cover = min(1.0, vMark * 1.6);
      float lich = mix(1.0 - smoothstep(cover - 0.05, cover, gr.g), cover * 0.9, far);
      vec3 sage = mix(vec3(0.20, 0.27, 0.13), vec3(0.34, 0.41, 0.22), gr.r);
      vec3 rust = vec3(0.55, 0.19, 0.035);
      float core = (1.0 - smoothstep(cover * 0.2, cover * 0.45, gr.g)) * step(0.4, gr.b);
      vec3 lc = mix(sage, rust, mix(core, 0.06, far));
      diffuseColor.rgb = mix(diffuseColor.rgb, lc, lich * 0.92);
      vec3 cw = vAl * (0.034 + (gr.r - 0.5) * 0.014) + 0.0001;
      float crack = max(max(1.0 - smoothstep(0.0, cw.x, abs(vCr.x)), 1.0 - smoothstep(0.0, cw.y, abs(vCr.y))), 1.0 - smoothstep(0.0, cw.z, abs(vCr.z)));
      diffuseColor.rgb *= 1.0 - 0.78 * crack;`)}`;
  };
  return mat;
}

/** Smooth 3-D value noise from hash01 (0..1). */
function vn(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ s) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), fx = x - i, fy = y - j, fz = z - k;
  const a = fx * fx * (3 - 2 * fx), b = fy * fy * (3 - 2 * fy), c = fz * fz * (3 - 2 * fz);
  const h = (/** @type {number} */ di, /** @type {number} */ dj, /** @type {number} */ dk) => hash01(i + di + (j + dj) * 31.7, k + dk, s);
  const l = (/** @type {number} */ p, /** @type {number} */ q, /** @type {number} */ t) => p + (q - p) * t;
  return l(l(l(h(0, 0, 0), h(1, 0, 0), a), l(h(0, 1, 0), h(1, 1, 0), a), b), l(l(h(0, 0, 1), h(1, 0, 1), a), l(h(0, 1, 1), h(1, 1, 1), a), b), c);
}
const sstep = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** @typedef {{ detail?: number, squash?: number, cracks?: number, lichen?: number, hex: number, tone?: number }} RockOpts */
/**
 * One granite boulder at (x, y, z), radius r (salted by `salt`): { geometry } with position, normal, uv, color and aMark (lichen thickness 0..1), aCr and aAl (each crack's signed distance and how far it runs).
 * @param {number} x @param {number} y @param {number} z @param {number} r @param {number} salt @param {RockOpts} o
 */
export function graniteBoulder(x, y, z, r, salt, o) {
  const { detail = 4, squash = 0.78, cracks = 3, lichen = 1, tone = 0 } = o;
  /** @type {THREE.BufferGeometry} */ let g = new THREE.IcosahedronGeometry(1, detail);
  g.deleteAttribute('normal'); g.deleteAttribute('uv');
  g = mergeVertices(g, 1e-4);
  const pos = g.attributes.position, n = pos.count;
  const sx = 0.84 + hash01(x, z, salt + 1) * 0.16, sz = 0.84 + hash01(x, z, salt + 2) * 0.16, ox = hash01(x, z, salt + 3) * 40, oz = hash01(x, z, salt + 4) * 40;
  const cuts = Array.from({ length: 3 }, (_, k) => { // flat-cut faces: the rock is blocky under its rounding
    const a = hash01(x, z, salt + 10 + k) * 6.283, b = (hash01(x, z, salt + 20 + k) - 0.3) * 1.5;
    const L = Math.hypot(Math.cos(a), b, Math.sin(a));
    return { nx: Math.cos(a) / L, ny: b / L, nz: Math.sin(a) / L, c: 0.62 + hash01(x, z, salt + 30 + k) * 0.12 };
  });
  const seams = Array.from({ length: cracks }, (_, k) => {
    const a = hash01(x, z, salt + 40 + k) * 6.283, b = (hash01(x, z, salt + 50 + k) - 0.5) * 1.6;
    const L = Math.hypot(Math.cos(a), b, Math.sin(a));
    return { nx: Math.cos(a) / L, ny: b / L, nz: Math.sin(a) / L, o: (hash01(x, z, salt + 60 + k) - 0.5) * 0.6, w: 0.07 + hash01(x, z, salt + 70 + k) * 0.04 };
  });
  /** @type {number[]} */ const crack = new Array(n).fill(0);
  const cr = new Float32Array(n * 3).fill(9), al = new Float32Array(n * 3);
  const dirs = [];
  for (let i = 0; i < n; i++) {
    const dx = pos.getX(i), dy = pos.getY(i), dz = pos.getZ(i);
    dirs.push([dx, dy, dz]);
    let rad = 0.88 + 0.2 * (vn(dx * 1.2 + ox, dy * 1.2, dz * 1.2 + oz, salt) - 0.5) * 2 + 0.07 * (vn(dx * 3 + ox, dy * 3, dz * 3 + oz, salt + 1) - 0.5) * 2 + 0.02 * (vn(dx * 8 + ox, dy * 8, dz * 8 + oz, salt + 2) - 0.5) * 2;
    for (const c of cuts) { // a smooth minimum with each flat face
      const d = dx * c.nx + dy * c.ny + dz * c.nz;
      if (d > 0.05) { const lim = c.c / d, h = Math.max(0.12 - Math.abs(lim - rad), 0) / 0.12; rad = Math.min(rad, lim) - h * h * 0.03; }
    }
    let ck = 0;
    for (let s = 0; s < seams.length; s++) {
      const m = seams[s], sq = dx * m.nx + dy * m.ny + dz * m.nz - m.o + (vn(dx * 4 + ox, dy * 4, dz * 4 + oz, salt + 80 + s) - 0.5) * 0.3, q = Math.abs(sq);
      const along = sstep(0.28, 0.5, vn(dx * 1.8 + ox + s * 9, dy * 1.8, dz * 1.8 + oz, salt + 90 + s)); // each crack runs a good way, then closes
      ck = Math.max(ck, (1 - Math.min(1, q / m.w)) * along); cr[i * 3 + s] = sq; al[i * 3 + s] = along;
    }
    crack[i] = ck;
    rad *= 1 - 0.09 * ck * ck;
    pos.setXYZ(i, dx * rad * sx * r, dy * rad * squash * r, dz * rad * sz * r);
  }
  g.computeVertexNormals();
  const nor = g.attributes.normal;
  const col = new Float32Array(n * 3), mark = new Float32Array(n);
  const base = new THREE.Color(o.hex);
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const [dx, dy, dz] = dirs[i], nx = nor.getX(i), ny = nor.getY(i), nz = nor.getZ(i);
    const warm = vn(dx * 2 + ox, dy * 2, dz * 2 + oz, salt + 100) - 0.5; // bands of warmer and cooler stone
    c.copy(base).offsetHSL(warm * 0.025, warm * 0.04, tone * 0.05 + (vn(dx * 5 + ox, dy * 5, dz * 5 + oz, salt + 101) - 0.5) * 0.09);
    const shade = Math.min(1, Math.max(0, 0.6 - nz * 0.25 - nx * 0.15 - ny * 0.15)); // the side towards the wall (north) and the west is shaded
    const low = 1 - sstep(0.1, 0.9, (dy + 0.2) / 1.2 + 0.35 * (dy + 0.2));
    const clump = sstep(0.3, 0.58, vn(dx * 3.2 + ox, dy * 3.2, dz * 3.2 + oz, salt + 110) + (vn(dx * 9 + ox, dy * 9, dz * 9 + oz, salt + 111) - 0.5) * 0.35);
    const top = sstep(0.45, 0.95, ny);
    const L = lichen * clump * (0.15 + 1.25 * shade) * (0.45 + 0.55 * low) * (1 - 0.8 * top) * (1 - crack[i]);
    mark[i] = Math.min(1, Math.max(0, L));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('aMark', new THREE.BufferAttribute(mark, 1));
  g.setAttribute('aCr', new THREE.BufferAttribute(cr, 3));
  g.setAttribute('aAl', new THREE.BufferAttribute(al, 3));
  const flat = g.toNonIndexed();
  g.dispose();
  const p = flat.attributes.position, uv = new Float32Array(p.count * 2);
  for (let f = 0; f < p.count; f += 3) { // each face looks along its own axis: the grain picture is laid on it (a tile is 0.7 m)
    const e1 = [p.getX(f + 1) - p.getX(f), p.getY(f + 1) - p.getY(f), p.getZ(f + 1) - p.getZ(f)], e2 = [p.getX(f + 2) - p.getX(f), p.getY(f + 2) - p.getY(f), p.getZ(f + 2) - p.getZ(f)];
    const nn = [Math.abs(e1[1] * e2[2] - e1[2] * e2[1]), Math.abs(e1[2] * e2[0] - e1[0] * e2[2]), Math.abs(e1[0] * e2[1] - e1[1] * e2[0])];
    const dom = nn[0] > nn[1] && nn[0] > nn[2] ? 0 : nn[1] > nn[2] ? 1 : 2;
    for (let a = 0; a < 3; a++) {
      const X = p.getX(f + a) + x, Y = p.getY(f + a) + y, Z = p.getZ(f + a) + z;
      const [u, v] = dom === 0 ? [Z, Y] : dom === 1 ? [X, Z] : [X, Y];
      uv[(f + a) * 2] = u / 0.7; uv[(f + a) * 2 + 1] = v / 0.7;
    }
  }
  flat.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  flat.translate(x, y, z);
  return flat;
}

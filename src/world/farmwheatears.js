import * as THREE from 'three';
import { hash01 } from './warehouselook.js';

// Farm look pass: the wheat gets its ears. The field's blades (farmparts.js wheat) end in plain points; a child sees a field
// of grass, not wheat. Here each tuft carries EAR.perTuft ears, each ONE double-sided card (two triangles) cut out by a
// drawn picture of a real ear: two ranks of overlapping plump grains, shaded light to dark, a tip grain and fine bristles
// (awns) fanning up. The cards are 0.16 m across and 0.30 m tall (bigger than life so they read from the path), stand on
// the upper end of a stalk, lean and on the ripe patches droop. The picture is raster code (no canvas, no file): 64 x 128
// texels, one per walk. One static mesh, no light, no collider, no shadow: the farm's triangle ceiling (62000) is why
// it is cards and not modelled heads (modelled ears cost 88,000 triangles).
export const EAR = Object.freeze({ perTuft: 2, wide: 0.16, tall: 0.3, tw: 64, th: 128 });

/** @param {number} c @returns {[number, number, number]} */
const rgb = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const DARK = rgb(0xa8681a), LIGHT = rgb(0xf6cf62), AWN = rgb(0xc99a48);

// The ear picture: RGBA texels, row 0 at the bottom. Metres on the card: x in -0.08..0.08, y in 0..0.3.
export function earTexels() {
  const { tw, th, wide, tall } = EAR;
  const px = new Uint8Array(tw * th * 4);
  // grains: [cx, cy, rx, ry], two ranks alternating left and right up the ear, then the tip grain
  /** @type {number[][]} */ const grains = [];
  for (let j = 0; j < 8; j++) grains.push([(j % 2 ? 1 : -1) * 0.017, 0.02 + j * 0.0235, 0.021, 0.031 - j * 0.0009]);
  grains.push([0, 0.215, 0.015, 0.03]);
  // bristles: from the upper grains, thin lines fanning up and out: [x, y, slope]
  const awns = [[-0.012, 0.19, -0.2], [0.012, 0.19, 0.2], [0, 0.23, 0], [-0.02, 0.15, -0.3], [0.02, 0.15, 0.3], [-0.006, 0.23, -0.08], [0.006, 0.23, 0.08]];
  for (let y = 0; y < th; y++) {
    for (let x = 0; x < tw; x++) {
      const mx = ((x + 0.5) / tw - 0.5) * wide, my = ((y + 0.5) / th) * tall;
      let best = -1, bt = 0;
      for (let g = 0; g < grains.length; g++) {
        const [cx, cy, rx, ry] = grains[g];
        const dx = (mx - cx) / rx, dy = (my - cy) / ry, d = dx * dx + dy * dy;
        if (d <= 1 && g >= best) { // a higher grain overlaps the lower: later wins
          best = g;
          // dark toward the rim, light at the upper left: plump
          bt = Math.max(0, Math.min(1, 0.62 - 0.4 * d - 0.28 * dx + 0.2 * dy + 0.07 * (((g * 7) % 3) - 1)));
        }
      }
      const k = (y * tw + x) * 4;
      if (best >= 0) {
        for (let c = 0; c < 3; c++) px[k + c] = Math.round(DARK[c] + (LIGHT[c] - DARK[c]) * bt);
        px[k + 3] = 255;
      } else {
        let hit = false;
        for (const [ax, ay, sl] of awns) {
          const t = my - ay;
          if (t < 0) continue;
          if (Math.abs(mx - (ax + sl * t)) < 0.0028) { hit = true; break; }
        }
        for (let c = 0; c < 3; c++) px[k + c] = AWN[c];
        px[k + 3] = hit ? 255 : 0;
      }
    }
  }
  return px;
}

/** @param {{ x: number, z: number }[]} spots the wheat's tuft spots (parts.wheatSpots) */
export function wheatEars(spots) {
  const { wide, tall, tw, th } = EAR;
  /** @type {number[]} */ const pos = [], col = [], uv = [];
  const gold = new THREE.Color(0xffffff), ripe = new THREE.Color(0xf8dca4), green = new THREE.Color(0xe9ebb0);
  const w2 = wide / 2;
  for (const s of spots) {
    const h = 0.4 + 0.12 * hash01(s.x, s.z, 23); // the stalk heights of the blades (WHEAT.hMin..hMax)
    const patch = hash01(Math.floor(s.x / 3.6), Math.floor(s.z / 3.6), 26);
    const tone = (0.9 + 0.2 * hash01(s.x, s.z, 41)) * (Math.floor(s.z / 1.9) % 2 ? 0.94 : 1);
    const c = patch < 0.3 ? green : patch > 0.72 ? ripe : gold;
    const yaw0 = hash01(s.x, s.z, 42) * Math.PI;
    for (let k = 0; k < EAR.perTuft; k++) {
      const yaw = yaw0 + k * (Math.PI / 2 + 0.4 * (hash01(s.x, s.z, 43) - 0.5));
      const ux = Math.cos(yaw), uz = Math.sin(yaw);
      const off = k === 0 ? 0 : 0.1;
      const x = s.x - uz * off, z = s.z + ux * off;
      const y = h * (k === 0 ? 1 : 0.9) - 0.02;
      const lean = (patch > 0.72 ? 0.07 : 0.03) + 0.025 * hash01(s.x, s.z, 44 + k);
      const sc = 0.9 + 0.2 * hash01(s.x, s.z, 46 + k);
      const hh = tall * sc * 0.97;
      // the quad: bottom left, bottom right, top right, top left (the head bows over: its top is shifted along u)
      const q = [
        [x - ux * w2 * sc, y, z - uz * w2 * sc], [x + ux * w2 * sc, y, z + uz * w2 * sc],
        [x + ux * (w2 * sc + lean), y + hh, z + uz * (w2 * sc + lean)], [x - ux * (w2 * sc - lean), y + hh, z - uz * (w2 * sc - lean)],
      ];
      for (const i of [0, 1, 2, 0, 2, 3]) {
        pos.push(...q[i]);
        col.push(c.r * tone, c.g * tone, c.b * tone);
        uv.push(i === 0 || i === 3 ? 0 : 1, i < 2 ? 0 : 1);
      }
    }
  }
  const nrm = new Array(pos.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeBoundingBox();
  g.computeBoundingSphere();
  const map = new THREE.DataTexture(earTexels(), tw, th, THREE.RGBAFormat);
  map.colorSpace = THREE.SRGBColorSpace;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.magFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, alphaTest: 0.45, vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }));
  // Lit by the up normal on both faces (as the blades are), so an ear seen from behind is not dark.
  const chunk = THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', '');
  m.material.onBeforeCompile = (shader) => { shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', chunk); };
  m.material.customProgramCacheKey = () => 'farm-wheat-ears-v3';
  m.name = 'wheatEars';
  m.castShadow = false;
  m.receiveShadow = true;
  Object.assign(m.userData, { noCast: true, noContactShadow: true });
  return m;
}

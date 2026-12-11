// The sitting-down sheets without a browser (a machine with no headless Chrome): a small software rasteriser draws the
// scenes of cat-sit-down-scenes.js, with the page's lights as near as plain Lambert shading gets (no rim light, no
// whisker lines). Shapes and poses are the game's own; the shading is not exactly WebGL's.
//   node tools/verify/cat-sit-down-render.mjs [outDir]
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import { join } from 'node:path';
import * as THREE from 'three';
import { DIRS, TARGET, FOV, SCENES, distanceFor, play } from './cat-sit-down-scenes.js';

const SS = 2; // samples a pixel side
const CW = 230, CH = 210, HEAD = 24, LEFT = 100;
const BG = [217, 220, 224], GROUND = [196, 201, 207];

// 5x7 letters, a row per number (5 bits)
const FONT = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 30, 17, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 30, 16, 16, 16, 31],
  F: [31, 16, 30, 16, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 14], H: [17, 17, 31, 17, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14], J: [1, 1, 1, 1, 17, 17, 14], K: [17, 18, 28, 20, 18, 17, 17],
  L: [16, 16, 16, 16, 16, 16, 31], M: [17, 27, 21, 17, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 14, 1, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 27, 17],
  X: [17, 10, 4, 4, 4, 10, 17], Y: [17, 10, 4, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31], 0: [14, 19, 21, 21, 21, 25, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 6, 8, 16, 31],
  3: [30, 1, 14, 1, 1, 1, 30], 4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14], 6: [14, 16, 30, 17, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8], 8: [14, 17, 14, 17, 17, 17, 14],
  9: [14, 17, 17, 15, 1, 1, 14], '.': [0, 0, 0, 0, 0, 12, 12], ':': [0, 12, 12, 0, 12, 12, 0], '-': [0, 0, 0, 31, 0, 0, 0], ',': [0, 0, 0, 0, 12, 4, 8], '(': [2, 4, 8, 8, 8, 4, 2], ')': [8, 4, 2, 2, 2, 4, 8],
};
function text(img, W, s, x, y, col = [34, 34, 34]) {
  for (const ch of String(s).toUpperCase()) {
    const g = FONT[ch];
    if (g) for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) if (g[r] & (16 >> c)) img.set(col, ((y + r) * W + x + c) * 3);
    x += 6;
  }
}

function png(img, W, H) {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13); head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head[8] = 8; head[9] = 2;
  const raw = Buffer.alloc((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) Buffer.from(img.buffer, y * W * 3, W * 3).copy(raw, y * (W * 3 + 1) + 1);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const LIGHTS = [[new THREE.Vector3(2, 4, -3).normalize(), 1.6], [new THREE.Vector3(-3, 2, 4).normalize(), 0.5]];
const SKY = new THREE.Color(0xffffff), FLOOR = new THREE.Color(0x8a8f99);
const encode = (c) => 255 * Math.min(1, c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

// One cell: the cat from `dir`, into img at (ox, oy).
function render(cat, dir, dist, img, W, ox, oy) {
  const w = CW * SS, h = CH * SS;
  const camera = new THREE.PerspectiveCamera(FOV, CW / CH, 0.05, 50);
  const target = new THREE.Vector3(...TARGET);
  camera.position.copy(target).addScaledVector(new THREE.Vector3(...dir).normalize(), dist);
  camera.lookAt(target);
  camera.updateMatrixWorld(true);
  cat.updateMatrixWorld(true);
  const vp = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const depth = new Float32Array(w * h).fill(Infinity), px = new Float32Array(w * h * 3);
  // the ground: where each pixel's ray meets y = 0
  const ray = new THREE.Vector3();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    ray.set(((x + 0.5) / w) * 2 - 1, 1 - ((y + 0.5) / h) * 2, 0.5).unproject(camera).sub(camera.position);
    px.set(ray.y < -1e-4 ? GROUND : BG, (y * w + x) * 3);
  }
  const p = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3(), c = new THREE.Color();
  cat.traverse((o) => {
    if (!o.isMesh) return;
    for (let q = o; q && q !== cat; q = q.parent) if (!q.visible) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!mat.visible || (mat.transparent && mat.opacity < 0.3)) return;
    const geo = o.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, col = mat.vertexColors ? geo.attributes.color : null;
    const idx = geo.index?.array, count = idx ? idx.length : pos.count;
    nm.getNormalMatrix(o.matrixWorld);
    const vert = new Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld).applyMatrix4(vp);
      if (nor) n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); else n.set(0, 1, 0);
      c.copy(mat.color ?? SKY);
      if (col) { c.r *= col.getX(i); c.g *= col.getY(i); c.b *= col.getZ(i); }
      vert[i] = [((p.x + 1) / 2) * w, ((1 - p.y) / 2) * h, p.z, n.x, n.y, n.z, c.r, c.g, c.b];
    }
    const basic = mat.isMeshBasicMaterial;
    for (let f = 0; f + 2 < count; f += 3) {
      const a = vert[idx ? idx[f] : f], b = vert[idx ? idx[f + 1] : f + 1], d = vert[idx ? idx[f + 2] : f + 2];
      const area = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]);
      if (!area) continue;
      const front = area < 0; // (screen y runs down)
      if (mat.side === THREE.FrontSide && !front) continue;
      const flip = mat.side === THREE.DoubleSide && !front ? -1 : 1;
      const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], d[0]))), x1 = Math.min(w - 1, Math.ceil(Math.max(a[0], b[0], d[0])));
      const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], d[1]))), y1 = Math.min(h - 1, Math.ceil(Math.max(a[1], b[1], d[1])));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const qx = x + 0.5, qy = y + 0.5;
        const u = ((b[0] - qx) * (d[1] - qy) - (d[0] - qx) * (b[1] - qy)) / area;
        const v = ((d[0] - qx) * (a[1] - qy) - (a[0] - qx) * (d[1] - qy)) / area;
        const s = 1 - u - v;
        if (u < 0 || v < 0 || s < 0) continue;
        const z = u * a[2] + v * b[2] + s * d[2], at = y * w + x;
        if (z >= depth[at]) continue;
        depth[at] = z;
        const mix = (k) => u * a[k] + v * b[k] + s * d[k];
        let r = mix(6), g = mix(7), bl = mix(8);
        if (!basic) {
          n.set(mix(3), mix(4), mix(5)).normalize().multiplyScalar(flip);
          const k = 0.5 + 0.5 * n.y;
          let lr = 1.1 * (FLOOR.r + (SKY.r - FLOOR.r) * k), lg = 1.1 * (FLOOR.g + (SKY.g - FLOOR.g) * k), lb = 1.1 * (FLOOR.b + (SKY.b - FLOOR.b) * k);
          for (const [l, power] of LIGHTS) { const lit = Math.max(0, n.dot(l)) * power; lr += lit; lg += lit; lb += lit; }
          r *= lr / Math.PI; g *= lg / Math.PI; bl *= lb / Math.PI;
        }
        px[at * 3] = encode(r); px[at * 3 + 1] = encode(g); px[at * 3 + 2] = encode(bl);
      }
    }
  });
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) for (let k = 0; k < 3; k++) {
    let sum = 0;
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) sum += px[((y * SS + j) * w + x * SS + i) * 3 + k];
    img[((oy + y) * W + ox + x) * 3 + k] = sum / (SS * SS);
  }
}

function sheet(file, { scen, breeds, views, frames = 8, wear = {}, label = '' }) {
  const rows = [];
  for (const breed of breeds) for (const view of views) for (const after of [false, true]) rows.push({ breed, view, after });
  const W = LEFT + frames * CW, H = HEAD + rows.length * CH;
  const img = new Uint8Array(W * H * 3);
  for (let i = 0; i < img.length; i += 3) img.set(BG, i);
  text(img, W, `Cat ${SCENES[scen].title}${label}. Each pair of rows: before (main) over after (this change).`, 6, 8);
  rows.forEach((row, ri) => {
    const top = HEAD + ri * CH;
    play({ scen, breed: row.breed, after: row.after, frames, wear }, (k, cat, sec) => {
      render(cat, DIRS[row.view], distanceFor(row.breed), img, W, LEFT + k * CW, top);
      text(img, W, k === 0 ? 'before' : `${sec.toFixed(2)} s`, LEFT + k * CW + 4, top + 4);
    });
    text(img, W, row.after ? 'after' : 'before', 6, top + CH / 2 - 14, row.after ? [10, 92, 46] : [122, 31, 31]);
    text(img, W, row.breed, 6, top + CH / 2);
    text(img, W, row.view, 6, top + CH / 2 + 14);
    img.fill(136, (top + (row.after ? CH - 1 : 0)) * W * 3, (top + (row.after ? CH - 1 : 0) + 1) * W * 3);
  });
  writeFileSync(file, png(img, W, H));
  console.log(file);
}

const out = process.argv[2] ?? 'tools/verify/cat-sit-down-pics';
mkdirSync(out, { recursive: true });
const at = (name) => join(out, `${name}.png`);
const views = ['side', 'three'];
for (const breed of ['tabby', 'digit', 'persian', 'd2']) {
  sheet(at(`down-${breed}`), { scen: 'down', breeds: [breed], views });
  sheet(at(`up-${breed}`), { scen: 'up', breeds: [breed], views });
}
sheet(at('down-hagrid-unchanged'), { scen: 'down', breeds: ['hagrid'], views });
sheet(at('down-cape'), { scen: 'down', breeds: ['tabby'], views, wear: { body: 'cape' }, label: ', cape' });
sheet(at('up-cape'), { scen: 'up', breeds: ['tabby'], views, wear: { body: 'cape' }, label: ', cape' });
sheet(at('down-raincoat'), { scen: 'down', breeds: ['digit'], views, wear: { body: 'raincoat' }, label: ', raincoat' });
sheet(at('down-wings-scarf'), { scen: 'down', breeds: ['tabby'], views, wear: { back: 'wings', neck: 'scarf' }, label: ', wings and scarf' });
sheet(at('groom-tabby'), { scen: 'groom', breeds: ['tabby'], views });
sheet(at('reduced-motion'), { scen: 'soft', breeds: ['tabby'], views, frames: 6 });
sheet(at('turnback'), { scen: 'turnback', breeds: ['tabby'], views });

// Throwaway: draws the Kwanzaa mock-up PNGs with no browser and no packages (the VM that wrote the design had neither).
//   node tools/verify/kwanzaa/render.mjs
// The two place pictures are the real Market and Old House geometry through a small software rasterizer: NO textures, shadows, fog or
// post-processing, so colours are flatter and paler than in the game. The other four are flat sketches with a 5x7 pixel font.
import { writeFileSync } from 'node:fs';
import { deflateSync, crc32 } from 'node:zlib';
import * as THREE from 'three';
import { canvasDocument } from './nodedoc.js';
import { table, candleColour, lit, SPOTS } from './table.js';

globalThis.document = canvasDocument();
const OUT = new URL('./', import.meta.url);

// ---- a picture ----
function picture(w, h, ss = 2) {
  const W = w * ss, H = h * ss;
  const px = new Uint8Array(W * H * 3), zb = new Float32Array(W * H).fill(Infinity);
  const set = (i, c) => { px[i * 3] = c[0]; px[i * 3 + 1] = c[1]; px[i * 3 + 2] = c[2]; };
  const rgb = (hex) => [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
  // a triangle in supersampled screen space; z (optional) is depth-tested
  function tri(a, b, c, col, depth = false) {
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (!area) return;
    const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), x1 = Math.min(W - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
    const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), y1 = Math.min(H - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const u = ((b[0] - x - 0.5) * (c[1] - y - 0.5) - (b[1] - y - 0.5) * (c[0] - x - 0.5)) / area;
      const v = ((c[0] - x - 0.5) * (a[1] - y - 0.5) - (c[1] - y - 0.5) * (a[0] - x - 0.5)) / area;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const i = y * W + x;
      if (depth) { const z = u * a[2] + v * b[2] + (1 - u - v) * c[2]; if (z >= zb[i]) continue; zb[i] = z; }
      set(i, col);
    }
  }
  // 2D shapes, in picture pixels
  const P = (x, y) => [x * ss, y * ss, 0];
  const poly = (pts, hex) => { for (let i = 1; i + 1 < pts.length; i++) tri(P(...pts[0]), P(...pts[i]), P(...pts[i + 1]), rgb(hex)); };
  const rect = (x, y, rw, rh, hex) => poly([[x, y], [x + rw, y], [x + rw, y + rh], [x, y + rh]], hex);
  const ellipse = (cx, cy, rx, ry, hex) => poly(Array.from({ length: 36 }, (_, i) => [cx + rx * Math.cos(i / 36 * 6.2832), cy + ry * Math.sin(i / 36 * 6.2832)]), hex);
  const round = (x, y, rw, rh, r, hex) => { rect(x + r, y, rw - 2 * r, rh, hex); rect(x, y + r, rw, rh - 2 * r, hex); for (const cx of [x + r, x + rw - r]) for (const cy of [y + r, y + rh - r]) ellipse(cx, cy, r, r, hex); };
  const line = (x0, y0, x1, y1, t, hex) => { const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * t / 2, ny = (x1 - x0) / l * t / 2; poly([[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]], hex); };
  // text centred on cx, wrapped to maxW; returns the y under the last line
  function text(str, cx, y, s, hex, maxW = w - 16) {
    const perLine = Math.max(1, Math.floor(maxW / (6 * s))), lines = [''];
    for (const word of str.toUpperCase().split(' ')) {
      const cur = lines[lines.length - 1];
      if (!cur) lines[lines.length - 1] = word; else if (cur.length + 1 + word.length <= perLine) lines[lines.length - 1] = `${cur} ${word}`; else lines.push(word);
    }
    for (const l of lines) {
      let x = cx - (l.length * 6 - 1) * s / 2;
      for (const ch of l) {
        const g = FONT[ch];
        if (g) g.split(' ').forEach((row, r) => [...row].forEach((bit, c) => { if (bit === '1') rect(x + c * s, y + r * s, s, s, hex); }));
        x += 6 * s;
      }
      y += 10 * s;
    }
    return y;
  }
  function save(name) {
    const raw = Buffer.alloc(h * (w * 3 + 1));
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 3; k++) {
      let sum = 0;
      for (let j = 0; j < ss; j++) for (let i = 0; i < ss; i++) sum += px[((y * ss + j) * W + x * ss + i) * 3 + k];
      raw[y * (w * 3 + 1) + 1 + x * 3 + k] = Math.round(sum / (ss * ss));
    }
    const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const body = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(body) >>> 0); return Buffer.concat([len, body, crc]); };
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
    writeFileSync(new URL(`${name}.png`, OUT), Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
    console.log(`${name}.png ${w}x${h}`);
  }
  return { w, h, W, H, ss, px, zb, set, rgb, tri, poly, rect, ellipse, round, line, text, save };
}

const FONT = Object.fromEntries(Object.entries({
  A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 11110 10001 10001 10001 11110', C: '01110 10001 10000 10000 10000 10001 01110',
  D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 11110 10000 10000 10000 11111', F: '11111 10000 11110 10000 10000 10000 10000',
  G: '01110 10001 10000 10111 10001 10001 01111', H: '10001 10001 11111 10001 10001 10001 10001', I: '01110 00100 00100 00100 00100 00100 01110',
  J: '00111 00010 00010 00010 00010 10010 01100', K: '10001 10010 11100 10010 10001 10001 10001', L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110',
  P: '11110 10001 10001 11110 10000 10000 10000', Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 01110 00001 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110',
  V: '10001 10001 10001 10001 10001 01010 00100', W: '10001 10001 10001 10101 10101 11011 10001', X: '10001 01010 00100 00100 00100 01010 10001',
  Y: '10001 01010 00100 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
  0: '01110 10011 10101 10101 10101 11001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00110 01000 10000 11111',
  3: '11110 00001 01110 00001 00001 00001 11110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
  6: '01110 10000 11110 10001 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 01110 10001 10001 10001 01110',
  9: '01110 10001 10001 01111 00001 00001 01110', '.': '00000 00000 00000 00000 00000 01100 01100', ',': '00000 00000 00000 00000 00110 00100 01000',
  '!': '00100 00100 00100 00100 00100 00000 00100', '?': '01110 10001 00010 00100 00100 00000 00100', ':': '00000 01100 01100 00000 01100 01100 00000',
  '-': '00000 00000 00000 11111 00000 00000 00000', '+': '00000 00100 00100 11111 00100 00100 00000', "'": '00100 00100 00000 00000 00000 00000 00000',
  '(': '00010 00100 01000 01000 01000 00100 00010', ')': '01000 00100 00010 00010 00010 00100 01000', '/': '00001 00010 00010 00100 01000 01000 10000',
}));

// ---- the holder, flat: used by the badge and the night cards ----
function holder(p, cx, base, k, night) {
  p.round(cx - 22 * k, base, 44 * k, 5 * k, 1.5 * k, 0xa9743f);
  const on = lit(night);
  for (let i = 0; i < 7; i++) {
    const x = cx + (i - 3) * 6 * k, h = (i === 3 ? 17 : 12) * k;
    p.rect(x - 2.2 * k, base - h, 4.4 * k, h, 0xe9d9bb);
    p.rect(x - 1.8 * k, base - h + 0.4 * k, 3.6 * k, h - 0.4 * k, candleColour(i));
    if (on.has(i)) { p.ellipse(x, base - h - 3.4 * k, 2 * k, 3.2 * k, 0xffc247); p.ellipse(x, base - h - 2.6 * k, 0.9 * k, 1.6 * k, 0xfff0b0); }
  }
}

function home(w, h, name) {
  const p = picture(w, h), phone = w < 600;
  p.rect(0, 0, w, h, 0x1c2431);
  p.rect(0, 0, w, 64, 0x2b3347);
  p.text('Whisker Walk 2', phone ? 100 : 160, 26, 2, 0xfff3d6, 200);
  holder(p, w - 62, 46, phone ? 1.2 : 1.35, 4);
  for (let x = 10, i = 0; x < w - 4; x += 14, i++) p.ellipse(x, 70, 3, 3, [0xc0392b, 0xf2c14e, 0x2f8a4e, 0xf2c14e][i % 4]);
  p.ellipse(w / 2, h * 0.5, Math.min(w * 0.42, 340), h * 0.2, 0x34405a);
  const cx = w / 2, cy = h * 0.47; // a stand-in cat
  p.ellipse(cx, cy + 50, 52, 46, 0xe6974e); p.ellipse(cx, cy - 8, 40, 34, 0xf0a860);
  p.poly([[cx - 36, cy - 22], [cx - 30, cy - 62], [cx - 8, cy - 40]], 0xf0a860); p.poly([[cx + 36, cy - 22], [cx + 30, cy - 62], [cx + 8, cy - 40]], 0xf0a860);
  for (const s of [-1, 1]) p.ellipse(cx + s * 14, cy - 10, 4, 6, 0x22252c);
  p.ellipse(cx, cy + 6, 4, 3, 0x8a3d32);
  p.text('Mittens', cx, h * 0.66, 3, 0xffffff);
  p.text('Happy Kwanzaa! Tonight is night 4.', cx, h * 0.66 + 36, 2, 0xffe6a8, phone ? w - 40 : 700);
  p.round(cx - 130, h - 150, 260, 56, 26, 0xe8568c); p.text('Start the walk', cx, h - 129, 2, 0xffffff);
  p.text('Mock-up. Words need the owner\'s read.', cx, h - 56, phone ? 1 : 2, 0x93a0b8);
  p.save(name);
}

function nights(w, h, name) {
  const p = picture(w, h);
  p.rect(0, 0, w, h, 0x1c2431);
  for (let n = 1; n <= 7; n++) {
    const col = (n - 1) % 4, row = Math.floor((n - 1) / 4), x = 20 + col * 315 + (row ? 157 : 0), y = 20 + row * 350;
    p.round(x, y, 295, 330, 18, 0x2b3347);
    holder(p, x + 148, y + 220, 5.6, n);
    p.text(`Night ${n}`, x + 148, y + 260, 3, 0xffffff, 280);
    p.text(n === 7 ? '1 January' : `${25 + n} December`, x + 148, y + 295, 2, 0xffe6a8, 280);
  }
  p.text('Black first, then red and green in turn from the middle. Order to be verified.', w / 2, h - 50, 2, 0x93a0b8);
  p.save(name);
}

function things(w, h, name) {
  const p = picture(w, h);
  p.rect(0, 0, w, h, 0x1c2431);
  const R = 0xb53227, G = 0x2f7a46, K = 0x1d1a19, STRAW = 0xa8814a;
  const curve = (x, y, rx, ry, n = 24) => Array.from({ length: n + 1 }, (_, i) => [x - rx + (2 * rx * i) / n, y + ry * Math.sin((Math.PI * i) / n)]);
  const strip = (pts, t, hex, every = 1) => pts.slice(1).forEach((q, i) => { if (i % every === 0) p.line(pts[i][0], pts[i][1], q[0], q[1], t, hex); });
  const items = [
    ['Woven Wrap', 'neck, 25 paws', (x, y) => { strip(curve(x, y - 18, 60, 34), 18, STRAW); strip(curve(x, y - 18, 60, 34), 5, R, 3); strip(curve(x, y - 18, 60, 34).slice(1), 5, G, 3); p.poly([[x + 12, y + 14], [x + 38, y + 8], [x + 50, y + 46], [x + 24, y + 52]], STRAW); }],
    ['Harvest Basket', 'back, 30 paws', (x, y) => { strip(curve(x, y - 4, 34, -44), 6, 0x7a5a30); p.ellipse(x - 18, y - 4, 16, 16, 0xe08a2a); p.ellipse(x + 8, y - 8, 16, 16, R); p.ellipse(x + 30, y - 6, 8, 20, 0xf0c24a); p.poly([[x - 44, y], [x + 44, y], [x + 30, y + 42], [x - 30, y + 42]], STRAW); }],
    ['Woven Vest', 'body, 35 paws', (x, y) => { p.poly([[x - 40, y - 34], [x - 16, y - 40], [x, y - 14], [x + 16, y - 40], [x + 40, y - 34], [x + 34, y + 42], [x - 34, y + 42]], STRAW); for (const [dy, c] of [[0, R], [14, K], [28, G]]) p.rect(x - 36, y + dy, 72, 5, c); }],
    ['Seven-Bead Collar', 'earned, never sold', (x, y) => curve(x, y - 22, 62, 42, 6).forEach(([a, b], i) => { p.ellipse(a, b, 11, 11, 0xe9d9bb); p.ellipse(a, b, 9.5, 9.5, i === 3 ? K : i < 3 ? R : G); })],
    ['Unity Cup', 'on the table only, never worn', (x, y) => { p.poly([[x - 36, y - 38], [x + 36, y - 38], [x + 24, y + 6], [x + 10, y + 16], [x - 10, y + 16], [x - 24, y + 6]], 0x8a5c34); p.rect(x - 8, y + 14, 16, 22, 0x8a5c34); p.round(x - 28, y + 34, 56, 11, 4, 0x6e4526); }],
    ['Corn and fruit', 'finds: keep 3', (x, y) => { p.ellipse(x - 28, y - 6, 15, 36, 0xf0c24a); p.poly([[x - 28, y + 44], [x - 56, y - 8], [x - 30, y + 12]], 0x9bb05a); p.poly([[x - 28, y + 44], [x, y - 8], [x - 26, y + 12]], 0x9bb05a); p.ellipse(x + 32, y + 8, 26, 26, 0xe08a2a); p.ellipse(x + 40, y - 20, 12, 6, G); }],
  ];
  items.forEach(([title, sub, draw], i) => {
    const x = 10 + (i % 2) * 190, y = 14 + Math.floor(i / 2) * 252;
    p.round(x, y, 180, 240, 14, 0x2b3347);
    draw(x + 90, y + 82);
    p.text(title, x + 90, y + 156, 2, 0xffffff, 168);
    p.text(sub, x + 90, y + 206, 1, 0xffe6a8, 168);
  });
  p.text('Flat sketches. Names and prices are proposals.', w / 2, h - 55, 1, 0x93a0b8);
  p.save(name);
}

// ---- the two places, the real geometry ----
async function place(which, w, h, name, { dist, eye, fov, side = 0 }) {
  const mod = await import(which === 'market' ? '../../../src/world/market.js' : '../../../src/world/house.js');
  if (which === 'house') await (await import('../../../src/world/housestages.js')).loadHouseStages();
  const scene = new THREE.Scene();
  mod.build(scene, {});
  const at = SPOTS[which];
  const t = table(4); t.position.set(at.x, 0, at.z); t.rotation.y = at.yaw; t.scale.setScalar(at.s); scene.add(t);
  scene.updateMatrixWorld(true);
  const p = picture(w, h);
  p.rect(0, 0, w, h, which === 'market' ? 0xb7d3ee : 0x3a2c22);
  const cam = new THREE.PerspectiveCamera(fov, w / h, 0.1, 300);
  const a = at.yaw + side;
  cam.position.set(at.x + Math.sin(a) * dist, eye, at.z + Math.cos(a) * dist);
  cam.lookAt(at.x, 0.72, at.z);
  cam.updateMatrixWorld(true);
  const light = new THREE.Vector3(0.4, 0.8, 0.35).normalize();
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], n = new THREE.Vector3(), e = new THREE.Vector3(), c = new THREE.Color(), im = new THREE.Matrix4(), m = new THREE.Matrix4();
  const NEAR = -0.1;
  const project = (q) => { const s = q.clone().applyMatrix4(cam.projectionMatrix); return [(s.x + 1) / 2 * p.W, (1 - s.y) / 2 * p.H, s.z]; };
  function draw(geo, mat, world, tint) {
    const pos = geo.attributes.position, col = geo.attributes.color, idx = geo.index;
    const count = idx ? idx.count : pos.count;
    const mats = Array.isArray(mat) ? mat : null;
    for (let i = 0; i + 2 < count; i += 3) {
      const mt = mats ? mats[geo.groups.find((g) => i >= g.start && i < g.start + g.count)?.materialIndex ?? 0] : mat;
      if (!mt || mt.visible === false || (mt.transparent && mt.opacity < 0.9) || mt.blending === THREE.AdditiveBlending || mt.isShaderMaterial) continue;
      const ids = [0, 1, 2].map((k) => (idx ? idx.getX(i + k) : i + k));
      ids.forEach((id, k) => v[k].fromBufferAttribute(pos, id).applyMatrix4(world));
      n.subVectors(v[1], v[0]).cross(e.subVectors(v[2], v[0])).normalize();
      const facing = n.dot(e.subVectors(cam.position, v[0]));
      if (facing < 0 && mt.side !== THREE.DoubleSide) continue;
      if (facing < 0) n.negate();
      c.copy(mt.color ?? c.set(0xffffff));
      if (tint) c.multiply(tint);
      if (which === 'house' && mt.map) c.set(n.y > 0.5 ? 0x9a7550 : 0xd9c7a6); // the house's atlas texture is not drawn: a floor and a wall colour instead
      if (col && mt.vertexColors) { c.r *= col.getX(ids[0]); c.g *= col.getY(ids[0]); c.b *= col.getZ(ids[0]); }
      if (!mt.isMeshBasicMaterial) c.multiplyScalar(0.5 + 0.55 * Math.max(0, n.dot(light)));
      c.convertLinearToSRGB();
      const rgb = [c.r, c.g, c.b].map((x) => Math.max(0, Math.min(255, Math.round(x * 255))));
      // clip to the near plane in view space
      const view = v.map((q) => q.clone().applyMatrix4(cam.matrixWorldInverse));
      const out = [];
      for (let k = 0; k < 3; k++) {
        const q = view[k], r = view[(k + 1) % 3];
        if (q.z < NEAR) out.push(q);
        if ((q.z < NEAR) !== (r.z < NEAR)) out.push(q.clone().lerp(r, (NEAR - q.z) / (r.z - q.z)));
      }
      const s = out.map(project);
      for (let k = 1; k + 1 < s.length; k++) p.tri(s[0], s[k], s[k + 1], rgb, true);
    }
  }
  scene.traverseVisible((o) => {
    if (!o.isMesh || o.name.includes('sky')) return;
    if (o.isInstancedMesh) {
      const tint = new THREE.Color();
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, im); m.multiplyMatrices(o.matrixWorld, im); if (o.instanceColor) o.getColorAt(i, tint); draw(o.geometry, o.material, m, o.instanceColor ? tint : null); }
    } else draw(o.geometry, o.material, o.matrixWorld, null);
  });
  const small = w < 600;
  p.rect(0, h - (small ? 56 : 44), w, small ? 56 : 44, 0x1c2431);
  p.text(`${which === 'market' ? 'Market Square' : 'Old House parlour'}, night 4. Sketch table, rough placement, no textures or shadows.`, w / 2, h - (small ? 48 : 30), small ? 1 : 2, 0xfff3d6);
  p.save(name);
  return t.userData.tris;
}

home(1280, 800, 'home-desktop');
home(390, 844, 'home-phone');
nights(1280, 800, 'nights-desktop');
things(390, 844, 'things-phone');
console.log('table triangles', await place('market', 1280, 800, 'market-desktop', { dist: 3.4, eye: 2.1, fov: 45 }));
await place('house', 390, 844, 'house-phone', { dist: 2.6, eye: 1.9, fov: 62 });

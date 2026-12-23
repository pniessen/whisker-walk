// THE STAR OBSERVATORY'S NIGHT SKY (look pass, lazy stage b): hundreds of soft round stars of three sizes, the Milky Way as a faint band of dust and
// small stars, the Moon's five pictures (read through starobservatorysky.js, never copied) with faint lines, and a soft glow round the story's Moon.
// Points and sprites only (cheap: no triangles), unlit, no fog, never written to depth, and still: nothing here moves or twinkles. Seeded, no clock.
import * as THREE from 'three';
import { mulberry32 } from '../rng.js';
import { MOON, SKY_R, PICTURE_COUNT, pictureSky, skyAt } from './starobservatorysky.js';

const FIELD_R = 150; // metres from the dome's middle: the backdrop's stars hang behind the story's (SKY_R) and inside the far plane
const STAR_WHITE = [0xffffff, 0xeef2ff, 0xdfe6ff, 0xfff4e6, 0xe8f0ff];
const BAND = { tilt: 62, turn: 205 }; // degrees: the Milky Way's great circle leans across the south-east and over the top

/** A soft round dot (white, alpha falling to nothing at the rim) so a point draws as a round star, never a square. */
export function softDot(/** @type {number} */ n = 32, /** @type {number} */ hard = 0.25) {
  const data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const d = Math.hypot(i + 0.5 - n / 2, j + 0.5 - n / 2) / (n / 2), a = d >= 1 ? 0 : d <= hard ? 1 : Math.pow(1 - (d - hard) / (1 - hard), 2.2);
    const k = (j * n + i) * 4; data[k] = data[k + 1] = data[k + 2] = 255; data[k + 3] = Math.round(255 * a);
  }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.needsUpdate = true; t.magFilter = t.minFilter = THREE.LinearFilter; // smooth, never square pixels
  return t;
}

/** One set of points: a soft dot texture, a fixed size, vertex colours, added light. */
export function points(/** @type {number[]} */ pos, /** @type {number[]} */ col, /** @type {THREE.Texture} */ map, /** @type {number} */ size, /** @type {boolean} */ attenuate, /** @type {string} */ name) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size, sizeAttenuation: attenuate, map, vertexColors: true, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  p.name = name;
  p.frustumCulled = false;
  p.renderOrder = -2;
  Object.assign(p.userData, { noMerge: true, noCast: true, noContactShadow: true, sky: true });
  return p;
}

/** A point on the Milky Way's great circle (u, 0 to 360) pushed sideways by `off` degrees, as a sky place. */
function bandPlace(/** @type {number} */ u, /** @type {number} */ off) {
  const r = Math.PI / 180, a = u * r, o = off * r, t = BAND.tilt * r, turn = BAND.turn * r;
  let x = Math.cos(a) * Math.cos(o), y = Math.sin(a) * Math.cos(o), z = Math.sin(o);
  [y, z] = [y * Math.cos(t) - z * Math.sin(t), y * Math.sin(t) + z * Math.cos(t)]; // lean the circle up out of the horizon
  [x, y] = [x * Math.cos(turn) - y * Math.sin(turn), x * Math.sin(turn) + y * Math.cos(turn)];
  return { b: ((Math.atan2(x, y) / r) + 360) % 360, e: Math.asin(Math.max(-1, Math.min(1, z))) / r };
}

/** The pole of the Milky Way's great circle, as a sky place (the sky dome paints the band round it). */
export const bandPole = () => bandPlace(0, 90);

const push = (/** @type {number[]} */ pos, /** @type {number[]} */ col, /** @type {{ x: number, y: number, z: number }} */ p, /** @type {THREE.Color} */ c, /** @type {number} */ k) => { pos.push(p.x, p.y, p.z); col.push(c.r * k, c.g * k, c.b * k); };

/** A thin cloud: a few long soft streaks painted into one picture (seeded), drawn on three flat sprites spread along the wind. `dispose()` frees them. */
export function thinCloud() {
  const W = 128, H = 32, data = new Uint8Array(W * H * 4), rand = mulberry32(0xc10d);
  const wisps = Array.from({ length: 9 }, () => ({ x: 0.15 + 0.7 * rand(), y: 0.35 + 0.3 * rand(), w: 0.12 + 0.18 * rand(), h: 0.07 + 0.08 * rand(), a: 0.35 + 0.45 * rand() }));
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const u = (i + 0.5) / W, v = (j + 0.5) / H;
    let a = 0;
    for (const s of wisps) a += s.a * Math.exp(-(((u - s.x) / s.w) ** 2) - (((v - s.y) / s.h) ** 2));
    const k = (j * W + i) * 4; data[k] = data[k + 1] = data[k + 2] = 255; data[k + 3] = Math.round(255 * Math.min(1, a) * Math.min(1, u * 6, (1 - u) * 6));
  }
  const map = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  map.needsUpdate = true; map.magFilter = map.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({ map, color: 0xd6d4f2, transparent: true, opacity: 0.34, depthWrite: false, fog: false });
  const group = new THREE.Group();
  for (const [x, y, z, w] of [[0, 0, 0, 46], [22, -3, 6, 30], [-20, 2.5, -5, 34]]) {
    const s = new THREE.Sprite(mat);
    s.position.set(x, y, z); s.scale.set(w, w * 0.16, 1); s.renderOrder = -1;
    Object.assign(s.userData, { noMerge: true, noCast: true, noContactShadow: true });
    group.add(s);
  }
  return { group, dispose: () => { map.dispose(); mat.dispose(); } };
}

/** The Moon's halo: a smooth radial fall-off, bright near the middle and long and faint outward (no hard rim). */
function halo() {
  const n = 128, data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const d = Math.hypot(i + 0.5 - n / 2, j + 0.5 - n / 2) / (n / 2), a = d >= 1 ? 0 : (0.55 * Math.exp(-d * d * 18) + 0.45 * Math.exp(-d * d * 4)) * (1 - d * d);
    const k = (j * n + i) * 4; data[k] = data[k + 1] = data[k + 2] = 255; data[k + 3] = Math.round(255 * a);
  }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.needsUpdate = true; t.magFilter = t.minFilter = THREE.LinearFilter;
  return t;
}

/** The whole night sky: returns the objects to add to the scene (all Points, LineSegments or Sprites: no meshes, no triangles). */
export function buildNightSky() {
  const rand = mulberry32(0x5ab0b5), dot = softDot(32, 0.18), c = new THREE.Color();
  const tiers = [{ n: 2600, size: 2.2, k: [0.25, 0.6] }, { n: 700, size: 3.2, k: [0.45, 0.85] }, { n: 160, size: 5, k: [0.6, 0.95] }, { n: 30, size: 8, k: [0.85, 1] }];
  const out = /** @type {THREE.Object3D[]} */ ([]);
  tiers.forEach((t, ti) => {
    const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
    for (let i = 0; i < t.n; i++) {
      const b = rand() * 360, e = Math.asin(0.03 + 0.97 * rand()) * 180 / Math.PI; // even over the dome of the sky, none on the rim
      c.setHex(STAR_WHITE[Math.floor(rand() * STAR_WHITE.length)]);
      const low = Math.min(1, e / 14); // stars thin out into the rose near the hills
      push(pos, col, skyAt({ b, e }, FIELD_R), c, (t.k[0] + (t.k[1] - t.k[0]) * rand()) * (0.35 + 0.65 * low));
    }
    out.push(points(pos, col, dot, t.size, false, `starobservatory-sky:stars${ti}`));
  });
  { // the Milky Way: a dust of tiny stars crowded on the band
    const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]);
    for (let i = 0; i < 2600; i++) {
      const u = rand() * 360, s = bandPlace(u, (rand() + rand() + rand() - 1.5) * (4 + 5 * (0.5 + 0.5 * Math.sin(u * 0.05)))); // wider and narrower along its length
      if (rand() > 0.45 + 0.55 * Math.abs(Math.sin(u * 0.09 + 1))) continue; // clumps and gaps, never an even string
      if (s.e < 2) continue;
      c.setHex(STAR_WHITE[Math.floor(rand() * STAR_WHITE.length)]);
      push(pos, col, skyAt(s, FIELD_R - 1), c, 0.2 + 0.4 * rand());
    }
    out.push(points(pos, col, dot, 2, false, 'starobservatory-sky:milkyway')); // its glow is painted on the sky dome (starobservatoryhorizon.js)
  }
  { // the Moon's five pictures: bright stars, and thin faint lines a child can follow
    const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), lp = /** @type {number[]} */ ([]);
    c.setHex(0xffffff);
    for (let ci = 0; ci < PICTURE_COUNT; ci++) {
      const { pts, lines } = pictureSky(ci), at = pts.map((s) => skyAt(s, SKY_R + 2));
      for (const p of at) push(pos, col, p, c, 1);
      for (const [a, b] of lines) lp.push(at[a].x, at[a].y, at[a].z, at[b].x, at[b].y, at[b].z);
    }
    out.push(points(pos, col, dot, 9, false, 'starobservatory-sky:pictures'));
    const lg = new THREE.BufferGeometry();
    lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xc8d2ff, transparent: true, opacity: 0.32, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    lines.name = 'starobservatory-sky:lines';
    lines.frustumCulled = false;
    lines.renderOrder = -1;
    Object.assign(lines.userData, { noMerge: true, noCast: true, noContactShadow: true, sky: true });
    out.push(lines);
  }
  { // a soft glow round the story's Moon (the story draws the disc itself), a little behind it
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), color: 0xdcdcff, transparent: true, opacity: 0.5, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    const p = skyAt({ b: MOON.b, e: Math.min(MOON.e, 38) }, SKY_R + 3);
    glow.position.set(p.x, p.y, p.z);
    glow.scale.setScalar(48);
    glow.name = 'starobservatory-sky:moonglow';
    glow.renderOrder = -1;
    Object.assign(glow.userData, { noMerge: true, noCast: true, noContactShadow: true, sky: true });
    out.push(glow);
  }
  return out;
}

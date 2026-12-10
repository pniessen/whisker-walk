// "The Dad Show" signs (the owner, 2026-12-10): the wordmark and a studio microphone, a small easter egg in a few places.
// ONLY those: no address, code, link, episode or person. Letters and microphone are our own strokes (no font file, nothing loaded).
// Every sign samples ONE 512x256 canvas through ONE material. The switch is the `dadShowSigns` line in features/editions.json
// (vite.config.js turns it into __DAD_SHOW_SIGNS__). All is made under a local uuid stream, so the places' Math.random draws do not move.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { withLocalUuids } from './localuuids.js';

const NAVY = 'rgb(26,46,74)';
const CREAM = 'rgb(255,248,238)';
const YELLOW = 'rgb(255,210,63)';
const ORANGE = 'rgb(255,107,53)';
const WOOD = 0x7a5230;

/** @type {boolean | null} */ let forced = null;
export function dadShowOn() {
  if (forced !== null) return forced;
  return typeof __DAD_SHOW_SIGNS__ === 'undefined' ? true : __DAD_SHOW_SIGNS__;
}
/** For tests: true or false forces it, null goes back to the build's value. @param {boolean | null} value */
export function setDadShow(value) { forced = value; }

// Where each look sits on the canvas, in pixels: [x, y, w, h].
export const DAD_SHOW_ATLAS = Object.freeze({ w: 512, h: 256 });
export const DAD_SHOW_REGIONS = Object.freeze({
  wide: Object.freeze([0, 0, 512, 128]), // one line, for a banner
  card: Object.freeze([0, 128, 256, 128]), // two lines on navy
  cream: Object.freeze([256, 128, 256, 128]), // two lines on cream
});

// Chunky rounded letters as strokes: [width, path]. Capital tops at y 0, baseline at y 100.
const BOWL = 'M50 66 C50 28 4 30 4 67 C4 105 50 104 50 70';
const GLYPHS = Object.freeze(/** @type {Record<string, [number, string]>} */ ({
  T: [60, 'M0 0 L60 0 M30 0 L30 100'],
  h: [52, 'M4 0 L4 100 M4 62 C4 28 50 28 50 62 L50 100'],
  e: [54, 'M6 67 L52 67 C52 28 4 28 4 68 C4 103 36 108 50 91'],
  D: [64, 'M6 0 L6 100 L22 100 C76 100 76 0 22 0 L6 0'],
  a: [52, `${BOWL} M50 38 L50 100`],
  d: [52, `${BOWL} M50 0 L50 100`],
  S: [56, 'M50 15 C40 -6 6 -2 6 23 C6 52 54 44 54 74 C54 106 14 108 3 85'],
  o: [56, 'M28 36 C-4 36 -4 100 28 100 C60 100 60 36 28 36'],
  w: [68, 'M2 38 L18 100 L34 55 L50 100 L66 38'],
}));
const GAP = 25;
const SPACE = 22;
const wordWidth = (/** @type {string} */ text) => [...text].reduce((n, c) => n + (c === ' ' ? SPACE : GLYPHS[c][0] + GAP), -GAP);

/** @param {CanvasRenderingContext2D} g @param {string} d */
function trace(g, d) {
  g.beginPath();
  for (const [, op, args] of d.matchAll(/([MLC])([^MLC]*)/g)) {
    const n = args.trim().split(/\s+/).map(Number);
    if (op === 'M') g.moveTo(n[0], n[1]);
    else if (op === 'L') g.lineTo(n[0], n[1]);
    else g.bezierCurveTo(n[0], n[1], n[2], n[3], n[4], n[5]);
  }
  g.stroke();
}

// One word, its left edge at x and its capital top at y, `cap` pixels tall. `edge` outlines it (the cream signs).
/** @param {CanvasRenderingContext2D} g @param {string} text @param {number} x @param {number} y @param {number} cap @param {string} color @param {string | null} edge */
function word(g, text, x, y, cap, color, edge) {
  const passes = /** @type {[string, number][]} */ (edge ? [[edge, 32], [color, 18]] : [[color, 22]]);
  for (const [stroke, width] of passes) {
    g.save();
    g.translate(x, y);
    g.scale(cap / 100, cap / 100);
    g.strokeStyle = stroke;
    g.lineWidth = width;
    for (const c of text) {
      if (c !== ' ') trace(g, GLYPHS[c][1]);
      g.translate(c === ' ' ? SPACE : GLYPHS[c][0] + GAP, 0);
    }
    g.restore();
  }
}

// A studio microphone: a round-ended capsule with grille lines, a U yoke, a stem and a foot. Centre (cx, cy), `s` tall.
/** @param {CanvasRenderingContext2D} g @param {number} cx @param {number} cy @param {number} s @param {string} body @param {string} line */
function mic(g, cx, cy, s, body, line) {
  const r = s * 0.17, top = cy - s * 0.31, bottom = cy + s * 0.05;
  g.fillStyle = body;
  g.beginPath();
  g.arc(cx, top, r, Math.PI, 0);
  g.arc(cx, bottom, r, 0, Math.PI);
  g.closePath();
  g.fill();
  g.strokeStyle = line;
  g.lineWidth = s * 0.035;
  for (const dy of [0, 0.12, 0.24]) {
    g.beginPath(); g.moveTo(cx - r * 0.65, top + s * (dy - 0.02)); g.lineTo(cx + r * 0.65, top + s * (dy - 0.02)); g.stroke();
  }
  g.strokeStyle = ORANGE;
  g.lineWidth = s * 0.065;
  g.beginPath(); g.arc(cx, bottom, s * 0.25, 0, Math.PI); g.stroke();
  g.beginPath(); g.moveTo(cx, bottom + s * 0.25); g.lineTo(cx, cy + s * 0.46); g.stroke();
  g.beginPath(); g.moveTo(cx - s * 0.17, cy + s * 0.46); g.lineTo(cx + s * 0.17, cy + s * 0.46); g.stroke();
}

/** Paints the whole sheet. @param {CanvasRenderingContext2D} g */
function paint(g) {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const [name, [x, y, w, h]] of Object.entries(DAD_SHOW_REGIONS)) {
    const cream = name === 'cream';
    g.fillStyle = cream ? CREAM : NAVY;
    g.fillRect(x, y, w, h);
    g.strokeStyle = cream ? ORANGE : YELLOW;
    g.lineWidth = 5;
    g.strokeRect(x + 7, y + 7, w - 14, h - 14);
    const edge = cream ? NAVY : null;
    const micBody = cream ? NAVY : CREAM, micLine = cream ? CREAM : NAVY;
    if (name === 'wide') {
      mic(g, x + 56, y + 64, 90, micBody, micLine);
      const cap = 396 * 100 / wordWidth('The Dad Show');
      const left = x + 94;
      word(g, 'The Dad', left, y + 64 - cap / 2, cap, YELLOW, edge);
      word(g, 'Show', left + (wordWidth('The Dad ') + GAP) * cap / 100, y + 64 - cap / 2, cap, ORANGE, edge);
    } else {
      mic(g, x + 42, y + 64, 86, micBody, micLine);
      const cap = 160 * 100 / wordWidth('The Dad');
      const mid = x + 156;
      word(g, 'The Dad', mid - wordWidth('The Dad') * cap / 200, y + 26, cap, YELLOW, edge);
      word(g, 'Show', mid - wordWidth('Show') * cap / 200, y + 70, cap * 1.1, ORANGE, edge);
    }
  }
}

/** @type {THREE.MeshBasicMaterial | null} */ let shared = null;
// The one material (and its one texture). Without a canvas (a headless page) a plain navy board.
function signMaterial() {
  if (shared) return shared;
  const canvas = typeof document === 'undefined' ? null : document.createElement('canvas');
  if (canvas) { canvas.width = DAD_SHOW_ATLAS.w; canvas.height = DAD_SHOW_ATLAS.h; }
  const g = canvas?.getContext('2d');
  if (!canvas || !g) return (shared = new THREE.MeshBasicMaterial({ color: 0x1a2e4a }));
  paint(g);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return (shared = new THREE.MeshBasicMaterial({ map }));
}

const plain = (/** @type {THREE.Mesh} */ m) => { Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true }); return m; };

// A flat painted face, w x h metres, showing one region, facing +z.
/** @param {keyof typeof DAD_SHOW_REGIONS} region @param {number} w @param {number} h */
function face(region, w, h) {
  const [x, y, rw, rh] = DAD_SHOW_REGIONS[region];
  const geo = new THREE.PlaneGeometry(w, h);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (x + uv.getX(i) * rw) / DAD_SHOW_ATLAS.w, 1 - (y + (1 - uv.getY(i)) * rh) / DAD_SHOW_ATLAS.h);
  }
  const m = plain(new THREE.Mesh(geo, signMaterial()));
  m.userData.dadShow = region;
  return m;
}

/**
 * A billboard's painted panel, 4.4 m wide (builder.billboard). With a title it is that place's own painted words (the Docks' fish market). With none it is
 * "The Dad Show", or with the switch off a blank cream board with no words.
 * @param {string | null} title @param {string} subtitle
 */
export function billboardPanel(title, subtitle) {
  if (title) return wordsPanel(title, subtitle);
  // This board once made a texture (and its source), geometry, material and mesh of its own: take their 20 uuid draws, so the places' pinned counts do not move.
  for (let i = 0; i < 20; i++) Math.random();
  return withLocalUuids('dadshow-poster', () => {
    const panel = dadShowOn() ? face('card', 4.4, 2.2) : plain(new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), new THREE.MeshBasicMaterial({ color: 0xf6ecd8 })));
    panel.geometry.translate(0, 0, 0.1); // in front of the two posts, so they do not cross the letters
    return panel;
  });
}

function wordsPanel(/** @type {string} */ title, /** @type {string} */ subtitle) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 288;
  const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
  ctx.fillStyle = '#f6ecd8';
  ctx.fillRect(0, 0, 512, 288);
  ctx.strokeStyle = '#b05a4a';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 492, 268);
  ctx.fillStyle = '#2a3550';
  ctx.textAlign = 'center';
  ctx.font = 'bold 72px Avenir, Trebuchet MS, sans-serif';
  ctx.fillText(title, 256, 140);
  ctx.font = '28px Avenir, Trebuchet MS, sans-serif';
  ctx.fillStyle = '#b05a4a';
  ctx.fillText(subtitle, 256, 200);
  ctx.font = '34px sans-serif';
  ctx.fillText('📺  🐈  👨', 256, 250);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 2.5),
    new THREE.MeshBasicMaterial({ map: texture })
  );
}

// The kinds of sign. Each is built round its own origin facing +z, as two meshes at most (the plain parts merged, then the painted face);
// `posts` are the x offsets a cat must walk round.
const WOODEN = () => new THREE.MeshLambertMaterial({ color: WOOD });
/** A box of w x h x d metres at (x, y), one colour baked in. */
function box(/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, color = WOOD) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, 0);
  const c = new THREE.Color(color);
  const a = new Float32Array(g.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
const merged = (/** @type {THREE.BufferGeometry[]} */ parts, /** @type {THREE.Material} */ mat) => {
  const m = plain(new THREE.Mesh(mergeGeometries(parts, false), mat));
  for (const p of parts) p.dispose();
  return m;
};
const put = (/** @type {THREE.Group} */ g, /** @type {THREE.Mesh} */ m, /** @type {number} */ y, /** @type {number} */ z) => {
  m.position.set(0, y, z);
  g.add(m);
};
// The same face on both sides of a board `half` metres either way, as one mesh.
function twoSided(/** @type {keyof typeof DAD_SHOW_REGIONS} */ region, /** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ half) {
  const m = face(region, w, h);
  const back = m.geometry.clone().rotateY(Math.PI).translate(0, 0, -half);
  m.geometry = mergeGeometries([m.geometry.translate(0, 0, half), back], false);
  return m;
}
const KINDS = Object.freeze({
  // a board on two posts, read from the front
  poster: { posts: [-0.6, 0.6], make(/** @type {THREE.Group} */ g) {
    g.add(merged([box(0.09, 1.5, 0.09, -0.6, 0.75), box(0.09, 1.5, 0.09, 0.6, 0.75), box(1.38, 0.74, 0.05, 0, 1.1)], WOODEN()));
    put(g, face('card', 1.28, 0.64), 1.1, 0.05);
  } },
  // a long banner held over a stall's back, its poles standing inside the stall
  banner: { posts: [], make(/** @type {THREE.Group} */ g) {
    g.add(merged([box(0.08, 1.9, 0.08, -1.42, 2.85), box(0.08, 1.9, 0.08, 1.42, 2.85)], WOODEN()));
    put(g, twoSided('wide', 2.8, 0.7, 0.045), 3.45, 0);
  } },
  // stuck flat on a crate's side
  sticker: { posts: [], make(/** @type {THREE.Group} */ g) { put(g, face('cream', 0.64, 0.32), 0, 0); } },
  // a painted board nailed to something that stands already
  painted: { posts: [], make(/** @type {THREE.Group} */ g) {
    g.add(merged([box(1.36, 0.72, 0.04, 0, 0)], WOODEN()));
    put(g, face('cream', 1.26, 0.63), 0, 0.025);
  } },
  // a little old television, its picture the logo
  tv: { posts: [], make(/** @type {THREE.Group} */ g) {
    const dark = 0x2f2a28;
    g.add(merged([box(0.62, 0.38, 0.24, 0, 0.23, 0xa8462f), box(0.06, 0.04, 0.16, -0.22, 0.02, dark), box(0.06, 0.04, 0.16, 0.22, 0.02, dark),
      box(0.015, 0.2, 0.015, -0.1, 0.51, dark), box(0.015, 0.2, 0.015, 0.1, 0.51, dark)], new THREE.MeshLambertMaterial({ vertexColors: true })));
    put(g, face('card', 0.52, 0.26), 0.25, 0.125);
  } },
});

/**
 * Places one sign, or does nothing with the switch off.
 * @param {{ add: (o: THREE.Object3D) => unknown }} scene
 * @param {keyof typeof KINDS} kind
 * @param {[number, number, number, number]} at x, y, z, yaw
 * @param {((x: number, z: number, r: number) => unknown) | null} [solid] the area's collider adder, for a sign that stands on its own posts
 * @param {string | null} [level] the Old House floor it stands on: drawn only with that floor (src/houselevels.js)
 */
export function addDadShow(scene, kind, [x, y, z, yaw], solid = null, level = null) {
  if (!dadShowOn()) return null;
  return withLocalUuids(`dadshow-${kind}`, () => {
    const g = new THREE.Group();
    g.name = `dadShow:${kind}`;
    Object.assign(g.userData, { noMerge: true, noContactShadow: true, dadShow: kind });
    if (level) Object.assign(g.userData, { houseDetail: true, houseLevel: level });
    KINDS[kind].make(g);
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    scene.add(g);
    for (const px of KINDS[kind].posts) solid?.(x + px * Math.cos(yaw), z - px * Math.sin(yaw), 0.2);
    return g;
  });
}

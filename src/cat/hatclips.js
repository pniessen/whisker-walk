import * as THREE from 'three';
import { SA, SB, SC, rgb, shade, skullNormal, skullY, drape, ringPoint, upSkull, grid, tube, blob, finish, backFace, mix, bow } from './hatfit.js';

// --- clips (found outfits step 2, lane H, Task 3; beauty pass) ---------------
//
// Neither is a hat: each is a small thing clipped on the skull, still one
// vertex-coloured mesh in head space.

// Starfish Clip: five plump tapered arms lying on the skull (tube()s lifted
// with drape, their tips curling up a little) round a centre at the skull
// direction `dir` (right of the crown, in front of the ear's middle): orange
// on top, deeper coral down the flanks, a row of pale bumps along each arm's
// ridge and a pale knob in the middle.
const STARFISH = { dir: [0.55, 0.8, -0.25], reach: 0.046, radius: 0.0098, lift: 0.003, turn: 0.83, curl: 0.003 };
const STARFISH_ORANGE = 0xf28a3c, STARFISH_DOT = 0xf7c08a, STARFISH_DEEP = 0xd9582b;
export const starfishAt = () => {
  const dir = new THREE.Vector3(...STARFISH.dir).normalize();
  return drape(new THREE.Vector3(dir.x * SA, dir.y * SB, dir.z * SC), 0);
};
export function starfishclip(/** @type {boolean} */ simple) {
  const [centre, n0] = starfishAt();
  const up = upSkull(centre, n0);
  const right = new THREE.Vector3().crossVectors(up, n0).normalize();
  const steps = simple ? 3 : 6, sides = simple ? 4 : 6;
  const parts = [];
  for (let k = 0; k < 5; k++) {
    const a = STARFISH.turn + (k / 5) * Math.PI * 2;
    const along = up.clone().multiplyScalar(Math.cos(a)).addScaledVector(right, Math.sin(a));
    const centres = [], normals = [];
    for (let i = 0; i < steps; i++) {
      const t = i / (steps - 1);
      const [p, n] = drape(centre.clone().addScaledVector(along, STARFISH.reach * t), STARFISH.lift + STARFISH.curl * t ** 3);
      centres.push(p); normals.push(n);
    }
    parts.push(tube(centres, normals, {
      sides,
      radius: (i, ang) => STARFISH.radius * (1 - 0.78 * (i / (steps - 1)) ** 1.2) * (Math.cos(ang) < -0.3 ? 0.75 : 1),
      colour: (i, ang) => (Math.cos(ang) > 0.55 ? (i > 0 && i < steps - 1 && i % 2 === 1 ? STARFISH_DOT : STARFISH_ORANGE) : Math.cos(ang) > -0.3 ? STARFISH_DEEP : shade(STARFISH_DEEP, 0.8)),
    }));
  }
  const [hub, hubN] = drape(centre, STARFISH.lift + 0.004);
  parts.push(blob(0.0105, simple ? 5 : 6, simple ? 3 : 4, hub.addScaledVector(hubN, 0.001), [1, 1, 1], (uy) => (uy > 0.2 ? STARFISH_DOT : STARFISH_ORANGE)));
  return finish('starfishclip', parts);
}

// Feather Plume: a russet pheasant feather tucked behind the left ear. A 2 cm
// band on the skull at `dir` (low behind the ear, where it shows beside the
// head from the front) holds the quill, which rises between the skull's normal
// and straight up (`upright`) and curves back (toward +z) by `bend` radians over `len` metres; the
// vane runs from just above the band to the tip, wider on the trailing side,
// its two halves cupped, barred dark across, russet at the root to dark brown
// at the tip, with a notch on its leading edge.
const FEATHER = { dir: [-0.8, 0.45, 0.35], len: 0.23, bend: 0.36, upright: 0.8, band: 0.02, bandR: 0.011, vaneW: 0.03, vaneFrom: 0.02 };
const FEATHER_VANE = [0xa0522d, 0x3b2a20], FEATHER_QUILL = 0xf2e6c8, FEATHER_BAND = 0x5a3a1c, FEATHER_BAR = 0x5a2e18, FEATHER_EDGE = 0xd9a066;
// The feather's frame: its foot on the skull, n0 the way it leans (between
// the skull's normal and straight up), back the way it bends (toward +z),
// side across its vane.
export function featherAt() {
  const dir = new THREE.Vector3(...FEATHER.dir).normalize();
  const [base, sn] = drape(new THREE.Vector3(dir.x * SA, dir.y * SB, dir.z * SC), 0);
  const n0 = sn.clone().add(new THREE.Vector3(0, FEATHER.upright, 0)).normalize();
  const back = new THREE.Vector3(0, 0, 1).addScaledVector(n0, -n0.z).normalize();
  return { base, n0, back, side: new THREE.Vector3().crossVectors(n0, back).normalize() };
}
export function featherplume(/** @type {boolean} */ simple) {
  const { base, n0, back, side } = featherAt();
  const steps = simple ? 5 : 10;
  const spine = /** @type {THREE.Vector3[]} */ ([]);
  const p = base.clone().addScaledVector(n0, -0.002);
  for (let i = 0; i < steps; i++) {
    spine.push(p.clone());
    const t = (i + 0.5) / (steps - 1), ang = FEATHER.bend * t;
    p.addScaledVector(n0.clone().multiplyScalar(Math.cos(ang)).addScaledVector(back, Math.sin(ang)), FEATHER.len / (steps - 1));
  }
  const quillN = spine.map(() => side.clone());
  const quill = tube(spine, quillN, { sides: simple ? 3 : 4, radius: (i) => 0.0034 * (1 - 0.6 * (i / (steps - 1))), colour: () => FEATHER_QUILL });
  // the vane: from vaneFrom up the spine, widest a third of the way up, to a point
  const i0 = Math.max(1, Math.round(FEATHER.vaneFrom / FEATHER.len * (steps - 1)));
  const vn = steps - i0, notch = Math.round(vn * 0.55);
  const tipHex = rgb(FEATHER_VANE[1]);
  const W = simple ? [-1, 0, 1] : [-1, -0.5, 0, 0.5, 1];
  const vane = grid(vn, W.length, {}, (i, j) => {
    const t = i / (vn - 1), e = W[j];
    let w = FEATHER.vaneW * Math.sin(Math.PI * Math.min(1, 0.22 + 0.78 * t) ** 0.8) * (1 - t ** 4) * (e < 0 ? 0.7 : 1);
    if (!simple && e === -1 && i === notch) w *= 0.45;
    const along = spine[Math.min(steps - 1, i0 + i + 1)].clone().sub(spine[i0 + i]).normalize();
    const pt = spine[i0 + i].clone().addScaledVector(side, e * w).addScaledVector(n0, e ? -Math.abs(e) * w * 0.28 : 0.0016)
      .addScaledVector(along, Math.abs(e) * w * 0.35);
    const bar = !simple && e !== 0 && i % 2 === 1 && t < 0.85;
    const c = Math.abs(e) === 1 && !simple ? mix(FEATHER_EDGE, tipHex, t) : bar ? mix(FEATHER_BAR, tipHex, t) : mix(FEATHER_VANE[0], tipHex, t);
    return { p: pt, c, out: back.clone().cross(side) };
  });
  // a little band round the quill's foot, resting on the skull, a bead on its front
  const segs = simple ? 6 : 8;
  const band = grid(segs, 2, { wrapU: true }, (i, j) => {
    const a = (i / segs) * Math.PI * 2;
    const q = base.clone().addScaledVector(side, Math.cos(a) * FEATHER.bandR).addScaledVector(back, Math.sin(a) * FEATHER.bandR);
    const [pp, n] = drape(q, 0.002);
    return { p: j ? pp.clone().addScaledVector(n0, FEATHER.band) : pp, c: FEATHER_BAND, out: q.clone().sub(base) };
  });
  const bead = blob(0.0055, 5, 3, base.clone().addScaledVector(n0, FEATHER.band * 0.55).addScaledVector(back, -FEATHER.bandR - 0.002), [1, 1, 1], 0xf2c14e);
  return finish('featherplume', [quill, vane, backFace(vane), band, bead]);
}

// Party Hat (a gift outfit, src/foundwear/gifts.js: the birthday's): a paper
// cone standing on the crown of the head, its tip leaning a little to her
// right, with spiral stripes of teal, gold and purple, a white frill round its
// foot lying on the skull and a white pompom on top.
const PARTYHAT = { at: [0.008, 0.004], r: 0.05, h: 0.135, lean: 0.03, frill: 0.0065, pom: 0.019 };
const PARTYHAT_STRIPES = [0x4ec9d4, 0xf5c518, 0x8a5cf0];
const PARTYHAT_WHITE = 0xfdfaf2;
export function partyhat(/** @type {boolean} */ simple) {
  const segs = simple ? 10 : 20, rows = simple ? 4 : 9;
  const [cx, cz] = PARTYHAT.at, R = PARTYHAT.r;
  const foot = (/** @type {number} */ i) => {
    const th = (i / segs) * Math.PI * 2, x = cx + Math.sin(th) * R, z = cz - Math.cos(th) * R;
    return drape(new THREE.Vector3(x, skullY(x, z), z), 0.002)[0];
  };
  const tip = new THREE.Vector3(cx + PARTYHAT.lean, skullY(cx, cz) + PARTYHAT.h, cz);
  const axis = new THREE.Vector3(cx, skullY(cx, cz), cz);
  const cone = grid(segs, rows, { wrapU: true }, (i, j) => {
    const t = j / (rows - 1), p = foot(i).lerp(tip, t);
    const band = Math.floor(t * 4.5 + (i / segs) * 3) % 3;
    return { p, c: PARTYHAT_STRIPES[band], out: p.clone().sub(axis.clone().lerp(tip, t)) };
  });
  // the frill: a soft tube round the cone's foot, resting on the skull
  const centres = [], normals = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2, x = cx + Math.sin(th) * (R + 0.002), z = cz - Math.cos(th) * (R + 0.002);
    const [p, n] = drape(new THREE.Vector3(x, skullY(x, z), z), PARTYHAT.frill + 0.001);
    centres.push(p); normals.push(n);
  }
  const frill = tube(centres, normals, { closed: true, sides: simple ? 3 : 4, radius: (i) => PARTYHAT.frill * (simple ? 1 : 0.85 + 0.15 * (i % 2)), colour: () => PARTYHAT_WHITE });
  const pom = blob(PARTYHAT.pom, simple ? 5 : 8, simple ? 4 : 6, tip.clone().add(new THREE.Vector3(0.002, PARTYHAT.pom * 0.6, 0)), [1, 1, 1], (uy) => mix(0xe8e0d0, PARTYHAT_WHITE, (uy + 1) / 2));
  return finish('partyhat', [cone, frill, pom]);
}

// Birthday Hat (a gift outfit, hers alone: the birthday event gives it): a
// real party hat, its wide foot sitting across the top of the head between
// the ears, a lilac cone with straight sides narrowing to a slim tip, standing
// straight up the head's own up axis (no sideways lean: the owner,
// 2026-11-21; the tip raked back only a hair). Raised white and gold polka
// dots, a gold trim round its foot on the skull, and a small fluffy tuft of
// eight little lumps on the tip (not a scoop: the owner, 2026-11-21).
// Measured from its rim, so the wider foot sitting lower on the dome does not
// lift the tip past the shop picture's top.
const BDAYHAT = { at: [0, 0.004], r: 0.068, h: 0.158, rake: 0.006, trim: 0.0066, dot: 0.012, taper: 1.18 };
const BDAYHAT_LILAC = 0xc39be8, BDAYHAT_SHADE = 0xa97fd6, BDAYHAT_DOTS = [0xfffaf2, 0xfffaf2, 0xf5c518], BDAYHAT_TRIM = 0xf5c518;
// the tuft: [x, y, z, r] round the tip, a low ring of five and three above
const BDAYHAT_TUFT = [[0, 0.005, -0.009, 0.0102], [0.0086, 0.005, -0.0028, 0.0102], [0.0053, 0.005, 0.0073, 0.0102], [-0.0053, 0.005, 0.0073, 0.0102], [-0.0086, 0.005, -0.0028, 0.0102],
  [0.0045, 0.0135, 0.002, 0.009], [-0.0045, 0.0135, 0.002, 0.009], [0, 0.0145, -0.0045, 0.009]];
export function birthdayhat(/** @type {boolean} */ simple) {
  const segs = simple ? 10 : 20, rows = simple ? 4 : 6;
  const [cx, cz] = BDAYHAT.at, R = BDAYHAT.r;
  const footAt = (/** @type {number} */ th) => {
    const x = cx + Math.sin(th) * R, z = cz - Math.cos(th) * R;
    return drape(new THREE.Vector3(x, skullY(x, z), z), 0.002)[0];
  };
  const rimY = skullY(cx + R, cz);
  const tip = new THREE.Vector3(cx, rimY + BDAYHAT.h, cz + BDAYHAT.rake);
  const axis = new THREE.Vector3(cx, rimY, cz);
  // straight up from the foot to the tip, the girth narrowing a little faster
  // than a plain cone toward the top (taper), so the tip is slim
  const surface = (/** @type {number} */ th, /** @type {number} */ t) => {
    const foot = footAt(th), onAxis = axis.clone().lerp(tip, t);
    const k = (1 - t) ** BDAYHAT.taper;
    return onAxis.add(foot.sub(axis).multiplyScalar(k));
  };
  const outAt = (/** @type {THREE.Vector3} */ p, /** @type {number} */ t) => { const o = p.clone().sub(axis.clone().lerp(tip, t)); o.y = 0; return o; };
  const cone = grid(segs, rows, { wrapU: true }, (i, j) => {
    const t = j / (rows - 1), th = (i / segs) * Math.PI * 2, p = surface(th, t);
    return { p, c: mix(BDAYHAT_SHADE, BDAYHAT_LILAC, Math.min(1, 0.4 + t)), out: outAt(p, t) };
  });
  // the trim: a soft gold tube round the cone's foot, resting on the skull
  const centres = [], normals = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2, x = cx + Math.sin(th) * (R + 0.002), z = cz - Math.cos(th) * (R + 0.002);
    const [p, n] = drape(new THREE.Vector3(x, skullY(x, z), z), BDAYHAT.trim + 0.001);
    centres.push(p); normals.push(n);
  }
  const trim = tube(centres, normals, { closed: true, sides: simple ? 3 : 4, radius: () => BDAYHAT.trim, colour: () => BDAYHAT_TRIM });
  // the polka dots: raised beads half sunk in the cone, in staggered rings
  const parts = [cone, trim];
  const rings = simple ? [[0.18, 4], [0.45, 3]] : [[0.14, 6], [0.35, 5], [0.55, 4], [0.74, 2]];
  let k = 0;
  rings.forEach(([t, n], r) => {
    for (let i = 0; i < n; i++) {
      const th = ((i + (r % 2) * 0.5) / n) * Math.PI * 2 + 0.4;
      const p = surface(th, t), out = outAt(p, t).normalize();
      const size = BDAYHAT.dot * (1 - 0.4 * t);
      parts.push(blob(size, simple ? 4 : 5, simple ? 2 : 3, p.addScaledVector(out, size * 0.15), [1, 1, 1], BDAYHAT_DOTS[k++ % BDAYHAT_DOTS.length]));
    }
  });
  // the tuft: little soft lumps on the tip, creamy below and whiter on top
  for (const [x, y, z, r] of simple ? BDAYHAT_TUFT.slice(0, 5) : BDAYHAT_TUFT) {
    parts.push(blob(r, simple ? 4 : 5, 3, tip.clone().add(new THREE.Vector3(x, y, z)), [1, 0.9, 1], (uy) => mix(0xe6dcef, 0xfffcf6, (uy + 1) / 2)));
  }
  return finish('birthdayhat', parts);
}

// Crystal Circlet (the Crystal Cave's forge prize): a thin silver band, its bottom edge on the skull ring at the brow, three small crystals (sky, rose, gold) across the front.
export function crystalcirclet(/** @type {boolean} */ simple) {
  const cols = simple ? 12 : 20, ring = (/** @type {number} */ phi, /** @type {number} */ h) => { const p = ringPoint(phi, 0.14), n = skullNormal(p); return p.addScaledVector(n, 0.003).add(new THREE.Vector3(0, h, 0)); };
  const band = grid(cols, 2, { wrapU: true }, (i, j) => { const phi = (i / cols) * Math.PI * 2; return { p: ring(phi, j * 0.014), c: j ? 0xe4e9f2 : 0xaab3c4, out: new THREE.Vector3(Math.sin(phi), 0, -Math.cos(phi)) }; });
  const gems = [-0.3, 0, 0.3].map((phi, k) => blob(k === 1 ? 0.016 : 0.012, simple ? 4 : 6, simple ? 3 : 4, ring(phi, 0.01 + (k === 1 ? 0.004 : 0)).addScaledVector(new THREE.Vector3(Math.sin(phi), 0, -Math.cos(phi)), 0.007), [1, 1.25, 0.8], [0x62b8ff, 0xff6fa8, 0xffc65a][k]));
  return finish('crystalcirclet', [band, backFace(band), ...gems]);
}

// Pearl Crown (the Reef's Treasure Chest prize): a thin gold band at the brow with a ring of round pearls standing on it, the front one larger and the others rising and falling a little like a crown's points.
export function pearlcrown(/** @type {boolean} */ simple) {
  const cols = simple ? 12 : 20, ring = (/** @type {number} */ phi, /** @type {number} */ h) => { const p = ringPoint(phi, 0.14), n = skullNormal(p); return p.addScaledVector(n, 0.003).add(new THREE.Vector3(0, h, 0)); };
  const band = grid(cols, 2, { wrapU: true }, (i, j) => { const phi = (i / cols) * Math.PI * 2; return { p: ring(phi, j * 0.012), c: j ? 0xf4d27a : 0xc99a2e, out: new THREE.Vector3(Math.sin(phi), 0, -Math.cos(phi)) }; });
  const n = simple ? 6 : 9;
  const pearls = Array.from({ length: n }, (_, k) => {
    const phi = (k / n) * Math.PI * 2 + (n % 2 ? 0 : 0.2), front = k === 0;
    return blob(front ? 0.019 : 0.013, simple ? 4 : 6, simple ? 3 : 4, ring(phi, 0.022 + (k % 2 ? 0.0 : 0.01) + (front ? 0.008 : 0)).addScaledVector(new THREE.Vector3(Math.sin(phi), 0, -Math.cos(phi)), 0.004), [1, 1, 1], front ? 0xfffaf4 : 0xf6ecee);
  });
  return finish('pearlcrown', [band, backFace(band), ...pearls]);
}

// Reindeer Antlers (a Christmas shop item): a soft brown headband round the crown, two small antlers rising from it (a beam
// curving up and out with two short tines), and a red ribbon bow tied at the front of the band. One vertex-coloured mesh.
const ANTLER = 0xa5754a, ANTLER_TIP = 0xcfa06c, ANTLER_BAND = 0x6b4a2a, ANTLER_BOW = 0xd8303c;
export function reindeerantlers(/** @type {boolean} */ simple) {
  const cols = simple ? 12 : 20, side = simple ? 3 : 4;
  const ring = (/** @type {number} */ phi, /** @type {number} */ h) => { const p = ringPoint(phi, 0.135), n = skullNormal(p); return p.addScaledVector(n, 0.003).add(new THREE.Vector3(0, h, 0)); };
  const band = grid(cols, 2, { wrapU: true }, (i, j) => { const phi = (i / cols) * Math.PI * 2; return { p: ring(phi, j * 0.012), c: ANTLER_BAND, out: new THREE.Vector3(Math.sin(phi), 0, -Math.cos(phi)) }; });
  const parts = [band, backFace(band)];
  const branch = (/** @type {THREE.Vector3} */ from, /** @type {number[][]} */ steps) => {
    const pts = steps.map(([x, y, z]) => from.clone().add(new THREE.Vector3(x, y, z)));
    return tube(pts, pts.map(() => new THREE.Vector3(0, 0, 1)), { sides: side, radius: (i) => 0.0075 * (1 - i / (pts.length + 1)), colour: (i) => (i > pts.length - 3 ? ANTLER_TIP : ANTLER) });
  };
  for (const s of [-1, 1]) {
    const base = ring(s * 1.15, 0.006).add(new THREE.Vector3(0, 0.006, 0));
    parts.push(branch(base, [[0, 0, 0], [s * 0.01, 0.03, 0], [s * 0.022, 0.056, 0.002], [s * 0.032, 0.082, 0.004], [s * 0.036, 0.1, 0.004]]));
    parts.push(branch(base.clone().add(new THREE.Vector3(s * 0.011, 0.034, 0)), [[0, 0, 0], [-s * 0.012, 0.022, -0.004], [-s * 0.02, 0.04, -0.006]]));
    if (!simple) parts.push(branch(base.clone().add(new THREE.Vector3(s * 0.026, 0.068, 0.003)), [[0, 0, 0], [s * 0.014, 0.014, 0.004], [s * 0.024, 0.03, 0.006]]));
  }
  const front = ring(0, 0.006);
  parts.push(...bow(front.clone().add(new THREE.Vector3(0, 0.013, -0.005)), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0), ANTLER_BOW, 0.026, simple));
  return finish('reindeerantlers', parts);
}

export const CLIPS_SHAPES = Object.freeze({ STARFISH, FEATHER, PARTYHAT, BDAYHAT, ANTLER });

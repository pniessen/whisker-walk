// ALPINE VILLAGE: NATURE CORNERS. Three small natural scenes a child can name, each one big thing with a few middle things and one or two tiny finds, 1 to 3 m from a path (never scattered bits):
//   THE FALLEN SPRUCE beside the arrival lane (a weathered log, moss painted over its top and shaded flank, a stair of red-banded bracket fungi on the path side, ferns at both ends, two fly agarics at its foot and two spruce cones);
//   THE CUT STUMP beside the lane's nearer edge (flared roots in one piece with the trunk, growth rings on the top, moss up its north foot, two shelf fungi, a Roman snail on the rim, ferns);
//   THE MOSSY BOULDER beside the west path (grey stone with moss on its top and lichen freckles, three small stones at its foot, a skylark's nest of straw with three speckled eggs in its lee, ferns at both ends).
// True to the high Alps: spruce, bracket fungi (Fomitopsis), fly agaric under spruce, Roman snails, lady-ferns in the damp at logs and rocks, and ground-nesting skylarks in the meadow.
// Look only: ONE merged non-casting mesh of our own (one draw, drawn with alpinecornerlathe.js: each surface is one swept shape with its colour painted into it) and ONE call to the kit's fern (one draw): two draws, about 2,400 triangles on HIGH,
// no collider, no light, no random draw (hash01 of the place), nothing but the fern fronds moves (the kit's own wind; reduced motion holds its still frame). LOW draws the three big things with plainer ends and half the ferns, LITE none.
// Part of the lazy stage (alpinestageb.js wraps the life slot with withCorners); nothing here runs at start-up.
import * as THREE from 'three';
import { litMaterial } from '../render/materials.js';
import { makeFern } from './natureplantflora.js';
import { hash01 } from './hashmath.js';
import { slopeY, pathGap } from './alpinevillageplan.js';
import { woodpileLevel } from './alpinewoodpile.js';
import { lathe, soup, soupGeometry, rgb, mix, clamp01, patch, angleToward } from './alpinecornerlathe.js';

/** @typedef {import('./alpinecornerlathe.js').V3} V3 */
/** @typedef {{ tier?: unknown, reducedMotion?: boolean, scene?: THREE.Scene } | undefined} Ctx */

const gy = (/** @type {number} */ x, /** @type {number} */ z) => slopeY(x, z);
/** Where everything stands, in metres (the plan's own frame: north is -z). Pure data: test/alpine.contract.test.js reads it to keep every corner clear of the paths and the colliders. */
export const CORNERS = Object.freeze({
  log: Object.freeze({ a: /** @type {[number, number]} */ ([2.75, 34.3]), b: /** @type {[number, number]} */ ([2.95, 31.7]), r0: 0.27, r1: 0.22 }),
  stump: Object.freeze({ x: 3.3, z: 30.8, r: 0.3, h: 0.55 }),
  boulder: Object.freeze({ x: -32.8, z: 20.5, r: 0.7 }),
});
/** The kit ferns' places (x, z, scale). */
export const FERNS = Object.freeze([
  [2.7, 35.5, 0.9], [4.5, 32.7, 0.85], // the log's south end and its far side
  [4.4, 30.7, 0.8], // the stump
  [-33.5, 22.3, 0.9], [-33.2, 18.7, 0.85], // the boulder's two ends
].map(([x, z, scale]) => Object.freeze({ x, z, scale })));
/** A seeded rule of thumb: each place keeps the same turn every walk. */
const yawOf = (/** @type {number} */ x, /** @type {number} */ z) => hash01(x, z, 5) * Math.PI * 2;

const BARK = [rgb(0x6a5a49), rgb(0x4b3b2f), rgb(0x7d6b57)], MOSS = [rgb(0x4d7a30), rgb(0x6c9a42), rgb(0x86a94e)];
const WOOD = [rgb(0xdcc08c), rgb(0xb89860), rgb(0xe6d0a0)], STONE = [rgb(0x8a867c), rgb(0x76736b), rgb(0x9b968a)], LICHEN = [rgb(0xb9b46c), rgb(0xcfc888)];
const dark = (/** @type {V3} */ c, /** @type {number} */ k) => /** @type {V3} */ ([c[0] * k, c[1] * k, c[2] * k]);

/** The fallen spruce: a tapering log sunk a little into the slope, moss painted over its top, bark silvered and streaked, both ends cut flat with growth rings. Lies along the slope, so it touches the ground all along. */
function log(/** @type {import('./alpinecornerlathe.js').Soup} */ S, /** @type {number} */ seg, /** @type {boolean} */ fine) {
  const { a, b, r0, r1 } = CORNERS.log, y0 = gy(a[0], a[1]) + r0 * 0.72, y1 = gy(b[0], b[1]) + r1 * 0.72;
  const L = Math.hypot(b[0] - a[0], y1 - y0, b[1] - a[1]), up = /** @type {V3} */ ([(b[0] - a[0]) / L, (y1 - y0) / L, (b[1] - a[1]) / L]);
  const rows = [[0, 0], [0, 0.9 * r0], [0.012, r0]];
  for (let k = 1; k <= 5; k++) rows.push([(L * k) / 6, (r0 + (r1 - r0) * (k / 6)) * (0.96 + 0.08 * hash01(k, 3, 11))]);
  rows.push([L - 0.012, r1], [L, 0.9 * r1], [L, 0]);
  const n = rows.length;
  lathe(S, {
    at: [a[0], y0, a[1]], up, rows, seg,
    bump: (i, j) => 0.93 + 0.1 * hash01(i * 1.7, j * 2.3, 21) + (j % 2 ? 0 : 0.04),
    tone: ({ n: nr, i, j, f, at }) => {
      const cap = i <= 1 || i >= n - 2;
      if (cap) return i === 0 || i === n - 1 ? WOOD[0] : mix(WOOD[1], WOOD[2], 0.3);
      const ridge = j % 2 ? 0.8 : 1; // furrows run along the bark
      const bark = mix(BARK[0], BARK[Math.floor(patch(at.x, at.y, at.z, 31, 9) * 2.99) % 3], 0.5 + 0.4 * patch(at.x * 4, at.y, at.z * 4, 32, 5));
      const want = nr[1] * 0.9 + (patch(at.x, at.y, at.z, 33, 7) - 0.5) * 2.6 - 0.62 + (-nr[2] * 0.2); // moss: the top and the shaded flank, in patches that follow the bark
      const m = clamp01(want * 4); // sharp edged patches, not a wash
      const c = mix(dark(bark, ridge), mix(MOSS[0], MOSS[2], patch(at.x, at.y, at.z, 35, 12)), m * 0.92);
      return nr[1] < -0.35 ? dark(c, 0.6) : dark(c, f < 0.05 || f > 0.95 ? 0.9 : 1);
    },
  });
}

/** One half-round bracket fungus (Fomitopsis): a dark brown base, a red-orange band, a cream rim, a pale underside; stands out of a surface at (x, y, z) toward d. */
function shelf(/** @type {import('./alpinecornerlathe.js').Soup} */ S, /** @type {V3} */ at, /** @type {V3} */ d, /** @type {number} */ R, /** @type {number} */ salt) {
  const up = /** @type {V3} */ ([0, 1, 0]), c = angleToward(up, d);
  const T = R * 0.42; // a hoof: thick at the log, thinning to a rounded front edge, a pale underside
  lathe(S, {
    at, up, seg: 5, from: c - Math.PI * 0.5, to: c + Math.PI * 0.5,
    rows: [[-T * 0.3, 0], [-T * 0.55, 0.6 * R], [-T * 0.35, R], [T * 0.25, 0.95 * R], [T * 0.8, 0.5 * R], [T, 0]], // traced from the underside out round the rim and back over the top, so every face points out
    bump: (i, j) => 0.93 + 0.12 * hash01(salt + i, j, 41),
    tone: ({ i }) => i === 5 ? rgb(0x4a382b) : i === 4 ? rgb(0x9c4a28) : i === 3 ? rgb(0xe8d9a8) : i === 2 ? rgb(0xeee2b8) : rgb(0xe2d29c),
  });
}

/** A fly agaric under the spruce: a cream stem, a red cap with white flecks painted on, a pale ring of gills underneath. Height 0.13 m at scale 1. */
function agaric(/** @type {import('./alpinecornerlathe.js').Soup} */ S, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ s) {
  const y = gy(x, z) - 0.01, k = (/** @type {number} */ v) => v * s;
  lathe(S, { at: [x, y, z], seg: 5, rows: [[0, k(0.013)], [k(0.082), k(0.01)], [k(0.082), 0]], tone: () => rgb(0xe9e1cc) });
  lathe(S, {
    at: [x, y, z], seg: 7, rows: [[k(0.078), k(0.012)], [k(0.072), k(0.06)], [k(0.1), k(0.05)], [k(0.13), 0]],
    bump: (i, j) => 0.94 + 0.1 * hash01(x + i, z + j, 51),
    tone: ({ i, at }) => (i === 0 ? rgb(0xe6ddbf) : patch(at.x, at.y, at.z, 52, 90) > 0.62 ? rgb(0xf3eee0) : mix(rgb(0xc2322a), rgb(0x9e2822), clamp01((patch(at.x, at.y, at.z, 53, 20) - 0.3)))),
  });
}

/** A spruce cone lying on the slope: brown scales in rings, a rounded base and a blunt tip. */
function cone(/** @type {import('./alpinecornerlathe.js').Soup} */ S, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ yaw) {
  const y = gy(x, z) + 0.022, d = /** @type {V3} */ ([Math.cos(yaw), -0.05, Math.sin(yaw)]);
  lathe(S, {
    at: [x, y, z], up: d, seg: 6, rows: [[0, 0], [0.012, 0.02], [0.04, 0.03], [0.08, 0.027], [0.112, 0.014], [0.125, 0]],
    bump: (i, j) => (i % 2 ? 1.1 : 0.92) + 0.05 * hash01(i, j, 61),
    tone: ({ i }) => (i % 2 ? rgb(0x8a6340) : rgb(0x6a4a2e)),
  });
}

/** The corner of the fallen spruce: the log, its shelf fungi on the path side, the agarics at its foot, the cones. */
function logCorner(/** @type {import('./alpinecornerlathe.js').Soup} */ S, /** @type {boolean} */ fine) {
  const { a, b, r0, r1 } = CORNERS.log, dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
  log(S, fine ? 10 : 8, fine);
  const out = /** @type {V3} */ ([dz / len, 0, -dx / len]); // the horizontal sideways direction toward the lane (west)
  for (const [t, lift, R] of [[0.26, 0.08, 0.17], [0.26, 0.6, 0.12], [0.55, 0.3, 0.22], [0.8, 0.1, 0.16], [0.8, 0.5, 0.1]]) {
    if (!fine && R < 0.15) continue;
    const r = r0 + (r1 - r0) * t, x = a[0] + dx * t, z = a[1] + dz * t, y = gy(x, z) + r * 0.72 + r * lift, h = r * Math.sqrt(1 - lift * lift) * 0.9;
    shelf(S, [x + out[0] * h, y, z + out[2] * h], out, R, Math.round(t * 10 + lift * 100));
  }
  if (!fine) return;
  agaric(S, 2.15, 34.9, 1); agaric(S, 1.95, 34.55, 0.7);
  cone(S, 2.2, 32.9, 0.7);
}

/** The cut stump: roots flaring out of the trunk in one piece, bark streaked and mossy at its north foot, a flat top with growth rings; two shelf fungi on the path side and a Roman snail on the rim. */
function stumpCorner(/** @type {import('./alpinecornerlathe.js').Soup} */ S, /** @type {boolean} */ fine) {
  const { x, z, r, h } = CORNERS.stump, y = gy(x, z) - 0.03, ph = hash01(x, z, 71) * 6.28;
  const rows = [[0, r * 1.18], [0.06, r * 1.0], [0.18, r * 0.88], [h - 0.02, r * 0.84], [h, r * 0.8], [h + 0.005, r * 0.74], [h + 0.006, r * 0.5], [h + 0.006, r * 0.26], [h + 0.006, 0]];
  lathe(S, {
    at: [x, y, z], seg: fine ? 10 : 8, rows,
    bump: (i, j) => (i < 3 ? 1 + 0.2 * Math.max(0, Math.cos(3 * (j / (fine ? 10 : 8)) * Math.PI * 2 + ph)) * (1 - i * 0.35) : 1) * (0.96 + 0.08 * hash01(i, j, 72)),
    tone: ({ n, i, j, at }) => {
      if (i >= 5) return i === 5 ? rgb(0x8a6e4a) : mix(WOOD[i % 2 ? 1 : 0], WOOD[2], 0.25 + 0.2 * hash01(i, 1, 73)); // the rings: tan and pale in turn
      const bark = dark(mix(BARK[0], BARK[1], patch(at.x * 6, at.y * 2, at.z * 6, 74, 4)), j % 2 ? 0.78 : 1);
      const damp = clamp01((0.5 - (at.y - y) * 1.6) * 0.8 + (-n[2]) * 0.45 + (patch(at.x, at.y, at.z, 75, 8) - 0.5) * 0.9 - 0.25); // moss: low down and on the north side
      return mix(bark, mix(MOSS[0], MOSS[1], patch(at.x, at.y, at.z, 76, 10)), clamp01((damp - 0.2) * 3.5) * 0.92);
    },
  });
  if (!fine) return;
  for (const [yaw, lift, R] of [[Math.PI, 0.3, 0.13]]) shelf(S, [x + Math.cos(yaw) * r * 0.82, y + h * (0.35 + lift) , z + Math.sin(yaw) * r * 0.82], [Math.cos(yaw), 0, Math.sin(yaw)], R, Math.round(yaw * 9));
  snail(S, x - 0.06, y + h + 0.006, z + 0.05);
}

/** A Roman snail on a flat surface: a banded shell and a pale body with two feelers, about 7 cm long. */
function snail(/** @type {import('./alpinecornerlathe.js').Soup} */ S, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) {
  const yaw = 1.9, dx = Math.cos(yaw), dz = Math.sin(yaw);
  lathe(S, { at: [x - dx * 0.025, y, z - dz * 0.025], up: [dx, 0.1, dz], seg: 6, rows: [[0, 0], [0.006, 0.011], [0.03, 0.013], [0.06, 0.009], [0.075, 0]], tone: ({ i }) => mix(rgb(0xb5aa94), rgb(0xd1c8b0), i / 4) });
  lathe(S, {
    at: [x - dx * 0.005, y + 0.002, z - dz * 0.005], seg: 8, rows: [[0, 0.03], [0.014, 0.036], [0.034, 0.03], [0.047, 0.014], [0.052, 0]],
    bump: (i, j) => 0.95 + 0.08 * hash01(i, j, 81),
    tone: ({ a, i }) => (Math.sin(a * 2 + i * 0.9) > 0.35 ? rgb(0x8a6238) : rgb(0xcfae72)),
  });
  for (const s of [-1, 1]) lathe(S, { at: [x + dx * 0.04 - dz * 0.006 * s, y + 0.012, z + dz * 0.04 + dx * 0.006 * s], up: [dx * 0.4 - dz * 0.3 * s, 1, dz * 0.4 + dx * 0.3 * s], seg: 3, rows: [[0, 0.0035], [0.03, 0.0022], [0.034, 0]], tone: () => rgb(0xa89f8a) });
}

/** A weathered stone, flat-faced, grey with moss on top and lichen freckles: R is its half-width, `squash` its height as a share of R. */
function stone(/** @type {import('./alpinecornerlathe.js').Soup} */ S, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ R, /** @type {number} */ squash, /** @type {number} */ seg, /** @type {number} */ salt, /** @type {number} */ mossy) {
  const y = gy(x, z) - R * 0.22, rows = [], N = seg > 7 ? 6 : 4;
  for (let i = 0; i <= N; i++) { const phi = -0.2 + (i / N) * (Math.PI / 2 + 0.2); rows.push([R * squash * Math.sin(phi), i === N ? 0 : R * Math.cos(phi)]); }
  lathe(S, {
    at: [x, y, z], seg, rows, flat: true,
    bump: (i, j) => 0.8 + 0.4 * hash01(i + salt, j * 1.3, salt),
    tone: ({ n, at }) => {
      const band = 0.9 + 0.2 * Math.sin(at.y * 24 + patch(at.x, 0, at.z, salt + 5, 4) * 6), base = dark(mix(STONE[0], STONE[Math.floor(hash01(at.x, at.z, salt) * 2.99) % 3], 0.5), band), top = clamp01((n[1] * 0.55 + (patch(at.x, at.y, at.z, salt + 1, 8) - 0.5) * 2.6 - 0.42) * 4) * mossy;
      const lichen = patch(at.x, at.y, at.z, salt + 2, 30) > 0.68 && n[1] < 0.8 ? 0.55 : 0;
      const c = mix(base, LICHEN[hash01(at.x, at.z, salt + 3) > 0.5 ? 1 : 0], lichen);
      return n[1] < -0.2 ? dark(c, 0.6) : mix(c, mix(MOSS[0], MOSS[1], patch(at.x, at.y, at.z, salt + 4, 10)), top * 0.92);
    },
  });
}

/** A skylark's nest: a bowl of dry grass stems with three speckled eggs in it (a ground nest, as skylarks and pipits make in a high meadow). */
function nest(/** @type {import('./alpinecornerlathe.js').Soup} */ S, /** @type {number} */ x, /** @type {number} */ z) {
  const y = gy(x, z) - 0.012;
  lathe(S, {
    at: [x, y, z], seg: 9, rows: [[0, 0], [0.004, 0.05], [0.016, 0.082], [0.038, 0.09], [0.05, 0.078], [0.046, 0.06], [0.03, 0.05], [0.026, 0.0]],
    bump: (i, j) => 0.93 + 0.14 * hash01(i, j, 91),
    tone: ({ i, at }) => (i >= 5 ? rgb(0x6b5a38) : mix(rgb(0xc8aa62), rgb(0x9a8048), patch(at.x * 8, at.y * 8, at.z * 8, 92, 3))),
  });
  for (let k = 0; k < 3; k++) {
    const a = 0.4 + k * 2.1, ex = x + Math.cos(a) * 0.024, ez = z + Math.sin(a) * 0.024;
    lathe(S, { at: [ex, y + 0.03, ez], up: [0.1 * Math.cos(a), 1, 0.1 * Math.sin(a)], seg: 5, rows: [[0, 0], [0.006, 0.012], [0.02, 0.016], [0.034, 0.012], [0.04, 0]], tone: ({ at }) => (patch(at.x, at.y, at.z, 93, 160) > 0.62 ? rgb(0x6f5c48) : rgb(0xd2c9b2)) });
  }
}

/** The corner of the mossy boulder: the stone, three small stones at its foot, the nest in its lee on the path side. */
function boulderCorner(/** @type {import('./alpinecornerlathe.js').Soup} */ S, /** @type {boolean} */ fine) {
  const { x, z, r } = CORNERS.boulder;
  stone(S, x, z, r, 0.8, fine ? 10 : 7, 101, 1);
  nest(S, x + 0.9, z + 0.12);
  if (!fine) return;
  stone(S, x - 0.9, z - 0.8, 0.17, 0.7, 7, 111, 0.5); stone(S, x + 0.6, z + 0.95, 0.12, 0.7, 7, 121, 0.4); stone(S, x - 1.0, z + 0.62, 0.1, 0.7, 7, 131, 0.5);
}

/** The corners' own geometry: 'high' everything, 'low' the three big things with plainer ends and no small finds but the nest, 'lite' nothing. */
export function cornersGeometry(/** @type {'high' | 'low' | 'lite'} */ level) {
  const S = soup();
  if (level !== 'lite') { logCorner(S, level === 'high'); stumpCorner(S, level === 'high'); boulderCorner(S, level === 'high'); }
  return soupGeometry(S);
}
/** The kit ferns' places for a level: all on HIGH (the kit itself draws about half on LOW), none on LITE. */
export function cornersFerns(/** @type {'high' | 'low' | 'lite'} */ level) {
  return level === 'lite' ? [] : FERNS.map((f) => ({ x: f.x, y: gy(f.x, f.z), z: f.z, scale: f.scale, yaw: yawOf(f.x, f.z) }));
}

/**
 * Adds the corners to a life object by chaining update and dispose onto it and keeping every other member. LITE adds nothing.
 * @template {{ dispose: () => void, group?: THREE.Object3D }} L
 * @param {L} life
 * @param {Ctx} ctx
 */
export function withCorners(life, ctx) {
  const level = woodpileLevel(/** @type {Parameters<typeof woodpileLevel>[0]} */ (ctx?.tier));
  const host = ctx?.scene ?? life.group;
  if (level === 'lite' || !host) return life;
  const geo = cornersGeometry(level), mat = litMaterial(0xffffff, { vertexColors: true, roughness: 0.93 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'alpine:corners';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const ferns = makeFern({ placements: cornersFerns(level), colours: [0x4f8a3c, 0x5a9444], seed: 9, tier: /** @type {import("./natureplantbase.js").TierLike} */ (ctx?.tier), reducedMotion: !!ctx?.reducedMotion });
  host.add(mesh, ferns.object);
  const inner = /** @type {{ update?: (dt: number, t: number, cat: { x: number, z: number } | null | undefined) => void, dispose: () => void }} */ (/** @type {unknown} */ (life));
  let done = false;
  return /** @type {L & { corners: THREE.Mesh, cornerFerns: typeof ferns }} */ (/** @type {unknown} */ ({
    ...life,
    corners: mesh,
    cornerFerns: ferns,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | null | undefined} */ cat) {
      inner.update?.(dt, t, cat);
      ferns.update(t, cat ?? undefined);
    },
    dispose() {
      inner.dispose();
      if (done) return;
      done = true;
      host.remove(mesh, ferns.object);
      geo.dispose();
      mat.dispose();
      ferns.dispose();
    },
  }));
}

/** Every corner piece's footprint as circles, for the tests (x, z, radius): where something solid-looking stands. */
export function cornerFootprints() {
  const { a, b, r0 } = CORNERS.log, { stump, boulder } = CORNERS;
  return [
    { x: a[0], z: a[1], r: r0 }, { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, r: r0 }, { x: b[0], z: b[1], r: r0 },
    { x: stump.x, z: stump.z, r: stump.r }, { x: boulder.x, z: boulder.z, r: boulder.r },
  ].map((c) => ({ ...c, gap: pathGap(c.x, c.z) - c.r }));
}

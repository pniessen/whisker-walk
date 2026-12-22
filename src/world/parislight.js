// THE ZINC QUAYS beauty pass "light and colour": the near world's light, laid on the ground as two soft decal meshes (no new light, no shadow map, no full-screen effect, no collider, nothing moves, so reduced motion shows the same frame).
//   paris-lc:shade (MULTIPLY blend: the ground's own colour times a number a little under 1, so cream stays cream, sand stays sand, pink stays pink, never grey or olive; at most a tenth darker even at the very centre): a round canopy shade
//     under each of the sixteen plane trees (thrown away from the low sun, which stands in the north-west), a darker touch where each trunk meets the ground, the carousel's canopy, and a soft foot along each building, the quay's retaining wall and the parapet.
//   paris-lc:sun (additive, warm): three pools of low golden light on the quay walk, between the tree shades, long in the sun's direction.
// Every disc is a fan of 12 sides whose rim fades to nothing, so no edge shows. Seeded by the plan's own trees (no random number, no clock). Part of the lazy stage: parisstageb.js's life hook adds it with addParisLight.
// LOW keeps every other piece (about half), LITE (bare, rung 7+) none.
import * as THREE from 'three';
import * as P from './parisplan.js';
import { hash01 } from './hashmath.js';

export const LC = Object.freeze({ shade: 'paris-lc:shade', sun: 'paris-lc:sun', sides: 12 });
const QY = P.LEVELS.quayY, LIFT = 0.05;
const AWAY = [0.83, 0.55]; // the way a shadow falls: the sun (src/render/rig.js SUN_POSITION) is at -x, -z
// multipliers of the ground's colour at the centre of a piece (a hair cooler in blue: the shaded side keeps its hue), and the warm light's own colour
const CANOPY = [0.79, 0.77, 0.82], TRUNK = [0.76, 0.74, 0.8], ROSE = [0.83, 0.78, 0.78], FOOT = [0.78, 0.76, 0.81], GOLD = [0.06, 0.04, 0.012], WHITE = [1, 1, 1], BLACK = [0, 0, 0];

/** 'lite' none, 'low' about half, else 'high'. */
export function lightLevel(/** @type {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} */ tier) {
  if (!tier) return 'high';
  if (tier.bare === true || tier.name === 'lite' || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** @typedef {{ pos: number[], col: number[] }} Buf */
const yAt = (/** @type {number} */ z) => (z > P.LEVELS.quayEdgeZ ? QY : 0) + LIFT;
const vert = (/** @type {Buf} */ b, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number[]} */ c) => { b.pos.push(x, y, z); b.col.push(c[0], c[1], c[2]); };

/** A fan of 12 triangles: the centre in colour `c`, the rim in `rim` (white for a multiply, black for a light), an ellipse of radii (rx, rz) turned by `yaw`. */
function disc(/** @type {Buf} */ b, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ yaw, /** @type {number[]} */ c, /** @type {number[]} */ rim) {
  const y = yAt(z), n = LC.sides, cs = Math.cos(yaw), sn = Math.sin(yaw);
  for (let i = 0; i < n; i++) {
    vert(b, x, y, z, c);
    for (const k of [i + 1, i]) {
      const t = (k / n) * Math.PI * 2, u = Math.cos(t) * rx, v = Math.sin(t) * rz;
      vert(b, x + u * cs - v * sn, y, z + u * sn + v * cs, rim);
    }
  }
}

/** A soft strip along x or z from (x0, z0) to (x1, z1), `w` wide on the `side` (+1 or -1) of the line: `c` at the line, white at the far edge. Two triangles (the material shows both faces). */
/** A soft pool: like disc, but with a mid ring at half the radius in a fifth of the colour, so the light fades like a lamp's and shows no edge. */
function pool(/** @type {Buf} */ b, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ yaw, /** @type {number[]} */ c) {
  const y = yAt(z), n = LC.sides, cs = Math.cos(yaw), sn = Math.sin(yaw), mid = c.map((v) => v * 0.22);
  const at = (/** @type {number} */ k, /** @type {number} */ f) => { const t = (k / n) * Math.PI * 2, u = Math.cos(t) * rx * f, v = Math.sin(t) * rz * f; return [x + u * cs - v * sn, z + u * sn + v * cs]; };
  for (let i = 0; i < n; i++) {
    const a = at(i, 0.5), b2 = at(i + 1, 0.5), c1 = at(i, 1), c2 = at(i + 1, 1);
    vert(b, x, y, z, c); vert(b, b2[0], y, b2[1], mid); vert(b, a[0], y, a[1], mid);
    vert(b, a[0], y, a[1], mid); vert(b, b2[0], y, b2[1], mid); vert(b, c2[0], y, c2[1], BLACK);
    vert(b, a[0], y, a[1], mid); vert(b, c2[0], y, c2[1], BLACK); vert(b, c1[0], y, c1[1], BLACK);
  }
}

function strip(/** @type {Buf} */ b, /** @type {number} */ x0, /** @type {number} */ z0, /** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ w, /** @type {number} */ side, /** @type {number[]} */ c, /** @type {number} */ y) {
  const horizontal = Math.abs(x1 - x0) >= Math.abs(z1 - z0), ox = horizontal ? 0 : side * w, oz = horizontal ? side * w : 0;
  vert(b, x0, y, z0, c); vert(b, x1, y, z1, c); vert(b, x1 + ox, y, z1 + oz, WHITE);
  vert(b, x0, y, z0, c); vert(b, x1 + ox, y, z1 + oz, WHITE); vert(b, x0 + ox, y, z0 + oz, WHITE);
}

/** The plane trees that cast shade on the ground. */
export function lightTrees() { return P.planeTrees().map((t) => ({ x: t.x, z: t.z, s: t.s })); }

/** The warm pools: in the gaps between the quay's row trees, put off the path's middle by a hash of the place (seeded, never random). */
export function sunPools() {
  const row = lightTrees().filter((t) => t.z > 11).sort((a, b) => a.x - b.x), out = /** @type {{ x: number, z: number }[]} */ ([]);
  for (let i = 0; i + 1 < row.length && out.length < 3; i++) {
    const x = (row[i].x + row[i + 1].x) / 2 + (hash01(row[i].x, row[i].z, 71) - 0.5) * 2, z = 9.6 + (hash01(row[i].x, row[i].z, 72) - 0.5) * 1.0;
    out.push({ x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100 });
  }
  return out;
}

/** Builds the buffers for a share of the pieces (1 all, 0.5 every other one). */
export function lightBuffers(/** @type {number} */ share = 1) {
  const shade = /** @type {Buf} */ ({ pos: [], col: [] }), sun = /** @type {Buf} */ ({ pos: [], col: [] });
  const every = share >= 1 ? 1 : 2, keep = (/** @type {number} */ i) => i % every === 0;
  const yaw = Math.atan2(AWAY[1], AWAY[0]);
  const nearest = new Set(lightTrees().map((t) => ({ t, g: P.pathGap(t.x, t.z) })).sort((a, b) => a.g - b.g).slice(0, 10).map((o) => o.t));
  lightTrees().forEach((t, i) => {
    if (!keep(i)) return;
    const r = 2.4 * t.s;
    disc(shade, t.x + AWAY[0] * 0.45 * t.s, t.z + AWAY[1] * 0.45 * t.s, r * 1.15, r * 0.9, yaw, CANOPY, WHITE); // the canopy's shade, longer the way the sun throws it
    if (nearest.has(t)) disc(shade, t.x, t.z, 0.8 * t.s, 0.8 * t.s, 0, TRUNK, WHITE); // where the trunk meets the ground
  });
  if (share >= 1) {
    disc(shade, P.CAROUSEL.x + AWAY[0] * 0.8, P.CAROUSEL.z + AWAY[1] * 0.8, P.CAROUSEL.r + 0.6, P.CAROUSEL.r + 0.2, yaw, ROSE, WHITE); // under the pink canopy
    for (const bd of [P.BAKERY, P.MANSARD]) {
      const x0 = bd.x - bd.w / 2, x1 = bd.x + bd.w / 2, z0 = bd.z - bd.d / 2, z1 = bd.z + bd.d / 2, y = QY + LIFT;
      strip(shade, x1, z0, x1, z1, 1.1, 1, FOOT, y); // the east side, away from the sun, the deepest
      strip(shade, x0, z1, x1, z1, 1.1, 1, FOOT, y);
      strip(shade, x0, z0, x1, z0, 0.8, -1, CANOPY, y); // the front and west: only a touch
      strip(shade, x0, z0, x0, z1, 0.8, -1, CANOPY, y);
    }
    strip(shade, P.PARIS_BOUNDS.minX, P.LEVELS.quayEdgeZ - 0.1, P.PARIS_BOUNDS.maxX, P.LEVELS.quayEdgeZ - 0.1, 0.9, -1, CANOPY, LIFT); // the retaining wall's foot, on the towpath
    for (const [a, c] of [[P.PARIS_BOUNDS.minX, P.PARAPET.gap[0] - 0.6], [P.PARAPET.gap[1] + 0.6, P.PARIS_BOUNDS.maxX]]) strip(shade, a, P.PARAPET.z + 0.35, c, P.PARAPET.z + 0.35, 1.1, 1, FOOT, LIFT); // the parapet throws a band south on the towpath
    sunPools().forEach((p, i) => pool(sun, p.x, p.z, 2.2 + 0.5 * hash01(p.x, p.z, 73), 1.1, yaw * (0.4 + 0.2 * (i % 2)), GOLD.map((v) => v * (1 + 0.25 * (i % 3)))));
  }
  return { shade, sun };
}

function mesh(/** @type {string} */ name, /** @type {Buf} */ b, /** @type {THREE.Blending} */ blending) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, premultipliedAlpha: true, toneMapped: false, depthWrite: false, fog: false, blending, side: THREE.DoubleSide, forceSinglePass: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.name = name; m.castShadow = false; m.receiveShadow = false; m.renderOrder = 2;
  Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true });
  return m;
}

/** The meshes for a tier: [] on LITE; an empty buffer is not drawn at all. */
export function makeLight(/** @type {Parameters<typeof lightLevel>[0]} */ tier) {
  const level = lightLevel(tier);
  if (level === 'lite') return [];
  const { shade, sun } = lightBuffers(level === 'low' ? 0.5 : 1);
  return [mesh(LC.shade, shade, THREE.MultiplyBlending), ...(sun.pos.length ? [mesh(LC.sun, sun, THREE.AdditiveBlending)] : [])];
}

/** Adds the pass to a life object (parislife.js's) by chaining dispose onto it and keeping every other member. */
export function addParisLight(/** @type {{ dispose(): void }} */ life, /** @type {{ scene?: THREE.Scene, tier?: Parameters<typeof lightLevel>[0] } | undefined} */ ctx) {
  const scene = ctx?.scene;
  if (!scene) return life;
  const ms = makeLight(ctx?.tier);
  for (const m of ms) scene.add(m);
  let done = false;
  return {
    ...life,
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      for (const m of ms) { scene.remove(m); m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); }
    },
  };
}

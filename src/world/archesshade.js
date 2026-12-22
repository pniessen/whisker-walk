// ARCHES beauty pass: LIGHT AND COLOUR of the near world (lazy: loaded with the life, never at start-up). The low sun stands north-west, so the red rock gets a warm lit side and a cooler, bluer shaded side
// (baked into its vertex colours, mean brightness of each mesh held), a darker hollow where stone meets the ground, brighter sun-bleached tops; the ground gets broad warm and cool drifts and a faint soft
// shade at the foot of every fin and of the north wall (baked into the ground's vertex colours, no extra triangles); and ONE small merged mesh of soft round shade discs (14 sides, faded to nothing at the rim)
// lies under each fallen stone, cairn, rim rock, arch foot, Balanced Rock and the shrubs and trees that stand on the ground, thrown a little away from the sun. No light, no shadow map, no collider, no clock,
// no random number (hash01 of a place); reduced motion, LOW and LITE all see the same still picture. LOW keeps half the discs, LITE none (the colours are a rebuild of what is already there, so they stay).
import * as THREE from 'three';
import * as P from './archesplan.js';
import { hash01 } from './hashmath.js';
import { smoothstep, tintGround } from './dressing.js';
import { archesPlantSpots } from './archesplantplan.js';
import { tierName } from './natureplantbase.js';

/** @typedef {{ x: number, z: number, r: number, a: number }} ShadeSpot */

const SUN = new THREE.Vector3(-36, 15, -24).normalize(); // render/rig.js SUN_POSITION: the shade falls toward +x, +z
const AWAY = { x: 0.83, z: 0.55 };
const SHADE_HEX = 0x2a160f; // a warm dark brown, never grey
const DISC_SIDES = 14, DISC_Y = 0.05, MAX_DISCS = 30;

/** Where the soft shade lies: [x, z, radius of the rock or crown, strength]. Every spot is on the ground, inside the walkable bounds; at most MAX_DISCS, in a fixed order. */
export function shadeSpots() {
  /** @type {ShadeSpot[]} */ const out = [];
  const B = P.ARCHES_BOUNDS, inside = (/** @type {number} */ x, /** @type {number} */ z) => x > B.minX + 1 && x < B.maxX - 1 && z > B.minZ + 1 && z < B.maxZ - 1;
  const add = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ r, /** @type {number} */ a) => { if (inside(x, z)) out.push({ x, z, r, a }); };
  for (const p of archesPlantSpots()) if (p.y < 0.3 && !p.far) add(p.x, p.z, 0.55 * p.scale + (p.kind === 'juniper' || p.kind === 'pinyon' ? 0.55 * p.scale : 0), 0.34); // the crown's shade
  add(P.BALANCED_ROCK.x, P.BALANCED_ROCK.z, 1.5, 0.4);
  add(P.BOWL.x - 7.5, P.BOWL.z - 1, 0.7, 0.32); add(P.BOWL.x - 7.5, P.BOWL.z - 1 - P.BOWL.archWide, 0.7, 0.32); // the freestanding arch's feet
  add(P.BOWL.x + 7.5, P.BOWL.z, 0.9, 0.3); // the frame stone
  for (const dx of [-2.2, 2.2]) add(P.DOUBLE_ARCH.x + dx, P.DOUBLE_ARCH.z, 0.8, 0.32);
  add(P.LANDING.x + 4, P.LANDING.z + 4, 0.55, 0.3);
  for (const s of P.stones()) add(s.x, s.z, 0.5 * s.s + 0.1, 0.34);
  for (const r of P.bowlRim()) add(r.x, r.z, r.r * 0.9, 0.28);
  for (const g of P.crustGardens()) for (const c of g.ring.slice(0, 2)) add(c.x, c.z, c.s + 0.1, 0.26);
  return out.slice(0, MAX_DISCS);
}

/** LOW keeps the half with the lowest hash of its place, LITE none, HIGH all. */
export function keepShade(/** @type {ShadeSpot[]} */ spots, /** @type {'high' | 'low' | 'lite'} */ tier) {
  if (tier === 'lite') return [];
  if (tier === 'high') return spots;
  const order = spots.map((s, i) => ({ i, h: hash01(s.x, s.z, 71) })).sort((a, b) => a.h - b.h || a.i - b.i);
  const keep = new Set(order.slice(0, Math.floor(spots.length / 2)).map((o) => o.i));
  return spots.filter((_s, i) => keep.has(i));
}

/** One merged, fan-shaped geometry: each disc is a centre vertex (the strength) and a rim of DISC_SIDES vertices at nothing, thrown 0.35 radius away from the sun. */
export function shadeGeometry(/** @type {ShadeSpot[]} */ spots) {
  const pos = new Float32Array(spots.length * DISC_SIDES * 9), col = new Float32Array(spots.length * DISC_SIDES * 12);
  _hex.setHex(SHADE_HEX);
  let p = 0, c = 0;
  const vert = (/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ a) => { pos[p++] = x; pos[p++] = DISC_Y; pos[p++] = z; col[c++] = _hex.r; col[c++] = _hex.g; col[c++] = _hex.b; col[c++] = a; };
  for (const s of spots) {
    const R = s.r * 2.1, cx = s.x + AWAY.x * s.r * 0.45, cz = s.z + AWAY.z * s.r * 0.45;
    for (let k = 0; k < DISC_SIDES; k++) {
      const a0 = (k / DISC_SIDES) * Math.PI * 2, a1 = ((k + 1) / DISC_SIDES) * Math.PI * 2;
      const stretch = (/** @type {number} */ a) => 1 + 0.35 * Math.max(0, Math.cos(a - Math.atan2(AWAY.z, AWAY.x))); // a little longer down-sun
      vert(cx, cz, s.a);
      vert(cx + Math.cos(a1) * R * stretch(a1), cz + Math.sin(a1) * R * stretch(a1), 0); // wound so the face looks up
      vert(cx + Math.cos(a0) * R * stretch(a0), cz + Math.sin(a0) * R * stretch(a0), 0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  return g;
}
const _hex = new THREE.Color();

/** What the ground's colour is multiplied by at (x, z): broad warm and cool drifts (mean one), and a faint soft shade at the foot of each fin (more on the side the sun leaves in shade) and of the north wall. */
export function lightTint(/** @type {number} */ x, /** @type {number} */ z) {
  const f = 0.5 * Math.sin(x * 0.11 + Math.sin(z * 0.09) * 1.7) + 0.5 * Math.sin(z * 0.13 - x * 0.05 + 1.3); // -1..1, about 15 m across
  const h = Math.sin(x * 0.23 + 2.1) * Math.sin(z * 0.19 - 0.7); // a second, smaller drift in value
  let dark = 0;
  for (const fin of P.FINS) {
    const dx = x - fin.x, dz = Math.max(fin.z0 - z, 0, z - fin.z1), d = Math.hypot(dx, dz) - fin.r;
    dark = Math.max(dark, (dx > 0 ? 0.42 : 0.3) * (1 - smoothstep(-0.2, dx > 0 ? 4.6 : 3.2, d)) ** 1.4);
  }
  dark = Math.max(dark, 0.34 * (1 - smoothstep(0, 5.5, z - (P.ARCHES_BOUNDS.minZ - 0.6)))); // the north wall's foot
  const k = 1 - dark;
  _t[0] = k * (1.045 + 0.12 * f + 0.02 * h); _t[1] = k * (1.045 + 0.02 * f + 0.02 * h); _t[2] = k * (1.03 - 0.15 * f + 0.02 * h) * (1 + 0.04 * dark); // warmer on the drifts that face the sun, bluer in the shade
  return _t;
}
const _t = [1, 1, 1];

const lum = (/** @type {number} */ r, /** @type {number} */ g, /** @type {number} */ b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/** Grades a stone mesh's vertex colours by which way each vertex faces: warm where the sun lands, cooler and a little darker away from it, a dark hollow at the foot, a bright bleached top. The mesh's mean brightness is held. */
export function gradeStone(/** @type {THREE.Mesh} */ m, foot = 0.9) {
  const g = m.geometry, col = g.attributes.color, nor = g.attributes.normal, pos = g.attributes.position;
  if (!col || !nor || col.itemSize !== 3) return;
  let before = 0, after = 0;
  for (let i = 0; i < col.count; i++) {
    let r = col.getX(i), gg = col.getY(i), b = col.getZ(i);
    before += lum(r, gg, b);
    const d = nor.getX(i) * SUN.x + nor.getY(i) * SUN.y + nor.getZ(i) * SUN.z, ny = nor.getY(i), y = pos.getY(i);
    const lit = Math.max(0, d), away = Math.max(0, -d);
    r *= 1 + 0.14 * lit - 0.07 * away; gg *= 1 + 0.05 * lit - 0.08 * away; b *= 1 - 0.32 * lit + 0.26 * away; // warm lit side, cool shaded side
    const k = (y < foot ? 0.74 + 0.26 * smoothstep(0, foot, y) : 1) * (1 - 0.08 * away) * (ny < -0.2 ? 0.88 : 1) * (ny > 0.55 ? 1 + 0.08 * (ny - 0.55) : 1);
    r *= k; gg *= k; b *= k;
    after += lum(r, gg, b);
    col.setXYZ(i, r, gg, b);
  }
  const s = after > 0 ? 1 + 0.7 * (before / after - 1) : 1; // the mean is held only part of the way: the lit sides the walk sees stay lit
  for (let i = 0; i < col.count; i++) col.setXYZ(i, col.getX(i) * s, col.getY(i) * s, col.getZ(i) * s);
  col.needsUpdate = true;
}

const STONE_MESHES = /** @type {const} */ (['fins', 'arches', 'balance', 'wall', 'rocks', 'rim']);

/** Called by the stage after it has added its meshes: the stone's light and colour, and the ground's drifts and foot shade. Rebuilds colours only: no mesh, no triangle. */
export function lightArches(/** @type {THREE.Scene} */ scene) {
  scene.traverse((o) => {
    const m = /** @type {THREE.Mesh} */ (o);
    if (m.isMesh && STONE_MESHES.some((k) => m.name === `archesb:${k}`)) gradeStone(m);
    else if (m.isMesh && m.userData.ground && m.geometry.attributes.color && /** @type {{ parameters?: { width?: number } }} */ (m.geometry).parameters?.width === 120) tintGround(m, lightTint);
  });
}

/** The soft shade discs as one mesh, the one extra draw. Empty under LITE. */
export function makeShade(/** @type {{ tier?: import('./natureplantbase.js').TierLike }} */ o) {
  const spots = keepShade(shadeSpots(), tierName(o.tier));
  const group = new THREE.Group();
  group.name = 'arches:shade';
  if (!spots.length) return { object: group, dispose() {}, stats: { count: 0, triangles: 0, draws: 0 } };
  const geo = shadeGeometry(spots);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const m = new THREE.Mesh(geo, mat);
  m.name = 'arches:shadediscs';
  m.castShadow = false; m.receiveShadow = false; m.renderOrder = 2; m.frustumCulled = false;
  Object.assign(m.userData, { noMerge: true, noCast: true, noContactShadow: true });
  group.add(m);
  return { object: group, dispose() { geo.dispose(); mat.dispose(); }, stats: { count: spots.length, triangles: spots.length * DISC_SIDES, draws: 1 } };
}

/** Wraps the life's maker so the shade comes and goes with the life. @template {{ tier?: import('./natureplantbase.js').TierLike }} C @template {{ group: THREE.Object3D, dispose: () => void }} L @param {(ctx: C) => L} createLife */
export function withLightShade(createLife) {
  return (/** @type {C} */ ctx) => {
    const life = createLife(ctx);
    const shade = makeShade({ tier: ctx?.tier });
    life.group.add(shade.object);
    return {
      ...life,
      dispose() { life.group.remove(shade.object); shade.dispose(); life.dispose(); },
    };
  };
}

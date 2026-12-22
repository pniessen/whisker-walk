// =============================================================================
// WATTLE CREEK, LIGHT AND COLOUR (beauty pass). The near world should read sunlit and solid, not flat: every gum, boulder, mound, wall and tank gets a soft round pool of shade where it meets the ground (a darker
// red earth, never grey or mauve: the shade keeps the ground's own colour and is only a few percent darker), the bluff and the homestead darken the earth on the side turned from the sun (the sun is in the north-west,
// so the south-east), and a few warm sun patches lie among the grove's gums where the light comes through the crowns. ONE merged, still, non-casting, soft-edged mesh ('wattle:light'): every pool is a 12-sided
// fan whose centre is the strongest and whose rim fades to nothing (so no hard edge, no band, no stripes). It is a colour on the ground, never a thing: no collider, light, shadow map or clock. Nothing here moves, so
// reduced motion shows the same frame. LOW keeps every second pool, LITE (bare, rung 7 or more) none. Seeded by the plan alone (the same scatters the drawing and the colliders use). Part of the lazy stage
// (wattlestageb.js wraps the life slot with addLight); nothing here runs at start-up. No random number, no clock.
// =============================================================================
import * as THREE from 'three';
import { hash01 as h } from './hashmath.js';
import { litMaterial } from '../render/materials.js';
import * as P from './wattleplan.js';

/** @typedef {{ bare?: boolean, rung?: number, name?: string, shadows?: boolean } | null | undefined} Tier */
/** @typedef {{ kind: string, x: number, z: number, rx: number, rz: number, rot: number, colour: number, alpha: number }} Pool */
const SEED = 0x71c4;
const SIDES = 12;
const Y = 0.05; // just above the flat ground (it is flat: the swell is only painted)
const SHADE = 0x5c2a1e, DEEP = 0x4e2218, WARM = 0xf0a674; // the plain's own red earth, darker; a little deeper for a trunk's foot; the sunlit earth
const AWAY = Math.atan2(24, 36); // the way shade falls: away from the north-west sun, toward the south-east (x, z)

/** 'lite' (bare, or rung 7 and more): none; 'low' (named low, no shadows, rung 3 and more): half; else 'high'. */
export function lightLevel(/** @type {Tier} */ tier) {
  if (!tier) return 'high';
  if (tier.bare || (tier.rung ?? 0) >= 7) return 'lite';
  return tier.name === 'low' || tier.shadows === false || (tier.rung ?? 0) >= 3 ? 'low' : 'high';
}

/** Every pool of shade and light as plain numbers (a pure function of the plan). */
export function lightPlan(/** @type {string} */ level = 'high') {
  if (level === 'lite') return /** @type {Pool[]} */ ([]);
  const dx = Math.cos(AWAY), dz = Math.sin(AWAY);
  /** @type {Pool[]} */ const out = [];
  const add = (/** @type {string} */ kind, /** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ rx, /** @type {number} */ rz, /** @type {number} */ colour, /** @type {number} */ alpha, rot = AWAY) =>
    out.push({ kind, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, rx: Math.round(rx * 100) / 100, rz: Math.round(rz * 100) / 100, rot, colour, alpha });
  const ghost = P.ghostGums(), grove = P.groveGums();
  for (const g of [...ghost, ...grove]) add('crown', g.x + dx * 0.35 * g.s, g.z + dz * 0.35 * g.s, 1.75 * g.s, 1.4 * g.s, SHADE, 0.5); // the crown's pool, a little toward the shade side
  const L = P.LEANING_ROCK;
  add('bluff-south', L.x + 1, L.z + L.d / 2 + 1.2, L.w / 2 + 1, 2.2, SHADE, 0.6, 0);
  add('bluff-east', L.x + L.w / 2 + 1.1, L.z + 1, 1.7, L.d / 2, SHADE, 0.55, 0);
  for (const b of P.boulderRing()) add('boulder', b.x + dx * 0.25 * b.s, b.z + dz * 0.25 * b.s, 1.5 * b.s, 1.2 * b.s, DEEP, 0.8);
  add('boulder', P.LOW_BOULDER.x, P.LOW_BOULDER.z, 1.8, 1.45, DEEP, 0.8);
  for (const m of [...P.mounds()].sort((a, b) => b.s - a.s).slice(0, 8)) add('mound', m.x + dx * 0.15 * m.s, m.z + dz * 0.15 * m.s, 1.25 * m.s, 1.0 * m.s, DEEP, 0.8);
  const S = P.STATION;
  add('homestead', S.x + 6, S.z - 2, 3.4, 2.4, SHADE, 0.7);
  add('tank', S.x - 10 + dx * 0.4, S.z + 2 + dz * 0.4, 2.3, 1.8, DEEP, 0.75);
  add('windmill', S.x - 6 + dx * 0.4, S.z - 4 + dz * 0.4, 1.5, 1.2, DEEP, 0.75);
  add('trough', S.x + 2 + dx * 0.3, S.z + 8 + dz * 0.3, 1.9, 1.3, DEEP, 0.75);
  // sun patches: warm earth where the light comes through the grove's crowns, beside the worn paths (never on a collider)
  const solid = P.wattleColliders();
  let k = 0;
  for (let i = 0; i < 300 && k < 4; i++) {
    const a = h(i, 3, SEED) * Math.PI * 2, r = 2 + h(i, 5, SEED) * 11, x = P.GROVE.x + Math.cos(a) * r, z = P.GROVE.z + Math.sin(a) * r;
    if (P.inWater(x, z) || P.pathGap(x, z) < 0.5 || P.pathGap(x, z) > 3 || solid.some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1.4)) continue;
    if (!grove.some((g) => Math.hypot(x - g.x, z - g.z) < 1.5 * g.s)) continue; // only under a crown, where the leaves let it through
    add('sun', x, z, 0.9 + h(i, 7, SEED) * 0.5, 0.55 + h(i, 9, SEED) * 0.3, WARM, 0.4, h(i, 11, SEED) * Math.PI);
    k++;
  }
  const kept = out.filter((p) => !(P.inWater(p.x, p.z) && p.kind !== 'sun'));
  return level === 'low' ? kept.filter((_, i) => i % 2 === 0) : kept;
}

/** The merged geometry of a plan: per pool a centre vertex (the pool's strength) and a ring that fades to nothing; the colour attribute carries alpha. */
export function lightGeometry(/** @type {Pool[]} */ plan) {
  const pos = /** @type {number[]} */ ([]), col = /** @type {number[]} */ ([]), c = new THREE.Color();
  for (const p of plan) {
    c.setHex(p.colour);
    const co = Math.cos(p.rot), si = Math.sin(p.rot);
    const at = (/** @type {number} */ u, /** @type {number} */ v) => [p.x + u * co - v * si, Y, p.z + u * si + v * co];
    for (let i = 0; i < SIDES; i++) {
      const a0 = (i / SIDES) * Math.PI * 2, a1 = ((i + 1) / SIDES) * Math.PI * 2;
      pos.push(p.x, Y, p.z, ...at(Math.cos(a1) * p.rx, Math.sin(a1) * p.rz), ...at(Math.cos(a0) * p.rx, Math.sin(a0) * p.rz)); // wound so the face looks up
      col.push(c.r, c.g, c.b, p.alpha, c.r, c.g, c.b, 0, c.r, c.g, c.b, 0);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  const n = new Float32Array(pos.length);
  for (let i = 1; i < n.length; i += 3) n[i] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return g;
}

/** Adds the light to a life object by chaining dispose onto it (every other member kept). LITE adds nothing. */
export function addLight(/** @type {{ dispose: () => void }} */ life, /** @type {{ scene?: THREE.Scene, tier?: Tier } | undefined} */ ctx) {
  const plan = lightPlan(lightLevel(ctx?.tier));
  if (!plan.length || !ctx?.scene) return life;
  const geo = lightGeometry(plan), mat = litMaterial(0xffffff, { vertexColors: true, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'wattle:light';
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = 1;
  Object.assign(mesh.userData, { noMerge: true, noCast: true, noContactShadow: true });
  const scene = ctx.scene;
  scene.add(mesh);
  let done = false;
  return {
    ...life,
    light: mesh,
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      scene.remove(mesh);
      geo.dispose();
      mat.dispose();
    },
  };
}

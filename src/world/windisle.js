// =============================================================================
// GULL CRATER ISLE (slice 1: the place). Behind ?windisle=1 only: no catalog row, no map place, no gate, no walk count. Nothing alive: no life, no story, no jobs.
// The landing (this file) holds the sky, the oval of grass in the sea, the beach ring, the coast rocks, the worn paths, the crater lake and the cove (the plan's `waters`), the windy hill (raised ground
// and its drawn mound) and the crater's rim; the trees, the hut, the jetty, the boat, the pennant, the lookout's lip, the reed rafts and the far islands are the lazy stage (windislestageb.js).
// Draws no random number and reads no clock; builds in withLocalUuids. Every number is the plan's (windisleplan.js, which reads easterislandplan.js).
// =============================================================================

import * as THREE from 'three';
import * as b from './builder.js';
import { createWater } from '../render/water.js';
import { withLocalUuids } from './localuuids.js';
import { addTrails } from './pathribbon.js';
import { smoothstep } from './dressing.js';
import * as P from './windisleplan.js';
import * as K from './hollowkit.js'; // the painted-and-merged drawing kit (shared with the Hollow)
import { hash01 } from './hashmath.js';
import { ST } from './windislestages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)

export { WINDISLE_NAME, WINDISLE_BOUNDS, WINDISLE_SPAWN } from './windisleplan.js';

const SEA_Y = 0.045, SAND = 0xe6d7ae, SAND_WET = 0xc9b88e;
/** The lake as a `waters` footprint (a cat wades its 3 m shallow band; the swim skill crosses it). */
const lakeWater = () => ({ id: P.LAKE.id, kind: /** @type {const} */ ('circle'), x: P.LAKE.x, z: P.LAKE.z, r: P.LAKE.r, shallow: P.LAKE.shallow });
/** The cove: the plan's ellipse (5 x 4.5 m) as the circle of its longer radius (the water kinds are circles and rectangles; the sea side runs out past the oval, so the wider south loses nothing, and no sliver of beach is left cut off between it and the rocks); nobody swims, the jetty's deck is the way over. */
const coveWater = () => ({ id: P.COVE_WATER.id, kind: /** @type {const} */ ('circle'), x: P.COVE_WATER.cx, z: P.COVE_WATER.cz, r: P.COVE_WATER.rx + 0.1, decks: P.COVE_WATER.decks.map((d) => ({ ...d })) });

/** An oval ring of flat colour, from the oval scaled by `inner` out to `outer`, lying on the ground at height y. */
function ovalRing(/** @type {number} */ inner, /** @type {number} */ outer, /** @type {number} */ colour, /** @type {number} */ y) {
  const o = P.ISLAND.oval;
  const g = new THREE.RingGeometry(inner, outer, 96, 1);
  g.scale(o.rx, o.rz, 1);
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, b.mat(colour));
  m.position.y = y;
  m.receiveShadow = true;
  m.userData.noMerge = true;
  return m;
}

/** The sea: one big plane with an oval hole where the island is, so the grass shows through it. */
function drawSea(/** @type {THREE.Scene} */ scene) {
  const o = P.ISLAND.oval, S = 900;
  const shape = new THREE.Shape([new THREE.Vector2(-S, -S), new THREE.Vector2(S, -S), new THREE.Vector2(S, S), new THREE.Vector2(-S, S)]);
  const hole = new THREE.Path();
  for (let i = 0; i <= 96; i++) { const a = (i / 96) * Math.PI * 2; hole.lineTo(Math.cos(a) * o.rx * 1.045, Math.sin(a) * o.rz * 1.045); }
  shape.holes.push(hole);
  const g = new THREE.ShapeGeometry(shape, 1);
  g.rotateX(-Math.PI / 2);
  const sea = new THREE.Mesh(g, b.mat(P.LOOK.water));
  sea.position.y = SEA_Y;
  sea.name = 'windisle:sea';
  sea.receiveShadow = true;
  sea.userData.noMerge = true;
  scene.add(sea);
  scene.add(ovalRing(0.9, 1.045, SAND, 0.012)); // the beach, running down into the sea
  scene.add(ovalRing(1.0, 1.045, SAND_WET, 0.02)); // its wet edge
}

/** The coast: dark low rocks on the oval, as many as the plan's collider ring has (the wall she cannot cross). */
function drawCoast(/** @type {K.Kit} */ kit, /** @type {ReturnType<typeof K.hollowMaterials>} */ M) {
  const o = P.ISLAND.oval, R = P.COAST_ROCKS;
  for (let i = 0; i < R.count; i++) {
    const a = (i / R.count) * Math.PI * 2, x = o.cx + Math.cos(a) * o.rx, z = o.cz + Math.sin(a) * o.rz;
    const k = hash01(x, z, 5);
    const g = new THREE.IcosahedronGeometry(R.r * (1.05 + k * 0.3), 0);
    kit.put('coast', M.paint, K.paint(K.place(g, x, R.drawH * 0.12, z, { sy: (R.drawH / R.r) * (0.8 + k * 0.3), yaw: k * 6 }), P.LOOK.rock, k * 2 - 1));
  }
}

/** The windy hill: a vertex-coloured mound (rings of points out from its centre) that follows the plan's rings a hand's breadth above them, worn to earth where a path crosses it. */
function drawHill(/** @type {K.Kit} */ kit, /** @type {ReturnType<typeof K.hollowMaterials>} */ M) {
  const H = P.HILL, rings = 28, sectors = 100;
  const grass = new THREE.Color(P.LOOK.grass), earth = new THREE.Color(P.LOOK.path), c = new THREE.Color();
  const count = 1 + rings * sectors, pos = new Float32Array(count * 3), col = new Float32Array(count * 3);
  const put = (/** @type {number} */ k, /** @type {number} */ x, /** @type {number} */ z) => {
    const h = P.hillHeight(Math.hypot(x - H.x, z - H.z));
    pos[k * 3] = x; pos[k * 3 + 1] = h + 0.05 * Math.min(1, h / 0.3) + 0.004; pos[k * 3 + 2] = z;
    c.copy(grass).offsetHSL(0, 0.02, -0.03 + (hash01(x * 3, z * 3, 9) - 0.5) * 0.05 + Math.sin(x * 0.9 + Math.sin(z * 0.6) * 1.7) * Math.sin(z * 0.8 - x * 0.35) * 0.05 + (h / H.h) * 0.045); // wind-cured, paler patches that grow toward the crown; a shade deeper than the lawn it sits on, so the mound reads as grass and not as a pale disc
    c.lerp(earth, 1 - smoothstep(-0.25, 0.45, P.pathGap(x, z)));
    col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
  };
  put(0, H.x, H.z);
  for (let r = 1; r <= rings; r++) for (let q = 0; q < sectors; q++) { const a = (q / sectors) * Math.PI * 2, d = (r / rings) * H.r; put(1 + (r - 1) * sectors + q, H.x + Math.cos(a) * d, H.z + Math.sin(a) * d); }
  const idx = [];
  for (let q = 0; q < sectors; q++) idx.push(0, 1 + ((q + 1) % sectors), 1 + q);
  for (let r = 1; r < rings; r++) {
    for (let q = 0; q < sectors; q++) {
      const a = 1 + (r - 1) * sectors + q, a2 = 1 + (r - 1) * sectors + ((q + 1) % sectors), b2 = a + sectors, b3 = a2 + sectors;
      idx.push(a, a2, b2, a2, b3, b2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  kit.put('hill', M.paint, g);
}

/** The crater's rim: one trapezoid of rock with a grassy top over each chord that stands (the same chords the ground's wall is made of). */
function drawRim(/** @type {K.Kit} */ kit, /** @type {ReturnType<typeof K.hollowMaterials>} */ M) {
  const hw = P.RIM_WIDTH / 2, bw = hw + 0.25, H = P.LAKE.rimH;
  for (const c of P.rimChords()) {
    const am = (c.a0 + c.a1) / 2, len = Math.hypot(c.x1 - c.x0, c.z1 - c.z0) * 1.08;
    const mx = (c.x0 + c.x1) / 2, mz = (c.z0 + c.z1) / 2;
    const side = new THREE.Shape([new THREE.Vector2(-bw, 0), new THREE.Vector2(bw, 0), new THREE.Vector2(hw, H - 0.12), new THREE.Vector2(-hw, H - 0.12)]);
    const foot = new THREE.Shape([new THREE.Vector2(-bw - 0.03, 0), new THREE.Vector2(bw + 0.03, 0), new THREE.Vector2(bw - 0.07, 0.9), new THREE.Vector2(-bw + 0.07, 0.9)]); // the rock the bank stands on
    const top = new THREE.Shape([new THREE.Vector2(-hw - 0.04, H - 0.14), new THREE.Vector2(hw + 0.04, H - 0.14), new THREE.Vector2(hw, H), new THREE.Vector2(-hw, H)]);
    for (const [s, colour, jit] of /** @type {[THREE.Shape, number, number][]} */ ([[side, 0x6c9250, hash01(mx, mz, 3) * 0.5 - 0.25], [foot, 0x6f675d, hash01(mx, mz, 7) * 2 - 1], [top, 0x80a85c, hash01(mx, mz, 4) * 2 - 1]])) {
      const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false });
      g.translate(0, 0, -len / 2);
      kit.put('rim', M.paint, K.paint(K.place(g, mx, 0, mz, { yaw: -am }), colour, jit));
    }
  }
}

export function build(/** @type {THREE.Scene} */ scene, { water = {} } = /** @type {{ water?: { quality?: string, reducedMotion?: boolean } }} */ ({})) {
  return withLocalUuids('windisle-build', () => {
    b.applySky(scene, P.LOOK.top, P.LOOK.horizon);
    if (scene.fog instanceof THREE.Fog) { scene.fog.near = 90; scene.fog.far = 320; } // open sea to the sky: the far islands are hazed by distance
    scene.add(b.ground(120, P.LOOK.grass, { surface: 'grass' }));
    drawSea(scene);
    addTrails(scene, P.PATHS.slice(0, 2).map((g) => ({ w: g.w, segs: g.segs })), { surface: 'sand', color: P.LOOK.path }, 'windisle', { edge: 1000 }); // the loop and the spur; the jetty's planks are drawn by the stage
    const M = K.hollowMaterials();
    const kit = K.createKit('windisle');
    drawCoast(kit, M);
    drawHill(kit, M);
    drawRim(kit, M);
    for (const m of kit.meshes()) { if (!m.castShadow) m.userData.noCast = true; scene.add(m); }
    const lake = createWater(lakeWater(), { y: 0.03, color: 0x6fb4c2, quality: water.quality ?? 'high', reducedMotion: water.reducedMotion ?? false });
    const cove = createWater(coveWater(), { y: 0.03, color: 0x5aa6cc, quality: water.quality ?? 'high', reducedMotion: water.reducedMotion ?? false });
    scene.add(lake.mesh, cove.mesh);
    ST.b?.draw?.(scene);
    const area = {
      name: P.WINDISLE_NAME,
      bounds: { ...P.WINDISLE_BOUNDS },
      spawn: { ...P.WINDISLE_SPAWN },
      colliders: P.islandColliders(), // the coast ring, the hut, the pole and the trunks
      ground: P.WINDISLE_GROUND, // the windy hill (rings a step apart) and the crater's rim (a 3 m wall, open at the spur's gap)
      waters: [lakeWater(), coveWater()],
      waterFx: [lake, cove],
      perches: [],
      pois: P.WINDISLE_POIS.map((p) => ({ ...p })),
      collectibles: [],
      scenics: [],
      goalTypes: Object.freeze(['critter', 'photo', 'treasure', 'friend']), // only the errands that can be finished here (goals.js): widen as the place gains things
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.grass,
      skyDusk: { top: 0x2b3a5c, horizon: 0x8a6a70 },
      life: (/** @type {Record<string, unknown>} */ ctx) => ST.b?.life?.({ scene, reducedMotion: !!ctx?.reducedMotion, audio: ctx?.audio, tier: ctx?.tier }) ?? { update() {}, dispose() {} },
    };
    return ST.lively?.lively?.(scene, area) ?? area; // the lively plan (lively/plans/windisle.js), drawn and added by its lazy stage (windislestagelively.js)
  });
}

// Alpine Village, stage b: the drawn pieces. The snowy peaks behind the 3 m rock wall, the wall, the hedge and rail round the rim, the slope's pines, boulders and wild flowers (the plan's seeded scatter),
// then the village (alpinebuildings.js). Fills ST.b when it loads (alpinestages.js); alpine.js calls draw(scene) inside its own withLocalUuids. Plain geometry painted one colour each and merged by colour.
import * as THREE from 'three';
import { ST } from './alpinestages.js';
import * as P from './alpineplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { gy, box, bar, post, lump } from './alpinekit.js';
import { drawBuildings } from './alpinebuildings.js';
import { createAlpineLife } from './alpinelife.js';
import { withStone, boulder } from './alpinestone.js'; import { withWalls } from './alpinewalls.js';
import { addWoodpiles } from './alpinewoodpile.js';
import { paintAlpineGround, withGround } from './alpineground.js';
import { withTrees } from './alpinetrees.js'; import { withFirstView } from './alpinefirstview.js';
import { withLight } from './alpinelight.js';
import { withWind } from './alpinewind.js'; import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/alpine.js';

/** @typedef {import('./alpinekit.js').Ctx} Ctx */

const B = P.ALPINEVILLAGE_BOUNDS;
const ROCK = [0x7d7466, 0x8c8272, 0x6f665a]; // the wall: warm brown-grey, so it reads against the cooler peaks
const PEAK = [0x9aa0ab, 0xaeb3bc, 0x8e95a2];
const GRASSY = 0x5f8f48;

/** Six low-poly peaks standing behind the wall (never walkable), each with a white cap that follows its own slope. */
function drawPeaks(/** @type {Ctx} */ c) {
  const n = P.PEAKS.cones;
  for (let i = 0; i < n; i++) {
    const x = -62 + (124 * (i + 0.5)) / n + (hash01(i, 1, 9) - 0.5) * 10;
    const z = -58 - hash01(i, 2, 9) * 22;
    const r = 17 + hash01(i, 3, 9) * 9, h = 30 + hash01(i, 4, 9) * 16, y0 = 5;
    c.kit.put('peak', c.M.paint, K.paint(K.place(new THREE.ConeGeometry(r, h, 7, 1), x, y0 + h / 2, z, { yaw: i }), PEAK[i % 3], 0));
    const k = 0.42; // the cap: the top 42 % of the same cone, a touch wider so it lies over it
    c.kit.put('snow', c.M.paint, K.paint(K.place(new THREE.ConeGeometry(r * k * 1.04, h * k, 7, 1), x, y0 + h * (1 - k / 2), z, { yaw: i }), P.LOOK.snow, 0));
  }
}

/** The north wall: a 3 m run of grey rock in square blocks, uneven on top, with boulders at its foot. */
function drawWall(/** @type {Ctx} */ c) {
  const W = P.ROCK_WALL, step = 4;
  for (let x = W.minX; x < W.maxX; x += step) {
    const j = hash01(x, 1, 21), top = W.h + 0.5 * j;
    box(c, 'wall', ROCK[Math.floor(j * 3) % 3], [step + 0.05, top + 0.6, 2.4], x + step / 2, gy(x, W.z) - 0.6, W.z - 1.2 + 0.0, 0, j - 0.5);
    box(c, 'rock', ROCK[(Math.floor(j * 3) + 1) % 3], [step * 0.8, 0.4, 2.2], x + step / 2, gy(x, W.z) + top - 0.2, W.z - 1.2, 0, 0.6);
    if (j > 0.35) boulder(c, ROCK[Math.floor(j * 7) % 3], x + step / 2 + (j - 0.5) * 2, gy(x, W.z) + 0.2, W.z + 0.1, 0.55 + j * 0.5, 31, { detail: 0, squash: 0.7 }, j);
  }
}

/** The rim: a wooden rail along the south, west and east edges and a hedge just outside it. */
function drawRim(/** @type {Ctx} */ c) {
  const run = (/** @type {number} */ x1, /** @type {number} */ z1, /** @type {number} */ x2, /** @type {number} */ z2, /** @type {number} */ ox, /** @type {number} */ oz) => {
    const len = Math.hypot(x2 - x1, z2 - z1), n = Math.round(len / 3);
    for (let i = 0; i < n; i++) {
      const ax = x1 + ((x2 - x1) * i) / n, az = z1 + ((z2 - z1) * i) / n, bx = x1 + ((x2 - x1) * (i + 1)) / n, bz = z1 + ((z2 - z1) * (i + 1)) / n;
      bar(c, 'rail', 0x6b4a2e, ax, az, bx, bz, 0.7, 0.09);
      post(c, 'fence', 0x5a4030, 0.07, 1.0, ax, gy(ax, az), az, 4);
      const j = hash01(ax, az, 41);
      bar(c, 'hedge', GRASSY, ax + ox, az + oz, bx + ox, bz + oz, 0.45, 0.95, 1.0 + 0.25 * j, j - 0.5);
    }
    post(c, 'fence', 0x5a4030, 0.07, 1.0, x2, gy(x2, z2), z2, 4);
  };
  run(B.minX, B.maxZ - 0.1, B.maxX, B.maxZ - 0.1, 0, 0.6);
  run(B.minX + 0.1, B.maxZ, B.minX + 0.1, P.ROCK_WALL.z, -0.6, 0);
  run(B.maxX - 0.1, B.maxZ, B.maxX - 0.1, P.ROCK_WALL.z, 0.6, 0);
}

/** The slope's pines (three stacked cones on a trunk), boulders and wild flowers: the plan's scatter, so every tree is a collider and every flower is not. */
function drawScatter(/** @type {Ctx} */ c) {
  for (const t of P.slopeTrees()) {
    const s = t.s, y = gy(t.x, t.z);
    post(c, 'bark', 0x5a4030, 0.25 * s, 2.4 * s, t.x, y - 0.1, t.z, 6, 0.1 * s); // a tapering trunk that runs up inside the crown
    [[2.4, 2.5, 1.0], [2.0, 2.2, 2.2], [1.45, 1.9, 3.3]].forEach(([r, h, up], k) => {
      c.kit.put('pine', c.M.paint, K.paint(K.place(new THREE.ConeGeometry(r * s * 0.55, h * s * 0.85, 8, 1), t.x, y + up * s * 0.95 + h * s * 0.425, t.z, { yaw: t.x }), t.colour, hash01(t.x, t.z, 50 + k) * 2 - 1));
    });
  }
  for (const r of P.slopeRocks()) boulder(c, ROCK[Math.floor(hash01(r.x, r.z, 60) * 3)], r.x, gy(r.x, r.z) + r.r * 0.25, r.z, r.r * 1.2, 61, { detail: 1, squash: 0.65 }, hash01(r.x, r.z, 62) - 0.5);
  for (const f of P.flowers()) {
    for (let k = 0; k < 2; k++) {
      const dx = (hash01(f.x, f.z, 70 + k) - 0.5) * 0.7, dz = (hash01(f.x, f.z, 80 + k) - 0.5) * 0.7;
      const fy = gy(f.x + dx, f.z + dz);
      c.kit.put('flower', c.M.paint, K.paint(K.place(new THREE.OctahedronGeometry(0.085, 0), f.x + dx, fy + 0.2, f.z + dz, { sy: 0.7 }), f.colour, k - 1));
      c.kit.put('stalk', c.M.paint, K.paint(K.place(new THREE.ConeGeometry(0.03, 0.24, 3, 1, true), f.x + dx, fy + 0.11, f.z + dz), 0x4f7a3c, 0), { noCast: true });
    }
  }
}

/** @type {WeakMap<THREE.Scene, NonNullable<ReturnType<typeof paintAlpineGround>>>} */ const painted = new WeakMap(); // each build's painted lawn (alpineground.js), made with the build, tiered and dressed by that scene's life

ST.b = Object.freeze({
  draw(/** @type {THREE.Scene} */ scene) {
    const paint = paintAlpineGround(scene);
    if (paint) painted.set(scene, paint);
    const c = { kit: K.createKit('alpine'), M: K.hollowMaterials() };
    drawPeaks(c);
    drawWall(c);
    drawRim(c);
    drawScatter(c);
    drawBuildings(c);
    for (const m of c.kit.meshes()) scene.add(m);
  },
  colliders: () => [], lively: livelyStage(LIVELY), // the small things, finds, animals and strays (lively/plans/alpine.js)
  life: (/** @type {Parameters<typeof createAlpineLife>[0]} */ ctx) => withWind(withFirstView(withLight(withWalls(withTrees(withGround(withStone(addWoodpiles(createAlpineLife(ctx), ctx, P.CHALETS), ctx), ctx, painted.get(ctx.scene) ?? null), ctx), ctx), ctx), ctx), ctx), // the life, plus the firewood (alpinewoodpile.js), the weathering (alpinestone.js), the painted ground's tier and stones (alpineground.js), the big plants (alpinetrees.js) and the wind (alpinewind.js)
});

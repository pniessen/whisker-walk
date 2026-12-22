// Venice, stage b: everything drawn on the stone and the water: the kerbs, the bridges and jetty, the glass workshop, the moored boats; the far skyline, islands and sails are venicedistance.js's; the square and
// its landmarks are venicesquare.js's, the houses venicehouses.js's and the waterside (steps, poles, reflections) venicewater.js's. Its life: the gondola and the pigeons.
// Fills ST.b when it loads (venicestages.js); venice.js calls draw(scene) inside its own withLocalUuids. Plain geometry painted by vertex colour and merged into a handful
// of meshes (venicekit.js). No canvas, no Math.random: every number is veniceplan.js's, and the small variations are hash01 of the piece's own place. All Venice-inspired
// and drawn our own way: no real brand or logo.
import * as THREE from 'three';
import { ST } from './venicestages.js';
import * as P from './veniceplan.js';
import { hash01 } from './hashmath.js';
import { MORTAR, STONE, PALE, SHADE, GLASS, WOOD, BLACK, BRICK, LEAD, GOLD, RED, WHITE, GREEN, createKit, box, arch } from './venicekit.js';
import { drawHouses, drawHouse, drawPalazzi, drawWashing } from './venicehouses.js';
import { drawWaterEdge, drawReflections } from './venicewater.js';
import { createGondolaLive } from './venicegondola.js';
import { drawSquare } from './venicesquare.js';
import { createPigeons } from './venicepigeons.js'; import { drawPlanters, createGreenery } from './venicegreen.js'; // the big plants: trees, tubs
import { createVeniceBirds } from './venicebirds.js';
import { createVeniceWild } from './venicewild.js'; // the lizards and crabs (the nature kit, stage c)
import { createVeniceWind, tagWind } from './venicewind.js';
import { drawBunting } from './venicebunting.js';
import { addStone } from './venicestone.js'; // the rock-and-bark layer (stone parapets, plaster, feet, steps, sills), laid with the life
import { addLight } from './venicelight.js'; // the soft shade at the feet of the walls and under the parasols, laid with the life
import { addLandmark } from './venicelandmark.js'; // the landmark's faces (tower brick, spire plates, the front's stone), laid with the life
import { drawDistance, drawFleet, drawLampGlow } from './venicedistance.js'; import { addGroundTexture } from './veniceground.js';
import { farDetail, drawFarSolids, drawFarHaze } from './venicefarview.js'; import { addUndergrowth } from './veniceundergrowth.js'; import { drawFirstView } from './venicefirstview.js';

/** @typedef {import('./venicekit.js').Kit} Kit */

/** The glassmaker's: a warm brick house, its wide doorway glowing orange behind a rail, a tall chimney and a few glass pieces on a shelf outside. */
function drawWorkshop(/** @type {Kit} */ kit) {
  const { x, z, w, d, h } = P.WORKSHOP;
  const face = z + d / 2;
  drawHouse(kit, { x, z: z - 0.01, w: w - 0.1, d: d - 0.1, h, wall: BRICK });
  arch(kit, PALE, [x - 0.5, 0, face + 0.1], 0, 2.5, 2.7);
  arch(kit, 0x4a2a1c, [x - 0.5, 0, face + 0.12], 0, 2.1, 2.45);
  arch(kit, 0xffa640, [x - 0.5, 0.2, face + 0.14], 0, 1.2, 1.4, 'glow'); // the furnace's glow, behind the rail
  for (let i = 0; i < 5; i++) kit.put('trim', box(0.06, 0.8, 0.06), BLACK, [x - 1.5 + i * 0.5, 0.4, face + 0.35]);
  kit.put('trim', box(2.2, 0.07, 0.07), BLACK, [x - 0.5, 0.82, face + 0.35]);
  kit.put('walls', box(0.9, 4, 0.9), BRICK, [x - 2.4, h + 1.4, z - 1], { tone: -1 });
  kit.put('trim', box(1.6, 0.08, 0.4), WOOD, [x + 2, 0.75, face + 0.25]);
  for (const [i, c] of [0x4fb6c8, 0xd9467f, 0x6ac46a, GOLD].entries()) {
    kit.put('trim', new THREE.SphereGeometry(0.13, 8, 6).scale(1, 1.4, 1), c, [x + 1.4 + i * 0.4, 0.97, face + 0.25]);
  }
}

/** A little flat bridge over a deck (no boat goes under it): a flat stone walk (the cat's feet stay level) between parapets that rise to the middle, with a shadowed arch on each side. */
function drawBridge(/** @type {Kit} */ kit, /** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ k, /** @type {'x' | 'z'} */ axis) {
  const [a0, a1] = axis === 'z' ? [k.minZ, k.maxZ] : [k.minX, k.maxX];
  const [c0, c1] = axis === 'z' ? [k.minX, k.maxX] : [k.minZ, k.maxZ];
  const len = a1 - a0, mid = (a0 + a1) / 2, wide = c1 - c0, cross = (c0 + c1) / 2;
  const yaw = axis === 'z' ? 0 : Math.PI / 2;
  const at = (/** @type {number} */ u, /** @type {number} */ y, /** @type {number} */ v) => (axis === 'z' ? [cross + v, y, mid + u] : [mid + u, y, cross + v]);
  kit.put('bridges', box(wide, 0.1, len), STONE, at(0, 0.05, 0), { yaw });
  for (let i = 1; i < 12; i += 2) kit.put('trim', box(wide - 0.3, 0.02, 0.12), SHADE, at(((i + 0.5) / 12 - 0.5) * len, 0.11, 0), { yaw }); // the step lines
  // the parapets: one smooth rise to the middle, with a pale coping along the top
  const top = (/** @type {number} */ u) => 0.3 + 0.6 * Math.cos((Math.PI * u) / len);
  const run = Array.from({ length: 13 }, (_, i) => (i / 12 - 0.5) * len);
  const band = (/** @type {(u: number) => number} */ low, /** @type {(u: number) => number} */ high, /** @type {number} */ thick) => {
    const shape = new THREE.Shape([...run.map((u) => new THREE.Vector2(u, high(u))), ...[...run].reverse().map((u) => new THREE.Vector2(u, low(u)))]);
    return new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2).rotateY(-Math.PI / 2); // the run now lies along z
  };
  for (const s of [-1, 1]) {
    kit.put('bridges', band(() => 0, top, 0.2), MORTAR, at(0, 0, s * (wide / 2 - 0.1)), { yaw });
    kit.put('bridges', band(top, (u) => top(u) + 0.12, 0.3), PALE, at(0, 0, s * (wide / 2 - 0.1)), { yaw });
  }
  const span = Math.min(3.2, len * 0.32);
  for (const s of [-1, 1]) { // the arch: a pale ring round the shadow under the bridge
    const side = at(0, 0.05, s * (wide / 2 + 0.02));
    const ring = new THREE.TorusGeometry(1, 0.09, 3, 12, Math.PI).scale(span, 0.66, 1);
    kit.put('trim', ring, PALE, side, { yaw: yaw + Math.PI / 2 });
    const under = new THREE.CircleGeometry(1, 12, 0, Math.PI).scale(span, 0.62, 1);
    kit.put('trim', under, 0x27403d, at(0, 0.04, s * (wide / 2 + 0.012)), { yaw: axis === 'z' ? (s * Math.PI) / 2 : (1 - s) * (Math.PI / 2) }); // looking out from its own side
  }
}

/** A bridge a boat goes under: the stone follows the way the cat walks it (veniceplan BRIDGE), with a round arch open over the water, brick sides and a pale coping. */
function drawHighBridge(/** @type {Kit} */ kit, /** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ k, /** @type {'x' | 'z'} */ axis) {
  const [a0, a1] = axis === 'z' ? [k.minZ, k.maxZ] : [k.minX, k.maxX];
  const [c0, c1] = axis === 'z' ? [k.minX, k.maxX] : [k.minZ, k.maxZ];
  const len = a1 - a0, mid = (a0 + a1) / 2, wide = c1 - c0, cross = (c0 + c1) / 2, B = P.BRIDGE;
  const w = P.WATERS.find((q) => q.id === (axis === 'z' ? 'grandwater' : 'rio'));
  const half = w ? (axis === 'z' ? w.maxZ - w.minZ : w.maxX - w.minX) / 2 : len / 4;
  const top = (/** @type {number} */ u) => B.h * Math.min(1, (len / 2 - Math.abs(u)) / (len / 2 - B.top / 2));
  const under = (/** @type {number} */ u) => (Math.abs(u) >= half ? 0 : Math.max(0, Math.min(top(u) - B.thick, (B.h - B.thick) * Math.sqrt(1 - (u / half) ** 2))));
  const run = [...new Set([...Array.from({ length: 29 }, (_, i) => (i / 28 - 0.5) * len), -half, half, -B.top / 2, B.top / 2])].sort((a, b) => a - b);
  const band = (/** @type {(u: number) => number} */ low, /** @type {(u: number) => number} */ high, /** @type {number} */ thick) => {
    const shape = new THREE.Shape([...run.map((u) => new THREE.Vector2(u, high(u) + 0.004)), ...[...run].reverse().map((u) => new THREE.Vector2(u, low(u)))]);
    return new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false }).translate(0, 0, -thick / 2).rotateY(-Math.PI / 2); // the run now lies along z
  };
  const yaw = axis === 'z' ? 0 : Math.PI / 2;
  const at = (/** @type {number} */ v) => (axis === 'z' ? [cross + v, 0, mid] : [mid, 0, cross - v]);
  kit.put('bridges', band(under, top, wide), STONE, at(0), { yaw });
  for (const s of [-1, 1]) {
    kit.put('bridges', band(under, (u) => top(u) + 0.34, 0.16), MORTAR, at(s * (wide / 2 + 0.02)), { yaw });
    kit.put('bridges', band((u) => top(u) + 0.34, (u) => top(u) + 0.46, 0.26), PALE, at(s * (wide / 2 + 0.02)), { yaw });
    kit.put('trim', new THREE.TorusGeometry(1, 0.045, 3, 14, Math.PI).scale(half, B.h - B.thick, 1), PALE, at(s * (wide / 2 + 0.11)), { yaw: yaw + Math.PI / 2 }); // the arch's ring
  }
  for (let i = 1; i < 14; i++) { // the step lines
    const u = (i / 14 - 0.5) * len;
    kit.put('trim', box(wide - 0.3, 0.02, 0.12), SHADE, axis === 'z' ? [cross, top(u) + 0.012, mid + u] : [mid + u, top(u) + 0.012, cross], { yaw });
  }
}

function drawWaterside(/** @type {Kit} */ kit) {
  for (const [x1, z1, x2, z2] of P.QUAY_EDGES) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    kit.put('kerbs', box(x1 === x2 ? 0.45 : len, 0.12, x1 === x2 ? len : 0.45), P.LOOK.kerb, [(x1 + x2) / 2, 0.06, (z1 + z2) / 2]);
  }
  const J = P.DECKS.jetty;
  for (let z = J.minZ + 0.3; z < J.maxZ; z += 0.55) kit.put('bridges', box(J.maxX - J.minX, 0.1, 0.5), WOOD, [(J.minX + J.maxX) / 2, 0.05, z], { tone: hash01(z, 0, 4) * 2 - 1 });
  drawBridge(kit, P.DECKS.small, 'z');
  for (const b of P.BRIDGES) drawHighBridge(kit, b.deck, b.axis);
  for (const k of P.STAGES) { // the gondola's landings: a few planks on the quay
    const w = k.maxX - k.minX, d = k.maxZ - k.minZ;
    for (let i = 0.2; i < d; i += 0.4) kit.put('bridges', box(w, 0.06, 0.36), WOOD, [(k.minX + k.maxX) / 2, 0.09, k.minZ + i], { tone: hash01(i, w, 5) * 2 - 1 });
  }
  drawWaterEdge(kit);
}

/** A black rowing boat: one curved hull rising to its two ends, a red seat and a pale curl at the bow. */
function drawBoat(/** @type {Kit} */ kit, /** @type {{ x: number, z: number, yaw: number }} */ boat) {
  const { yaw } = boat;
  const at = (/** @type {number} */ u, /** @type {number} */ y) => [boat.x + Math.cos(yaw) * u, y, boat.z - Math.sin(yaw) * u];
  const rock = (/** @type {THREE.BufferGeometry} */ g) => tagWind(g, { boat: { x: boat.x, z: boat.z, yaw, amount: 1 } }); // the boat rocks about its own centre (venicewind.js)
  const hull = new THREE.Shape([[-2.6, 0.95], [-2.2, 0.42], [-1.5, 0.08], [1.5, 0.08], [2.2, 0.45], [2.55, 1.15], [2.05, 0.7], [1.4, 0.46], [-1.4, 0.44], [-2, 0.6]].map(([u, v]) => new THREE.Vector2(u, v)));
  const body = new THREE.ExtrudeGeometry(hull, { depth: 0.84, bevelEnabled: false }).translate(0, 0, -0.42), p = body.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * (1 - 0.86 * Math.min(1, Math.abs(p.getX(i)) / 2.6) ** 3)); // slim to a point at both ends, so it is no black slab end-on
  body.computeVertexNormals();
  kit.put('wind', rock(body), BLACK, at(0, 0), { yaw });
  kit.put('wind', rock(new THREE.PlaneGeometry(2.5, 0.6).rotateX(-Math.PI / 2)), WOOD, at(0, 0.47), { yaw });
  kit.put('wind', rock(new THREE.TorusGeometry(0.15, 0.04, 3, 6, Math.PI * 1.4)), LEAD, at(2.55, 1.28), { yaw });
  kit.put('wind', rock(box(0.55, 0.22, 0.5)), RED, at(-0.5, 0.56), { yaw });
}

/** The water bus at the jetty: a broad white and green boat with a windowed cabin and a pointed bow. */
function drawWaterBus(/** @type {Kit} */ kit) {
  const { x, z } = P.WATERBUS;
  kit.put('wind', box(5.4, 0.6, 2.1), WHITE, [x, 0.4, z]);
  kit.put('wind', box(5.5, 0.18, 2.2), GREEN, [x, 0.2, z]);
  kit.put('wind', new THREE.CylinderGeometry(1.2, 1.2, 0.6, 3), WHITE, [x + 3.3, 0.4, z], { yaw: Math.PI / 2 });
  kit.put('wind', box(3, 1.2, 1.7), WHITE, [x - 0.4, 1.3, z]);
  kit.put('wind', box(3.4, 0.14, 2), GREEN, [x - 0.4, 1.97, z]);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) kit.put('trim', new THREE.PlaneGeometry(0.5, 0.55), GLASS, [x - 1.45 + i * 0.7, 1.4, z + s * 0.87], { yaw: s > 0 ? 0 : Math.PI });
  }
}

/** The place's life: the gondola ride, and the pigeons on the square. */
function life(/** @type {Parameters<typeof createGondolaLive>[0]} */ ctx) {
  const gondola = createGondolaLive(ctx), pigeons = createPigeons(ctx), stone = addStone(ctx.scene, /** @type {{ tier?: Parameters<typeof addStone>[1] }} */ (ctx).tier), landmark = addLandmark(ctx.scene, /** @type {{ tier?: Parameters<typeof addStone>[1] }} */ (ctx).tier);
  const light = addLight(ctx.scene, /** @type {{ tier?: Parameters<typeof addLight>[1] }} */ (ctx).tier);
  const birds = createVeniceBirds(ctx), under = addUndergrowth(/** @type {Parameters<typeof addUndergrowth>[0]} */ (ctx)); // the gulls and the swan: venicebirds.js
  const wild = createVeniceWild(ctx);
  const wind = createVeniceWind(ctx); // the breeze: the clock of the swaying cloth and boats (venicewind.js)
  const green = createGreenery(ctx); // the big plants: venicegreen.js
  return {
    ...gondola,
    pigeons,
    birds, under, wild,
    wind,
    update(/** @type {Parameters<typeof gondola.update>} */ ...args) {
      gondola.update(...args);
      pigeons.update(args[0], /** @type {{ x: number, y: number, z: number } | null} */ (args[2]));
      birds.update(args[0], /** @type {{ x: number, y: number, z: number } | null} */ (args[2])); under.update(args[0], /** @type {{ x: number, z: number } | null} */ (args[2]));
      wild.update(args[0], /** @type {{ x: number, y: number, z: number } | null} */ (args[2]));
      wind.update(args[0]);
      green.update(args[1], /** @type {{ x: number, z: number } | null} */ (args[2]));
    },
    dispose() {
      gondola.dispose();
      pigeons.dispose();
      birds.dispose();
      wild.dispose();
      wind.dispose();
      green.dispose();
      stone?.dispose();
      light?.dispose();
      landmark?.dispose(); under.dispose();
    },
  };
}

ST.b = Object.freeze({
  life,
  draw(/** @type {THREE.Scene} */ scene, /** @type {{ reducedMotion?: boolean, quality?: Parameters<typeof farDetail>[0] }} */ { reducedMotion = false, quality } = {}) {
    const detail = farDetail(quality);
    const kit = createKit();
    drawWaterside(kit);
    drawHouses(kit);
    drawWashing(kit);
    drawBunting(kit);
    drawPalazzi(kit);
    drawSquare(kit);
    drawWorkshop(kit); drawPlanters(kit);
    for (const boat of P.BOATS) drawBoat(kit, boat);
    drawWaterBus(kit);
    for (const boat of [{ x: 39, z: 5.4, yaw: 0 }, { x: -43, z: 7.8, yaw: 0 }]) drawBoat(kit, boat); // further along the canal, past the town
    drawDistance(kit);
    drawFarSolids(kit, detail); drawFirstView(kit, detail);
    for (const m of kit.meshes()) scene.add(m);
    drawReflections(scene, reducedMotion);
    drawFleet(scene, reducedMotion);
    drawFarHaze(scene, reducedMotion, detail);
    drawLampGlow(scene); addGroundTexture(scene, quality);
  },
  colliders: () => [],
});

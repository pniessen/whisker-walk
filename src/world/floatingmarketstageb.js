// Floating Market, stage b: the drawn pieces of the place: the plank walkways, the rails, the boarding platform, the bridge, the boats (14 route pads, 3 side boats, 15 scenery boats with a grey roof), the stilt
// houses, the palms and the far trees. Fills ST.b when it loads (floatingmarketstages.js); floatingmarket.js calls draw(scene) inside its own withLocalUuids. Plain geometry merged by colour into a handful
// of meshes. No random number: every number is floatingmarketplan.js's.
import * as THREE from 'three';
import { ST } from './floatingmarketstages.js';
import * as P from './floatingmarketplan.js';
import * as K from './hollowkit.js';
import { hash01 } from './hashmath.js';
import { createFloatingMarketLife } from './floatingmarketlife.js'; import { addBark } from './floatingmarketbark.js'; import { addBirds } from './floatingmarketbirds.js'; import { addLandmark } from './floatingmarketlandmark.js'; import { addWind } from './floatingmarketwind.js'; import { addGroundCover } from './floatingmarketground.js'; import { addLight } from './floatingmarketlight.js'; import { addUndergrowth } from './floatingmarketundergrowth.js'; import { addFirstView } from './floatingmarketfirstview.js'; // (the worn wood and bark: one extra mesh, lazy)
import { livelyStage } from './lively/plan.js'; import { PLAN as LIVELY } from './lively/plans/floatingmarket.js'; // the small things, finds, animals and strays
/** The nature corners come in a lazy chunk of their own (this stage stays under its size ceiling): until it lands the life runs on as it was; `natureReady` settles when the corners are in. */
const withNature = (/** @type {ReturnType<typeof createFloatingMarketLife>} */ life, /** @type {Parameters<typeof createFloatingMarketLife>[0]} */ ctx) => {
  let dead = false;
  /** @type {ReturnType<typeof createFloatingMarketLife> & { natureReady?: Promise<void> }} */
  const out = { ...life, dispose() { dead = true; life.dispose(); } };
  out.natureReady = import('./floatingmarketnature.js').then(({ addNature }) => { if (!dead) Object.assign(out, addNature(life, ctx)); }).catch(() => {});
  return out;
};

const WOOD = 0x7a5c3e, DARK = 0x5a4630, STRAW = 0xe0c88a, SEAT = 0xc9694a;
const MATS = [0xd9a441, 0xc9694a, 0xe4c04e, 0x7fae8c, 0xd98aa0]; // route pads' mats, one bright tone each
const BOX = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d) => new THREE.BoxGeometry(w, h, d);

/** @typedef {{ kit: K.Kit, M: K.Mats, deckM: K.Mats['paint'] }} Ctx */
/** One painted box into the kit. */
const put = (/** @type {Ctx} */ c, /** @type {string} */ key, /** @type {number[]} */ size, /** @type {number[]} */ at, /** @type {number} */ hex, /** @type {Record<string, number>} */ o = {}, j = 0) => c.kit.put(key, c.M.paint, K.paint(K.place(BOX(size[0], size[1], size[2]), at[0], at[1], at[2], o), hex, j));

/** A plank walkway: the lane (z, width w) the whole length, its plank joints across. */
function walkway(/** @type {Ctx} */ c, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ x0, /** @type {number} */ x1) {
  put(c, 'planks', [x1 - x0, 0.05, w], [(x0 + x1) / 2, 0.035, z], P.LOOK.plank);
  for (let x = x0 + 0.6, i = 0; x < x1; x += 0.75, i++) put(c, 'joints', [0.04, 0.012, w], [x, 0.063, z], DARK, {}, hash01(i, z, 3) - 0.5);
}

/** The rails: a post at every collider post (they are the plan's own list), the top rail between them (at 0.9 m, over the bridge's gap too, joining the bridge's side rails). */
function rails(/** @type {Ctx} */ c) {
  const posts = P.railPosts();
  for (const k of posts) {
    const onBridge = Math.abs(Math.abs(k.x - P.BRIDGE.x) - P.BRIDGE.w / 2) < 0.01;
    const y = onBridge ? P.bridgeY(k.z) : 0;
    c.kit.put('rails', c.M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.06, 0.07, P.RAIL.h, 5), k.x, y + P.RAIL.h / 2, k.z), P.LOOK.rail, 0));
  }
  const B = P.BRIDGE, half = B.w / 2, L = P.CANAL.minX, R = P.CANAL.maxX;
  for (const z of [P.RAIL.nearZ, P.RAIL.farZ]) {
    put(c, 'rails', [B.x - half - L, 0.07, 0.1], [(B.x - half + L) / 2, P.RAIL.h - 0.04, z], P.LOOK.rail);
    put(c, 'rails', [R - B.x - half, 0.07, 0.1], [(R + B.x + half) / 2, P.RAIL.h - 0.04, z], P.LOOK.rail);
  }
}

/** The bridge: a deck of one-metre slabs that follow the plan's arch (bridgeY), two dark beams under it, a rail along each side, and four piers into the water. */
function bridge(/** @type {Ctx} */ c) {
  const B = P.BRIDGE, h = P.CANAL.maxZ;
  for (let z = -h; z < h; z++) {
    const y0 = P.bridgeY(z), y1 = P.bridgeY(z + 1), pitch = -Math.atan2(y1 - y0, 1), len = Math.hypot(1, y1 - y0) + 0.02, my = (y0 + y1) / 2, mz = z + 0.5;
    c.kit.put('deck', c.deckM, K.paint(K.place(BOX(B.w + 0.1, 0.1, len), B.x, my - 0.04, mz, { pitch }), 0xa0805a, hash01(z, 5, 9) - 0.5)); // its own material: the walk's wet and dusk tint darkens the deck, not the whole kit
    for (const s of [-1, 1]) {
      put(c, 'rails', [0.08, 0.08, len], [B.x + s * B.w / 2, my + P.RAIL.h - 0.02, mz], P.LOOK.rail, { pitch }); // the top rail
      put(c, 'beams', [0.16, 0.26, len], [B.x + s * (B.w / 2 - 0.2), my - 0.22, mz], DARK, { pitch });
    }
  }
  for (const z of [-5.5, 5.5]) for (const s of [-1, 1]) {
    const top = P.bridgeY(z) - 0.2;
    c.kit.put('beams', c.M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.13, 0.15, top + 0.3, 6), B.x + s * (B.w / 2 - 0.2), top / 2 - 0.15, z), DARK, 0));
  }
}

/** One boat: a wooden hull with a raised bow and stern. kind 'route' has a bright mat and a seat; 'scenery' has a grey roof on four posts and a basket, no mat. */
function boat(/** @type {Ctx} */ c, /** @type {number} */ x, /** @type {number} */ z, /** @type {'route' | 'scenery'} */ kind, /** @type {number} */ i, w = /** @type {number} */ (P.BOAT.w), d = /** @type {number} */ (P.BOAT.d)) {
  const hull = [0x7a5c3e, 0x6d5238, 0x85654a][i % 3], top = P.BOAT.deck;
  put(c, 'hulls', [w, 0.5, d], [x, top - 0.25, z], hull, {}, hash01(x, z, 11) - 0.5);
  for (const s of [-1, 1]) {
    put(c, 'hulls', [0.8, 0.5, d * 0.8], [x + s * (w / 2 + 0.1), top - 0.05, z], hull, { roll: -s * 0.42 }, 0.2); // the bow and the stern lift
    put(c, 'gunwale', [w, 0.09, 0.1], [x, top + 0.02, z + s * (d / 2 - 0.05)], DARK);
  }
  if (kind === 'route') {
    put(c, 'mats', [w - 0.9, 0.03, d - 0.4], [x, top + 0.02, z], MATS[i % MATS.length]);
    put(c, 'mats', [0.5, 0.2, 0.7], [x, top + 0.14, z], SEAT); // the seat she is perched on
    return;
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) c.kit.put('posts', c.M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 5), x + sx * (w / 2 - 0.5), top + 0.55, z + sz * (d / 2 - 0.2)), DARK, 0));
  for (const s of [-1, 1]) put(c, 'roofs', [w - 0.1, 0.05, d / 2 + 0.15], [x, top + 1.2, z + s * d / 4], P.LOOK.roof, { pitch: s * 0.22 }, 0.1 * s);
  c.kit.put('baskets', c.M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.34, 0.26, 0.28, 8), x - 0.7, top + 0.14, z), 0xb98e58, 0));
  for (let k = 0; k < 3; k++) c.kit.put('fruit', c.M.paint, K.paint(K.blob(x - 0.7 + (k - 1) * 0.2, top + 0.36, z + (k % 2 - 0.5) * 0.2, 0.14, 40 + k, { detail: 0 }), [0xe8791f, 0xd9a441, 0x8fb04a][(i + k) % 3], 0));
}

/** The boarding steps: a low wooden platform at the rail, deck-high with the boats. */
function steps(/** @type {Ctx} */ c) {
  const S = P.STEPS;
  put(c, 'planks', [2.2, 0.4, 1.8], [S.x, 0.2, S.z - 0.1], 0x9c7a52);
  put(c, 'beams', [2.3, 0.06, 1.9], [S.x, 0.38, S.z - 0.1], DARK);
  put(c, 'planks', [2.0, 0.14, 0.6], [S.x, 0.07, S.z + 1.1], 0x9c7a52); // the lower step towards the walkway
}

/** A stilt-house shell: four stilts, a floor, walls with a door and a window, a gable roof, a plank stair. */
function house(/** @type {Ctx} */ c, /** @type {{ x: number, z: number, s: number }} */ t, /** @type {number} */ i) {
  const { x, z, s } = t, up = 1.3 * s, wall = [0xb08a5c, 0xa87c52, 0xbf9a6a][i % 3];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) c.kit.put('stilts', c.M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.09 * s, 0.11 * s, up, 5), x + sx * 1.0 * s, up / 2, z + sz * 0.8 * s), DARK, 0));
  put(c, 'planks', [2.4 * s, 0.12, 2.0 * s], [x, up, z], 0x9c7a52);
  put(c, 'walls', [2.2 * s, 1.5 * s, 1.8 * s], [x, up + 0.06 + 0.75 * s, z], wall, {}, hash01(x, z, 13) - 0.5);
  put(c, 'dark', [0.55 * s, 1.0 * s, 0.05], [x - 0.5 * s, up + 0.06 + 0.5 * s, z + 0.91 * s], 0x2c2018); // the doorway, towards the canal
  put(c, 'glass', [0.55 * s, 0.4 * s, 0.05], [x + 0.6 * s, up + 0.06 + 0.95 * s, z + 0.91 * s], 0xcfe0d8);
  for (const sg of [-1, 1]) put(c, 'roofs', [2.8 * s, 0.07, 1.25 * s], [x, up + 0.06 + 1.5 * s + 0.35 * s, z + sg * 0.5 * s], 0x7d5a3c, { pitch: sg * 0.6 }, 0.1);
  put(c, 'planks', [0.5 * s, up, 0.06], [x - 0.5 * s, up / 2, z + 1.1 * s], 0x9c7a52, { pitch: -0.2 }); // a ladder down to the walk (inside the shell's collider)
}

/** A palm: a leaning trunk and a crown of drooping fronds. */
function palm(/** @type {Ctx} */ c, /** @type {{ x: number, z: number, s: number, colour: number }} */ t) {
  const { x, z, s } = t, lean = (hash01(x, z, 17) - 0.5) * 0.2, h = 3.6 * s;
  c.kit.put('trunks', c.M.paint, K.paint(K.place(new THREE.CylinderGeometry(0.13 * s, 0.2 * s, h, 6), x + Math.sin(lean) * h * 0.4, h / 2, z, { roll: -lean }), 0x8a6f4d, hash01(x, z, 19) - 0.5));
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + hash01(x, z, 21);
    c.kit.put('fronds', c.M.paint, K.paint(K.blob(x + Math.sin(lean) * h * 0.8 + Math.cos(a) * 0.9 * s, h - 0.15 - (k % 2) * 0.2, z + Math.sin(a) * 0.9 * s, 0.85 * s, 60 + k, { detail: 0, squash: 0.3 }), t.colour, (k % 3) - 1));
  }
}

ST.b = Object.freeze({
  lively: livelyStage(LIVELY),
  draw(/** @type {THREE.Scene} */ scene) {
    const M = K.hollowMaterials();
    const kit = K.createKit('floatingmarketb');
    const c = { kit, M, deckM: K.hollowMaterials().paint };
    const N = P.NEAR_WALK, F = P.FAR_WALK;
    walkway(c, N.z, N.w, N.minX, N.maxX);
    walkway(c, F.z, F.w, F.minX, F.maxX);
    rails(c);
    bridge(c);
    steps(c);
    P.routeBoats().forEach((p, i) => boat(c, p.x, p.z, 'route', i));
    P.SIDE_BOATS.forEach((p, i) => boat(c, p.x, p.z, 'route', i + 5));
    P.sceneryBoats().forEach((p, i) => boat(c, p.x, p.z, 'scenery', i, p.w, p.d));
    P.stiltHouses().forEach((t, i) => house(c, t, i));
    for (const t of P.palms()) palm(c, t);
    for (const t of P.farTrees()) K.autumnTree(kit, M, t.x, t.z, t.s * 1.5, t.colour, hash01(t.x, t.z, 3));
    for (const m of kit.meshes()) { if (!m.castShadow) m.userData.noCast = true; if (m.name === 'floatingmarketb:deck') m.userData.ground = true; scene.add(m); } // the deck is the walk's raised ground
  },
  colliders: () => [],
  life: (/** @type {Parameters<typeof createFloatingMarketLife>[0]} */ ctx) => withNature(addFirstView(addUndergrowth(addLight(addGroundCover(addWind(addBirds(addLandmark(addBark(createFloatingMarketLife(ctx), ctx), ctx), ctx), ctx), ctx), ctx), ctx), ctx), ctx), // the nature corners go round everything (their own lazy chunk)
});

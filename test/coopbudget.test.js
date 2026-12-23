import { eachRow } from './helpers/eachrow.js';
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { triangles, meshCount, PRESETS } from './helpers/catfingerprint.js';

stubCanvasDocument();

const { build: buildNeighborhood } = await import('../src/world/neighborhood.js');
const { build: buildDocks } = await import('../src/world/docks.js');
const { build: buildFair } = await import('../src/world/fair.js');
const { build: buildWoods } = await import('../src/world/woods.js');
const { build: buildRiver } = await import('../src/world/river.js');
const { build: buildMoor } = await import('../src/world/moor.js');
const { build: buildPines } = await import('../src/world/pines.js');
const { build: buildFarm } = await import('../src/world/farm.js');
const { build: buildMarket } = await import('../src/world/market.js');
const { build: buildGorge } = await import('../src/world/gorge.js');
await (await import('../src/world/housestages.js')).loadHouseStages(); // the house's wing stage fills its wing slots
const { build: buildHouse } = await import('../src/world/house.js');
const { build: buildRoofs } = await import('../src/world/roofs.js');
const { build: buildPark } = await import('../src/world/park.js');
const { build: buildSeaside } = await import('../src/world/seaside.js');
const { build: buildGreenhouse } = await import('../src/world/greenhouse.js');
await (await import('../src/world/treehousestages.js')).loadTreehouseStages();
const { build: buildTreehouse } = await import('../src/world/treehouse.js');
await (await import('../src/world/junglestages.js')).loadJungleStages();
const { build: buildJungle } = await import('../src/world/jungle.js');
await (await import('../src/world/snowvillestages.js')).loadSnowvilleStages();
const { build: buildSnowville } = await import('../src/world/snowville.js');
await (await import('../src/world/crystalstages.js')).loadCrystalStages();
const { build: buildCrystal } = await import('../src/world/crystal.js');
await (await import('../src/world/moonstages.js')).loadMoonStages();
const { build: buildMoon } = await import('../src/world/moon.js');
await (await import('../src/world/reefstages.js')).loadReefStages();
const { build: buildReef } = await import('../src/world/reef.js');
const { build: buildLighthouse } = await import('../src/world/lighthouse.js');
const { build: buildDen } = await import('../src/world/den.js');
await (await import('../src/world/venicestages.js')).loadVeniceStages();
const { build: buildVenice } = await import('../src/world/venice.js');
const { build: buildGarden } = await import('../src/world/garden.js');
const { build: buildUpstairs } = await import('../src/world/upstairs.js');
const { build: buildPlayroom } = await import('../src/world/playroom.js');
const { build: buildSkyreach } = await import('../src/world/skyreach.js');
const { buildCat } = await import('../src/cat/model.js');
const { CATALOG } = await import('../src/progression.js');
const { castsFromBox, isTransparentMat } = await import('../src/render/rig.js');
const { createMarkers } = await import('../src/coop/markers.js');

// Couch play (docs/superpowers/specs/2026-11-22-couch-coop-design.md, section
// 10): the second cat is a SIMPLE cat, and no place ceiling is raised. This
// pins the scene a couch walk draws: the place, the full cat and the simple
// cat, each in the heaviest outfit there is (the heaviest accessory of every
// slot, found outfits included, on the heaviest breed: d2 in the fisherman's
// jumper). Measured at milestone 0 (2026-11-22); every number below is the
// measurement plus 5%, rounded up.
//
// THE SPEC'S CAP ARITHMETIC WAS LOW. It added the cats' own caps (10,350 full,
// 5,500 simple) and got +17,000 triangles. Those caps are for the bare cat;
// accessories are extra and a simple cat wears them in full (the jumper alone
// is +1,270 on a simple cat, a hoodie +1,636, a jetpack +644):
//
//   cat, bare -> heaviest outfit   triangles           meshes
//   full                           9,528  -> 16,588    55 (d2)
//   simple                         5,016  -> 10,008    51 (d2)
//   both                                    26,596    106
//
//   scene (place alone)      triangles  meshes  casters   with both cats: triangles  meshes  casters
//   neighborhood               40,386     402     326                    66,982      508     432
//   docks                      76,938     527     426                   103,534      633     532
//   fair                       68,764     175     109                    95,168      281     215
//
// Milestone 1 adds the two marks under the cats (a 32-segment ring and a 4-segment
// diamond, no shadow caster: 72 triangles, 2 meshes) and the second cat's name tag
// (one sprite, like every co-walker's); the totals below include the marks.
//
// Casters with the cats count every cat mesh (the worst case). Cat 1 is in
// today's scene already; couch play adds only cat 2, the simple cat.
// Place ceilings (budget.test.js: 70k / 90k / 75k) are untouched.
// Re-measure with `COOP_BUDGET_REPORT=1 npx vitest run test/coopbudget.test.js`.

/** The heaviest accessory of each slot, by triangles added to a tabby. */
function heaviestOutfit() {
  const bySlot = {};
  for (const [id, a] of Object.entries(CATALOG.accessories)) (bySlot[a.slot] ||= []).push(id);
  const outfit = {};
  for (const [slot, ids] of Object.entries(bySlot)) {
    let best = null, bestT = -1;
    for (const id of ids) {
      const t = triangles(buildCat('tabby', { [slot]: id }));
      if (t > bestT) { best = id; bestT = t; }
    }
    outfit[slot] = best;
  }
  return outfit;
}

function stats(root) {
  let meshes = 0, casters = 0, tris = 0;
  const box = new THREE.Box3();
  for (const child of root.children) {
    box.setFromObject(child);
    const eligible = castsFromBox(box);
    child.traverse((o) => {
      if (!o.isMesh) return;
      meshes++;
      const g = o.geometry;
      tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
      if (eligible && !isTransparentMat(o.material) && !o.userData.noCast) casters++;
    });
  }
  return { meshes, casters, triangles: Math.round(tris) };
}

const OUTFIT = heaviestOutfit();
const heaviestCat = (opts) => {
  let best = null;
  for (const breed of PRESETS) {
    const cat = buildCat(breed, OUTFIT, opts);
    const t = triangles(cat);
    if (!best || t > best.t) best = { t, m: meshCount(cat), breed };
  }
  return best;
};
const FULL = heaviestCat();
const SIMPLE = heaviestCat({ simple: true });

// name, builder, then the ceilings for place + both cats: triangles, meshes, casters
const SCENES = [
  // 2026-12-22, shared trees (leafy crowns, real trunks): triangle ceilings below raised to the measured value plus about 100 (each under 1.05x), meshes and casters unchanged: neighborhood 70,350 -> 71,500, fair 99,950 -> 100,100, woods 100,270 -> 104,900, river 94,990 -> 99,200, pines 98,800 -> 100,700, den 45,400 -> 45,500, farm 86,470 -> 89,700, gorge 97,900 -> 99,300, park 62,200 -> 64,100
  // 2026-12-22, merging main into the shared trees (main's beauty passes + the leafier trees, each measured + about 100 and under main's row + the trees' own growth): woods 104,900 -> 106,200 (106,056), river 99,200 -> 99,400 (99,325), moor 95,350 -> 96,200 (96,110), pines 100,700 -> 101,100 (100,981), park 66,260 -> 66,500 (66,363)
  ['neighborhood', buildNeighborhood, 71500, 534, 454],
  ['garden', buildGarden, 35100, 264, 205], // 2026-12-22: couch-ready, measured +1%
  ['upstairs', buildUpstairs, 29200, 224, 150], // 2026-12-22: couch-ready, measured +1%
  ['playroom', buildPlayroom, 28100, 188, 132], // 2026-12-22: couch-ready, measured +1%
  ['skyreach', buildSkyreach, 33500, 120, 108], // 2026-12-22: couch-ready, measured +1%
  ['docks', buildDocks, 108750, 665, 559],
  ['fair', buildFair, 100100, 296, 226],
  ['woods', buildWoods, 106200, 308, 273],
  ['river', buildRiver, 99400, 296, 254],
  ['moor', buildMoor, 97600, 207, 162],
  ['pines', buildPines, 101100, 244, 186],
  ['den', buildDen, 45500, 420, 297], // the hidden cat flap (world/denflap.js) added about 230 triangles and a few meshes
  ['farm', buildFarm, 89700, 371, 297], // 84850 -> 86470: the Farm look pass wheat ears (+1,625 net; measured 86,462); 84300 -> 84850: the FRM-3 ground wear (flat sheets in farmCrops, 0 meshes), measured 84,815; 84,281 with the hayloft door run's three more posts, hay stack and door ledge (skill trials slice 2 keyed rewards); 84,061 with the paddock fence run's five posts and the egg's nest (skill trials slice 2); 83,940 before
  ['market', buildMarket, 77940, 267, 148],
  ['gorge', buildGorge, 99300, 180, 150],
  ['roofs', buildRoofs, 67900, 238, 183], // ceiling 67,250 -> 67,900 for ROF-4's string lights (+616 triangles, +1 mesh, 67,773 measured now; still under the place's own 70,000); 64,019 / 226 / 174 measured earlier: the whole scene (no zone culling) with both dressed cats, under the 70,000 of the place alone,
  ['house', buildHouse, 102100, 514, 382], // the whole scene, every level's detail and stand-in at once: the worst spot (drawn set) is test/coopm5house.test.js's,
  ['lighthouse', buildLighthouse, 81500, 172, 125], // 80,912 / 168 / 121 measured: the whole scene with both dressed cats
  ['park', buildPark, 66500, 299, 247], // 12-22: 66,260 with the rock-and-bark trunks on top (65,607 measured +1%). 299 meshes: +2 for the Park's new passes. 12-22: 64,950 for the Park's stone, ground and water passes (64,307 measured +1%). 296 -> 297 meshes on purpose for the PRK-3 water glints (parkglint.js: one merged additive noCast mesh of 50 two-triangle diamonds, +100 triangles, no caster; no honest fold: the dapple mesh is still and absent on the low tier, both pinned by tests, while the glints twinkle on every tier); before that raised on purpose from 60,560 / 295 for the PRK-2 leaf-light dapples (parkdapple.js: one flat noCast mesh of ~120 small fans of eight, ~1,000 triangles, no caster): about 62,100 / 296 measured; 60,553 / 295 with the Sure Claws drey (trials-rewards: one merged mesh, +48 triangles over main's 60,505); 60,505 / 294 / 247 with the squirrels' drey in the oak (skill trials slice 2: its bowl and glint are two more meshes); 60,450 / 293 / 246 before; 60,387 since the Sure Claws seat wall (skill trials slice 1); 60,211 (54,898 before the Park beauty round) / 288 / 241 measured: the whole scene with both dressed cats
  ['seaside', buildSeaside, 63300, 185, 141], // 12-22 bundle 39: 63,300 with the first-view boardwalk and ripples (62,641 measured +1%). Before: 62,300 for the Seaside's ground-texture and landmark passes (61,683 measured +1%). 60,841 (57,777 before the Seaside beauty round) / 181 / 137 measured: the whole scene with both dressed cats
  ['greenhouse', buildGreenhouse, 86600, 187, 117], // 86,538 / 183 / 113 measured: the whole scene with both dressed cats; beauty pass 2 (2026-11-28) raised the row on purpose from 85,350 (was 85,267 measured): +1,271 for flower beds on both paths, big blooms in the pots, kitchen bed, hedge borders and hall, motes in the shafts, drip rings and lamp halos, paid in part by dropping the unseen end faces of the glass house's ribs (-1,740)
  ['treehouse', buildTreehouse, 85110, 119, 111], // 85,063 / 115 / 107 measured: the whole scene with both dressed cats (beauty round four 2026-11-28: +1,778 for hoods, boxes, bridge wear, rugs, cushions, plates, chimes, moss; was 83,450 / 83,285 measured)
  ['jungle', buildJungle, 78700, 121, 113], // beauty pass 2 (2026-11-28): 76,650 -> 78,700 on purpose (78,604 measured, +2,026 over pass 1; meshes and casters unchanged); was 76,578 / 117 / 109 measured: the whole scene with both dressed cats
  ['snowville', buildSnowville, 73800, 119, 112], // beauty pass 1 (2026-11-28): 73,773 measured (+1,596), ceiling 72,227 -> 73,800; frost round: 72,177 measured (+575 net), ceiling 71,650 -> 72,227 (measured +50); 71,602 (70,348 before the snowmobile, 1,162 + holiday) / 115 / 108 measured: the whole scene with both dressed cats
  ['crystal', buildCrystal, 46850, 126, 111], // 46,782 / 122 / 107 measured: the whole scene with both dressed cats
  ['reef', buildReef, 72557, 136, 111], // 72,507 / 132 / 107 measured: the whole scene (all three lazy stages loaded) with both dressed cats; over the 70,000 soft couch line by 2,507 (place alone 45,823)
  ['moon', buildMoon, 66700, 141, 118], // 63,500 / 134 / 112 measured: the whole scene (all stages loaded) with both dressed cats, under the 70,000 of the place alone
  ['venice', buildVenice, 85500, 143, 123], // 84,659 / 143 measured (2026-12-22, far view and ground texture together, each approved: +1%, inside 1.25 x the 81,000 / 140 of 12-21): the whole scene with both dressed cats (the gondola is the place's life, not counted here)
];

const markScene = (withPuff = false) => {
  const root = new THREE.Group();
  const m = createMarkers(root);
  m.place(0, 0, 0, 0); m.place(1, 2, 0, 0);
  if (!withPuff) root.remove(m.puffMesh);
  return root;
};

describe('couch play: place + full cat + simple cat, heaviest outfits', () => {
  it('the two marks are 72 triangles, two meshes, and cast no shadow', () => {
    expect(stats(markScene())).toEqual({ meshes: 2, casters: 0, triangles: 72 });
  });

  it('the hop puff is one more mesh of 16 triangles, no shadow, and only drawn while it plays', () => {
    const all = stats(markScene(true));
    expect(all).toEqual({ meshes: 3, casters: 0, triangles: 88 });
  });

  it('the outfit is one accessory in every slot', () => {
    expect(Object.keys(OUTFIT).sort()).toEqual(['back', 'body', 'collar', 'face', 'feet', 'head', 'neck']);
  });

  it('each cat in the heaviest outfit stays inside its measured ceiling', () => {
    expect(FULL.t).toBeLessThanOrEqual(17420); // measured 16,588
    expect(FULL.m).toBeLessThanOrEqual(58); // 55
    expect(SIMPLE.t).toBeLessThanOrEqual(10510); // 10,008: the second cat's whole bill
    expect(SIMPLE.m).toBeLessThanOrEqual(54); // 51
  });

  it('the bare cats are still inside their own caps (the numbers above are outfits on top)', () => {
    expect(triangles(buildCat('d2'))).toBeLessThanOrEqual(10350);
    expect(triangles(buildCat('d2', undefined, { simple: true }))).toBeLessThanOrEqual(5500);
  });

  it(`every scene: place + both cats stays under its triangles, meshes and casters ceilings`, () => eachRow(SCENES, (r) => r[0], ([name, build, triCeil, meshCeil, casterCeil]) => {
      const scene = new THREE.Scene();
      build(scene);
      const place = stats(scene);
      const marks = stats(markScene(true));
      const total = { triangles: place.triangles + FULL.t + SIMPLE.t + marks.triangles, meshes: place.meshes + FULL.m + SIMPLE.m + marks.meshes, casters: place.casters + FULL.m + SIMPLE.m + marks.casters };
      if (process.env.COOP_BUDGET_REPORT) console.log(name, place, total);
      expect(total.triangles).toBeLessThanOrEqual(triCeil);
      expect(total.meshes).toBeLessThanOrEqual(meshCeil);
      expect(total.casters).toBeLessThanOrEqual(casterCeil);
    }), 120000);
});

// The registry's worlds, the same measurement: each row of test/fixtures/coop-budgets.json is [triangles, meshes, casters] for
// the place + both cats as measured plus 5%. Every switched-on, couch-ready world needs its row (a dev-switch world gets one at its
// switch-on). `COOP_BUDGET_REPORT=1` prints the rows to add.
const { readCards, registryIds } = await import('../scripts/worldcards.mjs');
const { coopReady } = await import('../src/coop/table.js');
const { readFileSync } = await import('node:fs');
const ROWS = JSON.parse(readFileSync(new URL('./fixtures/coop-budgets.json', import.meta.url), 'utf8'));
const CARDS = new Map(readCards().map((c) => [c.id, c.card]));

describe('couch play: every switched-on registry world, place + full cat + simple cat', () => {
  const ids = registryIds().filter((id) => id !== 'venice' && coopReady(id) && CARDS.get(id)?.edition?.status?.web === 'on');

  it('stays under its triangles, meshes and casters ceilings', async () => {
    const marks = stats(markScene(true));
    for (const id of ids) {
      const scene = new THREE.Scene();
      (await (await import(`../src/world/registry/${id}.js`)).default()).build(scene);
      const place = stats(scene);
      const total = [place.triangles + FULL.t + SIMPLE.t + marks.triangles, place.meshes + FULL.m + SIMPLE.m + marks.meshes, place.casters + FULL.m + SIMPLE.m + marks.casters];
      if (process.env.COOP_BUDGET_REPORT) console.log(`ROW "${id}": [${total.map((v, i) => Math.ceil(v * 1.05 / (i ? 1 : 100)) * (i ? 1 : 100)).join(', ')}],`);
      if (process.env.COOP_BUDGET_REPORT) continue;
      expect(ROWS[id], `${id} has no couch budget row`).toBeTruthy();
      total.forEach((v, i) => expect(v, `${id}: ${['triangles', 'meshes', 'casters'][i]}`).toBeLessThanOrEqual(ROWS[id][i]));
    }
  }, 120_000);
});

// SkyReach's parachute (on for everyone since 2026-12-23) is a lazy stage the row above does not build: its third cloud, rack,
// steps, target and the sky toys. Pinned here on top of the place, as the Reef's and Moon's rows count their stages: measured
// 18,266 triangles / 123 meshes / 0 casters for place + stage (114 meshes of it the stage); 47,330 / 245 with both cats; ceiling = measured + 5%.
describe('couch play: SkyReach with its parachute stage, place + full cat + simple cat', () => {
  it('stays under its triangles and meshes ceilings, and the stage casts no shadow', async () => {
    const PL = await import('../src/world/skychuteplan.js');
    const { createSkychuteStage } = await import('../src/world/skychutestage.js');
    const scene = new THREE.Scene();
    buildSkyreach(scene);
    const place = stats(scene);
    const ground = { y: () => 0, lift: (/** @type {number} */ x, /** @type {number} */ z) => (PL.onCloudC(x, z) ? PL.CLOUD_C.top : 0) };
    const player = { halt() {}, speedFactor: 1, inputActive: false, inputDirection: () => null, pitchMax: 1.2, carried: false, addOrbit() {} };
    const stage = createSkychuteStage({ scene, player, reducedMotion: false, tier: null, audio: undefined, ground, log: { awardOnce() {} } });
    try {
      const all = stats(scene);
      const marks = stats(markScene(true));
      const total = { triangles: all.triangles + FULL.t + SIMPLE.t + marks.triangles, meshes: all.meshes + FULL.m + SIMPLE.m + marks.meshes };
      if (process.env.COOP_BUDGET_REPORT) console.log('skyreach + parachute', place, all, total);
      expect(all.meshes - place.meshes).toBeGreaterThan(0); // the stage really built
      expect(all.casters - place.casters).toBe(0);
      expect(total.triangles).toBeLessThanOrEqual(49700);
      expect(total.meshes).toBeLessThanOrEqual(258);
    } finally { stage.dispose(); }
  }, 120_000);
});

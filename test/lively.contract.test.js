// The lively standard (src/world/lively/, docs/new-world.md): one contract over EVERY plan file in src/world/lively/plans/.
// A new world's plan adds one line to WORLDS below (how to build it, and its water), and nothing else here.
// It checks the plan against the built world: the minimums by area, that she reaches every thing by a real walk or a hop,
// that nothing stands in a collider, the water, a story spot or the spawn, no two prompts on one spot, unique ids,
// what a ten-minute wander can pay against the Woods and the Seaside, and that the plan adds no save key and few meshes.
import { describe, it, expect } from 'vitest';
import { readdirSync } from 'node:fs';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { readSource } from './helpers/readsrc.js';
import { perchHops } from './helpers/findreach.js';
import { storySpots } from './helpers/storyspots.js';
import { LIVELY_GOALS, stackPerch, findSpot, clusterColliders } from '../src/world/lively/plan.js';
import { drawPlan, STACKS } from '../src/world/lively/draw.js';
import { anchorOf } from '../src/world/lively/anchor.js';
import { FAMILIES, familyOf } from '../src/world/lively/families.js';
import { PIECES } from '../src/world/lively/pieces.js';
import { KINDS } from '../src/world/lively/playkinds.js';
import { PLAY_REACH, playColliders, playPrompt } from '../src/world/lively/play.js';

stubCanvasDocument();

const CAT_R = 0.35; // src/player.js CAT_RADIUS
const PAY = { critter: 5, collectible: 10, scenic: 8, moment: 12, mischief: 4, box: 8, friend: 6, vantage: 8 }; // the awards (src/goals, src/scenic, the perches)
const OLD_MEDIAN = 202; // the Woods 172 and the Seaside 232, counted the same way (docs/new-world.md)

/** How to build each world with its lazy stages loaded, and where its water is. A new plan adds its line here. */
const WORLDS = {
  souk: {
    build: async () => {
      const { loadSoukStages } = await import('../src/world/soukstages.js');
      await loadSoukStages();
      const { build } = await import('../src/world/souk.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/marrakechsoukplan.js')).inWater,
  },
  arches: {
    build: async () => {
      const { loadArchesStages } = await import('../src/world/archesstages.js');
      await loadArchesStages();
      const { build } = await import('../src/world/arches.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/archesplan.js')).inWater,
  },
  kettlequay: {
    build: async () => {
      const { loadKettlequayStages } = await import('../src/world/kettlequaystages.js');
      await loadKettlequayStages();
      const { build } = await import('../src/world/kettlequay.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/istanbulcatsplan.js')).inWater,
  },
  kettle: {
    build: async () => {
      const { loadKettleStages } = await import('../src/world/kettlestages.js');
      await loadKettleStages();
      const { build } = await import('../src/world/kettle.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/geyserbasinplan.js')).inWater,
  },
  lavender: {
    build: async () => {
      const { loadLavenderStages } = await import('../src/world/lavenderstages.js');
      await loadLavenderStages();
      const { build } = await import('../src/world/lavender.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/lavendervalleyplan.js')).inWater,
  },
  fjord: {
    build: async () => {
      const { loadFjordStages } = await import('../src/world/fjordstages.js');
      await loadFjordStages();
      const { build } = await import('../src/world/fjord.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/fjordharbourplan.js')).inWater,
  },  alpine: {
    build: async () => {
      const { loadAlpineStages } = await import('../src/world/alpinestages.js');
      await loadAlpineStages();
      const { build } = await import('../src/world/alpine.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/alpinevillageplan.js')).inWater,
  },  aurora: {
    build: async () => {
      const { loadAuroraStages } = await import('../src/world/aurorastages.js');
      await loadAuroraStages();
      const { build } = await import('../src/world/aurora.js');
      return build(new THREE.Scene());
    },
    water: async () => () => false, // the bay is ice she can walk on
  },
  hillpath: {
    build: async () => {
      const { loadHillpathStages } = await import('../src/world/hillpathstages.js');
      await loadHillpathStages();
      const { build } = await import('../src/world/hillpath.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/hillpathplan.js')).inWater,
  },
  silverleaf: {
    build: async () => {
      const { loadSilverleafStages } = await import('../src/world/silverleafstages.js');
      await loadSilverleafStages();
      const { build } = await import('../src/world/silverleaf.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/greeceplan.js')).inWater,
  },
  piratecove: {
    build: async () => {
      const { loadPiratecoveStages } = await import('../src/world/piratecovestages.js');
      await loadPiratecoveStages();
      const { build } = await import('../src/world/piratecove.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/piratecoveplan.js')).inWater,
  },
  castlehill: {
    build: async () => {
      const { loadCastlehillStages } = await import('../src/world/castlehillstages.js');
      await loadCastlehillStages();
      const { build } = await import('../src/world/castlehill.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/castlehillplan.js')).inWater,
  },
  railwayhalt: {
    build: async () => {
      const { loadRailwayhaltStages } = await import('../src/world/railwayhaltstages.js');
      await loadRailwayhaltStages();
      const { build } = await import('../src/world/railwayhalt.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/railwayhaltplan.js')).inWater,
  },
  clockbend: {
    build: async () => {
      const { loadClockbendStages } = await import('../src/world/clockbendstages.js');
      await loadClockbendStages();
      const { build } = await import('../src/world/clockbend.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/clockbendplan.js')).inWater,
  },
  redwoodfog: {
    build: async () => {
      const { loadRedwoodfogStages } = await import('../src/world/redwoodfogstages.js');
      await loadRedwoodfogStages();
      const { build } = await import('../src/world/redwoodfog.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/redwoodfogplan.js')).inWater,
  },
  tumbleford: {
    build: async () => {
      const { loadTumblefordStages } = await import('../src/world/tumblefordstages.js');
      await loadTumblefordStages();
      const { build } = await import('../src/world/tumbleford.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/tumblefordplan.js')).inWater,
  },
  templegarden: {
    build: async () => {
      const { loadTemplegardenStages } = await import('../src/world/templegardenstages.js');
      await loadTemplegardenStages();
      const { build } = await import('../src/world/templegarden.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/templegardenplan.js')).inWater,
  },
  himalayantrail: {
    build: async () => {
      const { loadHimalayantrailStages } = await import('../src/world/himalayantrailstages.js');
      await loadHimalayantrailStages();
      const { build } = await import('../src/world/himalayantrail.js');
      return build(new THREE.Scene());
    },
    water: async () => { // the trail crosses the stream on a plank, so the path is not water for walking
      const P = await import('../src/world/himalayantrailplan.js');
      return (x, z) => P.inWater(x, z) && !P.onPath(x, z);
    },
  },
  scentmeadow: {
    build: async () => {
      const { loadScentmeadowStages } = await import('../src/world/scentmeadowstages.js');
      await loadScentmeadowStages();
      const { build } = await import('../src/world/scentmeadow.js');
      return build(new THREE.Scene());
    },
    water: async () => () => false, // a dry meadow: no water to keep clear of
  },
  redrockdesert: {
    build: async () => {
      const { loadRedrockdesertStages } = await import('../src/world/redrockdesertstages.js');
      await loadRedrockdesertStages();
      const { build } = await import('../src/world/redrockdesert.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/redrockdesertplan.js')).inWater,
  },
  steppe: {
    build: async () => {
      const { loadSteppeStages } = await import('../src/world/steppestages.js');
      await loadSteppeStages();
      const { build } = await import('../src/world/steppe.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/steppeplan.js')).inWater,
  },
  scottishhighlands: {
    build: async () => {
      const { loadScottishhighlandsStages } = await import('../src/world/scottishhighlandsstages.js');
      await loadScottishhighlandsStages();
      const { build } = await import('../src/world/scottishhighlands.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/scottishhighlandsplan.js')).inWater,
  },
  tidepoolcove: {
    build: async () => {
      const { loadTidepoolcoveStages } = await import('../src/world/tidepoolcovestages.js');
      await loadTidepoolcoveStages();
      const { build } = await import('../src/world/tidepoolcove.js');
      return build(new THREE.Scene());
    },
    // the sea comes and goes with the real clock: the plan must be dry at the HIGHEST tide (level 1), so the walk is too
    water: async () => { const { inSea } = await import('../src/world/tidepoolcovetide.js'); return (/** @type {number} */ x, /** @type {number} */ z) => inSea(x, z, 1); },
  },
  mangroveboardwalk: {
    build: async () => {
      const { loadMangroveboardwalkStages } = await import('../src/world/mangroveboardwalkstages.js');
      await loadMangroveboardwalkStages();
      const { build } = await import('../src/world/mangroveboardwalk.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/mangroveboardwalkplan.js')).inWater,
  },
  tinytown: {
    build: async () => {
      const { loadTinytownStages } = await import('../src/world/tinytownstages.js');
      await loadTinytownStages();
      const { build } = await import('../src/world/tinytown.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/tinytownplan.js')).inWater,
  },
  starobservatory: {
    build: async () => {
      const { loadStarobservatoryStages } = await import('../src/world/starobservatorystages.js');
      await loadStarobservatoryStages();
      const { build } = await import('../src/world/starobservatory.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/starobservatoryplan.js')).inWater,
  },
  windisle: {
    build: async () => {
      const { loadWindisleStages } = await import('../src/world/windislestages.js');
      await loadWindisleStages();
      const { build } = await import('../src/world/windisle.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/windisleplan.js')).inWater,
  },
  wattle: {
    build: async () => {
      const { loadWattleStages } = await import('../src/world/wattlestages.js');
      await loadWattleStages();
      const { build } = await import('../src/world/wattle.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/wattleplan.js')).inWater,
  },
  terraces: {
    build: async () => {
      const { loadTerracesStages } = await import('../src/world/terracesstages.js');
      await loadTerracesStages();
      const { build } = await import('../src/world/terraces.js');
      return build(new THREE.Scene());
    },
    water: async () => { const { POOL } = await import('../src/world/terracesplan.js'); return (/** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - POOL.x, z - POOL.z) < POOL.r; }, // the one pool (the terraces' only water)
  },
  granite: {
    build: async () => {
      const { loadGraniteStages } = await import('../src/world/granitestages.js');
      await loadGraniteStages();
      const { build } = await import('../src/world/granite.js');
      return build(new THREE.Scene());
    },
    water: async () => { const { POOL, riverGap } = await import('../src/world/graniteplan.js'); return (/** @type {number} */ x, /** @type {number} */ z) => riverGap(x, z) < 0.3 || Math.hypot(x - POOL.x, z - POOL.z) < POOL.r; }, // the shallow river and the falls pool (no swimming, but nothing is set in them)
  },
  chimneyvale: {
    build: async () => {
      const { loadChimneyvaleStages } = await import('../src/world/chimneyvalestages.js');
      await loadChimneyvaleStages();
      const { build } = await import('../src/world/chimneyvale.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/chimneyvaleplan.js')).inWater,
  },
  lakefen: {
    build: async () => {
      const { loadLakefenStages } = await import('../src/world/lakefenstages.js');
      await loadLakefenStages();
      const { build } = await import('../src/world/lakefen.js');
      return build(new THREE.Scene());
    },
    water: async () => { const { lakefenWaters } = await import('../src/world/lakefenplan.js'); const { inWater } = await import('../src/world/water.js'); const ws = lakefenWaters(); return (/** @type {number} */ x, /** @type {number} */ z) => inWater(ws, x, z); },
  },
  polder: {
    build: async () => {
      const { loadPolderStages } = await import('../src/world/polderstages.js');
      await loadPolderStages();
      const { build } = await import('../src/world/polder.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/polderplan.js')).inWater,
  },
  canallock: {
    build: async () => {
      const { loadCanallockStages } = await import('../src/world/canallockstages.js');
      await loadCanallockStages();
      const { build } = await import('../src/world/canallock.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/canallockplan.js')).inWater,
  },
  nightmarket: {
    build: async () => {
      const { loadNightmarketStages } = await import('../src/world/nightmarketstages.js');
      await loadNightmarketStages();
      const { build } = await import('../src/world/nightmarket.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/nightmarketplan.js')).inWater,
  },
  floatingmarket: {
    build: async () => {
      const { loadFloatingmarketStages } = await import('../src/world/floatingmarketstages.js');
      await loadFloatingmarketStages();
      const { build } = await import('../src/world/floatingmarket.js');
      return build(new THREE.Scene());
    },
    water: async () => { const P = await import('../src/world/floatingmarketplan.js'); return (x, z) => P.inWater(x, z) && Math.abs(x - P.BRIDGE.x) > P.BRIDGE.w / 2 - 0.2; }, // the bridge crosses the canal on dry planks
  },
  paris: {
    build: async () => {
      const { loadParisStages } = await import('../src/world/parisstages.js');
      await loadParisStages();
      const { build } = await import('../src/world/paris.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/parisplan.js')).inWater,
  },
  greatwall: {
    build: async () => {
      const { loadGreatwallStages } = await import('../src/world/greatwallstages.js');
      await loadGreatwallStages();
      const { build } = await import('../src/world/greatwall.js');
      return build(new THREE.Scene());
    },
    water: async () => () => false, // the pond is a collider ring, not a water area
  },
  dunes: {
    build: async () => {
      const { loadDunesStages } = await import('../src/world/dunesstages.js');
      await loadDunesStages();
      const { build } = await import('../src/world/dunes.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/dunesplan.js')).inPool,
  },
  savanna: {
    build: async () => {
      const { loadSavannaStages } = await import('../src/world/savannastages.js');
      await loadSavannaStages();
      const { build } = await import('../src/world/savanna.js');
      return build(new THREE.Scene());
    },
    water: async () => { const { HOLE } = await import('../src/world/savannaplan.js'); return (x, z) => Math.hypot(x - HOLE.cx, z - HOLE.cz) < HOLE.r; },
  },
  canyon: {
    build: async () => {
      const { loadCanyonStages } = await import('../src/world/canyonstages.js');
      await loadCanyonStages();
      const { build } = await import('../src/world/canyon.js');
      return build(new THREE.Scene());
    },
    water: async () => () => false, // the channel and the spring are painted ribbons she steps over
  },
  sunreed: {
    build: async () => {
      const { loadSunreedStages } = await import('../src/world/sunreedstages.js');
      await loadSunreedStages();
      const { build } = await import('../src/world/sunreed.js');
      return build(new THREE.Scene());
    },
    water: async () => (await import('../src/world/sunreedplan.js')).inWater,
  },
  hollow: {
    build: async () => {
      const { loadHollowStages } = await import('../src/world/hollowstages.js');
      await loadHollowStages();
      const { build } = await import('../src/world/hollow.js');
      return build(new THREE.Scene());
    },
    water: async () => () => false,
  },
  bonebrook: {
    build: async () => {
      const { loadBonebrookStages } = await import('../src/world/bonebrookstages.js');
      await loadBonebrookStages();
      const { build } = await import('../src/world/bonebrook.js');
      return build(new THREE.Scene());
    },
    water: async () => () => false, // the brook is shallow (waters: []): she wades it, so it blocks no walk
  },
  bamboo: {
    build: async () => {
      const { loadBambooStages } = await import('../src/world/bamboostages.js');
      await loadBambooStages();
      const { build } = await import('../src/world/bamboo.js');
      return build(new THREE.Scene());
    },
    water: async () => () => false, // the stream and the pond are shallow (waters: []): she wades them, so they block no walk
  },
  cenote: {
    build: async () => {
      const { loadCenoteStages } = await import('../src/world/cenotestages.js');
      await loadCenoteStages();
      const { build } = await import('../src/world/cenote.js');
      return build(new THREE.Scene());
    },
    water: async () => { const { inWater } = await import('../src/world/cenotepuebloplan.js'); return inWater; },
  },
};

const files = readdirSync(new URL('../src/world/lively/plans/', import.meta.url)).filter((f) => f.endsWith('.js'));

it('every plan file has its line in WORLDS, and every line its plan', () => {
  expect(files.map((f) => f.replace(/\.js$/, '')).sort()).toEqual(Object.keys(WORLDS).sort());
});

/** The cells she walks to from the spawn on a 0.5 m grid: inside the bounds, out of the water and the colliders, no step over 0.6 m. */
function walk(area, inWater) {
  const B = area.bounds, step = 0.5;
  const nx = Math.round((B.maxX - B.minX) / step) + 1, nz = Math.round((B.maxZ - B.minZ) / step) + 1;
  const xz = (i, j) => [B.minX + i * step, B.minZ + j * step];
  const gy = (x, z) => area.ground?.y?.(x, z) ?? 0;
  const free = (x, z) => !inWater(x, z) && area.colliders.every((c) => (c.r == null) || Math.hypot(x - c.x, z - c.z) >= c.r + CAT_R);
  const seen = new Uint8Array(nx * nz);
  const si = Math.round((area.spawn.x - B.minX) / step), sj = Math.round((area.spawn.z - B.minZ) / step);
  const todo = [[si, sj]];
  seen[si * nz + sj] = 1;
  while (todo.length) {
    const [i, j] = /** @type {number[]} */ (todo.pop());
    const [x, z] = xz(i, j);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const p = i + di, q = j + dj;
      if (p < 0 || q < 0 || p >= nx || q >= nz || seen[p * nz + q]) continue;
      const [a, b] = xz(p, q);
      if (!free(a, b) || Math.abs(gy(a, b) - gy(x, z)) > 0.6) continue;
      seen[p * nz + q] = 1;
      todo.push([p, q]);
    }
  }
  const near = (x, z, r, only) => {
    for (let i = Math.floor((x - r - B.minX) / step); i <= Math.ceil((x + r - B.minX) / step); i++) {
      for (let j = Math.floor((z - r - B.minZ) / step); j <= Math.ceil((z + r - B.minZ) / step); j++) {
        if (i < 0 || j < 0 || i >= nx || j >= nz || !seen[i * nz + j]) continue;
        const [a, b] = xz(i, j);
        if (Math.hypot(a - x, b - z) <= r && (!only || only(a, b))) return true;
      }
    }
    return false;
  };
  return { near };
}

for (const file of files) {
  const id = file.replace(/\.js$/, '');
  describe(`lively plan: ${id}`, async () => {
    const { PLAN } = await import(`../src/world/lively/plans/${id}.js`);
    const world = WORLDS[id];
    if (!world) return;
    const area = await world.build();
    const inWater = await world.water();
    const B = area.bounds;
    const scale = Math.max(1, ((B.maxX - B.minX) * (B.maxZ - B.minZ)) / 8000);
    const stacks = PLAN.stacks ?? [];
    const finds = (PLAN.finds ?? []).map((f) => findSpot(PLAN, f));
    const reach = walk(area, inWater);
    const story = await storySpots(id);

    it('is the plan of its own world, frozen, and the world carries it all', () => {
      expect(PLAN.id).toBe(id);
      expect(Object.isFrozen(PLAN)).toBe(true);
      for (const f of finds) expect(area.collectibles.some((c) => c.id === f.id), f.id).toBe(true);
      for (const s of PLAN.scenics ?? []) expect(area.scenics.some((c) => c.id === s.id), s.id).toBe(true);
      for (const m of PLAN.moments ?? []) expect(area.moments.some((c) => c.id === m.id), m.id).toBe(true);
      expect(area.critterSpawns.length).toBeGreaterThanOrEqual((PLAN.animals ?? []).length);
      expect(area.goalTypes).toEqual(LIVELY_GOALS);
    });

    it('meets the standard for its area (per 8,000 square metres, never less than one portion)', () => {
      const n = (k) => Math.ceil(k * scale - 1e-9);
      expect(finds.length).toBeGreaterThanOrEqual(n(6));
      expect(finds.filter((f) => (f.y ?? 0) > 0).length, 'finds up high or tucked away').toBeGreaterThanOrEqual(2);
      expect((PLAN.scenics ?? []).length).toBeGreaterThanOrEqual(n(4));
      expect((PLAN.animals ?? []).length).toBeGreaterThanOrEqual(n(10));
      expect(stacks.length, 'perches').toBeGreaterThanOrEqual(n(8));
      expect(stacks.filter((s) => s.vantage).length, 'perches with a view').toBeGreaterThanOrEqual(1);
      expect((PLAN.tips ?? []).length).toBeGreaterThanOrEqual(3);
      expect((PLAN.boxes ?? []).length).toBeGreaterThanOrEqual(2);
      expect((PLAN.moments ?? []).length).toBeGreaterThanOrEqual(2);
      expect(PLAN.strayCap).toBeGreaterThanOrEqual(3);
      expect(PLAN.strayCap).toBeLessThanOrEqual(5);
      expect((PLAN.strayHomes ?? []).length).toBeGreaterThanOrEqual(PLAN.strayCap);
      expect((PLAN.clusters ?? []).length, 'kitbash clusters').toBeGreaterThanOrEqual(8);
      for (const c of PLAN.clusters ?? []) {
        expect(c.pieces.length, `cluster at ${c.x},${c.z}`).toBeGreaterThanOrEqual(3);
        expect(c.pieces.length, `cluster at ${c.x},${c.z}`).toBeLessThanOrEqual(7);
      }
    });

    it('uses only pieces and stacks the kit has, and existing animal types', async () => {
      const kinds = [...(PLAN.clusters ?? []).flatMap((c) => c.pieces.map((p) => p[0])), ...(PLAN.tips ?? []).map((t) => t.piece), ...(PLAN.walls ?? []).flatMap((w) => w.kinds ?? [])];
      for (const k of kinds) expect(Object.keys(PIECES), k).toContain(k);
      for (const s of stacks) expect(Object.keys(STACKS), s.id).toContain(s.kind);
      const critters = readSource('src/crittermodels.js') + readSource('src/critters.js'); // the models, and the ones critters.js builds itself (bird, seagull)
      for (const a of PLAN.animals ?? []) expect(new RegExp(`\\b${a.type}\\b`).test(critters), a.type).toBe(true);
    });

    it('pays a ten-minute wander within 20% of the Woods and the Seaside', () => {
      const views = new Set(stacks.filter((s) => s.vantage).map((s) => s.id)).size;
      const pay = (PLAN.animals ?? []).length * PAY.critter + finds.length * PAY.collectible + (PLAN.scenics ?? []).length * PAY.scenic
        + (PLAN.moments ?? []).length * PAY.moment + (PLAN.tips ?? []).length * PAY.mischief + (PLAN.boxes ?? []).length * PAY.box
        + PLAN.strayCap * PAY.friend + views * PAY.vantage;
      expect(pay).toBeGreaterThanOrEqual(0.8 * OLD_MEDIAN * scale);
    });

    it('has unique ids, its own and against the world\'s', () => {
      const ids = [...finds.map((f) => f.id), ...(PLAN.scenics ?? []).map((s) => s.id), ...(PLAN.moments ?? []).map((m) => m.id), ...stacks.map((s) => s.id)];
      expect(new Set(ids).size).toBe(ids.length);
      for (const key of ['collectibles', 'scenics', 'moments']) {
        const all = area[key].map((c) => c.id);
        expect(new Set(all).size, key).toBe(all.length);
      }
    });

    it('stands every stack and box clear of the colliders, the water, the story and the spawn', () => {
      const theirs = area.colliders.filter((c) => c.r != null && !stacks.some((s) => s.x === c.x && s.z === c.z) && !clusterColliders(PLAN).some((k) => k.x === c.x && k.z === c.z));
      const solid = [...stacks.map((s) => ({ name: s.id, x: s.x, z: s.z, r: stackPerch(s).collider.r })), ...(PLAN.boxes ?? []).map((b, i) => ({ name: `box ${i}`, x: b.x, z: b.z, r: 0.4 }))];
      for (const s of solid) {
        expect(inWater(s.x, s.z), s.name).toBe(false);
        for (const c of theirs) expect(Math.hypot(s.x - c.x, s.z - c.z), `${s.name} vs collider at ${c.x},${c.z}`).toBeGreaterThanOrEqual(Math.min(c.r, s.r) - 1e-6);
        expect(Math.hypot(s.x - area.spawn.x, s.z - area.spawn.z), `${s.name} vs the spawn`).toBeGreaterThan(3);
        for (const p of story) expect(Math.hypot(s.x - p.x, s.z - p.z), `${s.name} vs ${p.name}`).toBeGreaterThan(p.reach + 1.5);
      }
    });

    it('leans every cluster on the ground against an anchor (a trunk, rock, post, wall or stack), one large piece first, in a family the kit has (docs/lively.md)', () => {
      for (const o of [undefined, ...[...(PLAN.clusters ?? []), ...stacks].map((k) => k.family)]) expect(Object.values(FAMILIES), `family ${o}`).toContain(familyOf(PLAN, o));
      const mine = clusterColliders(PLAN);
      const anchors = [...area.colliders.filter((c) => c.r != null && c.r >= 0.25 && c.r <= 3 && !mine.some((k) => k.x === c.x && k.z === c.z)), ...stacks.map((s) => ({ x: s.x, z: s.z, r: STACKS[s.kind].r }))];
      for (const c of (PLAN.clusters ?? []).filter((k) => k.y == null)) {
        expect(anchorOf(c, anchors), `cluster at ${c.x},${c.z} stands on open grass`).not.toBe(null);
        expect(new Set(c.pieces.filter((q) => q[0] !== 'stone').map((q) => q[0])).size, `cluster at ${c.x},${c.z}: no piece twice but stones`).toBe(c.pieces.filter((q) => q[0] !== 'stone').length);
      }
    });

    it('stands every cluster on ground she can walk to, each piece within 0.15 m of the walk\'s height (none over a drop, none in the air)', () => {
      const gy = (x, z) => area.ground?.y?.(x, z) ?? 0;
      const bad = [];
      for (const c of PLAN.clusters ?? []) {
        const cy = Math.cos(c.yaw ?? 0), sy = Math.sin(c.yaw ?? 0), h = c.y ?? gy(c.x, c.z);
        if (!reach.near(c.x, c.z, 3.5, (a, b) => Math.abs(gy(a, b) - h) <= 0.15)) bad.push(`${c.x},${c.z}: no ground she reaches within 3.5 m at its height ${h}`);
        if (c.y != null && Math.abs(c.y - gy(c.x, c.z)) > 0.15) bad.push(`${c.x},${c.z}: y ${c.y} vs the walk ${gy(c.x, c.z)}`);
        for (const [kind, dx, dz] of c.pieces) {
          const x = c.x + dx * cy + dz * sy, z = c.z - dx * sy + dz * cy;
          if (Math.abs(gy(x, z) - h) > 0.15) bad.push(`${c.x},${c.z}: ${kind} at ${x.toFixed(2)},${z.toFixed(2)} stands at walk height ${gy(x, z).toFixed(2)}, the cluster at ${h.toFixed(2)}`);
        }
      }
      expect(bad).toEqual([]);
    });

    it('lets her walk to every ground thing, and hop to every high find', () => {
      const ground = [
        ...finds.filter((f) => !(f.y > 0)).map((f) => ({ name: f.id, ...f, r: 0.9 })),
        ...(PLAN.scenics ?? []).map((s) => ({ name: s.id, ...s, r: 1.5 })),
        ...(PLAN.moments ?? []).map((m) => ({ name: m.id, ...m.from, r: 1.5 })),
        ...(PLAN.tips ?? []).map((t, i) => ({ name: `tip ${i}`, ...t, r: 1.5 })),
        ...(PLAN.boxes ?? []).map((b, i) => ({ name: `box ${i}`, ...b, r: 1.5 })),
        ...(PLAN.animals ?? []).map((a, i) => ({ name: `${a.type} ${i}`, ...a, r: 2.5 })),
        ...(PLAN.strayHomes ?? []).map((h, i) => ({ name: `stray home ${i}`, ...h, r: 2.5 })),
        ...stacks.map((s) => ({ name: s.id, ...s, r: stackPerch(s).collider.r + CAT_R + 0.5 })),
      ];
      for (const g of ground) expect(reach.near(g.x, g.z, g.r), `${g.name} at ${g.x},${g.z}`).toBe(true);
      for (const f of finds.filter((f) => f.y > 0)) {
        expect(perchHops(area.perches, f, { groundOk: (x, z) => reach.near(x, z, 1.2) }), f.id).toBeLessThan(Infinity);
      }
    });

    it('puts no two prompts on one spot, its own or the world\'s', () => {
      const prompts = [...area.tippables, ...area.boxes, ...(area.yarnSpots ?? [])].map((p) => ({ x: p.x, z: p.z }));
      for (let i = 0; i < prompts.length; i++) {
        for (let j = i + 1; j < prompts.length; j++) {
          expect(Math.hypot(prompts[i].x - prompts[j].x, prompts[i].z - prompts[j].z), `${prompts[i].x},${prompts[i].z}`).toBeGreaterThan(1.5);
        }
      }
      for (const t of PLAN.tips ?? []) expect(t.prompt).toMatch(/^[A-Z][a-z ]{2,24}$/);
    });

    it('has its playthings: enough for its area, one in sight of the start, no two alike within 25 m, each clear, in reach and saying what to press', () => {
      const list = PLAN.playthings ?? [];
      expect(list.length, 'playthings').toBeGreaterThanOrEqual(Math.ceil(5 * scale - 1e-9));
      expect(list.some((p) => Math.hypot(p.x - area.spawn.x, p.z - area.spawn.z) <= 15), 'one in sight of the start').toBe(true);
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          if (list[i].kind === list[j].kind) expect(Math.hypot(list[i].x - list[j].x, list[i].z - list[j].z), `${list[i].id} vs ${list[j].id}`).toBeGreaterThanOrEqual(25);
        }
      }
      const ids = [...list.map((p) => p.id), ...finds.map((f) => f.id), ...(PLAN.scenics ?? []).map((s) => s.id), ...stacks.map((s) => s.id)];
      expect(new Set(ids).size, 'ids').toBe(ids.length);
      const mine = playColliders(list);
      const theirs = area.colliders.filter((c) => c.r != null && !mine.some((k) => k.x === c.x && k.z === c.z));
      const prompts = [...area.tippables, ...area.boxes, ...(area.yarnSpots ?? [])];
      for (const p of list) {
        expect(Object.keys(KINDS), p.id).toContain(p.kind);
        expect(inWater(p.x, p.z), p.id).toBe(false);
        expect(Math.hypot(p.x - area.spawn.x, p.z - area.spawn.z), `${p.id} vs the spawn`).toBeGreaterThan(3);
        for (const s of story) expect(Math.hypot(p.x - s.x, p.z - s.z), `${p.id} vs ${s.name}`).toBeGreaterThan(s.reach + 1.5);
        for (const s of playColliders([p])) for (const c of theirs) expect(Math.hypot(s.x - c.x, s.z - c.z), `${p.id} vs collider at ${c.x},${c.z}`).toBeGreaterThanOrEqual(Math.min(c.r, s.r) - 1e-6);
        for (const q of prompts) expect(Math.hypot(p.x - q.x, p.z - q.z), `${p.id} vs the prompt at ${q.x},${q.z}`).toBeGreaterThan(1.5);
        expect(reach.near(p.x, p.z, PLAY_REACH), `${p.id}: she walks into its reach`).toBe(true);
        for (const n of [0, 1, 2]) expect(playPrompt(p, n), p.id).toMatch(/^[A-Z][a-z ]{2,24}$/);
      }
    });

    it('adds at most six meshes, and no save key, price or start-up import', () => {
      const ground = area.ground ?? { y: () => 0 };
      const meshes = drawPlan(PLAN, ground, new THREE.MeshBasicMaterial());
      expect(meshes.length + (PLAN.tips ?? []).length).toBeLessThanOrEqual(6);
      for (const f of ['plan.js', 'draw.js', 'pieces.js', 'wildpieces.js', 'families.js', 'anchor.js', 'cat.js', 'play.js', 'playkinds.js', 'playact.js', 'playsound.js', 'playshape.js', 'playlazy.js', `plans/${file}`]) {
        expect(readSource(`src/world/lively/${f}`), f).not.toMatch(/localStorage|sessionStorage|saveKey|SAVE_KEYS|price|cost\b/);
      }
      expect(readSource('src/main.js')).not.toMatch(/lively/);
    });
  });
}

describe('the playthings kit (src/world/lively/play*.js)', () => {
  it('has at least 14 kinds, each saying what to press three ways, with a reach of at least 2.2 m', () => {
    expect(Object.keys(KINDS).length).toBeGreaterThanOrEqual(14);
    expect(PLAY_REACH).toBeGreaterThanOrEqual(2.2);
    for (const [kind, k] of Object.entries(KINDS)) {
      expect(k.prompts.length, kind).toBe(3);
      for (const w of k.prompts) expect(w, kind).toMatch(/^[A-Z][a-z ]{2,24}$/);
    }
  });

  it('is imported module by module, never through a barrel, and never at start-up', () => {
    for (const f of ['play.js', 'playkinds.js', 'playact.js', 'playsound.js', 'playshape.js', 'playlazy.js']) {
      expect(readSource(`src/world/lively/${f}`), f).not.toMatch(/natureplant|naturewater|natureground|render\/grass/);
    }
    for (const f of ['src/main.js', 'src/game/walkstartfn.js']) expect(readSource(f), f).not.toMatch(/lively\/play/);
    // a world's stage carries only the door (playlazy.js, no imports); the data, meshes, answers and sound come in their own chunk when the walk starts
    expect(readSource('src/world/lively/plan.js')).not.toMatch(/from '\.\/play(kinds|act|sound|shape)?\.js'/);
    expect(readSource('src/world/lively/playlazy.js')).not.toMatch(/^import /m);
    expect(readSource('src/world/lively/playlazy.js')).toMatch(/import\('\.\/play\.js'\)/);
    expect(readSource('src/world/lively/playshape.js')).not.toMatch(/^import /m);
  });
});

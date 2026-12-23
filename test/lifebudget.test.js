import { describe, it, expect } from 'vitest';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const { measureWithLife } = await import('./helpers/lifebudget.js');
const { build: buildMoon } = await import('../src/world/moon.js');
const { build: buildReef } = await import('../src/world/reef.js');
const { build: buildCrystal } = await import('../src/world/crystal.js');
const { loadTreehouseStages } = await import('../src/world/treehousestages.js');
await loadTreehouseStages();
const { build: buildTreehouse } = await import('../src/world/treehouse.js');
const { loadSnowvilleStages } = await import('../src/world/snowvillestages.js');
await loadSnowvilleStages();
const { build: buildSnowville } = await import('../src/world/snowville.js');
const { loadJungleStages } = await import('../src/world/junglestages.js');
await loadJungleStages();
const { build: buildJungle } = await import('../src/world/jungle.js');
const { loadGreatwallStages } = await import('../src/world/greatwallstages.js');
await loadGreatwallStages();
const { build: buildGreatwall } = await import('../src/world/greatwall.js');

// test/budget.test.js's rows for the newest areas count build(scene) alone. These count the whole frame: the build plus the
// walk's life layer (sky, flakes, fireflies, rain, strings of lights, glows, critters). Each row is an UPPER BOUND at measured +12%
// (never a lower bound); the failure message carries the measured value. The street places' budget is 280 / 210 / 62,000.
const STREET = [280, 210, 62000];
const ROWS = [
  // name, builder, meshes, casters, triangles (measured build+life +12%; numbers in docs/headroom.md)
  ['moon', buildMoon, 61, 8, 49400],
  ['reef', buildReef, 101, 2, 74200],
  ['crystal', buildCrystal, 32, 2, 42200], // beauty pass 2 (2026-11-28, raised on purpose): +2,656 (hero crystals + halos, chamber washes, dome shafts, motes, ripples), measured 28 / 1 / 37,680 (35,024 before), bound 36,900 -> 42,200 (measured +12%); the street limit stays 62,000 for the whole frame
  ['treehouse', buildTreehouse, 24, 2, 66200], // ground texture pass (2026-12-22): +1 mesh, measured 24 / 1 / 59,829
  ['snowville', buildSnowville, 37, 3, 54720], // ground texture pass (2026-12-22): +2.4k of tufts and stones, measured 33 / 3 / 54,177, ceiling measured +1% (HQ's rule; under 1.25x the 12-21 value). beauty pass 1 (2026-11-28): +1,596 built (eave bulbs, frost corners, sill planters, wreath bows, lintel holly, skates by the pond), measured 37 / 3 / 51,777, bound 50,231 -> 51,800; frost round (2026-11-27): +575 net (side drifts, west icicles, tufts, lane banks and prints, paid in part by open birch/stump/well cylinders and flat pads), measured 37 / 3 / 50,181, bound 49,620 -> 50,231 (measured +50); 46,500 before the ski slope (round three, +1,356 built), 47,700 after it; the snowmobile (round four): ring, marks and garage +1,162 built, the machine +1 non-casting mesh +686 (measured 37 / 3 / 49,514, bound +106); merge of main 2026-12-18 brought cues, goals, fauna optimization, and other content changes that added 19 triangles (measured 37 / 3 / 51,819)
  ['jungle', buildJungle, 33, 4, 63850], // 12-22: the wind pass's drifting leaves are one mesh (33 / 63,188 measured). bundle 28 (2026-12-22): ground texture plus landmark-and-walls measure 32 meshes / 63,136 (measured +1%, under 1.25x of 12-21); bundle 25 (2026-12-22): the ground-texture pass measures 32 meshes / 61,948 (measured +1%, under 1.25x of 12-21); beauty pass 2 (2026-11-28): 55,128 -> 60,857 measured (+5,729: shrubs, lanterns, totems, mushrooms in the build +2,362; the swaying vines, blossoms, leaves, banners, flock and the sun shafts in the life +3,367; test/junglebeauty2.test.js), meshes 28 -> 30 (sway + shafts; the motes are a Points), casters 3 unchanged; row 55,700 -> 61,000 on purpose, under the 62,000 design figure
  ['greatwall', buildGreatwall, 59, 25, 36643], // bundle 28 (2026-12-22): the water-and-weather pass, +2 meshes, measured 59 / 30,152; bundle 26 (2026-12-22): the undergrowth on top measures 57 / 24 / 28,564 (HQ summed rule: meshes +2 per pass up to 60, triangles +1% under 40,000); bundle 22 (2026-12-22): the light and colour pass on top measures 55 / 24 / 28,436 (summed rule, under 60 meshes and 40,000: +1%); bundle 21 (2026-12-22): the first-view path on top measures 54 / 24 / 27,970 (summed rule, under 60 meshes and 40,000: +1%); bundle 16 (2026-12-22): the landmark pass on top measures 52 / 23 / 26,386 (summed rule, under 60 and 40,000: +1%); plus the big plants: 51 / 23 / 24,983 (summed rule of 2026-12-22); bundle 3: far view plus birds and insects measure 47 / 22 / 23,779 (1.23x the 19,500 of 12-21); birds and insects on top of the rock pass (2026-12-22): measured 45 / 22 / 22,283, 1.15x the 19,500 of 12-21; rock-and-bark beauty pass (2026-12-22): +1 mesh / +2,449 triangles (greatwallstone.js, measured 43 / 22 / 19,859), cap 19,500 -> 21,500 (1.10x; the ceiling is 1.25x of 19,500 = 24,375). Before it: The Great Wall slice 2 (2026-12-18, new row): measured build 23 / 22 / 14,852 + life 19 / 0 / 2,543 (lamps and halos, flames, far glows, props, magpie, hares, chimes, pennants) = 42 / 22 / 17,395, +12%
];

describe('build + life: the whole frame of the newest areas', () => {
  for (const [name, build, m, c, t] of ROWS) {
    it(`${name}: build + life stays within ${m} meshes / ${c} casters / ${t} triangles`, () => {
      const r = measureWithLife(build);
      const msg = `${name} measured build+life ${r.whole.meshes} / ${r.whole.casters} / ${r.whole.triangles} (build ${JSON.stringify(r.build)}, life ${JSON.stringify(r.life)})`;
      expect(r.whole.meshes, msg).toBeLessThanOrEqual(m);
      expect(r.whole.casters, msg).toBeLessThanOrEqual(c);
      expect(r.whole.triangles, msg).toBeLessThanOrEqual(t);
    });
  }
  it('prints the street places budget for comparison', () => { expect(STREET).toEqual([280, 210, 62000]); });
});

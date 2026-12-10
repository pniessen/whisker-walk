// The test files that take ~15 s or more of one worker each in a full run,
// with those seconds (measured in a full run, 2026-11-29, on a 4-core Linux box shared
// with other busy jobs, so inflated but in proportion; every file over 15 s is listed; regenerate with
// `node scripts/heavycost.mjs <vitest --reporter=json report> 15`, longest first): whole-cat pose
// sweeps that raycast every vertex against the fur, and whole built territories. Three uses, all through vite.config.js:
//
//   - HeavyFirst runs them before everything else. Vitest orders files by the
//     durations it cached on the last run, and with no cache (a fresh CI
//     checkout) by file size, largest first. The pose sweeps live in small
//     files that call a sweep from test/helpers/ (so they run side by side),
//     so by size they would start LAST, and a 60 s file started at the end
//     makes the whole run 60 s longer.
//   - HeavyFirst also splits the files over CI's shards by these seconds (see
//     dealShards below), so the shards finish close together.
//   - `npm run test:quick` leaves them out, for a fast check while working.
//     `npm test` always runs everything.
//
// A file that grows heavy can be added here; one that is missing is still run
// by `npm test`, only perhaps later than it should start, and it counts as an
// ordinary file when the shards are dealt. The seconds only need to be right
// relative to each other. (2026-12-10: the files a test-diet PR made faster had
// their seconds scaled by the speed-up measured; two fell under 15 s and left.)
export const HEAVY_COST = [
  ['marketlive.test.js', 128],
  ['housecamera.test.js', 120],
  ['treehouse.contract.test.js', 90],
  ['fairgames.test.js', 88],
  ['bumps.test.js', 75],
  ['reeflabshow.test.js', 69],
  ['housebudget.test.js', 66],
  ['reefridelive.test.js', 64],
  ['fairshow.people.test.js', 55],
  ['people.reach.test.js', 55],
  ['houseguards.test.js', 54],
  ['roofs.test.js', 53],
  ['crashhunt.reef.test.js', 49],
  ['foundwearfit.test.js', 48],
  ['farmjobs.test.js', 45],
  ['straycats.test.js', 45],
  ['dencats-den.test.js', 44],
  ['walkon.test.js', 42],
  ['builder.test.js', 41],
  ['catmodel.test.js', 40],
  ['coopm5jungle.test.js', 33],
  ['newworld.smoke.test.js', 32],
  ['gorgelife.test.js', 32],
  ['gorge.test.js', 31],
  ['mergeprops.test.js', 31],
  ['walkready.test.js', 31],
  ['crashhunt.moon.test.js', 30],
  ['catballoon.test.js', 28],
  ['marketlive-hop.test.js', 28],
  ['reefsealride.test.js', 28],
  ['housegame.test.js', 27],
  ['reeflab.test.js', 27],
  ['budget.test.js', 26],
  ['catrealposes.test.js', 26],
  ['moonlaunchlive.test.js', 25],
  ['fightcamworld.pines.test.js', 24],
  ['fightcamworld.test.js', 24],
  ['scarmesh.test.js', 24],
  ['serieswords.world.test.js', 24],
  ['catdrape.test.js', 23],
  ['catsitupright.items.test.js', 23],
  ['walkcast.test.js', 23],
  ['dogs.test.js', 22],
  ['fightcamworld.river.test.js', 21],
  ['housewonder.test.js', 21],
  ['stalktail.test.js', 21],
  ['catcodes.test.js', 20],
  ['farmsim.test.js', 20],
  ['moonflowlive.test.js', 20],
  ['fightcamworld.moor.test.js', 19],
  ['holidaywear.test.js', 19],
  ['wadingroutes.test.js', 19],
  ['coopm5places.test.js', 18],
  ['moonidlelive.test.js', 18],
  ['reeflabstory.test.js', 18],
  ['catnap.test.js', 17],
  ['areas.test.js', 17],
  ['catcape.test.js', 17],
  ['coopseats.test.js', 17],
  ['moonguidelive.test.js', 17],
  ['straywater.test.js', 17],
  ['catface3.test.js', 16],
  ['clancats.test.js', 16],
  ['coopchunk.test.js', 16],
  ['grass.test.js', 16],
  ['housefinds.test.js', 16],
  ['lighthousekitten.test.js', 16],
  ['moonroverlive.test.js', 16],
  ['pines.test.js', 16],
];

export const HEAVY_TESTS = HEAVY_COST.map(([file]) => file);

// Every other file, on average, in the same run (1000 files, about 1.5 s each, 2026-11-29).
export const LIGHT_COST = 2;

const COST = new Map(HEAVY_COST);
const base = (moduleId) => moduleId.split(/[\\/]/).pop();

export const costOf = (path) => COST.get(base(path)) ?? LIGHT_COST;

// Split files over `count` shards so each gets about the same seconds of work:
// the dearest file first, each to the shard with the least so far (ties to the
// lower shard). Vitest's own split cuts the files into equal COUNTS, so where
// the heavy files fall is luck (a run took 2.2 / 2.6 / 2.8 / 4.0 min).
//
// Each CI machine works out the split on its own, so it must not depend on
// anything that differs between them: only the paths (relative to the root)
// and the fixed costs above, never vitest's cache of timings, and not the
// order the files arrive in. Returns `count` lists of indexes into `paths`.
export function dealShards(paths, count, cost = costOf) {
  const order = paths
    .map((path, i) => ({ path, i, cost: cost(path) }))
    .sort((a, b) => b.cost - a.cost || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
  const totals = new Array(count).fill(0);
  const shards = totals.map(() => []);
  for (const { i, cost: c } of order) {
    let least = 0;
    for (let s = 1; s < count; s++) if (totals[s] < totals[least]) least = s;
    totals[least] += c;
    shards[least].push(i);
  }
  return shards;
}

const relativeTo = (root, moduleId) => {
  const slash = (p) => p.replace(/\\/g, '/');
  const r = slash(root).replace(/\/$/, '');
  const m = slash(moduleId);
  return m.startsWith(`${r}/`) ? m.slice(r.length + 1) : m;
};

// A test sequencer: vitest's own order (its BaseSequencer, loaded only when
// vitest runs, so `vite build` never imports vitest), with HEAVY_TESTS moved
// to the front in the order listed, and shards dealt by cost (dealShards).
export class HeavyFirst {
  constructor(ctx) {
    this.ctx = ctx;
  }

  async base() {
    if (!this.inner) {
      const { BaseSequencer } = await import('vitest/node');
      this.inner = new BaseSequencer(this.ctx);
    }
    return this.inner;
  }

  async shard(files) {
    const { root, shard } = this.ctx.config;
    const paths = files.map((f) => relativeTo(root, f.moduleId));
    return dealShards(paths, shard.count)[shard.index - 1].map((i) => files[i]);
  }

  async sort(files) {
    const sorted = await (await this.base()).sort(files);
    const rank = (f) => HEAVY_TESTS.indexOf(base(f.moduleId));
    const heavy = sorted.filter((f) => rank(f) >= 0).sort((a, b) => rank(a) - rank(b));
    return [...heavy, ...sorted.filter((f) => rank(f) < 0)];
  }
}

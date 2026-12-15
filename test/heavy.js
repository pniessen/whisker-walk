// The test files left out of `npm run test:quick`: whole-cat pose sweeps that
// raycast every vertex against the fur, and whole built territories. Longest
// first, with each one's cost: the median of the ten latest green CI runs' logs
// (2026-12-10).
// THE UNIT IS NOT QUITE A SECOND: every figure here is CI seconds scaled (by
// about 0.8 today) so that gorge.test.js is the 31 that test/heavy.test.js
// pins; only the proportions matter. Rebuild both tables with one command:
// `node scripts/heavycost.mjs --ci --write` (docs/ci-timing.md). It never moves
// a file between the tables, so some rows here have since got quick (under 15)
// and stay only so test:quick keeps skipping them. Three uses, all through
// vite.config.js:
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
// relative to each other.
export const HEAVY_COST = [
  ['treehouse.contract.test.js', 90],
  ['housecamera.test.js', 81],
  ['reeflabshow.test.js', 59],
  ['errandhopplay.test.js', 50],
  ['reefridelive.test.js', 48],
  ['marketlive.test.js', 46],
  ['farmjobs.test.js', 40],
  ['crashhunt.reef.test.js', 39],
  ['builder.test.js', 37],
  ['straycats.test.js', 37],
  ['walkon.test.js', 36],
  ['jobsreef.test.js', 35],
  ['housebudget.test.js', 34],
  ['gorge.test.js', 31],
  ['snowville.contract.test.js', 31],
  ['bumps.test.js', 27],
  ['houseguards.test.js', 27],
  ['longdryguide2.test.js', 27],
  ['fairgames.test.js', 26],
  ['reefsealride.test.js', 26],
  ['foundwearfit.test.js', 25],
  ['housegame.test.js', 25],
  ['roofs.test.js', 25],
  ['gorgelife.test.js', 24],
  ['walkcast.test.js', 24],
  ['catmodel.test.js', 22],
  ['errandsniff.test.js', 22],
  ['budget.test.js', 21],
  ['longdryguide3.test.js', 21],
  ['people.reach.test.js', 21],
  ['fightcamworld.pines.test.js', 20],
  ['fightcamworld.test.js', 20],
  ['longdryceremony.test.js', 20],
  ['longdrymoor.test.js', 20],
  ['placestoryfair.walk.test.js', 20],
  ['coopm5jungle.test.js', 19],
  ['dencats-den.test.js', 19],
  ['dogs.test.js', 19],
  ['fairshow.people.test.js', 19],
  ['jobswalklife.test.js', 19],
  ['longdryriver.test.js', 19],
  ['fightcamworld.moor.test.js', 18],
  ['housestory.test.js', 18],
  ['jobsplayable.test.js', 18],
  ['catdrape.test.js', 17],
  ['catsitdown.test.js', 17],
  ['longdrydam.test.js', 17],
  ['roofsbeampad.test.js', 17],
  ['errandhop.test.js', 16],
  ['fightcamworld.river.test.js', 16],
  ['housefinds.test.js', 16],
  ['longdryapprentice.test.js', 16],
  ['longdrygathering.test.js', 16],
  ['moonidlelive.test.js', 15],
  ['greenhouse.contract.test.js', 14],
  ['house.contract.test.js', 14],
  ['lighthousekitten.test.js', 14],
  ['catland.test.js', 13],
  ['longdryguide5.test.js', 13],
  ['longdrypines.test.js', 13],
  ['moonguidelive.test.js', 13],
  ['v10limits.test.js', 13],
  ['errandspots.test.js', 12],
  ['groundsystems.test.js', 12],
  ['reeflabstory.test.js', 12],
  ['pebblestory.test.js', 11],
  ['serieswords.world.test.js', 11],
  ['walkready.test.js', 11],
  ['marketlive-hop.test.js', 10],
  ['areas.test.js', 9],
  ['scarmesh.test.js', 9],
];

// The other files that cost 4 or more (same units). They are costed so the
// shards come out even, and for nothing else: test:quick still runs them and
// they do not jump the queue.
export const MID_COST = [
  ['catcodes.test.js', 13],
  ['catnap.test.js', 13],
  ['greenhouserooms.test.js', 13],
  ['holidaywear.test.js', 13],
  ['mergeprops.test.js', 13],
  ['farm.contract.test.js', 12],
  ['minimap.test.js', 12],
  ['reeflab.test.js', 12],
  ['catrealposes.test.js', 11],
  ['coopm5places.test.js', 11],
  ['crashhunt.moon.test.js', 11],
  ['farmsim.test.js', 11],
  ['houseroom.test.js', 11],
  ['jobsnoticezones.test.js', 11],
  ['longdry.contract.test.js', 11],
  ['longdrygorge.test.js', 11],
  ['catface3.test.js', 10],
  ['clancats.test.js', 10],
  ['holidaybling.test.js', 10],
  ['housewonder.test.js', 10],
  ['moonlaunchlive.test.js', 10],
  ['moonridgeclarity.test.js', 10],
  ['platformaudit.test.js', 10],
  ['swprecache.test.js', 10],
  ['ambient.test.js', 9],
  ['catcape.test.js', 9],
  ['catjump.test.js', 9],
  ['coopm5house.test.js', 9],
  ['errandbrave.test.js', 9],
  ['errandstalk.test.js', 9],
  ['folds.test.js', 9],
  ['longdrywoods.test.js', 9],
  ['moonbound.test.js', 9],
  ['moonflowlive.test.js', 9],
  ['moonrover.test.js', 9],
  ['pines.test.js', 9],
  ['placestorymarket.walk.test.js', 9],
  ['stalktail.test.js', 9],
  ['straywater.test.js', 9],
  ['telechunk.test.js', 9],
  ['tvchunk.test.js', 9],
  ['wadingroutes.test.js', 9],
  ['yarnspots.test.js', 9],
  ['animator.test.js', 8],
  ['clancats.world.test.js', 8],
  ['coopbudget.test.js', 8],
  ['coopseats.test.js', 8],
  ['den.contract.test.js', 8],
  ['dockstory.test.js', 8],
  ['grass.test.js', 8],
  ['housecowalk.test.js', 8],
  ['moonroverlive.test.js', 8],
  ['river.contract.test.js', 8],
  ['sockstory.test.js', 8],
  ['telegates.walk.test.js', 8],
  ['traversalwiring.test.js', 8],
  ['blackbirds.test.js', 7],
  ['cart.test.js', 7],
  ['catbackitems.test.js', 7],
  ['catsitupright.items.test.js', 7],
  ['coopchunk.test.js', 7],
  ['crystal.contract.test.js', 7],
  ['fightcam.test.js', 7],
  ['flattrace.test.js', 7],
  ['ghosts.test.js', 7],
  ['holidaytreefit.test.js', 7],
  ['holidaytrees.test.js', 7],
  ['housedoor.test.js', 7],
  ['jobsjungle.test.js', 7],
  ['lighthouse.contract.test.js', 7],
  ['longdryguide.test.js', 7],
  ['magpiestory.test.js', 7],
  ['moon.contract.test.js', 7],
  ['moonjoblive.test.js', 7],
  ['pawprints.test.js', 7],
  ['people.parts.test.js', 7],
  ['placestoryfair.view.test.js', 7],
  ['skyglide.test.js', 7],
  ['bundlewords.test.js', 6],
  ['camp.test.js', 6],
  ['clouds.test.js', 6],
  ['cuestories-a.test.js', 6],
  ['docks.contract.test.js', 6],
  ['fairsim.test.js', 6],
  ['farm.test.js', 6],
  ['iosbundle.test.js', 6],
  ['jobsownjobs.test.js', 6],
  ['jungle.contract.test.js', 6],
  ['junglewing.test.js', 6],
  ['marketplay.test.js', 6],
  ['moonarrival.test.js', 6],
  ['moondeeplive.test.js', 6],
  ['moor.contract.test.js', 6],
  ['riverbarriers.test.js', 6],
  ['roofswalk.test.js', 6],
  ['spots.test.js', 6],
  ['birthdaywalk.test.js', 5],
  ['blackbirds.help.test.js', 5],
  ['catcustom.test.js', 5],
  ['cathats.test.js', 5],
  ['catpose.test.js', 5],
  ['coopm5reef.test.js', 5],
  ['errands.test.js', 5],
  ['fair.test.js', 5],
  ['fairjumps.test.js', 5],
  ['fightactions.test.js', 5],
  ['foundspots.test.js', 5],
  ['giftwearfit.test.js', 5],
  ['growpines.test.js', 5],
  ['house.test.js', 5],
  ['jobssnowville.test.js', 5],
  ['jobsstories.test.js', 5],
  ['lighthouselamp.test.js', 5],
  ['marketlife.test.js', 5],
  ['moonbaselive.test.js', 5],
  ['moonridge.test.js', 5],
  ['musicthemes.test.js', 5],
  ['passport.test.js', 5],
  ['reef.contract.test.js', 5],
  ['reefmission.test.js', 5],
  ['rolequest.leaderspots.test.js', 5],
  ['rolequest.queenspots.test.js', 5],
  ['rolequest.spots.test.js', 5],
  ['shore.test.js', 5],
  ['snowvillewing.test.js', 5],
  ['v9delete.test.js', 5],
  ['walkfreed.test.js', 5],
  ['waterlooks.test.js', 5],
  ['born.walk.test.js', 4],
  ['bvhraycast.test.js', 4],
  ['camp.contract.test.js', 4],
  ['catbackitems.flowerbasket.test.js', 4],
  ['catballoon.test.js', 4],
  ['cattail.test.js', 4],
  ['coopm5moon.test.js', 4],
  ['coopm5snowville.test.js', 4],
  ['flattrace.offwords.test.js', 4],
  ['gorgeday2.test.js', 4],
  ['greenhousecues.test.js', 4],
  ['growtrace.moor.off.test.js', 4],
  ['growtrace.moor.on.test.js', 4],
  ['holidaydecor.test.js', 4],
  ['holidaysnowstars.test.js', 4],
  ['housemoves.test.js', 4],
  ['lake.test.js', 4],
  ['lighthousefinds.test.js', 4],
  ['marketgame.test.js', 4],
  ['mochi.walk.test.js', 4],
  ['monthly.test.js', 4],
  ['moonstarlive.test.js', 4],
  ['park.contract.test.js', 4],
  ['people.gaze.test.js', 4],
  ['privateedition.test.js', 4],
  ['raftstory.test.js', 4],
  ['reefdecor.test.js', 4],
  ['reefguide.test.js', 4],
  ['rivalworld.test.js', 4],
  ['river.test.js', 4],
  ['rolequest.deputyspots.test.js', 4],
  ['rolequest.elderspots.test.js', 4],
  ['shadowlight.test.js', 4],
  ['soakfaults.test.js', 4],
  ['suitkit.test.js', 4],
  ['textures.test.js', 4],
  ['trails.test.js', 4],
  ['tunnel.test.js', 4],
  ['tunnel.walk.test.js', 4],
];

export const HEAVY_TESTS = HEAVY_COST.map(([file]) => file);

// Every other file, on average (about 1000 files, 0.65 s of tests each plus
// loading, 2026-12-10).
export const LIGHT_COST = 1;

const COST = new Map([...HEAVY_COST, ...MID_COST]);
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

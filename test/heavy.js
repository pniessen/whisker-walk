// The test files that take over about 15 s of one worker on a CI runner (the median
// of ten green CI runs' logs, 2026-12-10), longest first: whole-cat pose
// sweeps that raycast every vertex against the fur, and whole built territories.
// THE UNIT IS NOT QUITE A SECOND: every figure here is CI seconds x 0.787, which
// keeps gorge.test.js at the 82 that test/heavy.test.js pins; only the proportions
// matter. How to regenerate: docs/ci-timing.md. Three uses, all through vite.config.js:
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
  ['housecamera.test.js', 126],
  ['fairgames.test.js', 118],
  ['gorge.test.js', 82],
  ['treehouse.contract.test.js', 70],
  ['folds.test.js', 65],
  ['errandhopplay.test.js', 58],
  ['fightcamworld.moor.test.js', 58],
  ['houseguards.test.js', 56],
  ['marketlive.test.js', 55],
  ['reeflabshow.test.js', 53],
  ['fightcamworld.pines.test.js', 48],
  ['reefridelive.test.js', 47],
  ['farmjobs.test.js', 46],
  ['crashhunt.reef.test.js', 45],
  ['fightcamworld.test.js', 43],
  ['housebudget.test.js', 38],
  ['snowville.contract.test.js', 37],
  ['builder.test.js', 36],
  ['fightcamworld.river.test.js', 36],
  ['jobsreef.test.js', 36],
  ['walkon.test.js', 36],
  ['longdryguide2.test.js', 35],
  ['bumps.test.js', 32],
  ['catnap.test.js', 32],
  ['placestoryfair.walk.test.js', 32],
  ['roofs.test.js', 30],
  ['straycats.test.js', 29],
  ['budget.test.js', 27],
  ['housegame.test.js', 27],
  ['longdryceremony.test.js', 27],
  ['reefsealride.test.js', 26],
  ['people.reach.test.js', 25],
  ['catmodel.test.js', 23],
  ['fairshow.people.test.js', 23],
  ['foundwearfit.test.js', 23],
  ['longdryguide3.test.js', 23],
  ['walkcast.test.js', 23],
  ['dogs.test.js', 22],
  ['jobsplayable.test.js', 22],
  ['longdrygathering.test.js', 22],
  ['coopm5jungle.test.js', 21],
  ['longdryriver.test.js', 21],
  ['dencats-den.test.js', 20],
  ['jobswalklife.test.js', 20],
  ['lighthousekitten.test.js', 20],
  ['longdrymoor.test.js', 20],
  ['longdryapprentice.test.js', 19],
  ['roofsbeampad.test.js', 19],
  ['catdrape.test.js', 18],
  ['gorgelife.test.js', 18],
  ['moonidlelive.test.js', 18],
  ['errandspots.test.js', 17],
  ['longdrydam.test.js', 17],
  ['catcodes.test.js', 16],
  ['catland.test.js', 16],
  ['errandhop.test.js', 16],
  ['housefinds.test.js', 16],
  ['housestory.test.js', 16],
  ['housewonder.test.js', 16],
  ['longdryguide5.test.js', 16],
  ['longdrypines.test.js', 16],
  ['catsitdown.test.js', 15],
  ['greenhouse.contract.test.js', 15],
  ['house.contract.test.js', 15],
  ['serieswords.world.test.js', 15],
  ['errandsniff.test.js', 14],
  ['v10limits.test.js', 14],
  ['clancats.test.js', 13],
  ['crashhunt.moon.test.js', 13],
  ['farmsim.test.js', 13],
  ['marketlive-hop.test.js', 13],
  ['mergeprops.test.js', 13],
  ['moonguidelive.test.js', 13],
  ['reeflab.test.js', 13],
  ['wadingroutes.test.js', 13],
];

// The files below those, down to about 5 s on a CI runner (same units). They are
// costed so the shards come out even, and for nothing else: test:quick still runs
// them and they do not jump the queue.
// `node scripts/heavycost.mjs <report> 3` prints both tables in one; these are the
// rows that are not above.
export const MID_COST = [
  ['farm.contract.test.js', 12],
  ['groundsystems.test.js', 12],
  ['moonrobots.test.js', 12],
  ['pines.test.js', 12],
  ['reeflabstory.test.js', 12],
  ['areas.test.js', 11],
  ['catface3.test.js', 11],
  ['catrealposes.test.js', 11],
  ['den.contract.test.js', 11],
  ['grass.test.js', 11],
  ['greenhouserooms.test.js', 11],
  ['houseroom.test.js', 11],
  ['longdrygorge.test.js', 11],
  ['moonbound.test.js', 11],
  ['moonflowlive.test.js', 11],
  ['moonlaunchlive.test.js', 11],
  ['pebblestory.test.js', 11],
  ['placestorymarket.walk.test.js', 11],
  ['river.contract.test.js', 11],
  ['scarmesh.test.js', 11],
  ['walkready.test.js', 11],
  ['errandbrave.test.js', 10],
  ['holidaybling.test.js', 10],
  ['longdry.contract.test.js', 10],
  ['moonridgeclarity.test.js', 10],
  ['straywater.test.js', 10],
  ['swprecache.test.js', 10],
  ['telegates.walk.test.js', 10],
  ['traversalwiring.test.js', 10],
  ['cart.test.js', 9],
  ['catcape.test.js', 9],
  ['coopm5places.test.js', 9],
  ['coopseats.test.js', 9],
  ['flattrace.test.js', 9],
  ['holidaytreefit.test.js', 9],
  ['holidaywear.test.js', 9],
  ['housedoor.test.js', 9],
  ['jobsnoticezones.test.js', 9],
  ['junglewing.test.js', 9],
  ['longdrywoods.test.js', 9],
  ['magpiestory.test.js', 9],
  ['moonroverlive.test.js', 9],
  ['platformaudit.test.js', 9],
  ['telechunk.test.js', 9],
  ['tvchunk.test.js', 9],
  ['yarnspots.test.js', 9],
  ['ambient.test.js', 8],
  ['bundlewords.test.js', 8],
  ['catbackitems.test.js', 8],
  ['catjump.test.js', 8],
  ['catsitupright.items.test.js', 8],
  ['coopbudget.test.js', 8],
  ['coopm5house.test.js', 8],
  ['coopm5reef.test.js', 8],
  ['dockstory.test.js', 8],
  ['fightcam.test.js', 8],
  ['housecowalk.test.js', 8],
  ['minimap.test.js', 8],
  ['moonarrival.test.js', 8],
  ['moonjoblive.test.js', 8],
  ['moonrover.test.js', 8],
  ['pawprints.test.js', 8],
  ['people.parts.test.js', 8],
  ['riverbarriers.test.js', 8],
  ['sockstory.test.js', 8],
  ['stalktail.test.js', 8],
  ['blackbirds.test.js', 7],
  ['camp.test.js', 7],
  ['clancats.world.test.js', 7],
  ['coopchunk.test.js', 7],
  ['docks.contract.test.js', 7],
  ['errandstalk.test.js', 7],
  ['fair.test.js', 7],
  ['fairsim.test.js', 7],
  ['foundspots.test.js', 7],
  ['housemoves.test.js', 7],
  ['iosbundle.test.js', 7],
  ['jobsownjobs.test.js', 7],
  ['lighthouse.contract.test.js', 7],
  ['longdryguide.test.js', 7],
  ['marketplay.test.js', 7],
  ['moon.contract.test.js', 7],
  ['moonbaselive.test.js', 7],
  ['moor.contract.test.js', 7],
  ['animator.test.js', 6],
  ['clouds.test.js', 6],
  ['coopm5moon.test.js', 6],
  ['crystal.contract.test.js', 6],
  ['cuestories-a.test.js', 6],
  ['errands.test.js', 6],
  ['flattrace.offwords.test.js', 6],
  ['ghosts.test.js', 6],
  ['giftwearfit.test.js', 6],
  ['greenhousecues.test.js', 6],
  ['holidaytrees.test.js', 6],
  ['jobsjungle.test.js', 6],
  ['lighthouselamp.test.js', 6],
  ['marketlife.test.js', 6],
  ['mochi.walk.test.js', 6],
  ['passport.test.js', 6],
  ['placestoryfair.view.test.js', 6],
  ['rolequest.leaderspots.test.js', 6],
  ['roofswalk.test.js', 6],
  ['tunnel.test.js', 6],
  ['v9delete.test.js', 6],
  ['walkfreed.test.js', 6],
  ['waterlooks.test.js', 6],
  ['blackbirds.help.test.js', 5],
  ['bvhraycast.test.js', 5],
  ['camp.contract.test.js', 5],
  ['catcustom.test.js', 5],
  ['cathats.test.js', 5],
  ['catpose.test.js', 5],
  ['cattufts.test.js', 5],
  ['coopm5snowville.test.js', 5],
  ['den.test.js', 5],
  ['fairjumps.test.js', 5],
  ['fightactions.test.js', 5],
  ['growpines.test.js', 5],
  ['growtrace.moor.off.test.js', 5],
  ['holidaydecor.test.js', 5],
  ['house.test.js', 5],
  ['jobsstories.test.js', 5],
  ['jungle.contract.test.js', 5],
  ['lake.test.js', 5],
  ['marketgame.test.js', 5],
  ['moondeeplive.test.js', 5],
  ['musicthemes.test.js', 5],
  ['people.gaze.test.js', 5],
  ['raftstory.test.js', 5],
  ['reef.contract.test.js', 5],
  ['reefmission.test.js', 5],
  ['rolequest.deputyspots.test.js', 5],
  ['rolequest.elderspots.test.js', 5],
  ['rolequest.queenspots.test.js', 5],
  ['shore.test.js', 5],
  ['spots.test.js', 5],
  ['textures.test.js', 5],
  ['tunnel.walk.test.js', 5],
  ['birthdaywalk.test.js', 4],
  ['catbackitems.flowerbasket.test.js', 4],
  ['catbackitems.jetpack.test.js', 4],
  ['catballoon.test.js', 4],
  ['coopm5lighthouse.test.js', 4],
  ['edges.test.js', 4],
  ['farm.test.js', 4],
  ['fishjump.test.js', 4],
  ['forestfloor.test.js', 4],
  ['gatewayspots.test.js', 4],
  ['gorgeday2.test.js', 4],
  ['growtrace.moor.on.test.js', 4],
  ['guidewalk.test.js', 4],
  ['holidaysnowstars.test.js', 4],
  ['houseplan.test.js', 4],
  ['jobssnowville.test.js', 4],
  ['lighthousealive.test.js', 4],
  ['lighthousefinds.test.js', 4],
  ['monthly.test.js', 4],
  ['moonboundlive.test.js', 4],
  ['moonridge.test.js', 4],
  ['moonstarlive.test.js', 4],
  ['moornorth.test.js', 4],
  ['narrows.test.js', 4],
  ['park.contract.test.js', 4],
  ['placestory.test.js', 4],
  ['placestoryfair.contract.test.js', 4],
  ['privateedition.test.js', 4],
  ['reefseals.test.js', 4],
  ['rivalworld.test.js', 4],
  ['river.test.js', 4],
  ['rolequest.spots.test.js', 4],
  ['shadowlight.test.js', 4],
  ['snowvillewing.test.js', 4],
  ['soakfaults.test.js', 4],
  ['suitkit.test.js', 4],
  ['telemoon.test.js', 4],
  ['trailidentity.test.js', 4],
  ['trails.test.js', 4],
];

export const HEAVY_TESTS = HEAVY_COST.map(([file]) => file);

// Every other file, on average (about 1000 files, 0.55 units of tests each plus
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

// The test files that take over about 15 s of one worker on a CI runner (the median
// of eight green CI runs' logs, 2026-12-10), longest first: whole-cat pose
// sweeps that raycast every vertex against the fur, and whole built territories.
// THE UNIT IS NOT QUITE A SECOND: every figure here is CI seconds x 0.863, which
// keeps gorge.test.js at the 31 that test/heavy.test.js pins; only the proportions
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
  ['treehouse.contract.test.js', 115],
  ['housecamera.test.js', 94],
  ['reeflabshow.test.js', 69],
  ['marketlive.test.js', 63],
  ['reefridelive.test.js', 52],
  ['crashhunt.reef.test.js', 51],
  ['walkon.test.js', 51],
  ['jobsreef.test.js', 46],
  ['builder.test.js', 45],
  ['errandhopplay.test.js', 42],
  ['farmjobs.test.js', 42],
  ['houseguards.test.js', 41],
  ['housebudget.test.js', 37],
  ['straycats.test.js', 35],
  ['foundwearfit.test.js', 34],
  ['snowville.contract.test.js', 34],
  ['housegame.test.js', 33],
  ['newworld.smoke.test.js', 32],
  ['gorge.test.js', 31],
  ['longdryguide2.test.js', 31],
  ['longdryguide3.test.js', 29],
  ['reefsealride.test.js', 29],
  ['gorgelife.test.js', 28],
  ['coopm5jungle.test.js', 27],
  ['fairgames.test.js', 27],
  ['fightcamworld.pines.test.js', 27],
  ['roofs.test.js', 27],
  ['longdryriver.test.js', 26],
  ['placestoryfair.walk.test.js', 26],
  ['bumps.test.js', 25],
  ['walkcast.test.js', 25],
  ['people.reach.test.js', 24],
  ['budget.test.js', 23],
  ['catdrape.test.js', 23],
  ['jobsplayable.test.js', 23],
  ['longdryapprentice.test.js', 23],
  ['dencats-den.test.js', 22],
  ['fightcamworld.test.js', 22],
  ['housestory.test.js', 22],
  ['jobswalklife.test.js', 22],
  ['longdrydam.test.js', 22],
  ['longdrygathering.test.js', 22],
  ['longdrymoor.test.js', 22],
  ['catmodel.test.js', 21],
  ['lighthousekitten.test.js', 21],
  ['catsitdown.test.js', 20],
  ['errandhop.test.js', 20],
  ['longdryceremony.test.js', 20],
  ['moonidlelive.test.js', 20],
  ['catland.test.js', 19],
  ['dogs.test.js', 19],
  ['longdryguide5.test.js', 19],
  ['moonguidelive.test.js', 19],
  ['errandsniff.test.js', 18],
  ['fightcamworld.moor.test.js', 18],
  ['housefinds.test.js', 18],
  ['roofsbeampad.test.js', 18],
  ['areas.test.js', 17],
  ['reeflabstory.test.js', 17],
  ['walkready.test.js', 17],
  ['errandspots.test.js', 16],
  ['fairshow.people.test.js', 16],
  ['fightcamworld.river.test.js', 16],
  ['greenhouse.contract.test.js', 16],
  ['groundsystems.test.js', 16],
  ['house.contract.test.js', 16],
  ['marketlive-hop.test.js', 15],
  ['pebblestory.test.js', 15],
  ['serieswords.world.test.js', 15],
  ['v10limits.test.js', 15],
  ['longdrypines.test.js', 14],
  ['scarmesh.test.js', 14],
];

// The files below those, down to about 5 s on a CI runner (same units). They are
// costed so the shards come out even, and for nothing else: test:quick still runs
// them and they do not jump the queue.
// `node scripts/heavycost.mjs <report> 3` prints both tables in one; these are the
// rows that are not above.
export const MID_COST = [
  ['catcodes.test.js', 13],
  ['catnap.test.js', 13],
  ['crashhunt.moon.test.js', 13],
  ['greenhouserooms.test.js', 13],
  ['holidaybling.test.js', 13],
  ['holidaywear.test.js', 13],
  ['mergeprops.test.js', 13],
  ['moonrover.test.js', 13],
  ['ambient.test.js', 12],
  ['clancats.test.js', 12],
  ['coopm5house.test.js', 12],
  ['errandbrave.test.js', 12],
  ['farm.contract.test.js', 12],
  ['farmsim.test.js', 12],
  ['jobsnoticezones.test.js', 12],
  ['pines.test.js', 12],
  ['reeflab.test.js', 12],
  ['catjump.test.js', 11],
  ['catrealposes.test.js', 11],
  ['coopm5places.test.js', 11],
  ['den.contract.test.js', 11],
  ['housewonder.test.js', 11],
  ['longdry.contract.test.js', 11],
  ['longdrygorge.test.js', 11],
  ['longdrywoods.test.js', 11],
  ['minimap.test.js', 11],
  ['river.contract.test.js', 11],
  ['stalktail.test.js', 11],
  ['swprecache.test.js', 11],
  ['traversalwiring.test.js', 11],
  ['animator.test.js', 10],
  ['cart.test.js', 10],
  ['catbackitems.test.js', 10],
  ['catcape.test.js', 10],
  ['catsitupright.items.test.js', 10],
  ['coopchunk.test.js', 10],
  ['coopseats.test.js', 10],
  ['dockstory.test.js', 10],
  ['errandstalk.test.js', 10],
  ['holidaytreefit.test.js', 10],
  ['housecowalk.test.js', 10],
  ['houseroom.test.js', 10],
  ['magpiestory.test.js', 10],
  ['moonlaunchlive.test.js', 10],
  ['moonroverlive.test.js', 10],
  ['platformaudit.test.js', 10],
  ['sockstory.test.js', 10],
  ['wadingroutes.test.js', 10],
  ['catface3.test.js', 9],
  ['coopbudget.test.js', 9],
  ['flattrace.test.js', 9],
  ['grass.test.js', 9],
  ['housedoor.test.js', 9],
  ['moonarrival.test.js', 9],
  ['moonbound.test.js', 9],
  ['moonflowlive.test.js', 9],
  ['moonridgeclarity.test.js', 9],
  ['moor.contract.test.js', 9],
  ['people.parts.test.js', 9],
  ['placestorymarket.walk.test.js', 9],
  ['skyglide.test.js', 9],
  ['straywater.test.js', 9],
  ['yarnspots.test.js', 9],
  ['blackbirds.test.js', 8],
  ['folds.test.js', 8],
  ['lighthouse.contract.test.js', 8],
  ['longdryguide.test.js', 8],
  ['moon.contract.test.js', 8],
  ['reefmission.test.js', 8],
  ['roofswalk.test.js', 8],
  ['telechunk.test.js', 8],
  ['telegates.walk.test.js', 8],
  ['tvchunk.test.js', 8],
  ['bundlewords.test.js', 7],
  ['camp.contract.test.js', 7],
  ['camp.test.js', 7],
  ['clouds.test.js', 7],
  ['coopm5reef.test.js', 7],
  ['docks.contract.test.js', 7],
  ['errands.test.js', 7],
  ['fair.test.js', 7],
  ['fairsim.test.js', 7],
  ['fightactions.test.js', 7],
  ['fightcam.test.js', 7],
  ['foundspots.test.js', 7],
  ['ghosts.test.js', 7],
  ['jobsjungle.test.js', 7],
  ['jobsstories.test.js', 7],
  ['junglewing.test.js', 7],
  ['lighthouselamp.test.js', 7],
  ['marketlife.test.js', 7],
  ['moonjoblive.test.js', 7],
  ['passport.test.js', 7],
  ['pawprints.test.js', 7],
  ['placestoryfair.view.test.js', 7],
  ['shore.test.js', 7],
  ['spots.test.js', 7],
  ['waterlooks.test.js', 7],
  ['blackbirds.help.test.js', 6],
  ['catcustom.test.js', 6],
  ['catpose.test.js', 6],
  ['clancats.world.test.js', 6],
  ['coopm5snowville.test.js', 6],
  ['crystal.contract.test.js', 6],
  ['cuestories-a.test.js', 6],
  ['fairjumps.test.js', 6],
  ['farm.test.js', 6],
  ['flattrace.offwords.test.js', 6],
  ['greenhousecues.test.js', 6],
  ['iosbundle.test.js', 6],
  ['jobsownjobs.test.js', 6],
  ['jungle.contract.test.js', 6],
  ['marketplay.test.js', 6],
  ['moonbaselive.test.js', 6],
  ['moondeeplive.test.js', 6],
  ['park.contract.test.js', 6],
  ['riverbarriers.test.js', 6],
  ['rolequest.deputyspots.test.js', 6],
  ['rolequest.leaderspots.test.js', 6],
  ['rolequest.spots.test.js', 6],
  ['tunnel.test.js', 6],
  ['walkfreed.test.js', 6],
  ['birthdaywalk.test.js', 5],
  ['bvhraycast.test.js', 5],
  ['catbackitems.flowerbasket.test.js', 5],
  ['catballoon.test.js', 5],
  ['cathats.test.js', 5],
  ['coopm5moon.test.js', 5],
  ['den.test.js', 5],
  ['edges.test.js', 5],
  ['giftwearfit.test.js', 5],
  ['growpines.test.js', 5],
  ['growtrace.moor.off.test.js', 5],
  ['growtrace.moor.on.test.js', 5],
  ['holidaytrees.test.js', 5],
  ['house.test.js', 5],
  ['jobssnowville.test.js', 5],
  ['mochi.walk.test.js', 5],
  ['moonstarlive.test.js', 5],
  ['musicthemes.test.js', 5],
  ['privateedition.test.js', 5],
  ['raftstory.test.js', 5],
  ['reefguide.test.js', 5],
  ['reefseals.test.js', 5],
  ['rivalworld.test.js', 5],
  ['river.test.js', 5],
  ['rolequest.elderspots.test.js', 5],
  ['rolequest.queenspots.test.js', 5],
  ['textures.test.js', 5],
  ['v9delete.test.js', 5],
  ['cattail.test.js', 4],
  ['cattufts.test.js', 4],
  ['fishjump.test.js', 4],
  ['forestfloor.test.js', 4],
  ['gatewayspots.test.js', 4],
  ['gorgeday2.test.js', 4],
  ['holidaydecor.test.js', 4],
  ['holidaysnowstars.test.js', 4],
  ['housemoves.test.js', 4],
  ['jobshousequiet.test.js', 4],
  ['lake.test.js', 4],
  ['lighthousealive.test.js', 4],
  ['lighthousefinds.test.js', 4],
  ['marketgame.test.js', 4],
  ['monthly.test.js', 4],
  ['moonboundlive.test.js', 4],
  ['moonridge.test.js', 4],
  ['moonstation.test.js', 4],
  ['narrows.test.js', 4],
  ['people.gaze.test.js', 4],
  ['placestory.test.js', 4],
  ['reef.contract.test.js', 4],
  ['reefdecor.test.js', 4],
  ['reeffinds.test.js', 4],
  ['shadowlight.test.js', 4],
  ['snowvilleworld.test.js', 4],
  ['soakfaults.test.js', 4],
  ['telemoon.test.js', 4],
  ['trailidentity.test.js', 4],
  ['trails.test.js', 4],
  ['tunnel.walk.test.js', 4],
];

export const HEAVY_TESTS = HEAVY_COST.map(([file]) => file);

// Every other file, on average (about 1000 files, 0.58 units of tests each plus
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

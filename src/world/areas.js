// The one registry of every walkable area the game can build, as "packs".
//
// An area is real once all of these are done:
//   1. its builder module, src/world/<id>.js, exporting build(scene, opts)
//      (and GRASS_HOOKS if it tints or bares the grass: the grass reads the
//      area's own hooks, it imports no area). Nothing outside the module and
//      this file imports it; facts the rest of the game needs go in a leaf
//      module;
//   2. a line in AREA_LOADERS below (a literal import(), so the bundler makes
//      the chunk) and a line in AREA_ENTRY_MODULES (the files that chunk
//      is made of, which the size budget reads);
//   3. the CATALOG.areas entry + state.walks key in progression.js, which
//      give it a home-base card, a price and an unlock gate.
// An area missing from AREA_LOADERS is a fully built world nothing can call.
// Each area is its own download: `npm run build` prints its size (ceiling
// AREA_GZIP_CEILING_KB in scripts/buildjson.mjs), and test/areas.test.js and
// test/lazybuild.test.js fail if step 1 or 2 was missed.
//
// `roofs` has its own row in CATALOG.areas (Rooftops step 4), so the place
// lists show it, and so has `market` (Market step 4, Clan Edition only), and
// so has `house` (the Old House, its step 4, Clan Edition only), and `lighthouse` (Lighthouse Point, its milestone 4, both editions).
// `den` is not in the catalog; it is built from home.
//
// An AreaPack is { id, world, life }: world is the builder module, life the
// area's live-animal factories ({} when it has none). This file imports
// nothing statically and touches no browser global, so a build script can
// read AREA_ENTRY_MODULES in plain Node.

// The five places with people carry the figure (src/people/) in their own
// download, never in start-up.
const withPeople = (id, world) => Promise.all([world, import('../people/index.js'), walkExtras()])
  .then(([w, p, walk]) => ({ id, world: w, life: { walk, createPeopleKit: p.createPeopleKit, lodNearFor: p.lodNearFor } }));

// The weather, the friends' ghosts, the yard dog, the kitten and the race (game/walkextras.js, and the other
// walk*.js parts listed below) are chunks beside the place's, never in start-up. Every pack carries it as life.walk.
const walkExtras = () => Promise.all([import('../game/walkextras.js'), import('../game/walkscene.js'), import('../game/walklive.js'), import('../game/walkcombat.js'), import('../game/walkscenery.js'), import('../game/walksocial.js'), import('../game/walkrival.js'), import('../game/walkcore.js')]).then((parts) => Object.assign({}, ...parts));
const own = (id, world) => walkExtras().then((walk) => ({ id, world, life: { walk } }));

const loaders = {
  neighborhood: () => withPeople('neighborhood', import('./neighborhood.js')),
  // Night Market (?nightmarket=1 only: no catalog row, no gate; src/world/nightmarketstages.js).
  nightmarket: () => Promise.all([import('./nightmarket.js'), import('./nightmarketstages.js').then((s) => s.loadNightmarketStages())]).then(([w]) => own('nightmarket', w)),
  park: () => withPeople('park', import('./park.js')),
  seaside: () => withPeople('seaside', import('./seaside.js')),
  den: () => import('./den.js').then((w) => own('den', w)),
  // Floating Market (?floatingmarket=1 only: no catalog row, no gate; src/world/floatingmarketstages.js).
  floatingmarket: () => Promise.all([import('./floatingmarket.js'), import('./floatingmarketstages.js').then((s) => s.loadFloatingmarketStages())]).then(([w]) => own('floatingmarket', w)),
  // The Secret Garden: behind the den's hidden cat flap (src/world/denflap.js). No catalog row, no map entry, no gate: only the flap reaches it.
  garden: () => import('./garden.js').then((w) => own('garden', w)),
  // The den's Upstairs (?upstairs=1 only): the landing, behind the den's painted north door, and the Playroom behind the landing's first door. No catalog row, no map entry.
  upstairs: () => import('./upstairs.js').then((w) => own('upstairs', w)),
  playroom: () => import('./playroom.js').then((w) => own('playroom', w)),
  // Skyreach (its catalog row and map circle follow the switch, ?skyreach=0 turns it off: src/skyreachflag.js).
  skyreach: () => import('./skyreach.js').then((w) => own('skyreach', w)),
  docks: () => withPeople('docks', import('./docks.js')),
  woods: () => import('./woods.js').then((w) => own('woods', w)),
  river: () => import('./river.js').then((w) => own('river', w)),
  moor: () => import('./moor.js').then((w) => own('moor', w)),
  // The Pines carry her birthday Gathering on the island (birthdaygathering.js).
  pines: () => Promise.all([import('./pines.js'), import('./birthdaygathering.js'), walkExtras()])
    .then(([world, g, walk]) => ({ id: 'pines', world, life: { walk, planGathering: g.planGathering, gatheringCast: g.gatheringCast, createBirthdayGathering: g.createBirthdayGathering } })),
  gorge: () => import('./gorge.js').then((w) => own('gorge', w)),
  farm: () => Promise.all([import('./farm.js'), import('../farmanimals.js'), walkExtras()])
    .then(([world, a, walk]) => ({ id: 'farm', world, life: { walk, createFarmAnimals: a.createFarmAnimals } })),
  fair: () => Promise.all([import('./fair.js'), import('./fairstages.js').then((s) => s.loadFairStages()), import('../people/index.js'), walkExtras()])
    .then(([world, st, p, walk]) => ({ id: 'fair', world, life: { walk, createFairLive: st.live.createFairLive, createFairShow: st.show.createFairShow, createPeopleKit: p.createPeopleKit, lodNearFor: p.lodNearFor } })), // the landing plus the life's two stages (fairstages.js), in parallel
  roofs: () => import('./roofs.js').then((w) => own('roofs', w)),
  market: () => Promise.all([import('./market.js'), import('./marketstages.js').then((s) => s.loadMarketStages()), import('../people/index.js'), walkExtras()])
    .then(([world, st, p, walk]) => ({ id: 'market', world, life: { walk, createMarketLive: st.live.createMarketLive, createPeopleKit: p.createPeopleKit, lodNearFor: p.lodNearFor } })), // the landing plus the life's stages (marketstages.js), in parallel
  house: () => Promise.all([import('./house.js'), import('./housestages.js').then((s) => s.loadHouseStages())]).then(([w]) => own('house', w)), // the landing plus the wing's one stage (housestagewing.js), in parallel
  // Lighthouse Point (a catalog row and the Seaside's gate since its milestone 4; ?lighthouse=1 stays a developer shortcut).
  lighthouse: () => Promise.all([import('./lighthouse.js'), import('./lighthousestages.js').then((s) => s.loadLighthouseStages())]).then(([w]) => own('lighthouse', w)), // the landing plus the life's one stage (lighthousestagestory.js), in parallel
  // The Greenhouse (a catalog row, behind the gates switch, and the Park's archway since its milestone G4; ?greenhouse=1 stays a developer shortcut).
  greenhouse: () => import('./greenhouse.js').then((w) => own('greenhouse', w)),
  // The Moon (?moon=1 only: no catalog row, no gate; its milestone 0 is the seams and a bare plain).
  // Stage A (the landing) is all the walk waits for: the three later stages are fetched in the background right after it is built (moon.js, moonstages.js), nearest-needed first.
  moon: () => import('./moon.js').then((w) => own('moon', w)),
  // The Reef (a catalog row, behind the gates switch, and the Seaside's rock cleft since its milestone R6; ?reef=1 stays a developer shortcut).
  reef: () => Promise.all([import('./reef.js'), import('./reefstages.js').then((s) => s.loadReefStages())]).then(([w]) => own('reef', w)),
  // Canal Lock (?canallock=1 only: no catalog row, no gate; src/world/canallockstages.js).
  canallock: () => Promise.all([import('./canallock.js'), import('./canallockstages.js').then((s) => s.loadCanallockStages())]).then(([w]) => own('canallock', w)),
  // Rock Canyon (?canyon=1 only: no catalog row, no gate; src/world/canyonstages.js).
  canyon: () => Promise.all([import('./canyon.js'), import('./canyonstages.js').then((s) => s.loadCanyonStages())]).then(([w]) => own('canyon', w)),
  // Castle Hill (?castlehill=1 only: no catalog row, no gate; src/world/castlehillstages.js).
  castlehill: () => Promise.all([import('./castlehill.js'), import('./castlehillstages.js').then((s) => s.loadCastlehillStages())]).then(([w]) => own('castlehill', w)),
  // Clockbend (?clockbend=1 only: no catalog row, no gate; src/world/clockbendstages.js).
  clockbend: () => Promise.all([import('./clockbend.js'), import('./clockbendstages.js').then((s) => s.loadClockbendStages())]).then(([w]) => own('clockbend', w)),
  // The Crystal Cave (?crystal=1 and a catalog row behind the gates switch; milestone C0 is the seams and a stub floor).
  crystal: () => Promise.all([import('./crystal.js'), import('./crystalstages.js').then((s) => s.loadCrystalStages())]).then(([w]) => own('crystal', w)),
  // The Treehouse village (a catalog row, an ordinary place after the Farm; milestone T1 is the tree world and two empty stage slots).
  treehouse: () => Promise.all([import('./treehouse.js'), import('./treehousestages.js').then((s) => s.loadTreehouseStages())]).then(([w]) => own('treehouse', w)),
  // Snowville (?snowville=1 and a catalog row behind the gates switch; milestone V1 is the snow world: the village square, the spawn court and its return arch).
  // The Jungle lodge (?jungle=1 and a catalog row behind the gates switch; milestone J1 is the jungle world: the lodge, the ring, the river and the rain).
  jungle: () => Promise.all([import('./jungle.js'), import('./junglestages.js').then((s) => s.loadJungleStages())]).then(([w]) => own('jungle', w)),
  snowville: () => Promise.all([import('./snowville.js'), import('./snowvillestages.js').then((s) => s.loadSnowvilleStages())]).then(([w]) => own('snowville', w)),
  // Harvest Hollow (?hollow=1 only: no catalog row, no gate, no walks key; slice 1 is the walkable place; src/world/hollowstages.js).
  hollow: () => Promise.all([import('./hollow.js'), import('./hollowstages.js').then((s) => s.loadHollowStages())]).then(([w]) => own('hollow', w)),
  // Lake and Fen at Dusk (on for everyone; ?lakefen=0 turns it off; src/world/lakefenstages.js).
  lakefen: () => Promise.all([import('./lakefen.js'), import('./lakefenstages.js').then((s) => s.loadLakefenStages())]).then(([w]) => own('lakefen', w)),
  // Sunset Savanna (?savanna=1 only: no catalog row, no gate, no walks key; slice 1 is layout + trail; src/world/savannastages.js).
  savanna: () => Promise.all([import('./savanna.js'), import('./savannastages.js').then((s) => s.loadSavannaStages())]).then(([w]) => own('savanna', w)),
  // Arches (?arches=1 only: no catalog row, no gate; src/world/archesstages.js).
  arches: () => Promise.all([import('./arches.js'), import('./archesstages.js').then((s) => s.loadArchesStages())]).then(([w]) => own('arches', w)),
  // Aurora Ice Bay (?aurora=1 only: no catalog row, no gate, no walks key; src/world/aurorastages.js).
  aurora: () => Promise.all([import('./aurora.js'), import('./aurorastages.js').then((s) => s.loadAuroraStages())]).then(([w]) => own('aurora', w)),
  // Venice (its catalog row, gate and map circle follow the switch, ?venice=0 turns it off: src/venflag.js; src/world/venicestages.js).
  venice: () => Promise.all([import('./venice.js'), import('./venicestages.js').then((s) => s.loadVeniceStages())]).then(([w]) => own('venice', w)),
  // Bonebrook Valley (?bonebrook=1 only: no catalog row, no gate, no walks key; src/world/bonebrookstages.js).
  bonebrook: () => Promise.all([import('./bonebrook.js'), import('./bonebrookstages.js').then((s) => s.loadBonebrookStages())]).then(([w]) => own('bonebrook', w)),
  // Dune Oasis (its catalog row, map circle follow the switch, ?dunes=0 turns it off: src/dunesflag.js; src/world/dunesstages.js).
  dunes: () => Promise.all([import('./dunes.js'), import('./dunesstages.js').then((s) => s.loadDunesStages())]).then(([w]) => own('dunes', w)),
  // Granite Valley (its catalog row and signpost follow the switch, ?granite=0 turns it off: src/graniteflag.js; src/world/granitestages.js).
  granite: () => Promise.all([import('./granite.js'), import('./granitestages.js').then((s) => s.loadGraniteStages())]).then(([w]) => own('granite', w)),
  // The Great Wall (on for everyone, ?greatwall=0 turns it off; no catalog row, no gate; src/world/greatwallstages.js).
  greatwall: () => Promise.all([import('./greatwall.js'), import('./greatwallstages.js').then((s) => s.loadGreatwallStages())]).then(([w]) => own('greatwall', w)),
  // Andean Terraces (its catalog row, map circle and story follow the switch, ?terraces=0 turns it off: src/terracesflag.js; src/world/terracesstages.js).
  terraces: () => Promise.all([import('./terraces.js'), import('./terracesstages.js').then((s) => s.loadTerracesStages())]).then(([w]) => own('terraces', w)),
  // Fjord Harbour (?fjord=1 only: no catalog row, no gate; src/world/fjordstages.js).
  fjord: () => Promise.all([import('./fjord.js'), import('./fjordstages.js').then((s) => s.loadFjordStages())]).then(([w]) => own('fjord', w)),
  // Sunreed (?sunreed=1 only: no catalog row, no gate; src/world/sunreedstages.js).
  sunreed: () => Promise.all([import('./sunreed.js'), import('./sunreedstages.js').then((s) => s.loadSunreedStages())]).then(([w]) => own('sunreed', w)),
  // Gull Crater Isle (?windisle=1 only: no catalog row, no gate; src/world/windislestages.js).
  windisle: () => Promise.all([import('./windisle.js'), import('./windislestages.js').then((s) => s.loadWindisleStages())]).then(([w]) => own('windisle', w)),
  // Alpine Village (?alpine=1 only: no catalog row, no gate; src/world/alpinestages.js).
  alpine: () => Promise.all([import('./alpine.js'), import('./alpinestages.js').then((s) => s.loadAlpineStages())]).then(([w]) => own('alpine', w)),
  // Tulip Polder (?polder=1 only: no catalog row, no gate; src/world/polderstages.js).
  polder: () => Promise.all([import('./polder.js'), import('./polderstages.js').then((s) => s.loadPolderStages())]).then(([w]) => own('polder', w)),
  // Geyser Basin (?kettle=1 only: no catalog row, no gate; src/world/kettlestages.js).
  kettle: () => Promise.all([import('./kettle.js'), import('./kettlestages.js').then((s) => s.loadKettleStages())]).then(([w]) => own('kettle', w)),
  // Cenote Pueblo (?cenote=1 only: no catalog row, no gate; src/world/cenotestages.js).
  cenote: () => Promise.all([import('./cenote.js'), import('./cenotestages.js').then((s) => s.loadCenoteStages())]).then(([w]) => own('cenote', w)),
  // Cappadocia Valley (?chimneyvale=1 only: no catalog row, no gate; src/world/chimneyvalestages.js).
  chimneyvale: () => Promise.all([import('./chimneyvale.js'), import('./chimneyvalestages.js').then((s) => s.loadChimneyvaleStages())]).then(([w]) => own('chimneyvale', w)),
  // Bamboo Mist (?bamboo=1 only: no catalog row, no gate; src/world/bamboostages.js).
  bamboo: () => Promise.all([import('./bamboo.js'), import('./bamboostages.js').then((s) => s.loadBambooStages())]).then(([w]) => own('bamboo', w)),
  // Lavender Valley (?lavender=1 only: no catalog row, no gate; src/world/lavenderstages.js).
  lavender: () => Promise.all([import('./lavender.js'), import('./lavenderstages.js').then((s) => s.loadLavenderStages())]).then(([w]) => own('lavender', w)),
  // Greece (?silverleaf=1 only: no catalog row, no gate; src/world/silverleafstages.js).
  silverleaf: () => Promise.all([import('./silverleaf.js'), import('./silverleafstages.js').then((s) => s.loadSilverleafStages())]).then(([w]) => own('silverleaf', w)),
  // Australia (?wattle=1 only: no catalog row, no gate; src/world/wattlestages.js).
  wattle: () => Promise.all([import('./wattle.js'), import('./wattlestages.js').then((s) => s.loadWattleStages())]).then(([w]) => own('wattle', w)),
  // Istanbul Cats (?kettlequay=1 only: no catalog row, no gate; src/world/kettlequaystages.js).
  kettlequay: () => Promise.all([import('./kettlequay.js'), import('./kettlequaystages.js').then((s) => s.loadKettlequayStages())]).then(([w]) => own('kettlequay', w)),
  // Marrakech Souk (?souk=1 only: no catalog row, no gate; src/world/soukstages.js).
  souk: () => Promise.all([import('./souk.js'), import('./soukstages.js').then((s) => s.loadSoukStages())]).then(([w]) => own('souk', w)),
};

// The private family edition (vite --mode family) registers its one place here; in every other build
// the flag is a literal false, the branch is dropped and no family file is bundled. In plain Node
// (build scripts) the flag does not exist, so it reads as false.
if (typeof __PRIVATE_FAMILY__ !== 'undefined' && __PRIVATE_FAMILY__) {
  loaders.family = () => Promise.all([import('../family/index.js'), import('./housestages.js').then((s) => s.loadHouseStages())]).then(([w]) => own('family', w));
}

export const AREA_LOADERS = Object.freeze(loaders);

const entryModules = {
  neighborhood: Object.freeze(['src/world/neighborhood.js', 'src/people/index.js']),
  nightmarket: Object.freeze(['src/world/nightmarket.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  park: Object.freeze(['src/world/park.js', 'src/people/index.js']),
  seaside: Object.freeze(['src/world/seaside.js', 'src/people/index.js']),
  den: Object.freeze(['src/world/den.js']),
  floatingmarket: Object.freeze(['src/world/floatingmarket.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  garden: Object.freeze(['src/world/garden.js']),
  upstairs: Object.freeze(['src/world/upstairs.js']),
  playroom: Object.freeze(['src/world/playroom.js']),
  skyreach: Object.freeze(['src/world/skyreach.js']),
  docks: Object.freeze(['src/world/docks.js', 'src/people/index.js']),
  woods: Object.freeze(['src/world/woods.js']),
  river: Object.freeze(['src/world/river.js']),
  moor: Object.freeze(['src/world/moor.js']),
  pines: Object.freeze(['src/world/pines.js', 'src/world/birthdaygathering.js']),
  gorge: Object.freeze(['src/world/gorge.js']),
  farm: Object.freeze(['src/world/farm.js', 'src/farmanimals.js']),
  fair: Object.freeze(['src/world/fair.js', 'src/people/index.js']), // stage A; the two stages (src/fairlive.js, src/fairshow.js) are in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  roofs: Object.freeze(['src/world/roofs.js']),
  market: Object.freeze(['src/world/market.js', 'src/people/index.js']), // stage A; the stages (src/marketlive.js, src/world/marketstagelife.js) are in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  house: Object.freeze(['src/world/house.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  lighthouse: Object.freeze(['src/world/lighthouse.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  greenhouse: Object.freeze(['src/world/greenhouse.js']),
  moon: Object.freeze(['src/world/moon.js']), // stage A, the only one the loader waits for; the three later stages and the late arrivals' code are MOON_STAGE_ENTRY_MODULES (scripts/buildjson.mjs), fetched in the background after it
  reef: Object.freeze(['src/world/reef.js']), // stage A; the three stages are REEF_STAGE_ENTRY_MODULES (scripts/buildjson.mjs), loaded with it by the loader above
  treehouse: Object.freeze(['src/world/treehouse.js']), // stage A; the two stages are TREEHOUSE_STAGE_ENTRY_MODULES (scripts/buildjson.mjs), loaded with it by the loader above
  canallock: Object.freeze(['src/world/canallock.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  canyon: Object.freeze(['src/world/canyon.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  castlehill: Object.freeze(['src/world/castlehill.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  clockbend: Object.freeze(['src/world/clockbend.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  crystal: Object.freeze(['src/world/crystal.js']), // stage A; the two stages are CRYSTAL_STAGE_ENTRY_MODULES (scripts/buildjson.mjs), loaded with it by the loader above
  jungle: Object.freeze(['src/world/jungle.js']), // stage A; the two stages are JUNGLE_STAGE_ENTRY_MODULES (scripts/buildjson.mjs), loaded with it by the loader above
  snowville: Object.freeze(['src/world/snowville.js']), // stage A; the two stages are SNOWVILLE_STAGE_ENTRY_MODULES (scripts/buildjson.mjs), loaded with it by the loader above
  hollow: Object.freeze(['src/world/hollow.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  lakefen: Object.freeze(['src/world/lakefen.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  savanna: Object.freeze(['src/world/savanna.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  arches: Object.freeze(['src/world/arches.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  aurora: Object.freeze(['src/world/aurora.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  venice: Object.freeze(['src/world/venice.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  bonebrook: Object.freeze(['src/world/bonebrook.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  dunes: Object.freeze(['src/world/dunes.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  granite: Object.freeze(['src/world/granite.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  greatwall: Object.freeze(['src/world/greatwall.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  terraces: Object.freeze(['src/world/terraces.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  windisle: Object.freeze(['src/world/windisle.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  sunreed: Object.freeze(['src/world/sunreed.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  alpine: Object.freeze(['src/world/alpine.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  fjord: Object.freeze(['src/world/fjord.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  polder: Object.freeze(['src/world/polder.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  chimneyvale: Object.freeze(['src/world/chimneyvale.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  cenote: Object.freeze(['src/world/cenote.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  kettle: Object.freeze(['src/world/kettle.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  bamboo: Object.freeze(['src/world/bamboo.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  silverleaf: Object.freeze(['src/world/silverleaf.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  lavender: Object.freeze(['src/world/lavender.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  wattle: Object.freeze(['src/world/wattle.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  kettlequay: Object.freeze(['src/world/kettlequay.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
  souk: Object.freeze(['src/world/souk.js']), // stage A; the one stage is in STAGED_AREAS (scripts/buildjson.mjs), loaded with it by the loader above
};
if (typeof __PRIVATE_FAMILY__ !== 'undefined' && __PRIVATE_FAMILY__) {
  entryModules.family = Object.freeze(['src/family/index.js']);
}
export const AREA_ENTRY_MODULES = Object.freeze(entryModules);

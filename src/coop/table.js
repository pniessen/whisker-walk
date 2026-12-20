// Which places couch play is ready in. A place is "not ready" until its row
// flips here with its own tests (the plan's M3 to M5); test/coopseam.test.js
// fails if a place in CATALOG.areas has no row, so a new place is not forgotten.
/** @type {Record<string, boolean>} */ export const COOP_READY = {
  neighborhood: true, // milestone 1: two pads, two cats, one shared camera (src/coop/index.js)
  woods: true, river: true, moor: true, pines: true, docks: true, den: true, // milestone 3: the open places (test/coopm3.test.js, test/coopbudget.test.js)
  farm: true, // M5(b): test/coopm5farm.test.js
  nightmarket: false, // a dev-switch world (?nightmarket=1, src/devworlds.js): a solo place
  park: true, seaside: true, // M5(d): test/coopm5park.test.js, test/coopm5seaside.test.js
  fair: true, // M5(e): test/coopm5fair.test.js
  roofs: true, // M5(f): test/coopm5roofs.test.js
  gorge: true, // M5(c): test/coopm5gorge.test.js
  market: true, // M5(b): test/coopm5market.test.js
  house: true, // M5(d): test/coopm5house.test.js
  lighthouse: true, // M5(d): test/coopm5lighthouse.test.js
  greenhouse: true, moon: true, reef: true, crystal: true,
  snowville: true, treehouse: true, jungle: true,
  floatingmarket: false, // a dev-switch world (?floatingmarket=1, src/devworlds.js): a solo place
  garden: false, // the Secret Garden (behind the den's flap) is a solo place for now
  skyreach: false, // the glide prototype (?skyreach=1): solo only
  upstairs: false, playroom: false, // the den's Upstairs (?upstairs=1): solo places, like the garden
  hollow: false, // a dev-switch world (?hollow=1, src/devworlds.js): a solo place
  lakefen: false, // Lake and Fen at Dusk: a solo world (on for everyone; ?lakefen=0 turns it off; src/lakefenflag.js)
  savanna: false, // a dev-switch world (?savanna=1, src/devworlds.js): a solo place
  arches: false, // a dev-switch world (?arches=1, src/devworlds.js): a solo place
  aurora: false, // a dev-switch world (?aurora=1, src/devworlds.js): a solo place
  venice: true, // a dev-switch world (?venice=1, src/devworlds.js): couch play for the gondola ride (test/coopm5venice.test.js)
  bonebrook: false, // a dev-switch world (?bonebrook=1, src/devworlds.js): a solo place
  canallock: false, // a dev-switch world (?canallock=1, src/devworlds.js): a solo place
  canyon: false, // a dev-switch world (?canyon=1, src/devworlds.js): a solo place
  castlehill: false, // a dev-switch world (?castlehill=1, src/devworlds.js): a solo place
  clockbend: false, // a dev-switch world (?clockbend=1, src/devworlds.js): a solo place
  dunes: false, // a dev-switch world (?dunes=1, src/devworlds.js): a solo place
  granite: false, // on the map (--promote), a solo place until it has its own couch tests
  greatwall: false, // on for everyone since 2026-12-19 (src/greatwallflag.js; ?greatwall=0 turns it off): a solo place
  terraces: false, // Andean Terraces (src/terracesflag.js): a solo place
  windisle: false, // a dev-switch world (?windisle=1, src/devworlds.js): a solo place
  sunreed: false, // a dev-switch world (?sunreed=1, src/devworlds.js): a solo place
  alpine: false, // a dev-switch world (?alpine=1, src/devworlds.js): a solo place
  fjord: false, // a dev-switch world (?fjord=1, src/devworlds.js): a solo place
  polder: false, // a dev-switch world (?polder=1, src/devworlds.js): a solo place
  chimneyvale: false, // a dev-switch world (?chimneyvale=1, src/devworlds.js): a solo place
  cenote: false, // a dev-switch world (?cenote=1, src/devworlds.js): a solo place
  kettle: false, // a dev-switch world (?kettle=1, src/devworlds.js): a solo place
  bamboo: false, // a dev-switch world (?bamboo=1, src/devworlds.js): a solo place
  silverleaf: false, // a dev-switch world (?silverleaf=1, src/devworlds.js): a solo place
  lavender: false, // a dev-switch world (?lavender=1, src/devworlds.js): a solo place
  wattle: false, // a dev-switch world (?wattle=1, src/devworlds.js): a solo place
  kettlequay: false, // a dev-switch world (?kettlequay=1, src/devworlds.js): a solo place
  souk: false, // a dev-switch world (?souk=1, src/devworlds.js): a solo place
};

export const coopReady = (/** @type {string} */ areaId) => COOP_READY[areaId] === true;

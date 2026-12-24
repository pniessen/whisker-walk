// The words of the "next job or story step" line (src/nextjob/pointer.js). A lazy file. The line is "<place>: <what>": the
// place's name comes from the word set in use (edition.js placeName), a job's name from jobs/jobwords.js (job.name.*). No clan
// or series word here, so these read the same in both sets.

/** One short hook per place story, by place. `longdry` is any clan territory where a part of the Long Dry waits. */
export const STORY_HOOKS = Object.freeze({
  neighborhood: 'socks keep vanishing',
  fair: 'a ginger cat wants a show',
  house: 'drawings from strange corners',
  lighthouse: 'a kitten is out on Gull Rock',
  docks: 'where does the supper go?',
  roofs: 'a magpie took the pigeons’ bell',
  market: 'a boy is waiting for his boat',
  park: 'two blackbirds are nesting',
  seaside: 'something glints past the pier', // (the Driftwood Raft)
  greenhouse: 'a hedgehog waits by a flower bud', // (the Moonflower)
  farm: 'Gaffer’s hens are out', // (Gaffer’s Round-up)
  raftPlanks: 'your raft needs planks',
  longdry: 'your story waits here',
  mochi: 'Mochi wants to explore',
  reef: 'Marlo needs a new shell',
  treehouse: 'letters to deliver',
  jungle: 'Mossy is planning a supper',
  moon: 'Pip needs your help',
  crystal: 'Lumi needs a little light',
  snowville: 'lanterns to light',
  venice: 'three lamps by the quay are dark',
  lakefen: 'a tiny firefly sits by a paper lantern that will not light',
  savanna: 'a little lion cub is hiding in the tall grass',
  sunreed: 'a grain sack has a hole and the grain leads away', // The Grain Watch
  dunes: "a traveller’s water jar has cracked", // Sahar and the Cracked Jar
  granite: 'a bear tugs a squeaking locker',
  tumbleford: 'the windmill out past the town has stopped', // (on for everyone; ?tumbleford=0 turns it off; The Jammed Windmill)
  redrockdesert: 'a young roadrunner dashes across the red flat', // (on for everyone; ?redrockdesert=0 turns it off; The First Water)
  scottishhighlands: 'a lamb is calling far across the water', // (the Lost Lamb; on for everyone, ?scottishhighlands=0 turns it off)
  clockbend: 'the clock on the tower has stopped', // (The Quiet Clock; a dev-switch world: no catalog row, so nothing points here yet)
  castlehill: 'the bell on the tall tower is silent', // (The Supper Bell; a dev-switch world: no catalog row, so nothing points here yet)
  terraces: 'a baby llama is lost in the mist above the stairs', // (Quilla and the hiding cloud; src/terracesflag.js)
  canyon: 'the lamp on a canyon wall has gone out', // (on for everyone, ?canyon=0 turns it off; The Canyon Lamp)
  alpine: 'a bell rings far up the meadow', // (The Bells of the Village; on for everyone, ?alpine=0 turns it off)
  polder: 'a mill cat waits beside a mill that has stood still all winter', // (on for everyone, ?polder=0 turns it off; The Storks Come Home)
  bamboo: 'three posts hold empty hooks in a quiet bamboo grove', // (behind ?bamboo=1; The Quiet Chimes)
  tinytown: 'a little wind-up engine has run down on a toy train table', // (on for everyone; ?tinytown=0 turns it off; Clack’s Grand Opening)
  canallock: 'a boat is stuck below a lock', // (only with ?canallock=1; The Boat That Must Reach the Top)
  nightmarket: 'a stall cat has lost the bell from her collar', // (on for everyone; ?nightmarket=0 turns it off; Kumquat’s Bell)
  wattle: 'a young kangaroo on the creek bank has her ears up', // (on for everyone; ?wattle=0 turns it off; The Creek Runs)
  fjord: 'an otter points at empty fish racks by a boathouse', // (on for everyone; ?fjord=0 turns it off; The Drying Day)
  hillpath: 'a tea-house cat points up a long hill at a young fox', // (a dev-switch world: nothing points here yet; The Tea Tray, ?hillpath=1)
  kettle: 'a ranger waves from a hut by a boardwalk of puffing vents', // (on for everyone; ?kettle=0 turns it off; Three Hellos)
  silverleaf: 'a harbour cat points up the hill at a garden maze', // (a dev-switch world: nothing points here yet; The Jar in the Thread Garden, ?silverleaf=1)
  templegarden: 'a small turtle in the moss garden looks at the far pond', // (on for everyone; ?templegarden=0 turns it off; Moss Sees the Koi)
  lavender: 'a picker waves from the rows and the bees have wandered off', // The Slow Afternoon
  windisle: 'an old grey cat points up the windy hill, looking for four floats', // (on for everyone; ?windisle=0 turns it off; Four Floats)
  cenote: 'a village cat sits by a bell with no rope', // (on for everyone; ?cenote=0 turns it off; The Bell Has No Rope)
  chimneyvale: 'a balloon keeper has one basket still waiting, with its red lines lying loose', // (on for everyone; ?chimneyvale=0 turns it off; The Balloon Morning)
  mangroveboardwalk: 'a lantern cat points at a dark lantern on a boardwalk', // (on for everyone; ?mangroveboardwalk=0 turns it off; The Lantern Walk)
  piratecove: 'gulls in paper hats all look at an old ship, where a map is waiting', // (on for everyone; ?piratecove=0 turns it off; Old Marrow's Map)
  redwoodfog: 'a little blue jay waits by a lantern hook in the fog', // (on for everyone; ?redwoodfog=0 turns it off; The Ranger's Lantern)
  railwayhalt: 'a stationmaster has a paper ticket to stamp, and it blew under the bench', // (on for everyone; ?railwayhalt=0 turns it off; The Ticket Cat)
  paris: 'a booksellers\' cat looks for postcards the wind blew away', // (on for everyone; ?paris=0 turns it off; Zinc\'s Postcards)
  floatingmarket: 'a grandmother on the far walk would like one mango', // (a dev-switch world: nothing points here yet; A Lunch for Gran, ?floatingmarket=1)
  souk: 'a wool dyer\'s skein has rolled into the shade', // (a dev-switch world: nothing points here yet; The Blue Skein, ?souk=1)
  arches: 'a bighorn lamb calls from the fins and the pools are dry', // (a dev-switch world: nothing points here yet; Rain on the Rocks, ?arches=1)
  himalayantrail: 'a little yak calf waits near a bridge', // (on for everyone; ?himalayantrail=0 turns it off; Tufty at the Bridge)
  hollow: 'a hedgehog stands by an empty cart',// (Burdock’s Long Sleep; on for everyone, ?hollow=0 turns it off)
  bonebrook: 'a mole squints at a map of old bones', // (Dottie Finds Her Herd, ?bonebrook=1)
  greatwall: 'three beacons on a misty wall have gone cold', // (no catalog row, so nothing points here yet; Momo and the Cold Beacons; on for everyone since 2026-12-19, src/greatwallflag.js; ?greatwall=0 turns it off)
  kettlequay: 'the last boat is waiting for its kitten', // (on for everyone; ?kettlequay=0 turns it off; Last Boat Home)
  starobservatory: 'an owl nods at the first dark lamp on the hill', // (on for everyone; ?starobservatory=0 turns it off; Light the Hill)
  tidepoolcove: 'a hermit crab has outgrown his shell', // (on for everyone; ?tidepoolcove=0 turns it off; Button's New House)
  steppe: 'a tent cat looks out at a far cloud of dust', // (on for everyone; ?steppe=0 turns it off; Where Did the Herd Go?)
});

export const NEXT_TIME = 'Next time';

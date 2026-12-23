// THE REGISTER of the new place stories that are built (docs/story-host.md): one row per place. Start-up code, data only, and
// it imports nothing (scripts/buildjson.mjs reads it in node). A story's own code is reached through its row's import() alone,
// so each story is a lazy chunk of its own.
//
//   market: {
//     module: 'src/placestory/market/index.js',
//     load: () => import('./market/index.js'),
//     quiet: ['market-cheese'],
//     wear: [{ id: 'brasscollar', name: 'Brass-button Collar', slot: 'collar', bit: 0 }],
//     journal: { emoji: '⛵', title: 'A Button for a Key', line: (rec) => (rec.done ? 'The boat sails.' : null) },
//   },
// The Long Dry (longdry/): five territories, ONE saved record, `longdry`; on unless ?longdry=0 (hook.js storyRow).
const longDry = (/** @type {string} */ place, /** @type {() => Promise<{ story: import('../types/placestory.js').PlaceStory }>} */ load) => ({ module: `src/placestory/longdry/${place}.js`, load, record: 'longdry' });
/** @type {Record<string, import('../types/placestory.js').StoryRow>} */
export const PLACE_STORIES = {
  neighborhood: {
    module: 'src/placestory/neighborhood/index.js',
    load: () => import('./neighborhood/index.js'),
    scenes: () => import('./neighborhood/scenes.js'), // (cut scenes: ?scenes=1 only; src/scenes/run.js)
    quiet: ['neighborhood-glasses'], // (it borrows the yard dog)
    wear: [{ id: 'detectivecap', name: 'Detective Cap', slot: 'head', bit: 0 }],
    journal: { emoji: '🧦', title: 'The Odd Sock Mystery', line: (rec) => (rec.done ? 'The mouse under the porch is your friend now.' : rec.step ? 'Socks keep vanishing from a washing line.' : null) },
  },
  fair: {
    module: 'src/placestory/fair/index.js',
    load: () => import('./fair/index.js'),
    scenes: () => import('./fair/scenes.js'), // (cut scenes: ?scenes=1 only; src/scenes/run.js)
    wear: [{ id: 'spangledcollar', name: 'Spangled Show Collar', slot: 'collar', bit: 0 }],
    journal: { emoji: '🎪', title: 'The Ginger Show-off', line: (rec) => (rec.done ? `Marmalade is your friend. Your best ribbons: bell ${rec.best[0]}, star ${rec.best[1]}.` : rec.step ? 'A ginger cat at the fair wants a show against you.' : null) },
  },
  house: {
    module: 'src/placestory/house/index.js',
    load: () => import('./house/index.js'),
    scenes: () => import('./house/scenes.js'), // (cut scenes: ?scenes=1 only; src/scenes/run.js)
    wear: [{ id: 'blueribbon', name: 'Blue Ribbon', slot: 'collar', bit: 0 }],
    journal: {
      emoji: '🖍️',
      title: 'Drawings from Strange Corners',
      line: (rec) => (rec.done ? 'The little artist’s friend was Old Thimble, the old house cat.' : rec.step ? `Corners found: ${rec.step}.` : null),
    },
  },
  lighthouse: {
    module: 'src/placestory/lighthouse/index.js',
    load: () => import('./lighthouse/index.js'),
    scenes: () => import('./lighthouse/scenes.js'), // (cut scenes: ?scenes=1 only; src/scenes/run.js)
    journal: { emoji: '🧺', title: 'Gull Rock', line: (rec) => (rec.done ? 'Pebble rode home in the basket.' : null) },
  },
  docks: {
    module: 'src/placestory/docks/index.js',
    load: () => import('./docks/index.js'),
    scenes: () => import('./docks/scenes.js'), // (cut scenes: ?scenes=1 only; src/scenes/run.js)
    wear: [{ id: 'sailorneckscarf', name: 'Sailor’s Neck Scarf', slot: 'neck', bit: 0 }],
    journal: { emoji: '🛶', title: 'Where Does the Supper Go?', line: (rec) => (rec.done ? 'The supper was for the old cat by the upturned boat. Her punt is yours.' : rec.step ? 'Someone quiet takes the supper to the far end of the docks.' : null) },
  },
  roofs: {
    module: 'src/placestory/roofs/index.js',
    load: () => import('./roofs/index.js'),
    scenes: () => import('./roofs/scenes.js'), // (cut scenes: ?scenes=1 only; src/scenes/run.js)
    journal: { emoji: '🔔', title: 'The Magpie’s Stash', line: (rec) => (rec.done ? 'The bell is home and the weathercock is back on the tower.' : rec.step ? 'A magpie stole the pigeons’ bell.' : null) },
  },
  park: {
    module: 'src/placestory/park/index.js',
    load: () => import('./park/index.js'),
    scenes: () => import('./park/scenes.js'), // (cut scenes: ?scenes=1 only; src/scenes/run.js)
    wear: [{ id: 'blackbirdfeather', name: 'Blackbird Feather', slot: 'collar', bit: 0 }],
    journal: { emoji: '🐦', title: 'The Blackbirds’ Tree', line: (rec) => (rec.done ? 'The chicks flew. You kept the nest safe all season.' : rec.step ? 'Two blackbirds are nesting in the oak.' : null) },
  },
  // The Moonflower (a bonus story): only with ?teasel=1 (hook.js storyRow; src/teaselflag.js). Four days, one stage a calendar day.
  greenhouse: {
    module: 'src/placestory/greenhouse/index.js',
    load: () => import('./greenhouse/index.js'),
    scenes: () => import('./greenhouse/scenes.js'), // (cut scenes: ?scenes=1 only; src/scenes/run.js)
    wear: [{ id: 'bloompin', name: 'Moonflower Pin', slot: 'collar', bit: 0 }],
    journal: { emoji: '🦔', title: 'The Moonflower', line: (rec) => (rec.done ? '● ● ● ● The flower opened, and Teasel is your friend. Keepsake: a Moonflower Pin 🌸 (to wear)' : rec.step ? `${Array.from({ length: 4 }, (_, i) => (i < rec.step ? '●' : '○')).join(' ')} A hedgehog is waiting for a flower that has never opened.` : null) },
  },
  // The Driftwood Raft: only with ?raft=1 (hook.js storyRow; src/raftflag.js).
  seaside: {
    module: 'src/placestory/seaside/index.js',
    load: () => import('./seaside/index.js'),
    scenes: () => import('./seaside/scenes.js'), // (cut scenes: ?scenes=1 only; src/scenes/run.js)
    journal: { emoji: '🪵', title: 'The Driftwood Raft', line: (rec) => (rec.step >= 2 ? 'The planks are on your raft.' : rec.step ? 'You dug an old raft out of the sand.' : null) },
  },
  // Gaffer's Round-up (the Farm's bonus episode): only with ?roundup=1 (hook.js storyRow; src/roundupflag.js). The Farm's own record.
  farm: {
    module: 'src/placestory/farm/index.js',
    load: () => import('./farm/index.js'),
    scenes: () => import('./farm/scenes.js'), // (cut scenes: ?scenes=1 only; src/scenes/run.js)
    wear: [{ id: 'shepherdsbell', name: 'Shepherd’s Bell', slot: 'collar', bit: 0 }],
    journal: { emoji: '🐕', title: 'Gaffer’s Round-up', book: { where: 'The Farm', days: 4, keep: 'Shepherd’s Bell', keepEmoji: '🔔', colour: '#b9823a' }, line: (rec) => (rec.done ? 'All five hens are home. Gaffer gave you his bell.' : rec.step ? `The hens keep getting out. Days of the round-up done: ${rec.step}.` : null) },
  },
  // Pocket and the Snow (Snowville's bonus episode): only with ?pocket=1 (hook.js storyRow; src/pocketflag.js). Snowville's own record, `snowville`.
  snowville: {
    module: 'src/placestory/snowville/index.js',
    load: () => import('./snowville/index.js'),
    scenes: () => import('./snowville/scenes.js'), // (cut scenes: ?scenes=1 only; src/scenes/run.js)
    wear: [{ id: 'haresscarf', name: 'Hare’s Scarf', slot: 'neck', bit: 0 }],
    journal: { emoji: '🐇', title: 'Pocket and the Snow', book: { where: 'Snowville', days: 5, keep: 'Hare’s Scarf', keepEmoji: '🧣', colour: '#5b86b0' }, line: (rec) => (rec.done ? 'Pocket and the little fox found you. She gave you her scarf.' : rec.step ? `A shy hare keeps hiding. Days of the game done: ${rec.step}.` : null) },
  },
  // Zuri and the Golden Dust (Sunset Savanna): on for everyone, ?savanna=0 turns it off (hook.js storyRow; src/savannaflag.js). Walk-scoped: nothing of it is saved, so it has no journal page and no keepsake.
  savanna: {
    module: 'src/placestory/savanna/index.js',
    load: () => import('./savanna/index.js'),
  },
  // Burdock’s Long Sleep, the first half (Harvest Hollow): on for everyone; ?hollow=0 turns it off (hook.js storyRow; src/hollowflag.js). Walk-scoped: nothing of it is saved, so it has no journal page and no keepsake (the Acorn Patch is a later job).
  hollow: {
    module: 'src/placestory/hollow/index.js',
    load: () => import('./hollow/index.js'),
  },
  // Dottie Finds Her Herd, the first half (Bonebrook Valley, stages 1-2): on for everyone; ?bonebrook=0 turns it off (hook.js storyRow; src/bonebrookflag.js). Walk-scoped: nothing of it is saved, so it has no journal page and no keepsake (the Fossil Gallery is a later job).
  bonebrook: {
    module: 'src/placestory/bonebrook/index.js',
    load: () => import('./bonebrook/index.js'),
  },
  // Glim's Light (Lake and Fen at Dusk, stages 1-2): on for everyone; ?lakefen=0 turns it off (hook.js storyRow; src/lakefenflag.js). Walk-scoped like the savanna's: nothing of it is saved (the reserved id's record stays empty).
  lakefen: {
    module: 'src/placestory/lakefen/index.js',
    load: () => import('./lakefen/index.js'),
  },
  // Quilla and the Hiding Cloud (Andean Terraces): behind the terraces flag (hook.js storyRow; src/terracesflag.js). Walk-scoped: nothing of it is saved, so it has no journal page and no keepsake.
  terraces: {
    module: 'src/placestory/terraces/index.js',
    load: () => import('./terraces/index.js'),
  },
  // Sahar and the Cracked Jar (Dune Oasis): only with ?dunes=1 (hook.js storyRow; src/dunesflag.js). Walk-scoped: nothing of it is saved, so it has no journal page and no keepsake.
  dunes: {
    module: 'src/placestory/dunes/index.js',
    load: () => import('./dunes/index.js'),
  },
  // Momo and the Cold Beacons (the Great Wall): on for everyone (hook.js storyRow; src/greatwallflag.js; ?greatwall=0 turns it off). Walk-scoped: nothing of it is saved, so it has no journal page and no keepsake.
  greatwall: {
    module: 'src/placestory/greatwall/index.js',
    load: () => import('./greatwall/index.js'),
  },
  market: {
    module: 'src/placestory/market/index.js',
    load: () => import('./market/index.js'),
    scenes: () => import('./market/scenes.js'), // (cut scenes: ?scenes=1 only; src/scenes/run.js)
    quiet: ['market-cheese'],
    wear: [{ id: 'brassbuttoncollar', name: 'Brass-button Collar', slot: 'collar', bit: 0 }],
    journal: { emoji: '⛵', title: 'A Button for a Key', line: (rec) => (rec.done ? 'The boy’s boat sails round the fountain with its flag again.' : rec.step ? 'A boy by the fountain is waiting for his boat.' : null) },
  },
  venice: {
    module: 'src/placestory/venice/index.js',
    load: () => import('./venice/index.js'),
    scenes: () => import('./venice/scenes.js'), // (cut scenes: ?scenes=1 only; src/scenes/run.js)
    // S5's keepsakes, registered at format 15 (keeps bit 0 is the story told; docs/save-format.md has the bit map). Nothing awards them yet.
    wear: [
      { id: 'tideboots', name: 'High-water Boots', slot: 'feet', bit: 1 }, { id: 'goldmask', name: 'Gold Carnival Mask', slot: 'face', bit: 2 },
      { id: 'moonmask', name: 'Moon Carnival Mask', slot: 'face', bit: 3 }, { id: 'foxmask', name: 'Fox Carnival Mask', slot: 'face', bit: 4 },
      { id: 'glassbell', name: 'Glass Bell', slot: 'collar', bit: 5 }, { id: 'bellribbon', name: 'Baffo’s Bell-ribbon', slot: 'neck', bit: 6 },
    ],
    journal: { emoji: '🔔', title: 'The Bell Before Carnival', line: (rec) => (rec.done ? 'The glass bell rings across the lagoon, and the lamps light up at dusk.' : rec.step ? 'An old grey cat waits by an empty bell hook.' : null) },
  },
  // The Quiet Clock (Clockbend, London): on for everyone, ?clockbend=0 turns it off (?clockbend=1 still starts a solo walk: src/devworlds.js). Walk-scoped: nothing of it is saved (the reserved id's record stays empty), so it has no journal page and no keepsake.
  clockbend: {
    module: 'src/placestory/clockbend/index.js',
    load: () => import('./clockbend/index.js'),
  },
  // The Supper Bell (Castle Hill: on for everyone, ?castlehill=0 turns it off). Walk-scoped: nothing of it is saved (the reserved id's record stays empty), so it has no journal page and no keepsake.
  castlehill: {
    module: 'src/placestory/castlehill/index.js',
    load: () => import('./castlehill/index.js'),
  },
  // Four Floats (Gull Crater Isle, a dev-switch world: ?windisle=1). Six beats, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake.
  windisle: {
    module: 'src/placestory/windisle/index.js',
    load: () => import('./windisle/index.js'),
  },
  // One Quiet Nap (Granite Valley, a dev-switch world: ?granite=1). Four stages; no keepsake, no new save key (the reserved id's record). No journal page yet: its line would cost start-up bytes (a later pass).
  granite: {
    module: 'src/placestory/granite/index.js',
    load: () => import('./granite/index.js'),
    quiet: ['granite-snack', 'granite-hay'], // (Snack Safe starts at the locker, where the story's latch is; Hay Day borrows stage 2's hay and the sleeping bear: both wait until the story is told)
  },
  // The Lantern Walk (Mangrove Boardwalk, a dev-switch world: ?mangroveboardwalk=1). Four stages, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake, no postcard, no job yet.
  mangroveboardwalk: {
    module: 'src/placestory/mangroveboardwalk/index.js',
    load: () => import('./mangroveboardwalk/index.js'),
  },
  // Button's New House (Tidepool Cove, a dev-switch world: ?tidepoolcove=1). Three steps, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake, no card. The tide picks where the shells lie.
  tidepoolcove: {
    module: 'src/placestory/tidepoolcove/index.js',
    load: () => import('./tidepoolcove/index.js'),
  },
  // The Slow Afternoon (Lavender Valley, a dev-switch world: ?lavender=1). Four beats, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake.
  lavender: {
    module: 'src/placestory/lavender/index.js',
    load: () => import('./lavender/index.js'),
  },
  // Last Boat Home (Kettle Quay, a dev-switch world: ?kettlequay=1; the world stays OFF by default until the native reader has seen the pictures). Three steps, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake, no postcard.
  kettlequay: {
    module: 'src/placestory/kettlequay/index.js',
    load: () => import('./kettlequay/index.js'),
  },
  // Light the Hill (the Star Observatory, a dev-switch world: ?starobservatory=1). Three steps, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake, no postcard.
  starobservatory: {
    module: 'src/placestory/starobservatory/index.js',
    load: () => import('./starobservatory/index.js'),
  },
  // The Creek Runs (Wattle Creek, a dev-switch world: ?wattle=1). Four beats, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake, no card.
  wattle: {
    module: 'src/placestory/wattle/index.js',
    load: () => import('./wattle/index.js'),
  },
  // Three Hellos (Geyser Basin, a dev-switch world: ?kettle=1). Four beats, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake.
  kettle: {
    module: 'src/placestory/kettle/index.js',
    load: () => import('./kettle/index.js'),
  },
  // Moss Sees the Koi (Temple Garden, a dev-switch world: ?templegarden=1). Four beats, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake.
  templegarden: {
    module: 'src/placestory/templegarden/index.js',
    load: () => import('./templegarden/index.js'),
  },
  // The Jar in the Thread Garden (Silverleaf, a dev-switch world: ?silverleaf=1). Five beats, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake.
  silverleaf: {
    module: 'src/placestory/silverleaf/index.js',
    load: () => import('./silverleaf/index.js'),
  },
  // The Bell Has No Rope (Cenote Pueblo, a dev-switch world: ?cenote=1). Four stages as five beats, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake.
  cenote: {
    module: 'src/placestory/cenote/index.js',
    load: () => import('./cenote/index.js'),
  },
  // Zinc's Postcards (The Zinc Quays, a dev-switch world: ?paris=1). Five beats, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake.
  paris: {
    module: 'src/placestory/paris/index.js',
    load: () => import('./paris/index.js'),
  },
  // The Drying Day (Fjord Harbour, a dev-switch world: ?fjord=1). Four beats, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake.
  fjord: {
    module: 'src/placestory/fjord/index.js',
    load: () => import('./fjord/index.js'),
  },
  // The Tea Tray (The Long Hill, a dev-switch world: ?hillpath=1). Four beats, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake.
  hillpath: {
    module: 'src/placestory/hillpath/index.js',
    load: () => import('./hillpath/index.js'),
  },
  // The Bells of the Village (Alpine Village: on for everyone, ?alpine=0 turns it off). Three bells, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no paw (a card only).
  alpine: {
    module: 'src/placestory/alpine/index.js',
    load: () => import('./alpine/index.js'),
  },
  // The Canyon Lamp (Rock Canyon: on for everyone, ?canyon=0 turns it off). Four beats, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no card.
  canyon: {
    module: 'src/placestory/canyon/index.js',
    load: () => import('./canyon/index.js'),
  },
  // The Storks Come Home (Tulip Polder, on for everyone; ?polder=0 turns it off). Four beats, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page.
  polder: {
    module: 'src/placestory/polder/index.js',
    load: () => import('./polder/index.js'),
  },
  // The Quiet Chimes (Bamboo Mist, a dev-switch world: ?bamboo=1). Three finds, in any order; walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake.
  bamboo: {
    module: 'src/placestory/bamboo/index.js',
    load: () => import('./bamboo/index.js'),
  },
  // Clack's Grand Opening (Tiny Town, a dev-switch world: ?tinytown=1). Seven beats, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake.
  tinytown: {
    module: 'src/placestory/tinytown/index.js',
    load: () => import('./tinytown/index.js'),
  },
  // The Boat That Must Reach the Top (Canal Lock: only with ?canallock=1, which the story's own start checks). Four stages, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake.
  canallock: {
    module: 'src/placestory/canallock/index.js',
    load: () => import('./canallock/index.js'),
  },
  // Kumquat's Bell (the Lantern Night Market, a dev-switch world: ?nightmarket=1). Four beats, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake.
  nightmarket: {
    module: 'src/placestory/nightmarket/index.js',
    load: () => import('./nightmarket/index.js'),
  },
  // The Blue Skein (the Lantern Souk, a dev-switch world: ?souk=1). Four stages, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake.
  souk: {
    module: 'src/placestory/souk/index.js',
    load: () => import('./souk/index.js'),
  },
  // Rain on the Rocks (Arches, a dev-switch world: ?arches=1). Six beats, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake.
  arches: {
    module: 'src/placestory/arches/index.js',
    load: () => import('./arches/index.js'),
  },
  // A Lunch for Gran (the Floating Market, a dev-switch world: ?floatingmarket=1). Three steps, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake.
  floatingmarket: {
    module: 'src/placestory/floatingmarket/index.js',
    load: () => import('./floatingmarket/index.js'),
  },
  // The Grain Watch (Sunreed, a dev-switch world: ?sunreed=1). Four stages; no keepsake, no new save key (the reserved id's record). No journal page yet: its line would cost start-up bytes (a later pass).
  sunreed: {
    module: 'src/placestory/sunreed/index.js',
    load: () => import('./sunreed/index.js'),
  },
  // The Balloon Morning (Chimney Valley, a dev-switch world: ?chimneyvale=1). Three steps, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake.
  chimneyvale: {
    module: 'src/placestory/chimneyvale/index.js',
    load: () => import('./chimneyvale/index.js'),
  },
  // Old Marrow's Map (Pirate Cove, a dev-switch world: ?piratecove=1). Five beats, walk-scoped: nothing is saved (the reserved id's record is never written) and the three finds are not kept. No journal page, no keepsake.
  piratecove: {
    module: 'src/placestory/piratecove/index.js',
    load: () => import('./piratecove/index.js'),
  },
  // The Ticket Cat (Hazel Halt, a dev-switch world: ?railwayhalt=1). Four beats, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake.
  railwayhalt: {
    module: 'src/placestory/railwayhalt/index.js',
    load: () => import('./railwayhalt/index.js'),
  },
  // The First Water (Red Rock Desert, a dev-switch world: ?redrockdesert=1). Three chapters in one walk, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake.
  redrockdesert: {
    module: 'src/placestory/redrockdesert/index.js',
    load: () => import('./redrockdesert/index.js'),
  },
  // The Ranger's Lantern (Redwood Fog, a dev-switch world: ?redwoodfog=1). Five beats, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake, no postcard (a later slice).
  redwoodfog: {
    module: 'src/placestory/redwoodfog/index.js',
    load: () => import('./redwoodfog/index.js'),
  },
  // The Jammed Windmill (Tumbleford, a dev-switch world: ?tumbleford=1). Four beats, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake, no postcard.
  tumbleford: {
    module: 'src/placestory/tumbleford/index.js',
    load: () => import('./tumbleford/index.js'),
  },
  // Tufty at the Bridge (the Himalayan Trail, a dev-switch world: ?himalayantrail=1). Five steps, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake.
  himalayantrail: {
    module: 'src/placestory/himalayantrail/index.js',
    load: () => import('./himalayantrail/index.js'),
  },
  // Where Did the Herd Go? (the Steppe, a dev-switch world: ?steppe=1). Walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake.
  steppe: {
    module: 'src/placestory/steppe/index.js',
    load: () => import('./steppe/index.js'),
  },
  woods: {
    ...longDry('woods', () => import('./longdry/woods.js')),
    // (the one page of the five: how many clans trust her, and after the ceremony the title and stick)
    journal: { emoji: '💧', title: 'The Long Dry', line: (rec, group) => `${[1, 2, 4, 8, 16].filter((b) => rec.flags & b).length} of 5 ${group}s trust you.${rec.keeps & 1 ? ' You are Riverbringer! Keepsake: a beaver-gnawed stick 🪵' : ''}` },
  },
  river: longDry('river', () => import('./longdry/river.js')),
  moor: longDry('moor', () => import('./longdry/moor.js')),
  pines: longDry('pines', () => import('./longdry/pines.js')),
  // The Lantern at the Bothy (Scottish Highlands, a dev-switch world: ?scottishhighlands=1). Five beats, walk-scoped: nothing is saved (the reserved id's record is never written). No journal page, no keepsake.
  scottishhighlands: {
    module: 'src/placestory/scottishhighlands/index.js',
    load: () => import('./scottishhighlands/index.js'),
  },
  gorge: longDry('gorge', () => import('./longdry/gorge.js')),
};

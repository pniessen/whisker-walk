// The start-of-walk cards of the new place stories (docs/story-host.md), drawn by ui/storycard.js, whose lazy chunk holds
// this file. Plain words, the same in both word sets (no word from the series, so the everyday set needs nothing else); a line
// may be a function, read when it is shown. Never a word about what is still to come.
//
//   market: { title: 'A Button for a Key', preview: 'A toy boat sits still beside the fountain.', soFar: (rec) => [...], done: [...] },
import { phrase } from '../clanphrases.js';
import './lighthouse/words.js';
import './roofs/words.js';
import './longdry/words.js';
import { longDryNext } from './longdry/nextwords.js';
import { soFarNow } from './longdry/sofar.js';
import { PLACE_STORIES } from './list.js';
import { begunOrNone } from './begun.js';
import { raftOn } from '../raftflag.js';
import { teaselOn } from '../teaselflag.js';
import { roundupOn } from '../roundupflag.js';
import { pocketOn } from '../pocketflag.js';
import { savannaOn } from '../savannaflag.js';
import { greatwallOn } from '../greatwallflag.js';
import { lakefenOn } from '../lakefenflag.js';
import { dunesOn } from '../dunesflag.js';
import { hollowOn } from '../hollowflag.js';
import { storyRow } from './hook.js'; // (the terraces' switch is read through the register's row, so the flag file adds no export to the start-up chunk)
import { TERRITORIES, dueOn } from './longdry/rules.js';
import { cardHint } from './park/help.js';
import { POSTCARD_LINES } from './granite/postcard.js';
import { POSTCARD_LINES as SUNREED_POSTCARD } from './sunreed/postcard.js';

const PARK_PREVIEW = 'Two blackbirds are building in the oak. The wind keeps undoing it.';
// (the last three lines of the season so far)
const parkSoFar = (/** @type {import('../types/placestory.js').PlaceStoryRecord} */ rec) => [
  ...(rec.step >= 1 ? [PARK_PREVIEW] : []),
  ...(rec.step >= 2 ? ['The nest is whole, and the hen has settled in it.'] : []),
  ...(rec.step >= 3 ? ['There are three blue eggs. The magpie has been seen off.'] : []),
  ...(rec.step >= 4 ? ['The chicks have hatched. You have seen four wide beaks.'] : []),
  ...(rec.step >= 5 ? ['Both fledglings are safe under the bush.'] : []),
].slice(-3);

/** @type {Record<string, import('../types/placestory.js').StoryCardDef>} */
export const STORY_CARDS = {
  // (no `done` lines: once the socks are home the street has its usual card again)
  neighborhood: {
    title: 'The Odd Sock Mystery',
    preview: 'Socks keep vanishing from the washing line, one at a time. Somebody on this street knows where they go.',
    soFar: (rec) => [
      'Socks keep vanishing from the washing line, one at a time.',
      ...((rec.flags & 7) === 7 ? ['You have read the clues at the line.'] : []),
      ...((rec.flags & 56) === 56 ? ['Your three wool traps are set. They won’t come while you’re watching.'] : []),
      ...(rec.flags & 1024 ? ['You know who takes the socks. A thread leads under a porch.'] : []),
    ],
  },
  fair: {
    title: 'The Ginger Show-off',
    preview: 'A ginger cat is showing off, and the crowd loves him. He looks as if he would like some competition.',
    soFar: (rec) => [
      'Marmalade, the ginger cat by the merry-go-round, loves a crowd.',
      'Practise the bell pad and the star hop as often as you like.',
      ...(rec.step >= 2 ? ['In a show he goes first. A lost show costs nothing: meow beside him for another.'] : []),
    ],
    done: ['Marmalade is your friend now.', 'Sit on a chalk mark by the bandstand and he gives you a leg-up.', 'Meow beside him at the merry-go-round for another show.'],
  },
  house: {
    title: 'The Old House',
    preview: 'The old house cat has found a drawing of this house. Walk up to her in the hall.',
    soFar: () => ['Old Thimble is on her cushion in the hall, with a drawing.', 'Find where the artist sat, face the same way and meow.', 'Walk up to her and she gives a hint about what you have not found yet.'],
    done: ['The little doors in the kitchen and the attic are open now.', 'Old Thimble is in the hall. Walk up to her and she gives a hint about what you have not found yet.', 'Sometimes she dreams of somewhere new.'],
  },
  // no `done` lines: once Pebble is home the place has its usual card again
  lighthouse: {
    title: () => phrase('pebble.title'),
    preview: () => phrase('pebble.card'),
    soFar: (rec) => (rec.step >= 2 ? [() => phrase('pebble.card.still'), () => phrase('pebble.card.line')] : rec.step ? [() => phrase('pebble.card.still')] : [() => phrase('pebble.card')]),
  },
  // (no `done` lines: once supper is shared the Docks has its usual card again)
  docks: {
    title: 'Where Does the Supper Go?',
    preview: 'The supper plate by the market is nearly empty again. Someone very quiet comes for it.',
    soFar: (rec) => [
      'You followed the grey cat to an old cat by an upturned boat.',
      ...(rec.step >= 2 ? ['Her things are in the canal. The old punt lies at the steps.'] : []),
      ...(rec.flags & 1 ? ['You have fished out her blanket.'] : []),
      ...(rec.flags & 2 ? ['You have fished out her supper.'] : []),
    ],
  },
  // (no `done` lines: the roofs have their usual card again once the things are home)
  roofs: {
    title: () => phrase('magpie.title'),
    preview: () => phrase('magpie.card'),
    // flags: 8 lured, 16 nest down, 32 bell home, 64 eyepiece home (roofs/rules.js FLAG)
    soFar: (rec) => (rec.flags & 16
      ? [() => phrase('magpie.card.down'), ...(rec.flags & 32 ? [() => phrase('magpie.card.bell')] : []), ...(rec.flags & 64 ? [() => phrase('magpie.card.eye')] : [])]
      : [() => phrase('magpie.card'), () => phrase(rec.flags & 8 ? 'magpie.card.lured' : 'magpie.card.nest')]),
  },
  // (the last three lines of the season so far; no `done` lines: once the chicks have flown, the Park's own card, with its job, is back)
  park: {
    title: 'The Blackbirds’ Tree',
    preview: PARK_PREVIEW,
    soFar: parkSoFar,
    // (a third meow near the oak adds one line, once: park/help.js)
    lines: (rec) => (rec?.done ? null : [...(rec && (rec.step || rec.flags) ? parkSoFar(rec) : [PARK_PREVIEW]), ...(cardHint.text ? [cardHint.text] : [])]),
  },
  // (no `done` lines: when the story is told, the square's own card, with its six errands, is back)
  market: {
    title: 'A Button for a Key',
    preview: 'A toy boat sits still beside the fountain. A big red button lies on the cobbles nearby.',
    soFar: (rec) => [
      ...(rec.flags & 1 ? ['The key is in and the boat sails.'] : ['A toy boat sits still beside the fountain.']),
      ...(rec.step === 1 || rec.step === 2 ? ['You have been swapping with the stallholders.'] : []),
      ...(rec.step === 3 ? ['The trinket stall has laid out its keys.'] : []),
      ...(rec.flags & 6 ? ['A board is up over the stalls.'] : []),
      ...(rec.flags & 16 ? ['The flag is back on the boat.'] : rec.flags & 1 ? ['Its little flag blew up to a high balcony.'] : []),
    ],
  },
  venice: {
    title: 'The Bell Before Carnival',
    preview: 'An old grey cat waits by an empty bell hook on a bridge over the lagoon.',
    soFar: (rec) => [
      'An old grey cat waits by an empty bell hook on a bridge over the lagoon.',
      ...(rec.step >= 1 ? ['The bell is in the bell tower. It has not rung for forty years.'] : []),
      ...(rec.step >= 2 ? ['The carnival lights are hung. You rang the bell at dusk.'] : []),
    ],
    done: ['The glass bell rings across the lagoon, and the lamps light up at dusk.'],
  },
  granite: {
    title: 'One Quiet Nap',
    preview: 'A big brown bear in a hat is tugging at a locker, and something inside is squeaking.',
    soFar: (rec) => [
      'Bramwell, a big grumpy bear, only wants one quiet nap.',
      ...(rec.step >= 1 ? ['You lifted the latch, and a pika ran off with the jar.'] : []),
      ...(rec.step >= 2 ? ['The hay is in the pikas’ box, and he has had a first try at his nap.'] : []),
      ...(rec.step >= 3 ? ['You have shared a trout supper at the campsite.'] : []),
    ].slice(-3),
    done: ['Bramwell napped at last, on the lookout, with three pikas on his tummy.', ...POSTCARD_LINES],
  },
  sunreed: {
    title: 'The Grain Watch',
    preview: 'Mishmish keeps the watch by the grain stores, and a sack has a hole with grain spilled along the bank.',
    soFar: (rec) => [
      'Mishmish keeps the grain watch every evening, and a sack has a hole.',
      ...(rec.step >= 1 ? ['The spilled grain led to a soaked reed nest and a mouse family.'] : []),
      ...(rec.step >= 2 ? ['You found them dry reeds and a corner of their own.'] : []),
      ...(rec.step >= 3 ? ['The mice are home, with a basket of grain.'] : []),
    ].slice(-3),
    done: ['The lamps lit by the wall, and the watch is kept.', ...SUNREED_POSTCARD],
  },
  clockbend: { // (The Quiet Clock: walk-scoped, on for everyone, nothing is saved, so the card is the same at every start)
    title: 'The Quiet Clock',
    preview: 'The clock on the tower has stopped, and Tuppence the cat is pointing at it.',
    done: ['The key is on its hook, and the clock keeps time again.'],
  },
  castlehill: { // (The Supper Bell: walk-scoped, on for everyone (?castlehill=0 turns it off), nothing is saved, so the card is the same at every start)
    title: 'The Supper Bell',
    preview: 'The bell on the tall tower is silent, and Merlon the old cat is pointing at it.',
    done: ['The bell rings again, and saucers sit by the well.'],
  },
  // The Canyon Lamp (Rock Canyon, on for everyone, ?canyon=0 turns it off): walk-scoped, so the card is the same at every start; the done lines keep its shape.
  canyon: {
    title: 'The Canyon Lamp',
    preview: 'The canyon lamp has gone out. A fox cub points at the water.',
    done: ['The lamp glows again.'],
  },
  // The Bells of the Village (Alpine Village: on for everyone, ?alpine=0 turns it off): walk-scoped, so the card is the same at every start; the done lines keep its shape.
  alpine: {
    title: 'The Bells of the Village',
    preview: 'Three animals have wandered up the slope. A bell rings far away.',
    done: ['All three came home, and the village bell rang.'],
  },
  // The Storks Come Home (Tulip Polder, on for everyone; ?polder=0 turns it off): walk-scoped, so the card is the same at every start.
  polder: {
    title: 'The Storks Come Home',
    preview: 'The mill has stood still all winter. Wiek, the mill\'s cat, points at a rope.',
    done: ['The storks are home on the new nest.'],
  },
  // The Quiet Chimes (Bamboo Mist, behind ?bamboo=1): walk-scoped, so the card is the same at every start.
  bamboo: {
    title: 'The Quiet Chimes',
    preview: 'The grove is very quiet. Three posts hold three empty hooks.',
    done: ['Three chimes hang in the grove, and the wind plays them.'],
  },
  // Clack's Grand Opening (Tiny Town, behind ?tinytown=1): walk-scoped, so the card is the same at every start.
  tinytown: {
    title: 'Clack’s Grand Opening',
    preview: 'Clack, the little wind-up engine, has run down. He shows a picture of a big brass key.',
    done: ['The whole table lit up, and Clack is running again.'],
  },
  // The Boat That Must Reach the Top (Canal Lock, only with ?canallock=1): walk-scoped, so the card is the same at every start.
  canallock: {
    title: 'The Boat That Must Reach the Top',
    preview: 'The boat Wren is stuck below the lock. Tansy points at the reeds.',
    done: ['The lanterns glow.'],
  },
  // Kumquat's Bell (the Lantern Night Market, ?nightmarket=1): walk-scoped, so the card is the same at every start.
  nightmarket: {
    title: 'Kumquat\'s Bell',
    preview: 'Kumquat, the stall cat, has lost the bell from her collar. She points at a crate.',
    done: ['The bell rings again, and the lanterns glow.'],
  },
  // A Lunch for Gran (the Floating Market, ?floatingmarket=1): walk-scoped, so the card is the same at every start.
  floatingmarket: {
    title: 'A Lunch for Gran',
    preview: 'The fruit seller holds up a mango and points over the bridge. Gran, on the far walk, would like one fruit.',
    done: ['Everyone shares lunch on the far walk, and Gran has kept the warmest mat for you.'],
  },
  // The Blue Skein (the Lantern Souk, ?souk=1): walk-scoped, so the card is the same at every start.
  souk: {
    title: 'The Blue Skein',
    preview: 'Cumin, the lamp maker\'s cat, wakes in the warm stripe. The wool dyer\'s skein has rolled into the shade.',
    done: ['The skein is blue again, and the courtyard lamps glow.'],
  },
  // Rain on the Rocks (Arches, ?arches=1): walk-scoped, so the card is the same at every start.
  arches: {
    title: 'Rain on the Rocks',
    preview: 'Rusk, a little bighorn lamb, calls from the fins. The herd has gone up to wait for rain, and the pools are dry.',
    done: ['The pools are full, the herd has had a drink, and the sun shines through the arch.'],
  },
  // The Creek Runs (Wattle Creek, ?wattle=1): walk-scoped, so the card is the same at every start.
  wattle: {
    title: 'The Creek Runs',
    preview: 'Dusty, a young kangaroo, stands on the dry creek bank with her ears up. Something far away is coming.',
    done: ['The billabong is full, and the creek runs again.'],
  },
  // The Drying Day (Fjord Harbour, ?fjord=1): walk-scoped, so the card is the same at every start.
  fjord: {
    title: 'The Drying Day',
    preview: 'Tangle, the otter by the boathouse, points at the empty drying racks. The morning boat has come in.',
    done: ['The racks are full, the floats shine on the rail, and the fjord answers.'],
  },
  // Old Marrow's Map (Pirate Cove, ?piratecove=1): walk-scoped, so the card is the same at every start.
  piratecove: {
    title: 'Old Marrow\'s Map',
    preview: 'The gulls in their paper hats all look up at the old ship. An old map is waiting on its deck.',
    done: ['Three red crosses found, three little treasures on the old bench, and a wooden cat turning on the lookout mast.'],
  },
  // The Tea Tray (The Long Hill, ?hillpath=1): walk-scoped, so the card is the same at every start.
  hillpath: {
    title: 'The Tea Tray',
    preview: 'The tea-house cat points up the long hill. A young fox sits on the path, shy of the way up, and a tea tray waits in the yard.',
    done: ['The tea has reached the top, the hidden grove is found, and the young fox is no longer shy.'],
  },
  // Tufty at the Bridge (the Himalayan Trail, ?himalayantrail=1): walk-scoped, so the card is the same at every start.
  himalayantrail: {
    title: 'Tufty at the Bridge',
    preview: 'A young yak calls from high up. A flask of warm tea waits by the gateway, and the rope bridge sways.',
    done: ['Tufty crossed the bridge, the tea is warm and the wool is back on the line.'],
  },
  // Where Did the Herd Go? (the Steppe, ?steppe=1): walk-scoped, so the card is the same at every start.
  steppe: {
    title: 'Where Did the Herd Go?',
    preview: 'The horses have their heads up. Felt, the cat at the tent, points at a little dust far out in the grass.',
    done: ['The herd was found, the cranes showed the way to the spring, and the evening sun showed the way home.'],
  },
  // Three Hellos (Geyser Basin, ?kettle=1): walk-scoped, so the card is the same at every start.
  kettle: {
    title: 'Three Hellos',
    preview: 'Ranger Ivy waves from the hut door. The big geyser goes when three small vents have all said hello.',
    done: ['The three vents said hello, and the big one went up, warm and puffy.'],
  },
  // Last Boat Home (Kettle Quay, ?kettlequay=1, off by default): walk-scoped, so the card is the same at every start.
  kettlequay: {
    title: 'Last Boat Home',
    preview: 'Evening on the quay, and a plate is waiting by the water. The ferry\'s kitten has gone off to find a warm wall.',
    done: ['The kitten is home on the deck, and the lamps are lit.'],
  },
  // Light the Hill (the Star Observatory, ?starobservatory=1): walk-scoped, so the card is the same at every start.
  starobservatory: {
    title: 'Light the Hill',
    preview: 'An owl keeps the old star house on the hill, and the path up to it is dark. He nods at the first lamp stone.',
    done: ['The lamps are lit, three stars shine, and the Moon blinks back.'],
  },
  // The Jar in the Thread Garden (Silverleaf, ?silverleaf=1): walk-scoped, so the card is the same at every start.
  silverleaf: {
    title: 'The Jar in the Thread Garden',
    preview: 'Saffron, the harbour cat, waits on the quay. A little jar has rolled into the garden maze.',
    done: ['The old stone lamp is lit, and the hill glows.'],
  },
  // Moss Sees the Koi (Temple Garden, ?templegarden=1): walk-scoped, so the card is the same at every start.
  templegarden: {
    title: 'Moss Sees the Koi',
    preview: 'Moss, a small turtle, has never seen the pond. The path is long for a turtle, and a grey heron stands by the water.',
    done: ['Moss rode a leaf among the koi, and now she is asleep on the veranda.'],
  },
  // The Slow Afternoon (Lavender Valley, ?lavender=1): walk-scoped, so the card is the same at every start.
  lavender: {
    title: 'The Slow Afternoon',
    preview: 'The lavender picker waves from the rows. The hive is empty, and the bees have wandered off.',
    done: ['The bees are back in the rows, and the bell rings from the village.'],
  },  // The Bell Has No Rope (Cenote Pueblo, ?cenote=1): walk-scoped, so the card is the same at every start.
  cenote: {
    title: 'The Bell Has No Rope',
    preview: 'Miel, the old village cat, sits by the bell on its post. The bell has lost its rope.',
    done: ['The bell has its cord, and it rings.'],
  },
  // The Balloon Morning (Chimney Valley, ?chimneyvale=1): walk-scoped, so the card is the same at every start.
  chimneyvale: {
    title: 'The Balloon Morning',
    preview: 'Berrin the balloon keeper waits by the launch field. One basket still has its red lines lying loose.',
    done: ['The lines are tied, the balloon floats, and you have seen the valley from low down.'],
  },
  // The Lantern Walk (Mangrove Boardwalk, ?mangroveboardwalk=1): walk-scoped, so the card is the same at every start.
  mangroveboardwalk: {
    title: 'The Lantern Walk',
    preview: 'Brine, the lantern cat, hums beside a dark lantern on the boardwalk. The lanterns have all gone out.',
    done: ['Every lantern glows, the fireflies fill the roots, and Brine is curled up in her hammock.'],
  },
  // The Ticket Cat (Hazel Halt, ?railwayhalt=1): walk-scoped, so the card is the same at every start.
  railwayhalt: {
    title: 'The Ticket Cat',
    preview: 'The stationmaster has dropped a little paper ticket. It blew under the shelter bench.',
    done: ['The ticket is stamped and posted, the hen has seen the pond, and the flag is green.'],
  },
  // The Ranger's Lantern (Redwood Fog, ?redwoodfog=1): walk-scoped, so the card is the same at every start.
  redwoodfog: {
    title: 'The Ranger\'s Lantern',
    preview: 'A little blue jay waits by the creek landing. The hook by the cabin door is empty, and the jay wants to show you something.',
    done: ['The lantern hangs on its hook, the fog glows gold, and the tree has a little green door.'],
  },
  // The First Water (Red Rock Desert, ?redrockdesert=1): walk-scoped, so the card is the same at every start.
  redrockdesert: {
    title: 'The First Water',
    preview: 'Mosey the old tortoise sits by a rock pool that has gone dry, and the sky far away looks full of rain.',
    done: ['The first water has come, the pools are full, and the desert is glad.'],
  },
  // The Jammed Windmill (Tumbleford, ?tumbleford=1): walk-scoped, so the card is the same at every start.
  tumbleford: {
    title: 'The Jammed Windmill',
    preview: 'Saffron, the Milk Bar cat, watches the windmill out past the town. Its wheel is not turning.',
    done: ['The wheel turns, the water runs, and the herd is home to drink.'],
  },
  // The Lantern and the Lamb (Scottish Highlands, ?scottishhighlands=1): walk-scoped, so the card is the same at every start.
  scottishhighlands: {
    title: 'The Lantern and the Lamb',
    preview: 'A lamb is calling far across the water, and the lantern by the bothy door is not lit.',
    done: ['The lantern hangs on its hook, the window glows, and Bramble is back with her mum.'],
  },
  // Zinc's Postcards (The Zinc Quays, ?paris=1): walk-scoped, so the card is the same at every start.
  paris: {
    title: 'Zinc\'s Postcards',
    preview: 'Zinc, the booksellers\' cat, wakes by the last green box. The wind has blown the day\'s postcards away.',
    done: ['The postcards are home, the lamps are lit, and Zinc has stamped your card.'],
  },
  // Four Floats (Gull Crater Isle, ?windisle=1): walk-scoped, so the card is the same at every start.
  windisle: {
    title: 'Four Floats',
    preview: 'Pumice, an old grey cat, waits on the jetty. A windy night blew four cork floats off her boat.',
    done: ['The net is out, the floats bob in the cove, and the supper boat can sail.'],
  },
  // Button's New House (Tidepool Cove, ?tidepoolcove=1): walk-scoped, so the card is the same at every start.
  tidepoolcove: {
    title: 'Button’s New House',
    preview: 'Button, a hermit crab, waits by his rock pool. His shell has got too tight.',
    done: ['Button has a new house, and a tiny crab has his old one.'],
  },
};

// The Long Dry: one card for all five territories, saying what is due on this walk (longdry/rules.js), or none. A chapter whose
// start is not in sight has a second line: where to go, in the place's own words.
const WHERE = /** @type {Record<string, () => string>} */ ({
  woods: () => phrase('longdry.card.where.woods'),
  river: () => phrase('longdry.card.where.river'),
  gorge: () => phrase('longdry.where.gorge'),
  pines: () => phrase('longdry.where.pines'),
  moor: () => phrase('longdry.where.moor'),
});
const LATER_WHERE = /** @type {Record<string, (() => string) | undefined>} */ ({ gathering: () => phrase('longdry.where.island'), dam: () => phrase('longdry.where.dam') });
const CAMP_WHERE = /** @type {Record<string, () => string>} */ ({
  woods: () => phrase('longdry.where.camp.woods'),
  river: () => phrase('longdry.where.camp.river'),
  moor: () => phrase('longdry.where.camp.moor'),
  pines: () => phrase('longdry.where.camp.pines'),
  gorge: () => phrase('longdry.where.camp.gorge'),
});
const longDryCard = (/** @type {string} */ place) => ({
  title: () => phrase('longdry.title'),
  preview: () => phrase('longdry.card.water'),
  /** @type {NonNullable<import('../types/placestory.js').StoryCardDef['lines']>} */
  lines(rec, state) {
    const now = soFarNow(); // a part under way says where she has got to
    if (now) return now;
    const due = dueOn(place, rec, state?.clanPick?.mine);
    // nothing here: where the story waits instead, if that is one place
    if (!due) { const next = longDryNext(state); return next ? [next.text] : null; }
    // where this place's chapter waits, in the world's own words
    const wait = due.kind === 'prologue' || due.kind === 'visit' ? WHERE[place] : due.kind === 'ceremony' ? CAMP_WHERE[place] : LATER_WHERE[due.kind];
    const where = wait ? [wait] : [];
    if (due.kind === 'visit') return [() => phrase('longdry.card.trust', due.trusted, due.left), ...where];
    return [() => phrase(/** @type {Record<string, string>} */ ({ prologue: 'longdry.card.water', gathering: 'longdry.card.gathering', dam: 'longdry.card.dam', ceremony: 'longdry.card.camp' })[due.kind]), ...where];
  },
});
for (const place of TERRITORIES) STORY_CARDS[place] = longDryCard(place);

// The Driftwood Raft's card, only with ?raft=1: so it is not in STORY_CARDS, and every reader asks cardsNow().
/** @type {import('../types/placestory.js').StoryCardDef} */
const RAFT_CARD = {
  title: 'The Driftwood Raft',
  preview: 'Something glints on a sandbar past the pier. On the south beach, old posts stick out of the sand.',
  soFar: (rec) => (rec.step >= 2
    ? ['The planks are on your raft.', 'Something still glints out on the sandbar.']
    : ['An old raft. It needs five things.', 'First, planks: there is driftwood along the water’s edge.']),
};
// Gaffer's Round-up's card, only with ?roundup=1: so it is not in STORY_CARDS, and every reader asks cardsNow(). (No `done` lines: when the
// round-up is told, the Farm's own card is back.)
/** @type {import('../types/placestory.js').StoryCardDef} */
const ROUNDUP_CARD = {
  title: 'Gaffer’s Round-up',
  preview: 'Gaffer the old sheepdog lies by his kennel and whines toward the hen run. There are no hens in it.',
  soFar: (rec) => [
    'Gaffer’s hips are stiff. You are his legs.',
    ...(rec.step >= 1 ? ['The gap in the hen run is mended.'] : []),
    ...(rec.step >= 2 ? ['Four hens are home. One more is still out.'] : []),
    ...(rec.step >= 3 ? ['All five hens are home, and a gust has let them out again.'] : []),
  ].slice(-3),
};
// Pocket and the Snow's card, only with ?pocket=1 (Snowville has no other story card).
/** @type {import('../types/placestory.js').StoryCardDef} */
const POCKET_CARD = {
  title: 'Pocket and the Snow',
  preview: 'A shy hare peeks out of a burrow in the fir wood, and is gone. She has never come out for anyone.',
  soFar: (rec) => [
    'Pocket the hare wants a friend, and only knows one game: hide, and be found.',
    ...(rec.step >= 1 ? ['Her paw prints lead to the pond.'] : []),
    ...(rec.step >= 3 ? ['You found her at the pond and by the snowman.'] : []),
    ...(rec.step >= 4 ? ['The little fox has woken. It follows you at a distance.'] : []),
  ].slice(-3),
};
// The Moonflower's card, only with ?teasel=1 (the Greenhouse's usual card is back once the flower has opened).
/** @type {import('../types/placestory.js').StoryCardDef} */
const MOONFLOWER_CARD = {
  title: 'The Moonflower',
  preview: 'A hedgehog waits beside a flower bud that has never opened.',
  soFar: (rec) => [
    'A hedgehog waits beside a flower bud that has never opened.',
    ...(rec.step >= 1 ? ['Teasel showed you the bud.'] : []),
    ...(rec.step >= 2 ? ['The bud has had a drink.'] : []),
    ...(rec.step >= 3 ? ['The bud is plump and trembling.'] : []),
  ].slice(-3),
  lines: (rec) => (rec?.done ? null : rec && rec.step ? MOONFLOWER_CARD.soFar?.(rec) ?? null : [MOONFLOWER_CARD.preview]),
};
// Zuri and the Golden Dust's card, on for everyone; ?savanna=0 turns it off. Walk-scoped (nothing is saved), so it is the same card at every start: the first lines, never a word about what is still to come.
/** @type {import('../types/placestory.js').StoryCardDef} */
const ZURI_CARD = {
  title: 'Zuri and the Golden Dust',
  preview: 'Something small and golden is hiding in the tall grass, and it is very good at keeping still.',
  lines: () => [ZURI_CARD.preview, 'Creep up softly, and you may make a friend.'],
};
// Burdock’s Long Sleep's card, on for everyone; ?hollow=0 turns it off. Walk-scoped (nothing is saved), so it is the same card at every start: the first lines, never a word about what is still to come.
/** @type {import('../types/placestory.js').StoryCardDef} */
const BURDOCK_CARD = {
  title: 'Burdock’s Long Sleep',
  preview: 'A round little hedgehog stands under an apple tree. Her cart is empty, and she is humming.',
  lines: () => [BURDOCK_CARD.preview, 'Hop beside a tree trunk, and see what falls.'],
  done: ['Burdock has her apples and a full pantry, and she hums.'], // (the story is walk-scoped and never saved as done; the line keeps the card's shape)
};
// Dottie Finds Her Herd's card (Bonebrook Valley), on for everyone; ?bonebrook=0 turns it off (read through the register's row, like the terraces'). Walk-scoped (nothing is saved): the first lines, never a word about what is still to come.
/** @type {import('../types/placestory.js').StoryCardDef} */
const DIGBY_CARD = {
  title: 'Dottie Finds Her Herd',
  preview: 'A mole in goggles has a map of old bones, but cannot see where they hide.',
  lines: () => [DIGBY_CARD.preview, 'Sniff the pale cliff, and dig where it glints.'],
  done: ['A shy long-neck has stepped out of the ferns.'], // (nothing is saved, so this slice never reaches it)
};
// Glim's Light's card (Lake and Fen at Dusk). Walk-scoped (nothing is saved), so it is the same card at every start: the first lines, never a word about what is still to come.
/** @type {import('../types/placestory.js').StoryCardDef} */
const GLIM_CARD = {
  title: 'Glim’s Light',
  preview: 'A very young firefly sits beside a paper lantern that will not light. She can only blink.',
  lines: () => [GLIM_CARD.preview, 'Meow softly, and a spark may answer.'],
  done: ['Every lantern along the boardwalk is lit, and Glim blinks her thanks.'], // (nothing is saved, so this slice never reaches it: the place has no usual card yet)
};
// Quilla and the Hiding Cloud's card, behind the terraces switch (src/terracesflag.js). Walk-scoped (nothing is saved), so it is the same card at every start: the first lines, never a word about what is still to come. The name Quilla was checked by a native speaker (2026-12-19).
/** @type {import('../types/placestory.js').StoryCardDef} */
const QUILLA_CARD = {
  title: 'Quilla and the Hiding Cloud',
  preview: 'A little bleat drifts down from the mist above the stairs, and a cloud keeps hiding the way.',
  lines: () => [QUILLA_CARD.preview, 'Climb the stairs and stand on the plank bridge, and see what the cloud does.'],
  done: ['Quilla is home with her family, and the mist has floated away.'], // (the story is walk-scoped and never saved as done; the line keeps the card's shape)
};
// Sahar and the Cracked Jar's card, only with ?dunes=1. Walk-scoped (nothing is saved), so it is the same card at every start: the first lines, never a word about what is still to come.
/** @type {import('../types/placestory.js').StoryCardDef} */
const SAHAR_CARD = {
  title: 'Sahar and the Cracked Jar',
  preview: 'Sahar’s water jar has cracked, and her caravan cannot leave.',
  lines: () => [SAHAR_CARD.preview, 'Follow the small paw prints in the sand.'],
  done: ['The jar is mended, and the caravan has gone on its way.'], // (nothing is saved, so this never shows; the line keeps the card's shape)
};
// Momo and the Cold Beacons' card, on for everyone (src/greatwallflag.js; ?greatwall=0 turns it off). Walk-scoped (nothing is saved), so it is the same card at every start: the first lines, never a word about what is still to come. FLAGGED: the name Momo (settled with a native speaker).
/** @type {import('../types/placestory.js').StoryCardDef} */
const MOMO_CARD = {
  title: 'Momo and the Cold Beacons',
  preview: 'Three beacons on a misty wall have gone cold, and the wall-keeper’s cat cannot climb all those stairs alone.',
  lines: () => [MOMO_CARD.preview, 'Climb the towers, and see what answers.'],
  done: ['The beacons burn, and Momo watches her wall glow.'], // (nothing is saved, so this never shows; the line keeps the card's shape)
};
/** @returns {Record<string, import('../types/placestory.js').StoryCardDef>} */
export const cardsNow = () => (raftOn() || roundupOn() || teaselOn() || pocketOn() || savannaOn() || hollowOn() || lakefenOn() || dunesOn() || greatwallOn() || storyRow('terraces') || storyRow('bonebrook') ? { ...STORY_CARDS, ...(raftOn() ? { seaside: RAFT_CARD } : {}), ...(roundupOn() ? { farm: ROUNDUP_CARD } : {}), ...(teaselOn() ? { greenhouse: MOONFLOWER_CARD } : {}), ...(pocketOn() ? { snowville: POCKET_CARD } : {}), ...(savannaOn() ? { savanna: ZURI_CARD } : {}), ...(hollowOn() ? { hollow: BURDOCK_CARD } : {}), ...(lakefenOn() ? { lakefen: GLIM_CARD } : {}), ...(dunesOn() ? { dunes: SAHAR_CARD } : {}), ...(greatwallOn() ? { greatwall: MOMO_CARD } : {}), ...(storyRow('terraces') ? { terraces: QUILLA_CARD } : {}), ...(storyRow('bonebrook') ? { bonebrook: DIGBY_CARD } : {}) } : STORY_CARDS);

const say = (/** @type {import('../types/placestory.js').StoryText} */ t) => (typeof t === 'function' ? t() : t);

// The card a story puts in place of the place's usual one, or null. `on`: the story runs on this walk (a walk alone).
/** @param {string} place @param {{ placeStories?: import('../types/placestory.js').PlaceStories, clanPick?: { mine?: string | null } } | null | undefined} state @param {boolean} on */
/**
 * The world map card's teaser for a place (src/ui/placeteaser.js): its story's title and opening line, never a word about
 * what is still to come. A finished story has its title and no line. null: no story there, or none yet (a card whose
 * `lines` give nothing, the Long Dry before it begins).
 * @param {string} place
 * @param {{ placeStories?: import('../types/placestory.js').PlaceStories, clanPick?: { mine?: string | null } } | null | undefined} state
 */
export function placeTeaser(place, state, cards = cardsNow()) {
  const card = Object.hasOwn(cards, place) ? cards[place] : null;
  if (!card) return null;
  const rec = begunOrNone(state?.placeStories?.[PLACE_STORIES[place]?.record ?? place]); // (a record of only a watched scene is no record)
  if (card.lines && !card.lines(rec, state)) return null;
  return { title: say(card.title), line: rec?.done ? null : say(card.preview), finished: !!rec?.done };
}

/** @param {string} place @param {import('../types/save.js').State | null | undefined} state @param {boolean} on */
export function placeStoryCard(place, state, on, cards = cardsNow()) {
  const card = on && Object.hasOwn(cards, place) ? cards[place] : null;
  if (!card) return null;
  const rec = begunOrNone(state?.placeStories?.[PLACE_STORIES[place]?.record ?? place]);
  const lines = card.lines ? card.lines(rec, state) : rec?.done ? card.done : rec && (rec.step || rec.flags) ? card.soFar?.(rec) ?? [card.preview] : [card.preview];
  return lines ? { title: say(card.title), lines: lines.slice(0, 4).map(say), finished: !!rec?.done } : null;
}

// Everything couch play says, in one lazy file. The lines join the phrase table
// (src/clanphrases.js, addPhrases) when the chunk arrives, so none of it is in
// the start-up download; they go through phrase() like every other line, so a
// word set's own PHRASES still wins (the everyday set reads the same today).
// ⟦tokens⟧ are button pictures (src/tv/glyphs.js), never a button's name, so
// one line serves a PlayStation pad and an Xbox pad. No "Player 1/2": cats are
// called by their names. Both sets are checked by test/coopwords.test.js.
import { addPhrases } from '../clanphrases.js';

export const LINES = Object.freeze({
  'coop.join': 'Press ⟦jump⟧ on a second controller to play together',
  'coop.joined': (/** @type {string} */ name) => `${name} is here too!`,
  'coop.ready.join': 'Two players? Press ⟦jump⟧ on the second controller to join.',
  'coop.ready.in': (/** @type {string} */ a, /** @type {string} */ b) => `${a} and ${b} are both in.`,
  'coop.ready.swap': 'Second player: press ⟦photo⟧ to swap cats.',
  'coop.leavehint': 'Hold ⟦select⟧ to take a break from the walk.',
  'coop.hints.one': (/** @type {string} */ name) => `${name}: ⟦move⟧ walk · ⟦jump⟧ jump · ⟦interact⟧ do it · ⟦pause⟧ pause`, // cat one's pad is the walk's own: its words are the one-player strip's
  'coop.hints.two': (/** @type {string} */ name) => `${name}: ⟦move⟧ walk · ⟦jump⟧ pounce · ⟦interact⟧ pick up · ⟦pause⟧ pause · hold ⟦select⟧ step out`,
  'coop.notready': 'Two cats do not play here yet',
  'coop.waiting': 'The second controller is ready',
  'coop.lost.title': (/** @type {string} */ name) => `${name}'s controller went to sleep.`,
  'coop.lost.hint': 'Press any button on it to wake it up.',
  'coop.lost.wait': 'Wait for it',
  'coop.lost.without': 'Play without it',
  'coop.hophint': 'Hold ⟦dpad⟧ down to hop to your friend',
  'coop.following': (/** @type {string} */ name) => `${name} is trotting over`,
  'coop.found': (/** @type {string} */ name, /** @type {string} */ what) => `${name} found ${what}`,
  'coop.foundboth': (/** @type {string} */ what) => `You both found ${what}`,
  'coop.edge': (/** @type {string} */ name) => `${name} is out of sight`,
  'coop.pick': (/** @type {string} */ what) => `⟦interact⟧ pick up ${what}`,
  'coop.carry': (/** @type {string} */ what) => `⟦interact⟧ carry the ${what}`,
  'coop.drop': (/** @type {string} */ what) => `⟦interact⟧ put the ${what} down`,
  'coop.onecan': (/** @type {string} */ name) => `${name} can do this`, // what only cat one's body can do (src/coop/acts.js)
  'coop.dig': '⟦interact⟧ dig it up',
  'coop.sniffed': 'You smell something… follow the paw prints!',
  'coop.nosniff': 'Nothing on the breeze.',
  'coop.tally': (/** @type {number} */ n) => (n === 1 ? 'Together you found 1 thing!' : `Together you found ${n} things!`), // one shared count: both cats, both word sets
  'coop.left': (/** @type {string} */ name) => `${name} waves goodbye.`,
  'coop.groomhint': (/** @type {string} */ name) => `⟦dpad⟧ left to groom ${name}`,
  'coop.groomed': (/** @type {string} */ a, /** @type {string} */ b) => `${a} and ${b} groom each other 🫧`,
  'coop.tagstart': (/** @type {string} */ by, /** @type {string} */ other) => `${by} tagged ${other}! Pounce back! 🐾`,
  'coop.tagdone': (/** @type {string} */ a, /** @type {string} */ b) => `${a} and ${b} play tag! 🏃`,
  'coop.seat.rover.in': 'hop in Dot', // cat two's seat in Dot (src/coop/seatmoon.js); the pad glyph is put in front by the couch walk
  'coop.seat.rover.out': 'hop out',
  'coop.seat.seal.on': 'ride the seal', // cat two on a swimming seal (src/coop/seatreef.js)
  'coop.seat.seal.off': 'hop off the seal',
  'coop.seat.seal.tip': 'Hold on tight!',
  'coop.seat.seal.end': 'Wheee! That was a splashy ride!',
  'coop.seat.seal.find': 'You rode a seal! It paddled you round the reef.',
  'coop.seat.pillion.on': 'hop on behind', // cat two on the back of cat one's ride (src/coop/seatpillion.js)
  'coop.seat.pillion.off': 'hop off',
  'coop.seat.pillion.tip': 'Hold on!',
  'coop.seat.pillion.end': 'The ride is over. Hop down!',
  'coop.ride.on': '⟦jump⟧ hop on the ride', // what cat two's jump does at a fair ride (src/coop/rides.js reach), said before it is pressed
  'coop.ride.off': '⟦jump⟧ hop off the ride',
  'coop.ride.up': '⟦jump⟧ hop up',
  'coop.ride.slide': '⟦jump⟧ slide down the helter-skelter',
  'coop.ride.wait': 'The slide is busy: wait a moment',
  'coop.fightstart': (/** @type {string} */ name, /** @type {string} */ other) => `${name} takes the fight, and ${other} sits and cheers!`,
});

addPhrases(LINES);

// The short lines a press answers with (docs/superpowers/specs/2026-12-12-every-press-answers-design.md, section 2.1). They join the
// phrase table (src/clanphrases.js, addPhrases) when the answers chunk arrives, so start-up does not carry them, and they go through
// phrase() like every line, so a word set's own PHRASES still overrides one. They are not in the table's main list: the series-words
// snapshot records that list, and these are our own everyday words (no family word; test/bundlewords.test.js reads them).
// Ids are letters between dots only.
import { addPhrases } from '../clanphrases.js';

export const ANSWER_WORDS = Object.freeze({
  'answer.accept.quest': 'Quest taken.',
  'answer.success.quest': 'Quest done!',
  'answer.notyet.quest': 'Not yet: keep looking.',
  'answer.accept.patrol': 'Off together!',
  'answer.notyet.patrol': 'Not yet: one walk at a time.',
  'answer.success.bye': 'Bye for now.',
  'answer.notyet.bye': 'Not with this one.',
  'answer.success.tip': 'Over it goes!',
  'answer.notyet.tip': 'Already down.',
  'answer.success.gnome': 'The gnome is down!',
  'answer.use.boop': 'Waiting for a boop back.',
  'answer.success.boop': 'A boop!',
  'answer.look.kitten': 'A tiny mew… nothing here.',
  'answer.success.kitten': 'The kitten trusts you!',
  'answer.success.nuzzle': 'A nuzzle!',
  'answer.use.pounce': 'Pounce!',
  'answer.accept.errand': 'Off we go!',
  'answer.accept.challenge': 'Challenge accepted!',
  'answer.look.boat': 'The boat wants the right key.',
  'answer.look.away': 'Put away.',
  'answer.success.sail': 'Off it sails!',
  'answer.notyet.boatkey': 'Not yet: the boat needs its key first.',
  'answer.notyet.key': 'Not that key: try the other one.',
  // slice 3: the other stories (Neighborhood, Roofs, Seaside, Venice)
  'answer.take.thing': 'Got it.',
  'answer.take.sand': 'The sand is cleared away.',
  'answer.take.cord': 'Got the cord.',
  'answer.take.bell': 'Got the bell.',
  'answer.swap.thing': 'Swapped for this one.',
  'answer.give.back': 'Back where it was.',
  'answer.give.nest': 'The nest gets a soft new thing.',
  'answer.give.show': 'The mouse has a good look.',
  'answer.give.foil': 'The foil flashes in the light.',
  'answer.give.bell': 'The bell is hung up in the loft.',
  'answer.give.eyepiece': 'The eyepiece fits the telescope.',
  'answer.give.plank': 'The plank is on the raft.',
  'answer.give.bellhang': 'The bell hangs on its hook.',
  'answer.notyet.wet': 'Too wet, or too big: it comes straight back.',
  'answer.notyet.foil': 'Not in the shade: find a bright spot.',
  'answer.use.tug': 'The sock shivers.',
  'answer.use.gondola': 'All aboard the gondola!',
  'answer.look.thread': 'A loose strand of wool.',
  'answer.look.drag': 'A line dragged through the dirt.',
  'answer.success.cock': 'The weathercock is set!',
  'answer.success.raft': 'The raft is ready!',
  'answer.success.lamp': 'The lamp is lit.',
  'answer.notyet.venice': 'Not yet: try something else.',
});

addPhrases(ANSWER_WORDS);

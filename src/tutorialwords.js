// Every sentence of the guided first walk, the hints, the goals' "how" lines
// and the home screen's "next thing" line, in one table. Nothing else holds
// tutorial text (design: .claude/plans/guided-first-walk-design.md, 2026-11-15).
//
// Pure: no DOM, no THREE; its one import is the door to the word sets
// (wordset.js, a leaf), since 2026-11-18. Each line has a touch form and a
// keyboard form (the same words where the design gives only one), and may
// carry {slots} the caller fills. The words are neutral: they read the same
// whether or not the book-series wording is on, so none of them names a
// group, a rank or an outsider. Names of places, things to wear and ranks
// arrive through the slots from the game's own name tables.
//
// line() gives PLAIN TEXT. A slot may hold a name a player typed, so a caller
// sets the result as text (textContent) or escapes it (escapeHtml), never as
// HTML.
import { words } from './wordset.js';
import { IS_FAMILY } from './familyflag.js';
import { tvState, padText, padFix } from './tvseam.js';

const same = (s) => Object.freeze({ touch: s, keys: s });
const two = (touch, keys) => Object.freeze({ touch, keys });

// The slots the code fills. tutorialwords.test.js checks every {slot} in the
// table is one of these.
export const SLOTS = Object.freeze(['name', 'place', 'place2', 'place3', 'thing', 'n', 'rank']);

export const WORDS = Object.freeze({
  // ---- The start of a touch walk (walk.js TOUCH_START_HINT) ----------------
  'start.touch': same('Push the circle to walk. Drag to look around.'),

  // ---- Hints (design section 4), keyed hint.<id>; src/hints.js has the rules
  'hint.roofs': same('Follow the white pigeon up onto the roofs!'),
  'hint.market': same('Wait till they turn around…'),
  'hint.house': same('Explore every floor, from the attic to the cellar!'),
  'hint.lighthouse': same('Follow the stairs up to the big lamp!'),
  'hint.greenhouse': same('The gardener lost some seeds. Can you find them?'),
  'hint.reef': same('Someone small waits near the ladder. Say hello!'),
  'hint.garden': same('Your other cats rest here.'),
  'hint.look': two('Drag here to look around.', 'Move the mouse to look around.'),
  'hint.creep': two('{name} is shy. Push the circle gently to creep.', '{name} is shy. Hold Shift to creep.'),
  'hint.jump': two('Tap the paw to jump up.', 'Press Space to jump up.'),
  'hint.float': two('Hold the paw to swim up.', 'Hold Space to swim up.'),
  'hint.hop': two('Tap the paw again to hop down.', 'Press Space again to hop down.'),
  'hint.photo': two('Tap 📷 to take a photo.', 'Press C to take a photo.'),
  'hint.frame': two('Point at an animal. Tap the screen.', 'Point at an animal. Click.'),
  // The found yarn ball (controls review, 2026-11-19): no button, no key.
  'hint.yarn': same('A yarn ball! Run into it to bat it.'),
  'hint.bat': same('Run into the ball to bat it.'),
  'hint.yarn-carry': same('Put it down to play.'),
  // T used to throw the yarn; a keyboard player's first few presses after
  // the change get this as a toast (main.js), never as a bubble.
  'hint.tkey': same('Yarn balls lie around now. Find one! 🧶'),
  // A twinkling find (found outfits), the line after keeping it, and the map.
  'hint.find': same('Something is twinkling! Go and see.'),
  'hint.find-kept': same('It\'s yours to keep! Change clothes in Dress up.'),
  'hint.map': two('Tap a place to see it. Pinch to zoom.', 'Click a place to see it. Scroll to zoom.'),
  'hint.call': two('Tap 😺 to call a cat over.', 'Press V to call a cat over.'),
  'hint.sniff': same('You smell something! Follow the paw prints.'),
  'hint.box': same('Walk into the box and stop.'),
  'hint.help': two('Someone needs help. Walk up and tap the button.', 'Someone needs help. Walk up and press E.'),
  'hint.hiss': same('{name} is cross today. Try again next time.'),
  'hint.dog': same('That is the dog\'s garden. Walk round it.'),
  'hint.swim': same('You can swim! Walk to the bank to climb out.'),
  'hint.swim.paddle': same('You can paddle here! Deep water needs Sea Legs.'), // the same hint, for a cat without Sea Legs (game/tips.js)
  'hint.carry': same('You can carry it home. Or put it down.'),
  'hint.home': two('Tap ⏸ when you want to go home.', 'Press Esc when you want to go home.'),
  'hint.chat': two('Tap 💬 to say something.', 'Press Enter to say something.'),
  'hint.rival': same('This land is theirs. You can come back another way.'),
  'hint.stranger': same('A stranger is on your land. You choose: chase or leave.'),

  // ---- Goals' "how" lines (design section 5), keyed how.<goal id> ----------
  'how.spot-critters': same('Walk near a bird, a mouse or a squirrel.'),
  'how.collect': two('Find something shiny. Tap the button.', 'Find something shiny. Press E.'),
  'how.tip-things': two('Walk up to a pot or a bin. Tap the button.', 'Walk up to a pot or a bin. Press E.'),
  'how.greet-cats': two('Walk up to a cat. Tap the button.', 'Walk up to a cat. Press E.'),
  'how.take-photos': two('Tap 📷. Point at an animal. Tap the screen.', 'Press C. Point at an animal. Click.'),
  'how.get-scratches': two('Find a person. Tap the button.', 'Find a person. Press E.'),
  'how.yarn-play': same('The yarn ball is {place}. Bat it 4 times.'),
  'how.dig-treasure': same('Stand still to sniff. Follow the paw prints. Dig!'),
  'how.box-sit': same('Walk into a cardboard box and stop.'),
  'how.scenic-spots': same('Go to a ☆ on the map.'),
  'how.pounce-play': two('Creep close. Then tap the paw.', 'Hold Shift to creep close. Then press Space.'),
  'how.house-wing': same('Visit the rooms past the parlour. Lie in a sunny patch.'),

  // ---- The home screen's "next thing" line (design section 6) --------------
  // src/ui/nextthing.js has the rules; the number is the rule's. A line that
  // names a tap says Click on a desktop (owner, 2026-11-20).
  'home.present': two('Tap the present! 🎁', 'Click the present! 🎁'),             // 1
  'home.first': two('A friend is waiting outside. Tap Explore!', 'A friend is waiting outside. Click Explore!'), // 2
  'home.part': two('{name} has more to show you. Tap Explore!', '{name} has more to show you. Click Explore!'), // 3
  'home.pick': same('The wild cats have seen you. Pick your home!'),            // 4
  'home.camp': same('Your new home is {place}. Go and see your camp!'),         // 5
  'home.way': same('The way to your home starts in {place}.'),                  // 6
  // The first week (?firstweek=1, ui/firstweek.js), between 6 and 7. "-buy": the tap opens the place for {n}.
  'home.week.park': same('Something new to sniff: go and explore {place}!'),
  'home.week.park-buy': same('Open {place} for {n} 🐾 and go and explore!'),
  'home.week.job': same('Someone needs a paw in {place}. Go and help!'),
  'home.week.market': same('Smell that cheese? Go and see {place}!'),
  'home.week.market-buy': same('Open {place} for {n} 🐾 and go to market!'),
  'home.week.story': same('A story is waiting in {place}. Go and find out!'),
  'home.week.find': same('Something to wear is hiding out there. Look for a twinkle!'),
  'home.opens': same('Explore here again to open {place}!'),                     // 7
  'home.opens-two': same('Explore here again to open {place} and {place2}!'),         // 7, two to buy
  'home.opens-three': same('Explore here again to open {place}, {place2} and {place3}!'), // 7, three to buy
  'home.wear': two('You have enough for the {thing}. Tap Dress up!', 'You have enough for the {thing}. Click Dress up!'), // 8
  'home.wish': same('{name} has a wish! Open your den.'), // 8, above the wear
  'home.feed': same('Feed {name} again: {n} of 6.'),                            // 9
  'home.nearly': same('{n} more 🐾 and the {thing} is yours.'),                 // 10
  'home.den': same('{name} is waiting in your den.'),                           // 11
  'home.rank': same('{n} 🐾 more to become a {rank}.'),                         // 12
  // Not in the design: rule 12 has nothing to count once the last rank is
  // reached, and the line is "always exactly one".
  'home.top': same('Your cat is ready to explore.'),
  // Rule 3 before the guide's name is known.
  'home.part-friend': two('Your friend has more to show you. Tap Explore!', 'Your friend has more to show you. Click Explore!'),

  // ---- The guided first walk (design section 3). Step 3 of the build shows
  // these; they are here so the walk holds no text of its own. --------------
  'guide.walk': two('Push the circle to walk.', 'Press the arrow keys to walk.'),
  'guide.walk-more': two('Put your thumb on the circle. Slide it up.', 'The arrow keys are next to the letters.'),
  'guide.go': same('Walk to {name}.'),
  'guide.hello': two('Tap the button to say hello.', 'Press E to say hello.'),
  'guide.hello-other': same('Nice! Now say hello to {name}.'),
  'guide.fish': two('{name} is hungry. Tap the button again.', '{name} is hungry. Press E again.'),
  'guide.follow': same('Follow {name}!'),
  'guide.pick-up': two('Tap the button to pick it up.', 'Press E to pick it up.'),
  'guide.pounce': two('Tap the paw to pounce!', 'Press Space to pounce!'),
  'guide.done': same('You did it! {name} is your friend now.'),
  'guide.home': two('Tap ⏸ when you want to go home.', 'Press Esc when you want to go home.'),
  'guide.summary-first': same('Your first trip! ⭐'),
  'guide.summary-friend': same('New friend: {name} ♡'),
  'guide.summary-gift': same('A gift from {name}: +20 🐾'),
  'guide.skip': same('Skip the lesson'),
  'guide.replay': same('Do the first lesson again'),
  'guide.replay-set': same('The first lesson comes on your next street trip.'),
  // The "Ready?" card on a keyboard player's very first walk: one line, not
  // the whole list (the pause card keeps the list).
  'ready.keys': same('Arrow keys to walk'),

  // ---- The first walk on home land (design section 7), for step 4 ----------
  'camp.follow': same('Follow {name} to your camp.'),
  'camp.here': same('This is your camp. Say hello to everyone!'),
  // With nobody to lead (a walk together, or no cat free to wait).
  'camp.trail': same('Follow the paw prints to your camp.'),
  // The distance pill's words; the metres follow.
  'camp.pill': same('Your camp 🏡'),

  // ---- Settings -------------------------------------------------------------
  'settings.tips': same('Show tips'),
  // A game controller was plugged in (gamepad.js).
  'pad.connected': same('Controller connected 🎮'),
  // TV mode (src/tv/): the Sound & controls switch is drawn before the chunk
  // loads, so these three are the only TV words start-up carries. The rest are
  // in the chunk (src/tv/padwords.js).
  'pad.settings.tv': same('TV mode'),
  'pad.settings.tv-note': two('Big text for the sofa.', 'Big text for the sofa. Full screen: ⌃⌘F.'),
  'pad.settings.tv-failed': same('TV mode could not load. Try again later.'),
  // Play and speed reports (docs/telemetry.md): the one Settings switch for everything sent, its note and the Copy report button.
  'settings.crash-upload': same('Send play and speed reports'),
  'settings.crash-upload-note': same('No names or codes. Speed, crashes and what gets used.'),
  'settings.crash-copy': same('Copy report'),
  'settings.crash-copied': same('Report copied 📋'),
  'settings.crash-copy-hint': same('Touch and keep the text, then choose Copy.'),
  // The grown-ups' sheet: which edition this build is and whether cloud saves are in it.
  'grownups.build-public-on': same('Edition: Public · Cloud saves: on'),
  'grownups.build-public-off': same('Edition: Public · Cloud saves: off (not set up)'),
  'grownups.build-family': same('Edition: Family · Cloud saves: off (private edition)'),
  // Performance log (src/perflog.js): kept on this device, copied out by hand.
  'settings.perf-note': same('How smooth the game runs on this device.'),
  'settings.perf-show': same('Performance log'),
  'settings.perf-copy': same('Copy log'),
  'settings.perf-clear': same('Clear'),
  'settings.perf-copied': same('Log copied 📋'),
  'settings.perf-cleared': same('Log cleared'),
  'settings.perf-empty': same('Nothing recorded yet. Play a walk and look again.'),
  // Shown only after a save write has failed; names no group or rank, so both sets share it.
  'settings.save-failed': same('This device could not save. Free up space, then play again.'),
});

export function hasLine(id) {
  return typeof id === 'string' && Object.hasOwn(WORDS, id);
}

// line(id, { touch, name, place, … }) -> the sentence as plain text, or ''
// for an id the table does not hold. A slot the caller did not fill is left
// out (the test pins that every caller fills its slots).
//
// A word set may carry lines of its own (LINES in wordset.js, keyed by these
// ids, each with a touch and a keys form): that set's line is said in place of
// this table's. The family's set has none, so every line is this table's.
//
// With TV mode on and the pad the last input, a line with a pad form says that
// form (src/tv/padwords.js): button words, plain symbols by default. A caller
// that can draw pictures (the hint pill) passes glyph: true and gets the
// ⟦tokens⟧ to hand to padHtml().
export function line(id, { touch = false, glyph = false, ...slots } = /** @type {any} */ ({})) {
  if (!hasLine(id)) return '';
  if (tvState.input === 'pad' && tvState.padLine) {
    const p = /** @type {(id: string, slots?: object) => string | null} */ (tvState.padLine)(id, slots);
    if (p) return glyph ? p : padText(p);
  }
  const own = words().LINES;
  const entry = own && Object.hasOwn(own, id) ? own[id] : WORDS[id];
  const form = touch ? entry.touch : entry.keys;
  const out = form.replace(/\{(\w+)\}/g, (_, k) => (Object.hasOwn(slots, k) && slots[k] != null ? String(slots[k]) : ''));
  // A pad is the input and this line has no pad form of its own: the net names its button for any key it says.
  if (tvState.input === 'pad' && tvState.fix) { const f = padFix(out); return glyph ? f : padText(f); }
  return out;
}

// Both forms at once, for a place that draws the two and lets the page's
// touch mode pick (the goals' "how" line).
export function bothForms(id, slots = {}) {
  return { touch: line(id, { ...slots, touch: true }), keys: line(id, { ...slots, touch: false }) };
}

/** The Advanced settings line: which edition this is and whether cloud saves are in it. */
export function editionLine(/** @type {boolean} */ cloudOn) {
  return line(IS_FAMILY ? 'grownups.build-family' : cloudOn ? 'grownups.build-public-on' : 'grownups.build-public-off');
}

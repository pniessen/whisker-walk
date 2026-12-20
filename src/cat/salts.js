// THE CAT-LIFE CHANNEL SALTS, all in one table (review 2026-12-10 cat motion set, finding F3). A salt picks a channel of a
// cat's seeded timers (idlelife.js slotEvent, drift): two motions on one salt get the same slots and values, so they fire in
// the same seconds. No two may be equal, and every slotEvent or drift call in src/cat takes its salt from here
// (test/idlelife.test.js pins both). A new motion adds a named row, with a free number.
//
// Numbers claimed by designs that are not built (docs/superpowers/specs/*-cat-motion-*, checked 2026-12-10; "open PR" = the
// design was not merged then). Move a number from this list into the table when its motion is built.
//   161        round 1, meerkat peek
//   162        round 1, sunny roll
//   170        round 4, tail wrapped round the paws
//   191        round 7, back wriggle's drift channel (190, the shared rest event, is built first by the sploot: `rest` below)
//   190-192    round 8 (knead, paw-bat, sploot): moved: free numbers start at 300 (the knead is built, and takes no salt; the sploot's 300, 301 are built)
//   190-192    kitten design (open PR): clashes with round 7's 190 and 191, so it must move too
//   195        elder-cat design (open PR)
//   240        round 6, chatter (built: chatter)
//   251        round 9, tail tap (250 is built: tailTap; 251 only if a second coin is needed)
//   270, 280   snow paws design (open PR), cold paw and shiver (a drift channel would be the next number up)
//   271        round 10 design (open PR): a drift channel for the cold paw would clash with it
//   310, 311   round 8 as revised (open PR), paw-bat
//   310        stair-descent design: clashed with the paw-bat, so it was built on 360 (stairHop)
// Taken since: 190 (rest, the shared rest event, built with the sploot), 300, 301 (sploot, splootDrift), 322 (listenPaw), 323 (trotSkip), 324 (tailUp, the tail-up approach, built), 325 (headBunt),
// 326 (sleepNod, the sleepy nod before the nap, built), 328 (airSniff, round 10, built: 271 clashes with a drift channel), 330 (swimBob, round 2's swim bob, built:
// 323 went to trotSkip on main), 340 (napEar, round 3's sleep swivel, built), 270 (coldPaw, the cold paw in Snowville, built). Any new design takes a free number above that (other queued jobs claim 342 and 355 among others: read the open briefs first).
export const SALTS = Object.freeze({
  // idlelife.js
  breath: 11, blink: 23, earL: 37, earR: 41, glance: 53, curl: 67, root: 71, twitch: 83, shift: 97, rate: 101, sneeze: 109, scratch: 150, napEar: 340,
  // askpet.js
  askTilt: 131, askPaw: 137,
  // taillife.js: the swish's drift, and the stalk flick
  tailSwish: 211, tailFlick: 212,
  // tailtap.js: the impatient tail tap
  tailTap: 250,
  // listenpaw.js: which job cues lift her paw, and which paw
  listenPaw: 322,
  // headlife.js: the glance at something, and the drift of the head's roll in it
  headGlance: 227, headRollDrift: 228,
  // tailchase.js: when she chases her tail
  tailChase: 157,
  // doubletake.js: which surprises get the double-take (261 is kept for a drift channel)
  doubleTake: 260, doubleTakeDrift: 261,
  // flankrub.js: the window the rub may start in, and the drift of how far she leans
  flankRub: 180, flankRubSize: 181,
  // headtilt.js: the curious tilt's slot
  headTilt: 160,
  // peekmotion.js: the meerkat peek's event slot
  peek: 161,
  // sunnyroll.js: the sunny roll's shared rest event
  sunnyRoll: 162,
  // tailwrap.js: the sitting tail round the front paws
  tailWrap: 170,
  // watchtip.js: which glances swing the tail's tip, and the drift of the swing's size
  watchTip: 320, watchTipDrift: 321,
  // coldlife.js: the paw lifted off the snow
  coldPaw: 270,
  // swimpose.js: the size of a cat's own swimming head bob (330: 323 went to trotskip on main; 329 failed the seed-spread pin)
  swimBob: 330,
  // headlife.js: which approaches to a friend are made tail up (324: 323 is trotSkip's on main, per the cat-motion renumber review)
  tailUp: 324,
  // airsniff.js (slotted in idlelife.js): 328, as the cat-motion renumber plan says (322 is listenPaw's)
  airSniff: 328,
  // sploot.js: the shared rest event (round 7's slot, built here first), the sploot's own look, and the drift of its hind legs
  rest: 190, sploot: 300, splootDrift: 301,
  // pawbat.js: the paw-bat's slot and drift channel for the second bat
  pawBat: 310, pawBatDrift: 311,
  // trotskip.js: the coin per set-off, and each cat's hop height
  trotSkip: 323,
  // headbunt.js: which glances at a close friend get a head-bunt (325: listenpaw took 322 on main)
  // sleepnod.js: which sits nod (322 was listenpaw on main; 326 per the cat-motion renumber review)
  sleepNod: 326,
  headBunt: 325,
  // liplick.js: the coin for a meal's lick
  lick: 333,
  // chatter.js: the armed window for a chatter at a bird (240, claimed by the round 6 design; 360 went to stairHop)
  chatter: 240,
  // stairclimb.js: the coin for the hop off the last step of a descent (and her strength, on another index)
  stairHop: 360,
  // elderstretch.js: the lying stretch's event slot while napping
  elderStretch: 195,
  // kitnap.js: the coin for the sleepy topple (kitten motion, round 7)
  kitNap: 362,
  // jumppose.js: the look over edge's seed coin
  lookOverEdge: 341,
  // kittumble.js: the kitten pounce tumble's event
  kitTumble: 361,
  // idlelife.js: the yawn's slot
  yawn: 350,
});

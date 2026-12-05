# Player guidance: the standard

Date: 2026-12-03. Applies to every place story, job place, place job and villager quest, and to any new one.
The audit that measured the game against this standard is `docs/guidance-audit-2026-12.md`.

## The problem

We know the whole arc of every story, and the child does not. She has to know what to do next without the surprise
being spoiled and without being told so often that she stops reading. A run of toasts that say "do this next" is the
weak answer: it is simple, it repeats, and children learn to ignore it. The strong answer is to build the way to the next
chapter into the world, so that what she sees and hears leads her there.

## The rule

**Want before path, path before help, help before words.** Never put in text what the world can show.

1. **Want.** She wants something before she knows how to get it: a crab in a cracked shell, a lantern still dark, a
   kitten mewing from a ledge.
2. **Path.** The world leads her toward it: light, sound, a creature that goes ahead and waits.
3. **Help.** Only if she is stuck: her own cat notices something.
4. **Words.** Only when she asks.

## The five layers

Use each layer only when the one above it has failed. A step that needs layer 5 to be understood is a design bug in that
step, not a missing toast.

| Layer | What it is | Whisker Walk tools that already do it |
|---|---|---|
| **1. The world shows the goal** | The goal can be seen before the path to it. Characters act out what they want; they do not say it. | The place jobs' opening glimpse: a 3-second camera drift that ends where the job ends (`src/jobs/glimpse.js`, `glimpselive.js`). The Reef's next lantern coral "breathes" (`src/world/reefhouse.js:225-241`). The Greenhouse's thirsty pots wear a small cloud. The Lighthouse mother cat paces and stares at the shore. |
| **2. The path pulls** | Something on the way draws her on: a trail, a bird that flies ahead and waits, a sound from that side, a light. | Positional cue sounds, panned and fading with distance (`src/jobs/cuesound.js`). The Rooftops birds perch at both ends of every move (`src/world/roofsflock.js`). The jobs' light shaft, call rings and stair glow (`src/jobs/fx.js`). Lamps that light along the next passage in the Crystal Cave (`src/world/crystalwing.js:205-219`). |
| **3. The cat notices** | Only when she is stuck: her cat's ears turn, its head looks, and it takes a few steps that way. | The help ladder (`src/jobs/ladder.js`, `ladderlive.js`): rung 1 after 40 s without progress (ears and head toward the clue, the beacon pulses, the cue sound gets louder); rung 2 after 90 s with the stick idle (the cat trots 3.5 m toward the goal). The hooks are generic: `session.notice` and `session.autoTrot` in `src/game/avatar.js`. |
| **4. A picture thought** | A bubble with an icon and no words. | The story characters' emoji bubbles (Pip, Marlo, Lumi, Mossy, Tilly, Nutmeg). |
| **5. Words** | Only on request. | The "Story so far" card (`src/ui/storycard.js`, `storycardwords.js`; spec `docs/superpowers/specs/2026-11-28-story-cards-design.md`). Rung 3 of the help ladder is the "asking" rung, but it answers with a scent trail, not words. |

Asking is a real action, and every story and job must have one. Today there are three ways to ask: meowing (the stories),
the sniff key or tapping the job box (the jobs), and opening the story card. Asking should give layer 2 or 3 help first
(a trail, the cat trotting) and words only if she asks again.

## Every finished step changes the world, and the change points at the next step

A finished step is a moment, not a tick in a counter. The world answers, and the answer leans toward what comes next.

- Good: in the Crystal Cave, setting a spark stone lights the lamps along the passage to the next hall
  (`src/world/crystalwingplan.js:62-63`). The reward is also the signpost.
- Good: ringing the Treehouse bell lights strings of lights along the rope bridges.
- Missing: in the Jungle, putting the mango on the table lights a halo on the table, and nothing points to the bananas
  across the river. The next item should flare once, and a chime should sound from its direction.
- Wrong: on the Moon, waking Pip makes him lead to the dome while the first power cell is on the ridge
  (`src/world/moonpip.js:217`). A change that points the wrong way is worse than no change.

## One visual language, taught once and used everywhere

A child learns a sign once and trusts it everywhere. Today the same look means different things in different places
(the audit lists 13 clashes). The set below keeps what already works and gives each meaning one look.

| Meaning | One look | Notes |
|---|---|---|
| **Matters to a story or job** | Warm-white four-point sparkle, `0xfff2c8` (`src/jobs/sparkle.js`). | Story items (Marlo's shells, the spark stones, the fruit, candles and letters) switch to this sparkle; their six separate glint sprites go. |
| **A find (optional treasure)** | Gold, but round, not a four-point star. | Today the finds' twinkle is also a four-point star (`src/foundwear/display.js:243-270`), which makes a treasure look like a story item. |
| **Go here** | One warm light column, `0xffe08a` (`src/jobs/fx.js` shaft). | Shown at help-ladder rung 1 or when asked, never always on. The Moon's gold column and the quests' violet column use this look too. |
| **Do it here** | A soft pool of light on the ground (`lightpool`). | |
| **You can jump from here** | The Rooftops' amber take-off glow, `0xff8a2c` (`src/world/roofsparts.js:331`). | |
| **Needs a skill** | The take-off glow plus the skill's own badge emoji floating over it (🏹 Long Leap). | Today a gated gap looks exactly like an open one (`src/world/roofsplan.js:399-401` against `:334-335`). |
| **Follow me** | A creature that goes ahead, stops, looks back and waits. | The Rooftops birds and the jobs' follow kind already do this; the story characters do not. |
| **Someone is calling** | Pale call rings from a creature (`callring`). | |
| **You'll be seen** | The watcher's view cone, in a cool colour. | Today it is gold (`0xffd166`), next to the gold "do it here" pool. |
| **Help trail** | Paw prints in the sparkle's warm white. | Twitchy Nose's yellow trail keeps its own colour, because it belongs to a skill. |

Teach it once, in the guided first walk (`src/tutorial.js`): the guide cat already walks ahead and waits. Add one sparkle
on the treasure it leads to. After that, no other teaching is needed.

Keep emoji apart as well. A job's step stamp must not use a skill badge's emoji (today 🧗, 👃 and 🎪 are both).

## Not too obvious

- **Help comes only after time without progress.** Progress means getting 3 m closer to the goal, or any step event
  (`src/jobs/ladder.js:55`). The clock pauses while she rides, rests or is in a card.
- **A child who is exploring is never nagged.** Moving, climbing, chasing a butterfly or taking photos is not being
  stuck. Rung 2 waits until the stick is idle (`ladder.js:70`).
- **No always-on words.** A goal line at the top of the screen that is always refreshed (the Moon, Reef, Crystal Cave and
  Greenhouse guides) is layer 5 shown unasked. It becomes the answer to an ask, or an assist setting the family can turn on.
- **No always-on arrow or metres.** They turn a walk into a compass. Use them at most as the last answer to an ask.
- **One toast per moment, and only for what the world could not show** (a name, a number such as "2 of 3").

## Skills serve stories

This is the owner's decision of 2026-12-03. Stories and jobs lead.

- **A movement skill can be a story step's key.** The movement skills are Long Leap, Sea Legs, Sure Claws, Spring Paws
  and Tightrope Tail (`src/skills.js`). When a skill is the key:
  1. the locked thing is seen first;
  2. it shows which skill it needs, with the badge on the spot;
  3. it is wanted before the skill is earned.

  Earning the skill is a challenge in its own right: practice, then a hazard trial.
- **Senses and social skills are helpers.** They make layers 2 and 3 stronger, and are never keys. Proposals, none of
  them built: Twitchy Nose lengthens the help trail, Whisker Sense brings the notice sooner, Far Call lets a character
  answer a meow from further away.
- **Today a locked spot gives one honest signal.** The cat stops, pricks her ears and looks across a gap she cannot
  leap yet (`src/traversal.js:382`, `src/traversallive.js:34-36`). That is a good layer 3. It never says which skill
  would open the gap.

## Worked example: the Long Leap job on the Rooftops (planned)

1. **Want (layer 1).** On her way up, a pigeon flaps past with something shiny, a thimble, and drops it on the far roof
   of the `long-lantern` gap, off the water tank's rim (`src/world/roofsplan.js:399`). She sees it fall. It lies there
   with the warm-white sparkle. Nothing is said.
2. **Lock (layers 1 and 3).** The tank's take-off glow carries a floating 🏹. If she tries the leap anyway, her cat stops,
   pricks her ears and looks across (the existing "look"), and the 🏹 pulses once. The skill is now named without a word.
3. **Path to the skill (layer 2).** Pigeons hop along leaps she can already make. The flock already links only moves
   that need no skill (`src/world/roofsflock.js:434`), so the birds turn into a practice route, waiting at each landing.
   The skill's own feat is "Leap 15 gaps on the roofs" (`src/skills.js`), and every leap they lead her on counts.
4. **The trial.** When the practice is done, the badge on the tank turns gold and the trial begins: a short run of
   leaps with one hazard (a gust, or a loose tile that slides), ending at the tank.
5. **The payoff.** She makes the long leap, lands, and picks up the thimble; the pigeon flutters down to take it back.
   The 🏹 over the tank's glow disappears for good, and the gap now looks like every other gap.
6. **Help, if she stalls.** At 40 s her cat looks toward the next practice leap. At 90 s, idle, it trots to that
   take-off. When she asks, a trail runs to it. Words, only on the story card: "A pigeon dropped something shiny on a
   far roof. Can you learn to leap that far?"

## Checklist for a new story step or job step

- [ ] Can she see the goal, or something that wants it, before she knows the way?
- [ ] Does something on the way pull her: light, sound, or a creature going ahead?
- [ ] Is there a no-progress clock, so that her cat notices at 40 s and trots at 90 s?
- [ ] Does finishing the step change the world, and does that change point at the next step?
- [ ] Does every signal use the shared look for its meaning?
- [ ] Is every word on request only, and still true (place names, which side, what to press)?
- [ ] If a skill is the key: is the lock seen first, does it show the badge, and is it wanted before the skill?

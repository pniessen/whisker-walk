# A more fluid cat fight: research and directions (2026-12-07)

**Status (2026-12-18, see `docs/reviews/2026-12-18-fluid-fights-research.md`):** Direction A (the play-fight dance) is built and on for everyone (slices 1 to 3 and the switch-on; the old panel is the Settings choice "Fights: Buttons"), including the Board tag-team. Direction B was not started and C was dropped. Sparring and retiring the panel are not built. Section 1 below describes the panel as it was on 2026-12-07.

Design research only. No code changed. The owner's words: the fight "is fine now but a bit clunky (pick move, watch what
happens, pick another move). Is there a more fluid, natural way?" Sources are paraphrased and listed at the end
(numbers in brackets). Where a game is named from general knowledge and not from a source, the text says so.

## 1. How the fight works today

- **Where it happens.** Clan Edition only. A home fight is an intruder from another clan on the kid's own land
  (`src/game/clanfight.js`, `src/intruders.js`). The same machine runs the border patrol fight in another clan's territory
  (`src/game/borderfight.js`, patrol warrior with a `foe`) and the away fights with that clan's roaming cats
  (`src/game/awayfight.js`, `src/awayfights.js`), joined by `src/game/walkfight.js`. There is no sparring or mentor
  training mode in the code today, and fights are never against either kid's own clan. A co-walker's screen only
  hears "I am holding this cat" and "it ended" (`src/game/netevents.js`); the rounds stay on the fighter's screen.
- **Rules** (`src/fight.js`, pure, no imports). A pill offers Fight or Back off (backing off is free). Best of three
  rounds: square-off 1.2 s, then the foe shows one honest clue (crouches low, raises a paw, backs up) and the kid has
  a 4 s window to answer Pounce, Swipe or Dodge: crouch is beaten by Dodge, paw up by Pounce, backs up by Swipe. Taps in the
  first 0.25 s are ignored; after that **speed never matters**. No answer loses the round. Edges: Senses stars or a
  special (Fearless, Keen Nose, Chaser) lengthen the look by 1 s; Steady, Pouncer, Napper, Bird give one "second look" per fight.
  Specials (`src/fightmoves.js`): Rear-up Swat (earned at 3 fights won or bought 300), Leap and Scratch (6, or 600),
  Pin (10, earn only), Rolling Tumble (20, earn only, answers any clue). One use per fight, counts as two round wins.
- **What it looks like** (`src/fightactions.js`, `src/game/clanfight.js`, `src/fightcam.js`). Each round's result plays
  as a 2.4-3.4 s scripted action (leap and scratch, rear up and box, jump and pin, rolling tumble) after a 0.35 s answer
  prelude, with a beat of squaring up between rounds (hiss, arched back). Reduced motion gives a 0.8 s still pose.
  A whole fight runs about 20-30 s. The loser of the whole fight gets a scar that fades after some walks
  (`src/scars.js`); the winner may unlock moves; the intruder flees on a win.
- **Controls.** A bottom-sheet panel (`src/ui/fightui.js`): three big buttons at least 88 px, a row of special buttons
  above them, a clue icon and a one-line teach text. Keyboard 1/2/3 (4-7 specials), E to fight and Q to back off
  (desktop cats are pointer-locked and cannot click). Pad: the sheet is a `data-pad-layer`, A answers, Square fights,
  Circle backs off. Touch: tap the button. While the sheet shows, the walk's own buttons are hidden. I found no
  Board-specific fight code (the repo has nothing about a Board table in `src/` or `docs/` beyond this brief), so Board
  behaviour below is a design assumption, not an observation.
- **Feedback.** `audio.hiss()` on the arch beat, a sharper `hit` haptic on a landed or taken blow (`src/haptics.js`, iPhone
  only; iPad and desktop get nothing), the fight camera frames both cats through every action.
- **Tone rules already written down** (`docs/superpowers/specs/2026-10-31-clan-life-design.md`, `2026-11-01-fight-moves-and-scars-design.md`).
  No injuries, health bars, damage numbers, blood, medicine cats or death. Losing costs nothing but a fading scar and
  must not make the young player feel punished. Anti-goals: a fight turning into a reflex test, the faster kid reliably
  winning, a special that wins without reading a clue, a scar that never fades or makes the cat look hurt, the phone
  dropping under 60 fps mid-fight, two co-walkers seeing different outcomes.

**Why it feels clunky, in one line.** The kid decides once per 8-9 s cycle, then watches a 3 s cutscene. Reading the clue is
the whole skill, and the clue is shown as an icon and a sentence on a panel in the bottom third, not as something the
other cat is visibly doing in the world that the kid answers with their body.

## 2. Research

**Timed inputs inside turn-based choices.** Paper Mario's action commands are a timing press layered on a chosen
move: a well-timed press on offense raises damage, and a press as the enemy strikes reduces damage taken [1]. Later games
added "stylish" extra inputs with their own windows and badges that widen the window or make commands easier [1]. Mario
& Luigi make the enemy's animation the cue: every attack has a distinct tell the player learns, and a more forgiving
guard was added as an easier alternative to the full counter, plus an Easy toggle that loosens the timing of special
attacks [2]. The lesson: the choice menu can stay, if each choice becomes a short moment of doing, and the leniency can be
a setting rather than a different game.

**Lock-on to make 3D fighting readable.** Zelda's Z-targeting picks one opponent, keeps the camera on it, lets you
circle it, and (in the designers' framing) tells the other enemies to wait [3]. For a kid it removes the two hardest 3D
jobs, aiming and camera. Whisker Walk's fight already behaves this way (one foe, a fight camera); a real-time version
would keep it.

**Style choice instead of menus.** Pokémon Legends: Arceus lets a mastered move be used as a quick, weaker "agile" version
that can give a follow-up, or a slow, stronger "strong" version, chosen with a shoulder button while selecting [4]. The
transferable idea is a risk/tempo choice (fast and light, or slow and big) made in the flow, and unlocked by use.
Not sourced, from general knowledge: Kirby and Smash-style games keep one or two buttons and a readable silhouette;
Cat Quest uses a telegraphed attack area you step out of (my searches did not return a source, so treat this as
unverified); Spyro's charge and flame are two verbs with clear range.

**What real cats do when they play-fight.** Play borrows hunting: a flattened body and slow creeping (stalk), pounce,
swat, grab, wrestle, back-leg "bunny kicks", chasing; partners **take turns** being hunter and prey; chasing that is
mutual and quiet wrestling read as play, hissing and yowling signal that it turned serious; and the bout ends when
one cat disengages [5][6]. That gives three design gifts. The back-and-forth role swap is already a rhythm (my turn to
pounce, your turn to dodge). The tells are body shapes (flat and creeping, tail lash, puffed fur) the kid can read in
the world. And the natural end is one cat backing off or breaking away, which is gentler than "defeated".

## 3. Three directions

All three keep the honest clue, "speed never matters" as a promise (see each direction's note), best of three, scars,
special moves and the Fight / Back off pill, so `src/fight.js`'s rules and the save format stay as they are.

### A. Play-fight dance: read the tell, answer in the world (no panel)

*Feel.* Continuous. The foe cat circles, stalks and flicks its tail; its body shows the clue (low and creeping = pounce,
paw lifting = swipe, backing up and gathering = charge). The kid's cat is steered as usual; instead of a panel, the kid
answers with the existing verbs: **sidestep** (move sideways) to dodge, **pounce button** to pounce, **swipe button** to swipe,
right while the tell is showing. Rounds flow into each other: the winner's action plays for about a second as a
*reply* (a roll or a leap that carries into the next square-off), no 3 s cutscene. A win is a break-away; the foe puffs
up, backs off and trots away.

*Controls.* Phone: the walk's own action buttons (already on screen), stick to sidestep; no fight sheet, so the thumb never
leaves the walk controls. Pad: the walk controls (A pounce, X swipe, stick sidestep). Keyboard: WASD plus the usual pounce
and swipe keys, the 1/2/3 keys remain. Board: the same buttons large at the table edge; **two kids at once** works as
a "tag-team": each drives their own cat against a foe, and a round is won by either cat answering (cooperative, not
versus, which also fits "never partner against partner"). 

*Reads for a young reader.* Best, if the tells are bold: it is the same "read the move" game, but the thing you read is the
cat. Risk: smaller tells on a phone.

*Accessibility.* Tell window stays long (4 s, with Senses and edges unchanged) and **speed still never scores**: an answer
counts anywhere after the tell has fully shown. Reduced motion: the tell becomes a held pose plus a sparkle ring, the
reply a short still pose. One-handed: sidestep can be replaced by the Dodge button (kept as the third action). Easy assist:
the correct button gently pulses (the helper line today).

*Warrior Cats flavour and fit.* High: this is "battle training" body language (crouch, stalk, rear up). Ranks and skills
map onto it directly: Senses stars lengthen the tell, apprentice/warrior ranks unlock a second reply (a combo of two
tells), specials stay one-per-fight finishers.

*Reuse.* `fight.js` as is (clues, counter table, edges); `fightactions.js` frames reused but shortened and chained; the
poses `stalk`, `swipe`, `backUp`; `fightcam.js`; `src/cat/jumppose.js` for the pounce and landing; sounds and haptics.

*Cost.* Medium (a live loop around the same pure rules; no new rules, no save change).
*Risks.* Steering plus answering raises difficulty for the youngest; sidestep detection on a thumbstick or a Board
needs care; the fight camera must work while cats move continuously; co-walk agreement still only needs "held / done".

### B. Action-command hybrid: keep choosing, but each move is a short skill moment

*Feel.* The panel stays, the cutscene shrinks. After picking a move, a ring or the cat's own glow charges for about a
second and a **tap in the bright zone** makes the move "big" (a longer leap, a harder swat); a miss still plays a normal move.
The foe's attack gets the Mario & Luigi treatment: a tell, then a "hop at the flash" brace for a gentle bonus [1][2].
Round count stays three; each round drops from 9 s to about 5 s.

*Controls.* Same panel buttons, then one tap anywhere (or A / Space) for the ring. Works one-handed. Board and two kids:
the sheet is per cat, so each child has their own ring.

*Reads for a young reader.* Very easy (it adds one tap to what they know). Risk: it **becomes a reflex test**, which the
anti-goals ban, unless a miss costs nothing (the bonus only makes a prettier action and a bigger paw reward, never the
outcome).

*Accessibility.* The ring can be disabled (the action is always "big" then) and the bright zone can be huge. Reduced
motion: static ring, no flash.

*Warrior Cats flavour.* Medium: moves are named, but the fight is still a menu. Ranks and skills: the bright zone widens
with a Quick-paws style skill; specials get their own ring.

*Reuse.* Nearly everything today plus a ring widget. *Cost.* Small. *Risks.* Does not answer the owner's "more fluid,
natural" (it still reads pick, watch, pick); adds a timing element the young kid may fail; a two-step per round is
clunkier on a gamepad.

### C. Real-time scuffle with gesture moves and timing windows

*Feel.* No rounds: both cats move freely, the kid swats, pounces and dodges with swipes and taps against a foe with its own
attack rhythm and a short "stagger" bar (not a health bar: a puff-up meter that fills and ends the bout when the foe
"backs off"). It is the Smash-lite or Cat Quest direction (the last from general knowledge).

*Controls.* Phone: swipe to dash, tap to swat, hold to pounce; pad: sticks and two buttons; keyboard: WASD plus two
keys; Board: the one that suffers most (two kids and free movement in one shared arena at table size).

*Reads for a young reader.* Exciting, but reflexes decide: the faster, more dexterous kid wins, the stated anti-goal.

*Accessibility.* Hardest to make fair: needs slow-motion, auto-dodge and large windows, which turn it into direction A.

*Warrior Cats flavour.* High on action, less on the game's patient "read the clue" identity, and it needs new scars,
rank and fairness rules. *Reuse.* Poses and camera only; the pure fight rules would be replaced. *Cost.* Large.
*Risks.* Fails the "speed never matters" promise, the "faster kid wins" and "reflex test" anti-goals, a co-walk where both
screens must agree on the outcome, 60 fps on the iPad 7 while two cats and a foe move freely, and test fixtures that read
the pure rules.

## 4. Recommendation

**Direction A, the play-fight dance**, built in small steps, because it is the only one that removes the panel and the
cutscene, which is exactly what reads as "clunky", while keeping every promise the project cares about: the honest clue,
speed never mattering, gentle loss, a rules file that stays pure. Direction B is a cheap fallback if A's first slice reads
badly; C is not recommended.

### First slice (behind a flag, one playtest)

Name: `?flow=1` (off by default, like the other trials; not saved).

1. **No panel, same rules.** With the flag on, the fight sheet is not shown. The foe shows the clue as its body (the
   existing `stalk`, `swipe`, `backUp` poses, made bolder: a tail lash, a body-length stretch) with a soft icon floating
   over the foe in the world, not in a panel.
2. **Answer with the walk controls.** The existing pounce and swipe buttons/keys, and **Dodge as a sidestep or the
   Dodge button**; every route calls the same `answer(button)` in `createFight`. Nothing in `src/fight.js` changes.
3. **Shorter results.** Cap each result action at about 1.2 s and start the next square-off during the tail (using the
   existing `actionTime` and `beatTime` hooks `createFight` already takes), so a fight runs about 12-15 s instead of
   20-30 s. Reduced motion keeps today's 0.8 s still pose.
4. **Co-walk and Board:** unchanged wire events; on the Board each kid keeps their own answer buttons, and either
   cat's correct answer wins the round (a design assumption for the playtest).

*What to judge in the playtest.* Does the younger child win about as often as the older child (fairness)? Do they
say they "read the cat" rather than "read the icon"? Do they ask to fight again? Time to first correct answer and whether
anyone missed the tell on a phone.

*Cost.* About three to four builder-days, medium. *Gates.* The `?flow=1` branch must not change the frozen gameplay
fixture, the Reduced-motion tests or the pin tests; the changes live in `clanfight.js` and `fightui.js`, plus
`fightactions.js` lengths read through a flag-aware constant.

## 5. What needs the owner

- **Choose the direction** (A recommended, B as cheap fallback) and approve the `?flow=1` trial. No save change is
  proposed: all three directions work with the saved fight record, scars and special moves as they are.
- **Whether two kids on a Board should team up against one foe** (assumption above), since the project's rule is only
  "never partner against partner".
- **Whether to retire the panel for good** if the playtest goes well (a later step; the panel stays as the Easy assist
  and for kids who prefer it until then).
- Not for the owner but flagged: no sparring or mentor-training mode exists today; if wanted it would be a separate,
  gentler use of the same engine (a friendly play-fight with a clanmate, no scar), after A.

## Sources

1. Mario Wiki, "Action Command" and related pages, https://www.mariowiki.com/Action_Command (the Thousand-Year Door stylish moves and badge options: https://www.mariowiki.com/Stylish_Move).
2. Mario Wiki, "Counterattack", https://mariowiki.com/Counterattack, and the Mario & Luigi action command pages above.
3. Zelda Wiki, "Z-Targeting" and the Iwata Asks interview on Ocarina of Time 3D, https://zeldawiki.wiki/wiki/Z-Targeting and https://iwataasks.nintendo.com/interviews/3ds/zelda-ocarina-of-time/1/2.
4. Bulbapedia, "Agile style" / move mastery, https://bulbapedia.bulbagarden.net/wiki/Strong_style; Pro Game Guides, https://progameguides.com/pokemon-legends-arceus/agile-and-strong-style-explained-in-pokemon-legends-arceus/.
5. Peer-reviewed study of play versus fighting between cats, https://pmc.ncbi.nlm.nih.gov/articles/PMC8343019; Psychology Today, https://psychologytoday.com/ie/blog/animal-emotions/202302/are-cats-playing-fighting-or-unsure.
6. VCA Animal Hospitals, "Play and Predatory Aggression in Cats", https://vcahospitals.com/know-your-pet/aggression-in-cats; ASPCA, https://www.aspca.org/pet-care/general-pet-care/cats-who-play-rough.

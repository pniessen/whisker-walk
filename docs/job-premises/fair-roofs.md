# Job premises: the Fairground and the Rooftops (draft, 2026-12-03)

Status (checked 2026-12-17; the text below is the 2026-12-03 draft and is unchanged). Verify any row with `grep -n "id: '<job>'" -r src/jobs/places`.

| Premise | Status | Where in src/ |
|---|---|---|
| `fair-fortune` | built (the ball is the `egg` item kind, the draft's stand-in, `fair.js:106`) | `src/jobs/places/fair.js:115` |
| `fair-tune` | built | `src/jobs/places/fair.js:130` |
| `roofs-kite` | built (item kind `kite`) | `src/jobs/places/roofs.js:98` |
| `roofs-chimneys` | built | `src/jobs/places/roofs.js:150` |

Built 4, not built 0, superseded 0.

> Also see [the review](../reviews/2026-12-17-job-premises-clan-fair-doc.md) (main, 2026-12-17): some details differ from the draft.

Two new jobs each, to bring `fair` and `roofs` to a set of 3 (`2026-12-03-job-sets-and-errands-design.md` §3). Premises only: no coordinates, no recipe code.
Rules held by all four: one premise line (90 characters at most); no step text (the world guides); no failure and no timer (a `retry` only puts her back);
3 to 5 existing step kinds (`src/jobs/recipe.js`); 1 or 2 stats; both word sets (plain words, no clan or series word, no names).
Existing jobs, for contrast: `fair-juggler` = listen, search, reach, carry (six-hop tower, pins), leans 🐾 Agility and 👃 Senses. `roofs-pigeon` = listen, follow, reach, lead (the chick), leans 🐾 Agility and 💗 Heart.
The Rooftops magpie story (bell, loft thief, lantern roof) is left alone: nothing below uses a magpie, a bell, or the lantern roof, and the pigeon loft is not an end point.

## Fairground (`fair`)

### 1. `fair-fortune`
- **Premise (65):** "The fortune teller's crystal ball rolled away down the midway!"
- **Steps:** `listen`, `hunt`, `carry`.
  1. `listen`: she goes up to the fortune teller's tent and finds her peering at an empty stand.
  2. `hunt`: the glowing ball rolls and bounces away along the midway and she chases it down and catches it. A miss only sets it rolling again (`retry`).
  3. `carry`: she carries the ball (`itemKind` 'egg' as a stand-in, or a new 'ball' in `ITEM_KINDS` and `itemmeshes.js`) back to the tent's empty stand.
- **Where:** the fortune tent (`FORTUNE_AT` 17.5, 31.5, `src/world/fair.js`), the midway and its stalls, the plaza.
- **Reuses:** the fortune teller and her cushion (`fair.js` anchors `fortuneSeat`; `src/world/fairparts.js` `FORTUNE`); the rolling-ball motion of the juggler's ball (`GAME.BALL_ROLL`, `BALL_BAT`, `src/fairgames.js`); `src/jobs/movers.js` for the `hunt` mover; the cast pattern of `fairacts.js`.
- **Stats:** 💨 Speed, 💗 Heart (not the existing 🐾 Agility and 👃 Senses).
- **World shows:** (1) the fortune teller stands up, looks at the empty stand and then down the midway, with a pale ring round the stand. (2) The ball glints and rolls off ahead, with a tiny chime each bounce, and rolls again if she is slow. (3) The fortune teller waits at the tent holding out both hands, the stand glowing.
- **Blind-test risk:** step 1 might read as "talk to her" if the tent is mistaken for a game offer; the empty stand and her gaze down the midway must be the cue. Step 3: the stand must light up or she may keep batting the ball like a toy (add a visible "drop here" glow).
- **Differs:** a chase and a delivery to a different character; the existing job is a climb and a find.

### 2. `fair-tune`
- **Premise (74):** "The merry-go-round's music box lost its tune. Can you play it back?"
- **Steps:** `listen`, `repeat`, `sneak`.
  1. `listen`: she stops by the merry-go-round and hears the music box stutter on three notes.
  2. `repeat`: four colour-matched posts ring round the ride; lights and notes run in an order and she touches the posts in the same order.
  3. `sneak`: the music box, behind the ride, plays only if she creeps up quietly; she does, and the horses start to turn.
- **Where:** the plaza: the merry-go-round (`MGR_AT` 0, 0) and the music box behind it (`MUSIC_BOX_AT` 0, -6.7).
- **Reuses:** `merryGoRound`, `musicBox` and `MGR` in `src/world/fairrides.js` (the horses' eight saddle colours, `SADDLE`, `PAINT` give the four colours); the music-box find (`FAIR_FIND_IDS` 'musicbox', `GAME.MUSIC_R`, `src/fairgames.js`); the rides' riders (`fairshow.js`); the repeat kind (`kinds.js`).
- **Stats:** 👃 Senses, 🤫 Stealth.
- **World shows:** (1) the music box wobbles and sounds a broken tune, horses stop. (2) the horses' lamps light in turn with a note each; the posts glow in the same order; her right touches chime. (3) a soft glow on the box and a pause in the music while she creeps; the tune starts when she arrives and the ride turns.
- **Blind-test risk:** the repeat step needs the order shown by sight (lit lamps) as well as sound; muted play must still pass. The four posts are a small new prop (placed clear of the ride's fence). The `sneak` step may feel arbitrary: the box's shy wobble when she runs (it stutters if she runs up) must show why.
- **Differs:** a pattern game and a creep; the existing job is a search and climb outdoors.

## Rooftops (`roofs`)

### 3. `roofs-kite`
- **Premise (68):** "A kite snagged on a chimney, and the wind keeps tugging it loose."
- **Steps:** `listen`, `reach`, `hunt`, `carry`.
  1. `listen`: a kite's string whistles and its tail flaps from a far chimney stack along the terrace ridge.
  2. `reach`: she climbs the terrace roof to the ridge by the stack (the planned climb, no Long Leap).
  3. `hunt`: a gust frees the kite; it skitters along the ridge ahead of her in gusts until she pins it.
  4. `carry`: she carries it to the front eave, where a small figure on the pavement below waves, and a gust lifts it down to them.
- **Where:** the terrace ridge (`STACK_XS`, `STACK_Z` 7.5, `TERRACE`, `src/world/roofsplan.js`) and its front eave; the street below.
- **Reuses:** the chimney stacks and ridge runs (`roofsplan.js` `RIDGE_RUNS`, `ROOFS_TRAVERSAL`); the wind and its direction (`ROOFS_WIND`, `downwind()`), the smoke it bends (`SMOKE_POTS`, `roofsflock.js` `SMOKE_CLEAR`); the 'kite' item (`ITEM_KINDS`); the pavement and bus (`PAVEMENT`, `BUS`). A small child figure is new to the Rooftops (builder confirms the people figure is usable in `roofs.js`); a `roofsacts.js` kite actor is new.
- **Stats:** 💨 Speed, 🦁 Courage (the exposed ridge, the gusts). Not 🐾 Agility or 💗 Heart.
- **World shows:** (1) tail and string flutter wind-wise from one stack, with a whistle; the pigeons look up. (2) twinkle steps up the roof's one climb (existing hop marks). (3) the kite hops along the ridge, whistling, bouncing away downwind. (4) the figure below holds up both arms; a glow on the eave edge.
- **Blind-test risk:** at step 4 a child may not know the kite should go "down off the roof"; the waving figure and the eave glow are the cue, and she must never be put at a drop. Pinned kite must stay on the ridge.
- **Differs:** wind and chase on one ridge; the existing job follows a pigeon across roofs to the clock tower and leads a chick.

### 4. `roofs-chimneys`
- **Premise (79):** "The pigeons play follow-the-leader across the chimneys. Can you copy them?"
- **Steps:** `listen`, `repeat`, `follow`.
  1. `listen`: a few pigeons coo on the ridge and one puffs up on a stack, with a wisp of smoke.
  2. `repeat`: three pigeons land on three stacks one after another, each puffing smoke (a different stack for each); she stands by each stack in the same order.
  3. `follow`: the last pigeon leads her along the ridge to the warm stack, where the smoke curls in a ring (the warm stack is a find spot and the end).
- **Where:** the terrace ridge's stacks (`STACK_XS`: -30 to 29.4), ending at the warm stack (`ROOFS_DISCOVERIES.chimney` -10, 7.5).
- **Reuses:** the ordinary flock pigeons (`src/world/roofsflock.js` `ROOFS_BIRDS`, 'pot' and 'ridge' perches, `FOLLOW`); `roofsbirds.js` (look, wingbeat); the smoke pots (`SMOKE_POTS`, `roofsair.js`); the warm-stack find (`roofsfinds.js`, `ROOFS_FIND_WORDS.chimney`). The white guide pigeon stays out (it sits out on a job walk).
- **Stats:** 👃 Senses, 🐾 Agility.
- **World shows:** (1) one pigeon fluffs up and puffs a plume with a coo. (2) each landing sends smoke up in a pale ring and a note; her correct visit rings back; a wrong visit does nothing and the birds repeat. (3) the last pigeon hops ahead, waiting at each stack, and the warm stack glows.
- **Blind-test risk:** the order must read by sight alone (smoke rings in sequence); the birds should repeat the order after a wrong try. The stacks' hop marks must lie within her normal hops, no Long Leap and nothing near the lantern roof.
- **Differs:** pattern copying over chimneys; the existing job is a rescue with a chick, the clock tower and the loft.

## Open questions for the owner
- The Fair's `fair-fortune` ball item ('egg' stand-in versus a new 'ball' item) and `fair-tune`'s four posts are small new props. `roofs-kite` brings a child figure to the Rooftops. Any of these can be swapped for existing props if preferred.
- Errand overlap: the new errands (Race, Hop, Stalk, Sniff out, Lend a paw) can double these jobs' chase, delivery and trail. Keep the job steps in the set, not the errand code.

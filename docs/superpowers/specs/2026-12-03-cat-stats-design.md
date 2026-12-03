# Cat stats: design

Status: design, agreed with the owner in conversation on 2026-12-03. Not built. Related designs:
- `docs/superpowers/specs/2026-12-03-skill-trials-design.md`, which is being built
- `docs/superpowers/specs/2026-12-03-long-leap-stories-design.md`
- `docs/superpowers/specs/2026-12-03-long-dry-design.md`

## 1. Why

The owner wants the game to give players things to do, problems to solve, rewards, and reasons to come back, not just good looks. The fun review (`docs/fun-review-2026-12.md`) scored mastery and progression 2/5. "I got better at this" is the need the game meets least.

The owner's model, in his words:
- "I pick a cat, it comes endowed with baseline cat stats, and gameplay, challenges, trials, stories, etc can grow any or all of them over time."
- "Think of this like a driving game — player can choose different cars, and each have different combinations of characteristics."
- "Stories, tasks, trials, etc can each focus disproportionately on one or more of the stats (e.g. a race requires speed, so cats with higher baseline speed will be better at that task, but slower cats can develop their speed by choosing to race)."

## 2. The six cat stats

Collectively they are the cat's **cat stats**: her profile. (The owner: don't group them as "inner" and "outer".)

| Stat | Covers | Skills on it (milestones, §5) | Places that lean on it |
|---|---|---|---|
| 💨 **Speed** | running, races, chases | Long Zoomies | Fairground, Moor, the daily race everywhere |
| 🐾 **Agility** | leaping, climbing, balance | Spring Paws, Long Leap, Tightrope Tail, Sure Claws, Fence Runner | Rooftops, Gorge, Lighthouse, Docks |
| 🤫 **Stealth** | stalking, sneaking, patience | a new skill later | Market (treat sneak), Pines, Old House |
| 👃 **Senses** | nose, eyes, noticing, clues | Twitchy Nose, Night Eyes, Whisker Sense | Woods, Crystal Cave, Moon, finds everywhere |
| 🦁 **Courage** | dogs, fights, dark places, deep water | Sea Legs, Big Swat | Reef, River, Seaside, the borders |
| 💗 **Heart** | friends, kindness, leading | Charmer, Far Call, Gift Paws | the colony, strays, Farm, clan camps |

The owner approved these six on 2026-12-03, choosing six over eleven because six can be read at a glance.

The earlier designs use older names, which map onto these:
- Leap, Climb and Balance → **Agility**
- Swim → **Courage**
- Calm → **Stealth**
- Curiosity and Wits → **Senses**
- Charm → **Heart**

## 3. The rules (owner's decisions)

1. **Every cat has a profile.** Cats differ in their mix, never in their total, so no cat is better overall. That covers shop breeds, family cats and made cats.
2. **Every stat can grow from the starting point through play:** everyday moments, errands, jobs, trials and stories.
3. **Every activity leans on one or two stats.** A higher stat makes it noticeably easier. **No activity ever requires a stat level:** every cat can do everything, and a stronger stat changes how hard something is, never whether she can do it.
4. **Doing an activity grows the stats it leans on.** Racing makes a slow cat faster.
5. **Each cat grows on her own.** Stories, places and collections belong to the player, whichever cat she walks.
6. **Looks give gifts, never weaknesses.**
7. **Skills are milestones on the stats** (§5).

## 4. Starting profiles (owner: "your proposal")

- **The scale:** each stat runs 1–5 stars, shown with a part-filled bar toward the next star. Every cat starts with **12 stars in all**: on average two per stat, for example 3·3·2·2·1·1.
- **Shop breeds and family cats** have a hand-written profile. It builds on the hidden pace and perk each already has (`PERSONALITIES` in `src/cat/brain.js`):

| Cat | Strong (3★) | Light (1★) |
|---|---|---|
| Siamese (Chaser) | Speed, Agility | Stealth, Heart |
| Persian (Napper) | Stealth, Heart | Speed, Agility |
| Maine Coon (Steady) | Courage, Heart | Speed, Stealth |
| Black Cat (Fearless) | Courage, Stealth | Heart, Senses |
| Calico (Pouncer) | Agility, Senses | Courage, Stealth |
| Tabby (Keen nose) | Senses, and an even 2★ elsewhere (2·2·2·3·2·1, Heart light) | — |
| Family cats (Zeetoo, Robbie, D2, Digit, Hagrid, Ribbonkit) | written to suit the real cats; **the owner checks each** | |

- **Made cats** get theirs from three choices the child makes in the builder (`src/ui/catbuilder.js`, `src/customcats.js`):
  1. **Personality** gives her main strength (+2): Chaser → Speed, Pouncer → Agility, Napper → Stealth, Keen nose → Senses, Fearless → Courage, Steady → Heart. These are the existing six `PERSONALITY_CHOICES`.
  2. **Body** gives a second strength (+1): small → Agility, large → Courage, fluffy or long fur → Heart, short fur → Speed.
  3. **Looks** give a folklore gift (+1): gold or copper eyes → Courage; green → Senses; blue → Stealth; a scar → Courage; three-colour patches ("lucky") → Senses; a ginger coat → Courage; a black coat → Stealth.
  - The rest of the 12 stars are spread evenly. **No stat starts at 0** (minimum 1★), and **none starts above 4★**.
- **The builder shows the stats card live** as she chooses, so she sees her cat take shape. Changing a look or personality later re-derives the *starting* profile. Growth already earned stays.

## 5. Skills are milestones on the stats (owner, 2026-12-03)

- **A skill's practice counter is replaced by its stat.** When a stat reaches the skill's level, that skill's **trial** opens (the skill-trials design). Passing earns the skill **for that cat**.
- Starting levels, tuned later:
  - Agility: Spring Paws ★2, Long Leap ★3, Tightrope Tail ★3, Sure Claws ★4, Fence Runner ★5
  - Speed: Long Zoomies ★3
  - Courage: Sea Legs ★3, Big Swat ★4
  - Senses: Twitchy Nose ★2, Whisker Sense ★3, Night Eyes ★4
  - Heart: Charmer ★2, Far Call ★3, Gift Paws ★4
  - Stealth: a new skill later
- **The skills that have no trial yet** (all except Long Leap in the first release) are **earned on reaching their level**, with the existing unlock card, until each gets a trial.
- **A cat with a higher starting stat reaches its skills sooner,** with no special rule: a born leaper meets the Long Leap trial early.

## 6. How stats grow

- **Every activity is tagged in one table** (`src/catstats/tags.js`) with the stats it leans on and how much it grows them. The same table drives three things: how much easier a higher stat makes it, what grows, and the home screen's "you've been racing!" line.
- **Growth sizes**, as fractions of a star. These are starting values for the builder to tune, aiming at about one new star per stat per week of normal play:
  - a moment: +0.02 (a pat on the head, a box sit, a spotted animal, a find)
  - an errand: +0.1 (a race, a delivery, a stalk)
  - a place job: +0.25
  - a story chapter: +0.5, split across its stats
  - a trial passed: +0.5 on its stat
- **Diminishing returns:** each star needs about 1.5 times the growth of the one before, so ★5 takes real dedication. Repeating the same moment within a walk counts once, so there's nothing to farm.
- **A gentle catch-up:** a stat below the cat's average grows 1.5× faster. That is "slower cats can develop their speed by choosing to race" made real.

## 7. What a star does in play

- Each star above 1 makes the stat's activities about **10–15% easier**, in ways that fit the activity. Examples:
  - **Speed:** run pace and zoomies charge (the breed `speed` today).
  - **Agility:** practice counts and jump reach within the current rules. Gates stay keyed to skills, not stars.
  - **Stealth:** how close she can get before prey flees, and how slowly a sleeper wakes.
  - **Senses:** how far away finds and golden mice reveal (Keen nose's 14 m vs 7 m today becomes a curve).
  - **Courage:** dogs, intruder and fight tells, and the dark.
  - **Heart:** how many greets a stray needs (Charmer's rungs become a curve), and gift chances.
- The existing breed perks (`special` in `src/cat/brain.js`) **become the stars**: a Fearless cat's dog immunity becomes a high Courage. **No cat loses what her perk gives her today:** the profile is set so the old perk's effect is reached.
- **Trials and stories never require a star level.** A higher star makes a trial's clock a little longer, or a hazard's warning a little earlier.

## 8. Showing it

- **The home screen** (`src/ui/homebase.js` / `dressingroom.js`) gets a small card under the cat, one row of six icons with stars on a phone:

```
  💨 ★★★☆☆  🐾 ★★☆☆☆  🤫 ★☆☆☆☆
  👃 ★★★☆☆  🦁 ★★☆☆☆  💗 ★☆☆☆☆
  🏹 Long Leap ▓▓▓▓▓▓▓▓░░  (or "Trial ready!")
```

  - The last line is the nearest milestone.
  - Tapping the card opens the Skills sheet, which becomes **"My cat"**: the six stats, each with its skills along it.
  - Later the card may replace the 🏆 rank pill (a separate decision).
- **The cat picker** (choosing which cat to walk) shows each cat's six stars, so choosing a cat is choosing a profile.
- **During a walk,** growth shows only at the end: the walk card says "💨 Speed grew: you've been racing!". There's no toast for each moment, by the owner's no-cue-toasts rule. A new star gets a small celebration at the end of the walk.
- **Words:** stat names and lines go through the word sets. The everyday and Clan Edition sets share these six names unless the children want otherwise.

## 9. Saved state (on the owner's approval list before merge)

- **A per-cat record, `state.catStats[catId] = { grow: { speed, agility, stealth, senses, courage, heart }, skills: [...] }`.** `catId` is a preset id (`'robbie'`) or a made cat's id. `grow` holds the growth earned above the starting profile, never the starting profile itself, so a re-derived start (§4) doesn't lose progress.
- **Skills move from the save to each cat.** This one-time conversion is the "earned skills stay" rule again: every cat the player owns today gets every skill the save holds today. Then `state.skills` is kept read-only for old clients.
- **The skill-trials core** (being built, per player) is converted the same way when this lands. Its `trialRule` marker stays.
- **Merging across devices** (`src/catmerge.js`) takes the maximum of each growth number and the union of skills, per cat.
- **Rank** (the Long Dry design) is stored in the same per-cat record (`rank`), so it's one save change, not two, if both land together.

## 10. Constraints

- **Start-up size:** the stats data and the home card are small. The builder preview and the "My cat" sheet are lazy. `npm run headroom` must not move beyond noise.
- **Size baselines:** `src/progression.js`, `src/game/walk.js` and `src/main.js` are at their size baselines, so edits there must be line-neutral. New logic lives in `src/catstats/`.
- **HTML:** through `escapeHtml`, with no inline handlers.
- **Ordinary play must not feel slower for any cat on day one:** each cat's starting profile reproduces today's pace and perk.

## 11. Approaches considered

1. **Six named stats, skills as milestones, growth by tagged activities (chosen).** One system, one card.
2. **Stats as a second layer beside the existing skill counters.** Rejected by the owner: two systems that can disagree.
3. **The child sets stats from a points pool.** Rejected by the owner: further from the driving-game feel, and a form in the builder.

## 12. Left to the builder

- The exact numbers: growth sizes, curve and effect sizes.
- The family cats' profiles, drafted for the owner to check.
- The tag table's contents for every activity, from the activities inventory of 2026-12-03.
- The layouts of the card and the "My cat" sheet.

## 13. Build order (each its own plan and PR)

1. **Data:** profiles, the tag table, `catStats` in the save with the conversion, and the merge rule. Show the card read-only.
2. **Growth from activities,** and the end-of-walk lines.
3. **Effects:** breed perks become stars, Long Leap's trial reads Agility, and other skills unlock at their level.
4. **The builder's live card and the cat picker's stars.**

**Then a playtest with the children:**
- Do they notice the stars?
- Do they choose a cat for a place?
- Do they race on purpose to get faster?

## 14. Done looks like

- Every cat shows six stars on the home screen.
- Racing grows Speed, and the walk card says so.
- A Siamese runs faster than a Persian from day one, as today. A Persian that races catches up over a week.
- Long Leap's trial opens at Agility ★3.
- Every skill a child holds today is still hers, on every cat she owns.
- All gates are green, and the owner approves the save change.

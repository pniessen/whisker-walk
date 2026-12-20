# Cat stats: design

Status: APPROVED by the owner 2026-12-03 (builder check done, §15; home layout A). **Built, steps 1 to 4 and the Stealth follow-up (audited 2026-12-19).** The line above this block used to say "Not built"; it was out of date. Related designs:
- `docs/superpowers/specs/2026-12-03-skill-trials-design.md`, which is being built
- `docs/superpowers/specs/2026-12-03-long-leap-stories-design.md`
- `docs/superpowers/specs/2026-12-03-long-dry-design.md`

### Status by section (audit 2026-12-19; paths are under `src/`, lines as of this audit)

- **§1 Why:** background, nothing to build.
- **§2 The six stats:** built. `STAT_IDS` in `catstats/stats.js:6`; names and one-line "what it does" words in `catstats/words.js`. The older names (Leap, Swim, Calm, Wits, Charm) are gone from the code.
- **§3 The rules:** built. Equal totals (12.5 stars) in `catstats/profiles.js:45`; growth by play in `catstats/grow.js`; "no activity requires a star" holds (gates stay keyed to skills); per-cat records in `catstats/save.js`. Rule 6 (looks give gifts, never weaknesses): `giftStat`, `catstats/profiles.js:58`.
- **§4 Starting profiles:** built differently. Shop breeds and family cats: `PRESET_PROFILES`, `catstats/profiles.js:22`, with §15.6's ½-star gift and a fractional Speed for exact day-one pace (so the "3·3·2·2·1·1" example and the table's 3★/1★ are approximate). The six family-cat profiles are marked `DRAFT: owner checks` in that file: **not yet checked by the owner**. Made cats: `madeCatProfile`, `catstats/profiles.js:74`, the §15.6 recipe (+1/−1, not §4's +2/+1/+1). The builder's live card: `builderStatsHtml` / `patchBuilderStats`, `catstats/live.js:93,102` (wired at `ui/dressingroomview.js:168`, `ui/dressingroomdom.js:84`).
- **§5 Skills as milestones:** built. `MILESTONES`, `catstats/milestones.js:6`, at exactly the levels listed; `hasSkill` reads the walked cat's record (`skills.js`, `catstats/held.js`). Not built: **Stealth has no skill** (as the spec says, "later"). The trial gate is `TRIAL_LIVE = []` in `trialswitch.js:10`: only Long Leap is a trial skill (set in its catalogue entry, `skills.js:347`); Spring Paws, Tightrope Tail and Sure Claws have courses (`trials/courses/`) but are held back until the switch list is filled (see "Decisions" below).
- **§6 How stats grow:** built. Tag table `catstats/tags.js:15`; growth sizes `GROWTH`, `tags.js:7`; diminishing returns `costTo`, `catstats/stats.js:16` (1.5 times); once-a-walk and errand fade `catstats/grow.js:18-20`; catch-up `CATCH_UP`, `grow.js:16`. One hook on the award stream: `progrecords.js:193`.
- **§7 What a star does:** partly built.
  - Speed (pace), Courage (dog and stray-swat immunity, puddles), Senses (reveal and sniff curves, the fight's longer look): `catstats/effects.js:35,42,49,74,76,79`.
  - Stealth (§18): `noticeScale`, `catstats/effects.js:58`, used in `critters.js:11` and `roofslife.js:107`.
  - Agility: the Long Leap clock, `trials/clock.js:9`, and the Long Dry places (`placestory/longdry/river.js:88`, `gorge.js:114`, `pinesground.js:34`). **Not built:** "practice counts and jump reach" (the practice counters are retired for converted saves; jump reach is not read from Agility).
  - Heart: only the Long Dry dam's pace, `placestory/longdry/dam.js:176`. **Not built:** fewer greets for a stray (Charmer's rungs as a curve) and gift chances.
  - Courage "fight tells and the dark" are only partly there (`errands/brave.js`, `rolequest/index.js:234`); not a full curve.
- **§8 Showing it:** built. Home card: `statsCardModel` / `statsCardHtml`, `catstats/card.js:21,64`, used at `ui/dressingroom.js:267` and `:514`. Layout A as chosen. The card opens the Skills sheet (`data-dr-sheet="skills"`, `card.js:84`) which kept its name (§18.4). Cat picker: its own page, `pickerHtml`, `catstats/live.js:142` (§17.1). End of walk: `takeGrowth` / `growthCardHtml`, `catstats/grow.js:125`, `catstats/growcard.js:68`, shown from `game/walkbank.js:151`; a new star pops on the card. Words in `catstats/words.js`. Not built: the "My cat" rename (the Menu already uses that name), and the card replacing the 🏆 rank pill ("a separate decision", still open).
- **§9 Saved state:** built differently. `state.catStats[catId] = { grow, skills }` and `catStatsSince`: `types/save.d.ts:539,541`, sanitizer `progsanitize.js:545,624`, `catstats/save.js`; in the format keys list (`test/fixtures/save-keys.json`, `SAVE_FORMAT` is 18, `saveformat.js:10`). Lazy per-cat conversion as in §15.5, run again by step 3 (`2126-12-04`, `catstats/held.js:20-26`, `docs/RELEASING.md:107`). Merge across devices (max of growth, union of skills): `catmerge.js:389,394`. **Rank is not in the per-cat stats record:** it has its own `catRanks` / `catRanksSince` (`src/catranks.js`, `progsanitize.js:349`), so it was two save keys, not one. The skill-trials `trialRule` marker was not re-checked here.
- **§10 Constraints:** the builder preview and the picker are lazy (`catstats/liveload.js`); the growth code sits in the walk's lazy chunk. Size baselines are checked by the gates, not by this audit.
- **§11 Approaches:** background.
- **§12 Left to the builder:** done. Numbers are in `tags.js`, `stats.js`, `effects.js`; family profiles drafted (owner check pending); tag table covers every award type (pinned by `test/catstats/tags.test.js`).
- **§13 Build order:** steps 1 to 4 landed (commits 02bdcd8ba, 298433732, e9e39c713, fd91ee08c, 552294701), then the Stealth and card-door follow-up (211f1858c, §18). **The playtest with the children has not been recorded anywhere in the repo.**
- **§14 Done looks like:** six stars on home: yes. Racing grows Speed and the walk card says so: yes (`ERRAND_STATS`, `tags.js:57`). Siamese faster than Persian from day one: yes (`profiles.js` pin test). Long Leap's trial at Agility ★3: yes (`MILESTONES`). Skills kept on every cat: yes (§16.3, §16.7). **The owner's approval of the save change: not recorded in this file.**
- **§15 Settled after the builder check:** built as written, except 15.3 "Heart" effects (see §7 above) and 15.9's "no per-area edits" (a few places read the stars directly: `critters.js`, `roofslife.js`, `longdry/*`).
- **§16 and §17:** built as written (`catstats/effects.js`, `game/bornskills.js`, `catstats/live.js`).
- **§18 Stealth and the card's door:** built (`catstats/effects.js:58`, `catstats/card.js:64`).

### Switch or flag state

None. There is no `?switch`, setting or edition line for cat stats: the card, growth and effects are always on, and `features/editions.json` has **no line for them** (a search for "stat" finds only the `status` fields). The only related switch is `TRIAL_LIVE` (`trialswitch.js:10`, empty, which keeps the three slice-1 movement trials off).

### Decisions for the owner

1. Check the six DRAFT family-cat profiles (`catstats/profiles.js:30-35`: Zeetoo, Robbie, D2, Ribbonkit, Digit, Hagrid).
2. Confirm the save change (§14's last line) is approved: the keys are in the format-18 list and the code is live.
3. Should cat stats get a line in `features/editions.json`, as CLAUDE.md asks for a new feature? (Not changed by this audit.)
4. Build the two missing effects (Heart: stray greets and gift chances; Agility: jump reach and practice counts), or drop them from §7?
5. When to flip the three slice-1 trial skills live (`TRIAL_LIVE`)?
6. Run the playtest with the children (§13) and decide the 🏆 rank pill question.
7. `docs/fun-review-2026-12.md` (named in §1) is not in the tree now; `docs/game-strategy-review-2026-12.md` is the nearest document. Left as written.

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

- **The home screen** (`src/ui/homebase.js` / `dressingroom.js`) gets a stats card under the cat. The owner chose this layout, **A**, from three mockups on 2026-12-03; the others were the cat and her stats side by side, and a Looks/Stats flip. It sits on one screen with the cat in her outfit, then the six stats in two rows of three, the next milestone, Dress up and Menu, and Explore. It builds on the "cat, place, go" home screen of 2026-11-05.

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

## 15. Settled after the builder check (my calls, 2026-12-03; the owner may correct any)

1. **`hasSkill(state, id)` keeps its signature and resolves the walked cat itself** (`equipped.custom`, otherwise `equipped.cat`), reading that cat's `catStats` record. The ~74 callers don't change.
   - Once a save is converted, the old global predicate half (the feat, walk and friend counters) is retired for every skill.
   - A skill is held when it's in the cat's record. It reaches the record by reaching its stat level, plus a trial where one exists.
   - `skillProgress` and the Skills sheet read the stat and the milestone level.
2. **Made-cat ids move** when two devices fill the same slot (`relocateCustom` in `src/catmerge.js`).
   - `catStats` is re-keyed there exactly as `scars` and `equipped.custom` are.
   - A sleeping cat carries her record into `sleepingCats` and back.
   - Deleting a cat deletes her record, so a new cat in that slot starts fresh.
   - The sanitiser prunes records whose cat no longer exists, as the scars sanitiser does.
3. **The breed perks**, split by kind:
   - **Pace comes from Speed as a smooth curve, not whole stars.** A preset's starting Speed may be fractional (stars show whole, plus a bar), set so its day-one pace equals today's `2.2 + speed × 0.8` exactly. So "Siamese faster than Persian, as today" holds, and Speed's effect per star is sized to today's spread, not 10–15%.
   - **Dog and stray-swat immunity**, Fearless and Steady today, comes from **Courage ★3 or more**. The Maine Coon and the Black Cat start there. Other cats can earn it.
   - **Keen nose's three effects** (reveal 14 m vs 7 m, auto-sniff 30 m vs 18 m, the fight's longer look) become curves on **Senses**, with the Tabby's start reproducing today's values.
   - **Steady's puddle balk** becomes Courage ★3.
   - **What stays with the breed as personality, with no stat:** Napper's idle timings, Pouncer's catch line, each special's fight edge (`EDGE_BY_SPECIAL`), and Hagrid's hen behaviour (`bird`, `henFightState`). These are quirks, not strengths.
   - **Hagrid** gets a profile and a card like any family cat (the owner checks it). He stays excluded from scars.
4. **Stats are local.** Co-walks, ghosts and remote cats send nothing new. Each device applies its own child's stats to its own cat. There's no change to the `profiles` table, and no child's stats are shared.
5. **The conversion is lazy and per cat.**
   - The first time a cat is read after this ships, a missing record is filled: her derived start, plus every skill the save held, **if she was owned when the save converted**. A one-time marker, `catStatsSince`, records the date.
   - A cat added later starts with her profile and no skills.
   - `state.skills` keeps being written as the union of all cats' skills, so old clients still work. A converted client ignores it.
   - The skill-trials core lands first. This conversion carries its Long Leap result over.
6. **The made-cat recipe, exact:**
   - Every stat starts at 2★ (12 stars).
   - **Personality** gives +1 to its stat and −1 to its opposite. The opposites: Chaser Speed↔Stealth, Napper Stealth↔Speed, Pouncer Agility↔Heart, Steady Heart↔Agility, Keen nose Senses↔Courage, Fearless Courage↔Senses.
   - **Body** gives +1 and −1 too:
     - `size` ≤ 0.95 is small: +Agility −Courage;
     - `size` ≥ 1.05 is large: +Courage −Agility;
     - in between, fur decides: fluffy or long gives +Heart −Speed, short gives +Speed −Heart.
   - **Looks** give exactly one gift of **+½ star**, never taking anything. The first match wins, in this order: a scar (Courage), eye colour (gold or copper → Courage, green → Senses, blue → Stealth), coat (ginger → Courage, black → Stealth), patches (Senses). With no match, the gift goes to Heart.
   - Every cat therefore starts at 12½ stars: equal totals, with looks only ever adding. Stats are clamped to 1–4★ at the start.
   - Presets carry the same ½-star gift on their strongest stat, so totals match.
7. **Growth is stored as points**, with the star curve applied on read. Start plus growth is clamped at 5★, and the sanitiser clamps hostile values. The catch-up compares a stat against the average of start plus growth.
8. **Gates:** no activity requires a star level, and skills still open keyed content (the owner's "skills are keys"). Every cat can earn every skill by growing the stat and passing the trial, so nothing is closed to a cat for good.
9. **Plumbing:** growth comes from **one hook on the existing award and feat stream** (`log.award(type, key)` and the traversal tally). The tag table maps award types to stats, and the award key de-duplicates within a walk. There are no per-area edits, and `walk.js` and `main.js` stay line-neutral.

## 16. Settled while building step 3 (the builder's calls; the owner may correct any)

1. **The breed's old pace and perk are a floor for made cats.** The §15.6 recipe can put a made cat below her breed (a fluffy Pouncer's Speed is 1, a small Fearless cat's Courage is under 3). Her stars and card follow the recipe; in play she never gets less than her breed gave, and her Speed grows from the higher of the two (`src/catstats/effects.js`).
2. **A save step 1 converted is converted once more.** Step 1 set `catStatsSince` while skills still worked for every cat. Step 3's conversion writes the day a century on (`2126-12-04`), so a plain date means "run it again". The shape is unchanged.
3. **The conversion also takes skills held only through an old counter**, and gives them to sleeping cats too.
4. **Long Leap's clock** is 10% longer for each Agility star above 3.
5. **Keen nose curves:** plain up to Senses 2, the keen value at 3.5, then +1.5 m reveal and +2.5 m sniff per star. The fight's longer look grows from 0 at Senses 2 to the full second at 3.5.
6. **Couch co-op:** cat two walks at her own Speed and Senses; the skills are still those of cat one's cat.
7. **A ready Long Leap trial is kept.** When the conversion meets a full leap counter with the trial not passed, it raises each owned cat's Agility growth (awake or asleep) to the trial's star. Nothing is lowered. Those cats also hold what Agility 3 opens without a trial (Tightrope Tail).
8. **Born skills are quiet.** At a walk's start, the skills the cat's stars already give are written without a card each (`src/game/bornskills.js`). A child who had walked before the conversion gets one card naming them, on the first walk, if no walk was finished on or after the conversion's day. A star reached in play gets its own card.

## 17. Settled while building step 4 (the builder's calls; the owner may correct any)

1. **The cat picker is its own page**, behind "⭐ Pick a cat" on the home screen's stage: every cat with its six stars, hers first, then locked ones. The strip's small tiles cannot hold six stars, and home stays on one screen (layout A). A tap on a row does what a tap on that cat's tile does.
2. **Made cats keep recipe stars (§16.1), with a line under them** where the breed gives more in play: legs quicker than Speed shows, dogs (and puddles) not bothering her, a nose reaching further. The line shows in the builder, the picker and on home, and goes once the stars catch up.
3. **The builder's card is six across** under the cat and stays on screen while she scrolls the choices.

## 18. Stealth in play and the card's door (follow-up; the owner may correct any)

1. **Stealth:** each star above 1 takes 10% off the distance at which little prey notices her (`noticeScale`, `src/catstats/effects.js`): mice, rats, squirrels, rabbits, frogs, birds, seagulls and the stalking errand's prey. One star is the game as it was.
2. **Sleepers:** a Rooftops house cat takes longer to stir by the same factor (0.6 s at one star, 1 s at five). It always still stirs.
3. **Left alone:** the Gorge goat (a sight, not prey), a meow's startle, job and story movers, trials, the market keeper, dogs (Courage), shy strays, and the other places' sleeping creatures (they wake as a greeting).
4. **The card** opens the Skills sheet. The whole card takes a tap; a small "Skills ›" button in it serves keyboard and pad. A locked cat on show has no door, because the sheet is the walked cat's. The sheet keeps its name: "My cat" is already the Menu's cat-login tile.

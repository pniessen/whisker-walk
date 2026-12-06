# Special clan roles earned by deeds: role quests (design)

Status: design, 2026-12-06. Docs only: no game code was changed, nothing here is built. The save shape (section 6) is on the
owner's approval list: nothing that grows the save merges before the owner says yes to it.

Read alongside: `src/catrole.js` (today's walk-count picks), `src/catranks.js` (rank by deeds), `src/ui/rolecard.js` (the My role
card), `src/game/rolewalk.js` and `src/rolelines.js` (today's role lines and goal row), `src/jobs/` (recipes, kinds, movers, actors,
help ladder), `src/errands/` (the six errands and their start spots), `src/catstats/` (six stats, tags, effects),
`src/placestory/longdry/promotion.js` and `campring.js` on branch `apprentice-ceremony` (PR #242, the apprentice ceremony),
`docs/game-strategy-review-2026-12.md` sections 3 and 7, `docs/superpowers/specs/2026-12-03-long-dry-design.md`,
`docs/superpowers/specs/2026-12-03-cat-stats-design.md`, `docs/save-format.md`.

## The owner's decisions (2026-12-06; fixed, not reopened here)

1. **Earned by a short role quest.** The role's mentor asks for 3 deeds in the world, then a small ceremony like the new apprentice
   ceremony. Example, medicine cat: find 3 healing herbs, treat a hurt warrior, sort the herb store.
2. **Once held, a role gives all of these:** (a) a role **duty** on each walk, one small role-flavoured job; (b) the title plus a small
   **look**; (c) clan cats **react** more: greet her by role and ask role things; (d) a small **ability** that is never required to
   finish anything.
3. **One role at a time.** Earned roles are kept, and she switches between them on the role card.
4. **Leader** only after **deputy** plus a **big deed** (the Long Dry finished, or leading the clan at a Gathering), with a leader ceremony.

---

## 1. Intent and why

Today a cat with 20 to 30 walks may pick any special role from a list (`ROLE_RULES.picks`, `src/catrole.js`). Every cat that has
played a few weeks passed those counts long ago, so the roles are a costume rack: a title, three lines a clan cat says, and one extra
row in the goals box. The strategy review calls this "the last place a count stands in for a deed" (section 3.3) and notes that after
the warrior ceremony **nothing follows** (section 7, item 1).

Role quests give the ladder its next rungs: **kit, apprentice, warrior, then a role she earned**. The sentence a child should be able to
say: *"My cat is a warrior of her clan. I'm doing the medicine cat quest: I found the herbs and helped a hurt warrior, and now I have to
sort the herb store. Then there's a ceremony."* And once she holds it: *"I'm the medicine cat, so every walk I gather herbs, and the
cats come to me with sore paws."*

The design reuses what is already built and tested: the jobs' step machines, movers, actors and help ladder for the deeds; the errands
for the duties; the apprentice ceremony's camp ring for every ceremony; the stats for the abilities; the scar, tint and name-tag paths for
the looks; the role lines and the room's `role` field for the reactions.

## 2. Goals, non-goals, anti-goals

**Goals**
- Each special role is earned by three deeds and a ceremony, in her own clan's territory, guided by the world (the jobs' rule: no text
  between a deed's opening and its end).
- A held role changes every walk a little: a duty, a look, cats who know her, one small ability.
- Nothing earned before is lost: a role a cat picked by walk count is kept, whole.
- Both word sets work. Where the everyday set has no such role, it says so by design (section 5).
- Small, separately mergeable milestones; the first is one role end to end.

**Non-goals**
- No new rank. Kit, apprentice, warrior stay as they are (`catranks.js`).
- No new skill. A role is not one of the 14 skills, and no skill gates a role.
- No change to how the Long Dry raises rank, and no replay of it.
- No co-walk deeds or ceremonies in the first release (the Long Dry's and the trials' rule: solo).
- No new map geometry. Deeds use the territories as built.

**Anti-goals** (the players are 9 and 11; the 11-year-old loves Warrior Cats)
- **No punishment, nothing lost.** A deed that goes wrong puts her back to try again (the jobs' retry). Walking away keeps every
  finished deed. A duty skipped costs nothing. Switching roles loses nothing.
- **No grind.** Three deeds, each a few minutes; a quest is one to three walks.
- **No illness, injury or loss on screen.** The hurt warrior has a sore paw ("a scrape is as bad as it gets", `rolelines.js`). No
  cat dies or leaves; an old leader steps down kindly (owner question 2).
- **No series names in public files.** Every line goes through `phrase()` and `rankWord()`; the family's own words stay sealed
  (`src/seriesvault.js`).
- Fairness between the siblings is not a worry (owner): no balancing between their saves.

## 3. How roles relate to rank

**A role needs warrior first** (stored rank 2, `catranks.js` `rankStep(state, id) >= 2`). Why:
- It is the books' order: the special roles are given to warriors, and an elder is a warrior who retires.
- It makes one ladder that reads in a sentence: kit, apprentice, warrior, then a role. The role card's "Next step" after warrior,
  which today says "after a trial that is coming later", now names the role quests.
- The deeds send her round the territory alone and give her charge of other cats, which an apprentice does with a mentor beside her.

**A cat that is not a warrior yet:** the role card lists the roles with one line, "Open when {name} is a {warrior word}", and nothing
else. No mentor waits at camp for her. Today the warriors are the cat that walked the Long Dry's ceremony and every made cat whose walks
made her one at the conversion (`startingRanks`). A ready-made cat starts as an apprentice and has no road to warrior yet (strategy
review item 15). Whether an apprentice may start a role quest anyway is **owner question 1**.

**Keeping is never gated** (`catrole.js`'s rule, "thresholds gate the offering, never the keeping"): a role a cat holds stays hers
whatever her rank, and the leader a cat picked by walk count stays a leader though she never was a deputy.

**The leader's gate:** warrior, **deputy held**, and the **Long Dry finished** by this player (`placeStories.longdry.done === 1`).
The leader quest's own third deed is **leading the clan at a Gathering**, so both of the owner's big deeds are in it. The colony and
home-group facts that the walk-count leader needed (`ROLE_RULES.picks.leader`) are dropped: the owner's rule 4 names the whole gate
(my call).

All quests also need a **home clan picked** (`clanPick.mine`), because the deeds happen in her clan's territory. Without one the card
says what it says today ("Choose a home group in Change place first").

## 4. How a quest plays (common to every role)

**Starting.** On the My role card she taps a role she does not hold: "Start the {role} quest". That makes it her **one open quest**
(`quest`, section 6). On her next solo walk in her home territory, the mentor waits at the camp with the quest marker the errands
already use. Walking up to the mentor plays the deed's opening glimpse and the deed begins, exactly as a place job starts when its
trouble is noticed (`src/jobs/notice.js`). One quest is open at a time; starting another keeps the first one's finished deeds.

**Deeds.** Three per role, offered in order (the first one not done). Each deed is a short **job recipe** (`src/jobs/recipe.js`): a
premise line from the mentor, 3 to 5 steps from the existing kinds (`listen`, `reach`, `search`, `carry`, `lead`, `hunt`, `repeat`,
`sneak`), and a finish line. It runs on the jobs runner, so it has the glimpse, cue sounds, sparkle and the help ladder (40 and 90
seconds) with no new code. A deed that fails puts her back (the kinds' retry). Only finished deeds are saved; a walk that ends mid-deed
starts that deed over next time.

**Where.** Her home territory (one of Woods, River, Moor, Pines, Gorge), placed from anchors the territory already has, so no
coordinates are hand-typed where an anchor fits:
- the camp: `campLayout(area)` (den, rock, seats including `seats.elders`) and the Long Dry's `STAND` spot before the rock;
- the clan cast: `castFor(area)` (leader slot 0, elder slot 1, kits 2 and 3, warriors 4 to 6, apprentices 7 and 8; all in the core
  nine shown on every tier);
- the errand start spots: `src/errands/spots.js` (each territory has `sniff`, `stalk`, `lend`, `hop`, `race` and mostly `brave`);
- the place's find spots and scenics (`areaData.collectibles`, `areaData.scenics`).
A test checks every placed spot against the built world, as `test/errandspots.test.js` does for the errands.

**Story first.** While a Long Dry chapter waits in this territory, the mentor does not appear and the card names the chapter (the job
sets' rule, `src/jobs/jobset.js`). The leader's Gathering deed is on the Pines island; see section 5.5.

**The ceremony.** When the third deed is done, the ceremony **waits at the camp**: at once if she is there, else on her next solo walk
in her home territory. It is the apprentice ceremony's scene with other words: fade to the camp, the clan seated round her
(`campring.js` `seatClan`), the leader on the rock speaks, her mentor steps out and touches noses, the clan calls her name and role,
fade back. About 20 seconds; Skip, Escape, the pad's B or a held press skip it; reduced motion uses cuts. **The role is written to the
save the moment the scene starts** (as `promotion.js` does: "the rank is already hers; this only shows it"), so a skipped or interrupted
ceremony loses nothing. She wears the new role at once (`on`), and the ceremony pays 25 paws once ever (a story finish's rate).

**Pay and growth.** A deed pays like a place job, once ever per deed. A deed grows the role's stat at the jobs' size and a duty at the
errands' size (`src/catstats/tags.js`; one new tag row per role, section 5 names the stat).

**Co-walks.** Deeds, mentors and ceremonies are solo-only in the first release. In a room the duty runs for each player on her own
screen (the errands' rule: hers alone, never sent), the look shows on the other screen through the room profile's existing `role` field
(`customcats.js` `roleField`), and the reactions are local lines.

**The duty.** Once a walk, in the territories owner question 4 settles (recommended: all five clan territories). A clan cat **asks**
her for it (this is reaction (c)'s "ask role things"), or she walks to the duty's spot. It is an errand: never saved, cannot fail,
walking off ends it with nothing lost, never held back by a story. It replaces today's role goal row (`ROLE_GOAL` in the goals box) for
that role; the kit's and apprentice's rows are unchanged. The role card names today's duty in one line.

**The ability.** Always on while the role is worn, never required to finish anything, and leaning on a stat where one fits.

## 5. The five roles

Words below are **our own**, in two columns: the everyday set (`src/offclanwords.js`: crew, home base, kitten, scout, ranger, doc,
wise cat, first cat) and the family's set (the series' rank words, said through `rankWord()`; where a line needs a word only the family
may say, its override goes in the sealed vault, never in a public file). `{name}` is her cat's shown name, `{clan}` the clan's or crew's
name, `{role}` is `rankWord(role)`, `{mentor}` the mentor's name. Final wording is the builder's, inside these meanings.

**The everyday set has no deputy and no queen by design** (`offclanwords.js` header: "a second-in-command, a mother rank" are things a
reader of this set never sees; `RANK_AS` folds both into the ranger). So those two quests are **clan only**: in the everyday set they
are not offered, and a deputy or queen she holds reads as a ranger and is kept (today's `effectiveRole` behaviour), so switching sets
back restores it. What that means for the everyday leader is **owner question 3**.

### 5.1 Medicine cat (everyday: doc) — the pilot

| | |
|---|---|
| **Mentor** | The clan's old medicine cat: a **quest-only cat actor** (`createCatActor`, `src/jobs/actors.js`) in the clan's coats, sitting by the den. The cast has no medicine cat (`CAST_RANKS`), and adding a cast seat would move pinned names, so the mentor is an actor, named from the set's closed name list, seeded `{clan}|medicine`, never a published name (`DENIED_NAMES`) and never a cast cat's name. She stays at the den on later walks while the role is held, so the medicine cat has a friend there. |
| **Deed 1: three healing herbs** | `listen` (the mentor shows a herb: glimpse) → `search` with three herb sprigs at three of the territory's find spots (the `sniff` spot's target and two collectibles) → `carry` one sprig to the den. Reuses search, carry, sparkle. New: a small `herb` item mesh in `src/jobs/itemmeshes.js` (the den's `herbBundle` look from `src/world/dendetail.js`, shrunk). |
| **Deed 2: a hurt warrior** | A warrior (cast slot 4, or an actor in the clan's coats) sits near the `brave` or `lend` spot holding up a sore paw. `carry` a herb from the den to him → `listen` with `hold: 3` beside him ("lick the paw") → he stands and walks off well (actor `walkTo`). |
| **Deed 3: sort the herb store** | Three little herb piles by the den door (props). `repeat`: touch the piles in the order the mentor's sparkle shows, picture only. |
| **Ceremony** | Leader on the rock. Everyday: "{name} has learned every plant that helps. From today, {name} is our {role}!" (doc). Family: the same meaning, "herbs" for "plants". Mentor: "Welcome to the {den word}, {name}." Everyone: "{name}! {name}!" |
| **Duty: gather herbs** | The **sniff out** errand (`src/errands/sniff.js`) with its trail ending at a herb patch, then `carry` the herbs to the den (the lend-a-paw delivery). Asked by a clan cat: "We're low on plants. Could you find some?" (everyday) / "...herbs..." (family). Stat: **Senses**. |
| **Look: herb pouch** | A small leaf pouch at the neck, drawn while the role is worn **when her neck slot is empty**; one mesh, under the neck items' triangle cap, left out of the `simple` crowd build. |
| **Reactions** | Greeting by role: "Hello, {role}!" Asks: the three existing lines ("My paw is sore. Could you look at it?" and two more, `rolelines.js`); if she stays beside the asking cat for 2 seconds it purrs "That's better, thank you!" Cats of **other** clans greet her kindly too: "A {role} is welcome here." (medicine cats cross borders in the books; our own words). |
| **Ability: herb nose** | Herbs (the duty's and the quests') and the sniff errand's prints show from farther: `revealRange(breed, min(5, senses + 1))` for herbs only (`src/catstats/effects.js`). Leans on **Senses**. |

### 5.2 Elder (everyday: wise cat)

| | |
|---|---|
| **Mentor** | The camp's elder (cast slot 1). |
| **Deed 1: the old stories** | `reach` the elders' seat (`seats.elders`) → `listen` with `hold: 4` sitting beside the elder while two kits (slots 2, 3) come and sit (actors). |
| **Deed 2: the old path** | `lead`: an apprentice (slot 7, as an actor) follows her from camp along the territory's `hop` course start to a scenic spot (`movers.js` lead). |
| **Deed 3: fresh-kill for the elders** | `hunt` a mouse at the `stalk` spot's prey place → `carry` the mouse to the elders' seat (the Woods' "Hungry elders" job's shape, `src/jobs/places/woods.js` W3). |
| **Ceremony** | "{name} has served {clan} well. From today {name} rests with the elders, and the kits will hear her stories." Everyday: "...{name} is our {role}..." (wise cat). |
| **Duty: tell a story** | Sit on the elders' seat; the kits come and sit round her (actors, seated like the camp ring); after 4 seconds one short story line from a pool of eight per set, seeded by the walk; the kits purr. Asked: "Would you tell us a story, wise one?" (existing line). Stat: **Heart**. |
| **Look: grey muzzle** | The muzzle and chin tinted grey: colour only, **0 meshes, 0 triangles**. |
| **Reactions** | Greeting: "Good day, {role}." Apprentices step aside on the path for her (a short `faceTo` and sit). Existing lines kept. |
| **Ability: a share of fresh-kill** | Once a walk at home, when she sits in camp for 3 seconds, an apprentice brings her a mouse: a small find, paid at the moment rate. Social, not a stat check; its duty grows **Heart**. No slowdown (the owner dropped the elder's slowdown). |

### 5.3 Queen (clan only)

| | |
|---|---|
| **Mentor** | The camp's elder (slot 1), "who has raised many kits". |
| **Deed 1: a kit who wandered off** | A camp kit (slot 2, as an actor) has wandered toward the `hop` start; `lead` it home to the den (the Woods' lost-kitten job's lead, W1). |
| **Deed 2: a soft nest** | `carry` three moss bundles from a fern or soft patch (the `lend` spot's surroundings) to the den (a `carry` step three times, or `repeat` of carries). New: a `moss` item mesh. |
| **Deed 3: hide and seek** | Two kits hide: `search` with two `kitten` items (the existing item kind) at two find spots; then `lead` both home. |
| **Ceremony** | "{name} will keep our kits safe and warm. From today, {name} is our {role}!" |
| **Duty: mind the kits** | The two camp kits follow her on a short loop to a sunny scenic spot and back to the den (`lead` mover, two followers). Asked: "How are the little ones today?" (existing). Stat: **Heart**. |
| **Look: moss-and-feather collar** | A thin moss collar with one feather, in the neck slot when it is empty (the herb pouch's rule). |
| **Reactions** | Kits in camp trot after her for a few metres; existing lines kept; greeting "Hello, {role}!" |
| **Ability: gentle** | A stray in the lend-a-paw "greet" trusts her 1.5 times faster. Leans on **Heart**. |

### 5.4 Deputy (clan only)

| | |
|---|---|
| **Mentor** | The clan's leader (slot 0). |
| **Deed 1: mark the border** | `search` with three border marks on her territory's border with its neighbours (the Woods' border job's "mark the posts" step, W2; the scent puff fx). |
| **Deed 2: lead a patrol** | `lead`: two warriors (slots 4, 5, as actors) follow her round the three marks and back to camp (two lead movers). |
| **Deed 3: see off a stranger** | A stranger (an actor in a neighbour clan's coats) walks in on the intruders' route shape (`src/intruders.js`: in from the edge facing its own land); she runs at it and it flees to the border, a `follow` step until it crosses. No fight. The clock-driven intruders are untouched. |
| **Ceremony** | "{clan} needs a strong {role}. From today, {name} is our {role}!" |
| **Duty: send a patrol** | At the rock she picks one of two border marks by walking to it; two warriors set off there; later in the walk they come back to her with one find (paws). Asked: "Tell us where you need us today." (existing). Stat: **Courage**. |
| **Look: a deputy's scar** | One healed stroke across the shoulder, built as a builder's scar mark (`src/cat/scarmark.js`: its own mesh, at most 8 triangles), while the role is worn and **only when her look has a free scar place** (fewer than the three builder scars a look may hold, `lookScars`). Fight scars (`scarmesh.js`, two strips at most) are untouched. The caps test must cover a full look of scars plus the deputy's mark (`test/catcustom.test.js` covers two today). |
| **Reactions** | Warriors greet "{role}!" and fall in behind her for a few metres; existing lines kept. |
| **Ability: a sharp patrol** | Her patrol brings back two finds, not one; and in her home territory an intruder's cue is heard from farther (Senses counted one star higher for it). Leans on **Senses**. |

### 5.5 Leader (everyday: first cat)

| | |
|---|---|
| **Gate** | Warrior, deputy held, the Long Dry finished by this player (section 3). In the everyday set see owner question 3. |
| **Mentor** | The clan's leader (slot 0), who will step down (owner question 2). |
| **Deed 1: speak from the rock** | `reach` the top of the camp's rock → meow (`listen` with `hold`) → the clan gathers round (`seatClan`), the old leader beside her. |
| **Deed 2: peace with a neighbour** | `reach` her territory's border with a neighbour clan (`clanhomes.js` `neighbours`) → `listen` with `hold: 2` touching noses with that clan's leader (an actor in that clan's coats). |
| **Deed 3: lead the clan to the Gathering** | On a solo Pines walk: `lead` three of her clan's cats over the stepping stones to the island; the Gathering ring forms (the Long Dry's `gathering.js` and the pure parts of `src/world/birthdaygathering.js`: `planGathering`, `gatheringCast`, `gatheringGround`). Her own leader ceremony then waits at her camp. |
| **Ceremony** | The old leader comes down from the rock and she goes up. "{clan}, here is your new {role}: {name}!" A made cat whose name comes from the closed list takes the leader ending she already gets today (`RANK_SUFFIX.leader`, `shownName`). Everyday: the name stays (`storedNames`), "{name} the first cat". |
| **Duty: call the clan** | From the rock she calls; the clan sits round; she sends one patrol (the deputy duty's code) and the patrol comes back with a find. Asked: "Everyone is ready for you to speak." (existing). Stat: **Courage**. |
| **Look** | A little taller (`ROLE_RULES.scale.leader = 1.05`, 0 triangles) and her name tag drawn as the top tag (`tagOptsFor`'s `top`, as the cast's leader's is). |
| **Reactions** | Clan cats sit as she passes; other clans' warriors greet her by title; existing lines kept. |
| **Ability: stand your ground** | An intruder in her home territory leaves when she faces it for 2 seconds; no chase needed (she still may chase). Leans on **Courage** (1 second at Courage 3 or more, `BRAVE_AT`). |

## 6. Save shape (on the owner's approval list)

Two additions and one read rule. Nothing else in the save changes.

### 6.1 New top-level key `catRoles`

```
catRoles: Record<catId, CatRoles>      // default {}
CatRoles = {
  held:  string[]                // the special roles this cat has earned: PICK_ROLES ids, no repeats, in PICK_ROLES order (0..5)
  on:    string | null           // the role she wears now; must be in `held`; null = her rank (today's "Go back to warrior")
  quest: string | null           // her one open quest: a PICK_ROLES id NOT in `held`; null = none
  deeds: Record<string, number>  // deeds done per unfinished quest: key a PICK_ROLES id NOT in `held`, value 1..7
                                 // (bit 0 deed 1, bit 1 deed 2, bit 2 deed 3); 7 = all three, the ceremony waits
}
```

- **Keys** are cat ids as in `catRanks`: a ready-made cat's breed id or a made cat's slot id (`mine1`..`mine5`). Every owned cat can
  hold roles (the owner's 2026-12-03 rule that all cats earn rank, extended to roles; my call).
- **Default:** a cat with nothing (`held: [], on: null, quest: null, deeds: {}`) has **no entry**; a save with no roles has `{}`.
- **Naming:** `catRoles` (per cat, this design) is not `clanRoles` (the colony strays' medicine cat and deputy, `progression.js`)
  and not `customCats[].catRole` (a made cat's birth walks, name stem, legacy pick and seen card). The sanitizer comment says so.

**Sanitizer** (a pure leaf, `src/catroles.js`, in start-up beside `catranks.js`; total: junk gives `{}`):
- not a plain object: `{}`. At most the first 64 keys are read (as `sanitizeCatRanks`); a key is kept only for a cat that exists (a
  preset in the catalogue or a made cat in the save).
- `held`: keep strings that are `PICK_ROLES` ids, drop repeats, sort into `PICK_ROLES` order.
- `on`: kept only if it is in `held`, else `null`.
- `quest`: kept only if it is a `PICK_ROLES` id not in `held`, else `null`.
- `deeds`: keep keys that are `PICK_ROLES` ids not in `held` with whole-number values 1 to 7; drop the rest.
- An entry equal to the default is dropped.
- No gate is checked (rank, deputy, Long Dry): gates decide what is **offered**, never what is **kept**.

### 6.2 New field `sleepingCats[].roles`

A made cat with no slot carries her `CatRoles` on her record (as she carries `rank` and `stats`, `src/catmerge.js`), and it comes back
into `catRoles[newSlot]` when she wakes. Same sanitizer; absent when default.

### 6.3 Existing saves: the walk-count picks are kept, exactly

The **sanitizer folds** a legacy pick: for every made cat (in a slot or sleeping) whose `catRole.pick` is a role `P`:
1. `P` is added to that cat's `held`;
2. if the cat had **no** `catRoles` entry before the fold, `on = P` (she is wearing it today, so she still is); an existing entry's `on` stands;
3. `P` is removed from `quest` and `deeds`;
4. `catRole.pick` is set to `null` (the field stays in `CatRole`; old saves still read).

The fold is pure, total and idempotent, so it runs on every load and on every merge result (both go through `sanitizeSave`). A leader
kept this way is a leader without having been a deputy; a cat that picked a role and later went back to warrior (`pick: null`) has
nothing to fold. Ready-made cats could never pick, so they have nothing to fold.

### 6.4 Merge (cloud catch-up, three-way)

One rule in `MERGE_RULES` (`src/catmerge.js`), per cat id present on either side after re-slotting, with `b` = the base's entry (the
default when the base has none; `undefined` when there is no base at all, as `withMergedRole` does):

| Field | Rule | Why |
|---|---|---|
| `held` | union, in `PICK_ROLES` order | a role earned on either device is kept |
| `deeds[r]` | bitwise OR of both sides; then dropped for any `r` in the merged `held` | a deed done on either device is kept |
| `on` | `newer(l.on, c.on, b?.on)`; then `null` if not in merged `held` | a choice: the side that changed it, else the later save |
| `quest` | `newer(l.quest, c.quest, b?.quest)`; then `null` if in merged `held` | a choice |

Also: `relocateCustom` re-slots `catRoles` like `catRanks` (`reslot`), a mover who goes to sleep takes her entry on her as `roles`,
and the same sleeping cat on both sides gets the two `roles` merged by the same rule (no base: the later save for the choices).
Removing a cat deletes her entry, as her rank and stats are deleted today (`progression.js`, the two `delete state.catRanks[id]` places).
`changedAt`'s choice signature (`src/saveformat.js` `choiceSig`) gains each cat's `[id, on, quest]` (not `held` or `deeds`, which only
grow). If merged deeds reach 7 for a role not held, the ceremony simply waits at her camp, as after any third deed.

### 6.5 `SAVE_FORMAT` 2 → 3

Per `docs/save-format.md`, in the pull request that grows the save (milestone 1): raise `SAVE_FORMAT` to 3; add entry `"3"` to
`test/fixtures/save-keys.json` with every key of `"2"` plus `catRoles`; the merge rule above and a sentinel in `test/savekeys.test.js`;
the types (`CatRoles`, `State.catRoles`, `CustomCat.roles`) in `src/types/save.d.ts`; a line in the log of bumps: "3 (date):
`catRoles` (earned special roles, open quest, deeds per cat) and `sleepingCats[].roles`; walk-count picks folded into `catRoles`.
An older build stops pushing to a cloud save with format 3 and asks for an update." No Supabase change: the server stores the save
whole and checks only its size, and `catRoles` adds at most a few kB at the 64-key limit (tens of bytes for a real family).

## 7. Start-up and chunk budget

- **Start-up** gains only: the `catroles.js` leaf (sanitizer, fold, read rules: `heldRoles`, `roleOn`, `openQuest`, `deedsDone`,
  `ceremonyWaits`; about 0.6 kB gzipped), the three role marks in the cat drawing (grey tint, one more scar mark, leader scale: about
  0.3 kB) and the two neck items (about 0.4 kB each, built only when drawn). Expected total under 1.5 kB, recorded once per milestone
  with `node scripts/recordstartup.mjs` and its reason, well under the 720 kB ceiling (recorded 690.09 kB).
- **Lazy:** a new `src/rolequest/` folder, fetched by the walk only when the walked cat has an open quest, a ceremony waiting, or a
  role with a duty, and the walk is in a place where those can run. A shared core (gate, mentor placement, the ceremony scene on
  `campring.js`, the duty hook) and **one chunk per role** (its deed recipes, duty and words). New ceiling in `scripts/buildjson.mjs`
  beside `STORY_ENTRY_MODULES`: **20 kB gzipped** per role chunk with the core. The deed recipes are handed to the walk's job set at
  run time and are **not** in `RECIPES_BY_PLACE`, so `JOBS_KEY` (the rooms' recipe list) does not change; they are solo-only.
- The role card (`rolecard.js`) and the walk lines (`rolewalk.js`, `rolelines.js`) are lazy already and stay so.
- `campring.js` is in the Long Dry's chunk today; the builder checks the chunk graph (moving it to a shared lazy module if importing it
  would pull the Long Dry's chapters into the role chunks).

## 8. Milestones

Each is its own pull request, mergeable on green. The quests run behind **`?rolequests=1`** (`src/rolequestflag.js`, read at call
time, as `longdryflag.js`) until the children have played the pilot; turning it on for everyone is a one-line change after that.

1. **M1: save shape and the card's switch** (no new play; needs the owner's yes on section 6). `catroles.js`, the fold, sleeping
   cats, the merge rule, `choiceSig`, `SAVE_FORMAT` 3, types, tests. The My role card reads `catRoles`: held roles as switch buttons
   for **every** owned cat (ready-made cats too), "Go back to {warrior word}". Walk-count picking stays for now, but a pick writes
   `held` and `on` instead of `catRole.pick`. Visible change: none beyond ready-made warriors seeing the card's role section.
2. **M2: the medicine cat, end to end (the pilot)**, behind the flag: the quest start on the card, the mentor actor, three deed
   recipes in all five territories with the placement test, the ceremony, the duty, the herb pouch, the greetings and asks, herb nose,
   the tag rows. With the flag on, the medicine cat is no longer offered by walk count.
3. **M3: playtest and switch on.** The children play M2; fixes; the flag defaults on. From here each new role ships with no flag.
4. **M4: the elder** (both sets; zero-triangle look; reuses the W3 hunt-and-carry and the lead mover).
5. **M5: the queen** (clan only; the lead mover with two followers; the `moss` item).
6. **M6: the deputy** (clan only; border marks, patrol with two followers, the stranger chase; the scar-mark caps test).
7. **M7: the leader** (the gate, the Gathering deed on the island, the leader ceremony, the old leader stepping aside per owner
   question 2, taller and top tag).
8. **M8: clean-up.** Walk-count picks are gone (every role has a quest): `ROLE_RULES.picks` walk numbers, `walksToGo`, `pickableRoles`'
   walk test and the card's "N more walks" lines go; the special roles' `ROLE_GOAL` rows go (each role's duty replaced its row at its
   own milestone).

**Why the medicine cat is the pilot:** it is the owner's own worked example, so the deeds are already agreed; its three deeds need
only the plainest, best-tested kinds (`search`, `carry`, `listen`, `repeat`) and no mover; it exists in **both** word sets (the doc),
so the pilot proves the everyday path too, which the queen and deputy cannot; its duty is an existing errand (sniff out) with a carry;
its ability is one call to an existing stat function; and it is the role the Warrior Cats reader is likeliest to want first. The elder
would be cheaper but proves less.

## 9. Left to the builder

- Exact spots per territory, chosen from the anchors in section 4 and fixed where the placement test rejects one.
- The `herb` and `moss` item meshes, the herb piles and the two neck items, under the existing caps; **pictures of every look go to
  the owner** before the look merges (the owner approves looks from pictures).
- Final wording inside the meanings given, in both sets; family-only words in the vault; `test/clanphrases.test.js` and the
  bundled-words check green.
- The ceremony's shots (the apprentice ceremony's plan, re-aimed).
- The tag rows (one award type per role's deed and duty) and `test/catstats/tags.test.js`.
- The chunk split and the ceiling entry; the start-up record with its reason.
- Tests: sanitizer and fold (junk, limits, idempotence, legacy leader), the merge table (each row, both directions, with and without
  base, sleepers), the save-keys entry, the placement test, a deed run per kind, the ceremony writes the role at its start, the gate
  table, both word sets.

---

## 10. Builder check

Read as a builder who knows only this document. Questions, and where the answer is.

| # | Question | Answer |
|---|---|---|
| 1 | Where does a quest start: card or world? | Card picks it (one open quest), world delivers it: the mentor at camp (section 4). |
| 2 | Can two quests be open? | No; one `quest`. Starting another keeps the old one's `deeds` (section 6.1). |
| 3 | Must deeds be done in order? | Offered in order; stored as bits, so a merge may fill any (section 4). |
| 4 | What if the walk ends mid-deed or mid-ceremony? | Only finished deeds are saved; the role is written when the ceremony starts (section 4). |
| 5 | Can a deed fail? | Kinds that can fail retry in place, as jobs do; nothing is lost (section 4). |
| 6 | Do deeds count on a co-walk? | No, solo only; duty, look and lines work in a room (section 4). |
| 7 | What is paid? | A deed: a place job's pay, once ever; ceremony: 25 paws once; duty: the errands' pay, once a walk (section 4). My call. |
| 8 | Her home clan changes mid-quest? | Deeds belong to the cat and stay; the mentor waits in the new home camp. My call. |
| 9 | A Long Dry chapter waits in the territory? | Story first: no mentor there, the card names the chapter (section 4). |
| 10 | The medicine cat and queen have no cast seat. Who mentors? | Medicine: a quest-only cat actor at the den; queen: the elder, slot 1 (section 5). |
| 11 | Are recipes in `RECIPES_BY_PLACE`, and does `JOBS_KEY` move? | No and no: dealt at run time, solo-only (section 7). |
| 12 | Which cat holds the role when she switches cat? | The cat she walks; every owned cat has her own `catRoles` entry (section 6.1). |
| 13 | Does the old role goal row stay? | Replaced by the duty for each special role at its milestone; kit and apprentice rows stay (sections 4, 8). |
| 14 | What does the other screen in a room see? | The look, from the room profile's existing `role` field; nothing new is sent (section 4). |
| 15 | Is the look a wearable she owns? | No: a role mark drawn while the role is worn; neck items only in an empty neck slot. No catalogue id, so no extra format bump. My call. |
| 16 | Leader's name ending? | The existing `RANK_SUFFIX.leader` through `shownName`, as today (section 5.5). |
| 17 | Does the elder walk slower? | No; the owner dropped that (`catrole.js`). |
| 18 | Do the colony and home-group facts still gate the leader? | No; the gate is warrior, deputy, Long Dry finished (section 3). My call. |
| 19 | Is she shown her new role straight after the ceremony? | Yes, `on` is set to it. My call. |
| 20 | What does `effectiveRole` read now? | `catRoles[id].on` when the set can show it, else the earned rank; `catRole.pick` is always null after the fold (sections 6.3, 5). |
| 21 | A cat with deeds 7 and no ceremony seen (merge)? | The ceremony waits at camp (section 6.4). |

What only the owner can answer follows.

## Owner questions

**1. Cats that are not warriors yet.** Today only the cat that walked the Long Dry's ceremony and made cats who were warriors by walk
count are warriors; a ready-made cat stays an apprentice until the later-cat warrior path exists (strategy review item 15).
- A. Warrior first for every role; other cats wait for the later-cat path. Clean ladder; both children's main cats can start now.
- B. An apprentice may take the **medicine cat** quest only (in the books medicine cats train from apprentices); the rest need warrior.
- C. Any apprentice may take a role quest, and its ceremony makes her a warrior as well.

**Recommendation: A.** It keeps one ladder a child can say in a sentence, and the later-cat path is already on the road map.

**2. Her clan's own leader and deputy when her cat takes the role.** Every camp has a leader (slot 0) and, on the high tier, a deputy
(slot 9).
- A. They step aside kindly while her cat wears that role: the old leader joins the elders (sits on the elders' seat, shown as an
  elder), the old deputy becomes a warrior, and the rock is hers in every camp scene. Switching role back restores them.
- B. They stay as they are; her cat is a second leader or deputy beside them (cheapest; not how a clan works in the books).
- C. They stay as they are, but every ceremony and the rock are hers.

**Recommendation: A.** It is the books' shape with nobody lost, and the cast is derived, so it is a read rule, not a save change.

**3. The everyday words have no deputy and no queen (by design), so the leader's "after deputy" cannot hold there.**
- A. In the everyday set the deputy and queen quests are not offered, and the first cat needs **any one other role** held (doc or wise
  cat) plus the big deed instead of the deputy.
- B. The leader is clan only too: the everyday set offers the doc and the wise cat and no more.
- C. Give the everyday set words for the two ("patrol lead", "kit keeper") and offer all five there.

**Recommendation: A.** It keeps the set as it was chosen and still gives the everyday reader a top rung.

**4. Where the duty runs.** The owner's rule says "on each walk", but clan cats live only in the five clan territories.
- A. Every walk in the **five clan territories**: in her home territory with her own clan, in the other four as a guest helping
  that clan. Town places have none.
- B. Her **home territory** only.
- C. **Every place**: the medicine cat gathers herbs in any green place and the elder tells a story to a place's pets; the other roles
  have none in town.

**Recommendation: A.** It is the closest to "each walk" that still has clan cats to ask her, and it costs no town-place work.

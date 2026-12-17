# Long Shadow Flats: a desert Southwest world (design only, 2026-12-10)

> **Replaced (2026-12-10)** by [one red-rock desert world](2026-12-10-red-rock-desert-design.md). Do not build from this: the owner has ruled out its spire and its coyote.

Lane E7 (future world planning), job `world-plan-desert-southwest`, asked for by the owner on 2026-12-10 ("think Shiprock and Monument Valley"). Docs only: nothing in `src/`, `features/`, `scripts/` or `test/` changes. Players: two children. Gentle, no fail screen, no way to be stuck. Tags: **[E]** read in code or a doc this session, **[J]** my judgment, **(est.)** an estimate. **Facts about real places must be checked against a reliable source before they go on a postcard; legal remarks are recollection, not advice.**

Pictures (gitignored; page `tools/verify/verify-desert-southwest-mockups.html`): `tools/verify/desert-southwest-mockups/{plan,overlook,wash,storm,lead,night,phone}.png`. Flat primitive shapes that show composition and sizes, not the game's renderer, cats or final art.

## Verdict: build with changes

A wide red desert with a huge sky is a feeling no current world gives, and its best moment (the dry wash fills after a storm and the cat runs the bank beside the water) is new. It is worth building **if**:

1. **A Navajo (Diné) reviewer looks at it before the layout slice.** The land it draws on is theirs, and the spire is plainly Shiprock-inspired. Without a reviewer: no spire and no coyote (greybox the rest).
2. **The spire stays outside the world** and nothing in the game ever points at it, and **no butte can be climbed**.
3. **Only one big desert goes ahead.** Do not build this and also Dune Oasis (#511) and an Outback in the same year.
4. **Arches becomes its second zone, not its own world** (see "The trio").

Why not "build" outright: the reviewer is a real lead time, rain and rainbows already ship in two places, and an open desert can feel empty (attack 1). Why not "do not build": the place is cheap to draw (flat ground and a few big shapes), and the cast and moves need no new physics. Effort M, about 12 builder-days plus review (est.).

## Place card (the card the landmarks research would have written)

| | |
|---|---|
| **Place** | Desert Southwest (inspired by Shiprock and Monument Valley); our name **Long Shadow Flats**, a made-up land |
| **Lead** | **Mosey**, an old desert tortoise who likes to wait for rain (our own) |
| **Signature move** | **Race the First Water**: run the bank beside the front of the stream as the dry wash fills |
| **Postcard fact** (to verify) | "Buttes are what is left when wind and water carry away the rock around them. Some dark spires are the hard inside of a very old volcano." Neither Shiprock nor Monument Valley is named unless the reviewer says so. |
| **Effort** | M, about 12 builder-days (est.) |
| **IP risk** | Low for natural landforms [J]. **Cultural risk: high** (a sacred peak and Navajo Nation land). The tribal park has its own rules on commercial photo and film permits ([Navajo Parks permit page](https://navajonationparks.org/permits/commercial-film-photography)); we copy no photograph and no real outline, and a lawyer decides. |
| **Distinct / Value** | 4 / 4 [J] |

## Respect first

- **Shiprock (Tsé Bitʼaʼí, "rock with wings") is sacred to the Diné, and climbing it is banned.** The Navajo Nation banned climbing there and on other spires in 1970; it rises about 1,580 ft above the plain ([Wikipedia](https://en.wikipedia.org/wiki/Shiprock), seen as a search summary; the reviewer or a better source confirms).
- **Monument Valley is a Navajo Tribal Park on Navajo Nation land** ([Navajo Nation Parks rules](https://navajonationparks.org/rules-regulations/)).
- **The rule from the research** (`landmarks-pack.md` section 5, point 3): sacred places are to admire, not playgrounds, and each place has its own cat-scale ground.

What that means here:

| Rule | In this design |
|---|---|
| The spire is only admired from afar | A flat-shaded shape **outside the walkable bounds**, about 150 m from Sunset Rock (picture scale, est.). No path, job, find, Pillar, Twinkle or Map pin ever targets it. No text invites a visit. It is never named. |
| Buttes are not toys | The two near buttes are walls with no ledges; the far ones are outside the bounds. The only things to hop on are small rocks of our own (Sunset Rock, 1.2 m knoll). |
| No Navajo content of our own making | No stories, symbols, patterns, rugs, dress, hogans, sand paintings, sacred places, words or music. No people at all: animals only. |
| Made-up land | Our own name and layout; "inspired by" appears only in design docs and, if the reviewer agrees, on the postcard. |
| Animals that carry meaning | Coyote is a major figure in Diné stories, and Coyote tales are for the cold season ([Wikipedia](https://en.wikipedia.org/wiki/Coyote_(Navajo_mythology)) and [Cultural Survival](https://www.culturalsurvival.org/node/14303), search summaries). So **our coyote is only an animal**: no name, voice, trick or story; it sits far off at dusk and its tail thumps. I recall that owls and lightning-struck things also carry warnings (not confirmed this session): **no owls, and lightning never strikes anything** (a distant sheet flash only). Ravens and horses are ordinary animals. |
| No "Wild West" framing | No cowboys, wagons, "Indians", feathers, or frontier jokes. |

**Does it need a Navajo reviewer before building? Yes**, as the research asks for the Kyoto and Giza places (section 5, point 9), and before slice 1, because the silhouette itself is the sensitive part. Ask them: may the spire shape appear at all; the buttes; the name; coyote, raven, horse, storm and rainbow; the night sky (no named constellations); the postcard wording; and whether the real places should be named. A paid review is the owner's budget decision. The review's answer wins over this document.

## How it relates to other places

**Western Town.** The brief says its horizon has red mesas. **I could not find a Western Town design or code on any branch** (searched 2026-12-10), so this rests on the brief's one line. Recommendation: let Long Shadow Flats be **the same made-up land seen up close**, with the two sharing one far-mesa skyline recipe, but (a) Western Town's backdrop shows **mesas only, never the spire**, and (b) no road, story or character runs between them, so a frontier town is never set beside a sacred peak or Navajo land.

| Compared with | Shared | What differs |
|---|---|---|
| **Dune Oasis** (#511, design) | desert, long views, drifting sky colours | Sand, a slide, digging and a caravan there; red rock, rain, a stream and animals here. The closest sibling: **pick one first** |
| **Rock Canyon** (#569, design) | red rock | Enclosed walls and echoes there; open flat and sky here |
| **Outback** (`world-plan-australia`; not pushed when I looked) | red plain, big sky, likely a great sacred rock | I have not read it. If it has an Uluru-like rock, the same "never climb" rule applies, and two such worlds would teach the same thing twice: do not build both |
| **Great Wall** | long views, a postcard | A raised ridge walk with a beacon relay there; a flat open plain and weather here |

### The trio (sibling designs were not pushed when I wrote this)

- **Yosemite** is clearly different [J]: granite walls, giant trees, waterfalls, a green valley. Keep it separate.
- **Arches** is nearly the same world to a child [J]: red sandstone, desert plants, the same animals and sky. **Recommend one world with two zones**: the Flats first (open, weather, admire), and an "Arch Garden" later as a stage east of the Gap (play: walk through and hop over our own small arches). Reasons: one palette, ground, plant set and animal set built once; a staged world has room (150 kB in all, 65 per stage **[E]** `docs/new-world.md` budgets via the build ladder); one map circle instead of two (the walk-around map chunk has 1.7 kB left, `world-build-ladder-design.md`, PR #751). Against: the owner asked for three, and "climb these rocks but not those" needs a clear look. So the Arch zone's climbable rock is low, rounded and visibly small, and the buttes stay sheer. Read the sibling doc before deciding.

## The place: layout (picture: `plan.png`)

**100 x 80 m** walkable (est.; the Reef is 96 x 84 and Snowville 80 x 72 **[E]** `reef.js:2`, `snowvilleplan.js:12`). North up. Flat red ground (at most 0.6 m of roll, est.), the wash cut 0.4 m (est.).

| Spot | Where | Why walk there |
|---|---|---|
| **A. Mile post and road** | south edge, middle | Arrive. A straight road runs north toward the buttes and carries on, painted, past the edge |
| **B. Sunset Rock** | west, a 1.2 m knoll | Sit; the spire and horses are far away; the best photo and the story's end (`overlook.png`) |
| **C. Dry wash and Rock Pool** | a 70 m diagonal from the north-east down to the south-west | The signature move (`wash.png`); wading, never swimming (ankle deep) |
| **D. The Gap** | north-east, between two buttes (11 and 13 m tall, est.), 10 m apart (est.) | The sunset trek through long shadows; stars (`night.png`) |

Mosey's **juniper shade** (south-east) and a **shelter knoll** beside it are home. **Paths:** the road, the wash bank, and two worn tracks (shade to Gap; road to Sunset Rock); open desert is walkable everywhere inside the bounds. **Edges:** thickening sagebrush and a low rise; no cliffs, no water deep enough to swim, no drop. **Horizon:** a ring of flat butte shapes 90 to 130 m out (the camera's far plane is 300 m **[E]** `src/main.js:139`), the spire with two low rock ridges to the north-west, three horses walking slowly, a very big sky.

## What the cat does

1. **Race the First Water (signature).** After the storm a brown-edged water front comes down the wash. The cat runs the **bank** beside it to the Rock Pool, then splashes in the shallows. Nobody can lose: the front waits for her if she falls behind. It is a ribbon whose drawn length grows (est. one mesh); the path is a list of points, the same idea as `pathride.js` **[E]** without a seat. No boat and no ride: **a real flash flood is dangerous, and the game must not show a cat riding one.** If any cat is in the bed when the water is due, Mosey calls ("Up on the bank!") and the front holds until the bed is empty. The journal line says real washes can flood fast.
2. **The sunset trek.** At the day's end the butte shadows stretch across the Gap (two soft decals that lengthen by the walk's second, no real clock). The cat walks from shade to shade to the far end, where the stars come out.
3. **Roadrunner race.** Skitter the roadrunner darts along the road, stops, looks back and waits: the existing follow mover, which has a `wait` mode **[E]** `src/jobs/movers.js:35`.
4. Free life: jackrabbits that bound off and stop, a tortoise to walk beside, ravens that hop and take a shiny thing, the coyote far off at dusk, wading, hopping on small rocks, sitting under a huge sky.

**Reused:** follow movers and job kinds; the rain-then-rainbow timeline (`createRainSchedule`, `src/weather.js:62` **[E]**); the Jungle's rainbow shape (`rainbowGeometry`, `src/world/junglelight.js:48` **[E]**, moved to a small shared module so the two chunks do not import each other); a star `Points` (the Moon's sky is the model); Snowville-style heightfield and merged buckets. **Not needed:** fair ride boarding, the Viking boat's swing, slides. **New:** the water front, the lengthening shadows.

## The arc: "The First Water" (picture: `storm.png`, `lead.png`)

Mosey has waited a long dry while for the pool to fill. Four stages, one a walk, each 3 to 5 minutes (est.). Cues follow the story row of the cue language **[E]** (`2026-12-08-cue-language-design.md`): camera beat on each step, head turn at 10 s, Pillar at 20 s or on a meow, Map pin while a step is open, Call rings from a caller, a spoken line on the second ask; the first time counts as harder.

| Stage | Child-sized steps | Cues |
|---|---|---|
| 1. The dry pool | meet Mosey in the shade; walk with Mosey to the pool; find it empty | Call rings from Mosey; Pillar at the pool |
| 2. Smell of rain | follow Skitter along the road to where the wash starts; look up at the far cloud | Skitter waits and looks back; Pillar on the wash head |
| 3. Wait it out | hop onto the shelter knoll beside Mosey; sit while rain falls far off (about 30 s, est.); look at the rainbow | Pillar on the knoll; sitting is the whole step; no timer shown |
| 4. First water | walk the bank beside the front; splash in the full pool; walk the long shadows to Sunset Rock; sit with Mosey as the stars come out | water front is its own guide; Pillar on pool, then rock |

Nothing is scary: the storm is far, thunder is soft, reduced motion holds the rainbow and the water without flashes. The story works for one cat or two.

## Place jobs

| Job | Steps (existing kinds) | Needs two? |
|---|---|---|
| **Skitter's run** | follow the roadrunner past three cairns (follow) | no; no clock, no winner |
| **Raven's shiny things** | find a dropped button and a ribbon (Twinkle), carry each back to the ravens' rock (carry, reach) | no |
| **Clear the wash** | push a fallen branch out of the wash bed before the rain (push) | **push** with two cats; alone it moves anyway after the usual give-up (`needstwo.js`) |

Errand-level cues after the first time, as the cue language says. The branch job is never offered while water is coming.

## Lead and cast

**Mosey** (tortoise): slow, kind, dry, likes the shade and the smell of rain; talks in short lines. **Skitter** (roadrunner): quick, curious, no words, a bill clack. Neither name is used in `src/`, `docs/` or `features/` (grep, 2026-12-10). Real desert tortoises should never be picked up; the cat never carries or pushes Mosey. Cast: Mosey, Skitter, 3 jackrabbits, 2 ravens, 1 far coyote, 3 far horses (all est.).

## The world tour stop

Venice is stop 1 (`landmarks-pack.md` section 8); this is a later stop. **Arrival:** in the research's tour frame (section 4, the post cat Juniper's balloon, not built), the balloon sets down by the mile post; a 3-second glimpse runs up the road to the buttes and ends on Mosey looking at the dry pool. Without the balloon, it arrives the way the map takes her to any place.

**Different from Venice:** dry and open instead of water and crowded; the weather changes the place instead of boats carrying the cat; no people, shops or buildings.

**Nearest existing places, and why this is not a copy** [J]: the **Gorge** is vertical rock and ledges to climb, this is flat with rock you only look at; the **Moor** is open too, but green, misty and full of paths, with no event that rewrites the ground; the **Moon** has the big starry sky and bare ground, but no weather, water or animals. Honest overlap: rain and a rainbow already happen in the **Jungle** and the **Fair**. The new thing is not the rainbow, it is the wash filling.

## Budget, start-up and files

**Triangles and meshes** (all est.; a row in `test/fixtures/area-budgets.json` is measured in slice 1; for scale Snowville is 47,400 / 6 meshes / 3 casters, the Reef 46,200 / 25 / 2, the Jungle 55,900 / 9 / 4 **[E]**):

| Thing | Triangles (est.) | How |
|---|---|---|
| Ground, wash bed, road | 8,000 | one vertex-coloured heightfield mesh |
| Sagebrush (about 300), 10 junipers, rocks | 14,000 | InstancedMesh for sage, merged buckets |
| Two near buttes, knolls | 1,500 | merged, casters |
| Far buttes, spire, horses | 1,200 | one non-casting mesh |
| Water front, shadows, rainbow, rain, stars | 2,000 | one each; hidden when not used |
| Mosey, Skitter, jackrabbits, ravens, coyote | 6,000 | walk's life |
| **Total** | **about 33,000**; ask for a row of **40,000 / 14 meshes / 3 casters** | |

The scene is draw-call bound, not triangle bound (`docs/VISUAL-PASS.md` section 0 **[E]**), so the mesh count is the number to guard. Shadows: only buttes, knolls and junipers cast. Lite rung: half the sage, no rain streaks.

**Start-up:** 0 growth intended; the world is a lazy, **staged** chunk (area plus plan, weather, life and story stages), est. 50 to 70 kB gz in all, under 65 kB a stage and 150 kB in all. Recorded start-up is 625.93 kB with 0.5 slack **[E]** `test/fixtures/startup-kb.json`. A map circle costs some of the walk-around map chunk's 1.7 kB (PR #751).

**Switch, manifest, editions.** `?shadowflats=1` first, made by `scripts/newworld.mjs` (`--id shadowflats --name "Long Shadow Flats"`) once Hollow's PR #560 merges (still open 2026-12-10). Its manifest row, as the generator writes it:

```json
{ "budget": "staged", "flag": null, "gate": null, "id": "shadowflats", "jobs": null, "map": null,
  "modules": ["src/world/shadowflats.js"], "nameKey": null, "region": null,
  "storyPlace": false, "storyRecord": null, "walksKey": null }
```

When it goes on the map it gains `jobs`, `map`, `nameKey`, region `other` (or a new "world tour" grouping, the owner's call), `storyPlace: true`, `storyRecord` and `walksKey` `"shadowflats"`. The editions line (drafted, not added):

```json
{"id":"world-shadowflats","kind":"feature","desc":"Long Shadow Flats (red buttes, a wash that fills after a storm)","switches":["?shadowflats"],"default":"off; ?shadowflats=1 starts a solo walk there","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not built"}
```

**Save keys.** None while behind the switch. For the map and story, approved in principle (owner, 2026-12-09): area id `shadowflats`, `walks.shadowflats` (without it the count becomes `NaN` **[E]** `docs/new-world.md`), story record `shadowflats`; the three job ids ride in the existing job records. One save-format step per PR, next free number (`src/saveformat.js` is 10 today). **Anything more is "save change: the owner's yes"**: a keepsake or outfit, a photo or postcard collection, "Mosey remembers you".

## Slices for lane L8 d) (one job each)

| # | Slice | What | Weight | Needs |
|---|---|---|---|---|
| 0 | Review | send the pictures and the respect section to a Navajo reviewer | owner | budget |
| 1 | **Layout** | generator run (seam PR), ground, road, wash bed, buttes, knoll, plants, far skyline, bounds, budget row; never-stuck flood test; no spire until slice 0 says yes | 3 | PR #560; review |
| 2 | **Life** | sky and weather, water front and "bed empty" rule, shadows, stars, animals, reduced motion and lite rung; a film on phone | 4 | slice 1 |
| 3 | **Story** | the four stages, three jobs, cues, words, map circle and save step | 3 | slice 2; save step |
| 4 | Arch Garden (optional) | the second zone, from the Arches design | 3 | the owner's merge call |

Slice 1 to 3 weight 10, about 12 builder-days (est.). Tests: a contract file `test/shadowflats.contract.test.js`; a flood from the spawn (every spot reachable, spire and butte tops not); the water front never overlaps a cat in the bed; no cue or goal position falls outside the bounds or on a butte.

## Attacks and answers

1. **"A flat desert is empty and boring."** The strongest attack [J]. Four spots at most 45 s apart (est.), animals that react, a place that changes (rain, water, shadow, stars). If the phone film of slice 2 still feels empty, add plants and rocks before story, or stop.
2. **"It copies a sacred landmark and calls it inspired."** Fair. That is why review comes first, the spire is unreachable and unnamed, and the fallback is no spire. A generic red mesa land still stands.
3. **"A child learns that washes are playgrounds."** The cat stays on the bank, the story makes waiting on high ground a step, and the journal says why. Parents may still prefer no water front; the owner decides.
4. **"The spire is a Where-can't-I-go tease."** A young reader will walk toward it. The edge is a gentle sagebrush rise far from it, with nothing marking it. Mosey never mentions it.
5. **"Rainbow again."** True (see above).
6. **"Too many deserts."** Dune Oasis, Rock Canyon, Sunset Savanna, Outback and this are all warm, open, dry places [J]. The owner should rank them before any is built.
7. **"Stories one stage a walk make the storm wait four visits."** After the story, the storm comes on its own once a walk after about two minutes (est.), so the signature move is always available.
8. **"Dusk and night hide things on a phone."** Night is blue, never black; the cat and cues stay lit; check at 390 x 844 (`phone.png` is only a composition).
9. **"Did you verify?"** The cited code lines and sibling docs were read; the web facts were seen as search summaries, not the pages. **Not verified:** Western Town (not found), the Outback, Yosemite and Arches designs (not pushed), the 1958 park date (left out), every size marked (est.).

## Decisions for the owner

- **D1.** Build (after the changes above), and where it sits among the desert ideas.
- **D2.** Pay a Navajo reviewer. Without one: no spire, no coyote.
- **D3.** Merge Arches as a second zone (recommended) or keep three worlds.
- **D4.** The names *Long Shadow Flats*, *Mosey*, *Skitter*.
- **D5.** The water front, given real flash floods.

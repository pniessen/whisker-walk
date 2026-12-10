# Easter Island (Rapa Nui): should we build it, and what to build instead (design only, 2026-12-09)

Lane E7 (future world planning), job `world-plan-easter-island-2`. Docs only: nothing in `src/`, `test/` or `features/` changes.
The owner asked on 2026-12-09 to consider Easter Island. Players: a girl of 11 and a boy of 9; gentle, no fail screen, no way to be stuck.
Tags: **[E]** read in the code, a doc or a web page this session, **[J]** my judgment, **(est.)** an estimate nothing has measured.

## 0. Should we build it? Verdict: **do not build it as Rapa Nui. Build an invented volcanic island instead, if you want an island stop.**

1. **The moai are ancestors to the Rapa Nui people**, living sacred heritage, not old statues. The game's own research already says leave out unless
   the owner commissions advice from Rapa Nui people ([landmarks pack](../../research/2026-12-08-world-landmarks-pack.md), section 2.11 and rule 3 of section 5) [E].
2. **No Rapa Nui person has been asked.** This page was written without them. I searched for what they have said about moai in games and found
   nothing direct (section 11) [E]. Silence is not consent.
3. **An island called Easter Island without moai disappoints, and with them it breaks rule 1.** Even far away they become a backdrop in a cat game.
4. **Care does not stop at the statues.** A slope slide would copy a real Rapa Nui festival sport (*Haka Pei*, as I recall: **check**), and a lead
   with a "local" name or a story about the old gods would be inventing someone else's culture.
5. **The play does not need the claim.** Grass hills, a crater lake, sea birds, a cove, a boat and wind make a good place on their own.
   Section 3 on is written as that island, working name **Gull Crater Isle** (id `windisle`), and it is buildable as it stands.

**What would change the answer:** the owner commissions and pays Rapa Nui advisers (through a Rapa Nui organisation) **before any art**, they may say no,
and a no ends it. Then the layout here can be revisited with them. Until then, nothing in the game says Rapa Nui, Easter Island or moai.

**What the owner gives up:** the world tour's postcard is about a real place, and an invented island has none. It can still carry one true nature fact
(section 2). If a real place matters more than an island, take the next stop from the research's list instead (Great Wall or Andes, both designed).

## 1. The two variants

| | A: "Rapa Nui-inspired" (not recommended) | B: Gull Crater Isle (recommended) |
|---|---|---|
| Moai | far shapes across the water only; no collider, no route, no interaction, no photo prompt, no job, story or keepsake | none |
| Names | chosen with Rapa Nui people, never by a builder | our own |
| Story | none that touches the past; agreed with advisers | the net floats (section 6) |
| Postcard | a fact approved by the advisers | one nature fact |
| Needs | advisers, their consent, calendar time and money | nothing new |
| Picture | `horizon.png` shows what "far" would look like, as plain blocks with no faces | the other five |

**Rules for A if it were ever commissioned:** nothing to touch, climb, topple, collect or solve; no statue as a toy, a pickup, a map icon or a store image;
no curse, mystery or "who built them" framing (they were made by the Rapa Nui people's ancestors); no invented legends, words, rituals or music; no slope slide.

## 2. Where it sits in the World Tour

Stop 1 is the Venice-inspired canal city (landmarks pack section 8). This would be a later stop, at the **end of the new-worlds ladder**: it is not on
[the build ladder](2026-12-09-world-build-ladder-design.md) (open PR #751) [E].

**The travel moment.** The research's frame is Juniper the post cat's patched balloon (landmarks pack section 4) [E]; none of it is built. Here: the
balloon climbs, there is only sea, a green dot appears, grows into a ring of surf with a round lake in it, and the wind sets the basket down by the cove.
About 6 s (est.), skippable, a plain fade under reduced motion. Slices 1 to 3 start on the landing spot with no travel scene; the balloon is the tour's job.

**The postcard fact (variant B):** "Some lakes sit in the bowl of an old volcano." One line, to be checked against a reliable source before it ships.

**Nearest existing places, and why this is not a copy:**

| Place | What is shared | What is different |
|---|---|---|
| Seaside | beach edge, gulls, a pier, wind (a kite) | land with **sea on every side**; the boat is a ride, not a view; a lake **inside** a hill |
| Lighthouse Point | a headland, sea, weather | no building to centre on; the shape is a ring walk, down into a bowl and up onto a point |
| The Moor | open windy hills | the wind is drawn and leads her (leaning grass, the pennant); the birds are close |
| Venice stop (designed) | a boat | open sea and green slopes, no streets, no crowds, no water as the road |

Honest: the risk is "a second Seaside" [J]. The crater lake and the all-round sea are the two things that must read in slice 1's pictures.

## 3. The place (pictures: `plan.png`, `lake.png`, `phone.png`)

Coordinates in metres, x east, z south, origin at the island's middle. All are **starting values (est.)** for slice 1 to tune.

**Island:** an oval about **84 x 68 m** (the research's cat-scale worlds are 70 to 90 m across, landmarks pack section 1 [E]; the Reef is 96 x 84 [E]).

| # | Spot | Centre (x, z) | Size | What is there |
|---|---|---|---|---|
| 1 | **Landing cove** (spawn at 2, 30) | (2, 27) | about 16 x 12 | jetty 10 x 2.4 m, boat hut 4 x 3.4 m, the boat, Pumice |
| 2 | **Windy hill** | (14, 2) | radius about 12, 5 m high | a pole with a cloth pennant that shows the wind; the whole island in view |
| 3 | **Seabird lookout** | (29, -17) | about 8 x 8 | a knee-high stone lip on the sea side, tropicbirds riding the wind |
| 4 | **Crater lake** (signature) | (-18, -12) | water radius 9, bowl rim radius 13, rim 3 m | reed rafts, a wade-in shore, entry through a gap in the south rim |

- **Paths:** one loop, about **140 m** (from the plan's points): cove, hill, lookout, north side, back to the cove, with a **14 m spur** into the crater.
  About 3 m wide, worn earth. The lake shore is about 50 m from the spawn.
- **Edges:** low dark rocks round the whole coast with a **continuous collider**. No cliff to fall from, no drop in view without a lip.
- **The lake:** a `waters` footprint with a `shallow` width of 3 m, so every cat wades and a cat that can swim swims (`src/player.js:296-345` [E]).
- **Horizon:** sea to the sky on all sides, two small faint far islands, flat clouds. Nothing built on the horizon.

## 4. What the cat does, and what is reused

| Move | What she does | Reuse |
|---|---|---|
| **The boat loop** (signature ride) | hops into the bow at the jetty; Pumice steers one slow loop of the cove, about 60 m, **35 to 60 s** (est.); "Hop off" sets her on the jetty | path-following is `src/world/pathride.js` (`SPECS.boat`: loop, 0.6 to 2.0 m/s) [E]; the seat shape is the Fairground's (`userData.seat`, `src/world/fairrides.js`) [E] |
| **Wade and swim** | out to the reed rafts | the existing water rules; nothing new |
| **Stand in the wind** | at the pennant, sit: fur and grass lean, a bird comes to hang beside her | the sit pose and the Seaside kite's idea (`src/world/seasidekite.js`) [E] |

- The brief names the Viking boat's "path-following": in the code the Viking boat is a **pendulum**, not a path (`src/fairsimrides.js:113-145`) [E], so the ride uses `pathride.js`.
- **No slide** (section 0, point 4). No leap rules and no new movement.
- A cat without the swim skill must still finish everything: the story's lake float sits within the shallow band.

## 5. Characters (all our own)

- **Pumice**, the lead: an old grey cat with a blue neckerchief who looks after the boat. Says little, watches the weather. The name is a stone that floats.
  Not used in `src`, `docs` or `features` (grep, 2026-12-10) [E].
- **Two tropicbirds** (long red tail streamers, a real seabird): they lead, they are never hunted, chased off their nests or fed.
- A few gulls and a crab that sidesteps away. No people.

## 6. The arc: "Four floats" (one walk, about 8 to 12 minutes, est.)

A windy night blew four cork net floats off the boat. Without them Pumice cannot set the net, and the supper boat stays in.
Cues follow the [cue language](2026-12-08-cue-language-design.md): story steps get the Twinkle on a thing to take, Call rings from a caller,
a camera beat on each step, the head turn after 10 s, the Pillar when asked or after 20 s, a map pin while a step is open, meow asks [E].

| Beat | The child does | Cue |
|---|---|---|
| 1 | walks 3 m to Pumice on the jetty | Call rings; one line: "The wind took my floats." |
| 2 | takes float 1, snagged in the grass up the windy hill | Twinkle; camera beat to the hill; the pennant points at it |
| 3 | takes float 2 beside the lookout path | a tropicbird circles over it; Twinkle |
| 4 | walks into the crater and wades to float 3 on the near raft | Twinkle (picture `lake.png`); Pillar if she waits |
| 5 | finds float 4 bobbing in the cove and **rides the boat** to scoop it | Call rings from Pumice at the jetty; the float twinkles on the water |
| 6 | sits beside Pumice while the net goes out at sunset | celebration (white and many colours, never gold stars); birds come home |

Carrying: one float at a time or a count that stays in the walk, never a number on screen to tick off. Nothing can be lost: a dropped float stays where it fell.

## 7. Place jobs (existing step kinds only, `src/jobs/recipe.js:8` [E])

| Job | Steps | Kinds | Needs two |
|---|---|---|---|
| **J1 Supper basket** | take the fish basket from the jetty to the hut, then to the hill for a picnic | `carry` | none |
| **J2 Follow the long tail** | a tropicbird hops perch to perch to a shell it likes; sit and watch | `follow` (it waits for her), `reach` | none |
| **J3 Boat up the slip** | roll the boat up before the weather | `reach`, `carry` | optional **push** moment (`MOMENTS`, `src/jobs/needstwo.js` [E]); solo walks never see it |

Job cues: camera beat on the first step only, Pillar when asked or after 45 s. J3 is the one to cut first.

## 8. Budget and start-up

A new row in `test/fixtures/area-budgets.json` (checked by `test/budget.test.js`) [E]. Never raise another place's row.

| Thing | Triangles (est.) | How |
|---|---|---|
| Island ground (1.5 m grid, vertex colours) | 6,400 | one heightfield |
| Sea, lake, far islands, clouds | 500 | flat discs and cones |
| Grass tufts (1,500 x 6) | 9,000 | one instanced mesh |
| Coast rocks (40 x 80) | 3,200 | one instanced mesh |
| Reeds and rafts | 800 | merged |
| Jetty, hut, pole, lookout lip | 1,700 | merged paint bucket |
| Boat | 600 | its own mesh (it moves) |
| Birds, crab, Pumice | 1,200 | instanced birds, merged cat |
| **Total** | **about 23,500** | |

**Proposed row:** meshes **14**, casters **5**, triangles **40,000** (est.). For scale, measured rows' ceilings: Snowville 6 / 3 / 47,400, Reef 25 / 2 / 46,200,
Seaside 85 / 45 / 34,900 [E]. No transparency beyond the water surface; no particle layer for wind (the grass and pennant show it).

**Start-up:** growth **0 kB** (est.; limit 0.5). The recorded figure is 625.93 kB (`test/fixtures/startup-kb.json`) [E]. The world is a lazy chunk and one stage:
about **30 to 40 kB gz** (est.), under the 110 kB area ceiling and 65 per stage, 150 total (`scripts/buildjson.mjs`) [E].

## 9. Manifest, editions and save (drafted; this PR adds none)

`features/worlds.json`, at slice 1 (the shape is `docs/new-world.md`'s):

```json
{ "budget": "staged", "flag": null, "gate": null, "id": "windisle", "jobs": null, "map": null,
  "modules": ["src/world/windisle.js"], "nameKey": null, "region": null,
  "storyPlace": false, "storyRecord": null, "walksKey": null }
```

At release: `jobs` `"src/jobs/places/windisle.js"`, `map` `{ "node": "windisle", "table": "GATE_PLACES" }` (the balloon, until it exists a gate; D3),
`nameKey` `"CATALOG.areas.windisle.name"`, `region` `"shore"`, `storyPlace` true, `storyRecord` and `walksKey` `"windisle"`.

`features/editions.json`, at slice 1:

```json
{"id":"world-windisle","kind":"feature","desc":"Gull Crater Isle (island walk, slice 1: the place only)","switches":["?windisle"],"default":"off; ?windisle=1 starts a solo walk there","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not built"}
```

**Save keys.** Slices 1 and 2: **none**. Slice 3: the area id `walks.windisle` (`defaultState().walks`, `src/progsanitize.js`) and the story record
`windisle` (`STORY_PLACE_IDS`, `src/placestory/save.js`): new-world ids, records and keys are **approved in principle** (owner, 2026-12-09), one save step,
the next free number (build ladder rule 3). Two checks:

- If the jobs run through the ordinary runner they may record job ids in the save (`src/jobs/jobsave.js`) [E]; confirm in slice 2 that this is the same shape other places use.
- **Save change: the owner's yes** for anything more: a float or feather keepsake, a thing to wear, a den item, a tour album stamp.

## 10. Slice plan (lane L8 d), one job each, behind `?windisle=1`

Built from the world generator, `node scripts/newworld.mjs --id windisle --name "Gull Crater Isle"`, **once Hollow's PR #560 merges** (still open [E]);
see `docs/new-world.md`. Tests go in `test/windisle.contract.test.js`.

| Slice | What | Size (est.) | Done when |
|---|---|---|---|
| **1. Layout** | generator run; plan file; heightfield, coast, lake water, paths, jetty, hut, pole, lookout, budget row | 4 days | a never-stuck flood passes (every free point reaches the spawn; all four spots reachable); pictures show the lake and the all-round sea; a frame time on the iPad 7. **Stop here if it looks like the Seaside** |
| **2. Life** | boat loop and hop off, birds, wind in the grass, Pumice idle, J1 and J2 (J3 if room), reduced motion, lite rung | 4 days | the ride always ends on a free spot (a sweep of inputs); phone and pad checked |
| **3. Story and release** | "Four floats", words in both sets, catalogue row, map, region, save keys | 3 days | the arc walks end to end in fake time from any start; save-keys entry is the previous one byte for byte plus the new keys |

Total about **11 days (est.)**.

## 11. Facts used, and what Rapa Nui sources say

Web search, 2026-12-10; mostly secondary pages. **Check each again before anything player-facing; none goes in the game under variant B.**

- The Rapa Nui community Ma'u Henua administers the national park (sources differ on the year, 2016 to 2018); visitors may not touch the moai or platforms:
  [Rapa Nui National Park, Wikipedia](https://en.wikipedia.org/wiki/Rapa_Nui_National_Park), [Wikivoyage](https://en.wikivoyage.org/wiki/Rapa_Nui_National_Park).
- Rapa Nui representatives asked the British Museum in 2018 to return Hoa Hakananai'a, taken in 1868; opinion on the island is not single:
  [Smithsonian](https://www.smithsonianmag.com/smart-news/british-museum-hosts-rapa-nui-representatives-discuss-repatriation-easter-island-statue-180970878/),
  [British Museum](https://www.britishmuseum.org/about-us/british-museum-story/objects-news/moai).
- The island has crater lakes (Rano Kau's about 900 m across), and one, Rano Raraku, is also the statue quarry:
  [Geography of Easter Island](https://en.wikipedia.org/wiki/Geography_of_Easter_Island).
- Red-tailed tropicbirds nest at Rano Raraku, and a 2017 study listed **cats** among the threats to eggs and chicks (found by the same search; I did not open the study).
  A cat game among real nesting seabirds there is one more awkwardness for variant A.
- Rapa Nui statements about moai in cartoons or games: **none found.** That is a gap in this research, not an answer.

## 12. Attacks on this design, with answers

1. **"Gull Crater Isle is Easter Island with the label filed off."** Partly: a crater lake and tropicbirds came from reading about it. They are also found on many
   volcanic islands (**check** before saying so to a parent). Nothing in B takes a name, shape, statue, sport or story from the Rapa Nui. If the owner feels it is a
   wink, drop the reeds and the red streamers.
2. **"Leaving them out erases a people."** A real concern: caution can become silence. The answer is to include them **with** them or not yet, and the commission route in section 0 is open.
3. **"Museums and films show moai; why not a game?"** A museum can be asked and answered back, and some of that showing is disputed (section 11). A cat game turns a place into a playground; that is what it is for.
4. **"A distant view hurts nobody."** Maybe. I cannot judge that, and neither can the owner alone. It is also the weakest play value for the highest risk.
5. **"It is the Seaside again."** The strongest attack on B [J]. Slice 1 has a stop line for it. If it fails, drop the island and take another stop.
6. **"Cats and seabirds."** Real cats harm nesting birds. Here birds are friends: no hunt job, no stalking beat, no collider that lets her sit on a nest.
7. **"Four floats is a fetch quest."** It is. Variety comes from how each is reached: a climb, a bird, a wade, a ride. Replay is low, as for any one-walk story; jobs and the boat carry later visits.
8. **"A 9-year-old and water."** No drowning, no current, a shallow band to every float, the boat has no fail and Hop off always works.
9. **"A windy place with no wind effect is just a hill."** The pennant, leaning tufts and hanging birds must read at phone size; slice 2 films it.
10. **"Did you verify?"** Read: the files and lines tagged [E]. **Not verified:** triangle and chunk sizes, frame time, ride time, whether `pathride.js` seats a cat in a boat without a new live wrapper
    (the Reef or Crystal wrappers are the pattern), the generator's final output, and every real-world fact beyond a search summary.

## 13. Decisions for the owner

- **D1.** Variant B (recommended), variant A only with commissioned Rapa Nui advisers, or neither.
- **D2.** The name (Gull Crater Isle is a working name; a real small island may use something similar: **check**) and the lead's name, Pumice.
- **D3.** How she gets there before the balloon exists: a teleport gate (recommended) or a road from the Seaside.
- **D4.** Where it queues: last on the new-worlds ladder (recommended), or not queued.

## Pictures (not in git)

`tools/verify/easter-island-mockups/{plan,lake,pumice,boat,phone,horizon}.png`, drawn by the throwaway page `tools/verify/verify-easter-island-mockups.html`
(gitignored) with `scripts/record-page.mjs` over a Vite dev server. Flat primitive shapes: they show layout and sizes, not game art.

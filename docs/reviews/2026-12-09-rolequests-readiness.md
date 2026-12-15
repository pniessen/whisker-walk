# Role quests: can `?rolequests=1` be switched on for the children? (2026-12-09)

**Recommendation: do not switch on yet; fix B1 to B4 first.** B1 ends every walk in a clan territory for any player who has finished
The Long Dry.

Review only. No game code changed, the flag was not flipped, nothing was fixed. Checked on `main` at `86332bbc5` against
`docs/superpowers/specs/2026-12-06-role-quests-design.md`, section 5.

**What landed.** All five quests are in `main`. PRs #262 (medicine), #290 (elder) and #301 (queen) show as closed, but their code
arrived with #258, #307 and #309 (merge train #313): `src/rolequest/deeds.js`, `elderdeeds.js` and `queendeeds.js` exist and run.

## How it was played, and what that does not prove

Headless shell, dev server, everyday words, a made cat of warrior rank, 1280x800 and 390x844 (touch emulation).

- A script moved the cat by setting its position along a walkable path. It did not use the keys or the stick (except holding Shift
  for the mouse). Anything about *feel* is untested.
- Because of B1, a walk could only be played on after the script added the missing method **inside the page** (no file changed).
- Some deeds were marked done in the test save to get past a stall (B3) or to reach a ceremony.
- Reached: all five ceremonies, and all 15 deeds except the elder's old path (deed 2) and the deputy's patrol (deed 2), which
  stalled (B3). The medicine cat and queen quests played start to finish at both sizes (medicine's third deed only by walking round
  the piles, B4).
- Not judged: the family's words, the four looks up close (the camera stayed behind the cat), a room with two players, a gamepad.

## 1. Design section 5 against the code

"Yes" means the code does it and, where a walk can show it, it showed. Paths are under `src/`.

### Medicine cat (everyday: doc)

| Promise | Code | Verdict |
|---|---|---|
| Mentor: old medicine cat, quest-only actor by the den, name from the closed list; **stays at the den** while the role is held | `rolequest/index.js:116-122`, `anchors.js:36-42,92-98` | Partly. Actor yes. Gone once the role is held. Name is a neighbouring clan's cat's. No name tag. |
| Deed 1: `listen` (mentor shows a herb), three sprigs, carry one home | `deeds.js:69-88` | Yes, without the glimpse of the herb. |
| Deed 2: carry a plant to a hurt warrior, sit 3 s, he walks home | `deeds.js:93-128` | Yes. |
| Deed 3: touch three piles in the order shown | `deeds.js:133-164` | Built; hard to do (B4). |
| Ceremony | `index.js:148-163`, `words.js:139-154` | Yes. |
| Duty: gather herbs (sniff-out trail, then carry), asked by a clan cat, Senses | `index.js:205-221` (reuses deed 1) | Partly. No sniff trail. Senses award yes. |
| Look: herb pouch when the neck is empty | `index.js:89-91`, `meshes.js` | Yes (not judged up close). |
| Reactions: greeting, other clans greet, three asks, **purr "That's better"** after 2 s | `index.js:201-204`, `words.js:44-45`, `rolelines.js` | Partly. No purr. One greeting a walk. |
| Ability: herb nose, herbs **and the sniff errand's prints** show from farther | `index.js:73-76,85` | Partly. Quest and duty herbs only; the sniff errand is unchanged. |

### Elder (everyday: wise cat)

| Promise | Code | Verdict |
|---|---|---|
| Mentor: the camp's elder | `index.js:56,117-120` | Yes. |
| Deed 1: sit by the elder, two kits come | `elderdeeds.js:34-62` | Yes. |
| Deed 2: an apprentice follows to a far spot | `elderdeeds.js:67-91` | **No: the apprentice stays in camp** (B3). |
| Deed 3: hunt a mouse, carry it to the elders | `elderdeeds.js:97-155` | Yes, creeping. Unclear after a miss (C5). |
| Ceremony | `words.js:46-60` | Yes. |
| Duty: tell a story, kits purr, Heart | `index.js:208,218` | Yes; the story is announced as "Errand done: …" (C3). |
| Look: grey muzzle, 0 triangles | `look.js:14-46` | Yes (not judged up close). |
| Reactions: greeting; apprentices step aside on the path | `words.js:61-62` | Partly. No stepping aside. |
| Ability: an apprentice brings a mouse | `index.js:222-228` | Yes; reads "You found Glade: …" (C3). |

### Queen (everyday: kitten keeper)

| Promise | Code | Verdict |
|---|---|---|
| Mentor: the camp's elder | `index.js:56,117-120` | Yes. |
| Deed 1: lead a wandered kit home | `queendeeds.js:89-93` | Yes. |
| Deed 2: three moss bundles to the den | `queendeeds.js:112-140` | Yes. |
| Deed 3: find two hidden kits, lead both home | `queendeeds.js:96-100` | Yes. |
| Ceremony | `words.js:81-88` | Yes. |
| Duty: mind the kits to a sunny spot and back, Heart | `queendeeds.js:104-108` | Yes (asked; the follower stall in B3 can apply). |
| Look: moss-and-feather collar | `look.js:54-71` | Partly: a green tint on the chest, no feather. |
| Reactions: kits trot after her; greeting | `trot.js`, `words.js:89-90` | Yes. |
| Ability: a stray trusts her 1.5 times faster | `index.js:101`, `errands/lendpaw.js:151` | Yes (code only). |

### Deputy (everyday: patrol lead)

| Promise | Code | Verdict |
|---|---|---|
| Mentor: the leader | `index.js:56,119` | Yes. |
| Deed 1: mark three border posts | `deputydeeds.js:37-58` | Yes. |
| Deed 2: two warriors round the marks and home | `deputydeeds.js:63-68` | **No: warriors stall** in River and Gorge (B3). Very long (C6). |
| Deed 3: see off a stranger, no fight | `deputydeeds.js:74-104` | Yes. |
| Ceremony; the camp's deputy becomes a warrior meanwhile | `aside.js`, `index.js:106` | Yes. |
| Duty: pick a post, two warriors go and come back with a find, Courage | `deputydeeds.js:109-157` | Yes (asked; return not played). |
| Look: one scar, when a scar place is free | `look.js:73-81`, `cat/scarmark.js` | Yes (not judged up close). |
| Reactions: warriors greet **and fall in behind** | `words.js:108` | Partly. No falling in. The greeting is only "patrol lead!" (C4). |
| Ability: two finds; intruders heard farther | `index.js:107,219`, `game/walkrival.js:164` | Yes (code only). |

### Leader (everyday: first cat)

| Promise | Code | Verdict |
|---|---|---|
| Gate: warrior, deputy held, Long Dry finished | `ui/rolecard.js:94-96` | Yes, so **every cat that can start it hits B1**. |
| Mentor: the leader, who steps down | `index.js:109-110` | Yes. |
| Deed 1: speak from the rock, the clan gathers | `leaderdeeds.js:54-87` | Yes (at the rock's foot). |
| Deed 2: touch noses with a neighbour's leader | `leaderdeeds.js:94-135` | Yes. |
| Deed 3: lead three cats to the island, the Gathering forms | `leaderdeeds.js:145-200` | Yes. |
| Ceremony: old leader comes down, she goes up | `index.js:161` | Yes. |
| Duty: call from the rock, send a patrol | `leaderdeeds.js:205-217` | Partly seen: asked and the clan gathered; the patrol was not played. |
| Look: **5% taller** and the top name tag | `game/owntag.js:37`; no `leader` row in `catrole.js` `ROLE_RULES.scale` | Partly. Not taller. The tag names the wrong group (C2). |
| Reactions: cats **sit as she passes**; other warriors greet by title | `words.js:132-133` | Partly. No sitting. |
| Ability: face an intruder 2 s and it leaves | `index.js:230-235` | Yes (code only). |

### Promises common to all five (sections 4 and 5)

| Promise | Code | Verdict |
|---|---|---|
| Story first: no mentor while a Long Dry chapter waits; the card names the chapter | nothing in `rolequest/index.js` or `ui/rolecard.js` | **No** (B2). |
| Deeds are jobs: opening glimpse, cue sounds, help at 40 and 90 s | `index.js:38,190-195` | Partly: own step machines; one gold arrow after 40 s. |
| The duty replaces the old role goal row | `game/walkstart.js:131-134`, `game/rolewalk.js:33` | **No: both show** ("Find three plants 0/3" next to the duty). |
| The role card names today's duty | `ui/rolecard.js:80-84` | No. |
| Duty once a walk in all five territories | `index.js:201-205` | Only after she comes within 3.2 m of a clan cat; a walk away from camp has no duty. |
| Deeds pay once; ceremony pays 25 | `index.js:144,159` | Yes. |

## 2. What a child would get stuck on

Pictures are in `tools/verify/rolequests-ready/` on the build box (not committed), named `<role>-<place>-<width>-<step>.png`.

### Blockers

- **B1. The walk ends with "Oops! Something went wrong".** With the flag on, in any clan territory, when the place has no story of
  its own to run (The Long Dry finished, or `?longdry=0`). No quest or role is needed. `joinRoleQuest` (`rolequest/index.js:257-288`)
  returns an object with no `offer` method, and `game/interactprompts.js:593` calls `s.story?.offer(...)` every frame
  (`TypeError: s.story?.offer is not a function`). Seen in Woods and Moor. A save with The Long Dry in progress did not crash.
  The tests do not drive the walk's prompt scan over this object. Picture: `BLOCKER-walk-ends-390.png`.
- **B2. The quest talks over The Long Dry.** With the prologue waiting in the Woods, the old medicine cat still asked and all three
  deeds ran, under the "The water is failing" card that sends the child elsewhere. Pictures: `medicine-woods-1280-story-*.png`.
- **B3. Followers do not follow.** The elder's apprentice stayed at its start while the cat walked 30 m and more away (Woods,
  River, Pines; it followed in Moor and Gorge). The deputy's two warriors did the same in River, and one of two in Gorge. The mover
  will not step anywhere `isWalkableAt` refuses (`jobs/movers.js:101-146`, passed as `wet` at `elderdeeds.js:75` and
  `queendeeds.js:~42`), and it heads straight for her or her last footprint, so a prop or nest in camp between them holds it
  there. The arrow keeps pointing at the follower. I walked off in straight lines; whether going back to fetch it always frees it
  was not established. Pictures: `elder-river-1280-22-follow-after-40s.png`, `deputy-river-1280-21-patrol.png`.
- **B4. Sorting the herb store resets itself.** The piles are in one row 0.75 m apart (`anchors.js:45-52`) and touching counts
  within 0.5 m (`deeds.js:20,153-158`). Every territory's order has a step from one end to the other (`anchors.js:101-104`), so
  walking straight there crosses the middle pile and starts over. 240 s of straight walking never finished it; going round the
  front finished it in 12 to 20 s. Nothing says why it restarted.

### Unclear, or nothing to see

- **C1. Tapping "Start the quest" changes nothing.** The button still says "Start the quest" (`ui/rolecard.js:136`: no deeds done
  reads the same as not started). Pictures: `medicine-woods-1280-02-card.png` and `-03-card-started.png` look the same.
- **C2. The new leader's tag names another group**: "first cat of Mushroom Crew" (and "Raindrop Crew") right after "Forest Crew,
  here is your new first cat" (`game/owntag.js:23` prefers the colony's title for a leader). Picture:
  `leader-woods-1280-31-after-ceremony.png`.
- **C3. Odd announcements**: "Errand done: A brave cat is not one who is never scared…" (the elder's story) and "You found
  Glade: Here, wise cat…" (the elder's mouse).
- **C4. "Spindle: patrol lead!"** (`words.js:108`) reads like a shout with no meaning. "You are a first cat" is also odd English.
- **C5. A bolted mouse waits for her to leave.** It only comes back once she is 4 m from its home (`elderdeeds.js:143`). A child
  who follows it, as the arrow invites, sees a mouse that cannot be caught and no words about stepping back.
- **C6. The patrol is a very long walk**: 195 to 286 m in straight lines, with water; the Pines' third post is across the map.
- **C7. Nothing on screen holds the task.** The mentor says it once in a passing line; the goals box has no quest row and the line
  cannot be read again. A child who looks away has only an arrow after 40 s.
- **C8. The medicine mentor has no name tag**, so "Lapwing" is one more cat by the den; only the small gem above marks it.
- **C9. The next ask can arrive before the last "well done"** (elder deed 1 to 2, leader 1 to 2): she is still next to the mentor,
  so the next deed starts at once and its line is shown first.
- **C10. The place's "today" card sits over the scene**, once over the leader's ceremony at 390 px
  (`leader-woods-390-30-ceremony-c.png`).

## 3. Jobs before M3 (switch on), and M8

Each is small and can be its own pull request.

### Fix first

| # | Job | Files | Done when |
|---|---|---|---|
| J1 | The joined story answers `offer` (and everything else the walk calls) when the place has no story | `src/rolequest/index.js`, a test | A test builds the join with `inner = null`, runs the walk's prompt scan, and nothing throws; with The Long Dry done, a flag-on walk in all five territories lasts 60 s. |
| J2 | Story first | `src/rolequest/index.js`, `src/ui/rolecard.js`, `src/rolelines.js` | With a chapter due (`dueOn`), no mentor, marker or ceremony, and the card names the chapter. A test per case. |
| J3 | Followers always get unstuck | `src/rolequest/elderdeeds.js`, `queendeeds.js` (or `src/jobs/movers.js`, with its job tests) | A test over all five built territories: walking straight from the deed's start to its goal brings every follower there, for the elder path, the patrol, the kit deeds and the Gathering. |
| J4 | The herb piles can be sorted by walking straight | `src/rolequest/anchors.js` or `deeds.js` | For every territory's order, a straight walk pile to pile finishes the deed (test). |
| J5 | The card shows the quest has started | `src/ui/rolecard.js`, `src/rolelines.js` | An open quest reads differently from an unstarted one (for example "Quest: 0 of 3 deeds, ask at the den"). |
| J6 | The task stays readable | `src/rolequest/index.js`, `src/game/walkstart.js`, `rolewalk.js` | While a quest or duty is on, the goals box has one row with the next step; the old special-role goal row is gone for a worn role. |
| J7 | Words and tags | `src/rolequest/words.js`, `index.js`, `src/game/owntag.js` | The leader's tag names the home group; no "Errand done:" or "You found" in front of a story or share; the deputy greeting is a sentence; C5 has one hint line. |
| J8 | A walk-level test of one whole quest per role | `test/rolequest.*.test.js` | Each quest runs mentor to ceremony through `startPlaceStory`, with the prompt scan running. |

### M3: switch on (after J1 to J5 at least)

| # | Job | Files | Done when |
|---|---|---|---|
| M3a | The children play the medicine cat with `?rolequests=1` | none | The owner has what they said; fixes are in. |
| M3b | Flag on by default, `?rolequests=0` turns it off | `src/rolequestflag.js:4-7`, `features/editions.json:55`, `docs/editions.md`, tests that assume it is off | The full suite and `npm run headroom` are green; a plain address shows the quests; `=0` shows today's card. |

M3 switches all five on at once (the design expected the later four to ship after the pilot, with no flag), so each needs the same
pass. If only the medicine cat is wanted first, that needs a per-role gate: one list in `ui/rolecard.js:89` and
`rolequest/index.js:112`.

### Promised, not built: owner may choose to drop these

Mentor stays at the den; herb glimpse; sniff trail in the doc's duty; herb nose on the sniff errand; the purr; apprentices step
aside; warriors fall in; cats sit as the leader passes; the leader 5% taller; the feather on the collar; the card's duty line.
Done when each is either built with a test or struck from section 5 with the date.

### M8: retire walk-count picks (after M3 is live)

| # | Job | Files | Done when |
|---|---|---|---|
| M8a | Remove the walk numbers and the walk offer | `src/catrole.js` (`ROLE_RULES.picks`, `walksToGo`, `pickableRoles`), `src/ui/rolecard.js` (`lockOf`, the offered list, `setRole`), `src/catrolewrites.js` (`chooseRole`'s `offered`) | No role can be earned except by quest; "N more walks" is gone; roles already held still switch (the fold in `src/catroles.js` stays, with its tests). |
| M8b | Remove the special roles' goal rows and unused words | `src/catrole.js` (`ROLE_GOAL`), `src/rolelines.js`, `src/game/rolewalk.js` | Only kit and apprentice have a goal row; the clan cats' ask lines still show. |

With the flag off, M8 would leave no way to earn a role, so drop `?rolequests=0` in the same pull request.

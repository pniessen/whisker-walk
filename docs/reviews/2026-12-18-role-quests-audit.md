# Review: role quests, M1-M8 (audit)

2026-12-18. Read from files only (no code, test, baseline or save file changed; nothing was queried on Supabase). Sources: the design,
`docs/superpowers/specs/2026-12-06-role-quests-design.md` (section 8 Milestones, :330-:352, and the per-role sections 5.1-5.5), `src/rolequestflag.js`,
`src/rolequest/*.js`, `src/catrole.js`, `src/catroles.js`, `src/ui/rolecard.js`, `src/customcats.js`, `src/placestory/hook.js`, the `test/rolequest.*.test.js`
files and `git log`. Every word line was also run through both word sets in a throwaway test (not committed).

## Short answer

M1, M2 and M4-M7 are built, all five roles are playable end to end behind `?rolequests=1`, and the flag is the only way in. **M3 (switch on) has not
happened** (`src/rolequestflag.js:3` still reads the address only; `features/editions.json` says `"default":"off"`, `flag` on web, iOS, Android, Board,
family). **M8 (clean-up) cannot start until M3 does**, because the walk-count picks are today the *only* way to earn four of the five roles for anyone
without the flag. M8 does not touch the saved shape. Five small gaps in the built roles are listed below; none is a bug a flag-off player can reach.

## M1-M8

| # | Milestone | State | Evidence |
|---|---|---|---|
| M1 | Save shape (`catRoles`, format 3), the card's switch, the two everyday words | **Built** (unflagged, shipped 2026-12-06) | `src/catroles.js` (sanitizer, fold); commits `32875568c`, `d2cebbd19`; `catRoles` in `test/fixtures/save-keys.json:208,276,345`; `SAVE_FORMAT` is now 17 (`src/saveformat.js:10`); `heldPicks` on the card `src/ui/rolecard.js:82-84`; "patrol lead" / "kitten keeper" `src/offclanwords.js:133-135`, `RANK_AS` emptied (:140) |
| M2 | Medicine cat, end to end | **Built**, behind the flag | `src/rolequest/index.js` (controller), `deeds.js:69,93,133` (`plantsDeed`, `hurtDeed`, `sortDeed`); `test/rolequest.deeds.test.js`, `.spots.test.js`, `.card.test.js` |
| M3 | Playtest, switch on | **Not started** | flag off by default (`src/rolequestflag.js:3-6`); no commit turns it on; editions row `role-quests` (`features/editions.json:80`). Needs the children's play (owner's call) |
| M4 | Elder | **Built**, behind the flag | `src/rolequest/elderdeeds.js:34,67,97`; `test/rolequest.elder.test.js`, `.elderspots.test.js` |
| M5 | Queen | **Built**, behind the flag | `src/rolequest/queendeeds.js:91,98,106,114`; kit trot `src/rolequest/trot.js`; `test/rolequest.queen.test.js`, `.queenspots.test.js`, `.trot.test.js` |
| M6 | Deputy | **Built**, behind the flag | `src/rolequest/deputydeeds.js:39,66,77,112`; scar mark `src/rolequest/look.js:77-81`; camp deputy steps aside `src/rolequest/aside.js:12`, used `index.js:106`; `test/rolequest.deputy.test.js`, `.deputyspots.test.js` |
| M7 | Leader | **Built**, behind the flag | `src/rolequest/leaderdeeds.js:54,94,145,205`; old leader steps aside `index.js:109-110`; stand your ground `index.js:234`; top tag `src/game/owntag.js:39`; `test/rolequest.leader.test.js`, `.leaderspots.test.js` |
| M8 | Clean-up | **Not started** (correctly: it waits for M3) | `ROLE_RULES.picks` `src/catrole.js:39-46`, `walksToGo` :167, `pickableRoles` :178 all still live |

The deputy's and leader's deeds ship as their own download (`src/rolequest/seniordeeds.js`, `scripts/buildjson.mjs:356-357`); the runner is
`story-rolequest`.

## Per role: deeds that exist, design rows with no code

All five have three deeds, the ceremony (role written to the save when the scene starts), the duty, a greeting line (own clan and "welcome here" for a
guest) and a quest card row. Deed lists are wired at `src/rolequest/index.js:48-51`.

| Role | Deeds in code | Design rows with no code (or not found) |
|---|---|---|
| Medicine | `plantsDeed`, `hurtDeed`, `sortDeed` | **Herb nose** ability: `index.js:74-85` uses `effectStars`/`revealRange`; looks built. Gap: the "That's better, thank you" purr after two seconds beside an asking cat is not in `src` at all (grep finds no such line) |
| Elder | `storiesDeed`, `pathDeed`, `freshKillDeed` | none found (grey muzzle `look.js:14`, story duty `words.js:157`, the share of fresh-kill `index.js:227`) |
| Queen | `wanderDeed`, `nestDeed`, `hideDeed` (the design's order is wander, nest, hide; same) | none found (moss collar `look.js:54`, kits trot, `gentle` read at `src/errands/lendpaw.js:153`) |
| Deputy | `markDeed`, `patrolDeed`, `strangerDeed`; duty `sendDeed` | none found (scar mark only when a scar place is free, `look.js:77`; sharp patrol `index.js:107`, read at `src/game/walkrival.js:168` as a 1.5 times notice range, where the design said "Senses one star higher": a different mechanism, same intent) |
| Leader | `rockDeed`, `peaceDeed`, `gatherDeed`; duty `callDeed` | **Taller (1.05) is not built**: `ROLE_RULES.scale` has only kit and apprentice (`src/catrole.js:47-52`). Design said `scale.leader = 1.05` (section 5.5, Look). Top name tag is built (`owntag.js:39`) |

Also unbuilt across the board: the design's per-role **tag rows / stat growth** exist as the `STATS` table (`index.js:51`); nothing missing there.

## Word sets

`src/rolequest/words.js` has 108 line ids for the five roles (`rq.med`/`duty`/`hello`/`guest`, `rq.el`, `rq.qu`, `rq.de`, `rq.le`) plus
`ceremonyWords` for all five kinds (:139). Every id and all ten ceremony variants (named and unnamed, five kinds) was formatted in the everyday set and
the family set: **no undefined or empty text, and `bannedIn` (`test/helpers/offwords.js`) found no series word in the everyday set.** Everyday reads:
"patrol lead", "first cat", "wise cat", "kitten keeper", "doc".

Smaller points, none blocking:
- `test/rolequest.words.test.js` checks only the medicine lines (3 tests); the elder, queen, deputy and leader lines are checked inside
  `rolequest.elder/queen/deputy/leader.test.js` (they use `bannedIn`). Working, but the words test does not say so.
- `ceremonyWords` reuses `rq.med.cheer`, `rq.med.touch` and `rq.med.begin` for every role (`words.js:144-153`). Fine in meaning ("touch noses" suits all).
- Unnamed cat lines read a little rough in the everyday set: "Everyone: patrol lead! patrol lead!" (lowercase), "here is your new first cat: this cat!".
- `rq.le.duty.done` is the same text as `rq.de.duty.done` ("Your two are back"), by design (the leader's duty reuses the patrol).

## Is `?rolequests=1` the only way in?

Callers of `roleQuestsOn` (grep of `src`): `src/ui/rolecard.js:91,130` (quest rows), `src/catrole.js:183` (hides the medicine cat from walk-count
picks), `src/placestory/hook.js:71` (loads the lazy chunk, only in the five clan territories, solo, no Long Dry lesson waiting).
`CLAN_TERRITORIES` is also imported by `src/rolequest/index.js:18`. So **yes: with the flag off, no quest row shows, no chunk is fetched, no mentor,
deed, ceremony or duty runs.**

What a flag-off player *does* see that differs from before the work: M1 was deliberately unflagged. (a) held roles are read from `catRoles` and
shown as switch buttons for ready-made cats too (`rolecard.js:82-84`); (b) the everyday set now says "patrol lead" and "kitten keeper" instead of
"ranger"; (c) the save has the `catRoles` key. These are M1's, shipped 2026-12-06; nothing in M2-M7 changed flag-off play.

One thing to know when the flag goes on (not a flag-off issue): `pickableRoles` (`src/catrole.js:178-190`) only removes the **medicine** cat when the
flag is on (the comment says why: M2 was the only quest then). The elder, queen, deputy and leader are still walk-count offers behind the scenes,
and `setRole` (`src/ui/rolecard.js:195`) and `ownPickable` (`src/customcats.js:262`) still accept them. The card hides them (`rolecard.js:130`), so a
child cannot tap them, but the refusal list is stale. M3 should make the four follow the medicine cat.

## What M8 would remove, and the save

| Piece | Where | Touches the save? |
|---|---|---|
| `ROLE_RULES.picks` walk numbers (and `homeGroup`/`adopted`) | `src/catrole.js:39-46` | No: constants in code |
| `walksToGo` | `src/catrole.js:167`; used `src/ui/rolecard.js:13,32` | No |
| `pickableRoles` (its walks test, the `roleQuestsOn` special case) | `src/catrole.js:178`; used `rolecard.js:13,195`, `src/customcats.js:21,262` | No |
| The card's "N more walks" lock (`lockOf`) and the old pick rows | `src/ui/rolecard.js:30-36,130` | No |
| `ROLE_GOAL` rows for the five special roles (duty replaced them) | `src/catrole.js:72-80`, `src/game/rolewalk.js:26-27` | No (goals are not saved per role). The kit and apprentice rows stay |

**None of M8 changes the saved shape.** Do **not** remove the sanitizer's fold of `catRole.pick` into `catRoles.held` (`src/catroles.js`) or the `pick`
field in `CatRole`: old saves and cloud copies still carry it, and the design (section 6.3) keeps it readable. Removing either would be a save
change and would need the owner. M8 as scoped above is code-only. Its test changes (pins that read `ROLE_RULES.picks`, `walksToGo`, the walks lock) are
rewrites to the new behaviour with the reason in the commit, not deletions.

## Proposed follow-up jobs

Each is one finishable goal. None changes the save format; none is HELD for that reason. J1 and J2 need the owner or the children first, as marked.

1. **J1: M3, the playtest and the switch (HELD for the owner's go, not a save change).** The children play all five quests; list what they
   hit; then default `roleQuestsOn` to on (one line), flip the `role-quests` row's `default` and statuses, update the pins. Do not start before the owner says
   the playtest is done.
2. **J2: make the four other roles follow the medicine cat in `pickableRoles` (after J1, or inside it).** One test: with the flag on, a cat with enough
   walks is not offered the elder, queen, deputy or leader by `setRole`/`ownPickable`.
3. **J3: M8 clean-up (after J1 and J2).** Remove the table in "What M8 would remove", rewrite the pins, keep the fold and the `pick` field. Report
   before/after counts for any baseline; lowering is left to the merge queue.
4. **J4: the leader's `scale.leader = 1.05`.** One constant plus the pin that lists the scale table; zero triangles. Check the Board and iOS look
   from a before/after picture (a look job, so with pictures).
5. **J5: add the medicine cat's "That's better, thank you" purr** (design 5.1, Reactions; no such line exists). Stay beside an asking cat for
   two seconds, it purrs; both word sets; one test row in `test/rolequest.card.test.js`'s neighbour.
6. **J6: tidy the role word tests.** Make `test/rolequest.words.test.js` loop over all `rq.*` ids and `ceremonyWords` for the five kinds in both sets (the
   throwaway check in this audit was exactly that), so the elder, queen, deputy and leader words are covered in one place. Fix the lowercase
   "patrol lead! patrol lead!" and "this cat!" lines only if the owner wants wording changed.

No save-format job is proposed. If the owner later wants quest progress recorded differently (for example more than three deeds per role), that is a
change to section 6 of the design and waits for the owner.

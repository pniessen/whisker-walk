# The people's hair: curls, a braid and a headscarf, with no more draw calls (design)

Status: DESIGN ONLY, 2026-12-10. No game code, no test and no save change in this pull request. Nobody is added or moved.

**Verdict: build with changes.** Build **curls** and a **long braid** (first slice, Market only), then a **headscarf**. Do not build a side parting with a fringe: it cannot be seen. Hair may move a little, but only the braid, only with the head's turn, and with no new pose code. No new style is ever dealt at random.

## OWNER READ REQUIRED BEFORE ANY BUILD

1. **The braid moves.** It trails the head's turn (section 4). The lifelike-people design lists "hair that moves" as a non-goal (`2026-11-20-lifelike-people-design.md:141`). Is this small exception wanted? "No" costs nothing: the braid is then bound rigidly and hangs from the head.
2. **The headscarf.** Many people wear one for faith, many for work or sun. Recommended: draw it as a plain tied kerchief, on one named stallholder (the cheese seller) in place of her sun hat, never dealt at random and never chosen by skin tone. A **turban** is not proposed: it would need care and someone who knows how one is tied. Is a headscarf wanted at all?
3. **Look at the pictures** (section 8). They are the real builder's bodies with throwaway hair on them, not the game's light or camera.
4. **The Market's spare triangles are shared.** This slice uses about 190 of 258 (section 3). The hands design and the clothes design draw on the same spare, so only one of them can have what it asks for without trimming elsewhere. The ceiling is not for raising.

## 1. The problem

Every head in the game is one shell with a different hairline: eight recipes of polar angles (`src/people/shapes.js:220-233`), built at `src/people/parts.js:457-458`, plus a blob or two on the near figure for ponytail, bun, pigtails and long (`parts.js:466-478`). A child gets short, pigtails, ponytail or bob (`src/people/look.js:70-71`), older folk short, bald, bun or bob (`:76-77`), adults short, crop, bob, ponytail, long or bun (`:83-84`). Nobody has curls, a braid or a headscarf, nothing on a head ever moves apart from the head itself, and from behind (where a cat often is) most of the eight are the same dome (see `today.png`).

**Overlap.** What this adds is **new shapes**, a head-following braid and an explicit list of who wears them.

- Merged people passes already choose among today's eight: the Market keepers (`src/marketkeeper.js:79-88`, PR #509) and the Seaside folk (`DRESS`, `src/world/seasidefolk.js:76-86`, PR #485). Neither adds a shape.
- The hands and walk designs (branches `people-hands-design`, `people-walk-design`) cover hands and gait; a search of the hands design for "hair" found nothing, and the walk design writes no head geometry. **I found no faces design** on this machine or on `origin`, so it is unread. The briefs named for faces, hands, walk, market keepers and street villagers were not on this machine either.
- The clothes design brief (`people-clothes-design`) names "a scarf" among work wear. That is a neck scarf; the headscarf is here, so the two builders should not both make one.
- Open PR #547 (Fairground visitors) changes `src/people/look.js`, `parts.js` and `src/fairshow.js`. Any Fairground hair, and preferably slice 1, should start after it lands or merge it first.
- In `docs/superpowers/specs`, the only other design that sets out the people's hair is the lifelike-people one (`:288-296`).

## 2. Draws

- **Render draw calls: no change.** A person is one skinned mesh (`src/people/figure.js:69-73`); hair is merged into it.
- **`PERSON_REAL_DRAWS` (36, `figure.js:19`): no change.** It is not a render budget. It is the number of `Math.random` calls a person's build takes, pinned in `test/people.contract.test.js:43-46`. Hair is built inside `withLocalUuids` and takes none.

## 3. The options and what they cost

Segments: `hair: [12, 8]` near, `[6, 4]` far; `hand: [6, 4]` near (`parts.js:38-39`). Ceilings per person: **2,800 near, 600 far** (`test/people.parts.test.js`, "triangle targets"). Counts below were taken from `personParts` and from the mock-ups' geometry for an adult in a jumper and trousers, no hat, no glasses.

| Style | Hair near | Hair far | Person near | Person far | Reads? | Choice |
|---|---|---|---|---|---|---|
| short (today) | 88 | 22 | 2,150 | 406 | | |
| long (today, the heaviest) | 186 | 26 | 2,248 | 410 | | |
| curls, bumpy shell at `[12, 8]` | 102 | 26 | 2,164 | 410 | barely: a lumpy cap | no |
| curls, shell plus 7 small balls | 354 | 26 | 2,416 | 410 | as knobs, not curls | no |
| **curls, `[16, 10]` bumpy shell, flat facets** | 166 | 26 | 2,228 | 410 | yes, near | **yes** |
| **braid: ponytail shell, 5 beads, tie, tuft, beads at `[4, 3]`** | 202 | 22 | 2,264 | 406 | yes, side and back | **yes** |
| braid with beads at `[6, 4]` | 342 | 22 | 2,404 | 406 | no better | no |
| **headscarf: shell, knot, tail; no hair under it** | 178 | 26 | 2,240 | 410 | yes, even at 14 m (colour) | **yes, slice 2** |
| side parting and fringe | 90 | 22 | 2,152 | 406 | no | no |
| turban | about 200 (est.) | 26 (est.) | | | not drawn | no (owner point 2) |

A child's person totals are about 256 higher near (2,420 to 2,670).

**The worst person.** Today the heaviest build of any kind, top, bottom, hat and glasses is 2,762 near and 510 far. Hatless, the heaviest body without hair is 2,478, so curls give at most 2,644 and a headscarf 2,656. **A braid under a hat is the tight one:** the heaviest body under a cap is 2,612, plus about 170 (est.) is about 2,782 of 2,800. The existing triangle-target test walks every key of `HAIR_STYLES`, so it will catch an overrun.

**The Market is the tight budget.** `test/marketlive.test.js` holds the stallholders, all near, to 23,640. Measured today on this branch: **23,382, so 258 spare** (the comment in the test still says 23,632; it is out of date). `test/placestorymarket.walk.test.js` leans on the same figure.

| Change | Triangles near |
|---|---|
| braid on the milk seller, bobble hat kept | about +112 (est.) |
| curls on the butcher, bare-headed today | +78 |
| **slice 1** | **about +190 (est.), about 68 spare** |
| slice 2: headscarf for the cheese seller, her sun hat and hair removed | about -22 |

**Far.** Beyond 12 m (7 m on a low rung) only the shell is drawn, as for the ponytail today. Curls and a braid look like short hair there (`curls.png`, `braid.png`, bottom row). That is accepted: it is the near view that gets the variety.

## 4. May hair swing with the person's turn?

**Yes for the braid, a little, and without touching `pose.js`.** No spring, no new bone, nothing per frame.

- The gaze already turns chest, neck and head by 18, 37 and 45 parts in a hundred of the turn towards the cat (`src/people/gaze.js`, `TURNED`).
- Bind each piece of the braid to **both** `head` and `chest`, with a fixed weight set when the person is built: about 1.0 at the nape, then 0.7, 0.4, 0.1, and 0 for the tip, tie and tuft. The graphics card then blends them every frame, as it already does for the skirts and coats (the flares in `parts.js` are bound to several joints).
- The effect: the nape follows the head, the tip stays on the back, the middle trails between. `sway.png` shows 0, 29 and 60 degrees.
- **No allocation, no pose state, no new joint** (the 20-joint contract stays). Reduced motion needs nothing new: the braid moves only when the head does.
- **Not proposed:** a swinging pendulum. It would need a velocity kept per person and work every frame, and a whole-body turn moves no joint, so it would need the world position too.
- **Cost to a test:** `people.parts.test.js`, "one joint per vertex", exempts only `flare`. The braid needs its own tag and its own branch there (joints `head` and `chest`, weights adding to 1).
- Not yet seen: a deep nod, a stoop and the kneel with a braid.

The headscarf's tail uses the same rule (0.3 head). Its knot must carry the same weight as the top of the tail, or they part at a big turn (visible in `sway.png`, last column).

## 5. How to build each

- **Curls** (`HAIR_STYLES.curls`): the shell at 16 by 10 near (its own segment pair beside `hair`), hairline about front 0.31, side 0.6, back 0.7 of pi, thick 1.14; each vertex pushed out or in by about 8.5% in a checker pattern; **flat facets** (three vertices a triangle, about 500 skinned vertices against about 100), because smooth normals hide the bumps. Far: the plain `[6, 4]` shell, thick 1.16. **Under any hat, use the `short` recipe:** the bumps would poke through the hat shells (thick 1.12 to 1.14).
- **Braid** (`HAIR_STYLES.braid`): the ponytail recipe's shell; near only, five flattened beads at `[4, 3]` leaning left and right by turns, a red tie and a tuft. Unlike today's ponytail blob (`parts.js:467`, dropped under a hat), the braid **is drawn with a hat on**, since it hangs from the nape. **Each piece below the nape must be placed just outside the top's back surface at its own height**: placed from the head alone, the lower beads sank into the jumper (seen in the first mock-up). Check it over a coat and a dress, the deepest tops.
- **Headscarf**: a `hat` of kind `headscarf` with its own colour, so a place names it exactly as it names any hat and no new field is needed. It builds no hair shell. Shell about front 0.28, side 0.66, back 0.74 of pi, thick 1.13; knot and tail near only. In the mock-up the ears poke through at the sides: the builder must close that.
- **Hair never covers the eyes**: all three keep the existing test's rule (their front lines are no lower than today's lowest).

**Colours.** Add `ginger` (`0xb5561f`) to `HAIR` in `look.js` for named people. Headscarf: teal `0x2f7f8f`, rust `0xa8503a`, mustard `0xc9962e`.

**Do not add styles or colours to the random pools.** `pickOf` chooses by the list's length (`look.js:71, 77, 84`), so one more entry would change the hair of people all over the game. New styles are **named**, place by place.

## 6. Who gets which

| Place | Person | Today | New | When |
|---|---|---|---|---|
| Market | milk seller (`TRADE_DRESS.milk`) | bob, blond, bobble | **braid**, hat kept | slice 1 |
| Market | butcher | short, black | **curls** | slice 1 |
| Market | cheese seller | bob, auburn, sun hat | **headscarf**, mustard, no sun hat | slice 2, after owner point 2 |
| Market | baker, fish, toys, plants, bric-a-brac, musician | | unchanged | |
| Fairground visitors | visitor 3 (`fair-visitor-3`, a woman, bun) | bun | braid | later, after PR #547 |
| Fairground visitors | visitor 5's grown-up (a man, with a child) | crop | curls, ginger (name the child's separately: #547 adds `kid`) | later |
| Fairground visitors | visitor 4's child | bob | braid, through `kid` | later |
| Fairground | juggler, teller | | unchanged (costume) | |
| Seaside folk | `toss-child` | ponytail | braid | later |
| Seaside folk | `sit-a` | long | curls | later |
| Seaside folk | others and the two vendors | | unchanged | |
| Old House | nobody | | **no people live there** (`src/world/house.js:21`), and none are added | never |
| Street villagers | Neighborhood `(-16, 12)`, a woman | bun | headscarf, rust | later, after slice 2 |
| Street villagers | Park `(4, 27)`, a woman | bob | curls | later |
| Street villagers | Docks `(14, 7)`, a woman | bob | braid | later |
| Street villagers | the other spots | | unchanged | |

Named in the villager's spawn entry (`hairStyle`), which `buildCritter` already hands to the kit. Note that a spot holding a grown-up and a child gives both the same override (`look.js`, `pairFor`), so do not name one there.

Job and story characters (the lighthouse keeper, the bakers, the monger) keep their looks.

## 7. First slice (one builder)

**Curls and the braid, Market only.**

1. `shapes.js`: the `curls` and `braid` recipes and their geometry (a new `src/people/hair.js` if it keeps `parts.js`, 501 lines, tidy).
2. `parts.js`: build them, with the braid's two-joint weights (or rigid, if owner point 1 says no).
3. `marketkeeper.js`: `milk.hairStyle: 'braid'`, `butcher.hairStyle: 'curls'`. Nothing else.
4. Pictures from `tools/verify/verify-people.html` and at the two stalls, near and from behind.

Not in it: the headscarf, the other places, any change to the random pools or to `pose.js`. Start-up growth should be 0 (the people kit loads with its places) (est.; check with `npm run headroom`).

## Test plan

No new test file.

- `test/people.contract.test.js`, new rows (`people contract: hair`):
  - no spot is dealt `curls`, `braid` or a headscarf (over the 200 spots the file already has);
  - over those spots, `hairStyle` and `hair` equal today's (pin them before the change);
  - near, `curls` and `braid` have the counts in section 3 and stay within 2,800 over a coat and a dress; far equals the plain shell;
  - under each hat, `curls` builds the `short` shell;
  - no braid vertex lies inside the top's back surface at rest.
- `test/people.parts.test.js`: the braid branch in "one joint per vertex" (section 4). "Hair never covers the eyes" and "triangle targets" cover the new keys by themselves; the eye test must also read the `braid` tag.
- `test/market.contract.test.js`, a row: the milk seller and the butcher are named; no two keepers share both top colour and hat (already held in `marketlive.test.js`).
- Unchanged and must pass: `marketlive.test.js` (23,640), `placestorymarket.walk.test.js`, the flat traces.

## 8. Pictures

In `tools/verify/people-hair/` (gitignored, on the machine that wrote this; not in the pull request). The camera is at a cat's height; the bottom row of each style sheet is the far build at its true size at 14 m.

| File | Judge |
|---|---|
| `today.png` | how alike the eight are, above all from behind |
| `curls.png` | do the faceted bumps read as curls, not as damage? |
| `braid.png` | is the braid clear from the side and back, and thick enough? |
| `headscarf.png` | does it read as a tied scarf? (the ears showing through is a known fault) |
| `fringe.png` | the rejected one: can you tell it from short? I cannot |
| `sway.png` | is the trailing braid pleasant at a 60 degree turn? |

To draw them again: `npx vite --port 5291`, then screenshot `tools/verify/people-hair/verify-hair-sheet.html` with `window.__shot(name)` (`scripts/record-page.mjs`).

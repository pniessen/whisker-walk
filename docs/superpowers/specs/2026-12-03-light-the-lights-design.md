# Light the Lights: a seasonal reward (design)

Status: APPROVED by the owner 2026-12-03, including its save change (§6/§10: the per-area `winter` map in `holidayFinds`), so the build may merge on green. Design, 2026-12-03, from the owner's idea: "finish X, and the xmas lights on the trees in game light up". It is time-boxed: it should be **live by 12–15 December**, and the Winter Lights window ends **6 January**. Not built.

## Status (audit, 2026-12-19)

An audit of this design against `main` on 2026-12-19, the season being live (`winter` is **live** in `docs/superpowers/specs/2026-12-10-holiday-calendar-design.md`; window 1 Dec to 6 Jan, `src/holidays.js:56-60`). **The "Not built." at the end of the Status line above is out of date: the core is built.** The design text below is unchanged; where it differs from the build, §10 (the owner's decision of 2026-12-03, per-place thirds, strings in all areas) is what was built, and §2, §6 and §7's first version are superseded by §9 and §10. A line per section:

| § | State | Evidence |
|---|---|---|
| 1 Why | not code (rationale). The four pieces can now be earned through lit places (and, separately, through snow-stars). | `src/foundwear/holidayapi.js:27-41` (snow-stars), `:89-104` (lit places) |
| 2.1 Starts dark | **built differently**: dark bulbs are dull slate glass (`DARK_BULB`), and every place with a string entry gets them (§10), not only the six. | `src/world/holidaydecor.js:101`, `:750-760` (`setLit`); `src/world/holidayspots.js:129` (`WINTER_STRINGS`, 37 area entries) |
| 2.2 Sparks light strings in a fixed place order | **built differently**: no fixed order; a spark lights the place where it was earned, in thirds (§10). | `src/holidaylights.js:70-77` (`applySparks`); `src/game/winterlights.js:67-72` |
| 2.3 Tree lights up, ripple, chime, no text | **built, except the chime**. Ripple from bottom to star, 2 s after arrival (`RIPPLE_DELAY = 2`), once, on the walk after the place became full; no ripple under reduced motion. No sound is played (no chime in `holidaydecor.js` or `winterlights.js`). | `src/world/holidaydecor.js:104`, `:764-790`; `src/game/winterlights.js:48-50`; `src/game/walkstartfn.js:179` |
| 2.4 End-of-walk card line | **built differently**: the words are "✨ N more light(s) is/are lit here", not "strings of lights", and piece lines follow ("The X is yours for keeps! ✨"). | `src/clanphrases.js:507-508`; `src/game/walkbank.js:119`; `src/game/walkcards.js:139-147` |
| 2.5 The four pieces | **built differently**: thresholds are 1, 3, 6, 10 places (§10), through `earnHolidayPiece('winter', bit)`. | `src/holidaylights.js:8`, `:40-43`; `src/foundwear/holidayapi.js:103`; `src/foundwear/holidaywear.js:29-32` |
| 2.6 Preview-card line "The lights here are waiting to come on." | **not built** (no such phrase or reader of `session.winterLit` in `src/`; `winterLit` is stored but unused by any card). | `src/game/walkstart.js:118`, `src/game/session.js:161` |
| 3 What counts | **built**, with §9's streams: the 13 discovery types, a first quest, the race (`race-done` or `errand-race`), a story step (step compared at walk start and end for six story places), a holiday-errand find (ornament, dreidel, gelt; not the snow-star). Each kind once a walk, at most 3, kept over a resume. | `src/holidaylights.js:11-24`; `src/game/winterlights.js:25-31`, `:55-72`; `src/game/walkevents.js:67`; `src/world/holidayfinds.js:188` |
| 4 Fair to both holidays | **built**: menorah flames carry no tag, so they are never task-gated; the strings show whatever holiday is chosen. The trees' lights are tagged `T`. | `src/world/holidaydecor.js:439`, `:482-520` |
| 5 Rules | **built**: window and Off check; lit state is per device; reduced motion skips the ripple; the low rung draws half the bulbs (`sparse`). "Outside the window nothing loads" is unchecked here. | `src/game/winterlights.js:35-37`; `src/world/holidayspots.js:117-118` |
| 6 Saved state | **built differently** (§10): `{ winter<year>: { <area>: 1..3 } }`, a map, merged by the larger count per place, sanitised to known area ids (`HOLIDAY_AREAS`, the den included). No change to `supabase/` (no file there names `holidayFinds`; it stores the save as a whole). | `src/holidaylights.js:45-68`; `src/foundwear/holidaywear.js:185`, `:204`; `docs/save-format.md` (the winter map) |
| 7 How it is built | **built differently**: `sparkKind`, `litThirds`, `placesFullyLit`, `piecesDue`, `applySparks` replace `sparkFor`, `litStrings`, `piecesFor`; the hook is the discovery bus (`markSpark`), not `log.award`. One glow mesh per place, thirds lit by vertex-colour ranges (§9 call 2). Tests: `test/holidaylights.test.js`, `test/holidaylightsdecor.test.js` (the decor lit and dark groups). | `src/holidaylights.js`, `src/game/winterlights.js`, `src/world/holidaydecor.js:608-620`, `:750-760` |
| 8 Done looks like | **mostly met**: dark on a fresh save, 3 sparks a walk, the tree after the third spark, pieces by places lit, nothing with `?holiday=off`. Missing: the chime and the preview line. "Live by 12-15 December" is met. | as above |
| 9 Corrections and calls | **built** (calls 1-4: 3 sparks a place, one glow mesh per place, the spark streams, the save). The per-holiday caps (3 and 18) are replaced by §10's per-place map. | `src/holidaylights.js`, `src/world/holidaydecor.js:608-620` |
| 10 Owner's decision | **built**: strings in the places by hand in `WINTER_STRINGS` (37 entries, including the den, upstairs, playroom and several dark new worlds), per-place thirds, pieces at 1/3/6/10. Whether every one of the 22 job places plus the den has a string, and the per-place picture checks, were not re-checked in this audit. | `src/world/holidayspots.js:129-320` |

### Numbers in §9 and §10 against the constants

| What | Spec | Code | Same? |
|---|---|---|---|
| Sparks a walk (§3, §9, §10) | 3 | `SPARKS_A_WALK = 3` (`src/holidaylights.js:5`) | yes |
| Sparks to fully light a place (§9 call 1, §10) | 3 | `SPARKS_PER_PLACE = 3` (`:6`) | yes |
| Pieces at places lit (§10) | 1, 3, 6, 10 | `PIECE_AT = [1, 3, 6, 10]` (`:8`) | yes |
| §9 total, 18 sparks (6 places) | 18 | superseded by §10 (22 places plus the den, no total) | n/a, §9 is replaced |
| §2 and §6 original: 3 sparks a walk, 24 strings, count 0..24, thresholds 1/3/5/6 | as written | not built: replaced by §9 and §10 | n/a |
| Ripple delay (§2.3, "about 2 seconds") | 2 s | `RIPPLE_DELAY = 2` | yes |
| Save shape (§10) | `{ winter2026: { <area>: 0..3 } }` | a map of 1..3 (zero is dropped) | yes, zero is just omitted |

No number differs. The one wording difference is that the save never stores 0 (a place with no thirds is simply absent).

### Will the 2026 key work in 2027?

Read only; nothing changed. The key is `holidayKey('winter', year)` = `winter` plus the window's start year (`src/foundwear/holidaywear.js:125`), and the year comes from `holidayYear` (`src/holidays.js:149`), which looks at the clock's year and the one before. So: 1 Dec to 31 Dec 2026 and 1 to 6 Jan 2027 all use `winter2026`; from 1 Dec 2027 the key is `winter2027`, which is empty, so every place starts dark again. `winter2026` stays in the save (the merge and the sanitiser keep any year from 2000 to 2099). The earned pieces are bits in `holidays.winter2026` and are owned for good; in 2027 `earnHolidayPiece` only reports a piece that was not already owned, so a second year earns no repeated prize line (the filter at `src/foundwear/holidayapi.js:103`). `test/holidaylights.test.js` ("a new year starts dark again") covers the key change. Not checked: that the saved `holidayFinds` record does not grow without bound across many years (each year adds one small map).

### What is left

1. The **chime** (§2.3) and the **preview-card line** (§2.6) are not built.
2. The "Not built." in the Status line at the top is stale.
3. The §10 picture check per place, and whether all 22 job places plus the den have strings.

### For the owner to decide

- Keep or drop the chime and the preview-card line. Both were in the approved design, and neither touches the save. The preview line names no task, so it fits the "no in-walk nagging" rule.
- Whether the end-of-walk wording ("lights ... lit here") is the one wanted, instead of "strings of lights".
- Nothing else is needed for the 2027 key; it works without a change.

## 1. Why

- The fun review (`docs/fun-review-2026-12.md`) found few reasons to come back after the first week.
- It also found that the four **Winter Lights** pieces can't be earned today (`recordHolidayFind` returns null for `winter`).
- The owner wants finishing things to change the world, not just pay paws.
- The holiday decor already exists in six places (`src/world/holidaydecor.js`, `DECOR_PLACES`: neighborhood, house, market, farm, park, snowville). Each place draws its lights as **one glow mesh**: the strings of lights and the tree lights.

## 2. What the child sees

1. **This season the Winter Lights strings and the Christmas trees' lights start dark** in the six decorated places. The wreaths, stockings and trees are all there; only the bulbs are unlit.
2. **Finishing things lights them.** Each counted finish (§3) is a **spark**. Sparks light the strings one at a time, place by place, in a fixed order: Neighbourhood, Park, Market, Farm, Old House, Snowville. Each place has **4 strings**, 24 in all.
3. **When a place's four strings are lit, its tree lights up.** On her next walk there, about 2 seconds after she arrives, the tree's lights come on in a ripple from the bottom to the star. A soft chime plays, and the scene shows it with no text.
4. **The end-of-walk card** says how many strings came on: "✨ 2 more strings of lights are lit". In-walk progress lines aren't wanted (the owner's rule), and the walk shows it anyway.
5. **The Winter Lights pieces** (`src/foundwear/holidaywear.js`) are earned as places light up:
   - the first place lit gives the **Lantern Charm** (bit 0);
   - three places lit give the **Snowcap** (bit 1);
   - five places give the **Light Scarf** (bit 2);
   - all six give the **Star Topper** (bit 3).

   Each comes through the existing `earnHolidayPiece('winter', bit)`, with its usual prize line.
6. **The preview card** in a decorated place gains a line while its lights are not all on: "The lights here are waiting to come on." It names no task.

## 3. What counts as a spark

**At most 3 sparks a walk.** The cap makes the lights last about 8 walks, across the rest of December, without asking her to play any particular day. Nothing counts down, nothing is lost, and missing days costs nothing.

Counted (each kind at most once a walk, through the walk's award log):
- **A story step:** any mission step in the six story places.
- **A job finished:**
  - the hand-built Farm, Market, Lighthouse and Greenhouse jobs;
  - an errand of the day;
  - a Big Job, if jobs are on.
- **The daily race finished.**
- **A villager quest done**, or a Mochi stage.
- **A holiday ornament, dreidel or gelt found** (the existing holiday errand).
- **A fair game won.**

Not counted: moments, goals and finds. The game rewards finishing something, not wandering.

## 4. Fair to both holidays

- The **menorah candles** keep lighting one more each Hanukkah night, as they do today. They are never tied to tasks.
- Only the **Winter Lights strings** (the shared umbrella) and the **Christmas tree lights** respond to sparks.
- Outside the Christmas window, from 27 Dec to 6 Jan, the strings still work. The trees that are already lit stay lit until the decor comes down.

## 5. Rules

- **Only during the Winter Lights window**, and only when the Settings holiday choice isn't Off. Outside the window nothing loads (the decor chunk is lazy already).
- **Next season starts dark again,** from a new year's key. The pieces she earned stay hers for good.
- **Look only:** no colliders, no prompts, no gameplay. Each device draws its own child's lights, so a co-walk partner sees her own.
- **Reduced motion:** no ripple. The tree lights simply come on, and the existing glow pulse is already frozen in that mode.
- **Low quality settings:** the existing low rungs draw fewer bulbs. Lit and unlit work the same way.

## 6. Saved state (on the owner's approval list before merge)

- The spark count lives in the existing `holidayFinds` record under the Winter Lights key for this window: `{ winter2026: n }`, with n from 0 to 24.
- Today the sanitiser skips `winter` keys (`progression.js`, about line 117). Allowing it, capped at 24, is the **one save change**.
- The merge (`src/catmerge.js`) already takes the larger count per key.
- The pieces use the existing `holidays` bit record.

## 7. How it's built (for the builder)

- **A small pure module, `src/holidaylights.js`:** `sparkFor(awardType)`, `litStrings(count)` → per place 0–4, `piecesFor(count)` → bits, plus `SPARKS_A_WALK = 3` and `ORDER`.
- **`holidaydecor.js`:** the glow mesh is split per place into **4 string groups plus the tree group**, so lit and unlit are a per-group material or visibility switch. Two materials, lit and dark bulbs, keep the draw count small (at most a few draws per place).
- **One hook on the award stream** (`log.award` / `awardOnce` types) records sparks, capped per walk. There are no per-place edits, and `walk.js` stays line-neutral.
- **The tree's ripple** is driven by walk time, in the decor chunk.
- **The end-of-walk line** goes through the walk summary's existing conditional lines.
- **Start-up size:** nothing is added beyond the hook. All the drawing is in the lazy decor chunk.
- **Tests:**
  - spark counting and the cap;
  - the order and `litStrings`;
  - piece thresholds;
  - the sanitiser (a `winter` key is accepted and capped);
  - the decor draws lit and dark groups;
  - outside the window nothing changes;
  - Hanukkah candles are unaffected.

## 8. Done looks like

- On a fresh save during the window, the strings in the Neighbourhood are dark.
- Finishing a race, a farm job and a story step in one walk lights 3 strings, and the end-of-walk card says so.
- On the walk after the fourth string, the Neighbourhood's tree lights up, and the Lantern Charm is earned.
- All six places lit gives all four pieces.
- With `?holiday=off` or outside the window, nothing changes.
- All gates are green. The owner has approved the save change.
- It's live by about 12–15 December.

## 9. After the builder check (2026-12-03): corrections and my calls

**Corrections to §2 and §7:**
- **Only two of the six places draw strings of lights today:** the Neighborhood has 4 and Snowville 1. Park, Market, Farm and the Old House have trees, wreaths, stockings and menorahs, but no strings.
- **Trees are drawn only with the Christmas decor on,** and only until 26 December.
- **The glow is one merged mesh per place,** holding the string beads, the tree beads and star, and the menorah flames together.

**My calls (owner may correct):**
1. **Each place needs 3 sparks**, so 18 in all, still at most 3 a walk (shared across all kinds), which is at least 6 walks.
   - The place's lights come on in thirds: one third of its beads per spark, lit at the end of the walk that earns them.
   - "Its lights" means the Winter Lights string beads, plus the tree's beads and star while the Christmas decor shows.
   - **Menorah flames are never task-gated.**
2. **No extra draws:** keep one glow mesh per place, and switch beads lit or dark by swapping their vertex-colour ranges. Wires stay solid. Per-bead group ids are added to the decor's item records.
3. **What sparks, exactly:**
   - the discovery stream (`bus 'discovery'`) for `farmjob`, `marketjob`, `lighthousejob`, `greenhousejob`, `placejob`, `fairgame`, and the errand-of-the-day family (`reefjob`, `moonjob`, `cavejob`, `deepjob`, `snowjob`, `treejob`, `junglejob`);
   - the race, by its **key** `race-done`;
   - quests (`quest`, first only, `repeat` false);
   - **story steps,** by comparing each story place's saved `step` at the start and end of the walk (one end-of-walk check);
   - **holiday finds,** through their own hook in `holidayfinds.js`, because they emit nothing.

   Moments (`moment`) and goals never spark. The per-walk cap and "once per kind" survive a resume (`log.restore`).
4. **The save:**
   - The sanitiser gets **per-holiday caps**: 3 for the errand holidays, 18 for `winter`.
   - Both `sanitizeHolidayFinds` and `mergeHolidayFinds` honour the caps, so a merge can't clamp winter to 3.
   - Two devices merge by maximum and don't add up. That's acceptable, since each child has her own save.
   - The builder checks whether `supabase/` validates the record server-side.

**The one question for the owner:** four places have no strings, so a child with the decor set to Hanukkah, or anyone after 26 December, sees nothing light in Park, Market, Farm or the Old House. Either:
- **(a)** add hand-placed **Winter Lights strings** to those four places (new data in `holidayspots.js`), making the feature the same for both holidays; or
- **(b)** make the feature Christmas-decor-only, with trees, and give a child on Hanukkah decor the pieces another way.

## 10. Owner's decision (2026-12-03): Winter Lights in ALL areas

"Winter lights should be in all areas." So:
- **Every place gets Winter Lights strings,** hand-placed, during the Winter Lights window (1 Dec – 6 Jan), whatever the holiday setting, as long as it isn't Off. That's all 22 job places plus the den: a string on the camp's ferns, on the Market's awnings, on the Moon base's rail, and so on.
  - The existing six decor places keep their trees, wreaths and menorahs as they are.
  - The new strings are data in `holidayspots.js`, drawn by the decor chunk. It loads in every place during the window, not only the six.
  - In water and space places, the lights are lanterns or glowing buoys strung on what's there. A picture check per place is part of done.
- **Sparks light the place where they're earned (my call):** finish something at the Reef, and the Reef's lights brighten.
  - Each place needs **3 sparks** to be fully lit, a third of its bulbs per spark, at the end of the walk.
  - There are still at most 3 sparks a walk.
  - The lights fill wherever she plays, with no fixed order across places.
- **Pieces by places fully lit (my call):** 1 place gives the Lantern Charm, 3 the Snowcap, 6 the Light Scarf, 10 the Star Topper. Ten is reachable across December by a child who plays in different places, without needing all 22.
- **The save:** per place lit, `{ winter2026: { <area>: 0..3 } }`. This changes the shape of the save (a map, not a count), still on the owner's approval list, with a per-holiday sanitiser and the maximum per area on merge.
- **The work grows:** placing strings in about 17 more places. Sonnet helpers place them in parallel, by group of places, each with screenshots to check. The 12–15 December target holds only if the placement starts this week.

# Light the Lights: a seasonal reward (design)

Status: design, 2026-12-03, from the owner's idea: "finish X, and the xmas lights on the trees in game light up". It is time-boxed: it should be **live by 12–15 December**, and the Winter Lights window ends **6 January**. Not built.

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

# Light place jobs: three jobs for a world in an hour

The light kit (`src/jobs/places/lightkit.js`) gives a world three small jobs, built from shared acts, props and endings. The world adds only
its cats, its spots and its words. It was first used on Pirate Cove, Castle Hill and the Night Market; copy `src/jobs/places/castlehill.js`
and `castlehilljobs.js`.

## The three builders

| Builder | What she does | Steps |
|---|---|---|
| `carryJob({ place, short, icon, asker, itemKind, itemAt, thing, askSight })` | carry a thing back to the cat who asked | listen, carry (pick it up), carry (back to the cat) |
| `findJob({ place, short, icon, asker, items, area, look, color, things, askSight })` | find three things in one patch | listen, search (three glowing things), reach (back to the cat) |
| `rhythmJob({ place, short, icon, asker, pads, mid, order, askSight })` | copy the order: three coloured pads light up one at a time, then she steps on them in the same order | listen, repeat, reach (back to the cat) |

- `itemKind` is a carried thing from `src/jobs/itemmeshes.js` (`flag`, `kite`, `parcel` and others), with its word `job.item.<kind>`.
- `look` is a find token in the kit: `shell`, `apple`, `bead` or `flower`, in any `color`.
- `items` and `pads` are three `{x, z}` points. `area` is `{x, z, r}` and holds the three items. `mid` is the middle of the pads. `order` is a mix of `[0, 1, 2]`.
- An `asker` is a cat of the world who is **not in its story**:
  `{ who, name, coat: { eyes, base, belly, accent, scale, stripes? }, at, faces }`. Give the three jobs three different cats.

There is no timer and no way to fail. Every step has a beacon, so a player who cannot read can still follow it: a light stands on the next
thing, and the cat calls.

## The blind-test rules (keep them)

- **Not like the story.** No thing, place or act from the world's story. The contract test bans the story's words in the job lines.
- **Easy without reading.** One thing to look at per step: a carry is one glowing thing, a find is three glowing things in one patch, and a
  rhythm is three pads in a row next to the cat.
- **Plain, kind words.** A premise and a finish of 90 characters or fewer. Nothing warlike, scary or hurried, and nothing that hunts,
  scares or feeds an animal. The same words go in both word sets.
- **On ground she can walk to.** Every point must be inside the bounds, out of the colliders and reachable from the arrival.
  - Each step's circle must clear every story spot by its radius plus 4 m, and the arrival by its radius plus 8 m.
  - Find the open ground first. A quick throwaway test that floods the world's walk and prints a 2 m grid shows where the lanes and
    meadows are. Then check every point against the plan's own walls; the Night Market's tea alley was 4 m off the grid's guess.

## The wiring checklist (the kit import rule, `docs/new-world.md`)

1. `src/jobs/places/<id>.js`: the cats and `RECIPES` (built with the kit). It must **never** import `<id>jobs.js`. It also
   calls `registerJobText({...})` with each premise and finish id written out as a literal `phrase('<id>.job.<short>.premise')`
   (`test/clanphrases.test.js` reads every phrase id as text, so the kit cannot build them).
2. `src/jobs/places/<id>jobs.js`: `ROWS` (one `R(place, id, short, stats)` each), `WORDS` (premise, finish and `job.name.<place>.<short>`
   for each job), and `registerJobPlace`.
3. One line each in `src/jobs/allrows.js` and in `PLACE_LOADERS` (`src/jobs/places/registry.js`).
4. Add the place to `DEV_JOB_PLACES` in `src/jobs/jobflag.js`, and to the list `test/terraces.contract.test.js` pins. Add a `loadPlace`
   line to `test/jobset.test.js`.
5. In `features/worlds/<id>.json`: set the row's `"jobs"` to the recipes file, remove the `jobplaces` and `jobloader` gaps, and add
   "three light place jobs" to the desc.
6. Add a describe block to the world's own `test/<id>.contract.test.js` (not a new file): the recipes validate, the words are short and
   free of story words, and every point is reachable and clear.
7. The pin: `JOBPINS_WRITE=1 npx vitest run test/jobskey.test.js` writes `src/jobs/pins/<id>.json`.
   - Where a shell will not take the env prefix: write `"00000000"` into the pin, run the test, and copy in the hash it expects.
8. The play-test: add the world's id to `WORLDS` in `scripts/playtest/worlds.mjs` if it is not there, then
   `node scripts/playtest/inventory.mjs` (`test/playtestitems.test.js` wants every job in the inventory).

## What the kit does not do

- **It does not touch the save.** A job place in `DEV_JOB_PLACES` runs its jobs (jobs are on by default) without a save step. If a world
  ever needs a new saved key for its jobs, stop: that is a save-format change, and it needs the owner.
- **It does not wait for the story.** `STORY_DONE_STEP` covers only the first six stories, so the jobs are open from the first walk. That is
  why they stay away from the story's spots.
- **It does not use raw three.js.** The kit's props are built from the `itemmeshes.js` shapes (`boxGeo`, `prismGeo`, `ballGeo`) and
  `litMaterial`, so the jobs seam test (`test/jobsseams.test.js`) passes.

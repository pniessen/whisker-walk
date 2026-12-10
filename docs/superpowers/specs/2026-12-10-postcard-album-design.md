# The Postcard Album: one true fact and one thing to look for in every place (design)

Status: DESIGN ONLY, 2026-12-10. No game code, no test and no save change in this pull request. It is the idea in section 6 of `docs/research/2026-12-08-world-landmarks-pack.md:197`, applied to the places that exist today (no new world is needed). Players: a girl of 11 and a boy of 9, and a parent reading along.

**Read this first:** none of the facts below has been checked against a source. The run that wrote this page had no web access (search and fetch were both refused). Every fact is marked **verify before use** and names where to check it; job 2 may not merge until a person has done that.

Mock-ups (flat HTML, no game code): `tools/verify/postcard-album/mockup.html`. The PNGs are gitignored and were **not rendered** (no browser on the machine that wrote this). Section 10 has the commands.

## 1. The shape, in four lines

On the first finished walk in a place, its **passport stamp** in the Journal can be opened into a **postcard**: the game's own picture of the place, a postmark, **one true fact** (where there is an honest one) and one **"look for this"** note. A grown-up and a child can read it together. No quiz, no score, no counts, no silhouettes, nothing to tick off. No new menu.

## 2. Where it lives

**Recommendation: grow the Journal's passport (`src/passport.js`). Reason: it already is "one stamp per place she has walked in", worked out from the save, grouped by region, lazy-loaded.**

| Candidate | What it really is | Verdict |
|---|---|---|
| **Passport** (`src/passport.js`, drawn by `src/ui/homemenu.js:174-182`) | a stamp for each of the 22 places with `state.walks[id] >= 1`; adds no save key | **Extend this.** The stamp becomes the way in to the postcard |
| Photo album (`src/album.js`) | the child's own camera pictures, capped at 24, oldest rotating out, sent with the cloud save | Leave alone. A postcard there would be saved data and would rotate out. (It is not the album the jobs feed.) |
| Job "place albums" (`state.jobs.album.docks` / `.woods`, `state.reef.album`) | bit counters of errand postcards, `src/jobs/jobsave.js:46-60` | Leave alone. Three places only |
| Story journal pages (`src/placestory/journalpage.js`) | a page per story, shown only while it has something to say (`:36-50`) | Leave alone. Not every place has a story, and a finished walk is not a story |
| Journal hints (`src/journalhints.js`) | the lazy hint words for unspotted critters | Nothing to change |

The research suggested the story journal page and the job album (`:216`). The passport did not come up there and fits better than either.

**How it opens: a native `<details>` per stamp. Reason: no click handler, no new sheet, no Back-button rule, and the gamepad already focuses `summary` (`src/gamepadnav.js:10`).** Closed, it looks like today's stamp. Open, it spans the whole row and shows the card. If the Journal redraws while a card is open (a lazy chunk arriving), the card closes; job 1 checks whether that happens in practice and, if it does, remembers the open id in the sheet's own state (never in the save).

Naming: the section stays **"Passport 🧳"** and a card is a "postcard". Note that the Reef, Snowville, the Moon and the Treehouse already use "postcard" inside their jobs and stories; the Journal text never says "collect postcards", so the two are not confused with a count.

## 3. What "first finish" means

**Recommendation: the first finished walk in the place, `state.walks[place] >= 1`. Reason: it is the rule the stamp already uses, it works for all 22 places, and it cannot disagree with the stamp.**

| Option | Why not |
|---|---|
| First job done (`state.jobs.last[place]`) | only places with jobs, only since jobs recorded it, nothing with `?jobs=0` |
| A story finished | most places have no story, and a story takes days |
| First arrival | a walk quit at the gate would earn it |

Consequences, accepted: a player who has already walked in places sees those postcards at once (a nice surprise, not a backlog: nothing is marked unread). A birthday visit to a place she has not opened does not count (`src/progrecords.js:38-41`). The den, the Secret Garden, the Upstairs rooms and the family house are not on the passport, so they have no postcard.

**The moment.** The walk-end card already says "A new stamp: *place*" the first time (`src/game/walk.js:790-793`, `:896`). With the switch on it says "A new stamp and postcard: *place*". That is the whole celebration, and it is known from this walk alone.

## 4. Save impact: none

**No save-format change, no new key, no storage write. The owner's approval is not needed for this.** Evidence:

- The only input is `state.walks`, in every save since the start (`src/progsanitize.js:141`), written by `completeWalk` (`src/progrecords.js:40-41`).
- It already merges across devices as a counter (`src/catmerge.js:229`).
- The passport is derived from it and "adds no save key and writes nothing" (`src/passport.js:2-4`; `test/passport.test.js:107` pins that nothing passport-shaped is saved).

What would need a key, and is therefore **left out**: a "New!" dot that survives a reload, a remembered "last card opened", and any "read it" tick. If the owner wants one of these, that is a save change and a separate decision.

## 5. The picture

**Recommendation: reuse the world map's baked picture, `public/places/thumb/<id>.webp`. Reason: it is already shipped, it is the game's own picture of that place, and it costs nothing at start-up.**

| Way | Start-up | Download | Looks like the place | Work | Save |
|---|---|---|---|---|---|
| **Existing thumb** (400x225, `src/worldwalk/thumbs.js`, `scripts/bake-places.mjs`) | 0 | 2.9 to 15.6 kB per card, 164 kB for all 23, only when a card is opened; no new files | yes, a real render | none; re-bake when a place changes, as the map already requires | none |
| Flat card painted in code from the place's palette | 0 (lazy) | about 3 kB gz of code | no, a drawing of a drawing | 22 palettes and motifs by hand | none |
| Camera capture at the end of the first walk | small | none, but 15 to 40 kB of `localStorage` per picture | yes, and her own view | capture timing, failure cases | **a save change** |

The brief asked for a way "without shipping pictures": this ships **no new** picture. The card is shown at no more than 400 CSS px wide, so the thumb is not blown up. If a picture fails to load (offline), the card keeps a plain background and its alt text (no inline `onerror`: the CSP forbids it, `docs/csp.md`).

## 6. The words

**Recommendation: one row per place, `{ look, fact? }`, in a new lazy module `src/postcardwords.js`, registered with `addPhrases` as `postcard.<id>.look` / `.fact`. Reason: it is how the passport's own lines are done (`src/passport.js:12-16`), and a word set can still override a line by id.**

- **Both word sets:** no row uses a clan word, so each reads the same in both. Nothing in the sealed family set changes. The place's name comes from `placeName(id, edition, CATALOG)`, which already follows the edition.
- **Readable at 9:** at most two short sentences per row; a fact is at most 18 words, a look note at most 14. A test holds both limits and that all 22 `REGIONS` members have a look note.
- **Escaping:** every string (name, look, fact, picture path, alt text) goes through `escapeHtml` (`src/escapehtml.js`); the ids come from the fixed `REGIONS` list, never from the save's own keys, as `stampedIds` already does (`src/passport.js:19-22`). `test/htmlsink.scan.test.js` must pass with no new allowlist entry.

### 6.1 The rows

Look notes were checked against the game's own files and pictures on 2026-12-09, not watched in play. Job 2 walks to each one.

Facts are only about nature and objects. **No fact makes any claim about a real culture or people.** Where to check is a pointer to look up, **not a page anyone has opened for this document**.

| Place | Look for (game) | Fact (all: **verify before use**) | Where to check |
|---|---|---|---|
| lighthouse | Look for the red and white tower. | Many lighthouses flash in their own pattern, so sailors can tell them apart. | NOAA or US Coast Guard history: lighthouse light characteristics |
| docks | Look for the tall crane by the water. | Barges are boats with flat bottoms, made to carry heavy loads. | Britannica, "barge" |
| farm | Look for the scarecrow near the wheat. | Bees carry pollen between apple blossoms, which helps apples grow. | a university extension page on apple pollination |
| moon | Look up and find Earth in the sky. | The Moon has no wind, so footprints there can last a very long time. | NASA Science, the Moon |
| seaside | Look for the stall with the striped roof. | The pull of the Moon is the main cause of the sea's tides. | NOAA Ocean Service, tides |
| reef | Look for the sunken boat. | Corals may look like rocks or plants, but they are animals. | NOAA Ocean Service, "Are corals animals or plants?" |
| woods | Look for the fallen log you can cross. | A rotting log makes a home for insects and mushrooms. | Woodland Trust, deadwood |
| river | Look for the stepping stones. | Beavers build dams of sticks and mud, which make ponds. | US National Park Service, beavers |
| moor | Look for a tall pile of rocks. | Peat is made of old plants that never fully rotted. It builds up very slowly. | IUCN UK Peatland Programme |
| pines | Look for the bridge to the island. | Many pine cones close when wet and open when dry. | a botanic garden or university page on pine cones |
| gorge | Look for the high ledge with the long view. | Rivers can cut deep gorges into rock over a very long time. | US National Park Service or USGS, canyons |
| crystal | Look for the great rose crystal. | The tiny parts inside a crystal are lined up in a repeating pattern. | Britannica, "crystal" |
| snowville | Look for the big fir tree in the square. | Snow crystals often have six sides or six arms. | NOAA, snowflakes |
| greenhouse | Look for lily pads on the pond. | A greenhouse lets sunlight in and keeps warm air from drifting away. | RHS (Royal Horticultural Society), greenhouses |
| fair | Look for the horses going round. | The first Ferris wheel was built for a world's fair in Chicago in 1893. | Britannica, "Ferris wheel" |
| jungle | Look for the lodge up on stilts. | Rainforests are home to a huge number of kinds of plants and animals. | WWF or Britannica, rainforest |
| park | Look for the fountain. | Ducks spread oil on their feathers to help keep water out. | RSPB, preening |
| roofs | Look for the clock tower. | Homing pigeons can find their way home from far away. | Britannica, "homing pigeon" |
| neighborhood | Look for the house with the red door. | none: look note only | |
| market | Look for the fountain in the middle of the square. | none: look note only | |
| house | Look for the lamps with round glowing globes. | none: look note only | |
| treehouse | Look for the rope bridge. | none: look note only | |

**18 places have a fact, 4 have a look note only** (they are everyday or made-up places; a fact there would be filler). A fact that does not survive checking is dropped and its place becomes look-only: the card works either way.

## 7. Accessibility and reduced motion

- Each stamp is a `summary`: reachable by keyboard, switch access and gamepad, at least 44 px high, with the place's name as its label (the emoji stays `aria-hidden`).
- The picture has alt text "A picture of *place*"; the fact and the look note are real text, headed "Did you know?" and "Look for this".
- The postmark is decoration (`aria-hidden`) and repeats no information.
- Body text 16 px on the card (the Journal's 12 px hint size is too small to read together), dark on cream.
- **Reduced motion: there is no motion.** No flip, no slide, no stamp thump. That also means nothing to switch off for `prefers-reduced-motion` or the game's own setting.
- No sound.

## 8. Layout

| Screen | Closed | Open card |
|---|---|---|
| **390x844 phone** | today's grid, three stamps across | full width of the sheet: picture on top (16:9, about 340x190), then name, fact, look note; fits without scrolling inside the card |
| **1280x800 and TV** | today's grid (150 px columns, `src/style.css:2194`) | a full row, at most 760 px: picture left (400 px), words right |

Empty state: the existing line "Every place you walk in gets a stamp here." with a small dotted blank postcard above it. A place not walked in is not on the page at all, as today.

## 9. Cost

| Item | Start-up (gz) | Lazy (gz, estimate) | Notes |
|---|---:|---:|---|
| Words, 22 rows (`src/postcardwords.js`) | 0 | about 1.5 kB | loaded with the passport |
| Card markup (`src/postcards.js`, called from `passport.js`) | 0 | about 0.8 kB | |
| Card CSS, imported by the lazy module | 0 | about 0.5 kB | kept out of `src/style.css`, which is start-up |
| Pictures | 0 | 0 new files | existing thumbs, fetched when opened |
| Walk-end wording (job 4) | under 0.1 kB | 0 | one phrase and the switch read |
| **Total** | **under 0.1 kB** (limit 0.5; recorded 625.93, `test/fixtures/startup-kb.json`; ceiling 720) | about 2.8 kB | |

Estimates, not measurements. Each job runs `npm run build && npm run headroom`.

## 10. Build order (behind `?postcards`)

`?postcards=1` turns it on; off, the passport is byte-for-byte today's. Each job is about a day or less and leaves the game finished.

1. **One place, end to end: the Lighthouse.** `src/postcards.js` and `src/postcardwords.js` with one row; the lighthouse stamp opens into its card; the `features/editions.json` line (below); tests: off means today's HTML, hostile `walks` make no card, escaping, nothing written to the save. Check on a phone, with a keyboard and a gamepad, and that the thumb is in the iOS and Board bundles.
2. **All 22 places.** The other rows; each look note walked to in the game; **each fact checked against a source by a person**, with the URL and date added to a table in this document; word-limit and coverage tests.
3. **Layout and empty state.** The 390x844 and 1280x800 card, the postmark, the blank postcard; screenshots for the owner.
4. **The moment.** The walk-end line of section 3.
5. **Turn it on.** Default on, `?postcards=0` turns it off, after the owner has seen the pictures.

Proposed line for `features/editions.json` (added by job 1): `{"id":"postcards","kind":"feature","desc":"Postcard Album: a passport stamp opens into a picture of the place, one true fact and one thing to look for","switches":["?postcards"],"default":"off; ?postcards=1 turns it on","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not built; S, the passport page and 22 word rows"}`

### The mock-ups

`tools/verify/postcard-album/mockup.html` draws five views. To render them where Chrome is installed (from the repository root):

```
P=file://$PWD/tools/verify/postcard-album/mockup.html; O=tools/verify/postcard-album
node scripts/record-page.mjs --url $P --out $O --size 1280x800 --shots album-1280x800,postcard,stamp
node scripts/record-page.mjs --url $P --out $O --size 390x844 --shots album-390x844,empty-390x844
```

## 11. For the owner (none of these blocks job 1)

1. First finish = first finished walk (section 3). Say if it should be the first job instead.
2. Who checks the 18 facts: you, or a session with web access. Job 2 waits for it.
3. A "New!" mark would be a save change. Recommended: no.

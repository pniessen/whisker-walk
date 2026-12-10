# Día de los Muertos, a quiet marigold week (design)

Status: DESIGN ONLY, 2026-12-10. No code, no test, no fixture, no save change, nothing in `src/` or `features/`. Players: a girl of 11 and a boy of 9. Rules carried over from the winter spec (`2026-11-27-holiday-merch-design.md`) and its siblings (Diwali, Kwanzaa, Masquerade, Harvest Moon): kind, nothing scary, no countdown pressure, nothing sold for money, no new place, built from what exists. This one adds its own rule: **the remembrance corner is a quiet step, not a feature**. It has no reward, no counter, no name field, no save and no sound beyond the wind.

**Verdict: BUILD WITH CHANGES, after the owner's read (D12).** Build it small: one place (the Neighborhood), one week (1 to 7 Nov), a petal path, a banner string, candles, a quiet corner, three shelf pieces and one earned keepsake. The changes from the brief's first idea: the corner never asks for or keeps a name; nothing is earned or counted by using it; no skull, figure, altar, photograph or food appears anywhere; and nothing is built until the owner (and ideally someone who keeps the day) has read the words and seen the pictures. Reason: the day is about remembering people who died, kept by many Mexican and Mexican-American families and by others across Latin America, with real meaning to them. A game can honour the colour and the gentleness without borrowing the sacred parts. If the owner or a reader finds even the quiet corner too much, the fallback is **petals, banners and candles only, with no corner** (D6): the rest of this design stands.

**OWNER READ REQUIRED BEFORE ANY BUILD (D12).** Every word and picture that touches a real tradition needs the owner's read before slice M2 (words) and M3 (look). Nothing here should be built from this document alone.

Pictures (a throwaway page, **not committed**): `tools/verify/verify-muertos-mockups.html` (the `verify-*.html` rule in `.gitignore:23` keeps it out of git, as the pictures are by `.gitignore:76`), rendered by `scripts/record-page.mjs` with the headless Chrome shell to `tools/verify/muertos/`: `path.png`, `corner.png`, `banners.png`, `shop.png` (1280x720) and `home.png` (390x844). Flat 2D sketches of the idea, not 3D renders; the cat is a silhouette.

## What exists today (read before writing)

- Grep of `docs/` and `src/` for "muertos": no match (2026-12-10). No spec covers it.
- Calendar: `src/holidays.js:15` `HOLIDAY_IDS = winter, christmas, hanukkah`; `:57` `holidayWindow(id, y)` returns `{from, to}` at local midnight, `to` exclusive; `parseOverride` accepts any listed id, so `?holiday=muertos` works the moment the id is listed; `holidayOn` scans three years; `SHELF_LEAD_DAYS = 7`.
- **The shared calendar step** (`2026-12-10-holiday-calendar-design.md`): D1 gives every id an own day so the short named week wins on the home (job C0); D6c is the walk's **find cap of 2 shared by every holiday open that day**; D7 appends ids in build order; section 3 batches new wearable ids into one holiday save step. This design uses all four and invents none.
- The neighbours in time: **Harvest Moon** 22 Sep to 15 Nov (Neighborhood, Farm, Park); **Moonlit Masquerade** 28 Oct to 3 Nov (Neighborhood and Park; a Knock-Knock Round of door visits; a faced-pumpkin collar); **Diwali** (a table, between 14 Oct and 18 Nov; Market and Old House); the monthly **November leaf hunt** in the Park (`src/monthly.js`).
- Wear: `src/foundwear/holidaywear.js` (`earned(...)`, `sold(...)` rows; `SAVE_HOLIDAYS`, `KEY_RE`); finds `src/world/holidayfinds.js` (`FINDS_A_WALK = 2`), hand-placed spots in `src/world/holidayspots.js` (`HOLIDAY_FIND_SPOTS.neighborhood`: four, reused here); decor in the lazy `src/world/holidaydecor.js` chunk (`DECOR_PLACES` includes the Neighborhood), with `reducedMotion` and `sparse` already handled.
- Budgets: start-up `test/fixtures/startup-kb.json` = **625.93 kB gz**, slack 0.5, ceiling 720. Neighborhood (`docs/beauty-backlog.md` section 4): **402 of 450 meshes, 40,386 of 70,000 triangles**: roomy in triangles, **mesh-tight**, so everything here joins the decor chunk's merged meshes and adds at most 2.
- Save: `SAVE_FORMAT = 12` (`src/saveformat.js:10`, owner's cap decision in `docs/save-format.md`). Held holiday ids need one save step (D10).

## What it is, and how it differs from Halloween

One week in early November the Neighborhood wears **marigold petals on the pavement, cut-paper banners between the houses, steady candles, and one quiet corner** where the cat can sit and let a petal fall for someone she misses. Warm, slow, gentle.

| | Moonlit Masquerade (the game's Halloween) | Día de los Muertos (this) |
|---|---|---|
| Feeling | playful: costumes, a door round, glowing lanterns | calm: petals, candles, one quiet corner |
| Window | 28 Oct to 3 Nov | **1 Nov to 7 Nov**, after Halloween night |
| Colours | orange, plum, mask gold | marigold, rose, pale teal, cream |
| Activity | knock at five doors in one walk | find three petals over any walks; the corner is optional |
| Wearable | face mask, pumpkin collar | scarf of paper flags, petal sash, soft glow bell |
| Never | scares, gore, tricks | skulls, ghosts, figures, altars, food offerings |

It is **not a Halloween skin** and the game never says it is "the Mexican Halloween". Each stands alone, and they only touch for three days (D4).

## Decisions (each one line; answer yes or change it)

### D1. Name and id
Recommend id `muertos`, shown on screen as **Día de los Muertos**, the real name, with the accent, in the Settings row and greeting; the badge label is **"Marigold week"**. Reason: it is the plain name families use; "Day of the Dead" alone reads as a spooky tag to an English-speaking child. The owner may prefer "Day of the Dead" in English; then say that and keep the accent form nowhere. Code, `?holiday=muertos` and the save key use `muertos`.

### D2. The window: fixed, no table
Recommend **1 Nov to 7 Nov, inclusive** (`from = at(y, 11, 1)`, `to = at(y, 11, 8)`), the same every year: it is a civil date, so no table and no fallback (the Masquerade model, not Hanukkah's). Reason: the days that matter to families are 1 and 2 Nov (in some places the evening of 31 Oct as well); starting on 1 Nov keeps it after Halloween night so the two never read as one thing, and the quiet rest of the week gives a child who plays on the weekend after a chance to see it. **Shelf** opens the usual 7 days before (25 Oct), meaning it sits in Masquerade's window, which is fine: shelves are per holiday (calendar spec D4). Southern hemisphere: the same dates, no note needed.

### D3. The switch
`?holiday=muertos` through the existing override; `?holiday=off` closes every holiday; the Settings "Holiday decorations" row gains **Día de los Muertos** (the enum clamps unknowns to `auto`). No `&night=`.

### D4. How it sits beside the other holidays (the calendar clash rule)
Per the calendar spec, not a second rule: C0 gives `muertos` the **own day 1 Nov**, so on its first day the home flair shows Muertos (distance 0 against Masquerade's 31 Oct at 1). 28 to 31 Oct Masquerade alone; **1 to 3 Nov both are open**, Muertos shown on the home, the Menu naming Masquerade as the other. Where both dress the Neighborhood, **the later short week replaces the earlier in that place** (Masquerade D4's own wording, "a short named week outranks a long season", applied one step further): from 1 Nov Muertos's Neighborhood decor replaces Masquerade's and Harvest's there; Masquerade keeps the Park and Harvest the Farm. The Knock-Knock Round may still run on 1 to 3 Nov (it is its own errand and counter); the walk's **cap of 2 holiday finds** is shared (calendar D6c), so a walk never offers more than two across both. Diwali (Market, Old House) shares no place. The monthly leaf hunt is in the Park; the petals are in the Neighborhood: no clash. **Owner's lever** if three days of overlap feels crowded: Masquerade's `costumeWeek` switch (its D12). Not recommended: moving either window.

### D5. What is on show (the decor): one place, the Neighborhood
Hand-placed data in `holidayspots.js`, a seeded stream of its own so no other draw moves, no colliders, no text, no figures, nothing to climb, a closed window builds nothing (the winter D19 rules). Per kind, one merged mesh joining the decor chunk's solid or glow mesh.
1. **A petal path**: marigold petals (flat teardrops in four warm hues, instanced, noCast) scattered along the pavement from the spawn to the corner (about 120 petals, thinning toward the corner), laid just above the paving. They do not move; a breath of wind may stir them at most a little (frozen with reduced motion).
2. **A banner string**: two or three strings of cut-paper flags between the front-gable houses that already carry the winter strings (`NEIGHBORHOOD.doors`). Pale rose, gold, teal, lilac, orange. Plain cut holes only: circles, diamonds, dots. **No letters, no figures, no skulls.** The flags hang still; with sway under the wind helper only when motion is on.
3. **Candles**: a short row of steady candle glows on two front walls and the corner. A soft disc and a small cream stub, **no flicker, no flame shape the cat can touch, nothing that goes out**. Same rule as Diwali's lamps.
4. **The remembrance corner** (D6): one low garden wall in a front-garden corner of one lot, away from doors and from every find spot, errand start and collider.

### D6. The remembrance corner: a quiet step
A little corner with a low wall, a plain cream cloth, a few pots of marigolds and one candle, with a cushion on the ground. **When the cat walks up and sits** (the sit she already does; no new move), one petal drifts down from the paw and settles on the cloth, and the line **"A petal for someone you miss."** shows for a few seconds. That is all.
- **No reward, no counter, no paws, no piece, no save.** Nothing is recorded; the child can do it once or fifty times, or never. It is not a find and does not count toward the cap of 2.
- **No name, no text field, no picture.** The game never asks whom she misses and never stores it (player text, children's data, and a family may have lost a cat, a person or no one). It does not name a cat, a person or death.
- **Not an altar.** No photographs, no figures, no food or drink, no incense, no crosses or other signs, no steps or tiers, no shape of an *ofrenda*. A cloth, flowers, a candle: a garden corner.
- **Always skippable and never in the way**: off the walking line, no prompt, no pad button, no goal arrow. Hidden when decor is off, on the bare rung, or the Settings choice is Off.
- **Reduced motion**: the petal is simply on the cloth, no drift.
- **Co-walk**: either cat's petal shows for both; nothing is counted for anyone.
- **Fallback if the owner or a reader says no**: build the other parts with no corner; D7 and D8 do not depend on it.

### D7. The errand: three petals
A find kind `petal: 'muertos'` in `HOLIDAY_FIND_KINDS`, the same pipeline as the Christmas ornament: a single marigold petal on the pavement (about 0.25 across, gentle glint cue), the existing chime within 6 m, never within 15 m of the spawn, no skill needed, using the existing four `HOLIDAY_FIND_SPOTS.neighborhood` (no new spot data). Two a walk at most, **shared with all holidays by the calendar cap**. Three found over any walks give the earned piece (D9); count in `holidayFinds.muertos<year>` (0 to 3), bit in `holidays.muertos<year>`. Line: "A petal found: 2 of 3". Nothing lost if missed; outside the window "Back again next year". No timer, no "last day".

### D8. What is for sale: the Marigold Week shelf (three pieces)
In the existing tiers (winter D16: 20 to 45 paws), sold on the shelf only (window and the week before), kept for good, never bundled, never discounted. **No head piece, no face piece, no skull face-paint, no costume of a culture.**

| Piece | id | Slot | Paws | Look |
|---|---|---|---|---|
| **Paper Flag Scarf** | `paperflagscarf` | neck | 25 | a tiny string of pastel cut-paper flags with plain round and diamond holes |
| **Petal Sash** | `petalsash` | body | 30 | a ribbon sash of overlapping marigold petals |
| **Soft Glow Bell** | `softglowbell` | collar | 20 | a small round bell with a steady warm glow, not a lantern shape |

Each under 120 triangles, no text, no figure, meshes beside the winter pieces. Not a clash: Diwali's `marigoldcollar` is a string of whole flowers, `petalsash` is loose petals on the body; the Pumpkin Hat and Masquerade's pumpkin collar are not in the set. Total shelf **75 paws**, far below any week of walking (calendar section 5).

### D9. The one earned piece
**Petal Keepsake** (`petalkeepsake`, slot `collar`, emoji 🏵️), a single marigold petal kept in a drop of glass on a ribbon. `prize: true`, price 0, never sold, traded or in a code; a prize line "Earned at Marigold week". It comes from the **petal errand**, never from the corner (D6). Kept forever, wearable all year.

### D10. The save: ONE proposed step, not built
Four new catalogue ids (`paperflagscarf`, `petalsash`, `softglowbell`, `petalkeepsake`) and one new holiday key (`muertos`) in `SAVE_HOLIDAYS` and `KEY_RE`, with four rows in `HOLIDAY_WEAR_HELD`, in the format-9 "held" way: a `SAVE_FORMAT` bump whose save-keys entry equals the previous one byte for byte plus nothing (no new top-level key; the existing `holidays` and `holidayFinds` records carry it). **Batch** it with the calendar spec's one pending holiday step (Lunar, Diwali, Cat Day, Kwanzaa) so families' saves change once; whatever number is next after what has landed (12 today). It needs the owner's approval in principle first (CLAUDE.md, 2026-12-07 rule), and **no slice before M5 needs it**: M1 to M4 are looks only. The corner (D6) adds nothing to the save.

### D11. Greeting and home flair
One line, the same in both word sets: **"Marigold week. A quiet corner is open."** A steady strip of petal dots in orange and gold (no flashing), a small candle badge (`aria-hidden`, no text), a plum-to-warm-brown menu header; contrast above 4.5:1 for the text on its pill. See `home.png`. The Clan and everyday sets differ only in the place line, never in the greeting or a piece name.

### D12. Cultural care (read this; it is the point of the design)
**Flag for the owner, plain: wording and pictures about a real tradition need your read before any build**, and ideally someone who keeps the day (a family friend, a teacher, a children's-book editor). Their changes win over this document.

**What we will not draw or say:**
- **No skulls** of any kind: no sugar skulls (calaveras), no skeleton cats, no face-paint, no skull on a piece, a flag or a sign. The most recognisable image of the day is also the one most often misused as a costume or a scare.
- **No ghosts, skeletons, bones, graves, coffins, tombstones, crosses** or any sign of death; nothing that jumps, glows to startle or is dark enough to hide things.
- **No figures**: no people, no *La Catrina*, no dressed skeletons, no portraits or photographs.
- **No altar** (*ofrenda*): no tiers, no framed pictures, no food, bread, drink, incense, sugar or personal objects laid out. A corner with a cloth, flowers and a candle is a garden corner, not a copy of a family's altar.
- **No religious sign or image**: no saint, cross, rosary or church.
- **No writing in any script**, and no "Mexican-style" fonts; **no papel picado figures** (the banners have plain geometric holes only; a shape that looks like a skull or a person in a cut is a bug).
- **No sombrero, poncho, serape or "Mexican" costume** for the cat; no clothing named after a real garment.
- **No "spooky", "scary", "haunted", "ghost", "creepy", "Mexican Halloween", "exotic"**, and no comparison with another festival.
- **No telling what it means** (no story, no history, no "the dead return"). The game shows colour and a quiet corner; families have their own meanings.
- **No pressure on grief**: never "who do you miss", never a name, never a count, never a reward for remembering.

**Allowed:** "Día de los Muertos", "marigold", "petal", "banner", "candle", "quiet", "corner", "someone you miss", "flowers", "family", "together", the colours marigold, rose, pale teal, lilac and cream.
**Words:** about eight fixed lines (greeting, badge label, corner line, find line, closed line, earned name and prize line, three shop names), the same in both word sets, brought by the lazy chunk with `addPhrases`, with a banned-word scan as in Diwali D13 plus `skull, skeleton, bone, ghost, dead, death, die, grave, haunt, spook, scary, altar, offering, ofrenda, catrina, sombrero, mexican halloween` in any child-visible string. **Every one goes to the owner's read before M2.**

### D13. Reduced motion, low rungs, accessibility
Reduced motion: petals and flags still, the corner petal simply there. Low rung (`sparse`): half the petals, no glow sprites (one flat warm colour on the candle top). Bare rung: decor off; the finds, shelf and greeting still work. No flashing, no sound beyond the existing find chime, every piece readable by shape, VoiceOver via `wear.<id>.name`, badge and strip `aria-hidden`, pad and TV reachable (the shelf is the existing shop; the corner needs no input).

### D14. The `features/editions.json` line (at build, not here)
One row when M1 lands, `holiday-muertos`, `kind: "feature"`, `switches: ["?holiday"]`, default "off outside the window". `test/editions.test.js` fails without it. Not added in this job.

### D15. What stays out, on purpose
Skulls and figures, an altar, food, any religious sign, writing, a name field or anything stored about whom the child misses, a reward for the corner, a new place or world, the Market and Old House (Diwali), the Park (Masquerade and the leaf hunt), the Farm (Harvest), a story of the day, a gift event or redeem code.

## Tests (the winter and Diwali lists, trimmed)
Window edges (31 Oct closed, 1 Nov open, 7 Nov open, 8 Nov closed; the same every year, with no table); the shelf opens 7 days before; the override pins `muertos`; `?holiday=off` closes it; every line has a base and an everyday entry and the banned-word scan (D12) passes; the petal spots are the existing find spots; the corner is in bounds, off colliders, off every find spot and errand start, clear of the spawn; decor builds nothing outside the window, on the bare rung, or with Settings `off`; the corner writes **nothing** to the save (a test spies on the save call); Muertos's Neighborhood decor replaces Masquerade's on 1 to 3 Nov and never both; the shared cap of 2 holds across Masquerade, Harvest and Muertos; sanitize and union with `muertos` keys (hostile keys dropped); every piece fits the dressing room (`giftwearfit` pattern); co-walk agreement; **the frozen flat-trace fixtures (`test/fixtures/flat-trace.*.json`) byte-identical**; `test/htmlsink.scan.test.js` unchanged; `npx vitest run test/editions.test.js` passes.

## Cost against the 720 kB start-up ceiling

Now 625.93 kB gz (`startup-kb.json`), ceiling 720, **allowance for the whole season: under 0.5 kB start-up**. Everything that draws is lazy, behind the window and `?holiday=muertos`. This is a **proposal only**: nothing is measured until M1 and M3 land, and any figure then pinned is never raised.

| Part | Start-up (gz) | Lazy chunk (gz) | Triangles | Draws / meshes |
|---|---|---|---|---|
| id, window branch (no table), Settings enum | +0.08 kB | none | 0 | 0 |
| four catalogue rows, `KEY_RE` and `SAVE_HOLIDAYS` (in the one save step) | +0.10 kB | none | 0 | 0 |
| four piece names (both sets) | +0.05 kB (or 0, lazy: the lever) | none | 0 | 0 |
| greeting, corner, find, prize and closed lines | 0 (`addPhrases`) | about 0.5 kB | 0 | 0 |
| flair (strip, badge, header tint) | +0.02 kB | about 0.4 kB | 0 | 0 |
| Neighborhood: petal path (about 120 instanced), banner strings, candles, the corner | 0 | about 2.0 kB | about 1,200 | +2 meshes, +2 draws |
| find kind `petal` (shares the petal mesh) | 0 | about 0.2 kB | under 20 each | shared |
| four cat-side meshes | 0 | about 1.6 kB | under 120 each, on the cat only | 0 in the world |
| **Total** | **about +0.25 kB (inside 0.5; 720 untouched)** | **about 4.7 kB**, inside the 100 kB chunk guard | **about 1,200, one place** | **+2 meshes in a place**: Neighborhood 402 to 404 of 450 |

Triangles: 40,386 to about 41,600 of 70,000. If start-up overshoots the lever is the winter plan's: keep only the id and catalogue ids in start-up, bring the names into the lazy chunk. The recorded figure changes only with `node scripts/recordstartup.mjs` and a stated reason, never past 720.

## Build order (five slices, one builder job each, all behind the window and `?holiday=muertos`)
Each leaves the game releasable (a closed window builds nothing). None needs a new place. Merge by **24 Oct** (the day before the shelf), so the website and the iOS nightly refresh both have it; the first year with all five is **2027**.
1. **M1: the calendar.** `muertos` appended, the window branch (1 to 7 Nov), the Settings enum, the `editions.json` row (D14), window and override tests; own day 1 Nov (**after C0**, or with it if C0 has not landed). No visible change.
2. **M2: the words. BLOCKED until the owner has read the lines (D12).** The lines in a lazy chunk by `addPhrases`, the everyday-set entries, the banned-word and parity tests.
3. **M3: flair and decor. BLOCKED until the owner has seen the pictures.** Greeting, strip, badge, `pickHoliday` (if C0 has not), the Neighborhood petal path, banners and candles, the replacement rule against Masquerade and Harvest (D4), reduced motion and low rungs; the Neighborhood budget row re-measured; phone and TV pictures.
4. **M4: the corner. BLOCKED on the owner's yes to D6.** The corner, the sit-triggered petal, the "nothing is saved" test, co-walk, pictures. Skip this slice if the owner says no; M5 does not depend on it.
5. **M5: the shelf, the petals and the keepsake. Waits for the one holiday save step (D10).** The three shop meshes, the `petal` find kind, `petalkeepsake` and its prize line, the dressing room, the cap shared with Masquerade and Harvest, flat-trace unchanged, the picture review. Starts by re-reading `docs/save-format.md` and stops and reports if the step has not landed.

## Not in scope
Real-world money, trading, a calendar screen, a story of the day, any new place or world, the Market, Old House, Park or Farm, any change to Masquerade, Harvest, Diwali or the monthly events, the save step itself, any code, test or `features/` line.

## What the owner must decide
(1) **Whether to do this at all, and who reads it (D12)**; the "what we will not draw" list, and the on-screen name (D1). (2) **The quiet corner (D6): keep, or drop it and build petals, banners and candles only.** (3) **The window, 1 to 7 Nov, and the three overlap days with Masquerade (D2, D4)**, and whether the Neighborhood goes to Muertos on those days. (4) **The save step (D10)**: approve in principle, batched with the other pending holiday ids. (5) The three shop pieces and **no head or face piece** (D8). Everything else (colours, the petal count, the paws, the order of slices) is a default.

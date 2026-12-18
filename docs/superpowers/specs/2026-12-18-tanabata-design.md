# Tanabata, the star-wish evening of early July (design)

Status: DESIGN ONLY, 2026-12-18. No code under `src/`, no test, no fixture, no baseline, no save change. Players: two children. Rules carried over from the winter spec (`docs/superpowers/specs/2026-11-27-holiday-merch-design.md`) and its siblings (`2026-12-09-summer-splash-design.md`, `2026-12-10-diwali-design.md`, `2026-12-09-lunar-new-year-design.md`): kind, nothing scary, no countdown, no real money, nothing sold, no new place, built from what exists. This one adds its own rule: **nothing is written, read, stored or judged: a wish is a coloured strip of paper and nothing else.**

**OWNER READ REQUIRED BEFORE ANY BUILD (D10).** Tanabata is a real festival with a real home (Japan; cousins in China, Korea and Vietnam are kept on other dates and under other names). The words (D9) and the look (D3, D4) need the owner's read, and ideally the read of someone who keeps it, before slice T2 (the words) and T3 (the tree) are built.

Pictures: `tools/verify/tanabata-design/mockup.html` (the throwaway three.js page, in git) and `shoot.mjs` (renders it at 1280x800 and 390x844; it reuses `readPort`, `connect` and `evaluate` from `scripts/record-page.mjs` and starts headless Chrome itself with software GL, because `record-page.mjs`'s own start has no WebGL here). The `*.png` it writes go to `tools/verify/tanabata-design-pics/{png-1280,png-390}/` (gitignored by `.gitignore:92`; named in the PR): `tree-before` (the Park at dusk today: path, trees, a bench, stars), `tree-after` (the same view with the wish-tree, the cat, the `E  hang a wish` hint and the twinkling star), `strip` (a close-up of the paper strips and one new strip mid-flutter), `settings` (the Settings pick and the Menu line). These are crude stand-ins (cone trees, a loaf for the cat, flat paper), **not final art**: they show placement, scale, colour and mood only.

## What exists today (read before writing; checked 2026-12-18)

- Calendar: `src/holidays.js:15` `HOLIDAY_IDS = ['winter','christmas','hanukkah']`; `:74` `OWN_DAY_FIXED` (rows today: christmas, valentine, spring, summer 21 Jun, catday 8 Aug, harvest, masquerade, kwanzaa); `:71-73` the comment on moving days (Lunar's and Diwali's days move; a fixed day is just a row). `holidayOwnDay` reads the row.
- Neighbours in the calendar: Summer Splash 14 to 28 Jun (`2026-12-09-summer-splash-design.md` D2), Cat Day 5 to 11 Aug (`2026-12-10-cat-day-design.md` D2). **7 July sits in the one gap between them**, and no other holiday is open then.
- Day rules (`2026-12-10-holiday-day-rules-design.md:61`): a **named day** is rank 3 on its own day, rank 4 on any other window day. Tanabata is a named day (D1).
- **`src/holidaylights.js` draws nothing.** It is the pure rules of Light the Lights (sparks, `PIECE_AT`; `:1-3`). So "reuse `holidaylights.js`" means reuse of nothing. What is reused is in `src/world/holidaydecor.js`: the kit (`makeKit` `:122`, `paint` `:108`, `mergeGeometries` `:56`), the hanging `ornament` (`:244`), the `string` of lights (`:256`), `meshesOf` (`:578`, one solid and one glow mesh, `reducedMotion` and `sparse` handled), and `dress` (`:627`, the entry the areas call). `DECOR_PLACES` (`:39`) already holds `park`. **`holidaydecor.js` is 800 lines, the filesize cap**, so every new line goes in a new module. A grep of `src/world` for "lantern" finds only one-off lanterns inside areas (`marketfacade.js:194`, `greenhousecreatures.js:131`, `lighthousealive.js:251`), no shared lantern builder; the decor kit is the thing to reuse.
- Park today: `src/world/holidayspots.js:24` `PARK` (the Christmas tree at `x -14.5, z 17`, the menorah at the pond's east shore, the fountain ring). The Park has room (Summer Splash spec: 11,786 triangles, 32 meshes, `docs/beauty-backlog.md` section 4; the build re-measures).
- Monthly events: **July is the firefly hunt in the Neighborhood** (`src/monthly.js:23`, Firefly Lantern collar). Tanabata uses the **Park**, never the Neighborhood hunt's place, and gives no worn piece (D5).
- A "moment with no save" already exists: `src/ui/newyear.js` (a once-a-day flag held in the page, "not stored", lines added with `addPhrases`), designed in `2026-12-11-new-year-moment-design.md`. Settings (`src/settings.js:66`) are per-device and not in the save; `HOLIDAY_DECOR` follows `HOLIDAY_IDS`.
- **The save trap in listing an id** (found while checking, `src/foundwear/holidaywear.js:121`): `SAVE_HOLIDAYS = [...HOLIDAY_IDS, 'harvest', ...]`, so adding `tanabata` to `HOLIDAY_IDS` would also let a `holidays.tanabata<year>` key survive the sanitizer. Nothing would write it, but "a changed sanitizer shape" is on CLAUDE.md's ask-first list. D7 closes it.
- Budgets: start-up `test/fixtures/startup-kb.json` = **621.02 kB gz**, slack 0.5, ceiling 720. `SAVE_FORMAT = 17` (`src/saveformat.js:10`).

## Decisions (each one line; answer yes or change it)

### D1. What it is
**"Tanabata"**, id `tanabata`, a **named day** (not a season theme, not an observance). A quiet evening: in the Park at dusk a **wish-tree** (a few stalks of bamboo hung with strips of coloured paper) glows softly under more stars than usual; the cat presses the use key to hang a wish; a strip flutters; a star twinkles back. That is the whole holiday: no errand, no shop, no earned piece, no counter.

### D2. The window
7 July is fixed, so one row, `OWN_DAY_FIXED.tanabata = [7, 7]` (`src/holidays.js:74`), and one branch in `holidayWindow`: **5 July to 9 July inclusive** (`from` 5 Jul local midnight, `to` 10 Jul exclusive): two days of lead, two of tail, so a family who plays at weekends meets it in most years, and the tree is never "gone yesterday". **No shelf** (nothing is sold, so `SHELF_LEAD_DAYS` has nothing to open; the holiday has no `sold` row). Overlaps nothing (Summer Splash ends 28 Jun; Cat Day opens 5 Aug; the July firefly hunt is a different place and a different thing).
**The window is a choice, not a fact.** Japan keeps 7 July in most places, but some towns (Sendai is the famous one) and some families keep it a month later, on 7 August, which is inside Cat Day's week. The game picks 7 July and says nothing about which is "right". **`?holiday=tanabata` pins the holiday open any day**, so a family that keeps 7 August (or wants the tree for a birthday) has it; the Settings "Holiday decorations" pick can choose `Tanabata` but, like every pick, only shows inside a window (`pickHoliday` honours a pick only for an open holiday). A second window (7 Aug) is **not** designed: it would sit on top of Cat Day. If the owner wants it, that is a new decision (owner decision 3).

### D3. What is on show: the wish-tree (the only decor)
One place, **the Park**, one tree, hand-placed in `holidayspots.js` data. Recommended spot: the **Christmas tree's own spot** (`PARK.tree`, `x -14.5, z 17`), which is free in July because Christmas is closed (the windows never meet), on the lawn beside the path, in the open, off colliders, more than 15 m from the spawn. The builder confirms the spot is clear in the picture.
- **Bamboo**: three stalks (6-sided tubes, a short knuckle ring every metre), 4.5 to 5.8 m tall, leaning a little apart, soft green. About 120 triangles, one merged solid.
- **Paper strips** (tanzaku): **24 slots** along the stalks, 0.16 x 0.7 m flat strips on a thin cord, in soft colours (pink, yellow, sky, green, violet, white; in the traditional set the colours are five, here six, no meaning is claimed for any). **Blank. No writing, no marks.** About 14 are hung when the area is built (seeded by the room code, so both co-walk devices see the same tree); the other 10 are free slots for the cat.
- **Glow**: each strip has a faint warm emissive; one shared additive glow mesh (`meshesOf`), **not** a light per strip (the mock-up uses point lights for the sketch only; the build never does).
- **Stars**: the Park's dusk sky gets nothing new; one **"wish star"**, a small soft four-point sparkle high over the tree, is the one thing that twinkles back (D4). No weather or sky change in the walk.
- Plain ground, no lanterns, no streamers, no figures, no food, no colliders, nothing to climb.

### D4. What the cat does (and every press answers)
- **Reach**: within about 3 m of the tree (generous, and in front of it, not behind) a hint appears in the existing cue style (`src/cues.js`): the use key's own label and the words **"hang a wish"** (touch: the existing use button lights up; pad: its use button), so it says what to press and E does it (owner rule 2026-12-10).
- **Press**: a free strip slot is picked (the next in a seeded order); a new strip **slides down its cord into place**, the strip **flutters** for about 2 s (a slow swing, under 1 Hz), the **wish star twinkles once** (a slow fade up and down, about 1.5 s) and the existing soft chime plays (no new sound: owner 2026-12-14). Every press answers in the world, not only on the screen.
- **At most one new strip a press, at most 10 a walk**; with all slots full the press only makes the existing strips flutter and the star twinkle (nothing is refused, nothing is an error).
- The wish is **never written, read, stored or shown as text**. The game does not know what a child wished for and does not promise that it comes true ("lucky", "will come true" are banned, D10).
- **Strips do not persist**: the next walk begins with the seeded 14 again. That is on purpose (D7: no save), and it also means a child can wish again every walk with nothing to run out.
- Co-walk (as the other holidays' D11/D22): the **host's clock decides the room's holiday**; the seeded 14 are the same on both devices; a strip hung by either cat appears for both (a one-field message on the existing room channel, built in T3, checked against the co-walk limits there); each device's twinkle is its own.

### D5. What it never is
No shop pieces, no earned piece, no find, no hunt, no counter, no streak, no timer, nothing owned or expiring: **a moment, not a system** (the lesson of the New Year moment, `2026-12-11-new-year-moment-design.md`). In particular the July firefly collar stays the July prize and nothing here competes with it.

### D6. How it sits beside the other things
Tanabata's days are 5 to 9 July; no holiday is open then, so it takes the home line with no ranking dispute (a named day, own day 7 July, `OWN_DAY_FIXED`). `pickHoliday` already honours any listed id. Summer Splash's evening Park scenery (fireflies as scenery, D3 there) is closed by 29 Jun. The firefly hunt in the Neighborhood runs all July and is untouched.

### D7. The save question, answered first: NONE
The design needs **no save change**: no new key, no `SAVE_FORMAT` bump (stays 17), no sanitizer change, no SQL, no live database. Strips are scenery that lives for one walk; the Settings pick is per-device (`src/settings.js`, not the save). The one trap is the derived list at `src/foundwear/holidaywear.js:121`: add `tanabata` to `HOLIDAY_IDS` and `SAVE_HOLIDAYS` quietly widens. **Default: T1 keeps the sanitizer byte-for-byte**, by filtering `tanabata` out of `SAVE_HOLIDAYS` (one `.filter`, the line stays inside the file's size baseline), and a test pins that `sanitize` output for a save holding a `holidays.tanabata2027` key is exactly what it is today (the key is dropped). If the builder finds that **cannot** be done without touching the sanitizer's shape, T1 **stops and reports** (it asks the owner; it does not merge a save change).
**If the owner wants a keepsake** (a worn piece, "hung N wishes", a year-by-year memory), that is a save change: it would need a held piece row, `SAVE_HOLIDAYS`/`KEY_RE` entries and a format bump, batched with the next held bump (the Diwali D12 way) and the owner's approval in principle first. It is **not** designed here and **not** in the default; the no-save version stands on its own.

### D8. Reduced motion and the low rungs
- **Reduced motion** (`settings.reducedMotion`, already passed to `dress`): the strip arrives **in place at once** (no slide), no flutter, the star **lights once and holds** (no fade), the strips never sway.
- **Low rung** (`sparse`): 12 strips instead of 24 slots (7 pre-hung), the shared glow becomes flat colour on the strip, one merged mesh fewer.
- **Bare rung / Holiday decorations Off:** the tree is not built (as today's decor); the greeting line is still honoured by the Settings pick only; the wish **press does nothing and no hint shows** (there is nothing to press).
- No flashing anywhere; the star changes brightness once per press, well under 3 per second.

### D9. Words (both word sets, the same in each)
Four fixed lines, added by `addPhrases` in the lazy chunk (`src/clanphrases.js`, as `src/ui/newyear.js` does), **identical in the Clan and everyday sets** (a real festival is not a series word):
1. Greeting: **"Happy Tanabata! Hang a wish on the tree."** (one branch in `greeting`, `greeting` in `src/ui/holidayflair.js`; the strip is steady, a badge of one paper strip on a bamboo twig, `aria-hidden`, no text).
2. The hint: **"hang a wish"** (after the use-key label).
3. The Settings row label: **"Tanabata"**.
4. An optional one-line true note for the Menu or Settings help (**the owner decides if it appears**): **"Tanabata is a star festival from Japan. People hang paper wishes on bamboo."** Nothing else about the legend, the stars' story, or what the festival "means".
No line a child must read to take part: the tree, the hint's key and the strip are the whole game. A banned-word scan runs over every child-visible string (D10).

### D10. Cultural care (read this; it is the point of the design)
**Flag for the owner, plain: wording and pictures about a real festival need your read before any build.**
- **Who reads:** the owner first; ideally someone who keeps Tanabata (a family friend, a teacher, a children's-book editor). Their changes win over this document.
- **One true line, no more.** Tanabata (7 July, from the old Chinese Qixi festival) is kept in Japan, in many ways and on different dates (7 July, a month later on 7 August in some regions and towns), by many families and some not at all. In China (Qixi), Korea (Chilseok) and Vietnam (Thất Tịch) the same night has its own names and customs. The game says **only** the D9 line 4, and only if the owner wants it. It does **not** tell the legend of the two stars, or what a wish "means", or what anyone "should" do.
- **Avoid:** costume on the cat or on any person (kimono, yukata, any real garment; the Diwali and Lunar specs rule this out for the same reason: a cat in a culture's dress is a costume); a torii gate, shrine, temple, deity or any religious sign; **writing in any script** or "Japanese-style" lettering or fake kanji, on the strips or anywhere (the strips are blank); "Oriental", "exotic", "Asian-themed", "Japan-themed" as labels; sushi, lanterns-as-stereotype, geisha, samurai, cherry blossoms as shorthand for "Japan" (it is July: no blossom); fireworks and loud effects; any claim that a wish comes true or brings luck: banned words in any child-visible string `lucky, luck, fortune, magic, come true, will come true, blessing, god, shrine, temple, kimono, yukata, oriental, exotic, asian, firework` plus the usual winter list (`scary, dark, lost, trapped, hurt, dead, grave, haunted, fight`).
- **Allowed:** "Tanabata", "happy", "wish", "star", "tree", "paper", "bamboo", "evening"; soft pink, yellow, sky, green, violet and white; bamboo and paper strips; a quiet evening.
- **A wish is private.** There is no text box, no list of wishes, nothing sent, nothing kept: the design cannot leak or mis-spell a child's wish, and no player text reaches HTML (`test/htmlsink.scan.test.js` unaffected).
- **Tone check at the pictures:** calm and a little proud, not "festival-of-Asia" decoration. If the owner or a reader finds anything off in the stand-in pictures, the real look is redone before T3, not patched after.

## Reuse and cost

Start-up is **621.02 kB gz** of a 720 kB ceiling, slack 0.5; **allowance for the whole holiday: under 0.3 kB start-up**, everything that draws is lazy.

| Part | Start-up (gz) | Lazy chunk (gz) | Triangles | Draws |
|---|---|---|---|---|
| id in `HOLIDAY_IDS`, `OWN_DAY_FIXED` row, window branch, the `SAVE_HOLIDAYS` filter | +0.10 kB | none | 0 | 0 |
| greeting branch (one line in `holidayflair.js`) + badge SVG | +0.05 kB | about 0.3 kB | 0 | 0 |
| four word lines (`addPhrases`) | 0 | about 0.3 kB | 0 | 0 |
| new module `tanabatadecor.js`: bamboo, 24 strip slots, shared glow, wish star (reusing `makeKit`, `paint`, `meshesOf`, `ornament`'s hang) | 0 | about 1.8 kB | about 250 (bamboo 120, strips 24 x 2 = 48, cords, star 8) | +2 in the Park |
| press logic (reach, slide, flutter, twinkle, co-walk strip message) | 0 | about 0.8 kB | 0 | 0 |
| **Total** | **about +0.15 kB (inside 0.5; 720 untouched)** | **about 3.2 kB**, inside the chunk guards | **about 250 in one place** | **+2 at most** |

Park after: about 12.0k triangles of its row and 34 of its meshes (est.; the build re-measures and pins, never raises). Nothing leaves start-up except what the table lists; if start-up overshoots, the lever is the winter plan's: keep only the id and the window in start-up and bring the greeting branch in the lazy chunk. The recorded figure changes only with `node scripts/recordstartup.mjs` and a stated reason, never past 720. No baseline is lowered or raised by this job.

## Switch and edition line

- **Switch:** `?holiday=tanabata` (through `parseOverride`, which accepts any id in `HOLIDAY_IDS`); `?holiday=off` already turns every holiday off; the Settings "Holiday decorations" row gains **Tanabata** (it follows `HOLIDAY_IDS`, `src/settings.js:66`).
- **Edition line, added in T1** (`test/editions.test.js` fails without it), one new row in `features/editions.json` beside `holiday-newyear` (`:109`):
  `{"id":"holiday-tanabata","kind":"feature","desc":"Tanabata: a wish-tree of paper strips in the Park at dusk on 5 to 9 July; press the use key to hang a wish, a strip flutters and a star twinkles back (no text, no save, nothing sold)","switches":["?holiday"],"default":"off outside 5 to 9 July; the window itself turns it on","settings":["holidayDecor"],"status":{"web":"on","ios":"on","android":"on","board":"on","family":"on","swift":"missing"},"note":"swift: not built; the Swift calendar has no holiday ids (the builder checks)"}`

## Build order (four slices, one builder job each; each leaves the game releasable and a closed window builds nothing)

1. **T1: the calendar.** `tanabata` appended to `HOLIDAY_IDS`; `OWN_DAY_FIXED.tanabata = [7, 7]` (`src/holidays.js:74`); the window branch (5 to 9 Jul, `to` exclusive 10 Jul); the Settings enum follows; the `SAVE_HOLIDAYS` filter and the sanitizer-unchanged test (D7); window tests (4 Jul closed, 5 open, 9 open, 10 closed; every year; `?holiday=tanabata` pins; `off` closes); `docs/holiday-windows.md` regenerated if its test requires it; the `editions.json` row. No visible change outside the window. **Stops and reports** if the sanitizer cannot stay as it is. Not blocked by the owner's read (nothing the child sees).
2. **T2: the words. BLOCKED until the owner has read the lines (D10).** The four lines by `addPhrases` in a lazy chunk, both sets identical, the banned-word and parity tests. No visible change.
3. **T3: flair and the wish-tree. BLOCKED until the owner has seen the pictures.** Greeting, strip, badge; `src/world/tanabatadecor.js` (new module; `holidaydecor.js` is at its cap and only gets its one dispatch line, made line-neutral); the Park's tree, strips and star; the hint, press, flutter, twinkle, chime (existing sound); co-walk strip message; reduced motion and low rungs (D8); the Park's budget row re-measured; phone and TV pictures; the frozen flat-trace fixtures byte-identical.
4. **T4: the release pass.** Pictures at both sizes and the three quality rungs; a walk-through with the real cat; `docs/` index lines; a re-run of the gates; checks that no other holiday is open on 5 to 9 July in any year (the day-rules ranking stays unused); a final cultural-care read of everything on screen.

## What the owner must decide

1. **Read the words and the pictures before T2 and T3 (D10)**, say who else reads them, and whether the optional true line (D9 line 4) appears at all.
2. **The window**: 5 to 9 July (D2), or only 7 July, or wider. And that no shop and no keepsake is offered (D5).
3. **7 August families**: is `?holiday=tanabata` (the escape) enough, or do you want a second window around 7 August (it would sit inside Cat Day's week and needs its own ranking decision)?
4. **The place**: the Park, in the Christmas tree's spot (D3); or the Neighborhood (busy with the firefly hunt) instead.
5. **Save**: the default is none (D7). Say **yes** only if you want a keepsake, which is a save change you would have to approve in principle first.
6. Everything else (colours, 24 slots, 10 wishes a walk, the soft chime) is a default.

## Tests (the winter, Valentine and Diwali lists, trimmed)
Window edges (above); `OWN_DAY_FIXED.tanabata` is 7 July; `?holiday=tanabata` pins and `off` closes; the sanitizer is byte-for-byte unchanged and a `holidays.tanabata<year>` key is dropped; every line has a base and an everyday entry and the banned-word scan passes; the tree builds nothing outside the window, on the bare rung, or with Settings `off`; its spot is in bounds, off colliders and 15 m from the spawn; the seeded strips agree between two devices; reduced motion builds the strip in place with no flutter; a press with all slots full only flutters; **the frozen flat-trace fixtures (`test/fixtures/flat-trace.*.json`) byte-identical**; `npx vitest run test/editions.test.js` passes.

## Not in scope
Real-world money, a keepsake or counter, writing or reading wishes, any text on a strip, a story of the festival, fireworks, music, a second window, any new place or world, the Neighborhood hunt, Summer Splash, Cat Day, any change to the monthly events.

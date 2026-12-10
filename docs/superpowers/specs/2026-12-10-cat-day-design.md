# Cat Day, a summer week that celebrates the cats (design)

Status: DESIGN ONLY, 2026-12-10. No code, no test, no save change in this pull request. Players: a girl of 11 and a boy of 9. Rules carried over from the winter spec (`docs/superpowers/specs/2026-11-27-holiday-merch-design.md`): kind, nothing scary, no countdown pressure, no real money, nothing sold for cash. This one adds two rules: **no food a cat cannot have** (D5), and **every cat is the guest of honour**: nothing is judged, ranked or "best" (D5, D8).

Why this holiday: it fills the only long gap in the designed calendar. Summer Splash ends 28 June (`docs/superpowers/specs/2026-12-09-summer-splash-design.md`, D2) and Harvest Moon begins 22 September (`docs/superpowers/specs/2026-12-09-harvest-moon-design.md`); nothing is designed for July or August. International Cat Day, 8 August, is the one calendar moment that is about the players' own cats, in a game that is about cats.

Sister designs: Summer Splash and Valentine's (Friendship Day) are the templates for order and numbering; Moonlit Masquerade (`2026-12-09-moonlit-masquerade-design.md`) for the overlap reasoning; Lunar New Year (`2026-12-09-lunar-new-year-design.md`, id `lunar`) and the Diwali design (branch `holiday-diwali-design`) are the other holidays **not** in save format 9 (D10). Ids stay lowercase and fit one list: `winter, christmas, hanukkah, harvest, spring, summer, valentine, masquerade` plus this one: **`catday`**.

Pictures: `tools/verify/catday/mockups.html` (committed; a copy of `tools/verify/verify-holiday-flair.html`'s home stand-in over the real `src/style.css`, plus flat SVG sketches), rendered with the laptop's headless browser through `scripts/record-page.mjs` at 1280x800 into `tools/verify/catday/desktop/*.png` and at 390x844 into `tools/verify/catday/phone/*.png` (pictures are gitignored by `.gitignore:76`; paths named in the PR). Six shots: `home`, `menu`, `street`, `den`, `shop`, `ribbon`. The home and Menu shots use the game's real stylesheet; the rest are **flat 2D sketches, not 3D renders**.

## What exists today (read before writing)

- Calendar: `src/holidays.js:15` `HOLIDAY_IDS = ['winter','christmas','hanukkah']`; `:55` to `:63` `holidayWindow(id, y)` (fixed windows, plus the Hanukkah table) returns `{from, to}` in local midnight, `to` exclusive, `null` for an unknown id; `:80` `parseOverride` (`:85` accepts any id in `HOLIDAY_IDS`, so `?holiday=catday` works the moment the id is listed); `:102` `holidayOn` (scans the year before, this and the next); `:16` `SHELF_LEAD_DAYS = 7`; `:117` `shelfOpen`.
- Flair: `src/ui/holidayflair.js:25` `pickHoliday` (its `on` list is every `HOLIDAY_IDS` id but `winter`; the Settings pick is honoured only for the literals `christmas` and `hanukkah`), `:43` `greeting`, `FLAIR_CSS` (strip, badge, greeting pill, Menu tint; the strip's fade stops under reduced motion); Settings `src/settings.js:58` `HOLIDAY_DECOR = ['auto','christmas','hanukkah','off']`.
- Wear and save: `src/foundwear/holidaywear.js` `HOLIDAY_WEAR` with `earned(...)` and `sold(...)` rows; `:119` `SAVE_HOLIDAYS` and `:122` `KEY_RE` already name `harvest, spring, summer, valentine, masquerade` (**save format 9**, `src/saveformat.js:10`, `docs/save-format.md:54`, approved in principle 2026-12-09 for those five and the Ride pack only). **`catday` is not in it.** `src/foundwear/holidayapi.js` (`earnHolidayPiece`) is generic over the id.
- **August's monthly event** (`src/monthly.js:24`, behind `?monthly=1`): five **kite** finds at the **Fair**, 1 to 31 August, piece **Kite Tail** (`kitetail`, back slot, `foundbody.js`). July (`:23`) is fireflies in the Neighborhood (Firefly Lantern, collar). The rows are dated 2027 only.
- Names already taken that this design must not copy: **Prize Rosette** (`prizerosette`, neck, the Fair's duck prize, `src/progcatalogue.js:332`; drawn at `src/cat/model.js:707` as a blue disc, gold button and two tails), **Party Crown** (`:316`) and **Paper Crown** (`:331`, Fair cans), **Bandana** (`:287`), **Bow Tie** (`:296`), **Confetti Cape** (`:317`), **Masquerade Bow** (`masqbow`, neck, `holidaywear.js:80`).
- People already kneel for a head scratch when the cat stands near (`src/critterpeople.js:7` to `:11`, `SCRATCH_STAY = 2.5` m); speech bubbles exist (`src/chatbubble.js`, `LIFETIME_MS = 3500`).
- The den: the colony's tamed cats live there (`src/dencats.js`, at most 24, each at a fixed spot, idle motions only, "nothing here is merged or instanced"); den furniture is `DEN_ITEMS` (`src/den.js:27`; the Travelling Cart's shelf-only pieces join it as `CART_DEN_ITEMS`).
- Budgets (`docs/beauty-backlog.md:113`, `:114`, `:117`, measured 2026-11-26): Neighborhood 402/450 meshes, 40,386/70,000 triangles; Park 178/210 meshes, 28,214/40,000; **Den 288/340 meshes, 16,269/40,000 triangles ("lots of room")**. Start-up `test/fixtures/startup-kb.json` = 625.93 kB gz, slack 0.5, against the 720 kB ceiling.
- Switch row: `features/editions.json:78` `weather-time` carries `?holiday` and the `holidayDecor` setting.

## Decisions (each one line; answer yes or change it)

### D1. What it is
Recommend **Cat Day**, id `catday`, a **secular week-long party for the players' own cats**: paw-print bunting, a cake-shaped cushion, the den's cats in tiny party hats, neighbours saying a kind word, one earned keepsake. Reason: it is the one date in the year that is about cats, and it needs no religious, national or seasonal review beyond "is it gentle". On screen it is "Cat Day" in both word sets (D16).

### D2. The window: 5 to 11 August, fixed, shelf from 29 July
Recommend a **fixed seven-day window, 5 August to 11 August inclusive** (`from` 5 Aug local midnight, `to` 12 Aug exclusive), with 8 August in the middle; shelf open from **29 July** (the usual 7 days, `src/holidays.js:16`).

| id | from | to (exclusive) | shelf opens | length |
|---|---|---|---|---|
| `catday` | 5 Aug | 12 Aug | 29 Jul | 7 days |

Reason: one day alone is missed by any child who does not play that day; seven days always hold a weekend (as the Masquerade week, D2 there) and keep it "a day" rather than a season; longer would blur into the August kite month. Nothing moves, so there is **no table**. Code: one branch in `holidayWindow` (`src/holidays.js:55`): `if (id === 'catday') return { from: at(y, 8, 5), to: at(y, 8, 12) };`. `HOLIDAY_IDS` gains `'catday'` **appended** (the existing order is unchanged). It overlaps no holiday (Summer Splash ends 28 Jun, Harvest begins 22 Sep), so `pickHoliday` needs **no `ownDay` entry** and the nearer-holiday rule never runs for it. The shelf week (29 Jul to 4 Aug) touches the end of July's firefly month, which is fine (shelves are per holiday). Southern hemisphere: 8 August is the same date everywhere, so no hemisphere note is needed. Switch: `?holiday=catday` pins it (`parseOverride`, `:80`); `?holiday=off` turns every holiday off.

### D3. 29 October (US "National Cat Day") and other cat days: no
Recommend **one date only, 8 August; no second Cat Day on 29 October** (nor 17 February, the Italian and European cat day, nor 22 February, Japan's). Reasons: (1) 29 October falls **inside the Moonlit Masquerade week itself** (28 Oct to 3 Nov, shelf from 21 Oct; the brief says "shelf week", the window is the closer clash) and inside Harvest Moon, so three things would compete for one home line and one decor slot; 17 February sits on Friendship Day's last day (11 to 17 Feb). (2) A second date halves what makes the day feel special and doubles the keepsake question (one ribbon a year, or two?). (3) 8 August is the international one; 29 October is a US day, and the family need not pick a country. If the owner wants a nod, the Masquerade's greeting could gain a single kind line on 29 October later; this spec does not design it.

### D4. Beside August's monthly event (Fair kites, Kite Tail): no clash
Recommend **they coexist and share nothing**; Cat Day is the week's party and its own small errand, the kite hunt stays as it is.

| | August kites (monthly) | Cat Day |
|---|---|---|
| when | 1 to 31 Aug (`src/monthly.js:24`, `?monthly=1`) | 5 to 11 Aug (shelf from 29 Jul) |
| place | Fair | Neighborhood, Park, the den |
| earned | Kite Tail (back) | Guest-of-Honour Ribbon (head) |
| what she does | find five kites | find three party ribbons |
| save | the `monthly` key | `holidayFinds.catday<year>`, `holidays.catday<year>` |

No Cat Day find or decor goes to the Fair (triangle-tight, and the kites' place); no Cat Day piece uses the back slot's tail shape; the ribbons do not look like kites (a looped bow, not a diamond on a string). Counters are separate keys, so neither can complete the other.

### D5. What it never is (the ban list)
- **Food:** no food the cat cannot have: **no chocolate, no milk or cream bowls, no cake to eat, no onions, grapes or raisins, no "treats" given by people**. The cake is a **cushion** (a soft bed shaped like a cake, felt candles, no flames, never eaten). If anything edible is ever shown, it is a fish-shaped cat biscuit in a bowl, and this spec shows none.
- **Judging:** no "best cat", no contest, no "winner", no scores, no ranking between siblings' cats; every cat is a guest of honour, and the keepsake is earned the same way by everyone (D8). The Fair's Prize Rosette is a prize; this is not.
- **Sadness:** no shelter appeals, no "lonely" or "unwanted" cats, no adoption pitch, no lost-cat posters.
- **Ages and birthdays:** no ages, no "how old is your cat", no candles counted (the family birthday surprises are their own thing, `src/world/birthdaygathering.js`).
- **Money:** no real-money language, no discounts, bundles, "last chance" or countdowns (winter D11).
- Strings pass the winter banned-word scan (scary, dark, lost, trapped, hurt, dead, grave, haunted, fight) plus `best, winner, contest, adopt, lonely, chocolate, milk`. Palette: lilac `#b79ce8`, butter `#ffc85c`, mint `#8fd0c0`, rose `#f2a0b8`, cream; deep plum `#5b3fa0` for text and the Menu tint.

## Pieces

### D6. What is on show
1. **Paw-print bunting**: triangular cloth flags in the four party colours, each with a white paw print, strung between roof edges (Neighborhood), round the bandstand (Park) and along the den's beam (D11).
2. **The cake cushion**: a round, three-layer cat bed shaped like a cake (lilac, butter, cream icing, four felt candles), on a front step in the Neighborhood and in the middle of the den. A cat may curl on the den one (D11); nothing eats it.
3. **The den's cats in a small party look**: each tamed den cat wears a tiny paper party cone in one of the four colours (D11 for how, cheaply).
4. **A kind word from people**: in the Neighborhood and the Park, when a person kneels for the head scratch (`src/critterpeople.js:7`), the first time per person per walk a bubble shows one line from a fixed list (D7). Pictures: `street.png`, `den.png`, `ribbon.png`.

### D7. The kind words
Recommend a **fixed list of eight lines**, picked by the walk's seed per person, shown with the existing bubble (`src/chatbubble.js`), **never the cat's or player's name** (no player text, so no escaping question and nothing to mistype), at most once per person per walk, only inside the window:
"Happy Cat Day, you lovely cat!", "What splendid whiskers!", "Look at that tail go!", "You're the guest of honour today.", "Such soft fur. Happy Cat Day!", "Hello, party cat!", "What a kind face you have.", "Three cheers for cats!".
Reason: the head scratch is already the moment people and cats meet, so this adds words, not a new interaction. In co-walk each player sees bubbles for their own cat's scratches (bubbles are local, nothing new on the wire).

### D8. Shop items (four, kept small) and the one earned piece
Recommend **four shop pieces** on the Cat Day shelf (29 Jul to 11 Aug), kept for good once bought, prices in the 20 to 45 tiers:

| Item | Slot | Paws | What it is | Not a duplicate of |
|---|---|---|---|---|
| Bunting Collar | collar | 25 | a band hung with five tiny cloth flags, each with a white paw print | Lolly Collar, Jingle Collar (one charm each) |
| Little Party Hat | head | 30 | a small paper cone with paw-print dots and a soft pom-pom | Party Crown, Paper Crown (crowns) |
| Gift Bow | back | 25 | a big ribbon bow on the back, "the cat is the present" | Kite Tail (a tail), Starry Cape (a cape) |
| Cake Cushion | den piece | 40 | the cake-shaped cat bed for her own den (D6) | Donut Bed (`den.js:32`, a ring) |

Ids (the build greps for clashes first): `buntingcollar`, `partycone`, `giftbow` as `sold(..., 'catday', price, ...)` rows in `HOLIDAY_WEAR`; `cakecushion` as a shelf-only den piece, added the way `CART_DEN_ITEMS` are (`src/den.js:43`: bought only in its window, always hers after). Under 120 triangles each, no text on any piece. **The Cake Cushion is the one to cut if the owner wants it smaller**: it touches the den shop and the den save's piece list, where the three wearables only touch `HOLIDAY_WEAR`.

**The earned keepsake: the Guest-of-Honour Ribbon** (`honourribbon`, **head** slot, `prize: true`, price 0, never sold or traded): a lilac ribbon tied at the base of one ear, two short butter tails, a small gold button with a paw print. `earned('honourribbon', 'head', '🎀', 'catday', 0, ...)`, bit 0 of `holidays.catday<year>`, kept forever and wearable all year. Why a ribbon at the ear and not a rosette: the Fair already gives a **Prize Rosette** at the throat (`model.js:707`), and a second rosette in other colours would read as the same thing; the Masquerade Bow is a neck bow. An ear ribbon is a new shape at a glance, and "a ribbon on her ear" is how a child draws a party cat. It shares the head slot with hats (the wardrobe's existing one-per-slot rule), so she chooses ribbon or party hat. Picture: `shop.png` (4 for paws, 1 earned), `ribbon.png` (worn).

### D9. The errand: three party ribbons
Recommend **three party ribbons** (a looped lilac ribbon with butter tails, about 0.3 high, tied to a lamp post, a fence post or a bench end), using the holiday finds' numbers (twinkle from 20 m, chime within 6 m, never within 15 m of the spawn, no skill needed; `src/world/holidayfinds.js`), at most two a walk (`FINDS_A_WALK`, `:25`), in the **Neighborhood and the Park** only, hand-placed beside the bunting. **Three kept give the Guest-of-Honour Ribbon.** Counter `holidayFinds.catday<year>` (1 to 3, the existing clamp). Kind line with the count: **"A ribbon for the party: 2 of 3"**, and on the third "Your Guest-of-Honour Ribbon is ready!". `HOLIDAY_FIND_KINDS` gains `ribbon: 'catday'`. **No paws, no timer**, nothing is lost if missed; the errand reopens next year. It uses the cue language's errand level (the Twinkle; owner 2026-12-08). Reason: small, earned by walking and noticing, and the same for both children.

## The save

### D10. Save: two additive keys, one format bump, needs the owner's approval in principle
Recommend **no new top-level key and no new field shape**; the same two additive entries the five format-9 holidays use:
- `holidays.catday<year>`: the bitmask, bit 0 = Guest-of-Honour Ribbon.
- `holidayFinds.catday<year>`: the ribbon count, 1 to 3 (the existing count branch).

This needs `catday` in `SAVE_HOLIDAYS` and `KEY_RE` (`holidaywear.js:119`, `:122`) and the five new catalogue ids (`buntingcollar`, `partycone`, `giftbow`, `honourribbon`, plus the den piece `cakecushion`), which are catalogue content an older build would not know, so under `docs/save-format.md` the step **bumps `SAVE_FORMAT` 9 to 10**, its `test/fixtures/save-keys.json` entry the format-9 one byte for byte (no key added). **Format 9's approval (2026-12-09) named five holidays and the Ride pack only, not `catday`**, so per `CLAUDE.md` ("Pull requests and merging", item 1) this is a **save-format change that needs the owner's approval in principle** before it merges. **Best batched with the other holidays still outside format 9: Lunar New Year (`lunar`) and Diwali** (and any later holiday id): one `KEY_RE` widening and one `SAVE_FORMAT` bump for all of them, as the Summer Splash spec (D8 there) and the Spring Bloom spec say. The den piece goes through the den sanitizer's piece list in the same bump. Nothing live (no SQL, no Supabase change).

## The places

### D11. Decor: Neighborhood, Park and the den; cost
Recommend decor in **three places**, all in a **new lazy module** (`src/world/catdaydecor.js`; not `holidaydecor.js`, near the 800-line cap), built only in the window, the winter rules held (winter D19: one merged geometry or `InstancedMesh` per kind per place, hand-placed data, a seeded stream of its own, **no colliders**, no text, a closed window builds nothing):

| Place | What | gz kB | Triangles | Draws | Headroom |
|---|---|---|---|---|---|
| Neighborhood | two bunting strings between roof edges (one merged mesh), the cake cushion on a step, the ribbon finds | 1.0 | ~550 | 3 | 48 meshes, ~29,600 triangles free |
| Park | bunting round the bandstand (merged), the ribbon finds | 0.3 | ~250 | 2 | 32 meshes, ~11,800 triangles free |
| Den | bunting along the beam (merged), the cake cushion, the den cats' party cones (one `InstancedMesh`, up to 24) | 0.6 | ~860 | 3 | 52 meshes, ~23,700 triangles free |

**Total about 1.9 kB gz lazy, about 1,660 triangles, at most 3 draws in any place.** The cake cushion is one shared geometry (a lathe of three tiers, about 300 triangles, plus four candle stubs); the bunting is one merged strip per place with the paw prints in a tiny shared texture or vertex colour. **The den's party cones** cost one draw for all cats: an `InstancedMesh` of 24 cones (about 16 triangles each) whose matrices copy each den cat's head bone once a frame (24 matrix copies, no allocation); `dencats.js` stays as it is (its note says it merges nothing; the cones are a separate layer beside it). The den cushion is decor only; a family who buys the Cake Cushion (D8) places their own anywhere a bed can go.

Tiers and motion: **reduced motion** freezes any bunting sway (none is planned; it hangs still) and the find's twinkle uses the existing still form; **low** tier keeps bunting and the cushion and drops the den cones; **bare** builds no decor (as the other holidays). Each place's budget row is re-measured at build and never raised. Pictures: `street.png`, `den.png`, `ribbon.png`.

### D12. Greeting, home flair and Menu
Recommend one line in the existing slot: **"Happy Cat Day! A party for every cat."** (37 characters; the first draft, "Happy Cat Day! Today every cat is the guest of honour.", was **cut off with an ellipsis on a 390-wide phone** in the first render of the mock-ups; the shorter one fits, `phone/home.png`; keep any later edit under about 40 characters). The strip is **paw-print bunting** (small lilac and butter flags with a white dot, steady, the existing fade stops under reduced motion), the badge a **paw print in a butter circle on a lilac ribbon loop** (no text), and the Menu header a plum-to-copper tint (`#5b3fa0` to `#a0603a`, cream text; **re-measure contrast at build, 4.5:1 is the bar**, the copper end is the risk) with the line "Cat Day: the shelf is open until 11 August." Picked by `pickHoliday` (`holidayflair.js:25`), which takes `catday` into its `on` list; `ownDay` needs nothing (D2). Pictures: `home.png`, `menu.png` (desktop and phone).

### D13. Settings
Recommend **no new Settings choice**: the "Holiday decorations" row (`HOLIDAY_DECOR`, `settings.js:58`) keeps Automatic and Off, and Off hides Cat Day's flair and decor (never the shelf or anything owned). Reason: Cat Day overlaps no other holiday, so there is nothing to choose between; a choice only matters where windows overlap (Christmas and Hanukkah). If the shared holiday save step widens `HOLIDAY_DECOR` for every id anyway, `catday` rides along at no cost.

### D14. Co-walk and accessibility
As winter D7 and D22: **the host's clock decides the room's holiday**; decor and ribbon finds come from the room seed, so both devices see the same ones; a ribbon picked up by either cat counts for both; each player's shelf and owned pieces are their own save; kind words are local bubbles (D7). A guest outside the window sees the host's decor and keeps what they earn. No flashing; lights and flags steady; ribbons read by shape as well as colour; VoiceOver names via `wear.<id>.name`; badge and strip `aria-hidden`, greeting real text; every ribbon reachable on pad and TV with no skill.

### D15. Out of scope
A second Cat Day (D3), any contest or judging, any food, any new world or place, Fair decor, a moving date table, any sound beyond the existing find chime and bubble, real-money items, any change to the monthly events, player-to-player sending.

## Everything else

### D16. Word sets (`src/wordset.js`)
Every new string is a `clanphrases.js` entry (the five `wear.<id>.name`, the den piece's name, the greeting, the Menu line, the find line and its finish, the eight kind words) **and** an everyday-set `PHRASES` entry (`src/wordset.js`: a set has every table, no fallback). Plain words in both: "Cat Day" is not a series word. The Clan set may colour only the place line ("The camp is having a party" / "The street is having a party") and may swap "neighbour" for "Twoleg" in no line (the kind words name nobody). Banned-word scan per D5. Lines that are only in a lazy chunk come with `addPhrases`, so they stay out of start-up.

### D17. Cost: start-up and lazy size (against the 720 kB ceiling)

| Part | Start-up (gz) | Lazy (gz) |
|---|---|---|
| `catday` id, window branch, regex alternative | +0.05 kB | 0 |
| 5 catalog rows (ids, slots, prices; names via `phrase`) and the den piece row | +0.3 kB | 0 |
| flair: strip, badge, greeting, Menu tint | +0.05 kB | about 0.4 kB |
| 4 meshes (three wearables, the ribbon) | 0 | about 1.4 kB |
| decor (three places, D11) | 0 | about 1.9 kB |
| ribbon finds, counter, kind line, kind words (eight lines, both sets) | 0 | about 0.7 kB |
| **Total** | **about +0.4 kB** (under the 0.5 kB per-job slack; start-up 625.93 kB, the 720 kB ceiling untouched) | **about 4.4 kB**, inside the existing holiday chunks, well under the 100 kB guard |

First lever if start-up overshoots: ids-only catalog rows, names in the lazy chunk. Re-measure at build (`npm run build && npm run headroom`); nothing in a budget table is raised.

### D18. `features/editions.json` and tests
Extend the `weather-time` row's note (`features/editions.json:78`) with "Cat Day (`?holiday=catday`)" **and** add `{"id":"holiday-catday","kind":"feature","desc":"Cat Day week (5 to 11 Aug): paw bunting, cake cushion, den party hats, kind words, party-ribbon errand, Guest-of-Honour Ribbon","switches":["?holiday"],"default":"real calendar","settings":["holidayDecor"],"status":{"web":"on","ios":"on","android":"on","board":"on","family":"on","swift":"missing"},"note":"swift: not built"}` (`test/editions.test.js` fails without it). Tests, as rows in the area's `*.contract.test.js` where one exists: window edges (4 Aug closed, 5 Aug open, 11 Aug open, 12 Aug closed; shelf from 29 Jul; the next year; a leap year); no overlap with any other id; save sanitize and merge with `catday` keys; the `SAVE_FORMAT` entry equals the previous one byte for byte; shelf only in season, owned pieces stay; every piece fits the dressing room; the den piece only on a den spot; ribbons in bounds, off colliders, clear of spawn and of the July firefly spots; the den cones follow the heads and add one draw; kind words at most once per person per walk, none outside the window; Off builds nothing; reduced-motion pass; word-set parity; banned-word scan; **flat-trace fixtures (`test/fixtures/flat-trace.*.json`) byte-identical**; start-up at most +0.5 kB.

## Build order: at most five finishable jobs (weight 1 to 4)

All behind the window and `?holiday=catday`; each leaves the game releasable (a closed window builds nothing).

1. **CD1: the shared calendar and save step (weight 2).** `catday` in `HOLIDAY_IDS`, `SAVE_HOLIDAYS` and `KEY_RE`; the window branch; the five held ids; `SAVE_FORMAT` 9 to 10 with its save-keys entry; `editions.json`; window and sanitize tests. **Needs the owner's approval in principle first (D10); best batched with `lunar` and Diwali in one bump.** Smallest, riskiest.
2. **CD2: the shelf and the keepsake (weight 3).** Four wearable meshes (Bunting Collar, Little Party Hat, Gift Bow, Guest-of-Honour Ribbon) and their rows, the Cake Cushion den piece, both word sets, the dressing-room fit, a picture page for the owner, the banned-word scan.
3. **CD3: home flair and greeting (weight 1).** Strip, badge, greeting, Menu tint and line; phone, TV and reduced-motion pictures; contrast measured.
4. **CD4: decor in the Neighborhood, the Park and the den (weight 3).** The new decor module: bunting, the cake cushion, the den's party cones; each place's budget row re-measured; low and bare tiers.
5. **CD5: the ribbon errand and the kind words, then the release pass (weight 2).** Ribbon finds, counter, kind line, co-walk credit; the eight kind words on the head scratch; flat-trace unchanged; iPad smoke at the lowest rung; owner picture review.

## What the owner decides
- **D2** the window: 5 to 11 August, shelf from 29 July.
- **D3** one Cat Day only (no 29 October).
- **D8** the four shop pieces and prices, and whether to keep the Cake Cushion den piece (the one to cut for a smaller save step); the ear ribbon rather than a rosette.
- **D10** the save change (format 10), needs approval in principle, best batched with Lunar New Year and Diwali.
- **D7** the kind words: eight fixed lines on the head scratch, never a name.

Everything else is a default.

# Den style packs: four themed rooms (design)

Status (checked 2026-12-18): slices 1 and 2 built (behind `?denpacks=1`, off by default; the save landed as format 16, now 17), slice 3 partly (the paper and floor cards only), slices 4 to 7 (the pieces) not built. See `docs/reviews/2026-12-18-den-style-packs-spec.md`.

Status: DESIGN ONLY, 2026-12-09. No game code, no test, no save change in this pull request. Rank 5 of the ten bundle ideas
(`docs/research/2026-12-08-world-pack-ideas.md:304`, scored S to M, 5 to 7 builder-days a pack). Players: two children, one who loves
Warrior Cats.

**Paws only.** Everything here is bought with paw points the child earns by walking, like every other den piece. There is no
money, no purchase flow and no store wording in this design; the research file's bundle ground rules
(`docs/research/2026-12-08-world-pack-ideas.md:289`) are held, and what is sold for real money, if ever, stays the owner's
separate decision.

Pictures (flat mock-ups, not the game; the `.png` files are gitignored, regenerate by opening the `.html`):
`tools/verify/den-packs/01-packs.html` (the four packs and their price lists), `02-shop.html` (the den shop's Shop tab with a
style strip, phone width), `03-before-after.html` (the den today and "dressed in Cabin").

## 1. Where things stand (read, not guessed)

- **The catalogue** is `DEN_ITEMS` (`src/den.js:27`): 12 own pieces (`:29-43`), the Travelling Cart's 16 den pieces (`:45`,
  `src/cart.js:55`, prices 60 to 150) and the Upstairs' room 1 plus six pieces (`:47-48`). It is append-only: the header says every
  id is somebody's bought furniture and "Removing or renaming an entry ... silently deletes it from every save" (`src/den.js:14-21`);
  the six first pieces say "Do not rename, do not remove" (`:29`).
- **The price ladder** (`src/den.js:23-25`): small clutter 15 to 20, furniture 25 to 40, a statement piece 50 to 60, and "the cat
  tree stays the most expensive thing in the room" (it costs 60, `:31`).
- **Spots.** Twelve (`DEN_SPOTS`, `src/den.js:116-129`; "the room stays walkable with the widest piece in the catalog standing in
  every one of them", `:95-99`), six more in the Playroom (`src/denrooms.js:33-40`). A piece stands on a spot; one piece per spot.
- **Wallpaper and floor do not exist as a choice.** The den has one fixed look: sage wainscot, cream paper with stripes and sprigs,
  one rag rug (`src/world/dencosy.js:1-12`, colours `:49-53`, the paper mesh `:257-287`, "FOUR MESHES, FOUR DRAWS" `:6-9`). The bigger
  den design (`docs/superpowers/specs/2026-12-07-bigger-den-design.md`) added rooms, pieces and spots and says nothing of
  wallpaper or floors, and nothing in `src/` stores a choice of either. So this design adds the first one.
- **The shop** (`src/ui/denshop.js:134`): four tabs, Shop, My things, Cart and Wishes (`:162`, `:172`); the Shop tab is one flat
  list of cards (`:163-165`) with "Buy / needs more / Yours" (`itemCard`, `:56-70`); My things is the plan of the spots and "the
  shelf", a row of chips for everything she owns, loose or placed (`planHtml :105`, `shelfHtml :116`). Which pieces a place sells is
  `shopFor` (`src/ui/denroomshop.js:12-15`). Buying is `buyDenItem` (`src/progcats.js:72-79`), gated by `denForSale`
  (`src/den.js:64-70`), which is also where the `?upstairs` switch hides rows.
- **Wishes** are fixed at three per cat, bowl, toy, cushion (`src/denwishes.js:16`), 100 / 200 / 300 paws
  (`src/denwishrules.js:7`), one after each later walk (`:11-16`); `bubbleKind` shows a cat's bubble only when its next wish is
  ready (`:19-22`).
- **The save.** `den: { owned: [ids], placed: { spot: id } }` (`src/types/save.d.ts:394-398`), cleaned by `sanitizeDen`
  (`src/denrecord.js:25-43`); `owned` capped at `DEN_OWNED_MAX = 64` (`:17`); `SAVE_FORMAT` is 8 (`src/saveformat.js:9`).
  `den.owned` can hold at most 12 + 16 + 7 = 35 today.
- **Triangles.** The den is about 13,600 triangles, 151 meshes and 86 shadow casters merged, ceiling 185 / 110
  (`test/budget.test.js:464`, `:479`; the bigger-den doc section 1 says the same).

## 2. Which four styles, and what is in each

Four rooms a child can dress the den in. Each has **10 pieces + a wallpaper + a floor**: the research row says "10 to 14 items";
ten is chosen because the den has **12 spots** (`src/den.js:116-129`), so one whole style fits with two spots over for a favourite
from the shop or the cart. More than 12 pieces a pack could never all be shown at once.

Every pack has the same shape and the same total, so no style is "the rich one": **4 small (15, 15, 20, 20), 4 furniture (25, 30,
35, 40) and 2 statement pieces (50, 55) = 305 paws**, wallpaper **60**, floor **40**; **405 for a whole style, 1,620 for all four**.
Statement pieces stop at 55, not 60, so the Deluxe Cat Tree (`src/den.js:31`) stays the dearest thing in the room as the ladder
comment demands. Ids are one word of letters, a pack prefix plus the thing (`cabstove`), like every existing id.

| Cabin (warm wood, wool) | id | paws | Seaside Cottage (shells, stripes) | id | paws |
|---|---|---|---|---|---|
| Log Basket | `cablogs` | 15 | Shell Dish | `seashell` | 15 |
| Lantern Jar | `cabjar` | 15 | Sea-glass Jar | `seajar` | 15 |
| Pine Cone Bowl | `cabcones` | 20 | Net Basket | `seanet` | 20 |
| Patchwork Quilt | `cabquilt` | 20 | Little Buoy | `seabuoy` | 20 |
| Whittled Stool | `cabstool` | 25 | Driftwood Bench | `seabench` | 25 |
| Braided Hearth Rug | `cabrug` | 30 | Blue Stripe Rug | `searug` | 30 |
| Mug Shelf | `cabshelf` | 35 | Lobster-pot Table | `seapot` | 35 |
| Rocking Chair | `cabchair` | 40 | Deck Chair | `seadeck` | 40 |
| Little Stove | `cabstove` | 50 | Lighthouse Lamp | `sealight` | 50 |
| Bunk Nest | `cabbunk` | 55 | Dinghy Bed | `seaboat` | 55 |
| Cabin wallpaper / floor | `cabwall` / `cabfloor` | 60 / 40 | Seaside wallpaper / floor | `seawall` / `seafloor` | 60 / 40 |

| Star Nook (night sky, glow) | id | paws | Tea Garden (bamboo, blossom) | id | paws |
|---|---|---|---|---|---|
| Paper Star String | `starstring` | 15 | Tea Tin Stack | `teatins` | 15 |
| Glow Jar | `starjar` | 15 | Teacup Bowl | `teacup` | 15 |
| Comet Pouf | `starpouf` | 20 | Blossom Vase | `teabloom` | 20 |
| Sky Atlas Stack | `staratlas` | 20 | Fern Pot | `teafern` | 20 |
| Midnight Side Table | `startable` | 25 | Cushion Seat | `teaseat` | 25 |
| Night Sky Rug | `starrug` | 30 | Bamboo Mat | `teamat` | 30 |
| Canopy Cot | `starcot` | 35 | Low Tea Table | `teatable` | 35 |
| Moon Chair | `starchair` | 40 | Paper Screen | `teascreen` | 40 |
| Telescope | `startelescope` | 50 | Stone Fountain | `teafountain` | 50 |
| Crescent Moon Bed | `starmoon` | 55 | Little Bonsai Tree | `teatree` | 55 |
| Star Nook wallpaper / floor | `starwall` / `starfloor` | 60 / 40 | Tea Garden wallpaper / floor | `teawall` / `teafloor` | 60 / 40 |

Why these four: they are four moods the game does not decorate yet (the shipped den is cosy cottage; the Playroom is bright toys,
`bigger-den` section 2), two come from places the children already walk (Seaside, the night sky of Light the Lights), and each
reads at a glance from its colours alone (mock-up 1). **Likely owner changes:** swap Tea Garden for a Warrior Cats pack ("Camp":
moss, ferns, a hollow log) for the older child, and the pack names.

Checks every piece must pass, the same as the shipped ones: stand on any spot with the widest piece's footprint without closing the
flood fill (`src/den.js:105-115`, `test/den.test.js`); nothing taller than the camera wedge allows if it could ever stand there
(`src/den.js:93`; none of the twelve spots is in the wedge, but the test checks every spot); statement pieces at most about one
metre, small pieces under half a metre, like the cart's ("none over half a metre tall", `src/cart.js:21`).

## 3. How items are added without renaming or removing anything

1. **Append only.** The 40 pack pieces and 8 style rows are new keys added at the bottom of `DEN_ITEMS`, after
   `...PLAYROOM_ITEMS` (`src/den.js:43-47`), as a spread of one frozen table from a new file `src/denpacks.js`, the same shape as
   `ROOM_ITEMS` / `CART_DEN_ITEMS`. No existing line changes. A test pins that the keys above `...CART_DEN_ITEMS` and every
   shipped id still exist with the same name and price.
2. **Ids never reused.** A pack id, once shipped, is somebody's bought piece. A pack can grow later (a second batch of Cabin) by
   appending; nothing is ever withdrawn, and nothing is timed (unlike the cart, `src/cart.js:2-3`): packs are always on sale.
3. **A switch.** `?denpacks=1` / `?denpacks=0`, `DENPACKS_DEFAULT_ON = false` in a tiny `src/denpacksflag.js`, the same shape as
   `src/upstairsflag.js`. `denForSale` (`src/den.js:64-70`) answers false for a pack row with the switch off; the sanitizer keeps a
   bought piece either way ("the switch hides, it never deletes", `src/upstairsflag.js:4-5`). With it off the den is exactly
   today's, so the flat-trace fixtures cannot move.
4. **A pack tag on the row.** `DenItem` (`src/types/save.d.ts:166-177`) gains `pack?: 'cabin' | 'sea' | 'star' | 'tea'` and
   `surface?: 'wall' | 'floor'`, a type-only change like `cart` and `room` before them. The shop reads the tag to group.

## 4. Wallpaper and floor

**What the child sees.** In the den shop a style's wallpaper and floor are two more cards. Bought, "Use it" puts the paper or the
boards on in the room at once (live, like `applyDenSpot`); "Put away" goes back to the shipped look, which is always free and always
one tap away (nothing is lost). Paper and floor are chosen separately, so Cabin boards under Star Nook paper is fine.

**What changes in the room: colours, not meshes.** The den's paper is one vertex-coloured mesh (`denWallpaper`) and the rug another
(`denRagRug`) (`src/world/dencosy.js:6-9`, `:451`). A style is a **palette table** read by the same builder: wainscot, paper,
stripe, sprig colours (`:49-53`) and the stripe width and pitch (`:73-74`) per style, and the floor-seam and rug colours. **No new
mesh, no new draw, the same triangles.** A style's own pattern (stripes, planks, waves, dots) is a parameter of the existing
`wallpaper()` loop, not new geometry. The palette must keep the paper darker or lighter than the shadows enough to read: Star Nook
(a dark wall) is the one to check by eye in slice 2.

**Where the choice is saved: no new key, no new field.** Two reserved pseudo-spots, `style-wall` and `style-floor`, join the keys
`den.placed` may name (the same trick the Playroom used for `p1-a`..`p1-f`, `src/denrecord.js:19-20`). `placed['style-wall'] =
'cabwall'` means "this paper is on". `canPlaceDen` (`src/den.js:53-60`) gains one rule: a `surface: 'wall'` row only on
`style-wall`, a `'floor'` row only on `style-floor`, and a surface row on no ordinary spot. The merge of `placed` already exists
(`newer(...)`, `src/catmerge.js:298`) and needs no change; the paper and floor rows join the refund table (section 8). Nothing
needs a spot in `DEN_SPOTS` (so the plan view's 12-spot order test is untouched, `src/ui/denplan.js`), and the pseudo-spots are not
in the 12 walking anchors, so no cat or collider can depend on them.

Why not `den.style = {wall, floor}`: it is a new field inside a known key, which the merge would need a new rule for; the
pseudo-spot reuses code that is already merged, sanitised and tested.

## 5. The shelf, and how the den shop shows a set

"The shelf" is "My things": it already lists every owned piece as a chip, loose or placed (`src/ui/denshop.js:116-130`), and it
keeps doing that: 40 more pieces in the chips is the reason for grouping (below), and the owned list can reach 83 (section 7).

**Shop tab** (`docs/superpowers/specs/2026-11-22-den-shop-ux-design.md` section 3.2 keeps the tab as the place to buy, and the
bigger-den doc section 4 chose "no new shop screen", "under a heading for each room", so the same here):

- A **style strip** of four chips at the top of the Shop tab (mock-up 2): Cabin, Seaside, Star Nook, Tea Garden, plus "Everything
  else" (the old flat list, unchanged). Pick a chip and the cards below are that style: its ten pieces by price, then its paper and
  floor as two swatch cards, a counter ("6 of 12 yours") and a thin bar. It is a section of the existing tab, not a fifth tab
  (the strip of four tabs at `src/ui/denshop.js:172` is already full on a phone).
- The old flat list stays ("Everything else") and lists today's pieces only; the pack rows are filtered out of it by their tag the
  way cart rows are (`:164`, `typeof item?.cart !== 'number'`).
- **"Dress the den in <style>"**, one button, enabled when she owns at least four of the style's pieces. It is the only "set"
  action; there is **no bundle price and no discount** (so nothing pushes a child to buy ten things to save five paws). It places
  the owned pieces of that style on the twelve spots from a fixed table (id to preferred spot; no random), and puts the paper and
  floor on if owned. A piece that stood there goes loose on the shelf, still owned. It writes only `den.placed`, through the same
  placing call the shop already uses, then one calm line "The den is dressed in Cabin. Put it back?" keeps a one-step undo in
  memory until Done. Nothing is saved that cannot be undone, and a piece never leaves `owned`.
- A **finished style** (all ten pieces and both surfaces owned) shows a small badge on its chip; a style **fully placed** (ten of
  its pieces stand in the den) is noted once by the den news (as the bigger den's "finished room", section 2), derived from
  `den.placed`, not saved.
- Phone, TV and pad: the chips are ordinary buttons in a `role="tablist"`-style row, so the geometric pad navigation and the TV
  list card (`src/tv/spotlist.js`) work as for the existing tabs (`2026-11-22-den-shop-ux-design.md` section 5 to 6).

## 6. Wishes: one line per style

The wish system is cat-by-cat, three wishes, and priced (`src/denwishes.js:16`, `src/denwishrules.js:7`); a new wish kind would
change the sanitizer's `WISH_KINDS.length` clamp (`:36`) and the save. So a pack gets **no new wish kind, no price and no save**:
one line, a *style line*, said in a den cat's thought bubble.

- When **six or more** of a style's pieces stand in the den (counted from `den.placed`, nothing saved), a den cat whose bubble is
  empty (`bubbleKind` returns null while it waits or has all three, `src/denwishrules.js:19-22`) may show that style's line. A cat
  with a wish ready still shows the wish: the line never hides a wish and never asks for paws.
- The line is one fixed sentence per style, in the everyday and family word sets, in the lazy words file
  (`src/denwishwords.js:1-12`), read by `test/denwishes.words.test.js` like the others. Draft lines: Cabin, "It smells of pinewood
  and warm wool in here."; Seaside, "I can hear the sea in that shell."; Star Nook, "Look, the whole sky is in our den."; Tea Garden,
  "It is so quiet and green. Stay a while?" The family wording uses the clan suffix where a group is named.
- A line is a thing to notice, not a goal: nothing counts down, nothing is lost by changing the style.

## 7. Earned vs bought: no pay-to-win

- **Everything is bought with paws earned by play** (bigger-den section 1: about 1,000 to 2,000 paws a week for a child who walks
  most days). Nothing in a style changes a stat, a speed, a rank, a daily goal or what a walk pays, and the pieces do nothing the
  shipped pieces do not (they are looks only: none is a climbing piece or a perch, so no route changes).
- **No real money, no random draw.** Every card shows its price and its picture before buying (as `itemCard` does, `:56-70`);
  what the picture shows is what she gets. No lucky packs, no timers, no "last chance".
- **No bundle discount** (section 5) and no gate: all four styles are visible and buyable from day one, because even a whole style
  is 405 paws, about one to two weeks of a lighter player's play for the dearest case, less than room 1 plus its six pieces
  (1,520, `src/denrooms.js:14`, `:19-26`). The honest cost is that all four styles together (1,620) are within one to three weeks
  for a daily player: the ladder is the owner's (the task and `src/den.js:23-25`), and this design keeps to it. If that is too
  quick, the next lever is to price the paper and floor like statement pieces (55 each), not a gate.
- **Earned items stay free and never fall behind:** nothing a child earned is replaced; the shipped look is always one tap away; a
  pack piece never sits in the Travelling Cart, so the cart's weekly rotation (`src/cart.js:2-5`) and the packs never compete for the
  same paws with a deadline.
- **Each child's own.** Styles live in each child's save; nothing is shared in a paired colony (bigger den section 8).

## 8. The save: a den save change the owner must confirm

**Plainly: this is a save-format change that needs the owner's yes before it merges.** The owner's standing exception, "A save-format
change the owner has already approved in principle" (`CLAUDE.md:84`), is for the **accessory** ids of `CATALOG` and the shape
named in decision 1a for the Upstairs. `docs/save-format.md:53` records "owner approved in principle" for the 2027 monthly
**accessory** ids only, and `:52` for the Upstairs den shape only. **Den style pack ids are neither: they are new `DEN_ITEMS` ids
and two new reserved spots, a looser cap, and nobody has approved them.** The builder of slice 1 stops at the pull request and does
not merge it.

What changes (no new top-level key, the same posture as the Upstairs, `docs/save-format.md:52`):

| Part | Change | Where |
|---|---|---|
| New ids | 40 piece ids + 8 style rows (the table in section 2), additive in `den.owned` | `src/den.js:43-47`, new `src/denpacks.js` |
| New spots | two reserved keys of `den.placed`: **`style-wall`, `style-floor`** (additive; the range is exactly these two names) | `src/denrecord.js:19-20` (`ALL_DEN_SPOT_IDS`) |
| The cap | `DEN_OWNED_MAX` 64 to **128**: today at most 35, +48 here = 83, +14 for rooms 2 and 3 (`bigger-den` section 3) = 97, with room to grow. Still a small ceiling for a hostile payload (128 short strings) | `src/denrecord.js:17` |
| Format | `SAVE_FORMAT` 8 to **9**; new entry `"9"` in `test/fixtures/save-keys.json` that is entry `"8"` (`:480`) **byte for byte** (no new key); a line in `docs/save-format.md` (the list at `:50-53`) | `src/saveformat.js:9` |
| Merge | no change to the union of `owned` or the `placed` merge (`src/catmerge.js:296-298`); the refund table `REFUNDED` (`src/denrecord.js:45`) gains the 48 rows, so a piece both devices bought offline is given back once (`:47-55`) | `src/denrecord.js` |
| Sentinels | a test for a pack id, a style row on `style-wall`, a style row refused on an ordinary spot, the cap, the refund | `test/` |

What an older build does (as for formats 7 and 8): a build that does not know format 9 drops the new ids and the two reserved
spots when it re-saves a LOCAL save (the sanitizer drops unknown ids, `docs/save-format.md:33-34`) and caps `owned` at 64; the
format gate stops it writing over a format-9 cloud save (`docs/save-format.md:25-31`). A child's bought pack pieces would be lost
by a device that is not updated; the owner is told this is the known cost, as for 7 and 8. If another job also bumps the format
first, the second lands as the next number: whichever merges later renumbers.

## 9. Triangle and draw budget in the den

Measured today: den about 13,600 triangles, 151 meshes after merging, 86 casters, ceiling 185 / 110 (`test/budget.test.js:464`,
`:479`).

| What | Meshes | Casters | Triangles | Notes |
|---|---|---|---|---|
| A style's wallpaper and floor | 0 | 0 | 0 | a palette table in the existing `denWallpaper` and `denRagRug` meshes (section 4) |
| One small piece | 1 | 1 | about 100 to 200 | vertex-coloured, merged like the den's other pieces |
| One furniture or statement piece | 1 to 2 | 1 to 2 | about 250 to 400 | |
| A whole style, all 10 placed | about 12 to 16 | about 10 to 14 | about 2,500 to 3,500 | **replaces** what stood on the spots, so the net is about zero (the den is full, 12 spots with a piece each) to **+1,500** |
| Worst case: all 12 spots a statement-size pack piece | +about 10 over today's pieces | +about 10 | +about 2,000 | 161 / 96 against 185 / 110 |

Only what is placed is built, because the den builds one mesh per placed piece; owning forty pieces costs nothing in a frame. So the
den's row in `test/budget.test.js` needs no new line; the slice runs the existing check and a new row only if the measured row
moves more than 5 percent. Pieces are built lazily: a new `src/world/denpacks*.js` chunk read only when a pack piece is placed
(like `src/world/dencart.js`); **start-up** carries only the id, price and pack tag rows (about 48 short rows, estimated 1 to 1.5
kB raw, under 0.6 kB gzip), with the names in the lazy shop words, which is the one place this design is **at risk** of the
"under 0.5 kB start-up growth" rule: slice 1 measures it with `npm run headroom` first and, if over, shortens the rows (one string
table `'cabstove:50:cab'`) before anything else; the 720 kB ceiling is not raised (`CLAUDE.md` gates table).

## 10. `features/editions.json`

One line, next to `den-upstairs` (`features/editions.json:48`), same statuses (the den is on in every edition, `:26`, `:65`):

```json
{"id":"den-style-packs","kind":"feature","desc":"Den style packs: four themed sets of den pieces, each with a wallpaper and a floor","switches":["?denpacks"],"default":"off; ?denpacks=1 turns it on","status":{"web":"flag","ios":"flag","android":"flag","board":"flag","family":"flag","swift":"missing"},"note":"swift: not built; needs the save format 9"}
```

`test/editions.test.js` fails a feature without its line (`CLAUDE.md`, "Rules that are easy to break").

## 11. Slices: one builder job each

Each slice stops at a pull request; the first needs the owner's yes before it merges (section 8). Gates as in `CLAUDE.md`; the
frozen flat-trace fixtures must stay byte-identical (they will: the switch is off).

1. **Save, catalogue and switch (1 to 2 days).** `src/denpacks.js` with all 48 rows (names in the lazy words file), the `pack` and
   `surface` tags, `DEN_OWNED_MAX` 128, the two pseudo-spots in `canPlaceDen` and `ALL_DEN_SPOT_IDS`, `SAVE_FORMAT` 9 and its
   save-keys entry, the refund, `src/denpacksflag.js`, the editions line, `denForSale`, sentinels, start-up measured. No art:
   pieces show the icon fallback (`src/ui/denplan.js:53`). **Waits for the owner.**
2. **Wallpaper and floor (2 days).** Palette table and per-style stripe parameters in `src/world/dencosy.js`, "Use it / Put away" on
   the two cards, live swap, a picture of each style's den (this slice's pictures decide the Star Nook colours).
3. **The style strip and "Dress the den" (2 days).** The Shop tab's strip, counters and badge, the fixed spot table, the one-step
   undo, pad and TV paths, `test/denshop.test.js` rows; the style line words and the cat's bubble line (section 6).
4. **Cabin pieces (4 to 5 days)**: ten pieces, their icons, pictures, the budget re-check.
5. **Seaside Cottage pieces (4 to 5 days).**
6. **Star Nook pieces (4 to 5 days).**
7. **Tea Garden pieces (4 to 5 days).** Slices 4 to 7 are independent once 1 to 3 are in, and can run in parallel on both Macs.

Total about 22 to 28 builder-days, a little over the research row's 5 to 7 a pack because the shared part (slices 1 to 3) is counted
once and the pieces four times.

## 12. Honest weaknesses and the owner's decisions

Weaknesses: forty pieces for twelve spots means most are on the shelf at any time (a style is a mood you swap, not a hoard, and
"Dress the den" is what makes swapping a tap); the total is cheap against the Upstairs; the den has no new spots, so a bigger den is
the Upstairs' job, not this; and the first slice carries a save change.

**The three recommendations the owner is likeliest to change:**

1. **The four styles** (Cabin, Seaside Cottage, Star Nook, Tea Garden); a Warrior Cats "Camp" pack for the older child is the likely swap.
2. **Ten pieces a style, a 60-paw paper and a 40-paw floor, 405 a style, no gate, no bundle discount**; if it is too quick, price
   the paper and floor as statement pieces (55 each) or add a one-at-a-time gate (not recommended, it adds a timer-like wait).
3. **The save shape**: styles as ordinary den ids with two reserved pseudo-spots, cap 128, format 9, no new key (**my pick**); the
   alternative is a new top-level `denStyle` key, which adds a merge rule and a saveKeys entry for no gain, or no save change at all,
   which means no packs (the pieces cannot be owned).

Other decisions: the name of "Dress the den" (and whether to show it on the home screen's Den sheet too), and whether a style's line
should also be spoken by the cat's voice in photo mode.

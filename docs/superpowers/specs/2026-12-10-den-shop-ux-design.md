# The Den shop on a phone, one thing at a time (design)

Status: DESIGN ONLY, 2026-12-10. Nothing in `src/`, `test/` or `features/` changes; no save change; no new key. Lane L6 (phone and UX). Players: a girl of 11 and a boy of 9.

The playtesters' asks (`test/fixtures/ops/lanes.md`, L6): **one thing on the screen at a time, bigger tap targets, messages at most a quarter of the screen.** The den shop is where this will matter most, because two designs already decided to put *more* in it: rooms' pieces "under a heading for each room" (`2026-12-07-bigger-den-design.md`, section 4: "No new shop screen") and four style packs (`2026-12-09-den-style-packs-design.md`, section 5: a style strip, paper and floor cards, a "Dress the den" button). Nobody has drawn how that fits on a 390 px phone. This page does.

Everything here is paws and furniture the game already has. The earlier shop design (`2026-11-22-den-shop-ux-design.md`) found the den, made buying and placing one flow and made spots a picture; this one only reworks the *look and order of the shop sheet itself*.

Pictures are in `docs/superpowers/specs/img/` (named below). The "today" ones are the real shop code (`renderDenShopHtml`, `src/ui/denshop.js:134`) and the real `src/style.css` rules, drawn on the headless browser at 390 x 844 and 1280 x 800. The option pictures are flat mock-ups built from the same classes plus a few proposed ones: they show layout and sizes, not final art (the emoji stand in for the game's icons, `src/ui/denplan.js:46`).

## 1. What the screen is today

![the shop on a phone, today](img/den-shop-today-390.png) ![after buying, today](img/den-shop-today-390-after-buy.png) ![my things, today](img/den-shop-today-390-things.png)

(`den-shop-today-390.png`, `-after-buy.png`, `-things.png`; the wide one is `den-shop-today-1280.png`.)

What a child meets on a 390 x 844 phone (read from the code and measured on the pictures):

| Fact | Where | What it means for a child |
|---|---|---|
| The sheet is `max-height: 52dvh` (439 px of 844) and holds title, paws, Done, **four tabs** (Shop, My things, Cart, Wishes; the last two only when they apply), a note, the box after a buy, and the list. | `src/style.css:2256-2264`; tabs `src/ui/denshop.js:172-174` | Heading and tabs take about 40 % of the sheet. **Six of the twelve pieces show**, in two columns; after a buy, a row and a half. |
| "My things" **wraps to two lines** in its tab on 390 px. | `.ds-tab` flex 1 of four, `style.css:2288` | The tab strip is already full; a fifth section (the packs doc wants a style strip) has nowhere to go. |
| A Shop card is **a name and a price. No picture.** Only the Cart's cards have an emoji. | `itemCard`, `denshop.js:66-84`; `dencart.js:15` | A child who cannot read "Crinkle Tunnel" at once has nothing to look at. (The packs design says cards show "its picture before buying, as `itemCard` does" (section 7): today they do not. That sentence is wrong and this design makes it true.) |
| The spots plan is five columns; each cell is about **60 x 56 px**, its label **0.7 rem = 11 px**. | `.dp-plan`, `.dp-label`, `style.css:2295`, `:2303` | Tap size is fine (44 px or more), the words are not: "Right of the middle" at 11 px is hard for a 9-year-old. |
| After a buy, a gold box ("X is yours!" + "Place it now" + "Later") **pushes the list down**; "Place it now" then jumps to *another tab* (My things). | `denshop.js:140-146` and `denshopview.js` (`stage`) | Buying and placing are two screens glued together. The box is about 110 px (13 % of the screen): inside the quarter rule, but it is one more thing on a crowded sheet. |
| Messages: a one-line note, the box above, a hand bar when a piece is in hand. | `denshop.js:137-160` | Each is fine alone; they stack on a 439 px sheet. Nothing today stops two stacking to over a quarter. |
| Wide screen: a 380 px panel down the right, 12 cards visible. | `style.css:2265-2268`, `den-shop-today-1280.png` | **Fine. This design keeps it**; the same screens simply fill the same 380 px column. |

Tap targets today are already 44 px or more (tabs, Buy, Done, chips 48 px, spots 56 px). **The problems are crowding, no pictures, small words in the plan, and tabs that cannot take more.**

## 2. Three options for the phone

Rules every option keeps (the brief's and the owner's): tap targets **at least 44 px** (the mock-ups use 48 to 56); a message **never over a quarter of the screen height** (211 px of 844; every message below is one bar of 44 to 60 px); **one decision per screen**; text a child of 9 reads (15 px or more, short words, no code names); anything from a save goes through `escapeHtml` (`src/escapehtml.js`); **no new save key** (see section 6).

### Option A: the same shop, tidied

![option A](img/den-shop-option-a-tidy.png)

Keep the four tabs. One column of wide rows with a picture, a name and a 52 px Buy button; a heading per room (the bigger-den decision); the buy box becomes one slim bar; the spots get bigger words.

- **Good:** the smallest change. Almost no new code; every test that names a tab keeps working.
- **Not good:** it is still a tab strip. With the Cart and Wishes tabs there are four; the packs add a style strip; three rooms add three headings, so the Shop tab becomes one very long list (12 own + 16 cart pieces filtered out + 6 + 6 + 6 + 6 room pieces, plus up to 40 pack pieces and 8 paper and floor rows). The phone shows about four rows at a time. A child who wants "the Cabin things" must scroll past everything else.

### Option B: "shelves": five big pictures, then one job at a time

![option B](img/den-shop-option-b-shelves.png)

(`den-shop-option-b-rooms-and-styles.png` shows how rooms and styles sit inside it, section 3.)

The shop opens on **five big pictures** and nothing else: Furniture, Styles, The Cart, Cat wishes, and a gold "Arrange my den" (which says "1 thing is not placed" when she has a piece loose, and is plain when she has not). She taps one; the sheet shows only that job, with a **Back** arrow. After a buy, the sheet shows only **"Where should it go?"** with big spots and a small "Later, I'll choose"; the piece glows in the room behind.

- **Good:** one decision per screen, always. The tab strip goes, so rooms and packs have somewhere to live without crowding anything. Every list is the same shape (picture, name, Buy), so a child learns it once. Buying and placing stop being tabs and become two steps in a row.
- **Not good:** one more tap to reach a list (the hub), and the TV and pad L1/R1 "tabs" shortcut has to be replaced by Back (section 5).

### Option C: one piece at a time

![option C](img/den-shop-option-c-one-piece.png)

One big picture of one piece with left and right arrows, a Buy button, a "Get it?" question, then "Where?".

- **Good:** the most "one thing at a time" there can be; huge targets; nothing to misread.
- **Not good:** there will be about 40 pieces in the den shop (12 own, 18 room, up to 40 pack, more later). Flipping through one at a time is slow and a child cannot compare prices: "what can I afford?" is the question a paw-saving child asks most, and a list answers it at a glance. It also needs the most new code (a new carousel on pad and TV as well).

| | A tidied | B shelves | C one piece |
|---|---|---|---|
| One decision per screen | partly (tabs, list and bar together) | **yes** | yes |
| Room for rooms and packs | a long single list | **a place for each** | a chip strip that scrolls off screen |
| Compare prices at a glance | yes | **yes** | no |
| Extra taps to buy one thing | 0 | 1 (the hub) | 2 to 10 (arrows) |
| New code | least | moderate | most |
| Pad and TV | unchanged | one changed shortcut | new |

## 3. The recommendation: B, "shelves"

**For the owner, in plain words.** Open the shop on five big pictures, one job each. Tap *Furniture* and you get one simple list, with a heading for each room of the den. Tap *Styles* and you get four big cards (Cabin, Seaside Cottage, Star Nook, Tea Garden) that say how many of the twelve you have; tap one and you get its things, one yellow button that dresses the whole den in it, and the wallpaper and floor. After you buy something the screen asks only one question, "Where should it go?", and puts the piece in the room right behind it so you can see it land. Nothing else is on the screen at that moment.

Why this one:

1. **It is the only option where the packs and the rooms fit.** Rooms (3) and styles (4) are 7 new places things can live. A, with its tab strip, cannot take them; B gives each its own screen at no cost to the others.
2. **A child sees the picture first.** Every piece gets its picture (today none do), every screen has one job, and the child knows what to tap next without reading a line.
3. **Buying and placing become one calm path** (buy, "where?", done), the one the first den-shop design wanted and the tabs never gave.
4. **The one extra tap is the hub.** It also shows what she can do *now*: the gold "Arrange my den" says when a piece is loose; "The Cart" says "4 new things". It replaces the home screen's need to nag.
5. **The wide screen keeps its 380 px column** and the same screens: nothing is lost for desktop and TV.

### How rooms and packs sit in it

![rooms and styles inside option B](img/den-shop-option-b-rooms-and-styles.png)

- **Rooms are bought at their own doors** (bigger-den design, decision "no new shop screen"). Nothing here sells a room. *Furniture* shows a heading per room: **Downstairs** first, then each room she owns with its pieces (**The Playroom**, 1 of 6 yours, ...). A room she has not bought is **one grey line**: "Opens at its door upstairs. 1,600 paws. Its things show up here." It shows no pieces, so no child can buy a thing with nowhere to go.
- **Styles** (when the style packs are on, `?denpacks=1`): *Styles* lists four cards with a thin bar ("6 of 12 yours"). One style opens to its pieces by price, then "Paper and floor" as two more rows, with "Dress the den in Cabin" on top (the packs design's one set action, enabled at four pieces owned; no bundle price, no discount, nothing changes). The packs' "everything else" strip is not needed: *Furniture* is that list.
- **Cart pieces** stay out of *Furniture* (as today, `denshop.js:164`); they are in *The Cart*, which is unchanged inside.
- **Wishes** is unchanged inside, one screen, entered from its picture.

### What a buy looks like, step by step

1. *Furniture* list. She taps "Buy 25". The existing "Get it for 25?" card (`src/ui/confirmcard.js`) asks Yes / Not now (unchanged, one decision).
2. Yes: the sheet changes to "Donut Bed is yours! Where should it go?" with the room's spots as a 3-column grid of 64 px buttons (labels 15 px). Empty spots are dashed gold, taken spots show their picture. One tap places it; the room behind updates (`applyDenSpot`, as today). The sheet drops to about 60 % so the room shows.
3. If she taps "Later, I'll choose" the piece stays loose, and the hub's gold tile says "1 thing is not placed". A piece bought for another room (a Playroom piece bought while she is downstairs) shows that room's spots and says so in one line ("This one goes upstairs.").

*Arrange my den* is today's plan view, with 15 px labels, picking up a piece and putting it away as now; unchanged in what it does.

## 4. Build order: five small jobs

Every job is code under `src/ui/` (and CSS) only, no save change, and none changes what a purchase or placement *does*: `buyDenItem`, `placeDenItem` and the sanitizer are not touched. A new file keeps `denshopview.js` (376 lines) and `denshop.js` (208) under their size baselines, and new CSS goes in a **new file** because `src/style.css` is at its size baseline (`scripts/filesize-baseline.json:17`, 3,075 lines). New modules are imported only from `denshopview.js` (a lazy chunk, `src/ui/denshoplazy.js`: a test reads source to keep it so), so **start-up size grows by 0 kB**.

| # | Job | Files | Tests that move or are added | Picture check |
|---|---|---|---|---|
| 1 | **Look first, no new screens.** A picture on every Shop card (`iconFor`), one-column rows, 15 px minimum words, 15 px spot labels, 52 px Buy, and the one-bar rule: any note or box is one bar, with `max-height: 25dvh` as a floor. `denshop.js` switches its private `escapeHtml` copy to `src/escapehtml.js`. | `src/ui/denshop.js`, new `src/ui/denshop.css`, a style import from `denshopview.js` | `test/denshop.test.js` (card HTML), `test/denshopview.test.js`; `test/htmlsink.scan.test.js` (new interpolations must pass without a new allow entry: all names go through `escapeHtml`); a source pin that no den-shop rule has a `min-height` under 44 px and a note stays under a quarter of the screen | 390 x 844 and 360 x 640 of Shop, My things, after a buy; the 1280 x 800 panel unchanged in shape |
| 2 | **The five pictures, and Back.** A `screen` in the view (hub, furniture, styles, cart, wishes, arrange) replaces `tab`; new `renderDenHubHtml`; Back (and Esc, and the pad's B) goes one screen back; Done closes from anywhere. The screen she was on is kept on the device only, exactly as the tab is today (`TAB_KEY`, `denshopview.js:68`), and it **opens on the hub** each time. | new `src/ui/denhub.js`; `src/ui/denshop.js` (`tab` becomes `screen`); `src/ui/denshopview.js` (`setTab` becomes `setScreen`); `src/ui/denwords.js` (hub words, in both word sets, plus the pad line) | `test/denshop.test.js` (tabs become screens), `test/denshopview.test.js`, `test/denpaneltv.test.js` and `test/gamepadnav.test.js` (pad and TV: L1/R1 tabs retire, the d-pad goes over the tiles, B is Back), `test/denwishes.ui.test.js` (the Wishes screen), `test/denwords.test.js`, `test/backstack.test.js` | hub on 390 x 844, 360 x 640, 1280 x 800 and a TV card; Back from each screen |
| 3 | **A heading per room, and the room rule.** `shopFor` stops depending on where she stands: *Furniture* lists Downstairs, then every room she owns, then a one-line row for each room she has not; a piece's spots come from its own room. | `src/ui/denroomshop.js` (`shopFor`; its comment says the room's pieces show only in that room today), `src/ui/denshop.js` (a `groups` helper); needs the bigger-den rooms 2 and 3 in the catalogue first | `test/upstairs.test.js` and `test/denshop.test.js` (what the den shop offers from the den); `test/den.test.js` unchanged | Furniture with room 1 owned, none owned, all three owned |
| 4 | **Buy, then "Where?".** The `stage: 'yours'` box becomes the "Where should it go?" screen: the room's spots as a 3-column grid (the plan view's existing `dp-grid` form), Later; the sheet drops to 60 %. *Arrange my den* keeps the plan view and the hand bar. | `src/ui/denshop.js` (`planHtml`, `spotButton`), `src/ui/denshopview.js` (`stage`, `askBuy`, `place`), `src/ui/denwishact.js` and `src/ui/dencartact.js` (the cart's and a wish's buy lead to the same screen; they call `askDen`) | `test/denshopview.test.js` (buy, then place, then Later), `test/denplan.test.js`, `test/dencart` cases inside `test/cart.test.js`, `test/denwishes.ui.test.js` | the buy path in four pictures: list, Get it?, Where?, the room after |
| 5 | **Styles.** The *Styles* and one-style screens, "Dress the den in ..." and the paper and floor rows. Waits for the style packs (slice 1 of the packs design, which the owner has not yet approved: it changes the saved den). | new `src/ui/denstyles.js`; `src/ui/denhub.js` shows the tile only when `?denpacks` is on | new cases in `test/denshop.test.js`; the packs' own tests | the four style cards and one style on 390 x 844 and 1280 x 800 |

Jobs 1 and 2 stand alone and are worth shipping with nothing else built. Job 3 waits for rooms 2 and 3. Job 5 waits for the packs. If the owner stops after job 2 the shop is already one thing at a time.

Gates every job runs (`CLAUDE.md`): typecheck, typecheck:nia, anycheck, filesize, cycles, fnlength, lint, `test:quick` and the full run, build and headroom. The flat-trace fixtures are not touched (no walk code changes).

## 5. Pad and TV

The panel stays a plain list of buttons, so the geometric d-pad navigation and TV mode (`src/tv/`) work on every screen. What changes: today **L1 / R1 switch tabs** (`padKeys`, `src/ui/denwords.js:34`); with no tabs they have nothing to switch, so the line becomes "D-pad moves, A picks, B goes back, Start is done". The hub's five tiles are a 2 by 2 grid plus a wide one: the d-pad reaches each in one move. Job 2 carries this and its pad test.

## 6. The save, and what is not decided

**No save change and no new key.** What she sees is computed from `den.owned` and `den.placed`: "1 thing is not placed" is `owned` minus `placed`; "6 of 12 yours" counts `owned`; a room's heading is "is its id in `owned`". The screen she last used stays where the tab is kept today, `localStorage` under `whisker-walk-den-tab` on the device (not in the save, never synced, `denshopview.js:68-70`); job 2 may keep that key or stop remembering it. Style packs and rooms need their *own* save work (their own designs, not this one).

Not decided, and the three questions for the owner (each has a default the build will use unless told otherwise):

1. **Should the shop always open on the five pictures, even for a child who only wants to buy?** Default: yes. The alternative is opening on *Furniture* and leaving the hub one tap away (faster for the 9-year-old who knows what he wants; the others lose the "what can I do?" view).
2. **Do Cat wishes and The Cart stay as pictures in the den shop?** Default: yes, unchanged inside. The other way is to leave them out of the shop: wishes live on the cats' thought bubbles already, and the cart is on the home screen once a week (paw-sink design). That makes the hub three pictures, but it moves two things the owner chose to put here.
3. **After a buy, should "Where should it go?" always come next, with "Later" small?** Default: yes. Today the child chooses "Place it now" or "Later" with equal buttons; this makes placing the normal path and putting it off the exception.

Smaller, not for the owner: the exact words ("Arrange my den", "Where should it go?") are placeholders for the word table (`denwords.js`, both word sets); the emoji are stand-ins for the game's icons; the room behind the sheet in the pictures is a drawn stand-in, not the game. The "piece glows in the room" in picture B3 is a mock-up: a real glow is a small extra in job 4 and can be dropped without changing anything else. Tested widths so far: 390 and 1280; 360 x 640 is part of job 1's picture check.

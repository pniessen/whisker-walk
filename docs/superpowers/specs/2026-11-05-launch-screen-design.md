# Launch screen, Direction A: "Cat, place, go" (2026-11-05)

Source: the designer review of the home base at main 2de4117 (scratchpad
`launch-review/review.md`, `mockup-A.html`) and the owner's answers the same day.

## Status (checked 2026-12-18)

Read from the source and the tests only; no browser was run, so nothing here is "checked" by eye.
"Checked" below means the line was read in the code (and a test that pins it, where named);
"not checked" means it was inferred from a grep or a comment and not read through.

| Requirement | Status | Proof | Checked |
|---|---|---|---|
| Home answers who / where / go; the rest behind Dress up, Change place, Menu | built | `src/ui/dressingroom.js:456-476` (Wearing + Dress up, Today's place card), `src/ui/homerender.js:142` (Menu door) | checked |
| One screen with no scrolling at 1280x800 and 390x844 | unknown | layout is CSS (`src/ui/homefit.css`); no browser run | not checked |
| Top bar: title as plain text, not a button | changed | now an `<h1>` with the logo picture plus the edition text, `src/ui/homerender.js:140` | checked |
| Top bar: points pill | built | `src/ui/homerender.js:141` (aria-label now "N paw points", not "whisker points") | checked |
| Top bar: rank pill | dropped | owner, 2026-12-08: `test/homebase.launch.test.js:139-146` asserts no `hb-rank` | checked |
| Top bar: visit pill (`Visit 12`, milestone, pop) | dropped from the bar | `visitBadgeHtml` (`src/ui/homebase.js:28`) has no caller; test asserts no `dr-visit` (`homebase.launch.test.js:139-146`); the pop code (`src/ui/homemoments.js:218`) now finds nothing | checked |
| Top bar: `☰ Menu` on the right | built | `src/ui/homerender.js:142` | checked |
| Cat stage unchanged; "drag to spin" | built (words not re-read) | `src/ui/dressingroom.js:506-513` hero block | not checked (drag text) |
| Portrait strip: owned, her own cats, `＋ Make`, `🔒 N more` tile (tap again to close) | partly | `src/ui/dressingroom.js:345,376-384`; the closing word is "Fewer", not "less" | checked |
| Wearing: worn items or "Nothing on yet", 👗 Dress up button | built | `src/ui/dressingroom.js:455-459` | checked |
| Wardrobe: slot grid, picker under the slot, Done; empty slot reads `＋` | partly | Done at `dressingroom.js:446` ("Done ✓"); empty slot reads `＋ add` (`:358`), not "＋ and the slot name" | checked |
| Old "WEARING · 2 OF 7 SLOTS" label and abilities chip gone; count on Skills tile | built | `src/ui/homemenu.js:51` ("N of M earned") | checked |
| Today's walk card: effective place, line under name, `Change place ›` chip, whole card one button | built (label changed to "Today's place") | `src/ui/dressingroom.js:468-476`; `StormClan land` line from `:252` | checked |
| Card steps aside in the wardrobe; dock says `Walking in The Woods` | not built | no string "Walking in" anywhere in `src/` | checked |
| Start: biggest button, the only pink; Enter starts the walk | built (pink not checked by eye) | `src/ui/homebase.js:118-132` (`enterStarts`), `src/ui/homenav.js:152`; test `homebase.launch.test.js:655` | partly checked |
| Play together as one round/outlined secondary button on home, `👫 2 together` in a room | changed | now a Menu tile only (`src/ui/homenav.js:151` comment; `src/ui/homemenu.js:53-55`, "N together now"); the room's Start reads "Explore together" (`src/ui/colonypanel.js:213`) | checked |
| Dusk toggle beside Start | changed | moved to Settings (`src/ui/homesettingsview.js:26`); home shows only a moon badge on the place card (`src/ui/homerender.js:72`); test `homebase.launch.test.js:303` | checked |
| Change place: title "Where to?" | changed | title is "Change place" (`src/ui/homerender.js:99`); the 3-D walk-around map came later (`src/ui/homenav.js:25`, `src/worldwalk/`) | checked |
| Change place: clan line / `Choose your clan ›` | moved | now in Settings (`src/ui/homesettingsview.js:34-38`, `src/ui/clanpicker.js:156-159`); test `homebase.launch.test.js:303` says none on the sheet | checked |
| Change place: territory map, More places, My den card | changed | one map sheet (`src/ui/homemenu.js:108-113`); My den is a Menu tile (`src/ui/homemenu.js:61-70`) | checked |
| A walk ending at a border post opens home on Change place | built | `src/ui/homebase.js:170-194` (`show({ sheet })`) | checked |
| Menu: stats line (streak 2+, best, golden mice, race best, Mochi, rank next step) | built | `src/ui/homemenu.js:26-47` ("Best ever", not "best walk") | checked |
| Menu: six kid tiles | changed | seven ids: together, mycats, colony, journal, album, skills, sync, plus My den (`src/ui/dressingroom.js:42`); Friends is gone, My cats and Cloud save are added | checked |
| Menu: "For grown-ups" with Settings, Save, Secret code | partly | a For grown-ups door and a Sound & controls row (`src/ui/homemenu.js:84-85`); Gift code lives inside Advanced settings (`src/ui/homenav.js:160`) | partly checked |
| Every sheet has Back; Menu sheets go back to Menu; content sheets keep Start; doors have no dock | built | `src/ui/homerender.js:81-99`; `src/ui/homenav.js:154-166`; tests `homebase.launch.test.js:214-250` | checked |
| Clan moment: conditions, seen flag, order, Not yet, no cards on home | built (the seen flag is now a walk count) | `src/ui/clanpicker.js:104-123`, `src/ui/homemoments.js:27-33,60-97`, `src/ui/homebase.js:194`; "Not yet" returns after one more walk, not never | checked |
| Settings: edition select; clan select (Clan Edition) | changed | Legacy retired 2026-11-28 (`docs/GLOSSARY.md:84`); clan is a line that opens the cards, never a select (`src/ui/clanpicker.js:100-102`); no edition select found | partly checked |
| Settings: Advanced group (fps readout, graphics quality) | built | `src/ui/settingsadvanced.js:26-31` (fps row not read) | partly checked |
| Pill buttons for Play together / Friends / Sync; pink only for Start; plain words | not checked | style work, CSS only | not checked |
| Legacy layout variant | dropped | Legacy retired (`docs/GLOSSARY.md:84`) | checked |
| First run: visit 1 celebration, then welcome; no stacked overlays | partly | `enterStarts` guard list (`src/ui/homebase.js:121-123`) and the greeting wait (`homebase.js:194`) are in; the order was not run | not checked |
| Data: nothing new in the save | built | the pick is still `clanPick.mine` (`src/ui/homerender.js:197`) | checked |

**Recommendation:** treat the spec as built with the changes above, and either fix the three small gaps (the missing `Walking in …` dock line, the empty-slot `＋` wording, "Where to?") or note them as dropped; the visit pill is dead code (`visitBadgeHtml` has no caller) and can be removed by a code lane.

## Goal

The home screen answers three questions only: *who am I walking as, where,
go.* Everything else sits one tap behind three named doors: **Dress up**,
**Change place** and **☰ Menu**. One screen with no scrolling at 1280×800 and
390×844. Nothing leaves the game; things only move.

## Home

Desktop: the cat stage on the left with the portrait strip under it; on the
right, Wearing, Today's walk, Start and Play together. Phone: one column,
cat on top, two big tiles (Dress up, the place), and a pinned dock with a
round Play together button and Start.

- **Top bar** (HUD style: translucent dark pills, 999px radius, the light paw):
  - the title as plain text, `🐾 Whisker Walk 2 · Clan Edition` (desktop; on a
    phone it is kept for screen readers only). **It is not a button.**
  - `🐾 1240` points pill (aria-label "1240 whisker points");
  - `🏆 Rooftop Royalty` rank pill (desktop; on a phone the rank title sits under
    the cat's name instead);
  - the visit pill `🐾 Visit 12` (`🎉 Visit 30` on a milestone): quiet HUD
    style, small, never pink. It still pops once when a milestone celebration
    opens (no animation under reduced motion).
  - `☰ Menu` on the right.
- **Cat stage**: unchanged (the live cat, name, blurb, buy / Change my cat).
  "↔ drag to spin" stays.
- **Portrait strip**: owned cats, her own cats, `＋ Make`, then a `🔒 N more`
  tile that shows the locked cats in the strip (tap again: `less`). Locked
  cats keep their preview and Unlock behaviour.
- **Wearing**: the worn items (picture + name), or "Nothing on yet", and a
  **👗 Dress up** button. Dress up opens the wardrobe: the slot grid with the
  picker under the open slot and a **Done** button. In the wardrobe an empty
  slot reads `＋` and the slot name, not "nothing yet". The old
  "WEARING · 2 OF 7 SLOTS · 2 OF 28 OWNED" label and the abilities chip are gone
  (the count moves to the Skills tile).
- **Today's walk**: one picture card for the place the player will walk (the
  effective place, so Legacy never names a Clan-only place), with a line under
  the name (Clan Edition: `StormClan land` on a clan territory) and a
  `Change place ›` chip. The whole card is one button that opens the Change
  place sheet. While the wardrobe is open the card steps aside and the dock
  says `Walking in The Woods` instead, so Start always says where it goes.
- **Start the walk 🐾**: the biggest button and **the only pink element** on
  home. Enter starts the walk while nothing else has focus and no sheet,
  card or builder is up.
- **Play together**: one secondary button (round, 👫, on a phone; an outlined
  pill on desktop). In a room it reads `👫 2 together`. It appears once.
- The dusk toggle (glow collar only) sits in the dock beside Start.

## Change place sheet

Title "Where to?". Clan Edition: the clan as one line (`You're StormClan`,
`You're both StormClan!`, or the ally), or, when the Woods is open and she has
no clan, a `Choose your clan ›` button that reopens the clan moment. Then the
territory map (unchanged), "More places" (Park, Seaside, Docks) and a **My den**
card. Legacy: the place cards and My den. Tapping a place the player can walk picks
it and goes back home, where the card shows it; a place that opens or is
bought the same way picks it too. A locked or unaffordable place stays put.
My den starts the den walk, as "Visit your den" did (not offered in a room).
A walk that ended at a border post opens home on this sheet.

## Menu sheet

- Stats line: streak (2+ days), best walk, golden mice, today's race best,
  Mochi, and the rank's next step in plain words (`1200 🐾 more to Shadow Prowler`,
  or `Top rank!`).
- Six big kid tiles: Play together (when multiplayer is on), Colony, Journal,
  Album, Skills (`0 of 12 earned`), Friends.
- "For grown-ups": Settings, Save (cloud sync, when set up), Secret code.

Every sheet has a ← Back button. A sheet opened from the Menu goes back to the
Menu; Menu and Change place go back home. Content sheets keep Start pinned at
the bottom (the host-a-room flow starts from Play together); Menu and Change
place are doors, so they have no dock.

## The clan moment (Clan Edition)

A one-time story card, "The clans have noticed you!" / "Which clan will you
join?", with the five clan cards (emblems, partner tags) and a `Not yet`
button. It shows when all hold:

- Clan Edition, and no own pick (`state.clanPick.mine` is null);
- the Woods is open: two walks in Twolegplace, or the Woods owned
  (`CATALOG.areas.woods.requires`);
- this device has not shown it before (localStorage
  `whisker-walk-clan-moment-seen`);
- home is showing, and no celebration, Rosa notice, "While you were out" card
  or cat builder is up.

It is tried after the boot greeting (never under the splash or with the
visit celebration), each time home is shown after a walk (the walk that opens
the Woods brings it up straight away), and when one of the other cards
closes. Picking a clan saves the id exactly as before (`setClanPick`, then the
partner sync), and closes it. Afterwards the clan changes only in Settings.
The five cards no longer sit on home.

## Settings

- The edition select (the only edition switch).
- The clan select (Clan Edition).
- A small "Advanced" group at the end: the fps readout and graphics quality.

## Other fixes

- Play together and Friends (and Sync, Colony pairing) use the game's pill
  buttons, not the old blue system-font squares.
- Pink only for Start: the selected portrait and place use cream/gold rings;
  Unlock buttons (slot picker, hero) are outlined.
- Plain words on home: no count labels.

## Legacy

The same layout without the clan line, the map, the clan moment or the clan
select; the place card shows the effective place.

## First run

Visit 1 celebration over the quiet home; then the welcome line. The clan
moment can't show on a first run (the Woods opens after two walks). No stacked
overlays.

## Data

Nothing new in the save. The pick is still `clanPick.mine` (an id). The
moment's seen flag is per device in localStorage: on a new device a kid with no
pick sees it once more, which is harmless.

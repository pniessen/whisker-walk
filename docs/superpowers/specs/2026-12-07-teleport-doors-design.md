# Teleport doors: design (owner decided 2026-12-06)

Status: design only, 2026-12-07. No game code. Owner's idea (2026-11-21): "teleport doors" that move the cat from place A
to place B. His answers then: doors are **found, not bought**, and live in **natural things** (a hollow tree, a badger sett,
a rock cleft, a hollow log, a gap under roots).

## 1. What already exists (read this first)

Half of the idea is already built and live, under another name:

- **Teleport gates** (`docs/superpowers/specs/2026-11-23-teleport-gates-design.md`, `src/teleport.js`, `src/teleui.js`,
  `src/world/telegate.js`; on for everyone since 2026-11-26). Six pairs, each from a place she knows to a *special* place:
  Park to the Moon and the Greenhouse, Seaside to the Reef, Docks to the Crystal Cave, Farm to Snowville, Greenhouse to the
  Jungle Lodge. A gate wakes after two walks in its host place; she walks up, presses **Go through**, a 1.2 s swirl, and
  she arrives at the twin. The online room comes along; couch play works (every place is `COOP_READY`). Words are lazy
  (`teleui.js`), so start-up carries almost nothing. The table caps at `TELE_PAIR_CAP` 8 pairs.
- **Edge gateways** (`src/gateways.js`, `src/gatecross.js`): she walks off a place's edge into its neighbour, mid-walk,
  with the room kept together ("Off to the Park!").
- **The walkable world map** (PR #248 merged, #263 open; `src/worldwalk/`): Change place is a small 3D map. Tap any place
  and the cat walks there along the roads in 2.6 s at most; a LIST button goes straight in. A locked place sits behind a
  gate on its road, and the gate swings open when the place unlocks. The Moon's road is a beam and the Reef's a pier.

So "get from A to B" is already solved three ways: next door (edge gateways), to a special place (teleport gates), and
anywhere between walks (the map, 3 s or less). A fourth fast-travel button would be a duplicate and a menu shortcut.

**What is left of the owner's idea:** doors between two *ordinary* places she already has, far apart on the map, that she
**finds in the world** and goes through **in the middle of a walk**. That is the gap this design fills, and nothing else.

## 2. Three approaches

**A. "The gates are the doors."** Build nothing. Record that the teleport gates are the owner's doors and add a new gate
only when a new special place wants one. Cost: none. Loses: no secret A-to-B between places she knows; the idea stays half met.

**B. Secret tunnels (my pick).** Four pairs of hidden natural doors, each joining two places that are far apart by road:
a gap under roots, a hollow log, a badger sett, a rock cleft. They reuse the teleport gates' machinery (row table, walk-on,
room protocol, lazy chunk) but look and feel different: no glowing disc, a dark cat-sized hole; she crawls in and pops out
far away. Found by noticing, not by buying; shown on the map only once found.

**C. The Hollow Oak hub.** One great old tree (in the Woods) with a door inside for every tunnel end she has found; step in,
pick an exit. Loses: it is a menu with bark on it, it repeats the map's LIST, and it is one more place to build and budget.

Why B: it is the only one that is a *find* (a reward for looking around), it keeps the world map as the one way to pick a
place between walks, and it fits the owner's "natural things" rule. Warrior Cats readers know secret tunnels between
territories from the books, so the older child gets a real "I know this!" moment; the word itself is not a series word, so
the everyday set uses it too.

## 3. Secret tunnels (approach B) in detail

### 3.1 What a tunnel end looks like

A natural thing already at home in its place, with a dark cat-sized hole at its foot: tangled roots, a fallen hollow log,
a sett mound with two holes, a narrow cleft between boulders. No glow, no sign, no swirl disc. Asleep, the hole is plugged
(packed leaves, a fallen stone). Awake, it is open and a few drifting motes come out of it, tinted by the far place (salt
spray white from the sea, apple-blossom pink from the Farm, heather purple from the Moor): a world-led hint of where it goes.
Each end: at most 3 meshes, 400 triangles, no transparent draw beyond the motes (the "hollow" look is 3 meshes and 410
triangles today). A builder adds the looks `roots`, `log`, `sett` beside the existing `hollow` and `cleft`.

### 3.2 Which places pair up (start set, spots picked from pictures)

| Pair | End 1 | End 2 | Why |
|---|---|---|---|
| River and Seaside | hollow log on the river bank | cleft in the dune rocks (not the Reef's cleft at the pier) | far west to far south-east; water to water |
| Pines and Farm | gap under a big pine's roots | hollow under the old apple tree | north-west to north-east; trees to trees |
| Moor and Lighthouse | badger sett in the heather | cleft on the headland | the top of the map to the far east |
| Gorge and Park | cleft in the gorge wall | hollow at the foot of a park oak | rock to town green |

Rules: never between neighbours (an edge gateway is already there); never to a teleport-gate place (the gate is its way in);
both ends in a place every edition has; at most one tunnel end per place; a cap of 6 pairs, in its own small table
(`TUNNEL_ENDS`) so the gates' cap of 8 is untouched.

### 3.3 How a child finds one (world-led, no toasts)

1. **Asleep until both places are hers.** A tunnel never skips the unlock order: while either place is still behind a
   gate on the map, both ends stay plugged. So a tunnel is a late reward, never a way round a lock.
2. **The cue.** The first time she comes within about 10 m of an awake end on a walk, a small animal that already lives
   there (a rabbit on the Moor, a frog on the river bank, a mouse in the Park) pops out of the hole, looks at her and
   ducks back in. No text, no arrow, no sound she has not heard before. If she ignores it, it happens again next walk.
3. **The find.** Within reach, the existing gate prompt shows one pill, **Crawl in** (touch, at least 44 px; E; the pad's
   X). The first time, the card says "Crawl in? You don't know where it goes!" with **Crawl in** and **Not now**. A grown
   cat should never be moved by accident, so the card stays.
4. **The trip.** A dark circle closes on her, 1 s of soft paw patter with root shapes going by, and the circle opens on
   her climbing out of the twin end. Reduced motion: a 0.4 s fade. This is the teleport gates' overlay with a different body.
5. **Known from now on.** One trip finds both ends. Paws: 12 once, the first time ever (the existing `secret` award), and
   one new line on a journal page "Secret tunnels: 1 of 4". After that, the card names the far place ("Crawl through to
   the Seaside?").

### 3.4 What a trip is, under the hood

A tunnel trip is a walk-on, exactly as a gate trip: the walk is banked quietly, the far place loads (warmed from 12 m
away, `GATE_PREFETCH_REACH`), and a new walk starts at the twin's `arrive` spot. A failed load puts her back where she was
with one line (the existing `walkOn` failure path). Strays, critters and ghosts never use tunnels. No tunnel in the guided
first walk, the den, the tour, photo mode, a fight or while carrying (the existing gateway rules).

### 3.5 Co-walk

- **Online room:** the host crawls in and the whole room comes, through the same ask/have/walk-on exchange the gates use.
  A guest near the hole sees "This way to {place}" (the existing guest line). A guest on an older build answers no and the
  host stays, with the existing line. Being carried through counts as finding it for the guest's own save, if both places
  are hers; if not, she walks the far place once as a guest (the existing override) and finds nothing.
- **Two cats on one screen:** both cats go together; either player can press. Every place is couch-ready, so nothing is closed.

### 3.6 Board and phone

- Phone: the only words on screen during the whole find are the pill and the card. The arrival has no toast; she is
  standing in another place, and that is the message. The journal line is read when she opens the journal.
- Board: the pill and the card are the gates' own (one finger, one press); no hold, no drag. The builder checks them on
  Board's touch rules (a finger reaches the game once). A Board piece on the map changes nothing here.
- Pad and TV: the gates' pad tags and `padText()` sizes, unchanged.

### 3.7 The map

The world map stays the one way to pick a place between walks. Tunnels only *show up* on it, once found: a small burrow
mark at each end and a dotted line underground between them. Unfound tunnels draw nothing, so the map gives no secret away.
When she taps a far place and a found tunnel is the shorter way, the map cat dives into the burrow and pops out at the
other end (the SMB3 pipe idea). It is the same tap and the same 2.6 s cap: the map gets a little secret, not a new button.

### 3.8 Words (both sets, lazy, in `teleui.js`)

| id | Everyday | Clan |
|---|---|---|
| tunnel.pill | Crawl in | Crawl in |
| tunnel.first | Crawl in? You don't know where it goes! | A secret tunnel! Crawl in? You don't know where it goes. |
| tunnel.go | Crawl through to {place}? | Crawl through to {place}? |
| tunnel.page | Secret tunnels: {n} of {total} | Secret tunnels: {n} of {total} |
| tunnel.guest | This way to {place}. | This way to {place}. |

`{place}` is `placeName()`, so the Clan set says the territory name and the everyday set the crew's. No series words in the
everyday set (the existing structural test covers it); sentences short enough for a young reader to read in one go.

## 4. Save and size

- **Remembering a find, no new field (my pick):** one journal id per pair (`tnriverseaside`, `tnpinesfarm`, `tnmoorlight`,
  `tngorgepark`), appended to `JOURNAL_TYPES` exactly as every place's find pages were; the count is the walks she used it
  on. Found means the count is 1 or more. `SAVE_VERSION` stays 4; the sanitizer's shape does not change. An older build
  that syncs the save drops ids it does not know, as it already does for every newer place page, so a find could be lost
  that way (rare: every device updates itself).
- **If you would rather a field of its own:** `doors: string[]`, known pair ids only, no repeats, at most 16, default `[]`;
  no database change expected (the builder checks how the cloud copy is stored), but it is a save-shape change and needs your yes.
- **Start-up:** about 0.1 kB (the four journal ids). The rows, looks, cue, overlay body and words go in the teleport chunk
  (lazy, under its 30 kB ceiling); the map's burrow marks and tunnel edges in the `worldwalk` chunk (lazy). No ceiling raised.
- **Per place:** each host place gains one end within its existing budget (3 meshes, 400 triangles); Seaside is tightest,
  so its end is the cheapest look (a cleft), or the pair moves.

## 5. Build order (after your answers; not before the content freeze lifts, if you count this as content)

1. One pair (Gorge and Park) behind `?tunnels=1`: rows, `roots`/`cleft` looks, the cue, the trip, the room exchange; pictures.
2. The map's burrow marks and tunnel shortcut; the journal page; both word sets.
3. The other three pairs; then on for everyone with `?tunnels=0` to turn it off (as the gates were released).

Tests: twin both ways, never neighbours, never a gate place, cap; asleep until both places are hers; the cue once per walk;
paws once ever; room carry and older-build refusal; journal id round-trips through the sanitizer; the map draws nothing
unfound; start-up delta pinned; per-place budgets.

## 6. Decisions for the owner

**D1. Which approach?** (A) the gates are the doors, build nothing; (B) secret tunnels between far places she already has;
(C) one Hollow Oak hub. *Recommend B.*

**D2. How is a tunnel found?** (a) the animal cue, then crawl in once and both ends are known; (b) she must find and touch
both ends on separate walks before it opens (a slower puzzle, better for the older child, harder for the younger child);
(c) no cue at all, she just has to notice the hole. *Recommend (a).*

**D3. Which pairs, and how many to start?** (a) the four in 3.2, one first behind a switch; (b) only two (River-Seaside,
Pines-Farm); (c) you or the children name the pairs. *Recommend (a), and letting the children suggest a fifth later.*

**D4. On the world map?** (a) found tunnels show as burrow marks and the map cat uses them as shortcuts; (b) marks only, no
shortcut; (c) not on the map at all, a pure in-walk secret. *Recommend (a).*

**D5. How is a find remembered?** (a) a journal id per pair, no new save field (section 4); (b) a new `doors` list in the save
(exact shape in 4, needs your yes); (c) nothing saved: the cue plays every walk and there is no "found" page. *Recommend (a).*

## 7. DECIDED (owner, 2026-12-06)

- **D1 DECIDED: B, secret tunnels.**
- **D2 DECIDED: (a)** the animal cue (a small animal pops out of the hole), "Crawl in", a 1 s dark crawl, out at the other end; one trip
  and both ends are known. A tunnel is plugged until both its places are hers.
- **D3 DECIDED: (a)** all four pairs (River-Seaside, Pines-Farm, Moor-Lighthouse, Gorge-Park). Built together, all behind `?tunnels=1` for now.
- **D4 DECIDED: (a)** found tunnels show as burrow marks on the world map, and the map cat uses one as a shortcut when it is shorter.
- **D5 DECIDED: (a)** one journal id per pair, appended the way find pages are; NO new save field. (If this ever needs a save-shape or
  sanitizer change, stop: the owner's yes is needed first.)

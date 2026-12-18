# Review, 2026-12-18: does `docs/crystal-deep-device-checklist.md` still describe the Echo Deep as built?

Docs only. Every quoted line was compared with the string in the source; no device was used and no device result is claimed. No picture was taken.

Verdict: the words, switches and prize amounts were right. Four lines were wrong or vague and are fixed in the checklist (marked **fixed**). One question for the owner is left open (compass).

## Header, switches and unlock

| Item | Checked against | Result |
|---|---|---|
| "ON for everyone since 2026-11-28"; `?deep=0` turns it off | `src/crystalflag.js:29-36` (regex at :36; comment names the same date) | matches |
| `?crystal=1` starts a solo walk in the Crystal Cave | `crystalShortcut`, `src/crystalflag.js:21-29` | matches |
| Unlock: first story told, all three tunes, two rubbings | `isOpen`, `src/world/crystaldeepmission.js:23` (step 7, songs 7, two or more album bits, `NEED_RUBBINGS = 2`) | matches |
| Reduced Motion / LOW switches | `deepRung` (`crystaldeeplive.js:11`): LOW when the tier is `low`, has no shadows, or rung 3 or more | matches |

## The walk

| Step | Check | Result |
|---|---|---|
| 1 | "Hum back to the wall", "The wall hums a tiny tune. Step on the glowing stones in the same order.", "The wall slides open, and a warm glow spills out." (`crystaldeepwallwords.js:10-12`) | exact |
| 1 | five-note phrase (`WELCOME`), seven pads (`PAD_COUNT`), wall opens by itself after two replays (`PATIENCE = 2`), slab slides over 2.5 s (`OPEN_SECS`) | matches |
| 1 | "the wall at its south end" | **fixed** (see compass note) |
| 2 | one opening, three stands, faces rose/blue/gold with circle/diamond/star (`crystaldeepprism.js` `FACE_NAMES`, `FACE_SHAPES`) | matches |
| 2 | door pattern was not stated | **fixed**: added stands start rose, blue, gold (`START` [0,1,2]); door asks blue, gold, rose (`TARGET`/`DOOR_PATTERN` [1,2,0]) |
| 2 | "walk the short passage south" | **fixed** (compass note) |
| 3 | "Turn the prism", "That one fits, and it glows.", "The three prisms agree, and the door-crystal lights up!" (`crystaldeepwallwords.js:14-16`); each press turns to the next face; nothing can fail | exact |
| 4 | "Tink peeps softly and flutters along beside you. Walk him to his hanging crystals above the Rose hall." (`crystaldeeptinkwords.js:11`); nest on a ledge in the hidden hall (`guide.find`); shy follower; back in nest next walk (`crystaldeeptink.js` header) | exact |
| 4 | the prompt "Say hello to Tink" was missing | **fixed**: added |
| 5 | "Tink flutters up to his hanging crystals and sings three little chimes. Thank you!", "Tink left you a Prism Charm to wear." (`:13`, `:14`) | exact |
| 5 | 40 paws: `crystaldeep: 40` (`src/discoveries.js:73`, "once ever"); charm `prismcharm`, slot neck (`progcatalogue.js:344`) | matches; "once" tightened to "once ever" (**fixed**) |
| 6 | four errands: tune, prisms, moss, hide (`ERRAND_KINDS`); pay `deepjob: 25` once a walk (`discoveries.js:74`); album of twelve (`ALBUM_SIZE`); starts the walk after Tink is home (`told`) | matches |
| 7 | partner credit: wall and prisms (`crystaldeepwalllive.js:241-250`), Tink found/home (`crystaldeeptinklive.js:9`), errand (`wd-errand`, `crystaldeeperrandlive.js:4`) | matches |

## What to look at

| Item | Check | Result |
|---|---|---|
| Frame time | nothing in code to check; device-only | not checkable here |
| LOW: half the rocks and crystals gone | rocks 8 vs 15, crystals 4 vs 8, passage rocks 2 vs 3 per side, hanging crystals 3 vs 5 (`crystaldeepparts.js:58-106`) | matches |
| LOW: "pad and stand glow halos are smaller" | the halo radii are the same on both tiers (0.95 and 0.8); LOW only uses fewer segments (`:137-138`, hall `:115`) | **fixed**: now "drawn coarser (fewer segments)" |
| Reduced motion: wall open, prisms jump, Tink still, door glow steady, chime bars only change colour | `test/crystaldeepreduced.test.js` (whole hall one picture over 30 s for all four errands; chime bar moves only colour); glow held at 1 (`crystaldeeplive.js:24`) | matches |
| Heat and battery | device-only | not checkable here |
| Pictures path `docs/pictures/crystal-c8/` | exists with `high`, `low`, `rm0`, `rm1` | matches |
| Names placeholder file `src/world/crystaldeepnames.js` | exists (Echo Deep, Tink, Prism Charm, Chime Charms) | matches |

## Left open: compass

The code says north is -z (`crystaldeepplan.js:3`), yet the same file says the passage runs "south" from the singing chamber (middle z -16) to the hall (z -27), which is toward -z, so north by its own rule. The checklist said "south" in two places. I replaced the compass words with "the hall end" and "on into the hall", which hold either way. The owner, on a device, can say which way the screen shows it. The code comment in `crystaldeepplan.js` is untouched (docs only).

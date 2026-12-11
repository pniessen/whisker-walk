# Review: the game controller and TV mode, can a pad ever leave a screen with no way back? (2026-12-10)

Read-only review (lane E1). Nothing in `src/` changed. Read from source, with the existing pad tests as the reference; no real pad
was available, so anything that depends on a physical pad is marked "needs a real pad".

## How the pad is routed (what the screens below rely on)

- `src/gamepad.js` picks a mode each frame (`modeNow`, :86): `walk` (engaged walk), `none` (the "Off to ..." crossing), `menu` (everything else, the clan-fight sheet included).
- In `menu` mode (`menuFrame`, :90-130): d-pad or left stick (> 0.5) steps focus, A presses, **B calls `padBack`** (:121), Start resumes when `canResume`, L1/R1 zoom the old map.
- `padBack` (`src/boot/backwiring.js:54`): the TV card hook first (`tvHooks.back`), then `homebase.back()` (`src/ui/homenav.js:231`, closes the top home layer), then `padBackAction` (`src/ui/backstack.js:160`) and the walk ladder.
- Which layer owns the pad is `topLayer` (`src/gamepadnav.js:31`): the last visible `[data-pad-layer]`, else `#overlay`, else `#homebase`. Candidates (`gamepadnav.js:41`) drop disabled, `.hidden`, `[hidden]`, `[inert]`, `tabindex<0`, text inputs, and anything with no box or `visibility:hidden`.

## Screens traced (open -> pad exit)

| Screen | Opens | Pad exit |
|---|---|---|
| Menu, Settings, Journal, My clan, For grown-ups, Play together, other home sheets | `src/ui/homenav.js:155` (`setSheet`) | B -> `homebase.back()` -> `sheetBack` (`homenav.js:240`), one level up each press |
| Dress up / wardrobe / cat builder | `homenav.js:218` depth rows | B -> `S.dressing.back()` (`homenav.js:241`) |
| Change place: old map, place card | `homenav.js:224` | B closes the place card first, then the sheet (`homenav.js:238`) |
| Change place: walkable map, its card and list | `src/worldwalk/card.js:124`, `views.js:58` | B -> `walkDoor.back()` (`homenav.js:238`); the card's and list's ✕ are also buttons (`card.js:132`, `views.js:59`) |
| Confirm / "Get it?" / TV offer cards | `src/ui/confirmcard.js:91` | B -> `confirmCard.cancel()` (`homenav.js:233`); the TV offer also answers B itself (`src/tv/offer.js:43`) |
| Clan join moment | `src/ui/homemoments.js:74` | B -> `closeClanMoment(true)` (`homenav.js:234`) |
| Notice / step card, colony news | `src/ui/homecards.js:78`, `:44` | B -> `closeNotice` / `closeNews` (`homenav.js:235-236`) |
| "A friend is exploring nearby" | `src/ui/homenearby.js:36` | B -> `nearbyNotNow` (`homenav.js:237`) |
| Visit celebration (styles A/B/C) | `src/ui/visitcelebration.js:277` | A on its buttons only; **no B** (finding 5) |
| Letter picker (TV mode) | `src/tv/letterpickerview.js:61`, called from `src/ui/dressingroomview.js:141`, `hometogetherclick.js:50` | B -> `tvHooks.back` -> cancel (`letterpickerview.js:121`); hooks restored on close (`:72-75`) |
| Den shop, "Get it?", "Place it now?" (home and walk) | `src/ui/denshopview.js:43` | B -> shop-not-now / shop-later / shop-done (`backwiring.js:32-35`, `homeDenBack` :16) |
| Pause / Ready / Welcome-back card | `src/game/walkcards.js:68` | B -> `padBackAction` 'resume' (`backstack.js:162`); Start, and A on `#btn-resume` (`gamepad.js:118`) |
| Walk summary | overlay, `#btn-summary-continue` | A on Continue; B deliberately does nothing (`backstack.js:161`); Continue is always the primary control (`pausecard.js:12`) |
| Find card, crossing / gate card | session cards | B -> find-later / cross-no (`backwiring.js:36-37`) |
| "Off to ..." crossing moment | session `walkingOn` | none by design: pad mode `none` (`gamepad.js:87`), the place arrives by itself |
| Clan-fight sheet and pill | `src/ui/fightui.js:177` | moves are buttons; B does nothing (`backstack.js:161`); the fight ends by its own rounds, Back off is the pill's Circle |
| Coop "controller went to sleep" card | `src/coop/cards.js:64` | A on Wait / Play without (menu mode while paused); see finding 1 |
| Moon telescope, stamp page, Earth view | `src/world/moonscope.js:325`, `moonstamps.js:140`, `:252` | their own pad reader: B closes (`moonstamps.js:209`, `:296-300`), Esc/Backspace on keys |
| Trial card, Old House drawing card | `src/trials/ui.js:67`, `src/placestory/house/card.js:42` | in-walk: pad A/B reach the card through the walk's action path (`trials/ui.js:3`), B or OK closes |
| Skateboard ride | `src/skate/boardlive.js:4` | the action button is "Hop off" all ride (interact button) |
| TV chunk start and stop | `src/tv/index.js:50-65` | stop gives back `picker`, `padUse`, `text`, `html`, scale, strip, cue |

Not found in this checkout: the 2-D and 3-D loading screens (no module in `src/`; they have not landed here) and a holiday-shop card
(only the holiday finds and lights exist, no screen). They need this check when they land: every full-screen layer needs either a
`data-pad-layer` plus a B route in `homenav.back`, or to be non-interactive.

## Findings

| # | Screen | Problem (file:line) | Severity | Fix |
|---|---|---|---|---|
| 1 | Pause card with the coop "controller went to sleep" card | B (`backstack.js:162` returns 'resume' whenever `#btn-resume` exists) and Start (`controls.js:59` `canResume`) both resume the walk while a seat is lost. `lostCard()` (`coop/lines.js:10`) keeps the card up over the running walk, and in `walk` mode the pad cannot reach its Wait / Play without buttons, so only a pointer or the lost pad coming back clears it. | Medium (couch play, flag only) | `canResume` and `padBackAction` should say no while the lost card is shown; or `lostCard` pauses again |
| 2 | Walk, Reef kick, pad unplugged | The disconnect handler (`gamepad.js:69-76`) releases the stick (`onMove(null)`) but not the kick: `onKick(false)` is never sent, so `fl.kick` (`playermove.js:322`) stays true and the cat keeps rising until a pad or touch release. Same when `pick()` (`gamepad.js:58`) sets `activeIndex = null` itself: the disconnect event is then ignored (`:70`) and nothing is released. Pause already clears the kick (`player.js:802`). | Low (Reef only) | On disconnect, and when `pick()` loses the pad, send `onMove(null)` and `onKick(false)` once |
| 3 | Change place, walkable map | The left stick both walks her (`worldwalk/input.js:24`, `handPush`) and, above 0.5, steps focus in `menuFrame` (`gamepad.js:97`); each hop focuses a stop and `focusin` sends her there (`input.js:110-116`). Two things steer on one push. Needs a real pad to see how bad it feels. | Low-Medium (needs a real pad) | In menu mode, skip the stick as a focus direction while the walkable map is the top layer (D-pad still hops) |
| 4 | Any menu, pad unplugged | `tvHooks.padConnect` and `padDisconnect` are never assigned in `src/` (only a test fills them), so nothing reacts to an unplug: body `data-input` stays 'pad' (button pictures stay), the ring stays on until a pointer or key, and `held`, `prevDown`, `gate`, `prevDir` (`gamepad.js:154-160`) are not reset, so a button held at unplug swallows the first press of the same button on the next pad. No trap: a pointer or key still works. | Low | Listen (set input back to keys when no pad is left) or delete the dead hooks; reset the menu state in the disconnect handler |
| 5 | Visit celebration | Not in `homebase.back()` (`homenav.js:231-241`) and `depth()` skips it (comment :218), so B does not dismiss it and instead closes a sheet or dressing room behind its dim layer (style A, new prize, is `aria-modal`). A on its buttons still leaves it. | Low | `back()` closes or answers an open celebration first, or B presses its primary button |
| 6 | Cat builder name box, Play together room code, any text box | The navigator skips text inputs (`gamepadnav.js:42`), so a pad with TV mode off cannot type a name or a code. B still leaves, so no trap; with TV mode on the picker covers the two name boxes but not the room-code box. | Low (known) | Offer the letter picker for the code box too, or a line saying a keyboard is needed |

## Follow-up jobs for HQ (one line each)

1. `fix-coop-lost-card-resume`: no Start/B resume while the lost-pad card is up (finding 1).
2. `fix-pad-unplug-release`: release the kick and reset menu state on unplug and in `pick()` (findings 2, 4).
3. `fix-walkmap-stick-vs-focus`: the left stick walks the map or hops focus, not both (finding 3; wants a real pad).
4. `fix-visit-cel-pad-back`: B answers an open visit celebration (finding 5).
5. `tv-unplug-hints`: the TV listens for pad disconnect (finding 4, optional).

## Checked, nothing found

- Every `[data-pad-layer]` card in `src/` (`homenearby`, `visitcelebration`, `homecards` x2, `homemoments`, `confirmcard`, `fightui`, `denshopview`, `coop/cards`, `letterpickerview`) has a button the pad can press, and all but the fight sheet and the celebration have a B route.
- Focus on hidden controls: `candidates()` drops `.hidden`, `[hidden]`, `[inert]`, disabled, `tabindex<0`, boxless and `visibility:hidden` nodes; the `?maplocks=hidden` places are not drawn at all (`worldwalk/card.js:63`), so there is nothing to focus.
- A walk-on ("Off to ...") cannot trap: mode `none`, the place arrives on its own.
- The letter picker saves and restores `tvHooks.back` and `button` (`letterpickerview.js:55-75`); the TV offer cannot be up with it, because `homeClear` needs `homebase.depth() === 0` and the builder counts (`main.js:274`).
- TV mode off: `tv/index.js:56-64` puts back `picker`, `text`, `html`, `padLine`, `fix`, `toastTiming`, the scale, strip fade and scroll cue; `input.destroy()` clears `padUse`.
- Two pads, not couch play: the first standard pad is kept (`gamepad.js:49-60`), a second is ignored, and when the active one goes the other takes over next frame with fresh state. Two pads, couch play: `poll(dt, coop.pad)` feeds the owner pad's snapshot (`walkframe.js:372`); seats are by press (`padhub.js`) and lost-seat reclaim is pinned by the coop tests; finding 1 is the one gap found.
- The right stick on the walkable map does not also scroll the page: `spinHero` returns true there (`homebase.js:237`).
- The Moon pages and the trial / house cards read their own B, so they do not depend on `padBack`.
- Skateboard "Hop off" is the interact button for the whole ride; the play-fight dance is a fight sheet (rounds end it).

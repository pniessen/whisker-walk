# Whisker Walk on Board: from "runs" to "feels native" (plan, 2026-12-05)

Planning only. No code was changed. Sources: SDK guide `bloogs-glyphs/node_modules/@board.fun/web-sdk/AGENTS.md` and `dist/*.d.ts`; docs.dev.board.fun pages (`/learn/pieces`, `/learn/touch-system`, `/learn/hardware`, `/guides/*`, `/great-games-for-board`, `/web/getting-started/build-and-deploy`); Board help-center article "Pieces" (board.gorgias.help); `bloogs-glyphs/docs/superpowers/specs/2026-09-13-holdfast-design.md`; this repo (`src/board/`, `src/players.js`, `src/profile.js`, `src/coop/`, `src/tv/`). "(guess)" marks my inference, not something I read.

## Summary

The trial already works: touch, menu, 30 fps. What is missing is (1) safety for the children's cats (saves), (2) a layout and text size made for a flat table, and (3) Board's own services (profiles, pause menu, saves). Pieces are the exciting part but the least certain: Board says games use Board's existing Piece Sets, so we cannot make our own. The one realistic route is a set the family would have to buy (probably Board Arcade, 8 pieces, which you already have the model for). Recommendation: do P0 and P1 first, then try one cheap Piece idea (a "cat toy" piece) as an optional extra that the game never depends on.

## Status (2026-12-05, branch board-trial)

- Done and tested on the console: **1 Board.save** (a reinstall brought the cat back, 91 paw points). The mirror now
  reads the raw store, so every player's cat travels (it read only the active player's before).
- Done, console check pending: **3** stuck joystick (`src/board/stuck.js`; the pause-the-game half waits on what the
  log shows the menu sends), **4** the Gorge on the bare rung (`boardRungFor`), **5** text at TV scale 1.0, the
  Skills link a 45 px target, the profile registered as a TV (`forceTv`) instead of the safety net, **6** "Turn the
  screen around" in the system menu (the touch controls turn with it; the left-handed setting already mirrors the
  controls), **7** each Board profile plays its own cat, the profile switcher on the home screen only, **8** the
  menu's Sounds and Music sliders are the game's volumes (no separate Save & quit: Quit always saves first).
- Decided (see below): **2** the family edition (the everyday build plus the family code entered once on the console;
  the family build exists and the private submodule is checked out on this Mac and the build box), **9** touch co-op
  closed.
- Done since, console check pending: the map card's story teaser (Board, TV and tablets), the corners kept clear of
  Board's profile switcher and menu button, the pause card's dots hidden at TV scale, the place card as tall as its
  contents. The map pan and the dressing-room spin now turn with the screen too (`pagePoint`).
- Not done from P1: avatars beside the cat's name (7, optional).
- Built, **console check pending**: P2 step (a), the piece lab (`src/board/piecelab.js`), only behind `?piecelab=1` on
  the console. For each piece on the glass it shows and logs (`[board] piecelab:`) the glyph id, contact id, x and y in
  display pixels, angle in degrees, touched or not and phase, with a ring and angle line under it, the glyph ids seen so
  far and a count of unclassified blobs. Nothing is debounced or saved. To open it: `npm run build:board`,
  `npm run pack:board -- --piecelab`, install; then install a normal pack to get the game back.

## Owner's decisions (2026-12-05)

- The Board runs the everyday build; the family's words come from entering the family code once on the console
  (kept in the Board save). The family build (`build:board-family`, with the house from the private submodule, which is
  now checked out on the owner's Mac and the build box) stays available but is not installed: it would start every child
  on a fresh family cat.
- Cloud sync stays on in the Board build, as on every other device; the Board save is the local backup.
- One child at a time (profiles plus "Turn the screen around"): no touch co-op (item 9 closed).

## P0: before the kids rely on it

1. **Save to Board.save (M).** Today every reinstall wipes the cats (localStorage). `Board.save.create/update/load/list` takes one opaque byte blob, 16 MB per save, 64 MB per app, 100-character description (docs `/guides/save-games`). Mirror the existing save into a Board save on each normal save point, and restore from it when localStorage is empty. Touches `src/savecode.js`, `src/savekeys.js`, `src/board/boot.js` (a new `src/board/save.js`). Risks: no direct delete exists (remove players from the save and the OS deletes it); a changed saved-game format needs the owner's say-so under CLAUDE.md, so reuse the existing export code string unchanged; `Board.save` rejects off-device, so guard it. **Cover images cannot be written from the Web SDK** (docs: only Unity writes them; `save.d.ts` has no cover parameter), so the "saves with cover images" idea is not possible yet. Reading covers works.
2. **The right touch model and the family edition (S to M).** The model decides what the sensor recognises: "Models are named after their associated game"; the Board Arcade model covers the Arcade Pieces (`/learn/concepts`). Without any model there is no input at all, fingers included (`/web/getting-started/build-and-deploy`), and finger input needs just any model. So the borrowed bloogs-glyphs model is fine for touch today. It becomes "the right one" only when the game picks a Piece Set (see Pieces). Board does not say how a model is obtained or whether a finished game must choose a set when submitted to Board Playground (the help center says "Choose a Piece Set model when you submit your game"); we only sideload. Family edition: add a `--mode board` + family build (`vite.config.js`, `scripts/packboard.mjs`) so the children get their own words; the private submodule must never ship to a public store. Risk: if the family build is installed by sideload only, there is no public-release concern; confirm that (open question 1).
3. **Pause and system-menu safety (S).** Opening the system menu cancels all contacts (`/guides/touch-input`), so a held joystick or pinch can stick. Reset `touchui.js` state on a pause result/focus change, and pause the game itself while the menu is up. Today `src/board/boot.js` only handles Quit. Risk: easy to miss; test on the console.
4. **The Gorge's GPU cost (M to L).** The Gorge is 11-30% slow frames, with GPU wait about 50 ms. The lite rung already has no real shadows and a pixel ratio cap of 1 (`src/render/quality.js`). Next levers (guess, not yet measured): a render scale below 1 for the Gorge only (draw at about 75 percent and let the WebView scale up), fewer particles and sparser scenery there, and keeping loading stalls (1.5 to 5 s) behind a friendly "walking over" card. Do not turn on split view: on a Mac it already costs 1.2 to 2.5x one cat (`docs/split-screen-s0.md`), so on this GPU it will not hold 30 fps (guess). Risks: look changes no test can see; heat after 45 minutes cannot be measured from the WebView.

## P1: makes it feel native

5. **Text and sizes for a flat table (M).** The screen is 23.8", 1920x1080, about 93 pixels per inch (computed from `/learn/hardware`, not stated). Current build: 24 px floor x 0.85 = about 20 px, roughly 5.5 mm tall. Fine at arm's length; small from the far side of a table. Board's docs give no text-size rule (the design page says nothing). Suggestion (guess): raise `BOARD_TEXT_SCALE` to 1.0 to 1.1 for anything a child must read to continue (buttons, goals, speech), keep decoration smaller, make tap targets at least 12 mm (about 45 px), and check from 1.5 m away and from the side. Avoid thin or light fonts. Touches `src/board/boot.js`, `src/board/board.css`, `src/tv/tv.css`. Also settle the `html.tv` loss properly: the likely cause is `src/profile.js` `apply()` toggling profile classes, since `tv` is in `PROFILES`; the clean fix is to call `forceTv(true)` from the Board boot (profile.js already supports it) instead of the safety net.
6. **Layout for one fixed screen (M).** Drop phone assumptions: no portrait rotation handling, no phone safe areas or notches, no "Add to home screen" or app-store language, no phone/tablet profile guessing (set the profile once). Keep a thin bezel margin (already 1.5vw/2vh). Controls: joystick bottom-left and buttons bottom-right assume one child at the bottom edge. On a 23.8" table two children can sit at different edges, so either make the control layout mirrorable (left-handed, or at the top edge for a child opposite) or accept one "driver" at a time. Touches `src/ui/touchui.js`, `src/style.css`. Risk: the 40/60 touch zones and pinch pairing assume one hand pair; two children on one screen would confuse them.
7. **Player profiles to the game's players (M).** `src/players.js` already has up to 6 local players (`MAX_PLAYERS`), each with its own save keys. Board's OS has profiles with names and avatars (`/guides/player-management`, `/guides/avatars`). Map `Board.session.getActiveProfile()` (player id is durable, so use it as the key) to a game player: first sight creates a new cat slot, and `showProfileSwitcher()` on the home screen lets a child switch. Show the avatar (PNG data URI) beside the cat name. Risks: the OS draws a profile-switcher button top-left, over our HUD there; hide it during walks (docs say hide during gameplay); web has no roster-change event, so re-read after switching or when the page regains focus; the game's names and the profile names are different things, keep the game's own name for the cat.
8. **Pause menu used properly (S).** `Board.pause.setContext` takes `customButtons` (rows of two; 64/128 character limits; icons: circulararrow, doorwitharrow, leftarrow, square) and `audioTracks` (0-100 sliders, returned with every result). Add "Photo mode"/"Home" buttons and Music and Sounds sliders feeding the game's volume settings; set `offerSaveOption: true` and save before quitting (Board does not save for you). Touches `src/board/boot.js`, the sound setting code. Low risk.
9. **Touch co-op: two children, two cats (L).** Board has no touch-count limit (`/learn/touch-system`), and its great-games page asks for 2+ players and multi-touch. The game's co-op (`src/coop/`) is controller-only (seats by gamepad press; `couch-two-pads-assessment`). A touch seat would add a second joystick/button set per child. Heavy: GPU budget (see 4), a shared camera or top-bottom halves for kids on opposite edges, and the same HUD twice. Do last in P1, after 4, and only if the owner wants it (open question 3).

## P2: Pieces and bigger ideas

See the Pieces section. Order: (a) a read-only "piece lab" screen that logs glyph ids on the console (S); (b) one optional piece, such as "place a piece, a toy appears and the cat chases it" (M); (c) player pawns: a piece sets who is playing (M); (d) anything needing two or more pieces per player (L, not recommended).

## Pieces: what the docs say, and what it would take

- A Piece has a conductive Glyph pattern on its base, no electronics. Pieces are grouped into Piece Sets "trained together"; only one set is active at a time; three examples named are Mushka, Chop Chop and Board Arcade (`/learn/pieces`). The help center says 49 Pieces exist in total, that "games use one Piece Set at a time" and "games use Board's existing Piece Sets", which means **we cannot make or print our own** (read via a summarizing fetch of the help-center page, so verify before spending money). The docs do not say how a developer gets a set, whether the set is bought retail, or how a child at home gets the model for a sideloaded game. The model is downloaded from dev.board.fun for the chosen set.
- **What the owner already has (confirmed by the owner, 2026-12-05):** the Board Arcade set, repurposed from another Board game for bloogs-glyphs. Its 8 pieces are 4 robots and 4 ships in yellow, blue, orange and red, already mapped by hand on the console (`bloogs-glyphs/src/pieces.ts`, ids 1-4 robots, 5-8 ships, valid for `arcade_v1.3.7.tflite`, the same model this build already bundles). So every piece idea below works with no purchase, and the id table and the 500 ms debounce (with its tests) can be carried over rather than rediscovered.
- Contact data per piece: `glyphId` (1+), position, orientation (degrees), and `isTouched` (hand on piece), up to about 170 at once. The SDK never names pieces; the game keeps its own id table. Fingers have `glyphId` 0.
- **Things learned the hard way** (Holdfast spec, hardware constraints 1 to 6): glyph identity flickers while a piece is set down or lifted, so debounce for about 500 ms before acting; `contactId` churns, key state by `glyphId`; contact ids can be 0; backgrounding cancels all contacts; a glyph can appear twice in a frame. Board's own design page: hold about 200 ms to confirm, forgiving thresholds (a few degrees, a few mm), confirm every placement with sound and light.
- **Needs no pieces:** multi-touch co-op (9), profiles (7), saves (1), pause menu (8), avatars. Avatars come from the OS as PNG data URIs (size not documented) and are only readable, never written.
- **Tells pieces apart, and the Arcade set supports it:** a colour per child (each child's robot or ship is theirs: set it on the home screen and their cat comes up; 4 colours, 2 pieces each, as Holdfast already does). Also a piece set on the world map's territory picks where to walk, which reads only position plus a debounced id. Avoid orientation: Holdfast found a piece's orientation zero has no fixed relation to its visible front.
- **Could work with any set, using only "a piece is on the glass":** treat a piece as a "toy", a "den door" or a "camera"; the cat reacts to a piece's position, and `isTouched` means a child is holding it. This needs no identity at all, so it survives the flicker problem.
- **Not realistic:** custom-shaped pieces; one piece per cat shown on a table the game must also read from every side (orientation puzzles: Board says avoid them); pieces used as the only control (the joystick has to stay, the walk needs continuous movement).
- **Recommendation:** ship P0 and P1 first. The piece lab can shrink to reusing Holdfast's table and debounce. Then one optional "cat toy" using the existing model, tested on the console with the younger child. If it is liked, consider the pawn idea. Keep every piece feature behind `Board.isOnDevice` and a "pieces detected" check so the game plays identically without them. The game's feel (walking) is not a natural piece game, so do not expect more than a toy.

## Open questions only the owner can answer

1. Is the Board build only for the family's own console (sideload), or might it go to Board Playground? That decides the family edition, privacy wording and whether a Piece Set must be declared.
2. Which Pieces do you own (Board Arcade? any other set), and how many children play at once on the Board?
3. Do you want two children controlling two cats on the Board by touch (item 9), or one at a time with turns?
4. Where do children sit: side by side on one long edge, or opposite each other? This sets control placement, text orientation and split-view direction.
5. May the build write the existing save format into Board.save unchanged (no format change), and should Board saves and the cloud (Supabase) both stay, or should the Board be offline only?
6. Is a modest 1.0 to 1.1 text scale acceptable, even if some places get a little crowded?

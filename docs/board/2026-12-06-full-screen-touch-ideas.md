# Whisker Walk on Board: using the whole glass (idea development, 2026-12-06)

Ideas only. No code changed, nothing committed. Question from the owner: the Board edition behaves like a big phone (a small floating joystick), so how can more of the 24-inch touchscreen, and the Board's pieces, be used?

Sizes: S = a day or less, M = a few days, L = a week or more. "(guess)" marks my inference, not something I read or measured.

## What I read, and what it means for ideas

**In this repo**
- The walk's touch layer (`src/ui/touchui.js`) splits the screen about 40/60 into a joystick zone and an orbit zone. The joystick is *floating* (it appears where a thumb lands, 60 px radius), a slow push is a stalk (`isStalkMag`, under 0.45), a second finger anywhere pairs into a pinch zoom, and a quick still tap in the orbit zone fires `tapWorld`, which today only takes a photo in camera mode (`src/game/interactions.js`). The action cluster (pounce, meow, photo), the pause pill and the prompt pill are small round or pill buttons. Movement reaches the cat only as a vector: `player.setTouchMove(v)` (`src/player.js`).
- **Nothing in the game turns a screen point into a world point.** The only `Raycaster` is the tree fader (`src/treefade.js`). So "tap to walk", "tap a critter" and "a piece picks a spot" all need one new shared helper: screen point to ground point, and cat to screen point. That helper is the main prerequisite of groups 1, 2 and 4.
- Pathing exists: `src/pathfind.js` (`findPath`, `pointAlong`) lays the guide's paw trail and the guide cat's route over a walkable grid. The guided walk already moves a cat along a path, so "walk to a point" has a model to copy.
- The Board layer (`src/board/boot.js`) already gets fingers two ways (the browser's own touch events, or replayed from `Board.input`) and never both (`touchpath.js`); it ends fingers the system menu cancelled (`stuck.js`); it rotates the whole page 180 degrees for "Turn the screen around" (`html.flipped`, `pagePoint` in `src/touchinput.js`); it keeps Board's profile switcher (top left) and menu button (top right) corners clear (`board.css`); text is at TV scale 1.0.
- Couch co-op (`src/coop/`) is pad-driven: two cats, a framing camera that holds both in view from a fixed heading (`framing.js`), and a split screen (`splitview.js`, `splithud.js`) that costs 1.2 to 2.5 times one cat on a Mac (`docs/split-screen-s0.md`). The Board plan decided "one child at a time, no touch co-op" on 2026-12-05. **This question reopens the table, so the ideas in group 3 are written to need only one cat and one render, so they stay inside that decision's cost worry; the owner should say if two cats on Board is now wanted.**
- Place jobs (`src/jobs/`) give each walk a small errand (carry, search, ball, sniff) and the walk has critters, strays, finds and story beats: plenty of *things to point at*, which is what a big touch surface is good at.

**On the Board (SDK typings, `node_modules/@board.fun/web-sdk/dist/input.d.ts` and `AGENTS.md`, plus the developer docs)**
- `Board.input.subscribe` pushes every contact about 60 times a second: `contactId`, `x`, `y`, `orientation` (degrees, pieces only), `type` (Finger, Glyph, Blob), `phase` (Began, Moved, Stationary, Ended, Canceled), `glyphId` (0 finger, 1+ piece), `isTouched` (a hand is on the piece). Y is down, no flip. No cap on contacts; palm and wrist rejection is in hardware; the sensor runs on its own NPU so it does not cost rendering time.
- **Fingers carry no identity: the glass cannot say whose finger it is.** "Who" has to come from where it lands (a seat region) or from a piece.
- Pieces are passive. Board's docs name three sets (Mushka, Chop Chop, Board Arcade), say one set is active at a time, and do not say developers can make their own. Retail shows 41 to 49 pieces overall, and a starter bundle. The owner has Board Arcade: 8 pieces (4 robots, 4 ships, four colours), ids mapped in `bloogs-glyphs/src/pieces.ts`. Mushka is described in reviews only as an animal-care game for small children; I could not confirm what its pieces look like, so I do not rely on animal-shaped pieces.
- Board's own design advice (piece interaction guide, great-games page): design for 2 or more around the table; "players sit on all sides", so avoid anything that reads from one seat only and consider per-player UI rotation; hold about 200 ms to confirm a placement; loose thresholds (a few degrees, a few millimetres); confirm every placement with sound and light, and show a clear refusal rather than silence; do not require two simultaneous interactions (two-handed use) from a child; sound generously because players watch their hands; do not use a piece where a finger tap is better; test on the hardware, not a simulator. Piece glyph ids flicker while a piece is set down (debounce about 500 ms, from the Holdfast notes in the earlier plan).
- Board's games are mostly piece-and-table games (cooperative kitchen, moving characters across a map, spy kits, stacking). I found no description of a Board game that is a third-person 3D walk, so Whisker Walk is unusual there. Whisker Walk's strength on a table is *shared looking and pointing*, not piece-pushing.

**Facts that shape every idea**
1. The screen is about 93 pixels per inch, so a 12 mm target is about 45 px (the Board plan's number). A child's finger is bigger than the 10 px "tap" the walk uses now (`classifyTouch`: under 300 ms and under 10 px). On Board raise it to about 24 px (guess).
2. The Gorge is already 30 fps and graphics-bound. Ideas below add almost no drawing; two cats and split view are the expensive things.
3. The 3D view has one "up". A child on the far edge sees it upside down. Today the fix is one global 180-degree turn (all or nothing). Per-seat UI means rotating *elements*, not the page.
4. Nothing here may change the save format, touch Supabase, or the privacy wording without the owner (CLAUDE.md). Every idea below is written to avoid that, and says so where it would not.

---

## 1. Moving the cat with the whole screen

Shared prerequisite for 1.1 to 1.3: a `screenToGround(x, y)` helper (ray against the walk's ground height, then `isWalkableAt` and `findPath` to turn it into a route) and `catToScreen()`. One small module, unit-testable without a browser.

### 1.1 "Finger leads" (hold anywhere) [S to M]
- **Child does:** puts a finger down anywhere on the glass and keeps it there; a soft paw ring grows under the finger and the cat walks toward it; the nearer the finger is to the cat the slower (a very near finger is a stalk); lifting stops the cat. Dragging the finger steers.
- **Why better on a table:** the child points at the thing they want, with their whole arm, instead of working a 120 px pad with a thumb. Two kids can reach the same screen from different sides. No "which side is my thumb zone".
- **How:** needs no ground picking at all: the move vector is the direction from the cat's *screen position* to the finger, and its length (in screen distance) is the speed. That is a joystick whose centre is the cat. It feeds `player.setTouchMove`, so collisions, stalk, zoomies and swimming are untouched.
- **Touches:** `src/ui/touchui.js` (a third touch role beside joystick and orbit), a new `src/ui/fingerlead.js` (pure math, like `touchinput.js`), `src/board/boot.js` (turn it on), a setting. Tests beside `test/` pin tests for `joystickVector`-style math.
- **Coexistence with the joystick:** keep it. A "Controls" choice on the Board home screen (Settings): *Finger leads* (new Board default), *Joystick* (today), *Both* (a finger that lands in the old joystick area makes the joystick, any other finger leads). Only one move source is ever active, as now.
- **Risks:** a finger resting on the glass while a child looks elsewhere walks the cat on (mitigation: the cat stops if the finger has not moved for about 8 s and the ring fades; the stuck-finger watcher in `stuck.js` already ends fingers the system menu cancelled). Orbit now needs its own gesture (see 1.4). Walking toward a finger that is behind a tree or over water is the player's own steering, as with the joystick.

### 1.2 "Tap to walk there" [M]
- **Child does:** taps a spot; a paw print blooms and the cat walks the route to it and stops, with a little head-turn on arrival. Tapping a far place plans around fences and water using the path grid.
- **Why better on a table:** one touch with no holding is much easier for a young reader across the table, and for a younger visitor; it suits a screen that people lean over and talk across ("go to the pond!").
- **Touches:** the new `screenToGround`; `src/pathfind.js` (`findPath` at a coarse cell, `pointAlong` to steer); a "route follower" that feeds `setTouchMove` (copy the guide's leader code in `src/game/guidewalk.js` and `src/leadwait.js`); `touchui.js` (the quick-tap case that today means `tapWorld`; photo mode keeps its meaning). Also walkability across elevation changes and rooms (`isWalkableAt`).
- **Risks:** this is the riskiest of the pointing ideas: some places have levels, ladders, cliffs (Gorge), water (Reef), caves; a tapped point may be unwalkable or on another level. Start with a straight-line-plus-slide walk for open ground and say "can't reach" with a paw shrug and a sound otherwise, never silence. Cancels at once on any other input (joystick, finger-leads, pounce).
- **Fit:** pairs with 1.1: a tap goes there, a hold leads.

### 1.3 "Draw a path" [M]
- **Child does:** drags a finger across the ground and a glowing trail follows it; when the finger lifts the cat walks the trail (a sneak route behind the fence, around the puddle).
- **Why better on a table:** drawing a route with a fingertip is natural at this size and is the thing a tabletop can do that a phone cannot (a phone's finger hides the whole route). Siblings can plan a route together, one drawing, one saying "no, around the tree".
- **Touches:** the same helpers plus a polyline follower; a trail mesh (reuse the guide's paw-print trail, `guidewalk.js`). Cap at about 40 points.
- **Risks:** a lot of the same unwalkable-point trouble as 1.2; takes more teaching than a tap. Do after 1.2.

### 1.4 Camera: two fingers anywhere, plus the "look" edge [S]
- **Child does:** two fingers anywhere turn and zoom the view (pinch pairing already works anywhere; `touchui.js` pairs two fingers wherever they land); a drag that starts on the outer 8% of the screen orbits; double-tap the cat to recentre behind it.
- **Why better on a table:** two hands out wide is a natural table gesture; no small "zoom +/-" buttons.
- **Touches:** `touchui.js` (orbit zone rules once finger-leads exists), `src/camzoom.js`.
- **Risks:** with finger-leads, one-finger drag can no longer both steer and orbit, so orbit must be an edge drag or two fingers. Keep a rotate-by-two-finger twist out of the first version (twist asks two hands to do two things: Board warns about that).

### 1.5 Flick to pounce / jump [S to M]
- **Child does:** a quick flick (a fast short swipe) *from the cat's own ring toward a spot* makes the cat pounce or hop that way; a long flick up a post climbs (the climb button's job).
- **Why better:** the child performs the pounce rather than finding a button; reads from any seat.
- **Touches:** `touchui.js` (a flick recogniser beside `classifyTouch`), `handleTouchAction('pounce')` in `src/game/interactions.js` with a facing nudge; `src/climbing.js` for the climb version.
- **Risks:** a flick fights with finger-leads (the moving finger already steers); restrict it to a flick that starts on the cat. Pounce already has a button; keep the button.

### 1.6 Point-and-hold to "sniff there" / call [S]
- **Child does:** a long press (about 600 ms) on any spot sends a bright ping ring there; the cat turns toward it and sniffs. During a place job the ping asks "is it here?" (the job's quiet ask already exists: `keySniff` in `interactions.js`).
- **Why better:** it is "look at this!" for a second child, with a finger. Better on a table because the other child sees the ring.
- **Touches:** `touchui.js`, `src/game/autosniff.js`, `src/errands/sniff.js`.
- **Risks:** low; the ring is only a picture and a head turn.

---

## 2. Touching the world directly

All need a hit test: critters (`s.critters.list`, farm and area animals, strays, people, props) are screen-projected and tested against a *generous* radius (about 70 px, bigger than the animal) so a small mouse is catchable.

### 2.1 Tap a critter to stalk it [M]
- **Child does:** taps a mouse, bird, butterfly, fish; the cat creeps toward it in a stalk (slow, low), and the final pounce is the child's tap on the pounce ring, or a flick (1.5).
- **Why better on a table:** "that one!" with a pointing finger beats a joystick held at 40% push. Stalk is hard for small children now (a slow joystick push). Here the stalk is automatic and the child's only job is to choose and pounce.
- **Touches:** hit-test helper over critter lists (`src/critters.js`, `src/crittermove.js`, `src/farmanimals.js`), the route follower from 1.2 but in stalk speed, `catstats` stalk effects.
- **Risks:** critters flee and move; the stalk re-aims each frame (like the guide). Must not make catching free: pounce stays the child's act, and awards are unchanged (`log.awardOnce`).

### 2.2 Tap a cat or a person to greet [S to M]
- **Child does:** taps a stray, a clan cat or a person: the cat walks up and greets (the same as the prompt pill's E action: `handleInteract`).
- **Why better:** the prompt pill is small and appears only within a few metres; tapping the other cat itself is the obvious thing. Big, friendly, and it reads for a Warrior Cats fan: "go talk to that cat".
- **Touches:** hit-test; `src/game/interactions.js` (`handleInteract`), `src/game/straycare.js`, `src/clancats.js`; the prompt pill (`hud.js`) stays as the fallback.
- **Risks:** which of several overlapping cats; use nearest to the finger. Greeting has awards and grudge rolls: route through the same function so nothing is double-paid.

### 2.3 Drag a toy or yarn ball [M]
- **Child does:** puts a finger on a yarn ball or a toy lying about and flicks it; the ball rolls and the cat chases it; or drags it to a spot and lets go.
- **Why better on a table:** physical-feeling fun for a small hand, shareable ("kick it to me"); a table is a play surface.
- **Touches:** `src/carryables.js`, `src/knockables.js`, `src/carry.js`, a simple roll in the walk; yarn balls already "lie around to find" since the controls review (`touchui.js` notes), so this gives them a use.
- **Risks:** each prop kind needs its own physics (a ball is easy; a cup is not). Do balls first. Also the cost of any new per-frame object is small, but keep to a few at a time.

### 2.4 Pet the cat (stroke gesture, purr) [M]
- **Child does:** strokes along the cat's back with a finger; the cat leans in, purrs (a sound and a body wobble), and a heart or two floats up.
- **Why better on a table:** this is the single most "tabletop" idea: stroking a screen the size of a place mat, with a whole hand, is a real petting motion, and it is gentle enough for the youngest. It is also what children do with a real cat.
- **Touches:** cat hit test; a stroke detector (back-and-forth about 3 cycles); `src/cat/animator.js` (a purr pose, existing sit/groom poses); `src/audio*.js` (a purr loop; check one exists, `catvoice.js`).
- **Risks:** **must not write to the save.** If it earns a friendship or paws, that is a progression change (progression, perhaps save format), so the first version is a pure delight with no reward, which also keeps it clear of the owner's ask-first list. Also a stroking finger is the same as a finger-leads drag when the cat is under it; decide by "starts on the cat while it is standing still".

### 2.5 Rub to dig; pinch to pick up a find [M]
- **Child does:** scrubs back and forth on a shimmering patch (a find's spot) and the earth flies; the find pops out. Pinches (or taps and holds) a find to lift it into the paws.
- **Why better:** rubbing and pinching are table gestures with a real "I did it" feel. On a phone the same gesture covers a small patch the thumb hides.
- **Touches:** `src/discoveries.js`, `src/farmfinds.js`, `src/game/findcard.js`, the "dig" or scratch verb (`marks`); the carry code for pick-up.
- **Risks:** a find pick-up *exists today as walking up and pressing* and has awards and journal pages: route to the same function. Pinch is two fingers on one object (two-handed): use a single-finger hold instead for children; pinch only as an extra.

### 2.6 Big, tappable things instead of small buttons [S, rolling]
- **Child does:** taps the object itself: the mailbox, the well, the doorway, the stall (the prompt "E" action), the paw print of the guide, the goal arrow to hear a hint.
- **Why better:** a 45 px pill at the foot of the screen is a poor target on a table from the far side.
- **Touches:** the prompt pill logic (`hud.js`, `game/interactions.js`), the same hit test. Each place has its own props; start with the ones that already have prompts.
- **Risks:** some places have many props in a small area; use the "nearest within reach, and must be in prompt range" rule so a child cannot trigger an action from across the map.

---

## 3. Table play for 2 to 4 children

Hard fact: fingers have no identity, so "player" must mean a *seat region* (the nearest edge) or a *piece*. A table with a single 3D view also needs a view everyone can read. Everything here keeps **one cat, one camera, one render**.

### 3.1 Seats: each edge gets its own tray [M]
- **Child does:** sits down at a side; touching a small "Sit here" paw on that edge (or placing a piece, see 4.4) opens that seat's tray, turned to face them.
- **Why better:** this is what Board's guidance asks for (UI rotated per seat) and what a phone cannot do.
- **Touches:** a seat layer (`src/board/seats.js`, new) that owns 0 to 4 trays on the four edges; each tray is a normal HUD element rotated 0, 90, 180 or 270 degrees (CSS transform, not the global `html.flipped`); the corner exclusions (switcher top left, menu top right) shrink usable corners, so the left and right trays sit lower and the top tray sits mid-top. Pause card and story cards stay central.
- **Risks:** text facing the far edge is upside down to the near edge; central cards need a "turn to me" mini-control, or a per-seat copy for 2 players. All HUD CSS today assumes bottom-left/bottom-right; this layer sits over it, not inside it.

### 3.2 One steers, one helps [S to M]
- **Child A** steers (finger-leads or the joystick, from their seat). **Child B** is the *spotter*: they tap critters and things in the world and a glowing ring appears and **stays** for A (a pointing ping that fades in 6 s) and the cat's whiskers turn that way; B can also light a path on the ground with a drawn trail (1.3) that A walks, and answers a "who is that?" prompt.
- **Why better:** it uses two hands from two seats on one screen: the thing a shared table does and a phone cannot. It also turns a sibling squabble about who plays into a team role. It needs only one cat, so it fits the 2026-12-05 "one child at a time" decision (one cat, two kids).
- **Touches:** pings (a ring mesh and `src/game/guidecues.js` style cues), the hit test, a "spotter" role flag set when the second finger lands in a seat region that is not the steerer's, `jobs` hand-offs (`src/jobs/glimpse*.js`: job hints already flash cues).
- **Risks:** deciding who is "A" when fingers have no names: the steerer is whoever owns the move source at the time (first finger to lead); any other finger is a spotter. Two simultaneous hands per child is not asked for (each child uses one).
- **Fit with co-walk rooms:** none; this is local only, nothing sent.

### 3.3 Table view: a camera that every seat can read [L]
- **Child does:** switches the walk to a high three-quarter "diorama" view of the area, north fixed (like a board game), with the cat small on it; fingers point at the ground directly, the way you would on a board.
- **Why better:** it removes the upside-down problem completely, makes tap-to-walk and drawing paths trivial (the ground is nearly a flat map), and is the *most* tabletop thing in this document.
- **Touches:** the camera (`src/camzoom.js`, `src/coop/framing.js` already has a fixed heading mode), the level of detail and fog (view distance), label sizes; per-place tuning (indoor rooms, caves, tall places).
- **Risks:** large: a whole second camera mode to look good in 22 places; the owner reviews looks by picture and nothing automatic can see it. Treat as a later experiment on one or two open places (Neighborhood, Meadow) behind a flag.

### 3.4 Split goals [M]
- **Child does:** at a seat, sees "my" next goal on their own tray (a goal for each seat: one is looking for butterflies, one for the mailbox) while the walk's single objective stays central.
- **Why better:** each child owns a part; the shared screen shows the shared progress.
- **Touches:** the goal line and quests (`src/goals.js`, `src/quests.js`), `splithud.js` mirrors one objective per half today (its comment says quests are one per walk).
- **Risks:** goals and quests are single per walk and tied to the save, so a second goal list is a design and save change; keep the first version a *view* of jobs and findables ("find a red thing" / "find a bird"), nothing stored.

### 3.5 Turn-taking mini-games [M each]
- **Child does:** quick two-child games on the glass that do not need two cats: a "pounce race" (a mouse appears on one side; first finger to touch it scores), "follow the leader" (one draws a route, the other walks it), "yarn pass" (a ball rolls between seats).
- **Why better:** all are real table games: you can see each other's hands.
- **Touches:** new small modules, each behind a flag; share the seat layer and the hit test. Could ride on place jobs (a job as a game).
- **Risks:** each is new design, scoring and teaching; do not build without a playtest of one with the two children.

### 3.6 Two cats, one table (the 2026-12-05 decision's opposite) [L]
- Not recommended now. If wanted: use the coop framing camera (one view framing both cats, `src/coop/framing.js`) rather than split view; the cost is two cats' simulation, not two renders. Note the existing coop is pad-first, with touch seats an open piece. Decision for the owner.

---

## 4. Physical pieces (PieceSense)

**What is possible and what is not.** Board says games use its existing Piece Sets, so we cannot print our own, and the SDK never names a piece (we keep our own id table). The owner has the Board Arcade set (4 robots, 4 ships, 4 colours, already mapped). Board sells larger bundles and other sets (41 to 49 pieces in total): I could not find a price list for add-on sets or confirm they can be bought alone, so check the Board shop before planning around anything the family does not own. Every idea below uses only the pieces the family has and **never depends on them**: the game must play the same without pieces, behind `Board.isOnDevice` and "a piece is on the glass".

**Rules from the docs and from Holdfast:** debounce identity about 500 ms (flicker); confirm a placement after about 200 ms with sound and light; key by `glyphId`, not `contactId`; avoid reading orientation as a front (a robot's zero angle has no fixed relation to its face); do not ask two things at once; handle `Canceled` (system menu) apart from `Ended`.

### 4.1 "Cat toy" piece [M] (the cheapest piece idea)
- **Child does:** puts any piece down on the glass and a toy (a feather, a ball) appears under it; the cat notices and chases it, and the piece can be slid to lead the cat around; lifting it drops the toy.
- **Why better:** a real object steering a real cat. Needs no identity, so flicker cannot hurt it; it is the same machinery as "tap to walk" with the target being the piece's position, and its `isTouched` flag can mean "the toy is being wiggled" (the cat pounces faster).
- **Touches:** `Board.input` piece contacts (not the finger replay: `touchBridge` ignores pieces by design), `screenToGround`, the cat's route follower; `src/board/pieces.js` (new, debounce and a small id table copied from Holdfast's `pieces.ts`).
- **Risks:** a piece sits on top of the thing it points at (the plastic hides the ground under it; show the toy slightly *beyond* the piece, or ring it); screen position to a point in a 3D third-person scene is only as good as `screenToGround`; hand weight and piece sliding on glass should be tested on the real console with the younger child (Board says do not test only in a simulator).

### 4.2 A coloured piece per child: "this is me" [M]
- **Child does:** puts their colour (yellow, blue, orange, red robots and ships; each child picks one) on the glass; the nearest edge of the screen becomes their seat and opens their tray turned to face them (the rotation comes from *where the piece is*, not its orientation); their own cat (one of the household's cats, as the profile switcher does today) is the one they steer when it is their turn.
- **Why better:** it replaces a "sit here" tap with the thing Board is made for, and it can seat children who do not have a Board profile (guests).
- **Touches:** `src/board/pieces.js`, `src/board/seats.js` (3.1), `src/board/profiles.js` (a piece can pre-pick a profile or a household cat; the profile id logic stays), `src/players.js`.
- **Risks:** cats are saved per profile: a piece must only *select* an existing player, never create a save; keep it optional.

### 4.3 Pieces as things: yarn, treat, door, camera [M each]
- **Child does:** a piece placed on a marked "treat spot" becomes a treat (a cat comes to eat and the colony gets fed), another becomes a "den door" that the cat trots through, a third a "camera" that takes a photo of what is under it.
- **Why better:** playing with objects. Robots and ships do not look like treats, so these work by *pretend* and by an on-glass ring showing the meaning.
- **Touches:** `src/board/pieces.js`, `src/colony.js` and `src/game/straycare.js` (treats feed strays; keep awards unchanged), `src/game/photo.js`.
- **Risks:** meaning-by-id is fragile (flicker, and the child's pieces differ); better to give meaning by *zone* (a piece placed in a glowing ring on the ground) than by piece type, so any piece works.

### 4.4 A piece on the world map chooses where to walk [M]
- **Child does:** on the Change place map (the pannable world map: `src/ui/mappan.js`, `territorymap.js`), places a piece on a territory: the card for it lifts (the place card with story teaser), holding for 200 ms confirms "go here".
- **Why better:** the map is a table-sized 2D picture, the best fit for a piece (flat, top-down, no hidden view). This is the idea the Board plan already floated.
- **Touches:** `src/board/pieces.js`, `src/ui/territorymap.js` (its tap targets already exist per place; a piece's position is a tap at that point), `src/worldmap.js` (unlock order is respected: a locked place shows its card but not "go").
- **Risks:** only unlocked places can be chosen (it must respect `worldMapModel` and the owner's unlock order); the piece covers the place name (the card shows to the side).

### 4.5 A piece as the cat: the cat follows the piece [L]
- **Child does:** a robot standing in for the cat on a *top-down* view (the map-like table view, 3.3, or a big minimap overlay): slide it and the cat walks there.
- **Why better:** the pawn is Board's central piece idea (one persistent piece per player). It is the most "Board" way to move a cat.
- **Touches:** table view (3.3) or a full-screen top-down map overlay; route follower; `isTouched` for "being carried".
- **Risks:** it only reads well on a top-down view; in the 3D third-person view the piece hides the cat and there is no way to match its place to the picture. Orientation must not be used. Do not pick before 3.3 exists.

### 4.6 Not recommended
- Custom or printed pieces (not permitted as far as I could tell).
- Two pieces per child, orientation-based tricks, or a piece as the *only* way to move (the walk needs continuous movement and a child without a piece must play).

---

## 5. HUD and menus for a table

Rules for everything here: nothing under 45 px; text 1.0x TV scale or larger for anything a child must read; keep the left-top and right-top corners clear; icons plus short words; every action with a sound.

### 5.1 Big edge tray [S to M]
- **Child does:** the three round buttons and the pause pill (about 90 px) become a bottom-edge tray with 130 to 150 px buttons (pounce, meow, photo, pause) and, for a second seat, a copy on the opposite edge turned 180 degrees. Mirrors for the left-handed setting already exist (`body.left-handed`).
- **Why better:** a 100 px circle in the lower right corner was made for a thumb. On a table the child's whole hand is near; bigger, nearer-the-edge buttons are easy for small hands and for the far side.
- **Touches:** `touchui.js` markup, `src/style.css` (`.tui-actions`, `.tui-pause`), `src/board/board.css`; walk HUD offsets that sit above the old cluster (`.hud-prompt`, `.hud-toasts` have bottom offsets keyed to it).
- **Risks:** many HUD rules in `style.css` are written against the old cluster's position; move them together. The corner map and objective stay at the top.

### 5.2 Radial menu where the finger is [M]
- **Child does:** touches and holds the cat (or an empty spot) and a ring of big choices blooms around the finger: meow, sit, photo, chat, pounce, call. A flick toward one chooses it.
- **Why better:** the menu comes to the hand instead of the hand going to the menu; it also faces whoever called it (the ring is symmetrical, so there is no upside-down side).
- **Touches:** a radial widget module; `chatwheel.js` (the co-walk chat tray is the nearest existing pattern: a list of curated phrases), `touchui.js`.
- **Risks:** a hold on the cat collides with petting (2.4); decide: tap on the cat opens the ring, stroking pets. Keep the ring to 5 items.

### 5.3 The home screen and sheets for a table [M]
- **Child does:** the home screen ("Change place", the dressing room, settings, the journal) uses full-width big cards, a *drag to spin* hero cat (the dressing-room spin, `spin.js`, already drags) and a world map the whole size of the glass that two hands can pan and zoom.
- **Why better:** these are the places a child spends the most time looking at the screen from the side; the existing sheets are phone-shaped lists with a Back in the top left (where the Board profile switcher sits: see `board.css`).
- **Touches:** `src/ui/homebase.js` (about 2900 lines; large), `dressingroom*.js`, `mappan.js`, `src/tv/tv.css`, `board.css`. The world map is already 1 SVG with pinch pan.
- **Risks:** `homebase.js` is a big file under the file-size gate (`npm run filesize`); put changes in new modules and CSS, not inline growth.

### 5.4 Per-seat prompt and goal [M]
- **Child does:** each seat's tray (3.1) shows the prompt pill for *its* steerer (the "E: greet" bubble) and the goal line turned toward that seat; toasts that are for everyone stay central.
- **Why better:** the text faces the person it is for.
- **Touches:** the same seat layer; `src/ui/hud.js`, `splithud.js` (reuse how per-half toasts already move into the owning side).
- **Risks:** the HUD is one tree; duplicating it for 4 seats invites bugs. Support 2 opposite seats first.

### 5.5 Text rules [S]
- Raise the minimum text to about 28 px for things children need to read; keep a 45 px minimum target; avoid thin fonts; test from 1.5 m and from the long edge (the Board plan already suggested this). A per-seat "turn the text to me" button on central cards (story, tally, pause) for kids at the far edge, using `html.flipped` as the model but local to the card.

---

## What this needs first (shared pieces, in build order)
1. `screenToGround` and `catToScreen` helpers plus a hit-test over critters, cats, people, props (pure, tested).
2. A Board "controls" setting (Finger leads / Joystick / Both) and a bigger tap size (about 24 px) for Board only.
3. A route follower (walk to a point, stalk speed, cancel on any input).
4. A small ping/ring effect (for taps, spots, and the spotter).
Everything else is built on those four.

## Recommended first slice (all behind a Board-only flag, no save change)

| # | Idea | Size | Why in the slice |
|---|------|------|------------------|
| 1 | **1.1 Finger leads** (hold anywhere; joystick kept as an option) | S to M | Directly answers "the joystick is small": needs no ground picking, reuses `setTouchMove` |
| 2 | **1.2 Tap to walk there** (open ground first, "can't reach" shrug elsewhere) | M | The "tap anywhere" the owner asked about; builds the shared helpers |
| 3 | **2.1 / 2.2 Tap a critter to stalk, tap a cat or person to greet** (+ 1.6 long-press ping) | M | The world becomes touchable; same hit test; helps a younger child most |
| 4 | **5.1 Big edge tray** (and a mirrored copy on the far edge) | S to M | Removes the small-button problem now; first step toward seats |
| 5 | **4.1 Cat toy piece** (any piece on the glass, behind "pieces detected") | M | One cheap, optional piece idea using the owner's Arcade set, reusing 1.2; tested on the console with the younger child |

Add **3.2 "One steers, one helps"** as the sixth item if the children like 1.1 and 2.x: it costs little because it is the same pings and hit test with a second finger, and needs one cat only. Also include 1.4 (two fingers anywhere zoom/turn, edge drag orbit) because finger-leads takes over the one-finger drag.

Rough order: helpers and setting, then 1.1, then 1.2 and the tray, then 2.x, then the piece last. A first console test after step 1.1 is worth more than finishing the list.

## Later list
- 2.4 Pet the cat (pure delight first, no reward), 2.3 yarn flick, 2.5 rub to dig and pinch to pick up.
- 1.3 Draw a path, 1.5 Flick to pounce.
- 5.2 Radial menu, 5.3 home-screen and map for a table, 5.4 per-seat prompts.
- 3.1 Seats and trays for 2 to 4, 3.4 split goals, 3.5 turn-taking mini-games.
- 4.2 Coloured piece per child, 4.3 pieces as things, 4.4 piece on the world map.
- 3.3 Table view camera, then 4.5 the piece as the cat (only once a top-down view exists).
- 3.6 Two cats on Board (needs the owner's reversal of the 2026-12-05 decision).

## Questions for the owner
1. Where do the children sit: one long edge together, or opposite each other? (Decides how much of group 3 is worth building.)
2. Should the Board default to Finger leads, with the joystick one tap away in Settings?
3. Is a pure-delight petting (no paws, no stats) enough for 2.4, or should petting earn something (which becomes a save and progression question for you to approve)?
4. Is the table view (3.3) worth an experiment on one place, given nothing automatic can check how it looks?
5. Do you want to look at the Board shop for any other piece set before piece ideas go beyond the Arcade set?

## Sources
- Repo: `docs/board/2026-12-05-board-native-plan.md`; `src/board/` (`boot.js`, `board.css`, `stuck.js`, `touchpath.js`); `src/touchinput.js`; `src/ui/touchui.js`; `src/player.js`; `src/pathfind.js`; `src/game/interactions.js`; `src/coop/` and `splithud.js`; `docs/split-screen-s0.md`.
- Board SDK typings and guide: `node_modules/@board.fun/web-sdk/dist/input.d.ts`, `AGENTS.md`.
- Board developer docs: https://docs.dev.board.fun/learn/pieces , https://docs.dev.board.fun/learn/touch-system , https://docs.dev.board.fun/guides/piece-interaction-design , https://docs.dev.board.fun/great-games-for-board
- Press and reviews: https://thetabletopfamily.com/board-tabletop-console-review/ , https://www.creativebloq.com/deals/this-tabletop-console-brings-family-game-night-back-and-it-just-got-usd60-cheaper , https://www.fastcompany.com/91445287/board-game-and-video-console (piece counts differ across sources: 41 vs 49).

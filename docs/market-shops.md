# Market shops (owner idea, 2026-12-10)

> "In market square cat should be able to enter a few shops."

Behind `?shops=1`, off for players until the owner has seen it. Three shops on the Market Square's north row of town fronts. She
walks onto a doormat, is put down inside a small room, can walk about in it, and walks out again by the room's own door.
No buying, no paws, **no save change**, nothing stored.

_Checked against the code and `test/marketshops.test.js` on 2026-12-17: every sentence below still holds, except the co-walk line, which no code or test shows._

## Which shops, and why these

| Shop | Door (x on the north row) | Why | What there is to do |
|---|---|---|---|
| **The Bakery** | -8, by the baker's stall | the square already smells of it (the owl on its roof, the bells) | the baker waves hello; a brick oven whose mouth glows warmer while she rests on the cushion in front of it (the warm ledge to nap on); loaves on the counter and shelves |
| **Wool and Toys** | -14.5, by the toy stall | the toy stall's yarn basket and pull-along toy are the square's best cat toys, so the shop is a cat's dream | four balls of wool on the floor that roll where she pushes them and bounce off the walls and counter; a basket of wool; the keeper waves |
| **Cheese and Cream** (the dairy) | 9.5, by the cheese stall | the one "more that suits the street": the cheese and milk stalls are the square's, and a dairy is the most cat-shaped shop there is | a basket by the sunny window to nap in; churns by the counter; the keeper waves |

Every shop also has a **bell over the door** that rings and swings when she comes in and goes out. Each keeper is the same figure as
the stallholder of the matching stall (`marketFigure`, `TRADE_DRESS` baker, toys, cheese), so they are as good as the best people in the game.

## How it works

- **Doors.** Each door is a painted bay laid over the town front (`drawFront`): a lit window either side with goods on the sill, an open door,
  a striped awning, a sign with a picture (a loaf, a ball of wool, a cheese; no letters), a lantern, a step and a doormat. The mat is the
  door's zone: standing on it (on the cobbles, not perched, not in the air) takes her in. There is no button: a doorway is walked through.
- **Rooms** (`drawRoom`) stand in a row far north of the square, past the far town's ring (z -130), so nothing of the square overlaps one.
  A room is **built the first time she comes within 9 m of its door and drawn only while she is inside**. The whole of it is in one lazy
  chunk (`src/world/marketshops.js`, fetched with the Market's stages only when `?shops=1` is in the address): nothing is added to the
  start-up download, the square's own chunk is unchanged, and with the switch off nothing of it exists.
- **Inside**, the record's `bounds` and `colliders` (which the walk reads every frame) are the room's; they are put back, the same
  objects, when she leaves or the walk ends. What took a copy at the start (the strays, the clan cats) keeps the square's.
- **The camera** is the part that must not fail. The player places the follow camera from her spot and cannot see walls. So the shops'
  life, which runs after the player in the frame, shrinks the camera's offset along its own line until it is inside the room
  (`camScale`), keeps it between 1.7 and 2.5 m above her, and looks at her. Three walls are full height and solid boxes (seen from
  outside they are walls, never a hole); the **south wall is knee-high** (the den's rule: the follow camera sits behind her), so the
  camera may stand over it and she is never behind a wall's blank face. The room is open at the top.
- **Light.** No new light is added (a light changes every material's shader): the room is lit by the sun and sky as the square is; the
  lamp, window and oven are glowing materials.

## What is not done, on purpose

- No buying, no paws, nothing saved: the save format is untouched.
- In a co-walk a partner who has not got `?shops=1` sees her cat vanish to the far north and appear again; no shops for two yet.
- No fade or sound for the door but the bell (the walk has no fade hook an area can call).
- Dusk and night: the doorways glow the same all day; the rooms are lit as the sun is.
- Strays and clan cats stay in the square; none follows her in.
- Swift/Android: the flag is in `features/editions.json` as `flag` for the web-based editions, `missing` for Swift.

## Where things are

`src/world/marketshopsplan.js` (the plan, pure), `marketshopsparts.js` (the drawing), `marketshops.js` (the live), the hook in
`marketstages.js` / `marketstagelife.js`, `test/marketshops.test.js`, pictures with `tools/verify/market-shops.html` and `market-shops-shot.mjs`.

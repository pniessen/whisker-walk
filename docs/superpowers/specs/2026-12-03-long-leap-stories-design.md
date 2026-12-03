# Long Leap stories: Pebble on Gull Rock, and the magpie's stash (Task 8 redesign)

Status: draft for the owner's approval, 2026-12-03. This replaces Task 8 of `docs/superpowers/plans/2026-12-03-skill-trials.md` and §3.1 and §3.6 of the skill-trials design. Tasks 1–7 (the trial core) are being built in a cloud session on branch `skill-trials-design`.

## Why

The owner asked: "But how are we making the Long Leap trial serve the story?" In the first design it didn't. A pigeon dropping something shiny was a small want, not a story. Stories lead and skills serve them, so each trial must be the way through a story's crisis, and passing it must end in the Long Leap as that story's climax (the plan's amendment: the course ends at `finale.gap`).

Guidance follows the agreed rules (the standard is being written as `docs/guidance.md`):
- want before path, path before help, help before words;
- a short preview card at the start of a walk is welcome;
- no in-walk cue toasts.

## Story 1: Pebble on Gull Rock (Lighthouse Point), the lead story

### What exists
- The keeper's cat (a ginger tabby, "Biscuit" until the owner's daughter picks a name) paces on the cottage porch, looking at the shore.
- Her kitten Pebble (grey, small) hides in one of three places: a pool ledge, the cave's back nook, or beside the upturned boat.
- A paw-print trail leads the last few metres to her, and she mews when the cat is near.
- When found, Pebble follows the cat home, and the job pays.

See `src/world/lighthousecats.js` and `KITTEN_SPOTS` in `src/world/lighthouseplan.js`.

### The new chapter
It plays once per save. It comes on the first Lighthouse walk after the kitten job has been done at least **twice**, so the child already knows and likes Pebble.

| Step | What happens | How the child knows (layer) |
|---|---|---|
| 1. Something's wrong | Biscuit isn't on the porch. She paces at the plateau's **west lip** above the sea, looking out and calling. | The preview card: "Pebble has gone exploring again… but Biscuit looks worried." (start card). Biscuit acting it out (layer 1). |
| 2. Where is she? | Pebble's paw prints run from the porch to the west lip and stop at the edge. A thin mew comes from **Gull Rock**, where Pebble sits, small and grey among the gulls, safe on the flat top. | The trail (layer 2), the sound from that direction (layer 2), Pebble visible (layer 1). |
| 3. Too far | At the long gap's chalk ring the cat crouches, looks across and backs off. The 🏹 badge shows on the ring. | The cat's own look (layer 3) and the badge (the visual language). |
| 4. Practice | The Pinnacle, the nearer stack, has the base leap. Biscuit moves to watch the Pinnacle's chalk ring, as if to say "try that one". Each leap there fills the bar. | Biscuit's gaze (layer 1); the bar filling in the Skills tab. |
| 5. The trial is the rescue | When the bar is full: "🏹 Level up Long Leap now?" The course runs up the stair, round the windy railing, down the drop, past the gulls, across the Pinnacle between waves, and to the long gap's ring. | The pop-up (the one sanctioned bit of text: it's a choice), then hoops and hazards. |
| 6. The climax | Passing grants Long Leap, and the cat leaps to Gull Rock at once (`finale.gap: 'long-gull-out'`). Pebble runs to her. | — |
| 7. Home | The cat picks Pebble up by the scruff, the way a mother cat carries a kitten, using the existing carry (`src/carry.js`), and leaps back. Biscuit meets them at the lip, purrs and grooms Pebble. Pebble goes in, and the job pays a special "Gull Rock rescue" award. | Biscuit waiting at the lip (layer 1). |
| 8. After | Gull Rock stays open. The gull's nest there has a find (an old brass compass, say). On later walks, the kitten job's hiding places stay as they are, and Pebble never strands herself again. | — |

**If the child leaves before rescuing Pebble,** Pebble waits on Gull Rock on the next walk, safe, curled up asleep in the sun, with Biscuit watching from the lip. Nothing bad happens, and nothing is sad or scary: she's stuck, not in danger.

**If the child already holds Long Leap** (from the Rooftops, or kept from before), steps 3–5 are skipped. She sees Pebble, leaps, and carries her home. The story still plays.

## Story 2: the magpie's stash (the Rooftops)

The Rooftops has no story today. It has a guide pigeon that leads first-time children over plank 3, a pigeon loft, six finds, and the lantern roof, which only Long Leap reaches and which is empty.

| Step | What happens | How the child knows (layer) |
|---|---|---|
| 1. The theft | The first time she reaches the warehouse roof by the pigeon loft, a magpie (black and white, long tail) lands on the loft, snatches **the loft's little brass bell** and flaps off over the roofs. The pigeons burst up and the guide pigeon chases it a little way, then gives up and sits on the loft roof, fluffed and sad. | Acted out (layer 1). The new preview card for the Rooftops after this: "A magpie stole the pigeons' bell!" (start card). |
| 2. The stash | The magpie lands on the **lantern roof**, where its untidy stick nest glitters with shiny things: buttons, foil, a key, and the bell. It chatters and the bell tinkles. | Seen and heard from the warehouse roof (layers 1 and 2). |
| 3. Too far | At the long gap's lip (`long-lantern`) the cat crouches, looks across and backs off, and the 🏹 badge shows. | The cat's look (layer 3), the badge. |
| 4. Practice | The guide pigeon hops from gap to gap along the leaps she can make, looking back at her. Leaps fill the bar. | The pigeon leading (layer 2). |
| 5. The trial is the chase | "🏹 Level up Long Leap now?" The magpie flies a loop ahead of her along the course, landing at the hoops, so the hoops are where it lands. Hazards: a dozing cat on a sill, washing flapping over a gap, the pigeons scattering on a landing. | Hoops and the magpie ahead (layer 2). |
| 6. The climax | Pass → Long Leap → the leap onto the lantern roof (`finale.gap: 'long-lantern'`). The magpie squawks and flaps off. | — |
| 7. Home | She picks up the bell (carry) and brings it back to the loft. The pigeons settle, the guide pigeon bows, and the bell rings. A special award. | The loft visible from the lantern roof (layer 1). |
| 8. After | The stash keeps its other treasures: a new **golden mouse**, a find-only **outfit** (the "Magpie's Treasure" collar charm: a little brass bell) and the **view** over the town. The magpie sometimes lands near her on later walks, cheeky but friendly. | — |

## Shared rules
- **Each story plays once per save.** The trial machinery (Tasks 1–7) is shared. Whichever story's trial she passes first earns Long Leap. The other story then skips its practice and trial and goes straight to the leap.
- **Passing a trial for a story** runs the course's finale leap into that story's step 6.
- **Saved state:** one small record per story, `state.lightstory = { pebble: 0 | 1 | 2 }` and `state.roofstory = { magpie: 0 | 1 | 2 }`. 0 means not started, 1 means started (the want is shown), 2 means done. Merging takes the larger number.
  - These are additive save fields, on the owner's approval list before merge, together with `trialRule`.
  - The step within a walk (seen the trail, at the lip) is not saved. Each walk starts the story again from "started".
- **New things:** the magpie (a critter with a perch-to-perch flight, reusing the Greenhouse magpie's look from `src/world/greenhouseliving.js`), the nest prop, the bell prop, and Pebble on Gull Rock. All are lazy, in the trial or place chunks, with no start-up cost.
- **Words:** the preview-card lines and the award lines go in both word sets. The words contain no step-by-step directions.
- **Ordinary walks after the stories** are as today, plus the open spots.

## Questions for the owner
1. **Pebble stuck on Gull Rock across walks** (safe, asleep in the sun, Biscuit watching): fine for the 9-year-old? Or should she only get stuck on a walk where the child can rescue her that same walk?
2. **What the magpie steals:** the loft's little brass bell (my pick, because it rings when it's home), or something else?
3. **Biscuit's real name** is still waiting on your daughter. Ask her now? The Gull Rock story makes Biscuit a main character.

## Replaces Task 8 with
- **8a:** the Pebble chapter (state, steps 1–8, Biscuit's and Pebble's new behaviours, the scruff carry, the award, the nest find).
- **8b:** the magpie story (state, steps 1–8, the magpie critter, nest and bell props, the golden mouse, the outfit, the scenic).
- **8c:** the 🏹 badges, the Skills-tab ready line, the "Needs 🏹 Long Leap" look prompt, the preview-card lines, and the reachability exceptions (as in the old Task 8).

Each task has its own tests: one walk through every step with a stand-in cat; leaving and coming back; the skill already held; and both stories in either order.

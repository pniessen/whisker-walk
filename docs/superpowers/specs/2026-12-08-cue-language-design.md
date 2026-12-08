# Cue language: one look, one meaning (DRAFT for the owner, 2026-12-08)

## Why

The owner saw gold stars beside his cat on the Fairground and could not tell what they meant. They were the juggler's
lost pin: a place job saying "pick this up". The fair also scatters the same kind of star as decoration, and other places use
near-identical gold for "next goal", "a find" or "a race". A survey of the code (2026-12-08) found:

- six slightly different golds for "pick this up", each built separately;
- two different "official job colours" in the jobs kit itself (`src/jobs/fx.js` 0xffe08a, `src/jobs/sparkle.js` 0xfff2c8);
- a light pillar that means "go here" in jobs, "always-on goal" on the Moon, and "for six seconds after a meow" in the Reef and the Crystal Cave;
- decoration (fair sparkles, sun glints, the Unicorn's halo) drawn in the same star shape and gold as real cues;
- no minimap mark for jobs, stories or finds.

A child should learn each mark once, anywhere in the game, and trust it everywhere after that. This page fixes the *look*
of each mark. *When* help fires (waiting, escalating, one voice at a time) is already set out in the strategy review
(`docs/game-strategy-review-2026-12.md`, section 2.5); this page does not change it.

## The marks (one meaning each)

| Mark | Means | Look | Never used for |
|---|---|---|---|
| **Twinkle** | "This is something you can take or use." A job item, a find, an errand prize, a found outfit, a collectible. | One four-point star, warm gold (one colour, `CUE.take`), slow twinkle, upright to the camera, seen from about 20 m. Fades once it is taken. | Decoration, scenery, weather, celebrations. |
| **Pillar** | "Go here." The one place the open step wants her to reach. | A soft column of light in the same warm gold, fading as she gets close. **At most one in view.** | A game piece (the memory game's coloured columns get a different shape). |
| **Call rings** | "Someone is calling you." A character or animal wants her attention. | Pale rings spreading on the ground from the caller, with the caller's sound, every few seconds. | A goal on the ground with nobody there. |
| **Paw trail** | "Follow this." Asked for with a sniff or a meow, or laid by the guided first walk. | Paw prints in **one** colour for every trail (today there are yellow, violet and turquoise ones). | Decoration. |
| **Map pin** | "Your current goal is here." | One pin on the minimap, whatever system the goal comes from: a job, a story, a quest or a race. | Places she has finished. |
| **Celebration** | "You did it." | Confetti or burst, white and many colours, short, **never gold four-point stars**. | Anything still to do. |

**Decoration rule.** Nothing that is only for looks uses the Twinkle star or the cue gold. Fair sparkles, sun glints, the
Unicorn's halo, fireflies and festival bursts become round, white or many-coloured, and they never sit still on the ground.

**Words.** Toasts keep their job (the preview card, what characters say, one line, no routes). They are not a mark here.
A toast never tells her where to go; the marks do.

**Goal lines and arrows** in the Moon, the Reef, the Crystal Cave and the Greenhouse stay for now (the owner's decision).
Their ground rings become the Pillar, so the meaning matches everywhere else.

## How it gets built

- **One small shared module**, `src/cues.js`, in the start-up code: the palette (`CUE.take`, `CUE.go`, `CUE.call`,
  `CUE.trail`) and the four builders (twinkle, pillar, rings, trail). It is small (estimated 2-3 kB) and stays inside the start-up
  budget, so stories and areas can import it without breaking the jobs chunk's size ceiling. That ceiling is why each
  system built its own copy.
- **One pass per system**, each its own small pull request, behind `?cues=1` until the owner has seen pictures:
  jobs kit, then finds (Reef, Crystal, Market, Greenhouse, found outfits, errands), then goal places, then decoration, then
  the minimap pin. When every pass has landed, the flag goes on and the old constants go.
- **A test** stops new code from using the cue colours outside `src/cues.js`.
- No save change. No new words.

## Open for the owner

1. **The pillar's role.** Draft: always on for the current step. The strategy review would rather show it only as help (after a
   second ask). Which?
2. **One trail colour**, or keep the violet quest trail distinct from the yellow sniff trail?
3. **The minimap pin**: show it in every place, or only while a job or story is open?

The pictures with this draft show today's marks and the proposed ones, side by side, in the same spots.

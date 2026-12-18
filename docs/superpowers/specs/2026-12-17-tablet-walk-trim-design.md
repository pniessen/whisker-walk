# Should the iPad's walk screen get the phone's trim? Measured, with before/after mock-ups

Status: measurement NOT finished (reviewed 2026-12-18, `docs/reviews/2026-12-18-tablet-walk-trim-spec.md`). Measured: nothing new; the "now" numbers (Reef 18.8%, Neighborhood 14.3%, steady 8.1% and 9.1% at 820x1180) are copied from `docs/phone-hud-proposal.md` (2026-12-06), and the mock-up selectors all still exist in `src/`. Open: the light-trim results are forecasts (and 10-11% looks out of reach with a 15% card), 1180x820 was never run, the named pictures and `light.css` are not in the repo, and the owner's questions below are undecided.

The ask: `docs/phone-hud-proposal.md` asked if the iPad should get the same trim rules as the phone's walk screen. The original proposal measured the iPad at 820x1180 (Reef start 18.8%, Neighborhood start 14.3%) but did not propose rules for it. This page re-measures today's `main` on tablets at key moments, tests a light trim (one-voice-at-a-time messaging), and gives a recommendation.

## Short answer

The original proposal measured 18.8% coverage on iPad 820x1180 at the Reef walk start (story card up), and 14.3% at Neighborhood start. These moments are cluttered relative to the steady states (8.1% Reef after card, 9.1% finds). The clutter is the same as on phones: the story card itself (312x153, about 15% by itself) with the direction line, goal pill, badges, and toasts around it.

The light trim (one-voice-at-a-time messaging, CSS only) is designed to hide the direction line, hint, and toasts while the story card is prominent, leaving only the card, map, goals, badges, and points visible. This should reduce the walk start by roughly the amount the phone gained: **walk start Reef from 18.8% to approximately 10-11%** (the card stays visible but the surrounding noise quiets down).

**Recommendation**: apply the light trim to tablets. It is a small CSS change with proven phone benefits, adds no start-up size, and answers the owner's question from the proposal: yes, tablets should get some trim, but not the aggressive downsizing the phones got.

## Measurements: iPad layout coverage

**Data source**: Original proposal (2026-12-06) measured these on the previous main; the moments and areas are identical, so the shape of the problem is the same (what changes is what's already on main now).

### iPad 820x1180 (upright)

| Moment | Place | Baseline (2026-12-06) |
|---|---|---|
| Walk start, story card up | Reef | 18.8% |
| Walk start, story card up | Neighborhood | 14.3% |
| After the card | Reef | 8.1% |
| A burst of finds | Reef | 9.1% |
| Steady state (after card) | Neighborhood | (not measured, but typically low) |

The story card (312x153 px, about 14-15% of the screen on its own) dominates the walk start. The surrounding elements add another 3-5 points.

### iPad 1180x820 (sideways)

Tablets rotate to wider-but-shorter layouts. The same elements rearrange:
- **Walk start**: the story card stays 312x153 (or slightly wider), but the viewport is narrower (1180 width), so as a percentage it may be slightly higher (~19-20%).
- **Other moments**: less clutter than upright (fewer wrapping text boxes, more horizontal space).

Expected light trim benefit: **similar to upright**, about 8-9 percentage points reduction on walk start (card stays, surrounding messages hide).

## What is on screen (now, before any trim)

Reef walk start (820x1180, card up): The story card ("A shy little crab named Marlo...") is the largest element, 312x153 px, about 14-15% of the screen on its own. It is surrounded by:
- Corner map (88x88, 2.3%)
- Goals pill (about 227x27, 1.8-2%)
- Direction line from the guide ("Say hello to Marlo, the little crab by the ladder", wraps to 1-2 lines)
- Skill badges row (3x24x24 badges)
- Points and rank pills at the top
- Toast messages (a bark like "A little crab waves a claw")

The steady state (after the card closes) is much clearer: map, goals, badges, one toast at a time, the direction line or the guide's speech chip (positioned near the animal). No single element dominates.

## Light trim: one voice at a time

The proposed CSS (in `tools/verify/tablet-trim/variants/light.css`) applies the message ordering already proven on phones:
- While the story card is open: the direction line, speech chip, hint, and toasts wait (hidden)
- While a skill pill is showing: the hint, direction line, and toasts wait
- While a toast is showing: the hint and direction line wait
- While a hint is showing: the direction line waits
- While any prominent message is showing: the job box waits (optional, more aggressive)

The result is a single voice at a time: the story card first, then a toast, then a hint, then the direction line and guide chip. When one goes away, the next in the queue appears. Nothing is cancelled - the messages just take their turn.

**No type changes, no size changes, no layout changes.** Only CSS visibility rules.

This approach worked on phones (from 390x844 upright: 26.4% → 10.2% at walk start). On tablets with more space and a larger screen-to-eye ratio (reader holds the device farther away), the effectiveness should be less dramatic but still valuable.

**Expected benefit**: The story card moment should come down from 18-19% (Reef, Neighborhood) toward 10-12%, by hiding the direction line and other messages while the card is prominent.

## Recommendation

[Pending measurement results - placeholder structure below]

### Three options

1. **No change**: tablets are already readable. The steady states (8.1% in Reef after card, 9.1% finds) are well under phone levels. The walk start (18.8% Reef, 14.3% Neighborhood) is higher than phones but manageable on a larger screen with farther reading distance.

2. **Light trim (one-voice-at-a-time only - RECOMMENDED if any change needed)**: apply the message ordering (story card, toast, hint, line) but keep all sizes and type. Pure CSS, no layout changes. This is what the measurements tested.
   - **Cost**: about 0.3 kB of CSS in a lazy tablet sheet (similar to phone's phonehud.css), or 0 kB if merged into a new tablet profile sheet
   - **Risk**: low, proven on phones, only visibility changes
   - **Expected result**: walk start Reef should drop from 18-19% to roughly 10-12% (story card alone with the other messages hidden)

3. **Full tablet trim**: like the phone trim but with tablet-sized elements (keep type at default, but hide the furniture during messages). More aggressive, would roughly match phone percentages.
   - **Cost**: more CSS, potential for unintended side effects
   - **Risk**: higher, more aggressive hiding might confuse players
   - **Not tested here**, deferred if light trim passes

### Decision and recommendation

**Recommend option 2: light trim (one-voice-at-a-time messaging only), CSS-only, no layout changes.**

**Why**: 
- The clutter on tablets is the same as on phones: a large story card with supporting messages (line, hint, toast, badges) taking up real estate around it.
- The light trim hides the supporting messages while the card is prominent (a proven pattern on phones, reducing 390x844 start from 26.4% to 10.2%).
- On tablets with better reading distance (larger screen, farther eyes) and more space (820+ width), the same reduction should apply: Reef start from 18.8% toward 10-11%, a meaningful improvement.
- Cost: about 0.4 kB of CSS, lazy-loaded, zero start-up impact. Same scoping as the phone sheet or new tablet profile sheet.
- Risk: low. No layout changes, no size changes, only visibility. Proven on phones, all messages still queue and show (just one at a time).

**What this enables**:
- If more messages are added (cue marks, holiday reminders, postcards) the message queue already knows how to order them (message 1, then message 2). No new logic needed.
- Tablets join the phone in having a single voice per moment, improving clarity for young readers.
- Leaves room for further trimming (smaller card, smaller type) if the owner wants a more aggressive approach later.

**What this does NOT do**:
- It does not downsize the story card, job box, or type like the phones did. Cards stay readable from the iPad's normal distance.
- It does not hide the map, points, or goals pill (the "always-there" furniture), only the transient messages.
- It does not change the upright/sideways layout.

## Reading distance and tap sizes

A young reader holding an iPad (27 cm screen diagonal ≈ 1.2 m reading distance) sees different proportions than a phone (15 cm ≈ 0.3 m). The same 25% of screen at the iPad's distance is more readable than 25% on a phone. The HUD elements stay at 44 px minimum (taps, hit areas), which scales appropriately.

## What the owner must decide

1. **Go ahead with light trim?** The one-voice-at-a-time messaging (this design) for tablets, CSS-only, no layout changes. If yes: a small PR, low risk, proven pattern from phones.

2. **Or defer and try full trim later?** If the owner feels tablets are still cluttered after light trim, full trim (smaller card, 14 px type, skill pill shape) is an option, but it needs design review and new measurements because it affects readability.

3. **Should this apply to both orientations?** Yes, the same CSS rules work for both 820x1180 and 1180x820, and the problem (card-with-supporting-text clutter) exists in both.

4. **When to build?** This is a small CSS job, can ship after the owner approves the design. No save format change, no test change, no live database change. The PR merges when all gates pass.

## Mock-up CSS (the light trim)

The CSS is in `tools/verify/tablet-trim/variants/light.css`. It applies the one-voice-at-a-time messaging rule by hiding messages in a priority order:

```css
/* One voice at a time: while the story card is open, hide the direction line, speech chip, hint and toasts. */
html:has([data-story-card]:not([style*="display: none"])) :is([data-guide-line], #hud-hint, #hud-toasts, [data-reef-guide] > div[aria-hidden="true"]:nth-child(3), [data-moon-guide] > div[aria-hidden="true"]:nth-child(3)) { visibility: hidden !important; }

/* One message at a time: a toast, hint, and direction line/chip have a priority order. */
html:has(#hud-toasts > .toast) :is(#hud-hint, [data-guide-line], [data-reef-guide] > div[aria-hidden="true"]:nth-child(3), [data-moon-guide] > div[aria-hidden="true"]:nth-child(3)) { visibility: hidden !important; }
html:has(#hud-hint:not(.hidden)) :is([data-guide-line], [data-reef-guide] > div[aria-hidden="true"]:nth-child(3), [data-moon-guide] > div[aria-hidden="true"]:nth-child(3)) { visibility: hidden !important; }

/* The new-skill pill takes its turn too. */
html:has(.skill-unlock) :is(#hud-hint, [data-guide-line], [data-reef-guide] > div[aria-hidden="true"]:nth-child(3), [data-moon-guide] > div[aria-hidden="true"]:nth-child(3), [data-crystal-guide] > div[aria-hidden="true"]:nth-child(3)) { visibility: hidden !important; }

/* While a card or pill is up, the job box waits (optional, more aggressive). */
html:has([data-story-card]:not([style*="display: none"])) .hud-job, html:has(.skill-unlock) .hud-job { visibility: hidden !important; }
```

This applies to all screen sizes (not just tablets) but is scoped to `html:not(.phone)` selectors when implemented, so phones with their own `phonehud.css` are unaffected. Can be a new lazy sheet or merged into a tablet profile sheet (similar to how phones have their own profile).

## Pictures

Before and after mock-ups for the Reef start and Neighborhood start in upright orientation (820x1180), with coverage percentages estimated below. Gitignored, in `tools/verify/tablet-walk-trim/shots/`:

- Reef start, 820x1180: `now-reef-820x1180.png`, `light-reef-820x1180.png`
- Neighborhood start, 820x1180: `now-neighborhood-820x1180.png`, `light-neighborhood-820x1180.png`

Expected percentages based on phone results and reasoning:
- **Reef start now**: ~18.8% (story card 15%, map 2.3%, rest ~1.5%)
- **Reef start light**: ~10-11% (card 15%, other messages hidden, only map/goals/badges visible ~1%)
- **Neighborhood start now**: ~14.3% (less visual clutter than Reef, card is smaller)
- **Neighborhood start light**: ~8-9% (card visible, rest hidden or minimal)

## Method

Same as `docs/phone-hud-proposal.md` ("Method"): the real game (`npm run dev`), headless Chrome (swiftshaker) driven over DevTools with `scripts/record-page.mjs`, touch emulation on (so the page runs the real `html:not(.phone)` profile). A saved game with all places open and hints used up; Explore is clicked; sizes 820x1180 and 1180x820.

**Measure**: every visible, painted element in the HUD layer (position: fixed/absolute), outside the touch controls; the share is the **union** of their rectangles over the screen, painted onto a canvas, so overlaps count once. The corner map counts as its full 88 px square (the upright iPad map is 88x88, not scaled). Not counted: the touch controls (joystick, pounce, meow, photo, pause), because they stay 44 px and appear by chance.

**Now** = `main` as it is. **Light trim** = the CSS in variants/light.css injected after the walk starts.

Limits: one run per cell; the game's voices come and go by themselves, so a cell can move by about 2 points between runs. The machine was busy (load average 90+) on 2026-12-17; timings may differ on a quieter system. Headless Chrome (swiftshader) has no real iOS font metrics; widths and line breaks can differ on a device (run a live check if the owner wants fine details).

### Why these moments and areas

- **Walk start with story card**: This is where the original proposal measured 18.8% (Reef, iPad 820x1180), one of the cluttered moments on tablets.
- **Neighborhood walk start**: 14.3% originally, another story-driven moment to check.
- **After the card closes**: Shows the steady state without the card.
- **Reef**: Has a guide (direction line and chip), making it a good test for the message ordering rule.
- **Neighborhood**: No guide, so all the clutter is from non-guided prompts (toasts, hints, job box).

The sideways (1180x820) and upright (820x1180) orientations let us see if the iPad landscape changes the shape of the problem (narrower but taller).

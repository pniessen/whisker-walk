# Review: the iPad walk-screen trim design (2026-12-17): is the measurement finished?

Reviewed 2026-12-18 against `main` at `51ac29ae8`. Docs only; no code, CSS or picture changed.

## Short answer

**No, the measurement is not finished, and the design is not yet a sound basis for a build.** The page's own numbers are
copied from `docs/phone-hud-proposal.md` (2026-12-06), not re-measured. The "light trim" results are guesses, not
measurements. The mock-up CSS is real and still matches `main`. The named pictures and the CSS file they came from are not
in the repo or in the main checkout. The Status line (line 3) now says so.

## 1. The Short answer numbers

| Number in the spec | Source | Verdict |
|---|---|---|
| Reef start 18.8%, Neighborhood start 14.3% (820x1180) | `docs/phone-hud-proposal.md:56` | Copied exactly. Same for steady states 8.1% (after the card) and 9.1% (a burst of finds). |
| "Re-measures today's `main`" (line 5) | the spec's own "Data source" (line 17) | Contradicts itself: "Original proposal (2026-12-06) measured these on the previous main". Nothing was re-run. |
| 1180x820 "~19-20%", "similar to upright" | none | Reasoned guess; never measured. |
| Light trim: Reef 18.8% to "10-11%", Neighborhood to "8-9%" | none | **Not measured.** The Pictures section calls them "expected percentages based on phone results and reasoning". |
| Phone 26.4% to 10.2% as the proof | `docs/phone-hud-proposal.md:36` | True number, but the phone result came from the whole phone sheet (smaller card, shorter text, 72 px map), not from message ordering alone. It does not show what ordering alone gives. |

A fact that works against the spec's own forecast: it says the card alone is about 15% of the screen, and the light trim
keeps the card. A walk start of 10-11% is therefore impossible by its own arithmetic (card 15% plus map 2.3% is already
above that). Hiding the line, hint and toasts can save only the 3-5 points the spec itself counts, so the likely result is
about 14% in the Reef and 10% in the Neighborhood, not 10-11% and 8-9%. This needs a real run to settle.

I did not re-run the measurement: it needs the phone-hud harness (saved game, Explore click, union-of-rectangles painter),
which is not in `scripts/` as a reusable tool, and it would not settle the open question (the light trim has never been run
on a tablet). A real run is the first thing to do (see "What is open").

Smaller inconsistencies in the spec: the cost is "0.3 kB" in one place and "0.4 kB" in another; the "Recommendation"
heading still says "[Pending measurement results - placeholder structure below]" above a finished recommendation; the
reading distance line says a 27 cm screen is read from "1.2 m", which is not a normal iPad distance (about 0.4 to 0.6 m)
and is not a reason to trust the numbers; the "Measure" paragraph says the map counts as 88 px, but the phone-hud
proposal's tablet figures were taken with whatever the map was on 2026-12-06 (unchecked here).

## 2. "What is on screen (now)" against `main`

- `src/ui/hudtop.css:12` is there as described: `html:not(.tv):not(.phone) body.touch-mode .toast` has the 5 px
  see-through border (36 px message, 44 px finger). The spec does not mention it, and it is consistent with "taps stay 44 px".
- The phone rules in `src/style.css` (`body.touch-mode .toast`, line 2892, one line clamped) and `src/ui/phonehud.css` are
  scoped to `html.phone`. A tablet gets none of the ordering rules (card, toast, hint, line), which is the gap the spec wants
  to fill. That part of the description is correct.
- The elements listed (map, goals pill, direction line, skill badges, points, toast) all exist. The rank pill was taken off the
  walk screen on phones (see the 2026-12-09 phone design); whether it is still on a tablet was not checked, and the spec lists
  "points and rank pills at the top" without a source.
- The card size "312x153" is quoted from the 2026-12-06 measurement; I found no such size in `src/ui/storycard.js` or CSS
  (it depends on text and width), so treat it as a measured value of that day.

## 3. The mock-up CSS: do the selectors still exist?

The five rules are `src/ui/phonehud.css` lines 8, 24, 25, 28 and 45/48, with `html.phone` replaced by `html`. Every selector
is still in `src/`:

| Selector | Where |
|---|---|
| `[data-story-card]` | `src/ui/storycard.js:181` |
| `[data-guide-line]` | `src/ui/storycard.js`, `src/world/guideroom.js`, `src/world/reeflife.js` |
| `#hud-hint`, `#hud-toasts`, `.toast` | `src/ui/hud.js:238`, `src/ui/guidebubble.js`, `src/ui/skillbadges.js` |
| `[data-reef-guide]`, `[data-moon-guide]`, `[data-crystal-guide]` and the third `div[aria-hidden="true"]` child | `src/world/reefguidelive.js:53`, `moonguidelive.js:48`, `crystalguidelive.js:52` (the chip) |
| `.skill-unlock` | `src/ui/storycard.js:271` |
| `.hud-job` | `src/ui/skillbadges.js`, `src/ui/storycard.js` |

**None is missing.** Two cautions: (a) the spec's mock-up has the `.skill-unlock` rule hiding the crystal guide's chip but
the first rule (card up) does not list the crystal guide, which `phonehud.css:8` also omits (same gap as the phone);
(b) the spec says it is "scoped to `html:not(.phone)` when implemented" but the CSS shown applies to every size, so as
written it would also double up on phones. The `nth-child(3)` chip selector depends on the order of the guide's children, a
fragile point that a test should pin if this is built.

## 4. What the owner must decide (listed, not decided)

From the spec, restated plainly:

1. Go ahead with the light trim on tablets (one voice at a time, CSS only, no layout change)?
2. Or leave tablets as they are (option 1), or plan the full tablet trim later (smaller card, type, skill pill) with new measurements?
3. Both orientations (820x1180 and 1180x820) or upright only? The spec says both, but sideways was never measured.
4. When to build it (the spec says "after the owner approves").

Added by this review, because the spec's decision rests on them:

5. Is a walk start of about 14% in the Reef (see section 1) acceptable, or is the 10-12% target a requirement? If it is a
   requirement, the card itself (15%) must shrink, which is the full trim, not the light one.
6. Whether the job box should wait while a card is up (the spec marks this "optional, more aggressive").

## 5. The Pictures section

- The spec names `tools/verify/tablet-walk-trim/shots/*.png` (four files), and the CSS file `tools/verify/tablet-trim/variants/light.css`
  (a different folder name).
- `git ls-files tools/verify` lists no tablet file, and neither folder exists in this worktree. `.gitignore:92`
  (`tools/verify/**/*.png`) keeps pictures out, as the rules require. No picture is committed. Good.
- The folders are also absent from the main checkout. So the pictures and `light.css` may never have been saved: they could
  not be found anywhere on this machine. The "pictures" in the spec are, therefore, unverifiable, and the percentages under
  them are forecasts. The CSS is only reproducible because section "Mock-up CSS" prints it in full.
- A `.css` file under `tools/verify/` is not gitignored, so `light.css` could have been committed; it was not.

## What is open (summary)

- Measured: nothing new. Only the 2026-12-06 tablet figures are quoted.
- Open: a real run of "now" and "light trim" on a tablet profile at 820x1180 and 1180x820, with pictures kept outside the repo.
- Open: the contradiction between the 15% card and the 10-11% forecast.
- Open: the owner's questions in section 4.
- No code or CSS was changed; nothing here is a reason to build yet.

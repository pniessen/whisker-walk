# Shop colours: the smallest safe design (2026-12-22)

A playtester asked for more to customise. This adds a colour, and a pattern where one makes sense, for each of the
bigger shop's 40 pieces (`SHOP_WEAR` in `src/shophook.js`). The save format does not change.

## What she can choose

- **Colour**: one of eight (`TINT_COLOURS` in `src/cat/shoptint.js`), or 0 for "as it came".
- **Pattern**: only on a body or neck piece (`PATTERN_SLOTS`). 0 is plain, 1 is stripes and 2 is two tones (a lighter lower half).
  A cap or a pair of boots is too small for a pattern to read, so those pieces only take a colour.

## Where it is kept

- One localStorage key, `whisker-walk-shop-tints`, holds `{ v: 1, t: { [id]: [colour, pattern] } }`.
- `sanitizeTints` keeps only `SHOP_WEAR` ids, colours 1–8, and patterns 0–2 where the piece takes one. Anything else
  is dropped, and a broken store reads as empty.
- **Not in the save**: the key is in `RESET_KEYS` (`src/savekeys.js`), not in `SAVE_KEYS`. It is per player, because
  `installPlayerStorage` scopes it. A fresh cat clears it. The cloud never sees it.
- Cat two on the couch wears from the same save, so the same pieces show in the same colours on both cats.

## How it is drawn

- `buildCat` and `buildChicken` end with `tintWorn(g, accessories)` (`src/shoptints.js`, in the start-up chunk, under 1 kB).
- Nothing changes unless all three hold: `?tints=1` (`TINTS_DEFAULT_ON = false`), the lazy shop kit has landed, and she has chosen something.
- The recolour (`tintPieces`, in the lazy kit) finds the piece's meshes by their `foundWear`, `hat` or `backItem` id. It then:
  - finds the piece's main colour family: the commonest hue bucket, with greys bucketed by lightness;
  - turns that family to the chosen hue, keeping each part's lightness so the shading stays;
  - leaves trims, buttons and eyes as they were.
- It clones the geometry or material before it writes, so pieces that share geometry are never changed.

## The switch

- `?tints=1` turns it on and `?tints=0` turns it off. It is listed in `features/editions.json` (`tints`).
- With the switch off, a cat's vertex colours are byte-identical to today (`test/shoptints.test.js`).

## Limits

- Colours are kept per device, so another device shows the pieces as they came. Carrying them in the save would need a
  new save format (24) and the owner's yes.
- The older 28 pieces are not tinted. Only the bigger shop's pieces are.
- There is no paid chance and no time pressure: choosing a colour costs nothing and can be changed at any time.

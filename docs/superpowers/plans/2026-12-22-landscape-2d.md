# Landscape map, slice 2: the 2-D map (plan, 2026-12-22)

Spec: `docs/superpowers/specs/2026-12-21-landscape-map-design.md` (sections 4, 5, 7, 8). Parent plan: `2026-12-21-landscape-map.md`.
Data: `src/mapregions.js` (slice 1, on `main`). Picture to match: `docs/pictures/landscape-map/map.jpg`.

**Goal.** With `?landscape=1`, Change place's flat map is the landscape map: one continent with coast, shallow water, region
colours that blend, mountain ranges with hill shading, rivers, the lake, roads, boats and paths, a name on every place that is on,
one badge per region from afar plus a World Tour badge. With the switch off, nothing changes (a test proves it).

## How it fits without growing start-up

- `src/ui/territorymap.js` (start-up): with the switch on, `renderWorldMapHtml` keeps the model and returns a small shell
  `<svg class="world-map" data-landscape>`; nothing else in start-up changes. `frameMap` (`mapframe.js`) leaves a shell alone.
- `src/ui/landscapemap.js` (new, lazy, reached only from `mappan.js` in the sheet kit): the model's places moved to `PLACES`,
  the SVG, the label layout, the region badges, the land picture (a small canvas painted once per page: colours and shading).
- `src/ui/landscapeframe.js` (new, lazy): the frame, region boxes, the start view and the tier scales for the new map.
- `src/ui/mappan.js`: when the map is a shell, fills it from the kept model, then pans in the new frame (world, land = one
  region, place = zoomed in); a badge tap or Enter flies to its region. Keyboard and pad as today (places are buttons).
- No import of `src/render/grass.js` or `src/world/natureplant.js`; `mapregions.js` is reached only from lazy code.

## What is drawn (bottom to top)

sea and its shallow band, the land picture clipped to the coast and islands, coast line, rivers and the lake, mountain marks
along `RANGES`, her board's lake, island, star, pond and bridge (moved as one group with the Woods, River and Pines), roads,
boats (dashed, over the sea), border paths (dotted), secret paths only once that secret place is on the map, beams as a short
glow above their host, places (a dot, an icon, a name with a pale plate), Peopleville's home marker and larger name, region
names, region badges (world tier), the World Tour badge in the south-east sea (opens the atlas through `tourSeam.open`).

Places not on in this game (not in the model) are not drawn, nor any road to them: never an open door. World Tour stops leave
the land. A secret place is drawn only once the model has it (walked once), as today.

## Tests first (`test/landscapemap.test.js`, `test/landscapeframe.test.js`)

1. Switch off: `renderWorldMapHtml` gives byte-for-byte today's string (compared with the flag forced off vs unset), and the
   model's places keep today's positions.
2. Switch on: the shell is returned; the lazy renderer puts every model place at its `PLACES` spot (town at `neighborhood`).
3. Every world the model can hold (all flags on) has a spot, or is a World Tour stop (and then is not drawn).
4. A place not in the model is not drawn and has no road; secret rows only when the secret place is in the model.
5. Names never overlap: with all 61 places shown, no two label boxes intersect, and no label covers another place's dot.
6. One region per phone screen: at the land tier on 390 x 844, each region's box fits the view; tap targets stay 44 px or more.
7. Badges: 8 region badges plus the balloon, each a keyboard button; the start view holds today's place.
8. The lazy chunk imports neither `grass.js` nor `natureplant.js` (read as source).

## Pictures (tools/verify/landscape-2d/, gitignored), at least two rounds

`tools/verify/landscape-2d-shot.mjs`: 1280x800, 1180x820, 390x844; the whole map and three regions (home, drylands, coast),
plus a contact sheet. Each round: open one sheet and one close view, name the worst fault, fix it.

## Gates

typecheck, typecheck:nia, anycheck, filesize, cycles, fnlength, lint, test:quick, build + headroom (start-up the same),
the full suite once at the end. No baseline changed.

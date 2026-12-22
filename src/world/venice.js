// =============================================================================
// VENICE (World Tour stop 1, slice 1: the place). A made-up canal town after Venice: the cat steps off the water bus onto a lagoon promenade, takes a lane over a hump bridge
// across the grand canal to a paved square with a bell tower, a domed front, an arcade and a winged cat on a column, and crosses the side canal to a glass workshop. This file
// holds the sky, the stone ground, the paths, the square and the water (waders get the shallows; the bridges and the jetty are dry decks); everything drawn on them is the lazy
// stage (venicestageb.js). Its catalog row, map place, gate and walk count are behind the switch (?venice=0 turns it off; src/venflag.js). Its life so far is the gondola ride (venicegondola.js, with the stage); pigeons flutter on the square (venicepigeons.js); the
// It is always a golden evening (veniceplan.js LOOK, LIGHT), and the far skyline, islands and sails are venicedistance.js's. The story is a later slice (docs/research/2026-12-08-world-landmarks-pack.md section 8). Draws no random number and reads no clock; builds in withLocalUuids. Plan: veniceplan.js.
// =============================================================================

import * as b from './builder.js';
import { withLocalUuids } from './localuuids.js';
import { createWater } from '../render/water.js';
import { createGround } from '../ground.js';
import * as P from './veniceplan.js';
import { ST } from './venicestages.js'; // the stage's slot (filled by its chunk, loaded with this one: areas.js)
import { veniceLabels } from './venicewords.js'; // S4: the special places' and finds' names (phrase ids, both word sets)

export { VENICE_NAME, VENICE_BOUNDS, VENICE_SPAWN } from './veniceplan.js';

/** S4: the four special places and the three finds, with their shown names (veniceplan.js SCENICS, FINDS). */
function s4Things() {
  const names = veniceLabels();
  return {
    scenics: P.SCENICS.map(/** @type {(s: { id: string, x: number, z: number }) => { id: string, x: number, z: number, label: string }} */ ((s) => ({ id: s.id, x: s.x, z: s.z, label: names[s.id] }))),
    collectibles: P.FINDS.map(/** @type {(c: { id: string, x: number, z: number }) => { id: string, x: number, z: number, label: string }} */ ((c) => ({ id: c.id, x: c.x, z: c.z, label: names[c.id] }))),
  };
}

export function build(/** @type {import('three').Scene} */ scene, { water = {} } = /** @type {{ water?: { quality?: string | { name?: string }, reducedMotion?: boolean } }} */ ({})) {
  return withLocalUuids('venice-build', () => {
    const sky = { top: P.LOOK.top, horizon: P.LOOK.horizon, warm: P.LOOK.warm };
    b.applySky(scene, sky.top, sky.horizon);
    scene.add(b.ground(96, P.LOOK.stone, { surface: 'flagstone' }));
    const S = P.SQUARE, mid = (S.minX + S.maxX) / 2;
    const square = b.path(mid, S.minZ, mid, S.maxZ, S.maxX - S.minX, { surface: 'flagstone', color: P.LOOK.square });
    square.position.y = P.SQUARE_Y;
    scene.add(square);
    // the paths run under the water where they meet a canal: over it the deck is the way (venicestageb.js draws it)
    P.PATHS.forEach((g, i) => {
      for (const [x1, z1, x2, z2] of g.segs) {
        const m = b.path(x1, z1, x2, z2, g.w, { surface: 'flagstone', color: P.LOOK.path });
        m.position.y += i * 0.0006; // no flicker where two paths cross
        scene.add(m);
      }
    });
    const waterFx = P.WATERS.map((w) => {
      const h = createWater(w, { color: P.LOOK.water, foam: P.LOOK.foam, foamStrength: P.LOOK.foamStrength, glare: P.LOOK.glare, quality: water.quality, reducedMotion: water.reducedMotion, waters: P.WATERS, y: 0.03, evening: P.WATER_LIGHT });
      scene.add(h.mesh);
      return h;
    });
    ST.b?.draw?.(scene, { reducedMotion: water.reducedMotion, quality: water.quality });
    const ground = createGround({ strips: P.bridgeStrips() }); // flat but for the two bridges the gondola goes under
    return {
      name: P.VENICE_NAME,
      bounds: { ...P.VENICE_BOUNDS },
      spawn: { ...P.VENICE_SPAWN },
      colliders: P.veniceColliders(),
      ground,
      waters: [...P.WATERS],
      waterFx,
      perches: [],
      pois: P.VENICE_POIS.map((p) => ({ ...p })),
      ...s4Things(),
      goalTypes: Object.freeze(['photo', 'treasure', 'friend', 'play', 'scenic', 'collectible']), // 'play' for yarn spots added in jobs slice; S4: the special places and the finds
      tippables: [],
      boxes: [],
      critterSpawns: [],
      moments: [],
      puddles: [],
      groundBounce: P.LOOK.stone,
      skyDusk: sky,
      duskLight: { ...P.LIGHT },
      evening: true, // the walk's one switch for "no weather": the golden evening is the place's own light
      life: (/** @type {Record<string, unknown>} */ ctx = {}) => (ctx.scene ? ST.b?.life?.(ctx) : null) ?? { update() {}, dispose() {} },
    };
  });
}

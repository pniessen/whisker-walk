// =============================================================================
// HARVEST HOLLOW (beauty pass: water and weather). A dry hollow has no water, so its weather is what an October hollow really has: maple and oak leaves coming off the red and gold crowns and
// tumbling down on a light breeze to lie and be blown along the grass (the nature kit's makeDrift: real veined, folded leaves about 14 cm). One kit draw, 2,000 triangles; LOW half, LITE none;
// reduced motion holds every leaf settled on the ground. Lazy stage only (hollowlife.js). Seeded: no Math.random, no clock.
// =============================================================================

import { makeDrift } from './naturewater.js';
import * as P from './hollowplan.js';

/** The leaves' colours: the ring's reds and golds, and the orchard's last green-gold. */
export const LEAF_COLOURS = Object.freeze([0xc84c30, 0xb8402c, 0xe0a830, 0xd8782c, 0xeab640, 0x9bae44]);
/** The breeze (m/s): from the north-west, so leaves drift toward the south-east across the green. */
export const WIND = Object.freeze({ x: 0.45, z: 0.22 });
/** The plan as data (a test reads it): the crowns the leaves come off. */
export function weatherPlan() {
  const belt = [[-4.5, 21], [4.5, 20], [-5, 13], [5, 12], [-4.5, 5], [4.5, 5], [-4, -5], [4, -6], [-4.5, -13], [4.5, -14], [9, 4], [-9, -4.5]]; // open grass beside the lane and paths, under the breeze's reach
  const crowns = [...P.orchardTrees().filter((t) => P.pathGap(t.x, t.z) > 2.2).map((t) => ({ x: t.x, z: t.z, r: 1.6, height: 3.2 * t.s })),
    ...belt.filter(([x, z]) => P.pathGap(x, z) > 1.2).map(([x, z]) => ({ x, z, r: 2.6, height: 3.4 }))];
  return Object.freeze({ crowns });
}

/** The one kit group for the hollow. `tier`: the walk's tier object (or 'high' | 'low' | 'lite'). */
export function createHollowWeather(/** @type {{ reducedMotion?: boolean, tier?: import('./naturewatercore.js').KitBase['tier'] }} */ ctx) {
  const plan = weatherPlan(), still = !!ctx.reducedMotion, tier = ctx.tier ?? 'high';
  const leaves = makeDrift({ kind: 'leaf', sources: plan.crowns, count: 200, size: 0.55, colors: [...LEAF_COLOURS], wind: { ...WIND }, seed: 23, tier, reducedMotion: still });
  const parts = [leaves];
  return {
    objects: parts.map((p) => p.object), leaves, plan,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { for (const p of parts) p.update(t, cat); },
    info: () => ({ triangles: parts.reduce((n, p) => n + ((/** @type {{ geometry?: { index?: { count: number } } }} */ (/** @type {unknown} */ (p.object))).geometry?.index?.count ?? 0) / 3, 0), drawCalls: parts.length }),
    dispose() { for (const p of parts) p.dispose(); },
  };
}

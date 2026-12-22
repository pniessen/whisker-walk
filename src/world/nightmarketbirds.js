// =============================================================================
// THE LANTERN NIGHT MARKET (beauty pass: birds and insects). Built from the shared nature kit (docs/nature-kit/birds.md): eight pale moths that flutter round the lit paper lanterns of the main lane (the kit's butterfly, drawn in dusty greys and creams and about 3.75 times life size: big enough to see, small enough to stay clear of the lantern; two or one to a lantern string, each visiting that string's four lanterns in turn).
// TRUE TO PLACE: moths come to lamplight at dusk; no bird (the first round's two sparrows were taken out: they are awake by day, and were specks in a dark corner), no bee or butterfly, since there is no flower here and it is always evening.
// Nothing here is solid, nothing is caught or chased, no new light, no sound of its own. One draw call, 2,048 triangles at most. Seeded: no random number, no clock read (the walk's own clock drives them); reduced motion holds a still frame; LOW draws half, LITE none.
// Part of the lazy stage (nightmarketlife.js, in nightmarketstageb.js): the kit is imported here, never at start-up.
// =============================================================================

import { makeInsects } from './natureinsects.js';
import * as P from './nightmarketplan.js';

export const BIRDS = Object.freeze({ moths: 8, seed: 41, mothY: 2.35, mothScale: 3.75, clear: 1.0, strings: 6 });
const MOTH_COLOURS = Object.freeze([[0xfff0cc, 0xc8b480, 0xffffff], [0xf4f0e4, 0xb0a890, 0xfff8e0], [0xffe8b8, 0xd0b070, 0xfffaf0]]);

/** The whole plan: the moths and the lantern sites they circle (a metre to the side of each lantern of the main lane's strings and about 0.65 m below it, so a moth never touches one). Pure: the same every call. */
export function birdPlan() {
  const strings = P.lanternStrings().filter((s) => Math.abs(s.z - 6) < 0.01 && s.x > -12 && s.x < 22).slice(0, BIRDS.strings);
  const sites = strings.flatMap((s) => [-0.75, -0.25, 0.25, 0.75].flatMap((k) => [-1, 1].map((o) => [s.x + s.ax * k * s.half - s.az * o * BIRDS.clear, BIRDS.mothY, s.z + s.az * k * s.half + s.ax * o * BIRDS.clear])));
  /** @type {{ kind: 'butterfly', x: number, z: number, y: number, scale: number, colours: number[] }[]} */
  const moths = [];
  for (let i = 0; i < BIRDS.moths; i++) {
    const s = strings[i % strings.length], k = Math.floor(i / strings.length) ? 0.75 : -0.25, o = BIRDS.clear; // the first round of moths starts at one lantern, the second at another
    moths.push({ kind: 'butterfly', x: s.x + s.ax * k * s.half - s.az * o, z: s.z + s.az * k * s.half + s.ax * o, y: BIRDS.mothY, scale: BIRDS.mothScale, colours: [...MOTH_COLOURS[i % MOTH_COLOURS.length]] });
  }
  return { moths, sites };
}

/** Builds the pass: { group (one mesh), update(t, cat), dispose(), info }. `ctx.tier` is the life's own tier ({ bare, rung, name }). */
export function createNightmarketBirds(/** @type {{ scene: import('three').Object3D, reducedMotion?: boolean, tier?: { bare?: boolean, rung?: number, name?: string } | null }} */ ctx) {
  const tier = ctx.tier ?? null;
  const quality = tier && (tier.bare === true || (tier.rung ?? 0) >= 6) ? 'lite' : tier?.name === 'low' || (tier?.rung ?? 0) >= 3 ? 'low' : 'high';
  const plan = birdPlan();
  const moths = makeInsects({ insects: plan.moths, sites: plan.sites, seed: BIRDS.seed, quality, reducedMotion: !!ctx.reducedMotion, near: 24, name: 'nightmarket:moths' });
  ctx.scene.add(moths.object);
  return {
    moths, plan,
    update(/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ cat) { moths.update(t, cat ?? null); },
    info: () => ({ triangles: moths.info.triangles, drawCalls: moths.info.drawCalls, moths: moths.info.count }),
    dispose() { ctx.scene.remove(moths.object); moths.dispose(); },
  };
}

// CASTLE HILL: BIRDS AND INSECTS. The jackdaws feeding in the courtyard, a blackbird and a robin on the lawn, and butterflies and a bee at the ditch's flowers, built from the nature kit (naturebirds.js, natureinsects.js): three merged
// meshes, three draws, no collider, no light, no new sound (the life's own chirps stay). They take the place of the life's boxy jackdaws and its six glowing critter dots, which are hidden, not removed (their poses still drive
// the chirp and the tests). Clock-driven from the life's own updates; under reduced motion the kit holds one pleasant frame; LOW draws about half, LITE (bare, rung 6 or more) nothing. Part of the lazy stage
// (castlehillstageb.js chains it onto the life slot, like castlehillrock.js); nothing here runs at start-up.
import { makeBirds, birdTier } from './naturebirds.js';
import { makeInsects } from './natureinsects.js';
import * as W from './castlehillwingsplan.js';

/** @typedef {{ bare?: boolean, rung?: number } | null | undefined} Tier */

/** 'high' | 'low' | 'lite' for the life's tier (bare or rung 6 and up: none). */
export const wingsLevel = (/** @type {Tier} */ tier) => (!tier ? 'high' : tier.bare || (tier.rung ?? 0) >= 6 ? 'lite' : birdTier(tier.rung ?? 0));

/** The kit draws every second bird of a 'low' group: a list spread so that its drawn half is `list` (the odd twins are never drawn). */
/** @template T @param {readonly T[]} list */
const spread = (list) => list.flatMap((b) => [b, b]);
const YARD_Y = W.BIRDS[0].y, FAR = { x: 1e4, z: 1e4 };

/**
 * Adds the birds and insects to the life object by chaining update and dispose onto it and keeping every other member. LITE adds nothing.
 * @template {{ group: import('three').Object3D, dispose: () => void, update: (dt: number, t: number, cat?: { x: number, z: number, y?: number }) => void }} L
 * @param {L} life @param {{ tier?: Tier, reducedMotion?: boolean } | undefined} ctx
 */
export function addBirdsAndInsects(life, ctx) {
  const level = wingsLevel(ctx?.tier);
  if (level === 'lite' || !life.group) return life;
  const still = !!ctx?.reducedMotion;
  // the boxy jackdaws and the glowing critter dots give way (their poses still run: the chirp reads them)
  life.group.traverse((o) => { if (/^castlehill:(jackdaw|swallow):\d$/.test(o.name)) for (const c of o.children) c.visible = false; if (o.name === 'castlehill:critters') o.visible = false; });
  // the kit's lean body ('low') at every tier: six birds fit the budget that way; LOW draws half of them
  const mine = (/** @type {boolean} */ yard) => { const all = yard ? W.BIRDS.filter((b) => b.y > 0) : [...W.BIRDS.filter((b) => b.y === 0), ...W.SWALLOWS]; return spread(level === 'low' ? all.filter((_, i) => i % 2 === 0) : all); }; // the swallows ride in the lawn's group (ground 0, so their y is their height)
  const yard = makeBirds({ birds: mine(true), seed: 41, quality: 'low', reducedMotion: still, ground: () => YARD_Y, ok: W.onYard, name: 'castlehill:jackdaws' });
  const lawn = makeBirds({ birds: mine(false), seed: 42, quality: 'low', reducedMotion: still, ground: () => 0, ok: W.onLawn, name: 'castlehill:lawnbirds' });
  const insects = makeInsects({ insects: W.insectHomes(), sites: W.flowerSites(), seed: 43, quality: level, reducedMotion: still, near: 30, name: 'castlehill:insects' });
  life.group.add(yard.object, lawn.object, insects.object);
  let T = 0, done = false;
  return {
    ...life,
    yard, lawn, insects,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number, y?: number } | undefined} */ cat) {
      life.update(dt, t, cat);
      if (done || still) return;
      T += Math.min(dt, 0.1);
      yard.update(T, cat && (cat.y ?? 0) > 4 && (cat.y ?? 0) < 8.2 ? cat : FAR); // a cat on the meadow or high on a wall top is far from the courtyard's birds
      lawn.update(T, cat && (cat.y ?? 0) < 3 ? cat : FAR);
      insects.update(T, cat);
    },
    dispose() {
      life.dispose();
      if (done) return;
      done = true;
      yard.dispose();
      lawn.dispose();
      insects.dispose();
    },
  };
}

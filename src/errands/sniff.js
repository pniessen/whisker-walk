// SNIFF OUT (job sets B3.4; spec section 4.4): a faint scent mark; touching it finds a trail of pale prints that leads, round the walls and the water,
// to something hidden near one of the place's find spots (the walk's seed picks which). Only the prints near her show: a keen nose smells them from
// further off (14 m rather than 7, as other cats' scents are read today). At the end the thing shows. A lazy file (the errands chunk).
import { findPath } from '../pathfind.js';
import { isWadeableAt } from '../player.js';
import { revealRange } from '../catstats/effects.js';
import { mulberry32 } from '../rng.js';
import { createMarkErrand, flat } from './markerrand.js';
import { hiddenThing, trailPrints } from './errandprops.js';
import { scentMark } from './startmarks.js';
import { drop } from './lendprops.js';
import { phrase } from '../clanphrases.js';

export const REVEAL = 7; // metres: how near a print must be to be smelt...
export const KEEN_REVEAL = 14; // ...by a keen nose
export const SHOW_R = 3; // the hidden thing shows this near
export const REACH_R = 1.2;
export const MIN_TRAIL = 12; // metres, at least, from the mark to the thing
export const PRINT_GAP = 0.9;
export const LEASH = 20; // metres from the nearest print: she has walked off
const CELL = 0.6;

/** @typedef {{ x: number, z: number, y?: number }} Pt */
/** @typedef {{ bounds?: unknown, colliders?: unknown[], waters?: unknown[], collectibles?: Pt[], pois?: Pt[] }} Area */
/** @typedef {import('./markerrand.js').MarkCtx & { area: Area, ground: import('./markerrand.js').Ground & { flat?: boolean, canStep?: (ax: number, az: number, bx: number, bz: number) => boolean }, breed?: string }} SniffCtx */

/** Where a trail may end: the spot's own list, else the place's finds on the ground, else (too few) its points of interest too; far enough to follow. */
export function sniffTargets(/** @type {import('./spots.js').ErrandSpot} */ spot, /** @type {Area} */ area) {
  const open = (/** @type {Pt} */ p) => !p.y && flat(p, spot) >= MIN_TRAIL && isWadeableAt(area, p.x, p.z);
  const finds = (spot.targets ?? area.collectibles ?? []).filter(open);
  const all = finds.length >= 2 ? finds : [...finds, ...(area.pois ?? []).filter(open)];
  return all.slice(0, 6).map((p) => ({ x: p.x, z: p.z }));
}

/** The prints from `from` to `to`, PRINT_GAP apart, along a way she can walk (straight only if no way is found). */
export function trailFor(/** @type {Pt} */ from, /** @type {Pt} */ to, /** @type {Area} */ area, /** @type {SniffCtx['ground']} */ ground) {
  const way = findPath((/** @type {number} */ x, /** @type {number} */ z) => isWadeableAt(area, x, z), area.bounds, from, to, { cell: CELL, canStep: ground.flat === false ? ground.canStep : null });
  const nodes = [from, ...(way ?? []), to];
  const out = /** @type {{ x: number, z: number }[]} */ ([]);
  let carry = PRINT_GAP;
  for (let i = 1; i < nodes.length; i++) {
    const a = nodes[i - 1], b = nodes[i];
    const len = flat(a, b);
    for (; carry <= len; carry += PRINT_GAP) out.push({ x: a.x + ((b.x - a.x) * carry) / len, z: a.z + ((b.z - a.z) * carry) / len });
    carry -= len;
  }
  return out;
}

export function createSniffErrand(/** @type {SniffCtx} */ ctx) {
  const { scene, spot, ground, cat, area } = ctx;
  const reveal = revealRange(ctx.breed, ctx.cat?.userData?.stars); // REVEAL for a plain nose, KEEN_REVEAL at the Tabby's Senses
  const targets = sniffTargets(spot, area);
  const rng = mulberry32(((ctx.seed ?? 0) ^ 0x5c1ff) >>> 0);
  let pick = targets.length ? Math.floor(rng() * targets.length) % targets.length : 0;
  const prints = trailPrints();
  let shown = /** @type {{ x: number, z: number, mesh: import('three').Object3D }[]} */ ([]);
  let thing = /** @type {import('three').Object3D | null} */ (null);
  let target = /** @type {{ x: number, z: number } | null} */ (null);

  function clear() {
    for (const p of shown) scene.remove(p.mesh);
    shown = [];
    if (thing) drop(scene, thing);
    thing = null;
  }
  const smell = () => {
    for (const p of shown) p.mesh.visible = flat(p, cat.position) <= reveal;
    if (thing && target) thing.visible = flat(target, cat.position) <= SHOW_R;
  };

  const self = createMarkErrand(ctx, {
    kind: 'sniff',
    mark: scentMark(),
    line: () => phrase('errand.sniff.done'),
    begin() {
      if (!targets.length) return false;
      clear(); // (the thing found last time stayed to be looked at)
      target = targets[pick];
      pick = (pick + 1) % targets.length; // the next time: somewhere else
      shown = trailFor(spot, target, area, ground).map((p, i, way) => {
        const next = way[i + 1] ?? /** @type {Pt} */ (target);
        const mesh = prints.make(Math.atan2(next.x - p.x, next.z - p.z));
        mesh.position.set(p.x, ground.y(p.x, p.z) + 0.05, p.z);
        scene.add(mesh);
        return { ...p, mesh };
      });
      thing = hiddenThing(pick);
      thing.position.set(target.x, ground.y(target.x, target.z), target.z);
      scene.add(thing);
      smell();
      return true;
    },
    run() {
      smell();
      const t = /** @type {{ x: number, z: number }} */ (target);
      if (flat(t, cat.position) < REACH_R && ground.sameLevel(cat.position.x, cat.position.z, t.x, t.z)) {
        for (const p of shown) p.mesh.visible = false;
        return 'done';
      }
      if (flat(t, cat.position) > LEASH && shown.every((p) => flat(p, cat.position) > LEASH)) return 'off';
      return undefined;
    },
    reset: clear,
    dispose() { clear(); prints.dispose(); },
    cue: () => ({ to: target, take: thing?.visible && target ? thing.position : null }),
  });
  return Object.assign(self, { reveal, trail: () => shown, target: () => target });
}

// =============================================================================
// A day at the fair: what the Fairground's strolling visitors hold and wear, from the same
// seeded spot hash as their look (src/people/look.js spotHash), never a roll, so two co-walkers
// see the same crowd. A pure function of the spots: no THREE, no DOM, nothing per frame. Look
// only: the visitors' number, paths and rules are src/fairvisitors.js's, not this file's.
//
//   * in the right hand: a balloon on a string, a stick of candy floss, a paper bag of popcorn,
//     a small plush prize, or nothing (a few);
//   * fair clothes within the people kit's own kits: a sun hat or a cap for some, a bright jumper
//     (all but a grown-up in a dress), and a painted cheek on some children;
//   * never two neighbours alike (the visitors in a ring, a child with its own grown-up): a
//     neighbour never holds the same kind of thing, nor wears the same colour of jumper or hat.
// =============================================================================
import { spotHash, spotKind, personFor } from './people/look.js';

const BALLOONS = [0xe2433a, 0x4a9ad0, 0xf7c93b, 0x4eb86a, 0xe070b0, 0xff8a3a];
const FLOSS = [0xf9a8cf, 0x9cc8f0];
const PLUSH = [0xa8764a, 0xe8a0b8, 0x8ab8e0];
const BRIGHT = [0xe2433a, 0xf7c93b, 0x4eb86a, 0x4a9ad0, 0xe070b0, 0xff8a3a, 0x8a6ab0];
const PAINT = [0xe2433a, 0x4a9ad0, 0xe070b0, 0x8a6ab0, 0xf7c93b];
// the order of the dice: the kinds a person is dealt, `null` for empty hands
const KINDS = ['balloon', 'floss', 'popcorn', 'plush', null, null];

const pick = (/** @type {readonly number[]} */ list, /** @type {number} */ u) => list[Math.floor(u * list.length) % list.length];

/** @typedef {{ kind: string, color: number } | null} Held */
/** @typedef {{ x: number, z: number, carry: Held, hat?: { kind: string, color: number } | null, top?: { kind: string, color: number }, carryKid?: Held, kid?: { hat?: { kind: string, color: number } | null, top?: { kind: string, color: number }, facePaint?: number } }} FairDef */

// What a spot holds, the dice from salt 60 up. `not` is the kinds and colours already taken next door.
function heldFor(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ salt, /** @type {(string | undefined)[]} */ notKinds) {
  let i = Math.floor(spotHash(x, z, salt) * KINDS.length);
  for (let k = 0; k < KINDS.length; k++, i = (i + 1) % KINDS.length) {
    const kind = KINDS[i];
    if (kind === null || !notKinds.includes(kind)) {
      if (kind === null) return null;
      const list = kind === 'balloon' ? BALLOONS : kind === 'floss' ? FLOSS : kind === 'plush' ? PLUSH : [0xd8503a];
      return { kind, color: pick(list, spotHash(x, z, salt + 1)) };
    }
  }
  return null;
}

// A colour from `list` that is not one of `not`.
function colourFor(/** @type {readonly number[]} */ list, /** @type {number} */ u, /** @type {number[]} */ not) {
  const start = Math.floor(u * list.length);
  for (let k = 0; k < list.length; k++) {
    const c = list[(start + k) % list.length];
    if (!not.includes(c)) return c;
  }
  return list[start % list.length];
}

// fairDefs(spots) → one def (for kit.buildSpot) per spot {x, z}, in order; `spots` are the visitors' look spots.
export function fairDefs(/** @type {{ x: number, z: number }[]} */ spots) {
  const n = spots.length;
  /** @type {FairDef[]} */
  const defs = [];
  /** the clothes colours taken, per visitor: [jumper, hat] (0 for none) */
  const wore = /** @type {number[][]} */ ([]);
  for (let i = 0; i < n; i++) {
    const { x, z } = spots[i];
    const prev = i > 0 ? defs[i - 1] : null;
    const isPair = spotKind({ x, z }) === 'child';
    const taken = prev ? [prev.carry?.kind, prev.carryKid?.kind].filter(Boolean) : [];
    // (the last one has the first one as a neighbour too, the visitors being in a ring)
    if (i === n - 1 && n > 2 && defs[0]) taken.push(defs[0].carry?.kind, defs[0].carryKid?.kind);
    const carry = heldFor(x, z, 60, taken);
    /** @type {FairDef} */
    const def = { x, z, carry };
    const adultTaken = [...taken, carry?.kind];
    const look = personFor({ x, z, kind: isPair ? 'adult' : undefined });
    const nextTo = /** @type {number[]} */ ([...(wore[i - 1] ?? []), ...(i === n - 1 ? wore[0] ?? [] : [])]);
    // clothes: a sun hat, a cap, or a bright jumper, for some
    const dress = spotHash(x, z, 63);
    const mine = /** @type {number[]} */ ([]);
    if (dress < 0.28) {
      const hc = colourFor(BRIGHT, spotHash(x, z, 64), nextTo);
      def.hat = { kind: look.sex === 'f' || dress < 0.1 ? 'sunhat' : 'cap', color: look.sex === 'f' || dress < 0.1 ? colourFor([0xe8d8a8, 0xf7c93b, 0xf9a8cf], spotHash(x, z, 64), nextTo) : hc };
      mine.push(def.hat.color);
    }
    // (every grown-up not in a dress: far off, a jumper is 32 triangles under a t-shirt and 24 under a coat)
    if (look.top.kind !== 'dress') {
      const jc = colourFor(BRIGHT, spotHash(x, z, 66), [...nextTo, ...mine]);
      def.top = { kind: 'jumper', color: jc };
      mine.push(jc);
    }
    if (isPair) {
      const kidCarry = heldFor(x, z, 67, adultTaken);
      def.carryKid = kidCarry;
      const kid = /** @type {NonNullable<FairDef['kid']>} */ ({});
      const kc = colourFor(BRIGHT, spotHash(x, z, 69), [...nextTo, ...mine]);
      kid.top = { kind: 'jumper', color: kc };
      mine.push(kc);
      if (spotHash(x, z, 71) < 0.5) kid.facePaint = pick(PAINT, spotHash(x, z, 72));
      if (spotHash(x, z, 73) < 0.4) kid.hat = { kind: 'bobble', color: colourFor(BRIGHT, spotHash(x, z, 74), mine) };
      def.kid = kid;
    }
    wore.push(mine);
    defs.push(def);
  }
  return defs;
}

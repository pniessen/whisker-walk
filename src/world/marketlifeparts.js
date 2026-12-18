// THE MARKET'S LIFE, TWO OF ITS PARTS (world/marketlife.js makes and runs them; the words on what each does are there).
// createFinding: the six finds (her stillness, her speed, a pigeon taking off, the crate going over, findAt).
// createBicycle: the bicycle that rocks and rings when a cat lands in its basket, hers or her partner's.
// Nothing per frame allocates.
import { findAt, noteMarketFind, marketFindKey, MARKET_FIND_ANCHORS } from './marketfinds.js';
import { findMarks } from '../cues.js';
import { loudness } from './roofssound.js';
import { BELL } from './marketsound.js';

/** @typedef {{ x: number, y: number, z: number }} Pos3 */
/** @typedef {{ fleeing?: boolean, group: import('three').Object3D }} Bird */
/** @typedef {import('../types/walkdeps.js').LiveSession} LiveSession */

// still: her paws within this of where she came to rest (roofsmoments.js's)
export const STILL_EPS = 0.05; // m
// a step over this speed is a perch snap or a respawn, not her running
const SNAP_SPEED = 12; // m/s
// the bicycle's rock when a cat lands in its basket: ±amp rad about its own
// length, `hz` times a second, dying away to still over `secs`
export const BASKET_ROCK = Object.freeze({ amp: (2 * Math.PI) / 180, secs: 1.5, hz: 1.6 });
// a partner is in the basket: her cat within `near` m of it, drawn at least
// its height less `below` up (remotecats.js entry.h)
const PARTNER_IN = Object.freeze({ near: 0.15, below: 0.2 });
const BASKET = MARKET_FIND_ANCHORS.basket;

/** @param {{ scene: import('three').Scene | null, reducedMotion: boolean, log: { count(key: string): number } | null, progression: unknown, pigeons: Bird[] }} deps */
export function createFinding({ scene, reducedMotion, log, progression, pigeons }) {
  const pigeonWas = pigeons.map((c) => !!c.fleeing);
  const found = new Set(); // this walk's
  const marks = scene ? findMarks(scene, Object.fromEntries(Object.entries(MARKET_FIND_ANCHORS).map(([id, a]) => [id, { x: a.x, y: /** @type {{ y?: number }} */ (a).y ?? (id === 'musician' ? 1.2 : 0), z: a.z }])), { reduced: reducedMotion, found, log, key: marketFindKey }) : null; // ?cues=1: a Twinkle on each find still to make (over the musician's head)
  const spot = { x: 0, y: 0, z: 0, speed: 0, still: 0, perched: /** @type {boolean | null} */ (null), rest: /** @type {unknown} */ (null), pigeonFlush: /** @type {{ x: number, z: number } | null} */ (null), crateTipped: false, yaw: /** @type {number | null} */ (null) };
  const flush = { x: 0, z: 0 };
  const restAt = { x: 0, y: 0, z: 0, set: false };
  let restWas = false;
  const last = { x: 0, z: 0, set: false, speed: 0 };
  let crateWas = /** @type {boolean | null} */ (null); // the crate's `tipped` last frame, once it is found
  let wentOver = false; // the crate went over this frame
  let up = /** @type {{ x: number, z: number } | null} */ (null); // a pigeon took off this frame
  let hintsVisible = false; // whether any find marks are visible this frame

  function stillness(/** @type {number} */ dt, /** @type {Pos3} */ p, /** @type {boolean} */ resting) {
    const moved = !restAt.set || Math.hypot(p.x - restAt.x, p.y - restAt.y, p.z - restAt.z) >= STILL_EPS;
    if (moved || (restWas && !resting)) {
      restAt.x = p.x;
      restAt.y = p.y;
      restAt.z = p.z;
      restAt.set = true;
      spot.still = 0;
    } else {
      spot.still += dt;
    }
    restWas = resting;
  }

  // her speed: her paws' over the frame (a snap keeps the last)
  function speedOf(/** @type {number} */ dt, /** @type {Pos3} */ p) {
    if (last.set && dt > 0) {
      const v = Math.hypot(p.x - last.x, p.z - last.z) / dt;
      if (v <= SNAP_SPEED) last.speed = v;
    }
    last.x = p.x;
    last.z = p.z;
    last.set = true;
    return last.speed;
  }

  // the nearest pigeon that took off this frame, within 3 m or not (findAt judges)
  function pigeonsUp(/** @type {Pos3 | null} */ p) {
    let best = Infinity;
    for (let i = 0; i < pigeons.length; i++) {
      const c = pigeons[i];
      const now = !!c.fleeing;
      if (now && !pigeonWas[i] && p) {
        const q = c.group.position;
        const d = Math.hypot(q.x - p.x, q.z - p.z);
        if (d < best) {
          best = d;
          flush.x = q.x;
          flush.z = q.z;
        }
      }
      pigeonWas[i] = now;
    }
    return best < Infinity ? flush : null;
  }

  return {
    spot, // her speed and stillness as of the last update (marketrhythm.js and marketfest.js read them)
    // what happened this frame, looked at before the bicycle and the errands
    watch(/** @type {Pos3 | null} */ catPos, /** @type {{ tipped?: boolean } | null} */ crate) {
      const tippedNow = !!crate?.tipped;
      wentOver = crateWas !== null && tippedNow && !crateWas;
      if (crate) crateWas = tippedNow;
      up = pigeonsUp(catPos);
    },
    // the marks, and which find she is at
    update(/** @type {number} */ dt, /** @type {Pos3 | null} */ catPos, /** @type {LiveSession | null} */ session) {
      marks?.update(dt, catPos);
      hintsVisible = !!scene?.children?.some((child) => child.name === 'cue:twinkle' && child.visible);
      if (!catPos) return;
      const resting = !!session?.rest;
      stillness(dt, catPos, resting);
      spot.x = catPos.x;
      spot.y = catPos.y;
      spot.z = catPos.z;
      spot.speed = speedOf(dt, catPos);
      spot.perched = session?.perched ?? null;
      spot.rest = session?.rest ?? null;
      spot.yaw = session?.cat?.rotation?.y ?? null;
      spot.pigeonFlush = up;
      spot.crateTipped = wentOver;
      const here = findAt(MARKET_FIND_ANCHORS, spot);
      if (here && !found.has(here)) {
        found.add(here);
        if (log && progression) noteMarketFind(here, { log, progression });
      }
    },
    get hintsVisible() { return hintsVisible; },
    dispose() {
      marks?.dispose();
      found.clear();
    },
  };
}

/**
 * @param {import('three').Object3D | null} bicycle
 * @param {{ reducedMotion: boolean, landing: () => void, ring: (loud: number) => void }} deps landing: her own landing, before the rock; ring: the bell
 */
export function createBicycle(bicycle, { reducedMotion, landing, ring }) {
  const rockFrom = bicycle ? bicycle.rotation.x : 0;
  let rockT = -1; // seconds into a rock, or -1
  let inBasket = false;
  const partnersIn = new Set(); // remotes' entries in the basket now (a partner who left is dropped)
  let listNow = /** @type {unknown[] | null} */ (null); // the remotes' list this frame, for dropGone
  const dropGone = (/** @type {unknown} */ e) => { if (!listNow || !listNow.includes(e)) partnersIn.delete(e); };

  function rock() {
    if (!bicycle || reducedMotion) return;
    rockT = 0;
  }

  function rocking(/** @type {number} */ dt) {
    if (rockT < 0 || !bicycle) return;
    rockT += dt;
    if (rockT >= BASKET_ROCK.secs) {
      rockT = -1;
      bicycle.rotation.x = rockFrom;
      return;
    }
    const k = 1 - rockT / BASKET_ROCK.secs;
    bicycle.rotation.x = rockFrom + BASKET_ROCK.amp * k * Math.sin(2 * Math.PI * BASKET_ROCK.hz * rockT);
  }

  const atBasket = (/** @type {{ x: number, z: number } | null | undefined} */ p) => !!p && Math.hypot(p.x - BASKET.x, p.z - BASKET.z) <= 0.05;

  // her landing, and her partners'
  function basket(/** @type {Pos3 | null} */ catPos, /** @type {LiveSession | null} */ session) {
    const now = atBasket(/** @type {{ x: number, z: number } | null | undefined} */ (/** @type {unknown} */ (session?.perched)));
    if (now && !inBasket) {
      landing();
      rock();
      ring(1);
    }
    inBasket = now;
    const list = session?.remotes?.list;
    listNow = Array.isArray(list) ? list : null;
    if (partnersIn.size) partnersIn.forEach(dropGone); // gone from the room: no longer in it
    if (!list) return;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      const q = e?.group?.position;
      const isIn = !!q && Math.hypot(q.x - BASKET.x, q.z - BASKET.z) <= PARTNER_IN.near && (/** @type {number | undefined} */ (e.h) ?? 0) >= BASKET.y - PARTNER_IN.below;
      if (isIn && !partnersIn.has(e)) {
        partnersIn.add(e);
        rock();
        if (catPos) ring(loudness(Math.hypot(catPos.x - BASKET.x, catPos.z - BASKET.z), BELL.ear));
      } else if (!isIn && partnersIn.has(e)) partnersIn.delete(e);
    }
  }

  return {
    get inBasket() { return inBasket; },
    update(/** @type {number} */ dt, /** @type {Pos3 | null} */ catPos, /** @type {LiveSession | null} */ session) {
      basket(catPos, session);
      rocking(dt);
    },
    dispose() {
      partnersIn.clear();
      if (bicycle) bicycle.rotation.x = rockFrom;
    },
  };
}

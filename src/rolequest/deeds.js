// The medicine cat's three deeds (docs/superpowers/specs/2026-12-06-role-quests-design.md, section 5.1), and the plants a duty uses. Each
// deed is a small machine the controller (index.js) drives once a frame: update(dt, cat) says 'done' when it is over. Nothing can fail
// and nothing is lost: a wrong touch only starts the glow again, a walk that ends mid-deed starts that deed over next time. No text
// between a deed's opening and its end: the guidance is in the world (a glow, a gold gem over the next thing). Lazy.
import * as THREE from 'three';
import { herb, pile, glint } from './meshes.js';
import { herbSpots, hurtSpot, hurtCat, storeSpots, campSpots, pileOrder } from './anchors.js';
import { createActor } from '../placestory/longdry/actors.js';
import { RANK_SCALE } from '../clancast.js';
import { isWalkableAt } from '../player.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {import('../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ update(dt: number, cat: Pt): 'done' | null, target(): Pt | null, dispose(): void }} Deed */
/** @typedef {{ chime(): void, sparkle(at: Pt): void, mouth(on: boolean, kind?: "herb" | "mouse" | "moss"): void, reach: () => number }} Tools */

export const GATHER_R = 1.15; // metres: a plant is picked by walking over it
export const TEND_R = 1.9;
export const TEND_S = 3; // seconds beside the hurt warrior, still
export const PILE_R = 0.5;
const STILL_MS = 0.45; // slower than this (m/s) counts as sitting still
const PILE_COLOURS = [0xd8a24a, 0x9a6ac8, 0x6aa8d8];
const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

// A spot the cat can stand on (else the anchor as it is: the anchors are themselves tested to be reachable).
/** @param {StoryHost} host @param {Pt} p @param {Pt} fallback */
const okSpot = (host, p, fallback) => (isWalkableAt(/** @type {never} */ (host.areaData), p.x, p.z) ? p : fallback);

/** Put a mesh on the ground at a spot. @template {THREE.Object3D} T @param {StoryHost} host @param {T} o @param {Pt} at @param {number} [lift] @returns {T} */
function put(host, o, at, lift = 0) {
  o.position.set(at.x, host.ground.y(at.x, at.z) + lift, at.z);
  return host.add(o);
}

// Sprigs lying in the territory, each with a gold glint over it that shows only inside the nose's reach (`reach()`, metres; Senses,
// and one star more while the role is worn: herb nose). `collect(cat)` returns how many were picked up by this step.
/** @param {StoryHost} host @param {Pt[]} spots @param {Tools} tools */
export function createHerbs(host, spots, tools) {
  const items = spots.map((at) => {
    const mesh = put(host, herb(), at);
    const g = put(host, glint(), at, 0.8);
    return { at, mesh, g, taken: false };
  });
  return {
    items,
    left: () => items.filter((i) => !i.taken),
    nearest: (/** @type {Pt} */ cat) => items.filter((i) => !i.taken).sort((a, b) => dist(a.at, cat) - dist(b.at, cat))[0]?.at ?? null,
    /** @param {Pt} cat @param {number} t @returns {number} */
    collect(cat, t = 0) {
      let n = 0;
      const reach = tools.reach();
      for (const i of items) {
        if (i.taken) continue;
        i.g.visible = dist(i.at, cat) < reach;
        i.g.position.y = host.ground.y(i.at.x, i.at.z) + 0.8 + Math.sin(t * 3 + i.at.x) * 0.06;
        if (dist(i.at, cat) >= GATHER_R) continue;
        i.taken = true; i.mesh.visible = false; i.g.visible = false;
        tools.chime(); tools.sparkle(i.at);
        n++;
      }
      return n;
    },
    dispose() { for (const i of items) { i.mesh.removeFromParent(); i.g.removeFromParent(); } },
  };
}

// ---- deed 1: three healing plants, one brought home --------------------------------------------------------------
/** @param {StoryHost} host @param {string} place @param {Tools} tools @param {number} [seed] where along the territory's candidate spots the three plants start (a duty rotates it) @returns {Deed} */
export function plantsDeed(host, place, tools, seed = 0) {
  const camp = campSpots(place);
  const spots = herbSpots(place, seed);
  const plants = createHerbs(host, spots, tools);
  let bringing = false, clock = 0;
  return {
    update(dt, cat) {
      clock += dt;
      if (!camp) return null;
      if (!bringing) {
        if (plants.collect(cat, clock) > 0 && plants.left().length === 0) { bringing = true; tools.mouth(true); }
        return null;
      }
      if (dist(cat, camp.den) < camp.den.r + 2.1) { tools.mouth(false); return 'done'; }
      return null;
    },
    target: () => (bringing ? camp?.den ?? null : plants.nearest(spots[0]) ?? null),
    dispose() { plants.dispose(); tools.mouth(false); },
  };
}

// ---- deed 2: a hurt warrior --------------------------------------------------------------------------------------
// Take a plant from the store, carry it to the warrior with the sore paw, sit still beside him a moment; he stands and walks home.
/** @param {StoryHost} host @param {string} place @param {Tools} tools @returns {Deed} */
export function hurtDeed(host, place, tools) {
  const camp = campSpots(place);
  const spot = hurtSpot(place);
  const member = hurtCat(place);
  const store = storeSpots(place)[1];
  if (!camp || !spot || !member || !store) return { update: () => 'done', target: () => null, dispose() {} };
  const at = okSpot(host, spot, spot);
  const who = createActor(host, { name: 'rq:hurt', coat: /** @type {never} */ (member.style), scale: /** @type {Record<string, number>} */ (RANK_SCALE)[member.rank] ?? 0.85, x: at.x, z: at.z, yaw: Math.atan2(camp.den.x - at.x, camp.den.z - at.z) + Math.PI, pose: 'requestPet' });
  const gem = put(host, glint(), at, 1.1);
  gem.visible = true;
  /** @type {'fetch' | 'carry' | 'tend' | 'well'} */ let stage = 'fetch';
  let still = 0, clock = 0, was = /** @type {Pt | null} */ (null);
  const home = { x: camp.door.x, z: camp.door.z };
  return {
    update(dt, cat) {
      clock += dt;
      who.animate(dt);
      gem.position.y = host.ground.y(at.x, at.z) + 1.1 + Math.sin(clock * 3) * 0.06;
      if (stage === 'fetch') { if (dist(cat, store) < 1.7) { stage = 'carry'; tools.mouth(true); tools.chime(); } }
      else if (stage === 'carry') { if (dist(cat, at) < TEND_R + 0.5) { stage = 'tend'; tools.mouth(false); still = 0; } }
      else if (stage === 'tend') {
        const slow = was ? dist(was, cat) / Math.max(dt, 1e-3) < STILL_MS : true;
        still = dist(cat, at) < TEND_R && slow ? still + dt : 0;
        if (still >= TEND_S) { stage = 'well'; gem.visible = false; who.rest('stand'); tools.sparkle(at); tools.chime(); still = 0; }
      } else if (stage === 'well') {
        still += dt;
        if (still > 0.8 && who.walkTo(home, 1.4, dt)) return 'done';
        if (still > 7) return 'done';
      }
      was = { x: cat.x, z: cat.z };
      return null;
    },
    target: () => (stage === 'fetch' ? store : stage === 'carry' || stage === 'tend' ? at : null),
    dispose() { tools.mouth(false); gem.removeFromParent(); who.group.removeFromParent(); },
  };
}

// ---- deed 3: sort the herb store -----------------------------------------------------------------------------------
// Three piles at the den's door glow one after another; touch them in that order. A wrong touch only starts the glow again.
/** @param {StoryHost} host @param {string} place @param {Tools} tools @returns {Deed} */
export function sortDeed(host, place, tools) {
  const spots = storeSpots(place);
  const order = pileOrder(place);
  const piles = spots.map((at, i) => put(host, pile(PILE_COLOURS[i]), okSpot(host, at, at)));
  let step = 0, clock = 0, hold = 0, last = -1; // (`last`: the pile she stands on, which counts once until she steps off it)
  const GLOW = 0.8, GAP = 0.25, REST = 2.2;
  const loop = order.length * (GLOW + GAP) + REST;
  /** @param {THREE.Object3D & { userData: { glow?: (k: number) => void } }} p @param {number} k */
  const glow = (p, k) => p.userData.glow?.(k);
  return {
    update(dt, cat) {
      clock += dt;
      hold = Math.max(0, hold - dt);
      piles.forEach((p, i) => {
        const k = clock % loop;
        const slot = order.indexOf(i);
        const into = k - slot * (GLOW + GAP);
        const on = into >= 0 && into < GLOW ? Math.sin((into / GLOW) * Math.PI) : 0;
        glow(p, Math.max(on, step > order.indexOf(i) ? 0.35 : 0));
      });
      const i = spots.findIndex((s) => dist(cat, s) < PILE_R);
      if (i < 0) last = -1;
      if (hold > 0 || i < 0 || i === last) return null; // (the touch just made is still settling)
      last = i;
      if (i === order[step]) { step++; hold = 0.5; tools.chime(); tools.sparkle(spots[i]); if (step >= order.length) return 'done'; }
      else if (step > 0 || i !== order[0]) { step = 0; hold = 0.8; clock = 0; }
      return null;
    },
    target: () => spots[order[step]] ?? null,
    dispose() { for (const p of piles) p.removeFromParent(); },
  };
}

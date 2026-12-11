// The queen's three deeds (docs/superpowers/specs/2026-12-06-role-quests-design.md, section 5.3), and the kits' walk her duty makes. Same shape as
// deeds.js: each deed is a small machine the controller (index.js) drives once a frame; update(dt, cat) says 'done' when it is over, and nothing
// can fail her. The camp's real kits are put out of the way for the length of a deed that uses their places and put back on dispose
// (createCampHide); actors in their coats stand in. Followers use the lead mover on her own footprints. Lazy, with the role quests' chunk.
import { createActor, createCampHide } from '../placestory/longdry/actors.js';
import { leadMover } from '../jobs/movers.js';
import { RANK_SCALE } from '../clancast.js';
import { campLayout } from '../world/camplayout.js';
import { isWalkableAt } from '../player.js';
import { stillMotion } from '../reducedmotion.js';
import { castMember, pathEnd, homeSpot, mossSpot, hideSpots, storeSpots } from './anchors.js';
import { moss, glint } from './meshes.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {import('../types/placestory.js').StoryHost} StoryHost */
/** @typedef {import('./deeds.js').Deed} Deed */
/** @typedef {import('./deeds.js').Tools} Tools */

export const FIND_R = 1.3; // metres: a hiding kit is found by walking up to it
export const MOSS_R = 1.0; // a bundle is picked up by walking over it
export const LAY_R = 1.5; // and laid in the nest by walking to its place
const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
/** @type {Deed} */
const NOTHING = Object.freeze({ update: () => 'done', target: () => null, dispose() {} });

/** @template {import("three").Object3D} T @param {StoryHost} host @param {T} o @param {Pt} p @param {number} [lift] @returns {T} */
function put(host, o, p, lift = 0) {
  o.position.set(p.x, host.ground.y(p.x, p.z) + lift, p.z);
  return host.add(o);
}

// ---- kits that follow her -----------------------------------------------------------------------------------------------------------
// `slots` are the camp kits that stand in as actors at `starts`; each follows her along `legs` (a spot to lead them to, then the next). With `hide` they
// sit where they are until she walks up to them (a glint shows over one inside the nose's reach). Done when every kit is at the last leg.
/** @param {StoryHost} host @param {string} place @param {Tools} tools @param {{ slots: number[], starts: Pt[], legs: Pt[], hide?: boolean, clan?: string }} o `clan`: whose cats follow her (another clan's, as a guest, when it is not this place's: then no camp cat is put away) @returns {Deed} */
export function packDeed(host, place, tools, { slots, starts, legs, hide = false, clan = place }) {
  const members = slots.map((s) => castMember(clan, s));
  if (members.some((m) => !m) || starts.length < slots.length || !legs.length) return NOTHING;
  const camp = createCampHide(host.session, (c) => slots.includes(/** @type {{ slot?: number }} */ (c).slot ?? -1));
  if (clan === place) camp.hide();
  const wet = (/** @type {number} */ x, /** @type {number} */ z) => !isWalkableAt(/** @type {never} */ (host.areaData), x, z);
  const mover = (/** @type {Pt} */ from, /** @type {Pt} */ to) => leadMover({ start: from, home: to, near: 2.2, far: 6, call: 10, speed: 1.8, trail: true, wet });
  const kits = slots.map((_, i) => {
    const m = /** @type {NonNullable<ReturnType<typeof castMember>>} */ (members[i]);
    const at = starts[i];
    const who = createActor(host, { name: `rq:little${i}`, coat: /** @type {never} */ (m.style), scale: /** @type {Record<string, number>} */ (RANK_SCALE)[m.rank] ?? 0.6, x: at.x, z: at.z, yaw: i * 2.1, pose: 'perch' });
    const g = hide ? put(host, glint(), at, 0.9) : null;
    if (g) g.name = 'rq:littleglint';
    const mv = mover(at, legs[0]);
    return { who, at, g, leg: 0, mv, s: mv.init(), found: !hide, done: false };
  });
  let clock = 0, over = 0;
  const bob = stillMotion(host.reducedMotion) ? 0 : 0.06; // the "find me" sign's rise and fall
  return {
    update(dt, cat) {
      clock += dt;
      const c = { x: cat.x, z: cat.z, running: false, stalking: false, pounced: false, interacted: false };
      for (const k of kits) {
        k.who.animate(dt);
        if (!k.found) {
          if (k.g) { k.g.visible = dist(k.at, cat) < tools.reach(); k.g.position.y = host.ground.y(k.at.x, k.at.z) + 0.9 + Math.sin(clock * 3 + k.at.x) * bob; }
          if (dist(k.at, cat) < FIND_R) { k.found = true; if (k.g) k.g.visible = false; k.who.rest('follow'); tools.chime(); tools.sparkle(k.at); }
          continue;
        }
        if (k.done) continue;
        k.s = k.mv.step(k.s, c, dt);
        k.who.walkTo({ x: k.s.x, z: k.s.z }, 4, dt);
        const to = legs[k.leg];
        if (!k.s.done && !(dist(k.s, to) < 4 && dist(cat, to) < 4)) continue; // (the kit stops short of her, so "there" is: both within a few metres of the spot)
        if (k.leg < legs.length - 1) { k.leg++; k.mv = mover(to, legs[k.leg]); k.s = { ...k.mv.init(), x: k.s.x, z: k.s.z }; }
        else { k.done = true; k.who.rest('perch'); }
      }
      if (!kits.every((k) => k.done)) return null;
      if (over === 0) { tools.sparkle(legs[legs.length - 1]); tools.chime(); }
      over += dt;
      return over > 1.4 ? 'done' : null;
    },
    target() {
      const lost = kits.find((k) => !k.found);
      if (lost) return lost.at;
      const k = kits.find((q) => !q.done);
      if (!k) return null;
      return (k.s.mode === 'wait' || k.s.mode === 'call') && dist(k.s, legs[k.leg]) > 3 ? { x: k.s.x, z: k.s.z } : legs[k.leg];
    },
    dispose() { for (const k of kits) { k.who.group.removeFromParent(); k.g?.removeFromParent(); } camp.restore(); },
  };
}

// ---- deed 1: a kit who wandered off --------------------------------------------------------------------------------------------------
/** @param {StoryHost} host @param {string} place @param {Tools} tools @returns {Deed} */
export function wanderDeed(host, place, tools) {
  const far = pathEnd(place), door = homeSpot(place);
  return far && door ? packDeed(host, place, tools, { slots: [2], starts: [far], legs: [door] }) : NOTHING;
}

// ---- deed 3: hide and seek -----------------------------------------------------------------------------------------------------------
/** @param {StoryHost} host @param {string} place @param {Tools} tools @returns {Deed} */
export function hideDeed(host, place, tools) {
  const spots = hideSpots(place), door = homeSpot(place);
  return spots.length === 2 && door ? packDeed(host, place, tools, { slots: [2, 3], starts: spots, legs: [door], hide: true }) : NOTHING;
}

// ---- her duty: mind the kits -----------------------------------------------------------------------------------------------------------
// Both kits follow her out to the sunny spot and back to the den.
/** @param {StoryHost} host @param {string} place @param {Tools} tools @returns {Deed} */
export function mindDeed(host, place, tools) {
  const far = pathEnd(place), door = homeSpot(place), L = campLayout(place);
  return far && door && L && L.seats.kits.length >= 2 ? packDeed(host, place, tools, { slots: [2, 3], starts: L.seats.kits.slice(0, 2), legs: [far, door] }) : NOTHING;
}

// ---- deed 2: a soft nest -------------------------------------------------------------------------------------------------------------
// Three bundles of moss lie on the soft patch. Carry them one at a time to the den's door, where the nest grows.
/** @param {StoryHost} host @param {string} place @param {Tools} tools @returns {Deed} */
export function nestDeed(host, place, tools) {
  const patch = mossSpot(place), nest = storeSpots(place);
  if (!patch || nest.length < 3) return NOTHING;
  const bundles = [[-0.5, 0.1], [0.5, 0.2], [0, -0.55]].map(([dx, dz]) => {
    const at = { x: patch.x + dx, z: patch.z + dz };
    return { at, mesh: put(host, moss(), at), taken: false };
  });
  const laid = /** @type {import('three').Object3D[]} */ ([]);
  let carrying = false;
  return {
    update(dt, cat) {
      void dt;
      if (!carrying) {
        const b = bundles.filter((q) => !q.taken).sort((p, q) => dist(p.at, cat) - dist(q.at, cat))[0];
        if (b && dist(b.at, cat) < MOSS_R) { b.taken = true; b.mesh.visible = false; carrying = true; tools.mouth(true, 'moss'); tools.chime(); tools.sparkle(b.at); }
        return null;
      }
      const at = nest[laid.length];
      if (dist(cat, at) >= LAY_R) return null;
      carrying = false; tools.mouth(false); tools.chime(); tools.sparkle(at);
      const m = put(host, moss('rq:nest'), at);
      m.scale.setScalar(1.7);
      laid.push(m);
      return laid.length >= 3 ? 'done' : null;
    },
    target: () => (carrying ? nest[laid.length] : bundles.find((q) => !q.taken)?.at ?? null),
    dispose() { tools.mouth(false); for (const b of bundles) b.mesh.removeFromParent(); for (const m of laid) m.removeFromParent(); },
  };
}

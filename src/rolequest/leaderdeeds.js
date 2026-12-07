// The leader's three deeds (docs/superpowers/specs/2026-12-06-role-quests-design.md, section 5.5), and the call her duty makes. Same shape as
// deeds.js: each deed is a small machine the controller (index.js) drives once a frame; update(dt, cat) says 'done' when it is over, an optional
// meow(cat) hears her call, and nothing can fail her (a call she does not make is made for her after a while of standing still; a neighbour only waits).
// The camp's rock cannot be stood on, so "the rock" is its foot (anchors.js rockFoot) with the old leader above on its top. Lazy.
import * as THREE from 'three';
import { buildCat } from '../cat/model.js';
import { createActor, createCampHide } from '../placestory/longdry/actors.js';
import { animateCat } from '../cat/animator.js';
import { RANK_SCALE } from '../clancast.js';
import { seatClan } from '../placestory/longdry/campring.js';
import { WAY, ROCK } from '../placestory/longdry/gathering.js';
import { castFor } from '../clancast.js';
import { RANK_KEYS } from '../wordset.js';
import { routePoint } from '../intruders.js';
import { rockFoot, castMember } from './anchors.js';
import { peaceOf } from './borderspots.js';
import { packDeed } from './queendeeds.js';
import { sendDeed } from './deputydeeds.js';
import { glint, borderPost } from './meshes.js';
import { lineFor } from './words.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {import('../types/placestory.js').StoryHost} StoryHost */
/** @typedef {import('./deeds.js').Tools} Tools */
/** @typedef {import('./deeds.js').Deed & { meow?: (cat: Pt) => void }} Deed */

export const FOOT_R = 1.9; // metres: she is at the rock's foot
export const CALL_R = 6; // a meow this near the rock calls the clan
export const STILL_S = 12; // seconds standing still at the foot, and the call is made for her
export const KEPT_S = 4.5; // seconds the clan sits round her
export const NOSE_R = 1.9, NOSE_S = 2; // metres to the neighbour, seconds still (touching noses)
export const STILL_MS = 0.6; // slower than this (m/s) counts as still
const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
/** @type {Deed} */
const NOTHING = Object.freeze({ update: () => 'done', target: () => null, dispose() {} });
const scaleOf = (/** @type {string} */ rank) => /** @type {Record<string, number>} */ (RANK_SCALE)[rank] ?? 0.85;

/** @template {import("three").Object3D} T @param {StoryHost} host @param {T} o @param {Pt} p @param {number} [lift] @returns {T} */
function put(host, o, p, lift = 0) {
  o.position.set(p.x, host.ground.y(p.x, p.z) + lift, p.z);
  return host.add(o);
}

/** How fast she is moving, from her last two positions. */
function pace() {
  /** @type {Pt | null} */ let last = null;
  return (/** @type {Pt} */ cat, /** @type {number} */ dt) => { const v = last ? dist(last, cat) / Math.max(dt, 1e-3) : 99; last = { x: cat.x, z: cat.z }; return v; };
}

// ---- deed 1: speak from the rock ---------------------------------------------------------------------------------------------------------
// A gold arrow stands at the rock's foot. At the foot she meows (or waits still a while) and the clan comes and sits round her, the old leader on
// the rock above. The clan stays a few seconds, then goes back to its places.
/** @param {StoryHost} host @param {string} place @param {Tools} tools @returns {Deed} */
export function rockDeed(host, place, tools) {
  const foot = rockFoot(place);
  if (!foot) return NOTHING;
  const g = put(host, glint(), foot, 1.2);
  g.visible = true;
  const speed = pace();
  /** @type {'go' | 'call' | 'sat'} */ let stage = 'go';
  /** @type {ReturnType<typeof seatClan>} */ let ring = null;
  const camp = createCampHide(host.session, () => true);
  let clock = 0, still = 0, kept = 0, told = false;
  const gather = () => {
    stage = 'sat'; g.visible = false; camp.hide(); tools.chime(); tools.sparkle(foot);
    ring = seatClan(host, place, foot, 'rq:ring');
    host.say(lineFor('rq.le.gathered'));
  };
  return {
    update(dt, cat) {
      clock += dt;
      if (stage !== 'sat') g.position.y = host.ground.y(foot.x, foot.z) + 1.2 + Math.sin(clock * 3) * 0.06;
      if (stage === 'go') { if (dist(cat, foot) < FOOT_R) { stage = 'call'; still = 0; if (!told) { told = true; host.say(lineFor('rq.le.meow')); } } return null; }
      if (stage === 'call') {
        if (dist(cat, foot) > FOOT_R + 2.5) { stage = 'go'; return null; }
        still = speed(cat, dt) < STILL_MS ? still + dt : 0;
        if (still >= STILL_S) gather();
        return null;
      }
      kept += dt;
      for (const c of ring?.cats ?? []) animateCat(c.group, 'requestPet', clock + c.phase, 0);
      return kept > KEPT_S ? 'done' : null;
    },
    meow(cat) { if (stage === 'call' && dist(cat, foot) < CALL_R) gather(); },
    target: () => (stage === 'sat' ? null : foot),
    dispose() { g.removeFromParent(); ring?.ring.removeFromParent(); camp.restore(); },
  };
}

// ---- deed 2: peace with a neighbour ------------------------------------------------------------------------------------------------------
// A post stands on the border with the first neighbour. When she reaches it that clan's leader comes in along its own route and waits; she
// stands still beside her a moment, and they touch noses.
/** @param {StoryHost} host @param {string} place @param {Tools} tools @returns {Deed} */
export function peaceDeed(host, place, tools) {
  const p = peaceOf(place);
  if (!p) return NOTHING;
  const post = put(host, borderPost('rq:peacepost'), p.mark);
  const g = put(host, glint(), p.mark, 1.1);
  g.visible = true;
  /** @type {ReturnType<typeof createActor> | null} */ let who = null;
  /** @type {'go' | 'come' | 'noses' | 'peace' | 'leave'} */ let stage = 'go';
  const speed = pace();
  let clock = 0, held = 0, over = 0;
  return {
    update(dt, cat) {
      clock += dt;
      g.position.y = host.ground.y(p.mark.x, p.mark.z) + 1.1 + Math.sin(clock * 3) * 0.06;
      if (stage === 'go') {
        if (dist(cat, p.mark) > 4) return null;
        stage = 'come'; g.visible = false; tools.chime();
        who = createActor(host, { name: 'rq:neighbour', coat: /** @type {never} */ (p.leader.style), scale: scaleOf(p.leader.rank), x: p.from.x, z: p.from.z, yaw: 0, pose: 'follow' });
        return null;
      }
      const a = /** @type {NonNullable<typeof who>} */ (who);
      a.animate(dt);
      if (stage === 'come') {
        if (a.walkTo(p.meet, 1.8, dt)) { stage = 'noses'; a.rest('perch'); a.face(cat); }
      } else if (stage === 'noses') {
        a.face(cat);
        const close = dist(a.group.position, cat) < NOSE_R;
        held = close && speed(cat, dt) < STILL_MS ? held + dt : 0;
        if (held >= NOSE_S) { stage = 'peace'; a.rest('sniff'); tools.chime(); tools.sparkle(p.meet); host.say(lineFor('rq.le.peace', p.leader.name)); }
      } else if (stage === 'peace') {
        over += dt;
        if (over > 2.2) { stage = 'leave'; a.rest('follow'); }
      } else {
        over += dt;
        a.walkTo(p.from, 1.8, dt);
        if (over > 3.6) return 'done';
      }
      return null;
    },
    target: () => (stage === 'go' ? p.mark : who && stage !== 'leave' ? { x: who.group.position.x, z: who.group.position.z } : null),
    dispose() { post.removeFromParent(); g.removeFromParent(); who?.group.removeFromParent(); },
  };
}

// ---- deed 3: lead three of her clan's cats to the Gathering ---------------------------------------------------------------------------------
// On a Pines walk (the island's Gathering is the Pines'): three warriors of her own clan wait near the bridge's foot and follow her over the
// bridge to the island's end of the way (the Long Dry's own way in, gathering.js WAY). There the ring forms (world/birthdaygathering.js
// planGathering: the other clans' cats sit round the Watch Rock, her own leader on top) and stays a few seconds.
/** The spots the three wait at, about four metres before the bridge's foot (the way's fourth point; a tree stands just east of it). */
export const gatherStarts = () => [[-4.4, -0.4], [-3.9, -1.4], [-4.6, 0.8]].map(([dx, dz]) => ({ x: WAY[3].x + dx, z: WAY[3].z + dz }));
/** @param {StoryHost} host @param {string} place the Pines @param {Tools} tools @param {string} [clan] whose cats she leads (her home clan's) @returns {Deed} */
export function gatherDeed(host, place, tools, clan = place) {
  const starts = gatherStarts();
  const goal = WAY[WAY.length - 1];
  const lead = packDeed(host, place, tools, { slots: [4, 5, 6], starts, legs: [goal], clan });
  if ([4, 5, 6].some((slot) => !castMember(clan, slot))) return NOTHING;
  const speaker = /** @type {import('../placestory/longdry/campring.js').Member | undefined} */ (/** @type {import('../placestory/longdry/campring.js').Member[]} */ (castFor(clan)).find((m) => m.rank === RANK_KEYS.leader));
  /** @type {import('three').Group | null} */ let ring = null;
  /** @type {{ group: import('three').Object3D, phase: number }[]} */ const sat = [];
  const going = new Set(/** @type {string[]} */ ([]));
  const camp = createCampHide(host.session, (c) => going.has(c.id));
  let stage = /** @type {'lead' | 'ring' | 'sat'} */ ('lead'), clock = 0, kept = 0;
  const form = () => {
    stage = 'ring';
    import('../world/birthdaygathering.js').then(({ planGathering }) => {
      if (disposed) return;
      const plan = planGathering(host.areaData, { speaker: speaker ?? null, perClan: 2 });
      if (!plan) { stage = 'sat'; kept = KEPT_S; return; }
      {
        ring = new THREE.Group();
        ring.name = 'rq:gathering';
        host.add(ring);
        const sit = (/** @type {import('../placestory/longdry/campring.js').Member} */ m, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {Pt} */ look) => {
          const group = buildCat(m.breed, undefined, { simple: true, style: m.style, scars: [] });
          group.scale.multiplyScalar(scaleOf(m.rank));
          group.position.set(x, y, z);
          group.rotation.y = Math.atan2(look.x - x, look.z - z) + Math.PI;
          group.traverse((o) => { o.userData.noCast = true; o.castShadow = false; });
          /** @type {import('three').Group} */ (ring).add(group);
          sat.push({ group, phase: sat.length * 0.7 });
        };
        if (speaker) sit(speaker, ROCK.x, host.ground.y(ROCK.x, ROCK.z) + plan.rock.y, ROCK.z, { x: ROCK.x - 8, z: ROCK.z });
        /** @type {import('../placestory/longdry/campring.js').Member[]} */ (/** @type {unknown} */ (plan.cats)).forEach((m, i) => {
          const seat = plan.seats[i];
          sit(m, seat.x, host.ground.y(seat.x, seat.z), seat.z, ROCK);
          going.add(m.id);
        });
        if (speaker) going.add(speaker.id);
        camp.hide(); tools.chime(); tools.sparkle(goal);
        host.say(lineFor('rq.le.gathering'));
        stage = 'sat';
      }
    }).catch(() => { stage = 'sat'; kept = KEPT_S; }); // (the chunk did not come: she has still led them there)
  };
  let disposed = false;
  return {
    update(dt, cat) {
      clock += dt;
      if (stage === 'lead') { if (lead.update(dt, cat) === 'done') form(); return null; }
      if (stage === 'sat') { kept += dt; for (const c of sat) animateCat(c.group, 'requestPet', clock + c.phase, 0); }
      return stage === 'sat' && kept > KEPT_S ? 'done' : null;
    },
    target: () => (stage === 'lead' ? lead.target() : null),
    dispose() { disposed = true; lead.dispose(); ring?.removeFromParent(); camp.restore(); },
  };
}

// ---- her duty: call the clan ---------------------------------------------------------------------------------------------------------------
// She calls from the rock (deed 1's call), the clan sits round, and she sends one patrol (the deputy's duty, deputydeeds.js sendDeed) that comes
// back to her with a find.
/** @param {StoryHost} host @param {string} place @param {Tools} tools @returns {Deed} */
export function callDeed(host, place, tools) {
  const call = rockDeed(host, place, tools);
  /** @type {Deed | null} */ let patrol = null;
  return {
    update(dt, cat) {
      if (!patrol) { if (call.update(dt, cat) === 'done') { call.dispose(); patrol = sendDeed(host, place, tools); } return null; }
      return patrol.update(dt, cat);
    },
    meow(cat) { call.meow?.(cat); },
    target: () => (patrol ? patrol.target() : call.target()),
    dispose() { call.dispose(); patrol?.dispose(); },
  };
}

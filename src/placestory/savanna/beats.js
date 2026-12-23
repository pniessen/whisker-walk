// ZURI AND THE DUST STORM: the three beats, one stage each (rules.js says the rules; scene.js draws). Nobody chases anyone, nothing is hurt, nothing can be failed, and every beat waits for ever.
//   SNEAK  creep up on the hiding cub.   CLIMB  she follows to the kopje; the cat hops up first, Zuri after, and her first roar is a squeak.
//   STORM  the dust comes; six animals and Zuri follow the cat home to the bank (a glow over home shows the way); then the golden hour.
import { leadMover } from '../../jobs/movers.js';
import { calfWet } from '../../world/savannaherd.js';
import { KOPJE, KOPJE_TOP } from '../../world/savannaplan.js';
import { ZURI_HIDES, RAMP_FOOT, ROCKS, ZURI_TOP, HOME, SHELTER, HOME_SPOTS } from './spots.js';
import { sneakStep, ON_TOP_Y, ROAR_S, STORM_RAMP_S, GOLD_RAMP_S, ramp } from './rules.js';
import { phrase } from '../../clanphrases.js';
import './words.js';

/** @typedef {{ x: number, y?: number, z: number }} At */
/** @typedef {{ host: import('../../types/placestory.js').StoryHost, S: ReturnType<typeof import('./scene.js').createSavannaScene>, audio?: { trill?: (v?: number, p?: number) => void, findChime?: () => void } }} Ctx */
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
const catFacts = (/** @type {At} */ p, /** @type {number} */ speed, /** @type {boolean} */ stalking) => ({ x: p.x, z: p.z, speed, running: speed > 3.5, stalking, pounced: false, interacted: false });
export const onTop = (/** @type {At} */ p) => (p.y ?? 0) >= ON_TOP_Y && dist(p, KOPJE_TOP) <= 3;

/** @param {Ctx} c */
export function createSneak(c) {
  const { S } = c, cub = S.cub;
  let s = { mode: 'hide', hide: 0, patience: 0, left: 0 };
  cub.show(true); cub.place(ZURI_HIDES[0]); cub.crouch(true);
  c.host.say(phrase('savanna.story.hide'));
  return {
    get found() { return s.mode === 'found'; },
    get state() { return s.mode; },
    get hide() { return ZURI_HIDES[s.hide]; },
    targets: () => [{ x: ZURI_HIDES[s.hide].x, z: ZURI_HIDES[s.hide].z, h: 0.9 }],
    update(/** @type {number} */ dt, /** @type {At} */ p, /** @type {number} */ sp, /** @type {boolean} */ stalking) {
      const was = s.mode;
      if (was === 'found') return;
      s = sneakStep(s, { d: dist(p, cub.at), speed: sp, stalking }, dt, ZURI_HIDES.length);
      if (was === 'hide' && s.mode === 'tumble') { cub.crouch(false); cub.arc(ZURI_HIDES[s.hide], 0.9, 0.35, true); c.audio?.trill?.(0.3, 3.2); }
      else if (was === 'tumble' && s.mode === 'hide') { cub.crouch(true); }
      else if (was === 'hide' && s.mode === 'found') {
        cub.crouch(false); cub.face(p); cub.arc({ x: cub.at.x + (p.x - cub.at.x) * 0.3, z: cub.at.z + (p.z - cub.at.z) * 0.3 }, 0.5, 0.4);
        S.sparkle({ x: cub.at.x, y: 0.8, z: cub.at.z }); c.audio?.findChime?.();
        c.host.say(phrase('savanna.story.found'));
      }
      if (s.mode === 'hide') cub.face(p);
    },
  };
}

/** @param {Ctx} c */
export function createClimb(c) {
  const { S } = c, cub = S.cub;
  const fresh = () => leadMover({ start: { x: cub.at.x, z: cub.at.z }, home: RAMP_FOOT, near: 1.8, far: 6, call: 11, speed: 1.9, trail: true, wet: calfWet });
  let mover = fresh(), ms = mover.init();
  let phase = /** @type {'follow' | 'hop' | 'roar' | 'done'} */ ('follow'), t = 0;
  let hid = false;
  return {
    get phase() { return phase; },
    get roared() { return phase === 'done'; },
    get atFoot() { return ms.done; },
    targets: () => [ms.done ? { x: KOPJE_TOP.x, z: KOPJE_TOP.z, h: 1 + KOPJE_TOP.y } : { x: RAMP_FOOT.x, z: RAMP_FOOT.z, h: 0.8 }],
    update(/** @type {number} */ dt, /** @type {At} */ p, /** @type {number} */ sp, /** @type {boolean} */ stalking) {
      if (phase === 'done') return;
      if (phase === 'follow') {
        if (!hid) { hid = true; cub.crouch(false); }
        const before = { x: ms.x, z: ms.z };
        ms = mover.step(ms, catFacts(p, sp, stalking), dt);
        cub.set(ms);
        if (dist(before, ms) > 1e-4) cub.face(ms.x === before.x && ms.z === before.z ? p : { x: ms.x + (ms.x - before.x), z: ms.z + (ms.z - before.z) });
        else cub.face(p);
        if (ms.done && onTop(p)) {
          phase = 'hop'; t = 0;
          ROCKS.forEach((r, i) => S.later(0.6 * i, () => cub.arc(r, 0.5, 0.5, false, KOPJE.tiers[i].y)));
          S.later(0.6 * ROCKS.length, () => cub.arc(ZURI_TOP, 0.5, 0.4, false, KOPJE_TOP.y));
        } else if (ms.done && dist(p, RAMP_FOOT) > 12) { mover = fresh(); ms = mover.init(); } // (she walked off: Zuri comes along again)
        return;
      }
      t += dt;
      if (phase === 'hop' && t >= 0.6 * (ROCKS.length + 1) + 0.1) {
        phase = 'roar'; t = 0;
        cub.face(p); S.sparkle({ x: cub.at.x, y: cub.at.y + 0.8, z: cub.at.z }, 0xffd47a, 12);
        c.audio?.trill?.(0.45, 1.5); c.audio?.findChime?.();
        c.host.say(phrase('savanna.story.roar'));
      } else if (phase === 'roar' && t >= ROAR_S) phase = 'done';
    },
  };
}

/** @param {Ctx} c */
export function createStorm(c) {
  const { S } = c, cub = S.cub;
  const GATHER_R = 6; // an animal is home when it is this near the bank's middle and she is by (nobody is left behind: they stop when she stops)
  const GLIDE = 1.8; // m/s: home, each walks on to its own place
  const ZURI_HOME = { x: HOME.x + 0.4, z: HOME.z - 3 };
  const herd = SHELTER.map((from, i) => {
    S.herd[i].visible = true; S.setHerd(i, from);
    const m = leadMover({ start: from, home: HOME_SPOTS[i], near: 2.2 + 0.5 * (i % 3), far: 6, call: 12, speed: 1.7, trail: true, wet: calfWet });
    return { m, s: m.init(), home: false, began: false };
  });
  cub.place(RAMP_FOOT, S.y(RAMP_FOOT)); cub.crouch(false);
  const zm = leadMover({ start: RAMP_FOOT, home: ZURI_HOME, near: 1.6, far: 6, call: 12, speed: 2, trail: true, wet: calfWet });
  const zuri = { s: zm.init(), home: false };
  let t = 0, tGold = 0, roarIn = 4, phase = /** @type {'storm' | 'golden'} */ ('storm');
  c.host.say(phrase('savanna.story.storm'));
  S.look(0, 0);
  const glide = (/** @type {{ x: number, z: number }} */ s, /** @type {{ x: number, z: number }} */ to, /** @type {number} */ dt) => {
    const d = dist(s, to), most = GLIDE * dt;
    return d <= most ? { x: to.x, z: to.z } : { x: s.x + ((to.x - s.x) / d) * most, z: s.z + ((to.z - s.z) / d) * most };
  };
  const allHome = () => zuri.home && herd.every((h) => h.home);
  return {
    get phase() { return phase; },
    get home() { return allHome(); },
    /** the first animal still waiting in the lee of the rock (not yet following her), or null */
    get waiting() { const h = herd.find((q) => !q.began); return h ? { x: h.s.x, z: h.s.z } : null; },
    get golden() { return phase === 'golden' && tGold >= GOLD_RAMP_S; },
    /** the glow over home is always a goal; the herd waiting at the rock is the first */
    targets: () => (phase === 'golden' ? [] : [{ x: HOME.x, z: HOME.z, h: 6 }]),
    update(/** @type {number} */ dt, /** @type {At} */ p, /** @type {number} */ sp, /** @type {boolean} */ stalking) {
      t += dt;
      const f = catFacts(p, sp, stalking), bySide = dist(p, HOME) <= 9;
      herd.forEach((h, i) => {
        if (h.home) { h.s = { ...h.s, ...glide(h.s, HOME_SPOTS[i], dt) }; S.setHerd(i, h.s, HOME_SPOTS[i], dt); return; }
        if (!h.began) { // it waits in the lee of the rock until she comes within reach, and then follows from where she stands (not from her first footprint on the rock)
          if (dist(p, h.s) > 6) return;
          h.began = true; h.s = { ...h.s, crumbs: [] };
        }
        h.s = h.m.step(h.s, f, dt); S.setHerd(i, h.s, p, dt);
        if (dist(h.s, HOME) <= GATHER_R && bySide) h.home = true;
      });
      const before = { x: zuri.s.x, z: zuri.s.z };
      if (zuri.home) zuri.s = { ...zuri.s, ...glide(zuri.s, ZURI_HOME, dt) };
      else {
        if ((p.y ?? 0) > 0.5) zuri.s = { ...zuri.s, crumbs: [] }; // (while she is up on the rocks Zuri keeps only the footprints after the hop down)
        zuri.s = zm.step(zuri.s, f, dt); if (dist(zuri.s, HOME) <= GATHER_R && bySide) zuri.home = true; }
      cub.set(zuri.s);
      cub.face(dist(before, zuri.s) > 1e-4 ? { x: zuri.s.x + (zuri.s.x - before.x), z: zuri.s.z + (zuri.s.z - before.z) } : p);
      if (phase === 'storm') {
        S.look(ramp(t, STORM_RAMP_S, c.host.reducedMotion), 0);
        roarIn -= dt; // (Zuri calls now and then, so the way home can be heard as well as seen)
        if (roarIn <= 0) { roarIn = 7; c.audio?.trill?.(0.35, 1.5); S.sparkle({ x: cub.at.x, y: cub.at.y + 0.8, z: cub.at.z }, 0xffd47a, 6); }
        if (allHome()) { phase = 'golden'; tGold = 0; c.host.say(phrase('savanna.story.golden')); c.audio?.findChime?.(); S.sparkle({ x: HOME.x, y: 1.2, z: HOME.z }, 0xfff0b0, 16); }
        return;
      }
      tGold += dt;
      S.look(1, ramp(tGold, GOLD_RAMP_S, c.host.reducedMotion));
    },
  };
}

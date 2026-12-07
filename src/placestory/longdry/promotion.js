// The apprentice ceremony (the Long Dry's prologue, once her cat is given the apprentice rank): a cut sequence of about 25 seconds.
// The scene fades to her clan's camp, where the clan is gathered round her and the leader stands on the camp's rock; the leader calls
// the clan together, names her cat and its new name, and names her mentor, who steps forward to touch noses; then the clan calls her
// new name, and the scene fades back to where she was. The rank is already hers (host.rank, in the host's part()): this only shows it,
// and nothing is saved by it. Her cat stays where it is, still and out of sight; a copy of it sits at the camp.
//
// HOW IT HOLDS THE GAME. As the job's opening glimpse does (src/jobs/glimpselive.js): the camera is written AFTER player.update each
// frame (afterCamera, run by boot/walkframe.js), and the cat stands still through session.glimpseHold. When the scene is over it simply
// stops writing and the follow rig is back. Skip: the button, Escape, the pad's B, or a press held on the picture; the rank is hers
// either way. Reduced motion: cuts only, no fades, no hops. A second cat joining on this screen ends it at once. Lazy, with the chapters.
import * as THREE from 'three';
import { buildCat } from '../../cat/model.js';
import { animateCat } from '../../cat/animator.js';
import { catProfileFields } from '../../customcats.js';
import { isWalkableAt } from '../../player.js';
import { attachOwnTag } from '../../game/owntag.js';
import { castFor } from '../../clancast.js';
import { RANK_KEYS } from '../../wordset.js';
import { seatClan, STAND } from './campring.js';
import { createCampHide } from './actors.js';
import { herNameNow } from './hername.js';
import { apprenticeWords } from './apprenticewords.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, y: number, z: number }} Vec */
/** @typedef {{ from: number, to: number, a: { pos: Vec, look: Vec }, b: { pos: Vec, look: Vec } }} Shot */

export const TOTAL = 26.5; // seconds of the scene itself, without its fades
const FADE = 0.55; // seconds of black in, and out
const HOLD = 0.8; // seconds a press is held on the picture to skip
const WALK = 1.5; // the mentor's pace, metres a second
const TOUCH = 0.62; // metres between the two noses' cats at the touch
const PINK = 0xff8fb8, GOLD = 0xffe27a;
const smooth = (/** @type {number} */ u) => { const k = Math.min(1, Math.max(0, u)); return k * k * (3 - 2 * k); };
const lerp = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ u) => x + (y - x) * u;

/** @param {StoryHost} host @param {{ territory: string, before: string | null, onDone?: () => void, words?: Readonly<Record<'gather' | 'ready' | 'named' | 'mentor' | 'touch' | 'cheer' | 'begin' | 'skip', string>>, mentorRank?: string, ascend?: boolean }} spec `ascend`: at the end she goes up onto the rock (the leader ceremony; the mentor is the old leader, who has come down). `words`: another ceremony's lines in this one's beats (a role ceremony, src/rolequest/) @returns {{ active(): boolean, update(dt: number): void, afterCamera(dt: number): void, skip(): void, dispose(): void } | null} */
export function createApprentice(host, { territory, before, onDone, words, mentorRank, ascend = false }) {
  const stand = /** @type {Record<string, { x: number, z: number }>} */ (STAND)[territory];
  if (!stand) return null;
  const walk = /** @type {{ audio?: { meow?: (volume?: number, pitch?: number) => void, findChime?: () => void }, camera?: THREE.Camera }} */ (/** @type {unknown} */ (host.walk));
  const reduced = !!(host.reducedMotion || /** @type {{ reducedMotion?: boolean }} */ (host.walk).reducedMotion);
  const doc = globalThis.document;
  const name = herNameNow(host.progression.state);
  const camp = createCampHide(host.session, () => true);
  // her mentor: the clan's first warrior, who is among the seated ones (campring.js)
  const mentorMember = /** @type {import('./campring.js').Member | undefined} */ (/** @type {import('./campring.js').Member[]} */ (castFor(territory)).find((m) => m.rank === (mentorRank ?? RANK_KEYS.warrior)));
  const said = { words: words ?? apprenticeWords(territory, { mentor: mentorMember?.name ?? '', before, name }) };

  // down: the black comes over the walk; up: the camp fades in; play; ending: the black comes over the camp; back: the walk fades in
  let phase = /** @type {'down' | 'up' | 'play' | 'ending' | 'back' | 'done'} */ ('down');
  let fade = 0, clock = 0, cue = 0, skipped = false, held = 0, down = false, padReady = false;
  let seated = /** @type {ReturnType<typeof seatClan>} */ (null);
  let me = /** @type {THREE.Group | null} */ (null);
  let mentor = /** @type {import('./campring.js').Seated | null} */ (null);
  let mentorFrom = /** @type {Vec | null} */ (null);
  let cover = /** @type {HTMLElement | null} */ (null), button = /** @type {HTMLElement | null} */ (null);
  let catWas = true;
  const hold = /** @type {{ glimpseHold?: boolean }} */ (/** @type {unknown} */ (host.session));

  // ---- the basis of the shots: u runs from the rock to where she stands, s across it ----
  const state = { u: { x: 0, z: 1 }, s: { x: 1, z: 0 }, R: { x: 0, y: 0, z: 0 }, S: { x: 0, y: 0, z: 0 }, level: 0 };
  // The camera must stand where a cat could (a ledge camp has little room): the wanted spot is drawn in toward `from` until it is on
  // the camp's own level and clear of everything solid.
  const clear = (/** @type {number} */ x, /** @type {number} */ z, /** @type {{ x: number, z: number }} */ from) => {
    for (const k of [1, 0.85, 0.7, 0.55, 0.4, 0.25]) {
      const px = from.x + (x - from.x) * k, pz = from.z + (z - from.z) * k;
      if (isWalkableAt(/** @type {never} */ (host.areaData), px, pz) && Math.abs(host.ground.y(px, pz) - state.level) < 0.6) return { x: px, z: pz };
    }
    return { x: from.x + (x - from.x) * 0.2, z: from.z + (z - from.z) * 0.2 };
  };
  /** @param {number} a metres along u from where she stands @param {number} b metres along s @param {number} h metres over the ground there (never under where she stands) */
  const P = (a, b, h) => {
    const at = clear(stand.x + state.u.x * a + state.s.x * b, stand.z + state.u.z * a + state.s.z * b, stand);
    return { x: at.x, y: Math.max(host.ground.y(at.x, at.z), state.level) + h, z: at.z };
  };
  /** @param {number} a @param {number} b @param {number} h metres over where she stands */
  const Q = (a, b, h) => ({ x: stand.x + state.u.x * a + state.s.x * b, y: state.level + h, z: stand.z + state.u.z * a + state.s.z * b });
  const between = (/** @type {number} */ k, /** @type {number} */ h) => ({ x: lerp(state.R.x, stand.x, k), y: state.level + h, z: lerp(state.R.z, stand.z, k) });

  /** @type {Shot[]} */
  let shots = [];
  // a spot `out` metres from the rock toward where she stands, and `side` across, a little over the rock's top
  const fromRock = (/** @type {number} */ out, /** @type {number} */ side, /** @type {number} */ up) => {
    const at = clear(state.R.x + state.u.x * out + state.s.x * side, state.R.z + state.u.z * out + state.s.z * side, stand);
    return { x: at.x, y: state.R.y + up, z: at.z };
  };
  function planShots() {
    const touchB = -TOUCH / 2; // (the middle of the two cats, across the rock's line)
    const wide = between(0.55, 0.8);
    shots = [
      // the clan gathered, wide and a little high, easing in
      { from: 0, to: 6.5, a: { pos: P(8.5, 3.6, 3.0), look: wide }, b: { pos: P(6.2, 1.8, 2.2), look: wide } },
      // the leader on the rock, from a little below, closing
      { from: 6.5, to: 12.5, a: { pos: fromRock(3.6, 1.6, 0.15), look: rockLook() }, b: { pos: fromRock(2.6, 1.0, 0.3), look: rockLook() } },
      // the mentor steps out of the ring
      { from: 12.5, to: 16.0, a: { pos: P(3.4, -3.4, 1.3), look: Q(0, -0.3, 0.55) }, b: { pos: P(2.8, -2.6, 1.1), look: Q(0, touchB, 0.5) } },
      // the noses, close and from the side
      { from: 16.0, to: 20.5, a: { pos: P(2.0, touchB + 0.2, 0.85), look: Q(0, touchB, 0.4) }, b: { pos: P(1.6, touchB - 0.1, 0.7), look: Q(0, touchB, 0.42) } },
      // her new name called, the clan round her
      ascend
        ? { from: 20.5, to: TOTAL, a: { pos: P(5.0, -1.4, 1.2), look: rockLook() }, b: { pos: P(6.4, 1.2, 1.9), look: rockLook() } } // (her going up onto the rock)
        : { from: 20.5, to: TOTAL, a: { pos: P(4.6, -0.8, 0.9), look: Q(0, touchB, 0.55) }, b: { pos: P(6.0, 1.4, 1.8), look: Q(-0.5, touchB, 0.6) } },
    ];
  }
  const rockLook = () => ({ x: state.R.x, y: state.R.y + 0.5, z: state.R.z });

  const cam = { pos: { x: 0, y: 0, z: 0 }, look: { x: 0, y: 0, z: 0 } };
  function poseAt() {
    const shot = shots.find((s) => clock < s.to) ?? shots[shots.length - 1];
    const u = reduced ? 1 : smooth((clock - shot.from) / (shot.to - shot.from));
    const { a, b } = shot;
    cam.pos.x = lerp(a.pos.x, b.pos.x, u); cam.pos.y = lerp(a.pos.y, b.pos.y, u); cam.pos.z = lerp(a.pos.z, b.pos.z, u);
    cam.look.x = lerp(a.look.x, b.look.x, u); cam.look.y = lerp(a.look.y, b.look.y, u); cam.look.z = lerp(a.look.z, b.look.z, u);
    return cam;
  }

  // ---- the cast ----
  function build() {
    seated = seatClan(host, territory, stand, 'promo:ring');
    if (!seated) return false;
    const L = seated.layout;
    const R = { x: L.rock.x, z: L.rock.z };
    const len = Math.hypot(stand.x - R.x, stand.z - R.z) || 1;
    state.u = len > 0.8 ? { x: (stand.x - R.x) / len, z: (stand.z - R.z) / len } : { x: 0, z: 1 };
    state.s = { x: state.u.z, z: -state.u.x };
    state.level = host.ground.y(stand.x, stand.z);
    state.R = { x: R.x, y: host.ground.y(R.x, R.z) + L.rock.h, z: R.z };
    mentor = seated.cats.find((c) => c.member === mentorMember) ?? seated.cats[1] ?? null;
    mentorFrom = mentor ? { x: mentor.group.position.x, y: 0, z: mentor.group.position.z } : null;
    // her cat, as she walks it, sitting where she is to stand and facing the rock
    const profile = catProfileFields(host.progression.state);
    const { look, ...wear } = /** @type {Record<string, unknown>} */ (profile.accessories);
    me = buildCat(profile.breed, /** @type {never} */ (wear), { simple: true, ...(look ? { look: /** @type {never} */ (look) } : {}) });
    me.name = 'promo:her';
    me.traverse((o) => { o.userData.noCast = true; o.castShadow = false; });
    attachOwnTag(me, host.progression.state); // (her made cat's name tag, and her size)
    me.position.set(stand.x, state.level, stand.z);
    me.rotation.y = Math.atan2(R.x - stand.x, R.z - stand.z) + Math.PI;
    seated.ring.add(me);
    planShots();
    return true;
  }

  // ---- the beats ----
  const call = (/** @type {number} */ volume, /** @type {number} */ pitch) => walk.audio?.meow?.(volume, pitch);
  const hearts = (/** @type {number} */ n) => {
    const fx = /** @type {{ fx?: { burst?: (at: THREE.Vector3, color: number, count: number, opts?: object) => void } }} */ (/** @type {unknown} */ (host.session)).fx;
    if (!fx?.burst || !seated) return;
    const at = new THREE.Vector3();
    seated.cats.slice(0, n).forEach((c, i) => {
      at.copy(c.group.position).y += 0.7;
      fx.burst?.(at, i % 2 ? GOLD : PINK, 7, { ttl: 1.5, gravity: 0.25, speed: 0.9, size: 0.14 });
    });
    if (me) { at.copy(me.position).y += 0.6; fx.burst?.(at, PINK, 10, { ttl: 1.6, gravity: 0.25, speed: 1, size: 0.16 }); }
  };
  /** @type {{ t: number, run: () => void }[]} */
  const beats = [
    { t: 1.0, run: () => { host.say(said.words.gather); call(0.8, 0.75); } },
    { t: 5.2, run: () => host.say(said.words.ready) },
    { t: 8.8, run: () => { host.say(said.words.named); call(0.6, 0.9); } },
    { t: 12.8, run: () => host.say(said.words.mentor) },
    { t: 16.4, run: () => { host.say(said.words.touch); walk.audio?.findChime?.(); hearts(0); } },
    { t: 20.8, run: () => { host.say(said.words.cheer); for (let i = 0; i < 4; i++) call(0.7, 0.8 + i * 0.22); hearts(5); } },
    { t: 22.6, run: () => { call(0.6, 1.1); hearts(8); } },
    { t: 24.2, run: () => host.say(said.words.begin) },
  ];

  const touchSpot = () => ({ x: stand.x + state.s.x * -TOUCH, z: stand.z + state.s.z * -TOUCH });
  const faceTo = (/** @type {THREE.Object3D} */ g, /** @type {{ x: number, z: number }} */ to) => { g.rotation.y = Math.atan2(to.x - g.position.x, to.z - g.position.z) + Math.PI; };

  function animate(/** @type {number} */ dt) {
    if (!seated) return;
    const cheering = clock > 20.8 && !reduced;
    const touching = clock > 15.2 && clock < 20.5;
    for (const c of seated.cats) {
      if (c === mentor) continue;
      animateCat(c.group, 'requestPet', clock + c.phase, 0);
      if (cheering) c.group.position.y = host.ground.y(c.group.position.x, c.group.position.z) + Math.max(0, Math.sin((clock - 20.8) * 7 + c.phase * 3)) * 0.1;
    }
    if (mentor && mentorFrom) {
      const g = mentor.group, to = touchSpot();
      const start = reduced ? 12.5 : 13.0;
      if (clock >= start) {
        const d = Math.hypot(to.x - g.position.x, to.z - g.position.z);
        const step = reduced ? d : Math.min(d, WALK * dt);
        if (d > 0.02) {
          faceTo(g, to);
          g.position.x += ((to.x - g.position.x) / d) * step; g.position.z += ((to.z - g.position.z) / d) * step;
          g.position.y = host.ground.y(g.position.x, g.position.z);
          animateCat(g, 'follow', clock, WALK);
        } else {
          faceTo(g, stand);
          animateCat(g, touching ? 'sniff' : 'requestPet', clock, 0);
          if (cheering) g.position.y = host.ground.y(g.position.x, g.position.z) + Math.max(0, Math.sin((clock - 20.8) * 7)) * 0.1;
        }
      } else animateCat(g, 'requestPet', clock + mentor.phase, 0);
    }
    if (me) {
      if (clock > 15.0 && clock < 20.5 && mentor) { faceTo(me, mentor.group.position); animateCat(me, touching ? 'sniff' : 'requestPet', clock, 0); }
      else if (ascend && clock >= 20.5) {
        // up onto the rock: the way is a straight climb over 2.5 seconds, then she sits there facing the clan
        const u = reduced ? 1 : smooth((clock - 20.5) / 2.5);
        me.position.set(lerp(stand.x, state.R.x, u), lerp(state.level, state.R.y, u) + (reduced ? 0 : Math.sin(u * Math.PI) * 0.25), lerp(stand.z, state.R.z, u));
        faceTo(me, u < 1 ? { x: state.R.x, z: state.R.z } : stand);
        animateCat(me, u < 1 ? 'follow' : 'requestPet', clock, u < 1 ? 1.5 : 0);
      } else {
        if (clock >= 20.5 && seated) faceTo(me, { x: state.R.x, z: state.R.z });
        animateCat(me, 'requestPet', clock, 0);
        if (cheering) me.position.y = state.level + Math.max(0, Math.sin((clock - 20.8) * 7 + 1)) * 0.12;
      }
    }
  }

  // ---- the screen: the black, the Skip button, and what skips ----
  const events = /** @type {const} */ (['pointerdown', 'pointerup', 'pointercancel', 'keydown']);
  const onEvent = (/** @type {Event & { key?: string, target?: { tagName?: string } | null, repeat?: boolean }} */ e) => {
    if (e.type === 'keydown') { if (e.key === 'Escape' && !e.repeat) skip(); return; }
    down = e.type === 'pointerdown' && e.target?.tagName === 'CANVAS';
    if (!down) held = 0;
  };
  function show() {
    if (!doc?.body || cover) return;
    cover = doc.createElement('div');
    cover.id = 'promo-cover';
    cover.setAttribute?.('aria-hidden', 'true');
    cover.style.cssText = 'position:fixed;inset:0;background:#000;pointer-events:none;z-index:900;opacity:0';
    doc.body.appendChild(cover);
    button = doc.createElement('button');
    button.id = 'promo-skip';
    button.setAttribute('type', 'button');
    button.textContent = said.words.skip;
    button.style.cssText = 'position:fixed;right:max(12px,env(safe-area-inset-right));top:calc(max(12px,env(safe-area-inset-top)) + 8px);z-index:901;min-height:44px;min-width:88px;padding:8px 18px;font:700 18px sans-serif;color:#fff;background:rgba(20,26,38,0.72);border:2px solid rgba(255,255,255,0.7);border-radius:12px;cursor:pointer';
    button.addEventListener('click', skip);
    doc.body.appendChild(button);
    for (const type of events) doc.addEventListener?.(type, /** @type {EventListener} */ (onEvent), true);
  }
  function unshow() {
    for (const type of events) doc?.removeEventListener?.(type, /** @type {EventListener} */ (onEvent), true);
    cover?.remove(); button?.remove();
    cover = button = null;
  }
  const paint = () => { if (cover) cover.style.opacity = String(Math.min(1, Math.max(0, fade))); };
  // a fresh press of the pad's B (button 1); what is down when the scene begins does not count
  const pads = new Set();
  function padB() {
    const list = globalThis.navigator?.getGamepads?.();
    let fresh = false;
    for (let i = 0; list && i < list.length; i++) {
      const on = !!list[i]?.buttons?.[1]?.pressed;
      if (on && !pads.has(i) && padReady) fresh = true;
      if (on) pads.add(i); else pads.delete(i);
    }
    padReady = true;
    return fresh;
  }

  function skip() { skipped = true; }

  // the camp's end: her cat is the walk's again, the camera the follow rig's (it is written no more)
  function offCamp() {
    seated?.ring.removeFromParent();
    host.cat.visible = catWas;
    camp.restore();
  }
  function leave() {
    if (phase === 'up' || phase === 'play' || phase === 'ending') offCamp();
    hold.glimpseHold = false;
    unshow();
    phase = 'done';
    onDone?.();
  }

  let started = false;
  function begin() {
    started = true;
    catWas = host.cat.visible;
    hold.glimpseHold = true; // (she stands still from here)
    show();
  }
  const onCamp = () => phase === 'up' || phase === 'play' || phase === 'ending';

  return {
    active: () => phase !== 'done',
    update(dt) {
      if (phase === 'done') return;
      if (!started) begin();
      if (!skipped && (padB() || (down && (held += dt) >= HOLD))) skip();
      const rate = reduced ? 1 : dt / FADE; // (cuts only: every fade is one step)
      if (skipped && (phase === 'up' || phase === 'play')) phase = 'ending';
      else if (skipped && phase === 'down') phase = 'back';
      if (onCamp()) { camp.hide(); host.cat.visible = false; }
      if (phase === 'down') {
        fade = Math.min(1, fade + rate);
        if (fade >= 1) {
          if (build()) { phase = 'up'; host.cat.visible = false; } else { phase = 'back'; }
        }
      } else if (phase === 'up') {
        fade = Math.max(0, fade - rate);
        if (fade <= 0) phase = 'play';
      } else if (phase === 'play') {
        clock += dt;
        while (cue < beats.length && clock >= beats[cue].t) beats[cue++].run();
        if (clock >= (reduced ? TOTAL : TOTAL - FADE)) phase = 'ending';
      } else if (phase === 'ending') {
        fade = Math.min(1, fade + rate);
        if (fade >= 1) { offCamp(); phase = 'back'; }
      } else if (phase === 'back') {
        fade = Math.max(0, fade - rate);
        if (fade <= 0) { leave(); return; }
      }
      if (onCamp()) animate(dt);
      paint();
    },
    afterCamera() {
      if (!onCamp()) return;
      const camera = walk.camera;
      if (!camera) return;
      const pose = poseAt();
      camera.position.set(pose.pos.x, pose.pos.y, pose.pos.z);
      camera.lookAt(pose.look.x, pose.look.y, pose.look.z);
    },
    skip,
    dispose() { if (phase !== 'done') leave(); },
  };
}

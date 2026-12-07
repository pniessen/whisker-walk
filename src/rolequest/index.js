// The role quests, the medicine cat (docs/superpowers/specs/2026-12-06-role-quests-design.md, section 5.1): a lazy chunk joined to the
// walk's story seam behind ?rolequests=1 (hook.js), on a walk alone in a clan's territory. Three modes, one per walk:
//   quest    her open quest, in her own clan's territory: the old mentor by the den asks, three deeds (deeds.js), each paid once;
//   ceremony all three deeds done: the apprentice ceremony's pieces with the role's words, and the role is hers from its start;
//   duty     she wears the role, in any of the five territories: someone asks for plants, and the clan greets her (a guest in the
//            others), and her nose is one star keener (herb nose).
// Nothing here can fail her: a deed unfinished at the walk's end starts over, a thrown error ends the role's part of this walk and
// the walk goes on (host.js's note), and every award is an existing type, once per key. The look (the pouch) shows while she wears it.
import { createPlaceStory } from '../placestory/host.js';
import { rolesOf, ceremonyWaits, deedsDone, roleOn } from '../catroles.js';
import { setDeed, earnRole } from '../catrolewrites.js';
import { walkedCatId } from '../walkedcat.js';
import { effectStars, revealRange } from '../catstats/effects.js';
import { refreshOwnTag } from '../game/owntag.js';
import { CLAN_TERRITORIES } from '../rolequestflag.js';
import { createActor } from '../placestory/longdry/actors.js';
import { RANK_KEYS } from '../wordset.js';
import { mentorLook, mentorSpot, isClanPlace, hurtCat, setErrandSpots } from './anchors.js';
import { marker, glint, herb, pouch, POUCH_AT, MOUTH_AT } from './meshes.js';
import { plantsDeed, hurtDeed, sortDeed } from './deeds.js';
import { lineFor, ceremonyWords } from './words.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {import('./deeds.js').Deed} Deed */
/** @typedef {{ update(dt: number, cat: Pt, t: number): void, afterCamera(dt: number): void, busy(): boolean, activeDeed(): Deed | null, dispose(): void }} Controller */

export { CLAN_TERRITORIES };
const HEAR = 3.4; // metres from the mentor to hear her ask
const GLINT_AFTER = 40; // seconds of a deed without progress before a gold arrowhead shows over the next thing
const DUTY_AFTER = 8;
const GREET_R = 3.2;
const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

const DEEDS = [plantsDeed, hurtDeed, sortDeed];

/** @param {import('../types/placestory.js').StoryHost} host @param {string} place @param {{ note: (where: string, err: unknown) => void }} o @returns {Controller} */
export function createController(host, place, o) {
  const w = /** @type {{ log: { award(t: string, k: string, l: string): number, awardOnce(t: string, k: string, l: string): number } }} */ (/** @type {unknown} */ (host.walk));
  const walk = /** @type {{ audio?: { findChime?: () => void }, seed?: number }} */ (/** @type {unknown} */ (host.walk));
  const state = () => host.progression.state;
  const save = (/** @type {(s: import('../types/save.js').State) => boolean} */ fn) => /** @type {{ savePlaceStory(f: typeof fn): boolean }} */ (/** @type {unknown} */ (host.progression)).savePlaceStory(fn);
  const id = () => walkedCatId(state());
  const home = () => state().clanPick?.mine ?? null;
  const mine = home() === place;
  const roles = rolesOf(state(), id());
  const worn = roleOn(state(), id()) === RANK_KEYS.medicine;
  const head = /** @type {import('three').Object3D} */ (/** @type {{ userData: { parts?: { head?: import('three').Object3D } } }} */ (host.cat).userData.parts?.head ?? host.cat);
  const breed = () => /** @type {{ userData: { breed?: string } }} */ (host.cat).userData.breed;
  const stars = () => {
    const s = effectStars(state(), id(), breed());
    return worn ? { ...s, senses: Math.min(5, s.senses + 1) } : s; // herb nose: one star keener while she wears the role
  };
  let mouth = /** @type {import('three').Object3D | null} */ (null);
  const tools = {
    chime: () => walk.audio?.findChime?.(),
    sparkle: (/** @type {Pt} */ at) => host.session.fx?.burst({ x: at.x, y: host.ground.y(at.x, at.z) + 0.6, z: at.z }, 0xffe27a, 12),
    mouth(/** @type {boolean} */ on) {
      if (on && !mouth) { mouth = herb('rq:mouth-herb'); mouth.position.set(MOUTH_AT.x, MOUTH_AT.y, MOUTH_AT.z); mouth.rotation.x = Math.PI / 2; mouth.scale.setScalar(0.8); head.add(mouth); }
      else if (!on && mouth) { mouth.removeFromParent(); mouth = null; }
    },
    reach: () => revealRange(breed(), stars()),
  };

  // the look: a herb pouch at the neck, unless a collar or a neck thing is worn there
  const eq = state().equipped;
  const pouchMesh = worn && !eq.neck && !eq.collar ? pouch() : null;
  if (pouchMesh) { pouchMesh.position.set(POUCH_AT.x, POUCH_AT.y, POUCH_AT.z); head.add(pouchMesh); }

  const rank = roles.quest === RANK_KEYS.medicine && !roles.held.includes(RANK_KEYS.medicine);
  const look = mentorLook(place);
  const seat = mentorSpot(place);
  const wants = rank && mine && !!look && !!seat;
  const mentor = wants ? createActor(host, { name: 'rq:mentor', coat: /** @type {never} */ (look.style), scale: 0.95, x: seat.x, z: seat.z, yaw: 0, pose: 'perch' }) : null;
  const gem = mentor ? host.add(marker()) : null;
  const hint = host.add(glint());
  let clock = 0, idle = 0;
  /** @type {Deed | null} */ let deed = null;
  let deedBit = -1;
  /** @type {{ update(dt: number): void, afterCamera(dt: number): void, active(): boolean, dispose(): void } | null} */ let scene = null;
  let sceneAsked = false, doneAt = -1;
  let duty = /** @type {{ phase: 'wait' | 'run' | 'over', d: Deed | null }} */ ({ phase: 'wait', d: null });
  let greeted = false;
  const bit = () => [0, 1, 2].find((b) => !(deedsDone(state(), id(), RANK_KEYS.medicine) & (1 << b))) ?? -1;
  const mentorName = look?.name ?? '';

  const finishDeed = () => {
    const b = deedBit;
    deed?.dispose(); deed = null; deedBit = -1; idle = 0; hint.visible = false;
    if (b < 0) return;
    save((s) => setDeed(s, id(), RANK_KEYS.medicine, b));
    const line = [lineFor('rq.med.done.0'), lineFor('rq.med.done.1', hurtCat(place)?.name ?? ''), lineFor('rq.med.done.2', mentorName)][b];
    w.log.awardOnce('placejob', `place-job:rolequest-medicine${b}:senses`, line);
    if (bit() < 0) doneAt = clock;
  };

  const startScene = () => {
    sceneAsked = true;
    import('../placestory/longdry/promotion.js').then(({ createApprentice }) => {
      if (disposed) return;
      const name = host.progression.state.customCats?.find((c) => c.id === id())?.name ?? null;
      const words = ceremonyWords(place, { mentor: mentorName || hurtCat(place)?.name || '', name });
      // the role is hers from the ceremony's start; the card shows it at once
      save((s) => earnRole(s, id(), RANK_KEYS.medicine));
      w.log.awardOnce('quest', 'rolequest-ceremony-medicine', lineFor('rq.med.award'));
      refreshOwnTag(host.cat, host.progression.state);
      scene = createApprentice(host, { territory: place, before: null, words });
    }, (err) => o.note('area', err));
  };

  const askLine = (/** @type {number} */ b) => [lineFor('rq.med.ask.0', mentorName), lineFor('rq.med.ask.1', mentorName, hurtCat(place)?.name ?? ''), lineFor('rq.med.ask.2', mentorName)][b];

  /** @param {number} dt @param {Pt} cat @param {number} t */
  function update(dt, cat, t) {
    clock += dt;
    if (scene) { scene.update(dt); return; }
    if (rank && mine && ceremonyWaits(state(), id()) && !sceneAsked && clock > 2.5 && (doneAt < 0 || clock - doneAt > 3)) { startScene(); return; }
    if (mentor && seat && gem) {
      mentor.animate(dt);
      gem.position.set(seat.x, host.ground.y(seat.x, seat.z) + 1.5 + Math.sin(clock * 2.4) * 0.07, seat.z);
      gem.rotation.y = clock * 1.6;
      gem.visible = !deed && bit() >= 0;
      if (!deed && bit() >= 0 && dist(cat, seat) < HEAR) {
        const b = bit();
        deed = DEEDS[b](host, place, tools); deedBit = b; idle = 0;
        host.say(askLine(b));
      }
    }
    if (deed) {
      idle += dt;
      const r = deed.update(dt, cat);
      const to = deed.target();
      hint.visible = idle > GLINT_AFTER && !!to;
      if (to) hint.position.set(to.x, host.ground.y(to.x, to.z) + 2.4 + Math.sin(clock * 3) * 0.1, to.z);
      if (r === 'done') finishDeed();
    }
    // the clan's duty and greetings, once she wears the role
    if (worn && !deed) {
      const list = /** @type {{ name: string, group: { position: import('three').Vector3 } }[]} */ (/** @type {{ clanCats?: { list?: unknown[] } }} */ (host.session).clanCats?.list ?? []);
      if (!greeted) {
        const near = list.find((c) => dist(c.group.position, cat) < GREET_R);
        if (near && clock > 3) { greeted = true; host.say(lineFor(mine ? 'rq.hello' : 'rq.guest', near.name)); }
      }
      if (duty.phase === 'wait' && clock > DUTY_AFTER && greeted && list.length) {
        duty = { phase: 'run', d: plantsDeed(host, place, tools, Math.floor((walk.seed ?? 0) % 7)) };
        host.say(lineFor('rq.duty.ask', list[0].name));
      } else if (duty.phase === 'run' && duty.d) {
        if (duty.d.update(dt, cat) === 'done') { duty.d.dispose(); duty = { phase: 'over', d: null }; w.log.award('errand', 'errand-sniff', lineFor('rq.duty.done')); }
      }
    }
    void t;
  }
  let disposed = false;
  return {
    update,
    busy: () => !!scene?.active(),
    activeDeed: () => deed,
    afterCamera: (/** @type {number} */ dt) => scene?.afterCamera(dt),
    dispose() {
      disposed = true;
      deed?.dispose(); duty.d?.dispose(); scene?.dispose(); tools.mouth(false);
      for (const m of [pouchMesh, gem, hint, mentor?.group]) m?.removeFromParent();
    },
  };
}

// What the walk calls on `session.story`: the place's own story (or none) with the role quests beside it.
/** @param {unknown} session @param {import('../types/placestory.js').StoryLive & { offer?: Function, host?: unknown } | null} inner @param {{ place: string, resumed: boolean, note: (where: string, err: unknown) => void, walk: Record<string, unknown> }} o */
export function joinRoleQuest(session, inner, o) {
  const own = inner?.host ? null : createPlaceStory({ start: () => ({}) }, { place: o.place, session: /** @type {never} */ (session), resumed: o.resumed, note: o.note, walk: o.walk });
  const host = /** @type {import('../types/placestory.js').StoryHost | undefined} */ (inner?.host ?? own?.host);
  /** @type {ReturnType<typeof createController> | null} */ let ctl = null;
  const safe = (/** @type {() => void} */ fn) => { try { fn(); } catch (err) { o.note('area', err); ctl?.dispose(); ctl = null; } };
  let gone = false;
  if (host && isClanPlace(o.place)) import('../errands/spots.js').then((m) => { setErrandSpots(m.ERRAND_SPOTS); if (!gone) safe(() => { ctl = createController(host, o.place, o); }); }, (err) => o.note('area', err));
  const base = inner ?? {};
  return {
    ...base,
    host: host ?? inner?.host,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {import('three').Vector3} */ catPos) {
      inner?.update?.(dt, t, catPos);
      safe(() => ctl?.update(dt, catPos, t));
    },
    afterCamera(/** @type {number} */ dt) { inner?.afterCamera?.(dt); safe(() => ctl?.afterCamera(dt)); },
    busy: () => inner?.busy?.() === true || ctl?.busy() === true,
    paused() { inner?.paused?.(); },
    settled() { inner?.settled?.(); },
    prompt: (/** @type {import('three').Vector3} */ p) => inner?.prompt?.(p) ?? null,
    interact() { inner?.interact?.(); },
    meow(/** @type {import('three').Vector3} */ p) { inner?.meow?.(p); },
    jump: () => inner?.jump?.() === true,
    noClimb: () => inner?.noClimb?.() === true,
    softPaws: () => inner?.softPaws?.() === true,
    paw: () => inner?.paw?.() ?? null,
    dispose() { gone = true; safe(() => ctl?.dispose()); inner?.dispose?.(); own?.dispose?.(); },
    controller: () => ctl,
  };
}

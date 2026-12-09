// The role quests, the medicine cat, the elder and the queen (docs/superpowers/specs/2026-12-06-role-quests-design.md, section 5.1): a lazy chunk joined to the
// walk's story seam behind ?rolequests=1 (hook.js), on a walk alone in a clan's territory. Three modes, one per walk:
//   quest    her open quest, in her own clan's territory: the old mentor by the den asks, three deeds (deeds.js), each paid once;
//   ceremony all three deeds done: the apprentice ceremony's pieces with the role's words, and the role is hers from its start;
//   duty     she wears the role, in any of the five territories: someone asks for plants, and the clan greets her (a guest in the
//            others), and her nose is one star keener (herb nose).
// Nothing here can fail her: a deed unfinished at the walk's end starts over, a thrown error ends the role's part of this walk and
// the walk goes on (host.js's note), and every award is an existing type, once per key. The look (the pouch) shows while she wears it.
import { createPlaceStory } from '../placestory/host.js';
import { nearAny } from '../game/stepnear.js';
import { rolesOf, ceremonyWaits, deedsDone, roleOn } from '../catroles.js';
import { setDeed, earnRole } from '../catrolewrites.js';
import { walkedCatId } from '../walkedcat.js';
import { shownName } from '../catrole.js';
import { sanitizeCatRole } from '../catrole.js';
import { effectStars, revealRange, BRAVE_AT } from '../catstats/effects.js';
import { refreshOwnTag } from '../game/owntag.js';
import { CLAN_TERRITORIES } from '../rolequestflag.js';
import { createActor } from '../placestory/longdry/actors.js';
import { RANK_KEYS } from '../wordset.js';
import { mentorLook, mentorSpot, isClanPlace, hurtCat, setErrandSpots, castMember, elderSeat, leaderSeat, campSpots, oldLeaderSeat } from './anchors.js';
import { marker, glint, herb, mouse, moss, pouch, POUCH_AT } from './meshes.js';
import { plantsDeed, hurtDeed, sortDeed } from './deeds.js';
import { storiesDeed, pathDeed, freshKillDeed } from './elderdeeds.js';
import { createTrot, trotAllowed } from './trot.js';
import { wanderDeed, nestDeed, hideDeed, mindDeed } from './queendeeds.js';
import { stepAside } from './aside.js';
import { greyMuzzle, mossCollar, deputyScar } from './look.js';
import { lineFor, ceremonyWords, storyFor } from './words.js';
import { placeInMouth } from '../carrylook.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {import('./deeds.js').Deed} Deed */
/** @typedef {{ update(dt: number, cat: Pt, t: number): void, afterCamera(dt: number): void, busy(): boolean, activeDeed(): Deed | null, meow(at: Pt): void, dispose(): void }} Controller */

export { CLAN_TERRITORIES };
const HEAR = 3.4; // metres from the mentor to hear her ask
const GLINT_AFTER = 40; // seconds of a deed without progress before a gold arrowhead shows over the next thing
const DUTY_AFTER = 8;
const GREET_R = 3.2;
const FACE_R = 5; // metres: an intruder this near is faced down by a leader (stand your ground)
const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

const MED = RANK_KEYS.medicine, ELD = RANK_KEYS.elder, QUE = RANK_KEYS.queen, DEP = RANK_KEYS.deputy, LEA = RANK_KEYS.leader;
/** @typedef {import("./deeds.js").Tools} Tools */
/** @type {Record<string, ((host: import("../types/placestory.js").StoryHost, place: string, tools: Tools) => import("./deeds.js").Deed)[]>} */
const DEEDS = { [MED]: [plantsDeed, hurtDeed, sortDeed], [ELD]: [storiesDeed, pathDeed, freshKillDeed], [QUE]: [wanderDeed, nestDeed, hideDeed] };
// The deputy's and the leader's deeds are a download of their own (seniordeeds.js), handed in before any controller is built.
let senior = /** @type {typeof import('./seniordeeds.js')} */ (/** @type {unknown} */ (null));
export const setSeniorDeeds = (/** @type {typeof import('./seniordeeds.js')} */ m) => { senior = m; DEEDS[DEP] = [m.markDeed, m.patrolDeed, m.strangerDeed]; DEEDS[LEA] = [m.rockDeed, m.peaceDeed, m.gatherDeed]; };
const STATS = { [MED]: ['senses', 'senses', 'senses'], [ELD]: ['heart', 'agility', 'stealth'], [QUE]: ['heart', 'heart', 'senses'], [DEP]: ['senses', 'courage', 'courage'], [LEA]: ['courage', 'heart', 'courage'] }; // what each deed's place-job award grows
// each quest's line family (words.js 'rq.<kind>.'), and the word in its award keys (never a family rank word)
/** @type {Record<string, 'med' | 'el' | 'qu' | 'de' | 'le'>} */
const KIND = { [MED]: 'med', [ELD]: 'el', [QUE]: 'qu', [DEP]: 'de', [LEA]: 'le' };
const KEY = { [MED]: 'medicine', [ELD]: 'wise', [QUE]: 'keeper', [DEP]: 'patrol', [LEA]: 'speaker' };
const MENTOR_SLOT = { [ELD]: 1, [QUE]: 1, [DEP]: 0, [LEA]: 0 }; // the cast cat who asks, in the quests whose mentor is one of the camp's own
const SHARE_AFTER = 3; // seconds sitting in camp before an apprentice brings the elder a mouse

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
  const onRole = roleOn(state(), id());
  const wornMed = onRole === MED, wornEld = onRole === ELD, wornQue = onRole === QUE, wornDep = onRole === DEP, wornLea = onRole === LEA, worn = wornMed || wornEld || wornQue || wornDep || wornLea;
  const head = /** @type {import('three').Object3D} */ (/** @type {{ userData: { parts?: { head?: import('three').Object3D } } }} */ (host.cat).userData.parts?.head ?? host.cat);
  const breed = () => /** @type {{ userData: { breed?: string } }} */ (host.cat).userData.breed;
  const stars = () => {
    const s = effectStars(state(), id(), breed());
    return wornMed ? { ...s, senses: Math.min(5, s.senses + 1) } : s; // herb nose: one star keener while she wears the role
  };
  let mouth = /** @type {import('three').Object3D | null} */ (null);
  const tools = {
    chime: () => walk.audio?.findChime?.(),
    sparkle: (/** @type {Pt} */ at) => host.session.fx?.burst({ x: at.x, y: host.ground.y(at.x, at.z) + 0.6, z: at.z }, 0xffe27a, 12),
    mouth(/** @type {boolean} */ on, /** @type {'herb' | 'mouse' | 'moss'} */ kind = 'herb') {
      if (on && !mouth) { mouth = kind === 'mouse' ? mouse('rq:mouth-mouse') : kind === 'moss' ? moss('rq:mouth-moss') : herb('rq:mouth-herb'); mouth.scale.setScalar(0.8); host.add(mouth); placeInMouth(mouth, host.cat); }
      else if (!on && mouth) { mouth.removeFromParent(); mouth = null; }
    },
    reach: () => revealRange(breed(), stars()),
  };

  // the look: a herb pouch at the neck, unless a collar or a neck thing is worn there
  const eq = state().equipped;
  const pouchMesh = wornMed && !eq.neck && !eq.collar ? pouch() : null;
  if (pouchMesh) { pouchMesh.position.set(POUCH_AT.x, POUCH_AT.y, POUCH_AT.z); head.add(pouchMesh); }

  // the elder's look: a grey muzzle, colour only (look.js), taken off again on dispose
  const partsHead = /** @type {{ userData: { parts?: { head?: import('three').Object3D } } }} */ (host.cat).userData.parts?.head;
  const unGrey = wornEld && partsHead ? greyMuzzle(partsHead) : null;
  // the queen's look: a moss collar on the chest, colour only, unless a collar or a neck thing is worn there
  const partsBody = /** @type {{ userData: { parts?: { body?: import('three').Object3D } } }} */ (host.cat).userData.parts?.body;
  const unMoss = wornQue && !eq.neck && !eq.collar && partsBody ? mossCollar(partsBody) : null;
  // gentle: a stray in the lend-a-paw greeting trusts her faster (errands/lendpaw.js reads this)
  const catData = /** @type {{ userData: Record<string, unknown> }} */ (host.cat).userData;
  if (wornQue) catData.gentle = true;
  // the deputy's look: one healed scar across the shoulder, only while the role is worn and her look has a free scar place (look.js)
  const myLook = state().customCats?.find((c) => c.id === id())?.look;
  const unScar = wornDep ? deputyScar(host.cat, myLook) : null;
  // the clan's own deputy is a warrior while she wears the role (aside.js), and a sharper patrol: the intruders' notice carries farther
  const unAside = wornDep ? stepAside(host.session, place, RANK_KEYS.deputy) : null;
  if (wornDep) catData.sharpPatrol = true;
  // the old leader steps aside kindly: she joins the elders (the rock is hers) and is the leader again when the walk ends (aside.js), in her own camp only
  const oldSeat = wornLea && mine ? oldLeaderSeat(place) : null;
  const unOld = oldSeat ? stepAside(host.session, place, RANK_KEYS.leader, { as: RANK_KEYS.elder, to: { x: oldSeat.x, y: host.ground.y(oldSeat.x, oldSeat.z), z: oldSeat.z } }) : null;

  const quest = roles.quest === MED || roles.quest === ELD || roles.quest === QUE || roles.quest === DEP || roles.quest === LEA ? roles.quest : null;
  const rank = quest !== null && !roles.held.includes(quest);
  const elderQuest = quest === ELD || quest === QUE || quest === DEP || quest === LEA; // (a cat of the camp's own asks: the elder, the queen's elder, the deputy's leader)
  const k = KIND[quest ?? MED];
  const look = elderQuest ? null : mentorLook(place);
  const elderMember = elderQuest ? castMember(place, MENTOR_SLOT[/** @type {keyof typeof MENTOR_SLOT} */ (quest)]) : null;
  /** @type {{ x: number, z: number, y?: number } | null} */
  const seat = quest === DEP || quest === LEA ? leaderSeat(place) : elderQuest ? elderSeat(place) : mentorSpot(place);
  const wants = rank && mine && !!seat && (elderQuest ? !!elderMember : !!look);
  const deedsOf = DEEDS[quest ?? MED];
  const mentor = wants && look ? createActor(host, { name: 'rq:mentor', coat: /** @type {never} */ (look.style), scale: 0.95, x: seat.x, z: seat.z, yaw: 0, pose: 'perch' }) : null;
  const gem = wants ? host.add(marker()) : null;
  const hint = host.add(glint());
  let clock = 0, idle = 0;
  /** @type {Deed | null} */ let deed = null;
  let deedBit = -1;
  /** @type {{ update(dt: number): void, afterCamera(dt: number): void, active(): boolean, dispose(): void } | null} */ let scene = null;
  let sceneAsked = false, doneAt = -1;
  let duty = /** @type {{ phase: 'wait' | 'run' | 'over', d: Deed | null }} */ ({ phase: 'wait', d: null });
  const trot = wornQue ? createTrot(host, place) : null; // (the kits trot after her a few metres: trot.js)
  let greeted = false, shared = false, sitFor = 0;
  let lastCat = /** @type {Pt | null} */ (null);
  const bit = () => [0, 1, 2].find((b) => !(deedsDone(state(), id(), quest ?? MED) & (1 << b))) ?? -1;
  const mentorName = quest === LEA ? castMember(home() ?? place, 0)?.name ?? elderMember?.name ?? '' : elderMember?.name ?? look?.name ?? '';
  let facing = 0;

  const finishDeed = () => {
    const b = deedBit;
    deed?.dispose(); deed = null; deedBit = -1; idle = 0; hint.visible = false;
    if (b < 0) return;
    save((s) => setDeed(s, id(), quest ?? MED, b));
    const line = (elderQuest ? [lineFor(`rq.${k}.done.0`), lineFor(`rq.${k}.done.1`), lineFor(`rq.${k}.done.2`, mentorName)] : [lineFor('rq.med.done.0'), lineFor('rq.med.done.1', hurtCat(place)?.name ?? ''), lineFor('rq.med.done.2', mentorName)])[b];
    w.log.awardOnce('placejob', `place-job:rolequest-${KEY[quest ?? MED]}${b}:${STATS[quest ?? MED][b]}`, line);
    if (bit() < 0) doneAt = clock;
  };

  const startScene = () => {
    sceneAsked = true;
    import('../placestory/longdry/promotion.js').then(({ createApprentice }) => {
      if (disposed) return;
      const rec = host.progression.state.customCats?.find((c) => c.id === id());
      const plain = rec?.name ?? null;
      // the leader's name takes the ending she always gets (RANK_SUFFIX.leader through shownName; the everyday set keeps the name)
      const name = quest === LEA && rec && plain ? shownName(plain, LEA, sanitizeCatRole(rec.catRole).stem) : plain;
      const words = ceremonyWords(place, { mentor: mentorName || hurtCat(place)?.name || '', name }, k);
      // the role is hers from the ceremony's start; the card shows it at once
      save((s) => earnRole(s, id(), quest ?? MED));
      w.log.awardOnce('quest', `rolequest-ceremony-${KEY[quest ?? MED]}`, lineFor(`rq.${k}.award`));
      refreshOwnTag(host.cat, host.progression.state);
      scene = createApprentice(host, { territory: place, before: null, words, ...(quest === DEP || quest === LEA ? { mentorRank: RANK_KEYS.leader } : {}), ...(quest === LEA ? { ascend: true } : {}) }); // (the deputy's and the leader's mentor is the old leader: she comes down from the rock to touch noses; the new leader goes up)
    }, (err) => o.note('area', err));
  };

  const askLine = (/** @type {number} */ b) => elderQuest ? [lineFor(`rq.${k}.ask.0`, mentorName), lineFor(`rq.${k}.ask.1`, mentorName), lineFor(`rq.${k}.ask.2`, mentorName)][b] : [lineFor('rq.med.ask.0', mentorName), lineFor('rq.med.ask.1', mentorName, hurtCat(place)?.name ?? ''), lineFor('rq.med.ask.2', mentorName)][b];

  /** @param {number} dt @param {Pt} cat @param {number} t */
  function update(dt, cat, t) {
    clock += dt;
    if (mouth) placeInMouth(mouth, host.cat);
    if (scene) { scene.update(dt); return; }
    if (rank && mine && ceremonyWaits(state(), id()) && !sceneAsked && clock > 2.5 && (doneAt < 0 || clock - doneAt > 3)) { startScene(); return; }
    if (wants && seat && gem) {
      mentor?.animate(dt);
      gem.position.set(seat.x, host.ground.y(seat.x, seat.z) + (seat.y ?? 0) + 1.5 + Math.sin(clock * 2.4) * 0.07, seat.z);
      gem.rotation.y = clock * 1.6;
      gem.visible = !deed && bit() >= 0 && !(quest === LEA && bit() === 2);
      if (!deed && bit() >= 0 && !(quest === LEA && bit() === 2) && dist(cat, seat) < HEAR) {
        const b = bit();
        trot?.abort();
        deed = deedsOf[b](host, place, tools); deedBit = b; idle = 0;
        host.say(askLine(b));
      }
    }
    // the leader's third deed is on the Pines island, wherever her home is: her cats wait at the bridge, and it begins by itself
    if (rank && quest === LEA && !deed && !sceneAsked && place === 'pines' && bit() === 2 && clock > 2.5 && home() && !(/** @type {{ birthday?: unknown }} */ (host.session)).birthday) {
      deed = senior.gatherDeed(host, place, tools, /** @type {string} */ (home())); deedBit = 2; idle = GLINT_AFTER + 1;
      host.say(askLine(2));
    }
    if (deed) {
      idle += dt;
      const r = deed.update(dt, cat);
      const to = deed.target();
      hint.visible = idle > GLINT_AFTER && !!to;
      if (to) hint.position.set(to.x, host.ground.y(to.x, to.z) + 2.4 + Math.sin(clock * 3) * 0.1, to.z);
      if (r === 'done') finishDeed();
    }
    // the clan's duty and greetings, once she wears a role
    if (worn && !deed) {
      const list = /** @type {{ name: string, group: { position: import('three').Vector3 } }[]} */ (/** @type {{ clanCats?: { list?: unknown[] } }} */ (host.session).clanCats?.list ?? []);
      if (!greeted) {
        const near = list.find((c) => dist(c.group.position, cat) < GREET_R);
        if (near && clock > 3) { greeted = true; host.say(lineFor(wornEld ? (mine ? 'rq.el.hello' : 'rq.el.guest') : wornQue ? (mine ? 'rq.qu.hello' : 'rq.qu.guest') : wornDep ? (mine ? 'rq.de.hello' : 'rq.de.guest') : wornLea ? (mine ? 'rq.le.hello' : 'rq.le.guest') : mine ? 'rq.hello' : 'rq.guest', near.name)); }
      }
      if (duty.phase === 'wait' && clock > DUTY_AFTER && greeted && list.length) {
        trot?.abort();
        duty = wornEld
          ? { phase: 'run', d: storiesDeed(host, place, tools) }
          : wornQue ? { phase: 'run', d: mindDeed(host, place, tools) }
            : wornDep ? { phase: 'run', d: senior.sendDeed(host, place, tools) }
              : wornLea ? { phase: 'run', d: senior.callDeed(host, place, tools) }
              : { phase: 'run', d: plantsDeed(host, place, tools, Math.floor((walk.seed ?? 0) % 7)) };
        host.say(lineFor(wornEld ? 'rq.el.duty.ask' : wornQue ? 'rq.qu.duty.ask' : wornDep ? 'rq.de.duty.ask' : wornLea ? 'rq.le.duty.ask' : 'rq.duty.ask', list[0].name));
      } else if (duty.phase === 'run' && duty.d) {
        if (wornEld || wornQue || wornDep || wornLea) { const to = duty.d.target(); hint.visible = !!to; if (to) hint.position.set(to.x, host.ground.y(to.x, to.z) + 2.4 + Math.sin(clock * 3) * 0.1, to.z); }
        if (duty.d.update(dt, cat) === 'done') {
          duty.d.dispose(); duty = { phase: 'over', d: null }; hint.visible = false;
          w.log.award('errand', wornDep || wornLea ? 'errand-brave' : wornEld || wornQue ? 'errand-lend' : 'errand-sniff', wornEld ? storyFor(place, walk.seed ?? 0) : wornQue ? lineFor('rq.qu.duty.done') : wornDep ? lineFor('rq.de.duty.done') : wornLea ? lineFor('rq.le.duty.done') : lineFor('rq.duty.done'));
          if (wornDep) w.log.award('errand', 'errand-brave', lineFor('rq.de.duty.more')); // (a sharp patrol brings back two finds)
        }
      }
      // a share of fresh-kill: sitting still in her own camp a few seconds, an apprentice brings the elder a mouse (once a walk)
      if (wornEld && mine && !shared) {
        const c = campSpots(place);
        const still = lastCat ? dist(lastCat, cat) / Math.max(dt, 1e-3) < 0.45 : false;
        sitFor = c && dist(cat, c.centre) < 7 && still ? sitFor + dt : 0;
        if (sitFor >= SHARE_AFTER) { shared = true; w.log.awardOnce('gift', 'rolequest-wise-share', lineFor('rq.el.share', castMember(place, 7)?.name ?? '')); }
      }
    }
    // stand your ground: an intruder in her own territory leaves when she faces it for two seconds (one, at Courage 3 and more)
    if (wornLea && mine) {
      const si = /** @type {{ intruders?: { current?: () => { visit: number, state: string, pos: Pt } | null, flee?: (v: number) => void } }} */ (host.session).intruders;
      const iv = si?.current?.();
      if (iv && iv.state === 'walking' && dist(iv.pos, cat) < FACE_R) { facing += dt; if (facing >= (stars().courage >= BRAVE_AT ? 1 : 2)) { facing = 0; si?.flee?.(iv.visit); } } else facing = 0;
    }
    // the kits notice the queen and trot after her, unless a deed or her duty has them
    if (trot) trot.update(dt, cat, trotAllowed({ queen: wornQue, mine, cat, centre: trot.campCentre(), leading: !!deed || duty.phase === 'run' }));
    lastCat = { x: cat.x, z: cat.z };
    void t;
  }
  let disposed = false;
  return {
    update,
    busy: () => !!scene?.active(),
    activeDeed: () => deed,
    afterCamera: (/** @type {number} */ dt) => scene?.afterCamera(dt),
    meow(/** @type {Pt} */ at) { /** @type {Deed & { meow?: (c: Pt) => void } | null} */ (deed)?.meow?.(at); /** @type {Deed & { meow?: (c: Pt) => void } | null | undefined} */ (duty.d)?.meow?.(at); },
    dispose() {
      disposed = true;
      trot?.dispose(); deed?.dispose(); duty.d?.dispose(); scene?.dispose(); tools.mouth(false); unGrey?.(); unMoss?.(); unScar?.(); unAside?.(); unOld?.(); delete catData.gentle; delete catData.sharpPatrol;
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
  if (host && isClanPlace(o.place)) Promise.all([import('../errands/spots.js'), import('./seniordeeds.js')]).then(([m, s]) => { setErrandSpots(m.ERRAND_SPOTS); setSeniorDeeds(s); if (!gone) safe(() => { ctl = createController(host, o.place, o); }); }, (err) => o.note('area', err));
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
    near: (/** @type {import('three').Vector3} */ p) => /** @type {{ near?: (p: unknown) => boolean } | null} */ (inner)?.near?.(p) === true || nearAny(p, [ctl?.activeDeed()?.target?.()]),
    paused() { inner?.paused?.(); },
    settled() { inner?.settled?.(); },
    prompt: (/** @type {import('three').Vector3} */ p) => inner?.prompt?.(p) ?? null,
    interact() { inner?.interact?.(); },
    meow(/** @type {import('three').Vector3} */ p) { inner?.meow?.(p); safe(() => ctl?.meow(p)); },
    jump: () => inner?.jump?.() === true,
    noClimb: () => inner?.noClimb?.() === true,
    softPaws: () => inner?.softPaws?.() === true,
    paw: () => inner?.paw?.() ?? null,
    dispose() { gone = true; safe(() => ctl?.dispose()); inner?.dispose?.(); own?.dispose?.(); },
    controller: () => ctl,
  };
}

// Couch play chunk: reached only through import('./coop/index.js') from
// main.js (src/coopseam.js has the start-up side). Two cats on one screen, two
// pads (docs/superpowers/specs/2026-11-22-couch-coop-design.md, milestone 1):
//
//   pad one (and the keyboard, and touch) drive cat one, exactly as today;
//   a second pad joins with a press and drives cat two, a local co-walker: a
//   headless player (src/coop/second.js) drawn through remotecats.js;
//   the camera frames both cats from a fixed heading that L1 / R1 turn by
//   quarters (src/coop/framing.js); either pad can pause; a pad that goes to
//   sleep pauses the walk and is asked for.
//
// Nothing here is reached with the flag off, on a phone or a tablet, in an
// online co-walk, or in a place whose row in table.js is not ready.
import { coop } from '../coopseam.js';
import { coopReady } from './table.js';
import { createPadHub, padForWalk } from './padhub.js';
import { createSplitControl, zoomFor, turnsHeading } from './padsplit.js';
import { createHeading, maxSeparation } from './framing.js';
import { bandFactor, createFollow, createToastQueue } from './rules.js';
import { createCoopHud } from './hud.js';
import { createCards } from './cards.js';
import { createLazyFights } from './fightsstub.js';
import { createLazyRides } from './ridesstub.js';
import { createGroom, createTag } from './verbs.js';
import { SECOND_ID } from './second.js';
import { createRun, SIT_AT, GROOM_AT, NAP_AT, nowSec } from './run.js';
import { createMoves } from './moves.js';
import { createCatTwo } from './cattwo.js';
import { createLines } from './lines.js';
import { createTogether } from './together.js';
import { createSharedView } from './sharedcam.js';
import { createWaiting } from './waiting.js';
import './words.js';
import { phrase } from '../clanphrases.js';
import { glyphify, plainify, padKind } from '../tv/glyphs.js';
import { getProfile } from '../profile.js';
import { DEFAULT_PITCH } from '../player.js';
import { pushOutOfColliders } from '../playermove.js';
import { PAD_BUTTONS } from '../gamepadinput.js';
import { tvToastTiming } from '../tv/toasttime.js';
import { CAT_LOOK_Y } from '../cat/model.js';
import { maxZoomStep } from '../camzoom.js';
import { activeCat } from '../customcats.js';
import * as THREE from 'three';

/** The standard-mapped pads the page can see, in the order the browser lists them. */
export function standardPads(/** @type {import('../types/coop.js').CoopContext['nav']} */ nav) {
  let all;
  try { all = nav?.getGamepads?.() || []; } catch { return []; }
  return /** @type {import('../types/coop.js').PadSnapshot[]} */ ([...all].filter((p) => p && p.connected && p.mapping === 'standard'));
}

const LEASH_MARGIN = 0.95;


/**
 * Holds a cat to `limit` metres from its friend. `pos` is where this frame's step ended, `was` where
 * the cat began it, `other` where the friend began it (so neither is ever pulled by the other). Only
 * the part of the step that goes farther from the friend, past the limit, is taken away: the cat
 * slides sideways, walks back toward its friend, and uses whatever room is left.
 */
function stop(/** @type {import('../types/coop.js').XZ} */ pos, /** @type {THREE.Vector2} */ was, /** @type {THREE.Vector2} */ other, /** @type {number} */ limit) {
  const rx = was.x - other.x, rz = was.y - other.y;
  const r = Math.hypot(rx, rz);
  if (r < 1e-6) return;
  const ux = rx / r, uz = rz / r;
  const apart = (pos.x - was.x) * ux + (pos.z - was.y) * uz; // metres this step goes away from the friend
  let kept = apart;
  if (apart > 0) { // the rubber band: the step away slows from full to 35 % over the last 3 m
    kept = apart * bandFactor(r, limit);
    pos.x -= ux * (apart - kept); pos.z -= uz * (apart - kept);
  }
  const excess = kept - Math.max(limit - r, 0);
  if (excess > 0) { pos.x -= ux * excess; pos.z -= uz * excess; }
}

// The fight's new poses as the states every cat draws (src/fightactions.js WIRE_POSE: a test pins the two alike; that file is not start-up, so it is not imported here).
export const WIRE_POSE = Object.freeze({ arch: 'cross', rearUp: 'swipe', flinch: 'scared', pinned: 'scared', pinning: 'stalk', roll: 'pounce' });

const SETTINGS_KEY = 'whisker-walk-coop'; // couch settings, per device (like the TV switch), never the save
/** Couch settings from this device: { follow, outfit } (follow when idle, on unless switched off; cat two's saved outfit by index, -1 plain, else the first one cat one is not wearing). */
export function readSettings(/** @type {import('../types/coop.js').CoopContext['storage'] | null} */ storage) {
  try { const j = JSON.parse(storage?.getItem(SETTINGS_KEY) || '{}'); return { follow: j.follow !== false, outfit: Number.isInteger(j.outfit) ? j.outfit : undefined }; } catch { return { follow: true, outfit: undefined }; }
}
const SHARED = new Set(['ready', 'pause', 'map']); // the menus either pad may use

/**
 * Starts the chunk. ctx: { nav, getSession, player, camera, getState, act,
 * resume, canResume, voice, toast, catalog, profile, doc }. Couch play and an online
 * co-walk exclude each other, so a session with a net is never ready.
 * Returns { stop, state, hub }; state is what a test or the browser pane reads.
 */
export function start(/** @type {import('../types/coop.js').CoopContext} */ ctx) {
  const state = {
    pads: 0, ready: false, couch: false, joined: false, following: [false, false], seats: /** @type {({ index: number, lost: boolean } | null)[]} */ ([null, null]), owner: 0, second: /** @type {{ key: string, name: string } | null} */ (null), yaw: 0, level: 0, apart: 0, leash: 0, tight: false,
  };
  const hub = createPadHub();
  const heading = createHeading();
  const splitCtl = createSplitControl(); // S4: shared couch view or a camera each (docs/split-screen-s4.md)
  const doc = ctx.doc ?? (typeof document !== 'undefined' && document.body ? document : null);
  const cards = doc ? createCards({ doc }) : null;
  const view = () => ctx.view?.() ?? { w: doc?.defaultView?.innerWidth ?? globalThis.innerWidth ?? 1920, h: doc?.defaultView?.innerHeight ?? globalThis.innerHeight ?? 1080 };
  const hud = doc ? createCoopHud({ doc, view }) : null;
  const follows = [createFollow(), createFollow()];
  const trotting = [false, false]; // this chunk set that cat's move (so only this chunk clears it)
  const ext = /** @type {(string | null)[]} */ ([null, null]); // a line another part of the game put in a prompt slot (handle.prompt)
  let hopHint = [0, 0]; // seconds the hop hint stays up after a cat stopped
  const toasts = createToastQueue({
    life: (/** @type {string | undefined} */ t) => tvToastTiming.life(t),
    emit: (/** @type {import('../types/coop.js').ToastItem} */ it) => {
      const merge = it.key ? { merge: `coop:${it.key}`, mergeText: () => /** @type {string} */ (it.both ?? it.text) } : undefined;
      if (merge) ctx.toast?.(/** @type {string} */ (it.text), 0, merge); else ctx.toast?.(/** @type {string} */ (it.text));
      hud?.chipShow(it.slots, [nameOne(), nameTwo()], tvToastTiming.life(it.text), it.text);
    },
  });
  const profile = ctx.profile ?? getProfile;
  const fights = createLazyFights({ ctx }); // one fight at a time; the challenger's pad drives (src/coop/fights.js)
  const groom = createGroom(), tagGame = createTag();
  const rides = createLazyRides(); // cat two on the rides of the Fairground (src/coop/rides.js, a lazy chunk of its own: ridesstub.js)
  const air = [false, false]; // each cat was in the air last frame (a landing beside the friend is a tag)

  const tally = [0, 0]; // finds this walk by cat one and cat two: said at the walk's end, never saved
  const own = /** @type {(string | null)[]} */ ([null, null]); // a line this chunk puts in a prompt slot (what cat two's X would do)
  const settings = readSettings(ctx.storage ?? globalThis.localStorage);
  const kinds = ['ps', 'ps']; // each player's own pad picture
  const scr = [{ x: 0, y: 0 }, { x: 0, y: 0 }]; // where each cat's head is on the picture, in pixels
  const lens = { pitch: DEFAULT_PITCH, lookY: CAT_LOOK_Y, fov: 70, aspect: 16 / 9 };
  const prev = { a: new THREE.Vector2(), b: new THREE.Vector2() }; // where each cat stood last frame
  const vel = { a: new THREE.Vector2(), b: new THREE.Vector2() }; // metres a second, for the camera to look ahead
  const mid = new THREE.Vector3();
  const one = new THREE.Vector3();
  const two = new THREE.Vector3();
  const msg = { id: SECOND_ID, pos: [0, 0], yaw: 0, pose: 'follow', speed: 0, h: 0 };
  const w = createRun(); // what changes as the walk goes on (src/coop/run.js)

  const nameOne = () => {
    const st = ctx.getState?.();
    const a = st ? activeCat(st) : null;
    return (a?.name || st?.petName || ctx.catalog?.cats[a?.breed ?? 'tabby']?.name || '').slice(0, 16);
  };
  const nameTwo = () => w.pick?.name ?? '';

  /** The slot whose pad owns the menus now: the one that opened them, or the other when that one's pad is away. */
  function ownerSlot() {
    const ok = (/** @type {number} */ i) => !!state.seats[i] && !state.seats[i].lost;
    return ok(w.menuOwner) || !ok(1 - w.menuOwner) ? w.menuOwner : 1 - w.menuOwner;
  }

  // The parts of this chunk (each file says what it holds); `kit` is what they share.
  const kit = { ctx, state, w, hub, heading, splitCtl, doc, cards, hud, follows, trotting, toasts, fights, groom, tagGame, rides, air, tally, own, kinds, prev, settings, nameOne, nameTwo };
  const { release, spotBeside, turn, interact, hop, hopFriend, boarding, keepUp, drive } = createMoves(kit);
  const { leave, switchSession, join } = createCatTwo(kit, { release, spotBeside, pop: (slot, n) => handle.pop(slot, n) });
  const { lostCard, menuKind, readyLine, hintStrip, joinPill } = createLines(kit, leave);
  const { calm, verbs, late } = createTogether(kit);
  const sharedView = createSharedView(kit, { view, lens, vel, scr });
  const waiting = createWaiting(kit);

  function onEvent(/** @type {import('../types/coop.js').PadEvent} */ ev, /** @type {boolean} */ engaged, /** @type {string} */ kind) {
    if (ev.type === 'join') join();
    else if (ev.type === 'lost') { if (state.joined) { w.dismissed = false; if (engaged) ctx.act?.('pause'); } }
    else if (ev.type === 'back') w.dismissed = false;
    else if (ev.type === 'swap') { if (ev.slot === 1 && kind === 'ready' && state.joined) { hub.swap(); w.menuOwner = 0; state.seats = hub.seats(); } } // Y on the second pad at the Ready card: the two pads change cats
    else if (ev.type === 'leave') { if (ev.slot === 1 && state.joined) leave(true); } // pad two held Select: cat two waves and steps out; A on that pad brings it back
    else if (ev.type === 'hop') { if (state.joined && engaged) hopFriend(ev.slot); }
    else if (ev.type === 'groom') { if (state.joined && engaged && !fights.on && w.mover) groom.start(state.apart, calm()); }
    else if (ev.type === 'turn') {
      if (state.joined && engaged && !fights.on) {
        const z = zoomFor(splitCtl.ctl, ev, w.mover?.player.cameraZoomStep ?? 1, maxZoomStep(w.cur?.areaId));
        if (z !== null) /** @type {NonNullable<typeof w.mover>} */ (w.mover).player.setCameraZoom(z); // split: L1 / R1 on pad two zoom cat two's own camera (pad one's reach the walk's pad code whole)
        else if (turnsHeading(splitCtl.ctl)) turn(/** @type {number} */ (ev.dir));
      }
    }
    else if (ev.type === 'start') {
      if (engaged) { w.menuOwner = ev.slot; if (ev.slot === 1) ctx.act?.('pause'); } // pad one's own Start is the walk's
      else if (ev.slot === ownerSlot() && !coop.lost && ctx.canResume?.()) ctx.resume?.(); // the owner pad only: the other pad's Start does nothing in a menu
    }
  }

  coop.poll = (dt) => {
    w.clock += dt;
    coop.two = state.joined || w.carry; // the gates ask: is cat two in this walk, or waiting to come along
    coop.mate = false; // set below, once the pads are read
    toasts.tick(dt);
    hud?.step(dt);
    if (w.tallyLeft > 0 && (w.tallyLeft -= dt) <= 0) cards?.hideTally();
    const s = /** @type {NonNullable<typeof w.cur>} */ (ctx.getSession?.() ?? null);
    if (s !== w.cur) switchSession(s);
    const all = standardPads(ctx.nav), pads = hub.distinct(all);
    state.pads = pads.length;
    state.ready = !!s && !s.net && coopReady(s.areaId);
    const prof = profile();
    // A phone or a tablet shows couch play only when couch play was asked for (the Settings switch, or ?coop=1) and a second pad is there (or already in the walk); ?coop=0 and the switch turn it off.
    const wanted = ctx.enabled ? !!ctx.enabled() : true;
    state.couch = wanted && (prof === 'tv' || prof === 'laptop' || (!!ctx.enabled && (pads.length >= 2 || !!state.seats[1])));
    coop.pad = null;
    if (!ctx.player) return;
    const live = state.couch && state.ready;
    if (!live) {
      if (state.joined) leave(false, state.couch); // a place that is not ready yet: cat two waits, and is brought back to the next ready one
      if (!state.couch) w.carry = false;
      waiting.step(all, s, dt, state.couch);
      cards?.hideLost();
      cards?.showHints(null);
      hud?.hideAll();
      joinPill(pads, !!ctx.player.engaged, state.couch);
      waiting.say();
      readyLine(false);
      return;
    }
    const engaged = !!ctx.player.engaged;
    const kind = menuKind();
    const ready = kind === 'ready';
    if (engaged) { w.menuOwner = 0; w.cardTwo = w.clock - w.pressTwo < 1; }
    const fightOn = state.joined && fights.on; // a fight sheet is up: the challenger's pad plays it, the other cat sits
    const playing = engaged && !s.cameraMode && !fightOn;
    const { events, two: pad2, pressed } = hub.step(all, { joinOpen: (engaged || ready || SHARED.has(kind)) && !state.joined && !hub.seats()[0]?.lost, engaged: playing, dt, keepDriver: true });
    // Safe menus (the Ready card, the pause card, the map) answer to whichever pad was used last; every other screen (home, dressing room, shops, a place with a price) is pad one's, so the two cannot fight over a purchase.
    if (!engaged && kind !== 'unknown') {
      const seated = hub.seats();
      if (SHARED.has(kind)) { for (const i of [1, 0]) if (pressed[i] && seated[i] && !seated[i].lost) w.menuOwner = i; }
      else w.menuOwner = w.cardTwo && kind === 'other' ? 1 : 0; // (a card cat two's own press opened is cat two's to answer)
    }
    for (const ev of events) onEvent(ev, engaged, kind);
    state.seats = hub.seats();
    if (w.carry && !state.joined && playing) { // the walk moved to a new place: cat two arrives beside cat one
      if (!state.seats[1]) w.carry = false;
      else if (!state.seats[1].lost && state.seats[0] && !state.seats[0].lost) join();
    }
    drive(dt, s, pads, pad2, playing);
    hud?.setOn(state.joined);
    // A slot's pad, for cat one's walk code; the other pad's when it paused and holds the card.
    const p0 = hub.padOf(0, pads);
    const p1 = hub.padOf(1, pads);
    const live2 = !!ctx.player.engaged; // a pause pressed just now counts
    if (!live2) { hud?.prompt(0, null); hud?.prompt(1, null); } // the per-cat prompts belong to the walk: not drawn over the Pause card
    const own0 = ownerSlot();
    state.owner = own0;
    const owner = !live2 && own0 === 1 && p1 ? p1 : p0;
    const walkPad = owner ? padForWalk(owner, live2 && state.joined, splitCtl.ctl === 'split') : null;
    coop.pad = state.joined ? fights.padFor(p0, p1, walkPad) : walkPad; // while a fight sheet is up the challenger's pad is the one read
    if (ready && state.joined && coop.pad) coop.pad = { ...coop.pad, buttons: (coop.pad.buttons ?? []).map((b, i) => (i === PAD_BUTTONS.Y ? false : b)) }; // Y swaps the cats here: it is not also a button of the card
    if (owner) w.padKindNow = padKind(owner.id);
    if (p0) kinds[0] = padKind(p0.id);
    if (p1) kinds[1] = padKind(p1.id);
    coop.oneOwn = state.joined && !state.seats[0];
    coop.mate = state.joined && !!p0 && !!p1; // both pads there: the tag-team has a partner
    if (state.joined && live2) w.acts?.mate.step(s?.clanFight, fights.fighter, (i) => (i ? p1 : p0)); // the ?flow=1 tag-team
    lostCard();
    hintStrip(live2 && state.joined && !fights.on);
    joinPill(pads, live2 || ready, true); // in the walk, and on the Ready card before it starts
    readyLine(ready && pads.length > 0);
  };

  // After the walk's own interactions: what cat two reaches, finds and smells, and the finds' prompt.
  coop.late = late;

  // After cat one's player.update: cat two's step, the leash, the picture of both.
  coop.secondPos = () => (state.joined && w.mover ? w.mover.body.position : null); // where cat two stands (the split HUD's second corner map)
  coop.second = () => (state.joined && w.mover ? w.mover.cam : null); // cat two's own follow camera (the split view draws through it)
  coop.secondPlayer = () => (state.joined && w.mover ? w.mover.player : null); // cat two's look (the story step's turn in a split screen)
  coop.fightHalf = () => (ctx.split?.() ? fights.fighter : -1); // the dance's icon goes in this half of the split picture (-1: one picture)
  coop.frame = (dt) => {
    const s = w.cur;
    coop.shared = false;
    if (!state.joined || !w.mover || !s) return;
    w.acts?.frame(dt); // whose the story's step is this frame, and cat two's perch
    const cat = s.cat;
    const area = s.areaData, walls = /** @type {{ x: number, z: number, r: number }[]} */ (w.acts?.walls ?? area.colliders);
    const fightAny = fights.on, fightTwo = fights.twoFights;
    w.carried = false;
    if (fightTwo) ctx.player.halt?.(); // cat one watches: the fight is cat two's
    else if (!rides.frame(dt, s, w.mover)) {
      w.carried = !!w.seat?.carry(dt, w.mover.body, w.mover.player); // a seal or Dot carries it: the stick does not walk it
      if (!w.carried) w.mover.player.update(dt, walls, area.bounds, area.waters, s.fair?.show?.bumps ?? s.critters?.bumps);
    }
    const body = w.mover.body;
    lens.fov = ctx.camera.fov;
    lens.aspect = ctx.camera.aspect;

    // The leash: a cat walking away from its friend stops at the widest frame. Each cat is held
    // against where the other STARTED the frame, so neither is ever pulled along by the other: the
    // one that is stopped slides round the circle, the other walks on as it pleases.
    // Where a building has pulled the camera in, the widest frame is not there to be had: the leash
    // then holds the cats no farther apart than they are (the plan's tight-place rule, in its first form).
    const top = maxZoomStep(s.areaId); // the Den stops at the default step: the leash is the room's own
    const wide = maxSeparation(lens, top) * LEASH_MARGIN;
    const splitNow = ctx.split?.(); // ?split=1 (docs/split-screen-s1.md): null = flag off; true while the split picture is (even partly) up, so each cat has its own camera and the shared picture and its leash are off
    const split = !!splitNow;
    coop.shared = !split; // the skateboard leaves a shared camera alone (src/skate/boardlive.js)
    const limit = split ? 1e6 : w.tight ? Math.min(wide, Math.max(state.apart, 2)) : wide;
    state.leash = limit;
    const ride = rides.busy || w.carried || s.fair?.riding || s.fair?.hopping || s.traversal?.busy || w.acts?.busy; // a ride runs or a cat is on a crossing: the ride or the move carries the cat, so no leash holds it
    if (!fightAny && !ride) { // a fight puts the fighter where it stands and the other cat sits: no leash then
      stop(cat.position, prev.a, prev.b, limit);
      stop(body.position, prev.b, prev.a, limit);
    } else if (!fightAny && boarding(s) && !w.carried) stop(body.position, prev.b, prev.a, limit); // cat one on a skateboard: the leash still holds cat two
    const towed = !fightAny && keepUp(dt, s, wide); // cat two behind cat one's skateboard
    if (!w.carried && !w.mover.player.perchY && !w.acts?.busy) for (let n = 0; n < 7; n++) pushOutOfColliders(body.position, walls); // one push a frame (and the leash after it) can leave it a few cm inside the notch of two round walls
    vel.a.set((cat.position.x - prev.a.x) / Math.max(dt, 1e-3), (cat.position.z - prev.a.y) / Math.max(dt, 1e-3));
    vel.b.set((body.position.x - prev.b.x) / Math.max(dt, 1e-3), (body.position.z - prev.b.y) / Math.max(dt, 1e-3));
    prev.a.set(cat.position.x, cat.position.z);
    prev.b.set(body.position.x, body.position.z);
    state.apart = Math.hypot(cat.position.x - body.position.x, cat.position.z - body.position.z);
    if (splitNow !== null && splitNow !== undefined) { // the inputs of the dynamic split rule (src/coop/splitrule.js), read by splitview.js after this frame
      const lv = !s.ground.flat && !s.ground.sameLevel(cat.position.x, cat.position.z, body.position.x, body.position.z);
      coop.splitInfo = { gap: state.apart, maxSep: maxSeparation(lens, top), sameLevel: !lv };
    }
    verbs(s, dt);
    // Pushing on at the stretch of the band: this cat's own hint says how to hop to the friend.
    const pushing = [ctx.player.inputActive && !trotting[0], w.mover.player.inputActive && !trotting[1]];
    for (let i = 0; i < 2; i++) {
      if (state.apart > limit - 3 && pushing[i]) hopHint[i] = 1.2; else hopHint[i] = Math.max(0, hopHint[i] - dt);
      const text = hopHint[i] > 0 ? phrase('coop.hophint') : state.following[i] ? phrase('coop.following', i ? nameTwo() : nameOne()) : (ext[i] ?? own[i]);
      if (text) hud?.prompt(i, glyphify(text, kinds[i]), plainify(text, kinds[i])); else hud?.prompt(i, null);
    }
    w.markers?.step(dt);

    // Cat two, drawn: where its walker stands, how it stands.
    const gy = s.ground.y(body.position.x, body.position.z);
    const speed = towed ? Math.max(w.mover.player.speed, vel.b.length()) : w.acts?.pace ?? w.mover.player.speed; // (towed, it is drawn running)
    if (fightAny && !fightTwo) w.idle = SIT_AT + 0.5; // cat two sits and cheers
    else if (rides.busy || w.carried || speed > 0.3 || w.mover.player.inputActive || w.mover.player.hopY > 0.01) w.idle = 0; else w.idle += dt;
    msg.pos[0] = body.position.x; msg.pos[1] = body.position.z;
    msg.yaw = body.rotation.y;
    msg.speed = speed;
    msg.h = Math.max(0, body.position.y - gy) + w.mover.player.floatY; // the Reef's float rides the same height, as it does on the wire
    /** @type {typeof msg & { seat?: string | null }} */ (msg).seat = rides.seat?.rideId === 'slide' ? null : rides.seat?.id ?? null; // the slide is slid on the own clock of each device: drawn where she is
    msg.pose = rides.leaping || w.seat?.leaping ? 'pounce' : w.seat?.stance ?? w.acts?.pose ?? (rides.busy || w.carried ? 'perch' : w.mover.player.hopY > 0.01 ? 'pounce'
      : speed > 0.3 ? (w.mover.player.stalking ? 'stalk' : 'follow')
        : w.idle > NAP_AT ? 'nap' : w.idle > SIT_AT ? 'requestPet' : w.idle > GROOM_AT ? 'groom' : 'follow');
    if (fightTwo) { // the fight's pose, lift and pace, on cat two's picture
      const st = /** @type {{ fightPose?: string, fightLift?: number, fightGait?: number } | null} */ (fights.stage);
      msg.pose = WIRE_POSE[/** @type {keyof typeof WIRE_POSE} */ (st?.fightPose)] ?? (st?.fightPose || 'follow'); msg.h = st?.fightLift ?? 0; msg.speed = st?.fightGait ?? 0;
    }
    s.remotes.applyState(msg, nowSec());

    // The marks under the two cats.
    /** @type {NonNullable<typeof w.markers>} */ (w.markers).place(0, cat.position.x, s.ground.y(cat.position.x, cat.position.z) + ctx.player.perchY + ctx.player.floatY, cat.position.z);
    /** @type {NonNullable<typeof w.markers>} */ (w.markers).place(1, body.position.x, gy + w.mover.player.perchY + w.mover.player.floatY, body.position.z);

    // The shared camera: on the middle of the two, widened until both fit.
    if (towed) vel.b.set(0, 0); // (a towed cat's dash is no pace of its own: looking ahead along it would read the pair as closer than it is)
    one.set(cat.position.x, cat.position.y, cat.position.z);
    two.set(body.position.x, body.position.y + w.mover.player.floatY, body.position.z); // cat one's own y already holds her float
    mid.set((one.x + two.x) / 2, (one.y + two.y) / 2, (one.z + two.z) / 2);
    sharedView(dt, s, split, top, mid, one, two);
  };

  let stopped = false;
  const ready = import('./acts.js').then((m) => { if (stopped) return; w.acts = m.createActs(kit); coop.story = true; if (state.joined) w.acts.attach(w.cur); }).catch(() => {}); // (without it cat two keeps its finds, and the place's story waits)

  const handle = {
    state,
    hub,
    ctx,
    fights,
    ready, // cat two's hands (src/coop/acts.js) have come
    get acts() { return w.acts; },
    get finds() { return w.finds; },
    get mover() { return w.mover; }, // the walker of cat two (a test places it)
    /** A find by cat `slot` (0 or 1): a toast with the finder's chip; two cats finding the same `key` within 1.5 s fold into "You both found". */
    found(/** @type {number} */ slot, /** @type {string} */ what, /** @type {string | null} */ key = null) {
      toasts.push({ key, slot, one: phrase('coop.found', slot ? nameTwo() : nameOne(), what), both: phrase('coop.foundboth', what) });
    },
    /** The "+N" over cat `slot`'s head, in the world. */
    pop(/** @type {number} */ slot, /** @type {number} */ n) { hud?.pop(n, slot, scr[slot].x, scr[slot].y - 24, !!w.cur?.reducedMotion); },
    /** A line in cat `slot`'s prompt slot (words with ⟦tokens⟧); null clears it. */
    prompt(/** @type {number} */ slot, /** @type {string | null} */ text) { ext[slot] = text || null; },
    stop() {
      stopped = true; delete coop.story;
      leave(false);
      cards?.dispose();
      hud?.dispose();
      coop.poll = null; coop.two = false; coop.mate = false; coop.oneOwn = false; coop.shared = false; coop.pad = null; coop.frame = null; coop.late = null; delete coop.second; delete coop.secondPos; delete coop.fightHalf; delete coop.splitInfo; delete coop.splitRes;
    },
  };
  if (import.meta.env?.DEV) /** @type {{ __coop?: unknown }} */ (globalThis).__coop = handle; // the browser pane's handle (development server only; not in a build)
  return handle;
}

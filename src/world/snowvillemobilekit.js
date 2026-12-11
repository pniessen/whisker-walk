// =============================================================================
// THE SNOWMOBILE'S HELPERS (Snowville, round four): the parts of snowvillemobilelive.js that keep no state of their own (where the machine stands, how the camera is carried, what the prompt says, the
// helmet and the cheer at the end of a ride). The live owns the ride and passes in what each one needs. Draws no random number and reads no clock of its own.
// =============================================================================
import * as THREE from 'three';
import { phrase } from '../clanphrases.js';
import { bus } from '../events.js';
import * as M from './snowvillemobileplan.js';

/** @typedef {{ x: number, y?: number, z: number }} Spot */
/** @typedef {{ update?: (...a: unknown[]) => void, late?: (...a: unknown[]) => unknown, jump?: (...a: unknown[]) => boolean, pawKind?: (...a: unknown[]) => string | null, canBoard?: (...a: unknown[]) => boolean, groundSpot?: (...a: unknown[]) => unknown, riding?: { id: string, seat: number } | null }} FairHooks */
/** @typedef {{ cat?: THREE.Object3D, fair?: FairHooks | null, perched?: unknown, perchHold?: unknown, leaping?: boolean, climbT?: number, leapArc?: { dx: number, dy: number, dz: number } | null, reducedMotion?: boolean, idleTime?: number, ground?: { y: (x: number, z: number) => number }, remotes?: { list?: { seatId: string, group?: THREE.Object3D }[] } }} MobileSession */
/** @typedef {{ perchY?: number, inputActive?: boolean, inputDirection: () => { x: number, z: number } }} MobilePlayer */
/** @typedef {{ group: THREE.Object3D, seat: number }} Partner */
/** @typedef {{ x: number, z: number, y: number, yaw: number, pose: string, ride: boolean }} SeatRecord */
/** @typedef {import('./pathride.js').PathRide} Ride */
/** @typedef {(x: number, z: number) => number} GroundY */
/** @typedef {{ state?: { unlocked?: { accessories?: string[] } }, recordFoundWear?: (id: string) => unknown, addPoints?: (n: number) => void }} MobileProgression */
/** @typedef {{ fanfare?: () => void, tick?: (v: number) => void }} MobileAudio */

export const MOBILE_FRAME = Object.freeze({ camOut: 0.45, camUp: 0.45, camEase: 2.4, lead: 1.4 });
/** @param {Spot} a @param {Spot} b */
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
/** @param {string} key @param {string} label */
export const say = (key, label) => bus.emit('discovery', { type: 'greenhousenote', key, label, points: 0, repeat: true });

// The Snowmobile Helmet (a found outfit, src/foundwear/head.js): owned for good through the save's own found-outfit path. true when she did not have it yet.
const HELMET = 'snowhelmet';
/** @param {MobileProgression | null} progression */
export const hasHelmet = (progression) => !!progression?.state?.unlocked?.accessories?.includes(HELMET);
/** @param {MobileProgression | null} progression */
export const giveHelmet = (progression) => !!progression?.recordFoundWear?.(HELMET);

/**
 * Stand the machine where it belongs: under her while she rides, under a partner who rides, else at the garage.
 * @param {THREE.Object3D} mobile @param {{ riding: boolean, ride: Ride, partner: Partner | null, clock: number, reducedMotion: boolean, gy: GroundY }} at
 */
export function placeMobile(mobile, { riding, ride, partner, clock, reducedMotion, gy }) {
  if (riding) {
    mobile.visible = true;
    mobile.position.set(ride.x, gy(ride.x, ride.z) + M.MOBILE.lift, ride.z);
    mobile.rotation.set(0, ride.heading, 0);
    mobile.rotation.z = reducedMotion ? 0 : -0.03 * Math.sin(clock * 3.3) * Math.min(1, ride.v / 4);
  } else if (partner) {
    // under a partner who rides on her own device: her seat is the machine's seat, so the machine is put back along its heading
    const h = partner.group.rotation.y - Math.PI;
    const off = partner.seat ? M.MOBILE.seat1 : M.MOBILE.seat0;
    const x = partner.group.position.x - Math.sin(h) * off; const z = partner.group.position.z - Math.cos(h) * off;
    mobile.visible = true;
    mobile.position.set(x, gy(x, z) + M.MOBILE.lift, z);
    mobile.rotation.set(0, h, 0);
  } else {
    mobile.visible = true;
    mobile.position.set(M.START.x, gy(M.START.x, M.START.z) + M.MOBILE.lift, M.START.z);
    mobile.rotation.set(0, M.START.heading, 0);
  }
}

/** A partner who is aboard on her own device, or null. @param {MobileSession | null | undefined} session @returns {Partner | null} */
export function findPartner(session) {
  const list = session?.remotes?.list;
  if (!list) return null;
  for (let i = 0; i < list.length; i++) {
    const r = list[i];
    const k = M.SEAT_IDS.indexOf(r?.seatId);
    if (k >= 0 && r.group && r.group.visible !== false) return { group: r.group, seat: k };
  }
  return null;
}

/**
 * Put her on seat `seat` of the ride: the seat record, the player's perch and the cat.
 * @param {SeatRecord} seatRec @param {{ ride: Ride, seat: number, gy: GroundY }} at @param {THREE.Object3D} cat @param {MobilePlayer} player @param {MobileSession} session
 */
export function seatCat(seatRec, { ride, seat, gy }, cat, player, session) {
  const s = M.seatRecord(ride, seat);
  seatRec.x = s.x;
  seatRec.z = s.z;
  seatRec.y = s.y;
  seatRec.yaw = s.yaw;
  session.perched = seatRec;
  session.perchHold = seatRec;
  player.perchY = seatRec.y;
  cat.position.set(s.x, gy(s.x, s.z) + seatRec.y, s.z);
  cat.rotation.set(0, s.yaw, 0);
  session.idleTime = 0;
}

/**
 * Carry the camera with her and ease into the ride's framing. `before` holds where the cat was a moment ago (it is used up). Returns the new framing weight.
 * @param {THREE.Camera} camera @param {{ before: THREE.Vector3, cat: THREE.Object3D, ride: Ride, camW: number, dt: number, gy: GroundY, handback: ReturnType<typeof import('../game/rideleap.js').createCameraHandback> }} at
 */
export function carryCamera(camera, { before, cat, ride, camW, dt, gy, handback }) {
  camera.position.add(before.negate().add(cat.position));
  const w = camW + (1 - camW) * Math.min(1, dt * MOBILE_FRAME.camEase);
  const c = cat.position;
  const out = 1 + MOBILE_FRAME.camOut * w;
  const vx = camera.position.x - c.x, vy = camera.position.y - c.y, vz = camera.position.z - c.z;
  camera.position.set(c.x + vx * out, c.y + vy * out + MOBILE_FRAME.camUp * w, c.z + vz * out);
  const floor = gy(camera.position.x, camera.position.z) + 0.7;
  if (camera.position.y < floor) camera.position.y = floor;
  const lead = MOBILE_FRAME.lead * w * Math.min(1, ride.v / M.MOBILE_SPEC.vMax);
  camera.lookAt(c.x + Math.sin(ride.heading) * lead, c.y + 0.5, c.z + Math.cos(ride.heading) * lead);
  handback.keep(camera, c, w);
  return w;
}

/**
 * What the action button offers a cat who is not riding and is free to hop on: the bench's helmet, a seat, or nothing.
 * @param {Spot} catPos @param {{ rides: number, partner: Partner | null, progression: MobileProgression | null, gy: GroundY }} at
 */
export function offerAt(catPos, { rides, partner, progression, gy }) {
  /** @param {Spot} a */ const near = (a) => dist(catPos, a) <= M.REACH && Math.abs((catPos.y ?? 0) - gy(a.x, a.z)) < 1.2;
  // the bench's helmet lies out once she has ridden a few times and has not got it (so nobody is shut out of it)
  if (rides >= M.HELMET_RIDES && progression && !hasHelmet(progression) && dist(catPos, M.BENCH) <= M.REACH - 1.0 && Math.abs((catPos.y ?? 0) - gy(M.BENCH.x, M.BENCH.z)) < 1.2) return { kind: 'helmet', line: phrase('snowville.mobile.bench') };
  if (partner) { const p = partner.group.position; return near({ x: p.x, z: p.z }) ? { kind: 'on', line: phrase('snowville.mobile.back') } : null; }
  return near(M.START) || near(M.GARAGE) ? { kind: 'on', line: phrase('snowville.mobile.on') } : null;
}

/**
 * The ride came home: the landing line, the paws (once a walk) and the helmet. Returns whether the paws have now been paid.
 * @param {{ paid: boolean, progression: MobileProgression | null, audio: MobileAudio | null }} at
 */
export function cheerHome({ paid, progression, audio }) {
  say('snowville-mobile-land', phrase('snowville.mobile.land'));
  if (!paid && progression?.addPoints) { paid = true; progression.addPoints(3); say('snowville-mobile-paws', phrase('snowville.mobile.paws')); }
  if (giveHelmet(progression)) { audio?.fanfare?.(); say('snowville-mobile-helmet', phrase('snowville.mobile.helmet')); } // the first ride that comes home: the helmet waiting on the seat
  return paid;
}

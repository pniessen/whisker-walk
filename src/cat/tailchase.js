// THE TAIL CHASE (cat motion, look only; installed with the cat's life, catlife.js). Standing still, her own cat now and
// then notices her tail: her head turns back along her flank, she spins one or two quick circles after it, then gives her
// head one shake. Often for a kit or apprentice (userData.roleScale < 1), rarely for a grown cat.
//
// Her heading is never written here. The spin is userData.drawYaw, an angle the draw alone adds to the group and takes
// off again (game/composer.js withDrawYaw, which split screen uses too): collision, the bump circle, the people's touch,
// the camera, turn.js and the network only ever read her real heading.
//
// chaseAt() is a pure function of the seconds since it began. When it begins is the idle life's seeded slots: no
// randomness, no clock. Reduced motion: no spin, only the head's turn and the shake. Hagrid (no folds): nothing.
// One record per cat (userData.tailChase).
import { turnHeadInPlace } from './turn.js';
import { slotEvent, slotIndex, eventValues, seedOf, IDLE } from './idlelife.js';
import { busy } from './headlife.js';
import { SALTS } from './salts.js';

export const CHASE = Object.freeze({
  every: 240, win: 150, kit: 0.8, grown: 0.25, // a slot of `every` s holds a window of `win` s with this chance
  gap: 150, // s at the least between two
  still: 0.5, // s standing before she may notice
  notice: 0.3, circle: Object.freeze([1, 1.6]), after: 0.8, // s: the look back, the spin (one circle, two), the shake and the settle
  release: 0.2, shake: 0.5, // s after the spin: the curl lets go; the shake
  head: 0.7, body: 0.3, link: 0.5, // rad: the head's look back, the back's curl, each tail link's
  paw: 0.28, steps: 3.4, // rad, and paw steps a second
  wobble: 0.38, wobbles: 4, ear: 0.12, // rad
  near: 2.5, // m: no cat or person closer than this
  watch: 6, // m: whom to keep an eye on while she spins
  quit: 0.15, // s: how fast it lets go when something comes up
  retry: 1, // s between looks round when someone was too near
});

const TAU = 2 * Math.PI;
const smooth = (/** @type {number} */ x) => { const k = x < 0 ? 0 : x > 1 ? 1 : x; return k * k * (3 - 2 * k); };
const bell = (/** @type {number} */ x) => (x > 0 && x < 1 ? Math.sin(Math.PI * x) : 0);

const OUT = { yaw: 0, head: 0, wobble: 0, body: 0, link: 0, paw: 0, ear: 0 };
/** @param {number} turns 1 or 2 @param {boolean} reducedMotion */
export const chaseLength = (turns, reducedMotion) => CHASE.notice + (reducedMotion ? 0 : CHASE.circle[turns - 1]) + CHASE.after;

/**
 * The chase at `s` seconds, all added to today's pose (all zero at its start and its end). `side` +1 turns her left.
 * The yaw is a whole number of turns when the spin ends, so from then it is 0. Shared result.
 * @param {number} s @param {number} turns 1 or 2 @param {number} side +1 or -1 @param {boolean} reducedMotion
 */
export function chaseAt(s, turns, side, reducedMotion) {
  const spin = reducedMotion ? 0 : CHASE.circle[turns - 1];
  const end = CHASE.notice + spin, on = s > 0 && s < end + CHASE.after;
  const k = on && spin ? (s - CHASE.notice) / spin : 0;
  const look = on ? smooth(s / CHASE.notice) * (1 - smooth((s - end) / CHASE.release)) : 0;
  const sh = on ? (s - end) / CHASE.shake : 0;
  OUT.yaw = k > 0 && k < 1 ? side * TAU * turns * smooth(k) : 0;
  OUT.head = side * CHASE.head * look;
  OUT.wobble = CHASE.wobble * Math.sin(TAU * CHASE.wobbles * sh) * bell(sh);
  OUT.body = reducedMotion ? 0 : side * CHASE.body * look;
  OUT.link = reducedMotion ? 0 : -side * CHASE.link * look; // the tail comes round to the side she looks back on
  OUT.paw = bell(k) ? CHASE.paw * Math.min(1, 3 * bell(k)) * Math.sin(TAU * CHASE.steps * (s - CHASE.notice)) : 0;
  OUT.ear = reducedMotion || !on ? 0 : -CHASE.ear * bell((s - end) / CHASE.after);
  return OUT;
}

/**
 * @typedef {import('three').Object3D} Obj
 * @typedef {import('./headlife.js').Walk & { lesson?: { open?: unknown } | null, rideTilt?: unknown, scene?: Obj }} Walk
 * @typedef {{ t: number, still: number, since: number, w: number, last: number, slot: number, looked: number, turns: number, side: number, on: boolean, quit: boolean, from: number, near: Obj[] }} Chase
 */

// Something that stops it, or keeps it from starting.
/** @param {Obj} cat @param {Walk} s @param {number} moveSpeed */
function blocked(cat, s, moveSpeed) {
  const ud = cat.userData;
  return !(moveSpeed <= IDLE.still) || busy(s) || !!s.perched || !!s.rideTilt || !!s.lesson?.open || ud.headAim?.w > 0 || ud.noticeAim?.w > 0
    || Math.abs(cat.rotation.x) + Math.abs(cat.rotation.z) > 0.05; // leaning on a slope: a spin would carry the lean round with her
}

// Every cat and person drawn within CHASE.watch of her (a cat's group has parts.legs; a person's has a skinned figure).
// A walk of the whole scene, so only when one is about to start (once in minutes).
/** @param {Obj} cat @param {Obj} o @param {Obj[]} out */
function gather(cat, o, out) {
  if (o === cat || !o.visible) return;
  const person = /** @type {{ isSkinnedMesh?: boolean }} */ (o).isSkinnedMesh;
  if (person || o.userData.parts?.legs) {
    const who = person ? /** @type {Obj} */ (o.parent) : o;
    if (apart(cat, who) < CHASE.watch) out.push(who);
    return;
  }
  const list = o.children;
  for (let i = 0; i < list.length; i++) gather(cat, list[i], out);
}

// m on the ground between them (world places: both matrices are the last frame's).
/** @param {Obj} a @param {Obj} b */
const apart = (a, b) => Math.hypot(b.matrixWorld.elements[12] - a.position.x, b.matrixWorld.elements[14] - a.position.z);

const crowded = (/** @type {Obj} */ cat, /** @type {Obj[]} */ near) => near.some((o) => o.visible && apart(cat, o) < CHASE.near);

/** @param {Obj} cat @param {Chase} r @param {Walk} s @param {number} t */
function maybeBegin(cat, r, s, t) {
  const seed = (cat.userData.idleSeed ??= seedOf(cat));
  const p = (cat.userData.roleScale ?? 1) < 1 ? CHASE.kit : CHASE.grown;
  if (r.still < CHASE.still || t - r.last < CHASE.gap || t - r.looked < CHASE.retry) return;
  if (slotEvent(seed, SALTS.tailChase, CHASE.every, p, [CHASE.win, CHASE.win], t) < 0) return;
  const slot = slotIndex(seed, SALTS.tailChase, CHASE.every, t);
  if (slot === r.slot) return;
  r.looked = t;
  r.near.length = 0;
  if (s.scene) gather(cat, s.scene, r.near);
  if (crowded(cat, r.near)) return;
  const [a, b] = eventValues(); // the slot's own two values: which way, once round or twice
  r.side = a < 0.5 ? -1 : 1;
  r.turns = b < 0.5 ? 1 : 2;
  r.slot = slot; r.last = t; r.since = 0; r.w = 1; r.on = true; r.quit = false;
}

/** @param {Obj} cat @param {Chase} r @param {boolean} reducedMotion */
function draw(cat, r, reducedMotion) {
  const parts = cat.userData.parts, c = chaseAt(r.since, r.turns, r.side, reducedMotion), w = r.w;
  // a cancelled spin goes from where it was to the nearer whole turn as it fades: never back through more than half
  const whole = TAU * Math.round(r.from / TAU);
  cat.userData.drawYaw = r.quit ? (w > 0 ? whole + (r.from - whole) * smooth(w) : 0) : c.yaw;
  const head = (c.head + c.wobble) * w;
  if (head) turnHeadInPlace(cat, parts.head, 0, head, 0);
  parts.body.rotation.y += c.body * w;
  for (const link of parts.tailPivots) link.rotation.y += c.link * w;
  for (let i = 0; i < 4; i++) parts.legs[i].rotation.x += (i === 0 || i === 3 ? c.paw : -c.paw) * w; // diagonal pairs
  cat.userData.earShare ??= { x: 0, y: 0 }; // made only while she chases: an idle cat keeps no ear record
  cat.userData.earShare.x = c.ear * w;
}

/** After the head's and tail's life (catlife.js bodyLook). Her own cat only. @param {Obj} cat @param {string} state @param {number} t @param {number} moveSpeed @param {boolean} reducedMotion */
export function tailChase(cat, state, t, moveSpeed, reducedMotion) {
  const ud = cat.userData, parts = ud.parts;
  ud.drawYaw = 0;
  const s = /** @type {Walk | undefined} */ (ud.walkOf?.()); // only her own cat is marked
  if (!s || ud.breed === 'hagrid' || !parts?.head || !parts.legs?.[0]?.userData.folds) return;
  let r = /** @type {Chase | undefined} */ (ud.tailChase);
  if (!r) r = ud.tailChase = { t, still: 0, since: 0, w: 0, last: -Infinity, slot: -1, looked: -Infinity, turns: 1, side: 1, on: false, quit: false, from: 0, near: [] };
  let dt = t - r.t;
  r.t = t;
  if (!(dt >= 0 && dt <= 0.25)) { stop(ud, r); r.still = 0; dt = 0; if (t < r.last) { r.last = -Infinity; r.looked = -Infinity; r.slot = -1; } }
  if (state !== 'follow') { stop(ud, r); r.still = 0; return; } // another pose is drawn: its own from the first frame
  const free = !blocked(cat, s, moveSpeed);
  r.still = free && !(ud.headLife?.w > 0.01) ? r.still + dt : 0;
  if (!r.on) { if (free) maybeBegin(cat, r, s, t); if (!r.on) return; }
  r.since += dt;
  if (!r.quit && (!free || crowded(cat, r.near))) { r.quit = true; r.from = chaseAt(r.since, r.turns, r.side, reducedMotion).yaw; }
  if (r.quit) r.w = Math.max(0, r.w - dt / CHASE.quit);
  else if (r.since >= chaseLength(r.turns, reducedMotion)) r.w = 0;
  draw(cat, r, reducedMotion);
  if (r.w <= 0) stop(ud, r);
}

/** @param {Obj['userData']} ud @param {Chase} r */
function stop(ud, r) {
  if (!r.on) return;
  r.on = false; r.w = 0; r.near.length = 0;
  ud.drawYaw = 0;
  if (ud.earShare) ud.earShare.x = 0;
}

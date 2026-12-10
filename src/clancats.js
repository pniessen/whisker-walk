// The territory's clan, living in the walk (Clan Life Part 1, Task 3): the
// leader on the rock, the deputy beside it, elders napping by the den, kits
// hopping in front of it, and warriors and apprentices about the land.
//
// DERIVED, NEVER STORED. Who the cats are comes from clancast.js (the clan id
// and slot); where they sit comes from the camp layout and the roaming homes,
// both pure over the built map. Nothing here reads or writes the save, and
// nothing draws from walkRng or the strays' stream. Each cat has its own
// wander stream, mulberry32(((roomSeed ?? one Math.random base) +
// seedFromCode(id)) ^ CLAN_WANDER_SALT), exactly the strays' strayWanderRng
// pattern with its own salt: two co-walkers on one roomSeed see the same cats
// do the same things, and a local greet can only ever shift the one cat it
// touched.
//
// A clan cat is never in strayCats.strays, and its name is never a stray name,
// so no feed, grudge, tame or colony path can reach it: those all start from
// the strays' list. The imports below are leaves only (a structural test pins
// them): nothing from progression, colony, discoveries, enemies or net.
//
// PATROL TOGETHER (Task 6). A warrior or apprentice can walk beside a target
// (my cat, or a co-walker's remote cat) for up to BUDDY_TIME seconds:
// startBuddy / endBuddy / markBeside below, and buddyEnded, checked in update.
// Where it may walk: only where `isWalkable` (clan ground: no water, no wade
// band, no keep-out, no truce path) allows, exactly as it wanders. A step the
// clan's ground rejects is tried along each axis alone (so it slides along a
// bank) and otherwise not taken: the buddy stalls at the water's edge, and if
// the player swims or wades on, she leaves it behind and the patrol ends once
// she is BUDDY_GIVE_UP metres away: as 'terrain' when the ground stopped it
// in the last BUDDY_BLOCK_MEMORY seconds (told with the friendly goodbye),
// as 'far' when she simply outran it. It goes home along its own
// trail (every point of which it stood on) and then straight to its home spot.
// A patrol is world state only: what it pays is interactions.js's business,
// told through onBuddyEnd, and only for a buddy that follows MY cat (a remote
// one, started from the wire, ends without a word).
import * as THREE from 'three';
import { buildCat } from './cat/model.js';
import { animateCat } from './cat/animator.js';
import { makeNameTag, NAME_TAG_RANGE, tagBudget, CAMP_TAG_MAX } from './nametag.js';
import { mulberry32, seedFromCode } from './rng.js';
import { RANK_SCALE, ROAM_SLOTS, tagOptsFor } from './clancast.js';
import { RANK_KEYS } from './wordset.js';
import { isTrespassing } from './rivalclans.js';
import { createClanMoves, rankIndex, yawToward, buddyEnded, BUDDY_TIME, PATROL_MIN, BUDDY_GIVE_UP, BUDDY_EDGE, nearEdge, MARK_TIME, DEPUTY_LOOK, DEPUTY_LOOK_RATE } from './clancats-moves.js';
export { buddyEnded, BUDDY_TIME, PATROL_MIN, BUDDY_GIVE_UP, BUDDY_EDGE };

// Keeps this derivation apart from the strays' WANDER_SALT and every other
// per-cat seed built from the same room seed.
export const CLAN_WANDER_SALT = 0xc1a9ca75;

const K = RANK_KEYS;
const GREET_HOLD = 3;
const BOOP_HOLD = 1.5;

const CAMP_RANKS = new Set([K.leader, K.deputy, K.elder, K.kit]);
// Who may patrol: the camp's own (leader, deputy, elders, kits) keep the camp.
const PATROL_RANKS = new Set([K.warrior, K.apprentice]);

// Where a member sits, or null if there is nowhere for it (no camp, or fewer
// roaming homes than roamers; a cat with no seat is left out of the walk on
// every device alike, since the layout and the homes are the same everywhere).
// A camp seat with a finite `face` (the Gorge's leader, looking out over the
// gorge) keeps it: that yaw, rather than facing the camp's centre.
/** @typedef {{ x: number, y: number, z: number, face?: number }} Seat */
const withFace = (/** @type {Seat} */ seat, /** @type {import('./types/nia15c.js').SeatSpot} */ p) => (Number.isFinite(p.face) ? { ...seat, face: p.face } : seat);
/** @returns {Seat | null} */
function seatFor(/** @type {import('./types/nia15c.js').CastMember} */ member, /** @type {import('./types/nia15c.js').CampLayout | null} */ layout, /** @type {readonly import('./types/nia15c.js').XZ[]} */ homes) {
  const { rank, slot } = member;
  if (CAMP_RANKS.has(/** @type {Parameters<typeof CAMP_RANKS.has>[0]} */ (rank))) {
    if (!layout) return null;
    const S = layout.seats;
    if (rank === K.leader) return withFace({ x: S.leader.x, y: S.leader.y, z: S.leader.z }, S.leader);
    if (rank === K.deputy) return withFace({ x: S.deputy.x, y: 0, z: S.deputy.z }, S.deputy);
    const list = rank === K.elder ? S.elders : S.kits;
    const p = list[rankIndex(slot, rank)];
    return p ? withFace({ x: p.x, y: 0, z: p.z }, p) : null;
  }
  const i = ROAM_SLOTS.indexOf(slot);
  const h = i >= 0 && Array.isArray(homes) ? homes[i] : null;
  return h && Number.isFinite(h.x) && Number.isFinite(h.z) ? { x: h.x, y: 0, z: h.z } : null;
}


// One member of the cast, built, seated, tagged and added to the scene: the record `list` holds. Draws only from the
// cat's own wander stream.
/** @param {ReturnType<typeof import('./clancast.js').clanCast>[number]} member @param {{ x: number, y: number, z: number, face?: number }} seat @param {{ scene: THREE.Scene, G: { y: (x: number, z: number) => number } | null, cx: number, cz: number, scarsFor: (id: string) => unknown, showNames: boolean, wanderBase: number }} walk */
function buildClanCat(member, seat, { scene, G, cx, cz, scarsFor, showNames, wanderBase }) {
  const camp = CAMP_RANKS.has(member.rank);
  const scale = RANK_SCALE[/** @type {keyof typeof RANK_SCALE} */ (member.rank)] ?? 1;
  const scars = scarsFor(member.id);
  const group = buildCat(member.breed, undefined, { simple: true, style: member.style, scars: Array.isArray(scars) ? scars : [] });
  group.userData.blinkSeed = [...String(member.id)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 997, 7) / 997; // cat-beauty A1
  group.scale.multiplyScalar(scale);
  // A seat's y (the leader's rock) is metres above the ground under it (R4).
  const seatY = G ? G.y(seat.x, seat.z) + seat.y : seat.y;
  group.position.set(seat.x, seatY, seat.z);
  const face = camp
    ? seat.face ?? yawToward(seat.x, seat.z, cx, cz)
    : (seedFromCode(member.id) / 2 ** 32) * Math.PI * 2;
  group.rotation.y = face;
  // Lever 1 of the draw budget: camp-seated cats cast no shadow-map shadow.
  // Set on every mesh before walk.js's assignShadowCasters sweep, which
  // skips a noCast mesh. The tag (a sprite) is added after, and is no mesh.
  // They still RECEIVE shadows (a receiver costs no shadow-pass draw);
  // rig.js skips a noCast mesh entirely, so receiveShadow is set here.
  if (camp) {
    group.traverse((o) => {
      if (o.isMesh) { o.userData.noCast = true; o.castShadow = false; o.receiveShadow = true; }
    });
  }
  let tag = /** @type {ReturnType<typeof makeNameTag>} */ (null);
  if (showNames) {
    tag = makeNameTag(member.name, tagOptsFor(member));
    if (tag) {
      // Counter-scaled, so a kit's tag reads as big as a warrior's.
      tag.scale.x /= scale;
      tag.scale.y /= scale;
      group.add(tag);
    }
  }
  scene.add(group);
  const wanderRng = mulberry32(((wanderBase + seedFromCode(member.id)) ^ CLAN_WANDER_SALT) >>> 0);
  const isKit = member.rank === K.kit;
  const kitSeat = isKit ? rankIndex(member.slot, member.rank) : -1;
  return {
    id: member.id,
    name: member.name,
    rank: member.rank,
    clan: member.clan,
    slot: member.slot,
    group,
    tag,
    home: new THREE.Vector3(seat.x, seatY, seat.z),
    state: camp ? 'post' : 'idle',
    greeted: false,
    booped: false,
    patrolled: false,
    buddy: null,
    // Private to this module.
    camp,
    face,
    wanderRng,
    timer: camp ? (isKit ? 2 + wanderRng() * 2 : 0) : 1 + wanderRng() * 3,
    pose: 'follow',
    target: null,
    hold: 0,
    resume: null,
    kitSeat,          // the seat this kit belongs to
    hopFrom: null,
    hopTo: null,
    hopT: 0,
    at: kitSeat,      // the kit seat this kit sits on, or is hopping to
    trail: null,      // a buddy's way back home (points it stood on)
    skirt: null,      // { side, t } while skirting an obstacle on the way home
    lost: false,      // its last try for home gave up; it tries again after a leg
    lostLeg: false,
    homeTries: 0,
  };
}

export function createClanCats(/** @type {import('three').Scene} */ scene, /** @type {{ id?: string, bounds?: import('./types/nia15c.js').Bounds, ground?: import('./types/nia15c.js').Ground } | null} */ area, /** @type {readonly import('./types/nia15c.js').CastMember[]} */ cast, {
  campLayout = null, roamHomes = [], isWalkable = () => true, roomSeed, showNames = false,
  reducedMotion = false, onBuddyEnd = () => {}, areaId = area?.id ?? null,
  ground = area?.ground ?? null,
  // Fight moves and scars: a cast member's scars (scars.js render entries),
  // applied at build. A member without any is built exactly as before.
  scarsFor = () => [],
} = /** @type {any} */ ({})) {
  const bounds = area?.bounds ?? null;
  const wanderBase = (roomSeed ?? (Math.random() * 2 ** 31)) >>> 0;
  const ok = (/** @type {number} */ x, /** @type {number} */ z) => isWalkable(x, z) === true;
  // Gorge part 1 (R9): the walk's ground (src/ground.js), taken as given (this
  // module's imports are pinned), null or flat meaning flat ground. G is set
  // only when the ground has height, so a shipped map runs today's lines. On
  // it a cat stands at G.y, and a step over a rim is refused like a step onto
  // water: a roamer's leg ends, a buddy slides along the rim axis by axis.
  const G = ground && !ground.flat ? ground : null;
  const okStep = (/** @type {number} */ ax, /** @type {number} */ az, /** @type {number} */ bx, /** @type {number} */ bz) => ok(bx, bz) && (!G || G.canStep(ax, az, bx, bz));
  // R7: a clan cat's lean into the slope (ground.tilt is groundTilt; set
  // outright, order 'YXZ'). Called only when G is set.
  const tilt = { pitch: 0, roll: 0 };
  const lean = (/** @type {import('three').Object3D} */ group) => {
    G.tilt(group.position.x, group.position.z, group.rotation.y, tilt);
    group.rotation.order = 'YXZ';
    group.rotation.x = tilt.pitch;
    group.rotation.z = tilt.roll;
  };
  const cx = campLayout?.cx ?? 0;
  const cz = campLayout?.cz ?? 0;
  const kitSeats = campLayout?.seats?.kits ?? [];
  const /** @type {import('./types/nia15c.js').ClanCat[]} */ list = [];
  let clock = 0;
  // The name-tag budget's scratch (update): reused every frame.
  const /** @type {NonNullable<import('./types/nia15c.js').ClanCat['tagEntry']>[]} */ tagEntries = [];
  const tagShown = new Map();

  for (const member of Array.isArray(cast) ? cast : []) {
    const seat = seatFor(member, campLayout, roamHomes);
    if (!seat) continue;
    list.push(buildClanCat(member, seat, { scene, G, cx, cz, scarsFor, showNames, wanderBase }));
  }

  const { holdStep, hold, postPose, updateKit, updateRoamer, updateBuddy, updateHomeward, endBuddy } = /** @type {{ holdStep: Parameters<import('./types/nia15c.js').ClanLead>[3], hold: (cat: import('./types/nia15c.js').ClanCat, secs: number, from: import('./types/nia15c.js').XZ) => void, postPose: (cat: import('./types/nia15c.js').ClanCat) => string, updateKit: (c: import('./types/nia15c.js').ClanCat, dt: number, t: number) => void, updateRoamer: (c: import('./types/nia15c.js').ClanCat, dt: number, t: number) => void, updateBuddy: (c: import('./types/nia15c.js').ClanCat, dt: number, t: number) => void, updateHomeward: (c: import('./types/nia15c.js').ClanCat, dt: number, t: number) => void, endBuddy: (cat: import('./types/nia15c.js').ClanCat, reason?: string) => unknown }} */ (/** @type {unknown} */ (createClanMoves(/** @type {Parameters<typeof createClanMoves>[0]} */ (/** @type {unknown} */ ({
    G, ok, okStep, list, kitSeats, bounds, areaId, reducedMotion, onBuddyEnd,
  })))));


  return {
    list,
    // nearest(pos, maxDist, { where }) -> the closest clan cat in range, or
    // null. `where` is asked last, only of a cat nearer than the best so far,
    // as straycats.nearest's is.
    nearest(/** @type {import('three').Vector3} */ pos, /** @type {number} */ maxDist, { where = null } = /** @type {any} */ ({})) {
      let best = /** @type {import('./types/nia15c.js').ClanCat | null} */ (null);
      let bestD = maxDist;
      for (const c of list) {
        const d = c.group.position.distanceTo(pos);
        if (d < bestD && (!where || where(c))) {
          bestD = d;
          best = c;
        }
      }
      return best;
    },
    greet(/** @type {import('./types/nia15c.js').ClanCat} */ cat, /** @type {import('./types/nia15c.js').XZ} */ fromPos) {
      hold(cat, GREET_HOLD, fromPos);
      cat.greeted = true;
    },
    boop(/** @type {import('./types/nia15c.js').ClanCat} */ cat, /** @type {import('./types/nia15c.js').XZ} */ fromPos) {
      hold(cat, BOOP_HOLD, fromPos);
      cat.booped = true;
    },
    // Task 6 (patrol together) reports the end of a walk-along through this.
    onBuddyEnd,
    // startBuddy(cat, target, { remote }) -> true when it starts: a warrior
    // or apprentice of this walk with no buddy already. `remote` marks one
    // started from the wire (a co-walker's patrol): its end calls no
    // onBuddyEnd here.
    startBuddy(/** @type {import('./types/nia15c.js').ClanCat} */ cat, /** @type {import('three').Object3D} */ target, /** @type {{ remote?: boolean }} */ { remote = false } = {}) {
      if (!cat || !list.includes(cat) || cat.buddy || !PATROL_RANKS.has(/** @type {Parameters<typeof PATROL_RANKS.has>[0]} */ (cat.rank))) return false;
      const tp = target?.position;
      if (!tp || !Number.isFinite(tp.x) || !Number.isFinite(tp.z)) return false;
      cat.buddy = {
        target,
        seconds: 0,
        remote: remote === true,
        mark: 0,
        // A target in a scene (a remote cat) that later leaves it ends the buddy.
        attached: !!target.parent,
        armed: { camp: !isTrespassing(areaId, tp.x, tp.z), edge: !nearEdge(tp, bounds) },
      };
      cat.state = 'buddy';
      cat.target = null;
      cat.resume = null;
      cat.hold = 0;
      // A cat still on its way home from an earlier patrol keeps that trail and
      // adds to it, so its walk home retraces both (never one long unchecked
      // line from here to home).
      const p = cat.group.position;
      cat.trail = cat.trail ?? [];
      cat.trail.push({ x: p.x, z: p.z });
      cat.skirt = null;
      cat.lost = false;
      cat.lostLeg = false;
      cat.homeTries = 0;
      return true;
    },
    endBuddy,
    // Stands a roaming cat at (x, z) for this walk (the first camp walk's
    // waiting cat, moved onto the way to the camp). Its home stays where it
    // was, so it walks back there when it is let go. false when the spot is
    // not clan ground, or the cat keeps the camp. Draws nothing.
    standAt(/** @type {import('./types/nia15c.js').ClanCat} */ cat, /** @type {number} */ x, /** @type {number} */ z, /** @type {number=} */ yaw) {
      if (!cat || !list.includes(cat) || cat.camp || cat.buddy) return false;
      if (!Number.isFinite(x) || !Number.isFinite(z) || !ok(x, z)) return false;
      cat.group.position.set(x, G ? G.y(x, z) : cat.home.y, z);
      if (Number.isFinite(yaw)) cat.group.rotation.y = /** @type {number} */ (yaw);
      cat.target = null;
      cat.state = 'idle';
      return true;
    },
    // setLead(cat, fn | null): fn(cat, dt, catPos, holdStep) moves a roaming
    // cat each frame and returns { pose, speed } (the first camp walk's
    // waiting cat; the leader is handed in, so this module imports nothing
    // for it). null lets it go: it walks home the way a patrol buddy does.
    setLead(/** @type {import('./types/nia15c.js').ClanCat} */ cat, /** @type {import('./types/nia15c.js').ClanLead | null} */ fn) {
      if (!cat || !list.includes(cat) || cat.camp || cat.buddy) return false;
      const was = !!cat.lead;
      cat.lead = typeof fn === 'function' ? fn : null;
      if (cat.lead) {
        cat.target = null;
        cat.hold = 0;
        cat.resume = null;
      } else if (was) {
        cat.state = 'home';
        cat.trail = [];
        cat.skirt = null;
        cat.lost = false;
        cat.lostLeg = false;
        cat.homeTries = 0;
      }
      return true;
    },
    // The paw-on-the-post look: a second's stretch where it stands. Display only.
    markBeside(/** @type {import('./types/nia15c.js').ClanCat} */ cat) {
      if (cat?.buddy) cat.buddy.mark = MARK_TIME;
    },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {import('three').Vector3} */ catPos) {
      if (Number.isFinite(dt) && dt > 0) clock += dt;
      // Render-only: at most CAMP_TAG_MAX tags show (nearest two, the buddy's
      // always one), fading at the range edge. No cat state, no rng.
      // The array and Map are reused frame to frame: nothing allocated here.
      const entries = tagEntries;
      entries.length = 0;
      if (catPos) {
        for (const c of list) {
          if (!c.tag) continue;
          const e = c.tagEntry ??= { d: 0, range: NAME_TAG_RANGE, keep: false };
          e.d = c.group.position.distanceTo(catPos);
          e.range = c.tag.userData?.revealRange ?? NAME_TAG_RANGE;
          // her own buddy only: a co-walker's patrol buddy takes no slot
          e.keep = !!c.buddy && !c.buddy.remote;
          entries.push(e);
        }
      }
      const shown = tagBudget(entries, CAMP_TAG_MAX, tagShown);
      entries.length = 0;
      for (const c of list) {
        if (c.tag) {
          const op = c.tagEntry ? shown.get(c.tagEntry) : undefined;
          c.tag.visible = op !== undefined;
          if (op !== undefined && c.tag.material) c.tag.material.opacity = op;
        }
        // Place jobs (task 22): a cat a job has adopted (userData.jobHeld) is placed and turned by the job, which also says how fast it walks
        // (userData.jobSpeed); this module only animates it. Never set without a job.
        if (c.group.userData.jobHeld) {
          const sp = c.group.userData.jobSpeed;
          animateCat(c.group, sp ? 'follow' : 'requestPet', t, sp || 0);
          continue;
        }
        if (c.buddy) {
          updateBuddy(c, dt, t);
          continue;
        }
        // A cat that is showing the way to the camp (setLead below): its
        // leader moves it, on the same ground it roams. Nothing is drawn from
        // its stream.
        if (c.lead) {
          const r = c.lead(c, dt, catPos, holdStep);
          // An away fight's challenger (game/awayfight.js) is staged by the
          // fight: `lift` metres above the ground, and `staged` keeps the
          // fight's own pitch and roll (no lean into the slope below). The
          // camp guide gives neither, and stands exactly as before.
          const lift = Number.isFinite(r?.lift) ? /** @type {number} */ (/** @type {NonNullable<typeof r>} */ (r).lift) : null;
          c.staged = r?.staged === true;
          if (G) c.group.position.y = G.y(c.group.position.x, c.group.position.z) + (lift ?? 0);
          else if (lift !== null) c.group.position.y = c.home.y + lift;
          animateCat(c.group, r?.pose ?? 'follow', t, r?.speed ?? 0);
          continue;
        }
        if (c.state === 'greet') {
          c.hold -= dt;
          animateCat(c.group, 'requestPet', t, 0);
          if (c.hold <= 0) {
            c.state = c.resume ?? (c.camp ? 'post' : 'idle');
            c.resume = null;
            if (c.camp && c.state !== 'hop') c.group.rotation.y = c.face;
          }
          continue;
        }
        if (c.rank === K.kit) {
          updateKit(c, dt, t);
          continue;
        }
        if (c.camp) {
          if (c.rank === K.deputy && !reducedMotion) {
            // Looking out over the camp: a slow turn either side of its centre,
            // on the walk's own clock, so both devices turn it alike.
            const phase = (seedFromCode(c.id) % 1000) / 1000 * Math.PI * 2;
            c.group.rotation.y = c.face + Math.sin(clock * DEPUTY_LOOK_RATE + phase) * DEPUTY_LOOK;
          }
          animateCat(c.group, postPose(c), t, 0);
          continue;
        }
        if (c.state === 'home') {
          updateHomeward(c, dt, t);
          continue;
        }
        updateRoamer(c, dt, t);
      }
      // Gorge part 1 (R7): each clan cat leans to the slope under it, once its
      // spot and heading are final. Only on raised ground (G).
      if (G) for (const c of list) if (!(c.lead && c.staged)) lean(c.group);
    },
    dispose() {
      for (const c of list) scene.remove(c.group);
    },
  };
}
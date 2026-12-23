import * as THREE from 'three';
import { climbArcOffset } from './climbarc.js';
import { headBoxIn } from './cat/headbox.js';
import { waterClearance, nearestDry, shallowExcess, nearestShallow } from './world/water.js';

// The player's per-frame movement helpers, lifted out of createPlayer (review F, src/player.js): the soft bumps and
// the collider and water pushes (the collision pass), the Reef's float step and the climb arc's step. Each takes the
// state it works on; nothing here holds state of its own except the bump scratch below.

export const CAT_RADIUS = 0.35;
export const SOLIDS = new WeakMap(); // a place's colliders -> keeps the whole cat out of its drawn walls (world/solidwalls.js)

// ---- her points for the soft bumps (rulings R28-R30) --------------------------
// The bumps keep four points of her out of each circle, each pushed as a
// collider pushes her middle (a slide, never a shove): her middle by
// r + CAT_RADIUS, her head's middle by r + her head's half width, and each
// end of her body by r + her body's radius. The head and the body are where
// her pose has them now (a stalk or a sniff carries her head forward), turned
// as she turns this frame. Her head's box (cat/headbox.js, as the head
// scratch reads it) is measured once per head part, in its own frame; on the
// ground only its width and depth count, which a hat leaves alone (a tall hat
// would otherwise hold her further from the person's hand). The body's box
// is measured once per body part.
const HEAD_BOX = new WeakMap(); // head part -> [cx, cy, cz, half width (m)] (head frame)
const BODY_BOX = new WeakMap(); // body part -> its geometry's box
const _box = new THREE.Box3();
const _pt = new THREE.Vector3();
const _sc = new THREE.Vector3();
const _q = new THREE.Quaternion();
// her points as offsets from her middle (x, z) and their own radius, filled per frame
const PTS = new Float64Array(12);
let nPts = 1;
// her points are looked at only with a circle this near her middle (m, past
// its r): her head's and her body's ends' reach is under 1 m for every cat
const BUMP_NEAR = 1.5;

/** @param {{ head: THREE.Object3D, body?: THREE.Object3D }} parts */
function headBoxOf(parts) {
  const head = parts.head;
  let hb = HEAD_BOX.get(head);
  if (hb) return hb;
  headBoxIn(parts, _box);
  head.matrixWorld.decompose(_pt, _q, _sc);
  const half = Math.max(_box.max.x - _box.min.x, _box.max.z - _box.min.z) / 2;
  const rLoc = Math.max(_box.max.x - _box.min.x, _box.max.y - _box.min.y, _box.max.z - _box.min.z) / 2;
  hb = [(_box.min.x + _box.max.x) / 2, _box.max.y - rLoc, (_box.min.z + _box.max.z) / 2, half * Math.max(_sc.x, _sc.y, _sc.z)];
  HEAD_BOX.set(head, hb);
  return hb;
}

/** @param {THREE.Mesh} body */
function bodyBoxOf(body) {
  let bb = BODY_BOX.get(body);
  if (bb) return bb;
  const g = body.geometry;
  if (!g.boundingBox) g.computeBoundingBox();
  bb = /** @type {THREE.Box3} */ (g.boundingBox).clone();
  BODY_BOX.set(body, bb);
  return bb;
}

// one point of hers (world x, z, own radius) into PTS, as an offset from her
// middle (ptX/ptZ) turned by this frame's turn (ptC, ptS)
let ptX = 0, ptZ = 0, ptC = 1, ptS = 0;
/** @param {number} x @param {number} z @param {number} r */
function put(x, z, r) {
  const ox = x - ptX, oz = z - ptZ;
  PTS[nPts * 3] = ox * ptC + oz * ptS;
  PTS[nPts * 3 + 1] = -ox * ptS + oz * ptC;
  PTS[nPts * 3 + 2] = r;
  nPts++;
}

// Fills PTS for this frame: her middle, then (when she has the parts) her
// head's middle and her body's two ends, as offsets from her middle turned
// to `yaw`, the heading she takes this frame.
/** @param {THREE.Object3D} cat @param {number} yaw */
function catPoints(cat, yaw) {
  PTS[0] = 0; PTS[1] = 0; PTS[2] = CAT_RADIUS;
  nPts = 1;
  const parts = cat.userData?.parts;
  if (!parts?.head || !parts?.body) return;
  // her matrices as she stands now (before this frame's turn): only near a
  // person, so a walk elsewhere pays nothing
  const shift = cat.userData.drawnShift; // part-way into or out of a sit (cat/sitdown.js): measured as the pose has her
  shift?.(-1);
  cat.updateMatrixWorld(true);
  ptX = cat.position.x; ptZ = cat.position.z;
  const turn = yaw - cat.rotation.y;
  ptC = Math.cos(turn); ptS = Math.sin(turn);
  const hb = headBoxOf(parts);
  _pt.set(hb[0], hb[1], hb[2]).applyMatrix4(parts.head.matrixWorld);
  put(_pt.x, _pt.z, hb[3]);
  // the body's capsule (as the people kit has it): along the box's longest
  // side, as wide as the larger of the other two, its ends a radius in
  const bb = bodyBoxOf(parts.body);
  const e = parts.body.matrixWorld.elements;
  const sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10]);
  const hx = ((bb.max.x - bb.min.x) / 2) * sx, hy = ((bb.max.y - bb.min.y) / 2) * sy, hz = ((bb.max.z - bb.min.z) / 2) * sz;
  let half, rad, col, len;
  if (hz >= hx && hz >= hy) { half = hz; rad = Math.max(hx, hy); col = 8; len = sz; }
  else if (hx >= hy) { half = hx; rad = Math.max(hy, hz); col = 0; len = sx; }
  else { half = hy; rad = Math.max(hx, hz); col = 4; len = sy; }
  _pt.set((bb.min.x + bb.max.x) / 2, (bb.min.y + bb.max.y) / 2, (bb.min.z + bb.max.z) / 2).applyMatrix4(parts.body.matrixWorld);
  const k = Math.max(0, half - rad) / (len || 1);
  put(_pt.x + e[col] * k, _pt.z + e[col + 2] * k, rad);
  put(_pt.x - e[col] * k, _pt.z - e[col + 2] * k, rad);
  if (shift) { shift(1); cat.updateMatrixWorld(true); }
}


// How far clear of the waterline a blocked cat is held. CAT_RADIUS is the same
// number the collider push uses (it stops the cat at c.r + CAT_RADIUS), so the
// cat's body stops at the water's edge rather than half in it, and the rule
// reads identically at a wall and at a shoreline. It is also what makes the
// push invisible in normal play: a cat walks ~5cm per frame, so the correction
// on the frame it reaches the edge is smaller than that.
export const WATER_MARGIN = CAT_RADIUS;

// waterSets(waters) -> { walls, wades }: the footprints split on `shallow > 0`.
// Cached per array identity, so pass the stable area.waters.
const WATER_SETS = new WeakMap();
/** @param {readonly import('./types/water.js').WaterShape[]} waters */
export function waterSets(waters) {
  let sets = WATER_SETS.get(waters);
  if (!sets) {
    sets = { walls: waters.filter((w) => !((w.shallow ?? 0) > 0)), wades: waters.filter((w) => (w.shallow ?? 0) > 0) };
    WATER_SETS.set(waters, sets);
  }
  return sets;
}


// Her middle out of each collider in turn, to c.r + CAT_RADIUS from it (a
// slide, never a shove).
/** @param {import('./types/render.js').XZ} pos @param {readonly import('./types/render.js').Disc[]} colliders */
export function pushOutOfColliders(pos, colliders) {
  let x = pos.x, z = pos.z; // read once, not per collider (the Old House has 2,000)
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    // hypot(dx, dz) >= max(|dx|, |dz|) >= min: out of reach, no square root (most are out on x alone: z is not even read)
    const min = c.r + CAT_RADIUS, dx = x - c.x;
    if (dx >= min || dx <= -min) continue;
    const dz = z - c.z;
    if (dz >= min || dz <= -min) continue;
    const d = Math.hypot(dx, dz);
    if (d < min && d > 0.0001) {
      pos.x = x = c.x + (dx / d) * min;
      pos.z = z = c.z + (dz / d) * min;
    }
  }
}

// Push `pos` (a THREE.Vector3, mutated in place) out to WATER_MARGIN clear of
// every water; returns whether it had to.
//
// The test is the MARGIN, not the waterline — clearance < 0.35, not < 0 —
// which is the same continuous stand-off the collider push maintains (it fires
// at d < c.r + CAT_RADIUS, not on overlap). Ejecting only on penetration would
// make the shoreline buzz: a cat walking into the pond steps 5cm in, is thrown
// 35cm out, walks back in, four times a second. Holding it 0.35 clear instead
// means it arrives at the edge once and stops there, dead still.
//
// Module-level and mutating so the per-frame path allocates nothing:
// waterClearance is pure arithmetic over the footprints, and nearestDry —
// which does allocate its handful of escape candidates — runs ONLY on a frame
// where the cat is at the water's edge or in it.
/** @param {import('./types/render.js').XZ} pos @param {readonly import('./types/water.js').WaterShape[]} waters */
function pushOutOfWater(pos, waters) {
  if (waterClearance(waters, pos.x, pos.z) >= WATER_MARGIN) return false;
  const dry = nearestDry(waters, pos.x, pos.z, WATER_MARGIN);
  pos.x = dry.x;
  pos.z = dry.z;
  return true;
}

// Pull `pos` (mutated) back to the inner line of the shallow band, or onto
// the nearer deck edge; returns whether it had to. No stand-off here: the band
// line is not a wall the cat's body meets, and nearestShallow is a fixed point
// on it, so a cat pressing into the deep stops on the line dead still.
const SHALLOW_SCRATCH = { x: 0, z: 0 };
/** @param {import('./types/render.js').XZ} pos @param {readonly import('./types/water.js').WaterShape[]} waters */
function pushIntoShallow(pos, waters) {
  if (!(shallowExcess(waters, pos.x, pos.z) > 0)) return false;
  nearestShallow(waters, pos.x, pos.z, SHALLOW_SCRATCH);
  pos.x = SHALLOW_SCRATCH.x;
  pos.z = SHALLOW_SCRATCH.z;
  return true;
}

// The Reef's float (milestone R1): the held kick eases to its rise speed over FLOAT_EASE seconds. `fl` is the player's
// float state ({ lift, vel, kick, cfg, row }); `held` is the kick button or Space.
const FLOAT_EASE = 0.2;
/** @typedef {{ lift: number; vel: number; kick: boolean; cfg: { max: number; rise: number; sink: number } | null; row: { floatMax: number; rise: number; sink: number } | null }} FloatState */
/** @param {FloatState} fl @param {number} dt @param {boolean} held */
export function stepFloat(fl, dt, held) {
  if (!fl.cfg) return;
  const d = Math.max(dt, 0);
  const target = held ? fl.cfg.rise : -fl.cfg.sink;
  fl.vel += (target - fl.vel) * (1 - Math.exp(-d / FLOAT_EASE));
  fl.lift += fl.vel * d;
  if (fl.lift <= 0) { fl.lift = 0; if (fl.vel < 0) fl.vel = 0; }
  else if (fl.lift >= fl.cfg.max) { fl.lift = fl.cfg.max; if (fl.vel > 0) fl.vel = 0; }
}

// A perch climb drawn as a jump (climbarc.js): advances `cl` ({ arc, time }) and writes the render offset into `off`.
/** @param {{ arc: { dur: number } | null; time: number }} cl @param {number} dt @param {{ x: number; y: number; z: number }} off */
export function stepClimb(cl, dt, off) {
  if (!cl.arc) return;
  cl.time += Math.max(dt, 0);
  if (cl.time >= cl.arc.dur) { cl.arc = null; off.x = 0; off.y = 0; off.z = 0; }
  else climbArcOffset(cl.arc, cl.time, off);
}

// The collision pass of one frame, run after the step has moved `avatar`: the colliders, the soft bumps (people),
// the water pass and the bounds clamp, in that order. `blocked` is the water pass's capability test (update reads it).
/** @param {THREE.Object3D} avatar @param {THREE.Vector3} velocity @param {number} perchY @param {readonly import('./types/render.js').Disc[]} colliders @param {import('./types/render.js').Bounds | null} bounds @param {readonly import('./types/water.js').WaterShape[]} waters @param {readonly import('./types/render.js').Disc[]} bumps @param {boolean} blocked */
export function collidePass(avatar, velocity, perchY, colliders, bounds, waters, bumps, blocked) {
  // Skip collider push while perched (perchY > 0): a perched cat is
  // standing ON the object (car roof, crate, rooftop…), often snapped to
  // that very collider's own center, so this push is exactly what would
  // fight the perch and shove the cat back off it. Grounded cats
  // (perchY === 0) still get pushed out of every collider as before —
  // INCLUDING mid-hop, because the hop is a render offset and never
  // reaches perchY. A pouncing cat cannot pass through a wall.
  if (perchY === 0) {
    pushOutOfColliders(avatar.position, colliders);
    // The soft bumps (people): the same push, after the colliders, for
    // her middle and then her head and her body's ends (catPoints).
    if (bumps.length) {
      const bx0 = avatar.position.x;
      const bz0 = avatar.position.z;
      // her points only when a circle is near enough to reach one
      nPts = 1;
      PTS[2] = CAT_RADIUS;
      for (const c of bumps) {
        if (Math.abs(avatar.position.x - c.x) < c.r + BUMP_NEAR && Math.abs(avatar.position.z - c.z) < c.r + BUMP_NEAR) {
          catPoints(avatar, velocity.length() > 0.15 ? Math.atan2(velocity.x, velocity.z) + Math.PI : avatar.rotation.y);
          break;
        }
      }
      for (const c of bumps) {
        const dx = avatar.position.x - c.x;
        const dz = avatar.position.z - c.z;
        const d = Math.hypot(dx, dz);
        const min = c.r + CAT_RADIUS;
        if (d < min && d > 0.0001) {
          avatar.position.x = c.x + (dx / d) * min;
          avatar.position.z = c.z + (dz / d) * min;
        }
        for (let k = 1; k < nPts; k++) {
          const px = avatar.position.x + PTS[k * 3] - c.x;
          const pz = avatar.position.z + PTS[k * 3 + 1] - c.z;
          const pd = Math.hypot(px, pz);
          const reach = c.r + PTS[k * 3 + 2];
          if (pd < reach && pd > 0.0001) {
            const push = (reach - pd) / pd;
            avatar.position.x += px * push;
            avatar.position.z += pz * push;
          }
        }
      }
      // A bump that moved her may have pushed her into a collider (wedged
      // between a person and a wall): the colliders' push once more, so
      // a wall is never given up for a person. (Only then: a frame no
      // bump moved her is as it was.)
      if (avatar.position.x !== bx0 || avatar.position.z !== bz0) pushOutOfColliders(avatar.position, colliders);
    }
    SOLIDS.get(colliders)?.(avatar, velocity); // walls: her nose and tail too
  }
  // The water pass. AFTER the collider push, so a cat shoved off a crate
  // into the pond by a collider is pulled straight back out on the same
  // frame rather than a frame later; BEFORE the bounds clamp, because
  // leaving the cat outside the map is worse than leaving it wet.
  //
  // Without Sea Legs, a footprint with no `shallow` is a wall
  // (pushOutOfWater) and the rest hold the cat in their shallow band
  // (pushIntoShallow). Skipped entirely for a cat that can swim. For the
  // walls, nearestDry does the work, which is what makes the stuck cases
  // fall out (nearestShallow is the same for the band): it is a fixed
  // point on dry ground, so a cat that is ALREADY in the
  // water when a walk starts, that lands there from a perch hop-down, or
  // that is pushed there by a collider, is out again on its first grounded
  // frame — no input required and no way to hold it under. A cat frozen in
  // a pond is worse than water that does not block.
  //
  // A POUNCING cat is grounded as far as this is concerned, because the
  // hop is a render offset that never touches perchY — the same rule the
  // collider push states one block up ("a pouncing cat cannot pass through
  // a wall"), and the right one here too: a lunge covers ~2.7m against a
  // 7m canal, so it could never clear water anyway. All an exemption would
  // buy is the cat landing in the middle of it.
  if (blocked) {
    pushOutOfWater(avatar.position, waterSets(waters).walls);
    pushIntoShallow(avatar.position, waters);
  }
  if (bounds) {
    avatar.position.x = THREE.MathUtils.clamp(avatar.position.x, bounds.minX, bounds.maxX);
    avatar.position.z = THREE.MathUtils.clamp(avatar.position.z, bounds.minZ, bounds.maxZ);
    // The clamp can itself put the cat back in the water where a footprint
    // overlaps the map edge — the seaside sea covers the whole eastern 11m
    // of the walkable bounds — so re-run the pass and re-clamp. Both
    // guards are cheap arithmetic and the allocating half only runs on a
    // frame that was BOTH clamped and wet, which no shipped area produces
    // (test/water.test.js sweeps every cell of all three maps). It is here
    // so a future area that puts water against its own edge cannot
    // reintroduce a trap.
    // Both pushes run (no short-circuit): either can be the one that moved it.
    const out = blocked && pushOutOfWater(avatar.position, waterSets(waters).walls);
    const into = blocked && pushIntoShallow(avatar.position, waters);
    if (out || into) {
      avatar.position.x = THREE.MathUtils.clamp(avatar.position.x, bounds.minX, bounds.maxX);
      avatar.position.z = THREE.MathUtils.clamp(avatar.position.z, bounds.minZ, bounds.maxZ);
    }
  }
}

// The float's members of the player's API (src/player.js adds them to it): the float's state `fl` is shared with the player.
/** @param {FloatState} fl */
export function floatApi(fl) {
  return {
    // True in a place with a float row (the Reef): the pounce hop does not run there, the kick button does the climbing.
    get canFloat() {
      return fl.cfg !== null;
    },
    // The row the place's float was set from (what setFloat was last given), so a stage that switches the float off can put it back.
    get floatRow() {
      return fl.row;
    },
    // The place's float numbers ({ floatMax, rise, sink } or null), once per walk, after setAvatar.
    setFloat(/** @type {{ floatMax: number; rise: number; sink: number } | null | undefined} */ row) {
      fl.row = row ?? null;
      fl.cfg = row ? { max: row.floatMax, rise: row.rise, sink: row.sink } : null;
      fl.lift = 0; fl.vel = 0; fl.kick = false;
    },
    // The kick button held or let go (pad A, the touch kick button); the keyboard's Space is read from the held keys.
    setKick(/** @type {unknown} */ v) {
      fl.kick = !!v;
    },
    // Back to the sand at once (a perch, a nap, a warm bubble's lift): the height and its speed go to 0.
    clearFloat() {
      fl.lift = 0; fl.vel = 0; fl.kick = false;
    },
  };
}

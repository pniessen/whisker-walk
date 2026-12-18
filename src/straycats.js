import * as THREE from 'three';
import { setNameTagMood } from './nametag.js';
import { friendRungs } from './skills.js';
import { mulberry32 } from './rng.js';
import { CAT_NAMES, KIT_NAMES, LEGENDARY_NAMES } from './straynames.js';
import { isShy } from './colony.js';
import { isLegendaryName } from './legendary.js';
import { dryGroundPoint } from './keepout.js';
import { groundOf } from './ground.js';
import { buildStrays, leash } from './straycast.js';
import { legendPulse } from './straylegend.js';
import { makeStrayUpdate } from './strayupdate.js';

/** @typedef {import('./types/net.js').Stray} Stray */
/** @typedef {import('./types/net.js').StrayCats} StrayCats */
/** @typedef {import('./types/net.js').StrayOptions} StrayOptions */
/** @typedef {import('./types/net.js').StrayHome} StrayHome */
/** @typedef {import('./types/net.js').StrayNearestOptions} StrayNearestOptions */
/** @typedef {import('./types/net.js').StrayUpdateOptions} StrayUpdateOptions */


// How far a meow reaches. MEOW_RADIUS is the shipped "look up and answer"
// range; FAR_CALL_RADIUS is the outer band v18's Far Call adds, where strays
// hear the call and come over. STANDOFF is how far short of the caller they
// stop, and WALK_TIME is the wander budget they get to make the trip (the
// same "give up on unreachable targets eventually" role the 12s in the idle→
// wander branch below plays).
const MEOW_RADIUS = 8;
const FAR_CALL_RADIUS = 22;
const FAR_CALL_STANDOFF = 1.6;
const FAR_CALL_WALK_TIME = 12;
// How long a freshly-ruptured cat holds the recoil before its ordinary wander
// FSM takes over again. It stays cross the whole time — this is only the pose
// hold, the same job the 3s in greet() does.
const CROSS_HOLD = 1.5;
// ...and how far it backs off, in metres. One body length: enough to read as
// "get away from me", small enough that it cannot shove a cat through a wall
// (the position is clamped to the area bounds exactly as the wander targets
// and the shy scurry are).
const RECOIL_STEP = 0.9;

// ---------------------------------------------------------------------------
// The per-stray wander stream
//
// Spawn (position, facing, name, personality, first timer) is drawn from the
// injected `rng` — the strays' own stream, strayStream(roomSeed) — so two
// co-walkers on one roomSeed see the same cats appear in the same places. The
// wander FSM in update() used bare Math.random() for everything AFTER that: scurry bearing, wander target,
// idle pose and every timer. The cats therefore spawned together and drifted
// apart within a couple of seconds — the same "same world, different fields"
// family as CF-7 (game/walk.js:507) and the firefly desync (walk.js:429), just
// arriving a moment later than the eye expects.
//
// The fix is deliberately NOT "thread walkRng into update()". walkRng is a
// single order-sensitive shared stream, and walk.js:266-287 spells out why it
// may have at most one lazy post-startWalk consumer: two clients drawing from
// it at different frame counts shift every downstream draw for the rest of the
// walk. A PER-FRAME consumer is the worst possible version of that bug.
//
// So each stray carries its own mulberry32, seeded once at spawn and used only
// for its own draws. That is order-INDEPENDENT across cats, which buys more
// than tidiness: the wander FSM is also poked by purely local events (you greet
// a cat, a shy cat scurries from YOUR approach — your co-walker's player is
// somewhere else entirely). With one shared stream, one local greet would shift
// every other cat's draws for the rest of the walk. With a stream per cat, a
// local event can only ever desync the one cat it touched.
//
// The per-cat offset comes from seedFromCode (FNV-1a), NOT game/util.js's
// hashName. hashName is a sum of char codes and collides on any permutation of
// the same letters — over the 48 shipped CAT_NAMES it yields only 43 distinct
// values. In catreplies a collision means two cats saying the same line, which
// is fine; here it would mean two cats walking identical paths in lockstep for
// a whole walk, which is glaringly visible. src/enemies.js's hostileSeed made
// exactly this substitution for exactly this reason.
//
// WANDER_SALT keeps this derivation distinct from every other per-cat seed
// built from the same name (enemies.js's hostileSeed, catreplies' per-cat
// offset), so a cat's wander cannot be correlated with whether it is cross.

// STRAY_SPAWN_SALT keeps the spawn stream apart from walkRng (a plain
// mulberry32(roomSeed)), from the per-cat wander seeds above, and from sky
// life's 0x5eaf00d stream, all of which start from the same room seed.
const STRAY_SPAWN_SALT = 0x57a7ca75;

// strayStream(roomSeed) → the stream createStrayCats should spawn from.
// Co-walkers with the same roomSeed get the same sequence; solo it is
// Math.random, exactly as walkRng is solo.
export function strayStream(roomSeed) {
  return roomSeed !== undefined
    ? mulberry32(((roomSeed >>> 0) ^ STRAY_SPAWN_SALT) >>> 0)
    : Math.random;
}


// ---------------------------------------------------------------------------
// The ♡→♥→💕 friendship ladder
//
// progression.recordGreet owns the greet COUNT — and, load-bearingly, the
// once-per-cat-per-walk dedup guard that is the only reason greets cannot be
// farmed (they persist to a live backend whose record_friend_greet validates
// the caller's identity and nothing else, so the client-side cap is what
// holds). This owns only the separate question "which rung does greet number
// N land on".
//
// They are split on purpose. v18's Charmer ('charmer') moves the RUNGS and
// must never be able to move the count, so the skill is wired to the table
// below and has no reach into recordGreet at all.
//
// The rung TABLE itself is not here. v18 CF-4: this module used to own its
// own copy of the base 1/3/6 and the Charmer 1/2/4 rungs while
// progression.friendLevel owned a hardcoded second copy, and the two drifted
// — a Charmer player was toasted "BEST friend 💕" at four greets for a cat
// the home-base roster still drew as ♥. The single table now lives in
// skills.js (pure, zero-import, already imported by progression.js, so no
// cycle) and is re-exported here so this module's existing callers —
// game/interactions.js and test/straycats.test.js — keep their import path.
// ---------------------------------------------------------------------------
export { friendRungs };

// friendRungCrossed(before, after, { charmer }) → 'met' | 'friend' | 'best' |
// null. `before`/`after` are one cat's lifetime greet count either side of a
// single call to recordGreet.
//
// Returns the HIGHEST rung the step crossed, so a Charmer player whose cat
// was already mid-ladder when the skill unlocked gets one toast for the step,
// never a burst of backdated ones. Returns null when the count did not move,
// which is exactly what a greet rejected by the per-walk dedup guard looks
// like from out here (before === after) — the same "say nothing" recordGreet's
// null return has always meant at the call site.
//
// With charmer=false this reproduces recordGreet's 1/3/6 return values
// exactly, one greet at a time; test/straycats.test.js pins that.
/**
 * @param {number} before
 * @param {number} after
 * @param {{ charmer?: boolean }} [opts]
 * @returns {string | null} the rung's name ('best', 'friend' or 'met')
 */
export function friendRungCrossed(before, after, { charmer = false } = /** @type {{ charmer?: boolean }} */ ({})) {
  if (!(after > before)) return null;
  const rungs = friendRungs(charmer);
  for (const level of ['best', 'friend', 'met']) {
    if (before < rungs[level] && after >= rungs[level]) return level;
  }
  return null;
}

// CAT_NAMES lives in straynames.js (a leaf module the colony rules share) and
// is re-exported here so every existing importer keeps its path.
export { CAT_NAMES };
export { legendPulse };

const _away = new THREE.Vector3(); // scratch: the recoil / call-in bearings

// ---------------------------------------------------------------------------
// v20 "Ruffled Fur" — the strays-only rule (v20 spec decision D2): "strays
// only, never the named family pets and never ghost visitors." The family
// pets today are Zeetoo, Robbie, D2, Digit and Hagrid; the spec's label is
// older than the cat, so the code calls it the strays-only rule.
//
// src/enemies.js owns the RULES and says plainly that it cannot enforce this:
// it sees a save, a name and a walk stamp, and has no way to tell one cat
// object from another. So the guard lives here, in the module that owns stray
// identity, and it is deliberately made of TWO independent halves:
//
//   * the IDENTITY half — the cat must be an object out of THIS walk's stray
//     array. A ghost visitor (ghosts.js), a co-walker's remote pet
//     (remotecats.js) and the player's own avatar are all different objects in
//     different lists and can never be in it, whatever they are called;
//   * the VOCABULARY half — the name must come from a closed, code-owned list:
//     CAT_NAMES plus KIT_NAMES. A fed den kit is an ordinary colony cat on the
//     ordinary taming ladder, so it must be feedable on later walks; without
//     its name here it would be stranded at one feed forever. The family
//     pets are entries of `CATALOG.cats` in progression.js, i.e.
//     PLAYER AVATARS, and none of the stray or kit names is one of them.
//     test/straycats.test.js pins that disjointness against the real CATALOG,
//     so the guard cannot rot if either list is edited.
//
// Either half alone would be sufficient today. Both together means a future
// edit has to break two unrelated things before a child's own cat can scratch
// them, which is what "structural, not incidental" has to mean for a rule
// nobody will remember to re-check.
// ---------------------------------------------------------------------------
// Accepted consequence: a grown kit can turn cross like any stray (still under
// D5's friend/best immunity). That is what "ordinary ladder" means.
const STRAY_NAMES = new Set([...CAT_NAMES, ...KIT_NAMES, ...LEGENDARY_NAMES]);

// isGrudgeableStray(strayCats, cat) → bool. The single strays-only gate; every enemy
// path in game/interactions.js asks it before consulting enemies.js at all.
// Total over garbage: a null strayCats, a nameless object or a plain
// `{ name }` literal all read as "not a stray" rather than throwing.
/**
 * @param {{ strays?: Stray[] } | null | undefined} strayCats
 * @param {{ name?: string } | null | undefined} cat
 * @returns {boolean}
 */
export function isGrudgeableStray(strayCats, cat) {
  if (!cat || typeof cat.name !== 'string' || !STRAY_NAMES.has(cat.name)) return false;
  const list = strayCats?.strays;
  return Array.isArray(list) && list.includes(/** @type {Stray} */ (cat));
}


// createStrayCats(scene, area, count, rng, { grudges, roomSeed, colonyCats, excludeNames, colonyAvoid, homes })
//
// `roomSeed` (optional) is the co-walk room seed, the same value game/walk.js
// seeds walkRng from. It is used for ONE thing: seeding each stray's private
// wander stream (see strayWanderRng above), so two co-walkers' cats keep
// wandering in step instead of only spawning in step. It draws nothing from
// `rng`, so passing it cannot shift the shared stream by a single value.
//
// Omitted — solo walks, and every existing caller and test — the base falls
// back to a fresh random number the way sky life's stream does
// (game/walk.js:638), so an unseeded walk still wanders differently every
// time. That fallback is the only Math.random() left in this module besides
// the `rng` default parameter, and it is drawn once per walk at spawn, never
// per frame.
//
// `grudges` (v20 Ruffled Fur, D1) is the list of names this save is cross
// with, read out of progression.grudgeNames() by game/walk.js at walk start.
// A grudge is keyed on the NAME because that is the only identity a stray has
// across walks, so it re-attaches to whichever of this walk's 22-of-48 strays
// happens to carry that name.
//
// It is applied HERE, at spawn, rather than by a second pass afterwards, so a
// cross cat is born with a cross name tag: makeNameTag paints its canvas once,
// and the mid-walk repaint (setNameTagMood) is then needed only for
// the two live transitions — the rupture and the reconciliation — which is
// exactly what it exists for.
//
// It draws nothing from `rng`, so a co-walk's shared stream is untouched:
// hostility is a private per-device fact (D4) and two co-walkers may disagree
// about which cats are cross without their worlds diverging by so much as one
// draw.
//
// `colonyCats` (v21 Stream 2) is the shared colony's untamed cats in THIS area,
// `[{ name, x, z, wear: { slot, id } | null }]`, read off the save by
// game/walk.js (colony.catsInArea; empty on a walk with a non-partner, so a
// world shared with somebody else is the same world they see). A colony cat is
// a stray the siblings are taming: it has to be standing at the spot where it
// was first fed, every walk, or "go back and feed Pickles" means nothing. So:
//
//   * the cat LIST is the colony cats first (up to `count`), then the
//     shuffled names that are not in the colony, so a colony cat always
//     appears, exactly once, and never as a second, ordinary stray;
//   * a colony cat's position and `home` are its fixed spot, clamped into the
//     area's bounds (a spot recorded in another area's frame, or a hostile
//     save, cannot put a cat inside a wall of this one);
//   * its personality is 'shy' when its NAME is shy (colony.isShy — the same
//     cat that waits for a second feeder is the one that runs from you), and
//     otherwise the rolled one with 'shy' turned into 'bold', so a cat you
//     are taming never bolts from you for a reason its name does not give;
//   * it wears the one accessory its finder gave it.
//
// THE DRAWS ARE THE SAME. It still takes the full `shuffled(CAT_NAMES, rng)`
// and all five per-index draws (x, z, facing, personality roll, first timer)
// for every i < count, and simply throws away the ones a colony cat does not
// use. That waste is the point. On a room walk `rng` is strayStream(roomSeed),
// the strays' own stream, not walkRng: the stray count (tier.strays: 22, or 14
// on the low rung) costs walkRng nothing, so gifts, weather, secrets, treats
// and goals read the same values on every device. What the waste still
// protects is the stray stream itself: if a colony cat skipped its position draws, two
// co-walkers whose colonies differ by one offline feed would place every
// later stray differently. Spending the draws keeps the stream position after
// spawn a function of `count` alone (test/straycats.test.js pins it with a
// counting rng).
//
// `excludeNames` is every OTHER colony cat game/walk.js knows about on a
// colony walk — tamed ones (they live in the den now) and ones whose fixed
// spot is in another area. They are dropped from the ordinary shuffle tail so
// none of them can turn up here at a random spot. It filters the list the
// shuffle already drew, so it costs no draws either; off a colony walk it is
// empty and the cast is exactly the pre-colony one.
//
// `extras` (v21 3b) is the legendary cat game/walk.js decided walks here this
// time, `[{ name, rng }]` (empty off a colony walk and in the den). Each adds
// one stray AFTER the ordinary cast, and draws its x, z, facing, personality
// and first timer from ITS OWN `rng`, never from `rng` above: the walk
// stream's position after spawn stays 47 + 5 * count (pinned with a counting
// rng). Only a legendary name is an extra, once, and never one already cast.
// `reducedMotion` holds the strays' small motions and a legendary glow still.
// `ground` (Gorge part 1, R9) is the walk's ground, groundOf(area) when not
// given: strays stand on it and a step over a rim slides along it. It draws
// nothing, so the stream count above is unchanged.
//
// `homes` (Gorge part 3, C8) is the area's `strayHomes`,
// `[{ x, z, roam, onlyOn }]` (empty everywhere but the Gorge). A colony cat
// saved on a home's own rectangles keeps that home (she fed the cave cat in
// its cave, ruling C-F10); then, after the colony cats, the first ordinary
// stray of the cast takes the first home still free, the next the next, and
// so on; never another colony cat, never an extra. A homed stray:
//   * stands at its home, and its `home` is there, so its wander targets,
//     drawn round home, are pulled within `roam` of it (`roam` is on the
//     stray; null on every other one), as are a Far Call's and a toy's;
//   * stands only on its home's `onlyOn` rectangles (homeArea), in every
//     spawn, target and per-frame clamp, so the Snug Cave's cat lives in its
//     bend and chamber while every other stray stays out of the cave;
//   * keeps its name, and its personality is the rolled one with 'shy'
//     turned into 'bold' (the colony cats' rule), so she can greet it.
// It still spends all five draws for its index and throws away the two
// position values, a colony cat's way, so the stream position after spawn is
// 47 + 5 * count with or without homes, and two co-walkers (one stream, one
// cast) see the same cat at home. No homes: every stray exactly as before.
// An area's own few strays (Snowville: `strayCap` 4): the walk's count is cut to the cap, scaled down on the lower rungs (tier.strays 22 on HIGH, fewer below), never under one; no cap, no change.
/**
 * @param {number | undefined} cap
 * @param {number} n
 * @param {number} [tierStrays]
 * @returns {number}
 */
export function capStrayCount(cap, n, tierStrays) {
  if (!(/** @type {number} */ (cap) > 0)) return n;
  return Math.min(n, Math.max(1, Math.ceil(/** @type {number} */ (cap) * Math.min(1, (Number.isFinite(tierStrays) ? /** @type {number} */ (tierStrays) : 22) / 22))));
}

/**
 * @param {import('three').Scene | import('three').Object3D} scene
 * @param {any} area
 * @param {number} [count]
 * @param {() => number} [rng]
 * @param {StrayOptions} [opts]
 * @returns {StrayCats}
 */
export function createStrayCats(scene, area, count = 3, rng = Math.random, {
  grudges = [], roomSeed, colonyCats = [], excludeNames = [], extras = [], reducedMotion = false, collarFor = () => null, colonyAvoid = [],
  ground = groundOf(area), homes = [],
} = /** @type {StrayOptions} */ ({})) {
  const b = area.bounds;
  // An area record with `strays: false` (the Rooftops) has no cats at all: no
  // loners, no colony cats, no visitor. walk.js also asks for none; this is
  // the guard that holds whatever it asks.
  if (area.strays === false) { count = 0; colonyCats = []; extras = []; }
  const { strays, glows, core } = buildStrays(scene, area, count, rng, { grudges, roomSeed, colonyCats, excludeNames, extras, collarFor, colonyAvoid, ground, homes });

  // Moves a position or target (a Vector3, written in place and returned) out
  // of the area's keep-out and off its water (keepout.js's dryGroundPoint:
  // CAT_RADIUS clear of every footprint, as clan cats keep, a deck counting
  // as dry). Already dry and outside any keep-out, it is left exactly as it
  // was. Draws nothing, so co-walkers still agree on every stray. `hold` for
  // the cat's own position, clamped every frame: held at an onlyOn edge, not
  // thrown back the margin (keepout.js). Targets keep the margin. Each stray
  // is kept to its own `stand` area (a homed one to its home's rectangles).
  function keepOut(s, v, hold = false) {
    const p = dryGroundPoint(s.stand, v.x, v.z, hold);
    v.x = p.x;
    v.z = p.z;
    return v;
  }

  // Gorge part 1 (R9): the end of a stray's move on raised ground. A step
  // from (px, pz) over a rim slides along it (ground.slide), and the cat
  // stands at the ground under it. Never inside keepOut, which also moves
  // targets. Flat ground: nothing, so every shipped map runs today's code.
  function onGround(v, px, pz) {
    if (ground.flat) return;
    ground.slide(px, pz, v);
    v.y = ground.y(v.x, v.z);
  }

  // Turn a stray to face whoever is at `fromPos`. Lifted out of greet() so
  // the two v20 transitions below face the player exactly the way a greet
  // does, rather than each carrying its own copy of the atan2.
  function faceToward(stray, fromPos) {
    stray.group.rotation.y =
      Math.atan2(fromPos.x - stray.group.position.x, fromPos.z - stray.group.position.z) + Math.PI;
  }

  // The guided first walk (game/guidewalk.js): while it is on, no shy cat runs
  // from the child. Set and cleared by the walk; no dice either way.
  let calm = false;
  // A led cat's spot (a plain { x, z }, in place), held on ground that cat
  // may stand on, for its leader's own "did that stride get anywhere" check.
  const holdSpot = (s, p) => {
    const q = dryGroundPoint(s.stand, p.x, p.z, true);
    p.x = q.x;
    p.z = q.z;
    return p;
  };

  return {
    strays,
    setCalm(v) { calm = !!v; },
    // The cat that can show a new child the way: the first of this walk's
    // cast whose name is not a shy one (design section 3), and who is not
    // cross, not one of the colony's (they keep their spots), not a visitor.
    // The lowest picture setting's shorter cast is the start of the longer
    // one, so she is the same cat there. Reads the list; draws nothing.
    pickGuide() {
      const plain = strays.filter((s) => !s.cross && !s.colony && !s.wanderer && !isLegendaryName(s.name));
      return plain.find((s) => !isShy(s.name)) ?? plain[0] ?? null;
    },
    // Stands a stray at (x, z) for this walk: its spot and its home (so a
    // first fish founds it there). The spot goes through the same dry-ground
    // rule as a rolled one. Draws nothing.
    standAt(stray, x, z, yaw) {
      if (!strays.includes(stray) || !Number.isFinite(x) || !Number.isFinite(z)) return false;
      const p = dryGroundPoint(stray.stand,
        THREE.MathUtils.clamp(x, b.minX + 0.5, b.maxX - 0.5),
        THREE.MathUtils.clamp(z, b.minZ + 0.5, b.maxZ - 0.5));
      stray.group.position.set(p.x, ground.y(p.x, p.z), p.z);
      stray.home.set(p.x, ground.y(p.x, p.z), p.z);
      if (Number.isFinite(yaw)) stray.group.rotation.y = /** @type {number} */ (yaw);
      stray.target = null;
      stray.state = 'idle';
      return true;
    },
    // setLead(stray, fn | null): fn(stray, dt, catPos, holdSpot) moves the
    // cat each frame and returns { pose, speed }. null hands it back to the
    // wander FSM, idle where it stands, with a timer that needs no draw.
    setLead(stray, fn) {
      if (!strays.includes(stray)) return false;
      stray.lead = typeof fn === 'function' ? fn : null;
      if (!stray.lead) {
        stray.state = 'idle';
        stray.pose = 'follow';
        stray.target = null;
        stray.timer = Math.max(stray.timer, 2);
      }
      return true;
    },
    // nearest(pos, maxDist, opts) → the closest stray in range, or null.
    //
    // The filters are independent and compose; all default off, so an
    // unfiltered call behaves exactly as it always has.
    //
    //   * ungreetedOnly — the per-walk greet guard: skip a cat that has
    //     already paid out its one friendship award this walk.
    //   * crossOnly / excludeCross — v20: only, or never, cats bearing a
    //     grudge.
    //   * promptable — v20, and the one the prompt scan actually uses: "this
    //     cat still has something to offer you this walk", which is either a
    //     greet (ungreeted, not cross) or a chance to make up (cross). It is
    //     one filter rather than two calls on purpose — the two offers are
    //     mutually exclusive per cat, and a single scan returns the NEAREST
    //     cat with either, so a cross cat can never shadow a friendly one
    //     standing closer, nor the reverse.
    //   * where — v21 Stream 2: any extra `(stray) => boolean` test. The feed
    //     prompt uses it to ask the colony rules "can I feed this one?". It is
    //     asked LAST, only of a cat that is in range and nearer than the best
    //     so far, so a rule that reads the save is not run 22 times a frame
    //     for cats across the map. Same answer as asking it first, because it
    //     only ever removes a cat.
    nearest(pos, maxDist, { ungreetedOnly = false, crossOnly = false, excludeCross = false, promptable = false, where = null } = /** @type {StrayNearestOptions} */ ({})) {
      /** @type {Stray | null} */ let best = null;
      let bestD = maxDist;
      for (const s of strays) {
        if (ungreetedOnly && s.greeted) continue;
        if (crossOnly && !s.cross) continue;
        if (excludeCross && s.cross) continue;
        if (promptable && !s.cross && s.greeted) continue;
        const d = s.group.position.distanceTo(pos);
        if (d < bestD && (!where || where(s))) {
          bestD = d;
          best = s;
        }
      }
      return best;
    },
    greet(stray, fromPos) {
      stray.state = 'greet';
      stray.timer = 3;
      stray.greeted = true;
      faceToward(stray, fromPos);
    },
    // -----------------------------------------------------------------
    // v20 Ruffled Fur — the two live grudge transitions.
    //
    // Both are pure world-state: they set the flag, repose the cat and
    // repaint the tag, and neither writes to the save. progression.js owns
    // every persisted mutation (recordGrudge / forgiveGrudge), and the call
    // site in game/interactions.js gates these on that write having actually
    // landed — the same discipline leaveGift/claimGift established for Gift
    // Paws, and the reason a double E-press cannot double-fire either beat.
    // -----------------------------------------------------------------

    // The rupture: the greet went badly. The cat squares up at you and backs
    // off a body length. `greeted` is set even though nothing was awarded and
    // no greet was recorded, so the prompt stops re-offering the cat and the
    // player moves on rather than mashing E at it.
    turnHostile(stray, fromPos) {
      stray.cross = true;
      stray.greeted = true;
      stray.state = 'cross';
      stray.timer = CROSS_HOLD;
      faceToward(stray, fromPos);
      const px = stray.group.position.x;
      const pz = stray.group.position.z;
      const away = _away.copy(stray.group.position).sub(fromPos).setY(0);
      if (away.lengthSq() < 0.0001) away.set(0, 0, 1);   // standing exactly on you: pick a bearing
      stray.group.position.addScaledVector(away.normalize(), RECOIL_STEP);
      stray.group.position.x = THREE.MathUtils.clamp(stray.group.position.x, b.minX + 0.5, b.maxX - 0.5);
      stray.group.position.z = THREE.MathUtils.clamp(stray.group.position.z, b.minZ + 0.5, b.maxZ - 0.5);
      leash(stray.group.position, stray.home, stray.roam);
      keepOut(stray, stray.group.position, true);
      onGround(stray.group.position, px, pz);
      setNameTagMood(stray.tag, { cross: true });
    },

    // The reconciliation: the treat landed. The cat softens ON THE SPOT —
    // the tag repaints in place (spec §4a's hard requirement, and the reason
    // setNameTagMood exists at all) and the cat turns to you in the greeting
    // pose. `greeted` is cleared so the greet prompt comes straight back;
    // that cannot be farmed, because recordGreet's once-per-cat-per-walk
    // dedup and awardOnce's per-walk `friend-<name>` key both still stand, so
    // the round trip costs a 10-point treat and pays a 6-point friendship at
    // most once.
    forgive(stray, fromPos) {
      stray.cross = false;
      stray.greeted = false;
      stray.state = 'greet';
      stray.timer = 3;
      if (fromPos) faceToward(stray, fromPos);
      setNameTagMood(stray.tag, { cross: false });
    },
    dispose() {
      for (const s of strays) scene.remove(s.group);
    },
    // reactToMeow(pos, { far }) — someone meowed at `pos`. Strays inside
    // MEOW_RADIUS look up and hold a greeting pose, exactly as they always
    // have; `far` is off unless the caller has v18's Far Call, so the
    // no-skill path is byte-for-byte the old loop.
    //
    // Far Call extends the reach to FAR_CALL_RADIUS and has the strays in
    // that outer band walk over to see who shouted. That draw is MOVEMENT
    // ONLY: it writes state/target/timer and nothing else. In particular it
    // must never set s.greeted — `greeted` is the per-walk guard that stops
    // nearest(..., {ungreetedOnly:true}) re-offering a cat that has already
    // paid out its one friendship award, and a meow that could set it would
    // turn Far Call into a greet vector that out-farms walking up to the cat.
    // Nothing here awards, greets, or increments anything.
    reactToMeow(pos, { far = false } = /** @type {{ far?: boolean }} */ ({})) {
      const reach = far ? FAR_CALL_RADIUS : MEOW_RADIUS;
      let count = 0;
      for (const s of strays) {
        // v20: a cross cat does not come when you call, and does not look up
        // and hold a greeting pose either. Skipped before the count, so it
        // also cannot trigger doMeow's "a reply from a friend" answering
        // meow — a cat that is cross with you is not a friend this walk.
        if (s.cross) continue;
        const d = s.group.position.distanceTo(pos);
        if (d >= reach) continue;
        if (d < MEOW_RADIUS) {
          s.state = 'greet';
          s.timer = 1.5;
          s.group.rotation.y = Math.atan2(pos.x - s.group.position.x, pos.z - s.group.position.z) + Math.PI;
        } else {
          // Approach along the stray's own bearing and stop a body length
          // short, so a called-in group fans out around the caller instead of
          // stacking on one point. Derived from positions, never rolled —
          // no bare Math.random() in here.
          const away = _away.copy(s.group.position).sub(pos).setY(0);
          if (away.lengthSq() < 0.0001) away.set(0, 0, 1);
          const target = pos.clone().setY(0).addScaledVector(away.normalize(), FAR_CALL_STANDOFF);
          target.x = THREE.MathUtils.clamp(target.x, b.minX + 2, b.maxX - 2);
          target.z = THREE.MathUtils.clamp(target.z, b.minZ + 2, b.maxZ - 2);
          keepOut(s, leash(target, s.home, s.roam));
          s.state = 'wander';
          s.target = target;
          s.stuck = 0;
          s.timer = Math.max(s.timer, FAR_CALL_WALK_TIME);
        }
        count += 1;
      }
      return count;
    },
    update: makeStrayUpdate({ strays, glows, b, core, ground, reducedMotion, keepOut, onGround, holdSpot, isCalm: () => calm }),
  };
}

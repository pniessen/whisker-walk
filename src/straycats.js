import * as THREE from 'three';
import { buildCat } from './cat/model.js';
import { animateCat } from './cat/animator.js';
import { makeNameTag, setNameTagMood, NAME_TAG_RANGE } from './nametag.js';
import { friendRungs } from './skills.js';
import { mulberry32, seedFromCode } from './rng.js';
import { CAT_NAMES, KIT_NAMES, LEGENDARY_NAMES, strayBreed, isStrayName, isKittypetName } from './straynames.js';
import { isShy } from './colony.js';
import { isLegendaryName } from './legendary.js';
import { dryGroundPoint } from './keepout.js';
import { groundOf, leanOnGround } from './ground.js';
import { CAT_RADIUS } from './player.js';
import { bus } from './events.js';

/** @typedef {import('./types/net.js').Stray} Stray */
/** @typedef {import('./types/net.js').StrayCats} StrayCats */
/** @typedef {import('./types/net.js').StrayOptions} StrayOptions */
/** @typedef {import('./types/net.js').StrayHome} StrayHome */
/** @typedef {import('./types/net.js').StrayNearestOptions} StrayNearestOptions */
/** @typedef {import('./types/net.js').StrayUpdateOptions} StrayUpdateOptions */

const WANDER_SPEED = 1.4;
const SCURRY_SPEED = 2.6;
const GOLDEN = 0.6180339887498949; // spreads personality rolls evenly across strays even with a seeded/constant rng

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
// A wandering stray whose straight line to its target runs into water or a
// keep-out is held at the edge by keepOut() below. After STUCK_GIVE_UP
// seconds of making less than STUCK_PROGRESS of its stride towards the
// target it gives up on it the way it would on arriving (idle, a pose and a
// timer from its own stream), rather than leaning on the shore for the full
// 12 s. Measured from positions only, so it draws nothing extra.
const STUCK_GIVE_UP = 1.5;
const STUCK_PROGRESS = 0.25;

// How long a freshly-ruptured cat holds the recoil before its ordinary wander
// FSM takes over again. It stays cross the whole time — this is only the pose
// hold, the same job the 3s in greet() does.
const CROSS_HOLD = 1.5;
// ...and how far it backs off, in metres. One body length: enough to read as
// "get away from me", small enough that it cannot shove a cat through a wall
// (the position is clamped to the area bounds exactly as the wander targets
// and the shy scurry are).
const RECOIL_STEP = 0.9;
// A cat showing the way wears its name from this far (metres).
const LEAD_TAG_RANGE = 40;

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
const WANDER_SALT = 0xa11ec475; // "alleycats"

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

// strayWanderRng(base, name) → a fresh mulberry32 for one cat's wander draws.
// `base` is the walk-wide seed (roomSeed, or a random fallback — see
// createStrayCats); String() coercion because seedFromCode calls .toUpperCase()
// and a nameless cat must wander, not throw.
function strayWanderRng(base, name) {
  return mulberry32(((base + seedFromCode(String(name ?? ''))) ^ WANDER_SALT) >>> 0);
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

// ---------------------------------------------------------------------------
// v21 3b — a legendary cat looks the part: a gold glow on the ground under it
// and a drawn gold star before its name (nametag.js's `legend` mood). Both are
// derived from the NAME at spawn (isLegendaryName), never stored on the stray,
// so a legendary cat reads the same whether it walks in as an extra or is cast
// as a colony cat.
//
// The glow is scent.js's flat decal (CircleGeometry + MeshBasicMaterial laid
// flat). It is a CHILD of the cat's group: the root group is only ever moved
// and turned, never tilted (animateCat poses the parts under it), so the disc
// follows the cat with no per-frame code, and endWalk's scene traversal frees
// its geometry, material and texture exactly once, with the cat. contactDecal
// keeps walk.js's shadow sweep off it. Strays spawn long after
// mergeStaticProps, so it is never merged.
//
// Ruling R41 — it has to READ at phone size, on sand, grass and boards:
//   * it draws ABOVE the contact shadow. contactshadows.js draws its blobs at
//     renderOrder -1 and y 0.015 with depthWrite off; the glow sits between
//     them and everything else transparent (renderOrder -0.5), a hair higher
//     (y 0.04 local, ~0.034 world: over paths and puddles, still under the
//     water surfaces at 0.04-0.05 world) with its own polygon offset, so the
//     dark blob can never land on top of it;
//   * the cat's body covers the middle of the disc from above, so the alpha
//     is a PLATEAU, not a cone: near-opaque deep gold out to ~55% of the
//     radius, then a soft fade, from a small DataTexture (headless-safe, no
//     canvas) — a per-vertex fan could only fade linearly from the hidden
//     centre. Deep, saturated gold rather than pale yellow, because pale
//     yellow vanishes on sand;
//   * it breathes: a slow opacity and size pulse off a dt-driven clock in
//     update() (legendPulse; no rng, nothing stored on the cat).
// ---------------------------------------------------------------------------
const LEGEND_GLOW_RADIUS = 0.95;
const LEGEND_GLOW_TEX = 64;
const LEGEND_GLOW_RENDER_ORDER = -0.5;   // after the contact shadows (-1), before every other transparent (0)
const LEGEND_PULSE_PERIOD = 2.6;          // seconds per breath
const LEGEND_PULSE_OPACITY = [0.72, 1];
const LEGEND_PULSE_SCALE = [0.95, 1.05];

// legendPulse(t) → { opacity, scale } at clock time t (seconds). Bounded,
// smooth, and total: a non-finite t reads as the top of the breath.
export function legendPulse(t) {
  const k = Number.isFinite(t) ? 0.5 + 0.5 * Math.cos((2 * Math.PI * t) / LEGEND_PULSE_PERIOD) : 1;
  const lerp = (/** @type {number[]} */ [lo, hi]) => lo + (hi - lo) * k;
  return { opacity: lerp(LEGEND_PULSE_OPACITY), scale: lerp(LEGEND_PULSE_SCALE) };
}

// The glow's RGBA, as a function of the distance from the centre (0..1 of the
// radius): deep gold, near-opaque to 0.55, smoothstepped to clear at the rim,
// brightening a little toward the middle.
function legendGlowTexture() {
  const n = LEGEND_GLOW_TEX;
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const d = Math.hypot((x + 0.5) / n - 0.5, (y + 0.5) / n - 0.5) * 2;
      const f = THREE.MathUtils.clamp((d - 0.55) / 0.45, 0, 1);
      const alpha = d >= 1 ? 0 : 0.95 * (1 - f * f * (3 - 2 * f));
      const warm = THREE.MathUtils.clamp(1 - d, 0, 1);
      const i = (y * n + x) * 4;
      data[i] = 255;
      data[i + 1] = Math.round(176 + 50 * warm);   // 176 at the rim → 226 at the centre
      data[i + 2] = Math.round(24 + 70 * warm);    // 24 → 94
      data[i + 3] = Math.round(255 * alpha);
    }
  }
  const tex = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.name = 'legend-glow';   // never 'surface:' — endWalk's traversal frees it with the material
  tex.needsUpdate = true;
  return tex;
}

function legendGlow() {
  const geo = new THREE.CircleGeometry(LEGEND_GLOW_RADIUS, 24);
  const mat = new THREE.MeshBasicMaterial({
    map: legendGlowTexture(),
    transparent: true,
    opacity: LEGEND_PULSE_OPACITY[1],
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });
  const glow = new THREE.Mesh(geo, mat);
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = 0.04;
  glow.renderOrder = LEGEND_GLOW_RENDER_ORDER;
  glow.castShadow = false;
  glow.receiveShadow = false;
  glow.userData.contactDecal = true;
  glow.userData.legendGlow = true;
  return glow;
}

// The glow for any stray by name, or null: not legendary, nothing added.
function dressLegend(group, name) {
  if (!isLegendaryName(name)) return null;
  const glow = legendGlow();
  group.add(glow);
  return glow;
}

function shuffled(arr, rng) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// spreadOffShore(area, rx, rz, p) -> { x, z } (Polish 3)
//
// A rolled spot in the water (or a keep-out) is pushed to the nearest dry
// ground, which is its shore: every stray rolled into the Pines' bay stood on
// one line along the bay's west or north shore. Instead the spot is pushed on
// inland as far as it was out in the water (up to SPREAD_MAX), mirrored over
// the shore, so the strays stand back from it at their own distances. Pure
// arithmetic on the values already rolled: no draw, so co-walkers agree.
const SPREAD_MIN = 0.5; // m pushed before a spot counts as moved off the water
const SPREAD_MAX = 12; // m, the furthest a stray is mirrored inland
function spreadOffShore(area, rx, rz, p) {
  const dx = p.x - rx;
  const dz = p.z - rz;
  const d = Math.hypot(dx, dz);
  if (d < SPREAD_MIN) return p;
  const k = Math.min(d, SPREAD_MAX) / d;
  const b = area.core ?? area.bounds;
  return dryGroundPoint(area,
    THREE.MathUtils.clamp(p.x + dx * k, b.minX + 1, b.maxX - 1),
    THREE.MathUtils.clamp(p.z + dz * k, b.minZ + 1, b.maxZ - 1));
}

// A collar is too small to be worth a shadow draw (assignShadowCastersFor honours noCast).
function noCastCollar(group) {
  group.getObjectByName('collar')?.traverse((o) => { if (o.isMesh) o.userData.noCast = true; });
}

// A colony cat's saved spot, moved out of any of `discs` ({ x, z, r }: the
// camp's den and rock, from walk.js) to CAT_RADIUS clear of its edge, along
// the line from the disc's centre. A spot saved before the camps existed can
// fall inside one. Display only: the save keeps the spot it has. Draws nothing.
function outOfDiscs(x, z, discs) {
  for (const d of Array.isArray(discs) ? discs : []) {
    if (!d || !Number.isFinite(d.x) || !Number.isFinite(d.z) || !Number.isFinite(d.r)) continue;
    const need = d.r + CAT_RADIUS;
    const dx = x - d.x, dz = z - d.z;
    const len = Math.hypot(dx, dz);
    if (len >= need) continue;
    const ux = len > 1e-9 ? dx / len : 1;
    const uz = len > 1e-9 ? dz / len : 0;
    x = d.x + ux * need;
    z = d.z + uz * need;
  }
  return { x, z };
}

// A home (Gorge part 3, C8) as the caller gave it, checked: a finite spot, a
// roam of 0 or more, and its own rectangles to stand on (or null: the area's).
function homeOf(h) {
  if (!h || typeof h !== 'object' || !Number.isFinite(h.x) || !Number.isFinite(h.z)) return null;
  const onlyOn = Array.isArray(h.onlyOn) && h.onlyOn.length > 0 ? h.onlyOn : null;
  // Snowville's homes also name their cat (`name`, a stray's name) and give its coat (`coat`, a clancast-style row), and carry an `id` the area's life reads.
  return { x: h.x, z: h.z, roam: Number.isFinite(h.roam) ? Math.max(0, h.roam) : 0, onlyOn, name: isStrayName(h.name) ? h.name : null, coat: h.coat && typeof h.coat === 'object' ? h.coat : null, id: typeof h.id === 'string' ? h.id : null };
}

// The area as a homed stray sees it: the same, except that the ONLY places it
// may stand are its home's own rectangles (ruling C-F2). The Snug Cave is not
// in the Gorge's STAND_ON (ruling F35), so no other stray can go in, and the
// cave cat, kept to the cave, is never clamped out of it or into rock. Built
// once at spawn, so keepout.js's per-record cache holds.
// Is (x, z) on one of the home's own rectangles? (A home with none: no.)
function onHomeRects(home, x, z) {
  return !!home.onlyOn && home.onlyOn.some((r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ);
}

function homeArea(area, home) {
  if (!home.onlyOn) return area;
  return { ...area, keepOut: { rects: [], capsules: [], margin: 0, ...area.keepOut, onlyOn: home.onlyOn } };
}

// Pulls v (a Vector3, in place) to within `roam` of `home` in the ground
// plane. Nothing for a stray without a home.
const _away = new THREE.Vector3(), _wander = new THREE.Vector3(); // scratch: the recoil / call-in bearings; a wander step
function leash(v, home, roam) {
  if (roam === null) return v;
  const dx = v.x - home.x, dz = v.z - home.z;
  const d = Math.hypot(dx, dz);
  if (d > roam) {
    v.x = home.x + (dx / d) * roam;
    v.z = home.z + (dz / d) * roam;
  }
  return v;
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
// `reducedMotion` holds a legendary glow still, at the top of its breath.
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
  /** @type {Stray[]} */
  const strays = [];
  // An area record with `strays: false` (the Rooftops) has no cats at all: no
  // loners, no colony cats, no visitor. walk.js also asks for none; this is
  // the guard that holds whatever it asks.
  if (area.strays === false) { count = 0; colonyCats = []; extras = []; }
  // v21 3b: the legendary glows under this walk's cats (none, usually), and
  // the clock their pulse reads. Kept here, never on a stray.
  const glows = [];
  let glowClock = 0;
  const b = area.bounds;
  // Bigger areas: where strays are rolled, where a colony cat's stored spot is
  // held and where a wander ends all stay on the frozen core (the same on a
  // device without the strip); a stray that follows or is called may go as
  // far as the cat can.
  const core = area.core ?? b;
  const names = shuffled(CAT_NAMES, rng);
  const crossNames = new Set(Array.isArray(grudges) ? grudges : []);
  const wanderBase = (roomSeed ?? (Math.random() * 2 ** 31)) >>> 0;

  // The cast: colony cats first, then everyone else in shuffle order. Built
  // from data the caller already sanitized (colony.js), but filtered again
  // here because this module owns stray identity: only a CAT_NAMES or
  // KIT_NAMES name can be a stray (the strays-only guard relies on it), each name once, a spot
  // must be finite, and there are never more colony cats than `count`.
  const colony = [];
  const colonyNames = new Set();
  for (const c of Array.isArray(colonyCats) ? colonyCats : []) {
    if (colony.length >= count) break;
    if (!c || !isStrayName(c.name) || colonyNames.has(c.name)) continue;
    if (!Number.isFinite(c.x) || !Number.isFinite(c.z)) continue;
    colonyNames.add(c.name);
    // A spot saved before the camps existed can fall inside the den or the
    // leader's rock (colonyAvoid): moved out here, for this walk only.
    colony.push({ ...c, ...outOfDiscs(c.x, c.z, colonyAvoid) });
  }
  const excluded = new Set(Array.isArray(excludeNames) ? excludeNames : []);
  const homeList = /** @type {NonNullable<ReturnType<typeof homeOf>>[]} */ ((Array.isArray(homes) ? homes : []).map(homeOf).filter(Boolean));
  // A home's own named cat (Snowville): used unless that cat is already on the walk as a colony cat or is excluded; kept out of the ordinary shuffle either way, so a name is never twice.
  for (const h of homeList) if (h.name && (colonyNames.has(h.name) || excluded.has(h.name))) h.name = null;
  const homeNames = new Set(homeList.map((h) => h.name).filter(Boolean));
  const cast = [...colony, ...names.filter((n) => !colonyNames.has(n) && !excluded.has(n) && !homeNames.has(n))];
  // Who lives where (ruling C-F10). A colony cat saved on a home's own
  // rectangles (she fed the cave cat there) keeps that home; then each
  // ordinary stray, in cast order, takes the next home still free. Draws
  // nothing.
  const homeFor = new Array(count).fill(null);
  const taken = new Set();
  for (let i = 0; i < colony.length; i++) {
    const h = homeList.find((home) => !taken.has(home) && onHomeRects(home, colony[i].x, colony[i].z));
    if (h) { homeFor[i] = h; taken.add(h); }
  }
  const free = homeList.filter((h) => !taken.has(h));
  for (let i = colony.length; i < count && free.length > 0; i++) homeFor[i] = free.shift();

  for (let i = 0; i < count; i++) {
    const fixed = i < colony.length ? colony[i] : null;
    const homed = homeFor[i];
    const stand = homed ? homeArea(area, homed) : area;
    const name = fixed ? fixed.name : homed?.name ?? cast[i % cast.length];
    // breed is derived from the name, not rolled, so a given cat (e.g. "Pickles")
    // is always the same breed across walks
    const breed = strayBreed(name);
    const coatRow = !fixed && homed?.coat ? homed.coat : null; // a home's own coat (white, grey, ginger, tortoiseshell): a whole style row, its eyes borrowed from a preset breed
    const collarId = fixed ? null : collarFor(name);
    const wear = fixed?.wear && typeof fixed.wear.slot === 'string' && typeof fixed.wear.id === 'string'
      ? { [fixed.wear.slot]: fixed.wear.id }
      : typeof collarId === 'string' ? { collar: collarId } : undefined;
    const group = buildCat(coatRow ? coatRow.eyes ?? breed : breed, /** @type {any} */ (wear), coatRow ? { simple: true, style: coatRow } : { simple: true });
    group.userData.blinkSeed = (i * 0.618034) % 1; // cat-beauty A1: a crowd does not blink in step
    noCastCollar(group);
    group.scale.multiplyScalar(0.85); // strays read as slightly smaller than your cat
    // Position, facing and the personality roll below are drawn from `rng` in
    // this fixed order — x, then z, then facing, then personality — for every
    // stray before moving to the next one. On a room walk `rng` is the
    // strays' own stream, strayStream(roomSeed), shared by every co-walker
    // and order-sensitive: these four draws used to be bare Math.random()
    // calls, so two co-walkers on the same roomSeed agreed on which cats
    // existed (the name shuffle and personality roll were already seeded)
    // but each saw them standing and facing
    // differently. Same failure family as CF-7 (walk.js:507) and the firefly
    // desync (walk.js:429) — a placed/derived value quietly left off the
    // shared stream.
    //
    // A colony cat takes all four of these draws too and discards the two
    // position values (see the header: the draw count must not depend on the
    // colony).
    const rolledX = THREE.MathUtils.lerp(core.minX * 0.7, core.maxX * 0.7, rng());
    const rolledZ = THREE.MathUtils.lerp(core.minZ * 0.7, core.maxZ * 0.7, rng());
    // Both the rolled spot and a colony cat's stored one go through the
    // area's keep-out (keepout.js), which draws nothing, so the stream's
    // count is the same either way.
    // A rolled spot pushed off the water is spread back from the shore
    // (spreadOffShore); a colony cat stands where it was fed, a homed one
    // (a colony cat that keeps its cave too) at home, on its own rectangles.
    const spot = homed ?? fixed;
    const { x, z } = spot
      ? dryGroundPoint(stand,
        THREE.MathUtils.clamp(spot.x, core.minX + 0.5, core.maxX - 0.5),
        THREE.MathUtils.clamp(spot.z, core.minZ + 0.5, core.maxZ - 0.5))
      : spreadOffShore(area, rolledX, rolledZ, dryGroundPoint(area, rolledX, rolledZ));
    group.position.set(x, ground.y(x, z), z);
    group.rotation.y = rng() * Math.PI * 2;

    const roll = (rng() + i * GOLDEN) % 1;
    const rolled = roll < 0.25 ? 'shy' : roll < 0.55 ? 'playful' : 'bold';
    const personality = fixed
      ? (isShy(name) ? 'shy' : rolled === 'shy' ? 'bold' : rolled)
      : homed && rolled === 'shy' ? 'bold' : rolled;

    const cross = crossNames.has(name);
    const tag = makeNameTag(name, { cross, legend: isLegendaryName(name) });
    if (tag) group.add(tag);
    const glow = dressLegend(group, name);
    if (glow) glows.push(glow);

    scene.add(group);
    // Keep in step with the extras loop below: it builds the same entry for a
    // legendary extra or the wanderer, field for field.
    strays.push({
      id: `stray-${i}`,
      homeId: homed?.id ?? null,
      breed,
      name,
      personality,
      group,
      tag,
      // v20 Ruffled Fur: does this cat bear a grudge? The render/interaction
      // truth for the whole walk, kept in sync with the save at exactly three
      // points — here (walk start, from state.grudges), turnHostile (the
      // rupture) and forgive (the reconciliation). Read per frame by update()
      // and by the prompt scan, so neither has to touch the save 22 times a
      // frame to ask a question that changes twice a walk at most.
      cross,
      // v21 Stream 2: one of the colony's cats, standing at its fixed spot.
      // Read by nothing that changes the world — only by what the prompt and
      // the name tag say about it.
      colony: !!fixed,
      // Kittypets: the day's wandering kittypet, never an ordinary cast cat
      // (only the extras loop below sets it). Read by the rupture gate.
      wanderer: false,
      // This cat's own wander stream. Derived from (wanderBase, name) — never
      // drawn from `rng` — so it costs the shared walk stream nothing, and no
      // cat's draws can shift another's. update() below uses it for every
      // roll it makes; there is no bare Math.random() left in the FSM.
      wanderRng: strayWanderRng(wanderBase, name),
      home: new THREE.Vector3(x, ground.y(x, z), z),
      // Gorge part 3 (C8): how far a homed stray roams from home, and the
      // area it stands in (its home's rectangles). null / the area for
      // every other stray.
      roam: homed ? homed.roam : null,
      stand,
      target: null,
      state: 'idle', // idle | wander | greet
      pose: 'follow',
      timer: 1 + rng() * 3, // 5th draw this iteration — same shared-stream order as above
      greeted: false,
      scurry: 0,
      scurryDir: null,
      batCooldown: 0,
    });
  }

  // v21 3b — the extras, after the ordinary cast is complete and the walk
  // stream is done with. Same five draws in the same order as above, off the
  // extra's own rng; personality the colony cat's way (isShy by name, a rolled
  // 'shy' made 'bold'), with no per-index offset so the cat is the same on a
  // 14-stray device and a 22-stray one. Kittypets: the day's wanderer comes
  // through here too, at the spot walk.js found for it.
  for (const ex of Array.isArray(extras) ? extras : []) {
    // A legendary name, or (Kittypets) a kittypet flagged as the day's wanderer.
    if (!ex || typeof ex.rng !== 'function') continue;
    if (!isLegendaryName(ex.name) && !(ex.wanderer === true && isKittypetName(ex.name))) continue;
    if (strays.some((s) => s.name === ex.name)) continue;
    const name = ex.name;
    const breed = strayBreed(name);
    const exCollar = collarFor(name);
    const group = buildCat(breed, /** @type {any} */ (typeof exCollar === 'string' ? { collar: exCollar } : undefined), { simple: true });
    noCastCollar(group);
    group.scale.multiplyScalar(0.85);
    // Both position draws are taken either way, so an extra with a spot (the
    // wanderer's, from walk.js) costs its rng the same five draws; the spot
    // is clamped into bounds like a colony cat's.
    const rolledX = THREE.MathUtils.lerp(core.minX * 0.7, core.maxX * 0.7, ex.rng());
    const rolledZ = THREE.MathUtils.lerp(core.minZ * 0.7, core.maxZ * 0.7, ex.rng());
    const spot = ex.spot && Number.isFinite(ex.spot.x) && Number.isFinite(ex.spot.z) ? ex.spot : null;
    const { x, z } = dryGroundPoint(area,
      spot ? THREE.MathUtils.clamp(spot.x, core.minX + 0.5, core.maxX - 0.5) : rolledX,
      spot ? THREE.MathUtils.clamp(spot.z, core.minZ + 0.5, core.maxZ - 0.5) : rolledZ);
    group.position.set(x, ground.y(x, z), z);
    group.rotation.y = ex.rng() * Math.PI * 2;
    const roll = ex.rng();
    const rolled = roll < 0.25 ? 'shy' : roll < 0.55 ? 'playful' : 'bold';
    const personality = isShy(name) ? 'shy' : rolled === 'shy' ? 'bold' : rolled;
    const cross = crossNames.has(name);
    const tag = makeNameTag(name, { cross, legend: isLegendaryName(name) });
    if (tag) group.add(tag);
    const glow = dressLegend(group, name);   // null for a wanderer: no glow, no star
    if (glow) glows.push(glow);
    scene.add(group);
    // Keep in step with the main loop's strays.push above.
    strays.push({
      id: `stray-${strays.length}`,
      breed, name, personality, group, tag, cross,
      colony: false,
      wanderer: ex.wanderer === true,
      wanderRng: strayWanderRng(wanderBase, name),
      home: new THREE.Vector3(x, ground.y(x, z), z),
      roam: null,
      stand: area,
      target: null,
      state: 'idle',
      pose: 'follow',
      timer: 1 + ex.rng() * 3,
      greeted: false,
      scurry: 0,
      scurryDir: null,
      batCooldown: 0,
    });
  }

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
    update(dt, t, catPos, opts = {}) {
      // v21 3b: the legendary glow breathes, off its own dt-driven clock. With
      // reduced motion the clock never moves, so the glow stays at the top of
      // the breath (legendPulse(0)): bright, and still.
      if (glows.length) {
        if (!reducedMotion && Number.isFinite(dt) && dt > 0) glowClock += dt;
        const { opacity, scale } = legendPulse(glowClock);
        for (const g of glows) {
          g.material.opacity = opacity;
          g.scale.setScalar(scale);
        }
      }
      for (const s of strays) {
        // v20: the reveal distance is a property of the TAG's mood, not of
        // this loop — a cross cat's tag carries roughly three times as far
        // (CROSS_NAME_TAG_RANGE), so the player can both give it a wide berth
        // and, the point of the whole feature, go and find the cat they want
        // to make up with. Read off the tag rather than branched on `s.cross`
        // here on purpose: setNameTagMood updates revealRange as part of the
        // repaint, so the reveal widens on the rupture and narrows again on
        // the reconciliation with nothing to keep in step at this call site.
        // The ?? covers a tag built before this field existed and the
        // headless case where makeNameTag returns null.
        if (s.tag) {
          const range = s.tag.userData?.revealRange ?? NAME_TAG_RANGE;
          s.tag.visible = catPos ? s.group.position.distanceTo(catPos) < range : false;
        }
        if (s.batCooldown > 0) s.batCooldown -= dt;
        const px = s.group.position.x;
        const pz = s.group.position.z;

        // A cat that is showing the way (setLead below): its leader moves it.
        // None of the wander FSM runs and nothing is drawn from its stream;
        // it is still kept on ground a stray may stand on. Its name shows
        // from further off, so the child can see who is waiting.
        if (s.lead) {
          if (s.tag && catPos) s.tag.visible = s.group.position.distanceTo(catPos) < LEAD_TAG_RANGE;
          const r = s.lead(s, dt, catPos, holdSpot);
          keepOut(s, s.group.position, true);
          onGround(s.group.position, px, pz);
          animateCat(s.group, r?.pose ?? 'follow', t, r?.speed ?? 0);
          continue;
        }

        // shy strays scurry away from a fast, non-stalking approach — this overrides wander entirely
        if (s.personality === 'shy' && !calm && s.state !== 'greet' && s.state !== 'cross') {
          if (s.scurry <= 0 && catPos &&
              s.group.position.distanceTo(catPos) < 4 &&
              (opts.catSpeed ?? 0) > 2.5 && !opts.stalking) {
            s.scurry = 2.5;
            bus.emit('tip', { id: 'creep', name: s.name }); // a hint, this device only; no dice
            s.scurryDir = (s.scurryDir ?? new THREE.Vector3()).copy(s.group.position).sub(catPos).setY(0);
            // Degenerate case only: the cat is standing exactly on you, so
            // there is no bearing to flee along and one has to be picked.
            // Drawn from the cat's own stream like every other roll below.
            if (s.scurryDir.lengthSq() < 0.0001) s.scurryDir.set(s.wanderRng() - 0.5, 0, s.wanderRng() - 0.5);
            s.scurryDir.normalize();
          }
          if (s.scurry > 0) {
            s.scurry -= dt;
            s.group.position.addScaledVector(/** @type {THREE.Vector3} */ (s.scurryDir), SCURRY_SPEED * dt);
            s.group.position.x = THREE.MathUtils.clamp(s.group.position.x, b.minX + 0.5, b.maxX - 0.5);
            s.group.position.z = THREE.MathUtils.clamp(s.group.position.z, b.minZ + 0.5, b.maxZ - 0.5);
            keepOut(s, s.group.position, true);
            onGround(s.group.position, px, pz);
            s.group.rotation.y = Math.atan2(/** @type {THREE.Vector3} */ (s.scurryDir).x, /** @type {THREE.Vector3} */ (s.scurryDir).z) + Math.PI;
            animateCat(s.group, 'follow', t, SCURRY_SPEED);
            s.timer -= dt;
            continue;
          }
        }

        // playful strays run to bat an active toy within range: one somebody
        // is already playing with (toy.js `claimed`), never a ball still lying
        // where it was found (that one waits for the child) or one in a mouth
        if (s.personality === 'playful' && opts.toy?.active && opts.toy.claimed !== false && !opts.toy.held) {
          const dToy = s.group.position.distanceTo(opts.toy.mesh.position);
          if (dToy < 8) {
            s.state = 'wander';
            s.target = keepOut(s, leash(opts.toy.mesh.position.clone(), s.home, s.roam));
            s.timer = Math.max(s.timer, 1.5);
            if (dToy < 0.5 && s.batCooldown <= 0) {
              opts.toy.bat(s.group.position);
              s.batCooldown = 0.8;
            }
          }
        }

        s.timer -= dt;

        if (s.state === 'greet') {
          animateCat(s.group, 'requestPet', t, 0); // sitting up, head raised toward you
          if (s.timer <= 0) {
            s.state = 'idle';
            s.pose = 'follow';
            s.timer = 2 + s.wanderRng() * 3;
          }
          continue;
        }

        // v20 Ruffled Fur — the recoil hold, the same shape as the greet hold
        // just above. When it expires the cat drops into the ordinary wander
        // FSM (its timer is already <= 0, so the idle branch below picks it up
        // on the very next frame and draws its own wander target from the same
        // pre-existing rolls); it stays CROSS the whole time, which is what
        // the resting-pose override further down reads.
        if (s.state === 'cross') {
          animateCat(s.group, 'cross', t, 0);
          if (s.timer <= 0) s.state = 'idle';
          continue;
        }

        if (s.timer <= 0) {
          if (s.state === 'idle') {
            s.state = 'wander';
            const a = s.wanderRng() * Math.PI * 2;
            // A homed stray (C8) draws the same two values and stays within
            // its roam of home.
            const r = s.roam === null ? 4 + s.wanderRng() * 8 : s.wanderRng() * s.roam;
            s.target = s.home.clone();
            s.target.x += Math.sin(a) * r; s.target.z += Math.cos(a) * r;
            s.stuck = 0;
            s.target.x = THREE.MathUtils.clamp(s.target.x, core.minX + 2, core.maxX - 2);
            s.target.z = THREE.MathUtils.clamp(s.target.z, core.minZ + 2, core.maxZ - 2);
            keepOut(s, s.target);
            s.timer = 12; // give up on unreachable targets eventually
          } else {
            s.state = 'idle';
            s.pose = s.wanderRng() < 0.4 ? 'sniff' : 'follow';
            s.timer = 2 + s.wanderRng() * 4;
          }
        }

        let speed = 0;
        if (s.state === 'wander' && s.target) {
          const dir = _wander.copy(s.target).sub(s.group.position).setY(0);
          if (dir.length() < 0.4) {
            s.state = 'idle';
            s.pose = s.wanderRng() < 0.4 ? 'sniff' : 'follow';
            s.timer = 2 + s.wanderRng() * 4;
          } else {
            const before = dir.length();
            dir.normalize().multiplyScalar(WANDER_SPEED);
            s.group.position.addScaledVector(dir, dt);
            s.group.rotation.y = Math.atan2(dir.x, dir.z) + Math.PI;
            speed = WANDER_SPEED;
            keepOut(s, s.group.position, true);
            onGround(s.group.position, px, pz); // a rim holds it like an edge (no-op on flat ground)
            const gained = before - Math.hypot(s.target.x - s.group.position.x, s.target.z - s.group.position.z);
            s.stuck = gained < STUCK_PROGRESS * WANDER_SPEED * dt ? (s.stuck ?? 0) + dt : 0;
            // Held at an edge: end the wander on the next frame's timer check,
            // which goes idle with the same two draws an arrival makes.
            if (s.stuck >= STUCK_GIVE_UP) { s.timer = 0; s.stuck = 0; }
          }
        } else {
          s.stuck = 0;
        }
        // The end of this stray's move for the frame: a straight line to a
        // target outside the keep-out can still cut across it, so the cat is
        // put back out wherever it ends up.
        keepOut(s, s.group.position, true);
        onGround(s.group.position, px, pz);
        // v20: a cross cat's RESTING pose is 'cross' — flattened ears, tail
        // up — whatever sniff/follow the wander FSM last picked for it, so it
        // reads as cross from further away than its tag is legible (spec
        // §4a.3). Walking is left alone: a cat crossing the map still walks.
        // Note strays are built { simple: true }, which skips whiskers, so
        // ears and tail are the whole vocabulary available here.
        const restPose = s.cross ? 'cross' : s.pose;
        animateCat(s.group, s.state === 'idle' ? restPose : 'follow', t, speed);
      }
      // Gorge part 1 (R7): each stray leans to the slope under it, once its
      // spot and heading are final. Flat ground: not even the loop.
      if (!ground.flat) for (const s of strays) leanOnGround(s.group, ground);
    },
  };
}

import * as THREE from 'three';
import { buildCat } from './cat/model.js';
import { makeNameTag } from './nametag.js';
import { mulberry32, seedFromCode } from './rng.js';
import { CAT_NAMES, strayBreed, isStrayName, isKittypetName } from './straynames.js';
import { isShy } from './colony.js';
import { isLegendaryName } from './legendary.js';
import { dryGroundPoint } from './keepout.js';
import { groundOf } from './ground.js';
import { CAT_RADIUS } from './player.js';
import { dressLegend } from './straylegend.js';

// Who stands where when a walk's strays are built (split out of straycats.js's
// createStrayCats; behaviour unchanged, draws from `rng` in the same order).

/** @typedef {import('./types/net.js').Stray} Stray */
/** @typedef {import('./types/net.js').StrayOptions} StrayOptions */
/** @typedef {Parameters<typeof groundOf>[0]} Area */
/** @typedef {import('./types/net.js').StrayColonyCat} StrayColonyCat */
/** @typedef {import('three').Mesh<import('three').CircleGeometry, import('three').MeshBasicMaterial>} Glow */
/** @typedef {Parameters<typeof buildCat>[1]} CatWear */
/** @typedef {{ minX: number, maxX: number, minZ: number, maxZ: number }} Bounds */
/** @typedef {{ x: number, z: number, r: number }} Disc */

const GOLDEN = 0.6180339887498949; // spreads personality rolls evenly across strays even with a seeded/constant rng
// Keeps a cat's wander seed distinct from its other per-cat seeds (see straycats.js).
const WANDER_SALT = 0xa11ec475; // "alleycats"

// strayWanderRng(base, name) → a fresh mulberry32 for one cat's wander draws.
// `base` is the walk-wide seed (roomSeed, or a random fallback — see
// createStrayCats); String() coercion because seedFromCode calls .toUpperCase()
// and a nameless cat must wander, not throw.
/** @param {number} base @param {unknown} name */
export function strayWanderRng(base, name) {
  return mulberry32(((base + seedFromCode(String(name ?? ''))) ^ WANDER_SALT) >>> 0);
}

/** @template T @param {T[]} arr @param {() => number} rng @returns {T[]} */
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
/** @param {Area} area @param {number} rx @param {number} rz @param {{ x: number, z: number }} p */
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
/** @param {import('three').Object3D} group */
function noCastCollar(group) {
  group.getObjectByName('collar')?.traverse((/** @type {import('three').Object3D} */ o) => { if (/** @type {import('three').Mesh} */ (o).isMesh) o.userData.noCast = true; });
}

// A colony cat's saved spot, moved out of any of `discs` ({ x, z, r }: the
// camp's den and rock, from walk.js) to CAT_RADIUS clear of its edge, along
// the line from the disc's centre. A spot saved before the camps existed can
// fall inside one. Display only: the save keeps the spot it has. Draws nothing.
/** @param {number} x @param {number} z @param {Disc[] | undefined} discs */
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
/** @param {import('./types/net.js').StrayHome | null | undefined} h */
function homeOf(h) {
  if (!h || typeof h !== 'object' || !Number.isFinite(h.x) || !Number.isFinite(h.z)) return null;
  const onlyOn = Array.isArray(h.onlyOn) && h.onlyOn.length > 0 ? h.onlyOn : null;
  // Snowville's homes also name their cat (`name`, a stray's name) and give its coat (`coat`, a clancast-style row), and carry an `id` the area's life reads.
  return { x: h.x, z: h.z, roam: Number.isFinite(h.roam) ? Math.max(0, h.roam ?? 0) : 0, onlyOn, name: isStrayName(h.name) ? h.name : null, coat: h.coat && typeof h.coat === 'object' ? h.coat : null, id: typeof h.id === 'string' ? h.id : null };
}

// The area as a homed stray sees it: the same, except that the ONLY places it
// may stand are its home's own rectangles (ruling C-F2). The Snug Cave is not
// in the Gorge's STAND_ON (ruling F35), so no other stray can go in, and the
// cave cat, kept to the cave, is never clamped out of it or into rock. Built
// once at spawn, so keepout.js's per-record cache holds.
// Is (x, z) on one of the home's own rectangles? (A home with none: no.)
/** @param {{ onlyOn?: Bounds[] | null }} home @param {number} x @param {number} z */
function onHomeRects(home, x, z) {
  return !!home.onlyOn && home.onlyOn.some((/** @type {Bounds} */ r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ);
}

/** @param {Area} area @param {{ onlyOn?: Bounds[] | null }} home */
function homeArea(area, home) {
  if (!home.onlyOn) return area;
  return { ...area, keepOut: { rects: [], capsules: [], margin: 0, ...area.keepOut, onlyOn: home.onlyOn } };
}

// Pulls v (a Vector3, in place) to within `roam` of `home` in the ground
// plane. Nothing for a stray without a home.
const _away = new THREE.Vector3(), _wander = new THREE.Vector3(); // scratch: the recoil / call-in bearings; a wander step
/** @template {{ x: number, z: number }} V @param {V} v @param {{ x: number, z: number }} home @param {number | null} roam @returns {V} */
export function leash(v, home, roam) {
  if (roam === null) return v;
  const dx = v.x - home.x, dz = v.z - home.z;
  const d = Math.hypot(dx, dz);
  if (d > roam) {
    v.x = home.x + (dx / d) * roam;
    v.z = home.z + (dz / d) * roam;
  }
  return v;
}

/**
 * Builds every stray of a walk: the ordinary cast, then the extras.
 * @param {import('three').Scene | import('three').Object3D} scene
 * @param {Area} area
 * @param {number} count
 * @param {() => number} rng
 * @param {Required<Omit<StrayOptions, 'ground' | 'roomSeed' | 'reducedMotion'>> & { roomSeed?: number, ground: ReturnType<typeof groundOf> }} o
 * @returns {{ strays: Stray[], glows: Glow[], core: Bounds }}
 */
export function buildStrays(scene, area, count, rng, o) {
  let { grudges, roomSeed, colonyCats, excludeNames, extras, collarFor, colonyAvoid, ground, homes } = o;
  /** @type {Stray[]} */
  const strays = [];
  // An area record with `strays: false` (the Rooftops) has no cats at all: no
  // loners, no colony cats, no visitor. walk.js also asks for none; this is
  // the guard that holds whatever it asks.
  if (area.strays === false) { count = 0; colonyCats = []; extras = []; }
  // v21 3b: the legendary glows under this walk's cats (none, usually), and
  // the clock their pulse reads. Kept here, never on a stray.
  const glows = [];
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
  /** @type {StrayColonyCat[]} */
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
    const group = buildCat(coatRow ? coatRow.eyes ?? breed : breed, /** @type {CatWear} */ (wear), coatRow ? { simple: true, style: coatRow } : { simple: true });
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
    const group = buildCat(breed, /** @type {CatWear} */ (typeof exCollar === 'string' ? { collar: exCollar } : undefined), { simple: true });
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
  return { strays, glows, core };
}

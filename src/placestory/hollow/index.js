// BURDOCK'S LONG SLEEP, the first half (a lazy chunk on the place story host, docs/story-host.md; the design is section 3 of docs/research/2026-12-08-great-outdoors-stories-jobs.md). Harvest Hollow's Burdock, a round, slow, busy
// hedgehog, must be ready before the first frost. She never talks: she hums and points (her bubble: apple, acorn, leaf). This slice has stages 1 and 2 (the rest, the leaf bed, the frost and the long sleep, are later).
//   1 The Apples   Burdock stands under an apple tree with an empty cart, looks up, looks at the cat. A hop beside the trunk shakes three apples down (the NEW shake-a-tree verb: rules.js shakeApples); she carries
//                  them to the cart; a first red leaf drifts down and the cart gets a bell.
//   2 The Pantry   a trail of acorns (no arrows) leads under the great oak; she carries four acorns, one at a time, to the shelf at Burdock's door; the squirrel watches, then leaves a nut on the shelf.
// WALK-SCOPED: nothing is saved (no record is written, no step, no keepsake), so the story plays again on every walk; no danger, no chase, no loss, and a missed day costs nothing. On for everyone, ?hollow=0 turns it off (hollowflag.js; hook.js storyRow).
// It cannot stall: 90 seconds without a step forward and the story takes the next step (a gust, Burdock's own paws). Burdock and the squirrel are the life's (src/world/hollowlife.js); the story only moves them (life.story).
import { storyAnswers } from '../../answers/index.js';
import { phrase } from '../../clanphrases.js';
import './words.js';
import { BEAT, APPLES, ACORNS, FALL_S, LEAF_S, BELL_S, WALK_MPS, NUDGE_S, HOP_MIN_S, SHAKE_R, hopStep, shakeApples, applePose, beatAfter, ramp, squirrelWay } from './rules.js';
import { APPLE_TREE, APPLE_CROWN, APPLE_SPOTS, CART, CART_REACH, BURDOCK_AT_TREE, ACORN_SPOTS, SHELF, SHELF_REACH, BURDOCK_AT_SHELF, BURDOCK_ROUTE, SQUIRREL_FROM, SQUIRREL_TO } from './spots.js';
import { apple, acorn, leaf, cart as makeCart, shelf as makeShelf, acornTrail } from './props.js';
import { hollowCue } from './cue.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ x: number, z: number, lookX: number, lookZ: number, heading?: number }} Stand */
/** @typedef {{ story?: { stand(at: Stand | undefined): void, icon(name: 'apple' | 'acorn' | 'leaf' | null): void, squirrel(at: { x: number, y: number, z: number, yaw: number } | null): void } }} Life */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { chime?: () => void, findChime?: () => void, trill?: (v?: number) => void } }} */ (/** @type {unknown} */ (host.walk));
  const session = /** @type {{ pounceTime?: number, areaLife?: Life }} */ (/** @type {unknown} */ (host.session));
  const say = storyAnswers(host, walk);
  const reduced = !!host.reducedMotion;
  const gy = (/** @type {Pt} */ p) => host.ground.y(p.x, p.z);
  const life = () => (session.areaLife?.story ? session.areaLife : null);

  // ---- the things she finds in the world: the cart and the pantry shelf are Burdock's own, there from the start; each is solid (a small circle) -------------------------------------------------
  const cart = makeCart();
  cart.group.position.set(CART.x, gy(CART), CART.z);
  cart.group.rotation.y = CART.yaw;
  host.add(cart.group);
  host.addCollider({ x: CART.x, z: CART.z, r: CART.r });
  const shelf = makeShelf();
  shelf.group.position.set(SHELF.x, gy(SHELF), SHELF.z);
  shelf.group.rotation.y = SHELF.yaw;
  host.add(shelf.group);
  host.addCollider({ x: SHELF.x, z: SHELF.z, r: SHELF.r });
  /** @type {import('three').Object3D | null} */ let trail = null;

  // ---- the story's state (in memory only) ------------------------------------------------------------------------------------------------------------------------------------------------------
  let beat = /** @type {number} */ (BEAT.SHAKE);
  let hop = { air: 0 }, fallen = false, carted = 0, shelved = 0, idle = 0, clock = 0;
  /** @type {{ id: string, i: number, t: number, mesh: import('three').Object3D }[]} */ let falling = [];
  const lying = /** @type {Map<string, Pt>} */ (new Map()); // apples and acorns lying in the world, by item id
  let leafT = -1, leafMesh = /** @type {import('three').Object3D | null} */ (null), bellT = -1, squirrelT = -1, nutShown = false, nutted = false, bellHung = false;
  /** @type {Stand} */ let stand = { ...BURDOCK_AT_TREE };
  let routeAt = 0, routeFrom = /** @type {Pt} */ ({ x: BURDOCK_AT_TREE.x, z: BURDOCK_AT_TREE.z }), walking = false;
  /** @type {'apple' | 'acorn' | 'leaf'} */ let icon = 'apple';

  const progress = () => { idle = 0; };

  // ---- stage 1: shake the tree, carry the apples to the cart -------------------------------------------------------------------------------------------------------------------------------
  function dropApples(/** @type {boolean} */ gust) {
    fallen = true;
    progress();
    APPLE_SPOTS.forEach((spot, i) => {
      const mesh = apple();
      mesh.position.set(APPLE_TREE.x + (spot.x - APPLE_TREE.x) * 0.5, APPLE_CROWN, APPLE_TREE.z + (spot.z - APPLE_TREE.z) * 0.5);
      host.add(mesh);
      falling.push({ id: `apple${i}`, i, t: reduced ? FALL_S + 0.4 : -0.15 * i, mesh });
    });
    walk.audio?.trill?.(0.6);
    host.say(gust ? phrase('hollow.story.gust') : phrase('hollow.story.shake'));
  }
  function landApples(/** @type {number} */ dt) {
    for (const f of falling) {
      f.t += dt;
      const to = APPLE_SPOTS[f.i], from = { x: APPLE_TREE.x + (to.x - APPLE_TREE.x) * 0.5, z: APPLE_TREE.z + (to.z - APPLE_TREE.z) * 0.5 };
      const k = ramp(f.t, FALL_S, reduced); // sideways as it falls: out from the trunk to where it comes to rest
      f.mesh.position.set(from.x + (to.x - from.x) * k, gy(to) + applePose(f.t, APPLE_CROWN, 0), from.z + (to.z - from.z) * k);
    }
    const down = falling.filter((f) => f.t >= FALL_S + 0.35);
    for (const f of down) {
      f.mesh.removeFromParent();
      const to = APPLE_SPOTS[f.i];
      if (host.addItem({ id: f.id, kind: 'ribbon', label: 'an apple', mesh: apple(), x: to.x, z: to.z })) lying.set(f.id, to);
    }
    if (down.length) falling = falling.filter((f) => !down.includes(f));
  }
  function shake(/** @type {{ x: number, z: number, air: number }} */ at) {
    if (beat !== BEAT.SHAKE || !shakeApples(APPLE_TREE, at, fallen)) return false;
    dropApples(false);
    return true;
  }
  function toCart(/** @type {string} */ id) {
    host.removeItem(id);
    lying.delete(id);
    cart.put(carted++);
    progress();
    if (carted === APPLES) host.say(phrase('hollow.story.cart'));
  }
  const answerCart = () => { say('give', { x: CART.x, y: gy(CART) + 0.9, z: CART.z }); };

  // ---- stage 2: the acorns to the shelf ----------------------------------------------------------------------------------------------------------------------------------------------------------
  function layAcorns() {
    trail = host.add(acornTrail());
    trail.position.y = gy(ACORN_SPOTS[0]);
    ACORN_SPOTS.forEach((p, i) => { if (host.addItem({ id: `acorn${i}`, kind: 'ribbon', label: 'an acorn', mesh: acorn(), x: p.x, z: p.z })) lying.set(`acorn${i}`, p); });
  }
  function toShelf(/** @type {string} */ id) {
    host.removeItem(id);
    lying.delete(id);
    shelf.put(shelved++);
    progress();
  }

  /** Ninety seconds with nothing done: the story takes the next step itself (a gust; Burdock's own paws), so no walk can stall. */
  function nudge() {
    idle = 0;
    const held = host.holding();
    if (beat === BEAT.SHAKE) dropApples(true);
    else if (beat === BEAT.CART && !falling.length) { const id = held?.startsWith('apple') ? held : [...lying.keys()].find((k) => k.startsWith('apple')); if (id) { toCart(id); answerCart(); } }
    else if (beat === BEAT.PANTRY) { const id = held?.startsWith('acorn') ? held : [...lying.keys()].find((k) => k.startsWith('acorn')); if (id) { toShelf(id); say('give', { x: SHELF.x, y: gy(SHELF) + 1, z: SHELF.z }, { line: phrase('hollow.story.acorn') }); } }
  }

  // ---- Burdock: where she stands, her picture, and (stage 2) her slow walk to the pantry -------------------------------------------------------------------------------------------------------
  function walkOn(/** @type {number} */ dt) {
    if (!walking) return;
    if (reduced) { stand = { ...BURDOCK_AT_SHELF }; walking = false; return; }
    let left = WALK_MPS * dt;
    while (left > 0 && routeAt < BURDOCK_ROUTE.length) {
      const to = BURDOCK_ROUTE[routeAt], d = dist(routeFrom, to);
      if (d <= left) { routeFrom = { x: to.x, z: to.z }; left -= d; routeAt++; continue; }
      const f = left / d;
      stand = { x: routeFrom.x + (to.x - routeFrom.x) * f, z: routeFrom.z + (to.z - routeFrom.z) * f, lookX: to.x, lookZ: to.z, heading: Math.atan2(to.x - routeFrom.x, to.z - routeFrom.z) };
      routeFrom = { x: stand.x, z: stand.z };
      left = 0;
    }
    if (routeAt >= BURDOCK_ROUTE.length) { stand = { ...BURDOCK_AT_SHELF }; walking = false; }
  }

  // ---- the beats -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function enter(/** @type {number} */ next) {
    beat = next;
    idle = 0;
    if (next === BEAT.BELL) { leafT = 0; icon = 'leaf'; leafMesh = host.add(leaf()); }
    else if (next === BEAT.PANTRY) {
      layAcorns();
      icon = 'acorn'; walking = true; routeAt = 0; routeFrom = { x: stand.x, z: stand.z };
      host.say(phrase('hollow.story.trail'));
    } else if (next === BEAT.NUT) {
      squirrelT = 0;
      host.say(phrase('hollow.story.full'));
    } else if (next === BEAT.TOLD) {
      icon = 'leaf';
      life()?.story?.squirrel(null);
      walk.audio?.findChime?.();
      host.say(phrase('hollow.story.told'));
    }
  }
  function leafUpdate(/** @type {number} */ dt) {
    if (leafT < 0 || bellHung) return;
    leafT += dt;
    const k = ramp(leafT, LEAF_S, reduced), from = { x: APPLE_TREE.x + 0.5, y: APPLE_CROWN, z: APPLE_TREE.z + 0.3 }, to = { x: CART.x, y: 0.8, z: CART.z };
    if (leafMesh) {
      leafMesh.position.set(from.x + (to.x - from.x) * k + (reduced ? 0 : Math.sin(k * 9) * 0.35 * (1 - k)), from.y + (to.y - from.y) * k ** 1.2, from.z + (to.z - from.z) * k);
      leafMesh.rotation.set(reduced ? 0 : Math.sin(k * 7) * 0.6, k * 5, reduced ? 0 : Math.cos(k * 6) * 0.5);
    }
    if (k >= 1) {
      bellHung = true; bellT = 0;
      leafMesh?.removeFromParent(); leafMesh = null;
      cart.bell(true);
      say('success', { x: CART.x, y: gy(CART) + 1, z: CART.z });
      host.say(phrase('hollow.story.leaf'));
    }
  }
  function squirrelUpdate(/** @type {number} */ dt) {
    if (squirrelT < 0 || nutted) return;
    squirrelT += dt;
    const s = squirrelWay(squirrelT), L = life()?.story;
    if (s.way > 0) {
      const w = reduced ? 1 : s.way, arc = reduced ? 0 : Math.sin(w * Math.PI) * 0.5;
      L?.squirrel({
        x: SQUIRREL_FROM.x + (SQUIRREL_TO.x - SQUIRREL_FROM.x) * w, y: SQUIRREL_FROM.y + (SQUIRREL_TO.y - SQUIRREL_FROM.y) * w + arc, z: SQUIRREL_FROM.z + (SQUIRREL_TO.z - SQUIRREL_FROM.z) * w,
        yaw: Math.atan2(SQUIRREL_TO.x - SQUIRREL_FROM.x, SQUIRREL_TO.z - SQUIRREL_FROM.z) + (s.nut && w < 1 ? Math.PI : 0),
      });
    } else L?.squirrel(null);
    if (s.nut && !nutShown) {
      nutShown = true;
      shelf.nut(true);
      say('give', { x: SHELF.x, y: gy(SHELF) + 1.5, z: SHELF.z }, { line: phrase('hollow.story.nut') });
      host.say(phrase('hollow.story.nut'));
    }
    if (s.done) nutted = true;
  }

  // ---- what she is offered ---------------------------------------------------------------------------------------------------------------------------------------------------------------------
  function act(/** @type {Pt} */ p) {
    const held = host.holding();
    if (beat === BEAT.SHAKE && !fallen && dist(p, APPLE_TREE) <= SHAKE_R + 0.6) {
      return { text: phrase('hollow.prompt.shake'), run() { // (E does the hop: the same verb, a hop of the shortest length, that she lands against the trunk)
        shake({ x: APPLE_TREE.x, z: APPLE_TREE.z, air: HOP_MIN_S });
        say('use', { x: APPLE_TREE.x, y: gy(APPLE_TREE) + 2.2, z: APPLE_TREE.z });
      } };
    }
    if (beat === BEAT.CART && held?.startsWith('apple') && dist(p, CART) <= CART_REACH) return { text: phrase('hollow.prompt.cart'), run() { toCart(held); say('give', { x: CART.x, y: gy(CART) + 0.9, z: CART.z }); } };
    if (beat === BEAT.PANTRY && held?.startsWith('acorn') && dist(p, SHELF) <= SHELF_REACH) return { text: phrase('hollow.prompt.shelf'), run() { toShelf(held); say('give', { x: SHELF.x, y: gy(SHELF) + 1, z: SHELF.z }, { line: phrase('hollow.story.acorn') }); } };
    return null;
  }
  let gone = false;
  let lastAct = /** @type {ReturnType<typeof act>} */ (null);
  const goals = () => {
    if (beat === BEAT.SHAKE) return [{ x: APPLE_TREE.x, z: APPLE_TREE.z }];
    if (beat === BEAT.CART) return lying.size ? [...lying.values()] : [{ x: CART.x, z: CART.z }];
    if (beat === BEAT.PANTRY) return lying.size ? [...lying.values()] : [{ x: SHELF.x, z: SHELF.z }];
    return [];
  };

  host.say(phrase('hollow.story.look'));
  const live = {
    targets: () => goals(),
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {Pt} */ p) {
      if (gone) return;
      const d = Math.min(Math.max(dt, 0), 0.25);
      clock += d;
      // a hop, watched by its pounce (session.pounceTime, as the elder deeds watch it): when the paws come down, the verb asks the tree
      const h = hopStep(hop, (session.pounceTime ?? 0) > 0, d);
      hop = { air: h.air };
      if (h.landed > 0) shake({ x: p.x, z: p.z, air: h.landed });
      landApples(d);
      leafUpdate(d);
      if (bellT >= 0) { bellT += d; cart.ring(reduced ? 0 : bellT); }
      squirrelUpdate(d);
      walkOn(d);
      idle += d;
      if (idle >= NUDGE_S && (beat === BEAT.SHAKE || beat === BEAT.CART || beat === BEAT.PANTRY)) nudge();
      const next = beatAfter(beat, { shaken: fallen && !falling.length, carted: carted >= APPLES, belled: bellT >= BELL_S, shelved: shelved >= ACORNS, nutted });
      if (next !== beat) enter(next);
      const L = life()?.story;
      if (L) { L.stand(stand); L.icon(icon); }
    },
    prompt: (/** @type {Pt} */ p) => { lastAct = act(p); return lastAct?.text ?? null; },
    interact() { lastAct?.run(); lastAct = null; },
    meow() {}, // (calling: the help is the cue marks'; Burdock only hums)
    cue: () => hollowCue({
      beat, burdock: stand, holding: host.holding(), carted, shelved,
      apples: [...lying.entries()].filter(([k]) => k.startsWith('apple')).map(([id, v]) => ({ id, x: v.x, z: v.z })),
      acorns: [...lying.entries()].filter(([k]) => k.startsWith('acorn')).map(([id, v]) => ({ id, x: v.x, z: v.z })),
    }),
    dispose() {
      gone = true;
      const L = life()?.story;
      L?.stand(undefined); L?.icon(null); L?.squirrel(null);
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get beat() { return beat; },
    get state() { return { beat, fallen, carted, shelved, idle, falling: falling.length, lying: [...lying.keys()], bell: bellHung, nut: nutShown, walking, icon, stand, trail: !!trail }; },
    get cart() { return cart; },
    get shelf() { return shelf; },
  };
  running.now = live;
  return live;
}

export const story = { start };

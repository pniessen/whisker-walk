// =============================================================================
// THE SCENT MEADOW: THE THREE TRAILS' LIFE (slice 2). Her nose, the three smells, the choice at the log and the three small kind endings (design sections 3.2 to 5):
//   NOSE     she meets a trail (once each, 4.5 m) or stands still on one (2 s, at most every 20 s) or presses the button: session.sniffTime sets the nose-down pose, a ripple of prints runs on ahead,
//            the trail's motes brighten, and its own sound plays (the game's existing ones only). Nothing is lost by walking off: the motes keep rising where she left it.
//   HEDGEHOG sit still 3 s by the hawthorn's nest gap: the two hoglets peep out and one touches noses with her. Moving only makes them tuck in, and come out again.
//   MOUSE    sit still 2.2 s by the haycock's door: the mouse comes out, tucks one seed by her paws and goes back in. A friend: no stalk, no pounce, nothing carried in a mouth.
//   BASKET   E at the lid: it lifts, a saucer of cream with a paw drawn on its card; she laps (the walk's eat pose), then naps (its nap pose).
//   ALL THREE one soft chime, and the hedgehogs and the mouse are all out by the rug. No count, score or clock; a found trail stays found for the walk (its prints fade, the animal can be visited again).
// While a smell trail is unfinished and she is within reach of it, the buried-treat sniff stays quiet (holdsNose: game/autosniff.js asks). Found state is this walk's own: nothing is saved, nothing goes
// on the wire. No random number, no clock: time is summed dt. Reduced motion: the motes stand still and every move is a cut. Lazy: stage b only.
// =============================================================================
import * as THREE from 'three';
import { revealRange } from '../catstats/effects.js';
import { tierName } from './natureplantbase.js';
import { phrase } from '../clanphrases.js';
import './scentmeadowwords.js';
import { createTrailFx } from './scentmeadowtrailfx.js';
import { hedgehogMesh, mouseMesh, seedMesh, basketLid, creamMesh } from './scentmeadowcreatures.js';
import * as T from './scentmeadowtrailplan.js';
import { coop } from '../coopseam.js';

/** @typedef {{ x: number, z: number }} Pt */
/** @typedef {{ sniffTime?: number, idleTime?: number, perched?: unknown, rest?: { kind: string, t: number } | null, cat?: { userData?: { breed?: unknown, stars?: unknown } }, fx?: { burst?: (at: { x: number, y: number, z: number }, color: number, n?: number) => void } } | null | undefined} Sess */

const sst = (/** @type {number} */ u) => { const x = u < 0 ? 0 : u > 1 ? 1 : u; return x * x * (3 - 2 * x); };
const toward = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ step) => (a < b ? Math.min(b, a + step) : Math.max(b, a - step));
const turn = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);
const HEDGE = T.END_SPOTS.hedgehog, MOUSE = T.END_SPOTS.mouse, BASKET = T.END_SPOTS.basket;
const SOUNDS = /** @type {const} */ ({ // [the game's own sound, volume, seconds after the nose goes down]
  hedgehog: [['tick', 0.9, 0], ['tick', 0.7, 0.09], ['tick', 0.8, 0.2], ['tick', 0.6, 0.31]], // a dry rustle
  mouse: [['peep', 0.45, 0], ['peep', 0.55, 0.3]], // two high squeaks
  basket: [['creak', 0.7, 0]], // a creak of wicker
});

/** @param {{ scene: THREE.Object3D, reducedMotion?: boolean, tier?: unknown, audio?: Record<string, ((...a: number[]) => void) | undefined> | null }} ctx */
export function createTrailsLife({ scene, reducedMotion = false, tier, audio = null }) {
  const reduced = !!reducedMotion, lite = tierName(/** @type {never} */ (tier ?? 'high')) === 'lite';
  const fx = createTrailFx({ scene, reducedMotion: reduced, lite });
  const root = new THREE.Group(); root.name = 'scentmeadow:creatures';
  const mother = hedgehogMesh('scentmeadow:hedgehog'), hogA = hedgehogMesh('scentmeadow:hoglet1'), hogB = hedgehogMesh('scentmeadow:hoglet2'), mouse = mouseMesh(), seed = seedMesh(), lid = basketLid(), cream = creamMesh();
  mouse.scale.setScalar(0.0001); seed.visible = false; cream.visible = false;
  root.add(mother, hogA, hogB, mouse, seed, lid.group, cream);
  scene.add(root);

  const MOTHER_AT = { x: HEDGE.nest.x, z: HEDGE.nest.z };
  const HOG_HOME = [{ x: HEDGE.nest.x + 0.15, z: HEDGE.nest.z - 0.55 }, { x: HEDGE.nest.x + 0.15, z: HEDGE.nest.z + 0.55 }];
  const DOOR = MOUSE.door;
  const state = {
    found: { hedgehog: false, mouse: false, basket: false }, met: [false, false, false], on: -1, last: -1,
    peek: 0, touch: 0, hush: false, hushUp: 0, mouse: /** @type {'in' | 'out' | 'give' | 'back'} */ ('in'), mouseT: 0, mouseCool: 0, mouseArmed: true, ate: false, gatherT: 0, lid: 0, lidWant: 0, napWait: 0, allT: -1, gathered: false, chimed: false, sniffs: 0, taps: 0,
  };
  let clock = 0, prevSniff = 0, autoAt = -99, sniffAt = -99, still = 0, reach = 7;
  const prev = { x: 0, z: 0, set: false }, cat = { x: 0, z: 0, set: false }, ask = { x: 0, z: 0, set: false };
  let lead2 = false; // couch play: the life follows the cat that is at a step (cat two's sit-still counts as hers: leadCat)
  let sess = /** @type {Sess} */ (null);
  const later = /** @type {{ at: number, fn: () => void }[]} */ ([]);
  const say = (/** @type {string} */ name, /** @type {number} */ vol = 1) => { try { /** @type {((v: number) => void) | undefined} */ (audio?.[name])?.(vol); } catch { /* sound is optional */ } };
  const burst = (/** @type {Pt} */ at, /** @type {number} */ color, n = 8) => { if (!reduced) { try { sess?.fx?.burst?.({ x: at.x, y: 0.5, z: at.z }, color, n); } catch { /* optional */ } } };
  const dist = (/** @type {Pt} */ a, /** @type {Pt} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
  const place = (/** @type {THREE.Object3D} */ o, /** @type {Pt} */ p, yaw = o.rotation.y, s = o.scale.x, y = 0) => { o.position.set(p.x, y, p.z); o.rotation.y = yaw; o.scale.setScalar(Math.max(0.0001, s)); };
  const facing = (/** @type {Pt} */ from, /** @type {Pt} */ to) => Math.atan2(to.x - from.x, to.z - from.z);

  // ---- the animals' own places ----------------------------------------------------------------------------------------------------
  const am = { x: MOTHER_AT.x, z: MOTHER_AT.z }, ha = { ...HOG_HOME[0] }, hb = { ...HOG_HOME[1] }, mo = { x: DOOR.x, z: DOOR.z };
  let motherLift = 0, mouseGoal = /** @type {Pt} */ ({ x: DOOR.x, z: DOOR.z }), mouseSide = { x: 0, z: 1, fx: -1, fz: 0 };
  const MOTHER_S = 0.9, HOG_S = 0.5, MOUSE_S = 1.1;

  const trailRows = fx.rows;
  const unfinished = (/** @type {number} */ k) => !state.found[T.TRAILS[k].id];
  const allFound = () => state.found.hedgehog && state.found.mouse && state.found.basket;

  /** The nose goes down and the nearest unfinished smell in reach answers: a ripple of prints, its motes brighten, its own sound. */
  function respond(/** @type {Pt} */ me = cat) {
    let k = -1, bd = reach;
    for (let i = 0; i < T.TRAILS.length; i++) { if (!unfinished(i)) continue; const d = T.nearestOn(T.TRAILS[i], me.x, me.z).d; if (d < bd) { bd = d; k = i; } }
    state.sniffs++;
    sniffAt = clock;
    if (k < 0) return;
    const near = T.nearestOn(T.TRAILS[k], me.x, me.z);
    fx.ripple(k, Math.max(0, Math.floor(near.s / T.PRINT_GAP)));
    state.last = k;
    for (const [name, vol, wait] of SOUNDS[T.TRAILS[k].id]) later.push({ at: clock + wait, fn: () => say(name, vol) });
  }
  const noseDown = (/** @type {Pt} */ me = cat) => { if (sess) { sess.sniffTime = 1; prevSniff = 1; } respond(me); };
  /** How far a spot is from the nearest step still to do there (an end spot, or the lid). */
  const busy = (/** @type {Pt} */ p) => Math.min(state.found.hedgehog ? 99 : dist(p, HEDGE.cat), state.found.mouse ? 99 : dist(p, MOUSE.cat), state.found.basket && !state.lidWant ? 99 : dist(p, BASKET.at));
  /** Couch play: cat two at a step and cat one not (1 m either way, so it does not flicker) makes her the one the trails watch. */
  function leadCat(/** @type {Pt} */ one) {
    const two = coop.two ? coop.secondPos?.() : null;
    if (!two) { lead2 = false; return one; }
    const a = busy(one), b = busy(two);
    if (lead2 ? a < b - 1 : b < a - 1 && b <= T.HOLD_R + 1) lead2 = !lead2;
    return lead2 ? two : one;
  }

  // ---- one frame ----------------------------------------------------------------------------------------------------------------------
  function update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ at, /** @type {unknown} */ _camera, /** @type {Sess} */ session) {
    const d = dt > 0 ? Math.min(dt, 0.1) : 0;
    if (!at) return;
    sess = session; clock += d;
    at = leadCat(at);
    cat.x = at.x; cat.z = at.z; cat.set = true;
    reach = revealRange(session?.cat?.userData?.breed, /** @type {never} */ (session?.cat?.userData?.stars));
    // how long she has been still (her own, so a thumb on the stick that goes nowhere does not count against her)
    if (prev.set && d > 0 && Math.hypot(cat.x - prev.x, cat.z - prev.z) / d > 0.25) { still = 0; state.hush = false; } else still += d;
    prev.x = cat.x; prev.z = cat.z; prev.set = true;
    for (let i = later.length - 1; i >= 0; i--) if (clock >= later[i].at) { later[i].fn(); later.splice(i, 1); }

    // which trail she is on (the one she follows shows brightest), and meeting a smell for the first time
    let on = -1, bd = T.ON_R;
    for (let i = 0; i < T.TRAILS.length; i++) { if (!unfinished(i)) continue; const e = T.nearestOn(T.TRAILS[i], cat.x, cat.z).d; if (e < bd) { bd = e; on = i; } }
    if (on < 0 && state.on >= 0 && unfinished(state.on) && T.nearestOn(T.TRAILS[state.on], cat.x, cat.z).d < 6) on = state.on; // (a step off the line keeps it brightest)
    state.on = on;
    for (let i = 0; i < T.TRAILS.length; i++) if (!state.met[i] && unfinished(i) && T.nearestOn(T.TRAILS[i], cat.x, cat.z).d <= T.MEET_R) { state.met[i] = true; if (!(session?.sniffTime && session.sniffTime > 0)) noseDown(); }
    if (session) {
      const sn = +(session.sniffTime ?? 0) || 0; // her button, or the walk's own nose: the answer is ours
      if (sn > 0.01 && prevSniff <= 0.01) respond();
      prevSniff = sn;
      if ((session.idleTime ?? 0) >= 2 && on >= 0 && clock - autoAt >= 20 && !session.perched && !session.rest && sn <= 0) { autoAt = clock; noseDown(); } // the stand-still sniff, on a trail
    }
    fx.update(d, cat, reach, state.found, on);

    // the hedgehog family
    const nearH = dist(cat, HEDGE.cat) <= T.HOLD_R;
    if (!state.gathered) {
      const want = nearH && still >= HEDGE.need && !(session?.perched);
      state.peek = reduced ? (want ? 1 : 0) : Math.max(0, Math.min(1, state.peek + (want ? 0.75 : -3) * d));
      if (state.peek >= 0.98) { state.touch += d; if (state.touch >= 0.5 && !state.found.hedgehog) { state.found.hedgehog = true; say('peep', 0.6); later.push({ at: clock + 0.25, fn: () => say('peep', 0.45) }); burst(ha, 0xffc8d8, 8); } } else state.touch = 0;
      const dir = dist(cat, MOTHER_AT) > 0.1 ? { x: (cat.x - MOTHER_AT.x) / dist(cat, MOTHER_AT), z: (cat.z - MOTHER_AT.z) / dist(cat, MOTHER_AT) } : { x: 1, z: 0 };
      const p = sst(state.peek), step = reduced ? 99 : 2.6 * d;
      const aim = { x: cat.x - dir.x * 0.8 - dir.z * 0.75, z: cat.z - dir.z * 0.8 + dir.x * 0.75 }, aim2 = { x: MOTHER_AT.x + dir.x * 1.3 + dir.z * 0.95, z: MOTHER_AT.z + dir.z * 1.3 - dir.x * 0.95 }; // (beside her nose, not in front of it: the camera is behind her)
      for (const [o, home, goal] of /** @type {const} */ ([[ha, HOG_HOME[0], aim], [hb, HOG_HOME[1], aim2]])) {
        const tx = home.x + (goal.x - home.x) * p, tz = home.z + (goal.z - home.z) * p;
        o.x = toward(o.x, tx, step); o.z = toward(o.z, tz, step);
      }
      motherLift = toward(motherLift, state.hush && nearH ? 1 : 0, reduced ? 1 : 3 * d);
      place(mother, am, turn(mother.rotation.y, dist(cat, MOTHER_AT) < 9 ? facing(am, cat) : Math.PI / 2, reduced ? 1 : 2.4 * d), MOTHER_S * (1 + 0.08 * motherLift));
      place(hogA, ha, turn(hogA.rotation.y, facing(ha, cat), reduced ? 1 : 5 * d), HOG_S * sst(p * 3));
      place(hogB, hb, turn(hogB.rotation.y, facing(hb, cat), reduced ? 1 : 5 * d), HOG_S * 0.9 * sst(p * 3));
      hogA.visible = hogB.visible = p > 0.01;
    }

    // the mouse
    state.mouseCool = Math.max(0, state.mouseCool - d); if (still < 0.4) state.mouseArmed = true;
    const nearM = dist(cat, MOUSE.cat) <= T.HOLD_R;
    if (!state.gathered) {
      const sp = reduced ? 99 : 1.9 * d;
      if (state.mouse === 'in' && nearM && still >= MOUSE.need && state.mouseCool <= 0 && state.mouseArmed && !session?.perched) {
        state.mouseArmed = false; // (one visit each time she sits down: the mouse does not come out again until she has moved)
        const away = { x: DOOR.x - cat.x, z: DOOR.z - cat.z }, l = Math.hypot(away.x, away.z) || 1;
        mouseGoal = { x: cat.x + (away.x / l) * 0.9 - (away.z / l) * 1.4, z: cat.z + (away.z / l) * 0.9 + (away.x / l) * 1.4 }; // (beside her nose, in view of the camera behind her)
        mouseSide = { x: -(away.z / l), z: away.x / l, fx: away.x / l, fz: away.z / l };
        state.mouse = 'out'; state.mouseT = 0;
      }
      if (state.mouse === 'out' || state.mouse === 'back') {
        const g = state.mouse === 'out' ? mouseGoal : DOOR, before = dist(mo, g), k = before > 0 ? Math.min(1, sp / before) : 1;
        mo.x += (g.x - mo.x) * k; mo.z += (g.z - mo.z) * k;
        if (dist(mo, g) < 0.02) {
          if (state.mouse === 'out') { state.mouse = 'give'; state.mouseT = 0; seed.position.set(cat.x + mouseSide.fx * 0.55 + mouseSide.x * 0.6, 0, cat.z + mouseSide.fz * 0.55 + mouseSide.z * 0.6); seed.visible = true; if (!state.found.mouse) { state.found.mouse = true; burst(mo, 0xffe08a, 6); } say('peep', 0.5); }
          else { state.mouse = 'in'; state.mouseCool = 3; }
        }
      } else if (state.mouse === 'give') { state.mouseT += d; if (state.mouseT >= (reduced ? 0.6 : 1.4)) state.mouse = 'back'; }
      const hide = state.mouse === 'in';
      const bob = !reduced && (state.mouse === 'out' || state.mouse === 'back') ? Math.abs(Math.sin(clock * 12)) * 0.03 : 0, nod = !reduced && state.mouse === 'give' ? Math.sin(state.mouseT * 7) * 0.05 : 0;
      mouse.rotation.x = nod;
      const lookAt = state.mouse === 'back' ? { x: DOOR.x + (DOOR.x - mo.x), z: DOOR.z + (DOOR.z - mo.z) } : state.mouse === 'in' ? { x: DOOR.x - 1, z: DOOR.z } : mouseGoal.x === mo.x && mouseGoal.z === mo.z ? cat : mouseGoal;
      place(mouse, mo, turn(mouse.rotation.y, facing(mo, state.mouse === 'give' ? cat : lookAt), reduced ? 1 : 8 * d), hide ? 0.0001 : MOUSE_S, bob);
      if (state.mouse === 'in' && seed.visible && dist(cat, seed.position) > 6) seed.visible = false; // (the seed she was given is picked up by the grass once she is away)
    }

    // the basket: the lid lifts or lowers; the cream shows when it is up; after the lap she naps
    state.lid = reduced ? state.lidWant : toward(state.lid, state.lidWant, 2.4 * d);
    lid.set(sst(state.lid)); cream.visible = state.lid > 0.55;
    if (state.napWait > 0 && session) {
      if (session.rest?.kind === 'eat') state.ate = true; // (her lap is going on)
      else if (state.ate && !session.rest) { session.rest = { kind: 'nap', t: 0 }; state.napWait = 0; state.ate = false; } // the lap is done: she curls up
      else if (!state.ate) state.napWait = Math.max(0, state.napWait - d); // (the walk never began the lap: let it go)
    }

    // all three: one soft chime, and the family is out by the rug
    if (allFound() && !state.gathered) {
      if (state.allT < 0) state.allT = clock;
      if (clock - state.allT >= 3.5 && state.mouse === 'in' && state.peek < 0.05) { state.gathered = true; if (!state.chimed) { state.chimed = true; say('chime', 1); } seed.visible = false; }
    }
    if (state.gathered) { // they are out by the rug (they appear there, small to full: nobody trots 50 m across the field)
      state.gatherT += d;
      const k = reduced ? 1 : sst(state.gatherT / 1.4), G = T.GATHER;
      for (const [o, g, sc] of /** @type {const} */ ([[mother, G.mother, MOTHER_S], [hogA, G.hoglet1, HOG_S], [hogB, G.hoglet2, HOG_S * 0.9], [mouse, G.mouse, MOUSE_S]])) { place(o, g, facing(g, G.cat), sc * k); o.rotation.x = 0; o.visible = true; }
    }
  }

  // ---- the action button -------------------------------------------------------------------------------------------------------------
  const nearLid = (/** @type {Pt} */ p) => dist(p, BASKET.at) <= BASKET.reach;
  const onTrail = (/** @type {Pt} */ p) => p === cat ? state.on >= 0 : T.TRAILS.some((t, i) => unfinished(i) && T.nearestOn(t, p.x, p.z).d < T.ON_R);
  /** What E would do here: 'lid', 'wait' (hedgehog or mouse), 'sniff', or null. */
  function which(/** @type {Pt} */ p = cat) {
    if (!cat.set) return null;
    if (nearLid(p)) return 'lid';
    if (!state.gathered && dist(p, HEDGE.cat) <= T.HOLD_R && state.peek < 0.05 && !state.hush) return 'wait';
    if (!state.gathered && dist(p, MOUSE.cat) <= T.HOLD_R && state.mouse === 'in' && state.mouseCool <= 0 && state.mouseArmed && !state.hush) return 'wait';
    if (onTrail(p) && clock - sniffAt >= 5) return 'sniff';
    return null;
  }
  const LINES = { lid: () => phrase(state.lidWant > 0 ? 'scentmeadow.prompt.lidshut' : 'scentmeadow.prompt.lid'), wait: () => phrase('scentmeadow.prompt.wait'), sniff: () => phrase('scentmeadow.prompt.sniff') };

  return {
    state, fx, root, mother, hogA, hogB, mouse, seed, lid, cream,
    update,
    /** The action button's words, or null. */
    promptAt(/** @type {{ x: number, z: number } | undefined} */ pos) { if (pos) { ask.x = pos.x; ask.z = pos.z; ask.set = true; } const w = which(pos ? ask : cat); return w ? LINES[w]() : null; }, // (the last one asked presses: coop/acts.js asks for cat two's spot just before her press)
    /** The press: every one has its visible answer in the world. Returns 'eat' the first time the lid is lifted (the walk plays her eat pose; she naps after). */
    interact() {
      state.taps++;
      const me = ask.set ? { x: ask.x, z: ask.z } : cat, w = which(me); ask.set = false; // (one ask, one press: a later press of her own never uses cat two's old spot)
      if (w === 'lid') {
        const opening = state.lidWant === 0; state.lidWant = opening ? 1 : 0; say('creak', 0.7);
        if (opening && !state.found.basket) { state.found.basket = true; state.napWait = 12; burst(BASKET.at, 0xfff0b0, 8); return 'eat'; }
        return null;
      }
      if (w === 'wait') { state.hush = true; still = Math.max(still, 0); motherLift = reduced ? 1 : 0.01; say('peep', 0.25); burst(dist(me, HEDGE.cat) <= T.HOLD_R ? MOTHER_AT : DOOR, 0xe8f4d0, 4); return null; }
      if (w === 'sniff') { noseDown(me); return null; }
      return null;
    },
    /** Is her nose busy with a smell: an unfinished trail within reach? (the buried-treat sniff stays quiet then: game/autosniff.js) */
    holdsNose(/** @type {{ x: number, z: number }} */ pos) { for (let i = 0; i < T.TRAILS.length; i++) if (unfinished(i) && T.nearestOn(T.TRAILS[i], pos.x, pos.z).d <= reach) return true; return false; },
    dispose() {
      scene.remove(root);
      for (const m of [mother, hogA, hogB, mouse, seed, cream, /** @type {THREE.Mesh} */ (lid.group.children[0])]) { m.geometry.dispose(); /** @type {THREE.Material} */ (m.material).dispose(); }
      fx.dispose();
    },
  };
}

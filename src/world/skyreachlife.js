// =============================================================================
// SKYREACH: THE PLACE'S LIFE (slice 3, docs/superpowers/specs/2026-12-09-skyreach-design.md sections 6 and 11). Made once a walk by world/skyreach.js round the glide's live
// (skyglidelive.js); the meshes are skyreachparts.js, the lines skyreachwords.js, the tones skyreachsound.js. Told in one walk and saved NOWHERE: each walk starts again.
//   * WISP, a small cloud who cannot float, rests on island A.
//   * THREE SKY-FLOWERS on A. Gathering one sends its bloom to Wisp, who gets a breeze ribbon and grows a little.
//   * THE BELL on ledge B (E hops her up to it; the walk's own hop rings it too). With all three breezes in, Wisp floats up, rains a small rainbow across the gap and drifts down.
//   * THE CLOUD CUSHION on B: sit and watch the clouds.
//   * THE STORY (slice 4, skyreachstory.js): Wisp's want (to float and make a rainbow), the PATH (a soft beam of light over the one next thing to do) and the HELP (a kind line after a quiet spell, plainer the second time). It ends when she tells Wisp about the rainbow after the bell: a finale twirl of colours.
//   * The wind: a rising column over each pad and gusts through the grass (held still under reduced motion, halved on the lite rung).
// EVERY PRESS IS ANSWERED. Anything usable says what to press while she is near (reach is generous), and a press gets a sound or a line, whatever the story's state.
// No score, no timer, no fail. No random number; its only clock is the walk's seconds.
// =============================================================================
import { phrase } from '../clanphrases.js';
import { bus } from '../events.js';
import * as P from './skyreachplan.js';
import { createWisp, createFlowers, createBell, createRainbow, createWind, createBeacon, FLOWER_COLOURS, BOW } from './skyreachparts.js';
import { goalOf, hintLine, progressKey, HINT_SEC } from './skyreachstory.js';
import { createSkySound } from './skyreachsound.js';
import './skyreachwords.js';

export const REACH = Object.freeze({ flower: 2.2, bell: 2.5, wisp: 2.4, cushion: 2.0 }); // metres: generous
export const HOP = Object.freeze({ sec: 0.5, h: 0.8 }); // the E hop under the bell
export const WISP = Object.freeze({ y: 0.75, restRungY: 1.6, topY: 9.6, upSec: 3, rainSec: 3.5, downSec: 3, flySec: 1.2 });
const BEAM = Object.freeze({ hello: 0xffffff, flower: 0xffd166, pad: 0x9fd0f2, bell: 0xf2c14e, home: 0x9fd0f2, finish: 0xffffff }); // the beam's colour by what is next (a flower's own colour while gathering)
const SIT_IDLE = 11; // the walk's idle clock set past "sit" (game/avatar.js)

const ease = (/** @type {number} */ u) => { const x = Math.min(1, Math.max(0, u)); return x * x * (3 - 2 * x); };
const near = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);
/** A built line as a toast (the start-up HUD's own no-points type; nothing is awarded or saved). */
const say = (/** @type {string} */ label) => bus.emit('discovery', { type: 'greenhousenote', key: label, label, points: 0, repeat: false });

/** @typedef {{ cat?: { position: import('three').Vector3, rotation: { y: number } }, idleTime?: number, pounceTime?: number, hopLift?: number, traversal?: unknown, perched?: unknown, fight?: unknown, fx?: { burst: (pos: unknown, color: number, count: number, opts?: object) => void } }} SessionLike */
/** @typedef {{ halt?: () => void, pitchMax: number }} PlayerLike */
/** @typedef {{ scene: import('three').Scene, player?: PlayerLike | null, reducedMotion?: boolean, tier?: { shadows?: boolean, name?: string } | null, audio?: Parameters<typeof createSkySound>[0], ground?: { y?: (x: number, z: number) => number } | null }} LifeCtx */
/** @typedef {{ got: boolean[], flights: { i: number, t: number }[], rung: boolean, riseT: number, rainT: number }} Story */

/** What she can use from where she stands (the nearest in reach), or null. @param {{ x: number, z: number }} at @param {Story} story */
export function offerAt(at, story) {
  /** @type {{ kind: 'flower' | 'bell' | 'wisp' | 'cushion', i: number, d: number }[]} */ const all = [];
  P.FLOWER_SPOTS.forEach((f, i) => { if (!story.got[i]) all.push({ kind: 'flower', i, d: near(at, f) / REACH.flower }); });
  all.push({ kind: 'bell', i: 0, d: near(at, P.BELL_SPOT) / REACH.bell });
  all.push({ kind: 'cushion', i: 0, d: near(at, P.CUSHION_SPOT) / REACH.cushion });
  if (!(story.riseT >= 0)) all.push({ kind: 'wisp', i: 0, d: near(at, P.WISP_SPOT) / REACH.wisp }); // (not while she is up in the sky)
  const best = all.filter((o) => o.d <= 1).sort((a, b) => a.d - b.d)[0];
  return best ? { kind: best.kind, i: best.i } : null;
}

/** What Wisp says, by how far the story is. @param {Story} story */
function greetWisp(story) {
  const have = story.got.filter(Boolean).length;
  if (story.rung) say(phrase('skyreach.wisp.done'));
  else if (have === 0) say(phrase('skyreach.wisp.start'));
  else if (have < 3) say(phrase('skyreach.wisp.more', 3 - have));
  else say(phrase('skyreach.wisp.ready'));
}

/** Wisp's place and shape this frame: timid at home, up and raining after the bell, then floating. @param {ReturnType<typeof createWisp>} wisp @param {Story} story @param {number} t @param {boolean} still */
function poseWisp(wisp, story, t, still) {
  const have = story.got.filter(Boolean).length;
  const g = wisp.group;
  const rest = story.rung ? WISP.restRungY : WISP.y;
  let x = P.WISP_SPOT.x;
  let y = rest + (still ? 0 : Math.sin(t * (have === 3 ? 3 : 1.4)) * (have === 3 ? 0.18 : 0.06));
  let z = P.WISP_SPOT.z;
  if (story.riseT >= 0) {
    const down = story.riseT - WISP.upSec - WISP.rainSec;
    const u = down > 0 ? 1 - ease(down / WISP.downSec) : ease(story.riseT / WISP.upSec);
    x += (BOW.x - x) * u;
    y += (WISP.topY - y) * u;
    z += (0 - z) * u;
  }
  g.position.set(x, y, z);
  g.scale.setScalar(0.75 + 0.1 * have + (story.rung ? 0.15 : 0));
  wisp.ribbons.forEach((r, i) => { r.visible = story.got[i] && !story.flights.some((f) => f.i === i); if (!still) r.rotation.z = i * 2.1 + t * (0.5 + i * 0.15); });
}

/** The blooms: bobbing where they grow, or flying to Wisp once gathered. @param {ReturnType<typeof createFlowers>} blooms @param {Story} story @param {number} t @param {number} dt @param {{ x: number, y: number, z: number }} to @param {boolean} still */
function poseFlowers(blooms, story, t, dt, to, still) {
  story.flights = story.flights.filter((f) => (f.t += dt) < WISP.flySec);
  blooms.forEach((b, i) => {
    const spot = P.FLOWER_SPOTS[i];
    const flight = story.flights.find((f) => f.i === i);
    b.visible = !story.got[i] || !!flight;
    if (flight) {
      const u = ease(flight.t / WISP.flySec);
      b.position.set(spot.x + (to.x - spot.x) * u, 0.62 + (to.y - 0.62) * u + Math.sin(u * Math.PI) * 2, spot.z + (to.z - spot.z) * u);
      b.scale.setScalar(1 - 0.6 * u);
    } else if (!still) {
      b.position.y = 0.62 + Math.sin(t * 2 + i * 2) * 0.05;
      b.rotation.y = t * 0.4 + i;
    }
  });
}

/** @param {LifeCtx} ctx @param {typeof import('./skyglidelive.js').createGlideLive} createGlide */
export function createSkyreachLife(ctx, createGlide) {
  const { scene, player = null, reducedMotion = false, tier = null, audio } = ctx;
  const still = !!reducedMotion;
  const lite = tier?.shadows === false || tier?.name === 'low';
  const sound = createSkySound(audio);
  const wisp = createWisp(scene);
  const blooms = createFlowers(scene);
  const bell = createBell(scene);
  const bow = createRainbow(scene);
  const beacon = createBeacon(scene);
  const wind = createWind(scene, lite);
  const puffs = /** @type {import('three').Mesh | undefined} */ (scene.getObjectByName('skyreach:sea-puffs'));
  if (lite && puffs) puffs.geometry.setDrawRange(0, Math.floor((puffs.geometry.index?.count ?? 0) / 2)); // half the cloud sea's puffs

  /** @type {Story} */ const story = { got: [false, false, false], flights: [], rung: false, riseT: -1, rainT: -1 };
  /** @type {ReturnType<typeof offerAt> | { kind: 'glide', i: number }} */ let offer = null;
  /** @type {NonNullable<ReturnType<typeof offerAt>>[]} */ const presses = [];
  let catAt = /** @type {{ x: number, z: number } | null} */ (null);
  let hopT = -1;
  let swingT = -1;
  let sits = 0;
  let flying = false;
  let clock = 0;
  let welcomed = false;
  const guide = { met: false, done: false, idle: 0, said: 0, key: '' };
  /** @type {ReturnType<typeof goalOf>} */ let goal = null;

  // the walk's own hop under the bell rings it too (the glide's jump hook tells us)
  const glide = createGlide({ ...ctx, player, onJump: () => { if (catAt && near(catAt, P.BELL_SPOT) <= REACH.bell) ringBell(); } });

  function ringBell() {
    sound.play('bell');
    swingT = 0;
    const have = story.got.filter(Boolean).length;
    if (story.rung) say(phrase('skyreach.bell.again'));
    else if (have < 3) say(phrase('skyreach.bell.early', 3 - have));
    else {
      story.rung = true;
      story.riseT = still ? -1 : 0;
      story.rainT = 0;
      sound.play('rainbow');
      say(phrase('skyreach.rainbow'));
    }
  }

  /** The last hello: Wisp twirls and the colours of the rainbow burst round her. The story is told; nothing is saved. @param {SessionLike} session */
  function finale(session) {
    guide.done = true;
    sound.play('rainbow');
    if (!still) for (const c of [...FLOWER_COLOURS, 0xf0284a, 0x2fb457]) session.fx?.burst({ x: wisp.group.position.x, y: wisp.group.position.y + 0.4, z: wisp.group.position.z }, c, 8, { ttl: 1.6, gravity: 2 });
    say(phrase('skyreach.finale'));
  }

  /** The path and the help: the beam over what is next, and a kind line after a quiet spell. @param {number} dt */
  function guideStep(dt) {
    goal = glide.active ? null : goalOf(story, guide, catAt);
    const key = progressKey(goal, story, guide.done);
    if (key !== guide.key) { guide.key = key; guide.idle = 0; guide.said = 0; }
    else if (goal) guide.idle += dt;
    if (goal && guide.idle >= HINT_SEC) { guide.idle = 0; say(hintLine(goal.kind, guide.said++)); }
    beacon.visible = !!goal;
    if (!goal) return;
    const at = goal;
    const pulse = still ? 0 : Math.sin(clock * 3) * 0.1;
    beacon.position.set(at.x, 0, at.z);
    beacon.scale.set(1 + pulse, 1, 1 + pulse);
    beacon.material.color.set(at.kind === 'flower' ? FLOWER_COLOURS[P.FLOWER_SPOTS.findIndex((f) => f.x === at.x && f.z === at.z)] : BEAM[at.kind]);
    beacon.material.opacity = 0.3 + pulse;
  }

  /** @param {NonNullable<ReturnType<typeof offerAt>>} what @param {SessionLike} session */
  function act(what, session) {
    const cat = session.cat;
    if (!cat) return;
    if (what.kind === 'flower' && !story.got[what.i]) {
      story.got[what.i] = true;
      guide.met = true;
      if (!still) story.flights.push({ i: what.i, t: 0 });
      const have = story.got.filter(Boolean).length;
      sound.play(/** @type {'flower1' | 'flower2' | 'flower3'} */ (`flower${have}`));
      if (!still) session.fx?.burst({ x: P.FLOWER_SPOTS[what.i].x, y: 0.6, z: P.FLOWER_SPOTS[what.i].z }, FLOWER_COLOURS[what.i], 10);
      if (have === 3) say(phrase('skyreach.got.all'));
      else say(phrase('skyreach.got', have));
    } else if (what.kind === 'wisp') {
      guide.met = true;
      if (story.rung && !guide.done) return finale(session);
      sound.play('hello');
      greetWisp(story);
    } else if (what.kind === 'bell') {
      hopT = 0;
      session.pounceTime = HOP.sec; // the walk's own pounce pose and landing thump
      ringBell();
    } else if (what.kind === 'cushion') {
      cat.position.set(P.CUSHION_SPOT.x, cat.position.y, P.CUSHION_SPOT.z);
      player?.halt?.();
      session.idleTime = SIT_IDLE;
      sound.play('purr');
      const n = sits++ % 3; say(n === 0 ? phrase('skyreach.cloud.0') : n === 1 ? phrase('skyreach.cloud.1') : phrase('skyreach.cloud.2'));
    }
  }

  /** The glide's take-off and landing, heard (and, with no motion to see, said at once). */
  function hearGlide() {
    if (glide.active === flying) return;
    flying = glide.active;
    sound.play(flying ? 'whoosh' : 'land');
    if (flying && still) say(phrase('skyreach.carried'));
  }

  /** @param {number} dt @param {SessionLike} [session] */
  function animate(dt, session) {
    clock += dt;
    if (story.riseT >= 0) {
      story.riseT += dt;
      const raining = story.riseT - WISP.upSec;
      if (raining > 0 && raining < WISP.rainSec && Math.floor(raining * 3) !== Math.floor((raining - dt) * 3)) session?.fx?.burst(wisp.group.position, 0x9ad7ff, 8, { ttl: 1.4, gravity: 4 });
      if (story.riseT >= WISP.upSec + WISP.rainSec + WISP.downSec) story.riseT = -1;
    }
    if (story.rainT >= 0) { // the rainbow comes in as the rain starts, and stays for the walk
      story.rainT += dt;
      bow.visible = true;
      bow.material.opacity = still ? 0.85 : 0.85 * ease((story.rainT - WISP.upSec * 0.7) / 2);
    }
    poseWisp(wisp, story, clock, still);
    if (catAt && !(story.riseT >= 0)) wisp.group.rotation.y = Math.atan2(catAt.x - wisp.group.position.x, catAt.z - wisp.group.position.z); // she watches the cat
    poseFlowers(blooms, story, clock, dt, wisp.group.position, still);
    if (swingT >= 0) swingT += dt;
    bell.rotation.x = swingT >= 0 && swingT < 2 && !still ? Math.sin(swingT * 9) * 0.45 * (1 - swingT / 2) : 0;
    if (!still) wind.update(clock);
  }

  return {
    glide,
    story,
    get goal() { return goal; }, // what is next (the beam is over it), or null
    get done() { return guide.done; },
    get active() { return glide.active; },
    promptAt(/** @type {{ x: number, z: number } | null | undefined} */ catPos) {
      const g = glide.promptAt(catPos);
      if (g) { offer = { kind: 'glide', i: 0 }; return g; }
      offer = catPos && !glide.active ? offerAt(catPos, story) : null;
      if (!offer) return null;
      const k = offer.kind;
      return k === 'flower' ? phrase('skyreach.flower') : k === 'wisp' ? (story.rung && !guide.done ? phrase('skyreach.wisp.finish') : phrase('skyreach.wisp')) : k === 'bell' ? phrase('skyreach.bell') : phrase('skyreach.cushion');
    },
    interact() {
      if (offer?.kind === 'glide') glide.interact();
      else if (offer) presses.push(offer);
      offer = null;
      return null;
    },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number }} */ catPos, /** @type {{ position: { y: number } }} */ camera, /** @type {SessionLike | undefined} */ session) {
      const d = Number.isFinite(dt) && dt > 0 ? dt : 0;
      catAt = catPos ?? null;
      glide.update(dt, t, catPos, camera, session);
      hearGlide();
      if (session) for (const press of presses.splice(0)) act(press, session);
      if (hopT >= 0) {
        hopT += d;
        if (hopT >= HOP.sec || glide.active) hopT = -1;
        else if (session) session.hopLift = (session.hopLift ?? 0) + Math.sin((hopT / HOP.sec) * Math.PI) * HOP.h;
      }
      animate(d, session);
      guideStep(d);
      if (!welcomed && clock > 1.2) { welcomed = true; say(phrase('skyreach.arrive')); }
    },
    dispose() {
      glide.dispose();
      sound.dispose();
    },
  };
}

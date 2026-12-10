// =============================================================================
// SKYREACH: THE GLIDE ON A WALK (slice 2). Made once a walk by world/skyreach.js (the area's `life`); the rules are world/skyglide.js (pure).
//   * THE PRESS. Standing on an updraft pad the walk's one action (E, the pad's button, the yellow button on a phone) reads "Glide": this life's promptAt and interact, the way
//     the path rides' "board" press works. Nothing happens by walking over the pad. A press commits an arc, so there is nothing to drop mid-air.
//   * THE HOOK (the Moon's pounce-carry hook, the same pattern): on its first frame the live hangs a copy of the walk's `session.traversal` with an update and a jump of its own. While a glide
//     runs the player is held (halt, speedFactor 0), the cat is carried along the arc by skyglide.js, the walk's own hop (the jump button) is swallowed, no prompt shows (busy), and her
//     height is the walk's `session.hopLift` (game/avatar.js adds it to the drawn height; perchY is never written). The camera rises 60 percent of it.
//   * NOTHING PUSHES HER IN THE AIR. The arc crosses both islands' rim puffs, so while she is carried the mover skips the collider push (player.carried, playermove.js).
//   * THE CAMERA CAP. The live lowers the player's pitchMax to GLIDE.pitchMax for the walk (src/player.js), so the camera never looks more than about 26 degrees down over the
//     cloud sea; dispose gives the walk's own 0.85 back.
//   * NEVER LEFT IN THE AIR: a frame hitch, a walk that ends, a dispose mid-glide all place her on the landing spot (the pure rules do the placing).
// Where the place is not Skyreach nothing here is ever made. No random number, no clock of its own (a walk second), nothing saved or sent.
// =============================================================================

import { phrase } from '../clanphrases.js';
import { PITCH_MAX } from '../player.js';
import { GLIDE, padAt, startGlide, stepGlide, steerOf, glideY } from './skyglide.js';
import './skyglidewords.js';

/** @typedef {{ x: number, z: number }} XZ */
/** @typedef {{ position: { x: number, z: number, set: (x: number, y: number, z: number) => void }, rotation: { y: number } }} CatLike */
/** @typedef {{ halt: () => void, speedFactor: number, inputActive?: boolean, inputDirection: () => XZ, carried?: boolean }} PlayerLike */
/** @typedef {{ cat?: CatLike, traversal?: unknown, hopLift?: number, idleTime?: number, perched?: unknown, fight?: unknown }} SessionLike */
/** @typedef {{ update: (dt: number, t: number, ctx: unknown) => void, jump: (ctx: unknown) => boolean, late: (dt: number, t: number, ctx: unknown) => void, busy: boolean, speed: number | null }} Traversal */

/** @param {{ player?: { pitchMax: number, carried?: boolean, addOrbit?: (dx: number, dy: number) => void } | null, reducedMotion?: boolean, ground?: { y?: (x: number, z: number) => number } | null }} [ctx] */
export function createGlideLive({ player = null, reducedMotion = false, ground = null } = {}) {
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => (ground?.y ? ground.y(x, z) : 0);
  if (player) { player.pitchMax = GLIDE.pitchMax; player.addOrbit?.(0, 0); } // the cap, and the pitch brought inside it now
  let st = /** @type {ReturnType<typeof startGlide> | null} */ (null);
  let wantGlide = false; // the prompt is up on a pad
  let pending = false; // Glide was pressed: begin on the next update
  let hookSession = /** @type {{ traversal?: unknown, hopLift?: number, cat?: { position: { set: (x: number, y: number, z: number) => void } } } | null} */ (null);
  let hookOrig = /** @type {Traversal} */ (/** @type {unknown} */ (null));
  let installed = false;

  /** @param {CatLike} cat @param {PlayerLike} pl @param {SessionLike} session @param {number} dt */
  function carry(cat, pl, session, dt) {
    const g = /** @type {NonNullable<typeof st>} */ (st);
    stepGlide(g, dt, steerOf(g, pl.inputActive ? pl.inputDirection() : null));
    cat.position.set(g.x, gy(g.x, g.z), g.z);
    cat.rotation.y = Math.atan2(g.ux, g.uz) + Math.PI;
    pl.halt();
    pl.speedFactor = 0;
    session.idleTime = 0;
    pl.carried = g.phase !== 'done'; // the rim does not push her off the arc; on the landing frame the colliders are back
    if (g.phase === 'done') st = null; // placed on the landing spot: she is standing there
  }

  const hook = {
    /** @param {number} dt @param {number} t @param {{ cat?: CatLike, player?: PlayerLike, session?: SessionLike }} ctx */
    update(dt, t, ctx) {
      hookOrig.update(dt, t, ctx);
      if (st && ctx?.cat && ctx.player && ctx.session) carry(ctx.cat, ctx.player, ctx.session, dt);
    },
    /** @param {unknown} ctx */
    jump(ctx) { return st ? true : hookOrig.jump(ctx); }, // a press while she is in the air is swallowed: it can never take a perch
    /** @param {number} dt @param {number} t @param {unknown} ctx */
    late(dt, t, ctx) { hookOrig.late(dt, t, ctx); },
  };
  /** @param {{ traversal?: unknown }} session */
  function install(session) {
    if (installed || !session || !session.traversal) return;
    hookSession = session;
    hookOrig = /** @type {Traversal} */ (session.traversal);
    const h = Object.create(hookOrig);
    Object.defineProperties(h, {
      busy: { get: () => !!st || hookOrig.busy },
      speed: { get: () => (st ? 0 : hookOrig.speed) },
      update: { value: hook.update },
      jump: { value: hook.jump },
      late: { value: hook.late },
    });
    session.traversal = h;
    installed = true;
  }

  /** @param {SessionLike} session */
  function begin(session) {
    const cat = session.cat;
    if (!cat || st || session.perched || session.fight) return;
    const pad = padAt(cat.position.x, cat.position.z);
    if (!pad) return;
    st = startGlide({ x: cat.position.x, z: cat.position.z, pad, reduced: reducedMotion });
  }

  return {
    get active() { return !!st; },
    get lift() { return glideY(st); },
    get phase() { return st ? st.phase : null; }, // 'lift' | 'glide' | 'land' while a glide runs (the picture scripts and the tests read it)
    get t() { return st ? st.t : 0; }, // seconds into the glide
    get landing() { return st ? { x: st.tx, z: st.tz } : null; }, // the spot this glide ends on, chosen at take-off (null on the ground)
    promptAt(/** @type {{ x: number, z: number } | null | undefined} */ catPos) {
      wantGlide = !st && !pending && !!catPos && !!padAt(catPos.x, catPos.z);
      return wantGlide ? phrase('skyreach.glide') : null;
    },
    interact() {
      if (!wantGlide || st) return null;
      wantGlide = false;
      pending = true;
      return null;
    },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {unknown} */ catPos, /** @type {{ position: { y: number } }} */ camera, /** @type {SessionLike | undefined} */ session) {
      if (session) install(session);
      if (pending && session) { pending = false; begin(session); }
      const lift = glideY(st);
      if (lift > 0) camera.position.y += lift * GLIDE.camFollow; // the player is held and does not lift the camera: it rises 60 percent of her height itself
      if (session) session.hopLift = lift;
    },
    dispose() {
      if (st && hookSession?.cat) { // the walk ends mid-glide: she is set down on the landing spot
        st.x = st.tx; st.z = st.tz;
        hookSession.cat.position.set(st.tx, gy(st.tx, st.tz), st.tz);
        st = null;
      }
      if (installed && hookSession && hookSession.traversal !== undefined) hookSession.traversal = hookOrig;
      if (hookSession) hookSession.hopLift = 0;
      installed = false;
      if (player) { player.pitchMax = PITCH_MAX; player.carried = false; }
    },
  };
}

// Skyreach's parachute on a walk (off with ?skychute=0; the lazy stage, loaded by skychutewrap.js only): the third cloud, its rack, step and corner, the drift down
// through six rings to the target cushion, and the five toys, for cat one here and for cat two through second() (skychutesecond.js).
//   * THE PRESS: E (or a hop at the step) is read through this stage's promptAt and interact, before the rest of the place's life. Nothing starts by walking.
//   * THE HOOK (the same pattern as the glide's live module): a copy of the walk's traversal whose update carries her along the ride (skychute.js, pure: her height is a function of
//     time, the landing is chosen in advance), whose jump folds the canopy for a swoop, and whose busy hides other prompts while she rides.
//   * HEIGHT: on the cloud the walk's floor (skychuteplan.js CLOUD_C_FLOOR, floors.js) holds her up; in the air her height over that floor is session.hopLift.
//   * NEVER LEFT IN THE AIR: a hitch of half a second, a hidden tab, reduced motion, the walk ending: each places her on her landing at once.
import { phrase } from '../clanphrases.js';
import { bus } from '../events.js';
import { coop } from '../coopseam.js';
import { PITCH_MAX } from '../player.js';
import { CHUTE, RINGS, yawOf, circleOf } from './skychute.js';
import { createChuteCat } from './skychutecat.js';
import { offerAt } from './skychuteoffer.js';
import { buildSkychuteScene, TARGET_COLOURS } from './skychutescene.js';
import { createChuteSound } from './skychutesound.js';
import { createSkyreachToys, toyAt } from './skyreachtoys.js';
import { createChuteSecond } from './skychutesecond.js';
import { promptLine, landLine } from './skychutewords.js';

const say = (/** @type {string} */ label) => bus.emit('discovery', { type: 'greenhousenote', key: label, label, points: 0, repeat: false });
const LAND_PUFF = Object.freeze([60, 36, 20]); // petals by circle: the nearer the middle, the bigger the puff

/** @typedef {{ x: number, z: number }} XZ */
/** @typedef {{ position: { x: number, y: number, z: number, set: (x: number, y: number, z: number) => void }, rotation: { y: number }, scale?: { x: number }, userData: Record<string, unknown> }} CatLike */
/** @typedef {{ halt?: () => void, speedFactor?: number, inputActive?: boolean, inputDirection?: () => XZ, pitchMax?: number, carried?: boolean, addOrbit?: (dx: number, dy: number) => void, perchY?: number }} PlayerLike */
/** @typedef {{ cat?: CatLike, traversal?: unknown, hopLift?: number, idleTime?: number, perched?: unknown, fight?: unknown, fx?: { burst: (pos: unknown, color: number, count: number, opts?: object) => void } }} SessionLike */
/** @typedef {{ update: (dt: number, t: number, ctx: unknown) => void, jump: (ctx: unknown) => boolean, late: (dt: number, t: number, ctx: unknown) => void, busy: boolean, speed: number | null, pressKind?: (ctx: unknown) => string | null }} Traversal */
/** @typedef {{ scene: import('three').Scene, player?: PlayerLike | null, reducedMotion?: boolean, tier?: { shadows?: boolean, name?: string } | null, audio?: unknown, ground?: { y?: (x: number, z: number) => number, lift?: (x: number, z: number) => number } | null, log?: { awardOnce?: (type: string, key: string, label: string) => unknown } | null }} StageCtx */

/** @param {StageCtx} ctx */
export function createSkychuteStage(ctx) {
  const player = ctx.player ?? null;
  const reduced = !!ctx.reducedMotion;
  const lite = ctx.tier?.shadows === false || ctx.tier?.name === 'low';
  const gy = (/** @type {number} */ x, /** @type {number} */ z) => (ctx.ground?.y ? ctx.ground.y(x, z) : 0);
  const floorAt = (/** @type {number} */ x, /** @type {number} */ z) => ctx.ground?.lift?.(x, z) ?? 0;
  const sound = createChuteSound(/** @type {Parameters<typeof createChuteSound>[0]} */ (ctx.audio));
  const scene = buildSkychuteScene(ctx.scene, { lite });
  const toys = createSkyreachToys(ctx.scene, { reduced: () => reduced, sound, lite });
  const me = createChuteCat(ctx.scene, { reduced });
  if (player) { player.pitchMax = CHUTE.pitchMax; player.addOrbit?.(0, 0); } // never more than about 26 degrees down
  /** @type {SessionLike | null} */ let session = null;
  /** @type {Traversal | null} */ let orig = null;
  /** @type {ReturnType<typeof offerAt> | null} */ let offer = null;
  /** @type {{ x: number, z: number } | null} */ let toyHere = null;
  /** @type {'up' | 'down' | 'jump' | null} */ let pending = null;
  let quiet = false; // set after the hook's update, cleared at the stage's: while it is set cat two's own prompts are not hidden by cat one's ride
  const awardOnce = (/** @type {string} */ type, /** @type {string} */ key, /** @type {string} */ line) => { try { ctx.log?.awardOnce?.(type, key, line); } catch { /* an award never stops a ride */ } };
  const burst = (/** @type {{ x: number, y: number, z: number }} */ at, /** @type {number} */ colour, /** @type {number} */ n, /** @type {object} */ o = {}) => { if (!reduced) session?.fx?.burst(at, colour, n, o); };

  /** What one cat's ride did this frame: the sounds, the lines, the sparkles, the awards (the same for both cats). @param {string[]} ev @param {ReturnType<typeof createChuteCat>} who @param {number} [floor] */
  function heard(ev, who, floor = 0) {
    const st = who.st;
    if (!st) return;
    for (const e of ev) {
      if (e.startsWith('ring:')) {
        const i = Number(e.slice(5));
        sound.play('ring', i);
        burst({ x: RINGS[i].x, y: gy(RINGS[i].x, RINGS[i].z) + RINGS[i].y, z: RINGS[i].z }, 0xfff2a8, 14, { ttl: 1.2, gravity: -0.3 });
        if (st.rings.every(Boolean)) { sound.play('rings'); awardOnce('play', 'skychute-rings', phrase('skychute.rings')); say(phrase('skychute.rings')); }
      } else if (e === 'pop') { sound.play('pop'); say(phrase('skychute.pop')); }
      else if (e === 'open') sound.play('open');
      else if (e === 'land' && st.kind === 'jump') {
        const c = circleOf(st.spot);
        sound.play('land');
        if (c >= 0) sound.play('puff');
        burst({ x: st.spot.x, y: gy(st.spot.x, st.spot.z) + floor + 0.4, z: st.spot.z }, c >= 0 ? TARGET_COLOURS[c] : 0xb5e8b0, c >= 0 ? LAND_PUFF[c] : 14, { ttl: 1.6, gravity: 1.5 });
        say(landLine(c));
        awardOnce('play', 'skychute-land', phrase('skychute.land.0'));
      } else if (e === 'arrive') { sound.play('whoosh'); if (st.kind === 'up') say(phrase('skychute.arrive')); }
    }
  }

  let two = /** @type {ReturnType<typeof createChuteSecond> | null} */ (null);
  const twoSpots = () => { const p = coop.secondPos?.(); const s = two?.cat.st; return [p ? { x: p.x, z: p.z } : null, s && s.phase !== 'done' ? s.spot : null].filter((q) => !!q); };
  const mySpots = () => { const p = session?.cat?.position; const s = me.st; return [p ? { x: p.x, z: p.z } : null, s && s.phase !== 'done' ? s.spot : null].filter((q) => !!q); };

  /** Carry cat one one frame along her ride. @param {CatLike} cat @param {PlayerLike} pl @param {SessionLike} s @param {number} dt */
  function carry(cat, pl, s, dt) {
    const ev = me.step(dt, pl.inputActive && pl.inputDirection ? pl.inputDirection() : null, /** @type {XZ[]} */ (twoSpots()));
    const st = /** @type {NonNullable<typeof me.st>} */ (me.st);
    cat.position.set(st.x, gy(st.x, st.z), st.z);
    cat.rotation.y = yawOf(st);
    pl.halt?.();
    pl.speedFactor = 0;
    s.idleTime = 0;
    if (player) player.carried = me.riding; // the drift crosses the cloud's rim: no collider may push her off it
    heard(ev, me, floorAt(st.x, st.z));
  }

  const twoFree = () => !!coop.two && (!coop.shared || !!two?.riding);
  const hook = {
    /** @param {number} dt @param {number} t @param {{ cat?: CatLike, player?: PlayerLike, session?: SessionLike }} c */
    update(dt, t, c) {
      orig?.update(dt, t, c);
      if (me.riding && c?.cat && c.player && c.session) carry(c.cat, c.player, c.session, dt);
      quiet = true;
    },
    /** A hop: folds the canopy in the drift, jumps at the step with a chute on, and is swallowed anywhere else on a ride. @param {unknown} c */
    jump(c) {
      if (me.st?.phase === 'drift') { if (me.fold()) sound.play('swoop'); return true; }
      if (me.riding) return true;
      const p = session?.cat?.position;
      if (p && me.worn && offerAt(p, me.worn)?.act === 'jump') { pending = 'jump'; return true; }
      return orig ? orig.jump(c) : false;
    },
    /** @param {number} dt @param {number} t @param {unknown} c */
    late(dt, t, c) { orig?.late(dt, t, c); two?.late(); },
  };

  /** @param {SessionLike} s */
  function install(s) {
    if (orig || !s?.traversal) return;
    session = s;
    orig = /** @type {Traversal} */ (s.traversal);
    const o = orig;
    const h = Object.create(o);
    Object.defineProperties(h, {
      busy: { get: () => o.busy || (me.riding && !(quiet && twoFree())) },
      speed: { get: () => (me.riding ? 0 : o.speed) },
      update: { value: hook.update },
      jump: { value: hook.jump },
      pressKind: { value: (/** @type {unknown} */ c) => (me.st?.phase === 'drift' ? 'swoop' : o.pressKind?.(c) ?? null) }, // E on a pad or touch with no prompt (the pop line's "E to swoop") hops: in the drift it folds
      late: { value: hook.late },
    });
    s.traversal = h;
  }

  const onKey = (/** @type {KeyboardEvent} */ e) => { if ((e.key === 'e' || e.key === 'E') && me.st?.phase === 'drift' && me.fold()) sound.play('swoop'); };
  const onHide = () => {
    if (typeof document === 'undefined' || !document.hidden) return;
    const st = me.st;
    heard(me.end(/** @type {XZ[]} */ (twoSpots())), me);
    if (st && session?.cat) session.cat.position.set(st.x, gy(st.x, st.z), st.z);
    two?.release();
  };
  if (typeof window !== 'undefined') window.addEventListener('keydown', onKey);
  if (typeof document !== 'undefined') document.addEventListener?.('visibilitychange', onHide);

  return {
    me, toys, scene, sound,
    get riding() { return me.riding; },
    get offer() { return offer; },
    install,
    /** @param {XZ | null | undefined} p */
    promptAt(p) {
      offer = null; toyHere = null;
      if (!p || me.riding || pending || /** @type {Traversal | null} */ (/** @type {unknown} */ (session?.traversal))?.busy) return null;
      offer = offerAt(p, me.worn, [two?.cat.worn ?? null]);
      if (offer) return promptLine(offer.key);
      const key = toys.promptAt(p.x, p.z);
      if (key) { toyHere = { x: p.x, z: p.z }; return promptLine(key); }
      return null;
    },
    interact() {
      const o = offer, t = toyHere;
      offer = null; toyHere = null;
      if (o?.act === 'up' || o?.act === 'down' || o?.act === 'jump') pending = o.act;
      else if (o?.act === 'wear' && o.id) { me.wear(o.id); sound.play('buckle'); say(phrase('skychute.worn')); }
      else if (o?.act === 'corner') { awardOnce('scenic', 'skychute-view', phrase('skychute.view')); say(phrase('skychute.view')); }
      else if (t && toyAt(t.x, t.z)?.act) toys.interact(t.x, t.z);
      return null;
    },
    /** @param {number} dt @param {number} t @param {{ position: { y: number } }} camera @param {SessionLike} s */
    update(dt, t, camera, s) {
      quiet = false;
      if (s) install(s);
      const cat = s?.cat;
      if (!cat) return;
      if (pending) { const k = pending; pending = null; if (!s.perched && !s.fight && me.start(k, cat.position.x, cat.position.z) && k !== 'jump') sound.play('whoosh'); }
      if (me.riding && reduced && player) carry(cat, player, s, CHUTE.hitchSec); // reduced motion: placed at once, this frame
      const x = cat.position.x, z = cat.position.z, floor = floorAt(x, z);
      const lift = me.riding ? Math.max(0, (me.st?.y ?? 0) - floor) : toys.lift(0);
      s.hopLift = (s.hopLift ?? 0) + lift; // added to the glide's (it writes its own afresh every frame, before this)
      if (lift > 0 && camera?.position) camera.position.y += lift * CHUTE.camFollow; // the player is held: the camera rises with her (added to whatever the glide wrote)
      if (me.riding && me.st?.kind === 'jump') cat.userData.rideDo = me.pose; else if (cat.userData.rideDo === me.pose) delete cat.userData.rideDo;
      me.draw(x, gy(x, z) + floor + lift, z, cat.rotation.y, cat.scale?.x ?? 1, t, Number.isFinite(dt) ? dt : 0);
      const p2 = coop.secondPos?.() ?? null;
      const worn = [me.worn, two?.cat.worn ?? null].filter((w) => !!w);
      const passed = RINGS.map((_, i) => !!me.st?.rings[i] || !!two?.cat.st?.rings[i]);
      const cats = [{ x, y: gy(x, z) + floor + lift, z }, ...(p2 ? [{ x: p2.x, y: p2.y ?? 0, z: p2.z }] : [])];
      scene.update(t, Number.isFinite(dt) ? dt : 0, { reduced, worn: /** @type {string[]} */ (worn), passed, cats });
      toys.update(t, dt, [{ x, z }, two?.riding ? null : p2]);
    },
    /** Cat two's rider (couch split screen and one screen): the seat reads it through life.skate.second. @param {import('../types/coop.js').SeatHost} host */
    second(host) {
      if (!two) two = createChuteSecond(host, { scene: ctx.scene, reduced, sound, toys, gy, floorAt, mine: () => me, others: mySpots, heard });
      return two;
    },
    dispose() {
      if (typeof window !== 'undefined') window.removeEventListener('keydown', onKey);
      if (typeof document !== 'undefined') document.removeEventListener?.('visibilitychange', onHide);
      const st = me.st;
      if (me.riding) me.end(/** @type {XZ[]} */ (twoSpots()));
      if (st && session?.cat) session.cat.position.set(st.x, gy(st.x, st.z), st.z);
      if (session?.cat?.userData.rideDo === me.pose) delete session.cat.userData.rideDo;
      if (player) { player.carried = false; player.pitchMax = PITCH_MAX; player.addOrbit?.(0, 0); }
      if (orig && session) session.traversal = orig;
      if (session) session.hopLift = 0;
      orig = null;
      two?.dispose(); two = null;
      me.dispose(); toys.dispose(); scene.dispose(); sound.dispose();
    },
  };
}
